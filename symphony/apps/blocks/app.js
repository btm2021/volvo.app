beatFeel.app({
  title:'Xếp Khối Rơi · Fjord',
  css:['game.css?v=5'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Xếp Khối Rơi</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Xếp Khối<span>Rơi</span></h1>
<p>Khối pha lê rơi theo phách trống. Ánh sáng chạy dọc từng cột theo giai điệu và lấp lánh trên mặt cắt khi âm cao nổi lên. Chạm màn chơi để ẩn hoặc hiện điều khiển.</p>
<button id="startChill" class="primary">▶ &nbsp; Vào bàn xếp hình</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/blocks/game.js?v=press1','../music/player.js?v=9']
});
