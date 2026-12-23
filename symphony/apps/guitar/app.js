beatFeel.app({
  title:'Dây Đàn · Fjord',
  css:['game.css?v=5','apps/guitar/recital.css?v=1','apps/guitar/style.css?v=recital-1'],
  html:`<header class="recitalHead"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Dây Đàn</strong><button id="recitalMusic" type="button" aria-controls="deck">♫ Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<main id="recitalStage" aria-label="Đàn guitar sáu dây tự biểu diễn"><canvas id="recitalCanvas" aria-hidden="true"></canvas></main>
<p class="parked">Chỉ xem khi xe đã đỗ.</p><section id="deck" aria-label="Trình phát nhạc chung"></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/guitar/recital.js?v=1','apps/guitar/game.js?v=recital-1','../music/player.js?v=9']
});
