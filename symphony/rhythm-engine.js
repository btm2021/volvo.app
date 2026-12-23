// Rhythm judgments and previews share the document's monotonic millisecond clock.
// The Music Motion envelope belongs to the visuals, not to this beat grid.
(() => {
  'use strict';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const stamp = () => performance.now();
  const isTime = Number.isFinite;
  const readTransport = () => typeof window.rhythm?.transport === 'function' ? window.rhythm.transport() : null;
  const differs = (a,b) => !!a !== !!b || !!a && !!b &&
    (a.trackId !== b.trackId || a.revision !== b.revision || a.source !== b.source);
  const unavailable = transport => !!transport && (!transport.playing || transport.buffering || transport.seeking);
  const PHASE_TOLERANCE = .17;
  const MIN_PERIOD = 260;
  const MAX_PERIOD = 1150;
  const MAX_FRAME_AGE = 250;
  const STALE_RESULT = Object.freeze({grade:null, deltaMs:null, points:0});
  const median = values => {
    const list = values.slice().sort((a,b) => a-b);
    const i = list.length >> 1;
    return list.length % 2 ? list[i] : (list[i-1] + list[i]) / 2;
  };
  const lowerBound = (beats, offset) => {
    let lo = 0, hi = beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (beats[mid].timeMs < offset) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  function prepareChart(chart) {
    if (chart == null) return null;
    if (!['string', 'number'].includes(typeof chart.trackId) || String(chart.trackId) === '' ||
        !Array.isArray(chart.beats) || chart.beats.length < 2 || chart.beats.length > 24000 ||
        (chart.source != null && !['native', 'web'].includes(chart.source))) return null;
    let prev = -Infinity;
    const beats = [];
    for (const entry of chart.beats) {
      const timeMs = typeof entry === 'number' ? entry : entry?.timeMs;
      if (!isTime(timeMs) || timeMs < 0 || timeMs > 14400000 || timeMs <= prev) return null;
      beats.push({timeMs, accent:entry?.accent === true});
      prev = timeMs;
    }
    return {trackId:String(chart.trackId), source:chart.source || 'native', beats};
  }

  function create(options = {}) {
    const state = {nowMs:0, locked:false, confidence:0, periodMs:0, anchorMs:null,
      beatIndex:-1, epoch:0, source:'waiting', phase:null};
    const practicePeriod = 60000 / (isTime(options.practiceBpm) ? clamp(options.practiceBpm, 50, 225) : 120);
    // Positive offset compensates a known 'tap is late' bias, only for scoring.
    const tapOffsetMs = isTime(options.tapOffsetMs) ? clamp(options.tapOffsetMs, -250, 250) : 0;
    let practice = false, chart = null, chartOffset = null, grid = null;
    let lastUpdate = null, lastTransport = null, paused = false;
    let lastPacket = null, lastSequence = null, lastSignal = -Infinity, lastAudible = -Infinity, lastEdge = -Infinity;
    let precision = 0, offGridEdges = 0;
    const edges = [];
    function wipe() {
      state.epoch++;
      state.locked = false;
      state.confidence = 0;
      state.periodMs = 0;
      state.anchorMs = null;
      state.beatIndex = -1;
      state.source = 'waiting';
      state.phase = null;
      chartOffset = null; grid = null;
      lastPacket = null; lastSequence = null;
      lastSignal = lastAudible = lastEdge = -Infinity;
      precision = offGridEdges = 0;
      edges.length = 0;
    }
    function reset() {
      wipe();
      lastUpdate = null;
      lastTransport = null;
      paused = false;
    }
    function setPractice(enabled) {
      if (practice === !!enabled) return;
      practice = !!enabled;
      reset();
    }
    function setChart(value) {
      chart = prepareChart(value);
      reset();
      return value == null || chart !== null;
    }
    function disposeLive() {
      if (grid || edges.length || state.source === 'live') wipe();
    }
    function seedGrid() {
      if (edges.length < 4) return;
      const gaps = edges.slice(1).map((edge,i) => edge - edges[i]);
      const period = median(gaps);
      if (period < MIN_PERIOD || period > MAX_PERIOD) return;
      const consistent = gaps.filter(g => Math.abs(g - period) <= period * PHASE_TOLERANCE);
      if (consistent.length < 3 || consistent.length < .75 * gaps.length ||
          Math.abs(gaps[gaps.length-1] - period) > period * PHASE_TOLERANCE) return;
      precision = clamp(.73 + .04*(consistent.length - 3), .73, .93);
      // Start at the most recent supported onset; accents are metric hints,
      // not a claim that the first beat of the true bar has been identified.
      grid = {anchor:edges[edges.length-1], index:0, period};
      offGridEdges = 0;
    }
    function addEdge(time) {
      if (isTime(lastEdge) && time - lastEdge < 105) return;
      if (isTime(lastEdge) && time - lastEdge > MAX_PERIOD * 1.35 && !grid) edges.length = 0;
      const priorEdge = lastEdge;
      lastEdge = time;
      if (edges.length === 7) edges.shift();
      edges.push(time);
      if (!grid) { seedGrid(); return; }
      const n = Math.round((time - grid.anchor) / grid.period);
      const expected = grid.anchor + n * grid.period;
      const error = time - expected;
      if (n >= 1 && n <= 3 && Math.abs(error) < grid.period * PHASE_TOLERANCE) {
        const initialPeriod = grid.period;
        const gap = time - priorEdge;
        const periodSample = n === 1 && Math.abs(gap - initialPeriod) < initialPeriod * PHASE_TOLERANCE
          ? gap : initialPeriod + error / n;
        grid.period = clamp(initialPeriod + clamp((periodSample - initialPeriod) * .12, -5, 5), MIN_PERIOD, MAX_PERIOD);
        grid.anchor = expected + clamp(error * .22, -10, 10);
        grid.index += n;
        precision = Math.min(.98, precision + .06);
        offGridEdges = 0;
      } else if (Math.abs(error) >= grid.period * PHASE_TOLERANCE) {
        // Ignore isolated offbeats. Consistent tempo switches should reacquire,
        // not quietly teleport notes already visible to a player.
        offGridEdges++;
        if (offGridEdges >= 2) precision = Math.max(.38, precision - .14);
        if (offGridEdges >= 3) {
          const carry = edges.slice(-3);
          wipe(); edges.push(...carry);
          lastEdge = carry[carry.length-1];
          lastSignal = lastAudible = time;
        }
      }
    }
    function presentGrid(source, t) {
      const {anchor, index, period} = grid;
      const absolute = (t - anchor) / period;
      const n = Math.floor(absolute);
      state.source = source;
      state.locked = true;
      state.confidence = source === 'live' ? precision : 1;
      state.periodMs = period;
      state.anchorMs = anchor;
      state.beatIndex = index + n;
      state.phase = clamp(absolute - n, 0, 1);
    }

    function update(raw, motion, nowMs) {
      const t = isTime(nowMs) ? nowMs : stamp();
      const transport = readTransport();
      const hidden = typeof document !== 'undefined' && document.hidden;
      const blocked = hidden || !practice && unavailable(transport);
      const changed = !practice && differs(transport,lastTransport);
      const delta = lastUpdate == null ? 0 : t - lastUpdate;
      if (delta < 0 || delta > 650 || paused !== blocked || changed) wipe();
      lastTransport = transport;
      lastUpdate = t;
      paused = blocked;
      state.nowMs = t;
      if (blocked) return state;
      if (practice) {
        if (!grid) grid = {anchor:t + practicePeriod, index:0, period:practicePeriod};
        presentGrid('practice', t);
        return state;
      }
      const chartMatched = chart && transport?.playing && chart.source === transport.source &&
        chart.trackId === String(transport.trackId ?? '') && isTime(transport.positionMs);
      if (chartMatched) {
        const offset = t - transport.positionMs;
        if (state.source !== 'chart') {
          wipe();
          chartOffset = offset;
        } else if (Math.abs(chartOffset - offset) > Math.max(250, (transport.precisionMs || 0) * 1.5)) {
          wipe();
          chartOffset = offset;
        } else {
          chartOffset += clamp((offset - chartOffset) * .14, -7, 7);
        }
        const i = lowerBound(chart.beats, t - chartOffset + .001) - 1;
        const left = chart.beats[Math.max(0, i)].timeMs;
        const right = chart.beats[Math.min(chart.beats.length-1, Math.max(1, i+1))].timeMs;
        const prior = chart.beats[Math.max(0, i-1)].timeMs;
        const period = right > left ? right-left : (left-prior || practicePeriod);
        const end = chart.beats[chart.beats.length-1].timeMs;
        state.source = 'chart'; state.locked = t - chartOffset <= end + period;
        state.confidence = state.locked ? 1 : 0;
        state.periodMs = period; state.anchorMs = left + chartOffset; state.beatIndex = i;
        state.phase = i >= 0 ? clamp((t - state.anchorMs) / period, 0, 1) : 0;
        return state;
      }
      if (state.source === 'chart') wipe();
      const measured = !!raw && [raw.bass,raw.mid,raw.high].every(isTime);
      const packet = measured && isTime(raw.sampledAtMs) ? raw.sampledAtMs : t;
      const fresh = measured && packet <= t + 25 && t - packet <= MAX_FRAME_AGE;
      if (fresh && packet !== lastPacket) {
        lastPacket = packet;
        lastSignal = packet;
        const sequence = isTime(motion?.sequence) ? motion.sequence : null;
        const motionEdge = motion?.beat === true && (sequence === null || lastSequence !== sequence);
        if (sequence !== null) lastSequence = sequence;
        const active = Math.max(raw.bass,raw.mid,raw.high) > .012;
        if (active) lastAudible = packet;
        if (active && (raw.beat === true || motionEdge)) {
          const onset = raw.beat === true && isTime(raw.onsetAtMs) && raw.onsetAtMs <= packet &&
            packet - raw.onsetAtMs <= 150 ? raw.onsetAtMs : packet;
          addEdge(onset);
        }
      }
      if (t - lastSignal > MAX_FRAME_AGE ||
          grid && (t - grid.anchor > Math.min(1700,grid.period*1.85) ||
            t - lastAudible > Math.min(800,grid.period*1.35))) disposeLive();
      if (grid && precision < .62) wipe();
      if (grid) presentGrid('live', t);
      else {
        state.source = 'waiting'; state.locked = false;
        state.confidence = edges.length > 1 ? Math.min(.6,.15 * (edges.length - 1)) : 0;
        state.anchorMs = null; state.periodMs = 0; state.phase = null; state.beatIndex = -1;
      }
      return state;
    }
    function upcoming(count=8, leadMs=0) {
      if (!state.locked) return [];
      const length = clamp(Math.floor(isTime(count) ? count : 8), 0, 32);
      const after = state.nowMs + (isTime(leadMs) ? Math.max(0, leadMs) : 0);
      const list = [];
      const {source, epoch} = state;
      if (source === 'chart') {
        let i = lowerBound(chart.beats, after - chartOffset);
        for (; i < chart.beats.length && list.length < length; i++) {
          const {timeMs, accent} = chart.beats[i];
          if (timeMs + chartOffset > state.nowMs + 30000) break;
          list.push({id:source+':'+epoch+':'+i,timeMs:timeMs+chartOffset,index:i,accent,source,epoch});
        }
        return list;
      }
      const {anchor, index, period} = grid;
      let n = Math.max(source === 'practice' ? 0 : -1, Math.ceil((after-anchor)/period));
      // Predictions only extend a few beats from the latest observed anchor.
      // Existing IDs survive small phase/tempo corrections while locked.
      const horizon = source === 'live' ? anchor + Math.min(2400,period * 4) : Infinity;
      for (; list.length < length; n++) {
        const timeMs = anchor+n*period;
        if (timeMs > horizon + .01) break;
        const i = index+n;
        list.push({id:source+':'+epoch+':'+i,timeMs,index:i,accent:i%4===0,source,epoch});
      }
      return list;
    }
    function judge(targetMs, tapMs=stamp(), epoch=state.epoch) {
      if (!state.locked || epoch !== state.epoch || !isTime(targetMs) || !isTime(tapMs) ||
          tapMs - state.nowMs > MAX_FRAME_AGE || typeof document !== 'undefined' && document.hidden) return STALE_RESULT;
      if (!practice) {
        const transport = readTransport();
        if (unavailable(transport) || differs(transport,lastTransport)) return STALE_RESULT;
      }
      const deltaMs = tapMs - tapOffsetMs - targetMs;
      const abs = Math.abs(deltaMs);
      const grade = abs <= 58 ? 'Perfect' : abs <= 100 ? 'Great' : abs <= 145 ? 'Good' : 'Miss';
      return {grade,deltaMs,points:grade==='Perfect'?100:grade==='Great'?70:grade==='Good'?35:0};
    }
    return {update,upcoming,judge,reset,setPractice,setChart};
  }
  window.FjordRhythm = Object.freeze({create});
})();
