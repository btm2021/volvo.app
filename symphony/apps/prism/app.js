beatFeel.app({
  title:'Prism · Fjord',
  css:['apps/prism/player.css?v=8'],
  html:`
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>PRISM</strong><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<main>
<section id="stage" aria-label="Chạm để ẩn hoặc hiện điều khiển, vuốt để đổi cảnh">
<canvas id="mesh"></canvas><canvas hidden id="tunnel"></canvas></section>
<div id="sceneBar" class="row"><button id="left" aria-label="Cảnh trước">‹</button><select id="scene" aria-label="Hiệu ứng"></select><button id="right" aria-label="Cảnh sau">›</button></div>
<section id="deck"></section>
</main>
`,
  scripts:['../music/ui.js?v=4','apps/prism/api.js?v=7','apps/prism/signal.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','apps/prism/visual.js?v=5','apps/prism/direct.js?v=7','../music/player.js?v=9']
});
