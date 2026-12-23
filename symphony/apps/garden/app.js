beatFeel.app({
  title:'Vườn Nhịp · Fjord',
  css:['game.css?v=5','apps/garden/garden.css?v=1'],
  html:`
<canvas id="gameCanvas" aria-label="Ba luống hoa dưới mái nhà kính. Cũng có thể chăm từng luống bằng các nút bên dưới."></canvas>
<header class="garden-head"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Vườn Nhịp</strong><button type="button" id="gardenMusic" hidden aria-expanded="false" aria-controls="deck">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="garden-intro"><div class="hero">
  <div class="overline"><i></i> NHÀ KÍNH · BỘ SƯU TẬP HOA</div>
  <h1>Vườn Nhịp</h1><p>Tiếng trống nuôi tulip. Tiếng hát nuôi cúc. Âm cao đánh thức diên vĩ. Chạm luống vừa sáng để hoa lớn nhanh, rồi ép hoa vào sổ.</p>
  <button type="button" id="startChill" class="primary">Mở nhà kính <span aria-hidden="true">↗</span></button>
  <small>Không có nhạc vẫn có thể tưới tay. Chỉ chơi khi xe đã đỗ.</small>
</div></section>
<section id="gardenFolio" hidden aria-label="Sổ ép hoa">
  <span class="overline">SỔ ÉP HOA</span><b id="gardenCount">0 bông</b><small id="gardenCollection">Tulip 0 · Cúc 0 · Diên vĩ 0</small>
</section>
<section id="gardenControls" hidden aria-label="Chăm vườn">
  <div class="garden-line"><p id="gardenHint" role="status" aria-live="polite">Chọn luống để tưới.</p><button id="gardenAuto" aria-pressed="false">Tự chăm</button></div>
  <div class="seed-beds" role="group" aria-label="Chọn luống, tưới hoặc ép hoa chín">
    <button type="button" id="bed0"><small>TRẦM</small><b>Tulip</b><span></span></button>
    <button type="button" id="bed1"><small>TRUNG</small><b>Cúc ngà</b><span></span></button>
    <button type="button" id="bed2"><small>CAO</small><b>Diên vĩ</b><span></span></button>
  </div>
</section>
<section id="deck" hidden></section>`,
  // Only the shared remote, including on a browser without a bridge. No secondary web
  // player is started just because someone opens a game; offline the garden works by hand.
  scripts:['../music/ui.js?v=4','../music/native-player.js?v=2','../deck.js?v=2','music-motion-engine.js?v=1','apps/garden/game.js?v=1']
});
