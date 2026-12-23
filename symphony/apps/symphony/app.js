beatFeel.app({
  title:'Symphony Evolution · Fjord',
  css:['game.css?v=5','apps/symphony/flight.css?v=1'],
  html:`
<canvas id="gameCanvas" tabindex="0" aria-label="Đường bay ba làn; khi lái tay, chạm một làn hoặc dùng phím 1, 2, 3."></canvas>
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Symphony</strong><button id="flightMode" hidden aria-pressed="false" aria-label="Chuyển từ tự lái sang chọn làn">Tự lái</button><button id="expand" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero">
<div class="eyebrow">Fjord &nbsp; / &nbsp; Arcade &nbsp; 01</div>
<h1>Symphony<span>Evolution</span></h1>
<p>Đón nốt trên ba đường bay: trầm hồi khiên, trung khóa mục tiêu, cao hút chiến lợi phẩm. Đón liên tiếp bốn nốt để bắn tia cộng hưởng. Tự lái hoặc chạm chọn làn.</p>
<button id="startChill" class="primary">▶ &nbsp; Vào trận</button>
<details ${beatFeel.nativeMusic?'hidden':''}><summary>Chơi với nhạc nền hoặc tệp riêng</summary>
<div class="row"><select id="intensitySelect" aria-label="Nhạc nền"><option value="chill">Midnight Drift · 92</option><option value="synth" selected>Neon Horizon · 118</option><option value="electro">Hyper Pulse · 132</option></select>
<input aria-label="Âm lượng" id="volumeSlider" type="range" min="0" max="1" step=".02" value=".55"></div>
<div class="row"><button class="primary" id="startSynthBtn">Xuất kích ↗</button><button id="startUploadBtn">Nhạc riêng</button></div>
</details><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<input id="audioFileInput" hidden type="file" accept="audio/*">${beatFeel.nativeMusic?'':'<audio id="audioElement" loop></audio>'}
<div id="topLeftHud">Khu <b id="sectorText"></b> · Đợt <b id="waveText"></b><br><strong id="scoreText"></strong> &nbsp; ⬡ <span id="scrapText"></span><div id="weaponTierBadge"></div><div id="activeBuffs"></div></div>
<div id="topRightHud">Giáp <b id="hpText"></b><div class="meter"><i id="hpFill"></i></div>Khiên <b id="shieldText"></b><div class="meter"><i id="shieldFill"></i></div>Cấp <b id="levelText"></b> · <span id="xpPct"></span><div class="meter"><i id="xpFill"></i></div></div>
<div id="bossHud" class="opacity-0"><b id="bossName"></b> <span id="bossHpText"></span><div class="meter"><i id="bossHpFill"></i></div></div>
<div id="waveBanner" class="opacity-0">Khu <span id="bannerSector"></span> · Đợt <span id="bannerWave"></span></div>
<div id="bottomHud">
<div class="row song"><div class="eq"><i id="eq1"></i><i id="eq2"></i><i id="eq3"></i><i id="eq4"></i></div><span id="trackTitle"></span><span id="bpmBadge"></span><span id="trackTime"></span></div>
<div id="progressBar"><i id="progressFill"></i></div>
<div class="row"><button id="playPauseBtn" aria-label="Phát hoặc tạm dừng"><span id="playIcon">▶</span><span id="pauseIcon">Ⅱ</span></button><button id="toggleModeBtn"><span id="modeDot"></span><span id="modeLabel">AI</span></button><button id="openHangarBtn">Nhà chứa</button><button id="toggleHudBtn">Ẩn</button></div></div>
<button id="restoreHudBtn" class="opacity-0">HUD</button>
<section class="modal opacity-0" id="hangarOverlay"><div><div class="row"><h2>Nhà chứa · ⬡ <span id="hangarScrap"></span></h2><button id="closeHangarBtn">×</button></div><div id="hangarList"></div></div></section>
<section class="modal opacity-0" id="upgradeOverlay"><div><h2>Chọn nâng cấp · <span id="upgradeCountdown"></span>s</h2><div class="meter"><i id="upgradeTimerBar"></i></div><div id="upgradeCards"></div></div></section>
<section class="modal opacity-0" id="failOverlay"><div><h2>Kết thúc đợt <span id="failWave"></span></h2><p><b id="failScore"></b> điểm · +⬡ <span id="failScrapEarned"></span> · Kho ⬡ <span id="failScrapBank"></span></p><div id="failHangarQuick"></div><button id="redeployBtn" class="primary">Chơi lại · <span id="respawnCountdown"></span>s</button></div></section>
<section id="dropOverlay" class="modal opacity-0">Thả nhạc tại đây</section><div id="toast" class="opacity-0"></div>
<section id="deck" hidden></section>
`,
  scripts:['../music/ui.js?v=4','../music/rhythm.js?v=8','../music/android-output.js?v=4','../deck.js?v=2','music-motion-engine.js?v=1','beat-motion.js?v=1','apps/symphony/flight-score.js?v=1','apps/symphony/game.js?v=corona1','../music/player.js?v=9']
});
