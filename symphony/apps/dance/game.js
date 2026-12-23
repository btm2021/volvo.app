// Choreography is authored here; the shared clock predicts its landing from measured
// music (or an explicitly selected practice clock). These are not transcribed notes.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),cv=$('gameCanvas'),g=cv.getContext('2d'),clock=window.FjordRhythm.create(),motion=window.FjordMusicMotion.create();
  const chars=['←','↓','↑','→'],words=['trái','xuống','lên','phải'],clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),tau=2*Math.PI;
  const names={perfect:'Chuẩn tuyệt đối',great:'Rất khớp',good:'Đúng nhịp',miss:'Lệch nhịp'};
  const modes={live:'Bám nhịp bài · ước lượng',chart:'Theo bản nhịp',practice:'Nhịp tập · không có nhạc',waiting:'Đang nghe nhịp bài'};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let on=false,menu=false,practice=false,state=null,epoch=null,cue=null,blockUntil=0,score=0,combo=0,serial=0,tip='',tipTo=0,lastHint='',lastSource='',lastValue='';
  let W=1,H=1,sx=1,sy=1,plate=null,raf=0,deadline=0,last=0,walk=0,glow=0,manual=0,pose=0;
  let automatic=true,exhibits=0;const sessions=new Map(),weights=new Float32Array(4);
  const keys=[...document.querySelectorAll('[data-step]')],lift=new Float64Array(5);
  const sessionKey=()=>String(automatic)+':'+String(practice);
  function saveSession(){sessions.set(sessionKey(),{score,combo,serial,exhibits});}
  function loadSession(){const s=sessions.get(sessionKey());score=s?.score||0;combo=s?.combo||0;serial=s?.serial||0;exhibits=s?.exhibits||0;}
  function light(i,now){lift[i]=now+175;(i===4?$('dnCommit'):keys[i]).dataset.lit='true';}
  function putPilot(auto){
    saveSession();automatic=auto;loadSession();clear();blockUntil=tipTo=0;glow=manual=0;lastLand=-1e6;
    for(let i=0;i<5;i++){const b=i===4?$('dnCommit'):keys[i];b.disabled=auto;b.dataset.lit='false';lift[i]=0;}
    weights.fill(0);$('dnAuto').setAttribute('aria-pressed',String(auto));$('dnHand').setAttribute('aria-pressed',String(!auto));setScore();
  }
  let lastLand=-1e6,result='';const wave=Array.from({length:5},()=>({when:-1e7,size:0}));let wi=0;
  const setScore=()=>{const a=automatic?exhibits+' tổ hợp':score+' điểm'+(combo>1?' · ×'+combo:'');if(a!==lastValue){lastValue=a;$('dnScore').textContent=a;}};
  function say(s,d=1000){tip=s;tipTo=performance.now()+d;}
  function clear(){cue=null;$('dnArrows').replaceChildren();$('dnDot').hidden=true;}
  function openDeck(b){menu=b;clear();tipTo=blockUntil=0;document.body.classList.remove('cinema');document.body.classList.toggle('dn-player',b);$('deck').hidden=!b;$('dnMusic').setAttribute('aria-expanded',String(b));$('dnMusic').textContent=b?'Về sàn':'Nhạc';}
  function renderPhrase(){
    if(!cue)return;const parent=$('dnArrows');parent.setAttribute('aria-label','Dãy bước: '+cue.steps.map(i=>words[i]).join(', '));
    if(parent.children.length!==cue.steps.length){parent.replaceChildren();for(let i=0;i<cue.steps.length;i++)parent.append(document.createElement('i'));}
    cue.steps.forEach((n,i)=>{const q=parent.children[i];q.textContent=chars[n];q.dataset.done=String(i<cue.done);q.dataset.next=String(i===cue.done);});
  }
  function make(now){
    const p=state.periodMs||520,wanted=combo>=6?5:combo>=2?4:3;
    // Live grids intentionally stop after four observed beats. Choose a published
    // beat inside that horizon, then fit the number of arrows to the preview time.
    const beats=clock.upcoming(9,0),floorLead=clamp(p*1.35,475,920),ideal=clamp(p*(wanted+.35),1250,2700);
    let target=null;
    for(const b of beats){if(b.timeMs-now<floorLead)continue;target=b;if(b.timeMs-now>=ideal)break;}
    if(!target)return;
    const count=Math.min(wanted,Math.max(1,Math.floor((target.timeMs-now-140)/240)));
    const timbre=motion.frame.high>motion.frame.mid?3:motion.frame.mid>motion.frame.bass?1:0;
    let h=(Math.imul((target.index|0)+17,1103515245)^Math.imul(serial+1,2654435761)^timbre)>>>0,steps=[];
    for(let i=0;i<count;i++){h=(Math.imul(h,1664525)+1013904223)>>>0;let next=h>>>30;if(i>1&&steps[i-1]===next&&steps[i-2]===next)next=(next+1)%4;steps.push(next);}
    // Align the robot's four possible gestures to subdivisions of this *same*
    // chosen landing, not a free-running preview timer. Last gesture precedes the landing.
    const room=(target.timeMs-now-80)/count;
    let stride=p;while(stride>room&&stride>p/8)stride*=.5;
    serial++;cue={target:target.timeMs,epoch:target.epoch,steps,done:0,born:now,stride};renderPhrase();$('dnDot').hidden=false;
  }
  function input(n,bot=false,now=performance.now()){
    if(!on||menu||bot!==automatic)return;pose=n;manual=1;light(n,now);
    if(!state?.locked||!cue||cue.done===cue.steps.length)return;
    if(cue.steps[cue.done]!==n){say('Thử lại: bước tiếp là '+words[cue.steps[cue.done]]+'.',650);return;}
    cue.done++;renderPhrase();tipTo=0;
  }
  function commit(bot=false,now=performance.now()){
    if(!on||menu||bot!==automatic||!state?.locked||!cue)return;
    if(cue.done!==cue.steps.length){say('Còn '+(cue.steps.length-cue.done)+' bước trước khi chốt.',730);return;}
    if(now<cue.target-230){say('Đợi chấm tới vạch vàng.',650);return;}
    const r=clock.judge(cue.target,now,cue.epoch);if(!r?.grade)return;
    const grade=r.grade.toLowerCase();if(grade==='miss'){combo=0;}else{combo++;if(automatic)exhibits++;else score+=Math.max(0,r.points||0);}light(4,now);
    result=automatic?(grade==='miss'?'Đợi nhịp sau':'Kết tổ hợp'):(names[grade]||r.grade);lastLand=now;glow=grade==='miss'?.16:1;manual=1;pose=grade==='miss'?1:2;
    say(result+(automatic||grade==='miss'?'':(r.deltaMs<0?' · sớm ':' · muộn ')+Math.round(Math.abs(r.deltaMs))+' ms'),900);
    setScore();clear();blockUntil=now+520;
  }
  function conduct(now){
    if(!cue||cue.epoch!==state.epoch)return;
    const c=cue,n=c.steps.length;
    while(c.done<n && now>=c.target-(n-c.done)*c.stride)input(c.steps[c.done],true,now);
    if(c.done===n && now>=c.target)commit(true,now);
  }
  function tick(now,dt){
    const raw=window.fjordOutput?.sample()??null,F=motion.update(raw,dt,now/1000);state=clock.update(raw,F,now);
    if(state.epoch!==epoch){epoch=state.epoch;clear();blockUntil=0;tipTo=0;}
    if(!state.locked){if(cue)clear();}else if(!menu){
      if(cue&&now>cue.target+225){say('Qua nhịp. Đọc dãy bước tiếp theo.',900);combo=0;setScore();clear();blockUntil=now+400;}
      if(!cue&&now>=blockUntil)make(now);if(automatic&&cue)conduct(now);
    }
    if(F.beat){wave[wi].when=now;wave[wi].size=F.beatStrength;wi=(wi+1)%wave.length;}
    const src=modes[state.source]||modes.waiting;if(lastSource!==src){lastSource=src;$('dnSource').textContent=src;}
    const hint=now<tipTo?tip:!state.locked?'Chờ nhịp ổn định hoặc chọn Tập không nhạc.':!cue?'Chuẩn bị dãy bước tiếp…':automatic?'Vũ công tự nhập bước và chốt theo nhịp.':cue.done===cue.steps.length?'Đã đủ bước! Chốt ngay khi chấm chạm vạch vàng.':'Nhập các mũi tên theo thứ tự; phím cách để chốt.';
    if(lastHint!==hint){lastHint=hint;$('dnTip').textContent=hint;}
    if(cue){const travel=clamp((now-cue.born)/(cue.target-cue.born),0,1.19);$('dnDot').style.left=(84*travel)+'%';}
    walk+=dt*(reduced.matches?.32:1);manual*=Math.exp(-dt*3.4);glow*=Math.exp(-dt*3);for(let i=0;i<4;i++)weights[i]+=((pose===i?manual:0)-weights[i])*(1-Math.exp(-dt*17));
    for(let i=0;i<5;i++)if(lift[i]&&now>lift[i]){lift[i]=0;(i===4?$('dnCommit'):keys[i]).dataset.lit='false';}
  }
  function poly(c,pts,color){c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.closePath();c.fill();}
  function line(c,x,y,x2,y2,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
  function ell(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();}
  let floor=1;
  function fit(){
    if(!g)return;W=Math.max(1,cv.clientWidth);H=Math.max(1,cv.clientHeight);const d=Math.min(devicePixelRatio||1,1.25,Math.sqrt(700000/(W*H)));
    const w=Math.max(1,Math.round(d*W)),h=Math.max(1,Math.round(d*H));if(plate&&w===cv.width&&h===cv.height&&sx===w/W&&sy===h/H)return;
    cv.width=w;cv.height=h;sx=w/W;sy=h/H;floor=H<520?H*.66:H*.70;g.setTransform(sx,0,0,sy,0,0);
    plate=document.createElement('canvas');plate.width=w;plate.height=h;const c=plate.getContext('2d');c.scale(sx,sy);
    const ink=c.createLinearGradient(0,0,W*.19,H);ink.addColorStop(0,'#22254f');ink.addColorStop(.42,'#45417a');ink.addColorStop(.64,'#8c6d89');ink.addColorStop(.76,'#4a497b');ink.addColorStop(1,'#1c254b');c.fillStyle=ink;c.fillRect(0,0,W,H);
    const hor=floor-H*.11;
    for(let i=0;i<6;i++){const x=W*(.04+.20*i);poly(c,[x-H*.06,0,x,0,x+W*.17,hor,x+W*.03,hor],'#f6cbac10');line(c,x,0,x+W*.10,hor,'#bdd4d32d',1);}
    for(let k=-7;k<8;k++)line(c,W*.53+k*W*.017,hor,W*.5+k*W*.24,H,'#bdafd844',1);
    for(let k=0;k<7;k++){const y=hor+(H-hor)*(k*k/49);line(c,0,y,W,y,'#ddb4ce55',1);}
    const big=Math.min(W*.33,H*.23);c.save();c.translate(W*.50,hor-big*.20);c.strokeStyle='#d6bba34d';c.lineWidth=1.35;
    for(let k=0;k<6;k++){c.beginPath();c.arc(0,0,big*(.90+.06*k),Math.PI,Math.PI*2);c.stroke();}c.restore();
    c.fillStyle='#faf7d72d';for(let k=0;k<96;k++){const x=(k*.61803398875%1)*W,y=(k*.75487766%1)*hor;c.fillRect(x,y,1,1);}
    if(!on)paint(0);
  }
  function figure(now){
    const F=motion.frame,soft=reduced.matches?.47:1,Size=Math.min(W*.36,H*(H<510?.36:.41)),s=Size/206;
    const [left,low,up,right]=weights,bodyLean=(right-left)*18+4.5*Math.sin(walk*1.23);
    const squat=(7*F.bass+9*F.pulse+low*13-up*15+(left+right)*2)*soft;
    g.save();g.translate(W*.5,floor);g.scale(s,s);
    ell(g,2,4,58+F.bass*9,8,'#242646a6');g.lineCap='round';g.lineJoin='round';
    const hx=bodyLean*.6,hy=-66+squat,lean=bodyLean*.72+F.mid*4,shx=hx+lean,shy=hy-57;
    const kick=soft*(right*18-left*18+up*9);
    const limbs=(x,y,ex,ey,fx,fy,a,b,w)=>{line(g,x,y,ex,ey,a,w);line(g,ex,ey,fx,fy,b,w*.86);};
    const knee1=-28+bodyLean*.20,knee2=25+bodyLean*.22,foot1=-34-Math.max(0,-kick),foot2=32+Math.max(0,kick);
    limbs(hx-9,hy,knee1,hy+31,foot1,-6-(kick<0?7:0),'#292e60','#32375f',19);
    limbs(hx+10,hy,knee2,hy+30,foot2,-6-(kick>0?8:0),'#3e477f','#454e88',21);
    line(g,knee2+4,hy+34,foot2+5,-14-(kick>0?8:0),'#aeb8b5',2);
    for(const [x,z,dir] of [[foot1,kick<0?-7:0,-1],[foot2,kick>0?-8:0,1]]){
      poly(g,[x-8,-10+z,x+6,-10+z,x+12*dir+4,-4+z,x+17*dir+4,1+z,x-8,2+z],'#f4eacf');line(g,x-6,2+z,x+16*dir,1+z,'#e5896b',3);
    }
    const armRaise=up*42-low*10+(right+left)*8,lAvoid=left*36,rAvoid=right*36;
    const ex1=shx-28-lAvoid*.36,ey1=shy+17-armRaise*.45-lAvoid*.25,ex2=shx+27+rAvoid*.36,ey2=shy+12-armRaise*.45-rAvoid*.22;
    limbs(shx-12,shy+1,ex1,ey1,ex1-15-lAvoid*.35,ey1-9-armRaise-lAvoid*.35,'#546888','#d99677',10);
    limbs(shx+13,shy+2,ex2,ey2,ex2+12+rAvoid*.4,ey2-10-armRaise-rAvoid*.25,'#61799a','#f5ba90',10);
    ell(g,ex1-15-lAvoid*.35,ey1-9-armRaise-lAvoid*.35,5.1,5,'#e9ac87');ell(g,ex2+12+rAvoid*.4,ey2-10-armRaise-rAvoid*.25,5.3,5.2,'#ffd3a4');
    poly(g,[shx-14,shy-5,shx+12,shy-6,shx+23,shy+7,hx+17,hy-1,hx-16,hy+2,shx-23,shy+7],'#f1dc91');
    poly(g,[shx-14,shy-5,shx-20,shy,shx-25,shy+16,hx-13,hy+2,hx-3,hy+1,shx-4,shy+6],'#4f6383');
    poly(g,[shx+11,shy-5,shx+21,shy,shx+24,shy+17,hx+20,hy+1,hx+8,hy+1,shx+8,shy+6],'#7190a1');
    line(g,hx-10,hy,hx+14,hy,'#dc8b71',4);line(g,shx-3,shy-8,shx-1,shy+1,'#dc9879',7);
    g.save();g.translate(shx-1,shy-18);g.rotate(bodyLean*.006);ell(g,0,0,11.7,14,'#e9af88');
    poly(g,[-12,-2,-13,-9,-9,-17,1,-20,11,-15,13,-9,5,-11,0,-8,-7,-8,-8,0],'#222947');line(g,-10,-11,11,-14,'#f59578',3);line(g,2,-2,5,-2,'#493c46',1.45);g.restore();g.restore();
  }
  function paint(now){
    if(!g||!plate)return;const F=motion.frame;g.globalAlpha=1;g.drawImage(plate,0,0,W,H);const ground=floor+H*.013;
    const bins=F.active&&F.detail?.bands, n=bins?40:3;
    if(F.active)for(let i=0;i<n;i++){const v=bins?bins[i]:[F.bass,F.mid,F.high][i];if(v<.025)continue;const x=W*(i+.5)/n;g.globalAlpha=.22+.58*v;line(g,x,ground+4,x,ground+4-Math.min(H*.10,38)*v,i<n/2?'#f8b691':'#dfedaa',bins?Math.max(1,W/120):3);}g.globalAlpha=1;
    for(const r of wave){const a=(now-r.when)/760;if(a<0||a>=1)continue;g.globalAlpha=(1-a)*(.28+.4*r.size)*(reduced.matches?.5:1);g.strokeStyle='#edf99a';g.lineWidth=1.6;g.beginPath();g.ellipse(W*.50,ground,W*(.04+.48*a),Math.max(2,H*(.006+.056*a)),0,0,tau);g.stroke();}g.globalAlpha=1;
    if(glow>.028){g.globalAlpha=glow*.70;g.strokeStyle='#f0f4a9';g.lineWidth=3;g.beginPath();g.ellipse(W*.50,floor+H*.01,W*.15,H*.022,0,0,tau);g.stroke();g.globalAlpha=1;}
    figure(now);
    if(now-lastLand<640){g.globalAlpha=clamp(1-(now-lastLand)/640,0,1);g.font='bold '+Math.max(17,Math.min(29,W*.05))+'px system-ui';g.textAlign='center';g.fillStyle='#faffc5';g.fillText(result,W*.50,Math.max(100,floor-Math.min(W*.36,H*.40)*.9));g.globalAlpha=1;}
  }
  function frame(now){raf=0;if(!on||document.hidden)return;
    if(!deadline||now+.5>=deadline){const interval=1000/(reduced.matches?30:45),dt=last?clamp((now-last)/1000,0,.13):0;deadline=deadline?deadline+Math.max(1,Math.floor((now-deadline)/interval)+1)*interval:now+interval;last=now;tick(now,dt);paint(now);}raf=requestAnimationFrame(frame);}
  function schedule(){if(raf)cancelAnimationFrame(raf);last=deadline=raf=0;if(on&&!document.hidden)raf=requestAnimationFrame(frame);}
  document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>input(Number(b.dataset.step)));$('dnCommit').onclick=()=>commit();
  document.addEventListener('keydown',e=>{if(!on||menu||automatic||e.repeat||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    const codes={ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};if(e.key in codes){e.preventDefault();input(codes[e.key]);}else if(e.code==='Space'&&(!/^(BUTTON|A)$/.test(e.target.tagName)||e.target.id==='dnCommit'||e.target.hasAttribute('data-step'))){e.preventDefault();commit();}});
  $('dnMusic').onclick=()=>openDeck(!menu);$('hide').addEventListener('click',()=>openDeck(false));
  $('dnAuto').onclick=()=>{if(!automatic)putPilot(true);};$('dnHand').onclick=()=>{if(automatic)putPilot(false);};
  $('dnMode').onclick=()=>{saveSession();practice=!practice;loadSession();clock.setPractice(practice);clear();epoch=null;setScore();$('dnMode').setAttribute('aria-pressed',String(practice));$('dnMode').textContent=practice?'Theo bài nhạc':'Tập không nhạc';};
  window.startChillMode=()=>{if(on)return;on=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;$('dnHud').hidden=$('dnConsole').hidden=$('dnMusic').hidden=false;openDeck(false);putPilot(true);fit();setScore();schedule();};
  document.addEventListener('visibilitychange',()=>{clear();epoch=null;if(document.hidden){clock.reset();if(practice)clock.setPractice(true);}schedule();});window.addEventListener('resize',fit);
})();
