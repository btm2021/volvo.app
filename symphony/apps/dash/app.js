beatFeel.app({
  title:'Vượt Nhịp · Fjord',
  css:['game.css?v=5','apps/dash/press.css?v=air1'],
  html:`
<main id="dashStage"><canvas id="dashCanvas" tabindex="0" aria-label="Chuyến bay tự động qua miền giấy gấp. Chạm để chiếc diều đổi màu và lượn thêm một nhịp."></canvas>
<div class="flight-caption" aria-hidden="true"><span class="flight-rule"></span><span id="dashPlate">01 / 03</span><i></i><span id="dashChapter">Đồi xếp giấy</span></div>
<small class="flight-park">Chỉ xem khi xe đã đỗ</small></main>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Vượt Nhịp</strong><button id="dashMusic" aria-controls="deck" aria-expanded="false">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/dash/run.js?v=air1','../music/player.js?v=10']
});
