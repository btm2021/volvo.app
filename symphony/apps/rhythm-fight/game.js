// A travelling mask-theatre duel, not a rhythm test. Footwork, throws, guard
// fatigue, dodges and rounds have a life of their own. Sound changes the play,
// never authorizes it. There is no tempo clock and the game owns no transport.
(()=>{
  'use strict';
  const $=id=>document.getElementById(id),world=$('fightWorld'),canvas=$('gameCanvas');
  const art=window.FjordDuelArt.create(canvas);
  const music=window.FjordMusicMotion.create();
  const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,u)=>a+(b-a)*u;
  const scenes=['Mái ngói cuối chiều','Bến nước đèn lồng','Vườn trăng xanh'];
  const numerals=['I','II','III'];
  const fighter=(i)=>({i,x:i?.73:.27,v:0,dir:i?-1:1,guard:1,armor:3,phase:i*2.7,launch:0,parry:0,evade:0,stagger:0,glint:0,step:0});
  const s={fighters:[fighter(0),fighter(1)],act:0,time:0,actTime:0,bout:0,pass:0,disc:null,turn:0,serve:.48,
    rings:[],sparks:[],tap:0,impact:0,breakTime:0,lastBass:-2,lastHigh:-2};
  let raf=0,prev=null,dirty=true;
  function emit(x,y,kind,power,dir=1){
    if(s.rings.length>=12)s.rings.shift();
    s.rings.push({x,y,kind,p:0,power,dir});
    if(kind!=='bass'&&kind!=='wind'){
      const count=kind==='hit'?9:6;
      for(let i=0;i<count;i++){
        if(s.sparks.length>=65)s.sparks.shift();
        const theta=(i/count)*6.283+Math.random()*.39;
        s.sparks.push({x,y,dx:Math.cos(theta)*(.07+.03*Math.random()),dy:Math.sin(theta)*(.75+Math.random()*.43),p:0,kind});
      }
    }
  }
  function stage(){
    s.breakTime=0;s.bout++;s.act=s.bout%3;s.actTime=0;s.disc=null;s.pass=0;s.turn=s.bout%2;s.serve=.55;
    for(const p of s.fighters){p.armor=3;p.guard=.86;p.stagger=0;}
    $('fightAct').textContent='HỒI '+numerals[s.act];$('fightPlace').textContent=scenes[s.act];dirty=true;
  }
  function pitch(from,old,f){
    const p=s.fighters[from],to=s.fighters[1-from];
    const counter=!!old;
    s.pass=counter?s.pass+1:0;p.launch=1;p.v+=p.dir*.21;
    const salt=s.pass+s.act+s.bout+(from?1:2);
    const high=salt%5===2;
    const duration=limit(.96-s.pass*.064-(f.active?f.energy*.13:0)+(high?.15:0),.47,1.13);
    const x0=counter?old.x:p.x+p.dir*art.reach();
    const y0=counter?old.y:.54;
    const y1=high?.87:salt%3===1?.32:.61;
    s.disc={from,to:to.i,t:0,duration,x0,y0,y1,high,x:x0,y:y0,trail:[],decision:null,strength:old?old.strength*.6:0,spin:salt%2?1:-1};
  }
  function answer(b,def,f){
    // The incoming height, current stamina and return speed determine whether
    // to catch it, jump it, or get pushed back. Mid/high energy affords a parry.
    const aid=(s.tap>0&&def.i===0),lift=f.active?f.high*.15+f.shimmer*.14:0;
    const pressure=.31+s.pass*.11+b.strength*.16+(1/b.duration-1)*.09;
    if(aid || def.guard+lift+def.glint*.24>=pressure){b.decision='parry';def.parry=.72;}
    else if(b.y1<.51 && def.guard>.19 || b.high && def.guard>.28 && (s.pass+s.act)%2){
      b.decision='evade';def.evade=1;
    }else b.decision='hit';
  }
  function connect(b,f){
    const p=s.fighters[b.to];
    if(b.decision==='parry'){
      const assist=s.tap>0&&p.i===0;
      p.guard=Math.max(.06,p.guard-(assist?.16:.32));p.parry=1;
      emit(b.x,b.y,'parry',assist?1:.64+p.guard*.2,p.dir);pitch(p.i,b,f);
    }else if(b.decision==='evade'){
      p.guard=Math.max(.04,p.guard-.15);s.turn=p.i;s.serve=.46;
      // Let the missed disc sail past the silhouette rather than disappearing.
      b.decision='out';b.exitX=b.x;b.exitY=b.y;b.t=0;b.duration=.26;
    }else{
      p.armor--;p.stagger=1;p.v-=p.dir*.52;p.guard=.79;s.impact=1;
      emit(b.x,b.y,'hit',.78+b.strength*.25,-p.dir);
      if(!p.armor)s.breakTime=1.12;
      s.disc=null;s.turn=p.i;s.serve=.70;
    }
  }
  function step(dt,f){
    s.time+=dt;s.actTime+=dt;s.tap=Math.max(0,s.tap-dt);s.impact=Math.max(0,s.impact-dt*3);
    if(s.breakTime>0){s.breakTime-=dt;if(s.breakTime<=0)stage();}
    if(s.actTime>46&&!s.breakTime){s.breakTime=.85;s.disc=null;}
    const mid=f.active?f.mid:0,energy=f.active?f.energy:0;
    if(f.active && f.beat && s.time-s.lastBass>.17){
      s.lastBass=s.time;const force=limit(f.beatStrength,.2,1);
      const from=s.fighters[s.disc?.from??s.turn];
      emit(from.x,.10,'bass',force,from.dir);
      if(s.disc && s.disc.decision!=='out')s.disc.strength=Math.max(s.disc.strength,force);
      else if(!s.breakTime)s.serve=Math.min(s.serve,.08);
    }
    for(const p of s.fighters){
      const isD=s.disc?.to===p.i, prox=isD?Math.min(1,s.disc.t):0;
      p.step+=dt*(2.85+mid*1.7);p.guard=Math.min(1,p.guard+dt*(.12+(isD?0:.035)));
      p.launch=Math.max(0,p.launch-2.8*dt);p.parry=Math.max(0,p.parry-3.2*dt);
      p.evade=Math.max(0,p.evade-1.65*dt);p.stagger=Math.max(0,p.stagger-2.45*dt);
      p.glint=Math.max(0,p.glint-dt*1.8);
      if(s.tap>.55 && p.i===0)p.parry=Math.max(.38,p.parry);
      const home=p.i?.73:.27,patrol=Math.sin(p.step+p.phase)*(.028+mid*.032);
      const aim=home+patrol+p.dir*(.078*p.launch-.058*p.stagger-.038*p.evade+(isD?.018*Math.sin(prox*Math.PI):.015*Math.sin(p.step*.65)));
      p.v+=(aim-p.x)*48*dt;p.v*=Math.exp(-dt*8);p.x=limit(p.x+p.v*dt,p.i?.53:.10,p.i?.90:.47);
    }
    const b=s.disc;
    if(b){
      b.trail.push([b.x,b.y]);if(b.trail.length>9)b.trail.shift();
      if(b.decision==='out'){
        b.t+=dt/b.duration;b.x=b.exitX+s.fighters[b.from].dir*.25*b.t;b.y=b.exitY-.18*b.t;
        if(b.t>=1)s.disc=null;
      } else {
        b.t+=dt/b.duration*(1+.20*b.strength);b.strength*=Math.exp(-dt*2.6);
        const u=Math.min(1,b.t),p=s.fighters[b.to];
        b.x=mix(b.x0,p.x+p.dir*art.reach(),u);
        b.y=mix(b.y0,b.y1,u)+Math.sin(u*Math.PI)*(b.high?.28:.13);
        if(f.active && f.highAttack>.13 && s.time-s.lastHigh>.22){
          s.lastHigh=s.time;p.glint=.40+.60*f.highAttack;
          emit(p.x+p.dir*art.reach(),.66,'treble',f.highAttack,p.dir);
          if(b.t>.64 && b.t<=1){b.decision='parry';p.parry=.87;}
        }
        if(!b.decision&&b.t>.72)answer(b,p,f);
        if(b.t>=1)connect(b,f);
      }
    }else if(!s.breakTime){s.serve-=dt*(1+energy*.17);if(s.serve<=0)pitch(s.turn,null,f);}
    for(let i=s.rings.length-1;i>=0;i--){const q=s.rings[i];q.p+=dt/(q.kind==='bass'?.7:.43);if(q.p>=1)s.rings.splice(i,1);}
    for(let i=s.sparks.length-1;i>=0;i--){const q=s.sparks[i];q.p+=dt/.43;q.x+=q.dx*dt;q.y+=q.dy*dt;q.dy-=dt*4.5;if(q.p>=1)s.sparks.splice(i,1);}
  }
  function tick(now){
    raf=0;if(document.hidden)return;
    const dt=prev===null?0:Math.min(.05,Math.max(0,(now-prev)/1000));prev=now;
    if(dirty){dirty=false;art.resize(world.clientWidth,world.clientHeight,s.act);}
    const f=music.update(window.fjordOutput?.sample?.()??null,dt,now/1000);
    step(dt,f);art.paint(s,f);
    if(s.time>7&&!$('fightHint').hidden)$('fightHint').hidden=true;
    raf=requestAnimationFrame(tick);
  }
  function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
  function assist(){
    if(s.breakTime||s.tap>.25)return;
    s.tap=.70;const p=s.fighters[0];p.parry=1;emit(p.x,.61,'guard',.57,p.dir);
    if(s.disc?.to===0 && s.disc.decision!=='out' && s.disc.t>.40)s.disc.decision='parry';
    $('fightHint').hidden=true;
  }
  canvas.addEventListener('pointerdown',e=>{if(e.button===0)assist();});
  $('fightRestore').onclick=()=>{document.body.classList.remove('cinema');dirty=true;};
  if('ResizeObserver'in window)new ResizeObserver(()=>{dirty=true;}).observe(world);
  addEventListener('resize',()=>{dirty=true;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;prev=null;}else{dirty=true;schedule();}});
  document.body.classList.add('chill');schedule();
})();
