beatFeel.app({
  title:'Dây Đàn · Fjord',
  css:['game.css?v=5','apps/guitar/lane-layout.css?v=2','apps/guitar/style.css?v=1'],
  html:`
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Dây Đàn</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero laneHero">
  <div class="eyebrow">Xưởng dây / 04</div><h1>Dây Đàn</h1><p>Để đàn tự gảy bốn dây theo nhịp bài đang phát. Muốn cầm đàn, chọn Chơi tay: chạm từng dây, vuốt hợp âm và giữ nốt ngân.</p>
  <button id="startChill" class="primary" type="button">Xem đàn tự chơi <span aria-hidden="true">↗</span></button>
  <button id="laneTrain" class="train" type="button">Luyện không cần nhạc</button><small>Chỉ chơi khi xe đã đỗ.</small>
</div></section>
<div id="laneHud" role="region" aria-label="Điểm và trạng thái nhịp" hidden>
  <div><small id="laneRole">Đang tự chơi</small><b id="laneMode">Chờ nhịp từ nhạc</b></div><div><b id="laneScore">0</b><small id="laneChain"></small></div>
</div>
<main id="laneStage" aria-label="Dây Đàn · dùng A, S, D, F hoặc chạm bốn làn" hidden>
  <canvas id="laneCanvas" aria-hidden="true"></canvas>
  <div id="laneKeys" role="group" aria-label="Bốn dây"><button type="button" data-lane="0" aria-label="Dây 1, phím A"><i aria-hidden="true">Ⅰ</i><span aria-hidden="true">A</span></button><button type="button" data-lane="1" aria-label="Dây 2, phím S"><i aria-hidden="true">Ⅱ</i><span aria-hidden="true">S</span></button><button type="button" data-lane="2" aria-label="Dây 3, phím D"><i aria-hidden="true">Ⅲ</i><span aria-hidden="true">D</span></button><button type="button" data-lane="3" aria-label="Dây 4, phím F"><i aria-hidden="true">Ⅳ</i><span aria-hidden="true">F</span></button></div>
</main>
<div id="laneTools" hidden><p id="laneHint" role="status" aria-live="polite">Nhịp dự đoán theo tiếng trống, không phải bản chép của bài.</p>
  <div><span class="laneSwitch" role="group" aria-label="Cách chơi"><button id="laneAuto" aria-pressed="true" type="button">Tự chơi</button><button id="laneManual" aria-pressed="false" type="button">Chơi tay</button></span>
  <button id="lanePractice" aria-pressed="false" type="button">Luyện</button>
  <button id="laneMusic" aria-expanded="false" aria-controls="deck" type="button">♫ Nhạc</button></div>
</div>
<section id="deck" hidden></section>`,
  // Shared remote only: entering or leaving an instrument never starts a second player.
  scripts:['../music/ui.js?v=4','../music/native-player.js?v=3','../deck.js?v=2','music-motion-engine.js?v=1',
    'rhythm-engine.js?v=1','apps/guitar/lane-session.js?v=2','apps/guitar/game.js?v=2']
});
