// The three pools are listening to the same track as the rest of the car.
// Rainfall and ripples are physics; only an actual measured attack opens a
// music-scoring opportunity. Silent practice is deliberately tagged separately.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), world=$('rainWorld'), canvas=$('gameCanvas');
  const buttons=Array.from(document.querySelectorAll('[data-rain]'));
  const art=window.FjordRainArt.create(canvas,buttons), {x:poolX,y:poolY}=window.FjordRainArt;
  const music=window.FjordMusicMotion.create(), motion=music.frame;
  const mode=$('rainMode'),hint=$('rainHint'),count=$('rainCount'),sheet=$('sheet');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random=(a,b)=>a+Math.random()*(b-a);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const s={time:0,drops:[],rings:[],beads:[],notes:[null,null,null],feedback:null};
  const cueNext=[0,0,0], early=[-10,-10,-10], taps=[-10,-10,-10], accentNext=[0,0,0];
  const MAX_DROPS=reduced?46:98,MAX_RINGS=reduced?25:48,MAX_BEADS=reduced?20:52;
  let started=false,manual=false,frameID=0,prev=null,dirty=true;
  let score=0,chain=0,lastCatch=-10,lastSound=-5,practiceAt=.62,practiceLane=0,ambient=0,shower=0;
  function size(){if(world.clientWidth && world.clientHeight)art.resize(world.clientWidth,world.clientHeight);}
  if('ResizeObserver' in window)new ResizeObserver(()=>{dirty=true}).observe(world);
  addEventListener('resize',()=>{dirty=true});
  function remove(list,i){list[i]=list[list.length-1];list.pop();}
  function ring(x,y,i,rad,a,life){
    if(s.rings.length>=MAX_RINGS){if(a<.5)return;s.rings.shift();}
    s.rings.push({x,y,i,rad,a,life,t:0});
  }
  function beads(x,y,i,n,power){
    for(let j=0;j<n && s.beads.length<MAX_BEADS;j++){
      s.beads.push({x,y,i,vx:random(-.105,.105)*power,vy:-random(.095,.245)*power,r:random(.9,2.1),life:random(.22,.44),t:0});
    }
  }
  function drop(x,y,i,power,options={}){
    if(s.drops.length>=MAX_DROPS)return;
    const weight=clamp(power,.04,1.3),depth=.18+.47*weight;
    s.drops.push({x,y,i,weight,x0:x+random(.009,.027),y0:options.top??Math.max(-.065,y-depth-random(.02,.16)),
      flight:options.flight??random(.40,.80),t:-(options.delay||0),quietNote:options.quietNote??-1,ground:options.ground!==false});
  }
  function scoreNote(i,dt){
    const n=s.notes[i];if(!n||n.used||!manual)return;
    n.used=true;early[i]=-10;
    const perfect=Math.abs(dt)<.155;
    if(n.quiet)chain=0;
    else chain=s.time-lastCatch<2.5?Math.min(8,chain+1):1;
    const points=n.quiet?(perfect?12:7):(perfect?70:35)+10*chain;
    score+=points;lastCatch=s.time;
    s.feedback={i,at:s.time,text:(n.quiet?'Tập':perfect?'Đúng nhịp':'Bắt được')+' +'+points};
    count.textContent=score.toLocaleString('vi-VN');
    ring(poolX[i],poolY[i],i,1.19,.82,.78);beads(poolX[i],poolY[i],i,reduced?2:5,.95);
  }
  function impact(i,strength,quiet=false){
    // Splash immediately at attack time; background drops continue on their
    // independent trajectories. Score throttling never delays the visible beat.
    const x=poolX[i],y=poolY[i];
    ring(x,y,i,.67+.47*strength,.45+.30*strength,.57+strength*.38);
    beads(x,y,i,reduced?1:Math.round(2+strength*3),.65+.6*strength);
    if(s.time<cueNext[i])return;
    cueNext[i]=s.time+(quiet ? .54 : [.52,.59,.43][i]);
    s.notes[i]={at:s.time,window:quiet ? .58 : .43,used:false,quiet};
    if(s.time-early[i]<=.11)scoreNote(i,s.time-early[i]);
  }
  function rainfall(f,dt){
    // A little ordinary weather is scenery, never a made-up spectrum.
    ambient+=dt*(reduced?3:6);
    while(ambient>=1){ambient--;drop(random(.015,.985),random(.54,.93),3,random(.04,.34),{ground:Math.random()<.48});}
    if(!f.active){
      shower=0;
      if(s.time-lastSound>1.1 && s.time>=practiceAt){
        const i=practiceLane++%3;practiceAt=s.time+random(1.18,1.72);
        drop(poolX[i],poolY[i],i,.86,{quietNote:i,flight:.68,top:.12});
      }
      return;
    }
    if(s.time-lastSound>1.1){
      for(let i=0;i<3;i++)if(s.notes[i]?.quiet)s.notes[i]=null;
    }
    lastSound=s.time;practiceAt=s.time+1.45;
    shower+=dt*(reduced ? .53 : 1)*(5*f.bass+14*f.mid+31*f.high);
    const bins=f.detail?.bands;
    while(shower>=1){
      shower--;
      let i,x,v;
      if(bins){
        // Brighter measured panes receive more rain. Never extrapolate forty
        // channels from the three values that old APKs actually supply.
        let j=Math.floor(Math.random()*40);
        for(let k=0;k<2;k++){const q=Math.floor(Math.random()*40);if(bins[q]>bins[j])j=q;}
        i=j<13?0:j<27?1:2;v=bins[j];x=.04+.92*(j+Math.random())/40;
      }else{
        const pick=Math.random()*Math.max(.001,f.bass+f.mid+f.high);
        i=pick<f.bass?0:pick<f.bass+f.mid?1:2;
        v=i===0?f.bass:i===1?f.mid:f.high;x=clamp(poolX[i]+random(-.16,.16),.025,.975);
      }
      drop(x,random(.55,.92),i,(i===0 ? .48 : i===1 ? .23 : .08)+v*(i===2 ? .30 : .53));
    }
    if(f.beat && s.time>=accentNext[0]){
      accentNext[0]=s.time+.105;impact(0,f.beatStrength);
      drop(poolX[0]+random(-.05,.05),poolY[0],0,.63+.55*f.beatStrength,{top:.07,flight:.42});
    }
    if(f.midAttack>.10 && f.rawMid>.05 && s.time>=accentNext[1]){
      accentNext[1]=s.time+.17;impact(1,clamp(.20+f.midAttack,0,1));
      // Eaves spill in a short staggered cascade after a mid-band onset.
      for(let j=0,n=reduced?2:4;j<n;j++)drop(poolX[1]+(j-1.5)*.031,poolY[1]+j*.008,1,.48+f.mid*.40,{top:.24,delay:j*.065,flight:.55});
    }
    if(f.highAttack>.10 && f.rawHigh>.05 && s.time>=accentNext[2]){
      accentNext[2]=s.time+.145;impact(2,clamp(.15+f.highAttack,0,1));
      for(let j=0,n=reduced?2:5;j<n;j++)drop(poolX[2]+random(-.135,.135),random(.64,.91),2,.15+f.high*.34,{delay:j*.023});
    }
  }
  function simulate(f,dt){
    s.time+=dt;rainfall(f,dt);
    for(let i=s.drops.length-1;i>=0;i--){
      const d=s.drops[i];d.t+=dt;
      if(d.t<d.flight)continue;
      if(d.quietNote>=0 && s.time-lastSound>1.1)impact(d.quietNote,.44,true);
      else if(d.ground)ring(d.x,d.y,d.i,.12+.44*d.weight,.21+.15*d.weight,.38+.39*d.weight);
      remove(s.drops,i);
    }
    for(const list of [s.rings,s.beads])for(let i=list.length-1;i>=0;i--){const p=list[i];p.t+=dt;if(p.t>=p.life)remove(list,i);}
    for(let i=0;i<3;i++)if(s.notes[i] && s.time-s.notes[i].at>s.notes[i].window)s.notes[i]=null;
    const text=manual?(s.time-lastSound>1.1?'Tập không nhạc':chain>1 && s.time-lastCatch<1.55?'Chuỗi ×'+chain:'Bắt vòng nước'):'Tự ngắm';
    if(hint.textContent!==text)hint.textContent=text;
  }
  function queueFrame(){if(!frameID && started && !document.hidden)frameID=requestAnimationFrame(frame);}
  function frame(t){
    frameID=0;if(!started||document.hidden)return;
    const dt=prev===null?0:clamp((t-prev)*.001,0,.055);prev=t;
    if(dirty){dirty=false;size();}
    const raw=window.fjordOutput?.sample?.()??null; // One read — includes a one-shot native kick.
    music.update(raw,dt,t*.001);simulate(motion,dt);art.paint(motion,s);queueFrame();
  }
  function setManual(on){
    manual=on;mode.textContent=on?'Tự ngắm':'Bắt giọt';mode.setAttribute('aria-pressed',String(on));
    mode.setAttribute('aria-label',on?'Chuyển sang ngắm mưa':'Chơi bắt giọt nước');count.hidden=!on;
    if(!on){chain=0;s.feedback=null;early.fill(-10);}
  }
  function tap(i){
    if(!started||document.hidden||sheet?.open)return;
    if(!manual)setManual(true);
    if(s.time-taps[i]<.095)return;taps[i]=s.time;
    const n=s.notes[i],age=n?s.time-n.at:Infinity;
    if(n && !n.used && age<=n.window)scoreNote(i,age);
    else {early[i]=s.time;ring(poolX[i],poolY[i],i,.35,.36,.35);}
  }
  buttons.forEach((b,i)=>{
    b.addEventListener('pointerdown',e=>{if(e.button===0)tap(i)});
    b.addEventListener('click',e=>{if(e.detail===0)tap(i)});
  });
  addEventListener('keydown',e=>{
    if(!started||document.hidden||sheet?.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,aside'))return;
    const i={KeyA:0,KeyS:1,KeyD:2,Digit1:0,Digit2:1,Digit3:2}[e.code];
    if(i!==undefined){e.preventDefault();tap(i);}
  });
  mode.onclick=()=>setManual(!manual);
  $('rainRestore').onclick=()=>{document.body.classList.remove('cinema');dirty=true;};
  canvas.addEventListener('click',()=>{if(!sheet?.open){document.body.classList.toggle('cinema');dirty=true;}});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frameID);frameID=0;prev=null;s.notes.fill(null);early.fill(-10);s.drops.length=s.rings.length=s.beads.length=0;}
    else{prev=null;dirty=true;queueFrame();}
  });
  window.startChillMode=()=>{
    if(started)return;started=true;
    document.body.classList.add('chill');world.hidden=$('deck').hidden=$('rainCard').hidden=mode.hidden=false;
    $('welcomeOverlay').hidden=true;setManual(false);dirty=true;queueFrame();
  };
})();
