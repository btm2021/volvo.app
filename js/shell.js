const colors=['#abedce','#ffad96','#a4ceff','#ffda84','#c9baff','#8ddbe4','#ffbdcf','#a6cfff'];
let pins=read('fjord.pins',[]).filter(id=>Object.prototype.hasOwnProperty.call(apps,id));
let cleanup,toast;
function notice(message){
  clearTimeout(toast);
  find('aside').textContent=message;
  toast=setTimeout(()=>find('aside').textContent='',3500);
}
const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
function sync(){
  find('#full').textContent=full()?'⛶ Thu nhỏ':'⛶ Toàn màn hình';
}
find('#full').onclick=async()=>{
  const root=document.documentElement;
  try{
    if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch{notice('Trình duyệt giới hạn toàn màn hình. Trang đang dùng toàn bộ vùng hiển thị.')}
  sync();
};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync);
document.addEventListener('fullscreenerror',()=>notice('Trình duyệt không cho phép toàn màn hình.'));
function grid(ids,title=''){
  if(!ids.length)return;
  if(title)main.insertAdjacentHTML('beforeend','<h2>'+title+'</h2>');
  const tiles=ids.map(id=>{
    const [name,icon,items]=apps[id];
    const tone=colors[Object.keys(apps).indexOf(id)%colors.length];
    const hint=items?'<small>'+Object.keys(items).length+(Array.isArray(items)?' mục':' trang')+'</small>':'';
    return `<a class="tile" href="#${id}"><i aria-hidden="true" style="--tone:${tone}">${icon}</i>${name}${hint}</a>`;
  });
  main.insertAdjacentHTML('beforeend','<div class="grid apps">'+tiles.join('')+'</div>');
}
function home(){
  main.innerHTML='<section class="hero"><time></time><div id="day"></div></section>';
  function update(){
    const date=new Date();
    find('time').textContent=date.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
    find('#day').textContent=date.toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long'});
  }
  update();
  const tick=setInterval(update,1000);
  cleanup=()=>clearInterval(tick);
  grid(pins,'Đã ghim');
  grid([...Object.keys(groups),'notes','calc'].filter(id=>!pins.includes(id)),'Ứng dụng');
  main.insertAdjacentHTML('beforeend','<footer>FJORD · S90 &nbsp; / &nbsp; Dùng khi xe đã đỗ</footer>');
}
function route(){
  cleanup?.();
  cleanup=null;
  const id=location.hash.slice(1);
  const known=Object.prototype.hasOwnProperty.call(apps,id);
  const parent=Object.keys(groups).find(k=>Array.isArray(groups[k][2])&&groups[k][2].includes(id));
  find('#home').href=parent?'#'+parent:'#';
  find('#home').textContent=known?'‹ Trở lại':'FJORD';
  const pin=find('#pin');
  pin.hidden=!known;
  window.scrollTo(0,0);
  if(!known)return home();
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
  if(Array.isArray(items))return grid(items);
  if(items){
    main.insertAdjacentHTML('beforeend','<div class="grid">'+Object.entries(items).map(([title,host])=>
      `<a class="link" href="https://${host}" target="_blank" rel="noopener noreferrer">${title}<span>↗</span></a>`
    ).join('')+'</div><p>Đóng thẻ mới để trở về Fjord.</p>');
    return;
  }
  main.insertAdjacentHTML('beforeend','<section class="panel"></section>');
  cleanup=mounts[id](find('.panel'));
}
window.addEventListener('hashchange',route);
route();
