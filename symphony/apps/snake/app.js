beatFeel.app({
  title:'Rắn Neon · Fjord',
  css:['game.css?v=5','apps/snake/rhythm.css?v=silk1'],
  html:`
<canvas id="gameCanvas" tabindex="0" aria-label="Rắn săn mồi. Vuốt hoặc dùng phím mũi tên để rẽ, chạm nốt để chọn đường."></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Rắn Neon</strong><button id="snakeAccent" aria-label="Bắt nhịp trống cho nốt tiếp theo" hidden>♪ Bắt nhịp</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay" class="silkWelcome"><div class="hero">
<div class="eyebrow">Beat Feel &nbsp; / &nbsp; Dải âm</div>
<h1>Rắn<span>Neon</span></h1>
<p>Tiếng trống dội ra từ đầu rắn, giai điệu uốn thân lụa, âm cao làm vảy bắt sáng. Vuốt để lái, chạm nốt để săn, hoặc để rắn tự tìm đường. Bắt phách trống để nhân điểm.</p>
<button id="startChill" class="primary">▶ &nbsp; Vào màn chơi</button>
<small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/snake/silk.js?v=1','apps/snake/game.js?v=silk1','../music/player.js?v=9']
});
