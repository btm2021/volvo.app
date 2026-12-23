beatFeel.app({
  title:'Đấu Nhịp · Rạp mặt nạ',
  css:['game.css?v=5','apps/rhythm-fight/arena.css?v=lantern3'],
  html:`
<header id="maskHead"><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Đấu Nhịp</strong><span>Chỉ xem khi xe đã đỗ</span><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<main id="fightWorld"><canvas id="gameCanvas" aria-label="Hai đấu sĩ mặt nạ tự vờn, né và phản đòn. Chạm sàn để trợ thủ đỡ đòn."></canvas>
<div id="fightBill"><i aria-hidden="true">◈</i><div><small id="fightAct">HỒI I</small><b id="fightPlace">Mái ngói cuối chiều</b></div></div>
<span id="fightHint">Chạm để phản đòn</span><button id="fightRestore" type="button" aria-label="Hiện thanh phát">♫</button></main>
<section id="deck"></section>`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=11','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','apps/rhythm-fight/draw.js?v=lantern3','apps/rhythm-fight/game.js?v=lantern3','../music/player.js?v=9']
});
