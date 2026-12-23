// Performance director. The evergreen roll is a composed visual performance,
// never an estimate of the notes in a song. Received attacks are separate,
// explicit key strikes: an imminent tile is played early by at most 75 ms,
// otherwise a small contact hammer visibly strikes directly at the gold seam.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),canvas=$('pfCanvas'),stage=$('pfStage'),ctx=canvas.getContext('2d');
  const body=document.body,button=$('pfMusic'),art=window.PianoFlowStage,motion=window.FjordMusicMotion.create();
  const cap=(v,a,b)=>Math.min(b,Math.max(a,v)),damp=(x,y,hz,dt)=>x+(y-x)*(1-Math.exp(-hz*dt));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  // Each phrase is [arrival, lane, visible sustain, optional second lane].
  // These alternating answers, pairs and held rests are authored, not random
  // single-frame flashes. A whole phrase mirrors every two cycles.
  const phrases=[
    [[0,0],[.56,2],[1.08,1,.73],[1.72,3],[2.28,2],[2.72,0],[3.24,1,0,3],[3.86,2]],
    [[0,3,.78],[.67,1],[1.16,2],[1.65,0],[2.33,1,0,3],[2.94,2,.84],[3.77,0]],
    [[0,0,0,2],[.66,3],[1.17,2],[1.61,1],[2.17,0,.88],[2.77,3],[3.32,1],[3.76,2]],
    [[0,2],[.45,1],[.93,3,.94],[1.72,0],[2.19,2],[2.78,1,0,3],[3.44,0,.55]],
    [[0,1,.91],[.61,0],[1.13,3],[1.60,2],[2.28,0,0,2],[2.91,3],[3.45,1,.53]],
    [[0,3],[.47,1],[1.05,2,0,0],[1.63,3],[2.23,1,.84],[2.94,2],[3.55,0]],
    [[0,2,.79],[.55,1],[1.13,3],[1.70,0,0,2],[2.37,3,.71],[3.01,1],[3.49,2],[3.90,0]],
    [[0,1,0,3],[.59,0],[1.06,2,.84],[1.73,1],[2.27,3],[2.76,2],[3.30,0,.82]]
  ];
  const program=[0,1,2,3,4,5,6,7,3,0,5,2],bar=4.44;
  let notes=[],motes=[],ornaments=[],time=0,flow=0,speed=1,plan=0,pulse=0,tickId=0,prior=null,lastP=-Infinity,lastT=-Infinity,
    serial=0,dpr=0,w=0,h=0,pressureScan=0;
  const fingers=new Map(),keys=Array.from({length:4},()=>({press:0,shine:0,autoUntil:-1,manual:0,last:-10}));
  const s={notes,keys,motes,ornaments,flow,time,speed,look:1.74,m:motion.frame,reduce:reduce.matches,pulse};
  function add(lane,at,duration,pair){
    notes.push({lane,at,end:at+duration,hold:duration>0,double:pair,hit:false,hitTime:-10,power:0});
  }
  function planRoll(){
    while(.12+plan*bar<=flow+s.look+.28){
      const origin=.12+plan*bar,phrase=phrases[program[plan%program.length]],mirror=((Math.floor(plan/12)+Math.floor(plan/4))%2)!==0;
      const place=k=>mirror?3-k:k;
      for(const [at,k,length=0,b] of phrase){
        add(place(k),origin+at,length,b!=null);if(b!=null)add(place(b),origin+at,0,true);
      }
      plan++;
    }
  }
  function dust(lane,strong,type=0){
    const count=type?4+(strong>.72?2:0):1+(strong>.75?1:0);
    for(let i=0;i<count&&motes.length<42;i++){
      const k=++serial,v=((k*37)%71)/70-.5;
      motes.push({lane,age:0,life:.30+((k*13)%17)/72,x:v*(type?.61:.38),
        drift:v*(type?.57:.23),height:(type?.43:.24)+((k*11)%13)/31,
        opacity:(type?.81:.54)*strong,tint:type===2?'#8ee1d2':type===1?'#f5c985':'#f4dfb2'});
    }
  }
  function strike(lane,end,power,kind=0){
    const k=keys[lane];
    // Initiate visible travel this very paint, including on the first FFT
    // packet. autoUntil is monotonic per key so a tap cannot cut a held note.
    k.press=Math.max(k.press,.53+.20*power);k.shine=Math.max(k.shine,power);k.last=time;
    k.autoUntil=Math.max(k.autoUntil,end);dust(lane,power,kind);
  }
  function play(n,power=0){
    if(n.hit)return;n.hit=true;n.hitTime=time;n.power=Math.max(power,n.power);
    strike(n.lane,n.hold?n.end:flow+.115,Math.min(1,(n.double?.84:.66)+power*.29),power>.15?1:0);
  }
  function genuine(kind,power,preferred){
    // Prefer an already-visible appropriate tile about to meet the line.
    // If just struck during this frame, reinforce its real contact once.
    let best=null,error=Infinity;
    for(const n of notes){
      if(!preferred.includes(n.lane))continue;
      const gap=n.at-flow;
      if(n.hit){
        if(!n.realAccent&&time-n.hitTime<=.063&&gap>=-.095&&Math.abs(gap)<error){best=n;error=Math.abs(gap)}
      }else if(gap>=0&&gap<=.075*speed&&gap<error){best=n;error=gap}
    }
    let k;
    if(best){
      k=best.lane;
      if(!best.hit){const length=best.end-best.at;best.at=flow;best.end=flow+length;play(best,power)}
      best.power=Math.max(best.power,power);best.realAccent=true;keys[k].shine=Math.max(keys[k].shine,power);
    }else{
      // Choose a free voice first: a real high ornament should not cut a slow
      // held bass. No note is back-dated or dropped from the authored roll.
      const rotating=pressureScan++%preferred.length;
      k=preferred[rotating];
      for(let i=1;i<preferred.length;i++){
        const alt=preferred[(i+rotating)%preferred.length],a=keys[alt],b=keys[k];
        if((b.autoUntil>flow&&a.autoUntil<=flow)||(a.autoUntil<=flow&&a.last<b.last))k=alt;
      }
      strike(k,flow+(.075+.055*power)*speed,.64+.32*power,kind===2?2:1);
    }
    ornaments.push({lane:k,age:0,kind,power,life:kind===0?.30:.22});
    if(ornaments.length>12)ornaments.shift();
    if(kind===0)pulse=Math.max(pulse,.30+.70*power);
  }
  function step(dt,m){
    time+=dt;s.reduce=reduce.matches;s.m=m;
    // Changes are continuous. Neither cue generation nor movement waits for
    // BPM, a song position, a source handshake or a new native attack.
    speed=damp(speed,1+.22*m.mid+.14*m.energy,3.5,dt);flow+=dt*speed;
    pulse*=Math.exp(-dt*3.6);planRoll();
    for(const n of notes)if(!n.hit&&flow>=n.at)play(n);
    if(m.beat)genuine(0,cap(m.beatStrength,0,1),[0,1]);
    if(m.midAttack>.15&&time-lastP>.17&&(!m.beat||m.midAttack>.56)){genuine(1,m.midAttack,[1,2]);lastP=time}
    if(m.highAttack>.15&&time-lastT>.16){genuine(2,m.highAttack,[3,2]);lastT=time}
    for(const k of keys){
      const down=k.manual>0||k.autoUntil>=flow;
      k.press=damp(k.press,down?1:0,down?29:12,dt);k.shine*=Math.exp(-dt*5.6);
    }
    for(const p of motes)p.age+=dt;
    for(const p of ornaments)p.age+=dt;
    notes=notes.filter(n=>!n.hit||(n.hold?flow<=n.end+speed*.12:time-n.hitTime<=.12));
    motes=motes.filter(p=>p.age<p.life);ornaments=ornaments.filter(p=>p.age<p.life);
    Object.assign(s,{flow,time,speed,pulse,notes,motes,ornaments});
  }
  function size(){
    const box=stage.getBoundingClientRect(),x=Math.max(1,Math.round(box.width)),y=Math.max(1,Math.round(box.height));
    const d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1250000/(x*y)));if(w===x&&h===y&&dpr===d)return;
    w=x;h=y;dpr=d;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
    ctx?.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);art.resize(w,h,d);
  }
  function tick(ts){
    tickId=0;if(document.hidden)return;
    const dt=prior==null?1/60:cap((ts-prior)*.001,0,.072);prior=ts;
    const raw=window.fjordOutput?.sample(),envelope=motion.update(raw,dt,ts*.001);
    step(dt,envelope);if(ctx)art.paint(ctx,s);tickId=requestAnimationFrame(tick);
  }
  function run(){
    if(tickId)cancelAnimationFrame(tickId);tickId=0;prior=null;
    if(!document.hidden)tickId=requestAnimationFrame(tick);
  }
  function touchDown(id,lane){
    if(lane<0||lane>3||fingers.has(id)||fingers.size>=12)return;
    fingers.set(id,lane);keys[lane].manual++;strike(lane,flow+.08,.90);
  }
  function touchUp(id){const lane=fingers.get(id);if(lane==null)return;fingers.delete(id);keys[lane].manual=Math.max(0,keys[lane].manual-1)}
  function release(){fingers.clear();for(const k of keys)k.manual=0}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;const b=canvas.getBoundingClientRect(),lane=art.laneAt(e.clientX-b.left,e.clientY-b.top);if(lane<0)return;
    e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}touchDown(e.pointerId,lane);
  });
  const up=e=>touchUp(e.pointerId);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('keydown',e=>{
    if(e.repeat)return;const k=['KeyA','KeyS','KeyD','KeyF'].indexOf(e.code);if(k<0)return;e.preventDefault();touchDown(e.code,k);
  });document.addEventListener('keyup',e=>touchUp(e.code));canvas.addEventListener('blur',release);
  window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{release();run()});
  window.addEventListener('pagehide',()=>{release();if(tickId)cancelAnimationFrame(tickId);tickId=0;prior=null});
  window.addEventListener('pageshow',e=>{if(e.persisted)run()});
  body.classList.add('piano-flow','chill');body.classList.toggle('pf-dock',!matchMedia('(max-height:420px)').matches);
  function dock(){
    const open=body.classList.contains('pf-dock')&&!body.classList.contains('cinema');
    button.setAttribute('aria-expanded',String(open));button.title=open?'Ẩn trình phát nhạc':'Mở trình phát nhạc';
  }
  button.onclick=()=>{const open=button.getAttribute('aria-expanded')==='true';body.classList.remove('cinema');body.classList.toggle('pf-dock',!open);dock()};
  new MutationObserver(dock).observe(body,{attributes:true,attributeFilter:['class']});dock();
  new ResizeObserver(size).observe(stage);window.addEventListener('resize',size);size();planRoll();run();
})();
