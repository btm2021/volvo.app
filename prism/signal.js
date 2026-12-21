// Only Prism uses this adapter. Symphony keeps its own rhythm interface.
window.rhythm=(()=>{
  const badge=document.createElement('button');
  badge.id='tempo';
  document.querySelector('#deck>.row').append(badge);
  let context,fft,bytes,input,media;
  let current='',controller,wave,duration=0,playing=false,ms=0,stamp=0;
  function label(){
    badge.textContent=fft?'Phổ âm':window.prismAPI?'API':'Kết nối API';
    badge.title=fft?'Phân tích trực tiếp âm thanh bài hát':'SoundCloud Widget không cung cấp phổ âm';
  }
  badge.onclick=()=>window.openPrismAPI();
  function unlock(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    context??=new AC();
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  function connect(audio){
    unlock();
    media=audio;
    input=context.createMediaElementSource(audio);
    fft=context.createAnalyser();
    fft.fftSize=2048;fft.smoothingTimeConstant=.55;
    bytes=new Uint8Array(fft.frequencyBinCount);
    input.connect(fft);fft.connect(context.destination);
    label();
  }
  function disconnect(){
    input?.disconnect();fft?.disconnect();
    media=input=fft=bytes=null;
    label();
  }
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
  const position=()=>media?media.currentTime*1000:ms+(playing?Math.min(1500,performance.now()-stamp):0);
  function progress(value){if(Number.isFinite(value)){ms=value;stamp=performance.now()}}
  function status(on){window.fjordOutput?.status(on&&!media);progress(position());playing=on}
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
    const output=window.fjordOutput?.sample();
    if(output)return output;
    if(!wave||performance.now()-stamp>1500)return idle;
    const x=Math.max(0,Math.min(1,position()/duration))*(wave.length-1);
    const i=Math.floor(x);
    const level=wave[i]+((wave[i+1]??wave[i])-wave[i])*(x-i);
    return {...idle,level};
  }
  label();
  return {track,status,progress,sample,position,connect,disconnect,unlock};
})();
