/* Three distinct surfaces: leather, rim, bamboo. The SVG faces double as hit targets. */
(() => {
  const face = (type) => {
    const studs=Array.from({length:16},(_,i)=>`<circle cx="${(60+42*Math.cos(i*Math.PI/8)).toFixed(2)}" cy="${(60+42*Math.sin(i*Math.PI/8)).toFixed(2)}" r="1.7"/>`).join('');
    const teeth=Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 60 60)" d="M58 36L60 29l2 7z"/>`).join('');
    const shell=type===0?`<circle class="drShell" cx="60" cy="60" r="48"/><circle class="drSkin" cx="60" cy="60" r="38"/><g class="drPins">${studs}</g><g class="drCut">${teeth}</g><circle class="drInk" cx="60" cy="60" r="12"/><circle class="drLine" cx="60" cy="60" r="19"/>`:
      type===1?`<circle class="drShell" cx="60" cy="60" r="47"/><circle class="drSkin" cx="60" cy="60" r="38"/><circle class="drInk" cx="60" cy="60" r="27"/><circle class="drLine" cx="60" cy="60" r="20"/><g class="drPins">${studs}</g><g class="drCut"><path d="M28 52l8-5-3 9-6 4zm56 13 8-5-3 9-6 4z"/></g>`:
      `<path class="drShell" d="M13 82 45 19q4-7 12-3l9 5q6 4 2 12L37 96q-3 6-10 3l-11-6q-5-3-3-11zm42 0 29-54q4-7 10-4l10 6q5 4 2 9L78 95q-4 7-10 3l-10-5q-6-3-3-11z"/><g class="drSkin"><path d="m23 79 29-56 9 5-29 57zm42 2 25-49 9 5-25 49z"/></g><g class="drLine"><path d="m33 58 16 8m-5-27 15 8m13 15 14 8m-4-28 13 7"/></g>`;
    return `<svg class="drFace" viewBox="0 0 120 120" aria-hidden="true"><g class="drHitFace">${shell}</g></svg>`;
  };
  const pads=['Trống cái','Vành trống','Phách tre'].map((n,i)=>`<button class="drPad p${i}" data-pad="${i}" type="button" aria-label="${n}: ${['Tùng','Cắc','Tách'][i]}. Phím ${'ASD'[i]}">${face(i)}<span class="drVoice">${['Tùng','Cắc','Tách'][i]}</span><small>${n} <kbd>${'ASD'[i]}</kbd></small></button>`).join('');
  beatFeel.app({title:'Trống Đối Đáp · Fjord',css:['game.css?v=5','apps/drums/stage.css?v=auto2'],html:`
<header><a href="../" aria-label="Kho ứng dụng">‹</a><strong>Trống Đối Đáp</strong><div id="drPilot" role="group" aria-label="Cách chơi"><button id="drAuto" type="button" aria-pressed="true">Tự chơi</button><button id="drHand" type="button" aria-pressed="false">Chơi tay</button></div><button id="drMusic" type="button" aria-controls="deck" aria-expanded="false" hidden>♫ Nhạc</button><button id="expand" type="button" aria-label="Toàn màn hình">⛶</button></header>
<section id="welcomeOverlay"><div class="hero drHero"><div class="eyebrow">Sân đình · Bộ gõ</div><h1>Trống Đối Đáp</h1><p>Hai dàn trống đối đáp bên sân đình: bốn phách gọi, bốn phách đáp. Xem dàn trống tự diễn theo nhạc, hoặc chọn Chơi tay để tự gõ Tùng, Cắc, Tách.</p><button id="startChill" type="button" class="primary">Chơi theo nhạc</button><button id="drPracticeStart" type="button">Luyện không cần nhạc</button><small>Chỉ chơi khi xe đã đỗ.</small></div></section>
<main id="drStage" hidden><div id="drBoard">
  <div class="drTop"><div><span id="drSource">Đang tìm phách</span><h2 id="drTitle">Lắng nghe…</h2></div><div class="drStats"><strong id="drPoints">0</strong><small><span id="drUnit">tiếng đáp</span> · <b id="drRound">1/5</b></small></div></div>
  <section class="drInkSheet" aria-label="Câu nhịp"><canvas id="drCrest" aria-hidden="true"></canvas><div class="drScript"><b id="drPhase">SÂN ĐÌNH</b><span id="drCount"></span></div><div id="drPhrase" aria-label="Tám nửa phách của câu gõ"></div></section>
  <div id="drPads" role="group" aria-label="Ba mặt gõ">${pads}</div>
  <footer class="drFoot"><p id="drHint" role="status" aria-live="polite" aria-atomic="true"></p><div class="drActions"><button id="drAgain" type="button" hidden>Chơi vở mới</button><button id="drMode" type="button">Luyện không nhạc</button><button id="drCue" type="button" aria-pressed="false" hidden>Âm gõ: tắt</button></div></footer>
</div></main><section id="deck" aria-label="Trình phát nhạc" hidden></section>`,
    scripts:['../music/ui.js?v=4','../music/rhythm.js?v=10','../music/android-output.js?v=7','../deck.js?v=2','music-motion-engine.js?v=1','rhythm-engine.js?v=1','apps/drums/game.js?v=auto2','../music/player.js?v=11']});
})();
