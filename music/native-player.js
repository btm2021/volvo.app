// Beat Feel is a remote for the car's Music screen. No player, audio device,
// playlist URL, media session or playback state is owned by this page.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const sheet = $('sheet'), seek = $('seek'), art = $('art');
  const now = () => performance.now();
  const time = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  const safeMs = n => Number.isFinite(n) && n >= 0 ? n : 0;
  const endpoint = () => window === window.top && typeof window.FjordMusic?.postMessage === 'function'
    ? window.FjordMusic : null;

  let channel = null, state = null, queue = [], queueKey = null;
  let seekOwner = null, rhythmRevision = 0, rhythmSeek = null;
  let rhythmBase = 0, rhythmStamp = -Infinity;
  let lastState = -Infinity, lastSubscribe = -Infinity, paintingIcon = null, paintedConnection = null, artKey = '';
  let frame = null, frameAt = -Infinity, kickAt = -Infinity, kickPending = false, bassFloor = 0;
  let signalStatus = 'idle';
  const quiet = Object.freeze({beat:false, pulse:0});
  const live = () => !!state && !document.hidden && now() - lastState < 5000;
  const audible = () => live() && state.playing && !state.buffering;
  const position = () => {
    if (!state) return 0;
    const ms = state.positionMs + (audible() ? Math.min(1500, now() - lastState) : 0);
    return state.durationMs ? Math.min(ms, state.durationMs) : ms;
  };
  // This is the shared player's estimated media clock, not a new player.
  // These v1 bridge events do not carry a speaker-render timestamp.
  const rhythmPosition = t => rhythmBase + (audible() ? Math.min(2000,Math.max(0,t-rhythmStamp)) : 0);
  function rhythmTransport() {
    const t = now();
    if (rhythmSeek && t - rhythmSeek.sentAt > 1500) rhythmSeek = null;
    // v1 reports whole seconds. Stabilize between heartbeats without claiming
    // sub-second alignment to the speaker.
    const estimate = rhythmPosition(t);
    return {source:'native', trackId:state?.trackId ?? null,
      positionMs:state?.durationMs ? Math.min(state.durationMs,estimate) : estimate,
      sampledAtMs:lastState, precisionMs:1000, revision:rhythmRevision, playing:audible() && t-lastState <= 2000,
      buffering:state?.buffering === true, seeking:rhythmSeek !== null};
  }
  function clearSignal(status = 'idle') {
    frame = null; frameAt = kickAt = -Infinity; kickPending = false; bassFloor = 0;
    signalStatus = status;
  }
  const isMeter = n => Number.isInteger(n) && n >= 0 && n <= 1000;
  function spectrumDetail(data) {
    if (!data || !isMeter(data.energy) || !Array.isArray(data.bands) || data.bands.length !== 40) return null;
    // Convert once per incoming packet, not on each paint/game read. A consumer
    // must not be able to modify the frame shared with other visual layers.
    const bands = new Array(40);
    let hasLevel = data.energy > 0;
    for (let i = 0; i < bands.length; i++) {
      const n = data.bands[i];
      if (!isMeter(n)) return null;
      bands[i] = n / 1000;
      if (n) hasLevel = true;
    }
    return hasLevel ? Object.freeze({bands:Object.freeze(bands), energy:data.energy / 1000}) : null;
  }
  function receiveSpectrum(status, bands, detail) {
    if (!audible() || status !== 'engine' || !Array.isArray(bands) || bands.length !== 3 ||
        !bands.every(isMeter)) {
      clearSignal(status === 'unavailable' ? status : 'idle'); return;
    }
    const t = now(), [bass, mid, high] = bands.map(x => x / 1000);
    if (!frame || t - frameAt > 250) {
      bassFloor = bass; kickPending = false;
    } else {
      const delta = bass - bassFloor;
      if (bass - frame.bass > .035 && delta > .055 && t - kickAt > 200) {
        kickPending = true; kickAt = t;
      }
      bassFloor += (1 - Math.exp(-(t - frameAt) / 450)) * delta;
    }
    const level = bass * .5 + mid * .35 + high * .15;
    frame = {bass, mid, high, level, pulse:Math.max(level, bass)};
    // Detail belongs only to this frame. Do not retain it across quiet,
    // malformed, three-band-only, or stale measurements.
    if (level > 0 && detail != null) {
      const normalized = spectrumDetail(detail);
      if (normalized) frame.detail = normalized;
    }
    frameAt = t; signalStatus = 'engine';
  }
  function sample() {
    const t = now();
    if (!audible() || !frame || t - frameAt > 250) return null;
    const beat = kickPending && t - kickAt < 150 && frame.level > 0;
    kickPending = false;
    return {...frame, beat, sampledAtMs:frameAt, onsetAtMs:beat ? kickAt : null};
  }
  // Both game APIs share the same measurements. The beat is consumed once;
  // no microphone, generated BPM, or simulated levels when a source has no FFT.
  window.fjordOutput = {sample};
  window.rhythm = {position, transport:rhythmTransport, sample:() => sample() || quiet};

  const fft = document.createElement('small');
  fft.id = 'outputMix'; fft.textContent = 'FFT · dừng';
  fft.title = 'Phổ âm trực tiếp của ứng dụng Nhạc trên xe';
  document.querySelector('#deck > .now').append(fft);

  function send(cmd, fields = {}) {
    if (!channel || document.hidden || (cmd !== 'subscribe' && !live())) return false;
    try { channel.postMessage(JSON.stringify({v:1, cmd, ...fields})); return true; }
    catch { lastState = -Infinity; clearSignal(); paint(); return false; }
  }
  function subscribe() {
    if (document.hidden) return;
    lastSubscribe = now();
    const port = endpoint();
    if (!port) return;
    // Android WebMessageListener replies only to this document. Do not accept
    // window 'message' events or commands from pages, opener, or child frames.
    channel = port;
    channel.onmessage = event => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (!msg || msg.v !== 1 || document.hidden) return;
      if (msg.type === 'state') receiveState(msg.state);
      else if (msg.type === 'spectrum') receiveSpectrum(msg.status, msg.bands, msg.detail);
    };
    send('subscribe');
  }

  function paintQueue() {
    const list = $('list'), query = $('filter').value.trim().toLocaleLowerCase('vi');
    list.replaceChildren();
    $('total').textContent = $('count').textContent = queue.length + ' bài';
    const currentKey = queueKey;
    for (const [i, track] of queue.entries()) {
      if (!track || !(track.title + ' ' + track.artist).toLocaleLowerCase('vi').includes(query)) continue;
      const row = document.createElement('button'), name = document.createElement('span'), by = document.createElement('small');
      row.type = 'button'; name.textContent = (i + 1) + '  ' + (track.title || 'Chưa có tiêu đề'); by.textContent = track.artist || '';
      const active = !!state && (state.trackId ? track.id === state.trackId : i === state.index);
      if (active) { row.className = 'current'; row.setAttribute('aria-current', 'true'); }
      row.append(name, by);
      row.disabled = !live() || (!track.id && currentKey == null);
      row.onclick = () => {
        const target = track.id ? {trackId:track.id} : {index:i};
        if (currentKey != null) target.queueKey = currentKey;
        if (send('select', target)) sheet.close();
      };
      list.append(row);
    }
    if (!list.childElementCount) list.textContent = query ? 'Không tìm thấy bài phù hợp.' :
      live() ? 'Danh sách trống. Thêm bài trong ứng dụng Nhạc trên xe.' : 'Chưa nhận được danh sách từ ứng dụng Nhạc.';
  }
  function showQueue() {
    $('filter').value = ''; paintQueue();
    if (!sheet.open) sheet.showModal();
  }
  function receiveState(s) {
    if (!s || typeof s.playing !== 'boolean' || !Number.isFinite(s.positionMs)) return;
    const next = {
      playing:s.playing, buffering:s.buffering === true, ready:s.ready === true,
      index:Number.isInteger(s.index) ? s.index : -1, trackId:s.trackId ?? null,
      title:typeof s.title === 'string' ? s.title : '', artist:typeof s.artist === 'string' ? s.artist : '',
      positionMs:safeMs(s.positionMs), durationMs:safeMs(s.durationMs),
      artwork:typeof s.artwork === 'string' ? s.artwork : ''
    };
    const changed = !state || next.trackId !== state.trackId || next.index !== state.index;
    const wasLive = live();
    const t = now(), predicted = rhythmPosition(t);
    const phaseChanged = changed || !wasLive || next.playing !== state.playing ||
      next.buffering !== state.buffering || Math.abs(next.positionMs-predicted) > 1850;
    const seekLanded = rhythmSeek && Math.abs(next.positionMs-rhythmSeek.target) < 1000;
    if (changed || seekLanded) rhythmSeek = null;
    if (phaseChanged || seekLanded) {
      rhythmRevision++; clearSignal();
      rhythmBase = seekLanded ? Math.max(next.positionMs,Math.min(next.positionMs+999,predicted)) : next.positionMs;
    } else {
      // A heartbeat reporting 4 s describes any position in [4000, 4999].
      const target = Math.min(next.positionMs+999,Math.max(next.positionMs,predicted));
      rhythmBase = predicted + Math.max(-60,Math.min(60,target-predicted));
    }
    rhythmStamp = t;
    state = next; lastState = t;
    // Heartbeats omit the queue. An explicit empty array, on the other hand,
    // means the Music library is empty and must also clear the game's queue.
    const synced = Array.isArray(s.queue);
    if (synced) { queue = s.queue; queueKey = s.queueKey ?? null; }
    if (synced || changed || !wasLive) {
      $('total').textContent = $('count').textContent = queue.length + ' bài';
      if (sheet.open) paintQueue();
    }
    paint();
  }
  function paint() {
    const connected = live(), compatible = !!endpoint(), active = connected && (state.playing || state.buffering);
    if (connected !== paintedConnection) {
      paintedConnection = connected;
      if (sheet.open) paintQueue();
    }
    if (paintingIcon !== active) {
      paintingIcon = active; window.dockPlayIcon(active);
      $('play').ariaLabel = active ? 'Tạm dừng' : 'Phát';
    }
    const ready = connected && (state.ready || queue.length > 0);
    $('play').disabled = !active && !ready;
    $('prev').disabled = $('next').disabled = !ready;
    $('queue').disabled = !connected;
    $('reload').disabled = !connected;
    seek.disabled = !connected || !(state.durationMs > 0);
    const track = state && queue[state.index];
    const title = connected ? state.title || track?.title || 'Chưa chọn bài' : 'Nhạc trên xe';
    const artist = connected ? (state.buffering ? 'Đang tải…' : state.artist || track?.artist || 'Ứng dụng Nhạc') :
      compatible ? 'Đang kết nối với ứng dụng Nhạc…' : 'Cập nhật Volvo Cockpit để đồng bộ bài hát và phổ âm.';
    if ($('title').textContent !== title) $('title').textContent = title;
    if ($('artist').textContent !== artist) $('artist').textContent = artist;
    const photo = connected ? state.artwork || track?.artwork || '' : '';
    if (photo !== artKey) {
      artKey = photo;
      art.src = typeof photo === 'string' && /^https:\/\//i.test(photo) ? photo : '../art/sea.webp';
    }
    const ms = connected ? position() : 0, duration = connected ? state.durationMs : 0;
    if (!seek.matches(':active')) {
      seek.value = duration ? Math.round(1000 * ms / duration) : 0;
      seek.style.setProperty('--p', seek.value / 10 + '%');
      $('pos').textContent = time(ms);
    }
    $('end').textContent = time(duration);
    const fftLabel = !connected ? 'FFT · —' : !audible() ? 'FFT · dừng' :
      signalStatus === 'unavailable' ? 'FFT · không có' : now() - frameAt > 250 ? 'FFT · chờ' :
      frame?.level > 0 ? 'FFT ✓' : 'FFT · 0';
    if (fft.textContent !== fftLabel) fft.textContent = fftLabel;
  }
  art.referrerPolicy = 'no-referrer';
  art.onerror = () => { if (art.getAttribute('src') !== '../art/sea.webp') art.src = '../art/sea.webp'; };
  $('source').hidden = typeof window.VolvoCockpit?.openMusic !== 'function';
  $('source').onclick = () => window.VolvoCockpit?.openMusic();
  $('play').onclick = () => { if (live()) send(state.playing || state.buffering ? 'pause' : 'play'); };
  $('next').onclick = () => send('next'); $('prev').onclick = () => send('previous');
  $('queue').onclick = showQueue; $('close').onclick = () => sheet.close(); $('filter').oninput = paintQueue;
  $('reload').onclick = () => send('refresh');
  const startSeek = () => { if (live()) seekOwner = {id:state.trackId, index:state.index, durationMs:state.durationMs}; };
  seek.onpointerdown = startSeek;
  seek.onpointercancel = () => { seekOwner = null; };
  seek.oninput = () => {
    if (!seekOwner) startSeek(); // keyboard / assistive input
    seek.style.setProperty('--p', seek.value / 10 + '%');
    $('pos').textContent = time((seekOwner?.durationMs || 0) * seek.value / 1000);
  };
  seek.onchange = () => {
    const owner = seekOwner; seekOwner = null;
    if (live() && owner?.durationMs && owner.id === state.trackId && owner.index === state.index) {
      const target = Math.round(owner.durationMs * seek.value / 1000);
      if (send('seek', {trackId:owner.id, positionMs:target})) {
        rhythmRevision++; rhythmSeek = {target,sentAt:now()};
        rhythmBase = target; rhythmStamp = rhythmSeek.sentAt; clearSignal();
      }
    }
    paint();
  };
  const start = $('startChill');
  if (start) start.onclick = () => window.startChillMode?.();

  function suspend() {
    if (channel) {
      try { channel.postMessage(JSON.stringify({v:1, cmd:'unsubscribe'})); } catch {}
      channel.onmessage = null; channel = null;
    }
    seekOwner = rhythmSeek = null; rhythmRevision++; clearSignal(); lastState = -Infinity;
  }
  function resume() { clearSignal(); lastState = -Infinity; subscribe(); paint(); }
  // Losing or hiding a game only drops the visual subscription, not the music.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend(); else resume();
  });
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', e => { if (e.persisted) resume(); });
  setInterval(() => {
    if (document.hidden) return;
    if (!live() && now() - lastSubscribe > 4000) subscribe();
    paint();
  }, 1000);
  subscribe(); paint();
})();
