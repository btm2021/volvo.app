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
    <p role="status"></p><button class="primary" style="width:100%;margin:12px 0"></button>
    <button id="otherAudio" style="width:100%"></button>`;
  document.body.append(settings);
  const control=settings.querySelector('.primary'),info=settings.querySelector('p[role]');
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
    lastSignal=performance.now();
  }
  function update(){
    const missing=state==='unsupported',denied=state==='denied';
    const silent=playing&&performance.now()-lastSignal>3500;
    const title=!enabled?'Bật FFT':missing?'Lỗi FFT':denied?'Quyền':!enabled||state==='permission'?'Bật FFT':
      !playing?'FFT bật':silent?'FFT · 0':frame?'FFT ✓':'FFT …';
    if(badge.textContent!==title)badge.textContent=title;
    if(!settings.open)return;
    control.textContent=enabled?'Tắt phổ âm Android':'Bật phổ âm Android';
    info.textContent=missing?'Xe không hỗ trợ phổ âm đầu ra. Thử tắt rồi bật lại.':
      denied?'Cấp quyền micro cho Volvo Cockpit trong Cài đặt Android rồi quay lại.':
      silent&&enabled?'Không nhận thấy âm thanh. Xe có thể giới hạn tín hiệu.':'';
  }
  badge.onclick=()=>{settings.showModal();update()};
  control.onclick=()=>{
    enabled=!enabled;request=enabled;reset();
    try{localStorage.setItem(key,enabled?'yes':'no')}catch{}
    settings.close();update();
  };
  window.fjordSpectrum=(status,data)=>{
    state=status;
    legacy.hidden=true;badge.hidden=false;
    const now=performance.now();
    if(enabled&&playing&&!document.hidden&&data?.length===3){
      const [bass,mid,high]=data.map(x=>Math.min(1,Math.max(0,x/1000)));
      if(bass+mid+high>0)lastSignal=now;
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
      if(!enabled||!playing||!frame||performance.now()-received>250)return null;
      const result=frame;
      if(frame.beat)frame={...frame,beat:false};
      return result;
    }
  };
  document.addEventListener('visibilitychange',reset);
})();
