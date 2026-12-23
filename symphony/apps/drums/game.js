// Thủy đình. The puppets have their own silent choreography. Actual sound adds
// strikes immediately; it is never required to start or to keep the scene moving.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),view=$('drTheatre'),cv=$('drWater'),c=cv.getContext('2d',{alpha:false}),bg=document.createElement('canvas');
  if(!c)return;
  const art=window.DrumWoodcut,motion=window.FjordMusicMotion.create(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const {oval,line}=art,TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const paint=['#ffbe73','#83ded0','#ffdd93'],shade=['#c85543','#48a396','#e4ad5e'];
  const cast=[0,1,2].map(i=>({i,x:0,y:0,s:1,face:i===2?-1:1,hand:i%2,last:[-3,-4],power:[.4,.4],press:0,accent:0,edge:-3,turn:0}));
  // Uneven rests and changes of player are stage directions, not a metronome.
  const acts=[['Mở hội',[[0,.67],[1,.46],[0,.91],[2,.56],[1,.43],[2,.71],[0,1.4]]],
    ['Gọi qua bến',[[1,.51],[1,.27],[2,.83],[2,.42],[0,.63],[1,.35],[0,1.28]]],
    ['Chim chuyền cành',[[2,.32],[1,.49],[2,.35],[0,.8],[1,.27],[2,.49],[1,.71],[0,1.1]]],
    ['Hai bờ đối đáp',[[0,.65],[2,.37],[2,.35],[0,.85],[1,.36],[1,.33],[2,.56],[0,1.32]]],
    ['Khép vòng sen',[[2,.61],[1,.72],[0,.86],[2,.35],[1,.44],[0,.93],[0,1.65]]]];
  const ripples=Array.from({length:14},()=>({age:10})),flights=Array.from({length:6},()=>({age:2,dur:1})),sparks=Array.from({length:36},()=>({life:0}));
  let rp=0,fl=0,sp=0,act=0,step=0,next=.33,time=0,last=0,nextPaint=0,raf=0,W=1,H=1,dpr=1,open=false,quiet=false;
  let sceneX=0,sceneY=0,brass=1;const sin=Array.from({length:40},(_,i)=>Math.sin((i+.5)*TAU/40)),cos=Array.from({length:40},(_,i)=>Math.cos((i+.5)*TAU/40));
  document.body.classList.add('chill','drShow');
  function pose(i){const a=cast[i];return {x:a.x+a.s*a.face*(i===0?25:i===1?20:22),y:a.y-a.s*(i===0?52:i===1?52:58)}}
  function fit(){const w=Math.round(view.clientWidth),h=Math.round(view.clientHeight);if(!w||!h)return;
    const d=Math.max(.55,Math.min(1.5,devicePixelRatio||1,Math.sqrt(850000/(w*h))));if(W===w&&H===h&&d===dpr&&cv.width>1)return;W=w;H=h;dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);
    const tall=w/h<.88,mid=w/h<1.24;const hero=Math.min(w*(tall?.68:mid?.48:.40)/164,h*(tall?.45:.65)/174),small=Math.min(hero*.81,w*(tall?.34:.29)/138,h*.43/165);
    Object.assign(cast[0],{x:w*(tall?.49:.52),y:h*(tall?.784:.86),s:hero});Object.assign(cast[1],{x:w*(tall?.24:.22),y:h*(tall?.50:.64),s:small});Object.assign(cast[2],{x:w*(tall?.76:.80),y:h*(tall?.54:.67),s:small*1.05});
    sceneX=w*(tall?.60:.59);sceneY=h*(tall?.26:.27);brass=Math.min(w*.27,h*.19);
    const cache=Math.min(1.1,d);bg.width=Math.round(w*cache);bg.height=Math.round(h*cache);art.landscape(bg,w,h,sceneX,sceneY);
  }
  function wave(i,force,source){const a=cast[i],p=ripples[rp++%ripples.length];Object.assign(p,{i,x:a.x,y:a.y+2*a.s,age:0,power:force,s:a.s,source});}
  function scatter(i,n,strength){const a=cast[i],p=pose(i);for(let j=0;j<n;j++){const s=sparks[sp++%sparks.length],dir=(j+.6)/(n+.2)*Math.PI+.17*Math.sin((sp+4)*2.4),v=a.s*(28+(j%3)*15+30*strength);
    Object.assign(s,{i,x:p.x,y:p.y-3*a.s,vx:Math.cos(dir)*v,vy:-Math.sin(dir)*v-12*a.s,life:.38+.09*(j%3),age:0,s:a.s*(.5+strength*.5)});}}
  function bird(from,to,quality){if(from===to)return;const f=flights[fl++%flights.length];Object.assign(f,{from,to,age:0,dur:.72+.16*((fl+to)%3),quality});}
  function hit(i,power,source){const a=cast[i];if(source!=='music'&&time-a.edge<.105)return; // do not hide an actual attack with a weaker choreographed tap
    a.hand^=1;a.last[a.hand]=time;a.power[a.hand]=power;a.press=Math.max(a.press,power);a.turn+=(i===2?.68:.29)*power;
    if(source==='music'){a.edge=time;a.accent=Math.max(a.accent,power);if(i===0){wave(0,power,1);scatter(0,4,power)}else if(i===1){if(time-a.last[1-a.hand]>.20)bird(1,(fl%2?0:2),power);scatter(1,3,power)}else scatter(2,6,power)}
    else if(source==='touch'){wave(i,.57,0);scatter(i,3,.7)}else if(i===0)wave(i,.31,0);
  }
  function direct(dt,m){time+=dt;const old=acts[act][1];if(time>=next){const [i,delay]=old[step],dest=old[(step+1)%old.length][0];
    hit(i,.44+(step===0?.10:0),'stage');if(step%3===1&&i!==dest)bird(i,dest,.38);
    next=time+delay*(quiet?1.12:1);if(++step===old.length){step=0;act=(act+1)%acts.length;$('drAct').textContent=acts[act][0]}}
    if(m.active){if(m.beat)hit(0,.66+.34*m.beatStrength,'music');if(m.midAttack>.095)hit(1,.49+.51*m.midAttack,'music');if(m.highAttack>.09)hit(2,.46+.54*m.highAttack,'music')}
    for(const a of cast){a.press*=Math.exp(-dt*8.6);a.accent*=Math.exp(-dt*(a.i===2?7.6:5.2))}for(const p of ripples)p.age+=dt;for(const f of flights)f.age+=dt;
    for(const s of sparks)if(s.life>0&&s.age<s.life){s.age+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=67*s.s*dt}
  }
  function foil(m){const f=quiet?.5:1,B=m.bass*f,M=m.mid*f,T=m.high*f;
    const K=m.detail?.bands;if(K){c.lineWidth=Math.max(.75,brass*.012);c.strokeStyle='rgba(255,222,155,'+(.23+.41*m.energy)+')';c.beginPath();for(let i=0;i<40;i++){const inner=1.078*brass,out=(1.10+K[i]*.25*f)*brass,x=cos[i],y=sin[i];c.moveTo(sceneX+inner*x,sceneY+inner*y);c.lineTo(sceneX+out*x,sceneY+out*y)}c.stroke();}
    else if(m.active){for(let i=0;i<3;i++){const v=i===0?B:i===1?M:T;c.strokeStyle=paint[i];c.globalAlpha=.18+.42*v;c.lineWidth=1+1.5*v;c.beginPath();const a=-2.85+i*TAU/3;c.arc(sceneX,sceneY,brass*(1.08+.055*v),a,a+1.36+.33*v);c.stroke()}c.globalAlpha=1}
    // Long silk pennants: only the little natural sway persists in silence.
    for(let j=0;j<4;j++){const x=W*(j<2?.08+j*.075:.85+(j-2)*.07),y=H*(.09+.017*(j%2)),len=Math.min(H*.19,W*.27)*(j%2?.85:1.16),wide=Math.max(4,Math.min(14,W*.011));
      const drift=(Math.sin(.54*time+j*1.57)*.038 + M*.19*Math.sin(time*1.8+j*.78))*(quiet?.55:1)*len;
      c.fillStyle=j%2?'#ba6953':'#698e83';c.beginPath();c.moveTo(x-wide,y);c.quadraticCurveTo(x-wide+drift*.3,y+len*.44,x+drift-wide*.6,y+len);c.lineTo(x+drift+wide*.55,y+len*.87);c.quadraticCurveTo(x+wide+drift*.45,y+len*.41,x+wide,y);c.fill();
      c.strokeStyle='#e8bc81';c.lineWidth=1.4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+drift*.28,y+len*.45,x+drift,y+len*.89);c.stroke()}
  }
  function limb(i,hand,a,lean,bob,m){const s=hand?1:-1,age=Math.min(3,time-a.last[hand]),power=a.power[hand];
    const lifted=1-Math.exp(-age*8.7),rebound=Math.sin(age*16)*Math.exp(-age*5.2)*power;
    const idle=Math.sin(time*(hand?1.31:1.08)+i*1.9+hand*1.1)*(quiet?.9:2.2)*lifted;
    const targetX=(i===0?25:i===1?19:24)+s*(i===0?10:i===1?8:13),targetY=(i===0?-52:i===1?-51:-53)+s*1.6;
    const tipX=targetX+lifted*(s*(9+i*2)-3)+idle,tipY=targetY-lifted*(34+10*power)-17*rebound+idle;
    const gripX=tipX-(hand?16:24)-lifted*(hand?2:4),gripY=tipY-(hand?18:10)+lifted*(hand?0:2);
    const shoulderX=(hand?-13:-43)+lean,shoulderY=-91+bob,dx=gripX-shoulderX,dy=gripY-shoulderY;
    const elX=shoulderX+dx*.43+s*2,elY=shoulderY+dy*.52+15+lifted*1.7;
    line(c,shoulderX,shoulderY,elX,elY,ink,12);line(c,shoulderX,shoulderY,elX,elY,art.palettes[i][hand?0:2],9.4);
    line(c,elX,elY,gripX,gripY,ink,7.5);line(c,elX,elY,gripX,gripY,hand?'#ebaa79':'#cc8c69',5.1);
    line(c,elX,elY,elX+(gripX-elX)*.22,elY+(gripY-elY)*.22,'#ebce86',7.9);
    line(c,gripX-3,gripY-4,tipX,tipY,'#392d30',4);line(c,gripX-3,gripY-4,tipX,tipY,i===2?'#e9c986':'#f5d799',2.7);
    if(i!==1)oval(c,tipX,tipY,i===0?3.9:2.3,i===0?3.5:2.1,hand?'#ecd883':'#ce7758',ink,.8);oval(c,gripX,gripY,3.5,3.6,'#edb582',ink,1);
  }
  const ink='#292c32';
  function performer(i,m){const a=cast[i],level=i===0?m.bass:i===1?m.mid:m.high;
    const sway=(Math.sin(time*(.69+i*.10)+i*1.7)*1.55+Math.sin(time*.43+i)*.78)* (quiet?.45:1);
    const lean=sway+2.7*a.press,bob=Math.sin(time*.77+i*1.23)*1.05+1.8*a.press;
    c.save();c.translate(a.x,a.y);c.scale(a.s*a.face,a.s);oval(c,1,1,67,7,'#152e309c');
    // The carving and drum stay sharp and stationary at rest. Jointed arms
    // solve from the carved shoulder to each real strike point on its surface.
    c.save();c.translate(lean,bob);c.rotate(.009*sway);c.drawImage(art.body[i],-86,-175,176,201);c.restore();
    limb(i,0,a,lean,bob,m);c.save();c.translate(24,-49);const tilt=(i===2?.028:.01)*Math.sin((time-a.last[a.hand])*24)*a.press;c.rotate(tilt);c.scale(1+(i===0?.034:.012)*a.press,1-.032*a.press);c.translate(-24,49);c.drawImage(art.inst[i],-86,-175,176,201);
    if(level>.014||a.accent>.01){c.globalAlpha=clamp(.52*level+.38*a.accent);if(i===0){oval(c,25,-52,29+4*level,9+2*level,null,'#fff1aa',1.15);oval(c,25,-52,14+9*a.accent,4.8+3*a.accent,null,'#fff5bb',.9)}else if(i===1){line(c,-2,-48,18,-55,'#b4ead0',2);line(c,32,-51,45,-53,'#fff2b3',1.8)}else{c.beginPath();c.moveTo(-11,-48);c.quadraticCurveTo(16,-36,54,-48);c.strokeStyle='#ffecb4';c.lineWidth=1.6+level*1.8;c.stroke()}c.globalAlpha=1}c.restore();
    limb(i,1,a,lean,bob,m);c.restore();
  }
  function water(){for(const p of ripples)if(p.age<1.65){const u=p.age/1.65;c.globalAlpha=(1-u)*(p.source?.69:.26);const radius=(13+u*(80+48*p.power))*p.s;
    oval(c,p.x,p.y,radius,radius*(.16+.015*u),null,p.source?'#ffd591':'#aec5ac',Math.max(.8,1.6*p.s*(1-u)));
    if(p.source&&u>.1)oval(c,p.x,p.y,radius*.77,radius*.13,null,'#d5b98b',1)}c.globalAlpha=1}
  function swallows(){for(const f of flights)if(f.age<f.dur){const u=f.age/f.dur,A=pose(f.from),B=pose(f.to),d=Math.abs(B.x-A.x),alt=Math.min(H*.16,Math.max(24,d*.23)),x=A.x+(B.x-A.x)*u,y=A.y+(B.y-A.y)*u-Math.sin(Math.PI*u)*alt;
    const heading=Math.atan2(B.y-A.y-Math.PI*Math.cos(Math.PI*u)*alt,B.x-A.x),size=clamp(Math.min(W,H)*.016,3.5,9)*(f.quality>.5?1.17:1);
    c.save();c.translate(x,y);c.rotate(heading);c.scale(size,size);c.globalAlpha=clamp(Math.min(u*8,(1-u)*8),0,.93);const wing=.65+.40*Math.sin(u*15);
    c.fillStyle=f.quality>.5?'#bcebd1':'#e8be87';c.beginPath();c.moveTo(1.3,0);c.lineTo(-1.1,-wing);c.lineTo(-.45,-.06);c.lineTo(-1.7,.45);c.lineTo(-.96,.42);c.lineTo(-.35,.17);c.lineTo(.1,.33);c.closePath();c.fill();c.restore()}
    for(const s of sparks)if(s.age<s.life){const k=1-s.age/s.life;const r=s.s*(1+2*k);c.globalAlpha=.9*k;c.fillStyle=paint[s.i];c.beginPath();c.moveTo(s.x-r,s.y);c.lineTo(s.x,s.y-r*1.68);c.lineTo(s.x+r,s.y);c.lineTo(s.x,s.y+r*1.68);c.closePath();c.fill()}c.globalAlpha=1;
  }
  function render(m){c.setTransform(dpr,0,0,dpr,0,0);c.lineCap=c.lineJoin='round';c.drawImage(bg,0,0,W,H);foil(m);water();performer(1,m);performer(2,m);performer(0,m);swallows()}
  function loop(stamp){raf=0;if(document.hidden)return;const dt=last?clamp((stamp-last)/1000,0,.09):0;last=stamp;quiet=reduce.matches;
    const raw=window.fjordOutput?.sample()||null,sound=motion.update(raw,dt,stamp/1000);direct(dt,sound);
    if(stamp>=nextPaint){nextPaint=stamp+(quiet?42:30);render(sound)}raf=requestAnimationFrame(loop)}
  function toggle(on){open=on;document.body.classList.remove('cinema');document.body.classList.toggle('drDeckOpen',open);$('deck').hidden=!open;$('drMusic').setAttribute('aria-expanded',String(open))}
  $('drMusic').onclick=()=>toggle(!open);$('hide')?.addEventListener('click',()=>toggle(false));
  function invite(x,y){let pick=-1,dist=Infinity;for(const a of cast){const t=pose(a.i),r=Math.hypot(x-t.x,(y-t.y)*.8)/a.s;if(r<dist){dist=r;pick=a.i}}if(pick>=0&&dist<102)hit(pick,.86,'touch')}
  view.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=cv.getBoundingClientRect();invite(e.clientX-r.left,e.clientY-r.top)});
  view.addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;const i='123'.indexOf(e.key);if(e.key.length===1&&i>=0){e.preventDefault();hit(i,.86,'touch')}});
  function suspend(){if(raf)cancelAnimationFrame(raf);raf=last=nextPaint=0}function resume(){if(!document.hidden&&!raf){fit();raf=requestAnimationFrame(loop)}}
  new ResizeObserver(fit).observe(view);window.addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume);
  fit();render(motion.frame);resume();
})();
