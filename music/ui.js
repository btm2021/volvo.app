// The player bar shared by every Beat Feel app. The app runs above it; --dock is its height.
(()=>{
const deck=document.getElementById('deck');
const native=window.beatFeel?.nativeMusic===true;
const paths={
  queue:'M3 5h13v2H3zm0 6h13v2H3zm0 6h9v2H3zm15-6h2v6.2a3 3 0 1 1-2-2.8z',
  prev:'M5 5h2.6v14H5zM19 5.5v13L9 12z',
  next:'M16.4 5H19v14h-2.6zM5 5.5 15 12 5 18.5z',
  play:'M8 5v14l11-7z',pause:'M7 5h3.6v14H7zm6.4 0H17v14h-3.6z',
  hide:'M5 17h14v2.4H5zM6 7.4 7.7 5.7 12 10l4.3-4.3L18 7.4l-6 6z'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const key=(id,label,glyph,cls='')=>'<button id="'+id+'" class="'+cls+'" aria-label="'+label+'">'+icon(glyph)+'</button>';
deck.innerHTML=`
<div class="row now"><img id="art" alt="" src="../art/sea.webp"><div class="info"><div id="title" role="heading" aria-level="1">Đang mở danh sách…</div>
<div class="sub"><small id="artist">${native?'Nhạc trên xe':'SoundCloud'}</small><button id="source">${native?'Mở Nhạc ↗':'SoundCloud ↗'}</button></div></div></div>
<div class="row time"><span id="pos">0:00</span><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Vị trí phát"><span id="end">0:00</span></div>
<div class="row transport">${key('queue','Danh sách nhạc','queue','minor')}${key('prev','Bài trước','prev')}${key('play','Phát','play','primary')}${key('next','Bài sau','next')}${key('hide','Ẩn thanh phát','hide','minor')}</div>
<div id="lineup" hidden><small id="total"></small><div id="visibleList" class="tracks"></div></div>`;
document.body.insertAdjacentHTML('beforeend',`<dialog id="sheet"><div class="row"><h2>Danh sách · <small id="count"></small></h2><button id="close" aria-label="Đóng">×</button></div>
${native?'':'<form class="row"><input type="url" required id="url" aria-label="Link SoundCloud" placeholder="Dán link SoundCloud"><button class="primary">Mở</button></form>'}
<input type="search" id="filter" placeholder="Tìm bài hoặc nghệ sĩ" aria-label="Tìm bài"><div id="list" class="tracks"></div><button id="reload">${native?'Đồng bộ từ ứng dụng Nhạc':'Tải lại danh sách gốc'}</button></dialog>
${native?'':'<aside hidden><div class="row"><a id="external" rel="noopener noreferrer" target="_blank">Mở SoundCloud ↗</a><button id="dismiss" aria-label="Thu gọn">×</button></div><div id="host"></div></aside>'}
`);
const get=id=>document.getElementById(id);
window.dockPlayIcon=on=>{get('play').innerHTML=icon(on?'pause':'play')};
get('queue').addEventListener('click',()=>{get('count').textContent=get('total').textContent});
get('hide').onclick=()=>document.body.classList.add('cinema');
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('cinema')});
// Canvases size themselves to the space left above the bar.
new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--dock',deck.offsetHeight+'px');
  dispatchEvent(new Event('resize'));
}).observe(deck);
})();
