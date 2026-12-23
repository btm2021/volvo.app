// Bàn Bi Nảy: a pinball-style table that plays itself and follows the music.
// Physics runs in fixed table units (400 x 700), so a resize only changes how it is drawn.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');



  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('flipperKeys').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    bannerT = 0;
    // Leave the lower flippers visible once playback begins. A tap restores controls.
    let idle = setTimeout(() => {
      if (!$('sheet').open && !document.querySelector('aside:not([hidden])')) {
        document.body.classList.add('cinema');
        relayout();
      }
    }, 5500);
    document.addEventListener('pointerdown', () => clearTimeout(idle), { once:true });
    relayout();
  };
  canvas.addEventListener('click', () => {
    if (document.body.classList.contains('chill')) document.body.classList.toggle('cinema');
    relayout();
  });

  // ---------- table ----------
  const W = 400, H = 700, R = 9, MID = 186, G = 900, VMAX = 1500, SUB = 1 / 480;
  const FLEN = 66, REST = .52, UP = -.5, BANDS = ['bass', 'mid', 'high'];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cap = (v, n = 1e9) => Math.min(n, v);
  const fmt = n => Math.round(n).toLocaleString('vi-VN');

  // Each layout: bumpers [x,y,r,band], target banks (each a list of segments), rails, posts.
  const TABLES = [
    { name: 'Trăng Khuyết', hues: [12, 168, 42],
      bumpers: [[128, 172, 25, 0], [244, 172, 25, 1], [186, 240, 25, 2]],
      banks: [[[20, 292, 23, 318], [23, 324, 26, 350], [26, 356, 29, 382]], [[352, 292, 349, 318], [349, 324, 346, 350], [346, 356, 343, 382]]],
      rails: [], posts: [[186, 345, 6], [96, 415, 6], [276, 415, 6]],
      saucer: [298, 118], spinner: [62, 222, 40] },
    { name: 'Hải Đăng', hues: [36, 188, 14],
      bumpers: [[186, 148, 21, 2], [128, 212, 21, 0], [244, 212, 21, 0], [186, 276, 21, 1]],
      banks: [[[146, 352, 170, 359], [175, 361, 199, 368], [204, 370, 228, 377]]],
      rails: [[46, 262, 84, 312], [326, 262, 288, 312]], posts: [[90, 400, 6], [282, 400, 6]],
      saucer: [66, 148], spinner: [322, 206, 38] },
    { name: 'Cực Quang', hues: [150, 205, 285],
      bumpers: [[112, 186, 30, 0], [260, 186, 30, 1], [186, 140, 17, 2]],
      banks: [[[66, 322, 80, 341], [84, 346, 98, 365]], [[306, 322, 292, 341], [288, 346, 274, 365]]],
      rails: [[40, 410, 70, 442], [332, 410, 302, 442]], posts: [[186, 345, 7], [56, 120, 6]],
      saucer: [186, 258], spinner: [316, 258, 40] },
    { name: 'Tổ Ong', hues: [46, 330, 172],
      bumpers: [[138, 150, 18, 0], [234, 150, 18, 1], [186, 205, 18, 2], [112, 258, 18, 1], [260, 258, 18, 0]],
      banks: [[[350, 330, 346, 356], [346, 362, 342, 388], [342, 394, 338, 420]]],
      rails: [[44, 190, 68, 228]], posts: [[150, 355, 6], [222, 355, 6], [186, 408, 6]],
      saucer: [60, 352], spinner: [186, 315, 44] }
  ];
  const ARC = [];
  for (let i = 0; i <= 26; i++) { const a = Math.PI + i / 26 * Math.PI; ARC.push([200 + 190 * Math.cos(a), 192 + 190 * Math.sin(a)]); }
  const seg = (x1, y1, x2, y2, o = {}) => ({ x1, y1, x2, y2, r: 2.5, e: .42, ...o });
  const mx = x => 2 * MID - x;
  const BASE = [
    seg(10, 192, 10, 712), seg(390, 192, 390, 712), seg(362, 216, 362, 712), seg(362, 668, 390, 668),
    ...ARC.slice(1).map((p, i) => seg(ARC[i][0], ARC[i][1], p[0], p[1], { e: .3 }))
  ];
  const SLINGS = [];
  for (const m of [x => x, mx]) {
    BASE.push(seg(m(46), 522, m(46), 585, { r: 3 }), seg(m(46), 585, m(107), 624, { r: 3 }),
      seg(m(74), 505, m(74), 562), seg(m(74), 562, m(104), 584));
    // A one-way flap narrows the way into the outlane; a saved ball passes up through it.
    BASE.push(seg(m(10), 476, m(25), 504, { r: 3, e: .6, flap: true }));
    const s = seg(m(74), 505, m(104), 584, { sling: true, hit: 0 });
    SLINGS.push(s); BASE.push(s);
  }
  for (const x of [138, 170, 202, 234]) BASE.push(seg(x, 68, x, 98, { r: 3 }));
  const LANES = [154, 186, 218];
  const gate = seg(362, 216, 390, 194, { gate: true });

  // ---------- state ----------
  let vw = 0, vh = 0, view = { x: 0, y: 0, s: 1 }, panels = null, layer = null, layerKey = '';
  let table = TABLES[0], tableNo = 0, segs = [], bumpers = [], targets = [], balls = [], parts = [], texts = [];
  let saucer = { x: 0, y: 0, ball: null, t: 0, wait: 0, flash: 0 }, spin = { a: 0, v: 0, turns: 0 };
  const flippers = [1, -1].map(s => ({ s, x: s > 0 ? 110 : mx(110), y: 628, a: REST, av: 0, hold: 0, cool: 0, aim: .65, fumble: 0, near: false }));
  let time = 0, frameNo = 0, roundTime = 0, sinceServe = 0, queue = 0, queueT = 0, overT = 0, bannerT = 2.5;
  let score = 0, shown = 0, best = 0, mult = 1, reserve = 4, lanes = [0, 0, 0], laneFlash = 0, saver = [1, 1], beats = 0, sinceBeat = 9;
  let bass = 0, mid = 0, high = 0, level = 0, energy = 0, slow = 0, loudT = 0, multiCool = 6, kick = 0;
  const history = new Array(48).fill(0);
  let histT = 0;
  const count = { rounds: 0, launches: 0, drains: 0, saves: 0, flips: 0, bumps: 0, targets: 0, banks: 0, holes: 0, multiballs: 0, rescues: 0, beatShots: 0 };
  const tally = (k, n = 1) => count[k] = cap(count[k] + n);
  const keys=Array.from(document.querySelectorAll('[data-flip]')), marks=$('beatMark');
  let noteAt=-Infinity, noteSide=-1, noteBand=0, noteUsed=true, earlyFlip=null, seals=0, jackpots=0, lastFeedback=-Infinity;
  const called=f=>f.target && f.chargeUntil>performance.now();
  function resetMusicShots(){
    for(const f of flippers){ f.target=null; f.chargeUntil=0; f.lastTap=-Infinity; f.manualUntil=0; }
    noteAt=-Infinity;noteSide=-1;noteUsed=true;earlyFlip=null;seals=0;lastFeedback=-Infinity;
  }

  function loadTable(n) {
    tableNo = n % TABLES.length; table = TABLES[tableNo];
    bumpers = table.bumpers.map(([x, y, r, band]) => ({ x, y, r, band, hit: 0 }));
    targets = table.banks.flatMap((bank, k) => bank.map(p => seg(...p, { r: 3.5, target: true, bank: k, down: false, hit: 0, reset: 0 })));
    segs = [...BASE, ...table.rails.map(p => seg(...p, { r: 3.5, e: .55 })), ...table.posts.map(([x, y, r]) => seg(x, y, x, y, { r, e: .75, post: true })), ...targets];
    saucer = { x: table.saucer[0], y: table.saucer[1], ball: null, t: 0, wait: 0, flash: 0 };
    spin = { a: 0, v: 0, turns: 0 };
    lanes = [0, 0, 0]; saver = [1, 1];
    layerKey = '';
  }
  function newRound() {
    balls = []; parts = []; texts = [];
    score = shown = 0; mult = 1; reserve = 4; roundTime = 0; overT = 0; queue = 0; bannerT = 2.5; multiCool = 8;
    resetMusicShots();serve(1);
  }
  function serve(n) { queue = Math.min(3, queue + n); queueT = Math.max(queueT, .6); sinceServe = 0; }
  function launch() {
    balls.push({ x: 376, y: 650, vx: 0, vy: -rand(1090, 1290), lane: true, ax: 376, ay: 650, at: 0, kicks: 0, trail: [] });
    tally('launches');
    spray(376, 660, 190, 8);
  }

  // ---------- layout ----------
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const wide = vw > vh * 1.2 && !document.body.classList.contains('chill');
    // In landscape the header only fills the corners, so the table may use the full height.
    const top = cinema || wide ? 6 : Math.max(8, head.bottom);
    const bottom = vh - 8;
    const h = Math.max(160, bottom - top);
    return { top, h, sideTop: cinema ? 12 : Math.max(12, head.bottom + 4), bottom: top + h };
  }
  let measured = '';
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const a = area();
    measured = [vw, vh, Math.round(a.top), Math.round(a.h), Math.round(a.sideTop)].join();
    // Fit the cabinet first. Side instruments use only leftover space.
    const s = Math.max(.1, Math.min(a.h / H, (vw - 14) / W));
    view = { x: (vw - W * s) / 2, y: a.top + (a.h - H * s) / 2, s };
    const gap = Math.min(16, view.x * .08), pw = Math.min(280, view.x - gap * 2);
    const py = Math.max(a.sideTop, view.y), ph = a.bottom - py - 4;
    panels = pw >= 70 ? { w: pw, y: py, h: ph, left: view.x - gap - pw, right: view.x + W * s + gap } : null;
  }

  // ---------- effects ----------
  function spray(x, y, hue, n, force = 1) {
    for (let i = 0; i < n && parts.length < 160; i++)
      parts.push({ x, y, vx: rand(-150, 150) * force, vy: rand(-180, 100) * force, life: rand(.25, .7), hue });
  }
  function say(text, x, y, hue) {
    if (texts.length >= 8) texts.shift();
    texts.push({ text, x: clamp(x, 70, 300), y, hue, life: 1.3 });
  }
  const add = n => { score = cap(score + Math.round(n * mult)); };

  // ---------- music ----------
  const music=window.FjordMusicMotion.create(), sound=music.frame;
  const motion=window.createBeatMotion(), spectrum=window.createBandResonance();
  const crest=new Float32Array(40); // Points on the printed sea, not physics.
  const crestX=Float32Array.from(crest,(_,i)=>32+306*i/(crest.length-1));
  let swellPhase=0;
  function listen(dt) {
    // A reward has a cooldown; the art must never wait for it. Both receive
    // the exact same native packet (including the consumable kick flag).
    const t=performance.now(),raw=window.fjordOutput?.sample() ?? null;
    music.update(raw,dt,t/1000);
    spectrum.read(dt,raw);
    if(sound.active) swellPhase=(swellPhase+dt*sound.mid*4)%(Math.PI*2);
    [bass,mid,high]=spectrum.levels;
    level=.5*bass+.35*mid+.15*high;
    energy += (level - energy) * Math.min(1, dt * 1.8);
    slow += (energy - slow) * Math.min(1, dt * .12);
    sinceBeat = Math.min(9, sinceBeat + dt);
    motion.update(dt,bass,mid,high,spectrum.hits.some(Boolean));
    if (!spectrum.live) { noteSide=-1;noteUsed=true; }
    if (motion.hit) {
      const active=spectrum.hits.map((hit,i)=>hit?spectrum.levels[i]:-1);
      noteBand=active.indexOf(Math.max(...active));
      // Low accents cue the left flipper, highs the right. Mids take either.
      noteSide=noteBand===1?2:noteBand===0?0:1;noteAt=t;noteUsed=false;
      if (earlyFlip && t-earlyFlip.at<=120 && (noteSide===2 || noteSide===earlyFlip.side)) { arm(earlyFlip.side,t);earlyFlip=null; }
      onBeat();
    }
    if(earlyFlip && t-earlyFlip.at>120) earlyFlip=null;
    for(let i=0;i<keys.length;i++){
      keys[i].classList.toggle('lit',!noteUsed && t-noteAt<=175 && (i===noteSide || noteSide===2));
      keys[i].classList.toggle('armed',!!called(flippers[i]));
    }
    if(t-lastFeedback>1100){
      const label=(spectrum.live && t-noteAt<1600?'Ụ sáng':'Chơi tự do')+' · '+seals+'/3';
      if(marks.textContent!==label) marks.textContent=label;
    }
    loudT = energy > .58 || (energy > .35 && energy > slow * 1.3) ? Math.min(10, loudT + dt) : Math.max(0, loudT - dt);
    multiCool = Math.max(0, multiCool - dt);
    if (loudT > 1.2 && !multiCool && !overT && balls.length + queue === 1) multiball();
    histT += dt;
    if (histT > .09) { histT = 0; history.shift(); history.push(level); }
  }
  function onBeat() {
    sinceBeat = 0; kick = 1; beats = (beats + 1) % 64;
    if (!(beats % 32)) saver = [1, 1];
    for (const k of bumpers) {
      const active = k.band === motion.band;
      k.hit = Math.max(k.hit, active ? 1 : .35);
      // The kick drum throws out a shock ring that shoves any ball close by.
      for (const b of balls) {
        const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy) || 1;
        if (b === saucer.ball || b.lane || d > k.r + R + (active ? 68 : 22)) continue;
        const f = active ? 270 + 210 * motion.strength : 120 + 90 * bass;
        if (active) {
          add(150);
          say('+150', b.x, b.y - 20, table.hues[k.band]);
        }
        b.vx += dx / d * f; b.vy += dy / d * f;
        spray(b.x, b.y, table.hues[k.band], 6);
        tally('bumps'); add(50);
      }
    }
    for (const s of SLINGS) s.hit = Math.max(s.hit, .5);
    if (saucer.ball && saucer.t > .35) eject();
  }
  function multiball() {
    multiCool = 26;
    serve(2);
    tally('multiballs');
    say('ĐA BI!', MID, 320, table.hues[2]);
  }

  function arm(i,t){
    if(noteUsed) return;
    const matching=bumpers.filter(k=>k.band===noteBand);
    const bank=matching.length?matching:bumpers;
    if(!bank.length) return;
    noteUsed=true; const f=flippers[i];
    f.target=bank[(beats+seals)%bank.length];f.chargeUntil=t+4200;
    marks.textContent=(i?'Phải':'Trái')+' · đã ngắm ụ';lastFeedback=t;
  }
  function flip(side){
    if(document.hidden || !document.body.classList.contains('chill') || overT || $('sheet')?.open) return;
    const f=flippers[side],t=performance.now(); if(t-f.lastTap<130) return;
    f.lastTap=t;f.manualUntil=t+250;f.fumble=0;
    // Manual strokes always operate the table, even with no audio. Returning
    // the blade to rest between arms still matters; no teleporting the ball.
    if(!f.hold && !f.cool){f.hold=.16;tally('flips');}
    if(!noteUsed && t-noteAt<175 && (side===noteSide || noteSide===2)){arm(side,t);earlyFlip=null;}
    else earlyFlip={at:t,side};
  }
  keys.forEach((key,i)=>{
    key.onpointerdown=e=>{if(e.button===0)flip(i)};
    key.onclick=e=>{if(e.detail===0)flip(i)};
  });
  addEventListener('keydown',e=>{
    if(e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea,select,dialog,aside'))return;
    if(e.code==='KeyZ')flip(0);else if(e.code==='KeyM')flip(1);
  });

  // ---------- physics ----------
  // Closest point on a segment, as a fraction from its start.
  function along(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
    return l ? clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0;
  }
  function hitSeg(b, s) {
    if (s.down || (s.gate && b.lane)) return;
    const min = R + s.r;
    if (Math.min(s.x1, s.x2) - min > b.x || Math.max(s.x1, s.x2) + min < b.x || Math.min(s.y1, s.y2) - min > b.y || Math.max(s.y1, s.y2) + min < b.y) return;
    const t = along(b.x, b.y, s.x1, s.y1, s.x2, s.y2);
    const dx = b.x - s.x1 - (s.x2 - s.x1) * t, dy = b.y - s.y1 - (s.y2 - s.y1) * t;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min || !d2 || (s.flap && (dy >= 0 || b.vy < 0))) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    b.x += nx * (min - d); b.y += ny * (min - d);
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    b.vx -= (1 + s.e) * vn * nx; b.vy -= (1 + s.e) * vn * ny;
    if (s.sling && vn < -90 && (s.x1 < MID ? nx > 0 : nx < 0)) {
      const f = 230 + 180 * bass;
      b.vx += nx * f; b.vy += ny * f;
      s.hit = 1; add(30);
      spray(b.x - nx * R, b.y - ny * R, table.hues[0], 6);
    } else if (s.target && vn < -50) {
      s.down = true; s.hit = 1;
      tally('targets'); add(500);
      spray(b.x, b.y, table.hues[s.bank + 1], 9);
      const bank = targets.filter(k => k.bank === s.bank);
      if (bank.every(k => k.down)) {
        for (const k of bank) k.reset = 1.4;
        tally('banks'); add(5000);
        say('ĐỦ BỘ BIA +5.000', b.x, b.y - 30, table.hues[s.bank + 1]);
        if (!(count.banks % 3) && balls.length + queue === 1) multiball();
      }
    }
  }
  function hitBumper(b, k) {
    const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy), min = R + k.r;
    if (d >= min || !d) return;
    const nx = dx / d, ny = dy / d;
    b.x = k.x + nx * min; b.y = k.y + ny * min;
    const vn = b.vx * nx + b.vy * ny, out = 330 + 230 * [bass, mid, high][k.band] + (k.band === motion.band ? 145 * motion.pulse : 0);
    if (vn < out) { b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; }
    if (k.hit < .8) { tally('bumps'); add(100); spray(k.x + nx * k.r, k.y + ny * k.r, table.hues[k.band], 7); }
    if(b.calledTarget===k && b.targetUntil>time){
      b.calledTarget=null;seals++;tally('beatShots');add(600);
      lastFeedback=performance.now();
      if(seals===3){
        seals=0;jackpots++;saver=[1,1];add(3000);
        // If multiple balls are already live, don't spawn past the table cap.
        if(balls.length+queue===1)multiball();
        marks.textContent='Jackpot!';say('JACKPOT +3.000',k.x,k.y-32,48);
      } else {marks.textContent='Trúng ụ · '+seals+'/3';say('TRÚNG Ụ +600',k.x,k.y-32,table.hues[k.band]);}
    }
    k.hit = 1; b.kicks = 0;
  }
  function hitFlipper(b, f) {
    const ex = f.x + f.s * Math.cos(f.a) * FLEN, ey = f.y + Math.sin(f.a) * FLEN;
    const t = along(b.x, b.y, f.x, f.y, ex, ey), min = R + 8 - 3.5 * t;
    const dx = b.x - f.x - (ex - f.x) * t, dy = b.y - f.y - (ey - f.y) * t;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min || !d2) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    b.x += nx * (min - d); b.y += ny * (min - d);
    const sx = -f.s * Math.sin(f.a) * f.av * t * FLEN, sy = Math.cos(f.a) * f.av * t * FLEN;
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
    if (vn >= 0) return;
    const e = vn < -120 ? .3 : 0;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (f.av < -5) {
      b.kicks = 0;
      spray(b.x, b.y + R, 172, 6, .7);
      if(called(f)){
        const target=f.target;f.target=null;
        const dx=target.x-b.x,dy=target.y-b.y, flight=clamp(Math.hypot(dx,dy)/1120,.22,.52);
        b.vx=dx/flight; b.vy=(dy-.5*G*flight*flight)/flight;
        b.calledTarget=target;b.targetUntil=time+1.55;
        spray(b.x,b.y,table.hues[target.band],10,1.2);
      }
      if (sinceBeat < .12) { tally('beatShots'); add(250); say('ĐÚNG NHỊP', b.x, b.y - 24, 172); sinceBeat = 9; }
    }
  }
  // The AI watches the air above each flipper and swings when a ball reaches its chosen spot.
  function drive(f, dt) {
    f.cool = Math.max(0, f.cool - dt); f.fumble = Math.max(0, f.fumble - dt);
    const dx = f.s * Math.cos(REST), dy = Math.sin(REST), nx = f.s * Math.sin(REST), ny = -Math.cos(REST);
    let near = false, fire = false;
    for (const b of balls) {
      if (b.lane || b === saucer.ball) continue;
      const px = b.x + b.vx * .022 - f.x, py = b.y + b.vy * .022 - f.y;
      const u = (px * dx + py * dy) / FLEN, v = px * nx + py * ny;
      if (u > -.1 && u < 1.2 && v > -12 && v < 70) near = true;
      const speed = Math.hypot(b.vx, b.vy);
      if (u >= (speed > 650 ? .3 : f.aim) && u <= 1.14 && v > -8 && v < R + 17 && b.vx * nx + b.vy * ny < 130) fire = true;
    }
    // Now and then it reacts late, so that balls do get away.
    if (near && !f.near && Math.random() < .07) f.fumble = .45;
    f.near = near;
    if (fire && !f.cool && !f.fumble && !f.hold && performance.now()>=f.manualUntil) {
      f.hold = .2; tally('flips');
      f.aim = rand(.45, .93);
    }
    if (f.hold) { f.hold = Math.max(0, f.hold - dt); if (!f.hold) f.cool = .14; }
  }
  function swing(f, dt) {
    const to = f.hold ? UP : REST;
    const next = f.a + clamp(to - f.a, -17 * dt, 9 * dt);
    f.av = (next - f.a) / dt;
    f.a = next;
  }
  function eject() {
    const b = saucer.ball;
    saucer.ball = null; saucer.wait = 1.6; saucer.flash = 1;
    const dir = saucer.x < MID - 20 ? 1 : saucer.x > MID + 20 ? -1 : Math.random() < .5 ? 1 : -1;
    b.vx = dir * rand(180, 420); b.vy = rand(120, 380);
    b.ax = b.x; b.ay = b.y; b.at = 0;
    spray(b.x, b.y, table.hues[2], 14, 1.4);
  }
  function moveBall(b, dt) {
    if (b === saucer.ball) return;
    // Bass briefly suspends the ball. Faster beats shorten the return arc.
    b.vy += G * dt * (b.lane ? 1 : .65 + .35 * motion.pace - .48 * motion.pulse * bass);
    const v = Math.hypot(b.vx, b.vy);
    if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v; }
    const px = b.x, py = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.lane && b.x < 352) b.lane = false;
    for (const s of segs) hitSeg(b, s);
    if (!b.lane) hitSeg(b, gate);
    for (const k of bumpers) hitBumper(b, k);
    for (const f of flippers) hitFlipper(b, f);
    // A weak shot rolls back to the plunger and is fired again.
    if (b.lane && b.y > 645 && b.vy >= -30) { b.vy = -rand(1220, 1360); spray(376, 660, 190, 6); }
    // Hard limits, in case anything ever squeezes past a wall.
    if (b.x < 10 + R) { b.x = 10 + R; b.vx = Math.abs(b.vx) * .5; }
    if (b.x > 390 - R) { b.x = 390 - R; b.vx = -Math.abs(b.vx) * .5; }
    if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * .5; }
    // Top lanes, spinner, outlane savers and the hole.
    if (py < 84 && b.y >= 84 || py > 84 && b.y <= 84) {
      const i = LANES.findIndex(x => Math.abs(b.x - x) < 15);
      if (i >= 0 && !b.lane) {
        if (!lanes[i]) add(200);
        lanes[i] = 1;
        if (lanes.every(Boolean)) {
          lanes = [0, 0, 0]; laneFlash = 1; mult = Math.min(5, mult + 1); add(1000);
          say(`NHÂN ×${mult}`, MID, 130, 48);
        }
      }
    }
    const [sx, sy, sw] = table.spinner;
    if ((py - sy) * (b.y - sy) <= 0 && py !== b.y && Math.abs(b.x - sx) < sw / 2 + 4) spin.v = clamp(b.vy * .05, -45, 45);
    for (let i = 0; i < 2; i++) {
      const x = i ? mx(28) : 28;
      if (saver[i] && b.vy > 0 && b.y > 618 && b.y < 660 && Math.abs(b.x - x) < 19) {
        saver[i] = 0; b.y = 612; b.vy = -rand(1080, 1240); b.vx = 0;
        tally('saves'); say('CỨU BI', x, 590, 48); spray(x, 640, 48, 14, 1.3);
      }
    }
    if (!saucer.ball && !saucer.wait && !b.lane && Math.hypot(b.x - saucer.x, b.y - saucer.y) < 13) {
      saucer.ball = b; saucer.t = 0; saucer.flash = 1;
      b.x = saucer.x; b.y = saucer.y; b.vx = b.vy = 0;
      tally('holes'); add(1000); say('LỖ HÚT +1.000', b.x, b.y - 24, table.hues[2]);
    }
  }
  function collideBalls() {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (a === saucer.ball || b === saucer.ball || a.lane !== b.lane) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 2 * R || !d) continue;
      const nx = dx / d, ny = dy / d, push = (2 * R - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) { a.vx += vn * nx * .95; a.vy += vn * ny * .95; b.vx -= vn * nx * .95; b.vy -= vn * ny * .95; }
    }
  }
  function rescue(b, dt) {
    if (b === saucer.ball) return true;
    if (!Number.isFinite(b.x + b.y + b.vx + b.vy)) return false;
    if (Math.hypot(b.x - b.ax, b.y - b.ay) > 30) { b.ax = b.x; b.ay = b.y; b.at = 0; return true; }
    b.at += dt;
    if (b.at < 2) return true;
    b.at = 0; b.kicks++; tally('rescues');
    if (b.kicks > 3) return false;
    b.vx = rand(-320, 320); b.vy = -rand(420, 700);
    say('RUNG BÀN', b.x, b.y - 24, 200);
    return true;
  }

  function step(dt) {
    time = (time + dt) % 36000;
    listen(dt);
    kick = Math.max(0, kick - dt * 4);
    laneFlash = Math.max(0, laneFlash - dt);
    bannerT = Math.max(0, bannerT - dt);
    shown += (score - shown) * Math.min(1, dt * 10);
    for (const k of bumpers) k.hit = Math.max(0, k.hit - dt * 4);
    for (const s of SLINGS) s.hit = Math.max(0, s.hit - dt * 5);
    for (const k of targets) {
      k.hit = Math.max(0, k.hit - dt * 3);
      // A target never pops up through a ball.
      if (k.reset && (k.reset -= dt) <= 0 && !balls.some(b => Math.hypot(b.x - (k.x1 + k.x2) / 2, b.y - (k.y1 + k.y2) / 2) < 28)) { k.reset = 0; k.down = false; k.hit = 1; }
    }
    saucer.flash = Math.max(0, saucer.flash - dt * 2);
    saucer.wait = Math.max(0, saucer.wait - dt);
    if (saucer.ball && (saucer.t += dt) > 1.8) eject();
    const before = spin.a;
    spin.a += spin.v * dt;
    if (Math.floor(spin.a / Math.PI) !== Math.floor(before / Math.PI)) add(50);
    spin.v *= Math.exp(-1.3 * dt);
    spin.v += Math.sign(spin.v || 1) * mid * 3 * dt;
    spin.a %= Math.PI * 200;
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    parts = parts.filter(p => p.life > 0);
    for (const t of texts) { t.y -= 26 * dt; t.life -= dt; }
    texts = texts.filter(t => t.life > 0);

    if (overT) {
      overT -= dt;
      if (overT <= 0) { loadTable(tableNo + 1); newRound(); }
      return;
    }
    roundTime += dt; sinceServe += dt;
    if (queue && (queueT -= dt) <= 0) { queue--; queueT = .55; launch(); }

    const n = Math.max(1, Math.ceil(dt / SUB - .001)), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const f of flippers) { if (!(i % 4)) drive(f, Math.min(dt, h * 4)); swing(f, h); }
      for (const b of balls) moveBall(b, h);
      if (balls.length > 1) collideBalls();
    }
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      const ok = rescue(b, dt);
      if (ok && b.y < H + R) {
        b.trail.push(b.x, b.y);
        if (b.trail.length > 18) b.trail.splice(0, 2);
        continue;
      }
      balls.splice(i, 1);
      if (saucer.ball === b) saucer.ball = null;
      if (!ok) { serve(1); continue; }
      tally('drains');
      spray(b.x, H - 8, 350, 14);
      if (balls.length || queue) continue;
      if (sinceServe < 9 && roundTime < 240) { say('BI MIỄN PHÍ', MID, 560, 172); serve(1); sinceServe = 9; }
      else if (reserve > 0 && roundTime < 240) { reserve--; serve(1); queueT = 1.3; mult = 1; saver = [1, 1]; }
      else endRound();
    }
    if (roundTime > 270) endRound();
  }
  function endRound() {
    best = Math.max(best, score);
    tally('rounds');
    balls = []; queue = 0; saucer.ball = null;
    overT = 3.5;
  }

  // ---------- drawing ----------
  const glows = new Map();
  function glow(hue) {
    let g = glows.get(hue);
    if (g) return g;
    g = document.createElement('canvas'); g.width = g.height = 128;
    const c = g.getContext('2d'), grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `hsla(${hue},95%,70%,.85)`);
    grad.addColorStop(.4, `hsla(${hue},95%,60%,.26)`);
    grad.addColorStop(1, `hsla(${hue},95%,50%,0)`);
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
    glows.set(hue, g);
    return g;
  }
  function light(c, hue, x, y, w, h, alpha) {
    if (alpha <= .01) return;
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(glow(hue), x - w / 2, y - h / 2, w, h);
    c.globalAlpha = 1;
  }
  const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); };
  function outline(c) {
    c.beginPath();
    c.moveTo(10, 700); c.lineTo(10, 192);
    for (const p of ARC) c.lineTo(p[0], p[1]);
    c.lineTo(390, 700);
  }
  // Table art that never changes within a round, drawn once per size and layout.
// Cabinet print. Generated once per layout, in the same coordinates as the rails.
function coast(c, variant) {
  const [sky, dusk, sun, sea] = [
    ['#07273a','#147883','#ff6847','#075164'],
    ['#351f38','#bb5641','#ffce72','#392744'],
    ['#101c40','#276982','#69edc6','#123d5e'],
    ['#301934','#9c3860','#ffa94d','#51254b']
  ][variant];
  let seed = 93 + variant;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ink = '#071c2a', ivory = '#fff1c8';
  c.save();
  outline(c); c.closePath(); c.clip();
  const bg = c.createLinearGradient(0,0,0,700);
  for (const [p,v] of [[0,ink],[.32,sky],[.56,dusk],[.7,sea],[1,ink]]) bg.addColorStop(p,v);
  c.fillStyle=bg; c.fillRect(0,0,400,700);
  c.translate(MID,359);
  for(let i=0;i<36;i++){
    c.rotate(Math.PI/18); c.fillStyle='#fff1cc0b';
    c.beginPath(); c.moveTo(0,0); c.lineTo(-16,-420); c.lineTo(16,-420); c.fill();
  }
  c.translate(-MID,-359);
  c.fillStyle=ivory;
  for(let i=0;i<100;i++) disc(c,random()*390,random()*310,.2+random()*.85);
  c.strokeStyle='#ffedba85'; c.lineWidth=.8;
  for(const r of [88,93,109])ring(c,MID,359,r);
  c.fillStyle=sun; disc(c,MID,359,82);
  c.save(); c.clip();
  c.fillStyle=sky;
  for(let i=0;i<11;i++) c.fillRect(96,353+i*7,180,1+i*.34);
  c.restore();
  // Paper-cut mountain ridges and lit faces.
  for(let row=0;row<3;row++){
    const base=370+row*27;
    let x=-10,y=base-58;
    for(let i=0;i<10;i++){
      const nx=x+46,ny=base-random()*39-Math.abs(nx-MID)*.24;
      c.fillStyle=[sea,sky,ink][row];
      c.beginPath(); c.moveTo(x,y);c.lineTo(nx,ny);c.lineTo(nx,470);c.lineTo(x,470);c.fill();
      c.fillStyle='#fff2c337';
      c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);c.lineTo(x+13,y+12);c.fill();
      x=nx;y=ny;
    }
  }
  // Breakers curl around the centre. Fine contours are printed into the layer.
  for(const side of [1,-1]){
    c.save(); if(side<0){c.translate(MID*2,26);c.scale(-1,1)}
    for(let i=0;i<14;i++){
      c.save();c.translate(0,i*7);
      c.beginPath();c.moveTo(0,295);c.bezierCurveTo(36,413,94,357,114,410);
      c.bezierCurveTo(78,386,70,471,214,451);c.lineTo(214,490);c.lineTo(0,490);c.closePath();
      c.fillStyle=i%3===0?sea:ink;c.fill();
      c.beginPath();c.moveTo(0,295);c.bezierCurveTo(36,413,94,357,114,410);
      c.bezierCurveTo(78,386,70,471,187,454);
      const foam=c.createLinearGradient(90,0,185,0);
      foam.addColorStop(0,i===0?ivory:i%4===0?'#62c3be':'#318592');
      foam.addColorStop(1,'#13707800');
      c.strokeStyle=foam;c.lineWidth=i===0?3:1;c.stroke();
      c.restore();
    }
    c.fillStyle=ivory;
    for(let i=0;i<22;i++)disc(c,83+random()*49,375+random()*28,random()*2);
    c.restore();
  }
  const shade=c.createLinearGradient(0,418,0,595);
  shade.addColorStop(0,'#06162300');shade.addColorStop(1,ink);
  c.fillStyle=shade;c.fillRect(0,418,400,290);
  c.strokeStyle='#ffefbd44';c.lineWidth=1;
  for(let i=-5;i<=5;i++)line(c,MID+i*14,515,MID+i*45,700);
  for(let y=528;y<700;y+=(y-500)*.28)line(c,12,y,362,y);
  c.fillStyle=ivory;c.font='italic 900 22px system-ui';c.textAlign='center';
  c.fillText('SÓNG',MID,557);
  c.font='700 8px system-ui';c.fillStyle=sun;c.fillText('P I N B A L L    /    0'+(variant+1),MID,572);
  for(let i=0;i<4000;i++){
    c.fillStyle=i%2?'#fff2ce13':'#00152921';c.fillRect(random()*400,random()*700,1.2,1.2);
  }
  c.restore();
}
function enamel(c,x,y,r,hue,level,hit,midTwist,treble){
  c.save(); c.translate(x,y);
  c.fillStyle='#04111fcc';disc(c,0,4,r+3);
  c.fillStyle='#e9d8ad';disc(c,0,0,r+1);
  c.fillStyle='#122634';disc(c,0,0,r-1);
  c.fillStyle='hsl('+hue+',83%,'+(48+15*level+20*hit)+'%)';disc(c,0,0,r*.81);
  c.fillStyle='#071e2d';disc(c,0,0,r*.56);
  c.strokeStyle='#fff2cf';c.lineWidth=1.4;
  c.rotate(midTwist);
  for(let i=0;i<12;i++){c.rotate(Math.PI/6);line(c,0,-r*.65,0,-r*.76)}
  c.rotate(Math.PI/4);c.fillStyle='#fff0ca';
  const s=r*(.38+.21*level+.19*treble);c.fillRect(-s/2,-s/2,s,s);
  c.restore();
}
function steel(c,x,y,r,treble=0){
  const g=c.createLinearGradient(x,y-r,x,y+r);
  for(const [p,v] of [[0,'#fff'],[.32,'#c5ecff'],[.49,'#537291'],[.51,'#071325'],[.83,'#6f9db7'],[1,'#fff8cb']])g.addColorStop(p,v);
  c.fillStyle=g;disc(c,x,y,r);c.strokeStyle='#fff';c.lineWidth=1;ring(c,x,y,r);
  c.fillStyle='#fff';disc(c,x+r*(treble*.51-.32),y-r*.46,r*(.23+.12*treble));
}
  function paintLayer() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5), k = view.s * dpr;
    const key = tableNo + ':' + k.toFixed(3);
    if (key === layerKey) return;
    layerKey = key;
    layer = layer || document.createElement('canvas');
    layer.width = Math.ceil(W * k); layer.height = Math.ceil(H * k);
    const c = layer.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    const [h0, h1, h2] = table.hues;
    coast(c,tableNo);
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = '#050b17'; c.fillRect(363, 218, 26, 482);
    c.fillStyle = '#6f8aa5';
    for (let y = 300; y < 640; y += 60) { c.beginPath(); c.moveTo(376, y); c.lineTo(382, y + 10); c.lineTo(370, y + 10); c.fill(); }
    c.fillStyle = `hsl(${h1},35%,16%)`;
    for (const m of [x => x, mx]) {
      c.beginPath(); c.moveTo(m(74), 505); c.lineTo(m(74), 562); c.lineTo(m(104), 584); c.closePath(); c.fill();
    }
    // Walls: a soft halo and a bright core.
    const walls = [...BASE, ...table.rails.map(p => seg(...p, { r: 3.5 }))];
    for (const [width,color] of [[10,'#03111e'],[7,'#77929b'],[4,'#f4e6c7'],[1.5,'#adc6c8']]) {
      c.strokeStyle = color; c.lineWidth = width;
      outline(c); c.stroke();
      for (const s of walls.slice(30)) line(c, s.x1, s.y1, s.x2, s.y2);
      line(c, 362, 216, 362, 700); line(c, 362, 668, 390, 668);
    }
    c.lineWidth = 1.5; c.strokeStyle = `hsla(${h1},80%,70%,.5)`;
    line(c, 362, 216, 390, 194);
    for (const [x, y, r] of table.posts) {
      c.fillStyle = `hsl(${h2},60%,62%)`; disc(c, x, y, r);
      c.fillStyle = '#fff9'; disc(c, x - r * .3, y - r * .3, r * .3);
    }
    c.fillStyle = '#ffedc2'; c.font = '700 11px system-ui'; c.textAlign = 'center';
    c.fillText(table.name.toUpperCase(), MID, 686);
    c.strokeStyle='#ecd7a1';c.lineWidth=1.4;
    for(const side of [1,-1]){
      c.save();c.translate(MID,0);c.scale(side,1);
      for(let i=0;i<3;i++)line(c,61,679+i*3,101-i*9,679+i*3);
      c.restore();
    }
  }

  // The original cabinet has a hand-printed seascape. Animate its central
  // breaker rather than placing an analyzer over it. The chrome, flippers
  // and hit geometry stay fixed and are painted above the water.
  function drawBreaker() {
    const f=sound;
    if(f.energy<.014 && f.pulse<.015 && !f.detail)return;
    const detail=f.detail?.bands, n=crest.length;
    const body=Math.min(1,f.energy*1.45+f.pulse*.25);
    for(let i=0;i<n;i++){
      const u=i/(n-1), arch=Math.sin(u*Math.PI);
      const bend=Math.sin(u*7.8+swellPhase)*(5+29*f.mid);
      // 2.0.5 maps each measured frequency to one patch of the water. On
      // older builds we use the three broad envelopes only, no synthetic bins.
      const local=detail?Math.sqrt(detail[i])*22:0;
      crest[i]=436+20*u+arch*(bend-10*f.bass-33*f.pulse-local);
    }
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineJoin='round';
    for(let row=2;row>=0;row--){
      const off=8*row,h=3+body*(7-row);
      ctx.beginPath();ctx.moveTo(crestX[0],crest[0]+off);
      for(let i=1;i<n;i++)ctx.lineTo(crestX[i],crest[i]+off);
      for(let i=n-1;i>=0;i--)ctx.lineTo(crestX[i],crest[i]+off+h);
      ctx.closePath();ctx.fillStyle='rgba(9,44,60,'+(body*(.28+.10*row))+')';ctx.fill();
      ctx.beginPath();ctx.moveTo(crestX[0],crest[0]+off);for(let i=1;i<n;i++)ctx.lineTo(crestX[i],crest[i]+off);
      ctx.lineWidth=row?1.2:1.5+f.bass*1.2;
      ctx.strokeStyle='hsla('+table.hues[row?1:2]+',66%,'+(row?64:78)+'%,'+(body*(row ? .39 : .73))+')';ctx.stroke();
    }
    if(f.high>.035){
      ctx.lineWidth=1+f.shimmer;ctx.strokeStyle='rgba(255,247,212,'+Math.min(.67,f.high*.78+f.shimmer*.20)+')';
      ctx.beginPath();
      if(detail) {
        for(let i=21;i<n-1;i++){
          if(detail[i]<.035)continue;
          const lift=3+Math.sqrt(detail[i])*12;
          ctx.moveTo(crestX[i],crest[i]-lift);ctx.lineTo(crestX[i]+3+6*detail[i],crest[i]-lift-1);
        }
      } else {
        // One broad treble glint, not forty guessed frequency magnitudes.
        for(let i=0;i<6;i++){const j=16+i*3;ctx.moveTo(crestX[j],crest[j]-3-9*f.high);ctx.lineTo(crestX[j]+3+7*f.high,crest[j]-5-9*f.high);}
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTable() {
    const [h0, h1, h2] = table.hues;
    drawBreaker();
    ctx.globalCompositeOperation = 'lighter';
    // General lighting along the walls rises with the volume.
    ctx.lineWidth = 7; ctx.strokeStyle = `hsl(${h0},90%,55%)`;
    ctx.globalAlpha = clamp(level * .45 + kick * .3, 0, .7);
    outline(ctx); ctx.stroke();
    ctx.globalAlpha = 1;
    light(ctx, h1, MID, 300, 300 + 120 * bass, 300 + 120 * bass, .08 + .3 * bass);

    // Three arcs of lamps work as a level meter: bass inside, mid, then high outside.
    const values = [bass, mid, high];
    for (let j = 0; j < 3; j++) for (let i = -5; i <= 5; i++) {
      const rad = 152 + j * 22, a = -Math.PI / 2 + i * .105;
      const x = MID + Math.cos(a) * rad, y = 645 + Math.sin(a) * rad;
      const on = clamp(values[j] * 7 - Math.abs(i), 0, 1);
      ctx.fillStyle = `hsl(${table.hues[j]},85%,${22 + on * 48}%)`;
      ctx.globalAlpha = .45 + on * .55;
      disc(ctx, x, y, 3.6 + on * 1.2);
      ctx.globalAlpha = 1;
      if (on > .3) light(ctx, table.hues[j], x, y, 24, 24, on * .6);
    }
    // Top lane lamps.
    for (let i = 0; i < 3; i++) {
      const on = lanes[i] || laneFlash > 0 && Math.sin(laneFlash * 24) > 0;
      ctx.fillStyle = on ? '#ffe9a8' : '#2a3a52';
      disc(ctx, LANES[i], 84, 5);
      if (on) light(ctx, 48, LANES[i], 84, 40, 40, .9);
      light(ctx, h2, LANES[i], 58, 22, 22, high);
    }
    // Outlane savers.
    for (let i = 0; i < 2; i++) {
      const x = i ? mx(28) : 28;
      ctx.strokeStyle = saver[i] ? '#ffd66b' : '#2a3a52'; ctx.lineWidth = 4;
      line(ctx, x - 9, 650, x, 638); line(ctx, x, 638, x + 9, 650);
      if (saver[i]) light(ctx, 48, x, 645, 46, 36, .35 + .4 * kick);
    }
    for (const s of SLINGS) {
      ctx.strokeStyle = `hsl(${h2},90%,${58 + s.hit * 35}%)`; ctx.lineWidth = 4 + s.hit * 3;
      line(ctx, s.x1, s.y1, s.x2, s.y2);
      light(ctx, h2, (s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2, 90, 90, s.hit * .8 + bass * .15);
    }
    for (const k of targets) {
      const hue = table.hues[k.bank + 1];
      ctx.lineWidth = 7; ctx.strokeStyle = k.down ? `hsla(${hue},40%,35%,.35)` : `hsl(${hue},85%,${60 + k.hit * 30 + high * 12}%)`;
      line(ctx, k.x1, k.y1, k.x2, k.y2);
      light(ctx, hue, (k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2, 46, 46, k.hit * .9 + (k.down ? 0 : high * .4));
    }
    // The hole.
    light(ctx, h2, saucer.x, saucer.y, 60 + 30 * high, 60 + 30 * high, .25 + saucer.flash * .7 + (saucer.ball ? .4 : 0));
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#02050d'; disc(ctx, saucer.x, saucer.y, 12);
    ctx.strokeStyle = `hsl(${h2},80%,68%)`; ctx.lineWidth = 2; ring(ctx, saucer.x, saucer.y, 14);
    ctx.save();
    ctx.translate(saucer.x,saucer.y);
    ctx.strokeStyle='#ffe4a1';ctx.lineWidth=1.6;
    for(let j=0;j<12;j++){
      ctx.rotate(Math.PI/6);line(ctx,0,-17,0,j%3===0?-22:-19);
    }
    ctx.rotate(spin.a*.25);
    ctx.beginPath();ctx.arc(0,0,8,0,4.4);ctx.arc(0,0,5,4.4,7.4);
    ctx.strokeStyle='#fca557';ctx.stroke();
    ctx.restore();
    // Spinner: a plate turning about a horizontal axle.
    const [sx, sy, sw] = table.spinner, tall = Math.cos(spin.a) * 9;
    ctx.strokeStyle = '#7f95ad'; ctx.lineWidth = 2; line(ctx, sx - sw / 2 - 4, sy, sx + sw / 2 + 4, sy);
    ctx.fillStyle = `hsl(${Math.sin(spin.a) > 0 ? h1 : h2},75%,${55 + mid * 25}%)`;
    ctx.fillRect(sx - sw / 2, sy - Math.abs(tall) - 1, sw, Math.abs(tall) * 2 + 2);

    ctx.save();
    ctx.translate(sx,sy);ctx.scale(1,Math.max(.05,Math.abs(tall)/9));
    ctx.lineWidth=1.4;ctx.strokeStyle='#f9e9c3';ctx.strokeRect(-sw/2,-9,sw,18);
    ctx.strokeStyle='#082534';ctx.lineWidth=2.5;
    for(let i=-1;i<=1;i++){
      line(ctx,9*i-2,-4,9*i+2,0);line(ctx,9*i+2,0,9*i-2,4);
    }
    ctx.restore();
    // Bumpers glow with their own frequency band.
    for (const k of bumpers) {
      const v = [bass, mid, high][k.band], hue = table.hues[k.band], r = k.r * (1 + k.hit * .12);
      ctx.globalCompositeOperation = 'lighter';
      light(ctx, hue, k.x, k.y, k.r * (3.4 + v * 2), k.r * (3.4 + v * 2), .18 + v * .55 + k.hit * .45);
      ctx.globalCompositeOperation = 'source-over';
      const cap=k.band===0?sound.bass:k.band===1?sound.mid:sound.high;
      enamel(ctx,k.x,k.y,r,hue,cap,k.hit,sound.mid*(k.band%2?-1.15:1.15),sound.shimmer);
      if(flippers.some(f=>f.target===k && called(f)) || balls.some(b=>b.calledTarget===k && b.targetUntil>time)){
        ctx.strokeStyle='#fff5c2';ctx.lineWidth=2.5;ring(ctx,k.x,k.y,r+7);
        for(let j=0;j<4;j++){const a=j*Math.PI/2;line(ctx,k.x+Math.cos(a)*(r+4),k.y+Math.sin(a)*(r+4),k.x+Math.cos(a)*(r+10),k.y+Math.sin(a)*(r+10));}
      }
    }
    if (kick > 0 || sound.pulse > .04) {
      ctx.lineWidth = 2;
      for (const k of bumpers) {
        const active=k.band===motion.band,p=Math.max(kick*(active?1:.47),sound.pulse*(k.band===0?1:.5));
        ctx.strokeStyle = `hsla(${table.hues[k.band]},85%,72%,${p*.72})`;
        ring(ctx,k.x,k.y,k.r+4+(1-p)*(active?55:28));
      }
    }
    // Flippers.
    ctx.lineCap = 'round';
    for (const f of flippers) {
      const ex = f.x + f.s * Math.cos(f.a) * FLEN, ey = f.y + Math.sin(f.a) * FLEN;
      const nx = -(ey - f.y) / FLEN, ny = (ex - f.x) / FLEN;
      ctx.globalCompositeOperation = 'lighter';
      light(ctx, 172, (f.x + ex) / 2, (f.y + ey) / 2, 110, 70, f.hold ? .7 : .2 + bass * .25);
      ctx.globalCompositeOperation = 'source-over';
      const t = Math.atan2(ny, nx);
      ctx.fillStyle = f.hold ? '#e9fffa' : '#91f6e3';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 8, t, t + Math.PI);
      ctx.arc(ex, ey, 4.5, t + Math.PI, t);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='#ffe8ba';ctx.stroke();
      ctx.lineWidth=4;ctx.strokeStyle='#f35332';line(ctx,f.x,f.y,ex,ey);
      steel(ctx,f.x,f.y,4.6);
    }
    // Plunger.
    ctx.fillStyle = '#b9cbdc';
    const push = queue ? clamp(queueT, 0, .6) * 18 : 0;
    ctx.fillRect(368, 660 + push, 16, 5);
    ctx.fillRect(374, 665 + push, 4, 22);

    ctx.globalCompositeOperation = 'lighter';
    for (const b of balls) {
      for (let i = 0; i < b.trail.length; i += 2) {
        const q = (i + 2) / b.trail.length;
        light(ctx, 205, b.trail[i], b.trail[i + 1], R * 3.6 * q, R * 3.6 * q, q * .4);
      }
      const halo=R*(4.5+3.3*sound.bass+4.8*sound.pulse);
      light(ctx, 190, b.x,b.y,halo,halo,.56+.18*sound.energy);
    }
    for (const p of parts) light(ctx, p.hue, p.x, p.y, 4 + p.life * 14, 4 + p.life * 14, p.life * 1.8);
    ctx.globalCompositeOperation = 'source-over';
    for (const b of balls) {
      steel(ctx,b.x,b.y,R,Math.min(1,.77*sound.high+.40*sound.shimmer));
    }
    ctx.textAlign = 'center'; ctx.font = '800 15px system-ui';
    for (const t of texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.fillStyle = '#040a14'; ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
      ctx.fillStyle = `hsl(${t.hue},95%,78%)`; ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }


  function words(text, x, y, size, color, max, weight = 600) {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui`;
    ctx.fillText(text, x, y, max);
  }
  const result = $('points'), info = $('runInfo');
  function drawPanels() {
    const points=fmt(shown), detail=table.name+'   ·   ×'+mult+'   ·   '+reserve+' bi';
    if(result.textContent!==points)result.textContent=points;
    if(info.textContent!==detail)info.textContent=detail;
    if(!panels || panels.w<94)return;
    const {w,left,right,y,h}=panels;
    ctx.save();ctx.textAlign='center';
    const u=Math.min(1.25,w/166,h/380);
    for(const [x,title,num] of [[left,'KỶ LỤC',fmt(Math.max(best,score))],[right,'ĐÚNG NHỊP',fmt(count.beatShots)]]){
      const cx=x+w/2,cy=y+h*.42;
      words(title,cx,cy-28*u,14*u,'#9fbac1',w,700);
      words(num,cx,cy+13*u,34*u,'#fff0ce',w,800);
      for(let j=0;j<3;j++){
        const value=[bass,mid,high][j];
        for(let i=0;i<11;i++){
          ctx.fillStyle=i<value*11?'hsl('+table.hues[j]+',84%,64%)':'#ffffff18';
          ctx.fillRect(cx+(i-5.5)*9*u,cy+(42+12*j)*u,7*u,6*u);
        }
      }
    }
    ctx.restore();
  }

  function render() {
    paintLayer();
    ctx.fillStyle = '#041622'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    light(ctx, table.hues[0], vw * .2, vh * .75, vw * 1.1, vh * .9, .06 + .3 * bass);
    light(ctx, table.hues[1], vw * (.8 + .15 * Math.sin(time * .13)), vh * .28, vw, vh * .8, .06 + .26 * mid);
    ctx.globalCompositeOperation = 'source-over';
    const { x, y, s } = view;
    ctx.drawImage(layer, x, y, W * s, H * s);
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    drawTable();
    const playing = document.body.classList.contains('chill');
    if (playing && overT) {
      const a = overT ? Math.min(1, (3.5 - overT) * 3) : Math.min(1, bannerT);
      ctx.globalAlpha = a; ctx.textAlign = 'center';
      ctx.fillStyle = '#07101fe6'; ctx.fillRect(14, 420, 344, 76);
      words(overT ? 'Hết lượt' : table.name, MID, 452, 26, '#f6f6ef', 320, 800);
      words(overT ? `${fmt(score)} điểm · sắp đổi bàn` : 'Bàn mới', MID, 480, 15, '#91f6e3', 320);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (playing) drawPanels();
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
      if (measured !== [canvas.clientWidth, canvas.clientHeight, Math.round(a.top), Math.round(a.h), Math.round(a.sideTop)].join()) relayout();
    }
    if (dt > 0) step(dt);
    render();
  }
  addEventListener('resize', relayout);
  addEventListener('load', () => {
    relayout();
    loadTable(0);
    newRound();
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.beatGame = {
    step,
    stats: () => ({
      table: table.name, score, best, mult, reserve, seals, jackpots, roundTime: Math.round(roundTime), ...count,
      balls: balls.length, queue, parts: parts.length, texts: texts.length,
      out: balls.some(b => !(b.x >= 0 && b.x <= W && b.y >= 0 && b.y <= H + 3 * R))
    })
  };
})();
