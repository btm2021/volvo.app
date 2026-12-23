// Thủ Thành: a self-playing roguelite tower defence that follows the music.
// The game runs in a 100 x 100 world that is stretched onto the screen, so balance is the same on every display.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  // ---------- rules ----------
  const TOWERS = {
    archer: { name: 'Cung', cost: 50, dmg: 9, rate: 1.5, range: 21, hue: 145, speed: 90 },
    cannon: { name: 'Pháo', cost: 80, dmg: 24, rate: .55, range: 20, hue: 28, speed: 55, splash: 8 },
    frost: { name: 'Băng', cost: 70, dmg: 5, rate: .9, range: 19, hue: 195, speed: 65, splash: 6 },
    tesla: { name: 'Sét', cost: 100, dmg: 13, rate: .85, range: 20, hue: 270, chain: 3 }
  };
  const ORDER = ['archer', 'cannon', 'archer', 'frost', 'tesla', 'cannon', 'archer', 'tesla'];
  const FOES = {
    grunt: { hp: 1, speed: 9, gold: 5, harm: 1, size: 1, hue: 350 },
    runner: { hp: .55, speed: 15, gold: 4, harm: 1, size: .8, hue: 48 },
    brute: { hp: 3.2, speed: 6.5, gold: 12, harm: 3, size: 1.4, hue: 300 },
    boss: { hp: 20, speed: 5, gold: 80, harm: 10, size: 2.2, hue: 8 }
  };
  const TONES = ['#9fd8c8', '#6fb8ff', '#ffc25c'];
  // [id, rarity, icon, name, text, max stacks, effect]
  const CARDS = [
    ['arrow', 0, '➶', 'Tên thép', 'Cung +35% sát thương', 6, m => m.archer += .35],
    ['powder', 0, '✹', 'Thuốc súng', 'Pháo +30% sát thương, nổ rộng hơn', 5, m => { m.cannon += .3; m.splash += .15; }],
    ['ice', 0, '❄', 'Băng dày', 'Tháp băng làm chậm mạnh hơn', 4, m => { m.slow += .08; m.frost += .25; }],
    ['wire', 1, '↯', 'Dây dẫn', 'Sét lan thêm 1 mục tiêu', 4, m => m.chain += 1],
    ['forge', 0, '⚒', 'Mài giáo', 'Mọi tháp +12% sát thương', 8, m => m.dmg += .12],
    ['tempo', 0, '♪', 'Nhịp dồn', 'Mọi tháp bắn nhanh +10%', 6, m => m.rate += .1],
    ['scope', 0, '◎', 'Ống nhòm', 'Tầm bắn +8%', 4, m => m.range += .08],
    ['mine', 0, '◈', 'Mỏ vàng', 'Vàng nhận được +18%', 5, m => m.gold += .18],
    ['mason', 0, '✚', 'Thợ xây', 'Hồi 7 máu thành', 99, (m, r) => r.hp = Math.min(r.maxHp, r.hp + 7)],
    ['wall', 1, '▣', 'Tường đá', 'Máu tối đa +6 và hồi 6', 5, (m, r) => { r.maxHp += 6; r.hp += 6; }],
    ['ballista', 1, '➹', 'Nỏ thành', 'Nỏ trên thành mạnh gấp rưỡi', 5, m => m.keep *= 1.5],
    ['crit', 1, '✦', 'Chí mạng', '12% đòn đánh gây 2,5 lần', 4, m => m.crit += .12],
    ['drum', 1, '🥁', 'Trống trận', 'Đòn trúng nhịp trống +50%', 4, m => m.drum += .5],
    ['rain', 2, '☄', 'Mưa tên', 'Cứ 12 nhịp trống, tên trút xuống toàn bản đồ', 3, m => m.rain += 1],
    ['elite', 2, '♛', 'Tinh binh', 'Tháp mới xây bắt đầu từ cấp 2 trở lên', 2, (m, r) => { m.elite += 1; for (const t of r.towers) if (t) t.lv = Math.min(5, t.lv + 1); }],
    ['bank', 2, '⚖', 'Lãi kho', 'Sau mỗi đợt, vàng dư sinh lãi 15%', 2, m => m.bank += .15]
  ];
  const CAMP = [
    { id: 'wall', name: 'Tường thành', text: '+4 máu', base: 12, max: 10 },
    { id: 'forge', name: 'Lò rèn', text: '+7% sát thương', base: 15, max: 15 },
    { id: 'store', name: 'Kho lương', text: '+30 vàng đầu ván', base: 10, max: 8 },
    { id: 'scout', name: 'Trinh sát', text: 'bùa hiếm hơn', base: 20, max: 5 }
  ];

  const PACE = 1.4;

  // ---------- path and tower pads ----------
  const PATH = [[10, -4], [10, 16], [90, 16], [90, 43], [10, 43], [10, 70], [50, 70], [50, 87]];
  const SEG = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
  const LENGTH = SEG.reduce((a, b) => a + b, 0);
  const PADS = [[24, 29], [41, 29], [59, 29], [76, 29], [24, 56], [41, 56], [59, 56], [76, 56], [30, 5], [50, 5], [70, 5], [30, 83], [72, 80]];
  const KEEP = { x: 50, y: 91 };
  function at(s) {
    let i = 0;
    while (i < SEG.length - 1 && s > SEG[i]) s -= SEG[i++];
    const f = clamp(s / SEG[i], 0, 1), a = PATH[i], b = PATH[i + 1];
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f };
  }
  // How much road each pad can reach: the AI builds on the best ones first.
  const COVER = PADS.map(([x, y]) => {
    let n = 0;
    for (let s = 0; s < LENGTH; s += 3) { const p = at(s); if (Math.hypot(p.x - x, p.y - y) < 20) n++; }
    return n;
  });

  // ---------- progress kept between runs ----------
  const SAVE = 'fjord.defense.v1';
  const fresh = () => ({ embers: 0, best: 0, runs: 0, lv: { wall: 0, forge: 0, store: 0, scout: 0 } });
  let meta = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    if (s && s.lv) meta = { ...fresh(), ...s, lv: { ...fresh().lv, ...s.lv } };
  } catch {}
  const save = () => { try { if (live) localStorage.setItem(SAVE, JSON.stringify(meta)); } catch {} };

  // ---------- state ----------
  let live = false; // false while the welcome screen shows a demo that is never saved
  let run, fx = [], shots = [], time = 0;
  let energy = 0, bass = 0, mid = 0, high = 0, beatAge = 9, beats = 0;

  function newRun() {
    const hp = 20 + meta.lv.wall * 4;
    run = {
      wave: 0, hp, maxHp: hp, gold: 150 + meta.lv.store * 30, towers: PADS.map(() => null), foes: [], queue: [],
      owned: {}, built: 0, bosses: 0, phase: 'wave', timer: 0, spawn: 0, think: 0, keepCool: 0, offer: [], choice: 0,
      mods: { dmg: meta.lv.forge * .07, rate: 0, range: 0, archer: 0, cannon: 0, frost: 0, splash: 0, slow: 0, chain: 0, gold: 0, keep: 1, crit: 0, drum: 0, rain: 0, elite: 0, bank: 0 }
    };
    shots = []; fx = [];
    $('draft').hidden = $('camp').hidden = true;
    startWave();
  }
  const waveHp = w => 24 * Math.pow(1.3, w - 1) + 6 * (w - 1);
  function startWave() {
    const w = ++run.wave, n = Math.min(34, 7 + Math.floor(w * 1.4));
    run.queue = Array.from({ length: n }, (_, i) =>
      w > 2 && i % 4 === 3 ? 'runner' : w > 3 && i % 7 === 5 ? 'brute' : 'grunt');
    if (w % 5 === 0) run.queue.push('boss');
    run.phase = 'wave'; run.spawn = 1;
    banner(w % 5 === 0 ? `Đợt ${w} · Trùm` : `Đợt ${w}`);
  }

  // ---------- AI ----------
  const buildCost = type => TOWERS[type].cost;
  const upCost = t => Math.round(TOWERS[t.type].cost * .85 * t.lv);
  function spend() {
    const count = run.towers.filter(Boolean).length;
    const want = Math.min(PADS.length, 3 + Math.floor(run.wave * .9));
    if (count < want) {
      const type = ORDER[run.built % ORDER.length];
      if (run.gold < buildCost(type)) return;
      let best = -1;
      run.towers.forEach((t, i) => { if (!t && (best < 0 || COVER[i] > COVER[best])) best = i; });
      run.gold -= buildCost(type); run.built++;
      run.towers[best] = { type, lv: 1 + run.mods.elite, cool: .4, aim: -Math.PI / 2, kick: 0 };
      burst(PADS[best][0], PADS[best][1], TOWERS[type].hue, 10);
      return;
    }
    let best = -1;
    run.towers.forEach((t, i) => {
      if (t && t.lv < 5 && (best < 0 || t.lv < run.towers[best].lv || t.lv === run.towers[best].lv && COVER[i] > COVER[best])) best = i;
    });
    if (best >= 0 && run.gold >= upCost(run.towers[best])) {
      run.gold -= upCost(run.towers[best]); run.towers[best].lv++;
      burst(PADS[best][0], PADS[best][1], 48, 14);
    }
  }
  function openDraft() {
    const scout = meta.lv.scout;
    const pool = CARDS.filter(c => (run.owned[c[0]] || 0) < c[5] && !(c[0] === 'mason' && run.hp >= run.maxHp));
    const weight = c => [60, 24 + scout * 5, 5 + scout * 3][c[1]];
    run.offer = [];
    while (run.offer.length < 3 && pool.length) {
      let roll = Math.random() * pool.reduce((a, c) => a + weight(c), 0), i = 0;
      while ((roll -= weight(pool[i])) > 0) i++;
      run.offer.push(pool.splice(i, 1)[0]);
    }
    if (!run.offer.length) { startWave(); return; } // every card is maxed out
    // The AI likes rare cards and repairs the wall when it is in danger.
    const score = c => c[1] * 2 + Math.random() * 3 + (['mason', 'wall'].includes(c[0]) ? (1 - run.hp / run.maxHp) * 9 - 1 : 0) + (c[0] === 'forge' ? 1 : 0);
    const scores = run.offer.map(score);
    run.choice = scores.indexOf(Math.max(...scores));
    run.phase = 'draft'; run.timer = 4.5;
    $('cards').replaceChildren(...run.offer.map((c, i) => {
      const b = document.createElement('button');
      b.style.setProperty('--tone', TONES[c[1]]);
      b.className = i === run.choice ? 'pick' : '';
      b.innerHTML = `<i>${c[2]}</i><b>${c[3]}</b><span>${c[4]}</span>`;
      b.onclick = () => take(i);
      return b;
    }));
    $('draft').hidden = !live;
  }
  function take(i) {
    if (run.phase !== 'draft') return;
    const c = run.offer[i];
    run.owned[c[0]] = (run.owned[c[0]] || 0) + 1;
    c[6](run.mods, run);
    $('draft').hidden = true;
    startWave();
  }
  function fall() {
    const cleared = run.wave - 1, earned = cleared * 3 + run.bosses * 10;
    meta.embers += earned; meta.runs++;
    const record = run.wave > meta.best;
    meta.best = Math.max(meta.best, run.wave);
    // Permanent upgrades: always buy the cheapest one that is affordable.
    const bought = {};
    for (;;) {
      const next = CAMP.filter(u => meta.lv[u.id] < u.max && u.base * (meta.lv[u.id] + 1) <= meta.embers)
        .sort((a, b) => a.base * (meta.lv[a.id] + 1) - b.base * (meta.lv[b.id] + 1))[0];
      if (!next) break;
      meta.embers -= next.base * (meta.lv[next.id] + 1); meta.lv[next.id]++; bought[next.id] = true;
    }
    save();
    run.phase = 'over'; run.timer = 10;
    $('campTitle').textContent = `Thành thất thủ ở đợt ${run.wave}`;
    $('campInfo').textContent = `${record ? 'Kỷ lục mới' : 'Kỷ lục: đợt ' + meta.best} · +${earned} tàn lửa · còn ${meta.embers}`;
    $('campList').replaceChildren(...CAMP.map(u => {
      const row = document.createElement('div');
      row.className = bought[u.id] ? 'new' : '';
      row.innerHTML = `<span>${u.name} <small>${u.text} mỗi cấp</small></span><b>${meta.lv[u.id]}/${u.max}</b>`;
      return row;
    }));
    $('draft').hidden = true;
    $('camp').hidden = !live;
  }

  // ---------- combat ----------
  const harmMul = () => 1 + run.mods.dmg;
  function hurt(f, amount) {
    if (f.hp <= 0) return;
    const m = run.mods;
    if (beatAge < .16) amount *= 1.2 + m.drum;
    if (Math.random() < m.crit) amount *= 2.5;
    f.hp -= amount; f.flash = 1;
    if (f.hp <= 0) {
      const k = FOES[f.type];
      run.gold += Math.round(k.gold * (1 + m.gold));
      if (f.type === 'boss') run.bosses++;
      burst(f.x, f.y, k.hue, f.type === 'boss' ? 40 : 9);
    }
  }
  const near = (x, y, r) => run.foes.filter(f => f.hp > 0 && Math.hypot(f.x - x, f.y - y) <= r);
  const lead = (x, y, r) => near(x, y, r).reduce((best, f) => !best || f.s > best.s ? f : best, null);
  function towerBand(type) {
    return type === 'cannon' ? 0 : type === 'frost' ? 1 : 2;
  }
  function fire(t, i, dt, haste) {
    const k = TOWERS[t.type], m = run.mods, [x, y] = PADS[i];
    const tuned = towerBand(t.type) === motion.band;
    const accent = tuned ? motion.pulse : 0;
    if (motion.hit && tuned) {
      t.cool -= .16 / k.rate;
      ring(x, y, 7 + 6 * motion.strength, k.hue);
    }
    t.cool -= dt; t.kick = Math.max(0, t.kick - dt * 6);
    if (t.cool > 0) return;
    const range = k.range * (1 + m.range + .18 * accent), target = lead(x, y, range);
    if (!target) return;
    t.cool = 1 / (k.rate * (1 + m.rate) * haste);
    t.kick = 1; t.aim = Math.atan2(target.y - y, target.x - x);
    const bonus = t.type === 'archer' ? m.archer : t.type === 'cannon' ? m.cannon : t.type === 'frost' ? m.frost : 0;
    const dmg = k.dmg * Math.pow(1.55, t.lv - 1) * (harmMul() + bonus) * (1 + .35 * accent);
    if (t.type === 'tesla') {
      let from = { x, y }, next = target;
      const seen = new Set();
      for (let j = 0; j < k.chain + m.chain + (accent > .5 ? 1 : 0) && next; j++) {
        fx.push({ bolt: [from.x, from.y, next.x, next.y], life: .16, max: .16, hue: k.hue });
        seen.add(next); hurt(next, dmg * Math.pow(.8, j));
        from = next;
        next = near(from.x, from.y, 15).find(f => !seen.has(f));
      }
    } else shots.push({ x, y, target, tx: target.x, ty: target.y, dmg, type: t.type, speed: k.speed, hue: k.hue });
  }
  function land(s) {
    const k = TOWERS[s.type], m = run.mods;
    if (s.type === 'cannon') {
      for (const f of near(s.tx, s.ty, k.splash * (1 + m.splash))) hurt(f, s.dmg);
      burst(s.tx, s.ty, k.hue, 8); ring(s.tx, s.ty, k.splash * (1 + m.splash), k.hue);
    } else if (s.type === 'frost') {
      for (const f of near(s.tx, s.ty, k.splash)) { hurt(f, s.dmg); f.slow = 1.6; f.drag = Math.min(.7, .4 + m.slow); }
      burst(s.tx, s.ty, k.hue, 5);
    } else if (s.target.hp > 0) hurt(s.target, s.dmg);
  }
  function onBeat() {
    beatAge = 0; beats++;
    ring(KEEP.x, KEEP.y, 18 + bass * 16, 40);
    if (run.mods.rain && beats % 12 === 0 && run.phase === 'wave') {
      for (const f of run.foes) { hurt(f, 30 * run.mods.rain * harmMul() * (1 + run.wave * .25)); fx.push({ bolt: [f.x - 3, f.y - 14, f.x, f.y], life: .25, max: .25, hue: 50 }); }
      banner('Mưa tên!');
    }
  }
  const motion = window.createBeatMotion();
  function listen(dt) {
    // Read once per frame: the beat flag is consumed by the read.
    const s = window.rhythm?.sample() || {}, pulse = s.pulse || 0;
    const ease = (old, v) => old + (v - old) * Math.min(1, dt * (v > old ? 18 : 5));
    bass = ease(bass, s.bass ?? pulse);
    mid = ease(mid, s.mid ?? pulse * .7);
    high = ease(high, s.high ?? pulse * pulse);
    energy += ((s.level ?? pulse) - energy) * Math.min(1, dt * 1.5);
    beatAge += dt;
    motion.update(dt, s.bass ?? bass, s.mid ?? mid, s.high ?? high, s.beat);
    if (motion.hit && run.phase !== 'over') onBeat();
  }

  // ---------- update ----------
  let title = '', titleAge = 9;
  function banner(text) { title = text; titleAge = 0; }
  function burst(x, y, hue, n) {
    for (let i = 0; i < n && fx.length < 220; i++)
      fx.push({ x, y, vx: rand(-14, 14), vy: rand(-18, 10), life: rand(.25, .7), max: .7, hue });
  }
  function ring(x, y, r, hue) { if (fx.length < 240) fx.push({ ring: r, x, y, life: .4, max: .4, hue }); }

  function step(dt) {
    time += dt; titleAge += dt;
    listen(dt);
    for (const p of fx) { p.life -= dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; } }
    fx = fx.filter(p => p.life > 0);

    if (run.phase === 'draft') {
      run.timer -= dt;
      $('draftTime').textContent = Math.max(1, Math.ceil(run.timer)) + 's';
      if (run.timer <= 0) take(run.choice);
      return;
    }
    if (run.phase === 'over') {
      run.timer -= dt;
      $('again').textContent = `Ra trận ngay · ${Math.max(1, Math.ceil(run.timer))}s`;
      if (run.timer <= 0) newRun();
      return;
    }

    dt *= PACE; // combat only: the card and camp countdowns stay in real seconds
    run.think -= dt;
    if (run.think <= 0) { run.think = .5; spend(); }
    run.spawn -= dt * (.5 + .5 * motion.pace);
    if (motion.hit && run.spawn < .12) run.spawn = 0;
    if (run.spawn <= 0 && run.queue.length) {
      const type = run.queue.shift(), k = FOES[type];
      const hp = waveHp(run.wave) * k.hp;
      run.foes.push({ type, s: 0, hp, max: hp, slow: 0, drag: 0, flash: 0, x: PATH[0][0], y: PATH[0][1], wob: rand(0, TAU) });
      run.spawn = Math.max(.42, 1.1 - run.wave * .035);
    }
    for (const f of run.foes) {
      f.slow -= dt; f.flash = Math.max(0, f.flash - dt * 8);
      f.s += FOES[f.type].speed * (f.slow > 0 ? 1 - f.drag : 1) * dt;
      const p = at(f.s); f.x = p.x; f.y = p.y;
      if (f.s >= LENGTH && f.hp > 0) {
        f.hp = 0; run.hp -= FOES[f.type].harm;
        burst(KEEP.x, KEEP.y, 10, 18);
      }
    }
    // Loud passages make every tower shoot faster.
    const haste = (.6 + .4 * motion.pace) * (1 + .2 * energy);
    run.towers.forEach((t, i) => t && fire(t, i, dt, haste));
    run.keepCool -= dt;
    if (run.keepCool <= 0) {
      const target = lead(KEEP.x, KEEP.y, 30);
      if (target) {
        run.keepCool = .9 / haste;
        shots.push({ x: KEEP.x, y: KEEP.y - 5, target, tx: target.x, ty: target.y, dmg: 9 * run.mods.keep * harmMul(), type: 'keep', speed: 100, hue: 48 });
      }
    }
    for (const s of shots) {
      if (s.target.hp > 0) { s.tx = s.target.x; s.ty = s.target.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), move = s.speed * dt;
      s.angle = Math.atan2(dy, dx);
      if (d <= move) { s.done = true; land(s); } else { s.x += dx / d * move; s.y += dy / d * move; }
    }
    shots = shots.filter(s => !s.done);
    run.foes = run.foes.filter(f => f.hp > 0);

    if (run.hp <= 0) { run.hp = 0; fall(); return; }
    if (!run.queue.length && !run.foes.length) {
      run.gold += Math.round((18 + run.wave * 3) * (1 + run.mods.gold)) + Math.round(run.gold * run.mods.bank);
      openDraft();
    }
  }

  // ---------- layout ----------
  let vw = 0, vh = 0, field = { x: 0, y: 0, w: 320, h: 480 }, unit = 3, stars = [];
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const deck = $('deck').getBoundingClientRect();
    const top = cinema ? 8 : Math.max(8, head.bottom);
    const bottom = deck.height ? Math.min(vh - 8, deck.top - 4) : vh - 10;
    const h = Math.max(160, bottom - top);
    const w = Math.min(vw - 12, h * 1.7);
    return { x: (vw - w) / 2, y: top, w, h };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.6, 1.8), p: rand(0, 7) }));
    }
    field = area();
    unit = Math.min(field.w, field.h) / 100;
    $('draft').style.top = field.y + field.h * .26 + 'px';
    Object.assign($('camp').style, { top: field.y + 'px', height: field.h + 'px' });
  }
  const X = x => field.x + x / 100 * field.w;
  const Y = y => field.y + (8 + y * .92) / 100 * field.h; // top strip is kept for the status line

  // ---------- drawing ----------
  const glows = new Map();
  function light(hue, x, y, w, h, alpha) {
    let g = glows.get(hue);
    if (!g) {
      g = document.createElement('canvas'); g.width = g.height = 96;
      const c = g.getContext('2d'), grad = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      grad.addColorStop(0, `hsla(${hue},95%,68%,.8)`);
      grad.addColorStop(.45, `hsla(${hue},95%,58%,.22)`);
      grad.addColorStop(1, `hsla(${hue},95%,50%,0)`);
      c.fillStyle = grad; c.fillRect(0, 0, 96, 96);
      glows.set(hue, g);
    }
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(g, x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  const circle = (x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  function road(width, style) {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    PATH.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)));
    ctx.stroke();
  }
  function drawTower(t, i) {
    const x = X(PADS[i][0]), y = Y(PADS[i][1]), r = unit * 3.6, k = TOWERS[t.type], hue = k.hue;
    ctx.globalCompositeOperation = 'lighter';
    light(hue, x, y, r * (4 + t.kick), r * (4 + t.kick), .18 + .3 * t.kick + .32 * [bass, mid, high][towerBand(t.type)]);
    ctx.globalCompositeOperation = 'source-over';
    circle(x, y, r * 1.12, '#122436');
    ctx.strokeStyle = `hsl(${hue},70%,62%)`; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = `hsl(${hue},75%,66%)`; ctx.strokeStyle = ctx.fillStyle;
    if (t.type === 'archer') {
      ctx.rotate(t.aim); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-r * .15, 0, r * .7, -1.2, 1.2); ctx.stroke();
      ctx.fillRect(-r * .5, -1.2, r * 1.3, 2.4);
    } else if (t.type === 'cannon') {
      ctx.rotate(t.aim);
      circle(0, 0, r * .55, ctx.fillStyle);
      ctx.fillRect(0, -r * .26, r * (1.15 - .25 * t.kick), r * .52);
    } else if (t.type === 'frost') {
      ctx.rotate(time * .5); ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(-r * .72, 0); ctx.lineTo(r * .72, 0); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.moveTo(r * .2, -r * .8); ctx.lineTo(-r * .45, r * .12); ctx.lineTo(0, r * .08);
      ctx.lineTo(-r * .2, r * .8); ctx.lineTo(r * .45, -r * .14); ctx.lineTo(0, -r * .08); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    for (let l = 0; l < t.lv; l++) circle(x + (l - (t.lv - 1) / 2) * r * .42, y + r * 1.45, r * .14, '#ffd77a');
  }
  function drawKeep() {
    const x = X(KEEP.x), y = Y(KEEP.y), u = unit * 1.15;
    ctx.globalCompositeOperation = 'lighter';
    light(40, x, y, u * (26 + 16 * bass), u * (20 + 12 * bass), .25 + .45 * bass);
    ctx.globalCompositeOperation = 'source-over';
    const block = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx * u, y + dy * u, w * u, h * u); };
    block(-6, -2.5, 12, 6.5, '#8d9db3');
    block(-8.5, -5.5, 4, 9.5, '#a9b8cc'); block(4.5, -5.5, 4, 9.5, '#a9b8cc');
    for (const dx of [-8.5, -6, 4.5, 7]) block(dx, -7, 1.5, 1.6, '#a9b8cc');
    for (const dx of [-4, -1, 2]) block(dx, -4, 2, 1.6, '#8d9db3');
    block(-1.8, .2, 3.6, 3.8, '#2a2030');
    block(-.3, -10, .6, 6, '#d9c7a0');
    ctx.fillStyle = '#ff8f6b';
    ctx.beginPath(); ctx.moveTo(x + .3 * u, y - 10 * u);
    ctx.lineTo(x + (5 + Math.sin(time * 4)) * u, y - 8.6 * u); ctx.lineTo(x + .3 * u, y - 7 * u); ctx.fill();
    const f = run.hp / run.maxHp, w = u * 20;
    ctx.fillStyle = '#26364c'; ctx.fillRect(x - w / 2, y + 5 * u, w, 4);
    ctx.fillStyle = f > .35 ? '#76eccd' : '#ff6b6b'; ctx.fillRect(x - w / 2, y + 5 * u, w * f, 4);
  }
  function drawFoe(f) {
    const k = FOES[f.type], x = X(f.x), r = unit * 2.1 * k.size;
    const y = Y(f.y) + Math.sin(time * 7 + f.wob) * r * .12;
    if (f.type === 'boss') { ctx.globalCompositeOperation = 'lighter'; light(8, x, y, r * 5, r * 5, .5 + .4 * bass); ctx.globalCompositeOperation = 'source-over'; }
    circle(x, y, r, f.flash > .5 ? '#fff' : `hsl(${f.slow > 0 ? 200 : k.hue},${f.slow > 0 ? 60 : 68}%,58%)`);
    circle(x - r * .34, y - r * .12, r * .17, '#101522'); circle(x + r * .34, y - r * .12, r * .17, '#101522');
    if (f.type === 'boss') {
      ctx.fillStyle = '#ffd77a'; ctx.beginPath();
      ctx.moveTo(x - r * .6, y - r * .8); ctx.lineTo(x - r * .6, y - r * 1.5); ctx.lineTo(x - r * .2, y - r * 1.1); ctx.lineTo(x, y - r * 1.6);
      ctx.lineTo(x + r * .2, y - r * 1.1); ctx.lineTo(x + r * .6, y - r * 1.5); ctx.lineTo(x + r * .6, y - r * .8); ctx.fill();
    }
    if (f.hp < f.max) {
      ctx.fillStyle = '#0009'; ctx.fillRect(x - r, y + r + 2, r * 2, 3);
      ctx.fillStyle = '#ff8f8f'; ctx.fillRect(x - r, y + r + 2, r * 2 * Math.max(0, f.hp / f.max), 3);
    }
  }
  function render() {
    ctx.fillStyle = '#07101a'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    light(170, X(20), Y(20), field.w * 1.2, field.h * .8, .08 + .2 * mid);
    light(265, X(85), Y(75), field.w * 1.2, field.h * .9, .08 + .22 * bass);
    ctx.fillStyle = '#d5eaff';
    for (const s of stars) {
      ctx.globalAlpha = clamp(.1 + .15 * Math.sin(time + s.p) + high * .6 * (s.p > 3.5), .02, .8);
      ctx.fillRect(s.x * vw, s.y * vh, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    road(unit * 8.2, '#1c3247'); road(unit * 6.4, '#101e2d');
    ctx.setLineDash([unit * 2, unit * 5]); ctx.lineDashOffset = -time * unit * 9;
    road(2, `hsla(175,80%,70%,${.12 + .6 * mid})`);
    ctx.setLineDash([]);
    PADS.forEach(([x, y], i) => {
      if (run.towers[i]) return;
      circle(X(x), Y(y), unit * 3, '#0f2030');
      ctx.strokeStyle = '#2b4a63'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    run.towers.forEach((t, i) => t && drawTower(t, i));
    drawKeep();
    for (const f of run.foes) drawFoe(f);

    for (const s of shots) {
      const x = X(s.x), y = Y(s.y);
      if (s.type === 'archer' || s.type === 'keep') {
        const a = Math.atan2(Math.sin(s.angle || 0) * field.h, Math.cos(s.angle || 0) * field.w), l = unit * (s.type === 'keep' ? 4.5 : 3);
        ctx.strokeStyle = s.type === 'keep' ? '#ffd77a' : '#c9ffd9'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l); ctx.stroke();
      } else circle(x, y, unit * (s.type === 'cannon' ? 1.3 : 1), s.type === 'cannon' ? '#ffb26b' : '#bfeeff');
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of fx) {
      const a = p.life / p.max;
      if (p.bolt) {
        const [x1, y1, x2, y2] = p.bolt, mx = (X(x1) + X(x2)) / 2 + rand(-6, 6), my = (Y(y1) + Y(y2)) / 2 + rand(-6, 6);
        ctx.strokeStyle = `hsla(${p.hue},95%,75%,${a})`; ctx.lineWidth = 1.6 + high * 2.5;
        ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(mx, my); ctx.lineTo(X(x2), Y(y2)); ctx.stroke();
      } else if (p.ring) {
        const r = p.ring * unit * (1.15 - a);
        ctx.strokeStyle = `hsla(${p.hue},95%,70%,${a * .45})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), r, 0, TAU); ctx.stroke();
      } else light(p.hue, X(p.x), Y(p.y), unit * 3.5, unit * 3.5, a * 1.3);
    }
    ctx.globalCompositeOperation = 'source-over';

    if (!live || document.body.classList.contains('cinema')) return;
    ctx.textAlign = 'center'; ctx.font = '600 14px system-ui'; ctx.fillStyle = '#dce9f4';
    const haste = energy > .55 ? '  ·  Cao trào' : '';
    ctx.fillText(`Đợt ${run.wave}  ·  ♥ ${run.hp}/${run.maxHp}  ·  ◈ ${run.gold}${haste}`, field.x + field.w / 2, field.y + 14);
    const owned = CARDS.filter(c => run.owned[c[0]] && c[0] !== 'mason');
    ctx.font = '12px system-ui'; ctx.fillStyle = '#8fb0c8';
    ctx.fillText(owned.map(c => c[2] + (run.owned[c[0]] > 1 ? run.owned[c[0]] : '')).join('  '), field.x + field.w / 2, field.y + 32);
    if (titleAge < 1.8 && run.phase === 'wave') {
      ctx.globalAlpha = clamp(Math.min(titleAge * 3, (1.8 - titleAge) * 2), 0, 1);
      ctx.font = '700 28px system-ui'; ctx.fillStyle = '#fff5e0';
      ctx.fillText(title, field.x + field.w / 2, Y(36));
      ctx.globalAlpha = 1;
    }
  }

  // ---------- wiring ----------
  window.startChillMode = () => {
    live = true;
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    relayout();
    newRun();
  };
  canvas.addEventListener('click', () => {
    if (document.body.classList.contains('chill')) document.body.classList.toggle('cinema');
    relayout();
  });
  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#060c18e6 75%)';
  $('again').onclick = () => { if (run.phase === 'over') newRun(); };
  $('wipe').onclick = e => {
    // Two taps: WebView dialogs are not reliable.
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Chạm lần nữa để xóa hết nâng cấp'; return; }
    delete e.target.dataset.sure; e.target.textContent = 'Xóa tiến trình';
    meta = fresh(); save(); newRun();
  };

  let last = 0, frameNo = 0;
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
    newRun();
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.thuThanh = {
    step,
    stats: () => ({ wave: run.wave, hp: run.hp, phase: run.phase, gold: run.gold, towers: run.towers.filter(Boolean).length, foes: run.foes.length, owned: run.owned, meta })
  };
})();
