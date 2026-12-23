beatFeel.app({
  title:'Bể Cá Đêm · Fjord',
  css:['game.css?v=5'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bể Cá Đêm</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Bể Cá<span>Đêm</span></h1>
<p>Tiếng trống đẩy nước thành vòng sóng. Giai điệu gom đàn cá thành dải lụa; tiếng cao làm rơi mồi lân tinh. Chạm bể để ẩn hoặc hiện thanh nhạc.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; ngắm cá</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','beat-motion.js?v=1','band-resonance.js?v=1','apps/aquarium/game.js?v=4','../music/player.js?v=9']
});
