beatFeel.app({
  title:'Piano Flow · Fjord',
  css:['game.css?v=5','apps/piano-flow/piano.css?v=concert-1'],
  html:`<header class="pf-head"><a href="../" aria-label="Kho ứng dụng">‹</a><div class="pf-title"><strong>Piano Flow</strong><small>Chỉ xem khi xe đã đỗ.</small></div><button id="pfMusic" type="button" aria-controls="deck" aria-expanded="true">♫ Nhạc</button><button id="expand" type="button" aria-label="Toàn màn hình">⛶</button></header>
  <main id="pfStage" aria-label="Đàn bốn phím tự biểu diễn. Chạm một làn hoặc dùng A S D F để chơi cùng.">
    <canvas id="pfCanvas" tabindex="0" aria-label="Các nốt trượt xuống bốn phím đàn. Đàn vẫn tự chơi khi không có phổ âm."></canvas>
  </main><section id="deck" aria-label="Trình phát nhạc chung"></section>`,
  // On native hosts the loader substitutes the one shared music remote. On the
  // web the standard toolbar remains opt-in to play; there is no startChill hook.
  scripts:['../music/ui.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1',
    'apps/piano-flow/stage.js?v=concert-1','apps/piano-flow/game.js?v=concert-1',
    '../music/rhythm.js?v=8','../music/android-output.js?v=4','../music/player.js?v=9']
});
