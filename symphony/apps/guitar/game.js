// A self-playing six-string archtop: a brass plectrum crosses actual strings,
// fretting pads change position and the same strings show their ringing modes.
(() => {
  'use strict';
  const TAU=Math.PI*2,cap=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
  const bed=document.createElement('canvas'),ring=new Float32Array(6),contact=new Float32Array(6),
    tint=['#ff9e71','#e9b078','#e5cf90','#b9d7ae','#8ed9cb','#afcce5'];
  const palette=['#f3c798','#ecc395','#dfcca7','#ded7c0','#cadacf','#deebdf'];
  const scores=[
    [0,3,2,4,1,3,2,5],[1,4,3,5,2,4,1,3],[0,2,5,3,4,2,1,4],[2,4,1,5,3,2,4,0]
  ];
  const voicing=[[3,2,0],[0,2,2],[2,3,2],[1,3,3]],voices=[1,3,4];
  let transform={x:0,y:0,r:0,s:1},t=0,elapsed=.3,cadence=.64,step=0,phrase=0,pickX=-5,pickY=101,goalX=-6,goalY=101,
    brush=null,nextSwitch=0,lastTouch=-10,pressure=0,halo=0,history=[],chord=[-66,-74,-53];
  const stringX=(k,y)=>(k-2.5)*mix(3.9,5.7,cap((y+144)/299,0,1));
  const fretY=f=>-144+295*(1-Math.pow(2,-(Math.max(0,f)-.30)/12));
  function pose(c){c.translate(transform.x,transform.y);c.rotate(transform.r);c.scale(transform.s,transform.s)}
  function ellipse(c,x,y,rx,ry,ink,stroke,width=1){
    c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);
    if(ink){c.fillStyle=ink;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function line(c,x1,y1,x2,y2,color,width=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  function belly(c){
    c.beginPath();c.moveTo(-17,-44);c.bezierCurveTo(-28,-48,-46,-46,-61,-38);
    c.bezierCurveTo(-89,-24,-88,5,-76,27);c.bezierCurveTo(-57,57,-70,76,-92,102);
    c.bezierCurveTo(-117,133,-117,183,-88,211);c.bezierCurveTo(-48,250,49,250,87,211);
    c.bezierCurveTo(117,181,116,134,89,101);c.bezierCurveTo(69,78,54,57,68,31);
    c.bezierCurveTo(84,1,76,-19,67,-27);c.bezierCurveTo(56,-35,54,-13,38,-10);
    c.bezierCurveTo(25,-8,20,-26,16,-43);c.closePath();
  }
  function bodyArt(c){
    c.save();c.translate(2,5);belly(c);c.fillStyle='#1c171f';c.fill();c.restore();
    const wood=c.createRadialGradient(-17,75,9,-6,91,157);
    wood.addColorStop(0,'#e5a65e');wood.addColorStop(.48,'#d58646');wood.addColorStop(.74,'#aa5939');wood.addColorStop(.93,'#6d3632');wood.addColorStop(1,'#492a2d');
    belly(c);c.fillStyle=wood;c.fill();c.strokeStyle='#251c27';c.lineWidth=3;c.stroke();
    c.save();c.clip();for(let j=0;j<160;j++){
      const x=-123+j*1.57,dr=Math.sin(j*1.73)*1.8;
      c.beginPath();c.moveTo(x,-65);c.bezierCurveTo(x+dr,8,x-dr*2,83,x+dr*.52,128);c.bezierCurveTo(x+dr*2,196,x-dr*.32,218,x+dr,250);
      c.lineWidth=.28+(j%3)*.13;c.strokeStyle=j%4?'#69332052':'#ffcd8565';c.stroke();
    }
    line(c,.5,-26,.5,247,'#522a283b',.8);c.restore();
    belly(c);c.strokeStyle='#f0ce95';c.lineWidth=3.2;c.stroke();belly(c);c.strokeStyle='#825b49';c.lineWidth=1.05;c.stroke();
    // Tortoiseshell pickguard, inlaid rosette and deep hollow sound box.
    c.beginPath();c.moveTo(35,56);c.bezierCurveTo(64,54,72,81,62,99);c.bezierCurveTo(60,107,41,117,37,138);
    c.bezierCurveTo(31,150,17,138,21,118);c.bezierCurveTo(21,100,42,91,35,56);c.closePath();c.fillStyle='#5a322d';c.fill();c.strokeStyle='#c08d5d';c.lineWidth=1;c.stroke();
    c.save();c.clip();for(let k=0;k<15;k++){const x=23+(k*23%45),yy=68+(k*49%69);ellipse(c,x,yy,3.1+(k%4),1.4,'#c4814a43')}c.restore();
    const cy=66;ellipse(c,0,cy,35,35,'#7d4c34','#e6bc7e',1.5);
    for(let i=0;i<4;i++)ellipse(c,0,cy,33.6-i*.8,33.6-i*.8,null,i%2?'#e8d5aa':'#534337',.55);
    for(let i=0;i<48;i++){const a=i*TAU/48;line(c,Math.cos(a)*30.3,cy+Math.sin(a)*30.3,Math.cos(a+.035)*32.3,cy+Math.sin(a+.035)*32.3,i%2?'#9fb49a':'#f3d29b',1.5)}
    ellipse(c,0,cy,29.6,29.6,'#27232a','#eac096',1);ellipse(c,-1,cy+1,27.7,27.7,'#201e23');
    c.beginPath();c.arc(1,cy+3,26,Math.PI*.14,Math.PI*.87);c.lineWidth=2;c.strokeStyle='#7c55423d';c.stroke();
    // Dark rosewood bridge, compensated bone saddle and six pearl pins.
    c.beginPath();c.moveTo(-37,151);c.quadraticCurveTo(-26,147,-19,149);c.lineTo(19,149);
    c.quadraticCurveTo(29,147,38,152);c.lineTo(35,169);c.quadraticCurveTo(0,161,-35,169);c.closePath();
    c.fillStyle='#47322d';c.fill();c.strokeStyle='#292327';c.lineWidth=1;c.stroke();
    line(c,-17,156,17,153,'#efe0be',2.9);
    for(let k=0;k<6;k++)ellipse(c,stringX(k,154),161,1.9,1.8,'#deca9d','#806f5e',.7);
    // The 3+3 headstock, tuning machines and mother-of-pearl luthier mark.
    for(let side=-1;side<=1;side+=2)for(let j=0;j<3;j++){
      const yy=-205+j*13;line(c,side*15,yy,side*21,yy-1,'#c8a27c',2.4);ellipse(c,side*23,yy-1,4.6,3.2,'#d8be90','#685347',.8);
    }
    c.beginPath();c.moveTo(-11,-143);c.lineTo(-17,-164);c.lineTo(-16,-207);c.quadraticCurveTo(-12,-218,-8,-214);
    c.quadraticCurveTo(0,-207,8,-214);c.quadraticCurveTo(17,-219,17,-206);c.lineTo(18,-165);c.lineTo(11,-143);c.closePath();
    c.fillStyle='#523b38';c.fill();c.strokeStyle='#e5bd86';c.lineWidth=1.55;c.stroke();
    c.beginPath();c.moveTo(0,-209);c.quadraticCurveTo(-1,-203,-5,-199);c.quadraticCurveTo(1,-200,4,-206);c.fillStyle='#dfcb9f';c.fill();
    for(let k=0;k<6;k++){const side=k<3?-1:1,yy=-173-13*(k<3?k:5-k);ellipse(c,side*11,yy,2.35,2.35,'#cfbca0','#493632',.6);line(c,side*11,yy,stringX(k,-144),-144,'#c6bcaa',.43)}
    const neck=c.createLinearGradient(-17,0,18,0);neck.addColorStop(0,'#413132');neck.addColorStop(.5,'#5a4139');neck.addColorStop(1,'#382c2d');
    c.beginPath();c.moveTo(-11,-145);c.lineTo(11,-145);c.lineTo(16,34);c.lineTo(-16,34);c.closePath();c.fillStyle=neck;c.fill();c.strokeStyle='#d7b382';c.lineWidth=1.1;c.stroke();
    for(let f=1;f<=15;f++){
      const yy=-144+295*(1-Math.pow(2,-f/12)),half=11+(yy+144)*.028;
      if(yy>33)break;line(c,-half,yy,half,yy,'#c0b5a1',1.0);
      if(f===3||f===5||f===7||f===9||f===12){const yy2=fretY(f);ellipse(c,f===12?-4:0,yy2,1.45,1.55,'#e4d2aa');if(f===12)ellipse(c,4,yy2,1.45,1.55,'#e4d2aa')}
    }
    line(c,-11,-145,11,-145,'#f5dfb3',2.4);
  }
  function size(w,h,dpr){
    const wide=w/h>1.27,angle=wide?-.97:-.22;
    const ww=238*Math.abs(Math.cos(angle))+475*Math.abs(Math.sin(angle)),hh=238*Math.abs(Math.sin(angle))+475*Math.abs(Math.cos(angle));
    transform={x:w*.5,y:h*.485,r:angle,s:Math.min(w/(ww+22),h/(hh+16))};
    const d=Math.min(dpr,1.25);bed.width=Math.max(1,Math.round(w*d));bed.height=Math.max(1,Math.round(h*d));
    const c=bed.getContext('2d');c.setTransform(bed.width/w,0,0,bed.height/h,0,0);
    const lamp=c.createRadialGradient(w*.48,h*.55,1,w*.46,h*.50,Math.max(w,h)*.72);
    lamp.addColorStop(0,'#754a40');lamp.addColorStop(.55,'#49353a');lamp.addColorStop(1,'#22252d');c.fillStyle=lamp;c.fillRect(0,0,w,h);
    // Woven velvet: texture is baked once, not rerun at animation rate.
    let seed=75254;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<Math.min(2800,w*h/165+350);i++){
      const a=rnd();c.fillStyle=a>.75?'#efc69e20':'#12172224';c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,.6+rnd()*.6)
    }
    c.save();pose(c);
    for(let j=0;j<7;j++)ellipse(c,0,83,108+j*8,110+j*8,null,j%3?'#e4ad7719':'#e4ad7738',.66);
    c.shadowColor='#170e1c9e';c.shadowBlur=10;c.shadowOffsetY=6;belly(c);c.fillStyle='#31232c';c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
    bodyArt(c);c.restore();
  }
  function pluck(k,strength,y=88){
    ring[k]=Math.max(ring[k],strength);contact[k]=1;goalX=stringX(k,y)+(k%2?1:-1)*2;
    goalY=y;history.push({k,y,life:1});if(history.length>10)history.shift();
  }
  function draw(c,w,h,dt,m,reduce){
    t+=dt;elapsed+=dt;nextSwitch+=dt;const soft=reduce?.44:1;
    for(let i=0;i<6;i++){ring[i]*=Math.exp(-dt*(2.4+i*.23));contact[i]*=Math.exp(-dt*6)}
    halo*=Math.exp(-dt*3.6);pressure*=Math.exp(-dt*4.0);
    cadence=mix(cadence,.67-m.mid*.23-m.high*.14,1-Math.exp(-dt*3));
    if(elapsed>=cadence){
      elapsed%=cadence;const k=scores[phrase][step%8];step++;
      pluck(k,.54+m.energy*.34,78+Math.sin(step*1.55)*11);
      if(step%8===0){phrase=(phrase+1)%4;nextSwitch=0}
    }
    if(m.beat){
      pressure=Math.max(pressure,m.beatStrength);halo=Math.max(halo,m.beatStrength);
      const from=(step%2===0?0:5);brush={from,dir:from===0?1:-1,age:0,sent:0,count:3+(m.bass>.46?3:1)};
      if(nextSwitch>1.9){phrase=(phrase+1+(m.high>.52?1:0))%4;nextSwitch=0}
    }
    if(brush){
      brush.age+=dt;
      while(brush.sent<brush.count&&brush.sent*.033<=brush.age){
        const k=brush.from+brush.dir*brush.sent++;pluck(k,.68+m.bass*.3,82+brush.sent*1.8)
      }if(brush.sent>=brush.count)brush=null;
    }
    pickX=mix(pickX,goalX,1-Math.exp(-dt*20));pickY=mix(pickY,goalY,1-Math.exp(-dt*12));
    for(const e of history)e.life-=dt*1.6;history=history.filter(e=>e.life>0);
    for(let i=0;i<3;i++){const target=fretY(voicing[phrase][i]+(m.mid>.62?2:1));chord[i]=mix(chord[i],target,1-Math.exp(-dt*5))}
    c.drawImage(bed,0,0,w,h);c.save();pose(c);
    const detail=m.detail?.bands;
    if(halo>.012||m.bass>.03){
      const a=halo*.26+m.bass*.12,sp=(1-halo)*9;
      for(let i=0;i<2;i++)ellipse(c,0,66,35+sp+i*3.4,35+sp+i*3.4,null,'rgba(255,206,148,'+a*soft/(i+1)+')',1.3)
    }
    // Forty measured bins fan out along the marquetry. No signal, no spectrum.
    if(detail){for(let j=0;j<40;j++){
      const a=-Math.PI*.20+j/39*Math.PI*1.40,v=detail[j],r=38,rr=r+v*8.5*soft;
      line(c,Math.cos(a)*r,66+Math.sin(a)*r,Math.cos(a)*rr,66+Math.sin(a)*rr,'rgba(248,221,167,'+(.18+.5*v)+')',1.4);
    }}
    // Six real vibrating strings. Aged wound bass wires and bright treble steel.
    for(let k=0;k<6;k++){
      const broad=k<2?m.bass:k<4?m.mid:m.high,drive=ring[k]*soft;
      c.beginPath();for(let j=0;j<=35;j++){
        const u=j/35,yy=-144+u*298,freq=detail?detail[Math.min(39,k*6+Math.floor(u*8))]:broad;
        const amp=(drive*(3.4-k*.19)+freq*.9)*Math.sin(Math.PI*u),xx=stringX(k,yy)+amp*Math.sin(u*Math.PI*(3+(k%3))+t*(24+k*2));
        if(j)c.lineTo(xx,yy);else c.moveTo(xx,yy)
      }
      c.strokeStyle=palette[k];c.lineWidth=1.13-k*.11+(.18*drive);c.stroke();
      if(ring[k]>.12){c.strokeStyle='rgba(255,222,161,'+(.28*ring[k])+')';c.lineWidth=2.4;c.stroke()}
    }
    // Fretting pads slide to the next voiced shape, visually anchored to frets.
    for(let j=0;j<3;j++){
      const k=voices[j],yy=chord[j],xx=stringX(k,yy);
      ellipse(c,xx+.45,yy+1.1,3.2,4,'#241c29a8');ellipse(c,xx,yy,2.6,3.4,'#9bb6a0','#f3dcaa',.65);
      line(c,xx-.95,yy-1.4,xx+.45,yy-1.8,'#fff0c6',.65);
    }
    for(const e of history){
      const xx=stringX(e.k,e.y),life=e.life;c.globalAlpha=life*.64*soft;
      ellipse(c,xx,e.y,2+(1-life)*7.2,1.3+(1-life)*4.2,null,tint[e.k],.8)
    }c.globalAlpha=1;
    // The articulated plectrum has a fixed pivot, a sprung brass bridge and a
    // tortoiseshell tip that actually crosses the glowing contact point.
    const px=pickX,py=pickY+(1-Math.max(...contact))*4;
    c.beginPath();c.moveTo(48,135);c.bezierCurveTo(43,108,24,py+14,px+3,py+2);
    c.strokeStyle='#573f33';c.lineWidth=3.5;c.stroke();c.strokeStyle='#dbc291';c.lineWidth=1.5;c.stroke();
    ellipse(c,48,135,3.7,3.7,'#b68b60','#ebd09e',.7);
    c.save();c.translate(px,py);c.rotate(-.43+(px/19)*.19);
    c.beginPath();c.moveTo(0,-1);c.bezierCurveTo(-3.2,4,-7.9,12,-6.1,14);c.bezierCurveTo(-2.1,17,5.2,16,7.1,12.8);c.bezierCurveTo(8.2,10.2,3.8,2,0,-1);
    c.fillStyle='#c78451';c.fill();c.strokeStyle='#fce2a8';c.lineWidth=.9;c.stroke();
    ellipse(c,0,10,1.4,1.8,'#5f4b43');c.restore();
    // Bass warms the spruce, highs catch the brass rather than flashing the screen.
    if(m.high>.015||pressure>.02)ellipse(c,48,135,2,2,'rgba(254,238,184,'+(.52*m.high+.20*pressure)+')');
    c.restore();
  }
  function touch(x,y){
    if(t-lastTouch<.12)return;lastTouch=t;const p=transform,xx=x-p.x,yy=y-p.y;
    const lx=(xx*Math.cos(p.r)+yy*Math.sin(p.r))/p.s,ly=(-xx*Math.sin(p.r)+yy*Math.cos(p.r))/p.s;
    if(ly<35||ly>146||Math.abs(lx)>60)return;const k=cap(Math.round(lx/(5.2)+2.5),0,5);pluck(k,.95,cap(ly,51,125))
  }
  window.FjordRecital.mount({size,draw,touch});
})();
