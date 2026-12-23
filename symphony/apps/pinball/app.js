beatFeel.app({
  title:'Bàn Bi Nảy · Fjord',
  css:['game.css?v=5'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bàn Bi Nảy</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Bàn Bi<span>Nảy</span></h1>
<p>Nghe playlist SoundCloud, máy tự bắn bi và gạt cần, đèn và nấm nảy theo nhạc. Chạm vào màn chơi để ẩn hoặc hiện điều khiển.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; xem AI</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','beat-motion.js?v=1','apps/pinball/game.js?v=3','../music/player.js?v=9']
});
