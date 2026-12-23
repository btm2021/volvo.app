// A four-key autonomous light piano. The roll below is an original arrangement,
// not a transcription of the recording. The audio performance on top of it is
// causal: one real spectrum read per paint, no BPM gate or generated spectrum.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), canvas=$('pfCanvas'),stage=$('pfStage'),ctx=canvas.getContext('2d');
  const body=document.body,button=$('pfMusic'),art=window.PianoFlowStage;
  const motion=window.FjordMusicMotion.create();
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,v)=>a+(b-a)*v;
  const damp=(x,y,hz,dt)=>lerp(x,y,1-Math.exp(-hz*dt));
  const unit=(n)=>Number.isFinite(n)?clamp(n):0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Sixteen subdivisions per group. Commas are chords; :n is a held voice;
  // a dash is a real breath. Hands answer each other, then mirror on reprise.
  const phrases=[
    '0 2 1 3 0,2 - 1 3 0:4 2 3 1 2,3 - 1 3',
    '1,3:3 0 2 - 1 0 3 2 0,3 2 1:3 0 - 3 2 0',
    '0:4,2 3 1 2 3 1,2 0 - 3:4 0 2 1 0,2 1 - 2',
    '3 2 1 0 2,3 1 3 - 0,1:3 3 2 0 3:3 1 0 2',
    '0:5 1 2 3 2 1,3 - 2 3:4,1 2 0 1 0 2 0,3 -',
    '0,3 1 0 2 1:2 3 0,2 - 3 1 2,3 0 1 2 3 1',
    '2:3,0 - 1 3 1,2 0 - 3 0:4 2 1 3 1,2 - 3 0',
    '1 3 2 0 2:3,3 1 0 - 3,1 0:3 2 3 1,2 3 0 2'
  ].map(line=>line.split(' ').map(cell=>cell==='-'?[]:cell.split(',').map(token=>{
    const [lane,hold]=token.split(':').map(Number);return [lane,hold||0];
  })));
  const route=[0,1,2,3,4,6,5,7,2,0,6,3],sub=.245,bar=sub*16;
  let notes=[],ornaments=[],motes=[],time=0,flow=0,speed=.94,phraseId=0,serial=0,voice=0;
  let raf=0,prior=null,dpr=0,w=0,h=0,present=true,nextTrackCheck=0,track=undefined;
  const fingers=new Map(),occupied=new Float64Array(4);occupied.fill(-1);
  const keys=Array.from({length:4},()=>({press:0,shine:0,accent:0,autoUntil:-1,manual:0,last:-9}));
  const viz={bass:0,mid:0,high:0,energy:0,pulse:0,midPulse:0,highPulse:0,
    laneLevels:new Float32Array(4),laneHit:new Float32Array(4),bands:null};
  const hitFx=[];let feedbackId=0;
  const s={keys,notes,motes,ornaments,hitFx,time,flow,speed,look:3.66,m:motion.frame,reduce:reduced.matches,pulse:0,viz};
  const levels=new Float32Array(3),peaks=new Float32Array(3),prev=new Float32Array(3),flux=new Float32Array(3);
  const bandPeaks=new Float32Array(40),bandDisplay=new Float32Array(40),groupLevel=new Float32Array(4);
  const onsets=new Float32Array(3),lastOnset=new Float64Array(3);
  let wasValid=false,hadDetail=false;
  function clearEars(){
    hitFx.length=0;peaks.fill(0);levels.fill(0);prev.fill(0);flux.fill(0);onsets.fill(0);bandPeaks.fill(0);bandDisplay.fill(0);
    viz.laneHit.fill(0);viz.laneLevels.fill(0);viz.bands=null;viz.bass=viz.mid=viz.high=viz.energy=0;
    viz.pulse=viz.midPulse=viz.highPulse=0;lastOnset.fill(-Infinity);wasValid=hadDetail=false;
  }
  clearEars();
  function drive(x,reference){
    if(x<=.002)return 0;
    // Quiet tracks remain legible; the noise fade and denominator floor keep
    // a zero or tiny quantization wobble from masquerading as a loud strike.
    const gate=clamp((x-.002)/.033);
    return clamp((.71*Math.sqrt(Math.min(1,x/Math.max(.066,reference)))+.29*Math.sqrt(x))*gate);
  }
  function listen(raw,m,dt){
    const valid=!!(raw&&Number.isFinite(raw.bass)&&Number.isFinite(raw.mid)&&Number.isFinite(raw.high));
    const values=[m.rawBass,m.rawMid,m.rawHigh],explicit=[m.beat?m.beatStrength:0,m.midAttack,m.highAttack];
    const peakDecay=Math.exp(-dt*.28),fluxDecay=Math.exp(-dt*3);
    onsets.fill(0);
    for(let i=0;i<3;i++){
      const x=valid?unit(values[i]):0,d=valid&&wasValid?Math.max(0,x-prev[i]):0;
      peaks[i]=Math.max(x,peaks[i]*peakDecay);
      const v=drive(x,peaks[i]),priorFlux=flux[i];
      levels[i]=damp(levels[i],v,v>levels[i]?45:12,dt);
      const rise=valid&&wasValid&&x>.010&&d>Math.max(.0065,.075*peaks[i],priorFlux*2.1);
      const inferred=rise?clamp(1.65*d/Math.max(.047,peaks[i])+.19*v):0;
      // A confirmed native kick is not discarded by the local quiet-track
      // detector. Mid and upper articulations may fire together with bass.
      if(valid&&((explicit[i]>0&&time-lastOnset[i]>.045)||(inferred>.15&&time-lastOnset[i]>.085))){
        onsets[i]=clamp(Math.max(unit(explicit[i]),inferred,.30*v));
        lastOnset[i]=time;
      }
      flux[i]=Math.max(d,priorFlux*fluxDecay);prev[i]=x;
    }
    wasValid=valid;viz.bass=levels[0];viz.mid=levels[1];viz.high=levels[2];
    viz.energy=.42*viz.bass+.34*viz.mid+.24*viz.high;
    // A detail array is emitted only for an actual 40-bin input. No
    // interpolation of three aggregate bands into a pretend equalizer.
    const measured=m.detail&&raw?.detail?.bands;
    if(valid&&measured&&measured.length===40){
      groupLevel.fill(0);
      for(let j=0;j<40;j++){
        const x=unit(measured[j]),peak=bandPeaks[j]=Math.max(x,bandPeaks[j]*peakDecay);
        const group=j<8?0:j<18?1:j<29?2:3,i=group===0?0:group===3?2:1;
        const v=drive(x,Math.max(.48*peaks[i],peak));
        bandDisplay[j]=hadDetail?damp(bandDisplay[j],v,v>bandDisplay[j]?45:14,dt):v;
        groupLevel[group]+=bandDisplay[j]*bandDisplay[j];
      }
      for(let k=0;k<4;k++)groupLevel[k]=Math.sqrt(groupLevel[k]/[8,10,11,11][k]);
      viz.bands=bandDisplay;hadDetail=true;
    }else{viz.bands=null;hadDetail=false;}
    const base=[viz.bass,.42*viz.bass+.58*viz.mid,viz.mid,viz.high];
    for(let k=0;k<4;k++)viz.laneLevels[k]=viz.bands?clamp(.53*base[k]+.58*groupLevel[k]):base[k];
    // Optional attacks are short afterimages of actual events, never a clock.
    viz.pulse*=Math.exp(-dt*5.1);viz.midPulse*=Math.exp(-dt*6.7);viz.highPulse*=Math.exp(-dt*8.5);
    for(let i=0;i<4;i++)viz.laneHit[i]*=Math.exp(-dt*6.2);
  }
  // Humanized stroke scheduling varies the *actual* key contact; labels below
  // never consult this curve. Authored pickup, finger roll and release stretch
  // sometimes put a stroke outside the tile window, without scoring the song.
  function pilotMs(cell,slot,lane){
    const wrist=8*Math.sin(cell*1.37+lane*.71);
    const pickup=slot%4===1?34+9*Math.sin(cell*.37):slot%4===3?18:0;
    const curl=Math.pow(Math.max(0,Math.cos(cell*.619+lane*.73+.85)),8);
    const phrase=.5+.5*Math.cos(cell*.503-lane*.2);
    return wrist+pickup+curl*(51+68*phrase*phrase)-5;
  }
  function planRoll(){
    while(.07+phraseId*bar<=flow+s.look+.33){
      const origin=.07+phraseId*bar,pattern=phrases[route[phraseId%route.length]],mirror=(Math.floor(phraseId/3)%2)===1;
      for(let slot=0;slot<16;slot++){
        const cell=pattern[slot],at=origin+sub*(slot+(slot%2===1?.09:0)),chord=cell.length>1?{shown:false}:null;
        for(const [voice,hold] of cell){
          const lane=mirror?3-voice:voice;if(at<occupied[lane]-.018)continue;
          const maxLen=hold?sub*hold*.99:0,baseLen=hold?maxLen*.80:0;
          occupied[lane]=at+maxLen+(hold?.065:.070);
          notes.push({lane,at,end:at+baseLen,baseLen,maxLen,hold:!!hold,double:cell.length>1,
            pilotMs:pilotMs(phraseId*16+slot,slot,lane),lineTime:null,chord,judged:false,
            type:hold?'bass':cell.length>1?'chord':lane===3?'treble':'melody',hit:false,hitTime:-10,
            power:0,realAccent:false,markUntil:-1});
        }
      }phraseId++;
    }
  }
  const laneColors=['#ff765c','#ffb566','#5ff1ec','#b3a2ff'];
  function dust(lane,power,real=false){
    const count=real?3+Math.round(power*6):1;
    for(let i=0;i<count&&motes.length<64;i++){
      const n=++serial,x=((n*47)%73)/72-.5,k=((n*13)%29)/28;
      motes.push({lane,age:0,life:(real?.44:.25)+k*.28,x:x*.42,drift:x*(real?1.25:.51),
        height:(real?.85:.33)+k*.69,opacity:power*(real?.95:.42),tint:laneColors[lane]});
    }
  }
  function press(lane,until,power,real=false){
    const k=keys[lane];k.press=Math.max(k.press,real?.93:.62+.17*power);
    k.shine=Math.max(k.shine,power);k.autoUntil=Math.max(k.autoUntil,until);k.last=time;
    if(real){k.accent=Math.max(k.accent,power);viz.laneHit[lane]=Math.max(viz.laneHit[lane],power);}
    dust(lane,power,real);
  }
  const laneBand=lane=>lane===0?'bass':lane===3?'high':'mid';
  // After a crossing use integrated real time. Before crossing use the actual
  // head-to-line distance at contact divided by the current scrolling speed.
  const deltaAt=(n,slip=0)=>1000*((n.lineTime===null?(flow-n.at)/Math.max(.1,speed):time-n.lineTime)+slip);
  const gradeAt=ms=>{const d=Math.abs(ms);return d<=38?'Perfect':d<=78?'Great':d<=127?'Good':'Miss';};
  function feedback(kind,lane,band,n=null,slip=0,force=0){
    let grade=null,deltaMs=null;
    if(n&&!n.judged){
      n.judged=true;
      if(!n.chord||!n.chord.shown){
        const delta=deltaAt(n,slip);
        grade=gradeAt(delta);deltaMs=Math.round(delta);
        if(n.chord)n.chord.shown=true;
      }
    }
    // Preserve a small non-musical key-face glint on silence. Only the
    // measured values below supply audio energy to flying ribbons and debris.
    const b=viz.bass,m=viz.mid,h=viz.high,bandValue=band==='bass'?b:band==='mid'?m:h;
    const power=clamp((grade==='Miss'?.16:.24)+.40*bandValue+.17*viz.energy+.16*viz.laneHit[lane]+.21*force);
    // A real accent that reinforces a just-graded note lights the *same*
    // effect rather than issuing a second verdict. Independent unscheduled
    // accents and taps get particles only: they are not chart judgements.
    if(!grade){
      for(let i=hitFx.length-1;i>=0;i--){
        const e=hitFx[i];if(e.age>.054)break;
        if(e.lane===lane){
          e.power=Math.max(e.power,power);e.fft[0]=Math.max(e.fft[0],b);e.fft[1]=Math.max(e.fft[1],m);e.fft[2]=Math.max(e.fft[2],h);
          if(!e.grade&&kind==='accent'){e.band=band;e.kind=kind;}return;
        }
      }
    }
    if(hitFx.length===18){
      const loose=hitFx.findIndex(e=>!e.grade);hitFx.splice(loose<0?0:loose,1);
    }
    hitFx.push({id:++feedbackId,lane,grade,kind,age:0,life:grade?.82:.49,power,band,fft:[b,m,h],deltaMs});
  }
  function play(n,power=0,kind='auto',band=laneBand(n.lane),slip=0){
    if(n.hit)return;n.hit=true;n.hitTime=time+slip;n.power=Math.max(n.power,power);
    const real=kind==='accent',strength=kind==='auto'?(n.double?.64:.51):power;
    press(n.lane,n.hold?n.end:flow+.120*speed,strength,real);
    feedback(kind,n.lane,band,n,slip,real?power:0);
  }
  function choose(preferred){
    // Avoid repeatedly stamping the same voice if another suitable one is free.
    let best=preferred[voice++%preferred.length],weight=-Infinity;
    for(const k of preferred){
      const hold=keys[k].autoUntil>flow+.14*speed,
        preference=.60*viz.laneLevels[k]+.54*clamp(time-keys[k].last,0,1)-(hold?.66:0);
      if(preference>weight){best=k;weight=preference;}
    }return best;
  }
  function audiblePress(lane,kind,strength){
    const power=clamp(.45+.55*strength),k=keys[lane],band=kind===0?'bass':kind===1?'mid':'high';
    // A nearby visible note resolves naturally at the seam; a genuine attack
    // in between tiles still strikes the key at once. Never fake a future FFT.
    let near=null,gap=Infinity,next=null,nextGap=Infinity;
    for(const n of notes)if(n.lane===lane){
      const d=n.at-flow;
      if(!n.hit&&d>=0&&d<nextGap){next=n;nextGap=d;}
      if(!n.realAccent&&((!n.hit&&d>=-.127*speed&&d<=.078*speed)||(n.hit&&time-n.hitTime<.056))&&Math.abs(d)<gap){near=n;gap=Math.abs(d);}
    }
    if(near&&!near.hit){
      play(near,power,'accent',band); // retain the immutable target for judgement
    }else{
      press(lane,flow+(.105+.075*strength)*speed,power,true);
      feedback('accent',lane,band,null,0,power);
    }
    if(near){near.power=Math.max(near.power,power);near.realAccent=true;}
    if(next&&next!==near&&nextGap<1.20*speed){next.power=Math.max(next.power,power*.86);next.markUntil=time+.36;}
    k.shine=Math.max(k.shine,power);
    ornaments.push({lane,age:0,kind,power,life:kind===0?.80:kind===1?.67:.54});
    if(ornaments.length>40)ornaments.shift();
  }
  function musicalStrikes(){
    if(onsets[0]){
      const p=onsets[0];audiblePress(0,0,p);viz.pulse=Math.max(viz.pulse,.43+.57*p);
      // A strong low hit plays an octave pair, not a global white flash.
      if(p>.68&&(!viz.bands||viz.laneLevels[1]>.24))audiblePress(1,0,p*.74);
    }
    if(onsets[1]){const p=onsets[1];audiblePress(choose([1,2]),1,p);viz.midPulse=Math.max(viz.midPulse,.37+.63*p);}
    if(onsets[2]){const p=onsets[2];audiblePress(3,2,p);viz.highPulse=Math.max(viz.highPulse,.36+.64*p);}
  }
  function step(dt,m,raw){
    time+=dt;s.m=m;s.reduce=reduced.matches;
    for(let i=hitFx.length-1;i>=0;i--){const e=hitFx[i];e.age+=dt;if(e.age>=e.life)hitFx.splice(i,1);}
    if(time>=nextTrackCheck){
      nextTrackCheck=time+.36;
      const id=window.rhythm?.transport?.()?.trackId??null;
      if(track!==undefined&&track!==id)clearEars();track=id;
    }
    listen(raw,m,dt);
    const target=.94+.82*viz.bass+.48*viz.mid+.27*viz.high+.18*viz.pulse;
    speed=damp(speed,target,target>speed?7:3.5,dt);flow+=dt*speed;
    // Changing look-ahead also breathes the spacing of *already visible*
    // notes. Pitch/loudness never changes the target key or requires a tap.
    s.look=damp(s.look,3.66+.56*viz.high+.37*viz.mid-.20*viz.bass,3.8,dt);planRoll();
    for(const n of notes){
      if(n.hold&&!n.hit){
        const strength=n.lane<2?.68*viz.bass+.32*viz.mid:viz.mid;
        const lengthTarget=n.maxLen*(.66+.34*strength);
        n.end=n.at+damp(n.end-n.at,lengthTarget,11,dt);
      }
      if(n.lineTime===null&&flow>=n.at)n.lineTime=time-(flow-n.at)/speed;
      if(!n.hit&&deltaAt(n)>=n.pilotMs)play(n);
    }
    musicalStrikes();
    for(const k of keys){
      const down=k.manual>0||k.autoUntil>flow;
      k.press=damp(k.press,down?1:0,down?31:15,dt);k.shine*=Math.exp(-dt*5);k.accent*=Math.exp(-dt*5.2);
    }
    for(const p of motes)p.age+=dt;for(const p of ornaments)p.age+=dt;
    notes=notes.filter(n=>!n.hit||(n.hold?flow<n.end+speed*.14:time<n.hitTime+.14));
    motes=motes.filter(p=>p.age<p.life);ornaments=ornaments.filter(p=>p.age<p.life);
    Object.assign(s,{time,flow,speed,notes,motes,ornaments,pulse:viz.pulse});
  }
  function size(){
    const box=stage.getBoundingClientRect(),x=Math.max(1,Math.round(box.width)),y=Math.max(1,Math.round(box.height));
    const d=Math.min(devicePixelRatio||1,1.7,Math.sqrt(1450000/(x*y)));if(w===x&&h===y&&dpr===d)return;
    w=x;h=y;dpr=d;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
    ctx?.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);art.resize(w,h,d);
  }
  function tick(ts){
    raf=0;if(!present||document.hidden)return;
    const dt=prior===null?1/60:clamp((ts-prior)*.001,0,.072);prior=ts;
    // Exactly one active source per rendered frame. Native always reads the car.
    const raw=window.fjordOutput?.sample()??null,m=motion.update(raw,dt,ts*.001);
    step(dt,m,raw);if(ctx)art.paint(ctx,s);raf=requestAnimationFrame(tick);
  }
  function run(){if(raf)cancelAnimationFrame(raf);raf=0;prior=null;if(present&&!document.hidden)raf=requestAnimationFrame(tick);}
  function touchDown(id,lane,stamp){
    if(lane<0||lane>3||fingers.has(id)||fingers.size>=10)return;
    fingers.set(id,lane);keys[lane].manual++;
    const slip=Number.isFinite(stamp)&&prior!==null?clamp((stamp-prior)*.001,0,.04):0;
    let best=null,error=128;
    for(const n of notes)if(!n.hit&&n.lane===lane){const d=Math.abs(deltaAt(n,slip));if(d<error){best=n;error=d;}}
    if(best)play(best,.88,'touch',laneBand(lane),slip);
    else{press(lane,flow+.11*speed,.88,false);feedback('touch',lane,laneBand(lane));}
  }
  function touchUp(id){const l=fingers.get(id);if(l==null)return;fingers.delete(id);keys[l].manual=Math.max(0,keys[l].manual-1);}
  function release(){fingers.clear();for(const k of keys)k.manual=0;}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(body.classList.contains('cinema')){body.classList.remove('cinema');return;}
    const b=canvas.getBoundingClientRect(),lane=art.laneAt(e.clientX-b.left,e.clientY-b.top);if(lane<0)return;
    e.preventDefault();try{canvas.setPointerCapture(e.pointerId);}catch{}
    touchDown(e.pointerId,lane,e.timeStamp);
  });
  const up=e=>touchUp(e.pointerId);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('keydown',e=>{
    if(e.repeat)return;const l=['KeyA','KeyS','KeyD','KeyF'].indexOf(e.code);if(l<0)return;e.preventDefault();touchDown(e.code,l,e.timeStamp);
  });document.addEventListener('keyup',e=>touchUp(e.code));canvas.addEventListener('blur',release);
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{release();if(document.hidden)clearEars();run();});
  window.addEventListener('pagehide',()=>{present=false;release();clearEars();run();});
  window.addEventListener('pageshow',()=>{present=true;run();});
  body.classList.add('piano-flow','chill','pf-dock');
  function dock(){
    const open=body.classList.contains('pf-dock')&&!body.classList.contains('cinema');
    button.setAttribute('aria-expanded',String(open));button.title=open?'Ẩn trình phát nhạc':'Mở trình phát nhạc';
  }
  button.onclick=()=>{const open=button.getAttribute('aria-expanded')==='true';body.classList.remove('cinema');body.classList.toggle('pf-dock',!open);dock();};
  new MutationObserver(dock).observe(body,{attributes:true,attributeFilter:['class']});dock();
  new ResizeObserver(size).observe(stage);window.addEventListener('resize',size);size();planRoll();run();
})();
