// Shared gesture + scoring loop for two lane instruments. It does not own music.
// Prediction, chart matching, discontinuities and judgment windows belong to FjordRhythm.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), cap=(v,a,b)=>Math.max(a,Math.min(b,v));
  const copy=(el,s)=>{if(el.textContent!==s)el.textContent=s};
  const gradeVN={Perfect:'Chính xác',Great:'Rất tốt',Good:'Đạt',Miss:'Lỡ nhịp'};
  window.openLaneInstrument=function(spec){
    const stage=$('laneStage'),canvas=$('laneCanvas'),pen=canvas.getContext('2d');
    const clock=window.FjordRhythm.create({practiceBpm:spec.practiceBpm}),motion=window.FjordMusicMotion.create();
    const damp=matchMedia('(prefers-reduced-motion: reduce)');
    const keys=[...document.querySelectorAll('#laneKeys button')], held=new Uint8Array(4), flashes=new Float32Array(4);
    const fingers=new Map(),known=new Map();let notes=[];
    const fresh=()=>({score:0,combo:0,best:0,hits:0,misses:0});
    // Auto is a performance, not a high-score cheat. Keep four independent sessions.
    const records={manual:{real:fresh(),practice:fresh()},auto:{real:fresh(),practice:fresh()}};
    const autoButton=$('laneAuto'),manualButton=$('laneManual'),roleEl=$('laneRole');
    let automatic=!!autoButton,autoOff=[];
    const record=()=>records[automatic?'auto':'manual'][practice?'practice':'real'];
    let rec=automatic?records.auto.real:records.manual.real;
    let started=false,practice=false,raf=0,last=null,epoch=-1,locked=false,source='waiting',frame=null;
    let planAt=-Infinity,firstPlayable=Infinity,hint='',hintUntil=-Infinity,lead=1300,lastWrong=-Infinity;
    let W=1,H=1,dpr=1;
    const speak=(s,ms=900)=>{hint=s;hintUntil=performance.now()+ms;copy($('laneHint'),s)};
    const most=()=>spec.progress?spec.progress(rec):('Chuỗi '+rec.combo);
    function redrawHud(){
      copy($('laneScore'),String(automatic?rec.hits:rec.score));
      copy($('laneChain'),automatic?'Nhịp đã diễn':most());
      if(roleEl)copy(roleEl,automatic?'Đang tự chơi':'Chơi tay · Điểm riêng');
      autoButton?.setAttribute('aria-pressed',String(automatic));
      manualButton?.setAttribute('aria-pressed',String(!automatic));
      copy($('laneMode'),source==='practice'?'Luyện riêng · '+spec.practiceBpm+' BPM':
        source==='chart'?'Bản nhịp theo bài':locked?'Theo nhịp FFT · '+Math.round(60000/frame.periodMs)+' BPM':
        motion.frame.active?'Đang dò nhịp FFT':'Chờ nhịp từ nhạc');
      $('lanePractice').setAttribute('aria-pressed',String(practice));
      copy($('lanePractice'),practice?'Về nhạc':'Luyện');
    }
    function clearCues(){
      notes=[];known.clear();autoOff=[];fingers.clear();held.fill(0);flashes.fill(0);
      for(const key of keys)delete key.dataset.down;planAt=-Infinity;lastWrong=-Infinity;
    }
    function markMiss(note,reason){
      if(note)note.status='done';if(automatic)return;rec.combo=0;rec.misses++;speak(reason||'Lỡ nhịp',560);
    }
    function pay(note,result,bonus=0){
      if(!result||!result.grade||result.grade==='Miss')return;
      if(automatic){note.status='done';rec.hits++;return}
      note.status='done';rec.combo++;rec.hits++;rec.best=Math.max(rec.best,rec.combo);
      const pts=result.points+bonus;rec.score+=pts;
      speak((note.hold?'Giữ trọn':note.chord?'Hợp âm':gradeVN[result.grade])+' · +'+pts,650);
    }
    const still=now=>started && !document.hidden && locked && frame && frame.epoch===epoch && now-frame.nowMs<=180;
    function pick(lane,now){
      if(!still(now))return;
      let target=null,dist=Infinity;
      for(const n of notes){
        if(n.status!=='open'||!(n.mask&(1<<lane)))continue;
        const d=Math.abs(n.at-now);if(d<dist){dist=d;target=n}
      }
      const j=target&&clock.judge(target.at,now,target.epoch);
      if(!j||!j.grade||j.grade==='Miss'){
        // Early taps are harmless; only the piano penalizes striking the wrong
        // ivory key while an actual playable dark tile is inside its window.
        if(spec.wrongKey&&now-lastWrong>180){
          const other=notes.find(n=>n.status==='open'&&!n.wrongTaken&&!(n.mask&(1<<lane))&&Math.abs(n.at-now)<110);
          const wrong=other&&clock.judge(other.at,now,other.epoch);
          if(wrong?.grade&&wrong.grade!=='Miss'){other.wrongTaken=true;lastWrong=now;markMiss(null,'Nhầm phím')}
        }
        return;
      }
      if(target.chord){
        if(!target.partial||now-target.first>116){target.partial=0;target.first=now;target.worst=j}
        target.partial|=1<<lane;if(j.points<target.worst.points)target.worst=j;
        if((target.partial&target.mask)!==target.mask)return;
      }
      const result=target.chord?target.worst:j;
      if(target.hold){target.status='holding';target.result=result;speak('Giữ…',Math.min(800,target.end-now))}
      else pay(target,result,target.chord?30:0);
    }
    function lower(id,lane,now){
      if(automatic||!Number.isInteger(lane)||lane<0||lane>3||fingers.has(id))return;
      fingers.set(id,lane);held[lane]++;flashes[lane]=1;keys[lane].dataset.down='true';pick(lane,now);
    }
    function lift(id,now,cancel=false){
      const k=fingers.get(id);if(k==null)return;fingers.delete(id);
      held[k]=Math.max(0,held[k]-1);if(held[k])return;delete keys[k].dataset.down;
      for(const n of notes)if(n.status==='holding'&&(n.mask&(1<<k))){
        if(cancel||!still(now)||!clock.judge(n.end,now,n.epoch)?.grade){n.status='discarded';continue}
        const length=n.end-n.at;
        if(now>=n.end-Math.min(115,length*.24)){
          const precise=spec.releaseAccent&&Math.abs(now-n.end)<65;pay(n,n.result,precise?62:40);
        }else markMiss(n,'Nhả hơi sớm');
      }
    }
    function clearInput(){fingers.clear();held.fill(0);keys.forEach(k=>delete k.dataset.down)}
    // Drive the same rendered lane, bridge flare and pressed key as a real
    // finger. Chords press all their lanes together; long notes stay visibly
    // depressed until their actual tail. No timers or synthetic beats.
    function autoKeys(mask,down){
      for(let i=0;i<4;i++)if(mask&(1<<i)){
        if(down){held[i]++;flashes[i]=1;keys[i].dataset.down='true'}
        else{held[i]=Math.max(0,held[i]-1);if(!held[i])delete keys[i].dataset.down}
      }
    }
    function perform(now){
      for(let i=autoOff.length-1;i>=0;i--){
        const item=autoOff[i];if(now<item.end)continue;
        autoKeys(item.mask,false);autoOff.splice(i,1);
      }
      for(const n of notes){
        if(n.epoch!==epoch)continue;
        if(n.status==='holding'){
          if(now<n.end)continue;
          autoKeys(n.mask,false);
          const release=clock.judge(n.end,now,n.epoch);
          if(release?.grade&&release.grade!=='Miss')pay(n,n.result);
          else n.status='discarded';
          continue;
        }
        if(n.status!=='open'||now<n.at)continue;
        const onset=clock.judge(n.at,now,n.epoch);
        if(!onset?.grade||onset.grade==='Miss'){n.status='discarded';continue}
        autoKeys(n.mask,true);
        if(n.hold){n.status='holding';n.result=onset}
        else{pay(n,onset);autoOff.push({mask:n.mask,end:now+cap(frame.periodMs*.21,76,135)})}
      }
    }
    function schedule(now){
      if(now-planAt<60)return;planAt=now;
      const upcoming=clock.upcoming(10,0);
      for(const t of upcoming){
        if(t.epoch!==epoch||t.index<0||t.timeMs>now+lead+220)continue;
        const knownNote=known.get(t.id);
        if(knownNote){
          // Adjust a distant cue with the live estimator, never jump one under a finger.
          if(knownNote.status==='open'&&knownNote.at-now>380){
            const off=cap((t.timeMs-knownNote.at)*.32,-10,10);knownNote.at+=off;knownNote.end+=off;
          }
          continue;
        }
        if(t.timeMs<firstPlayable || t.timeMs-now<Math.min(300,frame.periodMs*.65)){
          known.set(t.id,{index:t.index,status:'discarded'});continue;
        }
        const rule=spec.pattern(t.index,t.accent),n={id:t.id,index:t.index,epoch,at:t.timeMs,mask:rule.mask,
          chord:!!(rule.mask&(rule.mask-1)),hold:!!rule.beats,end:t.timeMs+(rule.beats||0)*frame.periodMs,
          status:'open',partial:0};
        known.set(t.id,n);notes.push(n);
      }
      for(const [id,n] of known)if(n.index<frame.beatIndex-12)known.delete(id);
    }
    function advance(now,dt){
      const raw=window.fjordOutput?.sample();
      const envelope=motion.update(raw,dt,now/1000);
      const f=clock.update(raw,envelope,now),ready=!!f.locked&&f.source!=='waiting';
      if(f.epoch!==epoch||ready!==locked||f.source!==source){
        clearCues();epoch=f.epoch;locked=ready;source=f.source;firstPlayable=now+cap((f.periodMs||550)*.94,390,740);
        hintUntil=0;hint='';
      }
      frame=f;
      if(ready){
        lead=cap(f.periodMs*3.05,900,1810);schedule(now);
        if(automatic)perform(now);
        else for(const n of notes){
          if(n.status==='holding'&&now>=n.end+(spec.releaseAccent?100:0)){
            if(held.some((v,i)=>v&&(n.mask&(1<<i))))pay(n,n.result,40);
            else n.status='discarded';
          }else if(n.status==='open'&&now>n.at+155){
            const j=clock.judge(n.at,now,n.epoch);if(j?.grade==='Miss')markMiss(n);else n.status='discarded';
          }
        }
        notes=notes.filter(n=>n.status==='open'||n.status==='holding');
        if(notes.length>28)notes.splice(0,notes.length-28);
      }
      for(let i=0;i<4;i++)flashes[i]=Math.max(0,flashes[i]-dt*4.8);
      if(now>hintUntil){
        const msg=ready?(automatic?(spec.autoHint||'Đang tự trình diễn. Chọn Chơi tay để tự đánh.'):spec.hint):(envelope.active?'Chờ vài phách trống đều…':'Mở nhạc có FFT, hoặc chọn Luyện để chơi ngay.');
        if(msg!==hint){hint=msg;copy($('laneHint'),msg)}
      }
      redrawHud();
      if(pen)spec.paint(pen,{W,H,now,dt,notes,lead,m:envelope,frame:f,held,flashes,rec,automatic,reduce:damp.matches});
    }
    function resize(){
      if(!started)return;const b=stage.getBoundingClientRect();
      const w=Math.max(1,Math.round(b.width)),h=Math.max(1,Math.round(b.height));
      const scale=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1100000/(w*h)));
      if(w===W&&h===H&&scale===dpr)return;W=w;H=h;dpr=scale;
      canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));
      if(pen){pen.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);spec.refit?.(W,H,dpr)}
    }
    function tick(now){
      raf=0;if(!started||document.hidden)return;
      const dt=last===null?1/60:cap((now-last)/1000,0,.1);last=now;
      advance(now,dt);raf=requestAnimationFrame(tick);
    }
    function restart(){
      if(raf)cancelAnimationFrame(raf);raf=0;last=null;locked=false;epoch=-1;clock.reset();clearCues();
      if(started&&!document.hidden)raf=requestAnimationFrame(tick);
    }
    function control(value){
      if(automatic===value)return;
      automatic=value;clearCues();rec=record();
      // Keep the rhythm clock running, but never inherit a held key, missed
      // target, or already-due preview from the outgoing performer.
      firstPlayable=performance.now()+cap((frame?.periodMs||540)*.94,390,740);hint='';hintUntil=0;redrawHud();
    }
    if(autoButton)autoButton.onclick=()=>control(true);
    if(manualButton)manualButton.onclick=()=>control(false);
    function setPractice(value){
      practice=value;clearCues();rec=record();clock.setPractice(value);
      epoch=-1;locked=false;hintUntil=0;redrawHud();
    }
    window.startChillMode=()=>{
      if(started)return;started=true;document.body.classList.add('chill','lanePlaying');
      $('welcomeOverlay').hidden=true;stage.hidden=$('laneHud').hidden=$('laneTools').hidden=$('deck').hidden=false;
      resize();redrawHud();restart();
    };
    $('laneTrain').onclick=()=>{setPractice(true);window.startChillMode()};
    $('lanePractice').onclick=()=>setPractice(!practice);
    function deckState(){
      $('laneMusic').setAttribute('aria-expanded',String(document.body.classList.contains('laneMusic')&&!document.body.classList.contains('cinema')));
    }
    $('laneMusic').onclick=()=>{const open=$('laneMusic').getAttribute('aria-expanded')==='true';
      document.body.classList.remove('cinema');document.body.classList.toggle('laneMusic',!open);deckState();resize()};
    $('hide')?.addEventListener('click',deckState);
    const laneAt=e=>{
      const b=stage.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
      return spec.laneAt(x,y,W,H);
    };
    stage.addEventListener('pointerdown',e=>{
      if(!started||automatic||e.button!==0)return;const btn=e.target.closest?.('[data-lane]');
      const k=btn?Number(btn.dataset.lane):laneAt(e);if(k<0)return;
      e.preventDefault();try{stage.setPointerCapture(e.pointerId)}catch{}lower(e.pointerId,k,performance.now());
    });
    stage.addEventListener('pointermove',e=>{
      if(!spec.sweep||!fingers.has(e.pointerId))return;const k=laneAt(e);
      if(k>=0&&k!==fingers.get(e.pointerId)){const now=performance.now();lift(e.pointerId,now);lower(e.pointerId,k,now)}
    });
    const release=e=>lift(e.pointerId,performance.now(),e.type!=='pointerup');
    stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
    keys.forEach((key,i)=>key.addEventListener('click',e=>{if(e.detail===0){const id='assist'+i,now=performance.now();lower(id,i,now);lift(id,now)}}));
    const physical=e=>{
      let i=['KeyA','KeyS','KeyD','KeyF'].indexOf(e.code);
      if(i<0 && /^Digit[1-4]$/.test(e.code))i=Number(e.code.slice(-1))-1;
      if(i<0 && (e.code==='Space'||e.code==='Enter')&&e.target?.dataset?.lane!=null)i=Number(e.target.dataset.lane);
      return i;
    };
    document.addEventListener('keydown',e=>{
      if(e.code==='Escape')deckState();
      if(!started||automatic||e.repeat||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea'))return;
      const k=physical(e);if(k<0)return;e.preventDefault();lower('key'+e.code,k,performance.now());
    });
    document.addEventListener('keyup',e=>lift('key'+e.code,performance.now()));
    window.addEventListener('blur',()=>{if(automatic)return;clearInput();for(const n of notes)if(n.status==='holding')n.status='discarded'});
    document.addEventListener('visibilitychange',restart);window.addEventListener('pageshow',e=>{if(e.persisted)restart()});
    window.addEventListener('resize',resize);new ResizeObserver(resize).observe(stage);
    return {setChart(value){return clock.setChart(value)}};
  };
})();
