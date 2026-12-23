// Atlas of timed points. Coordinates are normalized inside the playing area, so an
// in-flight arc remains reachable if the car display rotates or is expanded.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),cv=$('gameCanvas'),g=cv.getContext('2d'),clock=window.FjordRhythm.create(),motion=window.FjordMusicMotion.create();
  const tau=Math.PI*2,cl=(n,a,b)=>Math.max(a,Math.min(b,n)),rm=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#152e35',gold='#f1cf99',mint='#ade4cf',tea='#f4aa81';
  const modeLabels={waiting:'Đang nghe nhịp bài',live:'Bám nhịp bài · ước lượng',practice:'Nhịp tập · không có nhạc',chart:'Theo bản nhịp'};
  const grades={perfect:'Chuẩn tuyệt đối',great:'Rất khớp',good:'Đúng nhịp',miss:'Lệch nhịp'};
  const chart=[[.13,.54],[.62,.28],[.84,.67],[.38,.75],[.22,.22],[.74,.48],[.54,.79],[.14,.53],[.42,.32],[.84,.26],[.72,.73],[.30,.69]];
  let W=1,H=1,x0=0,y0=0,xr=1,yr=1,R=28,sx=1,sy=1,plate=null;
  let on=false,menu=false,practice=false,st=null,epoch=null,serial=0,tailEnd=0,score=0,combo=0,raf=0,deadline=0,last=0;
  let cue=[],tracking=null,note='',noteTo=0,lastHint='',src='',lastScore='',flash=-2e5,flashX=.5,flashY=.5,flashName='';
  const point={x:.5,y:.5,id:null,keyboard:false},keys=Object.create(null);
  // The comet has a visible approach and a physical, sampled trail. It uses the
  // same pointer position, hit testing and curve coverage as a human, never DOM events.
  const AUTO_ID=-2,trailX=new Float32Array(12),trailY=new Float32Array(12),sessions=new Map();
  let automatic=true,stars=0,approach=null,trailCount=0,trailWrite=0,impact=-1e6;
  const key=()=>String(automatic)+':'+String(practice);
  function saveState(){sessions.set(key(),{score,combo,serial,stars});}
  function loadState(){const s=sessions.get(key());score=s?.score||0;combo=s?.combo||0;serial=s?.serial||0;stars=s?.stars||0;}
  function pilot(mode){saveState();automatic=mode;loadState();clear();noteTo=0;flash=impact=-1e6;
    point.x=point.y=.5;point.keyboard=false;document.body.classList.toggle('or-auto',mode);
    $('orAuto').setAttribute('aria-pressed',String(mode));$('orHand').setAttribute('aria-pressed',String(!mode));labelScore();
  }
  const outlines=Array.from({length:3},()=>({at:-2e5,amp:0}));let waveNo=0;
  const labelScore=()=>{const s=automatic?stars+' sao':score+' điểm'+(combo>1?' · ×'+combo:'');if(s!==lastScore){lastScore=s;$('orScore').textContent=s;}};
  function message(s,d=900){note=s;noteTo=performance.now()+d;}
  function cleanCapture(){
    if(point.id!==null&&point.id>=0&&cv.hasPointerCapture?.(point.id)){try{cv.releasePointerCapture(point.id);}catch{}}
    point.id=null;tracking=null;
  }
  function clear(){
    cleanCapture();cue.length=0;tailEnd=0;approach=null;trailCount=trailWrite=0;Object.keys(keys).forEach(k=>delete keys[k]);
  }
  function openDeck(b){menu=b;clear();noteTo=0;document.body.classList.remove('cinema');document.body.classList.toggle('or-player',b);
    $('deck').hidden=!b;$('orMusic').setAttribute('aria-expanded',String(b));$('orMusic').textContent=b?'Về bản đồ':'Nhạc';}
  const X=u=>x0+u*xr,Y=v=>y0+v*yr;
  // Deterministic, bounded cue placement. A capped amount of look-ahead provides
  // one visible preview circle but never stacks multiple active targets at once.
  function fill(now){
    if(cue.length>=2)return;
    const P=st.periodMs||550,lead=cl(1.55*P,370,1180);
    const events=clock.upcoming(12,lead);
    for(let j=0;j<events.length&&cue.length<2;j++){
      const e=events[j];if(e.epoch!==epoch||e.timeMs<tailEnd-2)continue;
      const sliding=(serial+1)%3===0,q=(serial+Math.floor(serial/5))%chart.length,p=chart[q];
      const nextBeat=P<430?(events[j+2]||events[j+1]):events[j+1];if(sliding&&(!nextBeat||nextBeat.epoch!==e.epoch))break;
      // Each phrase grows a new geometric path. Spectral balance tilts the handle
      // only at cue creation; the advertised target never jumps between frames.
      const qEnd=chart[(q+(serial%2?2:1))%chart.length],dx=qEnd[0]-p[0],dy=qEnd[1]-p[1];
      const limit=cl((nextBeat?nextBeat.timeMs-e.timeMs:P)*.36,72,260);
      const stretch=sliding?Math.min(1,limit/Math.max(1,Math.hypot(dx*xr,dy*yr))):1;
      const ex=p[0]+dx*stretch,ey=p[1]+dy*stretch,dir=motion.frame.rawHigh>motion.frame.rawBass?1:-1;
      const a={epoch:e.epoch,when:e.timeMs,end:sliding?nextBeat.timeMs:e.timeMs,
        id:e.id,kind:sliding?'slide':'tap',x:p[0],y:p[1],ex,ey,cx:cl((p[0]+ex)*.5+(ey-p[1])*.32*dir,.08,.92),cy:cl((p[1]+ey)*.5-(ex-p[0])*.32*dir,.08,.92),reveal:e.timeMs-lead,no:serial+1};
      cue.push(a);serial++;tailEnd=a.end+Math.max(445,1.25*P);
    }
  }
  function traceAt(a,u){const v=1-u;return {x:v*v*a.x+2*u*v*a.cx+u*u*a.ex,y:v*v*a.y+2*u*v*a.cy+u*u*a.ey};}
  const dist=(u,v)=>Math.hypot((u-point.x)*xr,(v-point.y)*yr);
  function resolve(ok,pts,label,p){
    const a=cue.shift();if(!a)return;
    if(ok){if(automatic)stars++;else score+=Math.max(0,Math.round(pts));combo++;}else combo=0;
    if(automatic&&ok)label=a.kind==='slide'?'Đã nối quỹ đạo':'Đã bắt sao';
    const x=p?.x??a.x,y=p?.y??a.y;flash=performance.now();flashX=x;flashY=y;flashName=label;
    cleanCapture();labelScore();message(label,720);
  }
  function follow(now){
    const a=cue[0],s=tracking;if(!s||!a)return;
    const u=cl((now-a.when)/(a.end-a.when),0,1),pos=traceAt(a,u),end=Math.min(now,a.end);
    const distFrom=dist(pos.x,pos.y),elapsed=cl(end-Math.max(s.prev,a.when),0,90);
    if(elapsed>0){s.seen+=elapsed;if(distFrom<=R*1.58)s.good+=elapsed;}s.prev=end;
    if(now>=a.end){
      const ratio=s.good/Math.max(s.seen,(a.end-a.when)*.63,1),ok=ratio>=.67&&distFrom<=R*2;
      resolve(ok,ok?s.points*(1+.7*ratio):0,ok?'Đã nối quỹ đạo':'Lệch đường cung',pos);
    }
  }
  function press(now,id){
    if(!on||menu||!st?.locked||!cue.length||tracking||(id===AUTO_ID)!==automatic)return;
    const a=cue[0];if(a.epoch!==epoch||dist(a.x,a.y)>R*1.36)return;
    if(now<a.when-210){message('Chờ vành thu sát vòng tròn.',580);return;}
    const r=clock.judge(a.when,now,a.epoch);if(!r?.grade)return;
    const label=grades[r.grade.toLowerCase()]||r.grade,ok=r.grade.toLowerCase()!=='miss';
    if(!ok||a.kind==='tap'){
      resolve(ok,r.points||0,label,a);return;
    }
    point.id=id;tracking={points:r.points||0,prev:now,good:0,seen:0};message('Giữ và theo ngôi sao dọc đường cung.',650);
    if(id>=0){try{cv.setPointerCapture(id);}catch{}}
  }
  function release(now,id){
    if(!tracking||id!==point.id)return;follow(now);
    if(!tracking)return;const a=cue[0],nearEnd=now>=a.end-Math.min(95,(a.end-a.when)*.16),
      ok=nearEnd&&tracking.good/Math.max(tracking.seen,(a.end-a.when)*.57,1)>=.67&&dist(a.ex,a.ey)<=R*1.8;
    resolve(ok,ok?tracking.points*1.55:0,ok?'Đã nối quỹ đạo':'Nhấc tay trước khi hết cung',{x:a.ex,y:a.ey});
  }
  function pilotMove(now,dt){
    const a=cue[0];if(!a||!st.locked||a.epoch!==epoch)return;
    if(tracking){
      // Aim just ahead with a soft follow-through; charted endpoints are never
      // moved or extended. follow() still checks distance for the whole gesture.
      const u=cl((now-a.when+15)/(a.end-a.when),0,1),p=traceAt(a,u);
      const glide=u===1?1:1-Math.exp(-dt*30);
      point.x+=(p.x-point.x)*glide;point.y+=(p.y-point.y)*glide;
    }else{
      if(!approach||approach.id!==a.id)approach={id:a.id,s:now,x:point.x,y:point.y};
      const z=approach,u=cl((now-z.s)/Math.max(1,a.when-z.s-24),0,1),e=u*u*(3-2*u);
      const dx=a.x-z.x,dy=a.y-z.y,side=(a.no%2?1:-1)*(rm.matches?0:.18)*Math.sin(Math.PI*e);
      point.x=cl(z.x+dx*e-dy*side,0,1);point.y=cl(z.y+dy*e+dx*side,0,1);
      if(now>=a.when&&now<=a.when+145){impact=now;press(now,AUTO_ID);}
    }
    trailX[trailWrite]=point.x;trailY[trailWrite]=point.y;trailWrite=(trailWrite+1)%trailX.length;trailCount=Math.min(trailX.length,trailCount+1);
  }
  function frameStep(now,dt){
    const raw=window.fjordOutput?.sample()??null,F=motion.update(raw,dt,now/1000);st=clock.update(raw,F,now);
    if(epoch!==st.epoch){epoch=st.epoch;clear();noteTo=0;}
    if(!st.locked){if(cue.length||tracking)clear();}
    else if(!menu){
      if(!automatic&&point.keyboard){const v=Math.max(230,Math.min(590,Math.max(xr,yr)*.92)),u=keys.ArrowLeft?-1:keys.ArrowRight?1:0,w=keys.ArrowUp?-1:keys.ArrowDown?1:0;point.x=cl(point.x+u*v*dt/xr,-.06,1.06);point.y=cl(point.y+w*v*dt/yr,-.06,1.06);}
      fill(now);if(automatic)pilotMove(now,dt);
      if(tracking)follow(now);
      else if(cue[0]&&now>cue[0].when+220)resolve(false,0,'Qua nhịp',cue[0]);
      fill(now);
    }
    if(F.beat){outlines[waveNo].at=now;outlines[waveNo].amp=F.beatStrength;waveNo=(waveNo+1)%outlines.length;}
    const s=modeLabels[st.source]||modeLabels.waiting;if(s!==src){src=s;$('orSource').textContent=s;}
    const h=now<noteTo?note:!st.locked?'Chờ nhịp ổn định hoặc chọn Tập không nhạc.':automatic?(tracking?'Sao chổi đang lần theo đường cung.':'Sao chổi tự tìm vòng và chạm đúng nhịp.'):tracking?'Giữ đến hết đường cung.':cue[0]?.kind==='slide'?'Chạm đúng nhịp rồi kéo theo sao.':'Chạm khi hai vòng trùng nhau.';
    if(h!==lastHint){lastHint=h;$('orTip').textContent=h;}
  }
  function circle(c,x,y,r,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,Math.max(.1,r),0,tau);c.stroke();}
  function disc(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
  function stroke(c,x1,y1,x2,y2,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
  function star(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,s=i%2?r*.23:r;
      if(i)c.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s);else c.moveTo(x+Math.cos(a)*s,y+Math.sin(a)*s);}c.closePath();c.fill();
  }
  function size(){
    if(!g)return;W=Math.max(1,cv.clientWidth);H=Math.max(1,cv.clientHeight);const d=Math.min(devicePixelRatio||1,1.4,Math.sqrt(720000/(W*H)));
    const w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));if(plate&&w===cv.width&&h===cv.height&&sx===w/W&&sy===h/H)return;
    cv.width=w;cv.height=h;sx=w/W;sy=h/H;g.setTransform(sx,0,0,sy,0,0);
    R=cl(Math.min(W,H)*.070,23,39);x0=Math.max(R*1.8,W*.07);xr=Math.max(1,W-2*x0);
    y0=Math.min(H*.40,Math.max(79,H*.17)+R);yr=Math.max(.18*H,H-(H<460?49:75)-R-y0);
    plate=document.createElement('canvas');plate.width=w;plate.height=h;const c=plate.getContext('2d');c.scale(sx,sy);
    const wash=c.createLinearGradient(0,0,W*.54,H);wash.addColorStop(0,'#142831');wash.addColorStop(.45,'#2a4a4d');wash.addColorStop(.73,'#294549');wash.addColorStop(1,'#142e37');c.fillStyle=wash;c.fillRect(0,0,W,H);
    const p=Math.min(W,H)*.057,ox=W*.59,oy=H*.45;
    c.strokeStyle='#b1bba523';c.lineWidth=.8;for(let x=ox%p;x<W;x+=p)stroke(c,x,0,x,H,'#a8c0ac19',.8);
    for(let y=oy%p;y<H;y+=p)stroke(c,0,y,W,y,'#a8c0ac19',.8);
    c.save();c.translate(ox,oy);c.rotate(-.40);
    for(let n=0;n<8;n++){c.beginPath();c.ellipse(0,0,Math.min(W,H)*(.12+n*.08),Math.min(W,H)*(.078+n*.049),0,0,tau);c.strokeStyle=n%3?'#a3b9a32b':'#b6b38e43';c.stroke();}
    c.restore();const s=Math.min(W,H)*.156;
    circle(c,ox,oy,s*1.22,'#bcac7d43',1.1);
    for(let n=0;n<72;n++){const a=n*tau/72,r=n%6?s*1.17:s*1.11;stroke(c,ox+Math.cos(a)*r,oy+Math.sin(a)*r,ox+Math.cos(a)*s*1.22,oy+Math.sin(a)*s*1.22,'#c2b88a43',n%6?.7:1.3);}
    let seed=5631;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let n=0;n<130;n++){const x=rnd()*W,y=rnd()*H;if(n%18===0)star(c,x,y,2.6,'#e2cea48c');else{c.fillStyle=n%3?'#dfcfaa66':'#a8b8a54a';c.fillRect(x,y,1.2,1.2);}}
    stroke(c,ox-8,oy,ox+8,oy,'#cfce9a85');stroke(c,ox,oy-8,ox,oy+8,'#cfce9a85');
    if(!on)paint(0);
  }
  function trajectory(a){
    g.beginPath();g.moveTo(X(a.x),Y(a.y));g.quadraticCurveTo(X(a.cx),Y(a.cy),X(a.ex),Y(a.ey));
  }
  function target(a,now,first){
    const x=X(a.x),y=Y(a.y),c=a.kind==='slide'?tea:mint;
    if(!first){g.globalAlpha=.38;circle(g,x,y,R*.55,gold,1.2);g.font='600 '+Math.round(R*.46)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle=gold;g.fillText(String(a.no),x,y);g.globalAlpha=1;return;}
    const frac=cl((a.when-now)/(a.when-a.reveal),0,1),radius=R*(1+1.53*frac);
    if(a.kind==='slide'){
      g.lineCap='round';g.strokeStyle='#10262e';g.lineWidth=R*.81;trajectory(a);g.stroke();g.strokeStyle='#ae9176';g.lineWidth=R*.57;trajectory(a);g.stroke();
      g.strokeStyle='#304c4a';g.lineWidth=R*.42;trajectory(a);g.stroke();
      circle(g,X(a.ex),Y(a.ey),R*.55,tea,2);star(g,X(a.ex),Y(a.ey),R*.23,tea);
    }
    const captured=!!tracking,fade=captured?.55:1;
    g.globalAlpha=fade;disc(g,x,y,R,ink);circle(g,x,y,R,c,3);circle(g,x,y,R*.79,'#e7dfbc78',1);
    g.font='600 '+Math.round(R*.74)+'px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff1cd';g.fillText(String(a.no),x,y+1);
    if(!captured){circle(g,x,y,radius,frac<.17?'#fff1bc':c,frac<.17?3.2:2);g.beginPath();g.strokeStyle=c;g.lineWidth=3.2;g.arc(x,y,R+5,-Math.PI/2,-Math.PI/2+Math.max(.012,1-frac)*tau);g.stroke();}
    g.globalAlpha=1;
    if(captured){
      const u=cl((now-a.when)/(a.end-a.when),0,1),p=traceAt(a,u),xx=X(p.x),yy=Y(p.y);
      disc(g,xx,yy,R*.34,tea);star(g,xx,yy,R*.60,'#fff2d5');circle(g,xx,yy,R*1.05,dist(p.x,p.y)<R*1.58?mint:tea,2);
    }
  }
  function paint(now){
    if(!g||!plate)return;g.globalAlpha=1;g.drawImage(plate,0,0,W,H);const F=motion.frame,detail=F.active&&F.detail?.bands,n=detail?40:3,ox=W*.59,oy=H*.45,rr=Math.min(W,H)*.192;
    // Only measured bins light the brass graduation; no detailed spectrum is invented.
    if(F.active)for(let i=0;i<n;i++){const a=detail?detail[i]:i===0?F.bass:i===1?F.mid:F.high;if(a<.028)continue;const phi=(i+.5)/n*tau-Math.PI/2,u=Math.cos(phi),v=Math.sin(phi);g.globalAlpha=.24+.51*a;stroke(g,ox+rr*u,oy+rr*v,ox+(rr+R*(.12+a*.5))*u,oy+(rr+R*(.12+a*.5))*v,i<n/2?gold:mint,detail?1.4:3);}g.globalAlpha=1;
    for(const q of outlines){const a=(now-q.at)/800;if(a<0||a>=1)continue;g.globalAlpha=(1-a)*(.1+.26*q.amp)*(rm.matches?.5:1);circle(g,ox,oy,rr*(.96+.83*a),mint,1.7);}g.globalAlpha=1;
    if(cue[1]&&now>=cue[1].reveal-430){const b=cue[1],a=cue[0];g.globalAlpha=.28;g.setLineDash([3,7]);stroke(g,X(a.kind==='slide'?a.ex:a.x),Y(a.kind==='slide'?a.ey:a.y),X(b.x),Y(b.y),gold);g.setLineDash([]);g.globalAlpha=1;target(b,now,false);}
    if(cue[0]&&!menu)target(cue[0],now,true);
    if(automatic&&st?.locked&&!menu&&trailCount){
      const n=trailX.length;g.lineCap='round';
      for(let j=1;j<trailCount;j++){const a=(trailWrite-trailCount+j-1+n)%n,b=(a+1)%n;g.globalAlpha=.08+.60*j/trailCount;
        stroke(g,X(trailX[a]),Y(trailY[a]),X(trailX[b]),Y(trailY[b]),tracking?tea:mint,1+2.8*j/trailCount);}
      const xx=X(point.x),yy=Y(point.y),pulse=cl(1-(now-impact)/250,0,1);
      g.globalAlpha=1;disc(g,xx,yy,tracking?6:4,ink);star(g,xx,yy,7+4*pulse,'#fff1cd');
      if(pulse&& !rm.matches){g.globalAlpha=pulse*.83;circle(g,xx,yy,8+(1-pulse)*13,gold,1.4);g.globalAlpha=1;}
    }
    if(!automatic&&point.keyboard&&!menu){const xx=X(point.x),yy=Y(point.y);circle(g,xx,yy,8,'#fff2cb',1.4);stroke(g,xx-12,yy,xx-5,yy,gold);stroke(g,xx+5,yy,xx+12,yy,gold);}
    const age=(now-flash)/650;if(age>=0&&age<1&&!menu){
      g.globalAlpha=1-age;const xx=X(flashX),yy=Y(flashY);circle(g,xx,yy,R*(.6+.75*age),gold,1.6);
      g.fillStyle='#fff0c5';g.font='bold '+Math.max(13,R*.55)+'px system-ui';g.textAlign='center';g.fillText(flashName,cl(xx,65,W-65),yy-R*(1.2+.3*age));g.globalAlpha=1;
    }
  }
  function setPoint(e){const r=cv.getBoundingClientRect();point.x=(e.clientX-r.left-x0)/xr;point.y=(e.clientY-r.top-y0)/yr;}
  cv.addEventListener('pointerdown',e=>{if(!on||e.isPrimary===false)return;if(menu){openDeck(false);return;}if(automatic||point.id!==null)return;
    e.preventDefault();cv.focus({preventScroll:true});point.keyboard=false;setPoint(e);press(performance.now(),e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(point.id===e.pointerId)setPoint(e);});
  cv.addEventListener('pointerup',e=>{if(e.pointerId!==point.id)return;setPoint(e);release(performance.now(),e.pointerId);});
  cv.addEventListener('pointercancel',e=>{if(point.id!==e.pointerId)return;clear();message('Cử chỉ bị ngắt. Chờ vòng tiếp theo.',650);});
  cv.addEventListener('keydown',e=>{if(!on||menu||automatic||document.querySelector('dialog[open]'))return;
    if(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].includes(e.key)){e.preventDefault();point.keyboard=true;keys[e.key]=true;}
    if(e.code==='Space'&&!e.repeat){e.preventDefault();point.keyboard=true;press(performance.now(),-1);}
  });
  cv.addEventListener('keyup',e=>{delete keys[e.key];if(e.code==='Space'&&point.id===-1){e.preventDefault();release(performance.now(),-1);}});
  cv.addEventListener('blur',()=>{for(const k of Object.keys(keys))delete keys[k];if(point.id===-1)clear();});
  function loop(now){raf=0;if(!on||document.hidden)return;
    if(!deadline||now+.5>=deadline){const ms=1000/(rm.matches?30:45),dt=last?cl((now-last)/1000,0,.13):0;
      deadline=deadline?deadline+Math.max(1,Math.floor((now-deadline)/ms)+1)*ms:now+ms;last=now;frameStep(now,dt);paint(now);}
    raf=requestAnimationFrame(loop);
  }
  function schedule(){if(raf)cancelAnimationFrame(raf);raf=last=deadline=0;if(on&&!document.hidden)raf=requestAnimationFrame(loop);}
  $('orAuto').onclick=()=>{if(!automatic)pilot(true);};$('orHand').onclick=()=>{if(automatic)pilot(false);};
  $('orMusic').onclick=()=>openDeck(!menu);$('hide').addEventListener('click',()=>openDeck(false));$('orMode').onclick=()=>{
    saveState();practice=!practice;loadState();clock.setPractice(practice);clear();epoch=null;labelScore();$('orMode').setAttribute('aria-pressed',String(practice));$('orMode').textContent=practice?'Theo bài nhạc':'Tập không nhạc';};
  window.startChillMode=()=>{if(on)return;on=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;$('orHud').hidden=$('orFooter').hidden=$('orMusic').hidden=false;openDeck(false);pilot(true);size();labelScore();schedule();};
  document.addEventListener('visibilitychange',()=>{clear();epoch=null;if(document.hidden){clock.reset();if(practice)clock.setPractice(true);}schedule();});window.addEventListener('resize',size);
})();
