// Gạch Nhịp: brick breaker that plays itself and follows the music.
// Markup lives in app.js next to this file.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#060c18e6 75%)';

  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('strikePads').hidden = false;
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
  const PALETTES = [[172, 188, 204, 220], [14, 30, 44, 330], [140, 175, 255, 285], [195, 210, 165, 48]];
  const PATTERNS = [
    (u, v, c, r) => r < 6,
    (u, v) => Math.abs(u) <= v + .08,
    (u, v) => Math.abs(u) + Math.abs(v * 2 - 1) <= 1.1,
    (u, v, c) => c % 2 === 0,
    (u, v) => { const x = u * 1.15, y = 1.25 - v * 2.3; return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0; },
    (u, v) => { const d = Math.hypot(u, v * 2 - 1); return d <= 1.15 && d >= .5; },
    (u, v, c, r) => (c + r) % 2 === 0,
    (u, v, c, r) => (r + Math.round(Math.sin(c * .9) * 1.4) + 3) % 3 !== 0
  ];
  const ROWS = 9;

  let vw = 0, vh = 0, field = { x: 0, y: 0, w: 320, h: 480 };
  let level = 0, score = 0, cols = 9, bricks = [], left = 0, palette = PALETTES[0];
  let balls = [], paddle = { x: 160, w: 80, aim: 0 }, sparks = [], stars = [];
  let time = 0, levelTime = 0, sinceHit = 0, clearTimer = 0, splitCooldown = 8, loud = 0;
  let energy = 0, bass = 0, mid = 0, high = 0, wave = 9, shield = 0, frameNo = 0;
  const pads = Array.from(document.querySelectorAll('[data-strike]')), hint = $('strikeHint');
  const laneHue = [25, 165, 278], laneNames = ['Trầm','Trung','Cao'];
  let noteBand = -1, noteAt = -Infinity, consumed = true, pending = null;
  let lastTap = -Infinity, lastWin = -Infinity, chain = 0, noteNo = 0, lastWonNote = -2;
  let beams = [], manualHits = 0;

  // ---------- layout ----------
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const top = cinema ? 8 : Math.max(8, head.bottom);
    const bottom = vh - 8;
    const h = Math.max(160, bottom - top);
    const w = Math.min(vw - 14, h * 1.7);
    return { x: (vw - w) / 2, y: top, w, h };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.6, 2), p: rand(0, 7) }));
    }
    const next = area(), sx = next.w / field.w, sy = next.h / field.h;
    for (const b of balls) { b.x *= sx; b.y *= sy; b.vx *= sx; b.vy *= sy; b.trail.length = 0; }
    paddle.x *= sx;
    field = next;
    sparks.length = 0;
  }
  const ballR = () => clamp(Math.min(field.w, field.h) * .016, 5, 11);
  const paddleY = () => field.h - clamp(field.h * .05, 18, 36);
  const baseSpeed = () => field.h * .66;
  function brickRect(b) {
    const cw = (field.w - 8) / cols;
    const bh = Math.min(cw * .5, field.h * .044);
    return { x: 4 + b.c * cw + 2, y: field.h * .09 + b.r * (bh + 4), w: cw - 4, h: bh };
  }

  // ---------- levels ----------
  function build() {
    cols = field.w / field.h > 1.15 ? 13 : 9;
    const shape = PATTERNS[level % PATTERNS.length];
    palette = PALETTES[level % PALETTES.length];
    bricks = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      const u = (c - (cols - 1) / 2) / ((cols - 1) / 2), v = r / (ROWS - 1);
      if (shape(u, v, c, r)) bricks.push({ c, r, hp: level && r % 4 === 0 ? 2 : 1, hit: 0, born: time + (ROWS - r) * .05 + c * .015 });
    }
    left = bricks.length;
    beams = []; pending = null; noteBand = -1; consumed = true; chain = 0; lastWonNote = -2;
    levelTime = sinceHit = 0;
    paddle.w = field.w * .2;
    paddle.x = field.w / 2;
    balls = [];
    serve();
  }
  function serve() {
    const speed = baseSpeed(), a = rand(-.6, .6);
    balls.push({ x: paddle.x, y: paddleY() - ballR() - 2, vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed, trail: [], pierce: false });
  }

  // ---------- music ----------
  // Rendering follows every measured frame. Only the separate scorer is debounced.
  const music = window.FjordMusicMotion.create(), sound = music.frame;
  const motion = window.createBeatMotion(), spectrum = window.createBandResonance();
  const overtones = new Float32Array(13); // Maximum rack width, allocated once.
  let waveStrength = 0;
  function listen(dt) {
    const t=performance.now(), raw=window.fjordOutput?.sample() ?? null;
    music.update(raw,dt,t/1000);
    spectrum.read(dt,raw);
    const hasFFT=spectrum.live;
    if (sound.beat) { wave=0; waveStrength=sound.beatStrength; }
    const bins=sound.detail?.bands;
    for(let c=0;c<cols;c++) {
      if(!bins) { overtones[c]=c*3<cols?sound.bass:c*3<cols*2?sound.mid:sound.high; continue; }
      const lo=Math.floor(c*40/cols),hi=Math.floor((c+1)*40/cols);
      let peak=0,sum=0;for(let i=lo;i<hi;i++){sum+=bins[i];peak=Math.max(peak,bins[i]);}
      const amplitude=.45*peak+.55*sum/(hi-lo);
      overtones[c]=.34*amplitude+.66*Math.sqrt(amplitude);
    }
    [bass,mid,high]=spectrum.levels;
    if (!hasFFT) { consumed=true; noteBand=-1; }
    energy += ((.5*bass+.35*mid+.15*high) - energy) * Math.min(1, dt*1.6);
    motion.update(dt,bass,mid,high,spectrum.hits.some(Boolean));
    if (motion.hit) {
      const active=spectrum.hits.map((hit,i)=>hit ? spectrum.levels[i] : -1);
      const band=active.indexOf(Math.max(...active));
      // Keep the prompt playable after the last brick in one lane is gone.
      const playable = [band,(band+1)%3,(band+2)%3].find(lane => targetIn(lane) || (pending && pending.lane===lane && t-pending.at<=120));
      noteBand = playable ?? -1; noteAt = t; noteNo++; consumed = false;
      if (pending && t-pending.at <= 120 && pending.lane === noteBand) { onTime(pending,t); pending=null; }
      for (const b of balls) {
        b.charge = true;
        spray(b.x, b.y, [22,164,280][motion.band], 5, .7);
      } }
    if (pending && t-pending.at > 120) pending = null;
    for (let i=0;i<pads.length;i++) pads[i].classList.toggle('lit', i===noteBand && t-noteAt<=170 && !consumed);
    if (t-lastTap > 1250 && t-lastWin > 1250) {
      const line = hasFFT && t-noteAt<1550 ? 'Gõ ô sáng đúng phách' : 'Chơi tự do · chọn làn để bắn';
      if (hint.textContent!==line) hint.textContent=line;
    }
    loud = energy > .5 ? loud + dt : 0;
    splitCooldown -= dt;
    if (loud > 1.2 && splitCooldown <= 0 && balls.length === 1 && !clearTimer) split();
  }
  function split() {
    const b = balls[0], v = Math.hypot(b.vx, b.vy);
    for (const a of [-.7, .7]) balls.push({ x: b.x, y: b.y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, trail: [], pierce: false });
    splitCooldown = 16;
  }

  // ---------- simulation ----------
  function spray(x, y, hue, n, force = 1) {
    for (let i = 0; i < n && sparks.length < 160; i++)
      sparks.push({ x, y, vx: rand(-130, 130) * force, vy: rand(-160, 90) * force, life: rand(.3, .8), hue });
  }
  // Where a falling ball will reach the paddle line, counting side-wall bounces.
  function landing(b) {
    const r = ballR(), span = field.w - 2 * r;
    const t = Math.max(0, (paddleY() - r - b.y) / b.vy);
    let p = (b.x + b.vx * t - r) % (2 * span);
    if (p < 0) p += 2 * span;
    return { t, x: r + (p > span ? 2 * span - p : p) };
  }
  function drivePaddle(dt) {
    paddle.w += (field.w * (.19 + .06 * bass) - paddle.w) * Math.min(1, dt * 8);
    let next = null;
    for (const b of balls) if (b.vy > 0) {
      const l = landing(b);
      if (!next || l.t < next.t) next = l;
    }
    const target = next ? next.x - paddle.aim * paddle.w : (balls[0]?.x ?? field.w / 2);
    const diff = target - paddle.x;
    const need = next ? Math.abs(diff) / Math.max(.02, next.t - .04) : 0;
    const max = clamp(Math.max(need * 1.2, field.w * .7), 0, field.w * 4);
    const want = next && next.t < .3 ? diff : diff * Math.min(1, dt * 9);
    paddle.x = clamp(paddle.x + clamp(want, -max * dt, max * dt), paddle.w / 2, field.w - paddle.w / 2);
  }
  // The AI chooses a brick and sends the ball towards it.
  function bounce(b, speed) {
    const alive = bricks.filter(k => k.hp);
    let a = rand(-.8, .8);
    if (alive.length) {
      const k = brickRect(alive[Math.floor(Math.random() * alive.length)]);
      a = Math.atan2(k.x + k.w / 2 - b.x, b.y - k.y - k.h / 2) + rand(-.03, .03);
    }
    a = clamp(a, -1.1, 1.1);
    b.vx = Math.sin(a) * speed; b.vy = -Math.cos(a) * speed;
    b.pierce = sinceHit > 7;
    paddle.aim = rand(-.32, .32);
    spray(b.x, paddleY(), 175, 5, .6);
  }
  function smash(k, rect) {
    k.hp--; k.hit = 1; sinceHit = 0;
    const hue = palette[k.r % palette.length];
    spray(rect.x + rect.w / 2, rect.y + rect.h / 2, hue, k.hp ? 3 : 8 + Math.round(high * 8));
    score += 10;
    if (!k.hp) left--;
  }
  // Lanes fire at the lowest remaining brick nearest the lane's centre.
  function targetIn(lane) {
    const centre=(lane+.5)*cols/3-.5; let target=null;
    for (const k of bricks) if (k.hp && k.born<=time && Math.floor(k.c*3/cols)===lane &&
      (!target || k.r>target.r || (k.r===target.r && Math.abs(k.c-centre)<Math.abs(target.c-centre)))) target=k;
    return target;
  }
  function trace(k, lane, accent) {
    const q=brickRect(k);
    if(beams.length>=8) beams.shift();
    beams.push({u:(q.x+q.w/2)/field.w,v:(q.y+q.h/2)/field.h,lane,accent,born:time});
  }
  function onTime(tap,t) {
    if(consumed || !tap) return;
    consumed=true; manualHits++;
    chain=lastWonNote===noteNo-1 && t-lastWin<1550 ? Math.min(chain+1,4) : 1; lastWonNote=noteNo; lastWin=t;
    const more=bricks.filter(k=>k.hp && k.born<=time && k.c===tap.target.c && k.r<=tap.target.r)
      .sort((a,b)=>b.r-a.r).slice(0,chain+1);
    for(const k of more) smash(k,brickRect(k));
    trace(more[more.length-1] || tap.target,tap.lane,true);
    score+=40*chain;
    hint.textContent='Đúng nhịp · xuyên cột ×'+chain;
  }
  function strike(lane) {
    if (!document.body.classList.contains('chill') || document.hidden || clearTimer || $('sheet')?.open) return;
    const t=performance.now(); if(t-lastTap<145) return;
    const target=targetIn(lane);
    if (!target) { lastTap=t; hint.textContent=laneNames[lane]+' · đã hết gạch'; return; }
    lastTap=t; const tap={at:t,lane,target};
    smash(target,brickRect(target)); trace(target,lane,false);
    if(!consumed && noteBand===lane && t-noteAt<=170) { onTime(tap,t); pending=null; }
    else { pending=tap; hint.textContent=laneNames[lane]+' · phá một viên'; }
  }
  pads.forEach((pad,lane)=>{
    pad.onpointerdown=e=>{if(e.button===0) strike(lane)};
    pad.onclick=e=>{if(e.detail===0) strike(lane)};
  });
  addEventListener('keydown',e=>{
    if(e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea,select,dialog,aside')) return;
    const lane=['KeyA','KeyS','KeyD'].indexOf(e.code); if(lane>=0) strike(lane);
  });
  function collide(b) {
    const r = ballR();
    for (const k of bricks) {
      if (!k.hp || time < k.born) continue;
      const q = brickRect(k);
      const dx = b.x - clamp(b.x, q.x, q.x + q.w), dy = b.y - clamp(b.y, q.y, q.y + q.h);
      if (dx * dx + dy * dy > r * r) continue;
      smash(k, q);
      // One charged collision per ball per accent. Bass cracks armour,
      // mids spread across a row and highs drill into the column.
      if (b.charge && motion.pulse > .12) {
        b.charge = false;
        score += 15;
        if (motion.band === 0 && k.hp) smash(k, q);
        else for (const other of bricks) {
          if (!other.hp || other === k || time < other.born) continue;
          const dx = Math.abs(other.c - k.c), dy = Math.abs(other.r - k.r);
          if (motion.band === 0 ? dx + dy === 1 :
              motion.band === 1 ? !dy && dx === 1 : !dx && dy === 1)
            smash(other, brickRect(other));
        }
        spray(b.x, b.y, [22,164,280][motion.band], 14, 1.5);
      }
      if (b.pierce) continue;
      if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx);
      else b.vy = (Math.sign(dy) || -Math.sign(b.vy)) * Math.abs(b.vy);
      return;
    }
  }
  function moveBall(b, dt) {
    const r = ballR(), speed = baseSpeed() * (.82 + .30 * energy + .16 * motion.pulse) * (.4 + .6 * motion.pace);
    const now = Math.hypot(b.vx, b.vy) || 1;
    b.vx *= speed / now; b.vy *= speed / now;
    // Never let the ball drift sideways for ever.
    if (Math.abs(b.vy) < speed * .35) {
      b.vy = (Math.sign(b.vy) || -1) * speed * .35;
      b.vx = Math.sign(b.vx) * Math.sqrt(speed * speed - b.vy * b.vy);
    }
    const steps = Math.max(1, Math.ceil(speed * dt / (r * .7)));
    for (let i = 0; i < steps; i++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); }
      if (b.x > field.w - r) { b.x = field.w - r; b.vx = -Math.abs(b.vx); }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); }
      const py = paddleY();
      if (b.vy > 0 && b.y + r >= py && b.y - r < py + 10 && Math.abs(b.x - paddle.x) <= paddle.w / 2 + r) {
        b.y = py - r;
        bounce(b, speed);
      }
      collide(b);
    }
    b.trail.push(b.x, b.y);
    if (b.trail.length > 20) b.trail.splice(0, 2);
  }
  function step(dt) {
    time += dt; levelTime += dt; sinceHit += dt; wave += dt * 3.2;
    shield = Math.max(0, shield - dt * 2);
    listen(dt);
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
    sparks = sparks.filter(p => p.life > 0);
    for (const k of bricks) k.hit = Math.max(0, k.hit - dt * 5);

    if (clearTimer) {
      clearTimer -= dt;
      if (clearTimer <= 0) { clearTimer = 0; level++; build(); }
      return;
    }
    drivePaddle(dt);
    for (const b of balls) moveBall(b, dt);
    // Extra balls may drop. The last one is always caught by the shield: there is no game over.
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].y > field.h) {
      if (balls.length > 1) balls.splice(i, 1);
      else { balls[i].y = paddleY() - ballR(); shield = 1; bounce(balls[i], baseSpeed()); }
    }
    // A long level with a few bricks left gets boring: the ball burns through.
    if (sinceHit > 7) for (const b of balls) if (b.vy < 0) b.pierce = true;
    if (!left) { clearTimer = 2.2; balls = []; }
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
  function pill(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // Three taut strings join the paddle to the physical rack. Mids bend the
  // ribbons; bass opens their throat. Neither path is a collision surface.
  function drawStrings(py) {
    const f=sound;
    if (f.energy<.014 && f.pulse<.015) return;
    const w=field.w,h=field.h, top=h*.095;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for (let i=0;i<3;i++) {
      const amount=i===0?f.bass:i===1?f.mid:f.high, side=i===1?-1:1;
      const x0=paddle.x+(i-1)*paddle.w*.29, x1=w*(i+.5)/3;
      const bow=(f.mid*.115+f.bassLift*.04)*w*side;
      const a=x0+(x1-x0)*.3+bow,b=x1-bow*.78;
      const breadth=(1.1+3.5*amount+4*f.pulse)*Math.min(1.35,w/360);
      ctx.beginPath();ctx.moveTo(x0,py);
      ctx.bezierCurveTo(a-breadth,h*.77,b-breadth,h*.50,x1,top);
      ctx.bezierCurveTo(b+breadth,h*.50,a+breadth,h*.77,x0,py);
      ctx.fillStyle='hsla('+laneHue[i]+',78%,56%,'+Math.min(.30,.22*amount+.13*f.pulse)+')'; ctx.fill();
      ctx.beginPath();ctx.moveTo(x0,py);ctx.bezierCurveTo(a,h*.77,b,h*.50,x1,top);
      ctx.lineWidth=1+amount;ctx.strokeStyle='hsla('+laneHue[i]+',90%,72%,'+(.18*f.energy+.3*amount)+')';ctx.stroke();
    }
    ctx.restore();
  }
  function render() {
    ctx.fillStyle = '#060b16'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    light(palette[0], vw * .5, field.y + field.h, vw * 1.6, field.h * (.6 + .7 * bass), .1 + .4 * bass);
    light(palette[3], vw * (.5 + .3 * Math.sin(time * .11)), field.y + field.h * .25, vw * 1.2, field.h * .8, .07 + .22 * mid);
    ctx.fillStyle = '#cfe6ff';
    for (const s of stars) {
      ctx.globalAlpha = clamp(.12 + .2 * Math.sin(time * .8 + s.p) + high * .7 * (s.p > 3.5), .03, .9);
      ctx.fillRect(s.x * vw, s.y * vh, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(field.x, field.y);
    const r=ballR(),py=paddleY();
    drawStrings(py);
    for (const k of bricks) {
      if (!k.hp && !k.hit) continue;
      const grow = clamp((time - k.born) * 4, 0, 1);
      if (!grow) continue;
      const q = brickRect(k), hue = palette[k.r % palette.length];
      // Each kick sends a ring of light from the bottom row to the top.
      const ripple = waveStrength*Math.max(0, 1 - Math.abs(wave - (ROWS-1-k.r) / ROWS) * 5);
      const value=overtones[k.c],lit=42+18*value+ripple*20+k.hit*30;
      const inset = (1 - grow) * q.w / 2;
      ctx.globalAlpha = k.hp ? grow : k.hit;
      ctx.fillStyle = `hsl(${hue},${k.hp ? 72 : 90}%,${clamp(lit, 20, 92)}%)`;
      pill(q.x + inset, q.y - ripple * 2, Math.max(1, q.w - inset * 2), q.h, Math.min(5, q.h / 3, q.w / 3));
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha *= .22;
      ctx.fillRect(q.x + inset + 4, q.y + 2 - ripple * 2, Math.max(0, q.w - inset * 2 - 8), 2);
      // The cut inside the brick is a pair of angled glass facets. A single
      // note lights its column, not the whole rack. On v1 this is three lanes.
      if(k.hp && grow>.90 && value>.015 && q.w>11 && q.h>7) {
        const x0=q.x+inset+3,x1=q.x+q.w-inset-3,y=q.y+q.h-2-ripple*2;
        const height=(q.h-5)*Math.min(.95,value*.96+sound.bassLift*.16);
        const left=k.r%2?height:height*.45, right=k.r%2?height*.45:height;
        ctx.globalAlpha=grow*(.23+.34*value);ctx.fillStyle='#f2ffff';
        ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x0,y-left);ctx.lineTo(x1,y-right);ctx.lineTo(x1,y);ctx.closePath();ctx.fill();
        ctx.globalAlpha=grow*Math.min(.86,.22+.42*value+sound.shimmer*.22);
        ctx.lineWidth=1.15;ctx.strokeStyle='#efffff';ctx.beginPath();ctx.moveTo(x0,y-left);ctx.lineTo(x1,y-right);ctx.stroke();
      }
      if (k.hp > 1) {
        ctx.globalAlpha = .75; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
        pill(q.x + 2.5, q.y + 2.5 - ripple * 2, q.w - 5, q.h - 5, 3); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.globalCompositeOperation = 'lighter';
    beams=beams.filter(f=>time-f.born<.22);
    for(const f of beams){const alpha=1-(time-f.born)/.22;
      ctx.lineWidth=f.accent?4:2; ctx.strokeStyle=`hsla(${laneHue[f.lane]},95%,75%,${alpha*.85})`;
      ctx.beginPath();ctx.moveTo(paddle.x,py);ctx.lineTo(f.u*field.w,f.v*field.h);ctx.stroke();
    }
    for (const b of balls) {
      for (let i = 0; i < b.trail.length; i += 2) {
        const f = (i + 2) / b.trail.length;
        light(b.pierce ? 30 : 190, b.trail[i], b.trail[i + 1], r * 4 * f, r * 4 * f, f * .45);
      }
      const halo=r*(5+4*sound.bass+5*sound.pulse);
      light(b.charge && motion.pulse ? laneHue[motion.band] : b.pierce ? 30 : 190, b.x, b.y, halo,halo,.64+.16*sound.high);
      if(sound.pulse>.035) {
        ctx.lineWidth=1.4+sound.pulse;ctx.strokeStyle='rgba(181,245,255,'+(sound.pulse*.65)+')';
        ctx.beginPath();ctx.arc(b.x,b.y,r*(1.3+2*(1-sound.pulse)),0,Math.PI*2);ctx.stroke();
      }
    }
    for (const p of sparks) light(p.hue, p.x, p.y, 4 + p.life * 12, 4 + p.life * 12, p.life * 1.6);
    light(172, paddle.x, py + 5, paddle.w * 1.7, 46 + 40 * bass, .35 + .45 * bass);
    if (shield) light(48, field.w / 2, field.h, field.w * 1.3, 90, shield);
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = '#eafffb';
    for (const b of balls) { ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#91f6e3';
    pill(paddle.x - paddle.w / 2, py, paddle.w, 10, 5); ctx.fill();

    ctx.textAlign = 'center';
    if (!document.body.classList.contains('cinema') && document.body.classList.contains('chill')) {
      ctx.fillStyle = '#b8cad8'; ctx.font = '600 14px system-ui';
      ctx.fillText(`Màn ${level + 1}  ·  ${score.toLocaleString('vi-VN')}`, field.w / 2, field.h * .055);
    }
    const banner = clearTimer ? Math.min(1, (2.2 - clearTimer) * 2) : Math.max(0, 1 - levelTime / 1.6);
    if (banner > 0 && document.body.classList.contains('chill')) {
      ctx.globalAlpha = banner; ctx.fillStyle = '#f6f6ef'; ctx.font = '700 30px system-ui';
      ctx.fillText(`Màn ${level + (clearTimer ? 2 : 1)}`, field.w / 2, field.h * .66);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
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
    build();
    requestAnimationFrame(loop);
  });
  // For tests: advance without drawing.
  window.gachNhip = {
    step,
    stats: () => ({ level, score, left, manualHits, chain, balls: balls.length, sinceHit, field, out: balls.some(b => !(b.x >= -1 && b.x <= field.w + 1 && b.y >= -1 && b.y <= field.h + 1)) })
  };
})();
