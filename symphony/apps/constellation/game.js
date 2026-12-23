// Tinh Vân: a one-stroke atlas. A bridge can be sewn only once; an actual
// attack tightens the strings. The graph and the quiet game do not need audio.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), canvas=$('ctSky'), pen=canvas.getContext('2d'),plot=$('ctPlot');
  const motion=window.FjordMusicMotion.create(), sound=motion.frame;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), letters='ABCDEFGH';
  // Each route is an Euler trail. Players may discover a different valid route.
  const atlas=[
    {name:'Cánh hạc',tag:'Chim di trú',p:[[.03,.59],[.20,.44],[.40,.51],[.60,.27],[.88,.10],[.78,.43],[.55,.67],[.85,.86]],walk:[0,1,2,3,4,5,3,6,2,7]},
    {name:'Đèn biển',tag:'Ngọn lửa bờ xa',p:[[.12,.83],[.28,.68],[.41,.34],[.50,.10],[.61,.34],[.68,.68],[.88,.83],[.49,.89]],walk:[0,1,2,3,4,2,5,4,1,5,6,7]},
    {name:'Cá đuối',tag:'Vây lụa',p:[[.07,.34],[.26,.48],[.51,.17],[.80,.28],[.93,.52],[.58,.55],[.48,.80],[.22,.94]],walk:[0,1,2,3,4,5,2,0,5,1,6,7]},
    {name:'Mỏ neo',tag:'Cảng sao',p:[[.48,.07],[.36,.24],[.53,.35],[.65,.22],[.53,.78],[.15,.49],[.25,.72],[.86,.52]],walk:[0,1,2,3,0,2,4,6,5,4,7]},
    {name:'Cối gió',tag:'Bốn cánh buồm',p:[[.09,.54],[.28,.22],[.52,.50],[.60,.06],[.87,.27],[.90,.68],[.62,.91],[.25,.82]],walk:[0,1,2,3,4,2,5,6,2,7,0,2]}
  ];
  const background=document.createElement('canvas'), glow=document.createElement('canvas');
  let started=false,raf=0,last=0,due=0,chartNo=0,map,edges=[],node=0,used=0,history=[],queued=-1;
  let score=0,streak=0,auto=false,quietWait=0,armAt=0,kickAt=-1e6,finishAt=Infinity,creditedKick=-1;
  let clock=0,threadPhase=0,glintPhase=0,hintUntil=-1,hintText='';
  let W=1,H=1,sheetX=0,sheetY=0,sheetW=1,sheetH=1,unit=1,scale=1;
  let points=[],buttons=[];
  const pulses=Array.from({length:7},()=>({t:1,p:0,k:0}));let pslot=0;
  let best=0;try{best=Math.max(0,Number(localStorage.getItem('fjord.constellation.best.v1'))||0)}catch{}
  const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  function hud(){
    setText($('ctNo'),'Tinh đồ '+String(chartNo%atlas.length+1).padStart(2,'0')+' / '+String(atlas.length).padStart(2,'0'));
    setText($('ctName'),map.name);
    setText($('ctProgress'),history.length+' / '+edges.length+' nét');
    setText($('ctScore'),score+' điểm'+(best?' · kỷ lục '+best:''));
    $('ctUndo').disabled=Number.isFinite(finishAt)||(!history.length&&queued<0);
    $('ctAuto').setAttribute('aria-pressed',String(auto));
    setText($('ctAuto'),auto?'Tự dệt: bật':'Tự dệt');
    for(let i=0;i<buttons.length;i++){
      const label='Sao '+letters[i]+(i===node?', đầu sợi':edgeTo(i)>=0?', có thể nối':'');
      if(buttons[i].getAttribute('aria-label')!==label)buttons[i].setAttribute('aria-label',label);
    }
  }
  function tell(s,t=1.25){hintText=s;hintUntil=clock+t;setText($('ctHint'),s)}
  function edgeTo(v){
    for(let i=0;i<edges.length;i++){if(used&(1<<i))continue;const [a,b]=edges[i];
      if((a===node&&b===v)||(b===node&&a===v))return i}
    return -1;
  }
  function openChart(n){
    chartNo=n;map=atlas[n%atlas.length];edges=[];
    for(let i=1;i<map.walk.length;i++)edges.push([map.walk[i-1],map.walk[i]]);
    node=map.walk[0];history=[];used=0;queued=-1;quietWait=0;streak=0;finishAt=Infinity;
    for(const p of pulses)p.t=1;
    points=map.p.map(()=>({x:0,y:0}));buttons=[];
    plot.replaceChildren();
    map.p.forEach((_,i)=>{
      const b=document.createElement('button');b.type='button';b.title='Sao '+letters[i];
      b.onclick=()=>choose(i);plot.append(b);buttons.push(b);
    });
    fit();hud();tell('Bắt đầu từ sao '+letters[node]+'. Mỗi sợi chỉ đi một lần.',2.4);
  }
  // Euler-safe navigator works even after a human deliberately takes an early bridge.
  function viable(after,start){
    const degree=new Uint8Array(points.length),adj=new Uint16Array(points.length);
    for(let i=0;i<edges.length;i++)if(!(after&(1<<i))){
      const [a,b]=edges[i];degree[a]++;degree[b]++;adj[a]|=1<<b;adj[b]|=1<<a;
    }
    const remaining=edges.length-history.length-1;
    if(!remaining)return true;
    if(!degree[start])return false;
    let odd=0;for(const d of degree)odd+=d%2;if(odd!==0&&(odd!==2||!(degree[start]&1)))return false;
    let seen=0,front=1<<start;
    while(front){const bit=front&-front;front^=bit;const at=31-Math.clz32(bit);
      seen|=bit;front|=adj[at]&~seen}
    for(let i=0;i<degree.length;i++)if(degree[i]&&!(seen&(1<<i)))return false;
    return true;
  }
  function suggest(){
    // Lead-band emphasis breaks ties between valid branches, not between valid and impossible ones.
    const voice=sound.high>sound.mid&&sound.high>sound.bass?2:sound.mid>sound.bass?1:0;
    for(let n=0;n<edges.length;n++){
      const i=(n+voice*3)%edges.length;if(used&(1<<i))continue;
      const [a,b]=edges[i],next=a===node?b:b===node?a:-1;
      if(next>=0&&viable(used|(1<<i),next))return next;
    }
    return -1;
  }
  function stitch(v,kind){
    const e=edgeTo(v);if(e<0)return;
    const prevStreak=streak;streak=kind==='perfect'?Math.min(5,streak+1):0;
    const earned=10+(kind==='perfect'?4+2*streak:kind==='onset'?2:0);
    history.push({e,from:node,to:v,earned,prevStreak});used|=1<<e;
    node=v;queued=-1;score+=earned;quietWait=0;hud();
    if(history.length===edges.length){
      if(score>best){best=score;try{localStorage.setItem('fjord.constellation.best.v1',String(best))}catch{}}
      finishAt=clock+2.3;hud();tell('Đã dệt '+map.name+'  ✦  Tinh đồ tiếp theo…',2.3);
    }else if(!edges.some(([a,b],i)=>!(used&(1<<i))&&(a===v||b===v))){
      tell('Hết lối từ '+letters[v]+'. Chọn Tháo để thử ngả khác.',4);
    }else if(kind==='perfect')tell('Đúng phách! +'+earned+(streak>1?' · chuỗi '+streak:''),1);
    else if(kind==='onset')tell('Đã siết dây theo trống · +'+earned,.86);
  }
  function undo(){
    if(!started||Number.isFinite(finishAt))return;
    if(queued>=0){queued=-1;hud();tell('Đã nhả sợi đang chờ.');return}
    const h=history.pop();if(!h)return;
    used&=~(1<<h.e);node=h.from;score-=h.earned;streak=h.prevStreak;quietWait=0;
    hud();tell('Đã trở về sao '+letters[node]+'.',.9);
  }
  function choose(v){
    if(!started||Number.isFinite(finishAt))return;
    if(v===node){tell('Chọn một sao nối với '+letters[node]+'.');return}
    if(v===queued){queued=-1;hud();tell('Đã nhả sợi đang chờ.');return}
    const e=edgeTo(v);
    if(e<0){
      if(history.length && history[history.length-1].from===v){queued=-1;undo()}
      else tell('Cần đi theo một đường chưa dệt nối từ '+letters[node]+'.');
      return;
    }
    const now=performance.now()/1000;
    if(now-kickAt<=.18 && sound.active && creditedKick!==sound.sequence){creditedKick=sound.sequence;stitch(v,'perfect');return}
    if(sound.active){queued=v;armAt=clock;hud();tell('Đã chọn '+letters[v]+' · chờ tiếng trống.',.8)}
    else stitch(v,'free');
  }
  function inputSound(dt,now){
    const raw=window.fjordOutput?.sample();motion.update(raw,dt,now);
    if(!sound.valid)kickAt=-1e6;
    const damp=reduce.matches?.42:1;
    threadPhase+=dt*(.12+.85*sound.mid)*damp;
    glintPhase+=dt*(.10+1.2*sound.high)*damp;
    for(const p of pulses)p.t=Math.min(1,p.t+dt/1.05);
    if(sound.beat){
      kickAt=now;
      const p=pulses[pslot];p.t=0;p.p=queued>=0?queued:node;p.k=sound.beatStrength;pslot=(pslot+1)%pulses.length;
    }
    if(Number.isFinite(finishAt)){if(clock>=finishAt)openChart(chartNo+1);return}
    quietWait+=dt;
    if(queued>=0){
      if(sound.beat){creditedKick=sound.sequence;stitch(queued,'onset')}
      else if(!sound.active||clock-armAt>.78)stitch(queued,'free'); // never invent a downbeat
    }else if(auto&&((sound.beat&&quietWait>.38)||quietWait>(sound.active?1.52:1.18))){
      const next=suggest();if(next>=0)stitch(next,'auto');else undo();
    }
    if(clock>hintUntil){
      const open=edges.some(([a,b],i)=>!(used&(1<<i))&&(a===node||b===node));
      const msg=!open?'Hết lối. Tháo một nét để đổi đường.':auto?'Hoa tiêu đang dệt · bạn vẫn có thể chọn sao.':
        sound.active?'Chạm sao đúng phách để ghi thêm điểm.':'Chạm một sao liền kề để dệt tiếp.';
      if(msg!==hintText){hintText=msg;setText($('ctHint'),msg)}
    }
  }
  function makeGlow(){
    glow.width=glow.height=66;const g=glow.getContext('2d'),r=g.createRadialGradient(33,33,0,33,33,33);
    r.addColorStop(0,'#fff5d7');r.addColorStop(.10,'#ffe4a3c0');r.addColorStop(.29,'#e5bb7685');
    r.addColorStop(.60,'#aa7a6138');r.addColorStop(1,'#84656b00');g.fillStyle=r;g.fillRect(0,0,66,66);
  }
  function etch(){
    const d=Math.min(1,scale),bw=Math.max(1,Math.round(W*d)),bh=Math.max(1,Math.round(H*d));
    background.width=bw;background.height=bh;const p=background.getContext('2d');p.setTransform(bw/W,0,0,bh/H,0,0);
    p.fillStyle='#0b1425';p.fillRect(0,0,W,H);
    function fog(x,y,r,stops){const g=p.createRadialGradient(x,y,0,x,y,r);stops.forEach(([t,c])=>g.addColorStop(t,c));p.fillStyle=g;p.fillRect(x-r,y-r,r*2,r*2)}
    const field=Math.max(W,H);
    fog(W*.70,H*.28,field*.58,[[0,'#41334d'],[.48,'#252c4266'],[1,'#0c152500']]);
    fog(W*.23,H*.69,field*.48,[[0,'#25414aab'],[.5,'#213b494d'],[1,'#12203200']]);
    let seed=82241;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    // Stippled photographic-plate grain, drawn only when sheet geometry changes.
    for(let i=0;i<1100;i++){
      let x=random()*W,y=(random()*.32+(.75-.55*x/W)+Math.sin(x/W*4)*.06)*H;
      p.globalAlpha=.06+random()*.33;p.fillStyle=i%4?'#9bb4bb':'#d5bd9a';const r=.45+random()*1.15;
      p.fillRect(x,y,r,r*.82);
    }
    for(let i=0,n=Math.min(390,Math.floor(W*H/1850)+90);i<n;i++){
      const x=random()*W,y=random()*H,r=.42+random()**3*1.06;p.globalAlpha=.18+random()*.53;
      p.fillStyle=i%5?'#afbfcf':'#e7cf9a';p.beginPath();p.arc(x,y,r,0,TAU);p.fill();
      if(r>1.33){p.fillRect(x-2.4,y-.35,4.8,.7);p.fillRect(x-.35,y-2.8,.7,5.6)}
    }
    p.globalAlpha=1;
    const cx=sheetX+sheetW*.5,cy=sheetY+sheetH*.5;
    p.save();p.translate(cx,cy);p.rotate(-.19);
    const rx=Math.max(1,sheetW*.65),ry=Math.max(1,sheetH*.59);
    p.lineWidth=.8;p.strokeStyle='#92aab438';
    for(const k of [.96,1.02]){p.beginPath();p.ellipse(0,0,rx*k,ry*k,0,0,TAU);p.stroke()}
    p.beginPath();for(let i=0;i<96;i++){const a=i/96*TAU,cs=Math.cos(a),sn=Math.sin(a),r=i%8===0?1.056:1.032;
      p.moveTo(rx*cs*1.02,ry*sn*1.02);p.lineTo(rx*cs*r,ry*sn*r)}p.stroke();p.restore();
  }
  function fit(){
    if(!started||!pen)return;
    const r=canvas.getBoundingClientRect(),b=plot.getBoundingClientRect();
    W=Math.max(1,r.width);H=Math.max(1,r.height);scale=Math.min(devicePixelRatio||1,1.45,Math.sqrt(1050000/(W*H)));
    canvas.width=Math.max(1,Math.round(W*scale));canvas.height=Math.max(1,Math.round(H*scale));
    pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    const availW=Math.max(35,b.width-28),availH=Math.max(35,b.height-24);
    sheetW=Math.min(availW,availH*1.72);sheetH=Math.min(availH,sheetW*1.14);
    sheetX=b.left-r.left+(b.width-sheetW)/2;sheetY=b.top-r.top+(b.height-sheetH)/2;
    unit=clamp(Math.min(sheetW,sheetH)/42,3,12);
    for(let i=0;i<map.p.length;i++){
      points[i].x=sheetX+sheetW*map.p[i][0];points[i].y=sheetY+sheetH*map.p[i][1];
      buttons[i].style.left=(points[i].x+r.left-b.left)+'px';buttons[i].style.top=(points[i].y+r.top-b.top)+'px';
    }
    etch();paint();
  }
  function star(x,y,r){
    pen.beginPath();pen.moveTo(x,y-r);pen.quadraticCurveTo(x+r*.12,y-r*.13,x+r*.76,y);
    pen.quadraticCurveTo(x+r*.12,y+r*.13,x,y+r);pen.quadraticCurveTo(x-r*.12,y+r*.13,x-r*.76,y);
    pen.quadraticCurveTo(x-r*.12,y-r*.13,x,y-r);pen.fill();
  }
  function fabric(){
    const bins=sound.detail?.bands,damp=reduce.matches?.42:1;
    if(!bins && sound.energy+sound.shimmer<.018)return;
    // The 40 measured bins literally displace 40 points in the star cloth.
    // Three aggregate bands drive broad tides instead on a legacy bridge.
    pen.save();pen.lineWidth=clamp(unit*.16,.75,1.6);pen.lineJoin='round';
    const steps=bins?39:18,shift=threadPhase*.57;
    for(let j=0;j<5;j++){
      const off=(j-2)*.026;
      pen.strokeStyle=j%2?'#aca3c7':'#8cc7c1';
      pen.globalAlpha=damp*(.09+.16*sound.energy+.07*sound.shimmer);pen.beginPath();
      for(let i=0;i<=steps;i++){
        const u=i/steps,env=Math.sin(Math.PI*u),wave=Math.sin(u*7.3+shift+.10*j);
        const measured=bins?bins[i]:u<.34?sound.bass:u<.67?sound.mid:sound.high;
        const x=sheetX+sheetW*(-.16+1.32*u),y=sheetY+sheetH*(.77-.49*u+off+
          (.065+.022*j)*wave+env*(.055+.10*measured)*Math.sin(u*9.3+shift+j*.13)*damp);
        if(i)pen.lineTo(x,y);else pen.moveTo(x,y);
      }pen.stroke();
    }
    pen.restore();
  }
  function paint(){
    if(!pen||!map)return;
    pen.globalAlpha=1;pen.drawImage(background,0,0,W,H);fabric();
    const soft=reduce.matches?.42:1;
    pen.lineCap='round';pen.lineJoin='round';
    // Pressure rings travel outwards only on measured bass attacks.
    for(const wave of pulses)if(wave.t<1&&points[wave.p]){
      const p=points[wave.p],r=(.028+wave.t*.34)*sheetW,fade=(1-wave.t)**2;
      pen.strokeStyle='#e0bd87';pen.globalAlpha=.46*wave.k*fade*soft;pen.lineWidth=.8+unit*.15;
      pen.beginPath();pen.ellipse(p.x,p.y,r,r*.64,-.23,0,TAU);pen.stroke();
    }
    for(let i=0;i<edges.length;i++){
      const [a,b]=edges[i],p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1;
      const sewn=(used&(1<<i))!==0,available=!sewn&&(a===node||b===node),pending=available&&(a===queued||b===queued);
      const pull=soft*sound.pulse,slack=Math.min(len*.095,unit*2.1)*(1-.79*pull)+unit*.23*sound.mid*Math.sin(threadPhase+i);
      const cx=(p.x+q.x)/2-dy/len*slack,cy=(p.y+q.y)/2+dx/len*slack;
      pen.strokeStyle=sewn?'#efc98d':pending?'#f7dca2':available?'#a5d3c8':'#92a6bb';
      pen.globalAlpha=sewn?(.78+.18*sound.bass):pending?.86:available?.72:.29;
      pen.lineWidth=sewn?clamp(unit*(.32+.13*pull),1.65,4):pending?2.1:1.2;
      if(!sewn&&!pending)pen.setLineDash([available?3:2,available?5:6]);
      pen.beginPath();pen.moveTo(p.x,p.y);pen.quadraticCurveTo(cx,cy,q.x,q.y);pen.stroke();pen.setLineDash([]);
      if(sewn && sound.high+.4*sound.shimmer>.10){
        const u=(glintPhase*.67+i*.39)%1,v=1-u;
        const gx=v*v*p.x+2*u*v*cx+u*u*q.x,gy=v*v*p.y+2*u*v*cy+u*u*q.y;
        pen.globalAlpha=(.27+.63*sound.high)*soft;pen.fillStyle='#ffedbd';
        star(gx,gy,unit*(.54+.57*sound.shimmer));
      }
    }
    for(let i=0;i<points.length;i++){
      const p=points[i],current=i===node,active=edgeTo(i)>=0,visited=history.some(h=>h.from===i||h.to===i);
      const r=unit*(current?1.34:active?.96:visited?.76:.66);
      if(current||i===queued||active){
        const radius=r*(current?4.7+1.6*soft*sound.pulse:3.1);
        pen.globalAlpha=current?.75:queued===i?.72:.34;pen.drawImage(glow,p.x-radius,p.y-radius,radius*2,radius*2);
      }
      pen.fillStyle=current||visited||i===queued?'#ffe2a3':active?'#e4f8e8':'#b1bfd4';pen.globalAlpha=1;
      star(p.x,p.y,r*(1+soft*(current?.37*sound.pulse:.13*sound.high)));
      if(current||i===queued){
        pen.strokeStyle=i===queued?'#a9e7d1':'#f0c488';pen.lineWidth=1;pen.globalAlpha=.8;
        pen.setLineDash([unit*.86,unit*.60]);pen.beginPath();pen.arc(p.x,p.y,r*(1.44+.24*soft*sound.pulse),0,TAU);pen.stroke();pen.setLineDash([]);
      }
      pen.font='500 '+clamp(unit*1.47,11,16)+'px Georgia, serif';pen.textAlign='left';pen.textBaseline='middle';
      pen.fillStyle=active||current?'#ece9d6':'#b6bfd0';pen.globalAlpha=active||current?.96:.70;
      pen.fillText(letters[i],p.x+r+5,p.y-r*.72);
    }
    pen.globalAlpha=1;
  }
  function tick(stamp){
    raf=0;if(!started||document.hidden)return;
    if(!due||stamp+.4>=due){
      const hz=reduce.matches?24:50,interval=1000/hz,dt=last?clamp((stamp-last)/1000,0,.08):1/hz;
      last=stamp;due=due?due+Math.max(1,Math.floor((stamp-due)/interval)+1)*interval:stamp+interval;
      clock+=dt;inputSound(dt,stamp/1000);paint();
    }
    raf=requestAnimationFrame(tick);
  }
  function cycle(){if(raf)cancelAnimationFrame(raf);raf=0;last=due=0;kickAt=-1e6;
    if(started&&!document.hidden&&pen)raf=requestAnimationFrame(tick)}
  function transport(){
    const opened=document.body.classList.contains('ctMusic')&&!document.body.classList.contains('cinema');
    $('ctMusic').setAttribute('aria-expanded',String(opened));
  }
  $('ctMusic').onclick=()=>{
    const opened=$('ctMusic').getAttribute('aria-expanded')==='true';
    document.body.classList.remove('cinema');document.body.classList.toggle('ctMusic',!opened);
    transport();fit();
  };
  $('hide')?.addEventListener('click',()=>{transport();fit()});
  $('ctAuto').onclick=()=>{auto=!auto;quietWait=0;hud();tell(auto?'Hoa tiêu sẽ tìm đường.':'Bạn cầm sợi chỉ.')};
  $('ctUndo').onclick=undo;
  window.startChillMode=()=>{
    if(started)return;started=true;document.body.classList.add('chill','ctPlaying');
    $('welcomeOverlay').hidden=true;$('deck').hidden=false;
    $('ctHud').hidden=plot.hidden=$('ctBar').hidden=false;
    makeGlow();openChart(0);cycle();
  };
  document.addEventListener('keydown',ev=>{
    if(!started||ev.repeat||document.querySelector('dialog[open]')||ev.target.closest?.('input,textarea,select'))return;
    const n='abcdefgh'.indexOf(ev.key.toLowerCase());
    if(ev.key.length===1&&n>=0&&n<buttons.length){ev.preventDefault();choose(n)}
    else if(ev.key==='Backspace'){ev.preventDefault();undo()}
    else if(ev.key==='Escape'){transport();fit()}
  });
  new ResizeObserver(()=>{if(started)fit()}).observe(plot);
  window.addEventListener('resize',fit);
  document.addEventListener('visibilitychange',cycle);
})();
