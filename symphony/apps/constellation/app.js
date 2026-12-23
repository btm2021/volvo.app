beatFeel.app({
  title:'Tinh Vân · Fjord',
  css:['game.css?v=5','apps/constellation/atlas.css?v=1'],
  html:`
<canvas id="ctSky" aria-hidden="true"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Tinh Vân</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero ctHero">
  <div class="eyebrow">Đài quan trắc &nbsp; / &nbsp; Tinh đồ</div><h1>Tinh Vân</h1>
  <p>Dệt một chòm sao bằng một nét. Chạm sao liền kề, đi hết các đường nhưng không đi lại. Chạm đúng tiếng trống để siết dây và ghi thêm điểm.</p>
  <button id="startChill" class="primary" type="button">Mở tinh đồ <span aria-hidden="true">↗</span></button>
  <small>Chỉ chơi khi xe đã đỗ.</small>
</div></section>
<div id="ctHud" role="region" aria-label="Tinh đồ hiện tại" hidden>
  <div><small id="ctNo"></small><h2 id="ctName"></h2></div>
  <div id="ctCounter"><b id="ctProgress"></b><small id="ctScore"></small></div>
</div>
<div id="ctPlot" role="group" aria-label="Bản đồ sao. Chọn sao liền kề để nối một đường chưa dệt." hidden></div>
<section id="ctBar" aria-label="Điều khiển tinh đồ" hidden>
  <p id="ctHint" role="status" aria-live="polite" aria-atomic="true"></p>
  <div class="ctButtons">
    <button type="button" id="ctUndo" aria-label="Tháo đường vừa dệt">↶ <span>Tháo</span></button>
    <button type="button" id="ctAuto" aria-pressed="false">Tự dệt</button>
    <button type="button" id="ctMusic" aria-controls="deck" aria-expanded="false">♫ <span>Nhạc</span></button>
  </div>
</section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/constellation/game.js?v=1','../music/player.js?v=11']
});
