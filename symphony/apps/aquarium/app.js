beatFeel.app({
  title:'Bể cá đêm · Fjord',
  css:['game.css?v=5','apps/aquarium/aquarium.css?v=ravine2'],
  html:`
<main id="aquascape" aria-label="Bể thủy sinh Iwagumi về đêm">
  <picture id="aqScape" aria-hidden="true"><source media="(max-aspect-ratio: 4/5)" srcset="apps/aquarium/assets/ravine-tall.webp"><img alt="" src="apps/aquarium/assets/ravine.webp" decoding="async" fetchpriority="high"></picture>
  <canvas id="gameCanvas" tabindex="0" aria-label="Chạm vào nước để thả thức ăn, hoặc nhấn Enter. Nếu thanh nhạc đang ẩn, chạm để hiện lại."></canvas>
</main>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bể cá đêm</strong><button type="button" id="aqInfo" aria-label="Về bể cá" aria-haspopup="dialog">i</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="aq-welcome" aria-label="Mở bể cá"><div class="aq-plaque">
  <p class="aq-overline">HỒ IWAGUMI</p>
  <h1>Khe đá</h1><p class="aq-caption">Theo đàn neon qua triền đá. Chạm vào mặt nước để rải mồi.</p>
  <button id="startChill" class="primary">Vào hồ <span aria-hidden="true">↗</span></button>
  <small>Chỉ sử dụng khi xe đã đỗ.</small>
</div></section>
<section id="deck" hidden></section>
<dialog id="aqNotes" aria-labelledby="aqNotesTitle">
  <div class="aq-note-head"><h2 id="aqNotesTitle">Bên trong khe đá</h2><button type="button" id="aqClose" aria-label="Đóng">×</button></div>
  <p>Một bể nước ngọt với thảm cây thấp và đá xám kiểu Iwagumi. Cá neon và cá tam giác bơi theo đàn; cá sặc trân châu đi chậm hơn, thường tách khỏi đàn nhỏ.</p>
  <p>Chạm để thả mồi. Khi có phổ âm, mỗi tiếng trầm hắt sáng lên lòng hồ rồi lan dọc sườn đá. Âm trung gom đàn cá, còn dải cao làm đốm sáng trên mặt nước và bọt khí lấp lánh. Khi im nhạc, cá chỉ bơi tự nhiên.</p>
  <details><summary>Ảnh hồ và giấy phép</summary><p><a href="https://commons.wikimedia.org/wiki/File:Iwagumi_Scape.jpg" target="_blank" rel="noopener">Iwagumi Scape</a> của Moritz Holzinger, bản chỉnh của Dachbewohner. Ảnh được bố cục lại và chỉnh màu cho cảnh đêm; ảnh gốc và hai bản chỉnh cùng theo <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. Cá và hiệu ứng là những lớp riêng.</p></details>
</dialog>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/aquarium/game.js?v=ravine-motion1','../music/player.js?v=10']
});
