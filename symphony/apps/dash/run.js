// Vượt Nhịp — an origami sail crossing the roller bed of a wind-powered printshop.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage=$('dashStage'), canvas=$('dashCanvas'), g=canvas.getContext('2d');
  const fx=window.FjordMusicMotion.create(), clock=window.FjordRhythm.create({practiceBpm:108});
  const tau=Math.PI*2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const cues=new Map(), pieces=[];
  const tallies={music:{points:0,combo:0},practice:{points:0,combo:0}};
  const autoCrossings={music:0,practice:0}; // exhibition only, never a player's score or combo
  const grades={Perfect:'Chuẩn',Great:'Rất sát',Good:'Đạt'};
  const motifs=['J..S.JS.','J.S.J..S','JS..S.J.','S.J..S.J'];
  let auto=true, modalUp=false, started=false, practice=false, active=false, epoch=null, epochSource='', earliest=Infinity;
  let grid=null, previous=0, raf=0, notice='', noticeUntil=0, actor={kind:'',start:-Infinity,span:400};
  let w=1,h=1,ground=1,unit=1,xSail=1,xGate=1,stride=1,drift=0,paper=null;
  function show(id,text){const n=$(id);if(n.textContent!==text)n.textContent=text}
  const tally=()=>practice?tallies.practice:tallies.music;
  function geometry(){
    const width=Math.round(stage.clientWidth),height=Math.round(stage.clientHeight);if(!width||!height)return;
    const dpr=Math.min(1.6,window.devicePixelRatio||1);
    if(width===w&&height===h&&canvas.width===Math.round(width*dpr))return;
    w=width;h=height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ground=h*.71;unit=clamp(Math.min(w*.059,h*.147),13,52);
    xSail=Math.max(unit*2,w*.205);xGate=xSail+unit*1.20;stride=Math.max(unit*3.7,clamp((w-xGate)/4.25,25,200));
    paper=makePaper();
  }
  function polygon(c,pts,color) {
    c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();
  }
  function makePaper(){
    // One raster per resize. Deterministic grain and hand-cut ridges stay still rather than sparkling.
    const p=document.createElement('canvas');p.width=Math.ceil(w);p.height=Math.ceil(h);const c=p.getContext('2d');
    const b=c.createLinearGradient(0,0,0,h);b.addColorStop(0,'#173e4a');b.addColorStop(.58,'#6d9390');b.addColorStop(1,'#bfbd8f');
    c.fillStyle=b;c.fillRect(0,0,w,h);
    const R=Math.min(w,h)*.16,sx=w*.76,sy=h*.25;
    c.fillStyle='#edc58b';c.beginPath();c.arc(sx,sy,R,0,tau);c.fill();
    c.strokeStyle='#f6d7a6';c.lineWidth=1;c.globalAlpha=.56;c.beginPath();c.arc(sx,sy,R*1.12,0,tau);c.stroke();c.globalAlpha=1;
    for(let layer=0;layer<3;layer++){
      const colors=['#739693','#4e7977','#365d62'];c.fillStyle=colors[layer];c.beginPath();c.moveTo(0,h);
      for(let j=0;j<=28;j++){
        const u=j/28,band=Math.sin(j*.83+layer*3)*.043+Math.sin(j*1.94+layer*.6)*.027+Math.cos(j*.28-layer)*.055;
        c.lineTo(u*w,h*(.40+.088*layer+band));
      }
      c.lineTo(w,h);c.closePath();c.fill();
    }
    c.fillStyle='#c5d8ae';c.globalAlpha=.16;
    let seed=11731;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    for(let j=0;j<Math.min(1250,w*h/250);j++)c.fillRect(rnd()*w,rnd()*h,1+rnd()*1.2,1);
    return p;
  }
  function selectType(index,period){
    if(index<0||period<370&&index%2!==0)return null;
    const bar=(Math.floor(index/8)%motifs.length+motifs.length)%motifs.length;
    const symbol=motifs[bar][index%8];
    return symbol==='J'?'jump':symbol==='S'?'slide':null;
  }
  function clearCues(){cues.clear();pieces.length=0;actor.kind='';notice='';noticeUntil=0;}
  function say(text,until){notice=text;noticeUntil=until}
  function sourceLabel(s){return s==='practice'?'Tập riêng · 108 BPM':s==='chart'?'Bản nhịp của bài':s==='live'?'Theo nhạc · nhịp ước lượng':'Đang nghe nhịp'}
  function syncGrid(state,now){
    const locked=state.locked && state.source!=='waiting';
    if(state.epoch!==epoch||state.source!==epochSource||active!==locked){
      clearCues();earliest=locked?now+clamp(state.periodMs*1.6,650,1350):Infinity;
      epoch=state.epoch;epochSource=state.source;active=locked;
    }
    if(!locked)return;
    // Refresh predictions while distant. Freeze the final 230 ms so the timing
    // target at the white line is the one the player actually saw approach.
    for(const beat of clock.upcoming(8)){
      const seen=cues.get(beat.id);
      if(seen){
        if(!seen.done&&seen.timeMs-now>230)seen.timeMs=beat.timeMs;
        continue;
      }
      const kind=selectType(beat.index,state.periodMs);
      if(kind && beat.epoch===epoch && beat.timeMs>=earliest && beat.timeMs-now>220){
        cues.set(beat.id,{kind,timeMs:beat.timeMs,epoch:beat.epoch,index:beat.index,accent:beat.accent,done:'',feedbackAt:0});
      }
    }
    for(const [id,c] of cues){
      if(auto&&!c.done&&c.epoch===epoch){
        const offset=now-c.timeMs, beat=state.periodMs;
        // The painted gate is just ahead of the bow. Get into the pose as
        // the obstacle arrives, then keep the sail folded until its stern clears.
        if(offset>=-Math.min(115,beat*.13) && offset<=145){
          if(!c.armed){
            const msPerUnit=unit*beat/stride, slide=c.kind==='slide';
            c.armed=true;
            actor={kind:c.kind,pilot:true,start:c.timeMs-Math.min(115,beat*.13),
              crest:c.timeMs+msPerUnit*(slide?.04:.50),
              hold:c.timeMs+msPerUnit*(slide?2.60:1.65),
              end:c.timeMs+msPerUnit*2.68+beat*.10};
          }
          if(offset>=0){
            // Never submit a synthetic perfect tap to judge(): this is a
            // separate count of actual scheduled crossings, not a manual grade.
            c.done='auto';c.feedbackAt=now;autoCrossings[practice?'practice':'music']++;
            burst(c);say(c.kind==='jump'?'Tự nhảy qua nếp gấp':'Tự trượt dưới cổng',now+460);
          }
        }else if(offset>145)c.done='passed'; // suspended/late frame: no catch-up or penalty
      }
      if(!auto&&!c.done&&now-c.timeMs>148){
        const verdict=clock.judge(c.timeMs,now,c.epoch);
        if(verdict.grade==='Miss')resolve(c,'miss',0,now,'Trượt nhịp');
      }
      if(now-c.timeMs>Math.max(1100,state.periodMs*2.2))cues.delete(id);
    }
  }
  function nextCue(now){let best=null;
    for(const c of cues.values())if(!c.done&&c.timeMs>=now-145&&(!best||c.timeMs<best.timeMs))best=c;
    return best;
  }
  function burst(c){
    for(let i=0;i<8&&pieces.length<42;i++)pieces.push({x:xGate,y:ground-unit*.42,dx:(.24+Math.cos(i*2.41))*(unit*1.65),dy:-(.3+(i*7%8)*.16)*unit*2,age:0,t:i*.82,col:c.kind==='jump'?'#ffd5a4':'#b6efce'});
  }
  function resolve(c,kind,points,now,label){
    if(!active||c.done||c.epoch!==epoch)return;
    c.done=kind;c.feedbackAt=now;
    const t=tally();
    if(kind==='hit'){
      t.combo++;t.points+=points+Math.min(30,(t.combo-1)*2);
      burst(c);
    }else t.combo=0;
    say(label,now+650);
  }
  function eventTime(e){
    const now=performance.now(),t=e&&e.timeStamp;return Number.isFinite(t)&&Math.abs(now-t)<180?t:now;
  }
  function revealControls(){
    if(!document.body.classList.contains('cinema'))return false;
    document.body.classList.remove('cinema');
    $('dashMusic').setAttribute('aria-expanded',String(!$('deck').hidden));
    return true;
  }
  function action(kind,t=performance.now()){
    if(auto||!started||document.hidden||document.querySelector('dialog[open]'))return;
    const per=grid?.periodMs||550;
    actor={kind,start:t,span:clamp(per*(kind==='jump'?.86:.73),245,540)};
    if(!active||!grid || t-grid.nowMs>200 || !['live','chart','practice'].includes(grid.source))return;
    let chosen=null;
    for(const c of cues.values())if(!c.done&&c.epoch===epoch&&Math.abs(c.timeMs-t)<=145&&
       (!chosen||Math.abs(c.timeMs-t)<Math.abs(chosen.timeMs-t)))chosen=c;
    if(!chosen)return;
    const v=clock.judge(chosen.timeMs,t,chosen.epoch);
    if(!v.grade||v.grade==='Miss')return;
    if(chosen.kind!==kind){resolve(chosen,'wrong',0,t,chosen.kind==='jump'?'Bậc vàng · cần nhảy':'Cổng xanh · cần trượt');return;}
    const ms=Math.round(v.deltaMs);
    resolve(chosen,'hit',v.points,t,grades[v.grade]+(Math.abs(ms)<10?' · đúng phách':' · '+Math.abs(ms)+' ms '+(ms<0?'sớm':'muộn')));
  }
  function line(x,y,X,Y,color,width){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  function rotor(now,f){
    const R=unit*.9,x=w*.82,y=h*.43;
    line(x,y,x+R*.08,y+R*1.4,'#385d62',R*.11);
    g.save();g.translate(x,y);g.rotate(drift/Math.max(1,stride)*.30);
    for(let i=0;i<3;i++){
      g.rotate(tau/3);polygon(g,[0,0,R*.74,-R*.40,R,-R*.32,R*.24,0], '#81a599');
      if(f.mid>.13)line(R*.18,-R*.06,R*.8,-R*.30,'rgba(194,229,192,'+f.mid*.55+')',1);
    }
    g.restore();
  }
  function scenery(now,f){
    if(paper)g.drawImage(paper,0,0,w,h);
    const t=now/1000;
    // Measured timbre lights narrow paper fibres, not the entire windshield.
    const rows=f.detail?10:3;
    g.save();g.lineCap='round';
    for(let i=0;i<rows;i++){
      const s=f.detail?f.detail.bands:null,j=i*4;
      const a=s?Math.max(s[j],s[j+1],s[j+2],s[j+3]):i===0?f.bass:i===1?f.mid:f.high;
      if(a<.025)continue;
      const n=s?i:[1,5,8][i],x=w*(.04+(n*.371%1)*.81),y=h*(.10+(.26*n%1)*.38),L=w*(.05+.17*a);
      g.strokeStyle=n<3?'#eed6a2':n<7?'#bfdec0':'#dbf2dc';g.globalAlpha=.16+.47*a;
      g.lineWidth=1+1.65*a;g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+L*.48,y-unit*.27*Math.sin(t*.45+n)*f.mid,x+L,y-unit*(.05+.25*f.mid));g.stroke();
    }g.restore();
    rotor(now,f);
    const bed=g.createLinearGradient(0,ground,0,h);bed.addColorStop(0,'#37635f');bed.addColorStop(.35,'#23494c');bed.addColorStop(1,'#142f37');
    g.fillStyle=bed;g.fillRect(0,ground,w,h-ground);
    line(0,ground,w,ground,'#cae0c1',Math.max(2,unit*.055));
    const shift=drift%stride;
    for(let i=-1;i<=Math.ceil(w/stride)+1;i++){
      const x=i*stride-shift;
      line(x,ground+3,x-unit*.35,ground+unit*.4,'#76958a',1.5);
    }
    for(let j=1;j<=3;j++){
      g.strokeStyle='rgba(141,185,162,'+(.22-j*.035)+')';g.lineWidth=1;g.beginPath();
      const base=ground+(h-ground)*j/4;
      for(let i=0;i<=20;i++){
        const x=w*i/20,y=base+Math.sin(x/w*8+drift/Math.max(1,stride)*.32+j)*unit*(.05+f.mid*.13);
        if(!i)g.moveTo(x,y);else g.lineTo(x,y);
      }g.stroke();
    }
  }
  function guide(now,f){
    const col=active?'#f1f0d5':'#a0b2a4';
    g.save();g.globalAlpha=active?.65:.35;g.setLineDash([4,7]);
    line(xGate,ground-unit*2.15,xGate,ground+unit*.53,col,1.5);g.setLineDash([]);
    g.globalAlpha=1;
    polygon(g,[xGate,ground+unit*.2,xGate-4,ground+4,xGate+4,ground+4],col);
    // Only practice's explicitly selected drill shows a clock without music.
    const beat=practice&&grid?.locked?Math.max(0,1-grid.phase*6):f.pulse;
    g.globalAlpha=.3+.62*beat;line(xGate-unit*.22,ground+1,xGate+unit*.22,ground+1,col,2+3*beat);g.restore();
  }
  function obstruction(c,x,now){
    if(x< -unit*2||x>w+unit*2)return;
    const u=unit,success=c.done==='hit'||c.done==='auto',progress=c.done?clamp((now-c.feedbackAt)/380,0,1):0;
    g.save();g.translate(x,ground);
    if(success)g.globalAlpha=1-.64*progress;else if(c.done)g.globalAlpha=.45;
    if(c.kind==='jump'){
      const peak=u*(c.accent?1.06:.88),fold=success?progress*u*.34:0;
      polygon(g,[-u*.36,0,0,-peak+fold,u*.48,0],c.done&&!success?'#ad8e70':'#eaa46c');
      polygon(g,[0,-peak+fold,u*.13,-u*.05,u*.48,0],c.done&&!success?'#896e60':'#ab6851');
      line(-u*.34,-1,0,-peak+fold,'#ffe4b5',2);
      line(-u*.23,-u*.17,-u*.07,-u*.40,'#ffdfa6',1.2);
    }else{
      const endY=-u*.52-(success?progress*u*.38:0);
      // The overhead folded canopy has a real passage beneath it (dash is not a square sprite).
      line(u*.58,-u*2.13,u*.58,-u*.67,'#487470',2);
      polygon(g,[-u*.45,-u*1.4,u*.60,-u*1.82,u*.60,-u*.96,-u*.45,endY],'#8dcab2');
      polygon(g,[-u*.45,endY,-u*.23,endY+u*.08,u*.60,-u*.86,u*.60,-u*.96],'#406c67');
      line(-u*.40,endY-u*.13,u*.50,-u*1.11,'#d3f2d1',2);
    }g.restore();
  }
  function sail(now,f){
    const u=unit;let phase=1,arc=0;
    if(actor.kind&&actor.pilot){
      phase=clamp((now-actor.start)/Math.max(1,actor.end-actor.start),0,1);
      if(now<actor.crest)arc=Math.sin(clamp((now-actor.start)/(actor.crest-actor.start),0,1)*Math.PI*.5);
      else if(now<=actor.hold)arc=1;
      else arc=Math.cos(clamp((now-actor.hold)/(actor.end-actor.hold),0,1)*Math.PI*.5);
    }else if(actor.kind){
      phase=clamp((now-actor.start)/actor.span,0,1);arc=Math.sin(phase*Math.PI);
    }
    const jump=actor.kind==='jump'?arc*(1.45+f.bass*.25):0,slide=actor.kind==='slide'?Math.min(1,arc*2):0;
    const y=ground-u*(.12+jump),angle=(actor.kind==='jump'?-.18*Math.cos(phase*Math.PI)*arc:0)-f.mid*.04;
    g.fillStyle='rgba(6,36,38,'+(.30-jump*.10)+')';g.beginPath();g.ellipse(xSail,ground+u*.085,u*(.86+jump*.17),u*.12,0,0,tau);g.fill();
    g.save();g.translate(xSail,y);g.rotate(angle);
    for(let i=0;i<3;i++){
      const b=(.32+.16*i+f.high*.60)*u,lineY=-(.07+i*.13)*u;
      line(-u*.95-b,lineY,-u*.80,lineY-u*.07,'rgba(241,224,177,'+(.33+f.high*.37)+')',1.3);
    }
    const tall=u*(1-.70*slide),tip=-tall*(.91+f.mid*.13);
    polygon(g,[-u*.86,-u*.11,u*.10,tip,u*.70,-u*.11,-u*.20,-tall*.4],'#ffddad');
    polygon(g,[-u*.86,-u*.11,u*.10,tip,-u*.2,-tall*.4],'#ef9e66');
    polygon(g,[-u*.20,-tall*.4,u*.10,tip,u*.03,-tall*.37,u*.70,-u*.11],'#b8614e');
    polygon(g,[-u*.70,-u*.03,-u*.02,-u*.19,u*.87,-u*.13,u*.29,u*.07,-u*.40,u*.10],'#a9e4c8');
    line(-u*.37,u*.07,u*.70,-u*.11,'#d2f1d8',1.2+f.high*1.8);
    g.restore();
  }
  function draw(state,now,dt,f){
    drift+=dt*(active?stride*1000/state.periodMs:stride*.67);
    scenery(now,f);guide(now,f);
    const per=state.periodMs||550;
    for(const c of cues.values())obstruction(c,xGate+(c.timeMs-now)*stride/per,now);
    sail(now,f);
    for(let i=pieces.length-1;i>=0;i--){
      const p=pieces[i];p.age+=dt;if(p.age>.46){pieces.splice(i,1);continue;}
      p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*unit*5;p.t+=dt*3;
      g.save();g.globalAlpha=1-p.age/.46;g.translate(p.x,p.y);g.rotate(p.t);g.fillStyle=p.col;g.fillRect(-3,-1,6,2);g.restore();
    }
  }
  function paintHud(state,now){
    const t=tally(),next=nextCue(now);
    show('dashSource',sourceLabel(state.source));
    show('dashScore',String(auto?autoCrossings[practice?'practice':'music']:t.points));
    show('dashCombo',auto?'CỔNG TỰ VƯỢT':t.combo>1?'CHUỖI ×'+t.combo:'ĐIỂM CHƠI TAY');
    show('dashHint',modalUp?'Đang mở bảng nhạc · tạm nghỉ':notice&&now<noticeUntil?notice:!active?'Mở nhạc có nhịp rõ, hoặc chọn Tập riêng.':next?
      (auto?(next.kind==='jump'?'Buồm chuẩn bị nhảy':'Buồm chuẩn bị hạ thấp'):(next.kind==='jump'?'Bậc vàng → nhảy ở vạch trắng':'Khung xanh → trượt ở vạch trắng')):'Đón nếp gấp tiếp theo');
  }
  function frame(now){
    raf=0;if(!started||document.hidden)return;
    const dt=previous?clamp((now-previous)/1000,0,.07):0;previous=now;
    const raw=window.fjordOutput?.sample()??null; // one read; beat is consumable
    const motion=fx.update(raw,dt,now/1000);grid=clock.update(raw,motion,now);
    // Transport controls remain usable alongside the race. A modal sheet,
    // however, covers the course: neither a person nor the pilot scores behind it.
    const covered=!!document.querySelector('dialog[open]');
    if(covered){
      if(!modalUp){clearCues();active=false;epoch=null;}
    }else syncGrid(grid,now);
    modalUp=covered;draw(grid,now,dt,motion);paintHud(grid,now);raf=requestAnimationFrame(frame);
  }
  function resume(){if(started&&!document.hidden&&!raf){geometry();previous=0;raf=requestAnimationFrame(frame)}}
  function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;previous=0;active=false;clearCues();clock.reset();epoch=null;}
  window.startChillMode=()=>{
    if(started)return;started=true;document.body.classList.add('chill');
    $('welcomeOverlay').hidden=true;$('dashRun').hidden=false;$('dashMusic').hidden=false;resume();
  };
  function setPilot(enabled){
    if(auto===enabled)return;
    auto=enabled;clearCues();active=false;epoch=null;contact=null;
    $('dashRun').dataset.pilot=auto?'auto':'hand';
    $('dashHands').hidden=auto;
    $('dashAuto').setAttribute('aria-pressed',String(auto));
    $('dashManual').setAttribute('aria-pressed',String(!auto));
    // Keep the audio, learned tempo and both ledgers. The new pilot gets fresh cues.
  }
  $('dashAuto').onclick=()=>setPilot(true);
  $('dashManual').onclick=()=>setPilot(false);
  $('dashPractice').onclick=()=>{
    practice=!practice;clock.setPractice(practice);active=false;clearCues();epoch=null;
    $('dashPractice').setAttribute('aria-pressed',String(practice));show('dashPractice',practice?'Theo bài nhạc':'Tập riêng');
  };
  $('dashMusic').onclick=()=>{
    const deck=$('deck');document.body.classList.remove('cinema');deck.hidden=!deck.hidden;
    $('dashMusic').setAttribute('aria-expanded',String(!deck.hidden));
  };
  for(const [id,act] of [['dashJump','jump'],['dashSlide','slide']]){
    const button=$(id);
    button.onpointerdown=e=>{if(e.button===0)action(act,eventTime(e));};
    button.addEventListener('click',e=>{if(e.detail===0)action(act,eventTime(e));});
  }
  let contact=null;
  canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0||revealControls())return;contact={id:e.pointerId,y:e.clientY,at:eventTime(e),used:false};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(contact?.id===e.pointerId&&!contact.used&&e.clientY-contact.y>24){contact.used=true;action('slide',eventTime(e));}};
  canvas.onpointerup=e=>{if(contact?.id!==e.pointerId)return;if(!contact.used&&eventTime(e)-contact.at<240)action('jump',contact.at);contact=null;};
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{contact=null;};
  document.addEventListener('keydown',e=>{
    if(!started||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('input,button,a,select,textarea,dialog')||document.querySelector('dialog[open]'))return;
    const k=e.code==='Space'||e.code==='ArrowUp'?'jump':e.code==='ArrowDown'?'slide':null;
    if(k){e.preventDefault();action(k,eventTime(e));}
  });
  new ResizeObserver(geometry).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});
  addEventListener('pagehide',suspend);addEventListener('pageshow',resume);
})();
