beatFeel.app({
  title:'Vượt Nhịp · Fjord',
  css:['game.css?v=5','apps/dash/press.css?v=pilot1'],
  html:`
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Vượt Nhịp</strong><button id="dashMusic" aria-controls="deck" aria-expanded="false" hidden>Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Xưởng gió</div><h1>Vượt<span>Nhịp</span></h1>
<p>Buồm giấy tự nhảy qua nếp gấp vàng, tự hạ dưới cổng xanh đúng phách. Chọn Chơi tay để tự lái ở vạch trắng.</p>
<button type="button" id="startChill" class="primary">Vào đường gió</button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<main id="dashRun" data-pilot="auto" hidden>
<div class="dash-readout"><div><span id="dashSource">Đang nghe nhịp</span><b id="dashHint" role="status">Mở nhạc, hoặc chọn Tập riêng.</b></div><div class="dash-count"><b id="dashScore">0</b><small id="dashCombo">ĐIỂM</small></div></div>
<div id="dashStage"><canvas id="dashCanvas" tabindex="0" aria-label="Đường chạy. Chạm để nhảy, vuốt xuống để trượt; bàn phím dùng mũi tên lên và xuống."></canvas></div>
<div class="dash-inputs">
<div class="dash-modes" role="group" aria-label="Người điều khiển buồm">
<button type="button" id="dashAuto" aria-pressed="true">Tự chơi</button><button type="button" id="dashManual" aria-pressed="false">Chơi tay</button>
</div><div id="dashHands" hidden>
<button id="dashJump" type="button"><span aria-hidden="true">↥</span> Nhảy</button>
<button id="dashSlide" type="button"><span aria-hidden="true">↧</span> Trượt</button></div>
<button id="dashPractice" type="button" aria-pressed="false">Tập riêng</button>
</div></main>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/dash/run.js?v=pilot1','../music/player.js?v=10']
});
