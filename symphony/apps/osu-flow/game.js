// Orbit Pulse. A self-directed cursor performs an original graphic score.
// The score is not the loaded song's beatmap. Live audio adds impulses and
// continuous force without ever delaying the next circle or owning playback.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),stage=$('osStage'),canvas=$('osCanvas'),ctx=canvas.getContext('2d'),
    art=window.OsuFlowStage,body=document.body,musicBtn=$('osMusic');
  const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,v)=>a+(b-a)*v,
    ease=(a,b,s,dt)=>mix(a,b,1-Math.exp(-s*dt)),smooth=p=>(p=clamp(p))*p*(3-2*p);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const P=(x,y)=>({x,y}),bound=p=>P(clamp(p.x,.075,.925),clamp(p.y,.08,.92));
  // Six scores, each written as two or three short combos. The comma-sized
  // hops belong to the same colour/number run; the sentence break is a long
  // cross-field flight. Repeat mirrored without a random teleport.
  const contours=[
    [[.14,.73],[.31,.57],[.50,.40],[.78,.19],[.87,.45],[.68,.70]],
    [[.81,.71],[.68,.53],[.20,.35],[.34,.18],[.56,.20],[.72,.38]],
    [[.15,.31],[.28,.48],[.46,.60],[.65,.58],[.82,.25],[.67,.41]],
    [[.27,.19],[.49,.23],[.68,.39],[.74,.76],[.52,.80],[.31,.61]],
    [[.14,.58],[.25,.35],[.66,.20],[.83,.42],[.71,.75],[.45,.77]],
    [[.78,.78],[.83,.56],[.71,.37],[.51,.29],[.17,.58],[.32,.76]]
  ];
  const groups=[[3,3],[2,4],[4,2],[3,3],[2,2,2],[4,2]];
  const pattern=[
    ['circle','circle','circle','slider','circle','circle'],
    ['circle','circle','circle','circle','circle','spinner'],
    ['circle','circle','circle','slider','circle','circle'],
    ['circle','circle','slider','circle','circle','spinner'],
    ['circle','circle','circle','slider','circle','circle'],
    ['circle','circle','circle','circle','slider','circle']
  ];
  const paletteRuns=[[1,0],[3,2],[0,1],[2,3],[1,2,0],[3,0]];
  function comboAt(phase,slot){let end=0;
    for(let line=0;line<groups[phase].length;line++){
      const n=groups[phase][line];if(slot<end+n)return {line,n,index:slot-end};end+=n;
    }
  }
  let motion=window.FjordMusicMotion.create(),flow=0,time=0,speed=.99,last=null,raf=0,
    alive=true,w=1,h=1,dpr=0,ratio=.8,stamp=0,nextTrack=0,track=undefined;
  const viz={bass:0,mid:0,high:0,energy:0,pulse:0,midPulse:0,highPulse:0,bands:null};
  const flightForce=[0,0,0]; // position has inertia; the light and sparks still attack immediately
  const cursor={x:.095,y:.83,angle:0,color:0,power:0,stretch:0,highTint:0,phase:'travel'};
  const s={time,flow,speed,section:0,reduce:reduced.matches,m:motion.frame,viz,cursor,trail:[],targets:[],hitFx:[]};
  const queue=[],lastHand=P(cursor.x,cursor.y);let counter=0,nextAt=.68,lastLeave=-.10,from=P(cursor.x,cursor.y),lastType='circle';
  const hi=new Float32Array(3),vol=new Float32Array(3),prev=new Float32Array(3),p40=new Float32Array(40),
    bs=new Float32Array(40),edges=new Float32Array(3),edgeAt=new Float64Array(3);
  let audible=false,detailWas=false;
  function earsReset(full=false){
    hi.fill(0);prev.fill(0);p40.fill(0);edges.fill(0);edgeAt.fill(-Infinity);
    audible=detailWas=false;
    if(full){flightForce.fill(0);vol.fill(0);bs.fill(0);viz.bands=null;viz.energy=viz.bass=viz.mid=viz.high=viz.pulse=viz.midPulse=viz.highPulse=0;}
  }earsReset(true);
  function drive(x,peak){return x<=.002?0:clamp((.65*Math.sqrt(x/Math.max(.070,peak))+.35*Math.sqrt(x))*clamp((x-.002)/.032));}
  function measured(m,r,dt){
    const valid=!!(r&&Number.isFinite(r.bass)&&Number.isFinite(r.mid)&&Number.isFinite(r.high));
    const input=[m.rawBass,m.rawMid,m.rawHigh],lift=[m.beat?m.beatStrength:0,m.midAttack,m.highAttack],fall=Math.exp(-dt*.23);
    edges.fill(0);
    for(let i=0;i<3;i++){
      const x=valid?clamp(input[i]):0;hi[i]=Math.max(x,hi[i]*fall);
      const val=drive(x,hi[i]),delta=valid&&audible?Math.max(0,x-prev[i]):0;
      vol[i]=ease(vol[i],val,val>vol[i]?48:9.5,dt);
      const rise=delta>Math.max(.009,hi[i]*.10)&&x>.013?clamp(delta/Math.max(.055,hi[i])*1.6+.13*val):0;
      if(valid&&((lift[i]>0&&time-edgeAt[i]>.064)||(rise>.17&&time-edgeAt[i]>.105))){
        edges[i]=clamp(Math.max(lift[i],rise));edgeAt[i]=time;
      }
      prev[i]=x;
    }
    audible=valid;viz.bass=vol[0];viz.mid=vol[1];viz.high=vol[2];viz.energy=.40*vol[0]+.35*vol[1]+.25*vol[2];
    const bins=m.detail&&r?.detail?.bands;
    if(bins?.length===40){
      for(let j=0;j<40;j++){const x=clamp(bins[j]);p40[j]=Math.max(x,p40[j]*fall);
        const level=drive(x,Math.max(p40[j],.48*hi[j<8?0:j<27?1:2]));
        bs[j]=detailWas?ease(bs[j],level,level>bs[j]?49:13,dt):level;
      }
      viz.bands=bs;detailWas=true;
    }else{viz.bands=null;detailWas=false;}
    // Fast attack, different decay lengths: a deep kick breathes; the metal
    // tip is a short colour strike; the vocal/instrument arc lingers between.
    viz.pulse=Math.max(viz.pulse*Math.exp(-dt*4.7),Math.sqrt(edges[0]));
    viz.midPulse=Math.max(viz.midPulse*Math.exp(-dt*5.3),Math.sqrt(edges[1]));
    viz.highPulse=Math.max(viz.highPulse*Math.exp(-dt*8.5),Math.sqrt(edges[2]));
  }
  function cubic(a,b,c,d,t){const f=1-t,aa=f*f*f,bb=3*f*f*t,cc=3*f*t*t,dd=t*t*t;
    return P(a.x*aa+b.x*bb+c.x*cc+d.x*dd,a.y*aa+b.y*bb+c.y*cc+d.y*dd);}
  const dist=(a,b)=>Math.hypot((a.x-b.x)*ratio,a.y-b.y);
  function arcSample(path,steps){
    const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+dist(path[i-1],path[i]));
    const span=Math.max(.0001,lengths.at(-1));let i=1;const out=[];
    for(let j=0;j<=steps;j++){
      const target=span*j/steps;while(i<lengths.length-1&&lengths[i]<target)i++;
      const a=path[i-1],b=path[i],p=clamp((target-lengths[i-1])/Math.max(.00001,lengths[i]-lengths[i-1]));out.push(P(mix(a.x,b.x,p),mix(a.y,b.y,p)));
    }return out;
  }
  function pointAlong(path,v){
    const at=clamp(v)*(path.length-1),i=Math.min(path.length-2,Math.floor(at)),p=at-i,a=path[i],b=path[i+1];return P(mix(a.x,b.x,p),mix(a.y,b.y,p));
  }
  function shape(t){
    const sx=t.x>.53?-1:1,sy=t.y>.52?-1:1,a=P(t.x,t.y);
    if(t.type==='slider'){
      // Two joined cubic pieces sharing a tangent. Longer rails read as a
      // single calligraphic S and are followed at constant physical distance.
      const wide=(t.id%2)===0,m=bound(P(t.x+sx*(wide?.25:.22),t.y+sy*(wide?.17:.20))),
        d=bound(P(t.x+sx*(wide?.47:.36),t.y+sy*(wide?.25:.34))),
        b=bound(P(t.x+sx*.11,t.y-sy*(wide?.14:.085))),
        tangent=P(sx*(wide?.067:.095),sy*.10),
        c=bound(P(m.x-tangent.x,m.y-tangent.y)),e=bound(P(m.x+tangent.x,m.y+tangent.y)),
        f=bound(P(d.x-sx*.042,d.y+sy*(wide?.15:.105))),raw=[];
      for(let j=0;j<=28;j++)raw.push(cubic(a,b,c,m,j/28));
      for(let j=1;j<=28;j++)raw.push(cubic(m,e,f,d,j/28));return arcSample(raw,40);
    }
    if(t.type==='spinner'){
      const rad=.168+.009*(t.id%3),rx=rad*Math.min(1,1/ratio),ry=rad*Math.min(1,ratio),start=t.id*.83,sgn=t.id%2?1:-1,
        turns=1.70+.22*(t.id%3),pts=[];
      for(let i=0;i<=104;i++){
        const p=i/104,theta=start+p*TAU*turns*sgn,
          // A wider outer flourish around the same physical center, then tuck in.
          amp=.72+.29*Math.sin(p*Math.PI)+.06*Math.sin(p*TAU);
        pts.push(P(a.x+rx*amp*Math.cos(theta),a.y+ry*amp*Math.sin(theta)));
      }return arcSample(pts,100);
    }return [];
  }
  const entry=t=>t.points.length?t.points[0]:t,exit=t=>t.points.length?t.points[t.points.length-1]:t;
  function reserve(){
    while(nextAt<flow+5){
      const id=counter++,slot=id%6,phrase=Math.floor(id/6),phase=phrase%6,xy=contours[phase][slot],
        mirrored=Math.floor(phrase/6)%2!==0,type=pattern[phase][slot],combo=comboAt(phase,slot);
      let x=mirrored?1-xy[0]:xy[0],y=xy[1];
      if(type==='spinner'){x=mix(x,.5,.38);y=mix(y,.5,.33);}
      const curl=Math.max(0,Math.cos(id*.63+.79))**8,
        lag=(-.009+.014*Math.sin(id*1.36)+(slot===3?.023:0)+curl*(.04+.10*(.5+.5*Math.cos(id*.57))))*(type==='circle'?1:.43);
      const duration=type==='slider'?1.14+.14*(id%3):type==='spinner'?1.51+.15*(id%2):combo.index+1===combo.n?.072:.046,
        t={id:id+1,type,x,y,r:type==='spinner'?.082:type==='slider'?.066:combo.index===0?.075:.070,
          number:combo.index+1,color:(paletteRuns[phase][combo.line]+Math.floor(phrase/6))%4,
          fromAt:lastLeave,from:P(from.x,from.y),points:[],at:0,pressAt:0,end:0,duration,
          combo:phrase*3+combo.line,first:combo.index===0,approach:0,progress:0,alpha:0,hit:false,active:false,line:null,done:false};
      t.points=shape(t);
      const span=dist(from,entry(t))/Math.min(1,ratio),isCross=t.first,
        gap=isCross?.60+.255*Math.min(1.15,span)+(lastType==='spinner'?.09:0):
          .255+.055*(combo.index%2)+.22*Math.min(1,span)+(type==='spinner'?.19:0);
      t.at=id?lastLeave+gap:.68;t.pressAt=t.at+lag;t.end=t.pressAt+duration;
      queue.push(t);const tail=exit(t);from=P(tail.x,tail.y);lastLeave=t.end;lastType=t.type;nextAt=t.end+.27;
    }
  }
  function emit(x,y,color,kind,band,grade,power,deltaMs=null){
    // Preserve the few actual words while preferring newer glints over old ones.
    if(s.hitFx.length>=22){const j=s.hitFx.findIndex(f=>!f.grade);s.hitFx.splice(j<0?0:j,1);}
    s.hitFx.push({id:++stamp,x,y,color,kind,band,grade,age:0,life:grade?.81:band==='bass'?.67:.48,power:clamp(power),deltaMs});
  }
  const gradeAt=n=>Math.abs(n)<=38?'Perfect':Math.abs(n)<=76?'Great':Math.abs(n)<=124?'Good':'Miss';
  function played(t){
    const delta=1000*(t.line===null?(flow-t.at)/Math.max(speed,.15):time-t.line),label=gradeAt(delta),p=entry(t);
    const grade=(t.id%3===1||label!=='Perfect'||t.type==='spinner')?label:null;
    t.hit=true;emit(p.x,p.y,t.color,'auto',t.type==='spinner'?'bass':t.type==='slider'?'mid':'high',grade,
      .32+.22*viz.energy+.23*viz.bass+.21*viz.high,grade?Math.round(delta):null);
  }
  function direct(dt){
    const previousFlow=flow;
    flightForce[0]=ease(flightForce[0],viz.pulse,12,dt);flightForce[1]=ease(flightForce[1],viz.midPulse,13,dt);flightForce[2]=ease(flightForce[2],viz.highPulse,15,dt);
    const want=.98+.24*viz.bass+.37*viz.mid+.12*viz.high+.16*viz.pulse;
    speed= ease(speed,want,want>speed?7.5:3.6,dt);flow+=dt*speed;
    reserve();
    for(const t of queue){
      if(t.at<=flow&&t.line===null)t.line=time-Math.max(0,flow-t.at)/speed;
      if(!t.hit&&t.pressAt<=flow)played(t);
      if(!t.done&&t.type!=='circle'&&previousFlow<t.end&&t.end<=flow){
        t.done=true;const p=exit(t);emit(p.x,p.y,t.color,'auto','mid',null,.36+.53*viz.mid);
      }
    }
    // Keep the previous envelope for continuity, not a procession of ghosts.
    while(queue.length>1&&queue[0].end<flow-.54)queue.shift();
    const target=queue.find(t=>flow<t.end)||queue[0];if(!target)return;
    const idx=queue.indexOf(target),lead=1.49+.19*viz.mid+.14*viz.bass;
    s.targets.length=0;
    for(let i=Math.max(0,idx-1);i<Math.min(queue.length,idx+4);i++){
      const t=queue[i],early=t.at-flow,post=flow-t.end;
      const window=lead+(i===idx+1&&target.type!=='circle'?.35:0),same=t.combo===target.combo;
      t.active=t===target;t.approach=clamp(1-early/window);t.progress=clamp((flow-t.pressAt)/t.duration);
      if(!t.active&&early>window)continue;
      if(i<idx){if(post>.19)continue;t.alpha=.36*(1-post/.19);}
      else if(t.active)t.alpha=.89+.11*t.approach;
      else t.alpha=clamp((same?.30:.19)+(same?.48:.42)*t.approach,.14,.73)*clamp((window-early)*4);
      s.targets.push(t);
    }
    let aim,phase;
    if(flow<target.pressAt){
      const end=entry(target),a=target.from,p=clamp((flow-target.fromAt)/Math.max(.05,target.pressAt-target.fromAt));
      // Two control points bow off the straight segment. Mids reshape that
      // exact flight in real time; both ends stay pinned to the intended marks.
      const cross=target.first,pressure=flightForce[0],col=flightForce[1],tip=flightForce[2],
        // The sine vanishes at both endpoints; real impulses change velocity
        // immediately without displacing a hit from its drawn circle.
        drive=clamp(p+Math.sin(p*Math.PI)*((s.reduce?.022:.070)*pressure+.024*tip)),
        q=mix(drive,smooth(drive),cross?.70:.40),sign=((target.combo+(cross?1:0))%2?1:-1),
        dx=end.x-a.x,dy=end.y-a.y,distn=Math.hypot(dx*ratio,dy)||1,
        nx=-dy/distn/Math.max(ratio,.25),ny=dx*ratio/distn,
        bend=(cross?.16:.065)+(s.reduce?.032:.12)*viz.mid+.074*col,
        sweep=bend*sign*Math.min(1,distn/(cross?.48:.29)),
        b=bound(P(a.x+dx*.27+nx*sweep,a.y+dy*.27+ny*sweep)),
        cc=bound(P(a.x+dx*.76+nx*sweep*(cross?.36:.66),a.y+dy*.76+ny*sweep*(cross?.36:.66)));
      aim=cubic(a,b,cc,end,q);phase='travel';
    }else if(target.points.length){
      const p=target.progress,bend=Math.sin(p*Math.PI)*((target.type==='spinner'?.025:.043)*flightForce[1]+.022*flightForce[0]);
      target.railP=Math.max(target.railP||0,clamp(p+bend));target.progress=target.railP;
      aim=pointAlong(target.points,target.railP);phase=target.type;
    }else{aim=entry(target);phase='contact';}
    const dx=(aim.x-cursor.x)*ratio,dy=aim.y-cursor.y;
    if(Math.hypot(dx,dy)>.0003)cursor.angle=Math.atan2(dy,dx);
    cursor.x=aim.x;cursor.y=aim.y;cursor.phase=phase;cursor.color=target.color;
    const velocity=Math.hypot(dx,dy)/Math.max(.004,dt)/Math.min(1,ratio);
    cursor.stretch=ease(cursor.stretch,clamp(.20*velocity+.64*viz.pulse+.26*viz.midPulse),24,dt);
    cursor.highTint=clamp(.72*viz.highPulse+.40*viz.high);
    cursor.power=clamp(.27+.16*cursor.stretch+.25*viz.energy+.35*viz.pulse+.25*viz.highPulse+.09*(phase==='spinner'));
    s.section=Math.floor((target.id-1)/6)%3;
    // Every real onset is localized to the currently flying tip, not a fake
    // beat target. The authored flight continues even with zero signal.
    // Warm kick at the flying nose, a violet/cyan mid wake behind, a
    // cool prismatic high just ahead. Separated origins keep stacked accents
    // legible. Non-audio choreography does not emit any of these events.
    if(edges[0])emit(aim.x,aim.y,3,'accent','bass',null,.48+.52*viz.pulse);
    const facing=cursor.angle,co=Math.cos(facing),sn=Math.sin(facing),u=Math.min(1,ratio);
    if(edges[1]){const p=bound(P(aim.x-co*.045*u/ratio,aim.y-sn*.045*u));
      emit(p.x,p.y,target.color===2?1:2,'accent','mid',null,.40+.60*viz.midPulse);}
    if(edges[2]){const p=bound(P(aim.x+co*.030*u/ratio,aim.y+sn*.030*u));
      emit(p.x,p.y,target.color===1?0:1,'accent','high',null,.37+.63*viz.highPulse);}
    const delta=Math.hypot((lastHand.x-aim.x)*ratio,lastHand.y-aim.y);
    if(delta>.0035||!s.trail.length){
      s.trail.push({x:aim.x,y:aim.y,age:0,life:.37+.25*viz.mid+.13*viz.high,width:cursor.power,color:cursor.highTint>.63?(target.color+1)%4:target.color});
      if(s.trail.length>48)s.trail.shift();lastHand.x=aim.x;lastHand.y=aim.y;
    }
  }

  function resize(){
    const box=stage.getBoundingClientRect(),W=Math.max(1,Math.round(box.width)),H=Math.max(1,Math.round(box.height)),
      D=Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(1400000/Math.max(1,W*H)));
    if(w===W&&h===H&&dpr===D)return;w=W;h=H;dpr=D;
    canvas.width=Math.max(1,Math.round(w*D));canvas.height=Math.max(1,Math.round(h*D));ctx?.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    art.resize(w,h,D);
    const a=art.screenAt?.(0,0),b=art.screenAt?.(1,1);
    ratio=clamp(a&&b&&b.y>a.y?(b.x-a.x)/(b.y-a.y):w/h,.2,5);
    for(let i=0;i<queue.length;i++){const t=queue[i];t.points=shape(t);if(i){const prev=exit(queue[i-1]);t.from=P(prev.x,prev.y);}}
    if(queue.length){const p=exit(queue[queue.length-1]);from=P(p.x,p.y);}
    s.trail.length=0;
  }
  function frame(ms){
    raf=0;if(!alive||document.hidden)return;
    const dt=last===null?1/60:clamp((ms-last)/1000,0,.067);last=ms;time+=dt;
    if(time>=nextTrack){nextTrack=time+.6;
      const id=window.rhythm?.transport?.()?.trackId??null;
      if(track!==undefined&&track!==id)earsReset();track=id;
    }
    // Only one active source per visible frame. The app never controls music.
    const raw=window.fjordOutput?.sample()??null,m=motion.update(raw,dt,ms*.001);
    measured(m,raw,dt);s.m=m;s.reduce=reduced.matches;
    for(const a of [s.trail,s.hitFx])for(let i=a.length-1;i>=0;i--){a[i].age+=dt;if(a[i].age>=a[i].life)a.splice(i,1);}
    direct(dt);s.time=time;s.flow=flow;s.speed=speed;
    if(ctx)art.paint(ctx,s);raf=requestAnimationFrame(frame);
  }
  function resume(){if(alive&&!document.hidden&&!raf){resize();last=null;raf=requestAnimationFrame(frame);}}
  function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;s.trail.length=s.hitFx.length=0;earsReset(true);}
  function tap(p){
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1||document.hidden||
       document.querySelector('dialog[open]'))return;
    const target=s.targets.find(t=>t.active),d=target?(art.distanceAt?.(p,target)??dist(p,target)):9;
    emit(p.x,p.y,target?.color??0,'touch',d<.09?'mid':'high',null,(d<.09?.67:.45)+.28*viz.high);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.isPrimary===false)return;
    if(body.classList.contains('cinema')){body.classList.remove('cinema');return;}
    const b=canvas.getBoundingClientRect();tap(art.pointAt(e.clientX-b.left,e.clientY-b.top));
  });
  canvas.addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();tap(cursor);}});
  body.classList.add('osu-flow','chill','os-dock');
  function dock(){
    const isOpen=body.classList.contains('os-dock')&&!body.classList.contains('cinema');
    musicBtn.setAttribute('aria-expanded',String(isOpen));musicBtn.title=isOpen?'Ẩn trình phát nhạc':'Mở trình phát nhạc';
  }
  musicBtn.onclick=()=>{const open=musicBtn.getAttribute('aria-expanded')==='true';body.classList.remove('cinema');
    body.classList.toggle('os-dock',!open);dock();};
  new MutationObserver(dock).observe(body,{attributes:true,attributeFilter:['class']});dock();
  new ResizeObserver(resize).observe(stage);window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume();});
  window.addEventListener('pagehide',()=>{alive=false;suspend();});window.addEventListener('pageshow',()=>{alive=true;resume();});
  resume();
})();
