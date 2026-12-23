beatFeel.app({
  title:'Đấu Nhịp · Fjord',
  css:['game.css?v=5','apps/rhythm-fight/arena.css?v=2'],
  html:`
<div id="fightWorld" hidden>
  <canvas id="gameCanvas" aria-hidden="true"></canvas>
  <div id="fightHud"><div><small id="fightRound">HIỆP 01/03</small><b id="foeName">Bộ Gõ</b></div><div id="fightMeters"><label>Bạn <meter id="heroHp" min="0" max="4" value="4"></meter></label><label>Giáp <meter id="foeHp" min="0" max="16" value="16"></meter></label></div><div id="fightTotals"><small id="fightSource">Chờ nhịp nhạc</small><b id="fightScore">0</b></div></div>
  <div id="fightKeys"><div id="fightDrive" role="group" aria-label="Cách chơi"><button id="fightAuto" type="button" aria-pressed="true">Tự chơi</button><button id="fightManual" type="button" aria-pressed="false">Chơi tay</button></div><span id="fightAutoCue">Chờ phách nhạc</span><div id="fightHands" hidden role="group" aria-label="Điều khiển trận đấu"><button id="fightHit" type="button" aria-label="Đánh, phím A hoặc mũi tên trái"><i aria-hidden="true">✦</i>Đánh</button><button id="fightEvade" type="button" aria-label="Né, phím D hoặc mũi tên phải"><i aria-hidden="true">»</i>Né</button></div></div>
  <div id="fightEnd" hidden role="status"><strong id="fightResult"></strong><p id="fightSummary"></p><button id="fightAgain" class="primary" type="button">Đấu lại</button></div>
  <button type="button" id="fightRestore" aria-label="Hiện thanh phát">♪</button>
</div>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Đấu Nhịp</strong><button id="fightPractice" hidden type="button" aria-pressed="false">Tập nhịp</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="fightCover"><div class="hero"><div class="eyebrow">Beat Feel &nbsp; / &nbsp; Sàn cộng hưởng</div><h1>Đấu<span>Nhịp</span></h1><p>Tự chơi: xem võ sĩ bắt phách bài đang phát, phá giáp và né sóng của ba robot. Chuyển sang Chơi tay bất cứ lúc nào: ✦ Đánh, » Né; ba động tác đúng phách mở cú xoáy. Nếu chưa có nhạc, bạn có thể chọn Tập nhịp.</p><button id="startChill" class="primary">Vào sàn · Tự chơi</button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/rhythm-fight/draw.js?v=1','apps/rhythm-fight/game.js?v=2','../music/player.js?v=9']
});
