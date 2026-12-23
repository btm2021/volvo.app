beatFeel.app({
  title:'Bàn Bi Nảy · Fjord',
  css:['game.css?v=5','apps/pinball/cabinet.css?v=2'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Bàn Bi Nảy</strong><div id="readout"><b id="points">0</b><span id="runInfo"></span></div><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow"><i></i> FJORD &nbsp; / &nbsp; PINBALL</div>
<h1>Sóng</h1>
<p>Đánh cánh trái hoặc phải theo đèn nhịp. Cánh nạp nhịp sẽ nhắm bi vào ụ sáng; trúng ba lần mở đa bi. Khi nhạc nghỉ, hai cánh vẫn chơi bình thường.</p>
<button id="startChill" class="primary"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M6 3v18l15-9z"/></svg>Vào bàn bi</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<div id="flipperKeys" hidden role="group" aria-label="Điều khiển cánh gạt">
<button type="button" data-flip="0" aria-label="Đánh cánh trái (phím Z)">◀ Trái</button>
<span id="beatMark">Ụ sáng · 0/3</span>
<button type="button" data-flip="1" aria-label="Đánh cánh phải (phím M)">Phải ▶</button>
</div>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','beat-motion.js?v=1','band-resonance.js?v=2','apps/pinball/game.js?v=motion1','../music/player.js?v=9']
});
