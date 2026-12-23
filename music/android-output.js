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
  other.textContent=window.openPrismAPI?'Cài đặt SoundCloud API':'Cài đặt BPM';
  other.onclick=()=>{settings.close();legacy.click()};
  settings.querySelector('button').onclick=()=>settings.close();
  const key='fjord.outputMix.v1';
  let enabled=false,request=false,playing=false,state='',frame=null,received=-Infinity;
  let lastKick=-Infinity,average=0,previous=0,lastSignal=0;
  try{enabled=localStorage.getItem(key)==='yes'}catch{}
  function reset(){
    frame=null;previous=average=0;lastKick=received=-Infinity;
    frames=nonzero=readings=0;lastRead=lastSignal=-Infinity;
  }
  function update(){
    const now=performance.now();
    const live=now-lastPoll<1800;
    const receiving=frame&&now-received<500;
    const title=!enabled?'Bật FFT':!live?'Mất kết nối':state==='unsupported'?'Lỗi FFT':
      state==='denied'||state==='permission'?'Quyền':!playing?'FFT bật':
      !receiving?'FFT …':now-lastSignal>1200?'FFT · 0':now-lastRead>1200?'FFT …':'FFT ✓';
    if(badge.textContent!==title)badge.textContent=title;
    if(!settings.open)return;
    control.textContent=enabled?'Tắt phổ âm Android':'Bật phổ âm Android';
    const bands=receiving?[frame.bass,frame.mid,frame.high].map(v=>Math.round(v*100)):['–','–','–'];
    stats.textContent='Trầm '+bands[0]+' · Trung '+bands[1]+' · Cao '+bands[2]+
      ' | Khung có tín hiệu '+nonzero+'/'+frames+' · Lượt vẽ có tín hiệu '+readings;
    info.textContent=!enabled?'Chưa bật FFT.':!live?'Ứng dụng Android đã ngừng gửi trạng thái. Mở lại trang khi ứng dụng ở phía trước.':
      state==='unsupported'?'Android không mở hoặc đọc được bộ phân tích. Thử tắt rồi bật lại.':
      state==='denied'||state==='permission'?'Cần cấp quyền Micrô cho Volvo Cockpit trong hồ sơ người lái hiện tại. Vào Cài đặt → Ứng dụng → Volvo Cockpit → Quyền.':
      !playing?'Phát nhạc SoundCloud để đo.':!receiving?'Đang chờ khung FFT từ Android.':
      now-lastSignal>1200?'Android có trả khung nhưng các dải âm đều bằng 0.':
      now-lastRead>1200?'Có tín hiệu, đang chờ bộ vẽ.':'Đang vẽ theo phổ âm Android.';
  }
  badge.onclick=()=>{settings.showModal();update()};
  control.onclick=()=>{
    enabled=!enabled;request=enabled;reset();
    try{localStorage.setItem(key,enabled?'yes':'no')}catch{}
    settings.close();update();
  };
  window.fjordSpectrum=(status,data)=>{
    state=status;lastPoll=performance.now();
    legacy.hidden=true;badge.hidden=false;
    const now=performance.now();
    if(enabled&&playing&&!document.hidden&&data?.length===3){
      const [bass,mid,high]=data.map(x=>Math.min(1,Math.max(0,x/1000)));
      frames++;
      if(bass+mid+high>0){lastSignal=now;nonzero++}
      const level=.5*bass+.35*mid+.15*high;
      const beat=bass>average+.08&&bass>previous+.035&&now-lastKick>220;
      if(beat)lastKick=now;
      average=.92*average+.08*bass;previous=bass;
      received=now;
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
