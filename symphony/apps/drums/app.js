// Opens directly onto the water stage. No chart, mode picker or local audio.
beatFeel.app({title:'Trống Đối Đáp · Fjord',css:['game.css?v=5','apps/drums/stage.css?v=water3'],html:`
<main id="drTheatre" tabindex="0" aria-label="Ba nghệ nhân múa rối tự chơi trống trên mặt nước. Chạm nghệ nhân để mời đánh một tiếng."><canvas id="drWater" aria-hidden="true"></canvas></main>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Trống Đối Đáp</strong><button id="drMusic" type="button" aria-expanded="false" aria-controls="deck">♫ Nhạc</button><button id="expand" type="button" aria-label="Toàn màn hình">⛶</button></header>
<footer id="drCredit"><div><small>THỦY ĐÌNH</small><span id="drAct">Mở hội</span></div><span>Chỉ xem khi xe đã đỗ.</span></footer>
<section id="deck" aria-label="Trình phát nhạc" hidden></section>`,
 scripts:['../music/ui.js?v=4','../music/rhythm.js?v=10','../music/android-output.js?v=7','../deck.js?v=2','music-motion-engine.js?v=1','apps/drums/woodcut.js?v=water3','apps/drums/game.js?v=water3','../music/player.js?v=11']});
