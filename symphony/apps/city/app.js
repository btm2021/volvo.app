beatFeel.app({
  title:'Phố Nhịp · Fjord',
  css:['game.css?v=5','apps/city/city.css?v=1'],
  html:`
<canvas id="gameCanvas" aria-label="Đường tàu và ba dải ánh sáng của thành phố"></canvas>
<header class="ct-header"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Phố Nhịp</strong><button id="cityMusic" hidden aria-controls="deck" aria-expanded="false">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="city-intro"><div class="hero">
<div class="ct-kicker"><b>PN</b> ĐƯỜNG SẮT ĐÔ THỊ · TUYẾN ĐÊM</div>
<h1>Phố Nhịp<span>Chuyến tàu ánh sáng</span></h1>
<p>Đọc vé, bẻ ghi trái hoặc phải, đưa tàu đến đúng ga. Bấm vé đúng tiếng trầm để ghi thêm điểm. Nhạc thắp đèn phố và nạp vé ánh kim.</p>
<div class="ct-ticket-line" aria-hidden="true"><i></i><span>01</span><i></i><span>02</span><i></i><span>03</span><i></i></div>
<button id="startChill" class="primary">Mở tuyến đêm <span aria-hidden="true">↗</span></button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="cityHud" hidden aria-label="Thông tin chuyến tàu"><div class="ct-ticket"><div class="ct-kicker">VÉ ĐẾN <span id="ctNum"></span></div><b id="ctTarget"></b><small id="ctLeg"></small></div><div class="ct-stats"><span id="ctScore">0 điểm</span><span id="ctSignal">Không có phổ âm</span></div></section>
<section id="cityConsole" hidden aria-label="Bàn điều độ"><p id="ctFeedback" role="status"></p><div class="ct-switches" role="group" aria-label="Chọn hướng tới ga"><button id="ctLeft" aria-pressed="false"><small>↖ GHI TRÁI</small><b></b></button><button id="ctRight" aria-pressed="false"><small>GHI PHẢI ↗</small><b></b></button></div><div class="ct-foot"><button id="ctAuto" aria-pressed="false">Tự lái</button><small id="ctRecord"></small><button id="ctPause" aria-pressed="false">Tạm dừng</button></div></section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=9','../music/android-output.js?v=6','../deck.js?v=2','apps/city/game.js?v=3','../music/player.js?v=11']
});
