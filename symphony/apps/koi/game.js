// Hồ Koi: a koi pond seen from above that plays itself and follows the music.
// Only the list of fish you have caught is kept, in this browser.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const motion = window.FjordMusicMotion.create();
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const turnTo = (from, to, max) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -max, max);

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#04121ad9 66%,#04121af2)';

  // ---------- koi varieties ----------
  // p: patches as [colour, how many, size]; likes: the kind of sound that attracts them.
  const RED = '#e2431f', INK = '#17181d', GOLD = '#f2b51d';
  const VARIETIES = [
    { id: 'kohaku', name: 'Kohaku', note: 'Trắng đốm đỏ', base: '#f6f1e6', p: [[RED, 4, 1]], likes: 'mid', weight: 10 },
    { id: 'sanke', name: 'Sanke', note: 'Ba màu, chấm mực', base: '#f4efe4', p: [[RED, 3, 1], [INK, 6, .32]], likes: 'mid', weight: 8 },
    { id: 'benigoi', name: 'Benigoi', note: 'Đỏ son', base: '#dd4a22', p: [['#c2321a', 2, .9]], likes: 'bass', weight: 7 },
    { id: 'showa', name: 'Showa', note: 'Đen, đỏ và trắng', base: '#1b1c22', p: [[RED, 3, .95], ['#f1ebdf', 3, .7]], likes: 'bass', weight: 5 },
    { id: 'karasu', name: 'Karasu', note: 'Đen quạ', base: '#15161c', p: [['#262a36', 3, .8]], likes: 'bass', weight: 5 },
    { id: 'utsuri', name: 'Ki Utsuri', note: 'Đen vàng', base: '#1a1a1f', p: [[GOLD, 5, .8]], likes: 'bass', weight: 4 },
    { id: 'ogon', name: 'Ogon Vàng', note: 'Vàng ánh kim', base: '#eeb024', p: [['#ffd969', 3, .6]], likes: 'high', weight: 5, metal: true },
    { id: 'platinum', name: 'Bạch Kim', note: 'Trắng bạc', base: '#dfe7ea', p: [['#ffffff', 3, .6]], likes: 'high', weight: 4, metal: true },
    { id: 'asagi', name: 'Asagi', note: 'Lưng lam vảy lưới', base: '#6d93ab', p: [['#d9602f', 4, .55, 'edge']], likes: 'high', weight: 5, net: true },
    { id: 'goshiki', name: 'Goshiki', note: 'Ngũ sắc', base: '#8f9db4', p: [[RED, 4, .9], [INK, 4, .25]], likes: 'high', weight: 3, net: true },
    { id: 'chagoi', name: 'Chagoi', note: 'Nâu trà, hiền lành', base: '#9a7445', p: [['#876236', 3, .8]], likes: 'mid', weight: 5, net: true, big: 1.15 },
    { id: 'kumonryu', name: 'Kumonryu', note: 'Mây đen rồng cuộn', base: '#eceae4', p: [[INK, 5, 1.05]], likes: 'quiet', weight: 2 },
    { id: 'tancho', name: 'Tancho', note: 'Chấm đỏ trên đỉnh đầu', base: '#f8f5ec', p: [], crown: RED, likes: 'quiet', weight: 2, rare: true },
    { id: 'yamabuki', name: 'Hoàng Đế', note: 'Koi vàng rất hiếm', base: '#ffc93c', p: [['#fff0a8', 4, .55], ['#f07a12', 2, .5]], likes: 'high', weight: 1, rare: true, metal: true, big: 1.2 }
  ];
  const BY_ID = Object.fromEntries(VARIETIES.map(v => [v.id, v]));
  const DRAGON = { id: 'rong', name: 'Cá hoá Rồng', note: 'Hiện ra khi nhạc bùng nổ' };

  // ---------- what is kept ----------
  const KEY = 'fjord.koi.v1';
  let book = {};
  try { book = JSON.parse(localStorage.getItem(KEY))?.book || {}; } catch { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ book })); } catch { } };
  function record(id, cm) {
    const old = book[id];
    book[id] = { n: (old?.n || 0) + 1, cm: Math.max(old?.cm || 0, cm || 0) };
    keep(); bookLabel();
    return { fresh: !old, best: !!old && cm > old.cm };
  }
  const known = () => [...VARIETIES, DRAGON].filter(v => book[v.id]).length;
  function bookLabel() { $('bookButton').textContent = `Sổ cá ${known()}/${VARIETIES.length + 1}`; }

  // ---------- state ----------
  let vw = 0, vh = 0, dpr = 1, unit = 1, top = 120, sized = false;
  let koi = [], food = [], ripples = [], drops = [], petals = [], pads = [];
  let time = 0, frameNo = 0, beats = 0, beatGlow = 0, bloom = .2;
  let bass = 0, mid = 0, high = 0, level = 0, slow = 0, mood = { bass: .3, mid: .3, high: .3 };
  let theme = 0, themeTime = 0, themeFade = 0, sinceSound = 9, dragon = null, dragonWait = 25, dragons = 0, tag = null;
  let casts = 0, caught = 0, lost = 0;

  // ---------- the three bands of the music, each with one colour and one job ----------
  const BANDS = [
    { colour: '#e8bb74', n: 0, hit: 0 },
    { rgb: [.24, .86, .70], n: 0, hit: 0 },
    { colour: '#c3eceb', n: 0, hit: 0 }
  ];
  const [LOW, MIDDLE, TREBLE] = BANDS;
  let source = 'none', kick = 0, flowPhase = 0, waves = [], sparks = [];
  const shoals = new Float32Array(10); // Ten local reflections, four measured FFT bins each.
  let hasDetail = false, lastGlint = -Infinity;
  const pressure = { x: .46, y: .48 };

  // ---------- layout ----------
  const art = window.koiArt, waterCanvas = $('waterCanvas');
  // Pixels drawn per screen pixel. The water is soft anyway, so it gets the fewest.
  const SHARP = [.75, .62, .5];
  let quality = 0, slowFor = 0, frameAvg = 1 / 60;
  const res = () => SHARP[quality];
  let water = null;
  try { water = window.koiWater(waterCanvas); } catch (e) { console.warn(e); }
  const THEMES = [
    { name: 'Ban mai', a: '#22604f', b: '#0f3a33', c: '#061b19', stone: [145, 14, 34], sky: [.72, .95, .86], light: [.78, 1, .82], water: [.05, .2, .17], ink: '#d8fff0' },
    { name: 'Hoàng hôn', a: '#4d3752', b: '#271c36', c: '#0f0a19', stone: [18, 15, 33], sky: [1, .62, .42], light: [1, .78, .58], water: [.15, .1, .2], ink: '#ffd0ad' },
    { name: 'Đêm trăng', a: '#14385a', b: '#0a1d36', c: '#030a16', stone: [214, 18, 29], sky: [.58, .74, 1], light: [.62, .8, 1], water: [.04, .11, .21], ink: '#b9daff' }
  ];
  const floors = [];
  const floor = i => floors[i] ||= art.floor(THEMES[i], vw, vh, res(), unit);
  let causticSheet = null, padSheets = [], lotusSheet = null, glowSprite = null;
  const finSheets = {};
  function paintGlow() {
    const c = art.sheet(64, 64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fff'); f.addColorStop(.3, '#fff6'); f.addColorStop(1, '#fff0');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    return c;
  }
  function relayout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1), w = canvas.clientWidth, h = canvas.clientHeight;
    const cinema = document.body.classList.contains('cinema');
    top = cinema ? 8 : 68;
    if (!w || !h || (w === vw && h === vh && ratio === dpr)) return;
    const sx = sized ? w / vw : 1, sy = sized ? h / vh : 1;
    vw = w; vh = h; dpr = ratio;
    canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
    unit = clamp(Math.min(vw, vh * 1.15) / 760, .66, 1.2);
    water?.resize(vw, vh, res());
    if (!water) { waterCanvas.width = canvas.width; waterCanvas.height = canvas.height; }
    floors.length = 0;
    for (const list of [koi, food, ripples, drops, petals, pads]) for (const o of list) { o.x *= sx; o.y *= sy; o.spine?.forEach(p => { p.x *= sx; p.y *= sy; }); }
    for (const k of koi) if (k.tx != null) { k.tx *= sx; k.ty *= sy; }
    sized = true;
  }

  // A device that cannot keep up gets softer water rather than a stuttering pond.
  function pace(seconds) {
    if (!water || !document.body.classList.contains('chill') || seconds <= 0 || seconds > .5) return;
    frameAvg += (seconds - frameAvg) * .05;
    slowFor = frameAvg > 1 / 36 ? slowFor + seconds : 0;
    if (slowFor > 4 && quality < SHARP.length - 1) { quality++; slowFor = 0; water.resize(vw, vh, res()); floors.length = 0; }
  }

  // ---------- koi ----------
  const N = 14;
  function makeKoi(v, x, y, scale = 1) {
    const depth = Math.random(), a = rand(0, TAU);
    const k = { v, x, y, a, depth, len: rand(138, 196) * (v.big || 1) * scale * unit * (.87 + depth * .15), pace: rand(.42, .68), v0: 0, om: 0, amp: .6, phase: rand(0, TAU), seed: rand(0, TAU), skin: 1 + Math.floor(Math.random() * 1e9),
      burst: 0, kickWait: rand(1, 5), leap: 0, snap: 0, tx: null, ty: null, tt: 0, lead: null, side: Math.random() < .5 ? -1 : 1, art: null, spine: null };
    k.v0 = k.len * k.pace;
    k.spine = Array.from({ length: N }, (_, i) => ({ x: x - Math.cos(a) * k.len * i / (N - 1), y: y - Math.sin(a) * k.len * i / (N - 1) }));
    return k;
  }
  // Each point trails the one in front, which gives the body its curve.
  function trail(k) {
    const sp = k.spine, seg = k.len / (N - 1);
    sp[0].x = k.x; sp[0].y = k.y;
    for (let i = 1; i < N; i++) {
      const prev = i === 1 ? k.a + Math.PI : Math.atan2(sp[i - 1].y - sp[i - 2].y, sp[i - 1].x - sp[i - 2].x);
      const ang = turnTo(prev, Math.atan2(sp[i].y - sp[i - 1].y, sp[i].x - sp[i - 1].x), .16);
      sp[i].x = sp[i - 1].x + Math.cos(ang) * seg; sp[i].y = sp[i - 1].y + Math.sin(ang) * seg;
    }
  }
  // Centre line and normals of the drawn body: the trailing spine plus a swimming wave that grows towards the tail.
  const M = 26;
  function body(k) {
    const sp = k.spine, L = k.len, c = [];
    const tx = sp[N - 1].x - sp[N - 2].x, ty = sp[N - 1].y - sp[N - 2].y, td = Math.hypot(tx, ty) || 1;
    for (let j = 0; j < M; j++) {
      const s = art.S0 + (art.S1 - art.S0) * j / (M - 1);
      let x, y;
      if (s <= 0) { x = sp[0].x + (sp[1].x - sp[0].x) * s * (N - 1); y = sp[0].y + (sp[1].y - sp[0].y) * s * (N - 1); }
      else if (s >= 1) { x = sp[N - 1].x + tx / td * (s - 1) * L; y = sp[N - 1].y + ty / td * (s - 1) * L; }
      else { const f = s * (N - 1), i = Math.floor(f), t = f - i; x = lerp(sp[i].x, sp[i + 1].x, t); y = lerp(sp[i].y, sp[i + 1].y, t); }
      c.push({ s, x, y });
    }
    for (let j = 0; j < M; j++) {
      const a = c[Math.max(0, j - 1)], b = c[Math.min(M - 1, j + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      c[j].tx = dx / d; c[j].ty = dy / d;
    }
    for (const p of c) {
      const wave = Math.sin(k.phase - p.s * 4.4) * L * (.006 + .05 * p.s * p.s) * k.amp;
      p.nx = -p.ty; p.ny = p.tx; p.x += p.nx * wave; p.y += p.ny * wave;
    }
    return c;
  }
  function strip(c, L, dx = 0, dy = 0, scale = 1, cx = 0, cy = 0) {
    const out = new Float32Array(M * 8), half = art.HALF * L;
    for (let j = 0; j < M; j++) {
      const p = c[j], u = j / (M - 1);
      for (const [side, v, o] of [[-1, 0, 0], [1, 1, 4]]) {
        out[j * 8 + o] = cx + (p.x + p.nx * half * side - cx) * scale + dx; out[j * 8 + o + 1] = cy + (p.y + p.ny * half * side - cy) * scale + dy;
        out[j * 8 + o + 2] = u; out[j * 8 + o + 3] = v;
      }
    }
    return out;
  }
  function pectorals(k, c, scale = 1) {
    const L = k.len, j = Math.round((.25 - art.S0) / (art.S1 - art.S0) * (M - 1)), p = c[j], back = Math.atan2(p.ty, p.tx), out = [];
    for (const side of [-1, 1]) {
      const rx = p.x + p.nx * side * art.width(.25) * L * .82, ry = p.y + p.ny * side * art.width(.25) * L * .82;
      const dir = back - side * -1 * (.95 + .3 * Math.sin(k.phase * .55 + side) - .3 * Math.min(1, k.burst));
      const len = .25 * L, ax = Math.cos(dir) * len, ay = Math.sin(dir) * len, bx = -Math.sin(dir) * len * .52 * side, by = Math.cos(dir) * len * .52 * side;
      const q = new Float32Array([rx - bx, ry - by, 0, 0, rx + bx, ry + by, 0, 1, rx + ax - bx, ry + ay - by, 1, 0, rx + ax + bx, ry + ay + by, 1, 1]);
      if (scale !== 1) for (let i = 0; i < 16; i += 4) { q[i] = k.x + (q[i] - k.x) * scale; q[i + 1] = k.y + (q[i + 1] - k.y) * scale; }
      out.push(q);
    }
    return out;
  }
  const skin = k => k.art ||= art.koi(k.v, k.skin);
  const finOf = k => finSheets[k.v.id] ||= art.fin(k.v);
  // A fish under (or, when leaping, above) the water.
  function drawFish(k, opts = {}, scale = 1) {
    const c = body(k), haze = (1 - k.depth) * .34, water_ = THEMES[theme].water;
    for (const fin of pectorals(k, c, scale)) water.draw(finOf(k), fin, { haze, water: water_, ...opts });
    water.draw(skin(k), strip(c, k.len, 0, 0, scale, k.x, k.y), { haze, water: water_, ...opts });
  }
  function drawShadow(k) {
    const lift = Math.sin(Math.PI * clamp(k.leap, 0, 1)), off = (14 + 22 * k.depth + 60 * lift) * unit;
    water.draw(skin(k), strip(body(k), k.len, off * .65, off), { shadow: .42, bias: 3.2 });
  }

  // Head for somewhere well away, so that a fish crosses the pond rather than circling.
  function aim(k) {
    let best = -1;
    for (let i = 0; i < 10; i++) {
      const x = rand(.08, .92) * vw, y = rand(top + 30 * unit, vh - 50 * unit);
      // Prefer a long trip that ends away from where the others are heading.
      let open = Math.min(vw, vh) * .6;
      for (const o of koi) if (o !== k) open = Math.min(open, Math.hypot((o.tx ?? o.x) - x, (o.ty ?? o.y) - y));
      const score = open + Math.min(Math.hypot(x - k.x, y - k.y), Math.min(vw, vh) * .5) * .7;
      if (score > best) { best = score; k.tx = x; k.ty = y; }
    }
    k.tt = rand(9, 17);
  }
  function swim(k, dt, target) {
    const L = k.len;
    let gx, gy;
    k.tt -= dt;
    if (target) { gx = target.x; gy = target.y; }
    else {
      if (k.tx == null || k.tt <= 0 || Math.hypot(k.tx - k.x, k.ty - k.y) < L * 1.1) aim(k);
      gx = k.tx; gy = k.ty;
      const lead = k.lead;
      if (lead && koi.includes(lead)) {
        gx = lead.x - Math.cos(lead.a) * lead.len * .9 - Math.sin(lead.a) * k.side * L * .75;
        gy = lead.y - Math.sin(lead.a) * lead.len * .9 + Math.cos(lead.a) * k.side * L * .75;
      }
    }
    const d = Math.hypot(gx - k.x, gy - k.y) || 1;
    // A shared current bends the whole school, with a phase lag across the water.
    // Food and the hook still take precedence over the current.
    const drift = flowPhase + k.x / Math.max(1, vw) * 3.1 - k.y / Math.max(1, vh) * 2.3;
    const sway = target ? 0 : Math.sin(time * .5 + k.seed) * .24 + mid * Math.sin(drift + .29 * k.side) * .88;
    let dx = Math.cos(Math.atan2(gy - k.y, gx - k.x) + sway), dy = Math.sin(Math.atan2(gy - k.y, gx - k.x) + sway);
    // Keep a little room between neighbours and stay off the banks.
    if (!target) for (const o of koi) {
      if (o === k) continue;
      const ox = k.x - o.x, oy = k.y - o.y, gap = Math.hypot(ox, oy), room = L * .95;
      if (gap > 0 && gap < room) { const push = (1 - gap / room) * (Math.abs(o.depth - k.depth) > .45 ? .9 : 1.8); dx += ox / gap * push; dy += oy / gap * push; }
    }
    const m = L * .65;
    let banked = false;
    if (k.x < m) { dx += (m - k.x) / m * 2; banked = true; }
    if (k.x > vw - m) { dx -= (k.x - vw + m) / m * 2; banked = true; }
    if (k.y < top + m * .5) { dy += (top + m * .5 - k.y) / m * 2; banked = true; }
    if (k.y > vh - m) { dy -= (k.y - vh + m) / m * 2; banked = true; }
    const err = Math.atan2(Math.sin(Math.atan2(dy, dx) - k.a), Math.cos(Math.atan2(dy, dx) - k.a));
    // A destination tucked inside the turning circle is given up.
    if (!target && !k.lead && Math.abs(err) > 1.9 && d < L * 2.2) aim(k);
    // Kick, then glide.
    k.kickWait -= dt;
    if (k.kickWait <= 0) { k.kickWait = rand(3, 7); k.burst = Math.max(k.burst, rand(.4, .9)); }
    k.burst = Math.max(0, k.burst - dt * .5);
    let pace = L * k.pace * (.72 + level * .65 + k.burst * .8), turn = pace / (L * 1.15) * (banked ? 2.2 : 1);
    if (target) { turn = 2.6; pace = Math.min(pace * 1.7, Math.max(L * .12, d * 1.4)); }
    k.v0 += (pace - k.v0) * Math.min(1, dt * 1.6);
    k.om += (clamp(err * 1.3, -turn, turn) - k.om) * Math.min(1, dt * (target ? 8 : banked ? 4.5 : 2.2));
    k.a += k.om * dt;
    k.surge = Math.max(0, (k.surge || 0) - dt * 3.6);
    const go = k.v0 + (target ? 0 : L * (.64 + .32 * bass) * k.surge);
    k.x += Math.cos(k.a) * go * dt; k.y += Math.sin(k.a) * go * dt;
    k.amp += (.45 + k.burst * .46 + mid * .82 + k.surge * .76 - k.amp) * Math.min(1, dt * 8);
    k.phase += dt * (2 + go / L * 4.1 + mid * 3.3 + k.surge * 3.7);
    if (k.leap > 0) { k.leap += dt * 1.15; if (k.leap >= 1) { k.leap = 0; splash(k.x, k.y, 14); } }
    trail(k);
  }
  const k_follow = order => { order[1].lead = order[0]; if (koi.length > 9) order[2].lead = order[1]; };
  // Now and then a few fish fall in behind one another for a while.
  let schoolWait = 6, together = false;
  function school(dt) {
    schoolWait -= dt;
    if (schoolWait > 0 || koi.length < 4) return;
    together = !together;
    schoolWait = together ? rand(10, 16) : rand(8, 18);
    for (const k of koi) k.lead = null;
    if (!together) return;
    const order = [...koi].sort(() => Math.random() - .5);
    k_follow(order);
  }

  // ---------- shapes ----------
  function smooth(g, list) {
    const n = list.length;
    g.moveTo((list[n - 1][0] + list[0][0]) / 2, (list[n - 1][1] + list[0][1]) / 2);
    for (let i = 0; i < n; i++) { const p = list[i], q = list[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    g.closePath();
  }
  function fin(g, root, dir, len, spread, colour) {
    const x = root[0], y = root[1];
    g.fillStyle = colour; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(dir - spread) * len, y + Math.sin(dir - spread) * len, x + Math.cos(dir) * len * 1.05, y + Math.sin(dir) * len * 1.05);
    g.quadraticCurveTo(x + Math.cos(dir + spread) * len * .75, y + Math.sin(dir + spread) * len * .75, x, y);
    g.fill();
  }

  // ---------- water effects ----------
  function ripple(x, y, size = 1, delay = 0) { if (ripples.length < 40) ripples.push({ x, y, size, t: -delay }); }
  function splash(x, y, n) {
    for (let i = 0; i < 3; i++) ripple(x, y, 1.1 + i * .3, i * .16);
    for (let i = 0; i < n && drops.length < 90; i++) drops.push({ x, y, vx: rand(-110, 110) * unit, vy: rand(-110, 110) * unit, life: rand(.3, .75) });
  }
  function scatter(x, y, n) {
    for (let i = 0; i < n && food.length < 26; i++) food.push({ x: x + rand(-34, 34) * unit, y: y + rand(-34, 34) * unit, t: 0, gone: false });
    ripple(x, y, .8);
  }

  // ---------- music ----------
  // One measured frame drives fishing, tail strokes and every drawing layer.
  // No tempo clock is interpreted as bass when the player has no spectrum.
  let period = 0;
  function listen(f, dt, playing) {
    bass = LOW.n = f.bass; mid = MIDDLE.n = f.mid; high = TREBLE.n = f.high;
    level = f.energy; beatGlow = f.pulse;
    LOW.hit = f.pulse; MIDDLE.hit = Math.max(f.midAttack, MIDDLE.hit * Math.exp(-dt * 8));
    TREBLE.hit = f.shimmer;
    kick = clamp(.53 * bass + .66 * f.pulse + .36 * f.bassLift, 0, 1);
    flowPhase = (flowPhase + dt * (.23 + 1.5 * mid + .32 * level)) % TAU;
    slow += (level - slow) * Math.min(1, dt * .2);
    const moodRate = 1 - Math.exp(-dt * .09);
    for (const voice of ['bass', 'mid', 'high']) mood[voice] += (f[voice] - mood[voice]) * moodRate;
    sinceSound = f.active ? 0 : sinceSound + dt;
    source = f.valid ? 'fft' : 'none'; period = f.interval;
    hasDetail = !!f.detail;
    if (hasDetail) {
      const bins = f.detail.bands;
      for (let j = 0; j < 10; j++) {
        const i = j * 4, a = bins[i], b = bins[i+1], c = bins[i+2], d = bins[i+3];
        shoals[j] = .14 * (a+b+c+d) + .44 * Math.max(a,b,c,d);
      }
    }
    colourWater(dt);
    bloom = clamp(bloom + dt * (sinceSound < 1 ? .006 + level * .016 : -.004), .15, 1);
    if (f.beat) {
      const k = koi.length ? koi[(f.sequence * 5) % koi.length] : null;
      const x = k ? clamp(k.x, vw*.12, vw*.88) : vw*.46, y = k ? clamp(k.y, top+12, vh*.9) : vh*.48;
      pressure.x = x / Math.max(1,vw); pressure.y = y / Math.max(1,vh);
      ripple(x,y,1.8+2.4*f.beatStrength);
      if (waves.length >= 5) waves.shift();
      waves.push({ x,y,t:0,force:f.beatStrength,reach: Math.min(vw,vh) * (.23+.35*f.beatStrength) });
      if (k) { k.surge = .45+.55*f.beatStrength; k.burst = Math.max(k.burst, .44); }
      if (playing) onBeat();
    }
    // Sparkle budgets never block the continuous high-band shimmer.
    if (f.highAttack > .09 && time-lastGlint > .10 && sparks.length < 18) {
      lastGlint = time;
      for (let j = 0; j < 2; j++) sparks.push({x:rand(.11,.89)*vw,y:lerp(top,vh,rand(.14,.83)),t:0,size:rand(4,8)*unit,force:f.highAttack});
    }
  }
  function onBeat() {
    beats++;
    if (koi.length) {
      const k = pick(koi); k.burst = Math.min(1, k.burst + .4 + bass * .5);
      if (beats % 2 === 0) ripple(k.x, k.y, .7 + bass);
    }
    if (bass > .55 && beats % 4 === 0) ripple(rand(.15, .85) * vw, rand(.25, .8) * vh, 1.4);
    nibble();
  }
  const SOUND_NAMES = { bass: 'bass dày', mid: 'giai điệu', high: 'tiếng thanh cao', quiet: 'đoạn lắng' };
  const sound = () => {
    if (sinceSound > 3 || level < .3) return 'quiet';
    const b = mood.bass, m = mood.mid * 1.05, h = mood.high * 1.25;
    return b >= m && b >= h ? 'bass' : h >= m ? 'high' : 'mid';
  };
  function choose() {
    const s = sound(), weights = VARIETIES.map(v => v.weight * (v.likes === s ? (v.rare ? 2.2 : 4) : v.rare ? .25 : 1) * (book[v.id] ? 1 : 1.6));
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    return VARIETIES.find((v, i) => (roll -= weights[i]) <= 0) || VARIETIES[0];
  }

  // ---------- fishing ----------
  let rod = { state: 'idle', t: 0 };
  const dock = () => ({ x: Math.min(150 * unit, vw * .3), y: vh - Math.min(vh * .38, Math.max(vw <= 620 ? 175 : 125, vh * .15)) });
  const tip = () => { const d = dock(), a = Math.atan2(rod.y - d.y || -1, rod.x - d.x || 1), lift = rod.state === 'fight' ? 62 : 96; return { x: d.x + Math.cos(a) * lift * unit, y: d.y + Math.sin(a) * lift * unit }; };
  function cast() {
    casts++;
    rod = { state: 'cast', t: 0, x: rand(.42, .82) * vw, y: lerp(top + 70 * unit, vh - 190 * unit, rand(.1, .8)), dip: 0, nibbles: 0, fish: null };
  }
  function nibble() {
    if (rod.state !== 'bite') return;
    rod.nibbles++; rod.dip = .5; ripple(rod.x, rod.y, .5);
    const f = rod.fish, near = f && Math.hypot(f.x - rod.x, f.y - rod.y) < 26 * unit;
    if (near && rod.nibbles >= 3 && (bass > .5 || rod.nibbles >= 7)) strike();
  }
  function strike() {
    const f = rod.fish, d = dock();
    Object.assign(rod, { state: 'fight', t: 0, dip: 1, tension: .4, progress: 0, strain: 0, reach: Math.hypot(rod.x - d.x, rod.y - d.y), angle: Math.atan2(rod.y - d.y, rod.x - d.x), reeling: true, limit: Math.random() < .16 ? 1.1 : .78 });
    splash(f.x, f.y, 18);
  }
  function land() {
    const f = rod.fish, cm = Math.round(f.len / unit * .42 + rand(-4, 6));
    const r = record(f.v.id, cm);
    caught++;
    rod = { state: 'show', t: 0, fish: f, cm, fresh: r.fresh, best: r.best, x: rod.x, y: rod.y };
    splash(f.x, f.y, 24);
  }
  function release(f) {
    koi.push(f);
    f.tx = null; f.lead = null; f.burst = 1;
    // The pond stays readable: the longest-resting fish leaves first.
    if (koi.length > crowd()) koi.shift();
  }
  function fishing(dt) {
    rod.t += dt; rod.dip = Math.max(0, (rod.dip || 0) - dt * 2.5);
    if (rod.state === 'idle') { if (rod.t > 1.2) cast(); return; }
    if (rod.state === 'cast') {
      if (rod.t >= .9) {
        rod.state = 'wait'; rod.t = 0; splash(rod.x, rod.y, 8);
      }
    } else if (rod.state === 'wait') {
      if (rod.t > 1.6) {
        const from = Math.random() < .5 ? -.08 : 1.08;
        rod.fish = makeKoi(choose(), from * vw, rand(.25, .75) * vh);
        rod.fish.a = Math.atan2(rod.y - rod.fish.y, rod.x - rod.fish.x); trail(rod.fish);
        rod.state = 'bite'; rod.t = 0;
      }
    } else if (rod.state === 'bite') {
      const f = rod.fish, d = Math.hypot(f.x - rod.x, f.y - rod.y);
      if (d > 8 * unit) swim(f, dt, rod); else { f.phase += dt * 3; trail(f); }
      // Music may be silent: strike anyway so the angler never waits forever.
      if ((d < 26 * unit && rod.t > 9) || rod.t > 22) { f.x = rod.x; f.y = rod.y; strike(); }
    } else if (rod.state === 'fight') {
      const f = rod.fish, d = dock();
      const pull = .25 + level * .7 + .35 * Math.max(0, Math.sin(rod.t * 2.3)) + beatGlow * .12;
      // The angler reels in the calm moments and lets line out when the fish runs.
      if (rod.tension > rod.limit) rod.reeling = false; else if (rod.tension < .5) rod.reeling = true;
      rod.tension = clamp(rod.tension + (rod.reeling ? pull * .55 - .12 : -.5 + pull * .12) * dt, 0, 1);
      rod.progress = clamp(rod.progress + (rod.reeling ? .17 - pull * .05 : -.03) * dt, 0, 1);
      rod.strain = rod.tension > .97 ? rod.strain + dt : 0;
      const reach = lerp(rod.reach, 105 * unit, rod.progress), sway = Math.sin(rod.t * 3.1) * .22 * (1 - rod.progress) * (.5 + level);
      const x = d.x + Math.cos(rod.angle + sway) * reach, y = d.y + Math.sin(rod.angle + sway) * reach;
      const heading = Math.atan2(y - d.y, x - d.x) + Math.sin(rod.t * 7) * .6 * (1 - rod.progress * .5);
      f.x += (x - f.x) * Math.min(1, dt * 5); f.y += (y - f.y) * Math.min(1, dt * 5);
      f.a = turnTo(f.a, heading, 6 * dt); f.phase += dt * 14; f.amp = 1.3; trail(f);
      rod.x = f.x; rod.y = f.y;
      if (Math.random() < dt * 5) ripple(f.x, f.y, .9);
      if (rod.strain > 1.1) { lost++; splash(f.x, f.y, 10); release(f); rod = { state: 'idle', t: -.8 }; }
      else if (rod.progress >= 1) land();
    } else if (rod.state === 'show') {
      const f = rod.fish;
      f.phase += dt * 4;
      if (rod.t > .75) { release(f); splash(f.x, f.y, 10); rod = { state: 'idle', t: 0 }; }
    }
  }

  // ---------- the dragon gate ----------
  function rise() {
    if (dragon) return;
    dragon = { t: 0, side: Math.random() < .5 ? 1 : -1, trail: [] };
    dragonWait = 100; dragons++;
    record('rong');
  }
  function dragonAt(t) {
    // Leaps out of the water at the bottom, then coils up and across the pond.
    const u = clamp(t / 6.5, 0, 1.35), side = dragon.side;
    return { x: vw * (.5 + side * (Math.sin(u * 5.2) * .36 - u * .05)), y: vh * (1.08 - u * 1.25) + Math.sin(u * 11) * vh * .05 };
  }
  function dragonStep(dt) {
    dragonWait -= dt;
    if (!dragon) { if (dragonWait <= 0 && level > .5 && level - slow > .14) rise(); return; }
    dragon.t += dt;
    const p = dragonAt(dragon.t);
    if (dragon.t > .2 && !dragon.splashed) { dragon.splashed = true; splash(vw / 2, vh * .86, 40); }
    dragon.trail.unshift(p);
    if (dragon.trail.length > 110) dragon.trail.pop();
    if (Math.random() < dt * 14 && drops.length < 90) drops.push({ x: p.x, y: p.y, vx: rand(-60, 60), vy: rand(-20, 90), life: .8, gold: true });
    if (dragon.t > 10) dragon = null;
  }
  function drawDragon() {
    const tr = dragon.trail; if (tr.length < 6) return;
    const fade = clamp(Math.min(dragon.t * 2, (10 - dragon.t)), 0, 1), body = [];
    let run = 0;
    for (let i = 0; i < tr.length && body.length < 30; i += 1) { if (i) run += Math.hypot(tr[i].x - tr[i - 1].x, tr[i].y - tr[i - 1].y); if (run >= body.length * 13 * unit) body.push({ ...tr[i], i }); }
    ctx.globalAlpha = fade;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < body.length; i += 3) glow(body[i].x, body[i].y, 120 * unit, .13 * fade);
    ctx.globalCompositeOperation = 'source-over';
    if (body.length < 4) { ctx.globalAlpha = 1; return; }
    // One continuous serpent: flanks, belly, scales, a flame crest and two pairs of claws.
    const n = body.length, spine = body.map((p, i) => {
      const a = body[Math.max(0, i - 1)], b = body[Math.min(n - 1, i + 1)], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, tx = (a.x - b.x) / d, ty = (a.y - b.y) / d;
      const wave = Math.sin(time * 6 - i * .55) * 5 * unit * Math.min(1, i / 6);
      return { x: p.x - ty * wave, y: p.y + tx * wave, a: Math.atan2(ty, tx), nx: -ty, ny: tx, w: (27 - 23 * Math.pow(i / n, 1.4)) * unit };
    });
    for (let i = 2; i < n - 1; i += 2) {
      const p = spine[i];
      fin(ctx, [p.x, p.y], p.a + Math.PI + .25 * Math.sin(time * 9 + i), p.w * 2.5, .55, '#ff5a2acc');
    }
    for (const i of [6, 17]) if (i < n) for (const side of [-1, 1]) {
      const p = spine[i], x = p.x + p.nx * side * p.w, y = p.y + p.ny * side * p.w, dir = p.a + side * (1.9 + .35 * Math.sin(time * 5 + i)), L = 30 * unit;
      const ex = x + Math.cos(dir) * L, ey = y + Math.sin(dir) * L;
      ctx.lineCap = 'round'; ctx.strokeStyle = '#e99a1c'; ctx.lineWidth = 9 * unit; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#fff0c2'; ctx.lineWidth = 2.6 * unit; ctx.beginPath();
      for (const c of [-.7, 0, .7]) { ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(dir + c) * 14 * unit, ey + Math.sin(dir + c) * 14 * unit); }
      ctx.stroke();
    }
    const edge = (p, k) => [p.x + p.nx * p.w * k, p.y + p.ny * p.w * k];
    const band = (from, to, colour) => {
      ctx.fillStyle = colour; ctx.beginPath(); smooth(ctx, [...spine.map(p => edge(p, from)), ...spine.map(p => edge(p, to)).reverse()]); ctx.fill();
    };
    ctx.save(); ctx.translate(26 * unit, 44 * unit); ctx.globalAlpha = fade * .32; band(1.15, -1.15, '#000'); ctx.restore();
    band(1.1, -1.1, '#6d2c06'); band(1, -1, '#d9820f'); band(.78, -.78, '#f4a81c'); band(.52, -.52, '#ffc63a'); band(.26, -.26, '#ffe07a'); band(.08, -.08, '#fff6c4');
    ctx.strokeStyle = '#a4540c99'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 1; i < n - 2; i++) for (const k of [-.55, 0, .55]) {
      const p = spine[i], [x, y] = edge(p, k), r = p.w * .34;
      ctx.moveTo(x + Math.cos(p.a + 1.9) * r, y + Math.sin(p.a + 1.9) * r); ctx.arc(x, y, r, p.a + 1.9, p.a + 4.4);
    }
    ctx.stroke();
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const p = spine[1], a = p.a + Math.PI + (i - 4) * .27, L = (44 + (i % 2) * 22) * unit, wag = Math.sin(time * 7 + i) * 9 * unit;
      const [x, y] = [p.x + p.nx * (i - 4) * p.w * .2, p.y + p.ny * (i - 4) * p.w * .2];
      ctx.strokeStyle = i % 2 ? '#ff6a2ecc' : '#ffd873dd'; ctx.lineWidth = (i % 2 ? 7 : 4) * unit;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * L * .6 + p.nx * wag, y + Math.sin(a) * L * .6 + p.ny * wag, x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke();
    }
    const end = spine[n - 1];
    for (const c of [-.6, 0, .6]) fin(ctx, [end.x, end.y], end.a + Math.PI + c + .2 * Math.sin(time * 7), 44 * unit, .35, '#ff6a32dd');
    const h = body[0], q = body[1] || h, a = Math.atan2(h.y - q.y, h.x - q.x), R = 34 * unit;
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(a);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fff0c2'; ctx.lineWidth = 3 * unit;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(R * 1.1, side * R * .35); ctx.bezierCurveTo(R * 2, side * R * 1.4, R * .4, side * R * (1.6 + .3 * Math.sin(time * 6)), -R * 1.2, side * R * 1.9); ctx.stroke();
      ctx.lineWidth = 6 * unit; ctx.beginPath(); ctx.moveTo(-R * .1, side * R * .55); ctx.quadraticCurveTo(-R, side * R * .8, -R * 1.5, side * R * 1.35); ctx.moveTo(-R * .9, side * R * .9); ctx.lineTo(-R * 1.7, side * R * .65); ctx.stroke(); ctx.lineWidth = 3 * unit;
      fin(ctx, [-R * .3, side * R * .5], Math.PI - side * .8, R * 1.5, .6, '#ff6a32');
    }
    const skull = ctx.createRadialGradient(R * .3, -R * .2, 2, R * .2, 0, R * 1.4);
    skull.addColorStop(0, '#fff0a0'); skull.addColorStop(.55, '#ffb726'); skull.addColorStop(1, '#a04d08');
    ctx.fillStyle = skull; ctx.beginPath(); ctx.moveTo(R * 1.55, 0); ctx.quadraticCurveTo(R * 1.3, -R * .7, R * .2, -R * .75); ctx.quadraticCurveTo(-R * .7, -R * .7, -R * .6, 0); ctx.quadraticCurveTo(-R * .7, R * .7, R * .2, R * .75); ctx.quadraticCurveTo(R * 1.3, R * .7, R * 1.55, 0); ctx.fill();
    for (const side of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R * .55, side * R * .38, R * .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#c01818'; ctx.beginPath(); ctx.arc(R * .62, side * R * .38, R * .1, 0, TAU); ctx.fill(); }
    for (const side of [-1, 1]) { ctx.fillStyle = '#7a3305'; ctx.beginPath(); ctx.arc(R * 1.3, side * R * .18, R * .08, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#8a3d06'; ctx.lineWidth = 2 * unit; ctx.beginPath(); ctx.moveTo(R * .95, 0); ctx.lineTo(-R * .3, 0); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------- scene control ----------
  const crowd = () => Math.round(clamp(vw * vh / 60000, 8, 14));
  function step(dt) {
    themeTime += dt; themeFade = Math.max(0, themeFade - dt * .25);
    if (themeTime > 150) { themeTime = 0; theme = (theme + 1) % THEMES.length; themeFade = 1; }
    // One fish to a pellet, so feeding never piles the whole pond into one spot.
    for (const f of food) f.taken = false;
    for (const k of koi) {
      let target = null, best = 250 * unit;
      for (const f of food) { if (f.gone || f.taken) continue; const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < best) { best = d; target = f; } }
      if (target) target.taken = true;
      if (target && best < 14 * unit + k.len * .06) { target.gone = true; ripple(target.x, target.y, .45); target = null; }
      swim(k, dt, target);
    }
    school(dt);
    fishing(dt);
    dragonStep(dt);
    for (const f of food) f.t += dt;
    food = food.filter(f => !f.gone && f.t < 14);
    for (const d of drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - dt * 2; d.vy *= 1 - dt * 2; d.life -= dt; }
    drops = drops.filter(d => d.life > 0);
    for (const p of petals) {
      p.x += (p.vx + Math.sin(time * .7 + p.p) * 6) * dt; p.y += (p.vy + bass * 8) * dt; p.a += p.spin * dt;
      if (p.y > vh + 20 || p.x > vw + 20 || p.x < -20) { p.x = rand(0, vw); p.y = -12; }
    }
    if (tag && (tag.t += dt) > 4) tag = null;
  }

  // ---------- drawing ----------
  function glow(x, y, size, alpha) { if (alpha > .01) { const a = ctx.globalAlpha; ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(glowSprite, x - size / 2, y - size / 2, size, size); ctx.globalAlpha = a; } }
  function label(text, x, y, size, colour, weight = 700, align = 'center') {
    ctx.font = `${weight} ${size}px system-ui,sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size * .2); ctx.strokeStyle = '#02121bb0'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
    ctx.fillStyle = colour; ctx.fillText(text, x, y);
  }
  function panel(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  const padPlace = p => ({ y: p.y + Math.sin(time * .7 + p.p) * 3 * unit, a: p.a + Math.sin(time * .3 + p.p) * .09, size: p.r * unit * (256 / 111) * (1 + kick * .085) });
  function quad(x, y, size, a) {
    const c = Math.cos(a) * size / 2, s = Math.sin(a) * size / 2;
    return new Float32Array([x - c + s, y - s - c, 0, 0, x + c + s, y + s - c, 1, 0, x - c - s, y - s + c, 0, 1, x + c - s, y + s + c, 1, 1]);
  }
  function oval(x, y, long, wide, a) {
    const c = Math.cos(a), s = Math.sin(a), lx = c * long, ly = s * long, wx = -s * wide, wy = c * wide;
    return new Float32Array([x - lx - wx, y - ly - wy, 0, 0, x + lx - wx, y + ly - wy, 1, 0, x - lx + wx, y - ly + wy, 0, 1, x + lx + wx, y + ly + wy, 1, 1]);
  }
  // The melody lights every fish from below.
  function drawHalo(k) {
    const strength = MIDDLE.n * .9 + MIDDLE.hit * .4;
    if (strength < .04) return;
    const p = k.spine[5];
    const halo = oval(p.x, p.y, k.len * .82, k.len * .4, k.a), heart = oval(p.x, p.y, k.len * .6, k.len * .26, k.a);
    water.draw(glowSprite, halo, { glow: MIDDLE.rgb, alpha: Math.min(1, strength) });
    water.draw(glowSprite, heart, { glow: MIDDLE.rgb, alpha: Math.min(1, strength) * .5 });
  }
  // Everything below the surface, then the surface itself.
  // Tint only the pond bed, before fish, shadows and floating plants.
  // Smooth the spectral mix separately from the faster beat ripples.
  const tint = { rgb: [.05,.2,.17], opacity: 0 };
  function colourWater(dt) {
    const lo = LOW.n ** 2, md = MIDDLE.n ** 2, hi = TREBLE.n ** 2;
    const sum = lo + md + hi;
    const mix = 1 - Math.exp(-dt * 4.5);
    if (sum > .001) {
      const colour = [
        (.52*lo + .015*md + .21*hi) / sum,
        (.13*lo + .48*md + .23*hi) / sum,
        (.055*lo + .36*md + .72*hi) / sum
      ];
      for (let i=0; i<3; i++) tint.rgb[i] += (colour[i] - tint.rgb[i]) * mix;
    }
    const strength = Math.min(.48, Math.sqrt(sum) * .43 + kick * .09);
    tint.opacity += (strength - tint.opacity) * (1 - Math.exp(-dt * (strength > tint.opacity ? 8 : 3)));
  }
  function drawWater() {
    const t = THEMES[theme];
    if (!water) {
      const g = waterCanvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(floor(theme), 0, 0, vw, vh);
      g.fillStyle = 'rgba(' + tint.rgb.map(v => Math.round(255*v)).join(',') + ',' + tint.opacity + ')';
      g.fillRect(0,0,vw,vh);
      for (const k of swimmers()) { g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.drawImage(skin(k), -k.len * (1.06 / 1), -k.len * art.HALF, k.len * (art.S1 - art.S0), k.len * art.HALF * 2); g.restore(); }
      return;
    }
    const full = new Float32Array([0, 0, 0, 0, vw, 0, 1, 0, 0, vh, 0, 1, vw, vh, 1, 1]);
    water.begin();
    water.draw(floor(theme), full, { water:tint.rgb, haze:tint.opacity, kind: 'image' });
    if (themeFade > 0) water.draw(floor((theme + THEMES.length - 1) % THEMES.length), full, { water:tint.rgb, haze:tint.opacity, kind: 'image', alpha: themeFade });
    const list = swimmers().sort((a, b) => a.depth - b.depth);
    for (const k of list) drawShadow(k);
    for (const k of list) if (!k.leap) drawHalo(k);
    for (const k of list) if (!k.leap) drawFish(k);
    for (const p of shownPads()) { const q = padPlace(p); water.draw(padSheets[p.kind], quad(p.x + 22 * unit, q.y + 34 * unit, q.size, q.a), { shadow: .4, bias: 2.4 }); }
    const rings = ripples.filter(r => r.t >= 0).map(r => [r.x, r.y, (8 + r.t * 74 * r.size) * unit, (1 - r.t) * Math.min(1.2, r.size)]);
    water.surface(causticSheet, { time, unit, beat: beatGlow, kick, flow: flowPhase,
      origin: pressure, mid, high, sky:t.sky, light:t.light, ripples:rings });
    for (const k of list) if (k.leap) drawFish(k, { haze: 0 }, 1 + Math.sin(Math.PI * clamp(k.leap, 0, 1)) * .3);
  }
  function swimmers() {
    const list = rod.fish ? [...koi, rod.fish] : [...koi];
    return list;
  }
  const shownPads = () => pads;
  function drawPads() {
    for (const p of shownPads()) {
      const q = padPlace(p);
      ctx.save(); ctx.translate(p.x, q.y); ctx.rotate(q.a); ctx.drawImage(padSheets[p.kind], -q.size / 2, -q.size / 2, q.size, q.size); ctx.restore();
      if (!p.flower) continue;
      const R = p.r * unit * p.flower * (.5 + bloom * .34 + kick * .07 + TREBLE.n * .09), x = p.x + p.r * unit * .2, y = q.y - p.r * unit * .18;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#00140d40'; ctx.beginPath(); ctx.arc(R * .18, R * .26, R * .8, 0, TAU); ctx.fill();
      ctx.rotate(p.p + Math.sin(time * .2 + p.p) * .08); ctx.drawImage(lotusSheet, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
      ctx.globalCompositeOperation = 'lighter'; glow(0, 0, R * 3, TREBLE.n * .26 + TREBLE.hit * .14); ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }
  }
  function drawAngler() {
    const d = dock(), u = unit;
    ctx.save(); ctx.translate(0, d.y);
    ctx.fillStyle = '#0005'; panel(-20, -28 * u, d.x + 66 * u, 82 * u, 10 * u, '#00000055');
    for (let i = 0; i < 4; i++) {
      const y = (-40 + i * 20) * u, w = d.x + (i % 2 ? 40 : 34) * u, wood = ctx.createLinearGradient(0, y, 0, y + 19 * u);
      wood.addColorStop(0, '#b98a5a'); wood.addColorStop(.5, '#8d6039'); wood.addColorStop(1, '#5e3c22');
      panel(-12, y, w + 12, 18.5 * u, 4 * u, wood, '#3a2412');
      ctx.strokeStyle = '#3a241266'; ctx.lineWidth = 1; ctx.beginPath();
      for (let j = 0; j < 3; j++) { const gx = w * (.12 + j * .3 + i * .05); ctx.moveTo(gx, y + (5 + j * 4) * u); ctx.quadraticCurveTo(gx + 16 * u, y + (3 + j * 4) * u, gx + 34 * u, y + (6 + j * 4) * u); }
      ctx.stroke();
      ctx.fillStyle = '#2b1a0c'; ctx.beginPath(); ctx.arc(w - 8 * u, y + 9 * u, 2 * u, 0, TAU); ctx.fill();
    }
    ctx.restore();
    const t = tip(), aim_ = Math.atan2(t.y - d.y, t.x - d.x);
    ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(d.x + 8 * u, d.y + 14 * u, 30 * u, 26 * u, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(aim_);
    const shirt = ctx.createRadialGradient(4 * u, -8 * u, 2, -4 * u, 0, 32 * u);
    shirt.addColorStop(0, '#5a8fb4'); shirt.addColorStop(1, '#1d405e');
    ctx.fillStyle = shirt; ctx.beginPath(); ctx.ellipse(-5 * u, 0, 21 * u, 30 * u, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#2b5678'; ctx.lineWidth = 11 * u; ctx.beginPath(); ctx.moveTo(-3 * u, side * 23 * u); ctx.lineTo(14 * u, side * 17 * u); ctx.stroke();
      ctx.strokeStyle = '#e3ae83'; ctx.lineWidth = 7 * u; ctx.beginPath(); ctx.moveTo(14 * u, side * 17 * u); ctx.lineTo(31 * u, side * 3 * u); ctx.stroke();
    }
    ctx.restore();
    // Nón lá seen from above, lit from the upper left.
    const hx = d.x - 4 * u, hy = d.y, R = 25 * u, hat = ctx.createRadialGradient(hx - 9 * u, hy - 10 * u, 1, hx, hy, R);
    hat.addColorStop(0, '#fff3cc'); hat.addColorStop(.55, '#e2c47e'); hat.addColorStop(1, '#a98545');
    ctx.fillStyle = hat; ctx.beginPath(); ctx.arc(hx, hy, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8c6b3466'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * R, hy + Math.sin(a) * R); }
    for (const r of [.3, .55, .78, 1]) { ctx.moveTo(hx + R * r, hy); ctx.arc(hx, hy, R * r, 0, TAU); }
    ctx.stroke();
    // Rod and line.
    const bend = rod.state === 'fight' ? rod.tension : 0;
    const rodPath = () => { ctx.beginPath(); ctx.moveTo(d.x + Math.cos(aim_) * 16 * u, d.y + Math.sin(aim_) * 16 * u); ctx.quadraticCurveTo(lerp(d.x, t.x, .6) - Math.sin(aim_) * bend * 24 * u, lerp(d.y, t.y, .6) + Math.cos(aim_) * bend * 24 * u, t.x, t.y); };
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 4.6 * u; rodPath(); ctx.stroke();
    ctx.strokeStyle = '#e8c683'; ctx.lineWidth = 2.6 * u; rodPath(); ctx.stroke();
    if (rod.state === 'idle' || rod.state === 'show') return;
    let fx = rod.x, fy = rod.y, lift = 0;
    if (rod.state === 'cast') { const q = clamp(rod.t / .9, 0, 1); fx = lerp(t.x, rod.x, q); fy = lerp(t.y, rod.y, q); lift = Math.sin(Math.PI * q) * 90 * u; }
    ctx.strokeStyle = rod.state === 'fight' && rod.tension > .8 ? '#ff9c86' : '#ffffffa0'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(lerp(t.x, fx, .5), lerp(t.y, fy, .5) - lift * 1.4 + (rod.state === 'fight' ? 0 : 26 * u), fx, fy - lift); ctx.stroke();
    if (rod.state !== 'fight') {
      const bob = rod.state === 'cast' ? 0 : Math.sin(time * 3) * 2 * u + rod.dip * 7 * u, r = 8 * u * (1 - rod.dip * .5), by = fy - lift + bob;
      ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.arc(fx + 4 * u, fy + 8 * u, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.arc(fx, by, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8412f'; ctx.beginPath(); ctx.arc(fx, by - r * .2, r * .7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff9'; ctx.beginPath(); ctx.arc(fx - r * .25, by - r * .45, r * .2, 0, TAU); ctx.fill();
    }
  }
  // The fish's own skin, laid flat and facing right, for the collection.
  function portrait(g, k, cx, cy, width, ghost) {
    const ppl = width / (art.S1 - art.S0), h = ppl * art.HALF * 2, fin = finOf(k), L = ppl;
    const flat = art.sheet(512, 256), f = flat.getContext('2d'), scale = 512 / width;
    f.translate(256, 128); f.scale(-scale, scale);
    for (const side of [-1, 1]) {
      f.save(); f.translate(-width / 2 + (.25 - art.S0) * ppl, side * art.width(.25) * L * .82); f.rotate(side * .95);
      f.drawImage(fin, 0, -.125 * L, .25 * L, .25 * L); f.restore();
    }
    f.drawImage(skin(k), -width / 2, -h / 2, width, h);
    if (ghost) { f.globalCompositeOperation = 'source-in'; f.setTransform(1, 0, 0, 1, 0, 0); f.fillStyle = '#04141c'; f.fillRect(0, 0, 512, 256); }
    g.drawImage(flat, cx - width / 2, cy - width / 4, width, width / 2);
  }
  function ring(x, y, r, colour, width) { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
  // Curved shards of reflected light, not an equalizer pasted onto the pond.
  // With a v1 three-band host there are just three strokes, one per real band.
  function drawCurrent() {
    if (Math.max(level,bass,mid,high) < .012) return;
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
    const n=hasDetail?10:3;
    for(let j=0;j<n;j++){
      const a=hasDetail?shoals[j]:BANDS[j].n;
      if(a<.023)continue;
      const slot=hasDetail?j:[1,5,8][j], t=slot/9, ph=flowPhase+slot*1.44;
      const x=vw*(.12+((slot*.618034+.08)%1)*.73), y=vh*(.19+((slot*.381967+.17)%1)*.62);
      const len=Math.min(vw,vh)*(.042+.116*a)*(1+.34*mid);
      const bend=(Math.sin(ph)*.30-.14+mid*.23)*len;
      ctx.strokeStyle=t<.34?'#eac18b':t<.69?'#81d8b9':'#bbebe7';
      ctx.globalAlpha=Math.min(.58,a*(.29+.33*high)+a*beatGlow*.17);
      ctx.lineWidth=(.85+(1-t)*1.4+a*2.3)*unit;
      ctx.beginPath(); ctx.moveTo(x-len*.62,y+bend);
      ctx.bezierCurveTo(x-len*.15,y-len*.21-bend,x+len*.2,y+bend*.45,x+len*.62,y-len*.18);
      ctx.stroke();
    }
    // Two thin, turning wake crests behind each tail. Geometry reacts to mids;
    // high notes catch the edges. Never move a fish away from the user's bait.
    if(mid+.48*high>.055){
      const count=Math.min(koi.length,9);
      for(let i=0;i<count;i++) {
        const k=koi[i],tail=k.spine[N-1],next=k.spine[N-2];
        const d=Math.max(1,Math.hypot(tail.x-next.x,tail.y-next.y));
        const tx=(tail.x-next.x)/d,ty=(tail.y-next.y)/d,nx=-ty,ny=tx;
        const local=hasDetail?shoals[(i*3+4)%10]:mid;
        const reach=k.len*(.13+.46*mid+.19*local), fan=k.len*(.055+.075*mid);
        const bend=Math.sin(flowPhase+k.seed)*reach*.27*mid;
        ctx.globalAlpha=Math.min(.55,(.29*mid+.23*local+.13*high)*(.56+.44*k.depth));
        ctx.strokeStyle='#a6e8d9';ctx.lineWidth=(.8+.9*high)*unit;ctx.beginPath();
        for(let side=-1;side<=1;side+=2){
          const x=tail.x+nx*side*fan*.32,y=tail.y+ny*side*fan*.32;
          ctx.moveTo(x,y);ctx.quadraticCurveTo(x+tx*reach*.48+nx*(bend+side*fan),
            y+ty*reach*.48+ny*(bend+side*fan),x+tx*reach+nx*(.55*bend+side*fan*1.35),
            y+ty*reach+ny*(.55*bend+side*fan*1.35));
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawMusic() {
    ctx.globalCompositeOperation = 'lighter';
    for (const w of waves) {
      const r = w.reach * (1 - (1 - w.t) * (1 - w.t)), a = (1 - w.t) * (1 - w.t * .4) * (.35 + .65*w.force);
      ctx.strokeStyle = LOW.colour;
      ctx.globalAlpha = a * .16; ctx.lineWidth = (5+9*w.force)*unit; ctx.beginPath(); ctx.ellipse(w.x,w.y,r,r*.78,-.18,0,TAU); ctx.stroke();
      ctx.globalAlpha = a * .68; ctx.lineWidth = (1.2+1.4*w.force)*unit; ctx.beginPath(); ctx.ellipse(w.x,w.y,r,r*.78,-.18,Math.PI*.88,Math.PI*1.84); ctx.stroke();
    }
    ctx.fillStyle = TREBLE.colour;
    for (const p of sparks) {
      const a = Math.sin(Math.PI * p.t) * (.38 + .62*p.force), s = p.size * (.5 + a * .7);
      ctx.globalAlpha = a; glow(p.x, p.y, s * 3.4, a * .7); ctx.globalAlpha = a;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - s);
      for (const [x, y] of [[s, 0], [0, s], [-s, 0], [0, -s]]) ctx.quadraticCurveTo(p.x, p.y, p.x + x, p.y + y);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Fireflies that swell with the high notes.
    ctx.fillStyle = '#d9f0ff';
    for (let i = 0; i < 14; i++) {
      const x = (i * .618 % 1) * vw + Math.sin(time * .4 + i) * 40, y = (i * .377 % 1) * vh + Math.cos(time * .5 + i * 2) * 30;
      const a = (theme === 2 ? .3 : .08) + TREBLE.n * .7 * (.6 + .4 * Math.sin(time * 7 + i));
      glow(x, y, (10 + TREBLE.n * 34) * unit, a); ctx.globalAlpha = Math.min(1, a * 1.5); ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function render() {
    drawWater();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    const t = THEMES[theme];
    for (const f of food) { ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.arc(f.x + 5 * unit, f.y + 8 * unit, 4 * unit, 0, TAU); ctx.fill(); ctx.fillStyle = '#c97b30'; ctx.beginPath(); ctx.arc(f.x, f.y, 4 * unit, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffdd99'; ctx.beginPath(); ctx.arc(f.x - unit, f.y - 1.2 * unit, 1.5 * unit, 0, TAU); ctx.fill(); }
    drawCurrent();
    drawMusic();
    drawPads();
    for (const p of petals) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      ctx.fillStyle = theme === 2 ? '#dbe8ffaa' : '#ffcddcd8'; ctx.beginPath(); ctx.moveTo(-7 * unit, 0); ctx.bezierCurveTo(-3 * unit, -6 * unit, 7 * unit, -4 * unit, 7 * unit, 0); ctx.bezierCurveTo(7 * unit, 4 * unit, -3 * unit, 6 * unit, -7 * unit, 0); ctx.fill(); ctx.restore();
    }
    drawAngler();
    ctx.globalCompositeOperation = 'lighter';
    for (const d of drops) { ctx.globalAlpha = Math.min(1, d.life * 2); ctx.fillStyle = d.gold ? '#ffd15c' : t.ink; ctx.beginPath(); ctx.arc(d.x, d.y, (d.gold ? 4 : 2.2) * unit, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (dragon) drawDragon();
    if (tag) { const k = tag.koi; label(`${k.v.name} · ${Math.round(k.len / unit * .4)} cm`, clamp(k.x, 90, vw - 90), Math.max(top + 20, k.y - 34 * unit), 17, '#ffe08a'); }
  }

  // ---------- controls ----------
  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('bookButton').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    relayout();
  };
  canvas.addEventListener('click', e => {
    if (!document.body.classList.contains('chill')) return;
    if (document.body.classList.contains('cinema')) { document.body.classList.remove('cinema'); relayout(); return; }
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const hit = koi.find(k => k.spine.some(p => Math.hypot(p.x - x, p.y - y) < k.len * .13));
    if (hit) { tag = { koi: hit, t: 0 }; hit.burst = 1; } else scatter(x, y, 5);
  });
  $('bookButton').onclick = () => {
    const list = $('bookList');
    list.textContent = '';
    for (const v of [...VARIETIES, DRAGON]) {
      const item = document.createElement('li'), mine = book[v.id], pic = art.sheet(280, 128), g = pic.getContext('2d');
      g.setTransform(2, 0, 0, 2, 0, 0);
      if (v === DRAGON) { g.font = '40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mine ? '#ffd166' : '#04141c'; g.fillText('龍', 70, 34); }
      else portrait(g, makeKoi(v, 0, 0), 70, 32, 132, !mine);
      const name = document.createElement('b'), info = document.createElement('small');
      name.textContent = mine ? v.name : '???';
      info.textContent = !mine ? (v === DRAGON ? 'Đợi nhạc bùng nổ' : `Thích ${SOUND_NAMES[v.likes]}`) : v === DRAGON ? `Đã gặp ${mine.n} lần` : `${mine.n} con · to nhất ${mine.cm} cm`;
      item.className = mine ? '' : 'unknown';
      item.append(pic, name, info);
      list.append(item);
    }
    $('bookTitle').textContent = `Sổ cá · ${known()}/${VARIETIES.length + 1}`;
    $('book').hidden = false;
  };
  $('bookClose').onclick = () => { $('book').hidden = true; };

  // Stagger skin generation and texture uploads over the first frames.
  let arrivals = [];
  function fill() {
    causticSheet = art.caustic(); glowSprite = paintGlow(); lotusSheet = art.lotus();
    padSheets = [art.pad(11, 112), art.pad(29, 128), art.pad(47, 98)];
    const spots = [[.07, .2, 70, 1], [.2, .17, 40, 0], [.04, .29, 34, 0], [.93, .36, 62, .9], [.86, .45, 32, 0], [.05, .66, 46, 0], [.94, .76, 74, 1], [.8, .82, 40, 0], [.93, .9, 34, 0], [.6, .97, 52, .8], [.46, .99, 30, 0]];
    pads = spots.map(([x, y, r, flower], i) => ({ x: x * vw, y: y * vh, r, flower, a: rand(0, TAU), p: rand(0, TAU), kind: i % 3 }));
    petals = Array.from({ length: 10 }, () => ({ x: rand(0, vw), y: rand(0, vh), vx: rand(-4, 8), vy: rand(5, 14), a: rand(0, TAU), spin: rand(-.5, .5), p: rand(0, TAU) }));
    // A few house fish, plus one of each variety caught before.
    const mine = VARIETIES.filter(v => book[v.id]);
    const starters = ['kohaku', 'sanke', 'ogon', 'showa', 'kohaku', 'asagi', 'platinum', 'benigoi', 'chagoi'].map(id => BY_ID[id]);
    const list = [...starters.slice(0, Math.max(6, crowd() - mine.length)), ...[...mine].sort(() => Math.random() - .5)].slice(0, crowd());
    arrivals = list.map((v, i) => () => makeKoi(v, (.15 + .7 * (i * .618 % 1)) * vw, (.2 + .65 * (i * .755 % 1)) * vh));
    koi = arrivals.splice(0, 3).map(create => create());
  }
  function advance(dt, now, playing) {
    time += dt;
    const raw = window.fjordOutput?.sample() ?? null;
    const f = motion.update(raw, dt, now);
    listen(f,dt,playing);
    // Ripples and wavefronts cross the same surface in the shop window and play mode.
    for (const w of waves) w.t += dt * 1.7;
    waves = waves.filter(w => w.t < 1);
    for (const p of sparks) p.t += dt * 1.8;
    sparks = sparks.filter(p => p.t < 1);
    for (const r of ripples) r.t += dt * .75;
    ripples = ripples.filter(r => r.t < 1);
    if (playing) step(dt); else for (const k of koi) swim(k, dt);
  }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    pace((now - last) / 1000);
    last = now;
    if (++frameNo % 15 === 0) relayout();
    if (arrivals.length && frameNo % 2 === 0) koi.push(arrivals.shift()());
    advance(dt, now / 1000, document.body.classList.contains('chill'));
    render();
  }
  addEventListener('resize', relayout);
  function boot() {
    if (!canvas.clientWidth || !canvas.clientHeight) return requestAnimationFrame(boot);
    relayout();
    fill();
    bookLabel();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(boot);
  // Pond diagnostics.
  window.beatGame = {
    step: dt => advance(dt,performance.now()/1000,true),
    dragon: () => { rise(); },
    frame: dt => { advance(dt,performance.now()/1000,true); render(); },
    fish: () => koi.map(k => ({ x: k.x, y: k.y, a: k.a, len: k.len })),
    textures: () => water ? water.textures() : -1,
    stats: () => ({ source, quality, bands: BANDS.map(b => +b.n.toFixed(2)), mode: 'fish', theme, fish: koi.length, casts, caught, lost, rod: rod.state, species: known(), period: +period.toFixed(2), beats, dragons, food: food.length, ripples: ripples.length, drops: drops.length,
      out: koi.filter(k => !(k.x > -200 && k.x < vw + 200 && k.y > -200 && k.y < vh + 200)).length })
  };
})();
