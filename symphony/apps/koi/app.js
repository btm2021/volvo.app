beatFeel.app({
  title:'Hồ Koi · Fjord',
  css:['game.css?v=5','apps/koi/koi.css?v=3'],
  html:`
<canvas id="waterCanvas"></canvas>
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Hồ Koi</strong><button id="bookButton" hidden>Sổ cá</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="book" hidden><div><header><strong id="bookTitle">Sổ cá</strong><button id="bookClose" aria-label="Đóng">×</button></header><ul id="bookList"></ul></div></section>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Hồ<span>Koi</span></h1>
<p>Nhịp trầm dội dưới mặt hồ, đàn koi lượn theo giai điệu và nắng vỡ trên từng gợn nước. Chạm nước để rải mồi, chạm cá để xem tên.</p>
<button id="startChill" class="primary">▶ &nbsp; Bắt đầu câu cá</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/koi/art.js?v=3','apps/koi/water.js?v=current1','apps/koi/game.js?v=current1','../music/player.js?v=10']
});
