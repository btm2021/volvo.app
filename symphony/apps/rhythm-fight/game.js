// Đấu Nhịp. Only the clock calls a turn: a missing/unlocked song never attacks the player.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),world=$('fightWorld'),sheet=$('sheet');
  const music=window.FjordMusicMotion.create(), clock=window.FjordRhythm.create();
  const art=window.FjordDuelArt.create($('gameCanvas'));
  const rounds=[
    {name:'Bộ Gõ',hp:16,pattern:'HH-EH-E-',tint:'#f3b859'},
    {name:'Kèn Đồng',hp:23,pattern:'HEH-EEHH',tint:'#f18c78'},
    {name:'Nhạc trưởng',hp:32,pattern:'HHE-HEEH',coda:'EHEH-EEH',tint:'#a89ae6'}
  ];
  const s={round:0,hp:4,enemy:16,score:0,practiceScore:0,chain:0,best:0,grid:null,notes:[],mode:'fight',
    hitAt:-9000,dodgeAt:-9000,perfectAt:-9000,foeHitAt:-9000,hurtAt:-9000,shockAt:-9000,specialAt:-9000,
    message:'',messageAt:-9000,clearAt:0,profile:rounds[0]};
  // Each combination keeps its own bout; a watched performance cannot advance a hand-played one.
  const bouts=new Map();
  let autoplay=true,againAt=0,won=false;
  const driveKey=()=> (autoplay?'auto':'hand')+':'+(practice?'practice':'song');
  let started=false,practice=false,nextFrame=0,prev=null,dirty=true,epoch=null,source='',origin=null,refresh=0;
  let lastStrike=-Infinity,lastEvade=-Infinity,lastCatch=-Infinity,lastRoundHint='';
  function write(id,val){const el=$(id);if(el.textContent!==val)el.textContent=val;}
  function tell(text,now){s.message=text;s.messageAt=now;}
  function clearGrid(){s.notes.length=0;origin=null;refresh=0;s.grid=null;}
  function updateHud(){
    write('fightRound','HIỆP 0'+(s.round+1)+'/03');
    write('foeName',s.profile.name);$('heroHp').value=s.hp;$('foeHp').max=s.profile.hp;$('foeHp').value=s.enemy;
    write('fightScore',s.score.toLocaleString('vi-VN'));
  }
  function setupRound(i,now){
    s.round=i;s.profile=rounds[i];s.enemy=s.profile.hp;s.mode='fight';
    clearGrid();epoch=null;source='';lastRoundHint='';
    tell('HIỆP '+(i+1)+'   /   '+s.profile.name.toUpperCase(),now);updateHud();
  }
  function clearMoves(){
    s.hitAt=s.dodgeAt=s.hurtAt=s.perfectAt=s.foeHitAt=s.shockAt=s.specialAt=-9000;
    lastStrike=lastEvade=lastCatch=-Infinity;againAt=0;
    $('fightEnd').hidden=true;
  }
  function resetRun(){
    s.score=0;s.practiceScore=0;s.hp=4;s.chain=s.best=0;
    clearMoves();setupRound(0,performance.now());
  }
  function finish(win,hold=2350){
    won=win;s.mode='end';clearGrid();$('fightEnd').hidden=false;
    againAt=autoplay?performance.now()+hold:0;
    write('fightResult',win?'Làm chủ sàn đấu':'Nghỉ một nhịp');
    write('fightSummary',(autoplay?'Tự chơi':'Chơi tay')+(practice?' · tập nhịp':'')+' · '+s.score.toLocaleString('vi-VN')+' điểm · chuỗi tốt nhất '+s.best+(autoplay?' · sắp vào trận mới':''));
    if(autoplay)write('fightAutoCue','Chuyển trận…');
  }
  function switchRun(nextAuto,nextPractice){
    if(autoplay===nextAuto && practice===nextPractice)return;
    const now=performance.now();
    if(started)bouts.set(driveKey(),{round:s.round,hp:s.hp,enemy:s.enemy,score:s.score,practiceScore:s.practiceScore,
      best:s.best,mode:s.mode,won,clear:Math.max(0,s.clearAt-now),again:Math.max(0,againAt-now)});
    autoplay=nextAuto;practice=nextPractice;clock.setPractice(practice);
    $('fightAuto').setAttribute('aria-pressed',String(autoplay));
    $('fightManual').setAttribute('aria-pressed',String(!autoplay));
    $('fightHands').hidden=autoplay;$('fightAutoCue').hidden=!autoplay;
    $('fightPractice').setAttribute('aria-pressed',String(practice));
    write('fightPractice',practice?'Thoát tập':'Tập nhịp');
    if(!started)return;
    const held=bouts.get(driveKey());
    if(!held){resetRun();return;}
    clearMoves();setupRound(held.round,now);
    s.hp=held.hp;s.enemy=held.enemy;s.score=held.score;s.practiceScore=held.practiceScore;s.best=held.best;s.chain=0;
    if(held.mode==='end')finish(held.won,held.again);
    else if(held.mode==='clear'){s.mode='clear';s.clearAt=now+held.clear;tell('PHÁ GIÁP!',now);}
    updateHud();
  }
  function add(points,src){s.score+=points;if(src==='practice')s.practiceScore+=points;}
  function damage(n,now){
    s.enemy=Math.max(0,s.enemy-n);s.foeHitAt=now;
    if(!s.enemy && s.mode==='fight'){
      s.mode='clear';s.clearAt=now+1000;
      tell(s.round===2?'HẠ MÀN!':'PHÁ GIÁP!',now);clearGrid();
    }
  }
  function input(kind,cue=null,now=performance.now()){
    // Only a frame-owned cue drives the performer; manual taps cannot contaminate its score.
    if(!started||s.mode!=='fight'||document.hidden||sheet?.open||autoplay!==Boolean(cue))return;
    if(cue && (!s.grid?.locked || cue.epoch!==s.grid.epoch || cue.source!==s.grid.source || cue.done))return;
    if(kind==='H'){if(now-lastStrike<200)return;lastStrike=s.hitAt=now;}
    else{if(now-lastEvade<185)return;lastEvade=s.dodgeAt=now;}
    let closest=cue;
    if(!cue && s.grid?.locked && s.grid.source!=='waiting'){
      for(const n of s.notes)if(n.kind===kind && !n.done && (!closest||Math.abs(now-n.timeMs)<Math.abs(now-closest.timeMs)))closest=n;
    }
    const result=closest?clock.judge(closest.timeMs,now,closest.epoch):null;
    if(result && result.grade!=='Miss' && Number.isFinite(result.points) && result.points>0){
      closest.done=true;closest.caught=true;
      s.chain=now-lastCatch<2500?s.chain+1:1;lastCatch=now;s.best=Math.max(s.best,s.chain);
      const perfect=result.grade==='Perfect', finisher=s.chain%3===0;
      const grade=perfect?'Chuẩn phách':result.grade==='Great'?'Rất khớp':'Đúng nhịp';
      tell(finisher?'LIÊN HOÀN ×'+s.chain:grade+' · '+(kind==='H'?'Đánh':'Né'),now);
      if(perfect)s.perfectAt=now;
      if(finisher)s.specialAt=now;
      add(Math.round(result.points)+(finisher?120:0),closest.source);
      // Let the robot's phrase breathe in exhibition. Dodging a wave alone doesn't break armor.
      const amount=cue?(kind==='H'?2:0)+(finisher?2:0):(kind==='H'?(perfect?4:3):1)+(finisher?4:0);
      if(amount)damage(amount,now);
      if(cue)write('fightAutoCue',finisher?'✦  Cú xoáy liên hoàn':kind==='E'?'»  Lướt qua sóng':'✦  Đánh vào giáp');
    } else if(!cue && kind==='H'){
      // A physical move is never rejected just because the music is absent.
      add(5,s.grid?.source);damage(1,now);
    }
    updateHud();
  }
  function bindAction(el,kind){
    el.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();input(kind);}});
    el.addEventListener('click',e=>{if(e.detail===0)input(kind);});
  }
  bindAction($('fightHit'),'H');bindAction($('fightEvade'),'E');
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,aside,dialog'))return;
    const kind={KeyA:'H',KeyD:'E',ArrowLeft:'H',ArrowRight:'E'}[e.code];
    if(kind && !autoplay && started && s.mode==='fight'){e.preventDefault();input(kind);}
  });
  // Lead the dodge slightly and land weightier strikes nearer the click. Use the actual
  // frame time for grading: a dropped frame never rewinds time or farms overdue cues.
  const strikeOffsets=[9,34,-19,48,-8,16,39,4],evadeOffsets=[-53,-37,-65,-27];
  function perform(now){
    if(!autoplay||sheet?.open)return;
    for(const n of s.notes){
      if(n.done||n.kind==='-'||n.attempted)continue;
      const offsets=n.kind==='E'?evadeOffsets:strikeOffsets;
      const idx=(n.index+s.round+offsets.length)%offsets.length;
      if(now<n.timeMs+offsets[idx])break;
      n.attempted=true;
      if(now-n.timeMs<=115){input(n.kind,n,now);break;}
    }
  }
  function rail(grid,now){
    if(epoch!==grid.epoch || grid.source!==source){clearGrid();epoch=grid.epoch;source=grid.source;}
    s.grid=grid;
    const locked=grid.locked && grid.source!=='waiting';
    const badge=grid.source==='practice'?'Nhịp tập':grid.source==='chart'?'Bản nhịp':locked?'Theo nhạc':'Chờ nhịp · tự do';
    if(badge!==lastRoundHint){
      write('fightSource',badge);lastRoundHint=badge;
      if(autoplay)write('fightAutoCue',locked?'Vào phách':'Chờ phách nhạc');
    }
    if(!locked){s.notes.length=0;origin=null;return;}
    if(now>=refresh){
      refresh=now+65;
      const next=clock.upcoming(7,0);
      const lead=Math.min(330,Math.max(180,grid.periodMs*.72));
      for(const e of next){
        if(e.epoch!==grid.epoch||e.source!==grid.source)continue;
        const known=s.notes.find(n=>n.id===e.id);
        if(known){if(!known.done && known.timeMs-now>lead)known.timeMs=e.timeMs;continue;}
        if(e.timeMs<now+lead || s.notes.length>=12)continue; // No surprise attacks on newly acquired lock.
        if(origin===null)origin=e.index;
        const seq=s.profile.coda && s.enemy<=s.profile.hp/2?s.profile.coda:s.profile.pattern;
        const k=((e.index-origin)%seq.length+seq.length)%seq.length,kind=seq[k];
        s.notes.push({id:e.id,epoch:e.epoch,index:e.index,timeMs:e.timeMs,source:e.source,kind,done:false,caught:false});
      }
      s.notes.sort((a,b)=>a.timeMs-b.timeMs);
    }
    perform(now);
    if(s.mode!=='fight')return;
    for(const n of s.notes){
      if(n.done||now<n.timeMs+185)continue;
      n.done=true;
      if(n.kind==='E'){
        s.shockAt=now;
        // An ordinary dodge has real invulnerability, even just outside the scoring window.
        if(s.dodgeAt>=n.timeMs-205 && s.dodgeAt<=n.timeMs+180){tell('Lướt qua',now);continue;}
        s.hp=Math.max(0,s.hp-1);s.hurtAt=now;s.chain=0;tell('Sóng chạm!  » Né ở vạch',now);updateHud();
        if(!s.hp){finish(false);return;}
      } else if(n.kind==='H'){s.chain=0;}
    }
    while(s.notes.length && s.notes[0].timeMs<now-380)s.notes.shift();
  }
  function schedule(){if(!nextFrame && started && !document.hidden)nextFrame=requestAnimationFrame(frame);}
  function frame(now){
    nextFrame=0;if(!started||document.hidden)return;
    const dt=prev===null?0:Math.min(.07,Math.max(0,(now-prev)/1000));prev=now;
    if(dirty){dirty=false;art.resize(world.clientWidth,world.clientHeight);}
    const raw=window.fjordOutput?.sample?.()??null;
    const f=music.update(raw,dt,now/1000),grid=clock.update(raw,f,now);
    if(s.mode==='clear'&&now>=s.clearAt){
      if(s.round===2)finish(true);
      else{s.hp=Math.min(4,s.hp+1);setupRound(s.round+1,now);}
    }
    if(s.mode==='end' && autoplay && againAt && now>=againAt)resetRun();
    if(s.mode==='fight'){
      if(sheet?.open){clearGrid();epoch=null;source='';}
      else rail(grid,now);
    }
    art.paint(s,f,now);
    schedule();
  }
  $('fightAuto').onclick=()=>switchRun(true,practice);
  $('fightManual').onclick=()=>switchRun(false,practice);
  $('fightPractice').onclick=()=>switchRun(autoplay,!practice);
  $('fightAgain').onclick=resetRun;
  $('fightRestore').onclick=()=>{document.body.classList.remove('cinema');dirty=true;};
  $('gameCanvas').onclick=()=>{if(started && !sheet?.open){document.body.classList.toggle('cinema');dirty=true;}};
  if('ResizeObserver' in window)new ResizeObserver(()=>{dirty=true}).observe(world);
  addEventListener('resize',()=>{dirty=true;});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(nextFrame);nextFrame=0;prev=null;clock.reset();clock.setPractice(practice);clearGrid();epoch=null;source='';}
    else{prev=null;dirty=true;schedule();}
  });
  window.startChillMode=()=>{
    if(started)return;started=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;
    world.hidden=$('fightPractice').hidden=$('deck').hidden=false;resetRun();schedule();
  };
})();
