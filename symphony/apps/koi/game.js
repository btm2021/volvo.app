// Hồ Koi: a koi pond seen from above that plays itself and follows the music.
// Three scenes share one pond: watching, fishing and feeding on the beat.
// Only the list of fish you have caught is kept, in this browser.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2;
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
  const MODE_NAMES = { view: 'Ngắm cá', fish: 'Câu cá', beat: 'Theo nhịp' };
  let vw = 0, vh = 0, dpr = 1, unit = 1, top = 120, sized = false;
  let koi = [], food = [], ripples = [], drops = [], petals = [], pads = [], texts = [];
  let chosen = 'auto', mode = 'view', modeTime = 0, modeFade = 0;
  let time = 0, frameNo = 0, beats = 0, lastBeat = -9, beatGlow = 0, bloom = .2;
  let bass = 0, mid = 0, high = 0, level = 0, slow = 0, mood = { bass: .3, mid: .3, high: .3 };
  let theme = 0, themeTime = 0, themeFade = 0, sinceSound = 9, dragon = null, dragonWait = 25, dragons = 0, foodAuto = 4, tag = null;
  let casts = 0, caught = 0, lost = 0;

  // ---------- layout and painted layers ----------
  const THEMES = [
    { name: 'Ban mai', a: '#1d6b6a', b: '#0c3b45', stone: [160, 22, 30], light: '#d8fff0', glow: '#ffe7b0' },
    { name: 'Hoàng hôn', a: '#59445c', b: '#20243f', stone: [255, 16, 30], light: '#ffc9a0', glow: '#ff9c6a' },
    { name: 'Đêm trăng', a: '#10324f', b: '#061426', stone: [215, 28, 22], light: '#a8d4ff', glow: '#bcd8ff' }
  ];
  const floors = new Map();
  let caustic = null, padSprites = [], glowSprite = null;
  function sheet(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function floor(i) {
    if (floors.has(i)) return floors.get(i);
    const t = THEMES[i], c = sheet(vw * dpr, vh * dpr), g = c.getContext('2d'), r = seeded(77);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const water = g.createRadialGradient(vw * .5, vh * .45, 0, vw * .5, vh * .45, Math.max(vw, vh) * .75);
    water.addColorStop(0, t.a); water.addColorStop(1, t.b);
    g.fillStyle = water; g.fillRect(0, 0, vw, vh);
    const [h, s, l] = t.stone;
    const stone = (x, y, rx, ry, light, alpha) => {
      g.globalAlpha = alpha;
      g.fillStyle = '#000a'; g.beginPath(); g.ellipse(x + rx * .18, y + ry * .3, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = `hsl(${h + r() * 30 - 15},${s}%,${light}%)`; g.beginPath(); g.ellipse(x, y, rx, ry, (r() - .5), 0, TAU); g.fill();
      g.fillStyle = `hsla(${h},${s}%,${light + 16}%,.35)`; g.beginPath(); g.ellipse(x - rx * .22, y - ry * .28, rx * .5, ry * .36, -.4, 0, TAU); g.fill();
    };
    for (let k = 0; k < vw * vh / 2400; k++) { const rr = (2 + r() * 9) * unit; stone(r() * vw, r() * vh, rr, rr * (.6 + r() * .35), l * .75 + r() * 10, .28); }
    // Rocks around the rim frame the pond.
    const rim = (n, at) => { for (let k = 0; k < n; k++) { const rr = (18 + r() * 30) * unit, [x, y] = at((k + r() * .6) / n); stone(x, y, rr, rr * (.65 + r() * .3), l + r() * 12, .96); } };
    const nx = Math.ceil(vw / (42 * unit)), ny = Math.ceil(vh / (42 * unit));
    rim(nx, u => [u * vw, -8 * unit]); rim(nx, u => [u * vw, vh + 8 * unit]); rim(ny, u => [-10 * unit, u * vh]); rim(ny, u => [vw + 10 * unit, u * vh]);
    g.globalAlpha = 1;
    floors.set(i, c);
    return c;
  }
  function paintCaustic() {
    const S = 256, c = sheet(S, S), g = c.getContext('2d'), r = seeded(5);
    g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (let k = 0; k < 70; k++) {
      const x = r() * S, y = r() * S, rad = 12 + r() * 30, a = r() * TAU;
      g.globalAlpha = .12 + r() * .25; g.lineWidth = 1 + r() * 2;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(x + ox, y + oy, rad, a, a + 1.6); g.stroke(); }
    }
    return c;
  }
  function paintPad(hue) {
    const R = 64, c = sheet(R * 2.3, R * 2.3), g = c.getContext('2d');
    g.translate(R * 1.15, R * 1.15);
    const fill = g.createRadialGradient(-R * .3, -R * .3, 4, 0, 0, R);
    fill.addColorStop(0, `hsl(${hue},48%,42%)`); fill.addColorStop(1, `hsl(${hue + 14},55%,22%)`);
    g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, .22, TAU - .22); g.closePath(); g.fill();
    g.strokeStyle = `hsla(${hue - 10},60%,70%,.35)`; g.lineWidth = 1.6;
    for (let a = .5; a < TAU - .3; a += .55) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .1) * R * .5, Math.sin(a + .1) * R * .5, Math.cos(a) * R * .93, Math.sin(a) * R * .93); g.stroke(); }
    return c;
  }
  function paintGlow() {
    const c = sheet(64, 64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fff'); f.addColorStop(.3, '#fff6'); f.addColorStop(1, '#fff0');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    return c;
  }
  function relayout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5), w = canvas.clientWidth, h = canvas.clientHeight;
    const cinema = document.body.classList.contains('cinema'), nav = $('modes');
    top = cinema ? 8 : nav.hidden ? 70 : Math.max(70, nav.getBoundingClientRect().bottom);
    if (w === vw && h === vh && ratio === dpr) return;
    const sx = sized ? w / vw : 1, sy = sized ? h / vh : 1;
    vw = w; vh = h; dpr = ratio;
    canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
    unit = clamp(Math.min(vw, vh * 1.15) / 760, .6, 1.2);
    floors.clear();
    for (const list of [koi, food, ripples, drops, petals, pads]) for (const o of list) { o.x *= sx; o.y *= sy; o.spine?.forEach(p => { p.x *= sx; p.y *= sy; }); }
    sized = true;
  }

  // ---------- koi ----------
  const N = 13;
  // Body half-width along the fish, head to tail, as a share of its length.
  const WIDTH = [.045, .092, .115, .128, .132, .126, .112, .094, .074, .056, .040, .028, .022];
  function makeKoi(v, x, y, scale = 1) {
    const len = rand(105, 165) * (v.big || 1) * scale * unit, a = rand(0, TAU);
    const patches = [];
    for (const [colour, count, size, edge] of v.p) for (let i = 0; i < count; i++) {
      const s = rand(.06, .84), l = edge ? (i % 2 ? 1 : -1) * rand(.75, 1.05) : rand(-.75, .75);
      patches.push({ colour, s, l, rs: rand(.07, .15) * size, rl: rand(.45, 1.05) * size, wob: Array.from({ length: 9 }, () => rand(.65, 1.3)) });
    }
    const k = { v, x, y, a, len, speed: rand(24, 44), v0: 0, phase: rand(0, TAU), wander: rand(0, TAU), depth: rand(.8, 1), burst: 0, leap: 0, snap: 0, patches, spine: null };
    k.spine = Array.from({ length: N }, (_, i) => ({ x: x - Math.cos(a) * len * i / (N - 1), y: y - Math.sin(a) * len * i / (N - 1) }));
    return k;
  }
  // Each point trails the one in front, which gives the body its curve.
  function trail(k) {
    const sp = k.spine, seg = k.len / (N - 1);
    sp[0].x = k.x; sp[0].y = k.y;
    for (let i = 1; i < N; i++) {
      const dx = sp[i].x - sp[i - 1].x, dy = sp[i].y - sp[i - 1].y;
      let ang = Math.atan2(dy, dx);
      // Limit the bend between segments so the fish never folds over itself.
      const prev = i === 1 ? k.a + Math.PI : Math.atan2(sp[i - 1].y - sp[i - 2].y, sp[i - 1].x - sp[i - 2].x);
      ang = turnTo(prev, ang, .24);
      sp[i].x = sp[i - 1].x + Math.cos(ang) * seg; sp[i].y = sp[i - 1].y + Math.sin(ang) * seg;
    }
  }
  // The drawn outline: the trailing spine plus a swimming wave that grows towards the tail.
  function shape(k) {
    const sp = k.spine, pts = [];
    for (let i = 0; i < N; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(N - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const s = i / (N - 1), wave = Math.sin(k.phase - s * 4.2) * k.len * .06 * s * s;
      pts.push({ x: sp[i].x - ty * wave, y: sp[i].y + tx * wave, tx, ty, nx: -ty, ny: tx, w: WIDTH[i] * k.len });
    }
    return pts;
  }
  function at(pts, s, l) {
    const f = clamp(s, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(f)), t = f - i, a = pts[i], b = pts[i + 1], w = lerp(a.w, b.w, t) * l;
    return [lerp(a.x, b.x, t) + lerp(a.nx, b.nx, t) * w, lerp(a.y, b.y, t) + lerp(a.ny, b.ny, t) * w];
  }
  function smooth(g, list) {
    const n = list.length;
    g.moveTo((list[n - 1][0] + list[0][0]) / 2, (list[n - 1][1] + list[0][1]) / 2);
    for (let i = 0; i < n; i++) { const p = list[i], q = list[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    g.closePath();
  }
  function outline(g, pts) {
    const left = [], right = [];
    for (let i = 0; i < N; i++) { const p = pts[i]; left.push([p.x + p.nx * p.w, p.y + p.ny * p.w]); right.push([p.x - p.nx * p.w, p.y - p.ny * p.w]); }
    const h = pts[0], nose = [h.x - h.tx * k0(h), h.y - h.ty * k0(h)];
    g.beginPath(); smooth(g, [nose, ...left, ...right.reverse()]);
  }
  const k0 = head => head.w * .95;
  function fin(g, root, dir, len, spread, colour) {
    const x = root[0], y = root[1];
    g.fillStyle = colour; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(dir - spread) * len, y + Math.sin(dir - spread) * len, x + Math.cos(dir) * len * 1.05, y + Math.sin(dir) * len * 1.05);
    g.quadraticCurveTo(x + Math.cos(dir + spread) * len * .75, y + Math.sin(dir + spread) * len * .75, x, y);
    g.fill();
  }
  function drawKoi(g, k, alpha = 1) {
    const v = k.v, pts = shape(k), L = k.len, tail = pts[N - 1], head = pts[0];
    const finColour = v.base + '88', beat = Math.sin(k.phase);
    g.globalAlpha = alpha;
    // Pectoral and pelvic fins sit under the body.
    for (const side of [-1, 1]) {
      for (const [i, size, open] of [[3, .2, 1], [7, .11, .6]]) {
        const p = pts[i], back = Math.atan2(p.ty, p.tx), dir = back + side * (1.0 * open + .25 * Math.sin(k.phase * .7 + i));
        fin(g, [p.x + p.nx * p.w * .8 * side, p.y + p.ny * p.w * .8 * side], dir, L * size, .65, finColour);
      }
    }
    // Flowing two-lobed tail.
    const back = Math.atan2(tail.ty, tail.tx) + beat * .3;
    for (const side of [-1, 1]) fin(g, [tail.x - tail.tx * L * .02, tail.y - tail.ty * L * .02], back + side * .36, L * .27, .42 * side, finColour);
    outline(g, pts); g.fillStyle = v.base; g.fill();
    g.save(); g.clip();
    for (const q of k.patches) {
      const poly = q.wob.map((w, i) => { const a = i / q.wob.length * TAU; return at(pts, q.s + Math.cos(a) * q.rs * w, q.l + Math.sin(a) * q.rl * w); });
      g.fillStyle = q.colour; g.beginPath(); smooth(g, poly); g.fill();
    }
    if (v.crown) { const c = at(pts, .09, 0); g.fillStyle = v.crown; g.beginPath(); g.arc(c[0], c[1], L * .062, 0, TAU); g.fill(); }
    if (v.net) {
      g.strokeStyle = '#06121a55'; g.lineWidth = Math.max(.6, L * .006); g.beginPath();
      for (let row = 0; row < 11; row++) for (let j = -2; j <= 2; j++) {
        const s = .18 + row * .06, c = at(pts, s, j * .34 + (row % 2) * .17), a = Math.atan2(pts[Math.round(s * (N - 1))].ty, pts[Math.round(s * (N - 1))].tx);
        g.moveTo(c[0] + Math.cos(a - 1.4) * L * .024, c[1] + Math.sin(a - 1.4) * L * .024); g.arc(c[0], c[1], L * .024, a - 1.4, a + 1.4);
      }
      g.stroke();
    }
    // Rounded shading: dark flanks and a light ridge along the back.
    outline(g, pts); g.strokeStyle = '#04141c40'; g.lineWidth = L * .07; g.stroke();
    g.lineCap = 'round';
    g.strokeStyle = v.metal ? '#ffffffa0' : '#ffffff38'; g.lineWidth = L * .045;
    g.beginPath(); g.moveTo(...at(pts, .06, -.18)); for (let s = .14; s < .8; s += .09) g.lineTo(...at(pts, s, -.18)); g.stroke();
    g.restore();
    // Dorsal ridge, eyes and whiskers.
    g.strokeStyle = v.base + 'cc'; g.lineWidth = Math.max(1, L * .014); g.beginPath(); g.moveTo(...at(pts, .3, 0)); for (let s = .38; s <= .66; s += .08) g.lineTo(...at(pts, s, .06)); g.stroke();
    g.strokeStyle = '#0002'; g.lineWidth = 1; g.stroke();
    for (const side of [-1, 1]) {
      const e = at(pts, .075, side * .72); g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(e[0], e[1], Math.max(1.3, L * .016), 0, TAU); g.fill();
      const fwd = Math.atan2(-head.ty, -head.tx), x = head.x - head.tx * head.w * .8 + head.nx * side * head.w * .45, y = head.y - head.ty * head.w * .8 + head.ny * side * head.w * .45;
      g.strokeStyle = v.base + 'bb'; g.lineWidth = Math.max(.8, L * .008); g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(fwd + side * .9) * L * .08, y + Math.sin(fwd + side * .9) * L * .08, x + Math.cos(fwd + side * 1.7) * L * .1, y + Math.sin(fwd + side * 1.7) * L * .1); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function shadow(k) {
    const pts = shape(k), off = (16 + 16 * k.depth + 60 * Math.sin(Math.PI * clamp(k.leap, 0, 1))) * unit;
    ctx.save(); ctx.translate(off * .7, off); outline(ctx, pts); ctx.fill(); ctx.restore();
  }

  function swim(k, dt, target) {
    const mx = 56 * unit, lowest = vh - 56 * unit;
    k.wander += dt * rand(-2.4, 2.4);
    let goal = k.a + Math.sin(k.wander) * .9, turn = .7, hurry = 1;
    if (target) { goal = Math.atan2(target.y - k.y, target.x - k.x); turn = 2.4; hurry = 1.9; }
    else if (k.x < mx || k.x > vw - mx || k.y < top + 20 * unit || k.y > lowest) { goal = Math.atan2(vh * .52 - k.y, vw * .5 - k.x); turn = 1.5; }
    k.a = turnTo(k.a, goal, turn * dt);
    k.burst = Math.max(0, k.burst - dt * 1.6);
    const pace = k.speed * unit * hurry * (.75 + level * .9 + k.burst * 1.5);
    k.v0 += (pace - k.v0) * Math.min(1, dt * 3);
    k.x += Math.cos(k.a) * k.v0 * dt; k.y += Math.sin(k.a) * k.v0 * dt;
    k.phase += dt * (2.2 + k.v0 / (k.len * .09));
    if (k.leap > 0) { k.leap += dt * 1.25; if (k.leap >= 1) { k.leap = 0; splash(k.x, k.y, 14); } }
    trail(k);
  }

  // ---------- water effects ----------
  function ripple(x, y, size = 1, delay = 0) { if (ripples.length < 40) ripples.push({ x, y, size, t: -delay }); }
  function splash(x, y, n) {
    for (let i = 0; i < 3; i++) ripple(x, y, 1.1 + i * .3, i * .16);
    for (let i = 0; i < n && drops.length < 90; i++) drops.push({ x, y, vx: rand(-110, 110) * unit, vy: rand(-110, 110) * unit, life: rand(.3, .75) });
  }
  function say(text, x, y, colour, size = 20, life = 1.1) { if (texts.length < 12) texts.push({ text, x, y, colour, size, life, t: 0 }); }
  function scatter(x, y, n) {
    for (let i = 0; i < n && food.length < 26; i++) food.push({ x: x + rand(-34, 34) * unit, y: y + rand(-34, 34) * unit, t: 0, gone: false });
    ripple(x, y, .8);
  }

  // ---------- music ----------
  const gaps = [];
  let period = .6, anchor = 0, heard = [];
  function listen(dt) {
    // Read exactly once per frame: the beat flag is consumed by the read.
    const s = window.rhythm?.sample() || {};
    const pulse = s.pulse || 0, ease = (old, v) => old + (v - old) * Math.min(1, dt * (v > old ? 16 : 4));
    bass = ease(bass, s.bass ?? pulse); mid = ease(mid, s.mid ?? pulse * .7); high = ease(high, s.high ?? pulse * pulse);
    level += ((s.level ?? pulse) - level) * Math.min(1, dt * 3);
    slow += (level - slow) * Math.min(1, dt * .2);
    for (const [key, v] of [['bass', bass], ['mid', mid], ['high', high]]) mood[key] += (v - mood[key]) * Math.min(1, dt * .08);
    sinceSound = level > .06 || s.beat ? 0 : sinceSound + dt;
    beatGlow = Math.max(0, beatGlow - dt * 3);
    bloom = clamp(bloom + dt * (sinceSound < 1 ? .006 + level * .016 : -.004), .15, 1);
    if (s.beat) onBeat();
  }
  function onBeat() {
    const gap = time - lastBeat;
    if (gap > .27 && gap < 1.25) { gaps.push(gap); if (gaps.length > 12) gaps.shift(); }
    if (gaps.length >= 3) {
      let p = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1];
      while (p < .45) p *= 2;
      period = p;
    }
    // Pull the predicted beat grid towards what was just heard.
    const off = time - anchor - Math.round((time - anchor) / period) * period;
    anchor += off * (Math.abs(off) < period * .25 ? .35 : 1);
    lastBeat = time; beats++; beatGlow = 1; heard.push(time);
    if (heard.length > 8) heard.shift();
    if (koi.length) {
      const k = pick(koi); k.burst = Math.min(1, k.burst + .4 + bass * .5);
      if (beats % 2 === 0) ripple(k.x, k.y, .7 + bass);
    }
    if (bass > .55 && beats % 4 === 0) ripple(rand(.15, .85) * vw, rand(.25, .8) * vh, 1.4);
    if (mode === 'fish') nibble();
  }
  const sound = () => {
    if (sinceSound > 3 || level < .3) return 'quiet';
    const b = mood.bass, m = mood.mid * 1.05, h = mood.high * 1.25;
    return b >= m && b >= h ? 'bass' : h >= m ? 'high' : 'mid';
  };
  const SOUND_NAMES = { bass: 'bass dày', mid: 'giai điệu', high: 'tiếng thanh cao', quiet: 'đoạn lắng' };
  function choose() {
    const s = sound(), weights = VARIETIES.map(v => v.weight * (v.likes === s ? (v.rare ? 2.2 : 4) : v.rare ? .25 : 1) * (book[v.id] ? 1 : 1.6));
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    return VARIETIES.find((v, i) => (roll -= weights[i]) <= 0) || VARIETIES[0];
  }

  // ---------- fishing ----------
  let rod = { state: 'idle', t: 0 };
  const dock = () => ({ x: Math.min(150 * unit, vw * .3), y: vh - Math.max(84 * unit, vh * .13) });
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
    say('Cắn câu!', rod.x, rod.y - 40 * unit, '#ffe08a', 26);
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
    f.a = Math.atan2(vh * .45 - f.y, vw * .6 - f.x); f.burst = 1;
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
      f.speed = d < 90 * unit ? 14 : 70;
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
      f.a = turnTo(f.a, heading, 6 * dt); f.phase += dt * 14; trail(f);
      rod.x = f.x; rod.y = f.y;
      if (Math.random() < dt * 5) ripple(f.x, f.y, .9);
      if (rod.strain > 1.1) { lost++; say('Sổng mất rồi!', f.x, f.y, '#ffb1a1', 24, 1.8); splash(f.x, f.y, 10); f.speed = 90; release(f); rod = { state: 'idle', t: -.8 }; }
      else if (rod.progress >= 1) land();
    } else if (rod.state === 'show') {
      const f = rod.fish;
      f.phase += dt * 4;
      if (rod.t > 3.6) { f.speed = rand(26, 44); release(f); splash(f.x, f.y, 10); rod = { state: 'idle', t: 0 }; }
    }
  }

  // ---------- feeding on the beat ----------
  const TRAVEL = 1.7, LANES = 4, LANE_COLOURS = ['#ff8a63', '#ffd166', '#7ee8c7', '#8fc7ff'];
  let notes = [], lanes = [], lastArrive = 0, lastLane = -1, score = 0, combo = 0, bestCombo = 0, perfect = 0, good = 0, missed = 0;
  const laneX = i => vw * (.5 + (i - 1.5) * Math.min(.21, 190 * unit / vw));
  const hitY = () => vh - Math.max(232 * unit, vh * .29);
  function startBeat() {
    notes = []; combo = 0; score = 0; lastArrive = time; lastLane = -1;
    lanes = [BY_ID.kohaku, BY_ID.ogon, BY_ID.asagi, BY_ID.showa].map((v, i) => { const k = makeKoi(v, laneX(i), vh + 140 * unit, .95); k.a = -Math.PI / 2; return k; });
    lanes.forEach(k => k.spine.forEach((p, i) => { p.x = k.x; p.y = k.y + i * k.len / (N - 1); }));
  }
  function laneFor() {
    const r = [bass / (mood.bass + .05), mid / (mood.mid + .05), high / (mood.high + .05)];
    const best = r.indexOf(Math.max(...r));
    let lane = best === 0 ? (Math.random() < .5 ? 0 : 1) : best === 1 ? 2 : 3;
    if (lane === lastLane) lane = (lane + 1 + Math.floor(Math.random() * 3)) % LANES;
    return lastLane = lane;
  }
  function beatGame(dt) {
    // Notes are aimed at the next predicted beat that is at least one travel time away.
    const gap = sinceSound > 2 ? .9 : period;
    const next = anchor + Math.ceil((Math.max(time + TRAVEL - dt, lastArrive + gap * .7) - anchor) / gap) * gap;
    if (next - time <= TRAVEL + dt && next > lastArrive + gap * .5) { notes.push({ lane: laneFor(), at: next, done: false }); lastArrive = next; }
    for (const n of notes) {
      const left = n.at - time, lane = lanes[n.lane];
      if (left < .16 && !n.lunged) { n.lunged = true; lane.snap = .001; }
      if (left <= 0 && !n.done) { n.done = true; splash(laneX(n.lane), hitY(), 7); }
      if (left <= -.2 && !n.judged) {
        n.judged = true;
        const err = Math.min(9, ...heard.map(t => Math.abs(t - n.at))), x = laneX(n.lane), y = hitY() - 46 * unit;
        if (sinceSound > 2) continue;
        if (err <= .1) { perfect++; combo++; score += 100 + combo; say('TUYỆT', x, y, '#ffe08a', 26, .8); }
        else if (err <= .2) { good++; combo++; score += 60; say('Tốt', x, y, '#a8f0d8', 21, .8); }
        else { missed++; combo = 0; say('lỡ nhịp', x, y, '#9fb6c6', 16, .7); }
        bestCombo = Math.max(bestCombo, combo);
        if (combo && combo % 10 === 0) { bloom = Math.min(1, bloom + .15); say(`${combo} liên tiếp!`, vw / 2, hitY() - 120 * unit, '#fff', 30, 1.3); }
        if (combo === 30 && !dragon) rise();
      }
    }
    notes = notes.filter(n => n.at - time > -.5);
    lanes.forEach((k, i) => {
      if (k.snap > 0) { k.snap += dt * 2.6; if (k.snap >= 1) k.snap = 0; }
      const rest = hitY() + 92 * unit, y = rest - Math.sin(Math.PI * k.snap) * 70 * unit, x = laneX(i) + Math.sin(time * 1.7 + i * 2) * 7 * unit;
      k.x += (x - k.x) * Math.min(1, dt * 10); k.y += (y - k.y) * Math.min(1, dt * (k.snap ? 16 : 4));
      k.a = -Math.PI / 2 + Math.sin(time * 2.2 + i) * .16; k.phase += dt * (5 + level * 6);
      // These four hold station, so their bodies hang straight below them.
      k.spine[0].x = k.x; k.spine[0].y = k.y;
      for (let j = 1; j < N; j++) { const p = k.spine[j]; p.x += (k.x + Math.sin(time * 2.2 + i - j * .35) * j * .9 * unit - p.x) * Math.min(1, dt * (16 - j)); p.y = k.y + j * k.len / (N - 1); }
    });
  }

  // ---------- the dragon gate ----------
  function rise() {
    if (dragon) return;
    dragon = { t: 0, side: Math.random() < .5 ? 1 : -1, trail: [] };
    dragonWait = 100; dragons++;
    record('rong');
    say('Cá chép hoá rồng!', vw / 2, Math.max(top + 110, vh * .24), '#ffe08a', 32, 3.4);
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
    band(1, -1, '#f2a91c'); band(.62, -.62, '#ffc93a'); band(.22, -.22, '#ffe27d');
    ctx.strokeStyle = '#a4540c99'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 1; i < n - 2; i++) for (const k of [-.55, 0, .55]) {
      const p = spine[i], [x, y] = edge(p, k), r = p.w * .34;
      ctx.moveTo(x + Math.cos(p.a + 1.9) * r, y + Math.sin(p.a + 1.9) * r); ctx.arc(x, y, r, p.a + 1.9, p.a + 4.4);
    }
    ctx.stroke();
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
    ctx.fillStyle = '#ffc431'; ctx.beginPath(); ctx.moveTo(R * 1.55, 0); ctx.quadraticCurveTo(R * 1.3, -R * .7, R * .2, -R * .75); ctx.quadraticCurveTo(-R * .7, -R * .7, -R * .6, 0); ctx.quadraticCurveTo(-R * .7, R * .7, R * .2, R * .75); ctx.quadraticCurveTo(R * 1.3, R * .7, R * 1.55, 0); ctx.fill();
    for (const side of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R * .55, side * R * .38, R * .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#c01818'; ctx.beginPath(); ctx.arc(R * .62, side * R * .38, R * .1, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------- scene control ----------
  const AUTO = { view: 55, fish: 60, beat: 55 };
  const crowd = () => Math.round(clamp(vw * vh / 52000, 9, 20));
  function setMode(next) {
    if (mode === 'fish' && rod.fish && rod.state !== 'idle') release(rod.fish);
    mode = next; modeTime = 0; modeFade = 1; tag = null; texts = []; food = [];
    rod = { state: 'idle', t: .4 };
    if (next === 'beat') startBeat(); else { notes = []; lanes = []; }
  }
  function select(value) {
    chosen = value;
    for (const b of $('modes').querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === value));
    const next = value === 'auto' ? mode : value;
    if (next !== mode) setMode(next);
    modeTime = 0;
  }

  function step(dt) {
    time += dt; modeTime += dt; modeFade = Math.max(0, modeFade - dt);
    listen(dt);
    themeTime += dt; themeFade = Math.max(0, themeFade - dt * .25);
    if (themeTime > 150) { themeTime = 0; theme = (theme + 1) % THEMES.length; themeFade = 1; }
    // Automatic mode moves on only between actions, so a catch is never cut off.
    if (chosen === 'auto' && modeTime > AUTO[mode] && !dragon && (mode !== 'fish' || rod.state === 'idle' || modeTime > 100)) setMode({ view: 'fish', fish: 'beat', beat: 'view' }[mode]);

    if (mode === 'view') {
      foodAuto -= dt;
      if (foodAuto <= 0) { foodAuto = rand(7, 12); scatter(rand(.2, .8) * vw, rand(.3, .75) * vh, 4); }
      if (level > .45 && beatGlow > .9 && Math.random() < .06) { const k = pick(koi); if (k && !k.leap && k.y > top + 90 * unit) { k.leap = .001; k.burst = 1; splash(k.x, k.y, 12); } }
    }
    for (const k of koi) {
      let target = null, best = 260 * unit;
      for (const f of food) { if (f.gone) continue; const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < best) { best = d; target = f; } }
      if (target && best < 14 * unit + k.len * .06) { target.gone = true; ripple(target.x, target.y, .45); target = null; }
      swim(k, dt, target);
    }
    if (mode === 'fish') fishing(dt);
    if (mode === 'beat') beatGame(dt);
    dragonStep(dt);
    for (const f of food) f.t += dt;
    food = food.filter(f => !f.gone && f.t < 14);
    for (const r of ripples) r.t += dt * .75;
    ripples = ripples.filter(r => r.t < 1);
    for (const d of drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - dt * 2; d.vy *= 1 - dt * 2; d.life -= dt; }
    drops = drops.filter(d => d.life > 0);
    for (const t of texts) t.t += dt;
    texts = texts.filter(t => t.t < t.life);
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
    ctx.lineWidth = Math.max(3, size * .2); ctx.strokeStyle = '#02121bcc'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
    ctx.fillStyle = colour; ctx.fillText(text, x, y);
  }
  function drawPads() {
    for (const p of pads) {
      const bob = Math.sin(time * .8 + p.p) * 3 * unit, R = p.r * unit * (1 + beatGlow * .025);
      ctx.save(); ctx.translate(p.x, p.y + bob); ctx.rotate(p.a + Math.sin(time * .35 + p.p) * .12);
      ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.arc(14 * unit, 20 * unit, R * .94, 0, TAU); ctx.fill();
      ctx.drawImage(padSprites[p.kind], -R * 1.15, -R * 1.15, R * 2.3, R * 2.3);
      ctx.restore();
      if (p.flower) lotus(p.x + p.r * unit * .25, p.y + bob - p.r * unit * .2, p.r * unit * .62, p.p);
    }
  }
  function lotus(x, y, r, seed) {
    const open = .35 + bloom * .65 + beatGlow * .06;
    ctx.save(); ctx.translate(x, y);
    for (const [n, size, colour, turn] of [[9, 1, '#f48ab4', 0], [7, .72, '#ffb4cf', .35], [5, .45, '#ffe0ec', .1]]) {
      ctx.fillStyle = colour; ctx.strokeStyle = '#b5467855'; ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + turn + seed, L = r * size * open, W = r * size * .27;
        ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * .55, -W, L, 0); ctx.quadraticCurveTo(L * .55, W, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    ctx.fillStyle = '#ffd44a'; ctx.beginPath(); ctx.arc(0, 0, r * .13, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawAngler() {
    const d = dock(), u = unit;
    ctx.save(); ctx.translate(0, d.y);
    ctx.fillStyle = '#0006'; ctx.fillRect(0, -20 * u, d.x + 44 * u, 74 * u);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#8a5a34' : '#9c6a3f'; ctx.fillRect(-4, (-36 + i * 18) * u, d.x + 34 * u, 17 * u); }
    ctx.fillStyle = '#4b2f1b'; for (const py of [-32, 30]) { ctx.beginPath(); ctx.arc(d.x + 24 * u, py * u, 7 * u, 0, TAU); ctx.fill(); }
    ctx.restore();
    const t = tip(), aim = Math.atan2(t.y - d.y, t.x - d.x);
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(aim);
    ctx.fillStyle = '#2f6d8f'; ctx.beginPath(); ctx.ellipse(-4 * u, 0, 22 * u, 28 * u, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e8b98f'; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-2 * u, side * 22 * u); ctx.quadraticCurveTo(18 * u, side * 18 * u, 30 * u, side * 3 * u); ctx.stroke(); }
    ctx.restore();
    // Nón lá seen from above.
    ctx.fillStyle = '#e9d29a'; ctx.beginPath(); ctx.arc(d.x - 4 * u, d.y, 23 * u, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a98c4f'; ctx.lineWidth = 1;
    for (const r of [8, 15, 23]) { ctx.beginPath(); ctx.arc(d.x - 4 * u, d.y, r * u, 0, TAU); ctx.stroke(); }
    // Rod and line.
    const bend = rod.state === 'fight' ? rod.tension : 0;
    ctx.strokeStyle = '#d9b36c'; ctx.lineWidth = 3.4 * u; ctx.beginPath(); ctx.moveTo(d.x + Math.cos(aim) * 16 * u, d.y + Math.sin(aim) * 16 * u);
    ctx.quadraticCurveTo(lerp(d.x, t.x, .6) - Math.sin(aim) * bend * 22 * u, lerp(d.y, t.y, .6) + Math.cos(aim) * bend * 22 * u, t.x, t.y); ctx.stroke();
    if (rod.state === 'idle' || rod.state === 'show') return;
    let fx = rod.x, fy = rod.y, lift = 0;
    if (rod.state === 'cast') { const q = clamp(rod.t / .9, 0, 1); fx = lerp(t.x, rod.x, q); fy = lerp(t.y, rod.y, q); lift = Math.sin(Math.PI * q) * 90 * u; }
    ctx.strokeStyle = rod.state === 'fight' && rod.tension > .8 ? '#ff9c86' : '#ffffffb0'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(lerp(t.x, fx, .5), lerp(t.y, fy, .5) - lift * 1.4 + (rod.state === 'fight' ? 0 : 26 * u), fx, fy - lift); ctx.stroke();
    if (rod.state !== 'fight') {
      const bob = rod.state === 'cast' ? 0 : Math.sin(time * 3) * 2 * u + rod.dip * 7 * u, r = 7 * u * (1 - rod.dip * .5);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, fy - lift + bob, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff4b3a'; ctx.beginPath(); ctx.arc(fx, fy - lift + bob - r * .25, r * .68, 0, TAU); ctx.fill();
    }
  }
  function drawFishingHud() {
    const s = rod.state, y = top + 18;
    const text = s === 'idle' || s === 'cast' ? 'Thả cần…' : s === 'wait' ? 'Chờ cá…' : s === 'bite' ? 'Cá đang rỉa mồi' : s === 'fight' ? (rod.reeling ? 'Đang thu dây' : 'Nhả dây!') : '';
    if (text) label(text, vw / 2, y, 19, '#fff');
    label(`Nhạc đang gọi cá: ${SOUND_NAMES[sound()]}`, vw / 2, y + 26, 14, '#cfe9e4', 500);
    if (s === 'fight') {
      const w = Math.min(300, vw * .6), x = (vw - w) / 2;
      for (const [i, value, colour, name] of [[0, rod.tension, rod.tension > .8 ? '#ff7b63' : '#ffd166', 'Căng dây'], [1, rod.progress, '#7ee8c7', 'Kéo vào']]) {
        const by = y + 46 + i * 18;
        ctx.fillStyle = '#02121bb0'; ctx.fillRect(x - 2, by - 2, w + 4, 11);
        ctx.fillStyle = colour; ctx.fillRect(x, by, w * value, 7);
        label(name, x - 8, by + 3, 12, '#dbeef0', 600, 'right');
      }
    }
    if (s === 'show') {
      const cy = lerp(top + 40, vh * .46, 1), grow = clamp(rod.t * 3, 0, 1), w = Math.min(340, vw - 30), h = 190;
      ctx.globalAlpha = grow * clamp((3.6 - rod.t) * 3, 0, 1);
      ctx.fillStyle = '#062330ee'; ctx.strokeStyle = rod.fish.v.rare ? '#ffd166' : '#7ee8c7'; ctx.lineWidth = 2;
      ctx.beginPath(); const l = vw / 2 - w / 2, u = cy - h / 2;
      ctx.moveTo(l + 22, u); ctx.arcTo(l + w, u, l + w, u + h, 22); ctx.arcTo(l + w, u + h, l, u + h, 22); ctx.arcTo(l, u + h, l, u, 22); ctx.arcTo(l, u, l + w, u, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      portrait(ctx, rod.fish, vw / 2, cy - 24, w * .7);
      label(`${rod.fish.v.name} · ${rod.cm} cm`, vw / 2, cy + 42, 24, '#fff', 800);
      label(rod.fresh ? '★ Giống mới trong sổ cá' : rod.best ? 'Kỷ lục mới!' : rod.fish.v.note, vw / 2, cy + 72, 15, rod.fresh || rod.best ? '#ffe08a' : '#bcd8dd', 600);
      ctx.globalAlpha = 1;
    }
  }
  // A still, gently curved copy of a fish, for the catch card and the book.
  function portrait(g, k, cx, cy, width, ghost) {
    const len = width / 1.3, x = cx + len * .55;
    const copy = { ...k, len, phase: time * 4, x, y: cy, a: 0, spine: Array.from({ length: N }, (_, i) => ({ x: x - len * i / (N - 1), y: cy + Math.sin(i * .42 + .5) * len * .035 })) };
    if (ghost) { g.fillStyle = '#04141c'; outline(g, shape(copy)); g.fill(); } else drawKoi(g, copy);
  }
  function drawBeat() {
    const hy = hitY(), start = top + 62;
    ctx.fillStyle = '#02131c38'; ctx.fillRect(0, 0, vw, vh);
    for (let i = 0; i < LANES; i++) {
      const x = laneX(i), g = ctx.createLinearGradient(0, start, 0, hy);
      g.addColorStop(0, LANE_COLOURS[i] + '00'); g.addColorStop(1, LANE_COLOURS[i] + '2e');
      ctx.fillStyle = g; ctx.fillRect(x - 26 * unit, start, 52 * unit, hy - start);
      ctx.strokeStyle = LANE_COLOURS[i]; ctx.lineWidth = 2.5; ctx.globalAlpha = .55 + beatGlow * .45;
      ctx.beginPath(); ctx.arc(x, hy, (30 + beatGlow * 5) * unit, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (const k of lanes) drawKoi(ctx, k);
    for (const n of notes) {
      const left = n.at - time; if (left < 0 || left > TRAVEL) continue;
      const x = laneX(n.lane), y = lerp(hy, start, left / TRAVEL), r = 13 * unit;
      ctx.globalCompositeOperation = 'lighter'; glow(x, y, r * 6, .5); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = LANE_COLOURS[n.lane]; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .25, r * .34, 0, TAU); ctx.fill();
    }
    label(String(score), vw / 2, top + 16, 26, '#fff', 800);
    label(sinceSound > 2 ? 'Bật nhạc để tính điểm theo phách' : combo > 1 ? `Liên tiếp ×${combo}` : 'Cá đớp mồi đúng phách', vw / 2, top + 42, 14, '#cfe9e4', 600);
  }
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = THEMES[theme];
    ctx.drawImage(floor(theme), 0, 0, vw, vh);
    if (themeFade > 0) { ctx.globalAlpha = themeFade; ctx.drawImage(floor((theme + THEMES.length - 1) % THEMES.length), 0, 0, vw, vh); ctx.globalAlpha = 1; }
    // Light dancing on the pond floor.
    ctx.globalCompositeOperation = 'lighter';
    const tile = 320 * unit;
    for (const [dx, dy, a] of [[time * 9, time * 5, .09], [-time * 7, time * 8, .06]]) {
      ctx.globalAlpha = a * (.7 + mid * .9);
      for (let x = (dx % tile) - tile; x < vw; x += tile) for (let y = (dy % tile) - tile; y < vh; y += tile) ctx.drawImage(caustic, x, y, tile, tile);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const swimming = mode === 'fish' && rod.fish && rod.state !== 'show' ? [...koi, rod.fish] : koi;
    ctx.fillStyle = '#00080d40';
    for (const k of swimming) shadow(k);
    for (const k of [...swimming].sort((a, b) => (a.leap ? 9 : a.depth) - (b.leap ? 9 : b.depth))) {
      const lift = Math.sin(Math.PI * clamp(k.leap, 0, 1));
      if (lift > 0) { ctx.save(); ctx.translate(k.x, k.y); ctx.scale(1 + lift * .3, 1 + lift * .3); ctx.translate(-k.x, -k.y); drawKoi(ctx, k); ctx.restore(); }
      else drawKoi(ctx, k, mode === 'beat' ? .4 : .5 + k.depth * .5);
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = t.light;
    for (const r of ripples) {
      if (r.t < 0) continue;
      ctx.globalAlpha = (1 - r.t) * .55; ctx.beginPath(); ctx.arc(r.x, r.y, (8 + r.t * 66 * r.size) * unit, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawPads();
    for (const f of food) { ctx.fillStyle = '#c9772b'; ctx.beginPath(); ctx.arc(f.x, f.y, 4.2 * unit, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd58a'; ctx.beginPath(); ctx.arc(f.x - unit, f.y - unit, 1.8 * unit, 0, TAU); ctx.fill(); }
    if (mode === 'fish') drawAngler();
    if (mode === 'beat') drawBeat();
    for (const p of petals) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = theme === 2 ? '#d7e6ff99' : '#ffc4d6cc';
      ctx.beginPath(); ctx.ellipse(0, 0, 7 * unit, 3.6 * unit, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const d of drops) { ctx.globalAlpha = Math.min(1, d.life * 2); ctx.fillStyle = d.gold ? '#ffd15c' : t.light; ctx.beginPath(); ctx.arc(d.x, d.y, (d.gold ? 4 : 2.4) * unit, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // Fireflies at night, brighter with the high notes.
    if (theme === 2) for (let i = 0; i < 16; i++) glow((i * 0.618 % 1) * vw + Math.sin(time * .4 + i) * 40, (i * 0.377 % 1) * vh + Math.cos(time * .5 + i * 2) * 30, (14 + high * 26) * unit, .3 + high * .6 * Math.abs(Math.sin(time * 2 + i)));
    glow(vw * .82, vh * .1, vw * .9, .05 + beatGlow * .03 + bass * .05);
    ctx.globalCompositeOperation = 'source-over';
    if (dragon) drawDragon();
    if (mode === 'fish') drawFishingHud();
    if (mode === 'view' && modeTime < 6 && !dragon && document.body.classList.contains('chill')) { ctx.globalAlpha = clamp(6 - modeTime, 0, 1); label(`${t.name} · chạm mặt nước để rải mồi`, vw / 2, top + 20, 16, '#e6f6f2', 600); ctx.globalAlpha = 1; }
    if (tag) { const k = tag.koi; label(`${k.v.name} · ${Math.round(k.len / unit * .42)} cm`, clamp(k.x, 90, vw - 90), Math.max(top + 20, k.y - 34 * unit), 17, '#ffe08a'); }
    for (const x of texts) {
      const a = clamp((x.life - x.t) * 3, 0, 1), size = x.size * (1 + .25 * Math.max(0, 1 - x.t * 6));
      ctx.globalAlpha = a; label(x.text, clamp(x.x, 100, vw - 100), x.y - x.t * 26, size, x.colour, 800); ctx.globalAlpha = 1;
    }
    if (modeFade > 0 && chosen === 'auto' && time > 2) { ctx.globalAlpha = modeFade; label(MODE_NAMES[mode], vw / 2, vh * .5, 34, '#fff', 800); ctx.globalAlpha = 1; }
  }

  // ---------- controls ----------
  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('modes').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    modeTime = 0;
    relayout();
  };
  canvas.addEventListener('click', e => {
    if (!document.body.classList.contains('chill')) return;
    if (document.body.classList.contains('cinema')) { document.body.classList.remove('cinema'); relayout(); return; }
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    if (mode === 'beat') return;
    const hit = koi.find(k => k.spine.some(p => Math.hypot(p.x - x, p.y - y) < k.len * .13));
    if (hit) { tag = { koi: hit, t: 0 }; hit.burst = 1; } else scatter(x, y, 5);
  });
  $('modes').addEventListener('click', e => { const value = e.target.dataset?.mode; if (value) select(value); });
  $('bookButton').onclick = () => {
    const list = $('bookList');
    list.textContent = '';
    for (const v of [...VARIETIES, DRAGON]) {
      const item = document.createElement('li'), mine = book[v.id], pic = sheet(280, 128), g = pic.getContext('2d');
      g.setTransform(2, 0, 0, 2, 0, 0);
      if (v === DRAGON) { g.font = '40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = mine ? '#ffd166' : '#04141c'; g.fillText('龍', 70, 34); }
      else { const k = makeKoi(v, 0, 0); portrait(g, k, 70, 32, 162, !mine); }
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

  // ---------- loop ----------
  function fill() {
    caustic = paintCaustic(); glowSprite = paintGlow(); padSprites = [paintPad(118), paintPad(138)];
    const spots = [[.1, .2, 54], [.19, .25, 34], [.9, .34, 62], [.84, .42, 30], [.07, .6, 40], [.93, .74, 48], [.72, .9, 36], [.45, .97, 44]];
    pads = spots.map(([x, y, r], i) => ({ x: x * vw, y: y * vh, r, a: rand(0, TAU), p: rand(0, TAU), kind: i % 2, flower: i === 0 || i === 2 || i === 5 }));
    petals = Array.from({ length: 14 }, () => ({ x: rand(0, vw), y: rand(0, vh), vx: rand(-4, 8), vy: rand(5, 14), a: rand(0, TAU), spin: rand(-.5, .5), p: rand(0, TAU) }));
    // A few house fish, plus one of each variety caught before.
    const mine = VARIETIES.filter(v => book[v.id]);
    const starters = ['kohaku', 'kohaku', 'sanke', 'ogon', 'showa', 'asagi', 'benigoi', 'platinum', 'chagoi'].map(id => BY_ID[id]);
    const list = [...starters.slice(0, Math.max(6, crowd() - mine.length)), ...mine].slice(-crowd());
    koi = list.map(v => makeKoi(v, rand(.12, .88) * vw, rand(.25, .85) * vh));
    // Let them settle into natural curves before the first frame.
    for (let i = 0; i < 90; i++) for (const k of koi) swim(k, 1 / 30);
  }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    // The player bar changes height as titles load, so re-measure now and then.
    if (++frameNo % 15 === 0) relayout();
    step(dt);
    render();
  }
  addEventListener('resize', relayout);
  addEventListener('load', () => {
    relayout();
    fill();
    bookLabel();
    select('auto');
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing, or jump to a scene.
  window.beatGame = {
    step,
    mode: select,
    dragon: () => { rise(); },
    stats: () => ({ mode, chosen, theme, fish: koi.length, casts, caught, lost, rod: rod.state, species: known(), score, bestCombo, perfect, good, missed, period: +period.toFixed(2), beats, dragons, notes: notes.length, food: food.length, ripples: ripples.length, drops: drops.length,
      out: koi.filter(k => !(k.x > -200 && k.x < vw + 200 && k.y > -200 && k.y < vh + 200)).length })
  };
})();
