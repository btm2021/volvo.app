beatFeel.app({
 title:'Sàn Nhảy · Fjord',
 css:['game.css?v=5','apps/dance/style.css?v=2'],
 html:`
<canvas id="gameCanvas" aria-label="Vũ công phản ứng với âm nhạc và các bước bạn nhập"></canvas>
<header class="dn-head"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Sàn Nhảy</strong><button id="dnMusic" type="button" hidden aria-controls="deck" aria-expanded="false">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="dn-intro"><div class="hero"><small class="dn-tag">CLUB 04 · PHÒNG TẬP VŨ ĐẠO</small><h1>Sàn Nhảy</h1><p>Mặc định vũ công tự lên bài theo nhạc. Muốn nhập vai, chọn <b>Chơi tay</b>, nhập dãy mũi tên rồi chốt khi chấm chạm vạch vàng.</p><button id="startChill" class="primary">Lên sàn <span aria-hidden="true">↗</span></button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<div id="dnHud" hidden><span id="dnSource">Chờ nhịp bài</span><div class="dn-pilot" role="group" aria-label="Chế độ chơi"><button id="dnAuto" type="button" aria-pressed="true">Tự chơi</button><button id="dnHand" type="button" aria-pressed="false">Chơi tay</button></div><b id="dnScore">0 tổ hợp</b></div>
<section id="dnConsole" hidden aria-label="Bàn bước nhảy">
 <div class="dn-phrase"><div id="dnArrows" aria-label="Dãy bước"></div><button type="button" id="dnMode" aria-pressed="false">Tập không nhạc</button></div>
 <div class="dn-runway" aria-hidden="true"><i id="dnDot"></i><i class="dn-line"></i></div>
 <p id="dnTip" role="status"></p>
 <div class="dn-keys"><button type="button" data-step="0" aria-label="Trái">←</button><button type="button" data-step="1" aria-label="Xuống">↓</button><button type="button" data-step="2" aria-label="Lên">↑</button><button type="button" data-step="3" aria-label="Phải">→</button><button type="button" id="dnCommit">Chốt nhịp</button></div>
</section><section id="deck" hidden></section>`,
 scripts:['../music/ui.js?v=4','../music/rhythm.js?v=11','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/dance/game.js?v=2','../music/player.js?v=9']
});
