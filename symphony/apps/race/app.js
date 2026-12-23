beatFeel.app({
  title:'Đua Đêm · Fjord',
  css:['game.css?v=5','apps/race/shifter.css?v=paddles1'],
  html:`
<canvas id="gameCanvas" aria-label="Đường đua đêm; chạm vào cảnh để đổi chế độ toàn cảnh"></canvas>
<header class="race-header"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Đua Đêm</strong><button type="button" id="raceMusic" aria-controls="deck" aria-expanded="false" hidden>Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Đua Đêm · Hộp số nhịp</div>
<h1>Đua<span>Đêm</span></h1>
<p>Xe tự lách; bạn sang số theo tiếng trống. Ba lần đúng nhịp mở nitro. Âm cao trội thêm khiên, âm trung trội kéo dài turbo. Không có phổ âm? Vẫn sang số tự do.</p>
<button id="startChill" class="primary">Vào đường đua</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="raceShift" hidden aria-label="Hộp số nhịp">
  <div class="race-cluster"><div><strong id="raceGear">Số 1</strong><span class="race-pips" aria-label="Chuỗi số"><i></i><i></i><i></i></span></div><button type="button" id="raceAuto" aria-pressed="false">Tự lái</button></div>
  <button type="button" id="racePaddle"><span>Sang số</span><small id="raceCue">Chạm hoặc nhấn Space</small></button>
  <p id="raceAdvice" role="status">Xe tự giữ làn; bạn điều khiển hộp số.</p>
</section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','band-resonance.js?v=2','apps/race/game.js?v=motion2','../music/player.js?v=9']
});
