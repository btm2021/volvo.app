/* =====================================================================
   1. CANVAS HIGH-DPI SETUP
   ===================================================================== */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let width = canvas.clientWidth || window.innerWidth, height = canvas.clientHeight || window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
function resizeCanvas() {
    width = canvas.clientWidth || window.innerWidth; height = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.4, Math.sqrt(1500000 / Math.max(1,width*height)));
    canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/* =====================================================================
   2. UI HELPERS
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const ui = {
    welcomeOverlay: $('welcomeOverlay'), startSynthBtn: $('startSynthBtn'), startUploadBtn: $('startUploadBtn'),
    playPauseBtn: $('playPauseBtn'), playIcon: $('playIcon'), pauseIcon: $('pauseIcon'),
    trackTitle: $('trackTitle'), bpmBadge: $('bpmBadge'), trackTime: $('trackTime'),
    progressBar: $('progressBar'), progressFill: $('progressFill'),
    intensitySelect: $('intensitySelect'), volumeSlider: $('volumeSlider'), audioFileInput: $('audioFileInput'),
    eq1: $('eq1'), eq2: $('eq2'), eq3: $('eq3'), eq4: $('eq4'),
    sectorText: $('sectorText'), waveText: $('waveText'), scoreText: $('scoreText'), scrapText: $('scrapText'),
    hpText: $('hpText'), hpFill: $('hpFill'), shieldText: $('shieldText'), shieldFill: $('shieldFill'),
    levelText: $('levelText'), xpPct: $('xpPct'), xpFill: $('xpFill'), weaponTierBadge: $('weaponTierBadge'), activeBuffs: $('activeBuffs'),
    waveBanner: $('waveBanner'), bannerSector: $('bannerSector'), bannerWave: $('bannerWave'),
    bossHud: $('bossHud'), bossName: $('bossName'), bossHpText: $('bossHpText'), bossHpFill: $('bossHpFill'),
    toggleModeBtn: $('toggleModeBtn'), modeDot: $('modeDot'), modeLabel: $('modeLabel'),
    toggleHudBtn: $('toggleHudBtn'), restoreHudBtn: $('restoreHudBtn'),
    topLeftHud: $('topLeftHud'), topRightHud: $('topRightHud'), bottomHud: $('bottomHud'),
    upgradeOverlay: $('upgradeOverlay'), upgradeCards: $('upgradeCards'), upgradeCountdown: $('upgradeCountdown'), upgradeTimerBar: $('upgradeTimerBar'),
    hangarOverlay: $('hangarOverlay'), hangarScrap: $('hangarScrap'), hangarList: $('hangarList'),
    openHangarBtn: $('openHangarBtn'), closeHangarBtn: $('closeHangarBtn'),
    failOverlay: $('failOverlay'), failWave: $('failWave'), failScore: $('failScore'),
    failScrapEarned: $('failScrapEarned'), failScrapBank: $('failScrapBank'), failHangarQuick: $('failHangarQuick'),
    redeployBtn: $('redeployBtn'), respawnCountdown: $('respawnCountdown'),
    dropOverlay: $('dropOverlay'), toast: $('toast'), audioEl: $('audioElement')
};

let toastTimer = null;
function showToast(msg) {
    ui.toast.textContent = msg; ui.toast.classList.remove('opacity-0');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.add('opacity-0'), 2200);
}
function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

/* =====================================================================
   3. WEB AUDIO API + PROCEDURAL SYNTHWAVE/ELECTRO ENGINE
   ===================================================================== */
let audioCtx = null, analyser = null, masterGain = null, freqData = null, fileSrc = null;
let isPlaying = false, audioMode = 'synth', synthTimer = null, synthStep = 0, synthStart = 0;
const audio = { bass: 0, mid: 0, treble: 0, peak: 0.42, beat: false, lastBeat: 0, measured:false };
const orchestra=window.FjordMusicMotion.create(),spectral=orchestra.frame;
const localSpectrum={bass:0,mid:0,high:0,beat:false,detail:{bands:new Float32Array(40),energy:0}};
function acceptSpectrum(source,dt,nowMs){
    // Read once: the game receives original amplitudes, the scene gets envelopes
    // and transients, and both come from exactly the same audio sample.
    const f=orchestra.update(source,dt,nowMs*.001);
    audio.measured=f.valid;audio.bass=f.rawBass;audio.mid=f.rawMid;audio.treble=f.rawHigh;
    audio.beat=f.beat&&audio.bass>.04;if(audio.beat)audio.lastBeat=nowMs;
}

function initAudio() {
    if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.78;
        masterGain = audioCtx.createGain();
        masterGain.gain.value = Number(ui.volumeSlider.value);
        masterGain.connect(analyser); analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
}
ui.volumeSlider.oninput = () => { if (masterGain) masterGain.gain.value = Number(ui.volumeSlider.value); };

const MODES = {
    chill:   { bpm: 92,  name: 'Midnight Drift' },
    synth:   { bpm: 118, name: 'Neon Horizon' },
    electro: { bpm: 132, name: 'Hyper Pulse' }
};
const bassRoots = [55, 55, 65.41, 65.41, 73.42, 73.42, 49, 65.41];
const arpScale = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63, 293.66, 349.23, 440, 523.25, 440, 349.23, 329.63, 246.94];

function playKick(t, v = 0.85) {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.setValueAtTime(148, t); o.frequency.exponentialRampToValueAtTime(36, t + 0.14);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    o.connect(g); g.connect(masterGain); o.start(t); o.stop(t + 0.35);
}
function playSnare(t, v = 0.22) {
    const len = Math.floor(audioCtx.sampleRate * 0.11);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
    const s = audioCtx.createBufferSource(); s.buffer = buf;
    const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900;
    const g = audioCtx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    s.connect(f); f.connect(g); g.connect(masterGain); s.start(t);
}
function playNote(t, freq, type, dur, vol, cut) {
    const o = audioCtx.createOscillator(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(170, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(masterGain); o.start(t); o.stop(t + dur + 0.02);
}

function startSynth() {
    stopSynth();
    const m = ui.intensitySelect.value || 'synth', cfg = MODES[m];
    const stepMs = (60 / cfg.bpm / 4) * 1000;
    synthStart = audioCtx.currentTime;
    ui.trackTitle.textContent = cfg.name;
    ui.bpmBadge.textContent = `${cfg.bpm} BPM`;
    synthTimer = setInterval(() => {
        if (!isPlaying || audioMode !== 'synth') return;
        const t = audioCtx.currentTime, st = synthStep % 32;
        if (st % 4 === 0) playKick(t, m === 'chill' ? 0.55 : 0.85);
        if (m !== 'chill' && st % 8 === 4) playSnare(t, m === 'electro' ? 0.28 : 0.2);
        if (st % 2 === 0) playNote(t, bassRoots[Math.floor(st / 4) % bassRoots.length], m === 'chill' ? 'triangle' : 'sawtooth', 0.22, 0.2, m === 'chill' ? 260 : 440);
        if (st % 2 === 0 || (m === 'electro' && Math.random() > 0.35)) {
            const mult = (synthStep % 64 > 47) ? 1.5 : 1;
            playNote(t, arpScale[st % arpScale.length] * mult, 'triangle', 0.23, m === 'chill' ? 0.1 : 0.14, 2400);
        }
        synthStep++;
    }, stepMs);
}
function stopSynth() { if (synthTimer) { clearInterval(synthTimer); synthTimer = null; } }

function startChillMode() {
    audioMode = 'cloud';
    autoPilot = true;
    document.body.classList.add('chill');
    $('deck').hidden = false; $('flightMode').hidden = false;
    hideWelcome();
    showBanner();
}
function updateAudio(nowMs,dt) {
    if(audioMode==='cloud'){
        acceptSpectrum(window.fjordOutput?.sample(),dt,nowMs);return;
    }
    if (!analyser || !freqData || !isPlaying) {
        acceptSpectrum(null,dt,nowMs);return;
    }
    // Standalone only: synth or a user-selected file was started explicitly.
    analyser.getByteFrequencyData(freqData);
    const hzPerBin = (audioCtx.sampleRate / 2) / freqData.length;
    let b=0,bc=0,m=0,mc=0,tr=0,tc=0,sum=0;
    const bins=localSpectrum.detail.bands;bins.fill(0);
    for (let i = 0; i < freqData.length; i++) {
        const hz=i*hzPerBin,v=freqData[i]/255,k=Math.min(39,Math.floor(i*40/freqData.length));
        bins[k]=Math.max(bins[k],v);sum+=v*v;
        if (hz >= 20 && hz <= 150) { b += v; bc++; }
        else if (hz > 150 && hz <= 2000) { m += v; mc++; }
        else if (hz > 2000) { tr += v; tc++; }
    }
    const rb = bc ? b / bc : 0, rm = mc ? m / mc : 0, rt = tc ? tr / tc : 0;
    const bassRise = rb - audio.bass;
    localSpectrum.bass=audio.bass*.5+rb*.5;
    localSpectrum.mid=audio.mid*.56+rm*.44;
    localSpectrum.high=audio.treble*.45+rt*.55;
    localSpectrum.detail.energy=Math.sqrt(sum/freqData.length);
    audio.peak=Math.max(audio.peak*.992,localSpectrum.bass);
    localSpectrum.beat=bassRise>.05&&rb>Math.max(.24,audio.peak*.80)&&nowMs-audio.lastBeat>220;
    acceptSpectrum(localSpectrum,dt,nowMs);

    ui.eq1.style.height = `${Math.max(20, Math.min(100, audio.bass * 135))}%`;
    ui.eq2.style.height = `${Math.max(20, Math.min(100, audio.mid * 145))}%`;
    ui.eq3.style.height = `${Math.max(20, Math.min(100, (audio.mid + audio.treble) * 90))}%`;
    ui.eq4.style.height = `${Math.max(20, Math.min(100, audio.treble * 180))}%`;
}

function setPlayUI() {
    ui.playIcon.classList.toggle('hidden', isPlaying);
    ui.pauseIcon.classList.toggle('hidden', !isPlaying);
}
function hideWelcome() {
    ui.welcomeOverlay.style.opacity = '0'; ui.welcomeOverlay.style.pointerEvents = 'none';
    setTimeout(() => ui.welcomeOverlay.style.display = 'none', 500);
}
function playBuiltIn() {
    if (window.beatFeel?.nativeMusic) return;
    initAudio(); if (audioMode === 'file') ui.audioEl.pause();
    audioMode = 'synth'; isPlaying = true; hideWelcome(); startSynth(); setPlayUI();
    showBanner();
}
function loadFile(file) {
    if (window.beatFeel?.nativeMusic || audioMode === 'cloud') return;
    if (!file) return;
    initAudio(); stopSynth();
    if (ui.audioEl.src) URL.revokeObjectURL(ui.audioEl.src);
    ui.audioEl.src = URL.createObjectURL(file);
    if (!fileSrc) { fileSrc = audioCtx.createMediaElementSource(ui.audioEl); fileSrc.connect(masterGain); }
    audioMode = 'file'; isPlaying = true;
    const name = file.name.replace(/\.[^/.]+$/, '');
    ui.trackTitle.textContent = name; ui.bpmBadge.textContent = 'AUDIO';
    hideWelcome();
    ui.audioEl.play().then(() => { setPlayUI(); showToast(`Playing: ${name}`); showBanner(); }).catch(() => {playBuiltIn();showToast('Không đọc được tệp, đang dùng nhạc nền')});
}
function togglePlay() {
    if (window.beatFeel?.nativeMusic || audioMode === 'cloud') { $('play').click(); return; }
    if (!audioCtx) { playBuiltIn(); return; }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    isPlaying = !isPlaying;
    if (audioMode === 'synth') isPlaying ? startSynth() : stopSynth();
    else isPlaying ? ui.audioEl.play() : ui.audioEl.pause();
    setPlayUI();
}

ui.startSynthBtn.onclick = playBuiltIn;
ui.startUploadBtn.onclick = () => ui.audioFileInput.click();
ui.playPauseBtn.onclick = togglePlay;
document.addEventListener('visibilitychange',()=>{if(document.hidden && !window.beatFeel?.nativeMusic && audioMode!=='cloud' && isPlaying)togglePlay()});
let manualLane=1;
const laneFraction=n=>.20+.30*n;
const setLane=x=>{manualLane=Math.max(0,Math.min(2,Math.round((x/Math.max(1,width)-.20)/.30)))};
$('flightMode').onclick=()=>{
    autoPilot=!autoPilot;
    if(!autoPilot)setLane(ship.x);
    const btn=$('flightMode');
    btn.textContent=autoPilot?'Tự lái':'Chọn làn';
    btn.setAttribute('aria-pressed',String(!autoPilot));
    btn.setAttribute('aria-label',autoPilot?'Chuyển sang chọn làn':'Bật tự lái');
};
canvas.addEventListener('click',e=>{
    if(audioMode!=='cloud')return;
    if(!autoPilot&&!document.body.classList.contains('cinema'))setLane(e.clientX);
    else document.body.classList.toggle('cinema');
});
canvas.addEventListener('pointerdown',e=>{mx=e.clientX;my=e.clientY;ptrActive=true});
ui.intensitySelect.onchange = () => { if (audioMode === 'synth' && isPlaying) startSynth(); };
ui.audioFileInput.onchange = (e) => e.target.files?.[0] && loadFile(e.target.files[0]);
ui.progressBar.onclick = (e) => {
    if (audioMode !== 'file' || !isFinite(ui.audioEl.duration)) return;
    const r = ui.progressBar.getBoundingClientRect();
    ui.audioEl.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * ui.audioEl.duration;
};
let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); if (window.beatFeel?.nativeMusic) return; dragDepth++; ui.dropOverlay.classList.remove('opacity-0', 'pointer-events-none'); });
window.addEventListener('dragleave', (e) => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; ui.dropOverlay.classList.add('opacity-0', 'pointer-events-none'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
    e.preventDefault(); dragDepth = 0; ui.dropOverlay.classList.add('opacity-0', 'pointer-events-none');
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith('audio/')) loadFile(f);
});

/* =====================================================================
   4. PERSISTENT HANGAR META-PROGRESSION
   ===================================================================== */
const SAVE_KEY = 'symphony_evo_v3_meta';
let meta = JSON.parse('{"scrap":0,"hull":0,"firepower":0,"shield":0,"magnet":0}');
try { Object.assign(meta, JSON.parse(localStorage.getItem(SAVE_KEY))) } catch {}
function saveMeta() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(meta)); } catch {} }

const HANGAR_ITEMS = [
    { key: 'hull',      label: 'Hull Armor', desc: '+20 Max HP',          base: 30 },
    { key: 'firepower', label: 'Firepower',  desc: '+15% Weapon DMG',     base: 40 },
    { key: 'shield',    label: 'Aegis Cap',  desc: '+15 Max Shield',      base: 35 },
    { key: 'magnet',    label: 'Attractor',  desc: '+40 Magnet Range',    base: 25 }
];
const getCost = (item) => Math.floor(item.base * Math.pow(1.6, meta[item.key] || 0));
function buyMeta(key) {
    const item = HANGAR_ITEMS.find(i => i.key === key), cost = getCost(item);
    if (meta.scrap < cost) { showToast('Not enough Scrap'); return; }
    meta.scrap -= cost; meta[key] = (meta[key] || 0) + 1;
    saveMeta(); renderHangar(); showToast(`${item.label} → Lv.${meta[key]}`);
}
window.buyMeta = buyMeta;
function renderHangar() {
    ui.scrapText.textContent = meta.scrap.toLocaleString();
    ui.hangarScrap.textContent = meta.scrap.toLocaleString();
    ui.failScrapBank.textContent = meta.scrap.toLocaleString();
    ui.hangarList.innerHTML = HANGAR_ITEMS.map(item => {
        const c = getCost(item), ok = meta.scrap >= c;
        return `<div class="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between">
            <div>
                <div class="text-sm font-semibold text-white">${item.label} <span class="text-sky-300 font-mono-num text-xs">Lv.${meta[item.key] || 0}</span></div>
                <div class="text-[11px] text-slate-400">${item.desc}</div>
            </div>
            <button onclick="buyMeta('${item.key}')" class="px-3 py-1.5 rounded-lg text-xs font-mono-num font-bold ${ok ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-white/10 text-slate-500 cursor-not-allowed'}">⬡ ${c}</button>
        </div>`;
    }).join('');
    ui.failHangarQuick.innerHTML = HANGAR_ITEMS.map(item => {
        const c = getCost(item), ok = meta.scrap >= c;
        return `<button onclick="buyMeta('${item.key}')" class="rounded-xl p-2 border text-left transition-all ${ok ? 'bg-amber-400/15 border-amber-400/40 text-amber-200 hover:bg-amber-400/25' : 'bg-white/5 border-white/10 text-slate-500'}">
            <div class="text-[11px] font-bold">${item.label} <span class="font-mono-num text-[10px]">Lv.${meta[item.key] || 0}</span></div>
            <div class="text-[10px] font-mono-num">⬡ ${c}</div>
        </button>`;
    }).join('');
}

/* =====================================================================
   5. GAME STATE, ENTITIES & TERRAIN
   ===================================================================== */
const WEAPON_NAMES = ['Pulse Twin', 'Prism Fan', 'Homing Arcs', 'Orbital Drones', 'Harmonic Beam'];
const BOSS_LIST = [
    { name: 'CHRONO MOTHERSHIP', hue: 342 },
    { name: 'SOLAR WEAVER',      hue: 28 },
    { name: 'ECLIPSE LEVIATHAN', hue: 274 }
];
const ITEM_TYPES = {
    hp:  { label: 'HP',  color: '#34d399' },
    ovr: { label: 'OVR', color: '#fb923c' },
    mag: { label: 'MAG', color: '#22d3ee' },
    emp: { label: 'EMP', color: '#c084fc' },
    box: { label: 'BOX', color: '#facc15' }
};

let gameState = 'playing', autoPilot = true, hudVisible = true;
let wave = 1, waveKills = 0, waveTarget = 12, score = 0;
let slowMo = 1, hitStop = 0, shake = 0, hue = 222, gridScroll = 0;
let upgradeChoices = [], upgradeTimer = 0, respawnTimer = 0;
let activeBoss = null, bossSpawnedForWave = false, bannerTimer = null;

function showBanner() {
    const sec = Math.ceil(wave / 2);
    ui.bannerSector.textContent = sec; ui.bannerWave.textContent = wave;
    ui.waveBanner.classList.remove('opacity-0');
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => ui.waveBanner.classList.add('opacity-0'), 2200);
}

const ship = {
    x: width / 2, y: height * 0.74, vx: 0, vy: 0, radius: 14, angle: 0,
    hp: 120, maxHp: 120, shield: 50, maxShield: 50, shieldDelay: 0,
    xp: 0, xpNext: 65, level: 1, weaponTier: 1, drones: 0,
    mods: { shield: 1, magnet: 0, overclock: 0, aegis: 0 },
    fireCd: 0, droneCd: 0, beamTimer: 0, beamCd: 0, aegisCd: 0, flash: 0,
    ovrTimer: 0, magTimer: 0, trail: [], aiX: width / 2, aiY: height * 0.74, aiTimer: 0
};

const stars = Array.from({ length: 86 }, (_, i) => ({
    x: Math.random() * width, y: Math.random() * height,
    layer: i % 3, size: (i % 3) * 0.5 + 0.65, speed: (i % 3) * 0.55 + 0.35, phase: Math.random() * 6.28
}));
// Faceted parallax asteroids & orbital station silhouettes
const asteroids = Array.from({ length: 11 }, (_, i) => {
    const sides = 6 + (i % 4), verts = [];
    for (let v = 0; v < sides; v++) verts.push(0.68 + Math.random() * 0.38);
    return {
        x: Math.random() * width, y: Math.random() * height,
        r: 18 + Math.random() * 34, speed: 0.35 + Math.random() * 0.65,
        rot: Math.random() * 6.28, rotSpd: (Math.random() - 0.5) * 0.006,
        verts, isDebris: i % 4 === 0
    };
});

const bullets = [], enemyBullets = [], enemies = [], pickups = [], waves = [], particles = [], popups = [];

function addPopup(x, y, text, color = '#fff', size = 11) {
    if (popups.length > 32) popups.shift();
    popups.push({ x, y, text, color, size, life: 1, vy: -1.1 });
}
function addParticles(x, y, pHue, count, spd = 1) {
    for (let i = 0; i < count; i++) {
        if (particles.length >= 180) break;
        const a = Math.random() * 6.28, v = (1.2 + Math.random() * 4.8) * spd;
        particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.018 + Math.random() * 0.025, size: 1.5 + Math.random() * 3, hue: pHue + (Math.random() - 0.5) * 32 });
    }
}
function addWave(x, y, wHue, maxR, lw = 2) { waves.push({ x, y, r: 8, maxR, life: 1, hue: wHue, lw }); }

function resetRun() {
    ship.maxHp = 120 + (meta.hull || 0) * 20; ship.hp = ship.maxHp;
    ship.maxShield = 50 + (meta.shield || 0) * 15; ship.shield = ship.maxShield;
    ship.x = width / 2; ship.y = height * 0.74; ship.vx = 0; ship.vy = 0;
    ship.xp = 0; ship.xpNext = 65; ship.level = 1; ship.weaponTier = 1; ship.drones = 0;
    ship.mods = { shield: 1, magnet: 0, overclock: 0, aegis: 0 };
    ship.fireCd = 0; ship.droneCd = 0; ship.beamTimer = 0; ship.beamCd = 0;
    ship.aegisCd = 0; ship.flash = 0; ship.ovrTimer = 0; ship.magTimer = 0; ship.trail = [];
    wave = 1; waveKills = 0; waveTarget = 12; score = 0; flight.reset();
    slowMo = 1; hitStop = 0; shake = 0; activeBoss = null; bossSpawnedForWave = false;
    enemies.length = 0; bullets.length = 0; enemyBullets.length = 0; pickups.length = 0; waves.length = 0; popups.length = 0;
    ui.bossHud.classList.add('opacity-0');
    ui.failOverlay.classList.add('opacity-0', 'pointer-events-none');
    ui.upgradeOverlay.classList.add('opacity-0', 'pointer-events-none');
    gameState = 'playing'; renderHangar(); showBanner();
}
const dmgMult = () => 1 + (meta.firepower || 0) * 0.15 + (ship.weaponTier - 1) * 0.28;

function buildUpgrades() {
    const pool = [];
    if (ship.weaponTier < 5) {
        const n = ship.weaponTier + 1;
        pool.push({
            tag: `WEAPON TIER ${n}`, title: WEAPON_NAMES[n - 1],
            desc: n === 2 ? 'Spread plasma fan with wing pods' : n === 3 ? 'Tracking light arcs with ribbons' : n === 4 ? 'Unlock orbiting weapon drones' : 'Bass-driven Harmonic Beam cannon',
            color: 'text-sky-300', icon: '⚡',
            apply: () => { ship.weaponTier = n; if (n === 4 && ship.drones < 1) ship.drones = 1; }
        });
    }
    if (ship.drones < 3 && ship.weaponTier >= 3) {
        pool.push({ tag: 'DRONE BAY', title: `Orbital Drone +1`, desc: `Deploy satellite (${ship.drones + 1}/3)`, color: 'text-indigo-300', icon: '◈', apply: () => ship.drones++ });
    }
    const mods = [
        ['shield', 'Aegis Matrix', '+30 Max Shield & faster regen', 'text-cyan-300', '◇'],
        ['magnet', 'Gravity Coil', '+55 Pickup magnet radius', 'text-violet-300', '◎'],
        ['overclock', 'Tempo Overclock', 'Higher fire rate on treble peaks', 'text-amber-300', '▲'],
        ['aegis', 'Emergency EMP', 'Auto-clear bullets at low HP', 'text-rose-300', '✦']
    ];
    for (const [k, t, d, c, ic] of mods) {
        if (ship.mods[k] < 5) pool.push({ tag: `MODULE LV.${ship.mods[k] + 1}`, title: t, desc: d, color: c, icon: ic, apply: () => { ship.mods[k]++; if (k === 'shield') { ship.maxShield += 30; ship.shield = ship.maxShield; } } });
    }
    pool.push({ tag: 'REPAIR', title: 'Full Restoration', desc: 'Restore 50% Hull & full Shield', color: 'text-emerald-300', icon: '+', apply: () => { ship.hp = Math.min(ship.maxHp, ship.hp + ship.maxHp * 0.5); ship.shield = ship.maxShield; } });
    pool.sort(() => Math.random() - 0.5);
    return pool.slice(0, 3);
}

function triggerLevelUp() {
    ship.level++; ship.xp -= ship.xpNext; ship.xpNext = Math.floor(ship.xpNext * 1.35 + 25);
    addWave(ship.x, ship.y, 210, 210, 2.5);
    upgradeChoices = buildUpgrades();
    if (audioMode === 'cloud') {
        upgradeChoices[0]?.apply();
        return;
    }
    upgradeTimer = 5; gameState = 'upgrading';
    ui.upgradeCountdown.textContent = '5'; ui.upgradeTimerBar.style.width = '100%';
    ui.upgradeCards.innerHTML = upgradeChoices.map((u, i) => `
        <button data-i="${i}" class="upgrade-card glass rounded-2xl p-4 text-left border border-white/15">
            <div class="flex justify-between items-center mb-2">
                <span class="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-base ${u.color}">${u.icon}</span>
                <span class="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/10 text-slate-300">[${i + 1}]</span>
            </div>
            <div class="text-[9px] font-mono-num font-semibold tracking-wider ${u.color} mb-0.5">${u.tag}</div>
            <div class="text-sm font-bold text-white mb-1">${u.title}</div>
            <div class="text-[11px] text-slate-300 leading-snug">${u.desc}</div>
        </button>`).join('');
    ui.upgradeCards.querySelectorAll('button').forEach(b => b.onclick = () => pickUpgrade(Number(b.dataset.i)));
    ui.upgradeOverlay.classList.remove('opacity-0', 'pointer-events-none');
}
function pickUpgrade(i) {
    const c = upgradeChoices[i] || upgradeChoices[0];
    if (c) { c.apply(); showToast(`Equipped: ${c.title}`); }
    ui.upgradeOverlay.classList.add('opacity-0', 'pointer-events-none');
    gameState = 'playing';
}

function spawnBoss() {
    const def = BOSS_LIST[((wave / 2 - 1) | 0) % BOSS_LIST.length];
    const hp = 320 + wave * 130;
    activeBoss = {
        name: def.name, hue: def.hue, x: width / 2, y: -120, targetY: Math.max(130, height * 0.21),
        hp, maxHp: hp, radius: 54, angle: 0, shootCd: 1.2, flash: 0,
        laserCharge: 0, laserActive: 0, laserCd: 4.5, laserX: width / 2
    };
    ui.bossName.textContent = activeBoss.name;
    ui.bossHud.classList.remove('opacity-0');
    showToast(`WARNING: ${activeBoss.name}`);
    shake = 9;
}

function spawnEnemy() {
    const types = wave >= 3 ? ['scout', 'weaver', 'charger', 'cruiser'] : ['scout', 'weaver', 'charger'];
    const type = types[Math.floor(Math.random() * types.length)];
    const hp = (type === 'cruiser' ? 11 : type === 'charger' ? 4.5 : 3) * (1 + (wave - 1) * 0.22);
    enemies.push({
        x: 45 + Math.random() * (width - 90), y: -34,
        vx: (Math.random() - 0.5) * 1.1, vy: (type === 'charger' ? 2.7 : type === 'cruiser' ? 0.9 : 1.55) + audio.mid * 1.1,
        size: type === 'cruiser' ? 25 : type === 'weaver' ? 18 : 15,
        type, hp, maxHp: hp, angle: 0, hue: (hue + 145 + Math.random() * 40) % 360,
        shootCd: 1.1 + Math.random() * 1.2, flash: 0
    });
}

function dropLoot(x, y, isBoss = false) {
    for (let i = 0; i < (isBoss ? 12 : 1); i++) {
        pickups.push({ kind: 'xp', x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 2.4, vy: -1 + Math.random() * 1.4, val: 16, size: 5.5, life: 12 });
    }
    if (isBoss || Math.random() < 0.52) {
        pickups.push({ kind: 'scrap', x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 2, vy: -1.2, val: isBoss ? 32 : 5, size: 6, life: 12 });
    }
    if (isBoss || Math.random() < 0.14) {
        const pool = isBoss ? ['box', 'hp', 'ovr'] : ['hp', 'ovr', 'mag', 'emp', 'box'];
        pickups.push({ kind: 'item', item: pool[Math.floor(Math.random() * pool.length)], x, y, vx: (Math.random() - 0.5) * 1.2, vy: 0.9, size: 15, life: 14 });
    }
}

/* =====================================================================
   6. FALLIBLE AI AUTO-PILOT & INPUT
   ===================================================================== */
const keys = {}; let mx = width / 2, my = height * 0.74, ptrActive = false;
window.addEventListener('keydown', (e) => {
    if ($('sheet').open || e.target.matches('input,select')) return;
    if (audioMode === 'cloud') {
        if(!autoPilot && /^Digit[123]$/.test(e.code)) {manualLane=Number(e.code.slice(-1))-1;return;}
        if(!autoPilot && (e.code==='ArrowLeft'||e.code==='ArrowRight')) {e.preventDefault();manualLane=Math.max(0,Math.min(2,manualLane+(e.code==='ArrowLeft'?-1:1)));return;}
        if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); togglePlay(); }
        return;
    }
    keys[e.code] = true;
    if (e.code === 'KeyH') toggleHud();
    if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); togglePlay(); }
    if (gameState === 'upgrading' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) pickUpgrade(Number(e.code.slice(-1)) - 1);
});
window.addEventListener('keyup', (e) => keys[e.code] = false);
canvas.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; ptrActive = true; });
canvas.addEventListener('touchmove', (e) => { if (e.touches[0]) { mx = e.touches[0].clientX; my = e.touches[0].clientY; ptrActive = true; } }, { passive: true });

function runAI(dt, sec) {
    ship.aiTimer -= dt;
    if (ship.aiTimer <= 0) {
        ship.aiTimer = 0.085 + Math.random() * 0.085;
        let fx = (Math.random() - 0.5) * 1.7, fy = (Math.random() - 0.5) * 1.2;
        for (const b of enemyBullets) {
            const dx = ship.x - b.x, dy = ship.y - b.y, d = Math.hypot(dx, dy);
            if (d < 125 && d > 1) { const w = Math.pow((125 - d) / 125, 1.7) * 2.8; fx += (dx / d) * w; fy += (dy / d) * w; }
        }
        // Dodge boss telegraph beam imperfectly
        if (activeBoss && activeBoss.laserCharge > 0 && Math.abs(ship.x - activeBoss.laserX) < 52) {
            fx += ship.x < activeBoss.laserX ? -3.4 : 3.4;
        }
        let bestP = null, bestD = 340;
        for (const p of pickups) {
            const d = Math.hypot(p.x - ship.x, p.y - ship.y) * (p.kind === 'item' ? 0.42 : 1);
            if (d < bestD) { bestD = d; bestP = p; }
        }
        // Commit to the most urgent reachable note, but keep dodging bullets and the boss.
        let next=null,soon=Infinity;
        for(const n of flight.notes){
            const rise=ship.y/height-n.y;
            if(rise<-.035)continue;
            const eta=rise/n.velocity;
            const distance=Math.abs(width*laneFraction(n.lane)-ship.x);
            if(distance>58+Math.max(0,eta)*345 || eta>=soon)continue;
            next=n;soon=eta;
        }
        if(next){
            const dx=width*laneFraction(next.lane)-ship.x;
            fx+=dx*.033;fy+=(height*.74-ship.y)*.017;
        }
        if (bestP && !next) { fx += (bestP.x - ship.x) * 0.016; fy += (bestP.y - ship.y) * 0.016; }
        const aimX = activeBoss ? activeBoss.x + Math.sin(sec * 1.1) * 95 : width * 0.5 + Math.sin(sec * 0.7) * (width * 0.26);
        const aimY = height * 0.74 + Math.cos(nowMsSec(sec)) * 26;
        fx += (aimX - ship.x) * 0.006; fy += (aimY - ship.y) * 0.006;
        if (ship.x < 56) fx += 2.2; if (ship.x > width - 56) fx -= 2.2;
        if (ship.y < height * 0.46) fy += 1.6; if (ship.y > height - 108) fy -= 2.2;
        ship.aiX = ship.x + fx * 66; ship.aiY = ship.y + fy * 66;
    }
    ship.vx = ship.vx * 0.85 + (ship.aiX - ship.x) * 0.04;
    ship.vy = ship.vy * 0.85 + (ship.aiY - ship.y) * 0.04;
    const maxV = 6.4 + audio.bass * 1.8, v = Math.hypot(ship.vx, ship.vy);
    if (v > maxV) { ship.vx = (ship.vx / v) * maxV; ship.vy = (ship.vy / v) * maxV; }
}
const nowMsSec = (s) => s * 0.85;

function fireWeapons() {
    const tier = ship.weaponTier, dmg = dmgMult();
    bullets.push(
        { x: ship.x - 11, y: ship.y - 14, vx: 0, vy: -16, hue: 192, size: 3.4, dmg, trail: [] },
        { x: ship.x + 11, y: ship.y - 14, vx: 0, vy: -16, hue: 192, size: 3.4, dmg, trail: [] }
    );
    if (tier >= 2) {
        const angs = audio.bass > 0.52 ? [-0.3, -0.15, 0.15, 0.3] : [-0.22, 0.22];
        for (const a of angs) bullets.push({ x: ship.x, y: ship.y - 10, vx: Math.sin(a) * 12.5, vy: -Math.cos(a) * 14.5, hue: 222, size: 3, dmg: dmg * 0.85, trail: [] });
    }
    if (tier >= 3 && Math.random() < 0.72) {
        bullets.push({ x: ship.x + (Math.random() - 0.5) * 20, y: ship.y - 6, vx: (Math.random() - 0.5) * 5, vy: -9, hue: 46, size: 3.6, dmg: dmg * 1.35, homing: true, trail: [] });
    }
    if (tier >= 5 && audio.bass > 0.52 && ship.beamCd <= 0) {
        ship.beamTimer = 0.65; ship.beamCd = 2.8; shake = Math.max(shake, 5);
    }
}

function hurtShip(amount) {
    if (gameState !== 'playing' || ship.flash > 0.15) return;
    ship.shieldDelay = 2.6; ship.flash = 0.3; hitStop = 0.04; shake = Math.min(13, 5 + amount * 0.25);
    if (ship.shield > 0) {
        const abs = Math.min(ship.shield, amount); ship.shield -= abs; amount -= abs;
        addWave(ship.x, ship.y, 198, 52, 2);
    }
    if (amount > 0) { ship.hp -= amount; addParticles(ship.x, ship.y, 350, 14, 1.1); }
    if (ship.mods.aegis > 0 && ship.hp > 0 && ship.hp < ship.maxHp * 0.35 && ship.aegisCd <= 0) {
        ship.aegisCd = 10; enemyBullets.length = 0; addWave(ship.x, ship.y, 285, 360, 4); showToast('Aegis EMP triggered!');
    }
    if (ship.hp <= 0) { ship.hp = 0; triggerFail(); }
}

function triggerFail() {
    gameState = 'failed'; slowMo = 0.25; respawnTimer = 5; shake = 15;
    addParticles(ship.x, ship.y, 350, 55, 2.1); addParticles(ship.x, ship.y, 200, 32, 1.5);
    addWave(ship.x, ship.y, 350, 280, 4);
    const bonus = Math.max(10, wave * 7 + Math.floor(score / 320));
    meta.scrap += bonus; saveMeta(); renderHangar();
    ui.failWave.textContent = `${Math.ceil(wave / 2)}-${wave}`;
    ui.failScore.textContent = score.toLocaleString();
    ui.failScrapEarned.textContent = `+${bonus}`;
    if (audioMode === 'cloud') { respawnTimer = 1.6; return; }
    ui.failOverlay.classList.remove('opacity-0', 'pointer-events-none');
}

ui.toggleModeBtn.onclick = () => {
    autoPilot = !autoPilot;
    ui.modeLabel.textContent = autoPilot ? 'AI' : 'Tay';
    ui.modeDot.className = autoPilot ? 'w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]';
    ui.toggleModeBtn.classList.toggle('text-emerald-300', autoPilot);
    ui.toggleModeBtn.classList.toggle('text-amber-300', !autoPilot);
    showToast(autoPilot ? 'AI Auto-Pilot Enabled' : 'Manual Control (Mouse / WASD)');
};
function toggleHud() {
    hudVisible = !hudVisible;
    ui.topLeftHud.classList.toggle('hud-hidden-top', !hudVisible);
    ui.topRightHud.classList.toggle('hud-hidden-top', !hudVisible);
    ui.bottomHud.classList.toggle('hud-hidden-bottom', !hudVisible);
    ui.restoreHudBtn.classList.toggle('opacity-0', hudVisible);
    ui.restoreHudBtn.classList.toggle('pointer-events-none', hudVisible);
}
ui.toggleHudBtn.onclick = toggleHud; ui.restoreHudBtn.onclick = toggleHud;
ui.openHangarBtn.onclick = () => { renderHangar(); ui.hangarOverlay.classList.remove('opacity-0', 'pointer-events-none'); };
ui.closeHangarBtn.onclick = () => ui.hangarOverlay.classList.add('opacity-0', 'pointer-events-none');
ui.redeployBtn.onclick = resetRun;

/* =====================================================================
   7. UPDATE & RENDER LOOP
   ===================================================================== */
let lastTime = performance.now(), spawnTimer = 0;

// The legacy tempo lock still sets safe gameplay pace; it does not gate the visuals.
const motion = window.createBeatMotion();
const flareLife=new Float32Array(7).fill(2),flarePower=new Float32Array(7);
let flareSlot=0,coronaTurn=0;
const flight=window.createFlightScore();
const ROUTES=[
    {name:'KHIÊN',color:'#ffbe79',hue:31},
    {name:'KHÓA',color:'#84ead7',hue:166},
    {name:'HÚT',color:'#c6a0fb',hue:270}
];
function collectNote(note,chain,x,y){
    const tone=ROUTES[note.lane],bonus=35*Math.min(4,chain);
    score+=bonus;
    addWave(x,y,tone.hue,62+note.power*36,3);
    if(note.lane===0){
        ship.shield=Math.min(ship.maxShield,ship.shield+7+6*note.power);
        for(let i=enemyBullets.length-1;i>=0;i--){
            const p=enemyBullets[i],dx=p.x-ship.x,dy=p.y-ship.y;
            if(dx*dx+dy*dy<100*100){enemyBullets.splice(i,1);addParticles(p.x,p.y,tone.hue,3,.6)}
        }
    }else if(note.lane===1){
        for(let i=-1;i<=1&&bullets.length<110;i++) bullets.push({x:ship.x+i*15,y:ship.y-12,
            vx:i*4,vy:-10,hue:tone.hue,size:4.6,homing:true,dmg:dmgMult()*(2.0+note.power),trail:[]});
    }else{
        ship.magTimer=Math.max(ship.magTimer,1.25+.75*note.power);
    }
    if(chain%4===0){
        ship.beamTimer=Math.max(ship.beamTimer,.72);
        addPopup(x,y-32,'CỘNG HƯỞNG ×4','#fff3aa',15);
    }else addPopup(x,y-28,tone.name+' +'+bonus,tone.color,12);
}
let nextHud=0;
function update(rawDt, nowMs) {
    updateAudio(nowMs,rawDt);
    for(let i=0;i<flareLife.length;i++)flareLife[i]+=rawDt;
    if(spectral.beat){flareLife[flareSlot]=0;flarePower[flareSlot]=spectral.beatStrength;flareSlot=(flareSlot+1)%flareLife.length}
    coronaTurn=(coronaTurn+rawDt*(1.5*spectral.mid+.45*spectral.energy))%(Math.PI*2);
    motion.update(rawDt,audio.bass,audio.mid,audio.treble,audio.beat);
    if (hitStop > 0) { hitStop -= rawDt; return; }
    if (gameState === 'upgrading') {
        upgradeTimer -= rawDt;
        ui.upgradeCountdown.textContent = Math.max(0, Math.ceil(upgradeTimer));
        ui.upgradeTimerBar.style.width = `${Math.max(0, (upgradeTimer / 5) * 100)}%`;
        if (upgradeTimer <= 0) pickUpgrade(0);
        return;
    }
    if (gameState === 'failed') {
        respawnTimer -= rawDt; ui.respawnCountdown.textContent = Math.max(0, Math.ceil(respawnTimer));
        if (respawnTimer <= 0) resetRun();
    }

    const dt = rawDt * slowMo, sec = nowMs * 0.001;
    const sectorHue = (218 + (Math.ceil(wave / 2) - 1) * 42) % 360;
    hue += (sectorHue - hue) * 0.01 + audio.mid * 0.08;
    shake *= 0.86;
    gridScroll = (gridScroll + (1.2 + audio.bass * 2.5) * slowMo) % 48;
    if (gameState === 'playing') flight.hear(rawDt, audio, motion.pace);

    for (const s of stars) { s.y += s.speed * (1 + audio.bass * 2.2) * slowMo; if (s.y > height) { s.y = -4; s.x = Math.random() * width; } }
    for (const a of asteroids) {
        a.y += a.speed * (1 + audio.bass * 0.6) * slowMo; a.rot += a.rotSpd;
        if (a.y > height + a.r + 20) { a.y = -a.r - 20; a.x = Math.random() * width; }
    }

    if (gameState === 'playing') {
        if (ship.shieldDelay > 0) ship.shieldDelay -= dt;
        else if (ship.shield < ship.maxShield) ship.shield = Math.min(ship.maxShield, ship.shield + (6 + ship.mods.shield * 4) * dt);
        if (ship.flash > 0) ship.flash -= dt;
        if (ship.aegisCd > 0) ship.aegisCd -= dt;
        if (ship.beamCd > 0) ship.beamCd -= dt;
        if (ship.beamTimer > 0) ship.beamTimer -= dt;
        if (ship.ovrTimer > 0) ship.ovrTimer -= dt;
        if (ship.magTimer > 0) ship.magTimer -= dt;

        if (autoPilot) runAI(dt, sec);
        else if(audioMode==='cloud'){
            ship.vx=Math.max(-9,Math.min(9,(width*laneFraction(manualLane)-ship.x)*.18));
            ship.vy=(height*.74-ship.y)*.13;
        } else {
            const l = keys.ArrowLeft || keys.KeyA, r = keys.ArrowRight || keys.KeyD, u = keys.ArrowUp || keys.KeyW, d = keys.ArrowDown || keys.KeyS;
            if (l || r || u || d) { ptrActive = false; ship.vx = ((r ? 1 : 0) - (l ? 1 : 0)) * 7; ship.vy = ((d ? 1 : 0) - (u ? 1 : 0)) * 7; }
            else if (ptrActive) { ship.vx = (mx - ship.x) * 0.17; ship.vy = (my - ship.y) * 0.17; }
            else { ship.vx *= 0.85; ship.vy *= 0.85; }
        }
        ship.x = Math.max(26, Math.min(width - 26, ship.x + ship.vx * slowMo));
        ship.y = Math.max(26, Math.min(height - 26, ship.y + ship.vy * slowMo));
        ship.angle = ship.vx * 0.05;
        flight.advance(dt,width,height,ship,collectNote);
        ship.trail.unshift({ x: ship.x, y: ship.y + 15 }); if (ship.trail.length > 15) ship.trail.pop();

        ship.fireCd -= dt * (.5 + .5 * motion.pace);
        const rate = Math.max(0.06, (ship.ovrTimer > 0 ? 0.08 : 0.185) - audio.bass * 0.05 - ship.mods.overclock * 0.015);
        if (ship.fireCd <= 0 && (isPlaying || audioMode === 'cloud' || enemies.length > 0 || activeBoss)) { fireWeapons(); ship.fireCd = rate; }

        if (ship.drones > 0) {
            ship.droneCd -= dt;
            if (ship.droneCd <= 0 && (enemies.length > 0 || activeBoss)) {
                for (let i = 0; i < ship.drones; i++) {
                    const a = sec * 2.5 + (i * Math.PI * 2) / ship.drones;
                    bullets.push({ x: ship.x + Math.cos(a) * 48, y: ship.y + Math.sin(a) * 48, vx: 0, vy: -12, hue: 258, size: 2.8, dmg: dmgMult() * 0.8, homing: true, trail: [] });
                }
                ship.droneCd = 0.4;
            }
        }

        if (wave % 2 === 0 && !activeBoss && !bossSpawnedForWave) { spawnBoss(); bossSpawnedForWave = true; }
        if (!activeBoss) {
            spawnTimer -= dt;
            if (spawnTimer <= 0 && enemies.length < 18) { spawnEnemy(); spawnTimer = Math.max(0.42, (1.32 - wave * 0.07 - audio.mid * 0.48) / (.6 + .4 * motion.pace)); }
        }

        if (activeBoss) {
            const b = activeBoss;
            b.y += (b.targetY - b.y) * 0.03;
            b.x = width / 2 + Math.sin(sec * 0.65) * Math.min(width * 0.3, 250);
            b.angle += 0.014 + audio.bass * 0.022;
            if (b.flash > 0) b.flash -= rawDt;

            // Boss turret ring fire
            b.shootCd -= dt;
            if (b.shootCd <= 0) {
                const count = audio.bass > 0.5 ? 10 : 6;
                for (let i = 0; i < count; i++) {
                    const ang = b.angle + (i * Math.PI * 2) / count, spd = 2.9 + audio.mid * 1.4;
                    enemyBullets.push({ x: b.x + Math.cos(ang) * 38, y: b.y + Math.sin(ang) * 38, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, hue: b.hue });
                }
                b.shootCd = Math.max(0.55, 1.3 - audio.bass * 0.4);
            }

            // Telegraph laser charge-up beam
            b.laserCd -= dt;
            if (b.laserCd <= 0 && b.laserCharge <= 0 && b.laserActive <= 0) {
                b.laserCharge = 1.05; b.laserX = b.x; b.laserCd = 5.5;
            }
            if (b.laserCharge > 0) {
                b.laserX = b.x; b.laserCharge -= dt;
                if (b.laserCharge <= 0) { b.laserActive = 0.7; shake = Math.max(shake, 6); }
            }
            if (b.laserActive > 0) {
                b.laserX = b.x; b.laserActive -= dt;
                if (Math.abs(ship.x - b.laserX) < 26 && ship.y > b.y) hurtShip(18);
            }

            if (ship.beamTimer > 0 && Math.abs(b.x - ship.x) < b.radius + 26) { b.hp -= 26 * dt * dmgMult(); b.flash = 0.06; }
            ui.bossHpFill.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
            ui.bossHpText.textContent = `${Math.max(0, Math.ceil((b.hp / b.maxHp) * 100))}%`;
            if (b.hp <= 0) {
                score += 1500 * wave; shake = 15;
                addParticles(b.x, b.y, b.hue, 75, 2.2); addWave(b.x, b.y, b.hue, 340, 4);
                addPopup(b.x, b.y, 'BOSS DESTROYED', '#fde047', 14);
                dropLoot(b.x, b.y, true);
                activeBoss = null; ui.bossHud.classList.add('opacity-0');
                wave++; waveKills = 0; bossSpawnedForWave = false; showBanner();
            }
        }
    }

    // Player Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (b.homing && (enemies.length > 0 || activeBoss)) {
            const tx = activeBoss ? activeBoss.x : enemies[0].x, ty = activeBoss ? activeBoss.y : enemies[0].y;
            const a = Math.atan2(ty - b.y, tx - b.x);
            b.vx += Math.cos(a) * 0.95; b.vy += Math.sin(a) * 0.95;
            const s = Math.hypot(b.vx, b.vy); if (s > 13.5) { b.vx = (b.vx / s) * 13.5; b.vy = (b.vy / s) * 13.5; }
        }
        if (b.trail) { b.trail.unshift({ x: b.x, y: b.y }); if (b.trail.length > 7) b.trail.pop(); }
        b.x += b.vx * slowMo; b.y += b.vy * slowMo;
        if (activeBoss && Math.hypot(b.x - activeBoss.x, b.y - activeBoss.y) < activeBoss.radius) {
            activeBoss.hp -= b.dmg; activeBoss.flash = 0.05;
            addParticles(b.x, b.y, activeBoss.hue, 3, 0.55); bullets.splice(i, 1); continue;
        }
        if (b.y < -30 || b.y > height + 30 || b.x < -30 || b.x > width + 30) bullets.splice(i, 1);
    }

    // Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.x += (e.vx + (e.type === 'weaver' ? Math.sin(sec * 3 + i) * 1.4 : 0)) * slowMo;
        e.y += e.vy * slowMo; e.angle += 0.03; if (e.flash > 0) e.flash -= rawDt;
        if (gameState === 'playing') {
            if (ship.beamTimer > 0 && Math.abs(e.x - ship.x) < e.size + 26 && e.y < ship.y) { e.hp -= 20 * dt; e.flash = 0.06; }
            e.shootCd -= dt;
            if (e.shootCd <= 0 && e.y > 40 && e.y < height * 0.6) {
                const a = Math.atan2(ship.y - e.y, ship.x - e.x);
                enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 3.1, vy: Math.sin(a) * 3.1, hue: e.hue });
                e.shootCd = Math.max(0.85, 2.1 - wave * 0.08);
            }
            let dead = false;
            for (let j = bullets.length - 1; j >= 0; j--) {
                const b = bullets[j];
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.size + 8) {
                    e.hp -= b.dmg; e.flash = 0.07; addParticles(b.x, b.y, e.hue, 3, 0.5); bullets.splice(j, 1);
                    if (e.hp <= 0) {
                        dead = true; const pts = e.type === 'cruiser' ? 250 : 100; score += pts; waveKills++;
                        addParticles(e.x, e.y, e.hue, 18, 1.15); addWave(e.x, e.y, e.hue, e.size * 2.2, 1.5);
                        addPopup(e.x, e.y, `+${pts}`, '#e2e8f0', 10);
                        dropLoot(e.x, e.y, false); enemies.splice(i, 1);
                        if (!activeBoss && wave % 2 === 1 && waveKills >= waveTarget) { wave++; waveKills = 0; waveTarget += 4; bossSpawnedForWave = false; showBanner(); }
                        break;
                    }
                }
            }
            if (!dead && Math.hypot(e.x - ship.x, e.y - ship.y) < e.size + ship.radius) { hurtShip(22); enemies.splice(i, 1); continue; }
            if (!dead && e.y > height + 40) enemies.splice(i, 1);
        }
    }

    // Enemy Bullets
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i]; b.x += b.vx * slowMo; b.y += b.vy * slowMo;
        if (b.y > height + 30 || b.y < -30 || b.x < -30 || b.x > width + 30) { enemyBullets.splice(i, 1); continue; }
        if (gameState === 'playing' && Math.hypot(b.x - ship.x, b.y - ship.y) < ship.radius + 3) { enemyBullets.splice(i, 1); hurtShip(14 + wave * 1.4); }
    }

    // Pickups
    const magR = ship.magTimer > 0 ? 1400 : 120 + ship.mods.magnet * 55 + (meta.magnet || 0) * 40;
    for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.life -= dt;
        const dx = ship.x - p.x, dy = ship.y - p.y, d = Math.hypot(dx, dy);
        if (d < magR && d > 1) { const pull = ship.magTimer > 0 ? 1.15 : 0.62; p.vx += (dx / d) * pull; p.vy += (dy / d) * pull; }
        else { p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.03; }
        p.x += p.vx; p.y += p.vy;
        if (gameState === 'playing' && d < ship.radius + p.size + 8) {
            if (p.kind === 'xp') ship.xp += p.val;
            else if (p.kind === 'scrap') { meta.scrap += p.val; saveMeta(); }
            else if (p.kind === 'item') {
                const c = ITEM_TYPES[p.item].color;
                if (p.item === 'hp') { ship.hp = Math.min(ship.maxHp, ship.hp + ship.maxHp * 0.35); ship.shield = ship.maxShield; addPopup(p.x, p.y, '+HP & SHIELD', c, 11); }
                if (p.item === 'ovr') { ship.ovrTimer = 8; addPopup(p.x, p.y, 'OVERDRIVE 8s', c, 11); }
                if (p.item === 'mag') { ship.magTimer = 10; addPopup(p.x, p.y, 'MAGNET 10s', c, 11); }
                if (p.item === 'emp') { enemyBullets.length = 0; addWave(ship.x, ship.y, 280, 440, 4); addPopup(p.x, p.y, 'EMP CLEAR', c, 11); }
                if (p.item === 'box') { ship.xp += ship.xpNext; meta.scrap += 15; saveMeta(); addPopup(p.x, p.y, 'LEVEL +15⬡', c, 12); }
            }
            pickups.splice(i, 1);
            if (ship.xp >= ship.xpNext) triggerLevelUp();
            continue;
        }
        if (p.life <= 0 || p.y > height + 40) pickups.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.x += p.vx * slowMo; p.y += p.vy * slowMo; p.vx *= 0.96; p.vy *= 0.96; p.life -= p.decay; if (p.life <= 0) particles.splice(i, 1); }
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.r += (w.maxR - w.r) * 0.12 + 2; w.life -= 0.032; if (w.life <= 0) waves.splice(i, 1); }
    for (let i = popups.length - 1; i >= 0; i--) { const pp = popups[i]; pp.y += pp.vy; pp.life -= 0.022; if (pp.life <= 0) popups.splice(i, 1); }

    // Visible motion stays at display rate; DOM text and meter values need only 9 Hz.
    if(nowMs<nextHud)return;
    nextHud=nowMs+110;
    // HUD Sync
    ui.sectorText.textContent = Math.ceil(wave / 2);
    ui.waveText.textContent = wave;
    ui.scoreText.textContent = score.toLocaleString();
    ui.scrapText.textContent = meta.scrap.toLocaleString();
    ui.hpText.textContent = `${Math.ceil(ship.hp)}/${ship.maxHp}`;
    ui.hpFill.style.width = `${(ship.hp / ship.maxHp) * 100}%`;
    ui.shieldText.textContent = `${Math.ceil(ship.shield)}/${ship.maxShield}`;
    ui.shieldFill.style.width = `${(ship.shield / ship.maxShield) * 100}%`;
    ui.levelText.textContent = ship.level;
    const xpRatio = Math.min(100, Math.floor((ship.xp / ship.xpNext) * 100));
    ui.xpPct.textContent = `${xpRatio}%`;
    ui.xpFill.style.width = `${xpRatio}%`;
    ui.weaponTierBadge.textContent = WEAPON_NAMES[ship.weaponTier - 1];
    const buffs = [];
    if (ship.ovrTimer > 0) buffs.push(`<span class="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 text-[9px] font-mono-num border border-orange-400/30">OVR ${Math.ceil(ship.ovrTimer)}s</span>`);
    if (ship.magTimer > 0) buffs.push(`<span class="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-mono-num border border-cyan-400/30">MAG ${Math.ceil(ship.magTimer)}s</span>`);
    const activeBuffs=buffs.join('');
    if(activeBuffs!==ui.activeBuffs.dataset.last){ui.activeBuffs.dataset.last=activeBuffs;ui.activeBuffs.innerHTML=activeBuffs;}

    if (audioMode === 'file' && isFinite(ui.audioEl.duration) && ui.audioEl.duration > 0) {
        ui.progressFill.style.width = `${(ui.audioEl.currentTime / ui.audioEl.duration) * 100}%`;
        ui.trackTime.textContent = fmtTime(ui.audioEl.currentTime);
    } else if (audioMode === 'synth' && isPlaying && audioCtx) {
        const el = audioCtx.currentTime - synthStart;
        ui.progressFill.style.width = `${((el % 64) / 64) * 100}%`;
        ui.trackTime.textContent = fmtTime(el);
    }
}

function poly(x, y, r, sides, ang) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const a = ang + (i * Math.PI * 2) / sides;
        i === 0 ? ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
}

// Cache the atmosphere once per sector and viewport instead of shading five full-screen
// gradients per frame. Ships, notes and projectiles remain sharp at the canvas resolution.
const sky=document.createElement('canvas');
let skyKey='';
function paintSky(){
    const sector=Math.ceil(wave/2),key=width+':'+height+':'+sector;
    if(skyKey!==key){
        const scale=Math.min(1,432/Math.max(1,width,height));
        sky.width=Math.max(1,Math.round(width*scale));sky.height=Math.max(1,Math.round(height*scale));
        const g=sky.getContext('2d'),w=sky.width,h=sky.height,H=(218+(sector-1)*42)%360;
        g.fillStyle='#060919';g.fillRect(0,0,w,h);
        const clouds=[[.31,.27,.85,H],[.68,.65,.49,H+35],[.83,.18,.37,H+83]];
        for(const [x,y,r,tone] of clouds){
            const cx=x*w,cy=y*h;
            const grad=g.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*r);
            grad.addColorStop(0,'hsla('+tone+',72%,44%,.22)');grad.addColorStop(1,'rgba(0,0,0,0)');
            g.fillStyle=grad;g.fillRect(0,0,w,h);
        }
        skyKey=key;
    }
    ctx.drawImage(sky,-16,-16,width+32,height+32);
}
// A spectral orbit sits behind the traffic. Each real band cuts a different
// part of the ring; fallback uses three broad sectors, never invented bins.
const coronaCos=Float32Array.from({length:41},(_,i)=>Math.cos(-Math.PI*.5+i*Math.PI/20));
const coronaSin=Float32Array.from({length:41},(_,i)=>Math.sin(-Math.PI*.5+i*Math.PI/20));
function paintCorona(){
    const f=spectral,d=f.detail?.bands,cx=width*(.5+.038*Math.sin(coronaTurn)*f.mid),cy=height*.235;
    const rx=Math.min(width*.41,height*.49),ry=rx*(.20+.16*f.bass);
    const tilt=-.15+f.mid*.29*Math.sin(coronaTurn+.7),aa=Math.cos(tilt),bb=Math.sin(tilt);
    const short=Math.max(8,ry*.65);
    ctx.save();ctx.translate(cx,cy);ctx.transform(aa,bb,-bb,aa,0,0);
    ctx.strokeStyle='#b2b8dc';ctx.globalAlpha=.20+.25*f.energy;ctx.lineWidth=1.1;ctx.beginPath();
    ctx.ellipse(0,0,rx,Math.max(1,ry),0,0,Math.PI*2);ctx.stroke();
    for(let g=0;g<3;g++){
        const from=g===0?0:g===1?13:27,to=g===0?13:g===1?27:40;
        ctx.strokeStyle=['#ffbd80','#8de5df','#d2b5ff'][g];
        const broad=g===0?f.bass:g===1?f.mid:f.high;
        ctx.globalAlpha=.21+.49*broad;ctx.lineWidth=.8+.9*broad;ctx.beginPath();
        for(let i=from;i<=to;i++){
            const sample=d?d[i%40]:broad;
            const radial=1+.12*sample+.06*f.pulse,dx=coronaCos[i],dy=coronaSin[i];
            const x=rx*dx*radial,y=ry*dy*radial-sample*short;
            if(i===from)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.stroke();
        if(d||broad>.02){
            ctx.globalAlpha=.17+.45*broad;ctx.lineWidth=1.3;ctx.beginPath();
            // Fine corona teeth exist for real bins only, otherwise one sail per band.
            for(let i=d?from:(from+to)>>1;i<to;i+=d?1:50){
                const val=d?d[i]:broad,dx=coronaCos[i],dy=coronaSin[i];if(val<.025)continue;
                ctx.moveTo(rx*dx,ry*dy);ctx.lineTo(rx*dx*(1+.12*val),ry*dy*(1+.12*val)-val*short);
            }ctx.stroke();
        }
    }
    for(let i=0;i<flareLife.length;i++){
        const t=flareLife[i]/.88;if(t>=1)continue;
        const scale=.42+t*1.36,p=flarePower[i];ctx.globalAlpha=(1-t)*(1-t)*(.24+.50*p);
        ctx.strokeStyle=i%2?'#ffd5a3':'#9ee6ed';ctx.lineWidth=1+(1-t)*2.1*p;
        ctx.beginPath();ctx.ellipse(0,0,Math.max(1,rx*scale),Math.max(1,ry*scale),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
}
function paintFlight(){
    const manual=audioMode==='cloud'&&!autoPilot;
    if(!manual&&!flight.signal&&!flight.notes.length)return;
    const y0=.105*height,y1=ship.y,hot=flight.flare;
    ctx.save();ctx.lineCap='round';ctx.textAlign='center';ctx.font='700 10px system-ui';
    for(let i=0;i<3;i++){
        const x=laneFraction(i)*width,route=ROUTES[i],target=manual&&manualLane===i;
        ctx.strokeStyle=ctx.fillStyle=route.color;
        ctx.globalAlpha=.1+(flight.lane===i?hot*.43:0)+(target ? .15 : 0);
        ctx.lineWidth=target?2:1;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1-10);ctx.stroke();
        ctx.globalAlpha=.60+(target ? .28 : 0);
        ctx.lineWidth=2;const r=12+(flight.lane===i?hot*4:0);
        ctx.beginPath();ctx.moveTo(x-r,y1-7);ctx.lineTo(x-r,y1+2);ctx.lineTo(x+r,y1+2);ctx.lineTo(x+r,y1-7);ctx.stroke();
        ctx.fillText(route.name,x,y1+17);
    }
    for(const n of flight.notes){
        const x=width*laneFraction(n.lane),y=height*n.y,route=ROUTES[n.lane];
        ctx.globalAlpha=.5;ctx.strokeStyle=route.color;ctx.lineWidth=4;ctx.beginPath();
        ctx.moveTo(x,y-19);ctx.lineTo(x,y-5);ctx.stroke();
        ctx.globalAlpha=.98;ctx.fillStyle='#152234';ctx.lineWidth=2.8;
        if(n.lane===0)poly(x,y,11.5,6,Math.PI/6);
        else if(n.lane===1)poly(x,y,11,4,Math.PI/2);
        else {ctx.beginPath();ctx.arc(x,y,9.5,0,Math.PI*2)}
        ctx.fill();ctx.stroke();ctx.fillStyle=route.color;ctx.beginPath();ctx.arc(x,y,3+n.power*1.5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
}

function render(nowMs) {
    const sec = nowMs * 0.001;
    ctx.save();
    if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    paintSky();paintCorona();

    // 2. Subtle bass-reactive perspective grid
    ctx.save();
    ctx.strokeStyle = `hsla(${hue}, 75%, 68%, ${0.045 + audio.bass * 0.055})`;
    ctx.lineWidth = 1;
    const horizon = height * 0.28;
    for (let x = -width * 0.6; x <= width * 1.6; x += 95) {
        ctx.beginPath(); ctx.moveTo(width * 0.5 + (x - width * 0.5) * 0.2, horizon); ctx.lineTo(x, height + 20); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
        const p = (i * 48 + gridScroll) / (12 * 48);
        const y = horizon + Math.pow(p, 1.85) * (height - horizon + 40);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.restore();

    // 3. Drifting faceted asteroids & orbital debris silhouettes
    for (const a of asteroids) {
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot);
        ctx.beginPath();
        if (a.isDebris) {
            ctx.rect(-a.r, -a.r * 0.26, a.r * 2, a.r * 0.52);
        } else {
            for (let v = 0; v < a.verts.length; v++) {
                const ang = (v * Math.PI * 2) / a.verts.length, vr = a.r * a.verts[v];
                v === 0 ? ctx.moveTo(Math.cos(ang) * vr, Math.sin(ang) * vr) : ctx.lineTo(Math.cos(ang) * vr, Math.sin(ang) * vr);
            }
            ctx.closePath();
        }
        ctx.fillStyle='rgba(32,43,65,.52)';ctx.fill();
        ctx.strokeStyle = `hsla(${hue}, 65%, 70%, 0.14)`; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
    }

    // 4. Parallax starfield
    ctx.fillStyle='#dceaf7';
    for(let i=0;i<stars.length;i++){
        const s=stars[i],grain=spectral.detail?spectral.detail.bands[(i*13)%40]:spectral.high;
        ctx.globalAlpha=Math.min(.92,.17+.17*s.layer+.55*grain+.11*spectral.shimmer);
        const l=s.size*(1+3.0*grain+.65*spectral.pulse);ctx.fillRect(s.x,s.y,s.size,l);
    }
    ctx.globalAlpha=1;

    paintFlight();

    // Shockwave rings
    for (const w of waves) {
        ctx.strokeStyle = `hsla(${w.hue}, 90%, 75%, ${w.life * 0.48})`;
        ctx.lineWidth = w.lw * w.life; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
    }

    // Player Harmonic Beam
    if (ship.beamTimer > 0 && gameState === 'playing') {
        const bw = 26 + Math.sin(sec * 42) * 6;
        const g = ctx.createLinearGradient(ship.x - bw, 0, ship.x + bw, 0);
        g.addColorStop(0, 'rgba(56,189,248,0)'); g.addColorStop(0.5, 'rgba(224,242,254,0.96)'); g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g; ctx.fillRect(ship.x - bw, 0, bw * 2, ship.y - 12);
    }

    // Boss Laser Telegraph & Active Beam
    if (activeBoss) {
        const b = activeBoss;
        if (b.laserCharge > 0) {
            ctx.save();
            ctx.strokeStyle = `hsla(${b.hue}, 95%, 75%, ${0.3 + Math.sin(sec * 30) * 0.2})`;
            ctx.setLineDash([8, 8]); ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(b.laserX, b.y + 30); ctx.lineTo(b.laserX, height); ctx.stroke();
            ctx.restore();
        } else if (b.laserActive > 0) {
            const lw = 24 + Math.sin(sec * 40) * 5;
            const lg = ctx.createLinearGradient(b.laserX - lw, 0, b.laserX + lw, 0);
            lg.addColorStop(0, `hsla(${b.hue}, 90%, 60%, 0)`);
            lg.addColorStop(0.5, `hsla(${b.hue}, 100%, 92%, 0.95)`);
            lg.addColorStop(1, `hsla(${b.hue}, 90%, 60%, 0)`);
            ctx.fillStyle = lg; ctx.fillRect(b.laserX - lw, b.y + 20, lw * 2, height);
        }
    }

    // Pickups
    for (const p of pickups) {
        ctx.save(); ctx.translate(p.x, p.y);
        if (p.kind === 'xp') {
            ctx.rotate(sec * 3); poly(0, 0, p.size, 4, 0); ctx.fillStyle = '#38bdf8'; ctx.fill();
        } else if (p.kind === 'scrap') {
            ctx.rotate(-sec * 2); poly(0, 0, p.size, 6, 0); ctx.fillStyle = '#fbbf24'; ctx.fill();
        } else {
            const mi = ITEM_TYPES[p.item];
            ctx.fillStyle = 'rgba(8, 13, 28, 0.9)'; ctx.strokeStyle = mi.color; ctx.lineWidth = 2.2;
            ctx.shadowColor = mi.color; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0; ctx.fillStyle = mi.color; ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mi.label, 0, 0.5);
        }
        ctx.restore();
    }

    // Multi-part Mechanical Boss
    if (activeBoss) {
        const b = activeBoss;
        ctx.save(); ctx.translate(b.x, b.y);
        // Rotating armored outer ring & turret pods
        ctx.save(); ctx.rotate(b.angle);
        poly(0, 0, b.radius + 18, 6, 0);
        ctx.strokeStyle = `hsla(${b.hue}, 85%, 70%, 0.55)`; ctx.lineWidth = 2.2; ctx.stroke();
        for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI * 2) / 6;
            ctx.save(); ctx.translate(Math.cos(ang) * (b.radius + 15), Math.sin(ang) * (b.radius + 15));
            poly(0, 0, 8, 4, ang);
            ctx.fillStyle = '#1e293b'; ctx.fill();
            ctx.strokeStyle = `hsla(${b.hue}, 95%, 74%, 0.9)`; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
        // Inner hull
        poly(0, 0, b.radius, 8, -b.angle * 0.45);
        const bg2 = ctx.createRadialGradient(0, 0, 8, 0, 0, b.radius);
        bg2.addColorStop(0, b.flash > 0 ? '#ffffff' : `hsla(${b.hue}, 80%, 60%, 0.9)`);
        bg2.addColorStop(1, b.flash > 0 ? '#fecdd3' : '#0f172a');
        ctx.fillStyle = bg2; ctx.fill();
        ctx.strokeStyle = `hsla(${b.hue}, 90%, 76%, 0.95)`; ctx.lineWidth = 2.8; ctx.stroke();
        // Spinning core
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 12 + audio.bass * 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // Enemies
    for (const e of enemies) {
        ctx.save(); ctx.translate(e.x, e.y);
        const sides = e.type === 'cruiser' ? 6 : e.type === 'weaver' ? 4 : 3;
        poly(0, 0, e.size, sides, e.angle);
        const eg = ctx.createLinearGradient(-e.size, -e.size, e.size, e.size);
        eg.addColorStop(0, e.flash > 0 ? '#ffffff' : `hsla(${e.hue}, 65%, 52%, 0.35)`);
        eg.addColorStop(1, 'rgba(10,16,32,0.75)');
        ctx.fillStyle = eg; ctx.fill();
        ctx.strokeStyle = `hsla(${e.hue}, 90%, 75%, 0.95)`; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.restore();
    }

    // Glowing Projectiles & Trails
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of bullets) {
        if (b.trail && b.trail.length > 1) {
            ctx.strokeStyle = `hsla(${b.hue}, 95%, 70%, 0.55)`; ctx.lineWidth = b.size * 0.85; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(b.trail[0].x, b.trail[0].y);
            for (let i = 1; i < b.trail.length; i++) ctx.lineTo(b.trail[i].x, b.trail[i].y); ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size * 0.72, 0, Math.PI * 2); ctx.fill();
    }
    for (const p of particles) {
        ctx.fillStyle = `hsla(${p.hue}, 94%, 74%, ${p.life})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    for (const b of enemyBullets) {
        ctx.fillStyle = `hsla(${b.hue}, 95%, 76%, 0.95)`;
        ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Detailed Procedural Player Fighter
    if (gameState !== 'failed') {
        for (let i = 0; i < ship.trail.length - 1; i++) {
            const a = (1 - i / ship.trail.length) * 0.55;
            ctx.strokeStyle = `rgba(56,189,248,${a})`; ctx.lineWidth = (1 - i / ship.trail.length) * (6 + audio.bass * 4.5);
            ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ship.trail[i].x, ship.trail[i].y); ctx.lineTo(ship.trail[i + 1].x, ship.trail[i + 1].y); ctx.stroke();
        }
        if (ship.shield > 0) {
            ctx.save(); ctx.translate(ship.x, ship.y);
            poly(0, 0, 29 + audio.bass * 3, 6, sec * 0.85);
            ctx.strokeStyle = `rgba(125,211,252,${0.2 + (ship.shield / ship.maxShield) * 0.3})`; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.restore();
        }
        for (let i = 0; i < ship.drones; i++) {
            const a = sec * 2.5 + (i * Math.PI * 2) / ship.drones;
            ctx.save(); ctx.translate(ship.x + Math.cos(a) * 48, ship.y + Math.sin(a) * 48); ctx.rotate(a);
            poly(0, 0, 7.5, 4, 0); ctx.fillStyle = '#c4b5fd'; ctx.fill(); ctx.restore();
        }
        ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle);
        const flame=11+spectral.bass*17+spectral.high*8+spectral.pulse*30;
        // Paired ion vanes are attached to the hull, but never change the hitbox.
        const span=16+spectral.mid*24,bow=9+spectral.bass*14;
        for(const side of [-1,1]){
            ctx.beginPath();ctx.moveTo(side*7,9);ctx.quadraticCurveTo(side*span,8-bow,side*(span+2),16+spectral.mid*4);
            ctx.quadraticCurveTo(side*(span*.65),8+flame*.5,side*7,12);
            ctx.fillStyle=side<0?'#64c9c2':'#aa8be7';ctx.globalAlpha=.19+.58*spectral.mid;ctx.fill();
            ctx.globalAlpha=.42+.40*spectral.high;ctx.strokeStyle='#d6f4f1';ctx.lineWidth=1;ctx.stroke();
        }
        ctx.globalAlpha=1;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-3, 12 + flame); ctx.lineTo(0, 12); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(3, 12 + flame); ctx.lineTo(6, 12); ctx.fill();
        if (ship.weaponTier >= 2) {
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-26, 16); ctx.lineTo(-13, 14); ctx.closePath();
            ctx.moveTo(10, 4); ctx.lineTo(26, 16); ctx.lineTo(13, 14); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(-23, 8, 3, 6); ctx.fillRect(20, 8, 3, 6);
        }
        const hg = ctx.createLinearGradient(0, -22, 0, 14);
        hg.addColorStop(0, ship.flash > 0 ? '#fecdd3' : '#f8fafc');
        hg.addColorStop(0.55, ship.flash > 0 ? '#fb7185' : '#94a3b8');
        hg.addColorStop(1, ship.flash > 0 ? '#be123c' : '#334155');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(15, 13); ctx.lineTo(0, 7); ctx.lineTo(-15, 13); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = ship.weaponTier >= 5 ? '#f5d0fe' : ship.weaponTier >= 3 ? '#fde047' : '#38bdf8';
        ctx.beginPath(); ctx.ellipse(0, -4, 3.2, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // Floating Popups
    for (const pp of popups) {
        ctx.save(); ctx.globalAlpha = Math.max(0, pp.life);
        ctx.font = `700 ${pp.size}px monospace`; ctx.textAlign = 'center';
        ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
        ctx.restore();
    }

    ctx.restore();
}

function loop(nowMs) {
    const dt = Math.min(0.05, (nowMs - lastTime) / 1000); lastTime = nowMs;
    if ((isPlaying || audioMode === 'cloud') && !document.hidden && ui.hangarOverlay.classList.contains('opacity-0')) {
        update(dt, nowMs); render(nowMs);
    }
    requestAnimationFrame(loop);
}
window.onload = () => { renderHangar(); requestAnimationFrame(loop); };
