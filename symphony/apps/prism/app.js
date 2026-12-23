beatFeel.app({
  title:'Prism · Fjord',
  css:['game.css?v=5','apps/prism/player.css?v=9'],
  html:`
<main>
  <section id="stage" tabindex="0" aria-label="Visual nhạc Prism. Chạm để ẩn hoặc hiện điều khiển; vuốt ngang để đổi cảnh." aria-keyshortcuts="ArrowLeft ArrowRight Enter Space">
    <canvas id="mesh" aria-hidden="true"></canvas><canvas hidden id="tunnel" aria-hidden="true"></canvas>
  </section>
</main>
<header>
  <a href="../" aria-label="Kho ứng dụng">‹</a>
  <nav id="sceneBar" aria-label="Cảnh Prism">
    <button id="left" aria-label="Cảnh trước">‹</button>
    <div><label for="scene">PRISM</label><select id="scene" aria-label="Hiệu ứng"></select></div>
    <button id="right" aria-label="Cảnh sau">›</button>
  </nav>
  <button id="expand" aria-label="Toàn màn hình">⛶</button>
</header>
<section id="deck" aria-label="Trình phát nhạc"></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=9','../music/android-output.js?v=6','../deck.js?v=2','music-motion-engine.js?v=1','apps/prism/wire.js?v=1','apps/prism/visual.js?v=motion8','../music/player.js?v=11']
});
