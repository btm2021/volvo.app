// One static photographic bed. The transparent canvas paints only moving animals,
// a small pool of bubbles/food, and two small precomputed caustic stamps.
(() => {
  'use strict';
  const $ = name => document.getElementById(name);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d'), motion = window.FjordMusicMotion.create(), sound = motion.frame;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const atlas = new Image(); atlas.decoding = 'async';
  const CELL = 156, rows = [0,136,300], heights = [68,82,152], tau = Math.PI*2;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const glide = (v,to,dt,k) => v+(to-v)*(1-Math.exp(-dt*k));
  let rand = 34123;
  const noise = () => (rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296;
  let W=1,H=1,unit=1,clock=0,walk=0,shoalPhase=0,angelPhase=0;
  let running=false,request=0,next=0,last=0,lastFeed=-10,cloud=0,pearlClock=2,airRest=0;
  // Each observed onset gets its own moving front. Reuse the pool at any tempo;
  // neither fish behaviour nor bubble emission can suppress the first bright frame.
  const fronts=Array.from({length:4},()=>({t:1,amp:0,side:0}));
  let frontSlot=0;
  let surface,pearl,pausedNotes=false;

  // SVG geometry, tail poses and fish facing directions have already been rendered offline.
  // Fish stay in depth order, so no sort, SVG hydration or per-frame atlas generation.
  const fish=[];
  function hatch(kind,n,origin,depth) {
    for(let i=0;i<n;i++){
      const p=i*2.399963+kind, spread=Math.sqrt((i+.35)/n);
      fish.push({kind,x:origin+Math.cos(p)*spread*.16,y:.47+Math.sin(p)*spread*.07,
        ox:Math.cos(p)*spread*.17,oy:Math.sin(p)*spread*.076,seed:noise()*tau,
        vx:0,vy:0,face:i%2?-1:1,tail:noise()*6,depth:depth+.12*noise(),turn:1,
        len:(kind===0?.091:kind===1?.108:.197)*(.88+.21*noise())});
    }
  }
  hatch(1,3,.60,.61); hatch(0,7,.40,.76); hatch(2,1,.65,.99);
  const food=Array.from({length:8},()=>({on:false,x:0,y:0,t:0,p:0}));
  const air=Array.from({length:16},()=>({on:false,x:0,y:0,t:0,s:0,p:0,hot:false}));
  let feeding=false;
  function bubble(x,y,hot){
    for(const b of air) if(!b.on){
      b.on=true;b.x=x;b.y=y;b.t=0;b.s=.65+noise()*.84;b.p=noise()*tau;b.hot=hot;break;
    }
  }
  function stamp(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;return el;
  }
  // Reflected filaments and air highlights are textures, not screen-sized gradients.
  function makeTextures(){
    surface=stamp(166,62);
    const c=surface.getContext('2d'), im=c.createImageData(surface.width,surface.height), d=im.data;
    for(let y=0;y<62;y++)for(let x=0;x<166;x++){
      const u=x/165,v=y/61;
      const edge=Math.min(1,u*10,(1-u)*7)*Math.sin(Math.PI*v);
      const a=Math.sin(8*u+4*v+1.7*Math.sin(6*v-4*u))+
              .7*Math.sin(15*u-7*v+.8*Math.sin(3*u+11*v));
      const line=Math.exp(-19*a*a);
      const i=(y*166+x)*4;
      d[i]=167+Math.round(u*30);d[i+1]=223+Math.round(u*16);d[i+2]=206-Math.round(v*24);
      d[i+3]=Math.round(192*edge*(.11+line*.89));
    }
    c.putImageData(im,0,0);
    pearl=stamp(18,18);const q=pearl.getContext('2d');
    q.lineWidth=1.25;q.strokeStyle='rgba(205,239,228,.72)';q.beginPath();q.arc(9,9,6.6,0,tau);q.stroke();
    q.fillStyle='rgba(241,255,235,.93)';q.beginPath();q.ellipse(7,5.8,2.05,1.15,-.38,0,tau);q.fill();
  }
  function fit(){
    if(!ctx)return;
    W=Math.max(1,canvas.clientWidth);H=Math.max(1,canvas.clientHeight);
    // Physical resolution cap, also effective on very dense portrait Automotive displays.
    const ratio=Math.min(1,window.devicePixelRatio||1,Math.sqrt(540000/(W*H)));
    const pw=Math.max(1,Math.round(W*ratio)),ph=Math.max(1,Math.round(H*ratio));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
    ctx.setTransform(pw/W,0,0,ph/H,0,0);ctx.imageSmoothingEnabled=true;
    unit=clamp(Math.sqrt(W*H),305,1050);
    if(!running)paint();
  }
  function feed(x,y){
    if(!running)return;
    if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return}
    if(clock-lastFeed<.42)return;
    lastFeed=clock;let n=0;
    for(const bit of food)if(!bit.on&&n<4){
      bit.on=true;bit.x=clamp(x+(noise()-.5)*.05,.04,.96);bit.y=clamp(y+(noise()-.5)*.02,.14,.75);
      bit.t=0;bit.p=noise()*tau;n++;
    }
  }
  function step(dt,now){
    const raw=window.fjordOutput?.sample();
    motion.update(raw,dt,now); // Same shared motion frame for fish, light and air.
    const mid=sound.mid,high=sound.high,damper=reduced.matches?.45:1;
    clock+=dt;walk+=dt*damper;
    for(const wave of fronts)wave.t=Math.min(1,wave.t+dt/.82);
    if(sound.beat){
      const wave=fronts[frontSlot];wave.t=0;wave.amp=sound.beatStrength;
      wave.side=(frontSlot%2)*2-1;frontSlot=(frontSlot+1)%fronts.length;
    }
    airRest=Math.max(0,airRest-dt); // Pool emission only; surface glints see every attack.
    const highHit=sound.highAttack>.065 && !airRest;
    pearlClock-=dt*(.6+.55*high);
    if(pearlClock<=0){bubble(.72+(noise()-.5)*.23,.73+noise()*.055,false);pearlClock=1.45+noise()*1.4}
    if(highHit){
      airRest=.23;const x=.51+noise()*.37;
      for(let i=0;i<(reduced.matches?2:4);i++)bubble(x+(noise()-.5)*.06,.67+noise()*.08,true);
    }
    for(const b of air)if(b.on){
      b.t+=dt;b.y-=dt*(.042+.018*b.s+(b.hot?.021+.04*high:0));b.x+=Math.sin(b.p+b.t*2.1)*dt*.0035;
      if(b.y<.055||b.t>10)b.on=false;
    }
    feeding=false;
    for(const b of food)if(b.on){
      b.t+=dt;b.y+=dt*.022;b.x+=dt*.004*Math.cos(b.t*1.7+b.p);
      if(b.y>.90||b.t>8)b.on=false;else feeding=true;
    }
    // A steady mid band genuinely changes group spacing, speed and depth. A kick adds
    // short acceleration without making the ornamental fish dart around the frame.
    const drive=sound.pulse,squeeze=1-.57*mid;
    cloud=glide(cloud,mid,dt,3.3);
    shoalPhase+=dt*(.173+.105*mid+.115*drive)*damper;
    angelPhase+=dt*(.075+.025*mid)*damper;
    const sx=.46+.34*Math.sin(shoalPhase-.34),sy=.46+.10*Math.sin(shoalPhase*1.47+.1)-.055*cloud;
    const rx=.53+.28*Math.sin(shoalPhase*.7+1.5),ry=.52+.105*Math.cos(shoalPhase*.82+1.5);
    const ax=.54+.28*Math.sin(angelPhase+.26),ay=.37+.12*Math.cos(angelPhase*1.21+.8);
    for(const f of fish){
      const k=f.kind;
      let tx=(k===0?sx:k===1?rx:ax)+(k===2?0:f.ox*squeeze)+.012*Math.sin(walk*.53+f.seed);
      let ty=(k===0?sy:k===1?ry:ay)+(k===2?0:f.oy*squeeze)+.013*Math.cos(walk*.77+f.seed);
      let aim=null,dmin=.30*.30,wScale=W/H;
      if(feeding)for(const b of food)if(b.on){
        const dx=(b.x-f.x)*wScale,dy=b.y-f.y,dd=dx*dx+dy*dy;
        if(dd<dmin){dmin=dd;aim=b}
      }
      if(aim){tx=aim.x;ty=aim.y;if(dmin<.016*.016)aim.on=false}
      const kx=k===2?.64:1.45+.34*mid;
      f.vx=glide(f.vx,clamp((tx-f.x)*kx,-.19,.19),dt,aim?5:2.5);
      f.vy=glide(f.vy,clamp((ty-f.y)*kx,-.15,.15),dt,2.7);
      f.x=clamp(f.x+dt*f.vx,.045,.955);f.y=clamp(f.y+dt*f.vy,.10,.87);
      if(Math.abs(f.vx)>.006&&Math.sign(f.vx)!==f.face){f.face=Math.sign(f.vx);f.turn=.52}
      f.turn=Math.min(1,f.turn+dt*1.4);
      f.tail=(f.tail+dt*(k===2?4.2:7.2)*(1+Math.abs(f.vx)*5+.88*drive+.40*mid)*damper)%6;
    }
  }
  function paint(){
    if(!ctx)return;
    ctx.clearRect(0,0,W,H);
    const lo=sound.bass,mi=sound.mid,hi=sound.high,soft=reduced.matches?.46:1;
    if(surface){
      // Shallow-water light moves continuously with lows. Each kick starts lit at
      // t=0, then slides across the rock face; no half-second swell before impact.
      if(lo>.012||hi>.025||sound.pulse>.015){
        ctx.globalAlpha=Math.min(.57,.30*lo+.15*hi+.26*sound.pulse)*soft;
        ctx.drawImage(surface,W*(.055+.030*Math.sin(walk*.55)),H*(.025+.023*lo),W*.82,H*(.135+.073*lo));
      }
      for(const w of fronts)if(w.t<1){
        const u=w.t,q=1-u,side=w.side;
        ctx.globalAlpha=(.30+.45*w.amp)*q*q*soft;
        const offset=(side<0?.34:.10)+side*(.12*u);
        ctx.drawImage(surface,W*offset,H*(.41+.23*u),W*(.42+.19*u),H*(.12+.07*u));
      }
      // Seven slivers in the surface, never a synthetic 40-column equalizer.
      // With a detailed stream each uses distinct measured bins, bass to treble.
      if(hi+sound.shimmer>.035 || sound.detail){
        const bins=sound.detail?.bands;
        ctx.lineCap='round';ctx.lineWidth=Math.max(.8,unit*.0018);
        ctx.strokeStyle='#d8f3d9';
        for(let i=0;i<7;i++){
          const v=bins?bins[3+i*6]:hi,w=(.64*v+.46*sound.shimmer)*soft;
          if(w<.025)continue;
          const x=W*(.13+i*.106+.019*Math.sin(walk*.9+i)),y=H*(.12+.026*Math.sin(i*2+walk*.46));
          const len=W*(.012+.048*v);
          ctx.globalAlpha=Math.min(.52,w*.56);ctx.beginPath();ctx.moveTo(x,y);
          ctx.quadraticCurveTo(x+len*.48,y-H*(.003+.010*v),x+len,y-H*.002);ctx.stroke();
        }
      }
    }
    if(atlas.complete&&atlas.naturalWidth){
      for(const f of fish){
        const k=f.kind,sh=heights[k],len=Math.min(.235*W,unit*f.len);
        // A tiny synchronized tail-kick is visible before the slow school steering
        // catches up. Fish silhouettes stay anchored in the water, not on a HUD.
        const flick=soft*sound.pulse*(k===2?.48:1)*(.74+.20*Math.sin(f.seed));
        const x=f.x*W+f.face*len*.10*flick;
        const y=f.y*H-len*(.050*flick+.020*mi*Math.sin(f.seed));
        const wide=len*f.turn*(1+.045*flick);
        ctx.globalAlpha=Math.min(1,f.depth);
        ctx.drawImage(atlas,(f.tail|0)*CELL,rows[k]+(f.face<0?sh:0),CELL,sh,
          x-wide*.5,y-len*sh/CELL*.5,wide,len*sh/CELL);
      }
    }
    if(pearl)for(const b of air)if(b.on){
      const r=Math.max(3,unit*.010*b.s)*(b.hot?1.16:1);
      ctx.globalAlpha=Math.min(1,(b.hot?.78:.46)+soft*(.18*hi+.22*sound.shimmer))*
        Math.min(1,b.t*4,Math.max(0,(b.y-.05)*13));
      ctx.drawImage(pearl,b.x*W-r/2,b.y*H-r/2,r,r);
    }
    ctx.globalAlpha=1;
    if(feeding){
      const r=Math.max(2,unit*.0047);
      for(const b of food)if(b.on){
        const x=b.x*W,y=b.y*H;ctx.fillStyle='#916341';ctx.fillRect(x,y,r,r*.75);
        ctx.fillStyle='#edc788';ctx.fillRect(x,y,r*.72,Math.max(1,r*.27));
      }
    }
  }
  function tick(now){
    request=0;
    if(!running||pausedNotes||document.hidden)return;
    // Keep fractional deadlines: 24/30 fps on a 60 Hz display without the
    // old 36 Hz threshold accidentally changing cadence every other frame.
    if(!next||now+.5>=next){
      const cadence=reduced.matches?18:30, interval=1000/cadence;
      const dt=last?Math.min(.10,(now-last)/1000):1/cadence;
      next=next?next+Math.max(1,Math.floor((now-next)/interval)+1)*interval:now+interval;
      last=now;step(dt,now/1000);paint();
    }
    request=requestAnimationFrame(tick);
  }
  function syncLoop(){
    if(request){cancelAnimationFrame(request);request=0}
    last=next=0;
    if(ctx&&running&&!pausedNotes&&!document.hidden)request=requestAnimationFrame(tick);
  }
  const notes=$('aqNotes');
  $('aqInfo').onclick=()=>{notes.showModal();pausedNotes=true;syncLoop()};
  $('aqClose').onclick=()=>notes.close();
  notes.addEventListener('close',()=>{pausedNotes=false;syncLoop()});
  window.startChillMode=()=>{
    if(running)return;
    running=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;$('deck').hidden=false;
    if(ctx)makeTextures();
    fit();syncLoop();
  };
  canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect();feed((e.clientX-r.left)/W,(e.clientY-r.top)/H)});
  canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();feed(.5,.46)}});
  document.addEventListener('visibilitychange',syncLoop);
  window.addEventListener('resize',fit);
  atlas.onload=()=>{if(!running)paint()};atlas.src='apps/aquarium/assets/shoal.webp';
  fit(); // Static welcome frame: no animation loop or FFT polling behind the invitation.
})();
