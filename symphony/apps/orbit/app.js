beatFeel.app({
 title:'Vòng Nhịp · Fjord',
 css:['game.css?v=5','apps/orbit/style.css?v=1'],
 html:`
<canvas id="gameCanvas" tabindex="0" aria-label="Bản đồ quỹ đạo. Chạm vòng khi vành thu khớp, giữ và kéo theo sao trên cung sáng."></canvas>
<header class="or-head"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Vòng Nhịp</strong><button id="orMusic" type="button" hidden aria-controls="deck" aria-expanded="false">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="or-intro"><div class="hero"><small class="or-tag">BẢN ĐỒ THIÊN THỂ · TẬP 01</small><h1>Vòng Nhịp</h1><p>Chạm vì sao đúng lúc vành ngoài khép vào vòng sáng. Nếu có đường nối, đừng nhấc tay: lần theo ngôi sao đến đầu kia.</p><button id="startChill" class="primary">Mở bản đồ <span aria-hidden="true">↗</span></button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<div id="orHud" hidden><span id="orSource">Chờ nhịp bài</span><b id="orScore">0 điểm</b></div>
<section id="orFooter" hidden aria-label="Trạng thái bản nhạc"><p id="orTip" role="status">Đang nghe nhịp.</p><button type="button" id="orMode" aria-pressed="false">Tập không nhạc</button></section><section id="deck" hidden></section>`,
 scripts:['../music/ui.js?v=4','../music/rhythm.js?v=11','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/orbit/game.js?v=1','../music/player.js?v=9']
});
