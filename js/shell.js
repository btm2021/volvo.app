const savedPins=read('fjord.pins',[]);
let pins=(Array.isArray(savedPins)?savedPins:[]).filter(id=>Object.prototype.hasOwnProperty.call(apps,id));
let cleanup,toast;
function notice(message){
  clearTimeout(toast);
  find('aside').textContent=message;
  toast=setTimeout(()=>find('aside').textContent='',3500);
}
const cockpit=window.VolvoCockpit;
const embedded=typeof cockpit?.setFullscreen==='function' && typeof cockpit?.closeDrawer==='function';
let expanded=false;
const full=()=>embedded?expanded:!!(document.fullscreenElement||document.webkitFullscreenElement);
window.addEventListener('fjord-layout',e=>{
  if(!embedded)return;
  expanded=e.detail===true;
  sync();
});
if(embedded){
  document.body.classList.add('embedded');
  const close=button('Đóng',()=>cockpit.closeDrawer(),find('nav'));
  close.id='close';
  find('nav').insertBefore(close,find('#full'));
  main.addEventListener('click',e=>{
    const link=e.target.closest('a.link');
    if(!link||link.protocol!=='https:')return;
    e.preventDefault();
    if(link.hostname==='www.youtube.com' && cockpit.openYoutube)cockpit.openYoutube();
    else cockpit.openUrl(link.href,expanded);
  });
}
function sync(){
  const btn=find('#full');
  btn.title=full()?'Thu nhỏ':'Toàn màn hình';
  btn.setAttribute('aria-label',btn.title);
  const path=full()?'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6';
  btn.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="${path}"/></svg>`;
}
find('#full').onclick=async()=>{
  if(embedded){cockpit.setFullscreen(!expanded);return;}
  const root=document.documentElement;
  try{
    if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch{notice('Trình duyệt giới hạn toàn màn hình. Trang đang dùng toàn bộ vùng hiển thị.')}
  sync();
};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync);
document.addEventListener('fullscreenerror',()=>notice('Trình duyệt không cho phép toàn màn hình.'));
const pages=Object.fromEntries(['dash','drums','rhythm-fight','guitar','dance','orbit','tiles','symphony','bricks','defense','race','city','aquarium','koi','snake','blocks','pinball','garden','constellation','rain','prism'].map(id=>[id,'symphony/index.html?app='+id]));
const standalone=id=>id in pages;
function grid(ids){
  const tiles=ids.map(id=>`<a class="tile" href="${standalone(id)?fresh(pages[id]):'#'+id}">${appIcon(id)}<span>${apps[id][0]}</span></a>`);
  main.insertAdjacentHTML('beforeend','<div class="grid apps">'+tiles.join('')+'</div>');
}
function home(){
  main.innerHTML='';
  grid([...new Set([...pins,...Object.keys(groups),'notes','calc'])]);
}
function route(){
  cleanup?.();
  cleanup=null;
  const id=location.hash.slice(1);
  // Built-in games open immediately. Render the cover behind the heading, without a splash delay.
  const isGame=groups.games[2].includes(id);
  document.body.classList.toggle('mini-game',isGame);
  if(isGame) document.body.style.setProperty('--cover','url("'+fresh('art/games/'+id+'-cover.svg')+'")');
  else document.body.style.removeProperty('--cover');
  const known=Object.prototype.hasOwnProperty.call(apps,id);
  document.body.classList.toggle('launcher',!known || Array.isArray(apps[id]?.[2]));
  find('#home').hidden=!known;
  const parent=Object.keys(groups).find(k=>Array.isArray(groups[k][2])&&groups[k][2].includes(id));
  find('#home').href=parent?'#'+parent:'#';
  find('#home').textContent=known?'‹ Trở lại':'FJORD';
  const pin=find('#pin');
  pin.hidden=!known;
  window.scrollTo(0,0);
  if(!known){
    home();
    if(embedded){
      const row=document.createElement('div');
      row.className='native-actions';
      button('Trang chủ',()=>cockpit.goHome(),row);
      button('Nhạc',()=>cockpit.openMusic(),row);
      button('Camera',()=>cockpit.openCamera(),row);
      main.append(row);
    }
    return;
  }
  function refresh(){
    pin.textContent=pins.includes(id)?'★':'☆';
    pin.setAttribute('aria-label',pins.includes(id)?'Bỏ ghim':'Ghim vào trang chủ');
  }
  refresh();
  pin.onclick=()=>{
    pins=pins.includes(id)?pins.filter(k=>k!==id):[...pins,id];
    save('fjord.pins',pins);
    refresh();
  };
  const [name,,items]=apps[id];
  main.innerHTML='<h1>'+name+'</h1>';
  if(standalone(id))return grid([id]);
  if(id==='audio')grid(['prism']);
  if(Array.isArray(items))return grid(items);
  if(items){
    main.insertAdjacentHTML('beforeend','<div class="grid">'+Object.entries(items).map(([title,host])=>
      `<a class="link" href="https://${host}" target="_blank" rel="noopener noreferrer">${title}<span>↗</span></a>`
    ).join('')+'</div>'+(embedded?'':'<p>Đóng thẻ mới để trở về Fjord.</p>'));
    return;
  }
  main.insertAdjacentHTML('beforeend','<section class="panel"></section>');
  cleanup=mounts[id](find('.panel'));
}
window.addEventListener('hashchange',route);
sync();
route();
