beatFeel.app({
  title:'Gạch Nhịp · Fjord',
  css:['game.css?v=5','apps/bricks/pads.css?v=1'],
  html:`
<canvas id="gameCanvas"></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Gạch Nhịp</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Beat Feel</div>
<h1>Gạch<span>Nhịp</span></h1>
<p>Bi tự nảy. Gõ ô đang sáng theo tiếng nhạc để phá sâu vào cột gạch. Càng giữ đúng phách, tia càng xuyên xa. Không có nhạc vẫn phá gạch từng viên.</p>
<button id="startChill" class="primary">▶ &nbsp; Vào sân gạch</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<div id="strikePads" hidden role="group" aria-label="Phá gạch theo ba dải âm">
<span id="strikeHint">Gõ một ô để phá gạch</span>
<button type="button" data-strike="0" aria-label="Phá làn trầm (phím A)">Trầm</button><button type="button" data-strike="1" aria-label="Phá làn trung (phím S)">Trung</button><button type="button" data-strike="2" aria-label="Phá làn cao (phím D)">Cao</button>
</div>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','beat-motion.js?v=1','band-resonance.js?v=2','apps/bricks/game.js?v=motion1','../music/player.js?v=9']
});
