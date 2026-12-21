// Only Prism uses this adapter. Symphony keeps its own rhythm interface.
window.rhythm=(()=>{
  const badge=document.createElement('button');
  badge.id='tempo';
  document.querySelector('#deck>.row').append(badge);
  const dialog=document.createElement('dialog');
  dialog.id='rhythmTools';
  dialog.innerHTML=`<div class="row"><b>Tín hiệu nhạc</b><button aria-label="Đóng">×</button></div>
    <p role="status"></p>
    <button class="primary">Phân tích âm thanh tab</button>
    <small>Chọn đúng thẻ Prism và bật chia sẻ âm thanh thẻ. Trình duyệt sẽ hỏi quyền chia sẻ hình và tiếng. Prism chỉ xử lý tiếng tại chỗ, không ghi hay gửi dữ liệu.</small>`;
  document.body.append(dialog);
  const action=dialog.querySelector('.primary'),info=dialog.querySelector('p');
  dialog.querySelector('button').onclick=()=>dialog.close();
  let stream,context,fft,bytes,token=0;
  let current='',controller,wave,duration=0,playing=false,ms=0,stamp=0;
  const supported=!!navigator.mediaDevices?.getDisplayMedia;
  function label(error){
    badge.textContent=fft?'Phổ âm':wave?'Dạng sóng':'Tín hiệu';
    action.hidden=!supported;
    action.textContent=fft?'Dừng chia sẻ':'Phân tích âm thanh tab';
    info.textContent=error||(fft?'Đang phân tích âm trầm, trung và cao từ tab.':
      (wave?'Đang theo biên độ bài hát từ SoundCloud. ':'Chưa có dạng sóng cho bài này. ')+
      (supported?'Chọn âm thanh tab để xem phổ trực tiếp.':'Trình duyệt này không hỗ trợ lấy âm thanh tab.'));
  }
  badge.onclick=()=>{label();dialog.showModal()};
  function stop(){
    token++;
    const old=stream;
    stream=fft=bytes=null;
    old?.getTracks().forEach(t=>t.stop());
    context?.close().catch(()=>{});
    context=null;
    label();
  }
  action.onclick=async()=>{
    if(stream){stop();return}
    const id=++token;
    action.disabled=true;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      context=new AC();
      const resumed=context.resume().catch(()=>false);
      const capture=await navigator.mediaDevices.getDisplayMedia({
        video:true,audio:{suppressLocalAudioPlayback:false},preferCurrentTab:true,
        selfBrowserSurface:'include',systemAudio:'exclude',surfaceSwitching:'exclude'
      });
      if(id!==token){capture.getTracks().forEach(t=>t.stop());return}
      stream=capture;
      const video=capture.getVideoTracks()[0],audio=capture.getAudioTracks()[0];
      if(!audio||video?.getSettings().displaySurface!=='browser')throw Error();
      for(const track of [video,audio])track.onended=()=>{if(stream===capture)stop()};
      video.enabled=false;
      await resumed;
      if(id!==token)return;
      if(context.state!=='running')throw Error();
      fft=context.createAnalyser();
      fft.fftSize=2048;fft.smoothingTimeConstant=.55;
      bytes=new Uint8Array(fft.frequencyBinCount);
      context.createMediaStreamSource(capture).connect(fft);
      label();dialog.close();
    }catch{
      if(id===token){stop();label('Không nhận được âm thanh. Hãy chọn thẻ Prism và bật chia sẻ âm thanh thẻ.')}
    }finally{action.disabled=false}
  };
  window.addEventListener('pagehide',stop);

  // Use only waveform metadata provided for this track. A waveform is not an FFT.
  async function track(sound){
    const key=sound&&(sound.id||sound.permalink_url||sound.waveform_url);
    if(key&&key===current)return;
    controller?.abort();
    current=key;wave=null;duration=Number(sound?.duration)||0;
    label();
    if(!sound?.waveform_url||!duration)return;
    const request=controller=new AbortController();
    try{
      const url=new URL(sound.waveform_url);
      if(url.protocol!=='https:'||!url.hostname.endsWith('.sndcdn.com'))return;
      url.pathname=url.pathname.replace(/\.png$/,'.json');
      const res=await fetch(url,{signal:request.signal,credentials:'omit'});
      if(!res.ok)return;
      const {samples}=await res.json();
      if(request!==controller||!Array.isArray(samples)||samples.length<2||!samples.every(Number.isFinite))return;
      const sorted=samples.slice().sort((a,b)=>a-b);
      const floor=sorted[Math.floor(sorted.length*.05)]*.86;
      const range=Math.max(1,sorted[Math.floor(sorted.length*.98)]-floor);
      wave=Float32Array.from(samples,x=>Math.min(1,Math.max(0,(x-floor)/range)));
      label();
    }catch{/* Widget waveform may be unavailable or disallow cross-origin reads. */}
  }
  const position=()=>ms+(playing?Math.min(1500,performance.now()-stamp):0);
  function progress(value){if(Number.isFinite(value)){ms=value;stamp=performance.now()}}
  function status(on){progress(position());playing=on}
  function band(lo,hi){
    const hz=context.sampleRate/fft.fftSize;
    const start=Math.ceil(lo/hz),end=Math.min(bytes.length,Math.ceil(hi/hz));
    let energy=0;
    for(let i=start;i<end;i++)energy+=bytes[i]*bytes[i];
    return Math.min(1,Math.sqrt(energy/Math.max(1,end-start))/210);
  }
  const idle={bass:0,mid:0,high:0,level:0};
  function sample(){
    if(!playing)return idle;
    if(fft){
      fft.getByteFrequencyData(bytes);
      const bass=band(35,180),mid=band(180,2400),high=band(2400,12500);
      return {bass,mid,high,level:.5*bass+.35*mid+.15*high};
    }
    if(!wave||performance.now()-stamp>1500)return idle;
    const x=Math.max(0,Math.min(1,position()/duration))*(wave.length-1);
    const i=Math.floor(x);
    const level=wave[i]+((wave[i+1]??wave[i])-wave[i])*(x-i);
    return {...idle,level};
  }
  label();
  return {track,status,progress,sample,position};
})();
