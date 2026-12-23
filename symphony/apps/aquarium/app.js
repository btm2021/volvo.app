beatFeel.app({
  title:'Bể cá đêm · Fjord',
  css:['game.css?v=5','apps/aquarium/aquarium.css?v=1'],
  html:`
<main id="aquascape" aria-label="Hồ thủy sinh tương tác">
  <div id="aqBackdrop" aria-hidden="true"><div class="aq-photo forest"></div><div class="aq-photo stone"></div></div>
  <canvas id="gameCanvas" tabindex="0" aria-label="Chạm để rải mồi, hoặc nhấn Enter. Khi thanh nhạc đang ẩn, chạm để hiện lại."></canvas>
</main>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bể cá đêm</strong><button id="aqInfo" aria-label="Thông tin hồ và tác giả ảnh" aria-haspopup="dialog">ⓘ</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="aq-welcome"><div class="aq-intro">
  <span class="aq-kicker"><i></i> HỒ THỦY SINH &nbsp; / &nbsp; FJORD</span>
  <h1>Bể cá <em>đêm.</em></h1>
  <p>Một nhánh lũa phủ rêu, một đàn cá nhỏ. Thả một nhúm mồi rồi nhìn dòng nước đổi theo bản nhạc.</p>
  <button id="startChill" class="primary">Vào hồ <span aria-hidden="true">→</span></button>
  <small>Chỉ sử dụng khi xe đã đỗ.</small>
</div></section>
<nav id="aqScenes" aria-label="Chọn cảnh hồ" hidden><button type="button" data-zone="0" aria-pressed="true">Rừng lũa</button><button type="button" data-zone="1" aria-pressed="false">Sườn đá</button></nav>
<section id="deck" hidden></section>
<dialog id="aqNotes" aria-labelledby="aqNotesTitle">
  <div class="row"><span class="aq-kicker">SỔ TAY THỦY SINH</span><button type="button" id="aqClose" aria-label="Đóng">×</button></div>
  <h2 id="aqNotesTitle">Trong hồ có gì?</h2>
  <p class="aq-lead">Cá neon, cá tam giác và cá thần tiên bơi ở ba tầng nước. Chạm xuống nước để rải mồi.</p>
  <dl><dt>Âm trầm</dt><dd>Gợn sáng chạy xuống đáy; đám cỏ nghiêng khi sóng đi ngang.</dd><dt>Âm trung</dt><dd>Hai đàn cá thu đội hình, đổi độ cao và lướt theo giai điệu.</dd><dt>Âm cao</dt><dd>Bọt khí nhả khỏi lá, vảy cá và những đốm sáng bắt ánh đèn.</dd></dl>
  <p>Khi không có phổ âm, hồ vẫn sống nhưng không tạo nhịp giả.</p>
  <details><summary>Ảnh hồ &amp; giấy phép</summary><p><a href="https://commons.wikimedia.org/wiki/File:Nature_style_aquascape.png" target="_blank" rel="noopener">Rừng lũa: Duc Viet Bui · IAPLC 2012</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p><p><a href="https://commons.wikimedia.org/wiki/File:Iwagumi_Scape.jpg" target="_blank" rel="noopener">Sườn đá: Moritz Holzinger; bản chỉnh của Dachbewohner</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p><p>Ảnh được thu kích thước, chuyển WebP, lấy khung và phủ tông đêm trong hồ. Mỗi ảnh giữ nguyên giấy phép tương ứng.</p></details>
</dialog>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','band-resonance.js?v=1','apps/aquarium/game.js?v=5','../music/player.js?v=10']
});
