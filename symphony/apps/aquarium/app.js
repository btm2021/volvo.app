beatFeel.app({
  title:'Bể Cá Đêm · Fjord',
  css:['game.css?v=4'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bể Cá Đêm</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Bể Cá<span>Đêm</span></h1>
<p>Cá bơi theo đàn, ăn mồi rơi theo nhịp và lớn dần khi bạn nghe SoundCloud. Càng lặn lâu càng gặp nhiều loài. Chạm vào bể để ẩn hoặc hiện điều khiển.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; ngắm cá</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','beat-motion.js?v=1','apps/aquarium/game.js?v=2','../music/player.js?v=9']
});
