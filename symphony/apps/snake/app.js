beatFeel.app({
  title:'Rắn Neon · Fjord',
  css:['game.css?v=5','apps/snake/rhythm.css?v=1'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Rắn Neon</strong><button id="snakeAccent" aria-label="Bắt nhịp trống cho nốt tiếp theo" hidden>♪ Bắt nhịp</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Rắn<span>Neon</span></h1>
<p>Trống gieo nốt vàng, giai điệu gọi nốt xanh, âm cao gọi nốt hồng. Chạm nốt để chọn đường hoặc vuốt để rẽ. Chạm Bắt nhịp khi nghe trống để nhân điểm nốt sắp ăn; để yên rắn tự săn.</p>
<button id="startChill" class="primary">▶ &nbsp; Vào màn chơi</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','apps/snake/game.js?v=4','../music/player.js?v=9']
});
