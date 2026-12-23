// Théâtre de soie. The duet has its own breathing, weight and choreography.
// Music colors the performance, never locks a pose or owns the transport.
(() => {
  'use strict';
  const canvas=document.getElementById('gameCanvas'),ctx=canvas.getContext('2d',{alpha:false});
  document.body.classList.add('chill');
  if(!ctx) return;
  const audio=window.FjordMusicMotion.create(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2,rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k;
  const path=(c,color,fn)=>{c.beginPath();fn(c);c.fillStyle=color;c.fill();};
  const ellipse=(c,x,y,rx,ry,color,angle=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fill();};
  const line=(c,color,width,draw)=>{c.beginPath();draw(c);c.lineWidth=width;c.strokeStyle=color;c.stroke();};
  const point=(p,a,len)=>[p[0]+Math.sin(a*rad)*len,p[1]+Math.cos(a*rad)*len];
  function cloth(c,pts,col){path(c,col,p=>{p.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)p.lineTo(...pts[i]);p.closePath();});}
  // Cubic silhouette following anatomical segment, rather than drawing a stick skeleton.
  function taper(c,a,b,r1,r2,color) {
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    path(c,color,p=>{p.moveTo(a[0]+nx*r1,a[1]+ny*r1);p.quadraticCurveTo(a[0]+dx*.45+nx*r1,a[1]+dy*.45+ny*r1,b[0]+nx*r2,b[1]+ny*r2);
      p.quadraticCurveTo(b[0]+dx*.13,b[1]+dy*.13,b[0]-nx*r2,b[1]-ny*r2);
      p.quadraticCurveTo(a[0]+dx*.38-nx*r1*.90,a[1]+dy*.38-ny*r1*.90,a[0]-nx*r1,a[1]-ny*r1);
      p.quadraticCurveTo(a[0]-dx*.12,a[1]-dy*.12,a[0]+nx*r1,a[1]+ny*r1);});
  }

  let W=0,H=0,D=1,base=0,s=1,plate=null,rail=0,sceneTime=1.26,accent=0,side=1;
  let deckH=0,displayFrame=0,last=0,next=0;
  const back=document.createElement('canvas');
  function layout() {
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
    const dock=document.getElementById('deck').getBoundingClientRect();
    const dh=dock.height&&dock.top<h?Math.max(0,h-dock.top):0;
    if(plate&&w===W&&h===H&&Math.abs(dh-deckH)<1)return;
    W=w;H=h;deckH=dh;D=Math.min(devicePixelRatio||1,1.4,Math.sqrt(860000/Math.max(1,W*H)));
    canvas.width=back.width=Math.max(1,Math.round(W*D));canvas.height=back.height=Math.max(1,Math.round(H*D));
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    const c=back.getContext('2d',{alpha:false});c.scale(back.width/W,back.height/H);
    const available=H-dh,ceiling=clamp(H*.115,30,95);
    base=ceiling+(available-ceiling)*.84;
    s=Math.max(.20,Math.min(W*.0055,(base-ceiling)/125));
    const skyline=base-s*9,cx=W*.51,cy=skyline-s*49,disc=Math.min(W*.31,s*61);
    const bg=c.createLinearGradient(0,0,W*.28,skyline);bg.addColorStop(0,'#271b35');bg.addColorStop(.36,'#644058');bg.addColorStop(.70,'#b86b70');bg.addColorStop(1,'#e2a084');c.fillStyle=bg;c.fillRect(0,0,W,H);
    // A printmaker's sun: bands of dusk screen-printed into warm paper. No light bloom/filter.
    c.save();c.beginPath();c.arc(cx,cy,disc,0,tau);c.clip();
    const sun=c.createLinearGradient(0,cy-disc,0,cy+disc);sun.addColorStop(0,'#ffdeb1');sun.addColorStop(.62,'#fabe99');sun.addColorStop(1,'#db9a8c');c.fillStyle=sun;c.fillRect(cx-disc,cy-disc,disc*2,disc*2);
    c.fillStyle='#ae678b45';for(let j=0;j<13;j++){const a=j/12;c.fillRect(cx-disc,cy+disc*(a*.74-.12),disc*2,Math.max(1,disc*(.006+.012*a)));}
    c.restore();
    // Curved acoustic-shell slats take the eye from balconies back to the duet.
    for(let j=0;j<6;j++){
      const rx=W*(.32+j*.059),ry=Math.max(s*84,skyline*.85)+j*s*7;
      line(c,j===2?'#e6b2965e':'#f5c2ab34',j===2?2:1,p=>p.ellipse(cx,skyline,rx,ry,0,Math.PI,tau));
    }
    function hill(off,col){path(c,col,p=>{p.moveTo(-1,skyline+2);p.lineTo(-1,skyline-off*s);
      p.bezierCurveTo(W*.18,skyline-(off+13)*s,W*.26,skyline+(7-off)*s,W*.45,skyline-(off-.5)*s);
      p.bezierCurveTo(W*.63,skyline-(off+11)*s,W*.74,skyline-(off-4)*s,W+1,skyline-(off+18)*s);p.lineTo(W+1,skyline+2);p.closePath();});}
    hill(9,'#966277');hill(3,'#754758');
    // Stage left and right: graduated velvet folds held back from the action.
    for(const flip of [false,true]){c.save();if(flip){c.translate(W,0);c.scale(-1,1);}
      const ww=W*.115;
      for(let i=0;i<4;i++){const x=ww*(1-i*.24);path(c,['#803d53','#6d364c','#502c43','#37263c'][i],p=>{
        p.moveTo(0,0);p.lineTo(x*(1.42-i*.09),0);p.bezierCurveTo(x*1.30,skyline*.27,x*.49,skyline*.62,x*.19,skyline*.72);
        p.quadraticCurveTo(x*.28,skyline*.87,x*.48,skyline);p.lineTo(0,skyline);p.closePath();});}
      line(c,'#e7b78b85',1.1,p=>{p.moveTo(ww*.06,skyline*.74);p.lineTo(ww*.27,skyline*.72);p.quadraticCurveTo(ww*.35,skyline*.78,ww*.23,skyline*.85);});c.restore();}
    const floor=c.createLinearGradient(0,skyline,0,H);floor.addColorStop(0,'#d39a80');floor.addColorStop(.23,'#bd8179');floor.addColorStop(.7,'#663c55');floor.addColorStop(1,'#30283e');c.fillStyle=floor;c.fillRect(0,skyline,W,H-skyline);
    for(let j=0;j<9;j++){const y=skyline+(H-skyline)*(j*j/82);
      line(c,j%2?'#432b4a38':'#ffd9ae45',1,p=>{p.moveTo(0,y);p.bezierCurveTo(W*.20,y+s*1.2,W*.80,y+s*1.2,W,y);});}
    for(let j=-8;j<9;j++){line(c,'#7749563d',1,p=>{p.moveTo(cx+j*s*2.8,skyline);p.lineTo(cx+j*W*.34,H);});}
    for(let i=0;i<245;i++){const x=((i*.61803398875)%1)*W,y=((i*.75487766)%1)*H;
      c.fillStyle=i%4?'#fff2d81d':'#321c391b';c.fillRect(x,y,.7,1.2);}
    rail=skyline;plate=back;
    for(const person of dancers)person.tail.length=0;
  }
  // Art-directed keys: torso lean, left/right upper/lower arm angles, thighs,
  // calves, head, and traveling root. One foot is grounded even between poses.
  const poses=[
    [-9,-62,-106,58,107,-22,3,27,42,-12,-5],[-17,-116,-153,42,87,-38,-7,42,83,-15,-8],
    [-5,-149,-175,86,128,-31,-16,23,55,-8,-7],[8,-90,-136,130,159,-7,4,15,79,9,-3],
    [13,-31,-80,130,171,-9,16,34,-8,14,3],[4,-43,-100,82,111,-21,-50,26,4,4,7],
    [-10,-100,-117,50,93,-49,-68,10,-3,-12,9],[-16,-133,-147,45,45,-23,-48,2,-18,-16,7],
    [-2,-62,-120,71,96,-8,50,26,-11,0,4],[13,-71,-130,105,157,-16,58,29,9,15,1],
    [18,-36,-100,143,151,-7,34,48,75,19,-4],[4,-80,-126,69,63,-27,-10,43,82,0,-7],
    [-11,-131,-163,39,57,-48,-33,8,23,-15,-8],[-4,-74,-89,47,100,-26,1,26,59,-3,-6],
    [8,-40,-70,102,130,-13,25,40,57,9,-3],[2,-54,-88,81,133,-20,5,32,45,3,-4]
  ];
  const dancers=[{jacket:false,tail:[],pal:['#32253c','#9c354f','#cc475a','#f26a69','#ac616c','#df927c']},
    {jacket:true,tail:[],pal:['#221f34','#282538','#343249','#dba66f','#a16365','#df9d78']}];
  function poseAt(t,out){const n=poses.length,b=Math.floor(t)%n,u=t-Math.floor(t),q=u*u,r=q*u;
    for(let i=0;i<out.length;i++){const a=poses[(b+n-1)%n][i],v=poses[b][i],w=poses[(b+1)%n][i],d=poses[(b+2)%n][i];out[i]=.5*((2*v)+(-a+w)*u+(2*a-5*v+4*w-d)*q+(-a+3*v-3*w+d)*r);}}
  const values=new Float32Array(11);
  function person(idx,dt,F,time) {
    const info=dancers[idx],{pal,jacket}=info;
    const change=.5+.5*Math.sin(time*.06),p=sceneTime*(jacket?1:.96)+(jacket?.4:3.65+.45*change);
    poseAt(p,values);const [lean,alu,all,aru,arl,t0,k0,t1,k1,head,travel]=values;
    const dir=jacket?-1:1,z=s*(jacket?.94:1.03),originX=W*(jacket?.64:.355)+dir*z*(travel+2.8*Math.sin(time*.21)),originY=base+(jacket?-2.5:1)*s;
    const impulse=accent*(reduced.matches?.5:1),swing=F.mid*11,tilt=lean+dir*impulse*(side?4:-4);
    const l0=point([-4,0],t0-impulse*8,23),l1=point(l0,k0+impulse*(jacket?27:6),22);
    const r0=point([4,0],t1+impulse*7,23),r1=point(r0,k1+impulse*(jacket?5:30),22);
    const lift=-Math.max(l1[1],r1[1])-2-impulse*2.8,waist=[0,-3],neck=[tilt*.35,-25],R=[neck[0]+6.5,-22],L=[neck[0]-6.5,-22];
    const le=point(L,alu-swing,14),lh=point(le,all-swing-impulse*12,13),re=point(R,aru+swing*.8,14),rh=point(re,arl+swing+impulse*11,13);
    const hand=jacket?lh:rh,wx=originX+dir*z*hand[0],wy=originY+(lift+hand[1])*z;
    let tail=info.tail;if(!tail.length){for(let k=0;k<15;k++)tail.push({x:wx+(jacket?1:-1)*z*k*2.5,y:wy+z*k*.5});}
    tail[0].x=wx;tail[0].y=wy;
    for(let j=1;j<tail.length;j++){const a=tail[j-1],b=tail[j],t=j/(tail.length-1),wind=(jacket?1:-1)*(2.7+.70*Math.sin(time*1.2+j*.3));
      const dx=b.x-a.x+wind*z*.43,dy=b.y-a.y+z*(.28+1.4*Math.sin(time*1.5-j*.38+idx)*(t+.19)+F.high*.48);
      const l=Math.hypot(dx,dy)||1,seg=z*(2.45+F.mid*.65);b.x=mix(b.x,a.x+dx/l*seg,1-Math.exp(-dt*20));b.y=mix(b.y,a.y+dy/l*seg,1-Math.exp(-dt*20));}
    ellipse(ctx,originX,originY+z*.5,z*24,z*2.5,'#542f482c');ellipse(ctx,originX,originY+z*.2,z*13,z*1.5,'#542f4848');
    function ribbon(){
      for(let k=tail.length-1;k>0;k--){const a=tail[k-1],b=tail[k],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
        const aW=(.65+2.1*Math.sin(k/tail.length*Math.PI))*z,bW=(.65+2.05*Math.sin((k+1)/tail.length*Math.PI))*z;
        cloth(ctx,[[a.x+nx*aW,a.y+ny*aW],[b.x+nx*bW,b.y+ny*bW],[b.x-nx*bW,b.y-ny*bW],[a.x-nx*aW,a.y-ny*aW]],k%5<2?(jacket?'#f2ae76':'#f78c83'):(jacket?'#d49670':'#db5365'));}
    }
    ribbon();ctx.save();ctx.translate(originX,originY+z*lift);ctx.scale(dir*z,z);
    function shoe(a,ankle,angle,front) {
      ctx.save();ctx.translate(...ankle);ctx.rotate(clamp(angle*.36,-22,32)*rad);
      path(ctx,front?(jacket?'#272332':'#e6a084'):'#453247',p=>{p.moveTo(-2.4,-2.1);p.quadraticCurveTo(1.2,-1.4,3.2,-1.8);p.quadraticCurveTo(5.5,1.1,8.7,1.4);p.quadraticCurveTo(9.7,3,5,3.2);p.lineTo(-2.3,2.3);p.closePath();});
      ctx.restore();
    }
    function leg(hip,knee,ankle,front,kangle) {
      const dark=front?pal[1]:pal[0],light=front?(jacket?'#434058':'#b57472'):'#644254';
      taper(ctx,hip,knee,jacket?4.2:3.05,jacket?3.8:2.35,dark);taper(ctx,knee,ankle,jacket?3.7:2.4,jacket?2.8:1.32,light);
      shoe(hip,ankle,kangle,front);
    }
    function arm(shoulder,elbow,hand,front) {
      const shade=front?pal[5]:pal[4];
      taper(ctx,shoulder,elbow,jacket?3.05:2.55,1.9,jacket?(front?pal[2]:pal[0]):shade);
      taper(ctx,elbow,hand,1.95,1.10,jacket?(front?'#464056':pal[1]):shade);
      const dx=(hand[0]-elbow[0])/13,dy=(hand[1]-elbow[1])/13;
      taper(ctx,hand,[hand[0]+3.4*dx,hand[1]+3.4*dy],1.25,.6,shade);
      line(ctx,shade,.78,q=>{q.moveTo(hand[0]+dx,hand[1]+dy);q.lineTo(hand[0]+2.9*dx-dy*1.08,hand[1]+2.9*dy+dx*1.08);});
    }
    arm(L,le,lh,false);leg([-3.8,0],l0,l1,false,k0);leg([3.8,0],r0,r1,true,k1);
    if(!jacket){const flare=clamp((t1-t0)*.15+F.mid*3,3,16);
      path(ctx,pal[2],q=>{q.moveTo(-5,-5);q.quadraticCurveTo(-10,1,-12-flare,11);q.quadraticCurveTo(-9,17,-3,13);q.quadraticCurveTo(5,18,13+flare*.45,9);q.quadraticCurveTo(8,3,4,-5);q.closePath();});
      cloth(ctx,[[-2,-5],[-4,13],[-12-flare,11],[-8,5]],pal[1]);
      line(ctx,'#f88b7a',.65,q=>{q.moveTo(1,-3);q.quadraticCurveTo(-1,5,-2,12);});
    }
    path(ctx,pal[2],q=>{q.moveTo(...L);q.quadraticCurveTo(neck[0]-1,-24,neck[0]+7,-22);q.quadraticCurveTo(neck[0]+6,-15,4.3,-6);q.lineTo(6,1);q.quadraticCurveTo(1,3,-5,1);q.quadraticCurveTo(-3,-6,neck[0]-5,-13);q.closePath();});
    if(jacket){cloth(ctx,[[neck[0]-3,-23],[neck[0]+3,-23],[2,-9]],'#ede1ba');cloth(ctx,[[neck[0]+.3,-22],[neck[0]+2.2,-22],[1.5,-13],[0,-12]],'#bc795f');
      cloth(ctx,[[neck[0]-5,-23],[neck[0]-1,-20],[.3,-10],[neck[0]-5,-17],[neck[0]-3.5,-18]],'#58536c');
      line(ctx,'#977e84',.65,q=>{q.moveTo(1,-7);q.lineTo(4.2,-7.8);});}
    else{cloth(ctx,[[neck[0]-5.5,-22],[neck[0]+5.5,-22],[neck[0]+1,-16],[neck[0]-1,-16]],pal[5]);
      line(ctx,'#ffd0a3',.8,q=>{q.moveTo(-4,-3);q.quadraticCurveTo(-1,-1.5,4.5,-3.4);});}
    taper(ctx,neck,[neck[0]-1,-29],2.3,2,pal[4]);
    ctx.save();ctx.translate(neck[0]-.3,-32);ctx.rotate((head+F.mid*4)*rad);
    path(ctx,pal[5],q=>{q.moveTo(-4.7,-3.5);q.quadraticCurveTo(0,-8,4.4,-3.4);q.lineTo(4.2,-1);q.lineTo(5.4,.5);q.lineTo(4.2,.9);q.quadraticCurveTo(3.8,5,1,5);q.quadraticCurveTo(-3.1,4.5,-4,1.4);q.closePath();});
    path(ctx,pal[0],q=>{q.moveTo(-4.8,2.4);q.bezierCurveTo(-7,-1,-6.4,-7,-1.2,-7.3);q.quadraticCurveTo(4.3,-8.4,4.9,-4.0);q.quadraticCurveTo(2,-2.5,-1.2,-3.5);q.lineTo(-3.3,1.2);q.closePath();});
    line(ctx,'#6b424d',.50,q=>{q.moveTo(1.75,-1.7);q.quadraticCurveTo(2.65,-2.08,3.37,-1.73);});line(ctx,'#a6625f',.45,q=>{q.moveTo(2.4,2.31);q.lineTo(3.55,2.0);});
    if(!jacket){ellipse(ctx,-5.4,-4.6,2.8,3.0,pal[0]);ellipse(ctx,-3.15,1.6,1.15,1.4,'#ffd28b');}
    ctx.restore();arm(R,re,rh,true);ctx.restore();
  }

  const echoes=Array.from({length:4},()=>({life:0,x:0})),dust=Array.from({length:16},()=>({life:0,x:0,y:0,dx:0,dy:0}));
  let waveId=0,dustId=0;
  function frame(now){
    requestAnimationFrame(frame);if(document.hidden){last=0;next=0;return;}
    if(now<next)return;next=now+1000/(reduced.matches?24:40)-1;
    const dt=last?Math.min(.07,(now-last)/1000):1/40;last=now;
    const raw=window.fjordOutput?.sample()??null,F=audio.update(raw,dt,now/1000),scale=reduced.matches?.55:1;
    sceneTime+=dt*scale*(.87+F.energy*.59+F.mid*.30);
    accent*=Math.exp(-dt*4.3);if(F.beat){accent=Math.max(accent,F.beatStrength);side=1-side;const e=echoes[waveId++%echoes.length];e.life=1;e.x=W*(side?.64:.355);}
    if(F.highAttack>.085&&!reduced.matches){for(let j=0;j<2;j++){const v=dust[dustId++%dust.length];v.life=.78+j*.13;v.x=W*(side?.65:.36)+Math.sin(dustId*2.3)*s*9;v.y=base-(53+Math.sin(dustId)*9)*s;v.dx=Math.sin(dustId*2.574)*s*11;v.dy=-s*(12+dustId%7);}}
    ctx.drawImage(plate,0,0,W,H);
    if(F.energy>.025){
      ctx.save();ctx.globalAlpha=Math.min(.23,.19*F.mid+.07*F.pulse);
      cloth(ctx,[[W*.17,0],[W*.22,0],[W*.64,rail],[W*.40,rail]],'#ffe5b2');
      cloth(ctx,[[W*.82,0],[W*.87,0],[W*.55,rail],[W*.37,rail]],'#fff1c9');ctx.restore();
    }
    for(const e of echoes){if(e.life<=0)continue;e.life=Math.max(0,e.life-dt*1.45);const f=1-e.life;
      ctx.save();ctx.globalAlpha=e.life*.58;line(ctx,'#ffdbaf',1.25,p=>p.ellipse(e.x,base+s*.8,s*(5+f*45),s*(.8+f*6),0,0,tau));ctx.restore();}
    person(1,dt,F,now*.001);person(0,dt,F,now*.001);
    if(F.detail){ctx.fillStyle='#ffe3a9';for(let i=0;i<40;i++){const level=F.detail.bands[i];if(level<.035)continue;
      const x=W*(.12+.76*i/39);ctx.globalAlpha=level*.6;ctx.fillRect(x,rail-Math.max(.7,level*2.3*s),Math.max(1,W*.0026),Math.max(1,level*2.3*s));}ctx.globalAlpha=1;}
    for(const v of dust){if(v.life<=0)continue;v.life-=dt;v.x+=v.dx*dt;v.y+=v.dy*dt;v.dy+=dt*s*7;
      ctx.save();ctx.globalAlpha=Math.min(.8,Math.max(0,v.life)*1.2);cloth(ctx,[[v.x,v.y-2.1*s],[v.x+1.0*s,v.y],[v.x,v.y+2.1*s],[v.x-1.0*s,v.y]],'#ffe7bf');ctx.restore();}
  }
  const toggle=()=>{document.body.classList.toggle('cinema');layout();};
  canvas.addEventListener('click',toggle);canvas.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
  addEventListener('resize',layout);layout();requestAnimationFrame(frame);
})();
