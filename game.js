const sysStatus = document.getElementById('sysStatus');
const fpsMonitor = document.getElementById('fpsMonitor');
const particleMonitor = document.getElementById('particleMonitor');
const audioMonitor = document.getElementById('audioMonitor');

let frameCount = 0;
let lastFpsTime = performance.now();
window.addEventListener('error', (e) => { sysStatus.textContent = 'ERR: ' + e.message; });

// 1. 反響サウンドエンジン
class ArcaneAudio {
  constructor() {
    this.ctx = null; this.bgmEnabled = true; this.bgmTimer = null;
    this.master = null; this.delay = null;
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.4;
      this.delay = this.ctx.createDelay(2.0); this.delay.delayTime.value = 0.28;
      const fb = this.ctx.createGain(); fb.gain.value = 0.45;
      const flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 2400;
      this.delay.connect(flt); flt.connect(fb); fb.connect(this.delay);
      this.master.connect(this.ctx.destination); this.delay.connect(this.ctx.destination);
      this.startBGM();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    audioMonitor.textContent = '音響: 稼働中';
  }
  startBGM() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 587.33, 392.00];
    let step = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = step % 4 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.07, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(g); g.connect(this.master); g.connect(this.delay);
      osc.start(now); osc.stop(now + 1.9); step++;
    }, 540);
  }
  playCharge(tier, isSword) {
    if (!this.ctx || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = isSword ? 'sawtooth' : (i === 0 ? 'sine' : 'triangle');
      const f = (isSword ? 240 : 180) + i * 95 + tier * 22;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 2.5, now + 0.65);
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(g); g.connect(this.master); g.connect(this.delay);
      osc.start(now); osc.stop(now + 0.8);
    }
  }
  playImpact(tier, isSword, type) {
    if (!this.ctx || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator(), sg = this.ctx.createGain();
    sub.type = 'sine'; sub.frequency.setValueAtTime(150 + tier * 15, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.65 + tier * 0.1);
    sg.gain.setValueAtTime(0.4, now); sg.gain.exponentialRampToValueAtTime(0.001, now + 0.75 + tier * 0.1);
    sub.connect(sg); sg.connect(this.master); sg.connect(this.delay);
    sub.start(now); sub.stop(now + 0.85 + tier * 0.1);

    const fx = this.ctx.createOscillator(), fg = this.ctx.createGain();
    fx.type = isSword ? 'sawtooth' : (type === 'laser' ? 'sawtooth' : 'square');
    fx.frequency.setValueAtTime(isSword ? 1800 : (type === 'laser' ? 1300 : 650), now);
    fx.frequency.exponentialRampToValueAtTime(isSword ? 320 : (type === 'laser' ? 200 : 80), now + 0.42);
    fg.gain.setValueAtTime(0.18, now); fg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    fx.connect(fg); fg.connect(this.delay); fx.start(now); fx.stop(now + 0.52);
  }
  playLevelUp() {
    if (!this.ctx || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.15, now + i * 0.08); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.6);
      osc.connect(g); g.connect(this.master); g.connect(this.delay);
      osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.65);
    });
  }
}

const audio = new ArcaneAudio();

// 2. タイトル画面の巨大魔法陣
const titleScreen = document.getElementById('titleScreen');
const titleBgCanvas = document.getElementById('titleBgCanvas');
const tCtx = titleBgCanvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
let titleActive = true;

function resizeTitle() { titleBgCanvas.width = window.innerWidth; titleBgCanvas.height = window.innerHeight; }
window.addEventListener('resize', resizeTitle); resizeTitle();

function drawTitle(time) {
  if (!titleActive) return;
  tCtx.fillStyle = 'rgba(7, 7, 15, 0.25)';
  tCtx.fillRect(0, 0, titleBgCanvas.width, titleBgCanvas.height);
  const cx = titleBgCanvas.width / 2, cy = titleBgCanvas.height / 2, r = Math.min(cx, cy) * 0.88;
  tCtx.save(); tCtx.translate(cx, cy); tCtx.shadowBlur = 20; tCtx.shadowColor = '#9d4edd';
  tCtx.save(); tCtx.rotate(time * 0.0003); tCtx.strokeStyle = 'rgba(157, 78, 221, 0.55)'; tCtx.lineWidth = 4;
  tCtx.beginPath(); tCtx.arc(0, 0, r, 0, Math.PI * 2); tCtx.stroke();
  tCtx.restore();
  tCtx.save(); tCtx.rotate(-time * 0.0005); tCtx.strokeStyle = 'rgba(0, 255, 255, 0.45)'; tCtx.lineWidth = 3;
  for (let o = 0; o < 2; o++) {
    tCtx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * Math.PI * 2) / 3 + (o * Math.PI) / 3;
      const px = Math.cos(a) * (r * 0.82), py = Math.sin(a) * (r * 0.82);
      i === 0 ? tCtx.moveTo(px, py) : tCtx.lineTo(px, py);
    }
    tCtx.stroke();
  }
  tCtx.restore();
  tCtx.restore();
  requestAnimationFrame(drawTitle);
}
requestAnimationFrame(drawTitle);

startBtn.addEventListener('click', () => { audio.init(); titleActive = false; titleScreen.style.display = 'none'; });
// 3. ゲームデータ＆対戦バランス定義
const canvas = document.getElementById('arenaCanvas'), ctx = canvas.getContext('2d');
const spellInput = document.getElementById('spellInput'), castBtn = document.getElementById('castBtn');
const voiceBtn = document.getElementById('voiceBtn'), bgmToggleBtn = document.getElementById('bgmToggleBtn');
const resultBox = document.getElementById('result-box'), dexGrid = document.getElementById('dexGrid');
const resetBtn = document.getElementById('resetBtn'), weaponHud = document.getElementById('weaponHud');
const comboHud = document.getElementById('comboHud'), typeHud = document.getElementById('typeHud');
const levelDisplay = document.getElementById('levelDisplay'), expBarFill = document.getElementById('expBarFill');
const expText = document.getElementById('expText'), modeMagicBtn = document.getElementById('modeMagicBtn');
const modeSwordBtn = document.getElementById('modeSwordBtn'), battleToggleBtn = document.getElementById('battleToggleBtn');
const devLvUpBtn = document.getElementById('devLvUpBtn'), tabMagicDex = document.getElementById('tabMagicDex');
const tabSwordDex = document.getElementById('tabSwordDex'), magicDexCount = document.getElementById('magicDexCount');
const swordDexCount = document.getElementById('swordDexCount');

const RANK_CONFIG = {
  'EX':  { tier: 8, staff: '創世神杖・アルカディア',     sword: '終焉神剣・ラグナロクEX',     exp: 350, minDmg: 100000000000, maxDmg: 999999999999, battleDmg: 50, slow: 0.14, count: 400, size: 36, desc: '【神話級】天地を創造し次元ごと断ち切る究極の' },
  'SSS': { tier: 7, staff: '星屑の天杖・アストラル',     sword: '天帝の聖魔剣・エクスカリバー', exp: 200, minDmg: 1000000000,   maxDmg: 9999999999,   battleDmg: 36, slow: 0.20, count: 280, size: 30, desc: '【天災級】星々の輝きを宿し空間を支配する' },
  'SS':  { tier: 6, staff: '竜王の覇杖・ドラグーン',     sword: '黒竜の魔双剣・バハムート',   exp: 130, minDmg: 50000000,     maxDmg: 499999999,    battleDmg: 27, slow: 0.28, count: 210, size: 24, desc: '【国家級】王者の風格と圧倒的破壊力を誇る' },
  'S':   { tier: 5, staff: '大賢者の聖杖・ミスリル',     sword: '白銀の聖騎士剣・クラウソラス', exp: 90,  minDmg: 2500000,      maxDmg: 19999999,     battleDmg: 20, slow: 0.40, count: 150, size: 19, desc: '【上級】まばゆい閃光と極大の衝撃波を放つ' },
  'A':   { tier: 4, staff: '蒼銀の魔導杖・シルフィード', sword: '蒼炎の魔導剣・デュランダル',   exp: 65,  minDmg: 150000,       maxDmg: 999999,       battleDmg: 15, slow: 0.65, count: 110, size: 15, desc: '【中級】洗練された高密度エネルギーを纏う' },
  'B':   { tier: 3, staff: '輝石の結晶杖・プリズム',     sword: '輝結晶の魔剣・クリスタルエッジ', exp: 45, minDmg: 12000,        maxDmg: 89999,        battleDmg: 11, slow: 1.0,  count: 80,  size: 12, desc: '【初級】鋭い光の軌跡を描いて貫く' },
  'C':   { tier: 2, staff: '紫電の刻印杖・ルーンワンド', sword: 'ルーン刻みの魔鉄剣・ブレイブ', exp: 35,  minDmg: 1500,         maxDmg: 9999,         battleDmg: 8,  slow: 1.0,  count: 55,  size: 10, desc: '【見習い】鮮烈な魔力の火花を散らす' },
  'D':   { tier: 1, staff: '星詠みの結晶杖・スターライト', sword: '蒼鋼の魔導剣・アストラルエッジ', exp: 25, minDmg: 120,        maxDmg: 999,          battleDmg: 5,  slow: 1.0,  count: 35,  size: 8,  desc: '【基本】シャープな魔力と美しい魔法陣を展開する' }
};
const RANKS = ['EX', 'SSS', 'SS', 'S', 'A', 'B', 'C', 'D'];
const ATTRIBUTES = [
  { id: 'fire', name: '炎', icon: '🔥', color: '#ff2a00', subColor: '#ffbe0b' },
  { id: 'water', name: '水', icon: '💧', color: '#0077ff', subColor: '#00f5d4' },
  { id: 'wind', name: '風', icon: '🌪️', color: '#00e676', subColor: '#b9fbc0' },
  { id: 'earth', name: '地', icon: '🪨', color: '#d97706', subColor: '#fde68a' },
  { id: 'thunder', name: '雷', icon: '⚡', color: '#ffd60a', subColor: '#ffffff' },
  { id: 'ice', name: '氷', icon: '❄️', color: '#00bbf9', subColor: '#e0fbfc' },
  { id: 'light', name: '光', icon: '✨', color: '#ffea00', subColor: '#ffffff' },
  { id: 'dark', name: '闇', icon: '🌑', color: '#9d4edd', subColor: '#ff007f' },
  { id: 'gravity', name: '重力', icon: '🌀', color: '#f72585', subColor: '#7209b7' },
  { id: 'time', name: '時空', icon: '⏳', color: '#00f5d4', subColor: '#fee440' }
];
const MAGIC_TYPES = [
  { id: 'laser', name: '極太レーザー系', icon: '☄️' }, { id: 'explosion', name: '大爆発ノヴァ系', icon: '💥' },
  { id: 'meteor', name: '天空流星群系', icon: '🌠' }, { id: 'vortex', name: '重力崩壊渦系', icon: '🌀' },
  { id: 'slash', name: '次元閃光斬系', icon: '⚔️' }
];
const SWORD_TYPES = [
  { id: 'slash', name: '神速十字次元斬', icon: '⚔️' }, { id: 'laser', name: '魔剣極太ソードビーム', icon: '🔦' },
  { id: 'meteor', name: '天翔る千本魔剣乱舞', icon: '🗡️' }, { id: 'explosion', name: '魔力解放ノヴァブレイク', icon: '💥' },
  { id: 'vortex', name: '蒼穹回転竜巻斬撃', icon: '🌪️' }
];

let player = JSON.parse(localStorage.getItem('arcanePlayerV6')) || { level: 1, exp: 0, wins: 0 };
let dexMagic = JSON.parse(localStorage.getItem('magicDexV6')) || {};
let dexSword = JSON.parse(localStorage.getItem('swordDexV6')) || {};
let currentMode = 'magic', currentDexTab = 'magic', isBattleMode = false, currentRank = 'D', currentAttr = ATTRIBUTES[0];
let comboCount = 0, lastCastTime = 0, playerHP = 100, playerMaxHP = 100, enemyHP = 150, enemyMaxHP = 150, enemyName = '闇の魔導士・シャドウ';
let timeScale = 1.0, screenShake = 0, flashAlpha = 0, flashColor = '#ffffff';
const mage = { x: 145, y: 260, dashX: 0, hitFlash: 0 }, dummy = { x: 645, y: 260, angle: 0, velAngle: 0, hitFlash: 0, dashX: 0 };
let activeCast = null, activeBeam = null, slashes = [], particles = [], waves = [], popups = [], circles = [];

function updateLevelUI() {
  const req = player.level * 100;
  levelDisplay.textContent = `Lv.${player.level}`;
  expBarFill.style.width = `${Math.min(100, (player.exp / req) * 100)}%`;
  expText.textContent = `EXP: ${player.exp} / ${req}`;
  if (player.level >= 10) {
    modeSwordBtn.classList.remove('locked'); modeSwordBtn.textContent = '⚔️ 魔剣 (解放済)';
  } else {
    modeSwordBtn.classList.add('locked'); modeSwordBtn.textContent = '🔒 魔剣 (Lv.10)';
  }
  modeMagicBtn.className = currentMode === 'magic' ? 'mode-btn active-magic' : 'mode-btn';
  if (player.level >= 10) modeSwordBtn.className = currentMode === 'sword' ? 'mode-btn active-sword' : 'mode-btn';
}

function addExp(amt) {
  player.exp += amt; let up = false;
  while (player.exp >= player.level * 100) { player.exp -= player.level * 100; player.level++; up = true; }
  localStorage.setItem('arcanePlayerV6', JSON.stringify(player)); updateLevelUI();
  if (up) {
    audio.playLevelUp();
    popups.push({ x: mage.x + 60, y: mage.y - 85, text: player.level === 10 ? '🎉 LEVEL 10! 魔剣解放!!' : `🆙 LEVEL UP! Lv.${player.level}`, color: '#ffd700', subColor: '#ffffff', alpha: 1.0, vy: -1.2, isSys: true });
  }
}

function startNewBattle() {
  const enemies = ['闇の魔導士・シャドウ', '紅蓮の魔剣士・イグニス', '氷獄の女王・コキュートス', '深淵の魔王・アビスロード'];
  enemyName = enemies[player.wins % enemies.length];
  playerMaxHP = 100 + (player.level - 1) * 10; playerHP = playerMaxHP;
  enemyMaxHP = 120 + player.wins * 30; enemyHP = enemyMaxHP;
}

battleToggleBtn.addEventListener('click', () => {
  isBattleMode = !isBattleMode;
  if (isBattleMode) {
    startNewBattle();
    battleToggleBtn.textContent = '⚔️ 対戦モード中';
    battleToggleBtn.style.background = 'rgba(255,0,127,0.3)'; battleToggleBtn.style.color = '#fff';
  } else {
    battleToggleBtn.textContent = '🎯 練習モード';
    battleToggleBtn.style.background = '#1a1a2e'; battleToggleBtn.style.color = '#ff85a1';
  }
});

modeMagicBtn.addEventListener('click', () => { currentMode = 'magic'; updateLevelUI(); updateWeaponHud(); });
modeSwordBtn.addEventListener('click', () => {
  if (player.level < 10) { alert('Lv.10で解放されます！'); return; }
  currentMode = 'sword'; updateLevelUI(); updateWeaponHud();
});
devLvUpBtn.addEventListener('click', () => {
  audio.init();
  if (player.level < 10) { player.level = 10; player.exp = 0; localStorage.setItem('arcanePlayerV6', JSON.stringify(player)); audio.playLevelUp(); updateLevelUI(); }
  else addExp(player.level * 100);
});

function updateWeaponHud() {
  const cfg = RANK_CONFIG[currentRank];
  weaponHud.textContent = currentMode === 'magic' ? `🪄 装備：${cfg.staff} (${currentRank})` : `⚔️ 装備：${cfg.sword} (${currentRank})`;
  weaponHud.style.borderColor = currentAttr.color;
}
function getHash(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}

function evaluateSpell(text, mode) {
  const clean = text.trim(); if (!clean) return null;
  const salt = mode === 'sword' ? 777 : 0;
  const roll = getHash(clean, 101 + salt) % 1000;
  let rank = 'D';
  if (roll < 5) rank = 'EX'; else if (roll < 20) rank = 'SSS'; else if (roll < 50) rank = 'SS';
  else if (roll < 120) rank = 'S'; else if (roll < 250) rank = 'A'; else if (roll < 450) rank = 'B'; else if (roll < 700) rank = 'C';
  const attr = ATTRIBUTES[getHash(clean, 202 + salt) % ATTRIBUTES.length];
  const pool = mode === 'sword' ? SWORD_TYPES : MAGIC_TYPES;
  const skill = pool[getHash(clean, 303 + salt) % pool.length];
  const cfg = RANK_CONFIG[rank];
  const ratio = (getHash(clean, 404 + salt) % 10000) / 10000;

  const now = Date.now();
  comboCount = (now - lastCastTime < 12000) ? comboCount + 1 : 1;
  lastCastTime = now;
  const comboMult = 1 + (comboCount - 1) * 0.1;
  comboHud.textContent = `🔥 ${comboCount} COMBO (x${comboMult.toFixed(1)})`;

  const trainDmg = Math.floor((cfg.minDmg + (cfg.maxDmg - cfg.minDmg) * ratio) * (1 + (player.level - 1) * 0.15) * comboMult);
  const vsDmg = Math.max(1, Math.round((cfg.battleDmg + (ratio * 4 - 2)) * (1 + (comboCount - 1) * 0.05)));
  return { clean, mode, rank, attr, skill, cfg, trainDmg, vsDmg, comboCount };
}

function drawCircle(mc) {
  ctx.save(); ctx.translate(mc.x, mc.y); ctx.globalAlpha = mc.alpha; ctx.shadowBlur = 15 + mc.tier * 3; ctx.shadowColor = mc.color;
  ctx.save(); ctx.rotate(mc.angle); ctx.strokeStyle = mc.color; ctx.lineWidth = 2 + mc.tier * 0.4;
  ctx.beginPath(); ctx.arc(0, 0, mc.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let j = 0; j <= 6; j++) { const a = (j * Math.PI) / 3; j === 0 ? ctx.moveTo(Math.cos(a)*mc.radius, Math.sin(a)*mc.radius) : ctx.lineTo(Math.cos(a)*mc.radius, Math.sin(a)*mc.radius); }
  ctx.stroke(); ctx.restore();
  ctx.save(); ctx.rotate(-mc.angle * 1.5); ctx.strokeStyle = mc.subColor; ctx.lineWidth = 1.5 + mc.tier * 0.25;
  ctx.beginPath(); ctx.arc(0, 0, mc.radius * 0.65, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  ctx.restore();
}
function drawStaff(time, tier, color) {
  const sx = 30, botY = 42, topY = -42 - tier * 3.2;
  ctx.save(); ctx.shadowBlur = 12 + tier * 3; ctx.shadowColor = color;
  ctx.strokeStyle = tier === 8 ? '#ffd700' : tier >= 5 ? '#f8fafc' : '#94a3b8';
  ctx.lineWidth = 4 + tier * 0.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, botY); ctx.lineTo(sx, topY); ctx.stroke();
  ctx.strokeStyle = tier >= 6 ? '#ffd700' : '#e2e8f0'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(sx, topY, 12 + tier * 1.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  if (tier === 8) {
    ctx.save(); ctx.translate(sx, topY);
    for (let w = -1; w <= 1; w += 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w*42, -28, w*52, -45); ctx.quadraticCurveTo(w*28, -10, 0, 8); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(w*38, 12, w*46, 30); ctx.quadraticCurveTo(w*22, 16, 0, 12); ctx.fill();
    }
    ctx.rotate(time * 0.006); ctx.strokeStyle = '#ff007f'; ctx.lineWidth = 2.5; ctx.strokeRect(-18, -18, 36, 36);
    ctx.restore();
  }
  const orbR = 7 + tier * 1.1; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(sx, topY, orbR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - orbR*0.3, topY - orbR*0.3, orbR*0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { x: sx, y: topY };
}

function drawSword(time, tier, color) {
  const sx = 32, hiltY = 12, len = 68 + tier * 6, w = 6 + tier * 0.7;
  ctx.save(); ctx.translate(sx, hiltY); ctx.rotate(0.28); ctx.shadowBlur = 15 + tier * 3; ctx.shadowColor = color;
  if (tier === 8) {
    ctx.save(); ctx.translate(0, -len * 0.45);
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side*48, -25, side*60, -50); ctx.quadraticCurveTo(side*32, -5, 0, 12); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(side*42, 18, side*50, 38); ctx.quadraticCurveTo(side*24, 20, 0, 18); ctx.fill();
    }
    ctx.rotate(-time * 0.008); ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = tier >= 6 ? '#ffffff' : '#cbd5e1';
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w*0.85, -len+14); ctx.lineTo(0, -len); ctx.lineTo(w*0.85, -len+14); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2 + tier * 0.35; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -len+10); ctx.stroke();
  ctx.fillStyle = tier >= 6 ? '#ffd700' : '#475569';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-16-tier*2, -6-tier); ctx.lineTo(-10-tier, 6); ctx.lineTo(0, 8); ctx.lineTo(10+tier, 6); ctx.lineTo(16+tier*2, -6-tier); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(-3, 6, 6, 18);
  ctx.restore();
  return { x: sx + Math.sin(0.28) * len, y: hiltY - Math.cos(0.28) * len };
}
function drawScene(time) {
  ctx.fillStyle = isBattleMode ? '#18122b' : '#f4f7fb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = isBattleMode ? '#2d244d' : '#cbd5e1'; ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 305); ctx.lineTo(canvas.width, 305); ctx.stroke();

  const tier = RANK_CONFIG[currentRank].tier, color = currentAttr.color, subColor = currentAttr.subColor;
  mage.dashX *= 0.85; dummy.dashX *= 0.85;
  ctx.save(); ctx.translate(mage.x + mage.dashX, mage.y);
  const auraR = 42 + tier * 7 + Math.sin(time * 0.01) * 6;
  const grad = ctx.createRadialGradient(0, 5, 5, 0, 5, auraR);
  grad.addColorStop(0, tier === 8 ? 'rgba(255,255,255,0.95)' : color + 'bb');
  grad.addColorStop(0.6, subColor + '44'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 5, auraR, 0, Math.PI * 2); ctx.fill();
  if (tier === 8) {
    ctx.save(); ctx.translate(0, -15); ctx.rotate(time * 0.002); ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  drawCircle({ x: 0, y: 42, radius: 28 + tier * 3.5, angle: time * 0.0025, color, subColor, alpha: 0.85, tier });
  ctx.fillStyle = mage.hitFlash > 0 ? '#ff0055' : (currentMode === 'sword' ? '#0f172a' : '#1e1b4b');
  ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-20, 42); ctx.lineTo(20, 42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fed7aa'; ctx.beginPath(); ctx.arc(0, -24, 12, 0, Math.PI * 2); ctx.fill();
  if (currentMode === 'magic') {
    ctx.fillStyle = '#312e81'; ctx.beginPath(); ctx.moveTo(-24, -30); ctx.lineTo(24, -30); ctx.lineTo(0, -64); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(0, -27, 13, Math.PI, Math.PI * 2); ctx.fill();
  }
  const tip = currentMode === 'magic' ? drawStaff(time, tier, color) : drawSword(time, tier, color);
  ctx.restore();

  ctx.save(); ctx.translate(dummy.x + dummy.dashX, dummy.y + 44); ctx.rotate(dummy.angle);
  if (!isBattleMode) {
    ctx.fillStyle = '#5c4033'; ctx.fillRect(-5, -80, 10, 80); ctx.fillRect(-28, -55, 56, 8);
    ctx.fillStyle = dummy.hitFlash > 0 ? '#ffffff' : '#eab308';
    ctx.beginPath(); ctx.roundRect(-18, -64, 36, 42, 8); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -82, 16, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = dummy.hitFlash > 0 ? '#ffffff' : '#4c1d95';
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-24, 0); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f87171'; ctx.beginPath(); ctx.arc(0, -68, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(-12, -76); ctx.lineTo(-20, -92); ctx.lineTo(-4, -80); ctx.moveTo(12, -76); ctx.lineTo(20, -92); ctx.lineTo(4, -80); ctx.fill();
  }
  ctx.restore();

  if (isBattleMode) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(30, 52, 240, 36); ctx.fillRect(530, 52, 240, 36);
    ctx.fillStyle = '#333'; ctx.fillRect(40, 72, 220, 10); ctx.fillRect(540, 72, 220, 10);
    ctx.fillStyle = '#00ff88'; ctx.fillRect(40, 72, 220 * Math.max(0, playerHP / playerMaxHP), 10);
    ctx.fillStyle = '#ff007f'; ctx.fillRect(540, 72, 220 * Math.max(0, enemyHP / enemyMaxHP), 10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText(`YOU HP: ${playerHP}/${playerMaxHP}`, 40, 66);
    ctx.fillText(`${enemyName} HP: ${enemyHP}/${enemyMaxHP}`, 540, 66);
  }
  return { tipX: mage.x + mage.dashX + tip.x, tipY: mage.y + tip.y };
}
function executeImpact(sx, sy, tx, ty, res) {
  const tier = res.cfg.tier, color = res.attr.color, sub = res.attr.subColor, sid = res.skill.id;
  audio.playImpact(tier, res.mode === 'sword', sid);
  screenShake = 9 + tier * 4.8;
  flashAlpha = Math.min(0.88, 0.25 + tier * 0.08);
  flashColor = tier >= 6 ? '#ffffff' : sub;
  if (res.cfg.slow < 1.0) timeScale = res.cfg.slow;

  if (res.mode === 'sword') {
    mage.dashX = 390;
    for (let s = 0; s < 1 + Math.floor(tier / 2); s++) {
      slashes.push({ x: tx + (Math.random()-0.5)*40, y: ty + (Math.random()-0.5)*40, angle: (Math.PI/4)*(s%2===0?1:-1), length: 140+tier*24, width: 14+tier*4, color, alpha: 1.0 });
    }
  }

  dummy.velAngle = 0.2 + tier * 0.055; dummy.hitFlash = 15;
  if (sid === 'laser') activeBeam = { x1: sx, y1: sy, x2: tx, y2: ty, width: 20 + tier * 8, color, alpha: 1.0 };
  for (let i = 0; i < 2 + Math.ceil(tier / 2); i++) {
    waves.push({ x: tx, y: ty, radius: 12 + i * 18, speed: 8 + tier * 2.2 - i * 1.2, alpha: 1.0, color: i % 2 === 0 ? color : sub, lw: 4 + tier });
  }
  for (let i = 0; i < res.cfg.count; i++) {
    const a = Math.random() * Math.PI * 2, spd = (Math.random() * 10 + 2) * (0.8 + tier * 0.18);
    particles.push({ x: tx, y: ty, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, size: Math.random() * (5 + tier * 1.2) + 2.5, color: Math.random() > 0.3 ? color : sub, alpha: 1.0, decay: 0.015 });
  }

  const shownDmg = isBattleMode ? res.vsDmg : res.trainDmg;
  popups.push({ x: dummy.x - 50, y: dummy.y - 75, text: `${shownDmg.toLocaleString()} DMG! (${res.comboCount}COMBO)`, color, subColor: sub, alpha: 1.0, vy: -1.8 });

  if (isBattleMode) {
    enemyHP = Math.max(0, enemyHP - res.vsDmg);
    if (enemyHP <= 0) {
      player.wins++; addExp(200);
      popups.push({ x: 400, y: 150, text: `🏆 ${enemyName}撃破！ +200EXP`, color: '#ffd700', subColor: '#00ffff', alpha: 1.0, vy: -0.8, isSys: true });
      setTimeout(() => { if (isBattleMode) startNewBattle(); }, 1800);
    } else {
      setTimeout(() => {
        if (!isBattleMode || enemyHP <= 0) return;
        const eDmg = Math.floor(8 + Math.random() * 12 + player.wins * 2);
        playerHP = Math.max(0, playerHP - eDmg);
        dummy.dashX = -250; mage.hitFlash = 14; screenShake = 12;
        popups.push({ x: mage.x + 20, y: mage.y - 60, text: `敵の反撃！ -${eDmg} HP`, color: '#ff0055', subColor: '#ff85a1', alpha: 1.0, vy: -1.5, isSys: true });
        if (playerHP <= 0) {
          comboCount = 0; comboHud.textContent = '🔥 0 COMBO';
          popups.push({ x: 400, y: 150, text: '💀 敗北…回復して再戦！', color: '#ff0055', subColor: '#fff', alpha: 1.0, vy: -0.8, isSys: true });
          setTimeout(() => { if (isBattleMode) startNewBattle(); }, 1800);
        }
      }, 650);
    }
  }
}
function loop(time) {
  frameCount++;
  if (time - lastFpsTime >= 500) {
    fpsMonitor.textContent = `FPS: ${Math.round((frameCount * 1000) / (time - lastFpsTime))}`;
    particleMonitor.textContent = `粒子: ${particles.length}`;
    frameCount = 0; lastFpsTime = time;
  }
  if (timeScale < 1.0) { timeScale += (1.0 - timeScale) * 0.032; if (timeScale > 0.98) timeScale = 1.0; }

  ctx.save();
  if (screenShake > 0.2) { ctx.translate((Math.random()-0.5)*screenShake, (Math.random()-0.5)*screenShake); screenShake *= 0.89; }
  const tip = drawScene(time);
  dummy.velAngle += (-0.08 * dummy.angle) * timeScale; dummy.velAngle *= Math.pow(0.92, timeScale); dummy.angle += dummy.velAngle * timeScale;
  if (dummy.hitFlash > 0) dummy.hitFlash--;
  if (mage.hitFlash > 0) mage.hitFlash--;

  for (let i = circles.length - 1; i >= 0; i--) {
    const c = circles[i]; c.angle += 0.07 * timeScale; c.radius += (c.maxR - c.radius) * 0.16 * timeScale; drawCircle(c);
    if (!activeCast || activeCast.phase !== 'charge') { c.alpha -= 0.025 * timeScale; if (c.alpha <= 0) circles.splice(i, 1); }
  }

  if (activeCast) {
    const res = activeCast.res, tier = res.cfg.tier;
    if (activeCast.phase === 'charge') {
      activeCast.timer += timeScale; activeCast.px = tip.tipX; activeCast.py = tip.tipY;
      const sz = res.cfg.size * Math.min(1, activeCast.timer / activeCast.maxC);
      ctx.save(); ctx.fillStyle = res.attr.color; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, sz, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (activeCast.timer >= activeCast.maxC) {
        if (res.skill.id === 'laser' || res.mode === 'sword') { executeImpact(activeCast.px, activeCast.py, dummy.x, dummy.y - 15, res); activeCast = null; }
        else activeCast.phase = 'fly';
      }
    } else {
      const dx = dummy.x - activeCast.px, dy = (dummy.y - 15) - activeCast.py, dist = Math.hypot(dx, dy), spd = (18 + tier * 2.5) * timeScale;
      ctx.save(); ctx.fillStyle = res.attr.color; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, res.cfg.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (dist <= spd) { executeImpact(tip.tipX, tip.tipY, dummy.x, dummy.y - 15, res); activeCast = null; }
      else { activeCast.px += (dx / dist) * spd; activeCast.py += (dy / dist) * spd; }
    }
  }

  for (let i = slashes.length - 1; i >= 0; i--) {
    const s = slashes[i]; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.globalAlpha = s.alpha; ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.ellipse(0, 0, s.length, s.width, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    s.alpha -= 0.035 * timeScale; if (s.alpha <= 0) slashes.splice(i, 1);
  }
  if (activeBeam) {
    ctx.save(); ctx.globalAlpha = activeBeam.alpha; ctx.strokeStyle = activeBeam.color; ctx.lineWidth = activeBeam.width;
    ctx.beginPath(); ctx.moveTo(activeBeam.x1, activeBeam.y1); ctx.lineTo(activeBeam.x2, activeBeam.y2); ctx.stroke(); ctx.restore();
    activeBeam.alpha -= 0.035 * timeScale; if (activeBeam.alpha <= 0) activeBeam = null;
  }
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.radius += w.speed * timeScale; w.alpha -= 0.025 * timeScale;
    if (w.alpha <= 0) { waves.splice(i, 1); continue; }
    ctx.save(); ctx.strokeStyle = w.color; ctx.globalAlpha = w.alpha; ctx.lineWidth = w.lw; ctx.beginPath(); ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx * timeScale; p.y += p.vy * timeScale; p.alpha -= p.decay * timeScale;
    if (p.alpha <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  for (let i = popups.length - 1; i >= 0; i--) {
    const d = popups[i]; d.y += d.vy * timeScale; d.alpha -= 0.012 * timeScale;
    if (d.alpha <= 0) { popups.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = d.alpha; ctx.font = '900 22px Arial'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#07070f'; ctx.lineWidth = 5; ctx.strokeText(d.text, d.x, d.y);
    ctx.fillStyle = d.isSys ? '#ffd700' : d.subColor; ctx.fillText(d.text, d.x, d.y); ctx.restore();
  }
  if (flashAlpha > 0.01) { ctx.fillStyle = flashColor; ctx.globalAlpha = flashAlpha; ctx.fillRect(0, 0, canvas.width, canvas.height); flashAlpha *= 0.86; }
  ctx.restore();
  requestAnimationFrame(loop);
}

function renderDex() {
  dexGrid.innerHTML = '';
  const data = currentDexTab === 'magic' ? dexMagic : dexSword;
  let mc = 0, sc = 0;
  RANKS.forEach(r => ATTRIBUTES.forEach(a => { if (dexMagic[`${r}_${a.id}`]) mc++; if (dexSword[`${r}_${a.id}`]) sc++; }));
  magicDexCount.textContent = mc; swordDexCount.textContent = sc;
  RANKS.forEach(rank => ATTRIBUTES.forEach(attr => {
    const saved = data[`${rank}_${attr.id}`], card = document.createElement('div');
    card.className = 'dex-card' + (saved ? ' unlocked' : '');
    if (saved) {
      card.innerHTML = `<div style="font-weight:bold;color:${attr.color}">${attr.icon} ${rank}・${attr.name}</div><div class="dex-spell-name">「${saved}」</div>`;
      card.addEventListener('click', () => {
        if (currentDexTab === 'sword' && player.level < 10) { alert('Lv.10が必要です！'); return; }
        currentMode = currentDexTab; updateLevelUI(); spellInput.value = saved; castAction();
      });
    } else {
      card.innerHTML = `<div style="color:#555">${attr.icon} ${rank}・${attr.name}</div><div style="color:#444;font-size:0.75rem;margin-top:4px">？？？</div>`;
    }
    dexGrid.appendChild(card);
  }));
}

tabMagicDex.addEventListener('click', () => { currentDexTab = 'magic'; tabMagicDex.classList.add('active'); tabSwordDex.classList.remove('active'); renderDex(); });
tabSwordDex.addEventListener('click', () => { currentDexTab = 'sword'; tabSwordDex.classList.add('active'); tabMagicDex.classList.remove('active'); renderDex(); });

function castAction() {
  audio.init();
  const res = evaluateSpell(spellInput.value, currentMode);
  if (!res) { alert('呪文や技名を入力してください！'); return; }
  const key = `${res.rank}_${res.attr.id}`; let isNew = false;
  if (res.mode === 'magic' && !dexMagic[key]) { dexMagic[key] = res.clean; localStorage.setItem('magicDexV6', JSON.stringify(dexMagic)); isNew = true; }
  if (res.mode === 'sword' && !dexSword[key]) { dexSword[key] = res.clean; localStorage.setItem('swordDexV6', JSON.stringify(dexSword)); isNew = true; }
  const gainExp = Math.floor(res.cfg.exp * (1 + (res.comboCount - 1) * 0.1));
  addExp(gainExp); currentDexTab = res.mode;
  tabMagicDex.classList.toggle('active', currentMode === 'magic'); tabSwordDex.classList.toggle('active', currentMode === 'sword');
  renderDex();

  currentRank = res.rank; currentAttr = res.attr; updateWeaponHud();
  typeHud.textContent = `${res.skill.icon} 技タイプ：${res.skill.name}`;
  audio.playCharge(res.cfg.tier, res.mode === 'sword');
  circles.push({ x: mage.x + 32, y: mage.y - 35, radius: 15, maxR: 48 + res.cfg.tier * 10, angle: 0, color: res.attr.color, subColor: res.attr.subColor, alpha: 1.0, tier: res.cfg.tier });
  activeCast = { phase: 'charge', timer: 0, maxC: 30 + res.cfg.tier * 5, res, px: mage.x + 32, py: mage.y - 35 };

  const wName = res.mode === 'sword' ? res.cfg.sword : res.cfg.staff;
  const dmgText = isBattleMode ? `${res.vsDmg} ダメージ (対戦バランス)` : `${res.trainDmg.toLocaleString()} ダメージ`;
  resultBox.style.borderColor = res.attr.color;
  resultBox.innerHTML = `${isNew ? '<div class="new-badge">NEW! 図鑑登録</div>' : ''}
    <div class="result-top">
      <span class="tag-badge" style="background:#ffffff15;color:#ffd700;border:1px solid #ffd700">${res.mode === 'sword' ? '⚔️ 魔剣' : '🪄 魔法'} (${res.comboCount}COMBO)</span>
      <span class="tag-badge" style="background:${res.attr.color}22;color:${res.attr.color};border:1px solid ${res.attr.color}">${res.attr.icon} ${res.attr.name}属性</span>
      <span class="tag-badge" style="background:#ffffff15;color:#fff;border:1px solid #666">${res.skill.icon} ${res.skill.name}</span>
      <span class="rarity rank-${res.rank}">${res.rank}</span>
    </div>
    <div class="magic-desc">【${wName}】「<strong>${res.clean}</strong>」→ <strong>${dmgText}</strong> (+${gainExp} EXP)<br>${res.cfg.desc}${res.attr.name}の${res.skill.name}が炸裂！</div>`;
}

castBtn.addEventListener('click', castAction);
spellInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') castAction(); });
bgmToggleBtn.addEventListener('click', () => { audio.init(); audio.bgmEnabled = !audio.bgmEnabled; bgmToggleBtn.textContent = audio.bgmEnabled ? '🔊 BGM' : '🔇 OFF'; });
resetBtn.addEventListener('click', () => {
  if (confirm('記録をリセットしますか？')) {
    player = { level: 1, exp: 0, wins: 0 }; dexMagic = {}; dexSword = {}; currentMode = 'magic'; comboCount = 0;
    localStorage.removeItem('arcanePlayerV6'); localStorage.removeItem('magicDexV6'); localStorage.removeItem('swordDexV6');
    updateLevelUI(); renderDex();
  }
});

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const rec = new SR(); rec.lang = 'ja-JP'; rec.interimResults = false;
  voiceBtn.addEventListener('click', () => { audio.init(); try { rec.start(); voiceBtn.classList.add('listening'); voiceBtn.textContent = '🎤 聴取中...'; } catch(e) {} });
  rec.onresult = (e) => { spellInput.value = e.results[0][0].transcript; castAction(); };
  rec.onend = () => { voiceBtn.classList.remove('listening'); voiceBtn.textContent = '🎤 詠唱'; };
  rec.onerror = () => { voiceBtn.classList.remove('listening'); voiceBtn.textContent = '🎤 詠唱'; };
} else { voiceBtn.style.display = 'none'; }

updateLevelUI(); updateWeaponHud(); renderDex(); requestAnimationFrame(loop);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx; p.y += p.vy; p.a -= p.dec;
    if (p.a <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.a;
    if (p.emoji) { ctx.font = '24px Arial'; ctx.fillText(p.emoji, p.x, p.y); }
    else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();

  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.r += w.sp; w.a -= 0.025;
    if (w.a <= 0) { waves.splice(i, 1); continue; }
    ctx.save(); ctx.strokeStyle = w.col; ctx.globalAlpha = w.a; ctx.lineWidth = w.lw; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  for (let i = popups.length - 1; i >= 0; i--) {
    const d = popups[i]; d.y += d.vy; d.a -= 0.013;
    if (d.a <= 0) { popups.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = d.a; ctx.font = d.big ? '900 28px Arial' : '900 22px Arial'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.strokeText(d.text, d.x, d.y);
    ctx.fillStyle = d.sub; ctx.fillText(d.text, d.x, d.y); ctx.restore();
  }

  ctx.restore();

  if (battleType !== 'train') {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(16, 82, 210, 32); ctx.fillRect(W - 226, 82, 210, 32);
    ctx.fillStyle = '#00ff88'; ctx.fillRect(22, 100, 198 * Math.max(0, pHP / pMaxHP), 8);
    ctx.fillStyle = '#ff007f'; ctx.fillRect(W - 220, 100, 198 * Math.max(0, eHP / eMaxHP), 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left';
    ctx.fillText(`YOU HP: ${pHP}/${pMaxHP}`, 22, 95);
    ctx.fillText(`${curBoss ? curBoss.name : 'RIVAL'}`, W - 220, 95);
  }

  if (glassCutin) {
    glassCutin.timer++;
    ctx.save();
    if (!glassCutin.shattered) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, H * 0.34, W, H * 0.24);
      ctx.strokeStyle = glassCutin.attr.color; ctx.lineWidth = 4; ctx.strokeRect(0, H * 0.34, W, H * 0.24);
      ctx.font = `900 ${Math.min(48, W * 0.075)}px Arial`; ctx.textAlign = 'center';
      ctx.fillStyle = glassCutin.attr.sub; ctx.shadowBlur = 25; ctx.shadowColor = glassCutin.attr.color;
      ctx.fillText(`${glassCutin.attr.icon} ${glassCutin.text} ${glassCutin.attr.icon}`, W / 2, H * 0.48);
    } else {
      glassCutin.shards.forEach(sh => {
        sh.x += sh.vx; sh.y += sh.vy; sh.vy += 0.8; sh.rot += sh.vr;
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
        ctx.fillStyle = glassCutin.attr.sub; ctx.globalAlpha = Math.max(0, 1 - (glassCutin.timer - 30) / 35);
        ctx.beginPath(); ctx.moveTo(0, -sh.size); ctx.lineTo(sh.size * 0.8, sh.size * 0.6); ctx.lineTo(-sh.size * 0.8, sh.size * 0.6); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      if (glassCutin.timer > 65) glassCutin = null;
    }
    ctx.restore();
  }

  if (flashA > 0.01) { ctx.fillStyle = flashCol; ctx.globalAlpha = flashA; ctx.fillRect(0, 0, W, H); flashA *= 0.85; }
  requestAnimationFrame(renderArena);
}

// 6. ボタン＆モーダル・音声イベント
document.getElementById('castBtn').addEventListener('click', () => { audio.init(); const r = evaluateSpell(spellInput.value); if (r) launchSpell(r); });
spellInput.addEventListener('keypress', e => { if (e.key === 'Enter') { audio.init(); const r = evaluateSpell(spellInput.value); if (r) launchSpell(r); } });
document.getElementById('adminExBtn').addEventListener('click', () => { audio.init(); const r = evaluateSpell('エクスカリバー', 'EX'); if (r) launchSpell(r); });
document.getElementById('adminUltBtn').addEventListener('click', () => { audio.init(); const arts = ['ソードアンドマジック', 'ドラゴン召喚', '皇帝']; const r = evaluateSpell(arts[Math.floor(Math.random() * 3)], 'ADMIN'); if (r) launchSpell(r); });
document.getElementById('adminLvBtn').addEventListener('click', () => { audio.init(); addExp(player.level * 100); });
document.getElementById('adminBossBtn').addEventListener('click', () => { selectBoss(BOSS_LIST[Math.floor(Math.random() * BOSS_LIST.length)]); arenaScreen.style.display = 'flex'; });

document.getElementById('modeMagicBtn').addEventListener('click', () => { mode = 'magic'; refreshUI(); });
document.getElementById('modeSwordBtn').addEventListener('click', () => { if (player.level < 10) return alert('Lv.10で解放されます！'); mode = 'sword'; refreshUI(); });
document.getElementById('bgmSwitchBtn').addEventListener('click', function() { audio.init(); this.textContent = `🎵 曲: ${audio.switchSong()}`; });
document.getElementById('bgmToggleBtn').addEventListener('click', function() { audio.init(); audio.bgmEnabled = !audio.bgmEnabled; this.textContent = audio.bgmEnabled ? '🔊 ON' : '🔇 OFF'; });
document.getElementById('openArenaBtn').addEventListener('click', () => { arenaScreen.style.display = 'flex'; });
document.getElementById('backToChantBtn').addEventListener('click', () => { arenaScreen.style.display = 'none'; });

document.getElementById('openBossBtn').addEventListener('click', () => {
  const box = document.getElementById('bossListContainer'); box.innerHTML = '';
  BOSS_LIST.filter(b => !b.secret).forEach(b => {
    const div = document.createElement('div'); div.className = 'boss-item' + (b.shadow ? ' shadow' : '');
    div.innerHTML = `<div><strong>${b.name}</strong><div style="font-size:0.72rem;color:#aaa">${b.desc}</div></div><div style="color:#ffd700;font-weight:bold">SS${b.shots}発</div>`;
    div.addEventListener('click', () => selectBoss(b)); box.appendChild(div);
  });
  document.getElementById('bossModal').style.display = 'flex';
});
document.getElementById('closeBossModal').addEventListener('click', () => { document.getElementById('bossModal').style.display = 'none'; });

document.getElementById('openVsBtn').addEventListener('click', () => {
  battleType = 'vs'; curBoss = null; pMaxHP = 100 + (player.level - 1) * 10; pHP = pMaxHP; eMaxHP = 150; eHP = 150;
  targetBanner.textContent = '⚔️ 1vs1 空中決闘モード（EX＝約50ダメージ基準）';
  arenaScreen.style.display = 'flex';
});

function renderDex() {
  const grid = document.getElementById('dexGrid'); grid.innerHTML = '';
  const list = dexTab === 'magic' ? infMagic : infSword;
  list.forEach(item => {
    const attr = ATTRS.find(a => a.id === item.attr) || ATTRS[0];
    const card = document.createElement('div'); card.className = 'dex-card';
    card.innerHTML = `<div style="color:${attr.color};font-weight:bold">${attr.icon} [${item.rank}]</div><div style="color:#ffd700;margin:3px 0">${item.word}</div><div style="font-size:0.68rem;color:#aaa">${item.dmg.toLocaleString()}</div>`;
    card.addEventListener('click', () => { document.getElementById('dexModal').style.display = 'none'; mode = dexTab; refreshUI(); const r = evaluateSpell(item.word, item.rank); if (r) launchSpell(r); });
    grid.appendChild(card);
  });
}
document.getElementById('openDexBtn').addEventListener('click', () => { renderDex(); document.getElementById('dexModal').style.display = 'flex'; });
document.getElementById('closeDexModal').addEventListener('click', () => { document.getElementById('dexModal').style.display = 'none'; });
document.getElementById('tabMagicDex').addEventListener('click', function() { dexTab = 'magic'; this.classList.add('active'); document.getElementById('tabSwordDex').classList.remove('active'); renderDex(); });
document.getElementById('tabSwordDex').addEventListener('click', function() { dexTab = 'sword'; this.classList.add('active'); document.getElementById('tabMagicDex').classList.remove('active'); renderDex(); });
document.getElementById('resetBtn').addEventListener('click', () => { if (confirm('全データをリセットしますか？')) { localStorage.clear(); location.reload(); } });

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const rec = new SR(); rec.lang = 'ja-JP';
  const vBtn = document.getElementById('voiceBtn');
  vBtn.addEventListener('click', () => { audio.init(); try { rec.start(); vBtn.classList.add('listening'); vBtn.textContent = '🎤 聴取中...'; } catch(e) {} });
  rec.onresult = e => { spellInput.value = e.results[0][0].transcript; const r = evaluateSpell(spellInput.value); if (r) launchSpell(r); };
  rec.onend = () => { vBtn.classList.remove('listening'); vBtn.textContent = '🎤 音声詠唱'; };
} else { document.getElementById('voiceBtn').style.display = 'none'; }

refreshUI(); requestAnimationFrame(renderArena);
