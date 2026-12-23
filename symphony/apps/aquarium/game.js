// Bể Cá Đêm: a night aquarium that plays itself and follows the music.
// Beats drop food, bass drives currents and bubbles, highs light up living things.
// Markup lives in app.js next to this file. Nothing is saved.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 30%,#040a14d9 68%,#040a14f2)';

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

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

  // ---------- content ----------
  // len: body length in px on the car screen; band: preferred depth (0 top .. 1 floor).
  const S = (name, kind, o) => Object.assign({ name, kind, len: 60, hr: .5, h: 190, h2: 40, sat: 80, lit: 60, pat: '', tail: 'fork', fin: '', speed: 55, school: 0, n: 3, cap: 5, band: [.15, .8], lamp: 0 }, o);
  const ZONES = [
    { name: 'Rạn san hô', depth: 8, top: '#0b3a55', mid: '#082238', bot: '#061320', sand: '#1d2a3c', hills: ['#0a2c43', '#081f33'], glow: 182, hues: [330, 32, 208, 285], visitor: 'turtle', plants: ['grass', 'anemone', 'grass'], coral: 9,
      species: [
        S('Cá Neon', 'fish', { len: 38, hr: .36, h: 188, h2: 350, pat: 'line', speed: 70, school: 1, n: 14, cap: 19, lamp: 1 }),
        S('Cá Bướm', 'fish', { len: 62, hr: .78, h: 46, h2: 222, pat: 'bands', tail: 'fan', speed: 45, school: .4, n: 4, cap: 7, band: [.35, .85] }),
        S('Cá Thần Tiên', 'fish', { len: 70, hr: .8, h: 265, h2: 190, pat: 'bands', tail: 'fan', fin: 'tall', speed: 36, n: 2, cap: 4, band: [.2, .7] }),
        S('Cá Ngựa', 'seahorse', { len: 66, h: 22, h2: 48, speed: 16, n: 2, cap: 3, band: [.55, .86] })
      ] },
    { name: 'Rừng tảo', depth: 35, top: '#0c4038', mid: '#072823', bot: '#051513', sand: '#1b2b27', hills: ['#0a3129', '#07211c'], glow: 130, hues: [92, 158, 48, 186], visitor: 'manta', plants: ['kelp', 'grass', 'kelp'], coral: 3,
      species: [
        S('Cá Mơ', 'fish', { len: 40, hr: .42, h: 36, h2: 14, speed: 66, school: 1, n: 13, cap: 18, pat: 'line' }),
        S('Cá Bảy Màu', 'fish', { len: 54, hr: .42, h: 205, h2: 320, tail: 'veil', speed: 46, school: .5, n: 5, cap: 8, pat: 'spots' }),
        S('Cá Nóc', 'puffer', { len: 62, hr: .82, h: 76, h2: 40, sat: 60, tail: 'round', speed: 28, n: 2, cap: 4, pat: 'spots', band: [.3, .8] }),
        S('Cá Lụa', 'eel', { len: 150, h: 160, h2: 90, speed: 42, n: 2, cap: 3, band: [.2, .75] })
      ] },
    { name: 'Vùng chạng vạng', depth: 420, top: '#141f52', mid: '#0b1233', bot: '#060a1c', sand: '#171a35', hills: ['#111a42', '#0a102b'], glow: 232, hues: [204, 266, 182, 312], visitor: 'whale', plants: ['anemone', 'grass', 'anemone'], coral: 4,
      species: [
        S('Cá Đèn', 'fish', { len: 40, hr: .44, h: 225, h2: 175, lit: 45, speed: 55, school: 1, n: 13, cap: 18, lamp: 2 }),
        S('Sứa Trăng', 'jelly', { len: 58, h: 205, h2: 285, speed: 24, n: 4, cap: 6 }),
        S('Mực Đom Đóm', 'squid', { len: 62, h: 325, h2: 200, speed: 40, n: 3, cap: 5, band: [.2, .75], lamp: 1 }),
        S('Cá Rìu', 'fish', { len: 52, hr: .92, h: 200, h2: 270, sat: 35, lit: 70, tail: 'point', speed: 40, school: .7, n: 4, cap: 7, band: [.3, .75], lamp: 2 })
      ] },
    { name: 'Vực thẳm phát sáng', depth: 1900, top: '#150c2c', mid: '#0a0619', bot: '#04030b', sand: '#170f24', hills: ['#140b27', '#0d071a'], glow: 290, hues: [296, 192, 332, 258], visitor: 'chain', plants: ['anemone', 'tube', 'anemone'], coral: 6,
      species: [
        S('Tôm Lân Tinh', 'shrimp', { len: 34, h: 8, h2: 45, speed: 42, school: .9, n: 13, cap: 17, band: [.4, .86] }),
        S('Cá Cần Câu', 'angler', { len: 92, hr: .72, h: 255, h2: 55, sat: 40, lit: 32, tail: 'round', speed: 24, n: 2, cap: 3, band: [.45, .82] }),
        S('Sứa Vương Miện', 'jelly', { len: 88, h: 305, h2: 45, speed: 18, n: 2, cap: 3 }),
        S('Rồng Đèn', 'eel', { len: 190, h: 280, h2: 185, speed: 38, n: 2, cap: 3, band: [.2, .7] })
      ] }
  ];
  const RARE = [['Hoàng Kim', 46, 30], ['Ngọc Trai', 185, 320], ['Cực Quang', 140, 275], ['Hồng Ngọc', 345, 30]];
  const ZONE_TIME = 150, DIVE_TIME = 6, FOOD_MAX = 32, BUBBLE_MAX = 70, PLANKTON = 60, SPARK_MAX = 30;
  const defs = new Map();
  function defOf(z, i, rare) {
    const key = z * 8 + i * 2 + (rare ? 1 : 0);
    let d = defs.get(key);
    if (!d) {
      const base = ZONES[z].species[i];
      const m = RARE[(z + i) % RARE.length];
      d = rare ? { ...base, name: base.name + ' ' + m[0], h: m[1], h2: m[2], sat: 90, lit: 66, lamp: base.lamp || 1, n: 1, cap: 2, school: base.school * .8, rare: true } : { ...base };
      d.key = key; d.z = z; d.i = i;
      defs.set(key, d);
    }
    return d;
  }

  // ---------- state ----------
  let vw = 0, vh = 0, dpr = 1, unit = 1, field = { x: 0, y: 0, w: 480, h: 640 }, sized = false;
  let fish = [], food = [], bubbles = [], plankton = [], ripples = [], sparks = [], visitor = null, toasts = [];
  const found = new Set();
  let time = 0, zone = 0, visit = 0, zoneTime = 0, zoneEaten = 0, dive = 0, nextZone = 0, visited = false;
  let eaten = 0, born = 0, beats = 0, visitors = 0, dances = 0;
  const music = window.createBandResonance();
  const bloom = {x:.66, y:.38};
  let swells = [], chorusAngle = 0, blooms = 0, hudTop = 0;
  let energy = 0, bass = 0, mid = 0, high = 0, beatGlow = 0, current = 0, flow = 1, flowPhase = 0;
  let dance = 0, foodCd = 0, sinceFood = 0, bubbleAcc = 0, refill = 3, frameNo = 0;
  const vents = [.14, .57, .86];
  const cycle = () => Math.floor(visit / ZONES.length);
  const floorY = () => field.h - clamp(field.h * .075, 26, 62);
  const ceiling = () => document.body.classList.contains('cinema') ? field.h * .05 : clamp(field.h * .2, 54, 120);
  const fishMax = () => Math.round(clamp(field.w * field.h / 11000, 34, 58));

  // ---------- layout ----------
  function area() {
    const top = 0;
    const bottom = vh;
    return { x: 0, y: top, w: Math.max(200, vw), h: Math.max(160, bottom - top) };
  }
  function relayout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const resized = vw !== canvas.clientWidth || vh !== canvas.clientHeight || dpr !== ratio;
    if (resized) {
      vw = canvas.clientWidth; vh = canvas.clientHeight; dpr = ratio;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const next = area(), sx = next.w / field.w, sy = next.h / field.h;
    if (sized) {
      for (const list of [fish, food, bubbles, plankton, ripples, sparks]) for (const o of list) { o.x *= sx; o.y *= sy; if (o.trail) o.trail.forEach(p => { p.x *= sx; p.y *= sy; }); }
      if (visitor) { visitor.x *= sx; visitor.y *= sy; }
    }
    field = next;
    hudTop = document.querySelector('header').getBoundingClientRect().bottom;
    const u = clamp(Math.min(field.w, field.h * 1.35) / 720, .66, 1.2);
    if (Math.abs(u - unit) > .001) { unit = u; sprites.clear(); }
    sized = true;
    backs.clear();
  }

  // ---------- music ----------
  const motion = window.createBeatMotion();
  function listen(dt) {
    // Only measured bands move the water. The SoundCloud transport/BPM clock
    // can continue while this browser has no FFT bridge; it is not a spectrum.
    music.read(dt);
    [bass, mid, high] = music.levels;
    energy = .48 * bass + .34 * mid + .18 * high;
    beatGlow = Math.max(0, beatGlow - dt * 3);
    foodCd -= dt; sinceFood += dt;
    motion.update(dt, bass, mid, high, music.hits[0]);
    if (motion.hit) onBeat();
    if (music.hits[1] && !dive) {
      if (dance < .01) dances++;
      dance = 1.6;
    }
    if (music.hits[2] && !dive) {
      // A moving shoal of plankton, not a burst chosen by the frame clock.
      blooms++;
      bloom.x = .2 + .60 * (.5 + .5*Math.sin(blooms * 2.4));
      bloom.y = .28 + .25 * (.5 + .5*Math.sin(blooms * 1.3));
      drop(2, 2, bloom.x, bloom.y);
      sparkle(bloom.x*field.w,bloom.y*field.h,302,9);
    }
    // Fish remain alive if the music is silent, but no coloured resonance food
    // or sonar wave is awarded just because time passed.
    if (sinceFood > 2.6 && !dive) drop(2);
    dance = Math.max(0, dance - dt);
    chorusAngle += dt * (.4 + mid*3.8);
    flowPhase += dt * (.09 + .48 * mid) * motion.pace;
    flow = Math.sin(flowPhase);
    current += (flow * (7 + 95 * bass) * unit - current) * Math.min(1, dt * 5);
  }
  // Midrange draws a flowing ribbon and the musical shoal follows the very
  // same curve. Its activity falls back to zero without measured input.
  const ribbonY = x => field.h * (.48 + .105 * Math.sin(x * TAU + chorusAngle) +
    .044 * Math.sin(x * TAU * 2 - chorusAngle * .6));
  function onBeat() {
    beats++; beatGlow = 1;
    if (!dive) {
      const x = vents[(beats - 1) % vents.length];
      if (swells.length === 6) swells.shift();
      swells.push({x, y:.81, t:0, strength:.55+.45*bass, touched:new Set()});
    }
    if (foodCd <= 0 && !dive) { drop(bass > .65 ? 3 : 2, motion.band);
      foodCd = .85 / motion.pace; }
    for (const x of vents) for (let i = 0; i < 2; i++) bubble(x * field.w + rand(-8, 8), floorY() + rand(-4, 10), rand(2, 4 + 5 * bass));
    for (const f of fish) {
      const k = f.d.kind;
      if (k === 'jelly' && f.kick <= 0) { f.vy -= (40 + 50 * bass) * unit; f.kick = .7; f.puff = 1; }
      else if (k === 'squid' && f.kick <= 0 && Math.random() < .6) { const a = Math.atan2(f.vy, f.vx) + rand(-.4, .4); f.vx += Math.cos(a) * 110 * unit; f.vy += Math.sin(a) * 90 * unit; f.kick = .8; f.puff = 1; }
      else if (k === 'puffer') f.puff = 1;
      else if (k === 'shrimp' && Math.random() < .5) { f.vy -= rand(20, 70) * unit; f.vx += rand(-50, 50) * unit; }
      else if (f.d.school && f.d.key % 3 === motion.band) {
        f.burst = 1; f.glow = 1;
        f.vy -= (20 + high * 50) * unit;
      }
    }
  }

  // ---------- spawning ----------
  function drop(n, band = -1, nx, ny) {
    const x = (nx ?? (band < 0 ? rand(.1, .9) : .22 + .28 * band + rand(-.065, .065))) * field.w;
    const y = ny == null ? ceiling() + field.h * rand(.01, .24) : ny * field.h;
    for (let i = 0; i < n && food.length < FOOD_MAX; i++)
      food.push({ band, x: clamp(x + rand(-55, 55) * unit, 8, field.w - 8), y: y + rand(-24, 24), vy: rand(22, 40) * unit, p: rand(0, TAU), rest: 0, eaten: false });
    if (ripples.length < 8) ripples.push({ x, y, t: 0 });
    sinceFood = 0;
  }
  function bubble(x, y, r) { if (bubbles.length < BUBBLE_MAX) bubbles.push({ x, y, r: r * unit, p: rand(0, TAU), v: rand(38, 85) * unit }); }
  function spawn(d, baby, from) {
    const dir = from || (Math.random() < .5 ? 1 : -1);
    const y = field.h * rand(d.band[0], d.band[1]);
    const f = { d, x: dir > 0 ? -rand(20, 140) : field.w + rand(20, 140), y, vx: dir * d.speed * unit, vy: 0, face: dir, pitch: 0, phase: rand(0, TAU), wander: rand(0, TAU),
      grow: baby ? -.4 : rand(-.1, .25), glow: 0, puff: 0, burst: 0, full: 0, kick: 0, age: 0, leave: 0, out: false, trail: null };
    if (d.kind === 'eel') f.trail = Array.from({ length: 16 }, (_, i) => ({ x: f.x - dir * i * d.len * unit / 16, y }));
    fish.push(f);
    return f;
  }
  const countOf = d => fish.reduce((n, f) => n + (f.d === d && !f.leave ? 1 : 0), 0);
  // Species of the current zone that have been discovered, rare morphs included.
  const roster = () => [0, 1, 2, 3].flatMap(i => [defOf(zone, i, false), defOf(zone, i, true)]).filter(d => found.has(d.key));
  function discover(d, quiet) {
    if (found.has(d.key)) return;
    found.add(d.key);
    const dir = Math.random() < .5 ? 1 : -1;
    for (let i = 0; i < d.n && fish.length < fishMax() + 4; i++) spawn(d, false, dir);
    if (!quiet) toast(d.rare ? 'Biến thể hiếm' : 'Loài mới', d);
  }
  function toast(title, d) { if (toasts.length < 4) toasts.push({ title, d, t: 0 }); }
  function enterZone(z) {
    zone = z; zoneTime = 0; zoneEaten = 0; visitor = null; visited = false;
    const fresh = !found.has(defOf(z, 0, false).key);
    for (const d of roster()) {
      const dir = Math.random() < .5 ? 1 : -1;
      for (let i = 0; i < d.n && fish.length < fishMax(); i++) spawn(d, false, dir);
    }
    if (fresh) { discover(defOf(z, 0, false), true); discover(defOf(z, 1, false), false); }
  }
  // New species arrive as the zone goes on; well-fed tanks get them sooner.
  function progress() {
    if (zoneTime > 35 || zoneEaten > 40) discover(defOf(zone, 2, false));
    if (zoneTime > 75 || zoneEaten > 90) discover(defOf(zone, 3, false));
    const c = cycle();
    if (c >= 1 && zoneTime > 45) discover(defOf(zone, 0, true));
    if (c >= 1 && zoneTime > 100) discover(defOf(zone, 1, true));
    if (c >= 2 && zoneTime > 65) discover(defOf(zone, 2, true));
    if (c >= 2 && zoneTime > 120) discover(defOf(zone, 3, true));
    if (!visited && zoneTime > 52) {
      visited = true; visitors++;
      const dir = Math.random() < .5 ? 1 : -1;
      visitor = { type: ZONES[zone].visitor, dir, x: dir > 0 ? -260 * unit : field.w + 260 * unit, y: field.h * rand(.25, .45), t: 0 };
    }
  }

  // ---------- simulation ----------
  function sparkle(x, y, hue, n) {
    for (let i = 0; i < n && sparks.length < SPARK_MAX; i++) sparks.push({ x, y, vx: rand(-45, 45), vy: rand(-60, 20), life: rand(.35, .8), hue });
  }
  function feed(f, o) {
    o.eaten = true; eaten++; zoneEaten++;
    const resonant = o.band >= 0 && music.levels[o.band] + music.accents[o.band] > .32;
    if (resonant) {
      f.burst = 1;
      sparkle(o.x, o.y, [40,165,285][o.band], 12);
      if (ripples.length < 8) ripples.push({ x:o.x, y:o.y, t:0 });
    }
    f.glow = 1; f.grow = Math.min(.7, f.grow + (resonant ? .18 : .09)); f.full = rand(2, 5);
    sparkle(o.x, o.y, f.d.h2, 3);
    if (f.grow >= .7 && !f.d.rare && fish.length < fishMax() && countOf(f.d) < f.d.cap && Math.random() < .5) {
      const baby = spawn(f.d, true, f.face > 0 ? 1 : -1);
      baby.x = f.x; baby.y = f.y;
      if (baby.trail) baby.trail.forEach(p => { p.x = f.x; p.y = f.y; });
      f.grow = .2; born++; sparkle(f.x, f.y, f.d.h, 6);
    }
  }
  function swim(f, dt) {
    const d = f.d, L = d.len * unit * (1 + f.grow * .45), jelly = d.kind === 'jelly';
    const base = d.speed * unit * (f.leave ? 1 : motion.pace * (1 + .25 * high - .14 * bass));
    f.age += dt; f.kick -= dt; f.full -= dt;
    f.glow = Math.max(0, f.glow - dt * 1.4);
    f.puff = Math.max(0, f.puff - dt * 2.2);
    f.burst = Math.max(0, f.burst - dt * 1.6);
    f.wander += rand(-2.2, 2.2) * dt * 2;
    let ax = Math.cos(f.wander) * base * .5, ay = Math.sin(f.wander) * base * .25;
    let cx = 0, cy = 0, mx = 0, my = 0, mates = 0;
    const view = L * 3.2 + 40;
    for (const o of fish) {
      if (o === f) continue;
      const dx = o.x - f.x, dy = o.y - f.y, q = dx * dx + dy * dy;
      const room = (L + o.d.len * unit) * (o.d === d ? .42 : .33);
      if (q < room * room && q > .01) { const k = (room / Math.sqrt(q) - 1) * base * 2.6; const n = Math.sqrt(q); ax -= dx / n * k; ay -= dy / n * k; }
      if (o.d === d && d.school && q < view * view) { mates++; cx += dx; cy += dy; mx += o.vx; my += o.vy; }
    }
    if (mates) {
      ax += (cx / mates * .5 + (mx / mates - f.vx) * 1.3) * d.school;
      ay += (cy / mates * .5 + (my / mates - f.vy) * 1.3) * d.school;
    }
    if (f.leave) {
      f.leave += dt;
      ax += (f.vx >= 0 ? 1 : -1) * Math.max(base * 3, 260 * unit);
    } else if (!jelly) {
      const top = Math.max(field.h * d.band[0], ceiling() + L * .3), low = Math.min(field.h * d.band[1], floorY() - L * .3);
      if (f.y < top) ay += Math.min(2, (top - f.y) / 60) * base;
      if (f.y > low) ay -= Math.min(3, (f.y - low) / 40) * base * 1.4;
      // Food in sight beats everything else.
      let best = null, near = (230 * unit) ** 2;
      if (f.full <= 0 && (d.kind !== 'squid' || f.kick <= 0)) for (const o of food) {
        if (o.eaten) continue;
        const dx = o.x - f.x, dy = o.y - f.y, q = dx * dx + dy * dy;
        if (q < near) { near = q; best = o; }
      }
      if (best) {
        const dx = best.x - f.x, dy = best.y - f.y, n = Math.sqrt(near) || 1;
        if (n < L * .42 + 9) feed(f, best);
        else { const v = base * 1.8 + 30; ax += (dx / n * v - f.vx) * 2.6; ay += (dy / n * v - f.vy) * 2.6; }
      }
      if (dance && d.school && !best) {
        const ribbon = ribbonY(f.x / field.w);
        // Give individual species a lane inside the plume, not one shared point.
        const target = ribbon + (d.key%3-1)*14*unit;
        const pull = clamp((target-f.y)*1.8, -180*unit, 180*unit);
        ay += (pull - f.vy*.6) * d.school * 3;
        ax += f.face * base * music.levels[1] * 1.7;
      }
      const m = L * .9 + 16;
      if (f.x < m) ax += Math.min(2.5, (m - f.x) / m) * base * 3.5;
      if (f.x > field.w - m) ax -= Math.min(2.5, (f.x - field.w + m) / m) * base * 3.5;
      // Make way for the big visitor.
      if (visitor && visitor.type !== 'whale') {
        const dx = f.x - visitor.x, dy = f.y - visitor.y, n = Math.hypot(dx, dy) || 1, R = 170 * unit;
        if (n < R) { ax += dx / n * (R - n) * 2; ay += dy / n * (R - n) * 2; }
      }
    }
    if (jelly) {
      // Sinks slowly and climbs with each contraction.
      if (f.kick <= -1.8) { f.vy -= 45 * unit; f.kick = .7; f.puff = 1; }
      ay += 15 * unit;
      if (f.y < ceiling() + L) f.vy += 80 * unit * dt;
      if (f.y > floorY() - L) f.vy -= 70 * unit * dt;
      const m = L;
      if (!f.leave) { if (f.x < m) ax += base; if (f.x > field.w - m) ax -= base; }
      f.vx += ax * dt * 1.6; f.vy += ay * dt;
      const drag = Math.exp(-dt * 1.1);
      f.vy *= drag;
      const top = f.leave ? 220 * unit : base * 3;
      f.vx = clamp(f.vx * (f.leave ? 1 : drag), -top, top);
      // Visitors drift in from the side.
      if (!f.leave && f.x < 0) f.vx = base * 2.2;
      if (!f.leave && f.x > field.w) f.vx = -base * 2.2;
    } else {
      f.vx += ax * dt; f.vy += ay * dt;
      f.vy *= Math.exp(-dt * .7);
      const now = Math.hypot(f.vx, f.vy) || 1;
      const max = f.leave ? Math.max(base * 4, 240 * unit) : base * (1.15 + .6 * energy + 1.1 * f.burst + (dance && d.school ? 1.6 : 0)) + (f.puff && d.kind === 'squid' ? 90 * unit : 0);
      const min = base * .4;
      const want = now > max ? now + (max - now) * Math.min(1, dt * 4) : now < min ? min : now;
      f.vx *= want / now; f.vy *= want / now;
    }
    f.x += (f.vx + current * (jelly ? .5 : .15)) * dt;
    f.y += f.vy * dt;
    f.y = clamp(f.y, Math.min(ceiling() + L * (jelly ? .55 : .25), field.h * .4), floorY() + 8);
    if (Math.abs(f.vx) > base * .12 + 2) { const side = f.vx > 0 ? 1 : -1; f.face += clamp(side - f.face, -dt * 4.5, dt * 4.5); }
    f.pitch += (clamp(Math.atan2(f.vy, Math.abs(f.vx) + 12), -.6, .6) - f.pitch) * Math.min(1, dt * 5);
    f.phase += dt * (3 + Math.hypot(f.vx, f.vy) / (L * .22 + 4));
    if (f.trail) {
      const gap = L / f.trail.length;
      let px = f.x, py = f.y;
      f.trail[0].x = px; f.trail[0].y = py;
      for (let i = 1; i < f.trail.length; i++) {
        const p = f.trail[i], dx = p.x - px, dy = p.y - py, n = Math.hypot(dx, dy) || 1;
        if (n > gap) { p.x = px + dx / n * gap; p.y = py + dy / n * gap; }
        px = p.x; py = p.y;
      }
    }
    const m = L * (f.trail ? 1.2 : .7);
    if (f.leave && (f.x < -m || f.x > field.w + m || f.leave > 9)) f.out = true;
    // A stray that somehow got far outside is brought back.
    if (!f.leave && (f.x < -320 || f.x > field.w + 320)) f.x = clamp(f.x, -100, field.w + 100);
  }
  function population(dt) {
    refill -= dt;
    if (refill > 0 || dive) return;
    refill = 3.5;
    const list = roster();
    const short = list.filter(d => countOf(d) < d.n);
    if (short.length && fish.length < fishMax()) spawn(short[Math.floor(Math.random() * short.length)], true);
    // A grown fish sometimes swims off so that small ones can take its place.
    const grown = fish.filter(f => !f.leave && f.grow > .55 && f.age > 45);
    if (grown.length > 3 && Math.random() < .25) grown[Math.floor(Math.random() * grown.length)].leave = .001;
  }
  function step(dt) {
    if (!sized) return;
    time += dt; zoneTime += dt;
    listen(dt);
    if (dive) {
      dive += dt;
      for (let i = 0; i < 2; i++) if (Math.random() < .7) bubble(rand(0, field.w), field.h + 8, rand(2, 7));
      if (dive >= DIVE_TIME) { dive = 0; visit++; fish = fish.filter(f => !f.leave); food.length = 0; enterZone(nextZone); }
    } else if (zoneTime >= ZONE_TIME) {
      dive = .001; dance = 0; nextZone = (zone + 1) % ZONES.length; visitor = null;
      for (const f of fish) f.leave = .001;
    } else progress();
    population(dt);

    bubbleAcc += dt * (.8 + bass * bass * 14);
    while (bubbleAcc >= 1) { bubbleAcc--; const v = vents[Math.floor(Math.random() * vents.length)]; bubble(v * field.w + rand(-10, 10), floorY() + rand(-4, 12), rand(1.5, 3 + 4 * bass)); }
    for (const b of bubbles) { b.p += dt * 3; b.y -= b.v * (1 + bass * .9 + (dive ? 4 : 0)) * dt; b.x += (current * .8 + Math.sin(b.p) * 14) * dt; }
    bubbles = bubbles.filter(b => b.y > -10);

    for (const o of food) {
      o.p += dt * 2.4;
      if (o.y < floorY() + 4) { o.y += o.vy * dt; o.x = clamp(o.x + (current * .45 + Math.sin(o.p) * 9) * dt, 8, field.w - 8); }
      else { o.rest += dt; if (o.rest > 2.5) o.eaten = true; }
    }
    const reach = Math.min(field.w * .78, field.h * 1.1);
    for (const w of swells) {
      w.t += dt * 1.17;
      for (const f of fish) {
        if (f.leave || w.t >= 1 || w.touched.has(f)) continue;
        const dx = f.x-w.x*field.w, dy=f.y-w.y*field.h;
        const distance = Math.hypot(dx,dy);
        if (distance > w.t*reach) continue;
        w.touched.add(f);
        const impulse=(54+64*w.strength)*(1-w.t)*unit/(distance || 1);
        f.vx += dx*impulse; f.vy += dy*impulse; f.glow=1; f.burst=.85;
      }
    }
    swells = swells.filter(w=>w.t<1);
    for (const f of fish) swim(f, dt);
    food = food.filter(o => !o.eaten);
    fish = fish.filter(f => !f.out);

    for (const p of plankton) {
      p.x += (current * p.z + Math.sin(time * .5 + p.p) * 5) * dt;
      p.y += (Math.cos(time * .4 + p.p) * 4 + (dive ? -160 * p.z : 2)) * dt;
      p.x = (p.x + field.w) % field.w; p.y = (p.y + field.h) % field.h;
    }
    for (const r of ripples) r.t += dt * 1.4;
    ripples = ripples.filter(r => r.t < 1);
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    sparks = sparks.filter(p => p.life > 0);
    if (visitor) {
      const v = visitor;
      v.t += dt;
      const speed = (v.type === 'whale' ? 34 : v.type === 'chain' ? 30 : 46) * unit;
      v.x += v.dir * speed * (1 + .4 * energy) * dt;
      v.y += Math.sin(v.t * .5) * 9 * dt - (beatGlow > .9 ? 1.5 : 0) * dt;
      if (v.dir > 0 ? v.x > field.w + 300 * unit : v.x < -300 * unit) visitor = null;
    }
    for (const t of toasts.slice(0, 1)) t.t += dt;
    if (toasts.length && toasts[0].t > 3.6) toasts.shift();
  }

  // ---------- sprites ----------
  const glows = new Map(), sprites = new Map(), backs = new Map();
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function glow(hue) {
    let g = glows.get(hue);
    if (g) return g;
    g = make(96, 96);
    const c = g.getContext('2d'), grad = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, hsl(hue, 95, 72, .85));
    grad.addColorStop(.35, hsl(hue, 95, 60, .3));
    grad.addColorStop(1, hsl(hue, 95, 50, 0));
    c.fillStyle = grad; c.fillRect(0, 0, 96, 96);
    glows.set(hue, g);
    return g;
  }
  function light(hue, x, y, w, h, alpha) {
    if (alpha <= .01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glow(hue), x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  const oval = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, TAU); };
  // An offscreen picture in css px around the origin, supersampled for growth.
  function picture(w, h, ox, oy, draw) {
    const k = dpr * 1.3, img = make(w * k, h * k), c = img.getContext('2d');
    c.setTransform(k, 0, 0, k, ox * k, oy * k);
    draw(c);
    return { img, x: -ox, y: -oy, w, h };
  }
  const put = (c, s, scale = 1, sy = scale) => c.drawImage(s.img, s.x * scale, s.y * sy, s.w * scale, s.h * sy);

  function fishArt(d) {
    const L = d.len * unit, H = L * d.hr * .5, h = d.h, sat = d.sat, angler = d.kind === 'angler', puffer = d.kind === 'puffer';
    const tall = d.fin === 'tall';
    const body = picture(L * 1.3, H * 4.4 + 8, L * .66, H * 2.2 + 4, c => {
      const path = () => {
        c.beginPath();
        c.moveTo(L * .5, angler ? H * .1 : 0);
        c.bezierCurveTo(L * .42, -H * 1.05, L * .02, -H * 1.35, -L * .38, -H * .16);
        c.lineTo(-L * .38, H * .16);
        c.bezierCurveTo(L * .02, H * 1.3, L * .4, H * 1.0, L * .5, angler ? H * .1 : 0);
        c.closePath();
      };
      c.fillStyle = hsl(d.h2, 85, 62, .75);
      c.beginPath(); c.moveTo(L * .2, -H * .8);
      c.quadraticCurveTo(-L * (tall ? .12 : .02), -H * (tall ? 2.3 : 1.5), -L * (tall ? .34 : .24), -H * (tall ? 1.9 : 1.05));
      c.lineTo(-L * .22, -H * .5); c.fill();
      c.beginPath(); c.moveTo(L * .1, H * .8);
      c.quadraticCurveTo(-L * (tall ? .12 : .06), H * (tall ? 2.2 : 1.4), -L * (tall ? .34 : .24), H * (tall ? 1.85 : 1.0));
      c.lineTo(-L * .22, H * .45); c.fill();
      if (puffer) {
        c.strokeStyle = hsl(h, sat, 72); c.lineWidth = 1.4;
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.beginPath(); c.moveTo(L * .06 + Math.cos(a) * L * .3, Math.sin(a) * H * .8); c.lineTo(L * .06 + Math.cos(a) * L * .44, Math.sin(a) * H * 1.18); c.stroke(); }
      }
      const g = c.createLinearGradient(0, -H, 0, H);
      g.addColorStop(0, hsl(h, sat, d.lit - 24));
      g.addColorStop(.45, hsl(h, sat, d.lit));
      g.addColorStop(1, hsl(h, sat * .7, Math.min(90, d.lit + 24)));
      path(); c.fillStyle = g; c.fill();
      c.save(); path(); c.clip();
      if (d.pat === 'bands') { c.fillStyle = hsl(d.h2, 70, 20, .72); for (const x of [.27, -.02, -.27]) { oval(c, L * x, 0, L * .055, H * 1.5, .08); c.fill(); } }
      if (d.pat === 'line') {
        c.strokeStyle = hsl(d.h, 100, 82); c.lineWidth = H * .26; c.beginPath(); c.moveTo(L * .4, -H * .18); c.quadraticCurveTo(0, -H * .3, -L * .4, 0); c.stroke();
        c.fillStyle = hsl(d.h2, 92, 60, .85); c.beginPath(); c.moveTo(L * .1, H * .12); c.lineTo(-L * .4, -H * .05); c.lineTo(-L * .4, H * .6); c.lineTo(0, H); c.fill();
      }
      if (d.pat === 'spots') { c.fillStyle = hsl(d.h2, 90, puffer ? 26 : 72, .85); for (let i = 0; i < 11; i++) { oval(c, L * (-.3 + (i * .37) % .55), H * (((i * .61) % 1) - .72), L * .028, L * .028); c.fill(); } }
      if (puffer) { c.fillStyle = hsl(50, 60, 86, .9); oval(c, L * .08, H * .95, L * .42, H * .55); c.fill(); }
      c.fillStyle = '#ffffff'; c.globalAlpha = .2; oval(c, L * .12, -H * .52, L * .27, H * .2, -.05); c.fill();
      c.restore();
      c.strokeStyle = hsl(h, sat, d.lit - 30, .55); c.lineWidth = 1.3;
      c.beginPath(); c.arc(L * .34, 0, H * .66, 2.3, 3.98); c.stroke();
      if (angler) {
        c.fillStyle = '#04030a'; c.beginPath(); c.moveTo(L * .5, H * .1); c.quadraticCurveTo(L * .26, H * .06, L * .14, H * .3); c.quadraticCurveTo(L * .3, H * .66, L * .44, H * .5); c.fill();
        c.fillStyle = '#e8f4ff';
        for (let i = 0; i < 5; i++) { const x = L * (.19 + i * .062); c.beginPath(); c.moveTo(x, H * .17); c.lineTo(x + L * .018, H * .42); c.lineTo(x + L * .036, H * .16); c.fill(); c.beginPath(); c.moveTo(x + L * .02, H * .6); c.lineTo(x + L * .036, H * .36); c.lineTo(x + L * .052, H * .56); c.fill(); }
      }
      const er = angler ? L * .045 : Math.max(2, L * .062), ey = -H * (angler ? .34 : .2), ex = L * .31;
      c.fillStyle = '#f4fbff'; oval(c, ex, ey, er, er); c.fill();
      c.fillStyle = '#07111f'; oval(c, ex + er * .22, ey, er * .62, er * .62); c.fill();
      c.fillStyle = '#ffffff'; oval(c, ex + er * .42, ey - er * .3, er * .2, er * .2); c.fill();
    });
    const tail = picture(L * .62, H * 3.6 + 8, L * .56, H * 1.8 + 4, c => {
      const g = c.createLinearGradient(-L * .42, 0, 0, 0);
      g.addColorStop(0, hsl(d.h2, 90, 66, .55)); g.addColorStop(1, hsl(h, sat, d.lit, .95));
      c.fillStyle = g; c.beginPath(); c.moveTo(L * .03, -H * .14);
      if (d.tail === 'veil') { c.bezierCurveTo(-L * .2, -H * .5, -L * .34, -H * 1.7, -L * .52, -H * 1.25); c.bezierCurveTo(-L * .38, -H * .3, -L * .38, H * .3, -L * .52, H * 1.35); c.bezierCurveTo(-L * .32, H * 1.6, -L * .2, H * .5, L * .03, H * .14); }
      else if (d.tail === 'fan') { c.quadraticCurveTo(-L * .12, -H * .7, -L * .27, -H * .86); c.quadraticCurveTo(-L * .36, 0, -L * .27, H * .86); c.quadraticCurveTo(-L * .12, H * .7, L * .03, H * .14); }
      else if (d.tail === 'round') { c.quadraticCurveTo(-L * .18, -H * .75, -L * .25, -H * .28); c.quadraticCurveTo(-L * .3, H * .5, -L * .18, H * .55); c.quadraticCurveTo(-L * .08, H * .5, L * .03, H * .14); }
      else if (d.tail === 'point') { c.lineTo(-L * .24, -H * .55); c.lineTo(-L * .14, 0); c.lineTo(-L * .24, H * .55); c.lineTo(L * .03, H * .14); }
      else { c.quadraticCurveTo(-L * .14, -H * .5, -L * .34, -H * 1.02); c.quadraticCurveTo(-L * .2, 0, -L * .34, H * 1.02); c.quadraticCurveTo(-L * .14, H * .5, L * .03, H * .14); }
      c.fill();
      c.strokeStyle = hsl(d.h2, 90, 84, .45); c.lineWidth = .9;
      for (const a of [-.55, -.18, .18, .55]) { c.beginPath(); c.moveTo(-L * .02, a * H * .2); c.lineTo(-L * .22, a * H * 1.15); c.stroke(); }
    });
    let lamps = null;
    if (d.lamp) lamps = picture(L * 1.2, H * 3 + 12, L * .6, H * 1.5 + 6, c => {
      const dot = (x, y, r, hue) => c.drawImage(glow(hue), x - r, y - r, r * 2, r * 2);
      if (d.lamp === 2) for (let i = 0; i < 6; i++) dot(L * (.3 - i * .12), H * (.55 - Math.abs(i - 2) * .07), L * .09 + 2, d.h2);
      else for (let i = 0; i < 6; i++) dot(L * (.34 - i * .13), -H * (.2 - i * .03), L * .1 + 2, d.rare ? d.h2 : d.h);
    });
    return { body, tail, lamps };
  }
  function jellyArt(d) {
    const L = d.len * unit, r = L * .5;
    return { body: picture(L * 1.2, L * .95, r * 1.2, L * .68, c => {
      const g = c.createRadialGradient(0, -r * .5, r * .05, 0, -r * .2, r * 1.15);
      g.addColorStop(0, hsl(d.h2, 95, 85, .85)); g.addColorStop(.5, hsl(d.h, 85, 66, .42)); g.addColorStop(1, hsl(d.h, 90, 60, .12));
      c.fillStyle = g; c.beginPath(); c.moveTo(-r, r * .12);
      c.bezierCurveTo(-r * 1.04, -r * 1.34, r * 1.04, -r * 1.34, r, r * .12);
      for (let i = 0; i < 6; i++) { const x = r - (i + 1) * r / 3; c.quadraticCurveTo(x + r / 6, -r * .14, x, r * .12); }
      c.fill();
      c.strokeStyle = hsl(d.h, 95, 80, .8); c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = hsl(d.h2, 95, 82, .75); c.lineWidth = Math.max(1.5, r * .07);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * r * .34; oval(c, x, -r * .42, r * .1, r * .2, x / r * .5); c.stroke(); }
    }) };
  }
  function squidArt(d) {
    const L = d.len * unit;
    return { body: picture(L * 1.2, L * .7, L * .55, L * .35, c => {
      c.fillStyle = hsl(d.h, 75, 58, .75);
      c.beginPath(); c.moveTo(L * .55, 0); c.lineTo(L * .26, -L * .25); c.lineTo(L * .22, 0); c.lineTo(L * .26, L * .25); c.fill();
      const g = c.createLinearGradient(0, -L * .18, 0, L * .18);
      g.addColorStop(0, hsl(d.h, 75, 44)); g.addColorStop(1, hsl(d.h, 85, 76));
      c.fillStyle = g; c.beginPath(); c.moveTo(L * .55, 0); c.quadraticCurveTo(L * .2, -L * .23, -L * .14, -L * .12); c.lineTo(-L * .14, L * .12); c.quadraticCurveTo(L * .2, L * .23, L * .55, 0); c.fill();
      c.fillStyle = '#f4fbff'; oval(c, -L * .05, -L * .03, L * .08, L * .08); c.fill();
      c.fillStyle = '#07111f'; oval(c, -L * .07, -L * .03, L * .048, L * .048); c.fill();
    }) };
  }
  function seahorseArt(d) {
    const L = d.len * unit;
    return { body: picture(L * .9, L * 1.2, L * .45, L * .6, c => {
      c.fillStyle = hsl(d.h2, 90, 68, .8); c.beginPath(); c.moveTo(-L * .1, -L * .08); c.quadraticCurveTo(-L * .34, -L * .02, -L * .16, L * .16); c.fill();
      c.strokeStyle = hsl(d.h, 88, 60); c.lineCap = 'round';
      // Body and curled tail as a tapering run of dots along a curve.
      const pts = [[.02, -.24], [.11, -.08], [.1, .08], [-.04, .2], [-.06, .34], [.04, .43], [.15, .39], [.13, .3], [.07, .32]];
      for (let i = 0; i < pts.length - 1; i++) { c.lineWidth = L * Math.max(.035, .2 - i * .027); c.beginPath(); c.moveTo(pts[i][0] * L, pts[i][1] * L); c.lineTo(pts[i + 1][0] * L, pts[i + 1][1] * L); c.stroke(); }
      c.fillStyle = hsl(d.h, 90, 64); oval(c, L * .03, -L * .3, L * .13, L * .11, .5); c.fill();
      c.lineWidth = L * .07; c.beginPath(); c.moveTo(L * .08, -L * .28); c.lineTo(L * .31, -L * .2); c.stroke();
      c.lineWidth = L * .022; c.strokeStyle = hsl(d.h2, 95, 72);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-L * (.06 - i * .02), -L * .39 + i * L * .02); c.lineTo(-L * (.14 - i * .045), -L * .47 + i * L * .03); c.stroke(); }
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(L * .03, -L * .12 + i * L * .07); c.lineTo(L * (.16 - i * .02), -L * .09 + i * L * .07); c.stroke(); }
      c.fillStyle = '#07111f'; oval(c, L * .06, -L * .31, L * .032, L * .032); c.fill();
      c.fillStyle = '#fff'; oval(c, L * .07, -L * .32, L * .011, L * .011); c.fill();
    }) };
  }
  function shrimpArt(d) {
    const L = d.len * unit;
    return { body: picture(L * 1.9, L * 1.1, L * .8, L * .55, c => {
      c.drawImage(glow(d.h2), -L * .45, -L * .45, L * .9, L * .9);
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) { c.fillStyle = hsl(d.h + i * 5, 92, 66 - i * 3, .95); oval(c, L * (.22 - i * .13), L * (.02 * i * i * .4 - .02), L * (.15 - i * .014), L * (.15 - i * .016), i * -.1); c.fill(); }
      c.strokeStyle = hsl(d.h, 90, 74, .9); c.lineWidth = 1;
      for (const a of [-.34, -.16]) { c.beginPath(); c.moveTo(L * .34, -L * .05); c.quadraticCurveTo(L * .72, L * a * 1.4, L * .98, L * a); c.stroke(); }
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(L * (.16 - i * .11), L * .08); c.lineTo(L * (.2 - i * .12), L * .27); c.stroke(); }
      c.fillStyle = '#fff'; oval(c, L * .3, -L * .06, L * .045, L * .045); c.fill();
    }) };
  }
  function art(d) {
    let s = sprites.get(d.key);
    if (s) return s;
    s = d.kind === 'jelly' ? jellyArt(d) : d.kind === 'squid' ? squidArt(d) : d.kind === 'seahorse' ? seahorseArt(d) : d.kind === 'shrimp' ? shrimpArt(d) : d.kind === 'eel' ? {} : fishArt(d);
    sprites.set(d.key, s);
    return s;
  }

  // ---------- scenery ----------
  function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  const gardens = ZONES.map((z, n) => {
    const r = seeded(977 * (n + 1) + 13);
    return Array.from({ length: 34 }, (_, i) => ({ u: (i * .618 + r() * .05) % 1, h: .55 + r() * .75, p: r() * TAU, kind: z.plants[i % z.plants.length], front: i % 6 === 5, hue: z.glow + (r() * 60 - 30) | 0, tip: z.hues[r() * 4 | 0], v: r() }));
  });
  // Static background of a zone: water, far ridges, sand and corals.
  function backdrop(n) {
    let b = backs.get(n);
    if (b) return b;
    if (backs.size > 1) backs.delete(backs.keys().next().value);
    const z = ZONES[n], img = make(vw, vh), c = img.getContext('2d'), r = seeded(311 * (n + 1) + 7);
    const fy = field.y + floorY(), tips = [];
    const g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, z.top); g.addColorStop(.5, z.mid); g.addColorStop(1, z.bot);
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    z.hills.forEach((col, k) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, vh);
      let x = 0, y = fy - field.h * (.2 - k * .09) * (.5 + r());
      c.lineTo(0, y);
      while (x < vw) {
        const nx = x + 60 + r() * 130, ny = fy - field.h * (.24 - k * .13) * r() - 14;
        c.quadraticCurveTo(x + (nx - x) * .5, Math.min(y, ny) - 18 - r() * 44, nx, ny);
        x = nx; y = ny;
      }
      c.lineTo(vw, vh); c.fill();
    });
    const sand = c.createLinearGradient(0, fy - 20, 0, vh);
    sand.addColorStop(0, z.sand); sand.addColorStop(1, z.bot);
    c.fillStyle = sand; c.beginPath(); c.moveTo(0, vh); c.lineTo(0, fy);
    for (let x = 0; x <= vw + 80; x += 80) c.quadraticCurveTo(x + 40, fy - 16 + r() * 26, x + 80, fy - 4 + r() * 10);
    c.lineTo(vw + 80, vh); c.fill();
    c.fillStyle = '#ffffff';
    for (let i = 0; i < vw / 5; i++) { c.globalAlpha = .03 + r() * .09; c.fillRect(r() * vw, fy + 4 + r() * Math.max(10, vh - fy), 2, 1.5); }
    c.globalAlpha = 1;
    c.lineCap = 'round';
    const branch = (x, y, a, len, w, hue) => {
      const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
      c.strokeStyle = hsl(hue, 52, 26 + (9 - w) * 2); c.lineWidth = w;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + nx) / 2 + (r() - .5) * len * .6, (y + ny) / 2, nx, ny); c.stroke();
      if (w > 3.4) { branch(nx, ny, a - .3 - r() * .4, len * .8, w * .68, hue); branch(nx, ny, a + .3 + r() * .4, len * .8, w * .68, hue); }
      else { c.fillStyle = hsl(hue, 90, 68); c.beginPath(); c.arc(nx, ny, 2.4 * unit, 0, TAU); c.fill(); if (tips.length < 46) tips.push({ x: nx, y: ny, hue, p: r() * TAU }); }
    };
    for (let i = 0; i < z.coral; i++) {
      const x = ((i + .5) / z.coral + (r() - .5) * .08) * vw, hue = z.hues[i % 4], size = (.6 + r() * .7) * unit;
      c.fillStyle = z.hills[1]; oval(c, x, fy + 10, 46 * size, 18 * size); c.fill();
      if (i % 3 === 2) for (let k = 0; k < 7; k++) { c.fillStyle = hsl(hue, 48, 24 + k * 3); oval(c, x + (r() - .5) * 60 * size, fy + 2 - r() * 20 * size, (9 + r() * 12) * size, (8 + r() * 10) * size); c.fill(); }
      else for (let k = -1; k <= 1; k++) branch(x + k * 9 * size, fy + 8, -Math.PI / 2 + k * .45, 24 * size, 8 * size, hue);
    }
    for (const v of vents) { c.fillStyle = z.hills[0]; c.beginPath(); c.moveTo(v * vw - 22 * unit, fy + 16); c.lineTo(v * vw - 7 * unit, fy - 8 * unit); c.lineTo(v * vw + 7 * unit, fy - 8 * unit); c.lineTo(v * vw + 24 * unit, fy + 16); c.fill(); }
    b = { img, tips };
    backs.set(n, b);
    return b;
  }
  let ray = null;
  function rayArt() {
    if (ray) return ray;
    ray = make(128, 512);
    const c = ray.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, 'rgba(150,215,255,.055)'); g.addColorStop(1, 'rgba(150,215,255,0)');
      c.fillStyle = g; const w = 4 + i * 3.4;
      c.beginPath(); c.moveTo(48 - w * .25, 0); c.lineTo(48 + w * .25, 0); c.lineTo(80 + w * .7, 512); c.lineTo(80 - w * .7, 512); c.fill();
    }
    return ray;
  }

  // ---------- drawing ----------
  function plants(n, front, shift) {
    const list = gardens[n], count = Math.round(clamp(field.w / 34, 14, list.length));
    const fy = floorY() + 8 + shift, lights = [];
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const p = list[i];
      if (p.front !== front) continue;
      const x = p.u * field.w, y = fy + (front ? 14 : p.v * 10);
      const bend = Math.sin(time * (.7 + mid * .5) + p.p) * (9 + 10 * mid) * unit + current * .55;
      if (p.kind === 'kelp') {
        const h = field.h * .42 * p.h;
        ctx.strokeStyle = hsl(p.hue, 50, front ? 17 : 25); ctx.lineWidth = 5 * unit;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - bend * .5, y - h * .55, x + bend * 1.4, y - h); ctx.stroke();
        ctx.fillStyle = hsl(p.hue, 55, front ? 20 : 30, .9);
        for (let k = 1; k <= 6; k++) {
          const t = k / 6.4, q = 1 - t, lx = q * q * x + 2 * q * t * (x - bend * .5) + t * t * (x + bend * 1.4), ly = q * q * y + 2 * q * t * (y - h * .55) + t * t * (y - h);
          const side = k % 2 ? 1 : -1, a = side * (.75 - t * .3) + bend * .006;
          oval(ctx, lx + Math.cos(a) * side * 14 * unit, ly - 4 * unit, 17 * unit, 5.5 * unit, side > 0 ? a - 1.15 : -a + 1.15); ctx.fill();
          if (k % 3 === 0) lights.push([p.hue + 20, lx + side * 18 * unit, ly - 8 * unit, 16]);
        }
        lights.push([p.hue + 20, x + bend * 1.4, y - h, 24]);
      } else if (p.kind === 'grass') {
        const h = 62 * p.h * unit * (front ? 1.25 : 1);
        ctx.strokeStyle = hsl(p.hue, 55, front ? 19 : 32); ctx.lineWidth = 3.4 * unit;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath(); ctx.moveTo(x + k * 3 * unit, y);
          ctx.quadraticCurveTo(x + k * 7 * unit, y - h * .6, x + k * 13 * unit + bend, y - h * (1 - Math.abs(k) * .17)); ctx.stroke();
        }
        lights.push([p.hue + 30, x + bend, y - h, 17]);
      } else if (p.kind === 'anemone') {
        const h = 34 * p.h * unit, hue = p.tip;
        ctx.strokeStyle = hsl(hue, 66, front ? 34 : 46, .92); ctx.lineWidth = 3.2 * unit;
        for (let k = -4; k <= 4; k++) {
          const tx = x + k * 7 * unit + Math.sin(time * 1.7 + p.p + k) * 4 * unit + bend * .45;
          const ty = y - h - (4 - Math.abs(k)) * 4 * unit;
          ctx.beginPath(); ctx.moveTo(x + k * 2 * unit, y); ctx.quadraticCurveTo(x + k * 6 * unit, y - h * .7, tx, ty); ctx.stroke();
          if (k % 2 === 0) lights.push([hue, tx, ty, 13]);
        }
      } else {
        const h = 54 * p.h * unit;
        ctx.strokeStyle = hsl(p.hue, 30, 24); ctx.lineWidth = 10 * unit;
        for (const [dx, k] of [[-9, .7], [3, 1], [15, .5]]) {
          ctx.beginPath(); ctx.moveTo(x + dx * unit, y); ctx.lineTo(x + dx * 1.3 * unit + bend * .08, y - h * k); ctx.stroke();
          lights.push([p.tip, x + dx * 1.3 * unit + bend * .08, y - h * k, 26]);
        }
      }
    }
    // Highs and beats make the plant tips glow.
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lights.length; i++) {
      const [hue, x, y, s] = lights[i];
      const a = .16 + high * .75 * (.6 + .4 * Math.sin(time * 5 + i * 2.3)) + beatGlow * .25;
      light(Math.round(hue / 5) * 5, x, y, s * unit * (1.1 + high * 1.3), s * unit * (1.1 + high * 1.3), a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function eel(f) {
    const d = f.d, t = f.trail, n = t.length, w = d.len * unit * (1 + f.grow * .45) * .052;
    const spine = t.map((p, i) => {
      const q = t[Math.max(0, i - 1)], o = t[Math.min(n - 1, i + 1)], dx = q.x - o.x, dy = q.y - o.y, m = Math.hypot(dx, dy) || 1;
      const nx = -dy / m, ny = dx / m, sway = Math.sin(f.phase * .8 - i * .62) * w * 1.3 * Math.min(1, i / 4);
      const half = i < 2 ? w * (.8 + i * .2) : w * Math.max(.06, 1 - Math.pow((i - 1) / (n - 1), 1.4));
      return { x: p.x + nx * sway, y: p.y + ny * sway, nx, ny, half };
    });
    const outline = k => {
      ctx.beginPath();
      spine.forEach((p, i) => ctx.lineTo(p.x + p.nx * p.half * k(i), p.y + p.ny * p.half * k(i)));
      for (let i = n - 1; i >= 0; i--) { const p = spine[i]; ctx.lineTo(p.x - p.nx * p.half * k(i), p.y - p.ny * p.half * k(i)); }
      ctx.closePath();
    };
    // Rippling fin membrane, then the body.
    ctx.fillStyle = hsl(d.h2, 90, 66, .3);
    outline(i => 1.55 + Math.sin(f.phase * 2 - i * 1.3) * .35); ctx.fill();
    const head = spine[0], tail = spine[n - 1], g = ctx.createLinearGradient(head.x, head.y, tail.x + .1, tail.y);
    g.addColorStop(0, hsl(d.h, 75, 66)); g.addColorStop(1, hsl(d.h + 40, 70, 38));
    ctx.fillStyle = g; outline(() => 1); ctx.fill();
    ctx.beginPath(); ctx.arc(head.x, head.y, head.half, 0, TAU); ctx.fill();
    const eye = spine[1];
    ctx.fillStyle = '#f4fbff'; oval(ctx, eye.x, eye.y - w * .2, w * .36, w * .36); ctx.fill();
    ctx.fillStyle = '#07111f'; oval(ctx, eye.x, eye.y - w * .2, w * .2, w * .2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 3; i < n - 1; i += 2) {
      // Pulses of light travel from head to tail.
      const run = .5 + .5 * Math.sin(time * 6 - i * .8);
      light(d.h2, spine[i].x, spine[i].y, w * 3.4, w * 3.4, .15 + run * (.3 + high * .7) + f.glow * .3);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function creature(f) {
    const d = f.d, grow = 1 + f.grow * .45, L = d.len * unit * grow;
    const halo = (d.rare ? .2 : d.lamp || d.kind === 'jelly' ? .08 : 0) + high * (d.lamp || d.rare || d.kind === 'jelly' ? .5 : .14) + f.glow * .5;
    if (halo > .04) {
      ctx.globalCompositeOperation = 'lighter';
      const size = d.kind === 'eel' ? L * .5 : L * (d.kind === 'jelly' ? 2.1 : 1.7);
      light(d.rare || f.glow > .2 ? d.h2 : d.h, f.x, f.y, size, size * (d.kind === 'jelly' ? 1 : .8), halo);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (f.trail) return eel(f);
    const s = art(d);
    ctx.save();
    ctx.translate(f.x, f.y);
    if (d.kind === 'jelly') {
      const squeeze = f.puff * .2 + Math.sin(f.phase * .7) * .04, r = L * .5;
      ctx.rotate(clamp(f.vx / 260, -.25, .25));
      ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * r * .27 * (1 - squeeze), len = L * (i % 2 ? 1.3 : .85);
        const a = Math.sin(time * 2.1 + i + f.phase) * r * .28 - f.vx * .35, b = Math.sin(time * 2.6 + i * 1.7) * r * .34 - current * .4;
        ctx.strokeStyle = hsl(i % 2 ? d.h : d.h2, 90, 76, i % 2 ? .5 : .75); ctx.lineWidth = (i % 2 ? 1.4 : 2.8) * unit * grow;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + a, len * .35, x - a + b, len * .66, x + b, len * (1 + squeeze)); ctx.stroke();
      }
      put(ctx, s.body, grow * (1 - squeeze), grow * (1 + squeeze * .8));
    } else if (d.kind === 'seahorse') {
      ctx.translate(0, Math.sin(time * 1.8 + f.phase * .1) * 5 * unit);
      ctx.scale(f.face, 1); ctx.rotate(Math.sin(time * 1.2 + d.key) * .08 + f.pitch * .25);
      put(ctx, s.body, grow);
    } else if (d.kind === 'squid') {
      // The mantle leads; arms trail behind.
      ctx.scale(f.face, 1); ctx.rotate(f.pitch);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const y = (i - 2.5) * L * .042, wave = Math.sin(f.phase * .9 + i * 1.4) * L * .12 * (1 - f.puff * .7);
        ctx.strokeStyle = hsl(d.h, 80, 68, .85); ctx.lineWidth = L * .032;
        ctx.beginPath(); ctx.moveTo(-L * .1, y); ctx.quadraticCurveTo(-L * .36, y * (2 - f.puff) + wave, -L * (.55 + (i % 3) * .08), y * (3 - f.puff * 2.4) - wave); ctx.stroke();
      }
      put(ctx, s.body, grow * (1 + f.puff * .08), grow * (1 - f.puff * .15));
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) light(d.h2, L * (.04 + i * .11), L * .02, L * .2, L * .2, .25 + high * .75 * (.5 + .5 * Math.sin(time * 4 + i)));
    } else if (d.kind === 'shrimp') {
      ctx.scale(f.face, 1); ctx.rotate(f.pitch + Math.sin(f.phase) * .08);
      put(ctx, s.body, grow);
    } else {
      const face = Math.abs(f.face) < .12 ? (f.face < 0 ? -.12 : .12) : f.face;
      const puff = d.kind === 'puffer' ? 1 + f.puff * .28 : 1;
      const wag = Math.sin(f.phase);
      ctx.scale(face, 1); ctx.rotate(f.pitch + Math.sin(f.phase - 1.4) * .035);
      ctx.save();
      ctx.translate(-L * .36 * puff, wag * L * .025);
      ctx.rotate(wag * .2);
      put(ctx, s.tail, grow * (1 - Math.abs(Math.cos(f.phase)) * .16), grow);
      ctx.restore();
      put(ctx, s.body, grow * puff);
      // Pectoral fin paddling.
      ctx.fillStyle = hsl(d.h2, 90, 74, .65);
      const fy = L * d.hr * .12;
      ctx.beginPath(); ctx.moveTo(L * .14, fy);
      ctx.quadraticCurveTo(-L * .02, fy + L * (.16 + Math.sin(f.phase * 1.3) * .06), -L * .09, fy + L * .08);
      ctx.quadraticCurveTo(0, fy + L * .02, L * .14, fy); ctx.fill();
      if (s.lamps) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(.3 + high * .8 + f.glow * .4 + .15 * Math.sin(time * 3 + f.phase * .3), 0, 1); put(ctx, s.lamps, grow * puff); ctx.globalAlpha = 1; }
      if (d.kind === 'angler') {
        const H = L * d.hr * .5, tx = L * .62 + Math.sin(time * 1.6) * L * .04, ty = -H * .75 + Math.sin(time * 2.3) * L * .03;
        ctx.strokeStyle = hsl(d.h, 45, 56); ctx.lineWidth = 2 * unit;
        ctx.beginPath(); ctx.moveTo(L * .2, -H * .8); ctx.quadraticCurveTo(L * .42, -H * 1.9, tx, ty); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        light(d.h2, tx, ty, L * (.55 + high * .7 + beatGlow * .15), L * (.55 + high * .7 + beatGlow * .15), .8);
        ctx.fillStyle = '#fffbe0'; oval(ctx, tx, ty, L * .032, L * .032); ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawVisitor() {
    const v = visitor;
    if (!v) return;
    const s = unit * (vw < 560 ? .85 : 1), flap = Math.sin(v.t * (v.type === 'whale' ? 1 : 1.9));
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(v.dir * s, s);
    if (v.type === 'turtle') {
      const flipper = (x, y, a, len) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#3f9d86'; oval(ctx, -len * .5, 0, len * .56, len * .18, 0); ctx.fill(); ctx.restore(); };
      flipper(20, -18, .7 + flap * .5, 76); flipper(-54, 14, -.35 - flap * .2, 44);
      ctx.fillStyle = '#5fbf9f'; oval(ctx, 80, -2, 30, 20, -.1); ctx.fill();
      ctx.fillStyle = '#d8fff0'; oval(ctx, 92, -8, 5, 5); ctx.fill(); ctx.fillStyle = '#07111f'; oval(ctx, 93.5, -8, 2.8, 2.8); ctx.fill();
      ctx.fillStyle = '#1f6b62'; ctx.beginPath(); ctx.moveTo(-70, 8); ctx.bezierCurveTo(-60, -62, 56, -64, 68, 6); ctx.quadraticCurveTo(0, 30, -70, 8); ctx.fill();
      ctx.strokeStyle = '#7fe0c4'; ctx.lineWidth = 2;
      for (const [x, y] of [[-34, -16], [2, -27], [36, -15], [-14, 2], [20, 2]]) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 11); } ctx.closePath(); ctx.stroke(); }
      flipper(34, 10, -.75 - flap * .55, 90);
    } else if (v.type === 'manta') {
      ctx.strokeStyle = '#2f5f6e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.quadraticCurveTo(-120, flap * 12, -185, -flap * 9); ctx.stroke();
      ctx.fillStyle = '#214b5e'; ctx.beginPath(); ctx.moveTo(78, -4); ctx.quadraticCurveTo(18, -26, -18, -96 * (.55 + .45 * flap)); ctx.quadraticCurveTo(-32, -22, -72, 0); ctx.quadraticCurveTo(-32, 20, -18, 96 * (.55 - .45 * flap) + 8); ctx.quadraticCurveTo(18, 30, 78, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#86e8dc'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#214b5e'; oval(ctx, 84, -6, 14, 4, -.4); ctx.fill(); oval(ctx, 84, 10, 14, 4, .4); ctx.fill();
      ctx.fillStyle = '#d8fff8'; oval(ctx, 62, -2, 3.5, 3.5); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) light(165, 30 - i * 14, Math.sin(i * 2) * 12, 18, 18, .3 + high * .7);
    } else if (v.type === 'whale') {
      ctx.globalAlpha = .6;
      ctx.fillStyle = '#2b3f7a'; ctx.beginPath(); ctx.moveTo(230, 8); ctx.bezierCurveTo(196, -76, 20, -78, -150, -14); ctx.quadraticCurveTo(-200, -2 + flap * 16, -250, -44 + flap * 30); ctx.quadraticCurveTo(-232, flap * 24, -256, 40 + flap * 26); ctx.quadraticCurveTo(-204, 8 + flap * 14, -150, 12); ctx.bezierCurveTo(-30, 76, 180, 74, 230, 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(60, 36); ctx.quadraticCurveTo(24, 118 + flap * 14, -34, 112 + flap * 20); ctx.quadraticCurveTo(12, 78, 18, 44); ctx.fill();
      ctx.strokeStyle = '#8fb2ff'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(224 - i * 5, 20 + i * 8); ctx.quadraticCurveTo(140, 48 + i * 8, 40 - i * 8, 40 + i * 7); ctx.stroke(); }
      ctx.fillStyle = '#e6efff'; oval(ctx, 168, -4, 5, 5); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) light(205, 180 - i * 40, -34 + Math.abs(i - 3) * 3, 16, 16, .25 + high * .75 * (.5 + .5 * Math.sin(time * 3 - i)));
    } else {
      // A drifting string of little lamps.
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) {
        const x = 130 - i * 13, y = Math.sin(v.t * 1.3 - i * .38) * (8 + i * 1.6), r = i ? 13 - i * .28 : 22;
        const hue = [290, 190, 45, 330][i % 4];
        light(hue, x, y, r * 4, r * 4, .25 + high * .55 + .25 * Math.max(0, Math.sin(time * 5 - i * .6)));
        ctx.globalAlpha = .8; ctx.fillStyle = hsl(hue, 95, 78); oval(ctx, x, y, r * .42, r * .55); ctx.fill();
        ctx.strokeStyle = hsl(hue, 90, 70, .5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + r * .5); ctx.quadraticCurveTo(x - 10, y + 22 + i, x - 16 + Math.sin(v.t * 2 + i) * 6, y + 34 + i * 1.6); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  function pill(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // Small picture of a species, for the collection row and the discovery card.
  function portrait(d, x, y, size) {
    const scale = size / (d.kind === 'eel' ? d.len * .8 : d.kind === 'jelly' ? d.len * 1.5 : d.len * 1.2) / unit;
    const s = art(d);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const L = d.len * unit;
    if (d.kind === 'eel') {
      ctx.lineCap = 'round';
      for (let i = 0; i < 11; i++) { ctx.strokeStyle = hsl(d.h + i * 4, 75, 62 - i * 2); ctx.lineWidth = L * .09 * (1 - i / 14); ctx.beginPath(); ctx.moveTo(L * (.36 - i * .066), Math.sin(i * .7) * L * .07); ctx.lineTo(L * (.36 - (i + 1) * .066), Math.sin((i + 1) * .7) * L * .07); ctx.stroke(); }
    } else if (d.kind === 'jelly') {
      ctx.translate(0, -L * .15);
      ctx.strokeStyle = hsl(d.h2, 90, 76, .8); ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * L * .14, 0); ctx.quadraticCurveTo(i * L * .24, L * .3, i * L * .12, L * .65); ctx.stroke(); }
      put(ctx, s.body);
    } else if (s.tail) {
      ctx.save(); ctx.translate(-L * .36, 0); put(ctx, s.tail); ctx.restore();
      put(ctx, s.body);
    } else {
      if (d.kind === 'squid') { ctx.translate(L * .1, 0); ctx.strokeStyle = hsl(d.h, 80, 68); ctx.lineWidth = L * .035; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-L * .1, i * L * .04); ctx.lineTo(-L * .55, i * L * .11); ctx.stroke(); } }
      put(ctx, s.body);
    }
    ctx.restore();
  }
  function hud() {
    if (document.body.classList.contains('cinema') || !document.body.classList.contains('chill')) return;
    const z = ZONES[dive ? nextZone : zone], y = Math.max(field.y + 8, hudTop + 4);
    const depth = dive ? ZONES[zone].depth + (z.depth - ZONES[zone].depth) * dive / DIVE_TIME : z.depth + zoneTime * .08;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eef8ff'; ctx.font = '700 18px system-ui'; ctx.fillText(z.name, 14, y + 16);
    ctx.fillStyle = '#a9c8dc'; ctx.font = '500 14px system-ui'; ctx.fillText(`Sâu ${Math.round(depth)} m  ·  Lượt ${cycle() + 1}`, 14, y + 35);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#eef8ff'; ctx.font = '700 18px system-ui'; ctx.fillText(`${found.size} loài`, field.w - 14, y + 16);
    ctx.fillStyle = '#a9c8dc'; ctx.font = '500 14px system-ui'; ctx.fillText(`${fish.length} sinh vật  ·  ${eaten.toLocaleString('vi-VN')} mồi`, field.w - 14, y + 35);
    // Time left in this zone.
    ctx.fillStyle = '#ffffff1f'; ctx.fillRect(14, y + 44, field.w - 28, 2);
    ctx.fillStyle = hsl(z.glow, 85, 70, .85); ctx.fillRect(14, y + 44, (field.w - 28) * clamp(dive ? 0 : zoneTime / ZONE_TIME, 0, 1), 2);
    // This zone's four species: still unknown ones show as a question mark.
    const size = clamp(field.w * .09, 36, 52);
    for (let i = 0; i < 4; i++) {
      const x = 14 + size / 2 + i * (size + 8), cy = y + 54 + size / 2;
      const d = defOf(dive ? nextZone : zone, i, false), has = found.has(d.key), rare = found.has(d.key + 1);
      ctx.fillStyle = '#04101c8c'; ctx.beginPath(); ctx.arc(x, cy, size / 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = rare ? '#ffd978' : has ? hsl(z.glow, 80, 70, .7) : '#ffffff2e'; ctx.lineWidth = rare ? 2.4 : 1.4; ctx.stroke();
      if (has) portrait(d, x, cy, size * .82);
      else { ctx.textAlign = 'center'; ctx.fillStyle = '#7f9ab0'; ctx.font = '700 17px system-ui'; ctx.fillText('?', x, cy + 6); }
    }
    const t = toasts[0];
    if (t) {
      const a = clamp(Math.min(t.t * 3, (3.6 - t.t) * 2), 0, 1);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      const ty = field.y + clamp(field.h * .25, 116, 190) + (1 - a) * 8;
      if (t.d) {
        const w = Math.min(field.w - 40, 320), x = (field.w - w) / 2;
        ctx.fillStyle = '#061423d9'; pill(x, ty, w, 72, 20); ctx.fill();
        ctx.strokeStyle = hsl(t.d.h, 85, 68, .8); ctx.lineWidth = 1.5; ctx.stroke();
        portrait(t.d, x + 48, ty + 36, 64);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#91f6e3'; ctx.font = '700 13px system-ui'; ctx.fillText(t.title.toUpperCase(), x + 92, ty + 29);
        ctx.fillStyle = '#f6f6ef'; ctx.font = `700 ${w < 300 ? 17 : 20}px system-ui`; ctx.fillText(t.d.name, x + 92, ty + 53);
      } else {
        ctx.fillStyle = '#eef8ff'; ctx.font = '700 22px system-ui'; ctx.fillText(t.title, field.w / 2, ty + 30);
      }
      ctx.globalAlpha = 1;
    }
    if (dive) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = clamp(Math.min(dive, DIVE_TIME - dive), 0, 1);
      ctx.fillStyle = '#f6f6ef'; ctx.font = '700 26px system-ui';
      ctx.fillText(nextZone ? 'Lặn xuống sâu hơn…' : 'Nổi lên rạn san hô…', field.w / 2, field.y + field.h * .5);
      ctx.globalAlpha = 1;
    }
  }
  function drawWaterScore() {
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    // The measured signal changes the colour of a large region of water, not a tiny UI meter.
    light(208, field.w*.42,field.h*.8,field.w*1.7,field.h*1.3,.56*bass);
    light(163, field.w*.50,field.h*.44,field.w*1.45,field.h*.8,.46*mid);
    light(302, bloom.x*field.w,bloom.y*field.h,field.w*.88,field.h*.76,.56*high);
    for (const w of swells) {
      const r=Math.max(1,w.t*Math.min(field.w*.78,field.h*1.1)), fade=(1-w.t)*w.strength;
      for (const k of [1,.93]) {
        ctx.beginPath();ctx.arc(w.x*field.w,w.y*field.h,r*k,0,TAU);
        ctx.lineWidth = k===1 ? 2+3*fade : 1;
        ctx.strokeStyle=hsl(k===1?194:216,96,73,fade*(k===1?.86:.48));ctx.stroke();
      }
    }
    const strength=Math.min(1,mid*.8+music.accents[1]*.4);
    if (strength>.025) {
      for (let r=0;r<3;r++){
        ctx.beginPath();
        for (let n=0;n<=36;n++){
          const u=n/36,x=u*field.w;
          const y=ribbonY(u)+(r-1)*(10+field.h*.026*Math.sin(u*Math.PI));
          if(n)ctx.lineTo(x,y);else ctx.moveTo(x,y);
        }
        ctx.strokeStyle=hsl(153+r*11,90,68,strength*(r===1?.55:.29));
        ctx.lineWidth=(r===1?3:1.5)*unit;ctx.stroke();
      }
    }
    // Floating luminous spores gather where the high notes feed the fish.
    const shimmer=music.accents[2];
    if (shimmer>.02) {
      const cx=bloom.x*field.w, cy=bloom.y*field.h;
      for(let n=0;n<9;n++){
        const ang=n*TAU/9+.24, r=(1-shimmer)*74*unit+12*unit;
        const x=cx+Math.cos(ang)*r,y=cy+Math.sin(ang)*r*.65, len=(2+3*shimmer)*unit;
        ctx.strokeStyle=hsl(292+n*3,95,83,shimmer);ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x+len,y);
        ctx.moveTo(x,y-len);ctx.lineTo(x,y+len);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function render() {
    if (!sized || !vw || !vh) return;
    const p = dive ? clamp(dive / DIVE_TIME, 0, 1) : 0, fade = p * p * (3 - 2 * p);
    const back = backdrop(zone);
    ctx.drawImage(back.img, 0, 0, vw, vh);
    if (dive) { ctx.globalAlpha = fade; ctx.drawImage(backdrop(nextZone).img, 0, 0, vw, vh); ctx.globalAlpha = 1; }
    const z = ZONES[dive && fade > .5 ? nextZone : zone];

    ctx.globalCompositeOperation = 'lighter';
    // Light from the surface breathes with the middle of the music.
    const dim = z.depth < 100 ? 1 : .45;
    for (let i = 0; i < 3; i++) {
      // The slant is painted into the sprite: an upright copy is far cheaper than a rotated one.
      const x = vw * (.14 + i * .34) + Math.sin(time * .13 + i * 2) * vw * .07 - current * .25;
      ctx.globalAlpha = clamp((.5 + mid + .25 * Math.sin(time * .4 + i * 1.7)) * dim, 0, 1);
      ctx.drawImage(rayArt(), x - 80 * unit, 0, 160 * unit, vh * (.66 + .14 * (i % 2)));
    }
    ctx.globalAlpha = 1;
    // Bass lifts a glow from the sea floor; corals shine with the highs.
    light(z.glow, vw * .5, field.y + field.h, vw * 1.5, field.h * (.4 + .5 * bass), .08 + .42 * bass * bass + .08 * beatGlow);
    if (!dive) for (const t of back.tips) light(Math.round(t.hue % 360), t.x, t.y, (13 + high * 20) * unit, (13 + high * 20) * unit, .14 + high * .8 * (.55 + .45 * Math.sin(time * 4 + t.p)));
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(field.x, field.y);
    drawWaterScore();
    if (visitor?.type === 'whale') drawVisitor();
    // Plants of the old zone sink away while the new ones rise.
    if (dive) { if (fade < .5) plants(zone, false, fade * 2 * field.h * .6); else plants(nextZone, false, (1 - fade) * 2 * field.h * .6); }
    else plants(zone, false, 0);

    ctx.globalCompositeOperation = 'lighter';
    for (const q of plankton) light(q.hue, q.x, q.y, q.s * (3 + high * 5), q.s * (3 + high * 5), .2 + high * .8 * (q.p > 2.6 ? 1 : .35) + .15 * Math.sin(time * 1.3 + q.p * 3));
    // Streaks that show the current pushing.
    const push = Math.abs(current);
    if (push > 16 * unit) {
      ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 1.2; ctx.globalAlpha = clamp((push - 16 * unit) / 160, 0, .32);
      for (let i = 0; i < 9; i++) {
        const span = field.w + 240, x = ((i * 197 + time * current * 3.2) % span + span) % span - 120, y = field.h * (.16 + (i * .283) % .68);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 6, x + 90 * (1 + bass), y + 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';

    if (visitor && visitor.type !== 'whale') drawVisitor();
    for (const f of fish) if (f.d.kind === 'jelly') creature(f);
    for (const f of fish) if (f.d.kind !== 'jelly') creature(f);

    ctx.globalCompositeOperation = 'lighter';
    for (const o of food) {
      const a = o.rest ? 1 - o.rest / 2.5 : 1, s = (16 + 9 * beatGlow) * unit;
      const foodHue = [40,165,285][o.band] ?? 45;
      const size = o.band === motion.band && o.band >= 0 ? s * (1 + motion.pulse) : s;
      light(foodHue, o.x, o.y, size, size, a);
      ctx.globalAlpha = a; ctx.fillStyle = '#fff3c4'; ctx.fillRect(o.x - 1.8, o.y - 1.8, 3.6, 3.6);
    }
    ctx.globalAlpha = 1;
    for (const q of sparks) light(q.hue, q.x, q.y, 5 + q.life * 14, 5 + q.life * 14, q.life * 1.5);
    ctx.lineWidth = 2;
    for (const r of ripples) {
      ctx.strokeStyle = '#ffe6a8'; ctx.globalAlpha = (1 - r.t) * .7;
      oval(ctx, r.x, r.y, (10 + r.t * 70) * unit, (5 + r.t * 30) * unit); ctx.stroke();
    }
    ctx.globalAlpha = .48; ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const b of bubbles) { ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, TAU); }
    ctx.stroke();
    ctx.fillStyle = '#eefaff';
    for (const b of bubbles) ctx.fillRect(b.x - b.r * .45, b.y - b.r * .55, b.r * .35, b.r * .35);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    plants(dive && fade >= .5 ? nextZone : zone, true, dive ? (fade < .5 ? fade * 2 : (1 - fade) * 2) * field.h * .6 : 0);
    ctx.restore();
    hud();
  }

  // ---------- loop ----------
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    if (++frameNo % 20 === 0) {
      const a = area();
      if (vw !== canvas.clientWidth || vh !== canvas.clientHeight || Math.abs(a.h - field.h) > 2 || Math.abs(a.y - field.y) > 2) relayout();
    }
    step(dt);
    render();
  }
  addEventListener('resize', relayout);
  addEventListener('load', () => {
    relayout();
    plankton = Array.from({ length: PLANKTON }, (_, i) => ({ x: rand(0, field.w), y: rand(0, field.h), z: rand(.2, 1), s: rand(1.2, 3), p: rand(0, TAU), hue: [185, 165, 210, 285][i % 4] }));
    enterZone(0);
    toasts.length = 0;
    // Start with the fish already in the water.
    for (const f of fish) f.x = rand(.1, .9) * field.w;
    drop(2);
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.beatGame = {
    step,
    stats: () => ({ zone, name: ZONES[zone].name, cycle: cycle(), zoneTime: Math.round(zoneTime), species: found.size, fish: fish.length, maxGrow: +Math.max(0, ...fish.map(f => f.grow)).toFixed(2), eaten, born, beats, visitors, dances, blooms, swells:swells.length, hasSpectrum:music.live,
      food: food.length, bubbles: bubbles.length, sparks: sparks.length, toasts: toasts.length, dive: +dive.toFixed(1),
      out: fish.filter(f => !(f.x > -420 && f.x < field.w + 420 && f.y >= 0 && f.y <= field.h + 20)).length })
  };
})();
