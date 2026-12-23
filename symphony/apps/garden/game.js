// Botanical folio: the glasshouse is painted once per viewport; the same three flower
// stamps are used for buds, mature heads and side shoots. No sound or media ownership.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), cvs=$('gameCanvas'), ctx=cvs.getContext('2d');
  const motion=window.FjordMusicMotion.create(), f=motion.frame;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const names=['Tulip','Cúc ngà','Diên vĩ'], accents=['#fc937d','#f9de9c','#ceb7ee'];
  const cards=[0,1,2].map(i=>$('bed'+i)), bars=cards.map(b=>b.querySelector('span'));
  const beds=[0,1,2].map((i)=>({grow:[.29,.37,.24][i],front:0,lastEdge:-99,tapped:-99,ripe:0,shown:-1,cycle:i}));
  // A ring for every actual kick, independent from the scoring anti-repeat window.
  const rains=Array.from({length:6},()=>({born:-20,size:0}));let rainIndex=0;
  const savedKey='fjord.garden.pressed.v1';let counts=[0,0,0];
  try{const c=JSON.parse(localStorage.getItem(savedKey));if(Array.isArray(c)&&c.length===3&&c.every(n=>Number.isSafeInteger(n)&&n>=0))counts=c;}catch{}
  const smallCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const levels=new Float32Array(3), weights=[.19,.50,.80], lastFlash=new Float32Array(3);
  let paper=null,heads=[],leaves=null,W=1,H=1,sx=1,sy=1,ground=1,height=1,pearlY=1;
  let started=false,playlist=false,auto=false,chosen=0,t=0,ambient=0,startTime=0,next=0,last=0,raf=0,hold=0,autoIn=0,lastHint='',nextUi=0,hadMusic=-99;
  let note='';
  function fillPath(c,data,color){c.fillStyle=color;c.fill(new Path2D(data));}
  function strokePath(c,data,color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(data));}
  function oval(c,x,y,rx,ry,color,r=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,r,0,tau);c.fill();
  }
  function floral(k){
    const a=smallCanvas(148,148),g=a.getContext('2d');g.translate(74,75);g.lineCap='round';g.lineJoin='round';
    if(k===0){
      fillPath(g,'M-4 36C-30 34 -51 7 -43 -33C-29 -26 -23 -23 -17 -18Q-12 -41 1 -56Q13 -42 18 -25Q33 -32 43 -44Q51 14 17 33Z','#a24348');
      fillPath(g,'M-3 36Q-39 25 -47 -30Q-23 -22 -10 -1Q0 11 4 32Z','#ed7a69');
      fillPath(g,'M-1 36Q-10 -6 39 -43Q46 11 16 31Z','#ffac86');
      fillPath(g,'M-10 29Q-22 0 -32 -12Q-17 -4 -3 28Z','#f39b77');
      strokePath(g,'M2 31Q14 -5 32 -27M10 31Q29 6 34 -7M-7 28Q-25 11 -36 -15','#c56a59',1.5);
      fillPath(g,'M-14 30Q-1 37 17 28Q14 41 -1 43Z','#4c674a');
    }else if(k===1){
      for(let i=0;i<21;i++){
        g.save();g.rotate(i*tau/21+.11*Math.sin(i*6));
        fillPath(g,'M-4 4Q-15 -27 -9 -41Q-7 -54 -1 -48Q5 -55 7 -45Q11 -26 3 3Z',i%2?'#f0d5a1':'#e6bc85');
        g.restore();
      }
      for(let i=0;i<14;i++){
        g.save();g.rotate(i*tau/14+.13);
        fillPath(g,'M-4 3C-11 -12 -12 -30 -5 -35Q0 -43 4 -35Q12 -23 3 3Z',i%2?'#fff0c4':'#fcdfa6');
        strokePath(g,'M1 -8Q-2 -18 -2 -29','#e4c189',1.1);g.restore();
      }
      oval(g,0,0,13,12,'#bc7f3b');oval(g,-2,-2,9,8,'#e3a54a');
      g.fillStyle='#815e31';for(let i=0;i<22;i++){const u=i*2.40,r=Math.sqrt(i)*2.2;g.fillRect(Math.cos(u)*r,Math.sin(u)*r,1.3,1.2);}
    }else{
      fillPath(g,'M-3 16Q-24 2 -28 -19Q-34 -30 -43 -28Q-42 -42 -29 -42Q-6 -42 0 -10Q1 -49 16 -53Q34 -60 34 -45Q22 -35 16 -20Q32 -39 47 -33Q56 -21 39 -14Q19 -12 7 6Z','#9b8dc0');
      fillPath(g,'M-7 11Q-10 -9 -15 -28Q-13 -51 0 -55Q15 -53 16 -38Q6 -16 4 9Z','#d5b7d7');
      fillPath(g,'M-2 2Q-20 -12 -38 1Q-60 17 -42 26Q-26 38 -9 19L1 11Q4 31 15 40Q31 48 37 35Q39 20 26 10Q43 13 51 6Q53 -9 31 -10Q13 -11 4 -1Z','#afa0cc');
      fillPath(g,'M-3 5Q-4 16 -17 23Q-20 42 -5 49Q9 53 15 41Q18 30 8 18L3 3Z','#806ca5');
      strokePath(g,'M-3 6Q-20 4 -35 17M2 5Q7 22 1 35M5 3Q27 -1 36 4','#655d8c',2);
      strokePath(g,'M-1 6Q-6 13 -13 17M3 5Q6 14 6 18','#edc16c',3.7);
    }
    return a;
  }
  function foliage(){
    const a=smallCanvas(112,64),g=a.getContext('2d');g.lineJoin='round';
    fillPath(g,'M3 52Q34 5 107 4Q83 33 55 47Q23 59 3 56Z','#537953');
    fillPath(g,'M3 55Q43 40 102 9Q55 58 12 58Z','#2f604f');
    strokePath(g,'M4 55Q58 34 99 12M33 44L36 31M53 35L65 20M54 34L73 32','#91a173',1.1);return a;
  }
  function backdrop(){
    paper=smallCanvas(cvs.width,cvs.height);const g=paper.getContext('2d');g.scale(sx,sy);
    const horizon=ground-height*.31;
    let grad=g.createLinearGradient(0,0,W*.15,H);
    grad.addColorStop(0,'#24473d');grad.addColorStop(.34,'#819784');grad.addColorStop(.56,'#d5ba91');grad.addColorStop(.73,'#a4a284');grad.addColorStop(1,'#3b5543');
    g.fillStyle=grad;g.fillRect(0,0,W,H);
    let seed=41369;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    // A small warm sun cut into a cool sky, fine glazing bars and layered orchard hills.
    const sunX=W*.70,sunY=Math.max(H*.22,horizon-height*.64),radius=Math.min(W*.080,H*.103);
    oval(g,sunX,sunY,radius,radius,'#ebc792');
    g.strokeStyle='#bbbc9a';g.lineWidth=1;
    for(let i=0;i<11;i++){const px=rng()*W,py=H*(.16+rng()*.24);g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+W*.065,py-2,px+W*(.10+.09*rng()),py+1);g.stroke();}
    for(let n=0;n<3;n++){
      g.fillStyle=['#9ea68c','#819680','#69826c'][n];g.beginPath();const yy=horizon-height*(.45-.11*n);
      g.moveTo(-2,H);for(let i=-1;i<=35;i++){const u=i/34;g.lineTo(u*W,yy+height*(Math.sin(u*7+n*1.65)*.055+Math.sin(u*17+n*.8)*.023));}
      g.lineTo(W+2,H);g.closePath();g.fill();
    }
    g.fillStyle='#58725c';for(let j=0;j<30;j++){const x=rng()*W,y=horizon-height*(.19+.055*rng());const r=(4+rng()*11)*Math.min(1.7,W/480+.15);g.beginPath();g.moveTo(x-r,y+4);g.bezierCurveTo(x-r*1.3,y-r*.7,x-r*.45,y-r*2.1,x,y-r*2.55);g.bezierCurveTo(x+r*.4,y-r*2.1,x+r*1.3,y-r*.6,x+r,y+4);g.fill();}
    const spacing=Math.max(W/6,74),pitch=H*.13;
    g.strokeStyle='rgba(44,76,62,.46)';g.lineWidth=clamp(W*.003,1.6,4);
    for(let x=-spacing*.4;x<W+spacing;x+=spacing){g.beginPath();g.moveTo(x-spacing*.27,-2);g.lineTo(x,pitch);g.lineTo(x,ground-8);g.stroke();}
    g.beginPath();g.moveTo(0,pitch);g.lineTo(W,pitch);g.moveTo(0,horizon-height*.11);g.lineTo(W,horizon-height*.11);g.stroke();
    // Speckled paper, entirely on the cached plate; deterministic after resize.
    g.fillStyle='#f1d8a2';for(let i=0;i<650;i++){g.globalAlpha=.08+.13*rng();g.fillRect(rng()*W,rng()*ground,1+rng(),1);}
    g.globalAlpha=1;g.fillStyle='#506c57';g.beginPath();g.moveTo(0,ground-5);g.bezierCurveTo(W*.38,ground-height*.11,W*.68,ground+height*.01,W,ground-height*.08);g.lineTo(W,H);g.lineTo(0,H);g.fill();
    g.fillStyle='#304f40';g.fillRect(0,ground+4,W,H-ground-4);
    for(let i=0;i<62;i++){const x=rng()*W,y=ground+5+rng()*(H-ground);g.fillStyle=rng()>.43?'#486451':'#25493c';g.fillRect(x,y,3+rng()*W*.065,1);}
    // Three wheel-thrown pots and fine incised rims.
    for(let i=0;i<3;i++){
      const x=W*weights[i],w=Math.min(W*.146,height*.58),y=ground,h=w*.45;
      g.save();g.translate(x,y);g.scale(w/100,h/45);
      fillPath(g,'M-47 0Q-45 20 -30 41Q-13 48 28 41Q45 24 47 0Z',['#bd7860','#b78964','#a47764'][i]);
      fillPath(g,'M-44 3Q-40 23 -30 40Q-15 45 -7 43Q-24 26 -24 1Z','#936b54');
      oval(g,0,0,49,6,'#d8a17c');oval(g,0,-1,43,3.6,'#645642');
      strokePath(g,'M-40 12Q-2 20 40 12M-34 30Q-3 37 33 30','#dbab84',1.1);g.restore();
    }
    // Foreground engraved herbs frame the window rather than covering the playable beds.
    g.strokeStyle='#284c3a';g.lineWidth=1.4;
    for(let k=0;k<55;k++){const side=k%2?1:-1,x=side>0?W*(1-rng()*.12):W*rng()*.12,y=ground+height*(.05+.2*rng()),tall=height*(.09+.35*rng()),dx=side*height*(.015+.08*rng());g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx,y-tall*.38,x+dx*1.3,y-tall);g.stroke();for(let j=1;j<=3;j++){const at=j/4;oval(g,x+dx*at+(j%2?3:-3),y-tall*at,tall*.095,tall*.032,'#47684d',j%2?-.73:.8);}}
  }
  function resize(){
    if(!ctx)return;
    W=Math.max(1,cvs.clientWidth);H=Math.max(1,cvs.clientHeight);
    const d=Math.min(1.35,devicePixelRatio||1,Math.sqrt(720000/(W*H)));
    const w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));
    if(paper&&w===cvs.width&&h===cvs.height&&sx===w/W&&sy===h/H)return;
    cvs.width=w;cvs.height=h;sx=w/W;sy=h/H;ctx.setTransform(sx,0,0,sy,0,0);
    ground=Math.max(H*.54,Math.min(H*.77,H-(H<490?92:113)));height=Math.min(W*.46,H*.43,325);pearlY=ground-height*.23;
    backdrop();paint();
  }
  const smooth=(x)=>x*x*(3-2*x);
  function plant(i){
    const b=beds[i],v=b.grow,res=levels[i],soft=reduce.matches?.44:1,x=W*weights[i];
    const s=(.28+.72*smooth(v))*(i===1?1.0:i===2?.92:.87)*height;
    const angle=(i-1)*.045+.032*Math.sin(ambient*.55+i*2.6)+soft*(.067*res+.062*b.front)*(i===1?-1:1);
    ctx.save();ctx.translate(x,ground-1.4);ctx.rotate(angle);
    const lean=(i===1?-.10:i===0?.07:.13)*s,tipY=-s;
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-s*.07,-s*.32,lean-s*.06,-s*.77,lean,tipY);ctx.strokeStyle='#365a41';ctx.lineWidth=Math.max(1.8,s*.031);ctx.lineCap='round';ctx.stroke();
    ctx.strokeStyle='#a7ad77';ctx.lineWidth=Math.max(.7,s*.009);ctx.stroke();
    for(let j=0;j<3;j++){
      const y=-s*(.19+.22*j),lx=lean*(.16+j*.19)-s*.04,dir=(j+i)%2?-1:1;
      const length=s*(.48-.06*j)*(i===2?1.13:1),width=length*(i===2?.43:.61);
      ctx.save();ctx.translate(lx,y);ctx.scale(dir,1);ctx.rotate((i===2?-.53:-.14)+.16*Math.sin(j+i)+soft*b.front*.11);
      ctx.drawImage(leaves,-length*.022,-width*.84,length,width);ctx.restore();
    }
    const bloom=smooth(clamp((v-.46)/.54,0,1)),sz=height*(.055+.25*bloom)*(1+soft*(.08*b.front+.10*res));
    if(v<.80){oval(ctx,lean,tipY-2,Math.max(2,height*.019),Math.max(4,height*(.024+.027*v)),'#70845b',-.30);}
    if(bloom>.005){
      ctx.save();ctx.translate(lean,tipY);ctx.rotate((i===1?.1:-.08)*Math.sin(ambient*.32+b.cycle)+soft*b.front*.09);
      ctx.drawImage(heads[i],-sz*.5,-sz*(i===0?.76:.52),sz,sz);ctx.restore();
    }
    ctx.restore();
  }
  function spectralReeds(){
    const detail=f.active?f.detail?.bands:null;
    if(!f.active)return;
    const n=detail?40:3,soft=reduce.matches?.55:1;
    // Measured frequencies become individual seed-heads on a grass border; without
    // detail there are exactly three broad flowerbed glints, not an invented spectrum.
    ctx.lineCap='round';ctx.strokeStyle='#e5e6a3';
    for(let k=0;k<n;k++){const a=detail?detail[k]:levels[k];if(a<.025)continue;
      const u=detail?(k+.5)/n:weights[k],x=W*u,dy=height*(.022+a*(detail?.11:.17)),y=pearlY+Math.sin(u*8)*height*.028;
      ctx.globalAlpha=(.16+.57*a)*soft;ctx.lineWidth=detail?Math.max(.8,W*.001):1.7;
      ctx.beginPath();ctx.moveTo(x,y+4);ctx.quadraticCurveTo(x+3,y-dy*.4,x+height*.027,y-dy);ctx.stroke();
      oval(ctx,x+height*.027,y-dy,detail?1.6:3,detail?2.4:4.6,'#f6d69b',.45);
    }ctx.globalAlpha=1;
  }
  function paint(){
    if(!ctx||!paper||!leaves)return;ctx.globalAlpha=1;ctx.drawImage(paper,0,0,W,H);
    spectralReeds();
    const soft=reduce.matches?.44:1;
    for(const r of rains){const age=t-r.born;if(age<0||age>.87)continue;
      const u=age/.87,k=1-u,xx=W*weights[0];
      ctx.strokeStyle='#f7dd93';ctx.lineWidth=Math.max(1.25,2.8*k);ctx.globalAlpha=(.35+.50*r.size)*k*soft;
      ctx.beginPath();ctx.ellipse(xx,ground+4,W*(.023+.80*u),Math.max(2,height*(.014+.074*u)),0,Math.PI,tau);ctx.stroke();
    }ctx.globalAlpha=1;
    for(let i=0;i<3;i++)plant(i);
    for(let i=0;i<3;i++)if(beds[i].front>.06){
      const e=beds[i].front,x=W*weights[i],y=ground-2;
      ctx.globalAlpha=Math.min(1,e*.85)*soft;ctx.strokeStyle=accents[i];ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(x,y,Math.min(W*.082,height*.32)*(1.55-.56*e),Math.max(2,height*.026),0,0,tau);ctx.stroke();
    }ctx.globalAlpha=1;
  }
  function add(i,inc){
    const b=beds[i],prev=b.grow;b.grow=clamp(prev+inc,0,1);
    if(prev<1&&b.grow>=1){b.ripe=t;message(names[i]+' đã nở. Chạm luống để ép hoa.',2);}
  }
  function message(s,secs){note=s;hold=t+secs;nextUi=0;}
  function collect(i){
    const b=beds[i];counts[i]++;try{localStorage.setItem(savedKey,JSON.stringify(counts));}catch{}
    b.grow=.22;b.ripe=0;b.front=1;b.cycle+=1;b.tapped=t;
    message('Đã ép '+names[i].toLocaleLowerCase('vi')+' vào sổ. Luống vừa gieo mầm mới.',2);folio();
  }
  function care(i,byHand){
    const b=beds[i];
    if(t-b.tapped<.28)return;
    chosen=i;if(b.grow>=1){collect(i);return;}
    b.tapped=t;const hit=t-b.lastEdge<=.34;
    add(i,hit?.21:.10);b.front=Math.max(b.front,hit?1:.58);
    if(b.grow<1&&byHand)message(hit?'Đúng lúc! '+names[i]+' hé thêm cánh.':'Đã tưới '+names[i].toLocaleLowerCase('vi')+'.',1.25);
  }
  function step(dt,now){
    const raw=window.fjordOutput?.sample()??null;
    motion.update(raw,dt,now);levels[0]=f.bass;levels[1]=f.mid;levels[2]=f.high;
    t+=dt;ambient+=dt*(reduce.matches?.38:1);if(f.active)hadMusic=t;
    if(f.beat){const r=rains[rainIndex];r.born=t;r.size=f.beatStrength;rainIndex=(rainIndex+1)%rains.length;}
    lastFlash[0]=f.beat?f.beatStrength:0;lastFlash[1]=f.midAttack;lastFlash[2]=f.highAttack;
    for(let i=0;i<3;i++){
      const b=beds[i],edge=lastFlash[i];b.front*=Math.exp(-dt*6);
      if(edge>(i===0?.01:.09)){b.front=Math.max(b.front,.48+.52*edge);
        if(!playlist&&t-b.lastEdge>.14){b.lastEdge=t;add(i,.027+.044*edge);}
      }
      if(!playlist&&f.active)add(i,dt*Math.max(0,levels[i]-.025)*(.045+(chosen===i?.032:0)));
    }
    if(auto&&!playlist){
      autoIn-=dt;
      if(autoIn<=0){
        autoIn=t-hadMusic<1.4?.84:2.7;
        let choice=-1,max=-1;
        for(let i=0;i<3;i++){const b=beds[i];if(b.grow>=1&&t-b.ripe<.9)continue;
          const rank=b.grow>=1?10:(t-hadMusic<1.4?levels[i]+.45*b.front+.18*(1-b.grow):1-b.grow);
          if(rank>max){choice=i;max=rank;}
        }
        if(choice>=0)care(choice,false);
      }
    }
    if(t>=nextUi){panel();nextUi=t+.13;}
  }
  function folio(){
    $('gardenCount').textContent=(counts[0]+counts[1]+counts[2])+' bông';
    $('gardenCollection').textContent='Tulip '+counts[0]+' · Cúc '+counts[1]+' · Diên vĩ '+counts[2];
  }
  function panel(){
    if(!started)return;
    const msg=t<hold?note:t-hadMusic<1.4?'Tưới khi vành luống lóe sáng. Ép khi hoa nở.':auto?'Vườn yên · đang tự tưới chậm.':'Vườn yên · chạm một luống để tưới tay.';
    if(msg!==lastHint){$('gardenHint').textContent=msg;lastHint=msg;}
    for(let i=0;i<3;i++){const b=beds[i],pct=Math.floor(b.grow*100),btn=cards[i];
      if(b.shown!==pct){bars[i].style.transform='scaleX('+b.grow.toFixed(3)+')';btn.dataset.ripe=String(pct===100);btn.querySelector('b').textContent=pct===100?'Ép '+names[i]:names[i];btn.setAttribute('aria-label',names[i]+', '+pct+'%. '+(pct===100?'Ép hoa vào sổ':'Chạm để tưới'));b.shown=pct;}
      if(btn.getAttribute('aria-pressed')!==String(i===chosen))btn.setAttribute('aria-pressed',String(i===chosen));
    }
  }
  function showMusic(on){
    playlist=on;document.body.classList.remove('cinema');document.body.classList.toggle('garden-player',on);$('deck').hidden=!on;
    $('gardenMusic').setAttribute('aria-expanded',String(on));$('gardenMusic').textContent=on?'Về vườn':'Nhạc';
  }
  function interact(i){
    if(!started||playlist)return;
    if(auto){auto=false;$('gardenAuto').setAttribute('aria-pressed','false');}
    care(i,true);panel();
  }
  $('gardenAuto').onclick=()=>{auto=!auto;autoIn=.25;$('gardenAuto').setAttribute('aria-pressed',String(auto));message(auto?'Vườn tự chọn luống và ép hoa.':'Bạn đang chăm vườn.',1.5);panel();};
  cards.forEach((b,i)=>b.onclick=()=>interact(i));
  cvs.addEventListener('pointerup',e=>{if(!started)return;if(playlist){showMusic(false);return;}
    const r=cvs.getBoundingClientRect(),u=(e.clientX-r.left)/r.width, v=(e.clientY-r.top)/r.height;
    if(v>=.20&&e.clientY-r.top<=ground+25)interact(u<.345?0:u<.65?1:2);
  });
  $('gardenMusic').onclick=()=>showMusic(!playlist);$('hide').addEventListener('click',()=>showMusic(false));
  function loop(now){
    raf=0;if(!started||document.hidden)return;
    if(!next||now+.6>=next){
      const ms=1000/(reduce.matches?24:30),dt=last?clamp((now-last)/1000,0,.12):0;
      next=next?next+Math.max(1,Math.floor((now-next)/ms)+1)*ms:now+ms;last=now;step(dt,now/1000);paint();
    }raf=requestAnimationFrame(loop);
  }
  function schedule(){if(raf)cancelAnimationFrame(raf);last=next=raf=0;if(started&&!document.hidden)raf=requestAnimationFrame(loop);}
  document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',resize);
  window.startChillMode=()=>{
    if(started)return;started=true;document.body.classList.add('chill');$('welcomeOverlay').hidden=true;
    $('gardenMusic').hidden=$('gardenFolio').hidden=$('gardenControls').hidden=false;showMusic(false);folio();panel();
    if(ctx){leaves=foliage();heads=[floral(0),floral(1),floral(2)];resize();paint();}
    schedule();
  };
})();
