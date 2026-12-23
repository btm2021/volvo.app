// Native code calls only the top-level Prism and Symphony pages. No microphone or PCM.
(()=>{
  const badge=document.createElement('button');
  badge.id='outputMix';
  badge.hidden=true;
  badge.style.cssText='border-radius:24px;font-size:14px;min-height:46px;padding:8px 12px';
  document.getElementById('tempo').after(badge);
  const settings=document.createElement('dialog');
  settings.id='mixSettings';
  settings.innerHTML=`<div class="row"><b>Phổ âm Android</b><button aria-label="Đóng">×</button></div>
    <p>Android yêu cầu quyền ghi âm để đọc phổ âm đầu ra. Ứng dụng không mở micro. Âm thanh tổng hợp có thể gồm thông báo và ứng dụng khác.</p>
    <p style="margin:16px 0">Chỉ ba mức âm trầm, trung và cao được chuyển tới trang này trong lúc phát. Không lưu dữ liệu âm thanh.</p>
    <p role="status"></p>
    <output id="mixStats" style="display:block;margin:14px 0;font-variant-numeric:tabular-nums"></output><button class="primary" style="width:100%;margin:12px 0"></button>
    <button id="otherAudio" style="width:100%"></button>`;
  document.body.append(settings);
  const control=settings.querySelector('.primary'),info=settings.querySelector('p[role]');
  const stats=settings.querySelector('#mixStats');
  let lastPoll=0,frames=0,nonzero=0,readings=0,lastRead=-Infinity;
  const other=settings.querySelector('#otherAudio');
  const legacy=document.getElementById('tempo');
  other.textContent='Cài đặt BPM';
  other.onclick=()=>{settings.close();legacy.click()};
  settings.querySelector('button').onclick=()=>settings.close();
  const key='fjord.outputMix.v1';
  let widget=false,enabled=false,request=false,playing=false,state='',frame=null,received=-Infinity;
  let lastKick=-Infinity,lastSignal=-Infinity,lastChange=-Infinity,changes=0;
  let raw=null,mean=null,spread=null,firstSample=0;
  // Android returns logarithmically compressed levels. Expand changes relative
  // to each band's recent energy, without generating pulses from elapsed time.
  function response(input,now){
    if(!mean||now-received>500){
      mean=input.slice();spread=[0,0,0];firstSample=now;
    }
    const blend=1-Math.exp(-Math.min(250,now-received)/650);
    return input.map((v,i)=>{
      const delta=v-mean[i];
      mean[i]+=blend*delta;
      spread[i]+=blend*(Math.abs(delta)-spread[i]);
      const excursion=delta/Math.max(.09,3*spread[i]);
      const weight=Math.min(1,(now-firstSample)/400);
      return Math.max(0,Math.min(1,v+weight*(.62*excursion-.42*v)));
    });
  }
  try{enabled=localStorage.getItem(key)==='yes'}catch{}
  function reset(){
    frame=mean=spread=raw=null;lastKick=received=lastChange=-Infinity;changes=0;
    frames=nonzero=readings=0;lastRead=lastSignal=-Infinity;
  }
  function update(){
    const now=performance.now();
    const live=now-lastPoll<1800;
    const receiving=frame&&now-received<500;
    const title=!enabled?'Bật FFT':!live?'Mất kết nối':state==='unsupported'?'Lỗi FFT':
      state==='denied'||state==='permission'?'Quyền':!playing?'FFT bật':
      !receiving?'FFT …':now-lastSignal>1200?'FFT · 0':now-lastRead>1200?'FFT …':now-lastChange>1800?'FFT tĩnh':'FFT ✓';
    if(badge.textContent!==title)badge.textContent=title;
    if(!settings.open)return;
    control.textContent=(enabled?'Tắt phổ âm ':'Bật phổ âm ')+(widget?'SoundCloud':'Android');
    const bands=receiving?raw.map(v=>Math.round(v*100)):['–','–','–'];
    stats.textContent='Trầm '+bands[0]+' · Trung '+bands[1]+' · Cao '+bands[2]+
      ' | Khung có tín hiệu '+nonzero+'/'+frames+' · Lần thay đổi '+changes+' · Lượt vẽ có tín hiệu '+readings;
    info.textContent=!enabled?'Chưa bật FFT.':!live?'Đã mất kết nối với bộ phân tích. Mở lại trang khi ứng dụng ở phía trước.':
      state==='unsupported'?'Android không mở hoặc đọc được bộ phân tích. Thử tắt rồi bật lại.':
      state==='denied'||state==='permission'?'Cần cấp quyền Micrô cho Volvo Cockpit trong hồ sơ người lái hiện tại. Vào Cài đặt → Ứng dụng → Volvo Cockpit → Quyền.':
      !playing?'Phát nhạc SoundCloud để đo.':!receiving?'Đang chờ dữ liệu FFT.':
      now-lastSignal>1200?'Cả ba dải âm đều bằng 0.':
      now-lastRead>1200?'Có tín hiệu, đang chờ bộ vẽ.':now-lastChange>1800?'Ba dải chưa thay đổi đủ để xác nhận nhạc.':widget?'Đang vẽ theo phổ âm SoundCloud.':'Đang vẽ theo phổ âm Android.';
  }
  badge.onclick=()=>{settings.showModal();update()};
  control.onclick=()=>{
    enabled=!enabled;request=enabled;reset();
    try{localStorage.setItem(key,enabled?'yes':'no')}catch{}
    settings.close();update();
  };
  window.fjordSpectrum=(status,data)=>{
    if(status==='widget'&&!widget){
      widget=true;
      // Widget levels are supplied by the player even without WebView storage.
      try{enabled=localStorage.getItem(key)!=='no'}catch{enabled=true}
      settings.querySelector('b').textContent='Phổ âm SoundCloud';
      const paragraphs=settings.querySelectorAll('p');
      paragraphs[0].textContent='FFT được tính trực tiếp trong trình phát SoundCloud. Không dùng micro hoặc thu âm thanh ứng dụng khác.';
      paragraphs[1].textContent='Trang chỉ nhận mức trầm, trung và cao. Không lưu âm thanh.';
    }
    state=status;lastPoll=performance.now();
    legacy.hidden=true;badge.hidden=false;
    const now=performance.now();
    if(enabled&&playing&&!document.hidden&&Array.isArray(data)&&data.length===3&&data.every(Number.isFinite)){
      const input=data.map(x=>Math.min(1,Math.max(0,x/1000)));
      frames++;
      if(input.some(v=>v>0)){
        lastSignal=now;nonzero++;
        if(raw&&raw.some((v,i)=>Math.abs(v-input[i])>=.01)){
          lastChange=now;changes++;
        }
      }
      const [bass,mid,high]=response(input,now);
      const level=.5*bass+.35*mid+.15*high;
      const kick=!raw?input[0]>.08:input[0]-raw[0]>.035&&input[0]-mean[0]>.025&&now-lastKick>220;
      if(kick)lastKick=now;
      // Keep a short transient until the next draw, even if two polls arrive first.
      const beat=level>0&&!!(kick||(frame?.beat&&now-lastKick<120));
      raw=input;received=now;
      frame={bass,mid,high,level,beat,pulse:Math.max(bass,level)};
    }
    update();
    if(!enabled||document.hidden)return 0;
    if(request){request=false;if(status==='permission')return 2}
    if(status==='permission'&&enabled&&playing)return 2;
    return playing&&status!=='denied'&&status!=='permission'?1:0;
  };
  window.fjordOutput={
    status(on){playing=on;reset()},
    sample(){
      if(!enabled||!playing||!frame||performance.now()-received>250||performance.now()-lastSignal>1200)return null;
      if(frame.level>0){readings++;lastRead=performance.now()}
      const result=frame;
      if(frame.beat)frame={...frame,beat:false};
      return result;
    }
  };
  setInterval(()=>{if(!badge.hidden&&!document.hidden&&enabled)update()},1000);
  document.addEventListener('visibilitychange',reset);
})();
