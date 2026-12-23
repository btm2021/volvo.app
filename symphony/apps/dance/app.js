beatFeel.app({
  title: 'Sàn Nhảy · Fjord',
  css: ['game.css?v=5', 'apps/dance/style.css?v=3'],
  html: `
<canvas id="gameCanvas" tabindex="0" role="button" aria-label="Sân khấu múa lụa. Chạm để ẩn hoặc hiện các nút điều khiển."></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Sàn Nhảy</strong><small>Chỉ xem khi đã đỗ xe</small><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="deck" aria-label="Điều khiển nhạc"></section>`,
  scripts: ['../music/ui.js?v=4','../music/rhythm.js?v=11','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/dance/game.js?v=3','../music/player.js?v=9']
});
