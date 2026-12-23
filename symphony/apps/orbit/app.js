beatFeel.app({
 title:'Vòng Nhịp · Fjord',
 css:['game.css?v=5','apps/orbit/style.css?v=2'],
 html:`
<canvas id="gameCanvas" tabindex="0" aria-label="Bản đồ quỹ đạo. Chạm vòng khi vành thu khớp, giữ và kéo theo sao trên cung sáng."></canvas>
<header class="or-head"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Vòng Nhịp</strong><button id="orMusic" type="button" hidden aria-controls="deck" aria-expanded="false">Nhạc</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="or-intro"><div class="hero"><small class="or-tag">BẢN ĐỒ THIÊN THỂ · TẬP 01</small><h1>Vòng Nhịp</h1><p>Ở chế độ tự chơi, sao chổi tìm từng vòng và lần theo cung sáng. Chọn <b>Chơi tay</b> để tự chạm khi hai vòng khớp, rồi giữ và kéo đến cuối cung.</p><button id="startChill" class="primary">Mở bản đồ <span aria-hidden="true">↗</span></button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<div id="orHud" hidden><span id="orSource">Chờ nhịp bài</span><div class="or-pilot" role="group" aria-label="Chế độ chơi"><button type="button" id="orAuto" aria-pressed="true">Tự chơi</button><button type="button" id="orHand" aria-pressed="false">Chơi tay</button></div><b id="orScore">0 sao</b></div>
<section id="orFooter" hidden aria-label="Trạng thái bản nhạc"><p id="orTip" role="status">Đang nghe nhịp.</p><button type="button" id="orMode" aria-pressed="false">Tập không nhạc</button></section><section id="deck" hidden></section>`,
 scripts:['../music/ui.js?v=4','../music/rhythm.js?v=11','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/orbit/game.js?v=2','../music/player.js?v=9']
});
