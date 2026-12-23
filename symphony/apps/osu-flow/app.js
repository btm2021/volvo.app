(() => {
  'use strict';
  beatFeel.app({
    title:'Orbit Pulse · Fjord',
    css:['game.css?v=5','apps/osu-flow/osu.css?v=orbit-live-4'],
    html:`<header class="os-head"><a href="../" aria-label="Kho ứng dụng">‹</a><div class="os-title"><strong>Orbit Pulse</strong></div><button id="osMusic" type="button" aria-controls="deck" aria-expanded="true">♫ Nhạc</button><button type="button" id="expand" aria-label="Toàn màn hình">⛶</button></header>
    <main id="osStage" aria-label="Những vòng nhạc chuyển động. Sao chổi tự đón từng vòng, lướt qua dải trượt và xoay quanh tâm sáng."><canvas id="osCanvas" tabindex="0" aria-label="Màn trình diễn tự động. Chạm để thêm vệt sáng ở vị trí chọn."></canvas></main>
    <section id="deck" aria-label="Trình phát nhạc chung"></section>`,
    scripts:['../music/ui.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/osu-flow/stage.js?v=orbit-live-4',
      'apps/osu-flow/game.js?v=orbit-live-4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../music/player.js?v=9']
  });
})();
