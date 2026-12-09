// ==========================================
// 1. 動作監視パッチ & FPS計測
// ==========================================
const sysStatus = document.getElementById('sysStatus');
const fpsMonitor = document.getElementById('fpsMonitor');
const particleMonitor = document.getElementById('particleMonitor');
const audioMonitor = document.getElementById('audioMonitor');

let frameCount = 0;
let lastFpsTime = performance.now();

window.addEventListener('error', (e) => {
  sysStatus.textContent = `ERR: ${e.message}`;
});

// ==========================================
// 2. 反響・重なりサウンドエンジン (Web Audio API)
// ==========================================
class ArcaneAudioEngine {
  constructor() {
    this.ctx = null;
    this.bgmEnabled = true;
    this.bgmInterval = null;
    this.masterGain = null;
    this.delayNode = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;

      this.delayNode = this.ctx.createDelay(2.0);
      this.delayNode.delayTime.value = 0.28;

      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.45;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;

      this.delayNode.connect(filter);
      filter.connect(feedback);
      feedback.connect(this.delayNode);

      this.masterGain.connect(this.ctx.destination);
      this.delayNode.connect(this.ctx.destination);
      this.startBGM();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    audioMonitor.textContent = '音響: 稼働中';
  }

  startBGM() {
    if (this.bgmInterval) clearInterval(this.bgmInterval);
    const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 587.33, 392.00];
    let step = 0;

    this.bgmInterval = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = notes[step % notes.length];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = step % 4 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);

      osc.start(now);
      osc.stop(now + 1.9);
      step++;
    }, 540);
  }

  playCharge(tier, isSword) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isSword ? 'sawtooth' : (i === 0 ? 'sine' : 'triangle');
      const baseFreq = (isSword ? 240 : 180) + i * 95 + tier * 22;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.5, now + 0.65);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  }

  playImpact(tier, isSword, skillType) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(150 + tier * 15, now);
    subOsc.frequency.exponentialRampToValueAtTime(28, now + 0.65 + tier * 0.1);
    subGain.gain.setValueAtTime(0.4, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75 + tier * 0.1);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subGain.connect(this.delayNode);
    subOsc.start(now);
    subOsc.stop(now + 0.85 + tier * 0.1);

    const fxOsc = this.ctx.createOscillator();
    const fxGain = this.ctx.createGain();
    fxOsc.type = isSword ? 'sawtooth' : (skillType === 'laser' ? 'sawtooth' : 'square');
    const startF = isSword ? 1800 : (skillType === 'laser' ? 1300 : 650);
    const endF = isSword ? 320 : (skillType === 'laser' ? 200 : 80);

    fxOsc.frequency.setValueAtTime(startF, now);
    fxOsc.frequency.exponentialRampToValueAtTime(endF, now + 0.42);
    fxGain.gain.setValueAtTime(0.18, now);
    fxGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    fxOsc.connect(fxGain);
    fxGain.connect(this.delayNode);
    fxOsc.start(now);
    fxOsc.stop(now + 0.52);

    const bufferSize = Math.floor(this.ctx.sampleRate * (0.4 + tier * 0.08));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(1000 + tier * 250, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(100, now + 0.5 + tier * 0.08);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5 + tier * 0.08);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseGain.connect(this.delayNode);
    noise.start(now);
  }

  playLevelUp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.50];
    fanfare.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.15, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.6);
      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.65);
    });
  }
}

const audio = new ArcaneAudioEngine();

// ==========================================
// 3. タイトル画面の巨大魔法陣アニメーション
// ==========================================
const titleScreen = document.getElementById('titleScreen');
const titleBgCanvas = document.getElementById('titleBgCanvas');
const tCtx = titleBgCanvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
let titleActive = true;

function resizeTitleCanvas() {
  titleBgCanvas.width = window.innerWidth;
  titleBgCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeTitleCanvas);
resizeTitleCanvas();

function drawGiantTitleCircle(time) {
  if (!titleActive) return;
  tCtx.fillStyle = 'rgba(7, 7, 15, 0.25)';
  tCtx.fillRect(0, 0, titleBgCanvas.width, titleBgCanvas.height);

  const cx = titleBgCanvas.width / 2;
  const cy = titleBgCanvas.height / 2;
  const baseR = Math.min(cx, cy) * 0.88;

  tCtx.save();
  tCtx.translate(cx, cy);
  tCtx.shadowBlur = 20;
  tCtx.shadowColor = '#9d4edd';

  tCtx.save();
  tCtx.rotate(time * 0.0003);
  tCtx.strokeStyle = 'rgba(157, 78, 221, 0.55)';
  tCtx.lineWidth = 4;
  tCtx.beginPath();
  tCtx.arc(0, 0, baseR, 0, Math.PI * 2);
  tCtx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI * 2) / 36;
    tCtx.beginPath();
    tCtx.moveTo(Math.cos(a) * (baseR - 15), Math.sin(a) * (baseR - 15));
    tCtx.lineTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
    tCtx.stroke();
  }
  tCtx.restore();

  tCtx.save();
  tCtx.rotate(-time * 0.0005);
  tCtx.strokeStyle = 'rgba(0, 255, 255, 0.45)';
  tCtx.lineWidth = 3;
  for (let offset = 0; offset < 2; offset++) {
    tCtx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * Math.PI * 2) / 3 + (offset * Math.PI) / 3;
      const px = Math.cos(a) * (baseR * 0.82);
      const py = Math.sin(a) * (baseR * 0.82);
      if (i === 0) tCtx.moveTo(px, py);
      else tCtx.lineTo(px, py);
    }
    tCtx.stroke();
  }
  tCtx.restore();

  tCtx.save();
  tCtx.rotate(time * 0.0008);
  tCtx.strokeStyle = 'rgba(255, 0, 127, 0.5)';
  tCtx.lineWidth = 2.5;
  tCtx.beginPath();
  tCtx.arc(0, 0, baseR * 0.52, 0, Math.PI * 2);
  tCtx.stroke();
  tCtx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const px = Math.cos(a) * (baseR * 0.52);
    const py = Math.sin(a) * (baseR * 0.52);
    if (i === 0) tCtx.moveTo(px, py);
    else tCtx.lineTo(px, py);
  }
  tCtx.stroke();
  tCtx.restore();

  tCtx.restore();
  requestAnimationFrame(drawGiantTitleCircle);
}
requestAnimationFrame(drawGiantTitleCircle);

startBtn.addEventListener('click', () => {
  audio.init();
  titleActive = false;
  titleScreen.style.display = 'none';
});
// ==========================================
// 4. ゲームデータ＆レベル＆武器・属性定義
// ==========================================
const canvas = document.getElementById('arenaCanvas');
const ctx = canvas.getContext('2d');
const spellInput = document.getElementById('spellInput');
const castBtn = document.getElementById('castBtn');
const voiceBtn = document.getElementById('voiceBtn');
const bgmToggleBtn = document.getElementById('bgmToggleBtn');
const resultBox = document.getElementById('result-box');
const dexGrid = document.getElementById('dexGrid');
const resetBtn = document.getElementById('resetBtn');
const weaponHud = document.getElementById('weaponHud');
const typeHud = document.getElementById('typeHud');

const levelDisplay = document.getElementById('levelDisplay');
const expBarFill = document.getElementById('expBarFill');
const expText = document.getElementById('expText');
const modeMagicBtn = document.getElementById('modeMagicBtn');
const modeSwordBtn = document.getElementById('modeSwordBtn');
const devLvUpBtn = document.getElementById('devLvUpBtn');
const tabMagicDex = document.getElementById('tabMagicDex');
const tabSwordDex = document.getElementById('tabSwordDex');
const magicDexCount = document.getElementById('magicDexCount');
const swordDexCount = document.getElementById('swordDexCount');

const RANK_CONFIG = {
  'EX':  { tier: 8, staff: '創世神杖・アルカディア',     sword: '終焉神剣・ラグナロクEX',     exp: 350, minDmg: 100000000000, maxDmg: 999999999999, slow: 0.14, count: 480, size: 36, desc: '【神話級】天地を創造し次元ごと断ち切る究極の' },
  'SSS': { tier: 7, staff: '星屑の天杖・アストラル',     sword: '天帝の聖魔剣・エクスカリバー', exp: 200, minDmg: 1000000000,   maxDmg: 9999999999,   slow: 0.20, count: 350, size: 30, desc: '【天災級】星々の輝きを宿し空間を支配する' },
  'SS':  { tier: 6, staff: '竜王の覇杖・ドラグーン',     sword: '黒竜の魔双剣・バハムート',   exp: 130, minDmg: 50000000,     maxDmg: 499999999,    slow: 0.28, count: 250, size: 24, desc: '【国家級】王者の風格と圧倒的破壊力を誇る' },
  'S':   { tier: 5, staff: '大賢者の聖杖・ミスリル',     sword: '白銀の聖騎士剣・クラウソラス', exp: 90,  minDmg: 2500000,      maxDmg: 19999999,     slow: 0.40, count: 180, size: 19, desc: '【上級】まばゆい閃光と極大の衝撃波を放つ' },
  'A':   { tier: 4, staff: '蒼銀の魔導杖・シルフィード', sword: '蒼炎の魔導剣・デュランダル',   exp: 65,  minDmg: 150000,       maxDmg: 999999,       slow: 0.65, count: 120, size: 15, desc: '【中級】洗練された高密度エネルギーを纏う' },
  'B':   { tier: 3, staff: '輝石の結晶杖・プリズム',     sword: '輝結晶の魔剣・クリスタルエッジ', exp: 45,  minDmg: 12000,       maxDmg: 89999,        slow: 1.0,  count: 85,  size: 12, desc: '【初級】鋭い光の軌跡を描いて貫く' },
  'C':   { tier: 2, staff: '紫電の刻印杖・ルーンワンド', sword: 'ルーン刻みの魔鉄剣・ブレイブ', exp: 35,  minDmg: 1500,         maxDmg: 9999,         slow: 1.0,  count: 60,  size: 10, desc: '【見習い】鮮烈な魔力の火花を散らす' },
  'D':   { tier: 1, staff: '星詠みの結晶杖・スターライト', sword: '蒼鋼の魔導剣・アストラルエッジ', exp: 25, minDmg: 120,        maxDmg: 999,          slow: 1.0,  count: 40,  size: 8,  desc: '【基本】シャープな魔力と美しい魔法陣を展開する' }
};

const RANKS = ['EX', 'SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];

const ATTRIBUTES = [
  { id: 'fire',    name: '炎',   icon: '🔥', color: '#ff2a00', subColor: '#ffbe0b' },
  { id: 'water',   name: '水',   icon: '💧', color: '#0077ff', subColor: '#00f5d4' },
  { id: 'wind',    name: '風',   icon: '🌪️', color: '#00e676', subColor: '#b9fbc0' },
  { id: 'earth',   name: '地',   icon: '🪨', color: '#d97706', subColor: '#fde68a' },
  { id: 'thunder', name: '雷',   icon: '⚡', color: '#ffd60a', subColor: '#ffffff' },
  { id: 'ice',     name: '氷',   icon: '❄️', color: '#00bbf9', subColor: '#e0fbfc' },
  { id: 'light',   name: '光',   icon: '✨', color: '#ffea00', subColor: '#ffffff' },
  { id: 'dark',    name: '闇',   icon: '🌑', color: '#9d4edd', subColor: '#ff007f' },
  { id: 'gravity', name: '重力', icon: '🌀', color: '#f72585', subColor: '#7209b7' },
  { id: 'time',    name: '時空', icon: '⏳', color: '#00f5d4', subColor: '#fee440' }
];

const MAGIC_SKILL_TYPES = [
  { id: 'laser',     name: '極太レーザー系', icon: '☄️' },
  { id: 'explosion', name: '大爆発ノヴァ系', icon: '💥' },
  { id: 'meteor',    name: '天空流星群系',   icon: '🌠' },
  { id: 'vortex',    name: '重力崩壊渦系',   icon: '🌀' },
  { id: 'slash',     name: '次元閃光斬系',   icon: '⚔️' }
];

const SWORD_SKILL_TYPES = [
  { id: 'slash',     name: '神速十字次元斬',       icon: '⚔️' },
  { id: 'laser',     name: '魔剣極太ソードビーム', icon: '🔦' },
  { id: 'meteor',    name: '天翔る千本魔剣乱舞',   icon: '🗡️' },
  { id: 'explosion', name: '魔力解放ノヴァブレイク', icon: '💥' },
  { id: 'vortex',    name: '蒼穹回転竜巻斬撃',     icon: '🌪️' }
];

let playerState = JSON.parse(localStorage.getItem('arcanePlayerV5')) || { level: 1, exp: 0 };
let discoveredMagic = JSON.parse(localStorage.getItem('magicDexV5')) || {};
let discoveredSword = JSON.parse(localStorage.getItem('swordDexV5')) || {};

let currentMode = 'magic';
let currentDexTab = 'magic';
let currentRank = 'D';
let currentAttr = ATTRIBUTES[0];

let timeScale = 1.0;
let screenShake = 0;
let flashAlpha = 0;
let flashColor = '#ffffff';

const mage = { x: 145, y: 260, dashX: 0 };
const dummy = { x: 645, y: 260, angle: 0, velAngle: 0, hitFlash: 0 };

let activeCast = null;
let activeBeam = null;
let activeSwordSlashes = [];
let particles = [];
let shockwaves = [];
let damagePopups = [];
let magicCircles = [];

function getNextLevelExp(lv) { return lv * 100; }

function updateLevelUI() {
  const reqExp = getNextLevelExp(playerState.level);
  levelDisplay.textContent = `Lv.${playerState.level}`;
  const pct = Math.min(100, (playerState.exp / reqExp) * 100);
  expBarFill.style.width = `${pct}%`;
  expText.textContent = `EXP: ${playerState.exp} / ${reqExp}`;

  if (playerState.level >= 10) {
    modeSwordBtn.classList.remove('locked');
    modeSwordBtn.textContent = '⚔️ 魔剣 (解放済!)';
  } else {
    modeSwordBtn.classList.add('locked');
    modeSwordBtn.textContent = '🔒 魔剣 (Lv.10)';
  }

  if (currentMode === 'magic') {
    modeMagicBtn.className = 'mode-btn active-magic';
    if (playerState.level >= 10) modeSwordBtn.className = 'mode-btn';
  } else {
    modeMagicBtn.className = 'mode-btn';
    modeSwordBtn.className = 'mode-btn active-sword';
  }
}

function addExp(amount) {
  playerState.exp += amount;
  let leveledUp = false;
  while (playerState.exp >= getNextLevelExp(playerState.level)) {
    playerState.exp -= getNextLevelExp(playerState.level);
    playerState.level++;
    leveledUp = true;
  }
  localStorage.setItem('arcanePlayerV5', JSON.stringify(playerState));
  updateLevelUI();

  if (leveledUp) {
    audio.playLevelUp();
    damagePopups.push({
      x: mage.x + 60, y: mage.y - 85,
      text: playerState.level === 10 ? '🎉 LEVEL 10! 魔剣モード解放!!' : `🆙 LEVEL UP! Lv.${playerState.level}`,
      color: '#ffd700', subColor: '#ffffff', alpha: 1.0, vy: -1.2, isSystem: true
    });
  }
}

modeMagicBtn.addEventListener('click', () => {
  currentMode = 'magic';
  updateLevelUI();
  updateWeaponHud();
});

modeSwordBtn.addEventListener('click', () => {
  if (playerState.level < 10) {
    alert('魔剣モードは Lv.10 に到達すると解放されます！魔法を唱えてレベルを上げましょう！');
    return;
  }
  currentMode = 'sword';
  updateLevelUI();
  updateWeaponHud();
});

devLvUpBtn.addEventListener('click', () => {
  audio.init();
  if (playerState.level < 10) {
    playerState.level = 10;
    playerState.exp = 0;
    localStorage.setItem('arcanePlayerV5', JSON.stringify(playerState));
    audio.playLevelUp();
    updateLevelUI();
    alert('Lv.10になり「⚔️ 魔剣モード」が解放されました！');
  } else {
    addExp(getNextLevelExp(playerState.level));
  }
});

function updateWeaponHud() {
  const cfg = RANK_CONFIG[currentRank];
  weaponHud.textContent = currentMode === 'magic'
    ? `🪄 装備：${cfg.staff} (Rank ${currentRank})`
    : `⚔️ 装備：${cfg.sword} (Rank ${currentRank})`;
  weaponHud.style.borderColor = currentAttr.color;
}

function getHash(str, salt = 0) {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0);
}

function evaluateSpell(text, mode) {
  const cleanText = text.trim();
  if (!cleanText) return null;

  const modeSalt = mode === 'sword' ? 777 : 0;
  const rankRoll = getHash(cleanText, 101 + modeSalt) % 1000;
  let rank = 'D';
  if (rankRoll < 5) rank = 'EX';
  else if (rankRoll < 20) rank = 'SSS';
  else if (rankRoll < 50) rank = 'SS';
  else if (rankRoll < 120) rank = 'S';
  else if (rankRoll < 250) rank = 'A';
  else if (rankRoll < 450) rank = 'B';
  else if (rankRoll < 700) rank = 'C';

  const attrIndex = getHash(cleanText, 202 + modeSalt) % ATTRIBUTES.length;
  const attribute = ATTRIBUTES[attrIndex];
  const skillPool = mode === 'sword' ? SWORD_SKILL_TYPES : MAGIC_SKILL_TYPES;
  const typeIndex = getHash(cleanText, 303 + modeSalt) % skillPool.length;
  const skillType = skillPool[typeIndex];
  const config = RANK_CONFIG[rank];

  const dmgHash = getHash(cleanText, 404 + modeSalt);
  const dmgRatio = (dmgHash % 10000) / 10000;
  const baseDmg = Math.floor(config.minDmg + (config.maxDmg - config.minDmg) * dmgRatio);
  const lvMultiplier = 1 + (playerState.level - 1) * 0.15;
  const exactDamage = Math.floor(baseDmg * lvMultiplier);

  return { cleanText, mode, rank, attribute, skillType, config, exactDamage };
}
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8, -85); ctx.lineTo(-3, -80); ctx.moveTo(-3, -85); ctx.lineTo(-8, -80);
  ctx.moveTo(3, -85);  ctx.lineTo(8, -80);  ctx.moveTo(8, -85);  ctx.lineTo(3, -80);
  ctx.stroke();
  ctx.restore();
}

// ==========================================
// 6. 攻撃アニメーション＆メインループ
// ==========================================
function triggerAttackAnimation(result) {
  currentRank = result.rank;
  currentAttr = result.attribute;
  updateWeaponHud();

  typeHud.textContent = `${result.skillType.icon} 技タイプ：${result.skillType.name}`;
  typeHud.style.borderColor = result.attribute.subColor;

  const tier = result.config.tier;
  const isSword = result.mode === 'sword';
  audio.playCharge(tier, isSword);

  const startX = mage.x + 32, startY = mage.y - 35;
  magicCircles.push({ x: startX, y: startY, radius: 15, maxRadius: 48 + tier * 10, angle: 0, color: result.attribute.color, subColor: result.attribute.subColor, alpha: 1.0, tier });
  magicCircles.push({ x: dummy.x, y: dummy.y - 10, radius: 10, maxRadius: 52 + tier * 12, angle: 0.5, color: result.attribute.subColor, subColor: result.attribute.color, alpha: 0.95, tier });

  activeCast = { phase: 'charge', timer: 0, maxCharge: 30 + tier * 5, result, projX: startX, projY: startY };
}

function executeSkillImpact(startX, startY, targetX, targetY, result) {
  const tier = result.config.tier;
  const color = result.attribute.color;
  const subColor = result.attribute.subColor;
  const skillId = result.skillType.id;
  const isSword = result.mode === 'sword';

  audio.playImpact(tier, isSword, skillId);
  screenShake = 9 + tier * 4.8;
  flashAlpha = Math.min(0.88, 0.25 + tier * 0.08);
  flashColor = tier >= 6 ? '#ffffff' : subColor;
  if (result.config.slow < 1.0) timeScale = result.config.slow;

  if (isSword) {
    mage.dashX = 390;
    const slashCount = 1 + Math.floor(tier / 2);
    for (let s = 0; s < slashCount; s++) {
      activeSwordSlashes.push({
        x: targetX + (Math.random() - 0.5) * 40,
        y: targetY + (Math.random() - 0.5) * 40,
        angle: (Math.PI / 4) * (s % 2 === 0 ? 1 : -1) + (Math.random() - 0.5) * 0.4,
        length: 140 + tier * 24, width: 14 + tier * 4, color, subColor, alpha: 1.0
      });
    }
  }

  dummy.velAngle = 0.2 + (tier * 0.055);
  dummy.hitFlash = 15;

  if (skillId === 'laser') {
    activeBeam = { x1: startX, y1: startY, x2: targetX, y2: targetY, width: 20 + tier * 8, color, subColor, alpha: 1.0 };
  }

  for (let i = 0; i < 2 + Math.ceil(tier / 2); i++) {
    shockwaves.push({
      x: targetX, y: targetY, radius: 12 + i * 18,
      speed: 8 + tier * 2.2 - i * 1.2, alpha: 1.0,
      color: i % 2 === 0 ? color : subColor, lineWidth: 4 + tier * 1.1
    });
  }

  const count = result.config.count;
  for (let i = 0; i < count; i++) {
    let px = targetX, py = targetY, vx = 0, vy = 0;
    if (skillId === 'laser') {
      const t = Math.random();
      px = startX + (targetX - startX) * t;
      py = startY + (targetY - startY) * t + (Math.random() - 0.5) * (22 + tier * 5);
      vx = (Math.random() - 0.5) * 8; vy = (Math.random() - 0.5) * 15;
    } else if (skillId === 'meteor') {
      px = targetX + (Math.random() - 0.5) * 240; py = -20 - Math.random() * 160;
      vx = (targetX - px) * 0.06; vy = 13 + Math.random() * 10;
    } else if (skillId === 'vortex') {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * (85 + tier * 15);
      px = targetX + Math.cos(angle) * dist; py = targetY + Math.sin(angle) * dist;
      vx = -Math.sin(angle) * 9.5; vy = Math.cos(angle) * 9.5;
    } else if (skillId === 'slash') {
      const slashAngle = (i % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
      const dist = (Math.random() - 0.5) * (200 + tier * 26);
      px = targetX + Math.cos(slashAngle) * dist; py = targetY + Math.sin(slashAngle) * dist;
      vx = Math.cos(slashAngle) * (Math.random() * 10 - 5); vy = Math.sin(slashAngle) * (Math.random() * 10 - 5);
    } else {
      const angle = Math.random() * Math.PI * 2;
      const speed = (Math.random() * 10 + 2) * (0.8 + tier * 0.18);
      vx = Math.cos(angle) * speed; vy = Math.sin(angle) * speed;
    }

    particles.push({
      x: px, y: py, vx, vy,
      size: Math.random() * (5 + tier * 1.2) + 2.5,
      color: Math.random() > 0.3 ? color : subColor,
      alpha: 1.0, decay: 0.012 + Math.random() * 0.015,
      gravity: skillId === 'meteor' ? 0.2 : 0
    });
  }

  damagePopups.push({
    x: dummy.x - 50, y: dummy.y - 75,
    text: `${result.exactDamage.toLocaleString()} DAMAGE!`,
    color, subColor, alpha: 1.0, vy: -1.8
  });
}
  if (result.mode === 'magic') {
    if (!discoveredMagic[key]) {
      discoveredMagic[key] = result.cleanText;
      localStorage.setItem('magicDexV5', JSON.stringify(discoveredMagic));
      isNew = true;
    }
  } else {
    if (!discoveredSword[key]) {
      discoveredSword[key] = result.cleanText;
      localStorage.setItem('swordDexV5', JSON.stringify(discoveredSword));
      isNew = true;
    }
  }

  addExp(result.config.exp);
  currentDexTab = result.mode;
  tabMagicDex.classList.toggle('active', currentMode === 'magic');
  tabSwordDex.classList.toggle('active', currentMode === 'sword');
  renderDex();
  triggerAttackAnimation(result);

  const modeLabel = result.mode === 'sword' ? '⚔️ 魔剣詠唱' : '🪄 魔法詠唱';
  const weaponName = result.mode === 'sword' ? result.config.sword : result.config.staff;

  resultBox.style.borderColor = result.attribute.color;
  resultBox.innerHTML = `${isNew ? '<div class="new-badge">NEW! 図鑑登録</div>' : ''}
    <div class="result-top">
      <span class="tag-badge" style="background: #ffffff15; color: #ffd700; border: 1px solid #ffd700;">${modeLabel}</span>
      <span class="tag-badge" style="background: ${result.attribute.color}22; color: ${result.attribute.color}; border: 1px solid ${result.attribute.color};">${result.attribute.icon} ${result.attribute.name}属性</span>
      <span class="tag-badge" style="background: #ffffff15; color: #fff; border: 1px solid #666;">${result.skillType.icon} ${result.skillType.name}</span>
      <span class="rarity rank-${result.rank}">${result.rank}</span>
    </div>
    <div class="magic-desc">
      【${weaponName}】詠唱「<strong>${result.cleanText}</strong>」→ <strong>${result.exactDamage.toLocaleString()}</strong> ダメージ！(+${result.config.exp} EXP)<br>
      ${result.config.desc}${result.attribute.name}の${result.skillType.name}が炸裂！
    </div>`;
}

castBtn.addEventListener('click', castAction);
spellInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') castAction(); });

bgmToggleBtn.addEventListener('click', () => {
  audio.init();
  audio.bgmEnabled = !audio.bgmEnabled;
  bgmToggleBtn.textContent = audio.bgmEnabled ? '🔊 BGM: ON' : '🔇 BGM: OFF';
});

resetBtn.addEventListener('click', () => {
  if (confirm('レベル・魔法図鑑・魔剣図鑑の記録をすべてリセットしますか？')) {
    playerState = { level: 1, exp: 0 };
    discoveredMagic = {}; discoveredSword = {}; currentMode = 'magic';
    localStorage.removeItem('arcanePlayerV5');
    localStorage.removeItem('magicDexV5');
    localStorage.removeItem('swordDexV5');
    updateLevelUI(); renderDex();
  }
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'ja-JP';
  recognition.interimResults = false;

  voiceBtn.addEventListener('click', () => {
    audio.init();
    try {
      recognition.start();
      voiceBtn.classList.add('listening');
      voiceBtn.textContent = '🎤 聴き取り中...';
    } catch (err) {
      voiceBtn.classList.remove('listening');
      voiceBtn.textContent = '🎤 詠唱';
    }
  });

  recognition.onresult = (event) => {
    spellInput.value = event.results[0][0].transcript;
    castAction();
  };

  recognition.onend = () => {
    voiceBtn.classList.remove('listening');
    voiceBtn.textContent = '🎤 詠唱';
  };

  recognition.onerror = () => {
    voiceBtn.classList.remove('listening');
    voiceBtn.textContent = '🎤 詠唱';
    alert('音声がうまく認識できませんでした。もう一度お試しください。');
  };
} else {
  voiceBtn.style.display = 'none';
}

updateLevelUI();
updateWeaponHud();
renderDex();
requestAnimationFrame(updateAndDraw);
