beatFeel.app({
  title:'Thủ Thành · Fjord',
  css:['game.css?v=5','apps/defense/game.css?v=1'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Thủ Thành</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Thủ<span>Thành</span></h1>
<p>Nghe nhạc và xem AI giữ thành: xây tháp, chọn bùa, ngã rồi mạnh hơn. Chạm vào màn chơi để ẩn hoặc hiện điều khiển.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; xem AI</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="draft" hidden><div class="head"><b>Chọn bùa</b><span id="draftTime"></span></div><div id="cards"></div></section>
<section id="camp" hidden><div class="box"><h2 id="campTitle"></h2><p id="campInfo"></p><div id="campList"></div>
<button id="again" class="primary"></button><button id="wipe">Xóa tiến trình</button></div></section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2',
    'beat-motion.js?v=1','apps/defense/game.js?v=5','../music/player.js?v=9']
});
