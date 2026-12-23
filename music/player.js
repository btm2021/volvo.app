(()=>{
 const $=id=>document.getElementById(id), sheet=$('sheet'), panel=document.querySelector('aside');
 const endpoint='https://textdb.dev/api/data/bfde3773-8758-4d66-9d37-a4a655a20711';
 const game=!!$('startChill');
 let releaseDirect=null,directError=false,playRequested=false;
 const cache='prism.sources.v1';
 let sources=[], tracks=[], widget, current=0, index=0, duration=0, playing=false, ready=false, serial=0, request=0, timer;
 const time=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
 function parse(raw){
   const found=raw.replaceAll('\\/','/').match(/https?:\/\/(?:(?:www|m|on)\.)?soundcloud\.com\/[^\s"'<>\\]+/gi)||[];
   return [...new Set(found.map(x=>x.replace(/[),\]};]+$/,'').replace(/^http:/i,'https:')))].slice(0,200)
 }
 function draw(){
   const q=$('filter').value.toLowerCase().trim();
   $('list').replaceChildren();
   const visible=$('visibleList');
   visible.replaceChildren();
   $('total').textContent=tracks.length+' bài';
   tracks.forEach((track,i)=>{

     const b=document.createElement('button'), sub=document.createElement('small');
     b.textContent=(i+1)+'   '+track.name; sub.textContent=track.by;b.append(sub);
     if(i===index)b.className='current';
     b.onclick=()=>{sheet.close();select(i)};
     if(!game){
       const item=b.cloneNode(true);
       item.onclick=()=>select(i);
       visible.append(item)
     }
     if((track.name+' '+track.by).toLowerCase().includes(q))$('list').append(b);
   });
   const active=visible.children[index];
   if(active){
     const top=active.offsetTop-visible.offsetTop;
     if(top<visible.scrollTop || top+active.offsetHeight>visible.scrollTop+visible.clientHeight)visible.scrollTop=top;
   }
   if(!tracks.length)visible.textContent='Dán link SoundCloud bằng nút ☷';
   if(!$('list').childElementCount)$('list').textContent=q?'Không tìm thấy bài':'Dán link bài hát hoặc playlist để nghe.';
 }
 function showQueue(){$('filter').value='';draw();sheet.showModal()}
 function status(on){
   rhythm.status(on);playing=on;window.dockPlayIcon(on);$('play').ariaLabel=on?'Tạm dừng':'Phát';
   if(on){
     clearTimeout(timer);panel.hidden=true;
     if(sources.length>1)try{localStorage.setItem('fjord.lastSource',sources[current])}catch{}
   }
 }
 function progress(ms){
   rhythm.progress(ms);
   $('pos').textContent=time(ms);$('end').textContent=time(duration);
   if(document.activeElement!==$('seek')||!$('seek').matches(':active'))$('seek').value=duration?1000*ms/duration:0;
   fill();
 }
 function fill(){$('seek').style.setProperty('--p',$('seek').value/10+'%')}
 $('seek').oninput=fill;
 function display(sound){
   if(!sound)return;
   rhythm.track(sound);
   $('title').textContent=sound.title||'SoundCloud';$('artist').textContent=sound.user?.username||'SoundCloud';
   $('art').src=(sound.artwork_url||sound.user?.avatar_url||'../art/sea.webp').replace('-large.','-t300x300.');
   duration=sound.duration||0;$('end').textContent=time(duration);
 }
 $('art').onerror=()=>{if(!$('art').src.endsWith('sea.webp'))$('art').src='../art/sea.webp'};
 function select(i){
   if(!tracks.length)return showQueue();
   index=(i+tracks.length)%tracks.length;
   const target=tracks[index];
   draw();
   if(!game&&window.prismAPI)return mount(target.source,true,target.slot||0);
   if(current!==target.source||!ready)return mount(target.source,true,target.slot);
   if(target.slot==null)return mount(current,true);
   if(tracks.filter(t=>t.source===current).length===1){
     widget.seekTo(0);widget.play();return
   }
   if(playing)widget.pause();
   widget.skip(target.slot);widget.play();draw();
 }
 function mount(n,auto=false,slot=0){
   releaseDirect?.();releaseDirect=null;directError=false;playRequested=false;
   const token=++serial, url=sources[n]; current=n;ready=false;status(false);clearTimeout(timer);
   rhythm.track(null);duration=0;progress(0);$('external').href=url;$('art').src='../art/sea.webp';
   $('title').textContent=tracks.find(t=>t.source===n)?.name||'SoundCloud';
   $('artist').textContent='Đang kết nối…';
   if(!game&&window.prismAPI){
     $('host').replaceChildren();
     panel.hidden=true;
     window.directPlayer(url,slot,auto,{
       active:()=>token===serial,
       register:fn=>{releaseDirect=fn},
       display:sound=>{
         display(sound);
         $('external').href=sound.permalink_url||url;
       },
       progress,status,
       ready:(items,controls)=>{
         widget=controls;ready=true;
         const offset=tracks.findIndex(t=>t.source===n);
         tracks.splice(offset,tracks.filter(t=>t.source===n).length,...items.map((s,k)=>({
           source:n,slot:k,name:s.title||'SoundCloud',by:s.user?.username||''
         })));
         index=offset+slot;draw();
         if(playRequested&&!auto)controls.play();
       },
       finished:()=>select(index+1),
       failed:reason=>{
         releaseDirect=null;directError=true;ready=false;status(false);
         $('artist').textContent=reason+' · ▶ thử lại';
         $('artist').title=reason;
       }
     });
     return;
   }
   const frame=document.createElement('iframe');
   frame.title='SoundCloud';frame.allow='autoplay';
   frame.src='https://w.soundcloud.com/player/?url='+encodeURIComponent(url)+'&auto_play='+auto+'&hide_related=true&show_comments=false&visual=false';
   $('host').replaceChildren(frame);
   function fallback(){
     if(token!==serial||playing)return;
     $('artist').textContent='Mở trình phát SoundCloud';panel.hidden=false;
   }
   timer=setTimeout(fallback,12000);
   function bind(){
     if(token!==serial)return;
     const w=widget=SC.Widget(frame), E=SC.Widget.Events;
     const guard=fn=>(...args)=>{if(token===serial)fn(...args)};
     function refresh(){
       w.getCurrentSound(guard(sound=>{
         display(sound);
         w.getPosition(guard(ms=>{if(Number.isFinite(ms))progress(ms)}));
       }));
       w.getCurrentSoundIndex(guard(k=>{const i=tracks.findIndex(t=>t.source===n&&t.slot===k);if(i>=0)index=i;draw()}));
     }
     w.bind(E.READY,guard(()=>{
       clearTimeout(timer);ready=true;
       w.getSounds(guard(sounds=>{
         if(!sounds?.length)return fallback();
         const offset=tracks.findIndex(t=>t.source===n);
         tracks.splice(offset,tracks.filter(t=>t.source===n).length,...sounds.map((s,k)=>({source:n,slot:k,name:s?.title||'SoundCloud',by:s?.user?.username||''})));
         index=offset+(slot||0);draw();if(slot)w.skip(slot);refresh();
       }));
       if(auto){
         w.play();
         timer=setTimeout(fallback,4500)
       }
     }));
     w.bind(E.PLAY,guard(()=>{if(game&&document.hidden){w.pause();return}status(true);refresh()}));
     w.bind(E.PAUSE,guard(()=>status(false)));
     w.bind(E.SEEK,guard(e=>progress(e.currentPosition)));
     w.bind(E.PLAY_PROGRESS,guard(e=>progress(e.currentPosition)));
     w.bind(E.FINISH,guard(()=>{
       status(false);
       if(tracks[index+1]?.source!==current)select(index+1);
     }));
     w.bind(E.ERROR,guard(fallback));
   }
   if(window.SC?.Widget)bind();else{
     const api=document.createElement('script');api.src='https://w.soundcloud.com/player/api.js';api.onload=bind;api.onerror=fallback;document.head.append(api)
   }
 }
 function load(urls,auto){
   sources=urls;index=0;
   tracks=urls.map((s,i)=>({name:s.split('?')[0].split('/').filter(Boolean).pop().replaceAll('-',' '),by:'SoundCloud',source:i,slot:null}));
   if(urls.length>1){
     try{index=Math.max(0,urls.indexOf(localStorage.getItem('fjord.lastSource')))}catch{}
   }
   mount(index,auto);draw()
 }
 async function sync(auto=false){
   const id=++request, controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
   // Start a known playlist in the tap gesture. Refresh for next time
   // without interrupting a track that is already playing.
   let cached=[];
   if(auto){try{cached=parse(localStorage.getItem(cache)||'')}catch{}}
   if(cached.length)load(cached,true);
   try{
     const r=await fetch(endpoint,{cache:'no-store',signal:controller.signal});
     const urls=r.ok?parse(await r.text()):[];if(!urls.length)throw Error();
     if(id!==request)return;
     try{localStorage.setItem(cache,urls.join('\n'))}catch{}
     if(!cached.length)load(urls,auto)
   }catch{
     if(id!==request||cached.length)return;
     let urls=[];try{urls=parse(localStorage.getItem(cache)||'')}catch{}
     if(urls.length)load(urls,auto);
     else if(!sources.length){$('title').textContent='Mở nhạc SoundCloud';$('artist').textContent='Chạm ▶ để thêm đường dẫn'}
   }finally{clearTimeout(timeout)}
 }
 $('queue').onclick=showQueue;$('close').onclick=()=>sheet.close();$('filter').oninput=draw;
 $('reload').onclick=()=>{sheet.close();sync()};
 document.querySelector('form').onsubmit=e=>{
   e.preventDefault();const urls=parse($('url').value);
   if(!urls.length){$('url').setCustomValidity('Hãy nhập link soundcloud.com');$('url').reportValidity();return}
   request++;sheet.close();load(urls,true);
 };
 $('url').oninput=()=>$('url').setCustomValidity('');
 $('source').onclick=()=>{if(releaseDirect){$('external').click();return}if(!sources.length)return showQueue();panel.hidden=!panel.hidden};
 $('dismiss').onclick=()=>panel.hidden=true;
 $('external').onclick=e=>{if(window.VolvoCockpit?.openUrl){e.preventDefault();VolvoCockpit.openUrl($('external').href,true)}};
 $('play').onclick=()=>{
   if(directError)return mount(current,true,tracks[index]?.slot||0);
   if(releaseDirect&&!ready){playRequested=true;return}
   if(releaseDirect){if(ready){if(playing)widget.pause();else widget.play()}return}
   if(!sources.length)return showQueue();if(!ready){panel.hidden=false;return}
   if(playing)widget.pause();else{widget.play();clearTimeout(timer);timer=setTimeout(()=>{if(!playing)panel.hidden=false},3000)}
 };
 $('next').onclick=()=>select(index+1);$('prev').onclick=()=>select(index-1);
 $('seek').onchange=()=>{if(ready&&duration){const ms=Math.round(duration*$('seek').value/1000);progress(ms);widget.seekTo(ms)}};
 if(game){
   $('startChill').onclick=()=>{
     startChillMode();
     sync(true);
   };
   document.addEventListener('visibilitychange',()=>{
     if(document.hidden&&ready)widget.pause()
   });
 }else sync();
})();
