// Set to the deployed Worker origin. Keep secrets out of this public file.
window.prismAPI='';
window.directPlayer=async function(source,slot,auto,callbacks){
  const {active,display,progress,status,ready,failed,finished}=callbacks;
  const audio=new Audio();
  audio.crossOrigin='anonymous';
  let hls,dead=false,started=false;
  const valid=()=>!dead&&active();
  function destroy(){
    dead=true;
    hls?.destroy();
    audio.pause();audio.removeAttribute('src');audio.load();
    rhythm.disconnect();
  }
  callbacks.register(destroy);
  async function api(path){
    const url=new URL(path,window.prismAPI);
    url.searchParams.set('source',source);
    const r=await fetch(url,{signal:AbortSignal.timeout?.(15000)});
    if(!r.ok)throw Error();
    return r.json();
  }
  function fail(){if(valid()){destroy();failed()}}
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
    const tracks=await api('/tracks');
    if(!valid())return;
    const item=tracks[slot];
    if(!item)throw Error();
    display(item);
    const {hls:src}=await api('/play?urn='+encodeURIComponent(item.urn));
    if(!valid())return;
    rhythm.connect(audio);
    audio.onplaying=()=>{if(valid())status(true)};
    audio.onpause=audio.onwaiting=()=>{if(valid())status(false)};
    audio.ontimeupdate=audio.onseeked=()=>{if(valid())progress(audio.currentTime*1000)};
    audio.onended=()=>{if(valid())finished()};
    audio.onerror=fail;
    const start=()=>{
      if(!valid()||started)return;
      started=true;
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
  }catch{fail()}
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
