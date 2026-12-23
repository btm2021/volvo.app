(() => {
beatFeel.app({
  title:'Piano Flow · Fjord',
  css:['game.css?v=5','apps/piano-flow/piano.css?v=aurora-live-4'],
  html:`<header class="pf-head"><a href="../" aria-label="Kho ứng dụng">‹</a><div class="pf-title"><strong>Piano Flow</strong><small>Chỉ xem khi xe đã đỗ.</small></div><button id="pfMusic" type="button" aria-controls="deck" aria-expanded="true">♫ Nhạc</button><button id="expand" type="button" aria-label="Toàn màn hình">⛶</button></header>
  <main id="pfStage" aria-label="Piano bốn làn tự chơi. Bass đánh phím trầm, giai điệu lướt qua hai phím giữa và âm cao rải phím sáng.">
    <canvas id="pfCanvas" tabindex="0" aria-label="Chạm từng làn hoặc dùng A, S, D, F để hòa vào màn trình diễn tự động."></canvas>
  </main><section id="deck" aria-label="Trình phát nhạc chung"></section>`,
  // Substituted by the existing single native music remote on the car. Opening
  // or leaving this stage never plays, pauses, selects or seeks a native track.
  scripts:['../music/ui.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1',
    'apps/piano-flow/stage.js?v=aurora-live-4','apps/piano-flow/game.js?v=aurora-live-4',
    '../music/rhythm.js?v=8','../music/android-output.js?v=4','../music/player.js?v=9']
});
})();
