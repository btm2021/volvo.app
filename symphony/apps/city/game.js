// Phố Nhịp: dispatch the night train to the station printed on each ticket.
// All three frequency responses come from the same fresh native sample per frame.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
  const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
  const lerp = (a,b,t) => a+(b-a)*t;
  const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
  const TAU=Math.PI*2, GATE=.48, PARK=.992, CLEAR=6, FONT='system-ui, sans-serif';
  const stations=[
    {name:'Bến Sông', mark:'●', color:'#60e5ce'}, {name:'Phố Sách', mark:'■', color:'#f6bd6f'},
    {name:'Chợ Đêm', mark:'◆', color:'#ffa0be'}, {name:'Vườn Sao', mark:'✦', color:'#b9b2ff'},
    {name:'Cầu Mây', mark:'▲', color:'#83dffc'}, {name:'Tháp Đồng', mark:'⬢', color:'#e4da87'}
  ];
  const districts=[['Bờ sông','#122d42','#76c8c4'],['Phố cảng','#352d4c','#f3a572'],['Vườn đêm','#18383c','#8cd4a0']];
  const tones=['#52e4d0','#ffa67c','#daa2ff'];
  const btns=[$('ctLeft'),$('ctRight')], reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const audio=window.createBandResonance(), band=audio.levels;
  let W=1,H=1,D=1, horizon=0, near=0, clock=0, lastFrame=0, raf=0;
  let active=false, paused=false, automatic=false, music=false, live=false;
  let round=0, delivered=0, score=0, combo=0, record=0, lastTarget=-1;
  let paths=[], dest=0, chosen=-1, locked=false, progress=0, waiting=false, dwell=0;
  let peak=0,shock=0,lastHUD=0,driveReserve=0,releaseWait=0;
  let riders=0,door=-1,openUntil=0,lastDoor=-Infinity,lastKick=-Infinity,beatSpan=.64;
  const doorNames=['âm trung','âm cao'];
  function clearSignal(){door=-1;openUntil=0;lastDoor=-Infinity;lastKick=-Infinity;releaseWait=0;driveReserve=0;}
  function board(side){
    if(door<0||clock>openUntil||paused||music)return;
    const correct=side===door;door=-1;
    if(correct){riders++;driveReserve=Math.min(.12,driveReserve+.04);
      message(riders===3?'Đủ ba khách! Tàu được chạy tốc hành.':'Đón được khách · '+riders+'/3. Chờ cửa sáng tiếp theo.');}
    else message('Nhỡ một khách. Cửa sẽ mở lại ở tiếng trống sau.');
    drawHUD();
  }
  const marks=[], dust=[], MAX_DUST=48;
  try {record=Math.max(0,Number(localStorage.getItem('fjord.city.line.best.v1'))||0);} catch {}
  const ticket=()=>stations[paths[dest]], district=()=>districts[Math.floor(delivered/CLEAR)%districts.length];
  const message = txt => {if($('ctFeedback').textContent!==txt) $('ctFeedback').textContent=txt;};
  const pill=(el,on)=>el.setAttribute('aria-pressed',String(on));
  function drawHUD(){
    $('ctTarget').textContent=ticket().mark+' '+ticket().name;
    $('ctNum').textContent=String(round).padStart(3,'0');
    $('ctLeg').textContent=district()[0]+' · '+(delivered%CLEAR)+'/'+CLEAR+' vé';
    $('ctScore').textContent=score+' điểm';$('ctRecord').textContent='Kỷ lục '+record;
    for(let i=0;i<2;i++){
      const station=stations[paths[i]], b=btns[i], boarding=locked&&chosen===dest&&dwell<=0;
      b.style.setProperty('--line',boarding?tones[i+1]:station.color);
      b.querySelector('b').textContent=boarding?((i?'✧ ':'♫ ')+doorNames[i]):station.mark+' '+station.name;
      b.querySelector('small').textContent=boarding?(riders>=3?'ĐỦ KHÁCH':door===i?'CỬA ĐANG MỞ':(i?'CỬA PHẢI':'CỬA TRÁI')):(i?'GHI PHẢI ↗':'↖ GHI TRÁI');
      b.classList.toggle('ct-door-open',boarding&&door===i);pill(b,boarding?door===i:chosen===i);
      b.disabled=paused||automatic||(locked&&(!boarding||door<0||riders>=3));
    }
    pill($('ctAuto'),automatic);$('ctAuto').textContent=automatic?'Tự lái: bật':'Tự lái: tắt';
    pill($('ctPause'),paused);$('ctPause').textContent=paused?'Đi tiếp':'Tạm dừng';
  }
  function newTicket(){
    round++; let a=(Math.random()*stations.length)|0;
    if(a===lastTarget)a=(a+1+Math.floor(Math.random()*(stations.length-1)))%stations.length;
    const b=(a+1+Math.floor(Math.random()*(stations.length-1)))%stations.length;
    lastTarget=a;dest=Math.random()<.5?0:1;paths=dest?[b,a]:[a,b];
    progress=0;chosen=-1;locked=false;waiting=false;dwell=0;riders=0;door=-1;openUntil=0;lastDoor=-Infinity;releaseWait=0;driveReserve=0;
    message(automatic?'Tự lái đang đọc vé…':'Chọn ga trùng với vé. Có thể đổi trước ngã rẽ.');drawHUD();
  }
  function choose(i){
    if(!active||paused||locked||i<0||i>1)return;
    chosen=i;waiting=false;message('Đã chọn '+stations[paths[i]].name+' · '+(i?'ghi phải':'ghi trái'));drawHUD();
  }
  function dispatch(i){
    if(!active||automatic||paused||music||dwell>0)return;
    if(!locked){choose(i);return;}
    if(chosen===dest&&riders<3)board(i);
  }
  function arrive(){
    progress=1;dwell=1.75;
    if(chosen===dest){
      combo++;delivered++;
      const bonus=riders===3?5:0, points=10+Math.min(5,combo-1)+3*riders+bonus;score+=points;
      if(score>record){record=score;try{localStorage.setItem('fjord.city.line.best.v1',String(record));}catch{}}
      message(delivered%CLEAR===0?'Mở tuyến '+district()[0]+' · +'+points+' điểm':'Đúng ga! +'+points+' điểm'+(riders?' · '+riders+' khách':'')+(bonus?' · Tốc hành':'')+(combo>1?' · Chuỗi '+combo:''));
    }else{combo=0;message('Lỡ ga '+ticket().name+'. Vé tiếp theo ở phía trước.');}
    drawHUD();
  }
  function showMusic(on){
    music=on;clearSignal();if(active)drawHUD();document.body.classList.remove('cinema');document.body.classList.toggle('city-player',on);
    $('deck').hidden=!on;$('cityMusic').setAttribute('aria-expanded',String(on));$('cityMusic').textContent=on?'Về tuyến':'Nhạc';
    measure();
  }
  window.startChillMode=()=>{
    if(active)return;active=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;
    $('cityHud').hidden=$('cityConsole').hidden=$('cityMusic').hidden=false;
    newTicket();showMusic(false);measure();schedule();
  };
  $('cityMusic').onclick=()=>showMusic(!music);
  // Shared player hide normally enters cinema. Keep the dispatch controls accessible.
  $('hide').addEventListener('click',()=>showMusic(false));
  $('ctAuto').onclick=()=>{automatic=!automatic;if(automatic&&!locked)choose(dest);drawHUD();};
  $('ctPause').onclick=()=>{paused=!paused;clearSignal();drawHUD();message(paused?'Đã dừng tàu.':locked?'Tàu đang vào ga.':'Chọn hướng trên vé.');};
  btns.forEach((b,i)=>b.onclick=()=>dispatch(i));
  canvas.addEventListener('pointerup',e=>{
    if(!active)return;if(music){showMusic(false);return;}
    if(!automatic&&e.clientY>=horizon-38)dispatch(e.clientX<W/2?0:1);
  });
  document.addEventListener('keydown',e=>{
    if(!active||music||automatic||e.repeat||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();dispatch(Number(e.key==='ArrowRight'));}
  });
  // The FFT bridge returns nothing when unavailable. Raw BPM timers never open doors.
  function listen(dt){
    audio.read(dt);
    const prev=live;live=audio.live;
    peak=Math.max(0,peak-dt*2.6);shock=Math.max(0,shock-dt*1.7);
    if(!paused&&!music&&live&&audio.hits[0]){
      const gap=clock-lastKick;if(gap>=.32&&gap<=1.6)beatSpan=lerp(beatSpan,gap,.33);
      lastKick=clock;peak=shock=1;
      if(!waiting&&dwell<=0)driveReserve=Math.min(.11,driveReserve+.026+.023*band[0]);
      if(locked&&chosen===dest&&dwell<=0&&riders<3&&clock-lastDoor>=.58){
        // One real downbeat admits one passenger. The timbre at that moment selects the door;
        // changing the song changes the actual sequence of inputs, not only their colour.
        if(door<0||clock>openUntil){
          const midWeight=band[1]+.13*audio.accents[1],highWeight=band[2]+.13*audio.accents[2];
          door=highWeight>midWeight*.89?1:0;
          lastDoor=clock;openUntil=clock+clamp(beatSpan*.85,.48,.78);
          if(automatic)board(door);
          else{message((door?'✧ Cửa phải':'♫ Cửa trái')+' sáng · chạm để đón khách!');drawHUD();}
        }
      }
    }
    if(door>=0&&clock>openUntil){door=-1;drawHUD();}
    if(prev!==live&&active)drawHUD();
    if(clock-lastHUD>.18){lastHUD=clock;
      const label=live?(locked&&chosen===dest?'Nhạc đang mở cửa · '+riders+'/3 khách':clock-lastKick<1.65?'Có phổ âm · Tàu theo nhịp':'Có phổ âm · Chờ tiếng trống'):'Không có phổ · Tuyến thường';
      if($('ctSignal').textContent!==label){$('ctSignal').textContent=label;$('ctSignal').dataset.live=String(live);}
    }
  }
  function step(dt){
    if(paused||music)return;
    if(dwell>0){dwell-=dt;if(dwell<=0)newTicket();return;}
    if(automatic&&!locked&&chosen!==dest&&progress>.19)choose(dest);
    const extra=Math.min(driveReserve,dt*.135);driveReserve-=extra;
    const delta=(live?.082:.13)*dt+extra+(riders===3?.10*dt:0);
    if(!locked&&progress+delta>=GATE){
      if(chosen===-1){
        progress=GATE;if(!waiting){waiting=true;message('Tàu chờ ở ghi. Chọn ga ghi trên vé.');}return;
      }
      // A pulsing track releases the switch on its next actual kick. A sparse/silent track
      // coasts through instead of inventing a beat or indefinitely trapping the train.
      if(live&&clock-lastKick<1.65&&!audio.hits[0]&&releaseWait<Math.min(1.5,beatSpan*1.8)){
        if(!releaseWait)message('Đã đặt ghi · Chờ tiếng trống mở đường.');
        releaseWait+=dt;progress=GATE;return;
      }
      locked=true;waiting=false;releaseWait=0;
      message(chosen!==dest?'Đã khóa ghi · Đang vào '+stations[paths[chosen]].name:
        live?'Qua ghi. Trống mở cửa; chạm bên sáng để đón khách.':'Đã qua ghi · Tàu chạy tuyến thường.');drawHUD();
    }
    progress+=delta;
    if(progress>=PARK)arrive();
  }
  function measure(){
    const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;
    D=Math.min(1.5,devicePixelRatio||1);W=width;H=height;
    const bw=Math.max(1,Math.round(W*D)),bh=Math.max(1,Math.round(H*D));
    if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;ctx.setTransform(D,0,0,D,0,0);}
    const room=active&&!music?$('cityConsole').getBoundingClientRect().top:H*.86;
    const hudBottom=active?$('cityHud').getBoundingClientRect().bottom:75;
    horizon=clamp(Math.max(H*.44,hudBottom+32),65,H*.67);
    near=Math.max(horizon+44,Math.min(H*.91,room-10));
  }
  window.addEventListener('resize',measure);
  new ResizeObserver(measure).observe($('cityConsole'));
  const hash=n=>{const t=Math.sin(n*43.317)*49621.39;return t-Math.floor(t);};
  for(let i=0;i<42;i++)marks.push([hash(i+13),hash(i+173),hash(i+423)]);
  const line=(x1,y1,x2,y2,color,w=1)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
  const circ=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);ctx.fill();};
  function poly(points,fill,stroke,w=1){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}
  }
  function label(txt,x,y,size,color,align='center',weight=650){ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+FONT;ctx.textAlign=align;ctx.fillText(txt,x,y);}
  function sky(){
    const d=district(), g=ctx.createLinearGradient(0,0,0,horizon*1.12);
    g.addColorStop(0,'#071320');g.addColorStop(.58,d[1]);g.addColorStop(1,d[2]);ctx.fillStyle=g;ctx.fillRect(0,0,W,horizon+4);
    const mx=W*.73,my=horizon*.42,r=clamp(W*.045,12,28);
    circ(mx,my,r+6+band[2]*6,'#d9e8cf17');circ(mx,my,r,'#ffedbd');
    for(const [x,y,t] of marks){const a=live?.25+.65*band[2]:.22;ctx.globalAlpha=a*(.5+t*.5);ctx.fillStyle='#eaf8dd';const px=x*W,py=(.1+y*.68)*horizon;ctx.fillRect(px,py,1.2+t,1.2+t);if(band[2]>.22&&t>.5){ctx.fillRect(px-band[2]*2,py,band[2]*5,1);ctx.fillRect(px,py-band[2]*2,1,band[2]*5);}}ctx.globalAlpha=1;
    const n=Math.min(39,Math.max(12,Math.round(W/28)));
    for(let i=-1;i<n+1;i++){const x=i*W/n,w=W/n-2,h=(.10+.22*hash(i+32))*horizon;ctx.fillStyle='#183447';ctx.fillRect(x,horizon-h,w,h);if(i%4===0)line(x+w*.67,horizon-h,x+w*.67,horizon-h-9,'#2e565b',2);}
    const count=Math.min(26,Math.max(10,Math.round(W/38))), gap=4;
    for(let i=0;i<count;i++){
      const b=i%3,w=W/count-gap,x=i*W/count+gap/2,ht=(.12+.30*hash(i+92))*horizon,y=horizon-ht;
      ctx.fillStyle='#0f2535';ctx.fillRect(x,y,w,ht+1);
      const brick=Math.max(4,Math.min(9,w*.16)), rows=Math.max(2,Math.floor(ht/brick));
      const lit=Math.round(rows*(.06+band[b]*.94)),c=tones[b];
      for(let j=0;j<rows;j++){ctx.fillStyle=j<lit?c:'#315166';ctx.globalAlpha=j<lit?.78:.68;const yy=horizon-(j+1)*brick+1, ww=(w-9)/3;for(let k=0;k<3;k++)ctx.fillRect(x+3+k*(ww+1),yy,Math.max(1,ww),brick*.48);}
      ctx.globalAlpha=1;ctx.fillStyle=c;ctx.fillRect(x,y,w,1+2*band[b]);
    }
    line(0,horizon,W,horizon,'#a9ead785',1.8);
  }
  function river(){
    const depth=H-horizon,g=ctx.createLinearGradient(0,horizon,0,H);g.addColorStop(0,'#254653');g.addColorStop(.28,'#102b3a');g.addColorStop(1,'#081823');ctx.fillStyle=g;ctx.fillRect(0,horizon,W,depth);
    for(let i=0;i<25;i++){
      const n=hash(i+200), y=horizon+3+depth*hash(i+175)**1.55;
      const x=W*n+(reduced.matches?0:4*Math.sin(clock*.42+i)),len=(3+hash(i+80)*10)*(1+band[i%3]*1.7);
      ctx.globalAlpha=.22+band[i%3]*.36;line(x-len,y,x+len,y,tones[i%3],1+hash(i+2));
    }ctx.globalAlpha=1;
  }
  // Camera looks down onto a Y-shaped viaduct. Both rails share one physical trunk.
  function pos(s,side){
    const q=clamp(s), f=smooth((q-GATE)/(1-GATE)), spread=clamp(W*.285,66,290);
    return {x:W*.5+side*spread*f,y:lerp(near,horizon+23,q),scale:lerp(1,.39,q)};
  }
  function rail(start,end,side,offset,color,width){
    ctx.beginPath();const steps=18;
    for(let i=0;i<=steps;i++){const p=pos(lerp(start,end,i/steps),side),x=p.x+offset*p.scale;if(i)ctx.lineTo(x,p.y);else ctx.moveTo(x,p.y);}
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin=ctx.lineCap='round';ctx.stroke();
  }
  function route(){
    const gauge=clamp(W*.045,10,24), sides=[-1,1], floor=horizon+26;
    // The piers, shadow and sleepers give the switch a visible form even at zero audio.
    for(const side of sides){for(let i=0;i<3;i++){const p=pos(.59+.17*i,side);line(p.x,p.y+3,p.x,p.y+clamp((H-floor)*.13,10,38),'#10202b',6*p.scale+2);}}
    const seg=[[0,GATE,0],[GATE,1,-1],[GATE,1,1]];
    for(const [a,b,side] of seg){
      const selected=side===0||(chosen!==-1&&side===(chosen?1:-1));
      const color=side?(stations[paths[side===1?1:0]].color):'#b9e9dd';
      rail(a,b,side,0,'#071923',gauge*(side?1.2:2.2)+5);rail(a,b,side,0,'#455461',gauge*(side?1.15:1.95));
      const count=side?11:10;for(let j=0;j<=count;j++){const s=lerp(a,b,j/count),p=pos(s,side);line(p.x-gauge*p.scale,p.y,p.x+gauge*p.scale,p.y,'#687271',Math.max(1,p.scale*3));}
      for(const offset of [-gauge,gauge])rail(a,b,side,offset,selected?color:'#597a85',selected?2.6:1.3);
    }
    const junction=pos(GATE,0);circ(junction.x+gauge+9,junction.y,4,locked?'#ffac70':chosen<0?'#869ba1':'#a8f7bf');
    if(shock>0&&!reduced.matches){const p=pos(1-shock,chosen===-1?0:chosen?1:-1);ctx.globalAlpha=shock*.76;line(p.x-gauge*p.scale,p.y,p.x+gauge*p.scale,p.y,tones[0],4);ctx.globalAlpha=1;}
    for(let i=0;i<2;i++) depot(i);
  }
  function depot(i){
    const st=stations[paths[i]], p=pos(1,i?1:-1), x=p.x, y=p.y-4;
    const bw=clamp(W*.23,68,120),bh=12;
    poly([[x-bw*.6,y+6],[x+bw*.53,y+6],[x+bw*.62,y+bh+2],[x-bw*.65,y+bh+2]],'#1b3445','#84a7aa');
    line(x-bw*.38,y-24,x-bw*.38,y+4,'#9ab0aa',2);line(x+bw*.36,y-24,x+bw*.36,y+4,'#9ab0aa',2);
    ctx.fillStyle='#142733';ctx.fillRect(x-bw*.5,y-33,bw,20);ctx.fillStyle=st.color;ctx.fillRect(x-bw*.5,y-34,bw,2.5);
    label(st.mark+' '+st.name,x,y-19,clamp(bw*.112,9,13),'#fff1cf');
  }
  function train(){
    const side=chosen===-1?0:chosen?1:-1, p=pos(progress,side), ahead=pos(progress+.015,side), behind=pos(progress-.015,side);
    const angle=Math.atan2(ahead.x-behind.x,behind.y-ahead.y);
    const size=clamp(W/390,.77,1.55)*(.72+.48*p.scale);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(size,size);
    // Amber articulated carriage with overhead pantograph and a lit front cab.
    poly([[-10,21],[10,21],[11,-19],[7,-27],[-7,-27],[-11,-19]],'#0d1a24');
    poly([[-9,18],[9,18],[9,-18],[5.5,-24],[-5.5,-24],[-9,-18]],'#ffc478','#ffe7a3',1);
    ctx.fillStyle='#324c57';ctx.fillRect(-7,-17,14,7);ctx.fillStyle='#54717a';ctx.fillRect(-6,-6,12,12);
    line(-5,-4,4,4,'#e9eee2',1);line(4,4,-4,5,'#e9eee2',1);line(-8,10,8,10,'#916f48',1);
    circ(-5,-18,1.65,'#f6ffe0');circ(5,-18,1.65,'#f6ffe0');line(-7,17,7,17,'#f96e65',2);
    if(band[0]>.07&&!reduced.matches){ctx.globalAlpha=.25+band[0]*.5;line(-6,21,-6,22+band[0]*18,tones[0],2);line(6,21,6,22+band[0]*18,tones[0],2);ctx.globalAlpha=1;}
    ctx.restore();
    if(live&&locked&&chosen===dest&&band[2]>.2&&!reduced.matches&&dust.length<MAX_DUST&&Math.random()<.23){dust.push({x:p.x,y:p.y,dx:(Math.random()-.5)*32,dy:-10-Math.random()*16,t:.3+Math.random()*.45});}
  }
  function readout(){
    const short=H<530, left=clamp(W*.04,9,27), y=clamp(horizon+(near-horizon)*.67,horizon+18,H-45);
    const length=clamp(W*.12,27,80), tags=short?['T','M','C']:['TRẦM','TRUNG','CAO'];
    for(let i=0;i<3;i++){const by=y+i*13;ctx.fillStyle='#071922b8';ctx.fillRect(left,by,length,5);ctx.fillStyle=tones[i];ctx.fillRect(left,by,length*band[i],5);label(tags[i],left+length+5,by+5,8,'#c5d7d6','left');}
    if(locked&&chosen===dest&&(riders||live)){
      const x=W-left-length;
      for(let i=0;i<3;i++){ctx.fillStyle=i<riders?'#ffdc98':'#57636b';ctx.fillRect(x+i*length/3,y,length/3-2,5);}
      label(riders===3?'TỐC HÀNH':'HÀNH KHÁCH',x+length,y-4,9,'#ffe9ba','right');
    }
  }
  function render(dt){
    sky();river();route();train();readout();
    for(let i=dust.length-1;i>=0;i--){const v=dust[i];v.t-=dt;if(v.t<=0){dust.splice(i,1);continue;}v.x+=v.dx*dt;v.y+=v.dy*dt;ctx.globalAlpha=clamp(v.t*2);ctx.fillStyle='#ffe8b5';ctx.fillRect(v.x,v.y,2,2);}ctx.globalAlpha=1;
  }
  function frame(now){
    raf=0;if(!active||document.hidden)return;
    const dt=lastFrame?Math.min(.055,Math.max(0,(now-lastFrame)/1000)):0;lastFrame=now;clock+=dt;
    listen(dt);step(dt);render(dt);schedule();
  }
  function schedule(){if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(frame);}
  document.addEventListener('visibilitychange',()=>{lastFrame=0;if(document.hidden){cancelAnimationFrame(raf);raf=0;peak=shock=0;clearSignal();band.fill(0);if(active)drawHUD();}else schedule();});
  measure();
})();
