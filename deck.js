(()=>{
 const bridge=window.VolvoCockpit, btn=document.querySelector('#expand');
 let expanded=false;
 function sync(value){expanded=value;btn.textContent=value?'↙':'⛶';btn.ariaLabel=value?'Thu nhỏ':'Toàn màn hình'}
 window.addEventListener('fjord-layout',e=>sync(e.detail===true));
 document.addEventListener('fullscreenchange',()=>sync(!!document.fullscreenElement));
 btn.hidden=!bridge?.setFullscreen&&!document.fullscreenEnabled;
 btn.onclick=async()=>{
   if(bridge?.setFullscreen){bridge.setFullscreen(!expanded);sync(!expanded);return}
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{btn.hidden=true}
 };
 document.querySelector('header a').href='../index.html?launch='+Date.now()+'#beat';
})();
