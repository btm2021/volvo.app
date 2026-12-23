// Vượt Nhịp / Xứ gấp. Course and bird use the same travelled distance, not a beat map.
// A completely quiet flight is still a whole game; only measured audio drives the music layer.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), scene=$('dashStage'), canvas=$('dashCanvas'), c=canvas.getContext('2d');
  const fx=window.FjordMusicMotion.create(), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const TAU=2*Math.PI, clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)), mix=(a,b,p)=>a+(b-a)*p;
  const smooth=v=>(v=clamp(v))*v*(3-2*v);
  const rnd=n=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)};
  const titles=['Đồi xếp giấy','Vịnh đèn lồng','Đèo son'];
  // sky, haze, sun, far, near, cliffs, shadow, trim, amber, rose
  const inks=[
    ['#17464f','#b1d4b5','#ffdb94','#82aa9d','#487e79','#315b60','#153c45','#c8e8c6','#ffc380','#ee8359'],
    ['#222a53','#b9a8cb','#f8d8cc','#817da5','#5a5c89','#463f70','#272744','#c1dcdb','#ffbe87','#f28c98'],
    ['#823f46','#f6cd9d','#ffdfaf','#c39185','#ac6764','#884f50','#502e40','#efccab','#ffb477','#ef7256']
  ].map(a=>a.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5),16)]));
  let w=1,h=1,u=1,heroX=1,floor=1,road=0,clock=0,frameId=0,last=null,plate=-1,paletteKey=-1,sky=null,grain=null,colors=[];
  let nObs=0,lastObs=0,paperColor=0,flutter=0,speed=4.2,midFlow=0,lastY=0,activePage=true;
  const obstacles=[],sparks=[],wakes=[],history=[];
  const STEP=66; // world lengths, not seconds/tempo
  function palette(){
    const chapter=Math.floor(road/STEP)%3,inCh=(road%STEP)/STEP,step=Math.round(smooth((inCh-.78)/.22)*28),key=chapter*29+step;
    if(key!==paletteKey){
      paletteKey=key;const p=step/28,a=inks[chapter],b=inks[(chapter+1)%3];
      colors=a.map((v,i)=>'rgb('+v.map((n,j)=>Math.round(mix(n,b[i][j],p))).join(',')+')');
      sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,colors[0]);sky.addColorStop(.69,colors[1]);sky.addColorStop(1,colors[2]);
    }
    const show=inCh>.895?(chapter+1)%3:chapter;
    if(show!==plate){plate=show;$('dashChapter').textContent=titles[show];$('dashPlate').textContent='0'+(show+1)+' / 03';}
  }
  function resize(){
    const W=Math.round(scene.clientWidth),H=Math.round(scene.clientHeight);if(!W||!H)return;
    const d=Math.min(1.6,devicePixelRatio||1);
    if(w===W&&h===H&&canvas.width===Math.round(W*d))return;
    w=W;h=H;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    u=clamp(Math.min(w/13.1,h/10.5),10,65);heroX=w*.265;floor=h*(w<h?.66:.72);paletteKey=-1;
    const tex=document.createElement('canvas');tex.width=113;tex.height=101;const t=tex.getContext('2d');
    for(let i=0;i<175;i++){t.fillStyle=i%4?'rgba(255,242,190,.13)':'rgba(7,27,42,.14)';t.fillRect(rnd(i+3)*113,rnd(i+816)*101,1+rnd(i+12)*2,1);}
    grain=c.createPattern(tex,'repeat');
  }
  function poly(points,fill){
    c.fillStyle=fill;c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill();
  }
  function line(x,y,X,Y,color,lw=1){
    c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function ell(x,y,rx,ry,col,stroke=false){
    c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);
    if(stroke){c.strokeStyle=col;c.stroke();}else{c.fillStyle=col;c.fill();}
  }
  const px=a=>heroX+(a-road)*u;
  const gy=a=>floor+u*(.22*Math.sin(a*.24)+.13*Math.sin(a*.64+.8));
  function rollCourse(){
    // Mountains, folded gates, ravines and folded twinned crests have different silhouettes.
    const kinds=['fan','gate','gap','gate','twin','fan','gap','twin','gate','gap'];
    while(lastObs<road+(w-heroX)/u+9){
      lastObs+=nObs===0?4.5:9.1+2.4*rnd(nObs+20);
      const k=kinds[nObs%kinds.length];
      obstacles.push({n:nObs++,x:lastObs,k,wide:(k==='gate'?2.48:k==='gap'?2.25:k==='twin'?2.06:1.35)+rnd(nObs)*.26});
    }
    while(obstacles[0]&&px(obstacles[0].x)<-u*4)obstacles.shift();
  }
  // All clearance is spatial. Varying speed to a drum never teleports an obstacle or misses a landing.
  function posture(f){
    let leap=0,duck=0,bank=0;
    for(const o of obstacles){
      const delta=road-o.x,half=o.wide*.5,hold=half+.61,d=Math.abs(delta);
      if(o.k==='gate'){duck=Math.max(duck,1-smooth((d-hold)/1.1));continue;}
      const lift=1-smooth((d-(half*.42+.11))/(2.5+half*.46));
      if(lift>leap){leap=lift;bank=-Math.sign(-delta)*Math.sin(Math.PI*lift)*.38;}
    }
    return {leap,duck,bank,alt:(leap*(1.73+.92*f.bass)+(.12+.055*Math.sin(clock*2.5)+flutter*.64+f.pulse*.34)*(1-duck))*u};
  }
  function ridges(f,layer){
    // The same world scrolls at three depths. Folds keep their vertices as the bird passes.
    const step=Math.max(48,u*(layer===0?4.6:3.1)),shift=road*u*[.13,.32][layer],first=Math.floor(shift/step)-1;
    const base=h*(layer===0?.48:.59);
    const height=(i)=>base+h*((rnd(i+layer*390)-.5)*(layer===0?.18:.165))+
      Math.sin(i*.76+midFlow*.10)*u*(.16+.24*f.mid);
    for(let i=first; i<first+w/step+3;i++){
      const x=i*step-shift, y=height(i),Y=height(i+1), color=colors[3+layer];
      poly([x,h,x,y,x+step,Y,x+step,h],color);
      if(i%3===0){c.globalAlpha=.17;poly([x,y,x+step,Y,x+step*.76,(y+Y)*.5+u*1.28],colors[6]);c.globalAlpha=1;}
    }
  }
  function skyWorld(f){
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const sx=w*.73+Math.sin(road*.016)*w*.055,sy=h*.285+Math.cos(road*.018)*h*.025,r=Math.min(w,h)*.124;
    ell(sx,sy,r,r,colors[2]);c.lineWidth=Math.max(1,u*.023);c.globalAlpha=.49;
    ell(sx,sy,r*1.12,r*1.12,colors[2],true);c.globalAlpha=1;
    // Ink currents lean with measured mids; the independent slow wind remains when paused.
    for(let k=0;k<4;k++){
      const y=h*(.135+.060*k),a=w*(.13+.072*k),osc=Math.sin(road*.04+k*1.72),bend=h*(.009+.038*f.mid)*osc;
      c.globalAlpha=.12+.30*f.mid;c.strokeStyle=colors[2];c.lineWidth=.9+f.mid*1.35;c.beginPath();c.moveTo(a-w*.22,y);
      c.bezierCurveTo(a,y-bend,a+w*.18,y+bend*1.4,a+w*.48,y-bend*.2);c.stroke();
    }c.globalAlpha=1;
    ridges(f,0);
    const size=u*4.5,offset=road*u*.22,first=Math.floor(offset/size);
    for(let i=first;i<first+w/size+2;i++){
      const x=i*size-offset, y=h*(.43+.07*rnd(i+76));
      if(plate===1){
        const z=u*(.17+.20*rnd(i+5));c.globalAlpha=.70;
        poly([x-z,y-z*.2,x-z*.62,y-z,x+z*.62,y-z,x+z,y-z*.2,x+z*.68,y+z,x-z*.68,y+z],colors[8]);
        line(x,y+z,x,y+z*2.1,colors[2],1);
      }else if(plate===0){
        c.save();c.translate(x,y);line(0,0,0,u*1.15,colors[4],Math.max(1,u*.065));
        c.rotate(clock*.32+i*1.5+midFlow*.36);
        for(let j=0;j<3;j++){c.rotate(TAU/3);poly([0,0,u*.64,-u*.27,u*.83,-u*.15,u*.18,u*.02],colors[4]);}
        c.restore();
      }else{
        c.globalAlpha=.37;poly([x,y+u*.9,x+u*.23,y-u*.56,x+u*.48,y-u*.73,x+u*.77,y+u*.9],colors[3]);
        line(x+u*.48,y-u*.71,x+u*.52,y+u*.78,colors[2],1);
      }
      c.globalAlpha=1;
    }
    ridges(f,1);
  }
  function gapsAt(a){return obstacles.some(o=>o.k==='gap'&&Math.abs(o.x-a)<o.wide*.5)}
  function paving(f){
    // Beneath the raised paper track, ribbons and timber supports carry on through every ravine.
    c.fillStyle=colors[6];c.fillRect(0,floor+u*1.4,w,h);
    for(let j=0;j<3;j++){
      c.beginPath();c.strokeStyle=j===1?colors[7]:colors[4];c.globalAlpha=.19+j*.045;c.lineWidth=1+j*.45;
      for(let i=0;i<=28;i++){const x=w*i/28,a=road+(x-heroX)/u;
        const y=floor+u*(2.2+j*.60+Math.sin(a*.25+j*1.3+midFlow*.6)*(.26+f.mid*.53));i?c.lineTo(x,y):c.moveTo(x,y);}
      c.stroke();
    }c.globalAlpha=1;
    // Split the single stroke at exact ravine lips (never leave a stray sliver under a gap).
    let left=road-heroX/u-.15;const right=road+(w-heroX)/u+.15,spans=[];
    for(const o of obstacles){if(o.k!=='gap')continue;
      const lo=o.x-o.wide/2,hi=o.x+o.wide/2;if(hi<=left||lo>=right)continue;
      if(lo>left)spans.push([left,lo]);left=Math.max(left,hi);
    }if(left<right)spans.push([left,right]);
    const depth=u*(.35+.19*f.bass);
    for(const [a,b] of spans){
      const n=Math.max(1,Math.ceil((b-a)*2)),pts=[];
      for(let i=0;i<=n;i++){const t=mix(a,b,i/n);pts.push(px(t),gy(t));}
      c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      for(let i=pts.length-2;i>=0;i-=2)c.lineTo(pts[i],pts[i+1]+depth);c.closePath();c.fillStyle=colors[5];c.fill();
      c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.strokeStyle=colors[7];c.lineWidth=1.7+1.45*f.bass;c.stroke();
    }
    for(let i=Math.floor(road-heroX/u)-1;i<=road+(w-heroX)/u+2;i++){
      if(i%3||gapsAt(i))continue;const x=px(i),y=gy(i)+depth;
      poly([x-u*.12,y,x+u*.08,y,x-u*.04,y+u*1.35,x-u*.23,y+u*1.8],colors[5]);
      line(x+u*.06,y+u*.09,x+u*.62,y+u*.42,colors[4],Math.max(1,u*.04));
    }
  }
  function obstacle(o,f){
    const x=px(o.x),y=gy(o.x),v=o.wide*.5*u;if(x<-3*u||x>w+3*u)return;
    c.save();c.translate(x,y);
    if(o.k==='gate'){
      const low=-u*(.63+.06*f.mid),roof=-u*1.81;
      line(v*.8,roof,v*.8,-u*.82,colors[4],u*.10);
      poly([-v,roof+u*.22,-v*.13,roof-u*.22,v,roof,-v*.38,low],colors[7]);
      poly([-v*.38,low,v,roof,v,-u*.86,v*.12,low-u*.02],colors[5]);
      line(-v,roof+u*.22,-v*.38,low,colors[2],Math.max(1,u*.043));
      for(let i=0;i<3;i++)line(-v*.42+i*v*.37,roof+u*.11,-v*.05+i*v*.32,roof-u*.01,colors[4],1);
    }else if(o.k==='gap'){
      for(const s of [-1,1]){const yy=gy(o.x+s*o.wide*.5)-y;
        poly([s*v,yy,s*(v+u*.32),yy,s*(v+u*.08),yy+u*.65,s*v,yy+u*.44],colors[8]);}
      c.globalAlpha=.35+.32*f.mid;
      for(let j=0;j<2;j++){c.beginPath();c.moveTo(-v,u*(.94+j*.25));
        c.quadraticCurveTo(0,u*(1.88+j*.26+.34*f.mid),v,u*(1.03+j*.20));c.strokeStyle=colors[7];c.lineWidth=u*.031;c.stroke();}c.globalAlpha=1;
    }else{
      const count=o.k==='twin'?2:1;
      for(let j=0;j<count;j++){
        const l=-v+j*2*v/count,r=l+2*v/count,peak=l+(r-l)*.57,ht=u*(count===2?.84+.25*j:1.11)+u*.09*f.bass;
        poly([l,0,peak,-ht,r,0],colors[8]);poly([l,0,peak,-ht,peak-u*.13,-u*.07],colors[9]);
        line(peak,-ht,r,0,colors[2],Math.max(1,u*.039));
        line(l+(r-l)*.16,-u*.04,peak-u*.12,-ht*.73,colors[2],1);
      }
    }c.restore();
  }
  function inkWake(Y,f,dt){
    // In world coordinates: speed changes alter spacing naturally and never stretch old segments.
    if(!history.length||road-history[history.length-1].a>.11)history.push({a:road,y:(Y-gy(road))/u,wind:midFlow});
    while(history.length>78)history.shift();
    for(let j=0;j<3;j++){
      c.beginPath();let first=true;
      for(const s of history){
        const lag=road-s.a,span=4.2+f.mid*2;if(lag>span)continue;
        const bend=Math.sin(lag*1.85-s.wind*.8+j*.75)*(.075+.39*f.mid)*Math.min(lag,1.4);
        const x=px(s.a)-u*.88,y=gy(s.a)+(s.y+bend+j*(.07+f.mid*.095))*u;
        first?c.moveTo(x,y):c.lineTo(x,y);first=false;
      }c.strokeStyle=j===1?colors[2]:colors[7];c.lineWidth=u*(j===1?.046+.057*f.mid:.022+.029*f.high);
      c.globalAlpha=.30+.47*f.mid;c.stroke();
    }c.globalAlpha=1;
    for(let i=wakes.length-1;i>=0;i--){
      const q=wakes[i];q.age+=dt;if(q.age>.59){wakes.splice(i,1);continue;}
      const p=q.age/.59,r=u*(.25+p*(1.8+1.3*q.gain));c.globalAlpha=(1-p)*.76*q.gain;c.lineWidth=(1-p)*u*.067+1;
      c.strokeStyle=colors[8];c.beginPath();c.ellipse(px(q.a),gy(q.a)+q.y*u,r,r*.48,-.24,1.8,5.15);c.stroke();
    }c.globalAlpha=1;
  }
  function bird(Y,pose,f){
    const x=heroX,j=pose.leap,d=pose.duck,scale=1+.19*f.bass;
    if(!gapsAt(road)){c.globalAlpha=.22*(1-.61*j);ell(x,gy(road)+u*.10,u*(.90+.27*j),u*.08,colors[6]);c.globalAlpha=1;}
    c.save();c.translate(x,Y);c.rotate(pose.bank*(1-.85*d)+Math.sin(clock*1.7)*.035*(1-d)-.04*f.mid);
    c.scale(u*scale,u);
    const open=(1-.77*d),lift=(.08*Math.sin(clock*2.7)+.44*f.bass+.20*f.pulse)*open;
    const top=-(.96+lift)*open;
    // Two articulated paper wings, a raised dorsal crease and a different underside.
    poly([-.60,-.22*open,-1.04,-.64*open,-.10,-.48*open,.22,-.18*open],paperColor%2?colors[7]:colors[9]);
    poly([-.89,-.07,.20,top,.93,-.18*open,-.17,-.38*open],colors[2]);
    poly([-.89,-.07,.20,top,-.17,-.38*open],paperColor%2?colors[7]:colors[8]);
    poly([-.17,-.38*open,.20,top,.18,-.37*open,.93,-.18*open],paperColor%2?colors[4]:colors[9]);
    poly([-.86,-.04,-.16,-.21*open,.97,-.14*open,.45,.06,-.50,.10],colors[7]);
    line(-.45,.065,.91,-.13*open,colors[2],.022+.025*f.high);c.restore();
  }
  let dust=0;
  function glints(Y,f,dt){
    // No timer-derived beat. Shards are light from the actual upper frequencies only.
    dust+=dt*f.high*(8+30*f.shimmer);let spawn=Math.min(4,Math.floor(dust));dust-=spawn;
    if(f.highAttack>.26)spawn+=2;
    for(let i=0;i<spawn&&sparks.length<32;i++){
      const k=rnd(road*7.4+i*17+clock);
      sparks.push({a:road-.44-k*.40,y:(Y-gy(road))/u-.22-k*.19,vy:-.34-k*1.3,vx:.35+k*.9,age:0,life:.29+k*.40,rot:k*7});
    }
    for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.age+=dt;if(s.age>=s.life){sparks.splice(i,1);continue;}
      s.y+=s.vy*dt;s.a-=s.vx*dt;s.vy+=dt*.85;const p=s.age/s.life,R=u*(.035+.032*(1-p));c.save();
      c.globalAlpha=(1-p)*.87;c.translate(px(s.a),gy(s.a)+s.y*u);c.rotate(s.rot+p*2);
      poly([0,-R*1.75,R,0,0,R*1.75,-R,0],colors[2]);c.restore();}
    const bands=f.detail?.bands;if(!bands&&!f.high)return;
    const count=bands?10:3;
    for(let j=0;j<count;j++){
      const amp=bands?Math.max(bands[4*j],bands[4*j+1],bands[4*j+2],bands[4*j+3]):[f.bass,f.mid,f.high][j];
      if(amp<.06)continue;const a=bands?j:[1,4,8][j],x=w*(.09+.83*rnd(a+86)),y=h*(.14+.27*rnd(a+119));
      c.globalAlpha=.15+.48*amp;line(x,y,x+u*(.10+.75*amp),y-u*(.035+.22*amp),colors[2],1+amp);
    }c.globalAlpha=1;
  }
  function draw(ms){
    frameId=0;if(!activePage||document.hidden)return;
    const dt=last===null?0:clamp((ms-last)/1000,0,.06);last=ms;
    const raw=window.fjordOutput?.sample()??null; // one authoritative sample; native owns transport
    const f=fx.update(raw,dt,ms/1000),calm=reduce.matches?.72:1;
    speed=mix(speed,(3.90+2.45*f.bass+.72*f.pulse)*calm,1-Math.exp(-dt*8.5));
    road+=speed*dt;clock+=dt*calm;midFlow+=dt*f.mid*2.4;flutter*=Math.exp(-dt*3.2);
    rollCourse();palette();const p=posture(f),Y=gy(road)-p.alt-u*.12;lastY=(Y-gy(road))/u;
    if(f.beat&&wakes.length<7)wakes.push({a:road,y:lastY-.15,age:0,gain:f.beatStrength});
    skyWorld(f);paving(f);for(const o of obstacles)obstacle(o,f);
    inkWake(Y,f,dt);bird(Y,p,f);glints(Y,f,dt);
    if(grain){c.globalAlpha=.38;c.fillStyle=grain;c.fillRect(0,0,w,h);c.globalAlpha=1;}
    frameId=requestAnimationFrame(draw);
  }
  function resume(){if(activePage&&!document.hidden&&!frameId){resize();last=null;frameId=requestAnimationFrame(draw);}}
  function stop(){if(frameId)cancelAnimationFrame(frameId);frameId=0;last=null;}
  function touch(){
    if(document.hidden||document.querySelector('dialog[open]'))return;
    if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return;}
    flutter=1;paperColor++;
  }
  canvas.addEventListener('click',touch);
  canvas.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();touch();}});
  $('dashMusic').onclick=()=>{const d=$('deck');d.hidden=!d.hidden;$('dashMusic').setAttribute('aria-expanded',String(!d.hidden));};
  new ResizeObserver(resize).observe(scene);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());
  addEventListener('pagehide',()=>{activePage=false;stop();});addEventListener('pageshow',()=>{activePage=true;resume();});
  document.body.classList.add('chill');resume();
})();
