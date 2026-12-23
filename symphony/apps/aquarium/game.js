// A freshwater tank, seen through one fixed pane of glass. The photograph is the
// hardscape; fish, foreground foliage, food, water and light are independent layers.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const tank = $('aquascape'), canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const music = window.createBandResonance();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const mix = (a,b,f) => a+(b-a)*f;
  const lerpRate = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
  const tau = 2*Math.PI;
  let seed = 70231;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const between = (a,b) => mix(a,b,rnd());
  const art = 'apps/aquarium/assets/';
  const species = [
    {file:'cardinal.svg', ratio:100/240, length:.063, speed:.121},
    {file:'rasbora.svg', ratio:126/240, length:.077, speed:.095},
    {file:'angelfish.svg', ratio:235/240, length:.128, speed:.042}
  ];
  for(const s of species){s.img=new Image();s.img.src=art+s.file}
  let w=1,h=1,dpr=1,size=1,time=0,zone=0,start=false,active=false,frame=0,last=0,raf=0;
  let low=0,mid=0,high=0,thrum=0,glisten=0,turn=0,direction=1, lastFeed=-5;
  let cameraX=0,cameraY=0, panX=0,panY=0;
  const schools=[
    {x:.32,y:.47,dir:1,speed:.042,phase:.6,band:.44},
    {x:.69,y:.60,dir:-1,speed:.031,phase:3.4,band:.59},
    {x:.44,y:.48,dir:1,speed:.016,phase:2.3,band:.51}
  ];
  const fish=[];
  for(let k=0;k<3;k++){
    const count=[11,8,2][k],s=schools[k];
    for(let i=0;i<count;i++){
      const u=(i+.5)/count, lane=Math.sin(i*2.39996)*Math.sqrt(u);
      const ox=lane*(k===2?.24:.135),oy=Math.cos(i*2.39996)*Math.sqrt(u)*(k===2?.12:.052);
      fish.push({k,spec:species[k],i,ox,oy,x:s.x+ox,y:s.y+oy,vx:s.dir*.05,vy:0,
        face:s.dir,pitch:0,tail:between(0,tau),t:between(0,tau),depth:between(.56,.92)+(k===2?.12:0),
        size:between(.84,1.1),close:0,surge:0});
    }
  }
  // Painted back-to-front, including the two larger angelfish, without sorting each frame.
  fish.sort((a,b)=>a.depth-b.depth);
  const motes=Array.from({length:32},()=>({x:rnd(),y:rnd(),z:between(.22,1),p:between(0,tau)}));
  const vents=[[.16,.83],[.78,.77],[.91,.63],[.30,.74]], pearls=[], glints=[], waves=[],food=[];
  const plants=[];
  function grass(x,y,height,n,left){
    for(let i=0;i<n;i++)plants.push({x:x+between(-.026,.026),y:y+between(-.015,.012),len:height*between(.48,1.16),
      drift:between(-.13,.13)+(left?.04:-.035),width:between(.006,.014),twist:between(.4,1.5),phase:between(0,tau),shade:between(0,1)});
  }
  grass(.025,1.045,.25,12,true);grass(.135,1.05,.152,6,true);
  grass(.942,1.055,.225,11,false);grass(.99,1.02,.315,6,false);
  const waterPatches=Array.from({length:18},(_,i)=>({x:(i%6)/6+between(.01,.13),y:between(-.002,.082),len:between(.025,.085),p:between(0,tau)}));
  const foam=(x,y,fromMusic=false)=>{if(pearls.length<58)pearls.push({x,y,
    r:between(.0017,.0043)*(fromMusic?1.3:1),vy:between(.044,.105),p:between(0,tau),age:0,life:between(3.8,8),note:fromMusic})};
  let bubblesIn=1.3,glintN=0;
  function fit(){
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);dpr=Math.min(1.6,window.devicePixelRatio||1);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
    ctx?.setTransform(dpr,0,0,dpr,0,0);
    size=clamp(Math.sqrt(w*h),345,1070);
  }
  function changeScene(z){
    zone=z===1?1:0;
    if(zone)tank.classList.add('has-stone');
    tank.classList.toggle('stone-scene',!!zone);
    for(const b of $('aqScenes').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.zone===zone));
  }
  $('aqScenes').addEventListener('click',e=>{const b=e.target.closest('[data-zone]');if(b)changeScene(Number(b.dataset.zone))});
  $('aqInfo').onclick=()=>$('aqNotes').showModal();
  $('aqClose').onclick=()=>$('aqNotes').close();
  window.startChillMode=()=>{
    start=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;$('aqScenes').hidden=false;$('deck').hidden=false;fit();
  };
  function feed(x,y){
    if(!start)return;
    if(document.body.classList.contains('cinema')){document.body.classList.remove('cinema');return}
    if(time-lastFeed<.3)return;
    lastFeed=time;x=clamp(x,.045,.955);y=clamp(y,.12,.84);
    // The flakes land where the visitor taps; the fish actually pursue and eat them.
    for(let n=0;n<6&&food.length<24;n++)food.push({x:x+between(-.021,.021),y:y+between(-.014,.014),p:between(0,tau),t:0});
    panX=(x-.5)*2;panY=(y-.5)*2;
  }
  canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect();feed((e.clientX-r.left)/w,(e.clientY-r.top)/h)});
  canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();feed(.5,.49)}});
  window.addEventListener('resize',fit);
  function readMusic(dt){
    music.read(dt);[low,mid,high]=music.levels;
    thrum=Math.max(0,thrum-dt*.9);glisten=Math.max(0,glisten-dt*.78);turn=Math.max(0,turn-dt*.62);
    if(music.hits[0]){
      thrum=1;
      if(waves.length===4)waves.shift();
      waves.push({t:0,amp:.35+.65*low,seed:between(0,tau)});
      for(const f of fish)f.surge=Math.max(f.surge,between(.28,.64));
    }
    if(music.hits[1]){turn=1;direction*=-1}
    if(music.hits[2]){
      glisten=1;
      const vent=vents[glintN++%vents.length];
      for(let i=0;i<4;i++)foam(vent[0]+between(-.012,.012),vent[1]+between(-.018,.014),true);
      for(let i=0;i<5&&glints.length<30;i++)glints.push({x:between(.14,.89),y:between(.16,.78),p:between(0,tau),age:0,len:between(.35,.72)});
    }
  }
  function move(dt){
    const comfort=reduced.matches?.58:1;
    const tt=time*.65;
    for(const s of schools){
      if(s.x>.81)s.dir=-1;else if(s.x<.19)s.dir=1;
      s.x+=s.dir*s.speed*dt*(.88+mid*.95+turn*.7)*comfort;
      const y=s.band+(zone?.017:0)+Math.sin(tt*.29+s.phase)*.065+
        direction*(.025+.085*mid)*Math.sin(s.x*4.4+s.phase+.45*tt);
      s.y=lerpRate(s.y,y,.9,dt);
    }
    for(let i=food.length-1;i>=0;i--){
      const f=food[i];f.t+=dt;f.y+=dt*.013;f.x+=Math.sin(time*1.15+f.p)*dt*.008;
      if(f.t>10||f.y>.94)food.splice(i,1);
    }
    for(const f of fish){
      const s=schools[f.k], dens=1-mid*.55, phase=tt*.5+f.t;
      let tx=s.x+f.ox*dens+Math.sin(phase)*.012,ty=s.y+f.oy*dens+Math.cos(phase*.9)*.012;
      // A measured midrange passage aligns the group through a visible S-shaped turn.
      if(f.k!==2)ty+=direction*mid*.066*Math.sin(tx*6.5+tt*.55+s.phase);
      let bite=-1,best=.29;
      for(let i=0;i<food.length;i++){
        const dx=(food[i].x-f.x)*w/size,dy=(food[i].y-f.y)*h/size,dist=Math.hypot(dx,dy);
        if(dist<best){bite=i;best=dist}
      }
      f.close=Math.max(0,f.close-dt);
      if(bite>=0){const pellet=food[bite];tx=pellet.x;ty=pellet.y;
        if(best<(f.k===2?.026:.018)&&!f.close){food.splice(bite,1);f.close=1.1;f.surge=.5}}
      const dx=(tx-f.x)*w/size,dy=(ty-f.y)*h/size,dist=Math.max(.001,Math.hypot(dx,dy));
      f.surge=Math.max(0,f.surge-dt*.8);
      let speed=f.spec.speed*(.80+mid*.76+f.surge*.88)*(bite<0?clamp(dist*9,.36,1):1.15)*comfort;
      const txv=dx/dist*speed*size/w+s.dir*(bite<0?s.speed*.48:0);
      const tyv=dy/dist*speed*size/h;
      f.vx=lerpRate(f.vx,txv,f.k===2?1:2,dt);f.vy=lerpRate(f.vy,tyv,1.65,dt);
      f.x=clamp(f.x+f.vx*dt,.046,.954);f.y=clamp(f.y+f.vy*dt,.15,.86);
      if(Math.abs(f.vx)>.006)f.face=lerpRate(f.face,Math.sign(f.vx),3.7,dt);
      f.pitch=lerpRate(f.pitch,clamp(Math.atan2(f.vy*h,Math.abs(f.vx*w)+8),-.42,.42),3.2,dt);
      f.tail+=dt*(f.k===2?2.25:4.3)*(1+mid*.6+f.surge*1.65);
    }
    bubblesIn-=dt;
    if(bubblesIn<=0){bubblesIn=between(1.3,2.8);const v=vents[Math.floor(rnd()*vents.length)];foam(v[0],v[1])}
    for(let i=pearls.length-1;i>=0;i--){const b=pearls[i];b.age+=dt;b.y-=dt*b.vy;b.x+=Math.sin(b.age*2.4+b.p)*dt*.007;if(b.y<.026||b.age>b.life)pearls.splice(i,1)}
    for(let i=glints.length-1;i>=0;i--){const g=glints[i];g.age+=dt;if(g.age>=g.len)glints.splice(i,1)}
    for(let i=waves.length-1;i>=0;i--){waves[i].t+=dt*.54;if(waves[i].t>1.04)waves.splice(i,1)}
    panX=lerpRate(panX,0,.55,dt);panY=lerpRate(panY,0,.6,dt);
    cameraX=reduced.matches?0:Math.sin(time*.10)*2.4+panX*4;cameraY=reduced.matches?0:Math.sin(time*.14)*1.3+panY*2.6;
    if((frame++%3)===0){tank.style.setProperty('--aq-x',cameraX.toFixed(2)+'px');tank.style.setProperty('--aq-y',cameraY.toFixed(2)+'px')}
  }
  function waterLight(){
    ctx.save();ctx.globalCompositeOperation='screen';
    // Wide, soft beams originate above the surface; the photo's rocks never deform.
    const mood=zone?[149,200,184]:[166,212,165], rgb=mood.join(',');
    const comfort=reduced.matches?.40:1;
    for(let i=0;i<3;i++){
      const a=.035+(.026*low+.047*high+.03*glisten)*comfort, p=time*(.10+i*.024)+i*2.13;
      const x=w*([.25,.60,.78][i]+Math.sin(p)*.026),len=w*(.15+i*.035); 
      const angle=h*(.16+Math.sin(p*.7)*.03);
      ctx.save();ctx.transform(1,0,-angle/h,1,x,0);
      const beam=ctx.createLinearGradient(-len,0,len,0);
      beam.addColorStop(0,'rgba('+rgb+',0)');beam.addColorStop(.42,'rgba('+rgb+','+(a*.54)+')');
      beam.addColorStop(.6,'rgba('+rgb+','+a+')');beam.addColorStop(1,'rgba('+rgb+',0)');
      ctx.fillStyle=beam;ctx.fillRect(-len,0,len*2,h);ctx.restore();
    }
    ctx.lineCap='round';
    // Short reflections only. The open water should never look like an equalizer widget.
    for(const s of waterPatches){
      const sx=(s.x+Math.sin(time*.17+s.p)*.014)*w,sy=(s.y+.012*Math.sin(time*.65+s.p))*h;
      const len=w*s.len;
      ctx.strokeStyle='rgba(213,237,207,'+(.075+.09*high*comfort)+')';ctx.lineWidth=clamp(size*.0015,.65,2);
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.bezierCurveTo(sx+len*.4,sy-3,sx+len*.72,sy+3,sx+len,sy);ctx.stroke();
    }
    for(const wave of waves){
      const t=wave.t,env=Math.sin(Math.PI*Math.min(t,1))*(1-t*.60)*wave.amp*comfort;
      for(let j=0;j<9;j++){
        const x=w*(j/8+.032*Math.sin(j*2+wave.seed)),y=h*(.05+t*.90+.021*Math.sin(j*1.16+t*5+wave.seed));
        const len=w*(.035+.018*Math.sin(j+wave.seed));
        const shine=ctx.createLinearGradient(x-len,y,x+len,y);shine.addColorStop(0,'rgba(201,239,198,0)');shine.addColorStop(.52,'rgba(201,239,198,'+(.39*env)+')');shine.addColorStop(1,'rgba(201,239,198,0)');
        ctx.strokeStyle=shine;ctx.lineWidth=(2+env*2)*size/650;
        ctx.beginPath();ctx.moveTo(x-len,y);ctx.quadraticCurveTo(x,y-size*.011,x+len,y+size*.002);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function suspended(){
    ctx.save();
    for(const p of motes){
      const x=((p.x+Math.sin(time*.17+p.p)*.014+1)%1)*w+cameraX*p.z;
      const y=(1.04-((p.y+time*.004*p.z)%1.08))*h;
      const a=(.08+p.z*.15+high*.08)*(1+.15*Math.sin(time*.7+p.p));ctx.fillStyle='rgba(222,232,197,'+a+')';
      ctx.beginPath();ctx.arc(x,y,Math.max(.6,size*.00145*p.z),0,tau);ctx.fill();
    }
    ctx.restore();
  }
  function drawFish(f){
    const im=f.spec.img;if(!im.complete||!im.naturalWidth)return;
    const len=clamp(size*f.spec.length,22,150)*f.size*(.6+f.depth*.4),hh=len*f.spec.ratio;
    const dir=f.face<0?-1:1,bodyWidth=Math.max(.21,Math.abs(f.face));
    ctx.save();ctx.globalAlpha=clamp(.42+.56*f.depth,0,1);
    ctx.translate(f.x*w+cameraX*f.depth,f.y*h+cameraY*f.depth);
    ctx.rotate(f.pitch*dir);ctx.scale(bodyWidth*dir,1);
    // Deform narrow strips longitudinally: tail work, steady head and intact eye.
    const sw=im.naturalWidth,sh=im.naturalHeight,n=(f.k===2?10:7);
    for(let i=0;i<n;i++){
      const u=i/n,next=(i+1)/n,tail=1-u;
      const offset=Math.sin(f.tail-tail*2.4)*tail*tail*hh*(f.k===2?.048:.105);
      const squeeze=1-Math.pow(tail,2)*.07*(1+Math.cos(f.tail));
      const sx=Math.round(u*sw),end=Math.round(next*sw);
      ctx.drawImage(im,sx,0,end-sx,sh,(u-.5)*len,-hh*squeeze*.5+offset,len/n+.35,hh*squeeze);
    }
    // A passing note catches a fine glint along the upper flank, not a halo.
    const shine=high*.28+glisten*.25;
    if(shine>.055){ctx.globalAlpha=shine*.64;ctx.strokeStyle='#f5f0ac';ctx.lineWidth=Math.max(.7,len*.012);ctx.beginPath();ctx.moveTo(-.12*len,-hh*.12);ctx.quadraticCurveTo(.05*len,-hh*.23,.23*len,-hh*.15);ctx.stroke()}
    ctx.restore();
  }
  function leaves(){
    ctx.save();ctx.translate(-cameraX*.9,0);
    const comfort=reduced.matches?.4:1;
    for(const b of plants){
      const x=b.x*w,y=b.y*h,L=Math.min(h*b.len,size*.33),bw=Math.max(2,size*b.width);
      let wavePush=0;
      for(const q of waves){const k=Math.abs((.05+.9*q.t)-(b.y-b.len*.64));if(k<.22)wavePush+=(1-k/.22)*q.amp}
      const sway=L*(.024+.05*low*comfort)*Math.sin(time*.83+b.phase)+L*(.105*wavePush+.025*thrum)*comfort;
      const reach=b.drift*size+sway;
      const G=Math.round(51+28*b.shade+(zone?3:0));
      ctx.fillStyle='rgb('+Math.round(19+13*b.shade)+','+G+','+Math.round(36+8*b.shade)+')';
      ctx.beginPath();ctx.moveTo(x-bw*.46,y);
      ctx.bezierCurveTo(x-bw+reach*.13,y-L*.48,x+reach-bw*.42,y-L*.70,x+reach,y-L);
      ctx.bezierCurveTo(x+reach+bw*.1,y-L*.72,x+reach*.19+bw*.7,y-L*.34,x+bw*.4,y);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(153,172,104,'+(.13+.14*b.shade)+')';ctx.lineWidth=Math.min(1.1,bw*.11);
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+reach*.09,y-L*.37,x+reach*.89,y-L*.67,x+reach,y-L);ctx.stroke();
    }
    ctx.restore();
  }
  function particles(){
    ctx.lineCap='round';
    for(const f of food){
      ctx.save();ctx.translate(f.x*w,f.y*h);ctx.rotate(f.p+Math.sin(time*1.4+f.p)*.6);ctx.fillStyle='#cc9868';ctx.fillRect(-2,-1,3.5,1.8);ctx.restore();
    }
    for(const b of pearls){
      const x=b.x*w,y=b.y*h, r=Math.max(.9,b.r*size)*Math.min(1,.25+b.age*3);
      const a=Math.min(1,b.age*4,(b.life-b.age)*2,Math.max(0,(b.y-.025)*16))*(b.note?.53:.37);
      ctx.strokeStyle='rgba(199,235,220,'+a+')';ctx.lineWidth=Math.max(.6,r*.16);
      ctx.beginPath();ctx.ellipse(x,y,r*.94,r,0,0,tau);ctx.stroke();
      ctx.fillStyle='rgba(234,244,214,'+Math.min(.93,a*1.5)+')';ctx.beginPath();ctx.arc(x-r*.31,y-r*.43,r*.24,0,tau);ctx.fill();
    }
    for(const g of glints){
      const a=Math.sin(Math.PI*g.age/g.len)*.64*(reduced.matches?.4:1);const x=g.x*w,y=g.y*h-size*.008*g.age;
      const len=size*.004*(1+high);ctx.strokeStyle='rgba(234,240,191,'+a+')';ctx.lineWidth=.9;
      ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x+len,y-.6);ctx.moveTo(x,y-len*.6);ctx.lineTo(x,y+len*.6);ctx.stroke();
    }
  }
  function draw(){
    ctx.clearRect(0,0,w,h);waterLight();suspended();for(const f of fish)drawFish(f);particles();leaves();
  }
  function tick(now){
    if(!active)return;
    const gap=now-last,interval=1000/(reduced.matches?24:36);
    if(!last||gap>=interval){
      const dt=last?Math.min(.085,gap/1000):1/36;last=now;time+=dt;
      readMusic(dt);move(dt);draw();
    }
    raf=window.requestAnimationFrame(tick);
  }
  function resume(){
    if(!ctx||active||document.hidden)return;
    fit();active=true;last=0;raf=window.requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){active=false;last=0;window.cancelAnimationFrame(raf)}else resume()});
  resume();
})();
