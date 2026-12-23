beatFeel.app({
  title:'Mưa Nhạc · Fjord',
  css:['game.css?v=5','apps/rain/rain.css?v=1'],
  html:`
<div id="rainWorld" hidden>
  <img id="rainStreet" src="../art/games/rain-cover.svg" alt="" draggable="false">
  <canvas id="gameCanvas" aria-hidden="true"></canvas>
  <div id="rainZones" role="group" aria-label="Ba vũng nước, chạm khi sóng vừa lan">
    <button type="button" data-rain="0" aria-label="Vũng Trầm, phím A hoặc 1"><span>Trầm</span></button>
    <button type="button" data-rain="1" aria-label="Vũng Trung, phím S hoặc 2"><span>Trung</span></button>
    <button type="button" data-rain="2" aria-label="Vũng Cao, phím D hoặc 3"><span>Cao</span></button>
  </div>
  <button type="button" id="rainRestore" aria-label="Hiện thanh phát và điều khiển">☰</button>
</div>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Mưa Nhạc</strong><div id="rainCard" hidden><span id="rainHint">Tự ngắm</span><b id="rainCount" aria-label="Điểm" hidden>0</b></div><button id="rainMode" hidden type="button">Bắt giọt</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="rainCover"><div class="hero">
<div class="eyebrow">Beat Feel &nbsp; / &nbsp; Hiên phố</div>
<h1>Mưa<span>Nhạc</span></h1><p>Trống gieo giọt lớn, giai điệu tràn xuống mái hiên, âm cao vẽ mưa bụi. Ngắm phố hoặc chạm một trong ba vũng khi vòng nước vừa lan.</p>
<button id="startChill" class="primary">Vào hiên mưa</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/rain/water.js?v=1','apps/rain/game.js?v=1','../music/player.js?v=9']
});
