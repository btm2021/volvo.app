beatFeel.app({
  title:'Rắn Neon · Fjord',
  css:['game.css?v=5'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Rắn Neon</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Rắn<span>Neon</span></h1>
<p>Nghe playlist SoundCloud, rắn tăng tốc theo nhịp nhanh, lướt chậm khi nhạc trầm và săn đốm sáng theo tiếng trống. Chạm vào màn chơi để ẩn hoặc hiện điều khiển.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; xem AI</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','apps/snake/game.js?v=3','../music/player.js?v=9']
});
