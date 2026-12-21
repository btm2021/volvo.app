// Shared SoundCloud controls for Prism and Symphony.
document.getElementById('deck').innerHTML=`
<div class="row"><img id="art" alt="" src="../art/sea.webp"><div class="info"><button id="source">SoundCloud ↗</button><div id="title" role="heading" aria-level="1">Đang mở danh sách…</div><small id="artist">Prism</small></div></div>
<div class="row time"><span id="pos">0:00</span><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Vị trí phát"><span id="end">0:00</span></div>
<div class="row transport"><button id="queue" aria-label="Danh sách nhạc">☷</button><button id="prev" aria-label="Bài trước">❮</button><button id="play" class="primary" aria-label="Phát">▶</button><button id="next" aria-label="Bài sau">❯</button><button id="expand" aria-label="Toàn màn hình">⛶</button></div>
<div id="lineup"><div class="row"><b>Danh sách phát</b><small id="total"></small></div><div id="visibleList" class="tracks"></div></div>`;
if(document.querySelector('header #expand'))document.querySelector('#deck #expand').remove();
document.body.insertAdjacentHTML('beforeend',`<dialog id="sheet"><div class="row"><h2>Danh sách</h2><button id="close" aria-label="Đóng">×</button></div>
<form class="row"><input type="url" required id="url" aria-label="Link SoundCloud" placeholder="Dán link SoundCloud"><button class="primary">Mở</button></form>
<input type="search" id="filter" placeholder="Tìm bài hoặc nghệ sĩ" aria-label="Tìm bài"><div id="list" class="tracks"></div><button id="reload">Tải lại danh sách gốc</button></dialog>
<aside hidden><div class="row"><a id="external" rel="noopener noreferrer" target="_blank">Mở SoundCloud ↗</a><button id="dismiss" aria-label="Thu gọn">×</button></div><div id="host"></div></aside>
`);
