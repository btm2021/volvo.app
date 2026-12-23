// Phố Nhịp: a city that builds itself floor by floor to the music.
// Markup lives in app.js next to this file.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), screen = canvas.getContext('2d');
  // The two far rows hold most of the windows: they are cached and repainted a few times a second.
  const rows = document.createElement('canvas'), rc = rows.getContext('2d');
  let ctx = screen, rowsAge = 99, rowsDrops = -1;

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

  // ---------- state ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const hash = n => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };
  const TAU = Math.PI * 2;
  // hue: sky, bld: building bodies, win: window colour for bass / mid / high, warm: horizon colour.
  const THEMES = [
    { name: 'Đêm Cực Quang', hue: 222, bld: 214, win: [172, 205, 278], warm: 190, roofs: ['spire', 'step', 'flat', 'tank'] },
    { name: 'Hoàng Hôn San Hô', hue: 255, bld: 338, win: [24, 48, 340], warm: 14, roofs: ['gable', 'gable', 'dome', 'flat'] },
    { name: 'Phố Ngọc', hue: 196, bld: 168, win: [48, 150, 182], warm: 80, roofs: ['gable', 'garden', 'garden', 'step'] },
    { name: 'Tím Mộng', hue: 268, bld: 260, win: [318, 270, 205], warm: 315, roofs: ['dome', 'spire', 'garden', 'flat'] },
    { name: 'Băng Giá', hue: 208, bld: 205, win: [196, 222, 160], warm: 210, roofs: ['step', 'spire', 'tank', 'flat'] }
  ];
  // Five districts from left to right, and the order in which they are built.
  const DISTRICTS = [
    { name: 'Bến Sông', mark: 'light', title: 'Hải Đăng', high: 17, back: 12, mid: 10, low: 3 },
    { name: 'Phố Cổ', mark: 'clock', title: 'Tháp Đồng Hồ', high: 20, back: 15, mid: 12, low: 4 },
    { name: 'Trung Tâm', mark: 'lotus', title: 'Tháp Sen', high: 30, back: 24, mid: 19, low: 4 },
    { name: 'Chợ Đêm', mark: 'wheel', title: 'Vòng Quay Ánh Sáng', high: 15, back: 16, mid: 12, low: 2 },
    { name: 'Công Nghệ', mark: 'radio', title: 'Tháp Phát Sóng', high: 26, back: 18, mid: 15, low: 4 }
  ];
  const ORDER = [2, 1, 3, 0, 4];
  const SHOW = 18, FADE = 2.2, MAX_PARTS = 200;

  let vw = 0, vh = 0, field = { x: 0, y: 0, w: 768, h: 780 };
  let cityNo = 0, theme = THEMES[0], lots = [], queue = [], sites = [], total = 1, built = 0;
  let phase = 'build', phaseTime = 0, fadeIn = 0, district = 2, budget = 1, sinceDrop = 0, nextSite = 0;
  let parts = [], rockets = [], cars = [], stars = [], banner = { text: '', sub: '', t: 0 };
  let time = 0, day = .8, bass = 0, mid = 0, high = 0, energy = 0, flash = 0, wave = 9, aurora = 0;
  let fireCooldown = 0, carCooldown = 0, frameNo = 0, drops = 0, fired = 0;

  // ---------- layout ----------
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const deck = $('deck').getBoundingClientRect();
    const top = cinema ? 0 : Math.max(8, head.bottom);
    const bottom = cinema ? vh : deck.height ? Math.min(vh, deck.top) : vh;
    return { x: 0, y: top, w: vw, h: Math.max(200, bottom - top) };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    field = area();
    parts.length = 0;
  }
  // Sizes derived from the field, so a resize keeps the whole city.
  const waterH = () => field.h * .085;
  const roadH = () => clamp(field.h * .032, 14, 28);
  const groundY = () => field.h - waterH() - roadH();
  const floorH = () => (groundY() - 56) / 35;

  // ---------- city ----------
  function lot(d, layer, x, w, target, extra) {
    const fu = floorH(), px = w * field.w;
    return Object.assign({
      d, layer, x, w, target: Math.max(2, Math.round(target)), floors: 0, step: layer ? 1 : 2,
      cols: clamp(Math.floor(px / (layer ? fu * .8 : fu * .72)), 2, 6), seed: rand(1, 900),
      band: Math.floor(Math.random() * 3), tone: Math.random(), roof: pick(theme.roofs),
      setback: layer < 2 && target > 11 && Math.random() < .6, drop: -1, flash: 0, done: 0, mark: ''
    }, extra);
  }
  function newCity() {
    theme = THEMES[cityNo % THEMES.length];
    lots = []; queue = []; sites = []; parts = []; rockets = []; built = 0;
    const columns = clamp(Math.round(field.w / (floorH() * 3.7)), 9, 18);
    for (const d of ORDER) {
      const q = DISTRICTS[d], x0 = d * .2;
      const markW = clamp(floorH() * 4.4 / field.w, .05, .09);
      const back = [], near = [], low = [];
      let n = Math.max(2, Math.round(columns * 1.15 / 5));
      for (let i = 0; i < n; i++)
        back.push(lot(d, 0, x0 + i * .2 / n + rand(-.004, .006), .2 / n * rand(.82, .98), q.back * rand(.72, 1.18)));
      const each = Math.max(1, Math.round((columns / 5 - 1) / 2)), side = (.2 - markW) / 2;
      for (const sx of [x0, x0 + side + markW]) for (let i = 0; i < each; i++) {
        const w = side / each;
        near.push(lot(d, 1, sx + i * w + w * .06, w * rand(.78, .9), q.mid * rand(.68, 1.15)));
      }
      n = Math.max(2, Math.round(columns * 1.2 / 5));
      for (let i = 0; i < n; i++)
        low.push(lot(d, 2, x0 + i * .2 / n + .003, .2 / n * rand(.74, .9), q.low * rand(.55, 1.1), { roof: pick(['gable', theme.roofs[0], theme.roofs[1], 'garden']) }));
      const landmark = lot(d, 1, x0 + side, markW, q.high, { mark: q.mark, setback: false, band: d % 3 });
      lots.push(...back, ...near, ...low, landmark);
      // Build order: street fronts and towers in turn, the landmark last.
      while (back.length || near.length || low.length) for (const list of [low, near, back]) if (list.length) queue.push(list.shift());
      queue.push(landmark);
    }
    total = lots.reduce((s, b) => s + b.target, 0);
    // Drawing order: far rows first.
    lots.sort((a, b) => a.layer - b.layer || (a.mark ? 1 : 0) - (b.mark ? 1 : 0));
    phase = 'build'; phaseTime = 0; budget = 1.5; sinceDrop = 0; district = ORDER[0];
    fillSites();
    // A few floors are already there, so the first picture is not empty.
    for (let i = 0; i < 7; i++) land(sites[i % sites.length], true);
    fillSites();
    announce(`Thành phố ${cityNo + 1}`, `${theme.name}  ·  Khu ${DISTRICTS[district].name}`);
  }
  function announce(text, sub) { banner = { text, sub, t: 3.6 }; }
  function fillSites() {
    sites = sites.filter(b => b.floors < b.target);
    while (sites.length < 3 && queue.length) {
      const b = queue.shift();
      if (b.d !== district) { district = b.d; announce(`Khu ${DISTRICTS[district].name}`, `Công trình biểu tượng: ${DISTRICTS[district].title}`); }
      sites.push(b);
    }
  }

  // ---------- music ----------
  function listen(dt) {
    // Read exactly once per frame: the beat flag is consumed by the read.
    const s = window.rhythm?.sample() || {};
    const pulse = s.pulse || 0;
    const ease = (old, v) => old + (v - old) * Math.min(1, dt * (v > old ? 18 : 5));
    bass = ease(bass, s.bass ?? pulse);
    mid = ease(mid, s.mid ?? pulse * .7);
    high = ease(high, s.high ?? pulse * pulse);
    energy += ((s.level ?? pulse) - energy) * Math.min(1, dt * 1.4);
    return !!s.beat;
  }
  const loud = () => energy > .5;

  // ---------- building ----------
  function startDrop() {
    for (let i = 0; i < sites.length; i++) {
      const b = sites[(nextSite + i) % sites.length];
      if (b.drop < 0 && b.floors < b.target) {
        b.drop = 0; nextSite = (nextSite + i + 1) % sites.length;
        budget -= 1; sinceDrop = 0;
        return true;
      }
    }
    return false;
  }
  function land(b, quiet) {
    if (!b || b.floors >= b.target) return;
    const n = Math.min(b.step, b.target - b.floors);
    b.floors += n; built += n; b.drop = -1; b.flash = 1; drops++;
    if (!quiet) {
      const fu = floorH(), y = (groundY() - b.floors * fu) / field.h, hue = theme.win[b.band];
      for (let i = 0; i < 6; i++) spark(b.x + (i % 2 ? b.w : 0), y + fu / field.h, (i % 2 ? 1 : -1) * rand(.01, .07), rand(-.04, .02), rand(.3, .7), hue, .06);
    }
    if (b.floors >= b.target) {
      b.done = time;
      if (b.mark) {
        announce(DISTRICTS[b.d].title, 'đã hoàn thành');
        for (let i = 0; i < 2; i++) launch(b.x + b.w / 2 + rand(-.06, .06), .12 + i * .08, theme.win[i]);
      }
    }
  }
  function construct(dt, beat) {
    // The budget sets the pace (about four minutes a city); beats decide the moment.
    budget = Math.min(3.5, budget + dt * total / 370 * (.85 + .6 * energy));
    sinceDrop += dt;
    if (beat && budget >= 1) { if (startDrop() && budget >= 1.6) startDrop(); }
    else if (budget >= 2.3 && sinceDrop > .3) startDrop();
    for (const b of sites) if (b.drop >= 0) {
      b.drop += dt / .42;
      if (b.drop >= 1) land(b);
    }
    if (sites.some(b => b.floors >= b.target)) fillSites();
    if (!sites.length && !queue.length) {
      phase = 'show'; phaseTime = 0;
      announce('Thành phố hoàn thành', theme.name);
      banner.t = 7;
    }
  }

  // ---------- particles, fireworks, traffic ----------
  // Positions are fractions of the field, velocities are fractions per second.
  function spark(x, y, vx, vy, life, hue, g = .08) {
    if (parts.length < MAX_PARTS) parts.push({ x, y, vx, vy, life, max: life, hue, g });
  }
  function launch(x, y, hue) {
    if (rockets.length < 6) rockets.push({ x, y: groundY() / field.h - .1, to: y, hue });
  }
  function burst(r) {
    fired++;
    const n = 30, aspect = field.h / field.w, power = rand(.09, .15);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rand(-.1, .1), v = power * (i % 3 ? 1 : .55);
      spark(r.x, r.y, Math.cos(a) * v * aspect, Math.sin(a) * v, rand(1, 1.6), i % 3 ? r.hue : r.hue + 40, .05);
    }
  }
  function celebrate(dt, beat) {
    fireCooldown -= dt;
    const show = phase === 'show';
    if ((show && fireCooldown <= 0) || (loud() && beat && fireCooldown <= 0)) {
      launch(rand(.08, .92), rand(.08, .34), pick(theme.win));
      fireCooldown = show ? .42 : rand(.8, 1.7);
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y -= dt * .5;
      spark(r.x, r.y, rand(-.004, .004), .03, .28, r.hue);
      if (r.y <= r.to) { burst(r); rockets.splice(i, 1); }
    }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - dt * .6; p.life -= dt; }
    parts = parts.filter(p => p.life > 0);
  }
  function traffic(dt, beat) {
    carCooldown -= dt;
    const want = Math.round(2 + built / total * 4 + (loud() || phase === 'show' ? 14 : energy * 5));
    if (cars.length < Math.min(22, want) && (carCooldown <= 0 || (beat && loud()))) {
      const lane = Math.random() < .5 ? 0 : 1;
      cars.push({ x: lane ? 1.06 : -.06, lane, v: rand(.07, .15), hue: pick([...theme.win, 45]) });
      carCooldown = loud() ? .22 : 1.1;
    }
    for (const c of cars) c.x += (c.lane ? -1 : 1) * c.v * (.6 + 1.3 * energy) * dt;
    cars = cars.filter(c => c.x > -.08 && c.x < 1.08);
  }

  function step(dt) {
    time += dt; phaseTime += dt; wave += dt * 1.9;
    const beat = listen(dt);
    day = (day + dt / 130) % 1;
    flash = Math.max(0, flash - dt * 4);
    if (beat) { flash = 1; if (wave > 1.2) wave = 0; }
    banner.t = Math.max(0, banner.t - dt);
    fadeIn = Math.max(0, fadeIn - dt / 1.6);
    for (const b of lots) b.flash = Math.max(0, b.flash - dt * 2.5);
    aurora += ((phase === 'show' || energy > .47 ? 1 : 0) - aurora) * Math.min(1, dt * .7);
    if (phase === 'build') construct(dt, beat);
    else if (phase === 'show') { if (phaseTime > SHOW) { phase = 'fade'; phaseTime = 0; } }
    else if (phaseTime > FADE) { cityNo = (cityNo + 1) % 1000; newCity(); fadeIn = 1; }
    celebrate(dt, beat);
    traffic(dt, beat);
  }

  // ---------- drawing ----------
  const glows = new Map();
  function glow(hue) {
    hue = Math.round(hue) % 360;
    let g = glows.get(hue);
    if (g) return g;
    g = document.createElement('canvas'); g.width = g.height = 128;
    const c = g.getContext('2d'), grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `hsla(${hue},95%,72%,.85)`);
    grad.addColorStop(.4, `hsla(${hue},95%,60%,.26)`);
    grad.addColorStop(1, `hsla(${hue},95%,50%,0)`);
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
    glows.set(hue, g);
    return g;
  }
  // Gradient, halos and aurora are soft, so they live on a small canvas that is stretched.
  const soft = document.createElement('canvas'), sc = soft.getContext('2d');
  let softAge = 99;
  function light(hue, x, y, w, h, alpha) {
    if (alpha <= .01) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glow(hue), x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  const hsl = (h, s, l, a = 1) => `hsla(${h % 360},${s}%,${l}%,${a})`;
  function rgb(h, s, l) {
    h %= 360; s /= 100; l /= 100;
    const f = n => { const k = (n + h / 30) % 12; return (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
    return [f(0), f(8), f(4)];
  }
  const blend = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
  // Night, dawn, day, dusk. All stay dark enough for the lights to read.
  function sky() {
    const h = theme.hue;
    const keys = [
      [rgb(h, 55, 5), rgb(h + 6, 52, 14), 1],
      [rgb(h + 14, 42, 13), rgb(theme.warm, 46, 36), .45],
      [rgb(h - 12, 46, 23), rgb(h - 28, 40, 45), 0],
      [rgb(h + 24, 44, 13), rgb(theme.warm - 8, 52, 34), .55]
    ];
    const p = day * 4, i = Math.floor(p) % 4, t = clamp((p - Math.floor(p) - .35) / .65, 0, 1);
    const a = keys[i], b = keys[(i + 1) % 4];
    return { top: blend(a[0], b[0], t), bottom: blend(a[1], b[1], t), night: a[2] + (b[2] - a[2]) * t };
  }
  const orbAt = (t, gy) => [vw * (.08 + .84 * t), field.y + gy * (.62 - .48 * Math.sin(t * Math.PI))];
  function paintSoft(s, gy, sunT, moonT) {
    const k = .25, w = Math.max(1, Math.ceil(vw * k)), h = Math.max(1, Math.ceil(vh * k));
    if (soft.width !== w || soft.height !== h) { soft.width = w; soft.height = h; }
    sc.setTransform(k, 0, 0, k, 0, 0);
    sc.globalCompositeOperation = 'source-over'; sc.globalAlpha = 1;
    const g = sc.createLinearGradient(0, 0, 0, field.y + gy);
    g.addColorStop(0, s.top); g.addColorStop(1, s.bottom);
    sc.fillStyle = g; sc.fillRect(0, 0, vw + 4, vh + 4);
    sc.globalCompositeOperation = 'lighter';
    const halo = (hue, x, y, hw, hh, alpha) => {
      sc.globalAlpha = clamp(alpha, 0, 1);
      sc.drawImage(glow(hue), x - hw / 2, y - hh / 2, hw, hh);
    };
    const fu = floorH(), bands = bandValue();
    for (const [t, hue, size] of [[sunT, theme.warm, 11], [moonT, theme.hue, 8]]) if (t >= 0 && t <= 1) {
      const [x, y] = orbAt(t, gy);
      halo(hue, x, y, fu * size, fu * size, .45 + .3 * bass);
    }
    if (aurora > .03) {
      // Three curtains made of soft columns, one per band.
      const step = Math.max(8, vw / 90);
      for (let j = 0; j < 3; j++) {
        const hue = theme.win[j];
        for (let x = 0; x < vw; x += step) {
          const u = x / vw;
          const y = field.y + gy * (.07 + .1 * j) + Math.sin(u * 6 + time * .5 + j * 2) * gy * .055;
          const tall = gy * (.22 + .08 * Math.sin(u * 11 - time * .9 + j) + .12 * bands[j]);
          const alpha = aurora * (.09 + .15 * bands[j]) * (.6 + .4 * Math.sin(u * 7 + time * .7 + j * 3)) * (.35 + .65 * s.night);
          halo(hue, x, y + tall / 2, step * 4, tall, alpha);
        }
      }
    }
    halo(theme.warm, vw * .5, field.y + gy, vw * 1.5, gy * (.5 + .45 * bass), .14 + .34 * bass);
    halo(theme.win[1], vw * (.5 + .34 * Math.sin(time * .13)), field.y + gy * .72, vw * .8, gy * .6, .05 + .16 * mid);
    sc.globalAlpha = 1;
  }
  function drawSky(s) {
    const gy = groundY();
    // Sun in the day half, moon in the night half.
    const sunT = (day - .2) / .55, moonT = ((day + .22) % 1) / .46;
    if (++softAge > 2 || soft.width !== Math.ceil(vw * .25) || soft.height !== Math.ceil(vh * .25)) {
      paintSoft(s, gy, sunT, moonT); softAge = 0;
    }
    ctx.drawImage(soft, 0, 0, soft.width * 4, soft.height * 4);
    ctx.fillStyle = '#e4f0ff';
    for (let i = 0; i < stars.length; i++) {
      const q = stars[i];
      ctx.globalAlpha = clamp((.25 + .2 * Math.sin(time * .9 + q.p) + (i % 3 ? 0 : high * .9)) * s.night, 0, 1);
      ctx.fillRect(q.x * vw, field.y + q.y * gy * .85, q.s, q.s);
    }
    const orb = (t, color, r) => {
      if (t < 0 || t > 1) return;
      const [x, y] = orbAt(t, gy);
      ctx.globalAlpha = .93; ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r * (1 + .06 * flash), 0, TAU); ctx.fill();
    };
    orb(sunT, hsl(theme.warm + 20, 90, 80), floorH() * 1.5);
    orb(moonT, '#dfeaff', floorH() * 1.15);
    ctx.globalAlpha = 1;
  }
  // Empty plots wait with a survey marker; street lamps thump with the bass.
  function drawStreet() {
    const gy = groundY(), fu = floorH();
    ctx.fillStyle = hsl(theme.win[2], 70, 70, .28);
    for (const b of lots) if (!b.floors && b.layer) {
      const x = b.x * field.w, w = b.w * field.w;
      ctx.fillRect(x + 1, gy - 2, w - 2, 2);
      ctx.fillRect(x + 1, gy - fu * .6, 1.5, fu * .6); ctx.fillRect(x + w - 2.5, gy - fu * .6, 1.5, fu * .6);
    }
    const n = Math.round(field.w / 90);
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * field.w / n;
      ctx.fillStyle = '#31445c'; ctx.fillRect(x, gy - fu * 1.6, 1.5, fu * 1.6);
      ctx.globalCompositeOperation = 'lighter';
      light(45, x + 1, gy - fu * 1.6, fu * (1.6 + 1.8 * bass), fu * (1.6 + 1.8 * bass), .45 + .5 * bass);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  const bandValue = () => [bass, mid, high];
  // Width of one floor of a building, with an optional narrow upper part.
  const narrow = (b, f) => b.setback && f >= Math.floor(b.target * .65) ? Math.round(b.w * field.w * .15) : 0;
  function drawBuilding(b, night, bands) {
    const fu = floorH(), gy = groundY(), x = b.x * field.w, w = b.w * field.w;
    if (!b.floors) return;
    const l = [13, 10, 7][b.layer] + (1 - night) * [9, 7, 5][b.layer] + b.tone * 3;
    const body = hsl(theme.bld + b.tone * 24 - 12, b.layer ? 36 : 40, l);
    const lit = Math.floor(b.target * .65);
    const low = b.setback ? Math.min(b.floors, lit) : b.floors, inset = Math.round(w * .15);
    const top = gy - b.floors * fu, topIn = narrow(b, b.floors - 1);
    ctx.fillStyle = body;
    ctx.fillRect(x, gy - low * fu, w, low * fu);
    if (b.floors > low) ctx.fillRect(x + inset, top, w - inset * 2, (b.floors - low) * fu + .5);
    // Soft side light.
    ctx.fillStyle = hsl(theme.win[b.band], 70, 70, .14);
    ctx.fillRect(x, gy - low * fu, 2, low * fu);
    if (b.floors > low) ctx.fillRect(x + inset, top, 2, (b.floors - low) * fu);

    const level = .13 + bands[b.band] * .8;
    const epoch = time * .12;
    const paint = on => {
      for (let f = 0; f < b.floors; f++) {
        const ins = narrow(b, f), cols = ins ? Math.max(1, b.cols - 1) : b.cols;
        const cw = (w - ins * 2 - 4) / cols, y = gy - (f + 1) * fu + fu * .24;
        // The beat sends a ring of light up every tower.
        const ripple = Math.max(0, 1 - Math.abs(wave * 34 - f) / 2.2);
        const fresh = b.flash && f >= b.floors - b.step;
        for (let c = 0; c < cols; c++) {
          const h = hash(b.seed + f * 12.9 + c * 78.2 + Math.floor(epoch + c * .37 + f * .11) * 3.7);
          if ((fresh || h < level + ripple * .75) === on) ctx.fillRect(x + ins + 2 + c * cw + cw * .2, y, cw * .6, fu * .52);
        }
      }
    };
    if (b.layer) { ctx.fillStyle = hsl(theme.bld, 30, 60, .11); paint(false); }
    ctx.fillStyle = hsl(theme.win[b.band] + (b.tone - .5) * 18, 92, 66 + bands[b.band] * 14, (.62 + .38 * night) * [.5, .92, .85][b.layer]);
    paint(true);
    if (b.flash > 0) {
      ctx.fillStyle = hsl(theme.win[b.band], 95, 80, b.flash * .7);
      ctx.fillRect(x + topIn, top, w - topIn * 2, fu * Math.min(b.step, b.floors));
    }
    ctx.fillStyle = hsl(theme.win[b.band], 80, 72, .55);
    ctx.fillRect(x + topIn, top - 1, w - topIn * 2, 1.5);
    if (b.floors >= b.target) drawRoof(b, x + topIn, top, w - topIn * 2, fu, body);
  }
  function drawRoof(b, x, y, w, fu, body) {
    const hue = theme.win[b.band], grow = clamp((time - b.done) * 2, 0, 1), cx = x + w / 2;
    ctx.fillStyle = body; ctx.strokeStyle = hsl(hue, 85, 70, .75); ctx.lineWidth = 1.3;
    if (b.roof === 'gable') {
      ctx.fillStyle = hsl(hue, 55, 30);
      ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(cx, y - fu * 1.5 * grow); ctx.lineTo(x + w + 3, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (b.roof === 'dome') {
      ctx.beginPath(); ctx.ellipse(cx, y, w * .4, Math.max(1, Math.min(w * .4, fu * 2) * grow), 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
    } else if (b.roof === 'spire') {
      ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y - fu * 2.6 * grow); ctx.stroke();
      ctx.fillStyle = hsl(hue, 95, 80, .4 + .6 * high);
      ctx.fillRect(cx - 2, y - fu * 2.6 * grow - 2, 4, 4);
    } else if (b.roof === 'garden') {
      ctx.fillStyle = hsl(140, 45, 36);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + w * (.2 + .3 * i), y - fu * .35, fu * (.3 + .2 * hash(b.seed + i)) * grow * (1 + .25 * bass), 0, TAU); ctx.fill(); }
    } else if (b.roof === 'tank') {
      ctx.fillRect(x + w * .2, y - fu * 1.1 * grow, w * .3, fu * 1.1 * grow);
      ctx.strokeRect(x + w * .2, y - fu * 1.1 * grow, w * .3, fu * 1.1 * grow);
    } else if (b.roof === 'step') {
      ctx.fillRect(x + w * .18, y - fu * .7 * grow, w * .64, fu * .7 * grow);
      ctx.fillRect(x + w * .34, y - fu * 1.4 * grow, w * .32, fu * .7 * grow);
      ctx.beginPath(); ctx.moveTo(x + w * .34, y - fu * 1.4 * grow); ctx.lineTo(x + w * .66, y - fu * 1.4 * grow); ctx.stroke();
    }
  }
  function poly(points) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
  }
  // Landmarks grow segment by segment like the other buildings, then come alive.
  function drawLandmark(b, night, bands) {
    const fu = floorH(), gy = groundY(), x = b.x * field.w, w = b.w * field.w, cx = x + w / 2;
    if (!b.floors) return;
    const n = b.floors, top = gy - n * fu, done = n >= b.target, v = bands[b.band];
    const hue = theme.win[b.band], hue2 = theme.win[(b.band + 1) % 3];
    const body = hsl(theme.bld + 14, 34, 17 + (1 - night) * 8), edge = hsl(hue, 88, 72, .65 + .35 * v);
    ctx.lineWidth = 1.5; ctx.strokeStyle = edge; ctx.fillStyle = body;
    const glowAt = (h, gx, gy2, size, a) => { ctx.globalCompositeOperation = 'lighter'; light(h, gx, gy2, size, size, a); ctx.globalCompositeOperation = 'source-over'; };
    if (b.mark === 'lotus') {
      const half = f => w * (.48 - .3 * Math.min(1, f / b.target) + .06 * (f / b.target) ** 4);
      const pts = [];
      for (let f = 0; f <= n; f += 2) pts.push(cx - half(f), gy - f * fu);
      pts.push(cx - half(n), top, cx + half(n), top);
      for (let f = n - n % 2; f >= 0; f -= 2) pts.push(cx + half(f), gy - f * fu);
      poly(pts); ctx.fill(); ctx.stroke();
      for (let f = 1; f < n; f += 2) {
        ctx.fillStyle = hsl(f % 4 === 1 ? hue : hue2, 90, 68, .25 + .7 * clamp(v * 1.4 - hash(f) * .5, 0, 1));
        ctx.fillRect(cx - half(f) + 3, gy - f * fu - fu * .35, half(f) * 2 - 6, fu * .35);
      }
      if (done) {
        glowAt(hue, cx, top - fu * 1.4, fu * (9 + 5 * bass), .6);
        for (const [a, len] of [[-1.05, 2.3], [1.05, 2.3], [-.55, 2.9], [.55, 2.9], [0, 3.4]]) {
          const L = fu * len * (1 + .12 * bass), tx = cx + Math.sin(a) * L, ty = top - Math.cos(a) * L;
          ctx.fillStyle = hsl(hue, 80, 52 + 18 * bass, .9);
          ctx.beginPath(); ctx.moveTo(cx, top);
          ctx.quadraticCurveTo(cx + Math.sin(a - .55) * L * .8, top - Math.cos(a - .55) * L * .8, tx, ty);
          ctx.quadraticCurveTo(cx + Math.sin(a + .55) * L * .8, top - Math.cos(a + .55) * L * .8, cx, top);
          ctx.fill(); ctx.stroke();
        }
      }
    } else if (b.mark === 'clock') {
      const half = w * .32;
      ctx.fillRect(cx - half, top, half * 2, n * fu); ctx.strokeRect(cx - half, top, half * 2, n * fu);
      ctx.fillStyle = hsl(hue, 92, 70, .3 + .6 * v);
      for (let f = 6; f < Math.min(n - 1, b.target - 5); f += 3) {
        ctx.fillRect(cx - half * .55, gy - f * fu, half * .3, fu * 1.3);
        ctx.fillRect(cx + half * .25, gy - f * fu, half * .3, fu * 1.3);
      }
      if (done) {
        const fy = top + fu * 3, r = half * .82;
        glowAt(48, cx, fy, r * 5, .35 + .4 * flash);
        ctx.fillStyle = '#fff1cf'; ctx.beginPath(); ctx.arc(cx, fy, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#4a3522'; ctx.lineWidth = 2;
        for (const [a, len] of [[time * .9, .8], [time * .075, .55]]) {
          ctx.beginPath(); ctx.moveTo(cx, fy); ctx.lineTo(cx + Math.sin(a) * r * len, fy - Math.cos(a) * r * len); ctx.stroke();
        }
        ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.fillStyle = hsl(hue, 55, 32);
        poly([cx - half * 1.3, top, cx, top - fu * 4.2, cx + half * 1.3, top]); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, top - fu * 4.2); ctx.lineTo(cx, top - fu * 5.4); ctx.stroke();
      }
    } else if (b.mark === 'radio') {
      const half = f => w * (.5 - .44 * f / b.target);
      ctx.beginPath();
      ctx.moveTo(cx - half(0), gy); ctx.lineTo(cx - half(n), top); ctx.lineTo(cx + half(n), top); ctx.lineTo(cx + half(0), gy);
      for (let f = 0; f < n; f += 2) {
        const g = Math.min(n, f + 2);
        ctx.moveTo(cx - half(f), gy - f * fu); ctx.lineTo(cx + half(g), gy - g * fu);
        ctx.moveTo(cx + half(f), gy - f * fu); ctx.lineTo(cx - half(g), gy - g * fu);
      }
      ctx.stroke();
      if (done) {
        const tip = top - fu * 3;
        ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, tip); ctx.stroke();
        glowAt(hue, cx, tip, fu * (4 + 4 * high), .9);
        ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, tip - 2, 4, 4);
        for (let i = 0; i < 3; i++) {
          const t = (time * .6 + i / 3) % 1;
          ctx.strokeStyle = hsl(hue2, 90, 72, (1 - t) * (.35 + .65 * high));
          for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.arc(cx, tip, fu * (1 + t * 4), a - .7, a + .7); ctx.stroke(); }
        }
      }
    } else if (b.mark === 'light') {
      const half = f => w * (.34 - .14 * f / b.target);
      for (let f = 0; f < n; f += 3) {
        const g = Math.min(n, f + 3);
        ctx.fillStyle = f % 6 ? body : hsl(hue, 55, 46 + 12 * v);
        poly([cx - half(f), gy - f * fu, cx - half(g), gy - g * fu, cx + half(g), gy - g * fu, cx + half(f), gy - f * fu]); ctx.fill();
      }
      poly([cx - half(0), gy, cx - half(n), top, cx + half(n), top, cx + half(0), gy]); ctx.stroke();
      if (done) {
        const ly = top - fu * 1.1;
        ctx.globalCompositeOperation = 'lighter';
        const a = time * (.7 + energy), reach = Math.cos(a) * field.w * .3;
        ctx.fillStyle = hsl(48, 90, 72, (.08 + .14 * bass) * (.4 + .6 * night));
        for (const dir of [1, -1]) { poly([cx, ly, cx + reach * dir, ly - fu * 2.2, cx + reach * dir, ly + fu * 2.2]); ctx.fill(); }
        light(48, cx, ly, fu * 8, fu * 8, .6 + .4 * flash);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff3c4'; ctx.fillRect(cx - half(n) * .7, ly - fu * .7, half(n) * 1.4, fu * 1.4);
        ctx.fillStyle = body;
        poly([cx - half(n) * 1.2, ly - fu * .7, cx, ly - fu * 2.3, cx + half(n) * 1.2, ly - fu * .7]); ctx.fill(); ctx.stroke();
      }
    } else {
      // Ferris wheel: legs first, then the rim arc, then spinning cabins.
      const R = fu * 6, hy = gy - fu * 8.6, k = n / b.target;
      ctx.fillStyle = 'rgba(5,10,20,.55)';
      ctx.beginPath(); ctx.arc(cx, hy, R * 1.08, 0, TAU); ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - R * .55, gy); ctx.lineTo(cx, hy); ctx.lineTo(cx + R * .55, gy); ctx.stroke();
      ctx.lineWidth = 1.6;
      const spin = done ? time * (.16 + .5 * energy) : 0;
      ctx.beginPath(); ctx.arc(cx, hy, R, spin - Math.PI / 2, spin - Math.PI / 2 + TAU * k); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, hy, R * .72, spin - Math.PI / 2, spin - Math.PI / 2 + TAU * k); ctx.stroke();
      const cabins = Math.floor(12 * k);
      for (let i = 0; i < cabins; i++) {
        const a = spin - Math.PI / 2 + i / 12 * TAU, px = cx + Math.cos(a) * R, py = hy + Math.sin(a) * R;
        ctx.beginPath(); ctx.moveTo(cx, hy); ctx.lineTo(px, py); ctx.stroke();
        const h = theme.win[i % 3];
        if (done) glowAt(h, px, py, fu * (1.8 + 2.4 * bands[i % 3]), .8);
        ctx.fillStyle = hsl(h, 92, 72);
        ctx.beginPath(); ctx.arc(px, py, fu * .48, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#eef8ff'; ctx.beginPath(); ctx.arc(cx, hy, fu * .6, 0, TAU); ctx.fill();
    }
    if (b.flash > 0 && !done) glowAt(hue, cx, top, w * 2, b.flash * .9);
  }
  // Blueprint of an active site, its tower crane and the block on the hook.
  function drawCrane(b, i) {
    const fu = floorH(), gy = groundY(), x = b.x * field.w, w = b.w * field.w, cx = x + w / 2;
    const hue = theme.win[b.band], top = gy - b.floors * fu;
    ctx.setLineDash([4, 5]); ctx.lineWidth = 1; ctx.strokeStyle = hsl(hue, 80, 75, .22);
    ctx.strokeRect(x, gy - b.target * fu, w, (b.target - b.floors) * fu);
    ctx.setLineDash([]);
    const side = cx > field.w / 2 ? -1 : 1;
    const mx = clamp(side > 0 ? x + w + 5 : x - 5, 4, field.w - 4);
    const jib = gy - Math.min(b.target + 4, b.floors + 7) * fu - (b.mark ? fu : i * fu * .4);
    ctx.strokeStyle = '#ffcf7acc'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(mx - 3, gy); ctx.lineTo(mx - 3, jib); ctx.moveTo(mx + 3, gy); ctx.lineTo(mx + 3, jib);
    for (let y = gy, k = 0; y > jib + 8; y -= 8, k++) { ctx.moveTo(mx + (k % 2 ? 3 : -3), y); ctx.lineTo(mx + (k % 2 ? -3 : 3), y - 8); }
    const tip = cx - side * w * .15;
    ctx.moveTo(mx + side * fu * 1.8, jib); ctx.lineTo(tip, jib);
    ctx.moveTo(mx, jib - fu * 1.3); ctx.lineTo(tip, jib);
    ctx.moveTo(mx, jib - fu * 1.3); ctx.lineTo(mx + side * fu * 1.8, jib);
    ctx.moveTo(mx, jib); ctx.lineTo(mx, jib - fu * 1.3);
    const size = Math.min(b.step, b.target - b.floors) * fu;
    const rest = top - size, held = Math.min(rest, jib + fu * 1.2);
    const t = b.drop < 0 ? 0 : b.drop * b.drop;
    const sway = b.drop < 0 ? Math.sin(time * 2 + i * 2) * 3 : 0;
    const by = held + (rest - held) * t;
    ctx.moveTo(cx, jib); ctx.lineTo(cx + sway, by);
    ctx.stroke();
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(mx - side * fu * .1 + side * fu * 1.2 - 4, jib, 8, 6);
    if (b.floors >= b.target) return;
    const bw = (b.mark ? w * .5 : w - narrow(b, b.floors) * 2);
    ctx.globalCompositeOperation = 'lighter';
    light(hue, cx + sway, by + size / 2, bw * 1.9, size + fu * 3, .35 + .5 * flash);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = hsl(hue, 75, 56); ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 1;
    ctx.fillRect(cx - bw / 2 + sway, by, bw, size);
    ctx.strokeRect(cx - bw / 2 + sway, by, bw, size);
    ctx.fillStyle = hsl(hue, 90, 86);
    for (let c = 0; c < 3; c++) ctx.fillRect(cx - bw / 2 + sway + bw * (.14 + .3 * c), by + size * .28, bw * .12, size * .4);
  }
  function drawRoad(night, bands) {
    const gy = groundY(), rh = roadH(), wh = waterH() + Math.max(0, vh - field.y - field.h);
    ctx.fillStyle = '#080d17'; ctx.fillRect(0, gy, field.w, rh);
    ctx.fillStyle = hsl(theme.win[1], 80, 70, .5); ctx.fillRect(0, gy, field.w, 1.5);
    ctx.fillStyle = '#ffffff26';
    for (let x = 0; x < field.w; x += 26) ctx.fillRect(x, gy + rh / 2, 10, 1);
    // Water with a broken reflection of the lights.
    ctx.fillStyle = hsl(theme.hue, 50, 6 + (1 - night) * 9); ctx.fillRect(0, gy + rh, field.w, wh);
    ctx.globalCompositeOperation = 'lighter';
    for (const b of lots) {
      if (!b.floors || b.layer === 0) continue;
      const v = bands[b.band], h = theme.win[b.band], tall = Math.min(1, b.floors / 18);
      ctx.fillStyle = hsl(h, 90, 66, .16 + .5 * v);
      for (let i = 0; i < 4; i++) {
        const y = gy + rh + 4 + i * waterH() * .21;
        const sway = Math.sin(time * 1.6 + i * 1.7 + b.seed) * (3 + 6 * bass);
        const len = b.w * field.w * (.25 + .5 * tall) * (1 - i * .18);
        ctx.fillRect((b.x + b.w / 2) * field.w - len / 2 + sway, y, len, 2);
      }
    }
    for (const c of cars) {
      const dir = c.lane ? -1 : 1, x = c.x * field.w, y = gy + rh * (c.lane ? .28 : .74);
      const len = rh * .95;
      light(c.hue, x - dir * len * 1.3, y, len * (3 + 2 * energy), rh * .5, .65);
      light(48, x + dir * len * .8, y, rh * 1.4, rh * .9, .8);
      ctx.fillStyle = hsl(c.hue, 80, 70);
      ctx.fillRect(x - len / 2, y - rh * .13, len, rh * .26);
      ctx.fillRect(x - len * .25, y - rh * .27, len * .45, rh * .16);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawHud() {
    if (!document.body.classList.contains('chill') || document.body.classList.contains('cinema')) return;
    const w = Math.min(260, field.w * .6), x = (field.w - w) / 2, done = built / total;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d5e4f0'; ctx.font = '600 14px system-ui';
    const where = phase === 'build' ? `Khu ${DISTRICTS[district].name}` : theme.name;
    ctx.fillText(`Thành phố ${cityNo + 1}  ·  ${where}  ·  ${Math.floor(done * 100)}%`, field.w / 2, 19);
    ctx.fillStyle = '#ffffff24'; ctx.fillRect(x, 28, w, 3);
    ctx.fillStyle = hsl(theme.win[0], 85, 70); ctx.fillRect(x, 28, w * done, 3);
    if (banner.t > 0) {
      ctx.globalAlpha = clamp(Math.min(banner.t, 1), 0, 1);
      const y = field.h * .14;
      // A dark plate keeps the words readable over towers and fireworks.
      ctx.font = `700 ${field.w < 560 ? 25 : 31}px system-ui`;
      let bw = ctx.measureText(banner.text).width;
      ctx.font = '500 15px system-ui';
      bw = Math.max(bw, ctx.measureText(banner.sub).width) + 40;
      ctx.fillStyle = 'rgba(6,11,22,.66)';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect((field.w - bw) / 2, y - 36, bw, 76, 18) : ctx.rect((field.w - bw) / 2, y - 36, bw, 76); ctx.fill();
      ctx.fillStyle = '#f8f8f1'; ctx.font = `700 ${field.w < 560 ? 25 : 31}px system-ui`;
      ctx.fillText(banner.text, field.w / 2, y);
      ctx.fillStyle = hsl(theme.win[0], 80, 82); ctx.font = '500 15px system-ui';
      ctx.fillText(banner.sub, field.w / 2, y + 26);
      ctx.globalAlpha = 1;
    }
  }
  function haze(layer) {
    // Haze between the rows gives depth.
    ctx.globalCompositeOperation = 'lighter';
    light(layer ? theme.win[2] : theme.warm, field.w / 2, groundY(), field.w * 1.4, floorH() * (layer ? 6 : 14), layer ? .1 + .2 * mid : .16 + .2 * bass);
    ctx.globalCompositeOperation = 'source-over';
  }
  function paintRows(night, bands) {
    const dpr = canvas.width / vw, w = canvas.width, h = Math.ceil(groundY() * dpr);
    if (rows.width !== w || rows.height !== h) { rows.width = w; rows.height = h; }
    rc.setTransform(dpr, 0, 0, dpr, 0, 0);
    rc.clearRect(0, 0, field.w, groundY() + 1);
    ctx = rc;
    let layer = 0;
    for (const b of lots) if (b.layer < 2 && !b.mark) {
      if (b.layer !== layer) { haze(layer); layer = b.layer; }
      drawBuilding(b, night, bands);
    }
    ctx = screen;
  }
  function render() {
    const s = sky(), bands = bandValue();
    drawSky(s);
    ctx.save();
    ctx.translate(field.x, field.y);
    if (++rowsAge > 2 || rowsDrops !== drops || rows.width !== canvas.width || rows.height !== Math.ceil(groundY() * canvas.width / vw)) {
      paintRows(s.night, bands); rowsAge = 0; rowsDrops = drops;
    }
    ctx.drawImage(rows, 0, 0, field.w, rows.height * vw / canvas.width);
    for (const b of lots) if (b.mark) drawLandmark(b, s.night, bands);
    haze(1);
    for (const b of lots) if (b.layer === 2) drawBuilding(b, s.night, bands);
    drawStreet();
    if (phase === 'build') sites.forEach(drawCrane);
    drawRoad(s.night, bands);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const f = p.life / p.max, size = 4 + f * 10;
      light(p.hue, p.x * field.w, p.y * field.h, size, size, f * 1.7);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawHud();
    ctx.restore();
    const dark = phase === 'fade' ? phaseTime / FADE : fadeIn;
    if (dark > 0) {
      ctx.fillStyle = `rgba(5,9,17,${Math.min(1, dark)})`;
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  // ---------- loop ----------
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    // The deck changes height as titles load, so re-measure now and then.
    if (++frameNo % 20 === 0) {
      const a = area();
      if (vw !== canvas.clientWidth || vh !== canvas.clientHeight || Math.abs(a.h - field.h) > 2 || Math.abs(a.y - field.y) > 2) relayout();
    }
    step(dt);
    render();
  }
  addEventListener('resize', relayout);
  addEventListener('load', () => {
    stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.8, 2.2), p: rand(0, 7) }));
    relayout();
    newCity();
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.beatGame = {
    step,
    stats: () => ({
      city: cityNo + 1, theme: theme.name, phase, district: DISTRICTS[district].name,
      floors: built, total, lots: lots.length, finished: lots.filter(b => b.floors >= b.target).length,
      landmarks: lots.filter(b => b.mark && b.floors >= b.target).length,
      sites: sites.length, queue: queue.length, drops, fireworks: fired, cars: cars.length, particles: parts.length, rockets: rockets.length
    })
  };
})();
