window.directPlayer=async function(source,slot,auto,callbacks){
  const {active,display,progress,status,ready,failed,finished}=callbacks;
  const audio=new Audio();
  const controller=new AbortController();
  const timeout=setTimeout(()=>fail('Quá thời gian kết nối'),25000);
  audio.crossOrigin='anonymous';
  let hls,dead=false,started=false;
  const valid=()=>!dead&&active();
  function destroy(){
    dead=true;clearTimeout(timeout);controller.abort();
    hls?.destroy();
    audio.pause();audio.removeAttribute('src');audio.load();
    rhythm.disconnect();
  }
  callbacks.register(destroy);
  async function api(path){
    const url=new URL(path,window.prismAPI);
    url.searchParams.set('source',source);
    const r=await fetch(url,{signal:controller.signal,redirect:'error'});
    if(!r.ok)throw Error(r.status===403?'Nguồn hoặc bài chưa được phép':r.status===404?'Bài thiếu luồng AAC':'Lỗi SoundCloud API');
    return r.json();
  }
  function fail(reason){if(valid()){destroy();failed(typeof reason==='string'?reason:'Không phát được HLS')}}
  function play(){
    if(!valid())return;
    rhythm.unlock();
    audio.play().catch(e=>{
      if(!valid()||e.name==='AbortError')return;
      if(e.name==='NotAllowedError'){
        status(false);
        document.getElementById('artist').textContent='Chạm ▶ để phát';
      }else fail();
    });
  }
  try{
    await window.prismHlsReady;
    if(!valid())return;
    const direct=window.prismAPI==='direct';
    const tracks=direct?await scDirect.tracks(source,controller.signal):await api('/tracks');
    if(!valid())return;
    const item=tracks[slot];
    if(!item)throw Error();
    display(item);
    const src=direct?await scDirect.stream(item,controller.signal):(await api('/play?urn='+encodeURIComponent(item.urn))).hls;
    if(!valid())return;
    rhythm.connect(audio);
    audio.onplaying=()=>{if(valid())status(true)};
    audio.onpause=audio.onwaiting=()=>{if(valid())status(false)};
    audio.ontimeupdate=audio.onseeked=()=>{if(valid())progress(audio.currentTime*1000)};
    audio.onended=()=>{if(valid())finished()};
    audio.onerror=fail;
    const start=()=>{
      if(!valid()||started)return;
      started=true;clearTimeout(timeout);
      ready(tracks,{play,pause:()=>audio.pause(),seekTo:ms=>{audio.currentTime=ms/1000}});
      if(auto)play();
    };
    if(window.Hls?.isSupported()){
      hls=new Hls({maxBufferLength:18});
      hls.on(Hls.Events.ERROR,(_,e)=>{if(e.fatal)fail()});
      hls.on(Hls.Events.MANIFEST_PARSED,start);
      hls.loadSource(src);hls.attachMedia(audio);
    }else if(audio.canPlayType('application/vnd.apple.mpegurl')){
      audio.src=src;start();
    }else fail();
  }catch(e){fail(e.message)}
};
if(window.prismAPI){
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js';
  window.prismHlsReady=new Promise(resolve=>{
    script.onload=script.onerror=()=>resolve();
    setTimeout(resolve,7000);
  });
  document.head.append(script);
  document.addEventListener('click',e=>{
    if(e.target.closest('#play,#next,#prev,.tracks button'))rhythm.unlock();
  },true);
}
