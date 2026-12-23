// A four-beat call and an identical four-beat answer. Score and cue use the same
// shared clock. Frequency bands colour the stage; they do not identify instruments.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), motion=FjordMusicMotion.create(), clock=FjordRhythm.create({practiceBpm:92});
  const pads=[...document.querySelectorAll('.drPad')], strip=$('drPhrase'),canvas=$('drCrest'),ctx=canvas.getContext('2d');
  const muteMotion=window.matchMedia('(prefers-reduced-motion: reduce)'), native=!!window.beatFeel?.nativeMusic;
  const instrument=['Tùng','Cắc','Tách'],sign=['●','◎','〃'],key='fjord.echo-drums.v1.',N=5;
  // Each digit is one half beat: 1=skin, 2=rim, 3=claves, .=rest. These calls
  // are composed for the game, not transcriptions of or isolated drums in the song.
  const patterns=[
    ['Trống mở đình','1...2.1.'],['Hai bờ','1.2...3.'],['Nối nhịp','1.2.3.2.'],
    ['Gọi qua sông','1..23.1.'],['Chân cầu','2.1.3..2'],['Dập đôi','11..2.3.'],
    ['Bước qua ngưỡng','1..32.1.'],['Đôi phách tre','3.23..1.'],['Tiếng dội','1.21.3.2'],
    ['Nước lên','1..23.23'],['Trẩy hội','12.31.2.'],['Dấu chân chim','3.21.23.']
  ];
  const rslots=Array.from({length:8},(_,i)=>{const el=document.createElement('span');el.className='drSlot';el.dataset.count=i%2?'+':String(1+i/2);strip.append(el);return el});
  const text=(el,s)=>{if(el.textContent!==s)el.textContent=s};
  let started=false,auto=true,practice=false,done=false,deckOpen=false,raf=0,last=0,nextPaint=0,frame,playingEpoch=-1;
  let phrase=null,round=0,total=0,delayUntil=0,lastStrike=-Infinity,lastTap=-Infinity,played=[],memo='';
  const strikes=new Float32Array(3),levels=new Int16Array(6).fill(-1),spectrum=muteMotion.matches?.36:1;
  let activeSlot=-1,sourceLabel='',nextSync=0,cw=1,ch=1,scale=1,cueAudio=null,cueOn=false;
  const books={auto:null,hand:null};
  const best=()=>{try{return Math.max(0,Number(localStorage.getItem(key+(practice?'practice':'music')))||0)}catch{return 0}};
  function saveBest(){if(!auto&&total>best())try{localStorage.setItem(key+(practice?'practice':'music'),String(total))}catch{}}
  function labelSource(s){if(s!==sourceLabel){sourceLabel=s;text($('drSource'),s)}}
  function tell(s){if(s!==memo){memo=s;text($('drHint'),s)}}
  function scores(){text($('drUnit'),auto?'tiếng đáp':'điểm');text($('drPoints'),String(total+(phrase?(auto?phrase.hits:phrase.points):0)));text($('drRound'),`${Math.min(round+1,N)}/${N}`)}
  function clearSlots(){activeSlot=-1;for(const el of rslots){el.className='drSlot';el.dataset.note='';el.textContent='·';el.removeAttribute('aria-label')}}
  function setSlot(n){if(n===activeSlot)return;if(activeSlot>=0)rslots[activeSlot].classList.remove('active');if(n>=0)rslots[n].classList.add('active');activeSlot=n}
  function discard(){phrase=null;playingEpoch=-1;nextSync=0;clearSlots();scores()}
  function setup(p){practice=p;clock.setPractice(p);clock.reset();books.auto=books.hand=null;round=total=0;done=false;delayUntil=0;lastStrike=-Infinity;lastTap=-Infinity;played=[];discard();
    $('drAgain').hidden=true;$('drCue').hidden=native||!practice;if(!practice)cueOn=false;
    $('drCue').setAttribute('aria-pressed',String(cueOn));text($('drCue'),cueOn?'Âm gõ: bật':'Âm gõ: tắt');
    text($('drMode'),p?'Chơi theo nhạc':'Luyện không nhạc');labelSource(p?'Luyện · nhịp riêng 92 BPM':'Nhạc · đang bắt phách');
    text($('drTitle'),'Sửa soạn');text($('drPhase'),'CHỜ VÀO CÂU');text($('drCount'),'');tell(p?(auto?'Dàn trống tự đối đáp theo phách luyện.':'Nhìn ba mặt gõ. Đến lượt đáp, chạm đúng mặt đang đến nhịp.'):'Chọn một bài có nhịp rõ trong Nhạc, hoặc chọn Luyện không nhạc.');}
  function pilot(want){
    if(want===auto)return;
    // Stash only completed phrases. Switching hands replays the call from the
    // next true grid cue, never handing over a half-finished machine score.
    if(started)books[auto?'auto':'hand']={round,total,done,played:played.slice()};
    auto=want;$('drAuto').setAttribute('aria-pressed',String(auto));$('drHand').setAttribute('aria-pressed',String(!auto));
    if(!started)return;
    const book=books[auto?'auto':'hand'];round=book?.round??0;total=book?.total??0;done=book?.done??false;played=book?.played.slice()||[];
    discard();delayUntil=0;strikes.fill(0);lastStrike=lastTap=-Infinity;
    $('drAgain').hidden=!done||auto;
    if(done&&!auto){text($('drTitle'),'Hạ màn');text($('drPhase'),'KẾT VỞ');text($('drCount'),'5 / 5 câu');tell('Vở chơi tay: '+total+' điểm · kỷ lục '+best()+'.')}
    else{text($('drPhase'),'CHỜ VÀO CÂU');text($('drCount'),'');tell(auto?'Dàn đối sẽ gõ đáp.':'Bạn gõ đáp sau bốn phách gọi.')}
  }
  $('drAuto').onclick=()=>pilot(true);$('drHand').onclick=()=>pilot(false);
  function voice(i,level=1){
    // Optional, finite practice cues only. The native car page never opens an
    // AudioContext, requests audio focus, starts another player or uses a mic.
    if(native||!practice||!cueOn||!cueAudio||cueAudio.state!=='running')return;
    const t=cueAudio.currentTime,osc=cueAudio.createOscillator(),env=cueAudio.createGain();
    const dur=[.17,.075,.105][i],a=[146,610,1235][i],b=[66,320,810][i];
    osc.type=i===0?'sine':'triangle';osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+dur*.65);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.002,[.13,.064,.047][i]*level),t+.004);
    env.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(env);env.connect(cueAudio.destination);osc.start(t);osc.stop(t+dur+.01);
    osc.onended=()=>{osc.disconnect();env.disconnect()};
  }
  $('drCue').onclick=async()=>{if(native||!practice)return;if(!cueOn){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error();if(!cueAudio)cueAudio=new Audio();await cueAudio.resume();if(!practice||document.hidden)return;cueOn=cueAudio.state==='running'}catch{cueOn=false;tell('Không mở được âm gõ. Tín hiệu trên mặt trống vẫn hoạt động.')}}else cueOn=false;
    text($('drCue'),cueOn?'Âm gõ: bật':'Âm gõ: tắt');$('drCue').setAttribute('aria-pressed',String(cueOn));if(cueOn)voice(0,.55)};
  function mark(i,k,echoSound){strikes[i]=Math.max(k,strikes[i]);if(echoSound)voice(i,k)}
  function pick(m){if(played[round]!=null)return played[round];const lift=m.bass>m.mid&&m.bass>m.high?0:m.mid>=m.high?1:2;
    const pool=round===0?[0]:round===1?[1,2,2]:round===2?[3,4,5]:round===3?[6,7,8]:[9,10,11];
    return played[round]=pool[(lift+round)%pool.length];
  }
  function arm(st,m){const ready=clock.upcoming(5,Math.min(670,Math.max(330,st.periodMs*1.05)));if(!ready.length)return;
    const pi=pick(m),[name,pattern]=patterns[pi],first=ready[0];
    const notes=[],mins=new Map();for(let q=0;q<8;q++){
      const lane=Number(pattern[q])-1,on=lane>=0&&lane<3;const el=rslots[q];el.className='drSlot';el.dataset.note=on?String(lane):'';
      el.textContent=on?sign[lane]:'·';el.setAttribute('aria-label',String(q/2+1)+' : '+(on?instrument[lane]:'nghỉ'));
      if(on)notes.push({q,lane,call:null,reply:null,shown:false,result:null});
    }
    phrase={first:first.index,epoch:st.epoch,mins,notes,points:0,hits:0,phase:'',signUntil:-Infinity,signLane:0};playingEpoch=st.epoch;nextSync=0;
    text($('drTitle'),name);text($('drPhase'),'SẮP GỌI');text($('drCount'),'4 phách gọi · 4 phách đáp');tell((auto?'Câu đối: ':'Ghi nhớ thứ tự: ')+notes.map(n=>instrument[n.lane]).join(' · ')+'.');
  }
  // Live clock intentionally exposes only the next few evidenced beats. Fill
  // the pattern incrementally. Freeze near targets, never extrapolate a missing beat.
  function sync(p,t){if(t<nextSync&&!frame.beat)return;nextSync=t+65;
    for(const b of clock.upcoming(12,0)){const rel=b.index-p.first;if(rel>=0&&rel<=8&&b.epoch===p.epoch){
      const old=p.mins.get(rel);if(old===undefined||old>t+155)p.mins.set(rel,b.timeMs);
    }}
    function at(q,k){const a=p.mins.get((q>>1)+k);if(a===undefined)return null;if(!(q&1))return a;
      const b=p.mins.get((q>>1)+k+1);return b===undefined?null:(a+b)*.5;}
    for(const n of p.notes){if(n.call===null||n.call>t+155)n.call=at(n.q,0);if(n.reply===null||n.reply>t+155)n.reply=at(n.q,4)}
  }
  function closeRound(t){const p=phrase;total+=auto?p.hits:p.points;round++;const report=auto?p.hits+' tiếng đáp từ dàn trống.':p.hits+' / '+p.notes.length+' tiếng đúng · +'+p.points+' điểm.';
    phrase=null;setSlot(-1);scores();delayUntil=t+880;
    if(round>=N){done=true;if(!auto)saveBest();text($('drTitle'),'Hạ màn');text($('drPhase'),'KẾT VỞ');text($('drCount'),'5 / 5 câu');
      tell(auto?'Dàn trống đã đối đáp năm câu. Vở mới sẽ vào theo phách kế.':'Đã đáp năm câu. Tổng '+total+' điểm · kỷ lục chế độ này '+best()+'.');$('drAgain').hidden=auto;}
    else{text($('drPhase'),'HẾT CÂU');text($('drCount'),'Tiếp theo: câu '+(round+1));tell(report)}
  }
  function sequence(st,m,t){
    if(done){if(!auto||t<delayUntil)return;done=false;round=total=0;played=[];scores()}
    if(deckOpen||document.getElementById('sheet')?.open){if(phrase)discard();text($('drPhase'),'TẠM NGHỈ');text($('drCount'),'');tell('Đóng thanh nhạc để bắt lại từ đầu câu.');return}
    if(!st.locked||st.source==='waiting'||st.source==='live'&&!m.valid){if(phrase)discard();labelSource('Nhạc · chờ tín hiệu');
      text($('drTitle'),round?'Giữ chỗ ở câu '+(round+1):'Lắng nghe…');text($('drPhase'),'CHƯA BẮT ĐƯỢC PHÁCH');text($('drCount'),'Không trừ điểm');
      tell('Cần vài tiếng trống đều để vào câu. Bạn có thể luyện ngay mà không cần nhạc.');return;}
    if(phrase&&playingEpoch!==st.epoch)discard();labelSource(st.source==='practice'?'Luyện · nhịp riêng 92 BPM':st.source==='chart'?'Nhạc · bản nhịp khớp bài':'Nhạc · phách đã khóa');
    if(t<delayUntil)return;if(!phrase)arm(st,m);if(!phrase)return;
    const p=phrase;sync(p,t);const rel=st.beatIndex-p.first,part=rel<0?'hold':rel<4?'call':'answer';
    if(part!==p.phase){p.phase=part;if(part==='call'){text($('drPhase'),'NGƯỜI GỌI');tell(auto?'Dàn gọi mở câu. Dàn đối sẽ gõ lại sau bốn phách.':'Nhìn mặt trống sáng: nghe câu gọi, chưa cần gõ.')}
      else if(part==='answer'){text($('drPhase'),auto?'DÀN ĐỐI ĐÁP':'BẠN ĐÁP');tell(auto?'Xem dùi nảy và từng mặt trống sáng khi dàn đối gõ đáp.':'Đến lượt bạn. Gõ lại đúng mặt, đúng phách.')}}
    const half=rel<0||rel>=8||st.phase==null?-1:(rel%4)*2+(st.phase>=.5?1:0);setSlot(half);
    for(const n of p.notes){if(!n.shown&&n.call!==null&&n.call<=t){n.shown=true;if(t-n.call<155)mark(n.lane,1,true)}
      if(n.result!==null||n.reply===null)continue;
      if(auto&&t>=n.reply){
        // fire once on the actual clock's cue, never synthesize a grid or
        // replay a bunch of strikes after a WebView stall.
        if(t-n.reply<=Math.min(120,st.periodMs*.36)){
          n.result='auto';p.hits++;mark(n.lane,1,true);p.signLane=n.lane;p.signUntil=t+Math.min(320,st.periodMs*.5);
          rslots[n.q].classList.add('autoHit');scores();
        }else n.result='skipped';
      }else if(!auto&&t>n.reply+152){n.result='miss';rslots[n.q].classList.add('miss')}
    }
    if(rel>=0&&rel<8)text($('drCount'),`${1+rel%4} / 4 phách`+(auto&&t<p.signUntil?' · '+instrument[p.signLane]:''));
    if(p.notes.every(n=>n.result!==null)&&rel>=7&&(rel>7||st.phase>.53))closeRound(t);
  }
  const gradeNames={Perfect:'Chính phách',Great:'Rất sát',Good:'Vào nhịp'};
  function tap(lane,ev){if(!started||auto||document.hidden||deckOpen||$('sheet')?.open)return;
    const now=performance.now(),e=ev?.timeStamp,t=Number.isFinite(e)&&Math.abs(e-now)<180?e:now;
    if(t-lastStrike<30)return;lastStrike=t;mark(lane,.80,true);const p=phrase;if(!p||done)return;
    let note=null,distance=Infinity;for(const n of p.notes){if(n.result===null&&n.reply!==null&&Math.abs(t-n.reply)<distance){distance=Math.abs(t-n.reply);note=n}}
    if(!note||distance>145){if(p.phase==='answer' && t-lastTap>280){tell('Chưa khớp mặt hoặc nhịp. Theo dấu của ô kế.');lastTap=t}return}
    const j=clock.judge(note.reply,t,p.epoch);if(!j||!gradeNames[j.grade])return;
    if(note.lane!==lane){note.result='wrong';rslots[note.q].classList.add('miss');tell('Đúng lúc, nhưng ô này là '+instrument[note.lane]+'.');return}
    note.result=j.grade;p.hits++;p.points+=j.points;rslots[note.q].classList.add('hit');scores();lastTap=t;
    tell(instrument[lane]+' · '+gradeNames[j.grade]+'!  +'+j.points);
  }
  for(let i=0;i<pads.length;i++){pads[i].addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();tap(i,e)});pads[i].addEventListener('click',e=>{if(e.detail===0)tap(i,e)})}
  document.addEventListener('keydown',e=>{if(!started||deckOpen||e.repeat||$('sheet')?.open||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select'))return;
    const i=({a:0,s:1,d:2,'1':0,'2':1,'3':2})[e.key.toLowerCase()];if(Number.isInteger(i)){e.preventDefault();tap(i,e)}});
  function fit(){if(!canvas.clientWidth||!canvas.clientHeight)return;cw=canvas.clientWidth;ch=canvas.clientHeight;
    scale=Math.min(1.35,devicePixelRatio||1,1100/cw);canvas.width=Math.max(1,Math.round(cw*scale));canvas.height=Math.max(1,Math.round(ch*scale))}
  const teeth=Array.from({length:40},(_,i)=>{const a=(-Math.PI*.89)+i/39*(Math.PI*1.78);return [Math.sin(a),-Math.cos(a)]});
  function paint(m){
    for(let i=0;i<3;i++){const values=[Math.round(strikes[i]*35),Math.round([m.bass,m.mid,m.high][i]*spectrum*24)];
      if(levels[2*i]!==values[0]){levels[2*i]=values[0];pads[i].style.setProperty('--struck',(values[0]/35).toFixed(3))}
      if(levels[2*i+1]!==values[1]){levels[2*i+1]=values[1];pads[i].style.setProperty('--band',(values[1]/24).toFixed(3))}}
    if(!ctx||!cw||!ch)return;const pen=ctx;pen.setTransform(scale,0,0,scale,0,0);pen.clearRect(0,0,cw,ch);
    const cx=cw*.67,cy=ch*.66,r=Math.max(12,Math.min(cw*.23,ch*.59)),low=m.bass*spectrum,mid=m.mid*spectrum,hi=m.high*spectrum;
    // Brass sun stamp: low frequencies flex the large outer skin, mids bend
    // the paired ribbons, highs etch the radial comb. Only measured 40-bin
    // detail becomes 40 independent teeth; without it, draw three broad arcs.
    pen.lineWidth=1;pen.strokeStyle='#c1a2735e';pen.beginPath();pen.arc(cx,cy,r*(.99+.11*low),0,Math.PI*2);pen.stroke();
    pen.strokeStyle='#c48d6b66';pen.lineWidth=2;pen.beginPath();pen.arc(cx,cy,r*(.75+.09*low),0,Math.PI*2);pen.stroke();
    pen.strokeStyle='#dbc59b57';pen.lineWidth=Math.max(1,r*.031);pen.beginPath();
    for(let k=0;k<12;k++){const a=k*Math.PI/6,dr=(k%2?.24:.35)*r;pen.moveTo(cx+Math.sin(a)*dr,cy-Math.cos(a)*dr);pen.lineTo(cx+Math.sin(a+.10)*r*.59,cy-Math.cos(a+.10)*r*.59)}pen.stroke();
    for(let j=0;j<2;j++){pen.strokeStyle=j?'#dab27a57':'#c77d6191';pen.lineWidth=j?1:2;pen.beginPath();
      const y=ch*(.20+j*.07),b=mid*ch*.22;pen.moveTo(-2,y);
      pen.bezierCurveTo(cw*.16,y+ch*.34+b,cw*.25,y-ch*.32-b,cw*.41,y+ch*.10);
      pen.bezierCurveTo(cw*.52,y+ch*.44+b,cw*.61,y-ch*.28-b,cw*.70,y+ch*.03);pen.stroke()}
    if(m.detail){const data=m.detail.bands;pen.strokeStyle='#f0cd8a9e';pen.lineWidth=Math.max(1,r*.025);pen.beginPath();
      for(let i=0;i<40;i++){const [x,y]=teeth[i],d=r*(1.14+data[i]*(.16+.23*spectrum));pen.moveTo(cx+x*r*1.10,cy+y*r*1.10);pen.lineTo(cx+x*d,cy+y*d)}pen.stroke()
    }else{const lv=[low,mid,hi];for(let i=0;i<3;i++){pen.strokeStyle=['#ee97758a','#dfbc798a','#bad9ba88'][i];pen.lineWidth=2;const a=-2.7+i*1.8;
      pen.beginPath();pen.arc(cx,cy,r*(1.13+.14*lv[i]),a,a+1.09+lv[i]*.45);pen.stroke()}}
  }
  function cycle(t){raf=0;if(!started||document.hidden)return;const gap=last?t-last:16;
    if(gap>300 && phrase){discard();clock.reset()}last=t;
    const dt=Math.max(0,Math.min(.25,gap/1000));const raw=window.fjordOutput?.sample()||null;
    frame=motion.update(raw,dt,t/1000);const st=clock.update(raw,frame,t);sequence(st,frame,t);
    const decay=Math.exp(-dt*9.2);for(let i=0;i<3;i++)strikes[i]*=decay;
    if(t>=nextPaint){paint(frame);nextPaint=t+(muteMotion.matches?48:30)}raf=requestAnimationFrame(cycle);
  }
  function openDeck(open){deckOpen=open;document.body.classList.remove('cinema');document.body.classList.toggle('drMusicOpen',open);
    $('drMusic').setAttribute('aria-expanded',String(open));$('deck').hidden=!open;if(phrase)discard()}
  $('drMusic').onclick=()=>openDeck(!deckOpen);$('hide')?.addEventListener('click',()=>openDeck(false));
  $('drMode').onclick=()=>setup(!practice);$('drAgain').onclick=()=>setup(practice);
  function start(p){if(started)return;started=true;document.body.classList.add('chill','drPlaying');$('welcomeOverlay').hidden=true;
    $('drStage').hidden=$('drMusic').hidden=false;openDeck(false);setup(p);fit();if(!document.hidden)raf=requestAnimationFrame(cycle)}
  window.startChillMode=()=>start(false);$('drPracticeStart').onclick=()=>start(true);
  new ResizeObserver(fit).observe(canvas);function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;last=nextPaint=0;if(phrase)discard();clock.reset();strikes.fill(0)}
  function resume(){if(started&&!document.hidden&&!raf){fit();raf=requestAnimationFrame(cycle)}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume);
})();
