// Xếp Khối Rơi: falling four-cell pieces, stacked by an AI that drops them on the beat.
// Markup lives in app.js next to this file. All game and effect positions are in cell units,
// so a resize only changes how they are drawn.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const engine=window.FjordMusicMotion.create(),sound=engine.frame;
  const hammerTime=new Float32Array(6).fill(2),hammerWeight=new Float32Array(6),columnLevel=new Float32Array(10);
  let stamp=0,pressPhase=0;

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#060c18e6 75%)';

  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    relayout();
  };
  canvas.addEventListener('click', () => {
    if (document.body.classList.contains('chill')) document.body.classList.toggle('cinema');
    relayout();
  });

  // ---------- rules ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const COLS = 10, HIDDEN = 2, ROWS = 22, FULL = (1 << COLS) - 1;
  // Own colour set: one hue per shape, the last one is for rising rows.
  const HUES = [348, 162, 40, 262, 202, 96, 312, 218];
  const RUBBLE = 7;
  const PALETTES = [[190, 260], [160, 205], [285, 340], [28, 330], [215, 170]];
  const BASE = [
    [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]],
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[2, 0], [0, 1], [1, 1], [2, 1]]
  ];
  // SHAPES[kind][rotation] = { cells, w, masks }, normalised to the top-left corner.
  const SHAPES = BASE.map(base => {
    const list = [], seen = new Set();
    let cells = base;
    for (let r = 0; r < 4; r++) {
      const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
      const norm = cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      const key = norm.join(';');
      if (!seen.has(key)) {
        seen.add(key);
        const masks = [];
        for (const [x, y] of norm) masks[y] = (masks[y] || 0) | (1 << x);
        list.push({ cells: norm, w: 1 + Math.max(...norm.map(c => c[0])), masks });
      }
      cells = cells.map(([x, y]) => [-y, x]);
    }
    return list;
  });
  const BITS = Uint8Array.from({ length: 1 << COLS }, (_, n) => n.toString(2).split('1').length - 1);

  // ---------- state ----------
  let board = [], piece = null, queue = [], bag = [], pid = 0, phase = 'play', phaseTime = 0;
  let run = 1, runTime = 0, lines = 0, score = 0, level = 1, sinceRise = 0, wellCol = COLS - 1;
  let rises = 0, gap = 0, totalPieces = 0, totalLines = 0, quads = 0, topouts = 0, completed = 0, bestLines = 0;
  let clearing = [], fall = new Float32Array(ROWS), sparks = [], streaks = [], rings = [];
  let banner = '', bannerSub = '', bannerTime = 0, flash = 0, flashHue = 190;
  let time = 0, sinceDrop = 0, sinceBeat = 9, wave = 9, energy = 0, bass = 0, mid = 0, high = 0, frameNo = 0;
  const history = new Float32Array(72), peaks = new Float32Array(40);
  let histHead = 0, histClock = 0;

  const emptyRow = () => Array(COLS).fill(null);
  const masksOf = () => Uint16Array.from(board, row => row.reduce((m, c, x) => c ? m | (1 << x) : m, 0));

  // ---------- AI ----------
  function fits(rows, shape, x, y) {
    if (x < 0 || x + shape.w > COLS || y < 0 || y + shape.masks.length > ROWS) return false;
    for (let i = 0; i < shape.masks.length; i++) if (rows[y + i] & (shape.masks[i] << x)) return false;
    return true;
  }
  const spawnX = shape => (COLS - shape.w) >> 1;
  function spawnY(rows, kind) {
    const s = SHAPES[kind][0];
    for (const y of [2, 1, 0]) if (fits(rows, s, spawnX(s), y)) return y;
    return -1;
  }
  // The key presses from the spawn point to (rot, x). Null when the stack blocks the way.
  function route(rows, kind, y, rot, x) {
    const list = SHAPES[kind], n = list.length, moves = [];
    let r = 0, cx = spawnX(list[0]);
    const turn = rot === 3 ? -1 : 1;
    while (r !== rot) {
      const next = (r + turn + n) % n;
      cx = clamp(cx + ((list[r].w - list[next].w) >> 1), 0, COLS - list[next].w);
      r = next;
      if (!fits(rows, list[r], cx, y)) return null;
      moves.push([r, cx]);
    }
    while (cx !== x) {
      cx += Math.sign(x - cx);
      if (!fits(rows, list[r], cx, y)) return null;
      moves.push([r, cx]);
    }
    return moves;
  }
  function options(rows, kind, visit) {
    const y0 = spawnY(rows, kind);
    if (y0 < 0) return;
    for (let rot = 0; rot < SHAPES[kind].length; rot++) {
      const s = SHAPES[kind][rot];
      for (let x = 0; x + s.w <= COLS; x++) {
        const moves = route(rows, kind, y0, rot, x);
        if (!moves) continue;
        let y = y0;
        while (fits(rows, s, x, y + 1)) y++;
        visit({ rot, x, y, y0, moves, shape: s });
      }
    }
  }
  function settle(rows, shape, x, y) {
    const out = rows.slice();
    for (let i = 0; i < shape.masks.length; i++) out[y + i] |= shape.masks[i] << x;
    let to = ROWS - 1, cleared = 0;
    for (let from = ROWS - 1; from >= 0; from--) {
      if (out[from] === FULL) cleared++;
      else out[to--] = out[from];
    }
    while (to >= 0) out[to--] = 0;
    return { rows: out, cleared };
  }
  const heights = new Int8Array(COLS);
  function survey(rows) {
    let covered = 0, holes = 0;
    heights.fill(0);
    for (let y = 0; y < ROWS; y++) {
      const m = rows[y];
      holes += BITS[covered & ~m & FULL];
      let fresh = m & ~covered;
      for (let x = 0; fresh; x++, fresh >>= 1) if (fresh & 1) heights[x] = ROWS - y;
      covered |= m;
    }
    let sum = 0, max = 0;
    for (let x = 0; x < COLS; x++) { sum += heights[x]; max = Math.max(max, heights[x]); }
    return { holes, sum, max };
  }
  // "build" keeps one column free for a four-row clear; it stops as soon as the stack is not safe.
  function judge(rows, build) {
    const s = survey(rows);
    let bumps = 0, pits = 0, inWell = 0, prev = -1;
    for (let x = 0; x < COLS; x++) {
      if (build && x === wellCol) { inWell = heights[x]; continue; }
      if (prev >= 0) bumps += Math.abs(heights[x] - prev);
      prev = heights[x];
      const left = x && !(build && x - 1 === wellCol) ? heights[x - 1] : ROWS;
      const right = x < COLS - 1 && !(build && x + 1 === wellCol) ? heights[x + 1] : ROWS;
      pits += Math.max(0, Math.min(left, right) - heights[x] - 2);
    }
    let v = -.5 * s.sum - 7.5 * s.holes - .36 * bumps - .9 * pits - 1.4 * Math.max(0, s.max - 13);
    if (build) v -= 2.6 * inWell;
    return v;
  }
  const reward = (n, build) => build ? [0, -7, -5, 0, 34][n] : [0, 1.5, 4.5, 9, 18][n];
  function plan(rows, kind, nextKind) {
    const s = survey(rows), build = s.max <= 12 && s.holes === 0;
    let best = null, bestValue = -Infinity;
    options(rows, kind, a => {
      const first = settle(rows, a.shape, a.x, a.y);
      let after = -Infinity;
      options(first.rows, nextKind, b => {
        const second = settle(first.rows, b.shape, b.x, b.y);
        after = Math.max(after, reward(second.cleared, build) + judge(second.rows, build));
      });
      if (after === -Infinity) after = judge(first.rows, build) - 500;
      // A lock above the visible rows ends the run.
      const value = after + reward(first.cleared, build) - (a.y < HIDDEN && !first.cleared ? 1000 : 0) + Math.random() * .01;
      if (value > bestValue) { bestValue = value; best = a; }
    });
    return best;
  }

  // ---------- game flow ----------
  function draw7() {
    if (!bag.length) {
      bag = [0, 1, 2, 3, 4, 5, 6];
      for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    return bag.pop();
  }
  function reset() {
    board = Array.from({ length: ROWS }, emptyRow);
    queue = [draw7(), draw7(), draw7(), draw7()];
    runTime = lines = score = sinceRise = rises = sinceDrop = 0;
    level = 1;
    wellCol = run % 2 ? COLS - 1 : 0;
    clearing = []; fall.fill(0); phase = 'play';
    say(`Ván ${run}`, '', 1.6);
    spawn();
  }
  function say(text, sub, seconds) { banner = text; bannerSub = sub; bannerTime = seconds; }
  function spawn() {
    const kind = queue.shift();
    queue.push(draw7());
    const rows = masksOf(), target = plan(rows, kind, queue[0]);
    if (!target) return finish(true);
    piece = {
      kind, rot: 0, x: spawnX(SHAPES[kind][0]), y: target.y0, vis: target.y0, moves: target.moves,
      land: target.y, clock: 0, age: 0
    };
  }
  function finish(topped) {
    piece = null;
    phase = 'over'; phaseTime = 2.6;
    if (topped) topouts++; else completed++;
    bestLines = Math.max(bestLines, lines);
    say(topped ? 'Chạm trần' : 'Xong ván', `${lines} hàng · ván mới ngay`, 2.6);
  }
  // Late in a run rows rise from below, so every run comes to an end.
  function rise() {
    if (board[0].some(Boolean) || board[1].some(Boolean)) return finish(true);
    // The gap stays for two rows, so digging them out can clear several at once.
    if (rises++ % 2 === 0) gap = Math.floor(Math.random() * COLS);
    const id = ++pid;
    board.shift();
    board.push(Array.from({ length: COLS }, (_, x) => x === gap ? null : { h: RUBBLE, p: id }));
    fall.fill(1);
  }
  function burst(x, y, hue, n, force = 1) {
    for (let i = 0; i < n && sparks.length < 64; i++)
      sparks.push({ x, y, vx: rand(-7, 7) * force, vy: rand(-9, 4) * force, life: rand(.35, 1), hue });
  }
  function drop() {
    const s = SHAPES[piece.kind][piece.rot], id = ++pid;
    for (const [cx, cy] of s.cells) board[piece.land + cy][piece.x + cx] = { h: piece.kind, p: id, lit: 1 };
    for (let c = 0; c < s.w; c++) {
      const own = s.cells.filter(k => k[0] === c).map(k => k[1]);
      if (streaks.length < 12) streaks.push({ x: piece.x + c, from: piece.vis + Math.min(...own), to: piece.land + Math.max(...own) + 1, life: 1, hue: HUES[piece.kind] });
      burst(piece.x + c + .5, piece.land + Math.max(...own) + 1, HUES[piece.kind], 2 + Math.round(bass * 3), .45);
    }
    if (rings.length < 6) rings.push({ x: piece.x + s.w / 2, y: piece.land + s.masks.length / 2, life: 1, hue: HUES[piece.kind] });
    const high = piece.land + s.masks.length <= HIDDEN;
    piece = null;
    sinceDrop = 0; totalPieces++; sinceRise++;
    score = Math.min(9999999, score + 8);
    clearing = [];
    for (let y = 0; y < ROWS; y++) if (board[y].every(Boolean)) clearing.push(y);
    if (clearing.length) return celebrate();
    if (high || board[0].some(Boolean) || board[1].some(Boolean)) return finish(true);
    carryOn();
  }
  function carryOn() {
    if (runTime > 300) return finish(false);
    if (runTime > 150 && sinceRise >= Math.max(3, 9 - Math.floor((runTime - 150) / 25))) {
      sinceRise = 0;
      rise();
      if (phase === 'over') return;
    }
    spawn();
  }
  function celebrate() {
    const n = clearing.length;
    phase = 'clear'; phaseTime = n >= 4 ? .6 : .34;
    lines += n; totalLines += n;
    score = Math.min(9999999, score + [0, 100, 300, 500, 1200][Math.min(4, n)] * level);
    const next = 1 + Math.floor(lines / 10);
    flash = Math.min(1, .35 + .22 * n);
    flashHue = HUES[board[clearing[0]].find(c => c.h !== RUBBLE)?.h ?? 4];
    for (const y of clearing) for (let x = 0; x < COLS; x++)
      burst(x + .5, y + .5, HUES[board[y][x].h], n >= 4 ? 5 : 3, n >= 4 ? 1.7 : 1.1);
    if (n >= 4) { quads++; say('Quét bốn hàng!', `+${(1200 * level).toLocaleString('vi-VN')}`, 1.8); }
    else if (next > level) say(`Cấp ${next}`, '', 1.4);
    else if (n > 1) say(`Dọn ${n} hàng`, '', 1);
    level = next;
  }
  function collapse() {
    const kept = board.filter((_, y) => !clearing.includes(y));
    fall.fill(0);
    for (let y = 0, from = 0; y < ROWS; y++) {
      if (clearing.includes(y)) continue;
      const to = y + clearing.filter(c => c > y).length;
      fall[to] = to - y;
    }
    board = [...clearing.map(emptyRow), ...kept];
    clearing = [];
    phase = 'play';
    if (board[0].some(Boolean) || board[1].some(Boolean)) return finish(true);
    carryOn();
  }

  // ---------- music ----------
  function listen(dt,now) {
    // Native/widget supplies one measured frame to both the artwork and AI.
    // A silent browser keeps ordinary timed gravity, not a synthesized beat.
    const f=engine.update(window.fjordOutput?.sample(),dt,now);
    bass=f.bass;mid=f.mid;high=f.high;energy=f.energy;
    sinceBeat+=dt;
    pressPhase=(pressPhase+dt*(1.75*mid+.56*energy))%TAU;
    for(let i=0;i<hammerTime.length;i++)hammerTime[i]+=dt;
    if(f.beat){
      hammerTime[stamp]=0;hammerWeight[stamp]=f.beatStrength;stamp=(stamp+1)%hammerTime.length;
      wave=sinceBeat=0;
    }
    for(let col=0;col<COLS;col++){
      // Four real bins drive each column of crystal on new hosts. On older ones
      // use three broad sections, never a clock or invented frequency samples.
      const b=f.detail?.bands,i=col*4;
      columnLevel[col]=b?.length===40 ? .55*Math.max(b[i],b[i+1],b[i+2],b[i+3])+.1125*(b[i]+b[i+1]+b[i+2]+b[i+3])
        : col<3?bass:col<7?mid:high;
    }
    return f.beat;
  }

  // ---------- simulation ----------
  function drive(dt, beat) {
    // Loud music: a piece every beat. Calm music: a longer breath between drops.
    const gap = energy > .55 ? .42 : .82;
    piece.age += dt; piece.clock -= dt;
    const tick = .085 - .045 * clamp(energy, 0, 1);
    if (piece.moves.length && (piece.clock <= 0 || beat)) {
      [piece.rot, piece.x] = piece.moves.shift();
      piece.clock = tick;
    }
    // Drift down while waiting; the column below is known to be free once aligned.
    if (!piece.moves.length) {
      const hover = Math.max(piece.y, piece.land - 2);
      piece.vis = Math.min(hover, piece.vis + dt * (3 + 9 * energy));
    }
    const onBeat = beat && sinceDrop >= gap && piece.age > .2;
    const quiet = sinceDrop >= Math.max(1.35, gap + .7);
    if (onBeat || quiet) {
      if (piece.moves.length) { [piece.rot, piece.x] = piece.moves[piece.moves.length - 1]; piece.moves = []; }
      drop();
    }
  }
  function step(dt,now=performance.now()/1000) {
    time += dt; wave += dt * 2.8; sinceDrop += dt;
    bannerTime = Math.max(0, bannerTime - dt);
    flash = Math.max(0, flash - dt * 1.5);
    const beat = listen(dt,now);
    histClock += dt;
    if (histClock > .09) {
      histClock = 0;
      history[histHead] = clamp(.55 * bass + .3 * mid + .15 * high, 0, 1);
      histHead = (histHead + 1) % history.length;
    }
    for (let i = 0; i < peaks.length; i++) peaks[i] = Math.max(band(i / (peaks.length - 1), i), peaks[i] - dt * .7);
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 16 * dt; p.life -= dt; }
    sparks = sparks.filter(p => p.life > 0);
    for (const s of streaks) s.life -= dt * 3.2;
    streaks = streaks.filter(s => s.life > 0);
    for (const r of rings) r.life -= dt * 2.2;
    rings = rings.filter(r => r.life > 0);
    for (let y = 0; y < ROWS; y++) {
      fall[y] = Math.max(0, fall[y] - dt * 18);
      for (const c of board[y]) if (c?.lit) c.lit = Math.max(0, c.lit - dt * 3);
    }

    if (phase === 'over') {
      const before = phaseTime;
      phaseTime -= dt;
      // The stack dissolves row by row from the top.
      for (let y = 0; y < ROWS; y++) if (before > 2 - y * .08 && phaseTime <= 2 - y * .08) {
        board[y].forEach((c, x) => { if (c) burst(x + .5, y + .5, HUES[c.h], 2, .4); });
        board[y] = emptyRow();
      }
      if (phaseTime <= 0) { run = run % 999 + 1; reset(); }
      return;
    }
    runTime += dt;
    if (phase === 'clear') {
      phaseTime -= dt;
      if (phaseTime <= 0) collapse();
      return;
    }
    drive(dt, beat);
  }

  // ---------- layout ----------
  let vw = 0, vh = 0, dpr = 1, cell = 20, wx = 0, wy = 0, specW = 30, stars = [];
  let sprites = [], wellLayer = null;
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const top = cinema ? 8 : Math.max(8, head.bottom);
    const deck=$('deck'),dt=!cinema&&document.body.classList.contains('chill')&&!deck.hidden?deck.getBoundingClientRect().top:0;
    const bottom=Math.min(vh-8,dt>top+96?dt-6:vh-8);
    return { y: top, h: Math.max(96, bottom - top) };
  }
  function measure() {
    const a = area(), minSide = clamp(vw * .2, 80, 190);
    const c = Math.max(6, Math.floor(Math.min((a.h - 6) / (ROWS - HIDDEN), (vw - 2 * minSide) / COLS)));
    return { cell: c, x: Math.round((vw - c * COLS) / 2), y: Math.round(a.y + (a.h - c * (ROWS - HIDDEN)) / 2) };
  }
  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    return [c, g];
  }
  function relayout() {
    dpr = Math.min(window.devicePixelRatio || 1,1.45,Math.sqrt(1400000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 42 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.6, 2), p: rand(0, 7) }));
    }
    const m = measure(), changed = m.cell !== cell || !wellLayer;
    cell = m.cell; wx = m.x; wy = m.y;
    specW = clamp(wx * .24, 14, cell * 2.4);
    if (changed) prerender();
  }
  // Cell art: a soft lantern with a bright seed in the middle. Cells of one piece are joined when drawn.
  const inset = () => Math.max(1, cell * .07);
  const body = h => h === RUBBLE ? 'hsl(218,22%,34%)' : `hsl(${HUES[h]},62%,50%)`;
  function round(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function prerender() {
    const pad = inset(), size = cell - pad * 2;
    sprites = HUES.map((hue, h) => {
      const [c, g] = layer(cell, cell);
      g.fillStyle = body(h);
      round(g, pad, pad, size, size, cell * .3); g.fill();
      const grad = g.createRadialGradient(cell / 2, cell * .42, 0, cell / 2, cell / 2, cell * .46);
      const sat = h === RUBBLE ? 25 : 95;
      grad.addColorStop(0, `hsla(${hue},${sat}%,${h === RUBBLE ? 55 : 82}%,.95)`);
      grad.addColorStop(.3, `hsla(${hue},${sat}%,70%,.45)`);
      grad.addColorStop(1, `hsla(${hue},${sat}%,55%,0)`);
      g.fillStyle = grad; g.fillRect(pad, pad, size, size);
      // The cut side and the polished facet share a real, solid tile footprint.
      g.fillStyle='rgba(12,24,46,.48)';g.beginPath();g.moveTo(pad*1.4,cell*.48);
      g.lineTo(cell*.49,cell*.31);g.lineTo(cell*.78,cell*.52);g.lineTo(cell*.53,cell-pad*1.25);g.closePath();g.fill();
      g.strokeStyle='rgba(255,239,206,.60)';g.lineWidth=Math.max(.7,cell*.037);g.beginPath();g.moveTo(pad*1.6,cell*.47);
      g.lineTo(cell*.49,cell*.31);g.lineTo(cell*.78,cell*.52);g.stroke();
      return c;
    });
    const W = cell * COLS, H = cell * (ROWS - HIDDEN);
    const [c, g] = layer(W + 12, H + 12);
    g.translate(6, 6);
    g.fillStyle = '#0a1423cc'; round(g, -4, -4, W + 8, H + 8, 14); g.fill();
    g.fillStyle = '#8fb4d92e';
    for (let y = 0; y <= ROWS - HIDDEN; y++) for (let x = 0; x <= COLS; x++) {
      g.beginPath(); g.arc(x * cell, y * cell, Math.max(.8, cell * .035), 0, TAU); g.fill();
    }
    wellLayer = c;
  }

  // ---------- drawing ----------
  const glows = new Map();
  function glow(hue) {
    let g = glows.get(hue);
    if (g) return g;
    g = document.createElement('canvas'); g.width = g.height = 128;
    const c = g.getContext('2d'), grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `hsla(${hue},95%,70%,.85)`);
    grad.addColorStop(.4, `hsla(${hue},95%,60%,.28)`);
    grad.addColorStop(1, `hsla(${hue},95%,50%,0)`);
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
    glows.set(hue, g);
    return g;
  }
  function light(hue, x, y, w, h, alpha) {
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(glow(hue), x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  function band(f) {
    const b=sound.detail?.bands;
    return b?b[clamp(Math.round(f*39),0,39)]:f<.34?bass:f<.67?mid:high;
  }
  // The chamber is a ten-tine instrument: each hit sends a pressure front up
  // the well. Lines bend with individual spectral columns but solids don't move.
  function pressure(W,H){
    const live=energy>.009||sound.pulse>.012;
    if(!live && !hammerTime.some(t=>t<.82))return;
    ctx.save();ctx.beginPath();ctx.rect(wx+1,wy,W-2,H);ctx.clip();ctx.lineCap='round';
    for(let i=0;i<hammerTime.length;i++){
      const t=hammerTime[i]/.82;if(t>=1)continue;
      const power=hammerWeight[i],bottom=wy+H*(1-t);
      ctx.strokeStyle='#ffe0ac';ctx.lineWidth=.9+2.8*(1-t)*power;
      ctx.globalAlpha=(1-t)*(.20+.65*power);ctx.beginPath();
      for(let k=0;k<=COLS;k++){
        const u=k/COLS,y=bottom+Math.sin(Math.PI*u)*cell*(.45+mid*(1.45+.7*Math.sin(pressPhase))+.8*columnLevel[Math.min(9,k)]);
        if(!k)ctx.moveTo(wx,y);else ctx.lineTo(wx+W*u,y);
      }
      ctx.stroke();
    }
    if(live){
      ctx.strokeStyle='#a5e0d2';ctx.lineWidth=Math.max(.8,cell*.045);
      for(let k=0;k<COLS;k++){const val=columnLevel[k];if(val<.022)continue;
        const x=wx+(k+.5)*cell,l=cell*(.27+1.36*val),bend=mid*cell*.32;
        ctx.globalAlpha=Math.min(.75,.12+val*.81);ctx.beginPath();
        ctx.moveTo(x-l*.27,wy+H-1);ctx.quadraticCurveTo(x+bend,wy+H-l*.57,x,wy+H-l);ctx.stroke();
      }
    }
    ctx.restore();
  }
  const mix = (pal, f) => Math.round((pal[0] + (pal[1] - pal[0]) * f) / 5) * 5;
  function spectrum(pal) {
    const n=sound.detail?40:3,H=cell*(ROWS-HIDDEN),h=H/n;
    for (let i = 0; i < n; i++) {
      const v = band(i / (n - 1), i), y = wy + H - (i + 1) * h + h * .2;
      const len = 3 + v * (specW - 3), far = 3 + peaks[Math.round(i/(n-1)*(peaks.length-1))] * (specW - 3);
      ctx.fillStyle = `hsl(${mix(pal, i / n)},85%,${55 + v * 20}%)`;
      ctx.globalAlpha = .35 + .6 * v;
      const strip=Math.min(h*.6,cell*(n===3?.65:.28));
      ctx.fillRect(wx-9-len,y,len,strip);ctx.fillRect(wx+cell*COLS+9,y,len,strip);
      ctx.globalAlpha = .8;
      ctx.fillRect(wx - 11 - far, y, 2, strip);
      ctx.fillRect(wx + cell * COLS + 9 + far, y, 2, strip);
    }
    ctx.globalAlpha = 1;
  }
  const at = (x, y) => [wx + x * cell, wy + (y - HIDDEN) * cell];
  function tile(h, x, y, size = cell) {
    ctx.drawImage(sprites[h], x, y, size, size);
  }
  function drawStack() {
    const pad = inset(), join = pad * 2 + 1;
    for (let y = HIDDEN; y < ROWS; y++) {
      const row = board[y], lift = -fall[y] * cell;
      const ripple = Math.max(0, 1 - Math.abs(wave - (ROWS - y) / (ROWS - HIDDEN) * 1.4) * 4);
      const going = phase === 'clear' && clearing.includes(y);
      for (let x = 0; x < COLS; x++) {
        const c = row[x];
        if (!c) continue;
        const [px, py0] = at(x, y), py = py0 + lift;
        ctx.fillStyle = body(c.h);
        if (row[x + 1]?.p === c.p) ctx.fillRect(px + cell - pad - .5, py + cell * .2, join, cell * .6);
        if (board[y + 1]?.[x]?.p === c.p && fall[y + 1] === fall[y]) ctx.fillRect(px + cell * .2, py + cell - pad - .5, cell * .6, join);
        // Fill the middle of a 2 x 2 block.
        if (row[x + 1]?.p === c.p && board[y + 1]?.[x]?.p === c.p && board[y + 1][x + 1]?.p === c.p)
          ctx.fillRect(px + cell * .7, py + cell * .7, cell * .6, cell * .6);
        tile(c.h, px, py);
        const reflection=columnLevel[x]*.69+(sound.shimmer*.32)*((x+y)%3===0);
        if(reflection>.035){
          // The bevel catches its own frequency, not a sine-driven fake meter.
          ctx.globalAlpha=Math.min(.78,reflection);ctx.strokeStyle='#f9f4d3';ctx.lineWidth=Math.max(1,cell*.075);
          ctx.beginPath();ctx.moveTo(px+cell*.14,py+cell*.46);
          ctx.lineTo(px+cell*.49,py+cell*(.31-.15*mid));ctx.lineTo(px+cell*.8,py+cell*.50);ctx.stroke();ctx.globalAlpha=1;
        }
        const lit = going ? .85 : Math.max((c.lit || 0) * .6, ripple * .26 * (.4 + bass));
        if (lit > .02) {
          ctx.globalAlpha = lit; ctx.fillStyle = '#fff';
          round(ctx, px + pad, py + pad, cell - pad * 2, cell - pad * 2, cell * .3); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  function drawPiece() {
    if (!piece) return;
    const s = SHAPES[piece.kind][piece.rot], hue = HUES[piece.kind], pad = inset();
    // Landing marks: small rings, shown once the piece is lined up.
    if (!piece.moves.length) {
      ctx.strokeStyle = `hsl(${hue},85%,72%)`; ctx.lineWidth = Math.max(1, cell * .07);
      ctx.globalAlpha = .35 + .4 * mid;
      for (const [cx, cy] of s.cells) {
        const [px, py] = at(piece.x + cx, piece.land + cy);
        ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * .2, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'lighter';
    const [gx, gy] = at(piece.x + s.w / 2, piece.vis + s.masks.length / 2);
    light(hue, gx, gy, cell * (6 + 2 * bass), cell * (5 + 2 * bass), .35 + .35 * bass);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = body(piece.kind);
    for (const [cx, cy] of s.cells) {
      const [px, py] = at(piece.x + cx, piece.vis + cy);
      if (py < wy - cell * .6) continue;
      if (s.cells.some(k => k[0] === cx + 1 && k[1] === cy)) ctx.fillRect(px + cell - pad - .5, py + cell * .2, pad * 2 + 1, cell * .6);
      if (s.cells.some(k => k[0] === cx && k[1] === cy + 1)) ctx.fillRect(px + cell * .2, py + cell - pad - .5, cell * .6, pad * 2 + 1);
      if (piece.kind === 1 && !cx && !cy) ctx.fillRect(px + cell * .7, py + cell * .7, cell * .6, cell * .6);
      tile(piece.kind, px, py);
      const val=columnLevel[piece.x+cx]||0;
      ctx.strokeStyle='#ffe5ae';ctx.globalAlpha=.20+.54*Math.min(1,sound.pulse+.5*val);
      ctx.lineWidth=Math.max(1,cell*(.04+.065*sound.pulse));ctx.beginPath();
      ctx.moveTo(px+cell*.17,py+cell*.45);ctx.lineTo(px+cell*.48,py+cell*(.31-.13*mid));ctx.lineTo(px+cell*.78,py+cell*.48);ctx.stroke();ctx.globalAlpha=1;
    }
  }
  function card(x, y, w, h) {
    ctx.fillStyle = '#0d1a2c8c'; round(ctx, x, y, w, h, 14); ctx.fill();
  }
  function label(text, x, y, size) {
    ctx.fillStyle = '#8ea6bf'; ctx.font = `600 ${size}px system-ui`;
    ctx.fillText(text, x, y);
  }
  function panels(pal) {
    const H = cell * (ROWS - HIDDEN), space = wx - specW - 20;
    const w = Math.min(space, 300);
    if (w < 48) return;
    const lx = 6 + Math.max(0, space - w) * .65, rx = vw - lx - w;
    const big = clamp(Math.min(w * .2, H / 16), 14, 34), small = clamp(big * .55, 10, 15);
    card(lx, wy, w, H); card(rx, wy, w, H);
    ctx.textAlign = 'center';

    // Left: numbers, then a round spectrum.
    let y = wy + small + 10;
    for (const [name, value] of [['Điểm', score], ['Hàng', lines], ['Cấp', level], ['Ván', run]]) {
      label(name, lx + w / 2, y, small);
      ctx.fillStyle = '#eef6ff'; ctx.font = `700 ${big}px system-ui`;
      ctx.fillText(value.toLocaleString('vi-VN'), lx + w / 2, y + big + 2, w - 8);
      y += small + big + Math.min(18, H * .022) + 4;
    }
    const room = wy + H - y, R = Math.min(w * .47, room * .3);
    // Three level meters take what the ring leaves over.
    const meterTop = y + (R > 18 ? R * 2 + 14 : 4), meterH = wy + H - meterTop - small - 18;
    if (meterH > 30) {
      const pitch = Math.min(40, w / 3), bw = pitch * .66, gap = pitch - bw;
      [['Trầm', bass], ['Trung', mid], ['Cao', high]].forEach(([name, v], i) => {
        const x = lx + w / 2 + (i - 1) * (bw + gap) - bw / 2, segs = Math.floor(meterH / 9);
        const lit = clamp(v, 0, 1) * segs;
        ctx.fillStyle = `hsl(${mix(pal, i / 2)},85%,66%)`;
        for (let k = 0; k < segs; k++) {
          ctx.globalAlpha = k < lit ? .5 + .45 * k / segs : .09;
          ctx.fillRect(x, meterTop + meterH - (k + 1) * 9, bw, 6);
        }
        ctx.globalAlpha = 1;
        if (pitch >= 32) label(name, x + bw / 2, meterTop + meterH + small + 6, Math.min(small, 12));
      });
    }
    if (R > 18) {
      const cx = lx + w / 2, cy = y + R + 4, inner = R * (.42 + .08 * bass), spokes = 36;
      ctx.lineWidth = Math.max(2, R * .06); ctx.lineCap = 'round';
      for (let i = 0; i < spokes; i++) {
        const f = 1 - Math.abs(i / spokes * 2 - 1), v = band(f, i), a = i / spokes * TAU + Math.PI / 2;
        const r1 = inner + 2 + v * (R - inner - 2);
        ctx.strokeStyle = `hsl(${mix(pal, f)},85%,${55 + 20 * v}%)`;
        ctx.globalAlpha = .45 + .55 * v;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      ctx.globalCompositeOperation = 'lighter';
      const kick = Math.max(0, 1 - sinceBeat * 4);
      light(mix(pal, 0), cx, cy, inner * (2.2 + kick), inner * (2.2 + kick), .3 + .6 * kick);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Right: the next three pieces, the four-row count and a scrolling loudness trace.
    y = wy + small + 10;
    label('Tiếp theo', rx + w / 2, y, small);
    y += 10;
    const mini = Math.floor(Math.min(w / 5.2, H / 24, 30));
    for (let i = 0; i < 3; i++) {
      const s = SHAPES[queue[i]][0], size = i ? mini * .78 : mini;
      const px = rx + (w - s.w * size) / 2, py = y + (mini * 2.5 - s.masks.length * size) / 2;
      ctx.globalAlpha = i ? .7 : 1;
      for (const [cx, cy] of s.cells) tile(queue[i], px + cx * size, py + cy * size, size);
      ctx.globalAlpha = 1;
      y += mini * 2.5;
    }
    y += small + 8;
    label('Quét 4 hàng', rx + w / 2, y, small);
    ctx.fillStyle = '#ffd59a'; ctx.font = `700 ${big}px system-ui`;
    ctx.fillText(String(quads), rx + w / 2, y + big + 2);
    y += big + 16;
    const rows = Math.min(history.length, Math.floor((wy + H - 8 - y) / 6));
    for (let j = 0; j < rows; j++) {
      const v = history[(histHead - 1 - j + history.length) % history.length];
      const len = 3 + v * (w - 24);
      ctx.fillStyle = `hsl(${mix(pal, j / Math.max(1, rows))},80%,65%)`;
      ctx.globalAlpha = (.3 + .6 * v) * (1 - j / (rows + 4));
      ctx.fillRect(rx + (w - len) / 2, y + j * 6, len, 3);
    }
    ctx.globalAlpha = 1;
  }
  function render() {
    const pal = PALETTES[(level - 1 + run - 1) % PALETTES.length];
    const W = cell * COLS, H = cell * (ROWS - HIDDEN), chill = document.body.classList.contains('chill');
    ctx.fillStyle = '#060b16'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    light(mix(pal, 0), vw * .5, wy + H, vw * 1.6, H * (.55 + .7 * bass), .1 + .4 * bass);
    light(mix(pal, 1), vw * (.5 + .26 * Math.sin(pressPhase)), wy + H * .25, vw * 1.1, H * .9, .06 + .24 * mid);
    if (flash > 0) {
      // Confine the clear accent to the completed rows, not a full-screen flash.
      for (const y of clearing) light(flashHue, vw / 2, at(0, y + .5)[1], W*1.2, cell*2.2, flash*.66);
    }
    ctx.fillStyle = '#cfe6ff';
    for (const s of stars) {
      ctx.globalAlpha = clamp(.12 + .2 * Math.sin(time * .8 + s.p) + high * .7 * (s.p > 3.5), .03, .9);
      ctx.fillRect(s.x * vw, s.y * vh, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.drawImage(wellLayer, wx - 6, wy - 6, W + 12, H + 12);
    ctx.strokeStyle = `hsl(${mix(pal, 0)},80%,68%)`;
    ctx.lineWidth = 1.5 + 2 * bass; ctx.globalAlpha = .3 + .65 * bass;
    round(ctx, wx - 4, wy - 4, W + 8, H + 8, 14); ctx.stroke();
    ctx.globalAlpha = 1;
    pressure(W,H);spectrum(pal);

    ctx.globalCompositeOperation = 'lighter';
    for (const s of streaks) {
      const [px, top] = at(s.x, Math.max(HIDDEN, s.from)), bottom = at(s.x, s.to)[1];
      if (bottom > top) light(s.hue, px + cell / 2, (top + bottom) / 2, cell * 1.5, (bottom - top) * 1.3, s.life);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawStack();
    drawPiece();

    ctx.globalCompositeOperation = 'lighter';
    for (const r of rings) {
      const [px, py] = at(r.x, r.y), size = cell * (3 + (1 - r.life) * 7);
      light(r.hue, px, py, size, size * .7, r.life * (.35 + .4 * bass));
    }
    for (const p of sparks) {
      const [px, py] = at(p.x, p.y), size = cell * (.25 + p.life * .65);
      light(p.hue, px, py, size, size, p.life * 1.6);
    }
    ctx.globalCompositeOperation = 'source-over';

    if (!chill) return;
    panels(pal);
    if (bannerTime > 0) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, bannerTime * 2.5);
      const size = clamp(cell * 1.15, 18, 40), y = wy + H * .3;
      ctx.fillStyle = '#060b16c7'; round(ctx, wx + 6, y - size * 1.3, W - 12, size * (bannerSub ? 2.7 : 1.9), 14); ctx.fill();
      ctx.fillStyle = '#f6f6ef'; ctx.font = `800 ${size}px system-ui`;
      ctx.fillText(banner, wx + W / 2, y, W - 24);
      if (bannerSub) {
        ctx.fillStyle = '#ffd59a'; ctx.font = `600 ${size * .55}px system-ui`;
        ctx.fillText(bannerSub, wx + W / 2, y + size * .95, W - 24);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------- loop ----------
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    if (++frameNo % 20 === 0) {
      const m = measure();
      if (vw !== canvas.clientWidth || vh !== canvas.clientHeight || m.cell !== cell || Math.abs(m.y - wy) > 2) relayout();
    }
    step(dt,now/1000);
    render();
  }
  addEventListener('resize', relayout);
  addEventListener('load', () => {
    relayout();
    reset();
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.beatGame = {
    step,
    stats: () => {
      const s = survey(masksOf());
      return {
        run, runTime: Math.round(runTime), lines, level, score, totalPieces, totalLines, quads, topouts, completed, bestLines,
        height: s.max, holes: s.holes, sparks: sparks.length, effects: streaks.length + rings.length, phase, cell
      };
    }
  };
})();
