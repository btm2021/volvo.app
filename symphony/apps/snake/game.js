// Rắn Neon: a snake that steers itself to light orbs and follows the music.
// Markup lives in app.js next to this file.
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');

  $('welcomeOverlay').style.background = 'linear-gradient(transparent 25%,#060c18e6 75%)';

  window.startChillMode = () => {
    document.body.classList.add('chill');
    $('deck').hidden = false;
    $('welcomeOverlay').style.display = 'none';
    refit = true;score = combo = 0;armedUntil = -1;usedHit = -1;
    $('snakeAccent').hidden = false;
    relayout();build();
  };
  let pointer=null, ignoreClick=false;
  canvas.addEventListener('pointerdown',e=>{pointer=[e.clientX,e.clientY];ignoreClick=false});
  canvas.addEventListener('pointercancel',()=>{pointer=null});
  canvas.addEventListener('pointerup',e=>{
    if(!pointer||!document.body.classList.contains('chill'))return;
    const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];pointer=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;
    manualTurn(Math.abs(dx)>Math.abs(dy)?(dx<0?0:1):(dy<0?2:3));ignoreClick=true;
  });
  canvas.addEventListener('click',e=>{
    if(ignoreClick){ignoreClick=false;return}
    if(!document.body.classList.contains('chill'))return;
    if(!document.body.classList.contains('cinema')){
      const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const nearest=orbs.map(o=>[o,Math.hypot(cx(o.c)-x,cy(o.c)-y)])
        .sort((a,b)=>a[1]-b[1])[0];
      if(nearest&&nearest[1]<Math.max(23,Math.min(board.cw,board.ch)*.82)){
        marked = nearest[0];markUntil=time+8;
        blurb='Đã chọn nốt';blurbUntil=time+.9;return;
      }
    }
    document.body.classList.toggle('cinema');relayout();
  });
  const keys={ArrowLeft:0,ArrowRight:1,ArrowUp:2,ArrowDown:3};
  addEventListener('keydown',e=>{
    if(!document.body.classList.contains('chill')||document.querySelector('dialog[open]')||
       e.target.closest?.('input,textarea,button,a,select')||e.repeat)return;
    if(keys[e.key]!=null){e.preventDefault();manualTurn(keys[e.key])}
    else if(e.code==='Space'){e.preventDefault();catchBeat()}
  });
  $('snakeAccent').onclick=catchBeat;
  // ---------- state ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // head hue, tail hue, two orb hues, wall hue
  const PALETTES = [
    { head: 165, tail: 215, orbs: [48, 320], wall: 222 },
    { head: 318, tail: 255, orbs: [175, 55], wall: 275 },
    { head: 42, tail: 345, orbs: [185, 140], wall: 14 },
    { head: 95, tail: 180, orbs: [290, 35], wall: 165 },
    { head: 198, tail: 278, orbs: [38, 150], wall: 208 }
  ];
  const ORB_MAX = 5, LEVEL_CAP = 300, END_TIME = 2.6, FILL = .48;

  let vw = 0, vh = 0, view = { x: 0, y: 0, w: 320, h: 480 }, board = { x: 0, y: 0, w: 320, h: 480, cw: 24, ch: 24 };
  let W = 0, H = 0, cells = 0, wall, nb, freeAt, dist, prev, queue, orbAt;
  let snake = [], grow = 0, lastTail = 0, orbs = [], free = 0;
  let level = 0, eaten = 0, total = 0, best = 0, clears = 0, deaths = 0, moves = 0, hunger = 0;
  let sparks = [], rings = [], tiles = [], waves = [], stars = [];
  let time = 0, levelTime = 0, acc = 0, ending = 0, endText = '', spawnWait = 0, refit = false;
  let energy = 0, bass = 0, mid = 0, high = 0, kick = 0, frameNo = 0;
  const noteHues=[42,167,316],noteNames=['Trầm','Trung','Cao'];
  let score=0,combo=0,hitNumber=0,usedHit=-1,armedUntil=-1,armedBeat=-1;
  let marked=null,markUntil=0,steer=-1,steerUntil=0,blurb='',blurbUntil=0,hasFFT=false;
  let dominant=-1,rawLast=[0,0,0],voiceCool=[0,0,0],noteCursor=0;
  const layer = document.createElement('canvas');
  const palette = () => PALETTES[level % PALETTES.length];

  // ---------- layout ----------
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const top = cinema ? 8 : Math.max(8, head.bottom) + 26; // 26px: status line
    const bottom = vh - 8;
    return { x: 8, y: top, w: Math.max(100, vw - 16), h: Math.max(160, bottom - top) };
  }
  function place() {
    let cw = view.w / W, ch = view.h / H;
    cw = Math.min(cw, ch * 1.25); ch = Math.min(ch, cw * 1.25);
    board = { cw, ch, w: cw * W, h: ch * H, x: view.x + (view.w - cw * W) / 2, y: view.y + (view.h - ch * H) / 2 };
  }
  function gridFor(a) {
    const size = clamp(Math.sqrt(a.w * a.h / 400), 20, 56);
    return { w: clamp(Math.round(a.w / size), 10, 40), h: clamp(Math.round(a.h / size), 10, 40) };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.6, 2), p: rand(0, 7) }));
    }
    view = area();
    if (!W) return;
    // Turning the screen mirrors the grid across its diagonal: every neighbour stays a neighbour.
    if (Math.min(view.w / H, view.h / W) > Math.min(view.w / W, view.h / H) * 1.25) transpose();
    place();
    sparks.length = rings.length = 0;
    paintLayer();
  }

  // ---------- grid ----------
  function allocate(w, h) {
    W = w; H = h; cells = w * h;
    wall = new Uint8Array(cells); orbAt = new Uint8Array(cells); nb = new Int32Array(cells * 4);
    freeAt = new Int32Array(cells); dist = new Int32Array(cells); prev = new Int32Array(cells); queue = new Int32Array(cells);
  }
  function link() {
    free = 0;
    for (let i = 0; i < cells; i++) {
      const x = i % W, y = (i / W) | 0;
      const n = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
      for (let k = 0; k < 4; k++) nb[i * 4 + k] = !wall[i] && n[k] >= 0 && !wall[n[k]] ? n[k] : -1;
      if (!wall[i]) free++;
    }
  }
  function transpose() {
    const ow = W, oh = H, old = wall;
    const turn = i => (i % ow) * oh + ((i / ow) | 0);
    allocate(oh, ow);
    for (let i = 0; i < old.length; i++) wall[turn(i)] = old[i];
    snake = snake.map(turn);
    lastTail = turn(lastTail);
    for (const o of orbs) { o.c = turn(o.c); orbAt[o.c] = 1; }
    tiles.length = 0;
    link();
  }

  // ---------- levels ----------
  const LAYOUTS = [
    // four pillars
    (x, y) => [.25, .75].some(u => Math.abs(x - u * (W - 1)) <= 1 && [.25, .75].some(v => Math.abs(y - v * (H - 1)) <= 1)),
    // two long bars along the longer side
    (x, y) => {
      const [a, b, A, B] = W >= H ? [x, y, W, H] : [y, x, H, W];
      return (b === Math.round(B * .3) || b === B - 1 - Math.round(B * .3)) && a > A * .2 && a < A * .8;
    },
    // open cross
    (x, y) => {
      const dx = Math.abs(x - (W - 1) / 2), dy = Math.abs(y - (H - 1) / 2);
      return (dx < 1 && dy > 2 && dy < H * .34) || (dy < 1 && dx > 2 && dx < W * .34);
    },
    // lattice of dots
    (x, y) => x % 4 === 2 && y % 4 === 2,
    // four corner brackets
    (x, y) => {
      const u = Math.min(x, W - 1 - x), v = Math.min(y, H - 1 - y);
      return (u === 2 && v >= 2 && v < 6) || (v === 2 && u >= 2 && u < 6);
    },
    // diamond open at its four tips
    (x, y) => {
      const dx = Math.abs(x - (W - 1) / 2), dy = Math.abs(y - (H - 1) / 2), d = dx / (W * .34) + dy / (H * .36);
      return d > .86 && d <= 1.06 && dx > 1.5 && dy > 1.5;
    },
    // staggered slats
    (x, y) => x % 5 === 2 && (y + (((x / 5) | 0) % 2) * 3) % 7 < 3 && y > 0 && y < H - 1
  ];
  function walls() {
    const shape = LAYOUTS[level % LAYOUTS.length];
    for (let i = 0; i < cells; i++) wall[i] = shape(i % W, (i / W) | 0) ? 1 : 0;
    // No dead ends: every open cell needs two open neighbours.
    for (let changed = true; changed;) {
      changed = false;
      link();
      for (let i = 0; i < cells; i++) {
        if (wall[i]) continue;
        let n = 0;
        for (let k = 0; k < 4; k++) if (nb[i * 4 + k] >= 0) n++;
        if (n >= 2) continue;
        const x = i % W, y = (i / W) | 0;
        for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]])
          if (a >= 0 && a < W && b >= 0 && b < H && wall[b * W + a]) { wall[b * W + a] = 0; changed = true; }
      }
    }
    freeAt.fill(0);
    const start = wall.indexOf(0);
    if (flood(start) < free) { wall.fill(0); link(); }
  }
  function startSnake() {
    const rows = Array.from({ length: H }, (_, y) => y).sort((a, b) => Math.abs(a - H / 2) - Math.abs(b - H / 2));
    for (const y of rows) for (let x = 1; x + 5 < W; x++) {
      const i = y * W + x;
      if ([0, 1, 2, 3, 4].every(k => !wall[i + k])) return [i + 3, i + 2, i + 1, i];
    }
    wall.fill(0); link();
    return [3, 2, 1, 0];
  }
  function build() {
    view = area();
    const g = gridFor(view);
    allocate(g.w, g.h);
    walls();
    place();
    snake = startSnake();
    lastTail = snake[snake.length - 1];
    target = -1; remaining = due = 0;marked=null;steer=-1;armedUntil=-1;
    grow = 0; orbs = []; eaten = 0; hunger = 0; acc = 0; levelTime = 0; ending = 0; spawnWait = 0;
    sparks = []; rings = []; tiles = []; waves = [];
    for (let i = 0; i < 3; i++) spawn();
    paintLayer();
  }
  function finish(text, dead) {
    ending = END_TIME; endText = text;
    if (dead) deaths++; else clears++;
  }

  // ---------- orbs ----------
  function spawn(band=-1, nearby=false) {
    // When the board is full the next musical attack retunes one existing note.
    if (orbs.length >= ORB_MAX) {
      if(band>=0){
        const o=orbs[(noteCursor++)%orbs.length];
        o.band=band;o.hue=noteHues[band];o.size=band===0?1.12:1;o.lit=time+.65;
      }
      return;
    }
    const taken = new Set(snake);
    const ok = i => !wall[i] && !orbAt[i] && !taken.has(i);
    let c = -1;
    if(nearby && snake.length){
      const hx=snake[0]%W,hy=snake[0]/W|0;
      for(let n=0;n<9;n++){
        const x=hx+Math.round(rand(-4,4)),y=hy+Math.round(rand(-4,4));
        if(x>=0&&x<W&&y>=0&&y<H&&Math.abs(x-hx)+Math.abs(y-hy)>=2&&ok(y*W+x)){c=y*W+x;break}
      }
    }
    for (let t = 0; t < 30 && c < 0; t++) {
      const i = Math.floor(Math.random() * cells);
      if (ok(i)) c = i;
    }
    for (let i = 0, from = Math.floor(Math.random() * cells); i < cells && c < 0; i++)
      if (ok((from + i) % cells)) c = (from + i) % cells;
    if (c < 0) return;
    orbs.push({c,born:time,band,lit:band<0?-1:time+.65,hue:band<0?palette().orbs[0]:noteHues[band],size:band===0?1.12:1});
    orbAt[c] = 1;
    if (rings.length < 12) rings.push({ c, t: 0, hue: orbs[orbs.length - 1].hue });
    spawnWait = .4;
  }

  // ---------- AI ----------
  // freeAt[cell] = number of moves after which the body has left that cell.
  function block(body, g) {
    freeAt.fill(0);
    for (let i = 0; i < body.length; i++) freeAt[body[i]] = body.length - i + g;
  }
  // Breadth-first search that may cross body cells which will be free on arrival.
  function flood(start) {
    dist.fill(-1);
    dist[start] = 0; queue[0] = start;
    let n = 1;
    for (let q = 0; q < n; q++) {
      const u = queue[q], d = dist[u] + 1;
      for (let k = 0; k < 4; k++) {
        const v = nb[u * 4 + k];
        if (v < 0 || dist[v] >= 0 || freeAt[v] > d) continue;
        dist[v] = d; prev[v] = u; queue[n++] = v;
      }
    }
    return n;
  }
  function follow(path) {
    const body = snake.slice();
    let g = grow;
    for (const c of path) {
      body.unshift(c);
      if (g > 0) g--; else body.pop();
      if (orbAt[c]) g++;
    }
    return { body, g };
  }
  function manualTurn(k){
    if(ending)return;steer=k;steerUntil=time+1.15;marked=null;due=0;
  }
  function choose() {
    const head = snake[0];
    block(snake, grow);
    if(steer>=0 && time<steerUntil){
      const c=nb[head*4+steer];
      if(c>=0 && freeAt[c]<=1){target=-1;due=remaining=0;return c}
      steer=-1; // assist takes over rather than steering the player into a wall
    }
    if(marked&&time>markUntil)marked=null;
    flood(head);
    const paths = orbs.filter(o => dist[o.c] > 0).sort((a,b) => (marked===b)-(marked===a) || (dist[a.c]-(hasFFT&&a.band===dominant?3:0))-(dist[b.c]-(hasFFT&&b.band===dominant?3:0))).map(o => {
      const path = [];
      for (let c = o.c; c !== head; c = prev[c]) path.push(c);
      return path.reverse();
    });
    // Take a meal only if the tail can still be reached afterwards.
    if (hunger < cells * 2 || Math.random() < .5) for (const path of paths) {
      const v = follow(path);
      block(v.body, v.g);
      flood(v.body[0]);
      if (dist[v.body[v.body.length - 1]] > 0) {
        const meal = path.findIndex(c => orbAt[c]);
        if (target !== path[meal] || remaining !== meal + 2) due = 0;
        target = path[meal];
        remaining = meal + 1;
        return path[0];
      }
    }
    // Otherwise stall: stay connected to the tail and take the long way round.
    block(snake, grow);
    const options = [];
    for (let k = 0; k < 4; k++) {
      const c = nb[head * 4 + k];
      if (c >= 0 && freeAt[c] <= 1) options.push(c);
    }
    let pick = -1, top = -Infinity;
    for (const c of options) {
      const v = follow([c]);
      block(v.body, v.g);
      const room = flood(c), d = dist[v.body[v.body.length - 1]];
      let hug = 0;
      for (let k = 0; k < 4; k++) { const u = nb[c * 4 + k]; if (u < 0 || freeAt[u] > 1) hug++; }
      // A long hunger means the snake is circling: shake it up.
      const noise = hunger > cells ? rand(0, 400) : rand(0, 1);
      const score = (d > 0 ? 1e6 + d * 10 : room * 10) + hug * 4 + noise;
      if (score > top) { top = score; pick = c; }
    }
    target = -1; remaining = due = 0;
    return pick;
  }

  // ---------- music ----------
  // Estimate tempo from observed attacks, independently of sustained loudness.
  const gaps = [];
  let lastHit = -Infinity, period = 0, speed = 4, ripplePhase = 0;
  let target = -1, remaining = 0, due = 0;
  function attack(now) {
    const gap = now - lastHit;
    if (gap < .25) return false;
    lastHit = now;
    due = 0;
    if (gap > 1.35) {
      gaps.length = 0;
      period = 0;
    } else {
      gaps.push(gap);
      if (gaps.length > 5) gaps.shift();
      const sorted = gaps.slice().sort((a,b) => a-b);
      const median = sorted[sorted.length >> 1];
      const steady = gaps.filter(g => Math.abs(g - median) < .18 * median);
      period = steady.length >= 2 ? steady.reduce((a,b) => a+b, 0) / steady.length : 0;
    }
    return true;
  }
  function drive(dt) {
    const now = performance.now() / 1000;
    const locked = hasFFT && period && now - lastHit < period * 2.2;
    // Deep sustained notes add weight, not a false high tempo.
    const depth = Math.max(0, bass - high);
    const pace = locked ? 4.6 / period : 3.6 + 4 * energy + 3 * high;
    let desired = clamp(pace * (1 - .24 * depth) + 2.8 * kick + .9 * high, 3, 18);
    if (locked && remaining && target >= 0) {
      const distance = remaining - acc;
      if (!due) {
        const arrival = now + distance / desired;
        due = lastHit + Math.max(1, Math.round((arrival - lastHit) / period)) * period;
      }
      if (due > now) {
        const aligned = distance / (due - now);
        desired = clamp(aligned, desired * .74, desired * 1.26);
      }
    } else due = 0;
    speed += (clamp(desired, 3, 19) - speed) * (1 - Math.exp(-dt * (kick > .6 ? 20 : 7)));
    ripplePhase += dt * (speed + 6 * high);
    return dt * speed;
  }
  function catchBeat(){
    if(!document.body.classList.contains('chill')||ending)return;
    const now=performance.now()/1000;
    if(hasFFT && now-lastHit<=.265 && hitNumber!==usedHit){
      usedHit=hitNumber;armedBeat=hitNumber;armedUntil=time+2.6;
      blurb='Đã giữ phách · săn nốt!';blurbUntil=time+1.1;
      rings.push({c:snake[0],t:0,hue:42,radius:2.8});
    }else{blurb=hasFFT?'Chạm khi nghe tiếng trống':'Chơi tự do · chưa có phổ âm';blurbUntil=time+1}
  }
  function listen(dt) {
    // This returns measured bands or null; rhythm.sample() may be a BPM-only browser clock.
    const s = window.fjordOutput?.sample(),valid=s&&[s.bass,s.mid,s.high].every(Number.isFinite);
    const raw=valid?[s.bass,s.mid,s.high].map(v=>clamp(v,0,1)):[0,0,0];
    hasFFT=!!valid && raw.some(v=>v>.012);
    const ease=(v,n)=>v+(n-v)*(1-Math.exp(-dt*(n>v?17:7)));
    bass=ease(bass,raw[0]);mid=ease(mid,raw[1]);high=ease(high,raw[2]);
    energy=ease(energy,.48*bass+.33*mid+.19*high);
    const bands=[bass,mid*1.08,high*1.17];const loud=bands.indexOf(Math.max(...bands));
    if(!hasFFT)dominant=-1;
    else if(dominant<0||bands[loud]>bands[dominant]+.045)dominant=loud;
    kick=Math.max(0,kick-dt*3.5);
    const now=performance.now()/1000;
    for(let i=0;i<3;i++)voiceCool[i]=Math.max(0,voiceCool[i]-dt);
    if(hasFFT&&(s.beat||(raw[0]>.17&&raw[0]-rawLast[0]>.09))&&attack(now)){
      kick=1;hitNumber++;
      if(waves.length<6)waves.push(0);
      if(!ending)spawn(0,true);
    }
    // Vocal/synth lifts and high attacks have their own notes and cannot flood the grid.
    for(let i=1;i<3;i++)if(hasFFT&&!ending&&!voiceCool[i]&&raw[i]>.16&&raw[i]-rawLast[i]>.07){
      voiceCool[i]=i===1?.65:.48;spawn(i,true);
    }
    rawLast=raw;
    if(!hasFFT||hitNumber-armedBeat>4)armedUntil=-1;
    const button=$('snakeAccent'),held=time<armedUntil, ready=hasFFT && now-lastHit<=.265 && usedHit!==hitNumber;
    const label=held?'♪ Đã giữ':ready?'♪ Ngay nhịp':'♪ Bắt nhịp';
    if(button.textContent!==label)button.textContent=label;
    if(button.dataset.ready!==String(ready))button.dataset.ready=String(ready);
    if(button.dataset.held!==String(held))button.dataset.held=String(held);
  }

  // ---------- simulation ----------
  const cx = c => board.x + (c % W + .5) * board.cw;
  const cy = c => board.y + (((c / W) | 0) + .5) * board.ch;
  function spray(c, hue, n, force = 1) {
    for (let i = 0; i < n && sparks.length < 200; i++)
      sparks.push({ x: cx(c), y: cy(c), vx: rand(-110, 110) * force, vy: rand(-130, 90) * force, life: rand(.35, .9), hue });
  }
  function advance() {
    // Resolve food when the interpolated head actually reaches its cell.
    if (orbAt[snake[0]]) eat(snake[0]);
    if (ending) return;
    const c = choose();
    if (c < 0) { finish('Kẹt đường rồi!', true); return; }
    if (grow > 0) { grow--; lastTail = snake[snake.length - 1]; }
    else lastTail = snake.pop();
    snake.unshift(c);
    moves++; hunger++;
  }
  function eat(c) {
    orbAt[c] = 0;
    const i = orbs.findIndex(o => o.c === c);
    const age = performance.now() / 1000 - lastHit;
    const held=hasFFT&&time<armedUntil;
    const sync=hasFFT&&(held||age<.17);
    const voice=hasFFT&&orbs[i].band>=0&&orbs[i].band===dominant;
    combo=sync?Math.min(8,combo+1):0;
    const points=1+(voice?2:0)+(sync?2+combo:0)+(held?3:0);
    score+=points;if(held)armedUntil=-1;if(marked===orbs[i])marked=null;
    if(points>1){blurb=(held?'Giữ phách':sync?'Đúng phách':'Đúng dải')+'  +'+points;blurbUntil=time+1}
    spray(c, orbs[i].hue, sync ? 30 : 10, sync ? 1.5 : .8);
    if (sync) {
      rings.push({ c, t: 0, hue: orbs[i].hue, radius: 6 + bass * 5 });
      if (waves.length < 6) waves.push(0);
    }
    orbs.splice(i, 1);
    grow++; eaten++; total++; hunger = 0;
    best = Math.max(best, snake.length + grow);
    if (snake.length + grow >= free * FILL) finish('Đầy bàn!');
  }
  function step(dt) {
    time += dt; spawnWait -= dt;
    listen(dt);
    for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 2; p.life -= dt; }
    sparks = sparks.filter(p => p.life > 0);
    for (const r of rings) r.t += dt * 1.8;
    rings = rings.filter(r => r.t < 1);
    for (const t of tiles) t.life -= dt * 1.7;
    tiles = tiles.filter(t => t.life > 0);
    waves = waves.map(w => w + dt * (16 + speed * 2 + 14 * high)).filter(w => w < snake.length + 6);

    if (ending) {
      // The body dissolves from the tail up.
      const before = ending;
      ending -= dt;
      const n = snake.length, at = t => n - 1 - Math.floor(clamp((END_TIME - t) / (END_TIME - .7), 0, 1) * n);
      for (let i = at(before); i > at(ending) && i >= 0; i--) spray(snake[i], i / n < .5 ? palette().head : palette().tail, 2, .6);
      if (ending <= 0) { level++; build(); }
      return;
    }
    levelTime += dt;
    if (!orbs.length || (orbs.length < 2 && spawnWait < -1.2)) spawn();
    acc += drive(dt);
    for (let i = 0; i < 3 && acc >= 1 && !ending; i++) { acc--; advance(); }
    acc = Math.min(acc, 1);
    if (ending) return;
    if (levelTime > LEVEL_CAP) finish('Qua màn!');
    else if (hunger > cells * 6) finish('Đổi đường thôi!');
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
  function pill(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  // Board, grid dots and walls only change with the level or the screen.
  function paintLayer() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const { w, h, cw, ch } = board, hue = palette().wall;
    layer.width = Math.ceil(w * dpr); layer.height = Math.ceil(h * dpr);
    const c = layer.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = `hsla(${hue},55%,9%,.6)`;
    pill(c, 0, 0, w, h, 14); c.fill();
    c.fillStyle = `hsla(${hue},60%,70%,.2)`;
    for (let i = 0; i < cells; i++) if (!wall[i]) c.fillRect((i % W + .5) * cw - 1, (((i / W) | 0) + .5) * ch - 1, 2, 2);
    for (let i = 0; i < cells; i++) {
      if (!wall[i]) continue;
      const x = (i % W) * cw, y = ((i / W) | 0) * ch, r = Math.min(cw, ch) * .24;
      c.fillStyle = `hsl(${hue},46%,27%)`;
      pill(c, x + 1.5, y + 1.5, cw - 3, ch - 3, r); c.fill();
      c.strokeStyle = `hsla(${hue},80%,68%,.65)`; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = `hsla(${hue},80%,82%,.22)`;
      c.fillRect(x + cw * .25, y + ch * .2, cw * .5, 2);
    }
  }
  function drawSnake(alpha) {
    const n = snake.length, p = ending ? 1 : clamp(acc, 0, 1), size = Math.min(board.cw, board.ch);
    const { head, tail } = palette();
    const xs = [], ys = [];
    const mix = (a, b) => { xs.push(cx(a) + (cx(b) - cx(a)) * p); ys.push(cy(a) + (cy(b) - cy(a)) * p); };
    mix(snake[1], snake[0]);
    for (let i = 1; i < n; i++) { xs.push(cx(snake[i])); ys.push(cy(snake[i])); }
    mix(lastTail, snake[n - 1]);
    // Dissolving: only the part that is left.
    const keep = ending ? Math.max(0, n - Math.floor(clamp((END_TIME - ending) / (END_TIME - .7), 0, 1) * n)) : xs.length - 1;
    if (!keep) return;
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < keep; i += 4) {
      const f = i / n;
      light(f < .5 ? head : tail, xs[i], ys[i], size * (1.9 + 1.4 * bass), size * (1.9 + 1.4 * bass), alpha * (.16 + .26 * energy));
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    for (let i = keep - 1; i >= 0; i--) {
      const f = i / n;
      // The spectrum runs down the body: bass at the neck, mids in the middle, highs at the tail.
      const band = f < .5 ? bass + (mid - bass) * f * 2 : mid + (high - mid) * (f - .5) * 2;
      const ripple = band * Math.sin(i * .85 - ripplePhase);
      let flash = 0;
      for (const w of waves) flash = Math.max(flash, 1 - Math.abs(w - i) / 3);
      const width = size * clamp(.66 - .2 * f + .12 * ripple + .19 * flash + .18 * band, .3, 1.06);
      ctx.strokeStyle = `hsl(${Math.round(head + (tail - head) * f)},88%,${Math.round(clamp(49 + 20 * band + 10 * ripple + 30 * flash - 8 * f, 32, 90))}%)`;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(xs[i + 1], ys[i + 1]); ctx.lineTo(xs[i], ys[i]); ctx.stroke();
    }
    // Head and eyes.
    const x = xs[0], y = ys[0], r = size * (.4 + .09 * kick);
    ctx.fillStyle = `hsl(${head},90%,78%)`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    let dx = cx(snake[0]) - cx(snake[1]), dy = cy(snake[0]) - cy(snake[1]);
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    ctx.fillStyle = '#07101f';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + dx * r * .3 - dy * r * .45 * side, y + dy * r * .3 + dx * r * .45 * side, r * .2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    light(head, x, y, size * (3 + 2 * kick), size * (3 + 2 * kick), alpha * (.45 + .4 * kick));
    ctx.globalCompositeOperation = 'source-over';
  }
  function render() {
    const pal = palette(), size = Math.min(board.cw, board.ch);
    ctx.fillStyle = '#060b16'; ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = 'lighter';
    light(pal.tail, vw * .5, board.y + board.h, vw * 1.6, board.h * (.6 + .6 * bass), .08 + .3 * bass);
    light(pal.head, vw * (.5 + .3 * Math.sin(time * .13)), board.y + board.h * .2, vw * 1.2, board.h * .8, .05 + .18 * mid);
    ctx.fillStyle = '#cfe6ff';
    for (const s of stars) {
      ctx.globalAlpha = clamp(.12 + .2 * Math.sin(time * .8 + s.p) + high * .7 * (s.p > 3.5), .03, .9);
      ctx.fillRect(s.x * vw, s.y * vh, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    const fade = ending ? clamp(ending / .7, 0, 1) : clamp(levelTime / .7, 0, 1);
    ctx.globalAlpha = fade;
    ctx.drawImage(layer, board.x, board.y, board.w, board.h);
    // The frame breathes with the bass.
    ctx.strokeStyle = `hsl(${pal.head},90%,66%)`;
    ctx.globalAlpha = fade * (.22 + .6 * bass);
    ctx.lineWidth = 1.5 + 2.5 * kick;
    pill(ctx, board.x, board.y, board.w, board.h, 14); ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.globalCompositeOperation = 'lighter';
    for (const t of tiles) {
      if (wall[t.c]) continue;
      ctx.globalAlpha = t.life * .2 * fade;
      ctx.fillStyle = `hsl(${t.hue},90%,60%)`;
      ctx.fillRect(cx(t.c) - board.cw / 2 + 2, cy(t.c) - board.ch / 2 + 2, board.cw - 4, board.ch - 4);
    }
    for (const r of rings) {
      ctx.globalAlpha = (1 - r.t) * .7 * fade;
      ctx.strokeStyle = `hsl(${r.hue},95%,72%)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx(r.c), cy(r.c), size * (.3 + r.t * (r.radius || 1.5)), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const o of orbs) {
      const grown = clamp((time - o.born) * 4, 0, 1);
      const s = size * o.size * grown * (1 + .45 * kick + .25 * bass + .08 * Math.sin(time * 4 + o.c));
      light(o.hue, cx(o.c), cy(o.c), s * 2.8, s * 2.8, .8 * fade);
      ctx.globalAlpha = fade;
      ctx.fillStyle = `hsl(${o.hue},100%,80%)`;
      const x=cx(o.c),y=cy(o.c),r=s*.24;
      ctx.beginPath();
      if(o.band===1){ctx.moveTo(x,y-r*1.3);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*1.3);ctx.lineTo(x-r,y);ctx.closePath()}
      else if(o.band===2){ctx.moveTo(x,y-r*1.25);ctx.lineTo(x+r*1.2,y+r*.78);ctx.lineTo(x-r*1.2,y+r*.78);ctx.closePath()}
      else ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
      if(o===marked||o.lit>time){ctx.strokeStyle=o===marked?'#ffffff':('hsla('+o.hue+',100%,77%,.67)');ctx.lineWidth=o===marked?2.5:1.2;ctx.beginPath();ctx.arc(x,y,Math.max(1,r*1.8),0,Math.PI*2);ctx.stroke()}
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';

    drawSnake(ending ? 1 : fade);

    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) light(p.hue, p.x, p.y, 4 + p.life * 14, 4 + p.life * 14, p.life * 1.6);
    ctx.globalCompositeOperation = 'source-over';

    ctx.textAlign = 'center';
    if (!document.body.classList.contains('chill')) return;
    if (!document.body.classList.contains('cinema')) {
      ctx.fillStyle = '#b8cad8'; ctx.font = '600 14px system-ui';
      ctx.fillText(time<blurbUntil?blurb:('Màn '+(level+1)+'  ·  '+score+' điểm'+(combo?'  ·  ×'+combo:'')+'  ·  '+(hasFFT?('Săn '+noteNames[dominant]):'Tự do')),vw/2,board.y-9);
    }
    const banner = ending ? clamp((END_TIME - ending) * 2.5, 0, 1) : clamp((1.8 - levelTime) * 1.6, 0, 1);
    if (banner > 0) {
      const mx = board.x + board.w / 2, my = board.y + board.h * .34;
      ctx.globalAlpha = banner * .8;
      ctx.fillStyle = '#060b16';
      pill(ctx, mx - 130, my - 36, 260, ending ? 78 : 54, 16); ctx.fill();
      ctx.globalAlpha = banner;
      ctx.fillStyle = '#f6f6ef'; ctx.font = '700 28px system-ui';
      ctx.fillText(ending ? endText : `Màn ${level + 1}`, mx, my);
      if (ending) {
        ctx.fillStyle = '#b8cad8'; ctx.font = '600 14px system-ui';
        ctx.fillText(`Ăn ${eaten} đốm sáng  ·  sang màn ${level + 2}`, mx, my + 26);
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
      const a = area();
      if (vw !== canvas.clientWidth || vh !== canvas.clientHeight || Math.abs(a.h - view.h) > 2 || Math.abs(a.y - view.y) > 2) relayout();
      // Once, after the player bar appears: a young level is rebuilt to fit the new space.
      if (refit) {
        refit = false;
        const g = gridFor(view);
        if (eaten < 12 && (g.w !== W || g.h !== H)) build();
      }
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
  window.beatGame = {
    step,
    stats: () => ({
      speed, period, score, combo, dominant, hasFFT, level, length: snake.length, eaten, total, best, clears, deaths, moves, hunger, orbs: orbs.length,
      sparks: sparks.length, tiles: tiles.length, rings: rings.length, grid: W + 'x' + H, levelTime: Math.round(levelTime),
      broken: new Set(snake).size !== snake.length || snake.some((c, i) => wall[c] || c < 0 || c >= cells ||
        (i && Math.abs(c % W - snake[i - 1] % W) + Math.abs((c / W | 0) - (snake[i - 1] / W | 0)) !== 1))
    })
  };
})();
