beatFeel.app({
  title:'Hồ Koi · Fjord',
  css:['game.css?v=4','apps/koi/koi.css?v=2'],
  html:`
<canvas id="waterCanvas"></canvas>
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Hồ Koi</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<nav id="modes" hidden>
<button data-mode="auto">Tự động</button><button data-mode="view">Ngắm cá</button><button data-mode="fish">Câu cá</button><button data-mode="beat">Theo nhịp</button><button id="bookButton">Sổ cá</button></nav>
<section id="book" hidden><div><header><strong id="bookTitle">Sổ cá</strong><button id="bookClose" aria-label="Đóng">×</button></header><ul id="bookList"></ul></div></section>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Hồ<span>Koi</span></h1>
<p>Ngắm đàn koi bơi theo nhạc, xem người câu thả cần và xem cá đớp mồi đúng phách. Bài nhạc khác nhau gọi lên giống cá khác nhau. Game tự chơi, chạm mặt nước để rải mồi.</p>
<button id="startChill" class="primary">▶ &nbsp; Nghe nhạc &amp; ra hồ</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','apps/koi/art.js?v=2','apps/koi/water.js?v=3','apps/koi/game.js?v=3','../music/player.js?v=9']
});
