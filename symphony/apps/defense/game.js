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
  const music = window.createBandResonance();
  const stageMotion=window.FjordMusicMotion.create(), sound=stageMotion.frame;
  const quieter=matchMedia('(prefers-reduced-motion: reduce)');
  let flagPhase=0,fringe=0,drumSlot=0;
  const drums=Array.from({length:7},()=>({age:1,amp:0}));
  // Fixed brass studs run from the keep out to the gate. Store world geometry only.
  const studs=Array.from({length:31},(_,i)=>{
    const u=i/30,s=(1-u)*(LENGTH-2)+.8,p=at(s),n=at(s-.35);
    return {u,x:p.x,y:p.y,horizontal:Math.abs(p.x-n.x)>Math.abs(p.y-n.y)};
  });
  const standards=[[37,89,1],[64,89,-1],[5,42,1],[95,45,-1]];
  function stageTick(dt,raw,now){
    stageMotion.update(raw,dt,now);
    flagPhase=(flagPhase+dt*(.60*sound.energy+5.1*sound.mid)+sound.midAttack*.23)%TAU;
    fringe=(fringe+dt*(1.2*sound.mid+5.2*sound.high)+sound.highAttack*.26)%TAU;
    for(const d of drums)d.age=Math.min(1,d.age+dt/.72);
    if(sound.beat){
      const d=drums[drumSlot];d.age=0;d.amp=sound.beatStrength;
      drumSlot=(drumSlot+1)%drums.length;
    }
  }
  const spells = [
    { color: 34, name: 'DỘI ĐẤT', origin: [37, 80] },
    { color: 181, name: 'BĂNG TUYẾN', origin: [50, 83] },
    { color: 274, name: 'LÔI QUANG', origin: [63, 80] }
  ];
  let casts = [], notes = [0, 0, 0];
  const callNames=['Phá giáp','Hộ thành','Liên xạ'];
  let command,dominant=0,signalAge=9;
  function resetCommand(){
    return {fill:0,bank:0,armed:false,mark:null,markTime:0,orders:0,perfect:0,
      shield:0,rapid:0,rupture:0,x:0,y:0,lastSpawn:2,calledAt:-9};
  }

  function newRun() {
    const hp = 20 + meta.lv.wall * 4;
    run = {
      wave: 0, hp, maxHp: hp, gold: 150 + meta.lv.store * 30, towers: PADS.map(() => null), foes: [], queue: [],
      owned: {}, built: 0, bosses: 0, phase: 'wave', timer: 0, spawn: 0, think: 0, keepCool: 0, offer: [], choice: 0,
      mods: { dmg: meta.lv.forge * .07, rate: 0, range: 0, archer: 0, cannon: 0, frost: 0, splash: 0, slow: 0, chain: 0, gold: 0, keep: 1, crit: 0, drum: 0, rain: 0, elite: 0, bank: 0 }
    };
    shots = []; fx = []; casts = []; notes = [0, 0, 0]; command=resetCommand();signalAge=9;beatAge = 9; beats = 0; resetShop();pause(false);
    $('battleTools').hidden=!live;
    if(mode==='siege')run.gold+=150;
    $('draft').hidden = $('camp').hidden = true;
    startWave();
  }
  const waveHp = w => 24 * Math.pow(1.3, w - 1) + 6 * (w - 1);
  function startWave() {
    const w = ++run.wave, n = Math.min(34, 7 + Math.floor(w * 1.4));
    run.queue = Array.from({ length: n }, (_, i) =>
      w > 2 && i % 4 === 3 ? 'runner' : w > 3 && i % 7 === 5 ? 'brute' : 'grunt');
    const boss=mode==='siege'||w%5===0;
    if(mode==='siege')run.queue=Array.from({length:3+w},(_,i)=>i%2?'runner':'grunt');
    if(boss)run.queue.push('boss');
    if(mode==='siege')run.queue.push(...Array(w).fill(w>=4?'brute':'runner'));
    run.phase='wave';run.spawn=1;command.lastSpawn=1;command.mark=null;
    banner(boss?'Đợt '+w+' · Trùm':'Đợt '+w);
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
  const modes={
    story:{name:'Chiến dịch',tip:'Bảo vệ thành qua 10 đợt. Trùm xuất hiện ở đợt 5 và 10.',limit:10},
    endless:{name:'Vô tận',tip:'Không giới hạn số đợt. Quân địch mạnh dần sau mỗi vòng.',limit:0},
    siege:{name:'Săn trùm',tip:'5 đợt, mỗi đợt một trùm. Khởi đầu với thêm 150 vàng.',limit:5}
  };
  let mode='story', auto=true, selected=-1, paused=false;
  const chooseMode=id=>{
    mode=id;
    for(const b of document.querySelectorAll('[data-battle]'))b.setAttribute('aria-pressed',String(b.dataset.battle===id));
    $('rules').textContent=modes[id].tip;
  };
  for(const b of document.querySelectorAll('[data-battle]'))b.onclick=()=>chooseMode(b.dataset.battle);
  chooseMode(mode);
  function resetShop(){
    selected=-1;
    $('buildMenu').hidden=true;
  }
  function setAuto(value){
    auto=value;
    $('autoBuild').textContent=auto?'AI bật':'Tự xây';
    $('autoBuild').setAttribute('aria-pressed',String(auto));
    $('pilot').textContent=auto?'AI tự xây và nâng cấp':'Tự chọn tháp và nâng cấp';
    $('pilot').setAttribute('aria-pressed',String(auto));
  }
  $('pilot').onclick=$('autoBuild').onclick=()=>setAuto(!auto);
  setAuto(true);
  function shop(i){
    if(run.phase!=='wave')return;
    selected=i;
    const t=run.towers[i];
    $('shopTitle').textContent=(t?TOWERS[t.type].name+' · Cấp '+t.lv:'Xây tháp')+'   /   '+run.gold+' vàng';
    $('buildList').replaceChildren(...(t?[t.type]:Object.keys(TOWERS)).map(type=>{
      const k=TOWERS[type],cost=t?upCost(t):buildCost(type);
      const b=document.createElement('button');
      const pic=document.createElement('canvas');pic.width=pic.height=96;
      pic.getContext('2d').drawImage(art[type],0,0,96,96);
      const line=document.createElement('span');
      const power=t?'Nâng cấp · +55% sức mạnh':({archer:'Bắn nhanh',cannon:'Nổ lan',frost:'Làm chậm',tesla:'Sét liên hoàn'})[type];
      line.innerHTML='<b>'+k.name+'</b><small>'+power+'</small>';
      const price=document.createElement('b');price.textContent=t&&t.lv>=5?'Tối đa':cost+' vàng';
      b.append(pic,line,price);
      b.disabled=run.gold<cost||!!(t&&t.lv>=5);
      b.onclick=()=>{
        if(selected!==i||run.towers[i]!==t||run.gold<cost||run.phase!=='wave')return;
        run.gold-=cost;
        if(t)t.lv++;
        else {run.towers[i]={type,lv:1+run.mods.elite,cool:.1,aim:0,kick:0};run.built++;}
        resetShop();ring(...PADS[i],13,k.hue);burst(...PADS[i],k.hue,14);
      };
      return b;
    }));
    $('buildMenu').hidden=false;
  }
  $('closeShop').onclick=resetShop;
  function pause(value){
    paused=value;$('pauseRun').textContent=paused?'Tiếp tục':'Tạm dừng';
  }
  $('pauseRun').onclick=()=>pause(!paused);
  $('musicToggle').onclick=()=>{
    const compact=document.body.classList.toggle('compactBattle');
    $('musicToggle').setAttribute('aria-expanded',String(!compact));
    if(compact)document.querySelector('aside').hidden=true;
  };
  function backToMenu(){
    live=false;resetShop();pause(false);
    $('camp').hidden=$('draft').hidden=$('deck').hidden=$('battleTools').hidden=true;
    document.body.classList.remove('chill','cinema','compactBattle');
    $('welcomeOverlay').style.display='';
    relayout();newRun();
  }
  $('changeMode').onclick=backToMenu;
  $('battleHome').onclick=()=>{
    if(!live)return;
    pause(true);$('leaveBattle').hidden=false;
  };
  $('stay').onclick=()=>{$('leaveBattle').hidden=true;pause(false)};
  $('leave').onclick=()=>{$('leaveBattle').hidden=true;backToMenu()};
  function campShop(){
    $('campInfo').textContent='Kỷ lục '+meta.best+' đợt  ·  '+meta.embers+' tàn lửa';
    $('campList').replaceChildren(...CAMP.map(u=>{
      const row=document.createElement('button'),lv=meta.lv[u.id],cost=u.base*(lv+1);
      row.disabled=lv>=u.max||meta.embers<cost;
      row.innerHTML='<span><b>'+u.name+' · '+lv+'/'+u.max+'</b><small>'+u.text+' mỗi cấp</small></span><b>'+(lv>=u.max?'Tối đa':cost+' 🔥')+'</b>';
      row.onclick=()=>{
        if(run.phase!=='over'||meta.embers<cost||meta.lv[u.id]!==lv)return;
        meta.embers-=cost;meta.lv[u.id]++;run.timer=15;save();campShop();
      };
      return row;
    }));
  }
  function fall(won=false) {
    const cleared=won?run.wave:run.wave-1,earned=cleared*3+run.bosses*10+(won?20:0);
    if(live){
      meta.embers+=earned;meta.runs++;
      meta.best=Math.max(meta.best,run.wave);
      save();
    }
    run.phase='over';run.timer=15;
    delete $('wipe').dataset.sure;$('wipe').textContent='Xóa tiến trình';
    $('campTitle').textContent=(won?'Giữ thành thành công':'Thất thủ · Đợt '+run.wave)+'  +'+earned+' 🔥';
    $('again').textContent='Ra trận lại';
    $('draft').hidden=true;$('camp').hidden=!live;
    $('battleTools').hidden=true;
    if(live)campShop();
  }

  // ---------- combat ----------
  const harmMul = () => 1 + run.mods.dmg;
  function hurt(f, amount) {
    if (f.hp <= 0) return;
    const m = run.mods;
    if (beatAge < .16) amount *= 1.2 + m.drum;
    if(command.rupture>0 && Math.hypot(command.x-f.x,command.y-f.y)<=17)amount*=1.48;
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
    if(live){
      if(command.bank===0){command.fill++;if(command.fill>=4){command.fill=0;command.bank=1}}
      if(command.armed&&command.bank&&run.foes.some(f=>f.hp>0))issueOrder(false);
    }
    ring(KEEP.x, KEEP.y, 18 + bass * 16, 40);
    if (run.mods.rain && beats % 12 === 0 && run.phase === 'wave') {
      for (const f of run.foes) { hurt(f, 30 * run.mods.rain * harmMul() * (1 + run.wave * .25)); fx.push({ bolt: [f.x - 3, f.y - 14, f.x, f.y], life: .25, max: .25, hue: 50 }); }
      banner('Mưa tên!');
    }
  }
  // Three signals, three different decisions on the field. The foremost enemy
  // anchors the spell, so its impact is visible even before a tower is bought.
  function cast(i) {
    if (!live || run.phase !== 'wave') return;
    const leadFoe = run.foes.reduce((best, f) => f.hp > 0 && (!best || f.s > best.s) ? f : best, null);
    const spot = leadFoe || {x: 10, y: 16}, x = spot.x, y = spot.y;
    const level = music.levels[i], radius = 9 + 6 * level;
    const stroke = {i, x, y, radius, lines: [], age: 0, ttl: i === 1 ? .84 : .64};
    if (casts.length === 10) casts.shift();
    casts.push(stroke); notes[i]++;
    if (!leadFoe) return;
    const targets = near(x, y, radius).sort((a,b) => b.s - a.s);
    if (i === 0) {
      for (const f of targets) {
        f.s = Math.max(0, f.s - (f.type === 'boss' ? .6 : 2.1) * (.65 + level));
        hurt(f, 1.5 * harmMul() * (1 + level));
      }
    } else if (i === 1) {
      for (const f of targets) {
        f.slow = Math.max(f.slow, .66 + .55 * level);
        f.drag = Math.max(f.drag, f.type === 'boss' ? .22 : .46);
      }
    } else {
      let previous = {x: spells[i].origin[0], y: spells[i].origin[1]};
      for (const f of targets.slice(0, 3)) {
        stroke.lines.push([previous.x, previous.y, f.x, f.y]);
        hurt(f, (2 + level * 2) * harmMul()); previous = f;
      }
    }
  }
  // The player can bank one order. A tap on a downbeat is stronger; an early
  // tap queues it for the next *observed* kick. There is no synthetic metronome.
  function issueOrder(perfect){
    if(!live||!command.bank||run.phase!=='wave'||paused||selected>=0||signalAge>.30)return false;
    const front=run.foes.reduce((p,f)=>f.hp>0&&(!p||f.s>p.s)?f:p,null);
    if(!front)return false; // keep the earned order for the next group
    const center=command.mark&&command.markTime>0?command.mark:front;
    const x=center.x,y=center.y,band=dominant;
    command.bank=0;command.armed=false;command.orders++;command.calledAt=time;
    command.x=x;command.y=y;
    if(perfect){command.perfect++;run.gold+=2}
    const strength=perfect?1.45:1;
    if(band===0){
      // Break armor in the marked sector; towers can exploit the breach for seconds.
      command.rupture=3.1*strength;
      for(const f of near(x,y,17)){hurt(f,(4+1.5*run.wave)*strength);f.s=Math.max(0,f.s-(f.type==='boss'?1.3:4.3)*strength)}
    }else if(band===1){
      // One finite ward can absorb leaks; frost keeps the marked group in range.
      command.shield=Math.min(5,command.shield+(perfect?3:2));
      for(const f of near(x,y,18)){f.slow=Math.max(f.slow,2.2*strength);f.drag=Math.max(f.drag,f.type==='boss'?.33:.59)}
    }else{
      command.rapid=2.8*strength;
      for(const t of run.towers)if(t)t.cool=Math.max(0,t.cool-.5*strength);
      for(const f of near(x,y,19).slice(0,4))fx.push({bolt:[KEEP.x,KEEP.y,f.x,f.y],hue:274,life:.25,max:.25});
    }
    ring(x,y,19,spells[band].color);burst(x,y,spells[band].color,16);
    banner((perfect?'Đúng phách · ':'Hiệu lệnh · ')+callNames[band]);return true;
  }
  function callTap(){
    if(!live||paused||selected>=0||run.phase!=='wave'||!command.bank||signalAge>.30)return;
    // An arm can be cancelled by a second tap between beats.
    if(beatAge<=.255 && issueOrder(true))return;
    command.armed=!command.armed;
  }
  $('rallyCommand').onclick=callTap;
  addEventListener('keydown',e=>{
    if(e.code!=='Space'||e.repeat||!live||document.querySelector('dialog[open]')||e.target.closest?.('button,input,textarea,a,select'))return;
    e.preventDefault();callTap();
  });
  const motion = window.createBeatMotion();
  function listen(dt,raw) {
    music.read(dt,raw); // Borrow this frame; never consume the native beat twice.
    [bass, mid, high] = music.levels;
    energy = .5 * bass + .35 * mid + .15 * high;
    beatAge += dt;signalAge=music.live?0:signalAge+dt;
    const bands=[bass,mid*1.08,high*1.16],strong=bands.indexOf(Math.max(...bands));
    if(music.live&&bands[strong]>bands[dominant]+.025)dominant=strong;
    motion.update(dt, bass, mid, high, music.hits[0]);
    if (motion.hit && run.phase === 'wave') onBeat();
    for (let i = 0; i < spells.length; i++) if (music.hits[i]) cast(i);
  }

  // ---------- update ----------
  let title = '', titleAge = 9;
  function banner(text) { title = text; titleAge = 0; }
  function burst(x, y, hue, n) {
    for (let i = 0; i < n && fx.length < 220; i++)
      fx.push({ x, y, vx: rand(-14, 14), vy: rand(-18, 10), life: rand(.25, .7), max: .7, hue });
  }
  function ring(x, y, r, hue) { if (fx.length < 240) fx.push({ ring: r, x, y, life: .4, max: .4, hue }); }

  function step(dt,now=performance.now()/1000) {
    time += dt; titleAge += dt;
    const raw=window.fjordOutput?.sample();
    stageTick(dt,raw,now); // Ambient motion also runs between waves and over the build panel.
    if(!paused&&selected<0)listen(dt,raw);
    if(live&&(paused||selected>=0))return;
    for (const c of casts) c.age += dt;
    casts = casts.filter(c => c.age < c.ttl);
    for (const p of fx) { p.life -= dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; } }
    fx = fx.filter(p => p.life > 0);

    if (run.phase === 'draft') {
      if(live&&!auto){$('draftTime').textContent='Chọn 1';return;}
      run.timer-=dt;
      $('draftTime').textContent = Math.max(1, Math.ceil(run.timer)) + 's';
      if (run.timer <= 0) take(run.choice);
      return;
    }
    if (run.phase === 'over') {
      if(live&&(!auto || $('wipe').dataset.sure))return;
      run.timer-=dt;
      $('again').textContent='Ra trận lại · '+Math.max(1,Math.ceil(run.timer))+'s';
      if(run.timer<=0)newRun();
      return;
    }

    command.rapid=Math.max(0,command.rapid-dt);command.rupture=Math.max(0,command.rupture-dt);
    command.markTime=Math.max(0,command.markTime-dt);
    command.lastSpawn+=dt;
    if(signalAge>.8)command.armed=false;
    // AI leaves the first fraction of the beat open to a manual command.
    if(auto&&command.bank&&beatAge>.265&&beatAge<.40 && signalAge<.25)issueOrder(false);
    dt *= PACE * (mode==='siege'?1.15:1);
    run.think -= dt;
    if(run.think<=0){run.think=.5;if(auto||!live)spend();}
    const interval=Math.max(.42,1.10-run.wave*.035);
    run.spawn-=dt;
    // The finite wave queue sets the budget. Bass decides when the gate opens;
    // a sustained/quiet passage releases one unaccented unit rather than stalling.
    const heard=signalAge<.48;
    const onGate=heard&&motion.hit&&run.spawn<interval*.48&&command.lastSpawn>.33;
    const fallback=run.spawn<=0&&(!heard||command.lastSpawn>1.15);
    if((onGate||fallback)&&run.queue.length){
      let take=0;
      if(onGate){
        const prefer=['brute','grunt','runner'][dominant];
        // Vary only the next small group; don't move anyone across the boss.
        for(let j=0;j<Math.min(3,run.queue.length);j++){
          if(run.queue[j]==='boss')break;
          if(run.queue[j]===prefer){take=j;break}
        }
        ring(PATH[0][0],PATH[0][1]+8,8,spells[dominant].color);
      }
      const type=run.queue.splice(take,1)[0],k=FOES[type];
      command.lastSpawn=0;
      const hp = waveHp(run.wave) * k.hp * (type==='boss' && mode==='siege' ? 1.1+run.wave*.15 : 1);
      run.foes.push({ type, s: 0, hp, max: hp, slow: 0, drag: 0, flash: 0, x: PATH[0][0], y: PATH[0][1], wob: rand(0, TAU) });
      run.spawn=interval;
    }
    for (const f of run.foes) {
      f.slow -= dt; f.flash = Math.max(0, f.flash - dt * 8);
      f.s += FOES[f.type].speed * (f.slow > 0 ? 1 - f.drag : 1) * dt;
      const p = at(f.s); f.x = p.x; f.y = p.y;
      if (f.s >= LENGTH && f.hp > 0) {
        f.hp = 0;const harm=FOES[f.type].harm,blocked=Math.min(command.shield,harm);
        command.shield-=blocked;run.hp-=harm-blocked;
        if(blocked)ring(KEEP.x,KEEP.y,12,181);
        burst(KEEP.x, KEEP.y, 10, 18);
      }
    }
    // Loud passages make every tower shoot faster.
    const haste = (.6 + .4 * motion.pace) * (1 + .2 * energy) * (command.rapid>0?1.42:1);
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
      if(modes[mode].limit===run.wave)fall(true);
      else openDraft();
    }
  }

  // ---------- layout ----------
  let vw = 0, vh = 0, field = { x: 0, y: 0, w: 320, h: 480 }, unit = 3, stars = [];
  function area() {
    const cinema = document.body.classList.contains('cinema');
    const head = document.querySelector('header').getBoundingClientRect();
    const top = cinema ? 8 : Math.max(8, head.bottom + (vh>650?36:0));
    const bottom = vh - 8;
    const h = Math.max(160, bottom - top);
    const w = Math.min(vw - 12, h * 1.7);
    return { x: (vw - w) / 2, y: top, w, h };
  }
  function relayout() {
    const dpr = Math.min(window.devicePixelRatio || 1,1.45,
      Math.sqrt(1400000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
    if (vw !== canvas.clientWidth || vh !== canvas.clientHeight) {
      vw = canvas.clientWidth; vh = canvas.clientHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.6, 1.8), p: rand(0, 7) }));
    }
    field = area();
    unit = Math.min(field.w, field.h) / 100;
    $('draft').style.maxHeight=Math.max(140,vh-24)+'px';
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
  const art = window.makeCitadelArt();
  let landscape, terrainKey='';
  function terrain(){
    const key=[vw,vh,field.y,field.h,mode].join('/');
    if(key===terrainKey)return;
    terrainKey=key;
    landscape=landscape||document.createElement('canvas');
    landscape.width=canvas.width;landscape.height=canvas.height;
    const c=landscape.getContext('2d');
    c.scale(canvas.width/vw,canvas.height/vh);
    let seed=245;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const bg=c.createRadialGradient(vw/2,vh*.42,0,vw/2,vh*.48,Math.max(vw,vh)*.71);
    bg.addColorStop(0,mode==='siege'?'#734147':mode==='endless'?'#355678':'#387361');
    bg.addColorStop(1,'#092534');
    c.fillStyle=bg;c.fillRect(0,0,vw,vh);
    for(let i=0;i<620;i++){
      const x=random()*vw,y=random()*vh;
      c.fillStyle=i%2?'#ffffff09':'#05233618';
      c.beginPath();c.ellipse(x,y,random()*unit*4,unit*.95,0,0,TAU);c.fill();
    }
    function trail(w,colour,offset=0){
      c.lineWidth=w*unit;c.strokeStyle=colour;c.lineJoin=c.lineCap='round';c.beginPath();
      PATH.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)+offset):c.moveTo(X(x),Y(y)+offset));c.stroke();
    }
    trail(9.7,'#112e38',unit);trail(9,'#72523c');trail(7.8,'#be8c59');trail(6.7,'#deb276');
    for(let i=0;i<480;i++){
      const p=at(random()*LENGTH);
      c.fillStyle=i%2?'#975a3744':'#ffe9af6b';
      c.beginPath();c.ellipse(X(p.x)+(random()-.5)*unit*5,Y(p.y)+(random()-.5)*unit*5,unit*.62,unit*.26,random()*3,0,TAU);c.fill();
    }
    const trees=[];
    for(let i=0;i<370;i++){
      const x=random()*vw,y=random()*vh;
      if(PADS.concat([[50,91]]).some(([a,b])=>Math.hypot(X(a)-x,Y(b)-y)<unit*10))continue;
      if(SEG.some((_,j)=>{
        const [a,b]=PATH[j],[d,e]=PATH[j+1];
        return Math.hypot(x-clamp(x,Math.min(X(a),X(d)),Math.max(X(a),X(d))),y-clamp(y,Math.min(Y(b),Y(e)),Math.max(Y(b),Y(e))))<unit*8;
      }))continue;
      trees.push([x,y,unit*(4+random()*7),Math.floor(random()*3)]);
    }
    for(const [x,y,w,i] of trees.sort((a,b)=>a[1]-b[1]))c.drawImage(art['pine'+i],x-w/2,y-w*.67,w,w);
    const shade=c.createLinearGradient(0,0,0,vh);
    shade.addColorStop(0,'#051823ed');shade.addColorStop(.16,'#05182300');shade.addColorStop(.86,'#05182300');shade.addColorStop(1,'#051823aa');
    c.fillStyle=shade;c.fillRect(0,0,vw,vh);
  }
  function drawTower(t,i){
    const x=X(PADS[i][0]),y=Y(PADS[i][1]),w=unit*(10.6+t.lv*.55);
    const band=towerBand(t.type),v=band===0?sound.bass:band===1?sound.mid:sound.high;
    const soft=quieter.matches?.36:1,thump=sound.pulse*soft,lift=.044*thump+.022*v*soft;
    ctx.globalCompositeOperation='lighter';
    light(TOWERS[t.type].hue,x,y,w*(2+.38*v),w*(2+.35*thump),.14+.40*v+.45*t.kick);
    ctx.globalCompositeOperation='source-over';
    // Recoil is musical and visual only; range, tile positions and firing cadence stay intact.
    ctx.drawImage(art[t.type],x-w*(.5+.027*thump),y-w*(.65+.045*t.kick+lift),
      w*(1+.054*thump),w*(1+lift));
    if(t.lv>=3){
      ctx.fillStyle=t.lv===5?'#ffcf53':'#c1f0fa';
      for(const side of [-1,1]){
        ctx.beginPath();ctx.moveTo(x+side*w*.38,y);
        ctx.lineTo(x+side*w*.55,y-w*.28);ctx.lineTo(x+side*w*.38,y-w*.17);ctx.fill();
      }
    }
    for(let n=0;n<t.lv;n++)circle(x+(n-(t.lv-1)/2)*unit*1.36,y+unit*4.45,unit*.55,'#ffdf79');
  }
  function drawKeep(){
    const x=X(KEEP.x),y=Y(KEEP.y),w=unit*20;
    const soft=quieter.matches?.36:1,p=sound.pulse*soft;
    light(35,x,y,w*(1.6+.7*sound.bass),w*(1.6+.4*p),.40+.32*sound.bass+.18*p);
    ctx.drawImage(art.keep,x-w*(.5+.030*p),y-w*(.69+.045*p),w*(1+.060*p),w*(1+.045*p));
    ctx.fillStyle='#132238';ctx.fillRect(x-w*.42,y+unit*5,w*.84,5);
    ctx.fillStyle='#8cfdac';ctx.fillRect(x-w*.42,y+unit*5,w*.84*run.hp/run.maxHp,5);
  }
  function drawFoe(f){
    const k=FOES[f.type], x=X(f.x),r=unit*3.25*k.size;
    const soft=quieter.matches?.36:1;
    const y=Y(f.y)+Math.sin(time*9+f.wob+flagPhase)*r*.14-
      r*soft*(.34*sound.pulse+.13*sound.mid*(1+Math.sin(f.wob+flagPhase)));
    if(f.slow>0||f.flash>0||f.type==='boss')light(f.slow>0?195:k.hue,x,y,r*4,r*4,.5+f.flash*.5);
    ctx.drawImage(art[f.type],x-r,y-r,r*2,r*2);
    if(f.flash>.5)circle(x,y,r*.76,'#fff8');
    if(f.hp<f.max||f.type==='boss'){
      ctx.fillStyle='#160e21';ctx.fillRect(x-r,y-r-4,r*2,4);
      ctx.fillStyle=f.slow>0?'#95eaff':'#ff7e67';ctx.fillRect(x-r,y-r-4,r*2*Math.max(0,f.hp/f.max),4);
    }
  }
  function soundRoad(){
    if(sound.energy+sound.pulse<.012&&!drums.some(d=>d.age<1))return;
    const bins=sound.detail?.bands,soft=quieter.matches?.44:1;
    ctx.save();ctx.lineCap='round';ctx.strokeStyle='#fff1b4';
    for(let i=0;i<studs.length;i++){
      const k=studs[i];
      let front=0;
      for(const d of drums)if(d.age<1){
        const dist=(k.u-d.age)/.115;
        if(Math.abs(dist)<1)front=Math.max(front,(1-dist*dist)*(.48+.52*d.amp)*(1-d.age*.42));
      }
      const detail=bins?bins[Math.round(k.u*39)]:0;
      const intensity=(front*.88+detail*.33)*soft;if(intensity<.032)continue;
      const x=X(k.x),y=Y(k.y),span=unit*(1.08+front*1.28),side=unit*2.30;
      ctx.lineWidth=Math.max(.8,unit*(.24+.28*front));ctx.globalAlpha=Math.min(.82,intensity);
      ctx.beginPath();
      if(k.horizontal){ctx.moveTo(x-span,y-side);ctx.lineTo(x+span,y-side);ctx.moveTo(x-span,y+side);ctx.lineTo(x+span,y+side)}
      else{ctx.moveTo(x-side,y-span);ctx.lineTo(x-side,y+span);ctx.moveTo(x+side,y-span);ctx.lineTo(x+side,y+span)}
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawStandards(){
    // Silk blows downstream with the mid band; treble ripples the gold selvage.
    // No screen flash, no per-beat allocation, and no need for a present target.
    const soft=quieter.matches?.40:1;
    for(let i=0;i<standards.length;i++){
      const [wx,wy,sign]=standards[i],x=X(wx),y=Y(wy),u=unit*(i<2?1:.75);
      const wind=sound.mid*soft,glint=sound.shimmer*soft,p=sound.pulse*soft;
      const h=u*(10.6+.70*p),l=u*(3.5+5.3*wind),top=y-h;
      const bend=u*(.95+wind*(.9+2.2*Math.sin(flagPhase+i*.72)));
      const tip=top+u*(2.65-1.7*wind)+bend;
      ctx.lineCap='round';ctx.lineWidth=Math.max(1.2,u*.39);ctx.strokeStyle='#c6a67a';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,top-u*.55);ctx.stroke();
      ctx.fillStyle=i%2?'#2f7475':'#ac614b';ctx.beginPath();
      ctx.moveTo(x,top);ctx.quadraticCurveTo(x+sign*l*.52,top+bend*.68,x+sign*l,tip);
      ctx.lineTo(x+sign*l*.65,tip+u*.78);ctx.lineTo(x+sign*l*.83,tip+u*2.3);
      ctx.quadraticCurveTo(x+sign*l*.44,top+bend+u*3.4,x,top+u*3.3);ctx.closePath();ctx.fill();
      const detail=sound.detail?.bands[25+i*4]||0;
      ctx.lineWidth=Math.max(1,u*(.28+.21*glint));ctx.strokeStyle='#efd095';
      ctx.beginPath();ctx.moveTo(x,top+u*.4);
      ctx.quadraticCurveTo(x+sign*l*.52,top+u*.4+bend*.50,x+sign*l,tip);
      ctx.lineTo(x+sign*(l+u*(.35+2.3*(detail+sound.high)*soft)),
        tip+u*(.75+.72*sound.high*Math.sin(fringe+i)));ctx.stroke();
      circle(x,top-u*.5,u*(.46+.36*glint),'#ffe5a3');
    }
  }
  function drawResonance() {
    if (!live) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const v=i===0?sound.bass:i===1?sound.mid:sound.high;
      const a=i===0?sound.pulse:i===1?sound.midAttack:sound.shimmer,sp=spells[i];
      if (v + a < .035) continue;
      const x = X(sp.origin[0]), y = Y(sp.origin[1]);
      const r = unit * (1.6 + v * 3.7), tip = y - unit * (4 + 11 * v);
      light(sp.color, x, y, r * (4 + a), r * 5, .45 + .5 * v);
      ctx.strokeStyle = `hsla(${sp.color},95%,72%,${.35 + v * .55})`;
      ctx.lineWidth = Math.max(1.25, unit * .35);
      ctx.beginPath(); ctx.moveTo(x-r,y); ctx.lineTo(x,tip); ctx.lineTo(x+r,y);
      ctx.lineTo(x,y+r*.5); ctx.closePath(); ctx.stroke();
    }
    for (const c of casts) {
      const t = c.age / c.ttl, a = 1 - t, sp = spells[c.i];
      const x = X(c.x), y = Y(c.y);
      const rx = Math.max(1, (X(c.radius)-X(0)) * (.18 + t * .82));
      const ry = Math.max(1, (Y(c.radius)-Y(0)) * (.18 + t * .82));
      ctx.strokeStyle = `hsla(${sp.color},100%,69%,${a})`;
      ctx.lineWidth = Math.max(1, unit * (.35 + a * .6));
      if (c.i === 0) {
        for (const k of [1, .72]) {
          ctx.beginPath();ctx.ellipse(x,y,rx*k,ry*k,0,0,TAU);ctx.stroke();
        }
        for (let n = 0; n < 10; n++) {
          const p = n * TAU / 10;
          ctx.beginPath();ctx.moveTo(x + rx*Math.cos(p),y+ry*Math.sin(p));
          ctx.lineTo(x+rx*1.16*Math.cos(p),y+ry*1.16*Math.sin(p));ctx.stroke();
        }
      } else if (c.i === 1) {
        for (let n = 0; n < 6; n++) {
          const ang = n * TAU / 6, dx = rx*Math.cos(ang), dy=ry*Math.sin(ang);
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);
          for (const side of [-1,1]) {
            ctx.moveTo(x+dx*.52,y+dy*.52);
            ctx.lineTo(x+dx*.73-dy*.19*side,y+dy*.73+dx*.19*side);
          }
          ctx.stroke();
        }
      } else {
        const segments = c.lines.length ? c.lines : [[...sp.origin,c.x,c.y]];
        for (const [x0,y0,x1,y1] of segments) {
          ctx.beginPath();ctx.moveTo(X(x0),Y(y0));
          for (let n=1;n<=6;n++) {
            const u=n/6, dx=X(x1)-X(x0), dy=Y(y1)-Y(y0);
            const bend=n===6 ? 0 : (n%2===0?1:-1)*Math.min(7*unit,Math.hypot(dx,dy)*.09)*a;
            const len=Math.hypot(dx,dy)||1;
            ctx.lineTo(X(x0)+dx*u-dy/len*bend,Y(y0)+dy*u+dx/len*bend);
          }
          ctx.stroke();
        }
      }
      light(sp.color,x,y,unit*(8+12*a),unit*(8+12*a),.7*a);
    }
    ctx.restore();
  }
  function render(){
    terrain();
    ctx.drawImage(landscape,0,0,vw,vh);
    ctx.globalCompositeOperation='lighter';
    if(sound.mid>.025)light(165,X(25),Y(25),field.w,field.h,.14*sound.mid);
    if(sound.bass>.025)light(38,X(72),Y(65),field.w,field.h,.15*sound.bass);
    ctx.globalCompositeOperation='source-over';
    ctx.setLineDash([unit * 2, unit * 5]); ctx.lineDashOffset = -time * unit * 9;
    road(unit*.48, 'rgba(255,247,188,'+(.22+.62*mid)+')');
    ctx.setLineDash([]);
    soundRoad();drawStandards();
    if(command.mark&&command.markTime>0){
      const x=X(command.mark.x),y=Y(command.mark.y),r=unit*5;
      ctx.save();ctx.strokeStyle='#ffe1a2';ctx.lineWidth=Math.max(1.5,unit*.36);
      ctx.setLineDash([unit*1.8,unit*.9]);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();ctx.restore();
    }
    PADS.forEach(([x, y], i) => {
      if (run.towers[i]) return;
      circle(X(x),Y(y)+unit*.65,unit*3.9,'#152d33');
      circle(X(x),Y(y),unit*3.8,'#436265');
      ctx.strokeStyle='#b2bda0';ctx.lineWidth=unit*.36;ctx.stroke();
      ctx.fillStyle='#f6ebbf';ctx.fillRect(X(x)-unit*1.65,Y(y)-unit*.26,unit*3.3,unit*.52);
      ctx.fillRect(X(x)-unit*.26,Y(y)-unit*1.65,unit*.52,unit*3.3);
    });
    run.towers.forEach((t, i) => t && drawTower(t, i));
    drawKeep();
    for (const f of run.foes) drawFoe(f);
    drawResonance();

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
    ctx.textAlign='center';
    const hud='Đợt '+run.wave+(modes[mode].limit?'/'+modes[mode].limit:'')+'    ♥ '+run.hp+'/'+run.maxHp+'    ◆ '+run.gold;
    const status=hud+(command.shield?'  ◇ '+command.shield:'');
    if($('statusBar').textContent!==status)$('statusBar').textContent=status;
    const cmd=$('rallyCommand'),label=command.bank?(command.armed?'Đã hẹn ♪':callNames[dominant]):('Lệnh '+command.fill+'/4');
    if(cmd.textContent!==label)cmd.textContent=label;
    const available=command.bank>0 && signalAge<=.30 && run.phase==='wave' && !paused;
    if(cmd.disabled===available)cmd.disabled=!available;
    const hot=available&&beatAge<.255;if(cmd.dataset.open!==String(hot))cmd.dataset.open=String(hot);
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
    document.body.classList.add('compactBattle');
    $('musicToggle').setAttribute('aria-expanded','false');
    $('welcomeOverlay').style.display = 'none';
    relayout();
    newRun();
  };
  canvas.addEventListener('click', e=>{
    if(!live)return;
    if(!document.body.classList.contains('cinema')&&run.phase==='wave'){
      const rect=canvas.getBoundingClientRect();
      const pad=PADS.findIndex(([x,y])=>Math.hypot(X(x)-e.clientX+rect.left,Y(y)-e.clientY+rect.top)<=Math.max(21,unit*6));
      if(pad>=0){shop(pad);return;}
      const px=e.clientX-rect.left,py=e.clientY-rect.top;
      let closest=null,distance=Infinity;
      for(let s=0;s<=LENGTH;s+=2){const p=at(s),d=Math.hypot(px-X(p.x),py-Y(p.y));if(d<distance){closest=p;distance=d}}
      if(closest&&distance<=Math.max(17,unit*4.6)){
        command.mark=closest;command.markTime=13;
        ring(closest.x,closest.y,8,45);banner('Đã chọn điểm chặn');return;
      }
    }
    document.body.classList.toggle('cinema');relayout();
  });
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
    step(dt,now/1000);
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
    stats: () => ({ wave: run.wave, hp: run.hp, phase: run.phase, gold: run.gold, towers: run.towers.filter(Boolean).length, foes: run.foes.length, resonance: notes.slice(), hasSpectrum: music.live, orders:command.orders, perfect:command.perfect, shield:command.shield, owned: run.owned, meta })
  };
})();
