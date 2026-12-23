// Đua Đêm: a self-driving car on a night highway that follows the music.
// The world is in metres; the screen is a pseudo-3D projection of it, so resizing never touches the game state.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#060c18e6 75%)';

  let inRace=false, playerOpen=false, autoShift=false;
  function showMusic(on){
    playerOpen=on;document.body.classList.remove('cinema');document.body.classList.toggle('race-player',on);
    $('deck').hidden=!on;$('raceMusic').setAttribute('aria-expanded',String(on));
    $('raceMusic').textContent=on?'Về đường đua':'Nhạc';cancelTiming();relayout();
  }
  window.startChillMode=()=>{
    if(inRace)return;inRace=true;
    document.body.classList.add('chill');$('welcomeOverlay').hidden=true;
    $('raceShift').hidden=$('raceMusic').hidden=false;showMusic(false);paintPaddle();schedule();
  };
  $('raceMusic').onclick=()=>showMusic(!playerOpen);
  $('hide').addEventListener('click',()=>showMusic(false));
  $('raceAuto').onclick=()=>{
    autoShift=!autoShift;cancelTiming();advice(autoShift?'Hộp số tự bắt các nhịp thật.':'Bạn điều khiển chân số.');paintPaddle();
  };
  $('racePaddle').onclick=()=>tapPaddle();
  canvas.addEventListener('click',()=>{
    if(!inRace)return;
    if(playerOpen)showMusic(false);else document.body.classList.toggle('cinema');
    cancelTiming();relayout();
  });
  document.addEventListener('keydown',e=>{
    if(!inRace||e.repeat||playerOpen||document.querySelector('dialog[open]')||/BUTTON|INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if(e.code==='Space'){e.preventDefault();tapPaddle();}
  });

  // ---------- constants ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TAU = Math.PI * 2;
  const LANE = 3.6, EDGE = 7.2, ZP = 12, FAR = 240, NEAR = 3.5, LEG = 9000;
  const laneX = l => (l - 1.5) * LANE;
  const KINDS = {
    sedan: { w: 2, len: 4.6, h: .85, cab: .62, from: .7, to: 3.1 },
    coupe: { w: 2.05, len: 4.5, h: .72, cab: .48, from: 1, to: 3 },
    van: { w: 2.15, len: 5, h: 1.15, cab: .95, from: .15, to: 3.7 },
    truck: { w: 2.45, len: 10.5, h: 1, cab: 2.4, from: .1, to: 7.6 }
  };
  const PAINTS = [210, 265, 330, 18, 42, 195, 285];
  const SCENES = {
    city: { name: 'Thành phố đêm', sky: ['#050818', '#171443', '#4a1f5e'], ground: ['#171331', '#06070f'], road: '#10131f', accent: 305, length: 3000 },
    coast: { name: 'Đường ven biển', sky: ['#030b1c', '#08304a', '#1b6b78'], ground: ['#0a2b3a', '#04101a'], road: '#0e151f', accent: 182, length: 3000 },
    tunnel: { name: 'Đường hầm', road: '#12121a', accent: 30, length: 1000 },
    mountain: { name: 'Đèo núi', sky: ['#03040f', '#101338', '#2c2a68'], ground: ['#111630', '#05060e'], road: '#10121c', accent: 225, length: 3000 }
  };
  const ROUTE = ['city', 'coast', 'tunnel', 'mountain'];

  // ---------- state ----------
  let vw = 0, vh = 0, field = { x: 0, y: 0, w: 320, h: 480 }, hy = 200, focal = 400, camH = 6, frameNo = 0;
  let time = 0, dist = 0, onDist = 0, segs = [{ type: 'city', start: -100, end: 2600 }], segNo = 0;
  let car = { lane: 1, x: laneX(1), vx: 0, v: 40, braking: 0, spin: 0, crash: 0, safe: 0, think: .8, cool: 0 };
  let traffic = [], sparks = [], works = [], toast = { text: '', t: 0, hue: 170 };
  let bass=0,mid=0,high=0,energy=0,flash=0,wave=999,boost=0,boostTotal=4.5,shake=0;
  const engine=window.FjordMusicMotion.create(), sound=engine.frame, rules=window.createBandResonance();
  const softMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const echoes=Array.from({length:7},()=>({start:-Infinity,power:0}));
  let echoHead=0,visualNow=0,lastFlash=-Infinity;
  let lastDown=-Infinity,previousDown=-Infinity,triggeredAt=-Infinity,lastTap=-Infinity,bufferedAt=-Infinity;
  let beatSpan=.66,windowEnd=-Infinity,gear=1,chain=0,guard=0,freeShiftAt=-Infinity;
  let signalAt=-Infinity,measuredKickAt=-Infinity,shiftLive=false,offerHigh=false,offerMid=false,uiState='';
  let matched=0,early=0;
  let curve = 0, curveAim = 0, curveT = 4, pan = 0, gap = 30, rusher = 8, distract = 0, incident = rand(110, 200), idle = 5, beats = 0, fwCool = 0;
  let bgNow = 'city', bgOld = 'city', fade = 1, sceneShown = 'city';
  const score = { leg: 1, legAt: 0, passed: 0, near: 0, crashes: 0, boosts: 0, changes: 0, legPassed: 0 };

  // ---------- road segments ----------
  function extend() {
    while (segs[segs.length - 1].end < dist + FAR + 100) {
      const last = segs[segs.length - 1];
      const type = ROUTE[++segNo % ROUTE.length];
      segs.push({ type, start: last.end, end: last.end + SCENES[type].length });
    }
    while (segs.length > 1 && segs[0].end < dist - 50) segs.shift();
  }
  const segAt = d => segs.find(s => d < s.end) || segs[segs.length - 1];
  // The sky seen from here: inside a tunnel it is already the one waiting at the exit.
  function outdoor() {
    const i = segs.indexOf(segAt(dist + 20));
    return segs[i].type === 'tunnel' ? segs[i + 1]?.type || 'mountain' : segs[i].type;
  }

  // ---------- music ----------
  const advice=txt=>{if($('raceAdvice').textContent!==txt)$('raceAdvice').textContent=txt;};
  function cancelTiming(){
    lastDown=previousDown=triggeredAt=bufferedAt=windowEnd=signalAt=measuredKickAt=-Infinity;shiftLive=false;
  }
  function paintPaddle(){
    const open=shiftLive&&time<=windowEnd&&triggeredAt!==lastDown&&!car.crash&&boost<=0;
    const state=(open?1:0)|(shiftLive?2:0)|(gear<<2)|(chain<<5)|(boost>0?128:0)|(guard>0?256:0)|(autoShift?512:0)|(car.crash?1024:0);
    if(state===uiState)return;uiState=state;
    $('raceGear').textContent='Số '+gear+(guard>0?' · Khiên':'');
    [...$('raceShift').querySelectorAll('.race-pips i')].forEach((p,i)=>p.classList.toggle('filled',boost>0||i<chain));
    $('racePaddle').classList.toggle('open',open);$('racePaddle').disabled=autoShift||!!car.crash||boost>0;
    $('raceCue').textContent=car.crash?'Đang hồi phục':boost>0?'NITRO ĐANG BẬT':open?'NGAY BÂY GIỜ':shiftLive?'Chờ nhịp trống':'Chế độ tự do';
    $('raceAuto').setAttribute('aria-pressed',String(autoShift));$('raceAuto').textContent=autoShift?'Tự lái: bật':'Tự lái: tắt';
  }
  function completeShift(){
    if(triggeredAt===lastDown||time>windowEnd||car.crash||boost>0)return;
    triggeredAt=lastDown;bufferedAt=-Infinity;matched++;chain++;gear=Math.min(4,gear+1);
    if(chain>=3){
      chain=0;boostTotal=offerMid?5.2:4;boost=boostTotal;score.boosts++;
      if(offerHigh)guard=4.5;
      const text=offerHigh?'NITRO + KHIÊN':offerMid?'NITRO KÉO DÀI':'NITRO';
      say(text,offerHigh?46:185,1.55);advice(offerHigh?'Âm cao: khiên chặn một va chạm.':offerMid?'Âm trung: turbo kéo dài.':'Ba lần sang số đúng nhịp!');
    }else{advice((autoShift?'Tự sang số':'Khớp trống')+' · '+chain+'/3 để mở nitro.');}
    paintPaddle();
  }
  function tapPaddle(){
    if(!inRace||playerOpen||document.hidden||autoShift||car.crash||boost>0||time-lastTap<.16)return;
    lastTap=time;
    if(!shiftLive){
      if(time-freeShiftAt>.60){gear=gear>=4?1:gear+1;freeShiftAt=time;advice('Số '+gear+' · tuyến tự do, không cộng chuỗi nhạc.');paintPaddle();}
      return;
    }
    if(time<=windowEnd&&triggeredAt!==lastDown){completeShift();return;}
    // A tap just before the *next measured kick* is accepted; this never schedules a new beat.
    bufferedAt=time;
    if(triggeredAt!==lastDown)advice('Chờ chân số sáng theo tiếng trống.');
  }
  function readSpectrum(dt,now){
    const raw=window.fjordOutput?.sample()??null; // One consumable kick, shared with both layers.
    engine.update(raw,dt,now);rules.read(dt,raw);
    visualNow=now;bass=sound.bass;mid=sound.mid;high=sound.high;energy=sound.energy;
    flash=sound.pulse;
    if(sound.beat){
      lastFlash=now;beats=sound.sequence%64;
      const wavelet=echoes[echoHead];echoHead=(echoHead+1)%echoes.length;
      wavelet.start=now;wavelet.power=sound.beatStrength;
    }
    wave=(now-lastFlash)*260;
  }
  function listen(dt,now){
    readSpectrum(dt,now);
    fwCool-=dt;guard=Math.max(0,guard-dt);
    if(rules.live)signalAt=time;
    if(rules.hits[0])measuredKickAt=time;
    // A sustained ambient track with no actual kicks remains playable in free gear.
    // Brief rests between genuine kicks do not cancel an offered shift prematurely.
    shiftLive=time-signalAt<.74&&time-measuredKickAt<2.1;
    if(!shiftLive){windowEnd=bufferedAt=-Infinity;chain=0;}
    if(bufferedAt!==-Infinity&&time-bufferedAt>.11){bufferedAt=-Infinity;early++;if(triggeredAt!==lastDown){chain=0;advice('Hụt nhịp. Chờ tiếng trống sau.');}}
    if(sound.beat&&fwCool<=0&&!softMotion.matches&&(energy>.5||beats%6===0)){
      firework();fwCool=energy>.65?.45:1.1;
    }
    if(rules.hits[0]){
      if(inRace&&!playerOpen&&!car.crash&&boost<=0){
        // The actual inter-kick interval sets the judgement window. If an offered window
        // expires without a shift, the three-hit chain breaks; offline play requires no taps.
        if(lastDown!==-Infinity&&triggeredAt!==lastDown&&time>windowEnd)chain=0;
        previousDown=lastDown;lastDown=time;
        const gap=lastDown-previousDown;if(gap>=.32&&gap<1.6)beatSpan+=(gap-beatSpan)*.35;
        windowEnd=time+clamp(.67*beatSpan,.32,.57);
        offerHigh=sound.rawHigh>sound.rawMid*.97&&sound.rawHigh>sound.rawBass*.55;offerMid=!offerHigh&&sound.rawMid>sound.rawBass*.62;
        if(autoShift||(!document.body.classList.contains('cinema')&&time-bufferedAt<=.11))completeShift();
      }
    }
    if(autoShift&&!shiftLive&&!car.crash&&boost<=0&&time-freeShiftAt>2.3){gear=Math.min(4,gear+1);freeShiftAt=time;}
    paintPaddle();
  }
  function say(text, hue, t = 1.6) { toast = { text, hue, t }; }
  function firework() {
    const x = rand(.08, .92), y = rand(.18, .72), hue = pick([172, 200, 285, 325, 45]);
    const n = 18 + Math.round(high * 14);
    for (let i = 0; i < n; i++) {
      // Two shells: an outer ring and a slower inner one.
      const a = i / n * TAU, v = i % 3 ? rand(.85, 1) : rand(.4, .55);
      works.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.8, 1.2), hue });
    }
    if (works.length > 170) works.splice(0, works.length - 170);
  }
  function spark(x, rel, hue, n) {
    for (let i = 0; i < n && sparks.length < 40; i++)
      sparks.push({ x, y: rand(.3, 1), rel, vx: rand(-6, 6), vy: rand(1, 7), vr: rand(-12, 8), life: rand(.3, .8), hue });
  }

  // ---------- traffic ----------
  const occupies = (c, lane) => c.lane === lane || Math.abs(c.x - laneX(lane)) < 2.4;
  function laneClear(lane, from, to, self) {
    return !traffic.some(c => c !== self && occupies(c, lane) && c.rel < to && c.rel + KINDS[c.kind].len > from);
  }
  function add(lane, rel, v, kind) {
    traffic.push({ lane, x: laneX(lane), rel, v, cruise: v, kind, hue: pick(PAINTS), blink: 0, to: lane, near: false, passed: false, hit: false });
  }
  function spawn(dt) {
    gap -= Math.max(0, car.v - 27) * dt;
    if (gap <= 0 && traffic.length < 13) {
      gap = rand(16, 36) * (1.25 - .45 * mid);
      const rel = rand(FAR - 30, FAR);
      const lane = Math.floor(Math.random() * 4);
      // Never build a wall: at most two lanes are taken around any spot.
      const near = traffic.filter(c => Math.abs(c.rel - rel) < 40).length;
      if (near < 2 && laneClear(lane, rel - 25, rel + 25)) {
        const r = Math.random(), kind = r < .14 ? 'truck' : r < .32 ? 'van' : r < .62 ? 'coupe' : 'sedan';
        add(lane, rel, kind === 'truck' ? rand(20, 25) : rand(23, 33), kind);
      }
    }
    // Now and then somebody faster comes from behind.
    rusher -= dt * (1 + high);
    if (rusher <= 0) {
      rusher = rand(14, 26);
      const lanes = [0, 1, 2, 3].filter(l => l !== car.lane && laneClear(l, -40, 15));
      if (lanes.length && traffic.length < 14) add(pick(lanes), -22, car.v + rand(13, 19), 'coupe');
    }
  }
  function moveTraffic(dt) {
    for (const c of traffic) {
      const len = KINDS[c.kind].len;
      // Follow the car in front instead of driving through it.
      let v = c.cruise;
      for (const o of traffic) if (o !== c && occupies(o, c.lane) && o.rel > c.rel && o.rel - c.rel - len < 9) v = Math.min(v, o.v);
      c.v += clamp(v - c.v, -30 * dt, 8 * dt);
      c.rel += (c.v - car.v) * dt;
      if (c.blink > 0) {
        c.blink -= dt;
        if (c.blink <= 0) { c.blink = 0; if (laneClear(c.to, c.rel - 8, c.rel + len + 8, c) && !(c.to === car.lane && c.rel < 30)) c.lane = c.to; else c.to = c.lane; }
      } else if (c.rel > 40 && c.rel < 160 && Math.random() < dt * .05) {
        const to = c.lane + (Math.random() < .5 ? -1 : 1);
        if (to >= 0 && to <= 3 && laneClear(to, c.rel - 14, c.rel + len + 14, c)) { c.to = to; c.blink = .9; }
      }
      c.x += clamp(laneX(c.lane) - c.x, -dt * (c.rude ? 7 : 3.4), dt * (c.rude ? 7 : 3.4));
      if (!c.passed && c.rel + len < 0) { c.passed = true; if (c.v < car.v) { score.passed++; score.legPassed++; } }
    }
    traffic = traffic.filter(c => c.rel > -28 && c.rel < FAR + 20);
  }
  // Rarely somebody cuts in sharply while the driver is a little late: a close shave, sometimes a bump.
  function cutIn(dt) {
    incident -= dt;
    distract = Math.max(0, distract - dt);
    if (incident > 0 || car.crash || car.safe) return;
    const c = traffic.find(c => Math.abs(c.lane - car.lane) === 1 && c.rel > 5 && c.rel < 22);
    if (!c) return;
    c.lane = c.to = car.lane; c.rude = true; c.blink = 0;
    distract = .5;
    incident = rand(120, 220);
  }

  // ---------- the driver ----------
  // Seconds of free road in a lane.
  function room(lane) {
    let t = 6, far = 200;
    for (const c of traffic) {
      if (!occupies(c, lane) && c.to !== lane) continue;
      const g = c.rel - 4.6;
      if (c.rel + KINDS[c.kind].len < 0) continue;
      far = Math.min(far, Math.max(0, g));
      if (car.v > c.v) t = Math.min(t, Math.max(0, g) / (car.v - c.v));
    }
    return t + far * .004;
  }
  function safe(lane) {
    return !traffic.some(c => {
      if (!occupies(c, lane) && c.to !== lane) return false;
      const len = KINDS[c.kind].len, later = c.rel + (c.v - car.v) * .45;
      return Math.min(c.rel, later) < 6.5 && Math.max(c.rel, later) + len > -1;
    });
  }
  function change(lane) {
    car.lane = lane; car.cool = .32; score.changes++;
    car.think = rand(.55, 1.6);
  }
  function think(dt) {
    car.cool -= dt; idle -= dt;
    if (car.cool > 0 || car.crash || distract) return;
    const here = room(car.lane);
    let best = null, top = here + .25;
    for (const d of [-1, 1]) {
      const l = car.lane + d;
      if (l < 0 || l > 3 || !safe(l)) continue;
      let s = room(l);
      const beyond = l + d;
      if (beyond >= 0 && beyond <= 3) s = Math.max(s, room(beyond) * .7);
      if (s > top) { best = l; top = s; }
    }
    if (here < car.think && best !== null) return change(best);
    // Open road: weave on the beat now and then.
    if (idle <= 0 && (flash > .9 || idle < -5) && here > 3) {
      const l = car.lane + (car.lane === 0 ? 1 : car.lane === 3 ? -1 : Math.random() < .5 ? -1 : 1);
      if (safe(l) && room(l) > 3) { change(l); idle = rand(3, 7); }
    }
  }
  function drive(dt) {
    car.safe = Math.max(0, car.safe - dt);
    boost = Math.max(0, boost - dt);
    let want = 29 + gear*6.5 + 12*energy + 4*bass + (boost ? 22 : 0), limit = want;
    for (const c of traffic) if (Math.abs(c.x - car.x) < 2.3 && c.rel > 0 && c.rel < 70)
      limit = Math.min(limit, c.v - 2 + Math.max(0, c.rel - 7) * (c.rude ? 2.6 : 1.7));
    if (distract) limit = want;
    car.braking = limit < car.v - 3 ? .25 : Math.max(0, car.braking - dt);
    if (car.crash) {
      car.crash -= dt;
      car.spin += dt * 9 * Math.max(0, car.crash - .5);
      want = limit = 14;
      if (car.crash <= 0) { car.crash = 0; car.spin = 0; car.safe = 3; }
    }
    const to = Math.min(want, limit);
    car.v += clamp(to - car.v, -(car.crash ? 80 : 60) * dt, (boost ? 34 : 16) * dt);
    car.v = clamp(car.v, 12, 100);
    car.vx += ((laneX(car.lane) - car.x) * 70 - car.vx * 16.5) * dt;
    car.x += car.vx * dt;
  }
  function touches() {
    for (const c of traffic) {
      const k = KINDS[c.kind], dx = Math.abs(c.x - car.x), over = c.rel < 4.4 && c.rel + k.len > .2;
      if (car.crash || car.safe) break;
      if (over && dx < (k.w + 2) / 2 - .25) {
        if(guard>0){guard=0;car.safe=1.7;spark(car.x,3,190,11);say('KHIÊN ĐÃ ĐỠ',188,1);advice('Khiên đã hấp thụ va chạm.');break;}
        chain=0;gear=1;windowEnd=bufferedAt=-Infinity;
        car.crash = 1.8; boost = 0; score.crashes++; shake = 1; c.hit = true;
        spark(car.x + (c.x - car.x) / 2, 3, 35, 30);
        c.cruise = c.v = Math.min(62, car.v + 8);
        say('VA CHẠM · đang hồi phục', 20, 2);
        break;
      }
      // A near miss: squeezing past with less than a metre to spare.
      if (!c.near && c.rel < 13 && c.rel + k.len > 0 && (dx < 3.1 || dx < 3.5 && Math.abs(car.vx) > 3) && car.v - c.v > 8) {
        c.near = true; score.near++;
        spark((car.x + c.x) / 2, 4, 180, 8);
        say('SUÝT!', 45, .9);
      }
    }
  }

  // ---------- simulation ----------
  function step(dt,now=performance.now()/1000) {
    time += dt;
    listen(dt,now);
    extend();
    drive(dt);
    const moved = car.v * dt;
    dist += moved;
    onDist = (onDist + moved + 28 * dt) % 1e6;
    shake = Math.max(0, shake - dt * 2);
    toast.t = Math.max(0, toast.t - dt);
    curveT -= dt;
    if (curveT <= 0) { curveT = rand(6, 12); curveAim = Math.random() < .3 ? 0 : rand(-.00055, .00055); }
    curve += (curveAim - curve) * Math.min(1, dt * .5);
    pan = (pan + curve * moved * 260) % 1e6;
    spawn(dt);
    moveTraffic(dt);
    cutIn(dt);
    think(dt);
    touches();
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.rel += p.vr * dt; p.vy -= 16 * dt; p.life -= dt; }
    sparks = sparks.filter(p => p.life > 0 && p.y > 0);
    for (const p of works) {
      p.x += p.vx * dt * .2; p.y += p.vy * dt * .55; p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + dt * .35; p.life -= dt;
    }
    works = works.filter(p => p.life > 0);

    const bg = outdoor();
    if (bg !== bgNow) { bgOld = bgNow; bgNow = bg; fade = segAt(dist + 20).type === 'tunnel' ? 1 : 0; }
    fade = Math.min(1, fade + dt / 2.5);
    const here = segAt(dist + 30).type;
    if (here !== sceneShown) { sceneShown = here; say(SCENES[here].name, SCENES[here].accent, 2.4); }
    // A leg ends under the arch: celebrate and carry straight on.
    if (dist - score.legAt >= LEG) {
      say(`Hoàn thành chặng ${score.leg} · vượt ${score.legPassed} xe`, 45, 3.5);
      score.legAt += LEG; score.leg = score.leg % 999 + 1; score.legPassed = 0;
      for (let i = 0; i < 6; i++) firework();
    }
  }

  // ---------- pre-rendered art ----------
  const glows = new Map(), skies = new Map(), strips = new Map();
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function glow(hue) {
    let g = glows.get(hue);
    if (g) return g;
    g = make(128, 128);
    const c = g.getContext('2d'), grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `hsla(${hue},95%,75%,.9)`);
    grad.addColorStop(.35, `hsla(${hue},95%,60%,.3)`);
    grad.addColorStop(1, `hsla(${hue},95%,50%,0)`);
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
    glows.set(hue, g);
    return g;
  }
  function light(hue, x, y, w, h, alpha) {
    if (alpha <= .01 || w < 1) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(glow(hue), x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }
  // Sky and ground of one scenery, drawn once per screen size.
  function sky(type) {
    let g = skies.get(type);
    if (g) return g;
    const s = SCENES[type], h = vh + 40;
    g = make(vw, h);
    const c = g.getContext('2d');
    let grad = c.createLinearGradient(0, 0, 0, hy);
    s.sky.forEach((col, i) => grad.addColorStop(i / 2, col));
    c.fillStyle = grad; c.fillRect(0, 0, vw, hy);
    grad = c.createLinearGradient(0, hy, 0, h);
    grad.addColorStop(0, s.ground[0]); grad.addColorStop(.6, s.ground[1]);
    c.fillStyle = grad; c.fillRect(0, hy, vw, h - hy);
    c.fillStyle = '#dbeaff';
    for (let i = 0; i < (type === 'city' ? 50 : 160); i++) {
      c.globalAlpha = .15 + hash(i * 3) * .55;
      const r = hash(i * 5) < .9 ? 1 : 2;
      c.fillRect(hash(i) * vw, hash(i + .5) * hy * .85, r, r);
    }
    c.globalAlpha = 1;
    if (type !== 'city') {
      const mx = vw * (type === 'coast' ? .76 : .2), my = field.y + (hy - field.y) * .4, r = Math.min(30, (hy - field.y) * .16);
      c.drawImage(glow(type === 'coast' ? 190 : 225), mx - r * 4, my - r * 4, r * 8, r * 8);
      c.fillStyle = '#f1f6ff'; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
      c.fillStyle = '#c3d3ea'; for (const [dx, dy, q] of [[-.3, -.2, .22], [.25, .3, .15], [.3, -.35, .1]]) { c.beginPath(); c.arc(mx + dx * r, my + dy * r, q * r, 0, TAU); c.fill(); }
    }
    skies.set(type, g);
    return g;
  }
  // The distant silhouette, tileable so that it can slide with the bends.
  function strip(type) {
    let g = strips.get(type);
    if (g) return g;
    const w = Math.max(vw, 900), h = Math.max(50, (hy - field.y) * .62);
    g = make(w, h);
    const c = g.getContext('2d');
    if (type === 'city') {
      for (let layer = 0; layer < 2; layer++) {
        let x = 0, i = layer * 100;
        while (x < w) {
          const bw = Math.min(w - x, 24 + hash(++i) * 46), bh = h * (layer ? .16 + hash(i * 7) * .45 : .35 + hash(i * 7) * .62);
          c.fillStyle = layer ? '#0b0d22' : '#1c1a47';
          c.fillRect(x, h - bh, bw - 2, bh);
          for (let yy = h - bh + 5; yy < h - 6; yy += 8) for (let xx = x + 4; xx < x + bw - 7; xx += 7) if (hash(xx * 3.1 + yy * 7.7) > (layer ? .72 : .84)) {
            c.fillStyle = hash(xx + yy) > .5 ? '#ffd9a0' : hash(xx - yy) > .5 ? '#8fe9ff' : '#ff9ad5';
            c.globalAlpha = layer ? .8 : .45;
            c.fillRect(xx, yy, 3, 3);
            c.globalAlpha = 1;
          }
          x += bw;
        }
      }
    } else {
      // Ridges built from whole waves repeat without a seam.
      const ridge = (base, amp, waves, seed, color, edge) => {
        const at = x => h - h * (base + amp * (.55 * Math.abs(Math.sin(Math.PI * waves * x / w + seed)) + .3 * Math.abs(Math.sin(Math.PI * waves * 2.7 * x / w + seed * 3)) + .08 * Math.sin(TAU * waves * 7 * x / w)));
        c.beginPath(); c.moveTo(0, h);
        for (let x = 0; x <= w; x += 4) c.lineTo(x, at(x));
        c.lineTo(w, at(w)); c.lineTo(w, h); c.closePath();
        c.fillStyle = color; c.fill();
        c.beginPath();
        for (let x = 0; x <= w; x += 4) c[x ? 'lineTo' : 'moveTo'](x, at(x));
        c.strokeStyle = edge; c.lineWidth = 1.4; c.stroke();
      };
      if (type === 'mountain') {
        ridge(.22, .75, 4, 1.3, '#1b1f4d', '#6f7be0aa');
        ridge(.06, .5, 7, .4, '#0c0f2a', '#4a56b8aa');
      } else {
        ridge(0, .24, 3, 2.2, '#0b2c3f', '#3fb9c8aa');
        const x = w * .3;
        c.drawImage(glow(48), x - 24, h * .52 - 24, 48, 48);
        c.fillStyle = '#c3dbe4'; c.beginPath(); c.moveTo(x - 7, h); c.lineTo(x - 3, h * .57); c.lineTo(x + 3, h * .57); c.lineTo(x + 7, h); c.fill();
        c.fillStyle = '#e4566c'; c.fillRect(x - 5, h * .73, 10, h * .08);
        c.fillStyle = '#ffe9a8'; c.fillRect(x - 4, h * .5, 8, h * .07);
        c.fillStyle = '#e4566c'; c.beginPath(); c.moveTo(x - 6, h * .5); c.lineTo(x, h * .43); c.lineTo(x + 6, h * .5); c.fill();
        for (let i = 0; i < 40; i++) { c.fillStyle = hash(i) > .5 ? '#ffd9a0' : '#8fe9ff'; c.fillRect(w * (.55 + .35 * hash(i * 2)), h - 3 - hash(i * 9) * h * .08, 2, 2); }
      }
    }
    strips.set(type, g);
    return g;
  }

  // ---------- layout ----------
  function area() {
    const top=document.body.classList.contains('cinema')?0:Math.min(59,vh*.13);
    const bottom=vh-8;
    return { x: 0, y: top, w: vw, h: Math.max(160, bottom - top) };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      skies.clear(); strips.clear();
    }
    const next = area();
    if (Math.abs(next.h - field.h) > 1 || Math.abs(next.y - field.y) > 1) { skies.clear(); strips.clear(); }
    field = next;
    hy = Math.round(field.y + field.h * .36);
    // Tall screens look from higher up so that the road fills the width; wide ones sit lower.
    camH = clamp(7.2 * field.h / field.w * 1.02, 4.4, 8);
    focal = .5 * field.h * ZP / camH;
  }

  // ---------- projection ----------
  let camX = 0, zoom = 1, shx = 0, shy = 0;
  const bend = z => z > ZP ? curve * (z - ZP) * (z - ZP) : 0;
  const PX = (x, z) => vw / 2 + shx + focal * zoom * (x + bend(z) - camX) / z;
  const PY = (y, z) => hy + shy + focal * zoom * (camH - y) / z;
  function poly(color, pts) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < pts.length; i += 3) {
      const X = PX(pts[i], pts[i + 2]), Y = PY(pts[i + 1], pts[i + 2]);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.closePath(); ctx.fill();
  }
  function lamp(hue, x, y, z, size, alpha) {
    const s = focal * size / z;
    light(hue, PX(x, z), PY(y, z), s, s, alpha);
  }
  const Zs = Array.from({ length: 34 }, (_, i) => NEAR * Math.pow(FAR / NEAR, i / 33));
  // A strip lying on the road between two sideways offsets.
  function ribbon(color, x1, x2, zs = Zs) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < zs.length; i++) ctx[i ? 'lineTo' : 'moveTo'](PX(x1, zs[i]), PY(0, zs[i]));
    for (let i = zs.length - 1; i >= 0; i--) ctx.lineTo(PX(x2, zs[i]), PY(0, zs[i]));
    ctx.closePath(); ctx.fill();
  }
  // Calls fn for every multiple of `every` metres that is in view, far to near.
  function along(every, odo, fn, far = FAR) {
    const first = Math.ceil((odo - ZP + NEAR) / every);
    for (let k = Math.floor((odo - ZP + far) / every); k >= first; k--) fn(k * every - odo + ZP, k, k * every);
  }

  // ---------- drawing the world ----------
  function background() {
    const paint = (type, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(sky(type), 0, shy * .3, vw, vh + 40);
      const g = strip(type), off = -((pan % g.width) + g.width) % g.width, y = hy + shy - g.height + 1;
      // Live lights behind the silhouette.
      ctx.globalCompositeOperation = 'lighter';
      if (type === 'city') {
        for (let i = 0; i < 11; i++) {
          const v = [bass, mid, high][i % 3], x = (i + .5) / 11 * vw, top = g.height * (.35 + .95 * v);
          light([305, 190, 265][i % 3], x, hy - top * .5, vw / 16 + 16, top * 1.3, alpha * (.2 + .6 * v));
          ctx.fillStyle = `hsl(${[305, 190, 265][i % 3]},90%,70%)`;
          ctx.globalAlpha = alpha * (.25 + .6 * v);
          for (let s = 0; s < top; s += 9) ctx.fillRect(x - 4, hy - s - 6, 8, 4);
        }
      } else if (type === 'mountain') {
        for (let i = 0; i < 4; i++) light([165, 265, 190, 300][i], vw * (.12 + .26 * i + .06 * Math.sin(time * .4 + i)), field.y + (hy - field.y) * (.45 + .1 * Math.sin(time * .7 + i * 2)),
          vw * .42, (hy - field.y) * (.5 + .9 * (i % 2 ? mid : bass)), alpha * (.12 + .55 * (i % 2 ? mid : bass)));
      } else light(190, vw * .76, hy - 8, vw * .7, 60 + 90 * bass, alpha * (.25 + .4 * bass));
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha;
      ctx.drawImage(g, off, y); ctx.drawImage(g, off + g.width, y);
      if (type === 'coast') {
        ctx.fillStyle = '#7fe6ef';
        for (let i = 0; i < 26; i++) {
          const d = i / 26, yy = hy + shy + 3 + d * d * field.h * .4;
          const w = (6 + 40 * d) * (.4 + hash(i + Math.floor(time * 5 + i)) + mid);
          ctx.globalAlpha = alpha * (.1 + .35 * mid + .15 * flash) * (1 - d * .5);
          ctx.fillRect(vw * .76 - w / 2 + Math.sin(time * 2 + i) * 14 * d, yy, w, 1.6);
        }
      }
      ctx.globalAlpha = 1;
    };
    if (fade < 1) paint(bgOld, 1);
    paint(bgNow, fade);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#e8f3ff';
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = clamp(high * (.5 + .5 * Math.sin(time * 9 + i * 2)), 0, 1);
      ctx.fillRect(hash(i * 17) * vw, hash(i * 29) * (hy - 40), 2, 2);
    }
    const skyH = hy - field.y;
    for (const p of works) {
      const x = p.x * vw, y = field.y + p.y * skyH, a = Math.min(1, p.life);
      light(p.hue, x, y, 12 + a * 18, 12 + a * 18, a);
      ctx.globalAlpha = a; ctx.fillStyle = `hsl(${p.hue},95%,80%)`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < works.length; i += 24) light(works[i].hue, works[i].x * vw, field.y + works[i].y * skyH, 260, 260, Math.max(0, works[i].life - .6) * .6);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function road() {
    const type = segAt(dist + 30).type, s = SCENES[type];
    if (type === 'coast') {
      ribbon('#0b3f55', 13.5, 420);
      ribbon(`rgba(160,240,245,${.3 + .5 * bass})`, 13.2, 13.9);
      along(7, dist, (z, k) => {
        if (z < NEAR) return;
        const x = 16 + hash(k) * 34 + Math.sin(time * 1.7 + k) * 1.5;
        ctx.globalAlpha = clamp(1 - z / FAR, 0, 1) * (.18 + .6 * mid);
        poly('#8fe8ee', [x, 0, z, x + 3 + 5 * hash(k + .3), 0, z, x + 3 + 5 * hash(k + .3), 0, z + .7, x, 0, z + .7]);
      });
      ctx.globalAlpha = 1;
    }
    ribbon('#1a1c2b', -8.6, 8.6);
    ribbon(s.road, -EDGE - .2, EDGE + .2);
    // Median and the opposite carriageway.
    ribbon('#0b0d17', -19.5, -10.2);
    ribbon(`hsla(${s.accent},80%,62%,${.35 + .65 * bass})`, -EDGE - .32, -EDGE);
    ribbon(`hsla(${s.accent},80%,62%,${.35 + .65 * bass})`, EDGE, EDGE + .32);
    ctx.fillStyle = '#cfe0f5';
    along(13, dist, z => {
      const a = Math.max(NEAR, z), b = z + 5.5;
      if (b <= NEAR) return;
      ctx.globalAlpha = clamp(1.3 - z / FAR, .15, .85);
      for (const x of [-LANE, 0, LANE]) poly('#cfe0f5', [x - .09, 0, a, x + .09, 0, a, x + .09, 0, b, x - .09, 0, b]);
    }, FAR - 8);
    // Moving bands on the asphalt make the speed readable.
    along(26, dist, z => {
      ctx.globalAlpha = .035 + .03 * flash;
      poly('#9fc4ff', [-EDGE, 0, z, EDGE, 0, z, EDGE, 0, z + 6, -EDGE, 0, z + 6]);
    }, 150);
    ctx.globalAlpha = 1;
    // Headlights of the driver's car.
    ctx.globalCompositeOperation = 'lighter';
    if (!car.crash) for (const [d, a] of [[11, .3], [22, .18]]) {
      const z = ZP + 4 + d;
      light(195, PX(car.x, z), PY(0, z), focal * 7 / z, focal * camH * 15 / (z * z), a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Instead of a dashboard EQ, the acoustic field is built into the road itself.
  // Each actual kick starts an outbound marker; later kicks don't erase earlier ones.
  // When supplied by the bridge, exact FFT40 bins map to independent roadside blades.
  const railPalette=['#5eeacb','#9da8ff','#ffcc95'],binEdges=[0,11,26,40],coarse=[0,0,0];
  function acousticRoad(){
    if(!sound.valid)return;
    const quiet=softMotion.matches;
    for(const r of echoes){
      const age=(visualNow-r.start)/.81;
      if(age<0||age>=1)continue;
      const z=quiet?ZP+9:ZP+2+188*age,alpha=r.power*(1-age);
      ctx.strokeStyle='#a2f4df';ctx.globalAlpha=alpha*(quiet?.28:.78);
      ctx.lineWidth=Math.min(6,1+focal*.18/z);
      const ax=PX(-EDGE,z),bx=PX(EDGE,z),yy=PY(.05,z),cx=PX(0,z+1);
      ctx.beginPath();ctx.moveTo(ax,yy);ctx.lineTo(cx,PY(.05,z+1.3));ctx.lineTo(bx,yy);ctx.stroke();
    }
    const detail=sound.detail?.bands;
    coarse[0]=bass;coarse[1]=mid;coarse[2]=high;
    const values=detail||coarse,len=values.length;
    // Group both sides into three paths, not forty glow textures.
    for(let k=0;k<3;k++){
      const first=detail?binEdges[k]:k,end=detail?binEdges[k+1]:k+1;
      ctx.strokeStyle=railPalette[k];ctx.globalAlpha=.34+Math.min(.46,sound.energy*.35+sound.shimmer*.24);
      ctx.lineWidth=quiet?1.2:1.55;ctx.beginPath();
      for(let i=first;i<end;i++){
        const a=values[i];if(a<.008)continue;
        const f=len===3?(i+.5)/3:i/39, z=ZP+4+120*f*f;
        const height=.035+a*(quiet?1.05:2.95),span=.12+(quiet?.16:.48)*mid;
        for(let side=-1;side<=1;side+=2){
          const x=side*(EDGE+.52),base=PY(.04,z),tipY=PY(height,z);
          ctx.moveTo(PX(x,z),base);ctx.lineTo(PX(x+side*span,z),tipY);
          if(k===2&&sound.shimmer>.055){ctx.lineTo(PX(x+side*(span+.18),z),tipY);}
        }
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  // Box turned by yaw around its middle; only the faces towards the camera are drawn.
  function box(cx, cz, halfW, halfL, y0, y1, yaw, colors, topW = 1, topL = 1, shiftL = 0) {
    const co = Math.cos(yaw), si = Math.sin(yaw);
    const pt = (sx, sl, y, top) => {
      const lx = sx * halfW * (top ? topW : 1), lz = sl * halfL * (top ? topL : 1) + (top ? shiftL : 0);
      const z = Math.max(1.6, cz - lx * si + lz * co);
      return [cx + lx * co + lz * si, y, z];
    };
    const faces = [[[-1, -1], [1, -1], 0, -1, colors[0]], [[1, -1], [1, 1], 1, 0, colors[1]], [[1, 1], [-1, 1], 0, 1, colors[0]], [[-1, 1], [-1, -1], -1, 0, colors[1]]];
    for (const [a, b, nx, nz, color] of faces) {
      const wx = nx * co + nz * si, wz = -nx * si + nz * co;
      const fx = cx + wx * halfW + bend(cz) - camX, fz = cz + wz * halfL;
      if (wx * -fx + wz * -fz <= 0) continue;
      poly(color, [...pt(a[0], a[1], y0), ...pt(b[0], b[1], y0), ...pt(b[0], b[1], y1, 1), ...pt(a[0], a[1], y1, 1)]);
    }
    poly(colors[2], [...pt(-1, -1, y1, 1), ...pt(1, -1, y1, 1), ...pt(1, 1, y1, 1), ...pt(-1, 1, y1, 1)]);
    return pt;
  }
  function vehicle(c, mine) {
    const k = KINDS[mine ? 'coupe' : c.kind];
    const rel = mine ? 0 : c.rel, x = mine ? car.x : c.x, z = ZP + rel;
    if (z + k.len < NEAR + 1) return;
    const cz = z + k.len / 2, halfL = k.len / 2, hw = k.w / 2;
    const yaw = mine ? car.spin + clamp(car.vx * .028, -.3, .3) : clamp((laneX(c.lane) - c.x) * .05, -.14, .14);
    // Far cars fade in; one about to pass the camera turns see-through so that it never hides the road.
    const fog = mine ? 1 : clamp((FAR - rel) / 50, 0, 1) * clamp((z - 2) / 8, .35, 1);
    if (!fog) return;
    ctx.globalCompositeOperation = 'lighter';
    if(mine)light(172,PX(x,cz),PY(0,cz),focal*(5.6+2*bass+(softMotion.matches?1:3.8)*sound.pulse)/cz,
      focal*(3+sound.bassLift*3)/cz,.44+.38*bass+.18*sound.pulse);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = mine && car.safe && Math.sin(time * 22) > 0 ? .45 : fog;
    poly('#02030888', [x - hw - .25, 0, Math.max(2, z - .3), x + hw + .25, 0, Math.max(2, z - .3), x + hw + .25, 0, z + k.len + .3, x - hw - .25, 0, z + k.len + .3]);
    const hue = mine ? 170 : c.hue;
    const paint = mine ? ['#2fb8a2', '#1d7d72', '#8ff5e0'] : [`hsl(${hue},38%,27%)`, `hsl(${hue},40%,18%)`, `hsl(${hue},42%,40%)`];
    const cabFrom = -halfL + k.from, cabTo = -halfL + k.to;
    // Wheels.
    for (const side of [-1, 1]) for (const l of [-halfL * .62, halfL * .62]) {
      const wx = x + side * hw * .92 * Math.cos(yaw) + l * Math.sin(yaw), wz = cz - side * hw * .92 * Math.sin(yaw) + l * Math.cos(yaw);
      if (wz > 3) box(wx, wz, .2, .48, 0, .55, yaw, ['#05060a', '#090b12', '#11131c']);
    }
    const body = box(x, cz, hw, halfL, .28, .28 + k.h, yaw, paint, .93, .98);
    const cabZ = (cabFrom + cabTo) / 2, cabHalf = (cabTo - cabFrom) / 2;
    const cargo = !mine && c.kind === 'truck';
    const roof = box(x + cabZ * Math.sin(yaw), cz + cabZ * Math.cos(yaw), hw * (cargo ? 1 : .86), cabHalf, .28 + k.h, .28 + k.h + k.cab, yaw,
      cargo ? [`hsl(${hue},22%,32%)`, `hsl(${hue},24%,22%)`, `hsl(${hue},20%,42%)`] : ['#0a1426', '#0d1a2e', paint[2]], cargo ? 1 : .8, cargo ? 1 : .62, cargo ? 0 : -.1);
    if (cargo) {
      const q = roof(-.8, -1, .28 + k.h + .3), r = roof(.8, -1, .28 + k.h + .3);
      poly(`hsla(${hue},90%,65%,${.4 + .6 * mid})`, [q[0], q[1], q[2] - .02, r[0], r[1], r[2] - .02, r[0], r[1] + .16, r[2] - .02, q[0], q[1] + .16, q[2] - .02]);
    }
    if (mine) {
      // Racing stripes on the bonnet and roof.
      for (const s of [-.22, .22]) {
        const a = body(s - .09, .3, .28 + k.h, 1), b = body(s + .09, .3, .28 + k.h, 1), d = body(s + .09, 1, .28 + k.h, 1), e = body(s - .09, 1, .28 + k.h, 1);
        poly('#f2fffb', [...a, ...b, ...d, ...e]);
      }
    }
    // Lamps, only when the back of the car is in view.
    if (Math.cos(yaw) > .2 && z > NEAR) {
      const y = .28 + k.h * .68, braking = mine ? car.braking > 0 : c.v < c.cruise - 2;
      const bar = (from, to, color) => {
        const a = body(from, -1, y - .11), b = body(to, -1, y - .11);
        poly(color, [a[0], a[1], a[2] - .03, b[0], b[1], b[2] - .03, b[0], b[1] + .2, b[2] - .03, a[0], a[1] + .2, a[2] - .03]);
      };
      const low = .28 + k.h * .3;
      const a = body(-1, -1, .28), b = body(1, -1, .28), d = body(1, -1, low), e = body(-1, -1, low);
      poly('#070a12', [a[0], a[1], a[2] - .02, b[0], b[1], b[2] - .02, d[0], d[1], d[2] - .02, e[0], e[1], e[2] - .02]);
      bar(-.9, -.45, '#ff3b56'); bar(.45, .9, '#ff3b56');
      if (mine) bar(-.45, .45, '#c92d4a');
      ctx.globalCompositeOperation = 'lighter';
      for (const s of [-.68, .68]) {
        const p = body(s, -1, y);
        lamp(350, p[0], p[1], p[2], braking ? 3 : 1.7 + .5 * bass, (braking ? 1 : .7) * ctx.globalAlpha);
      }
      if (!mine && c.blink && Math.sin(time * 18) > 0) {
        const p = body(c.to > c.lane ? 1 : -1, -1, y);
        lamp(40, p[0], p[1], p[2], 2.6, 1);
      }
      if (mine && !car.crash) for (const s of [-.45, .45]) {
        const p = body(s, -1, .42);
        const size = boost ? 2.4 + rand(0, .8) : .7 + energy * .7;
        lamp(boost ? 205 : 28, p[0], p[1], p[2] - .3, size, boost ? 1 : .5);
        if (boost) lamp(265, p[0], .3, Math.max(2, p[2] - 1.6), size * 1.3, .7);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (mine) {
        const y1 = .28 + k.h + .3;
        for (const s of [-.62, .62]) { const p = body(s, -1, y1); poly('#0d3b38', [p[0] - .07, .28 + k.h, p[2] + .25, p[0] + .07, .28 + k.h, p[2] + .25, p[0] + .07, y1, p[2] + .2, p[0] - .07, y1, p[2] + .2]); }
        const a = body(-1.04, -1, y1), b = body(1.04, -1, y1);
        poly(boost ? '#8fdcff' : '#4fe0c6', [a[0], y1, a[2], b[0], y1, b[2], b[0], y1, b[2] + .5, a[0], y1, a[2] + .5]);
      }
    }
    ctx.globalAlpha = 1;
  }
  function streetLamp(z, k, type) {
    if (z < NEAR + .5) return;
    const hue = SCENES[type].accent, hit = Math.max(0, 1 - Math.abs(wave - (z - ZP)) / 30);
    const a = clamp((FAR - z) / 60, 0, 1);
    for (const side of [-1, 1]) {
      const x = side * 9, head = side * 7.9;
      ctx.globalAlpha = a;
      poly('#3a4264', [x - .11, 0, z, x + .11, 0, z, x + .11, 5.6, z, x - .11, 5.6, z]);
      poly('#3a4264', [x, 5.45, z, head, 5.45, z, head, 5.65, z, x, 5.65, z]);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      const power = .35 + .65 * bass + hit;
      lamp(hit > .3 ? 185 : hue, head, 5.4, z, 2.4 + 3.2 * bass + 3 * hit, a * power);
      // Pool of light on the road.
      light(hue, PX(side * 5.8, z), PY(0, z), focal * 7 / z, focal * camH * 5 / (z * z), a * (.12 + .38 * bass + .3 * hit));
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  function prop(z, k, type, side) {
    if (z < NEAR + 1) return;
    const h = hash(k * 3 + side), x = side * (11.5 + h * 5) - (side < 0 ? 10 : 0), a = clamp((FAR - z) / 70, 0, 1);
    ctx.globalAlpha = a;
    if (type === 'city') {
      const tall = 4 + hash(k * 5 + side) * 10, w = 2 + h * 2, hue = [305, 190, 265, 30][Math.floor(hash(k + side * 9) * 4)];
      const X = x + side * w;
      box(X, z + 4, w, 3.5, 0, tall, 0, ['#181a3a', '#0f1129', '#262955']);
      const lit = .25 + .75 * [bass, mid, high][(k & 1023) % 3];
      ctx.globalAlpha = a * clamp(lit, 0, 1);
      for (let y = 1.2; y < tall - .5; y += 1.8) poly(`hsl(${hue},90%,66%)`, [X - w * .8, y, z + .45, X + w * .8, y, z + .45, X + w * .8, y + .35, z + .45, X - w * .8, y + .35, z + .45]);
      ctx.globalCompositeOperation = 'lighter';
      lamp(hue, X, tall + .3, z + 1, 3 + 4 * lit, a * lit);
    } else if (type === 'coast') {
      if (side > 0 && h < .45) { ctx.globalAlpha = 1; return; }
      const X = side > 0 ? 10.6 + h : x, top = 5 + h * 3;
      poly('#0b1c24', [X - .2, 0, z, X + .2, 0, z, X + .45, top, z, X + .15, top, z]);
      for (const [dx, dy] of [[-2.6, -.7], [-2, .9], [-.3, 1.5], [1.8, 1], [2.7, -.6]])
        poly('#0f3a3c', [X + .3, top, z, X + .3 + dx * .55, top + dy * .55 + .6, z, X + .3 + dx, top + dy, z, X + .3 + dx * .5, top + dy * .4 - .1, z]);
      ctx.globalCompositeOperation = 'lighter';
      lamp(182, X, .3, z, 1.8 + 2 * mid, a * (.3 + .7 * mid));
    } else {
      const top = 4 + h * 5, w = 1.3 + h;
      poly('#242b52', [x - .2, 0, z, x + .2, 0, z, x + .2, 1.2, z, x - .2, 1.2, z]);
      for (let i = 0; i < 3; i++) {
        const y = .8 + top * i * .26, r = w * (1.25 - i * .3);
        poly(['#0f1a33', '#13213f', '#182a4d'][i], [x - r, y, z, x + r, y, z, x, y + top * .48, z]);
      }
      if (hash(k * 11 + side) > .75) { ctx.globalCompositeOperation = 'lighter'; lamp(150, x - side * 2.5, 1 + h * 2, z, 1.2, a * (.3 + high)); }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  // Guard rail posts and reflectors close to the lanes: the main sense of speed.
  function post(z, k) {
    if (z < NEAR + .3) return;
    const a = clamp(1.2 - z / 140, 0, 1);
    for (const x of [-9.7, 8.7]) {
      ctx.globalAlpha = a;
      poly('#525d85', [x - .1, 0, z, x + .1, 0, z, x + .1, .9, z, x - .1, .9, z]);
      poly('#2d3452', [x, .65, z, x, .65, z + 6, x, .9, z + 6, x, .9, z]);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      lamp(k % 2 ? 40 : 185, x, .95, z, .9 + bass, a);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // Headlights streaming past on the other side.
  function oncoming(z, k) {
    if (z < NEAR + 2 || hash(k * 1.7) > .55 || segAt(dist + z - ZP).type === 'tunnel') return;
    const x = hash(k) < .5 ? -12.6 : -16.6, a = clamp((FAR - z) / 60, 0, 1);
    ctx.globalAlpha = a;
    box(x, z + 2, 1, 2.3, .2, 1.3, 0, ['#161a2c', '#10131f', '#242a44'], .85, .8);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    for (const s of [-.7, .7]) lamp(48, x + s, .8, z, 2.6, a);
    // Light trail: it shows how fast the two directions close.
    const z2 = z + 4 + car.v * .14;
    ctx.strokeStyle = `rgba(255,225,160,${.28 * a})`; ctx.lineWidth = Math.min(5, focal * .14 / z);
    ctx.beginPath();
    for (const s of [-.7, .7]) { ctx.moveTo(PX(x + s, z), PY(.8, z)); ctx.lineTo(PX(x + s, z2), PY(.8, z2)); }
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  const WALL = 9.4;
  function tunnelSlice(z1, z2, k) {
    const top = camH + 2.6, a = Math.max(2.2, z1), shade = k & 1;
    poly(shade ? '#17131f' : '#1b1624', [-WALL, 0, a, -WALL, top, a, -WALL, top, z2, -WALL, 0, z2]);
    poly(shade ? '#17131f' : '#1b1624', [WALL, 0, a, WALL, top, a, WALL, top, z2, WALL, 0, z2]);
    poly(shade ? '#0d0b14' : '#100d18', [-WALL, top, a, WALL, top, a, WALL, top, z2, -WALL, top, z2]);
    // Wall strips run along the tunnel; rings pulse and change colour with the beat.
    const hue = [30, 320, 190, 265][(Math.floor(k / 6) + beats) & 3];
    for (const s of [-WALL + .05, WALL - .05])
      poly(`hsla(${hue},90%,60%,${.25 + .75 * bass})`, [s, 1.6, a, s, 1.95, a, s, 1.95, z2, s, 1.6, z2]);
    if (z1 < NEAR) return;
    const hit = Math.max(0, 1 - Math.abs(wave - (z1 - ZP)) / 28);
    ctx.globalCompositeOperation = 'lighter';
    if (!(k & 1)) {
      ctx.strokeStyle = `hsla(${hue},95%,68%,${clamp(.18 + .5 * bass + hit, 0, 1)})`;
      ctx.lineWidth = clamp(focal * (.12 + .25 * hit) / z1, .6, 14);
      ctx.beginPath();
      ctx.moveTo(PX(-WALL, z1), PY(0, z1)); ctx.lineTo(PX(-WALL, z1), PY(top, z1));
      ctx.lineTo(PX(WALL, z1), PY(top, z1)); ctx.lineTo(PX(WALL, z1), PY(0, z1));
      ctx.stroke();
    }
    for (const x of [-4, 4]) lamp(hue, x, top - .2, z1, 2.2 + 2.5 * bass, .8);
    ctx.globalCompositeOperation = 'source-over';
  }
  // The mouth of the tunnel, seen from outside.
  function portal(z) {
    const top = camH + 2.6, roof = camH + 9;
    for (const s of [-1, 1]) poly('#151527', [s * WALL, 0, z, s * 70, 0, z, s * 45, roof * .7, z, s * (WALL + 9), roof, z, s * WALL, roof, z]);
    poly('#151527', [-WALL, top, z, WALL, top, z, WALL, roof, z, -WALL, roof, z]);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `hsla(30,95%,65%,${.6 + .4 * flash})`;
    ctx.lineWidth = clamp(focal * .25 / z, 1, 14);
    ctx.beginPath();
    ctx.moveTo(PX(-WALL, z), PY(0, z)); ctx.lineTo(PX(-WALL, z), PY(top, z));
    ctx.lineTo(PX(WALL, z), PY(top, z)); ctx.lineTo(PX(WALL, z), PY(0, z));
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  function arch(z) {
    const y = camH + .8;
    for (const x of [-9, 9]) poly('#4a557e', [x - .3, 0, z, x + .3, 0, z, x + .3, y + 2, z, x - .3, y + 2, z]);
    poly('#101a30', [-9, y, z, 9, y, z, 9, y + 2.2, z, -9, y + 2.2, z]);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= 12; i++) lamp((i + beats) % 2 ? 45 : 172, -9 + i * 1.5, y, z, 2 + 2 * flash, .9);
    ctx.globalCompositeOperation = 'source-over';
    const size = focal * 1.3 / z;
    if (size > 5) {
      ctx.fillStyle = '#ffe7ad'; ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(Math.min(60, size))}px system-ui`;
      ctx.fillText(`CHẶNG ${score.leg + 1}`, PX(0, z), PY(y + .6, z));
    }
  }
  function world() {
    const items = [];
    const put = (z, draw) => items.push({ z, draw });
    along(36, dist, (z, k, d) => {
      const type = segAt(d).type;
      if (type !== 'tunnel') put(z, () => streetLamp(z, k, type));
    });
    along(19, dist, (z, k, d) => {
      const type = segAt(d).type;
      if (type !== 'tunnel') for (const side of [-1, 1]) put(z + (side > 0 ? 7 : 0), () => prop(z + (side > 0 ? 7 : 0), k, type, side));
    });
    along(9, dist, (z, k, d) => { if (segAt(d).type !== 'tunnel') put(z, () => post(z, k)); }, 130);
    along(43, onDist, (z, k) => put(z, () => oncoming(z, k)));
    // Tunnel slices are keyed by their far end so that cars inside are drawn over them.
    const first = Math.floor((dist - ZP) / 11), lastK = Math.floor((dist - ZP + FAR) / 11);
    for (let k = first; k <= lastK; k++) {
      if (segAt(k * 11 + .1).type !== 'tunnel') continue;
      const z1 = k * 11 - dist + ZP, z2 = z1 + 11;
      if (z2 > 2.4) put(z2 - .01, () => tunnelSlice(z1, z2, k));
    }
    for (const s of segs) if (s.type === 'tunnel') {
      const z = s.start - dist + ZP;
      if (z > NEAR && z < FAR) put(z, () => portal(z));
    }
    const finish = score.legAt + LEG - dist + ZP;
    if (finish > NEAR && finish < FAR) put(finish, () => arch(finish));
    for (const c of traffic) put(ZP + c.rel, () => vehicle(c));
    put(ZP, () => vehicle(null, true));
    items.sort((a, b) => b.z - a.z);
    for (const i of items) i.draw();
  }
  function effects() {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      const z = ZP + p.rel;
      if (z > NEAR) lamp(p.hue, p.x, p.y, z, .5 + p.life, p.life * 2);
    }
    const rush = clamp((car.v - 52) / 35, 0, 1);
    if (rush > .02 || boost) {
      const cx = PX(0, 120), cy = hy + 10, R = Math.hypot(vw, vh);
      ctx.strokeStyle = boost ? '#a9e6ff' : '#cfd8ff';
      for (let i = 0; i < 36; i++) {
        const side = i % 2 ? 1 : -1, ang = (hash(i) - .5) * 1.7 + (side > 0 ? 0 : Math.PI);
        const p = (time * (.9 + hash(i + 7)) * (1 + rush) + hash(i * 3)) % 1;
        const r1 = R * (.16 + p * p * .7), r2 = r1 + R * .09 * p * (1 + (boost ? 1 : 0));
        ctx.globalAlpha = p * (.12 + .25 * rush + (boost ? .25 : 0));
        ctx.lineWidth = 1 + p * 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (boost) for (const x of [0, vw]) light(200, x, field.y + field.h * .65, vw * .5, field.h * 1.1, .25 + .2 * flash);
    if (car.crash) light(8, vw / 2, field.y + field.h * .85, vw * 1.5, field.h * .9, car.crash * .25);
    ctx.globalCompositeOperation = 'source-over';
  }
  function hud() {
    if (!document.body.classList.contains('chill')) return;
    const top = field.y + 8;
    if (!document.body.classList.contains('cinema')) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f4fbff'; ctx.font = '800 34px system-ui';
      const speed = String(Math.round(car.v * 3.6));
      ctx.fillText(speed, 18, top + 30);
      const w = ctx.measureText(speed).width;
      ctx.fillStyle = '#9fb4cc'; ctx.font = '600 13px system-ui';
      ctx.fillText('km/h', 24 + w, top + 30);
      ctx.fillStyle = '#ffffff24'; ctx.fillRect(18, top + 40, 120, 4);
      ctx.fillStyle = boost ? '#8fdcff' : '#91f6e3';
      ctx.fillRect(18, top + 40, 120 * (boost ? boost / boostTotal : clamp(energy, 0, 1)), 4);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dbe9f7'; ctx.font = '700 15px system-ui';
      ctx.fillText(`Chặng ${score.leg}  ·  ${((dist - score.legAt) / 1000).toFixed(1).replace('.', ',')} km`, vw - 18, top + 17);
      ctx.fillStyle = '#9fb4cc'; ctx.font = '600 13px system-ui';
      ctx.fillText(`Vượt ${score.passed}  ·  Suýt ${score.near}`, vw - 18, top + 37);
    }
    if (toast.t > 0) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, toast.t * 3);
      ctx.font = `800 ${toast.text.length > 14 ? 21 : 28}px system-ui`;
      const y = top + Math.min(96, (hy - top) * .5);
      ctx.fillStyle = '#04081499'; ctx.fillText(toast.text, vw / 2 + 2, y + 2);
      ctx.fillStyle = `hsl(${toast.hue},92%,76%)`; ctx.fillText(toast.text, vw / 2, y);
      ctx.globalAlpha = 1;
    }
  }
  function render() {
    camX = car.x * .62;
    zoom = 1 - (boost ? Math.min(.09, boost * .1, (boostTotal - boost) * .2) : 0) + .008 * flash * bass;
    shx = shake ? rand(-9, 9) * shake : 0;
    shy = shake ? rand(-7, 7) * shake : Math.sin(time * 31) * clamp(car.v - 55, 0, 40) * .02;
    background();
    road();
    acousticRoad();
    world();
    effects();
    hud();
  }

  // ---------- loop ----------
  let last=0,queued=0,ready=false;
  function schedule(){if(inRace&&ready&&!queued&&!document.hidden)queued=requestAnimationFrame(loop);}
  function loop(now){
    queued=0;if(document.hidden||!inRace)return;
    const dt=last?Math.max(0,Math.min(.065,(now-last)/1000)):1/60;last=now;
    if(++frameNo%20===0){
      const a=area();if(vw!==canvas.clientWidth||vh!==canvas.clientHeight||Math.abs(a.h-field.h)>2||Math.abs(a.y-field.y)>2)relayout();
    }
    // While the shared music panel is open, keep the race simulation frozen but
    // still show the measured light field; transport never changes hands.
    if(playerOpen)readSpectrum(dt,now/1000);else step(dt,now/1000);
    render();
    schedule();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(queued);queued=0;last=0;cancelTiming();for(const r of echoes)r.start=-Infinity;lastFlash=-Infinity;chain=0;}else schedule();
  });
  addEventListener('resize',relayout);
  addEventListener('load',()=>{
    ready=true;relayout();extend();
    for(const [lane,rel,kind] of [[0,30,'sedan'],[2,48,'van'],[3,85,'coupe'],[1,120,'truck']])add(lane,rel,27,kind);
    schedule();
  });
  // For tests: advance without drawing.
  window.beatGame = {
    step,
    stats: () => ({
      leg: score.leg, km: +(dist / 1000).toFixed(1), speed: Math.round(car.v * 3.6), passed: score.passed, near: score.near,
      crashes: score.crashes, boosts: score.boosts, changes: score.changes, scene: segAt(dist).type,
      cars:traffic.length,sparks:sparks.length,works:works.length,segs:segs.length,gear,chain,matched,early,guard,hasSpectrum:shiftLive
    })
  };
})();
