beatFeel.app({
  title:'Thủ Thành · Fjord',
  css:['game.css?v=5','apps/defense/game.css?v=4'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Thủ Thành</strong><b id="statusBar"></b><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">FJORD &nbsp; / &nbsp; BEAT FEEL</div>
<h1>Thủ Thành</h1>
<div id="modes"><button data-battle="story">Chiến dịch</button><button data-battle="endless">Vô tận</button><button data-battle="siege">Săn trùm</button></div>
<p id="rules"></p>
<button id="pilot"></button>
<small class="resonanceGuide">Mỗi 4 tiếng trống tích 1 hiệu lệnh. Chạm đường để chọn điểm chặn, rồi bấm Lệnh trên phách: trầm phá giáp, trung dựng khiên, cao bắn dồn. AI có thể chỉ huy thay bạn.</small>
<button id="startChill" class="primary">Ra trận</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<nav id="battleTools" hidden><button id="battleHome">Chế độ</button><button id="autoBuild">AI bật</button><button id="rallyCommand" type="button" title="Bốn nhịp trống nạp một lệnh; chạm đường để chọn điểm chặn">Lệnh 0/4</button><button id="musicToggle" aria-controls="deck" aria-expanded="false">Nhạc</button><button id="pauseRun">Tạm dừng</button></nav>
<section id="buildMenu" class="veil" hidden><div><div class="shophead"><b id="shopTitle"></b><button id="closeShop" aria-label="Đóng">×</button></div><div id="buildList"></div></div></section>
<section id="leaveBattle" class="veil" hidden><div><h2>Rời trận hiện tại?</h2><p>Bạn sẽ mất vàng và bùa của trận này. Nâng cấp lâu dài vẫn được giữ.</p><button id="stay" class="primary">Ở lại</button> <button id="leave">Chọn chế độ</button></div></section>
<section id="draft" hidden><div class="head"><b>Chọn bùa</b><span id="draftTime"></span></div><div id="cards"></div></section>
<section id="camp" hidden><div class="box"><h2 id="campTitle"></h2><p id="campInfo"></p><div id="campList"></div>
<button id="again" class="primary"></button><button id="changeMode">Đổi chế độ</button><button id="wipe">Xóa tiến trình</button></div></section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2',
    'music-motion-engine.js?v=1','beat-motion.js?v=1','band-resonance.js?v=2','apps/defense/atlas.js?v=1','apps/defense/game.js?v=motion1','../music/player.js?v=11']
});
