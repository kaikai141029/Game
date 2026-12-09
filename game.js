let player = JSON.parse(localStorage.getItem('arcanePlayer')) || { level: 1, exp: 0 };
let dexMagic = JSON.parse(localStorage.getItem('arcaneDexMagic')) || [];
let dexSword = JSON.parse(localStorage.getItem('arcaneDexSword')) || [];
let mode = 'magic', dexTab = 'magic', combo = 0, titleActive = true, isAdminUnlocked = false;
let battleType = 'train', currentBoss = null, bossIndex = 0, pHP = 1000, pMaxHP = 1000, eHP = 1000, eMaxHP = 1000;
let particles = [], beams = [], slashes = [], waves = [], popups = [], bossAttacks = [];
let flashAlpha = 0, flashCol = '#ffffff', shakeTime = 0, glassCutin = null;
let activeCast = null, timeScale = 1, dummyHit = 0, bossTimer = 0;
let darkGuns = null, swordMagicFx = null, clockFx = null, adminUltIndex = 0, lastCastWord = '紅蓮の極大消滅魔法';

const ATTRS = [
  { id: 'fire', name: '紅蓮', icon: '🔥', color: '#ff4d4d', words: ['炎', '火', '紅蓮', 'バーン', 'フレア', 'メテオ', '業火', '太陽', '爆'] },
  { id: 'ice', name: '氷結', icon: '❄️', color: '#4dd2ff', words: ['氷', '雪', '凍', 'ブリザード', 'アイス', '零度', '霜'] },
  { id: 'thunder', name: '雷霆', icon: '⚡', color: '#ffd700', words: ['雷', '電', '稲妻', 'サンダー', 'ボルト', 'ライトニング', '神鳴'] },
  { id: 'wind', name: '疾風', icon: '🌪️', color: '#4dff88', words: ['風', '嵐', '疾風', 'テンペスト', 'ウインド', 'トルネード', '空', '竜巻'] },
  { id: 'water', name: '海嘯', icon: '🌊', color: '#00aaff', words: ['水', '海', '波', '津波', 'アクア', 'ハイドロ', '龍', '渦'] },
  { id: 'space', name: '星重力', icon: '🌌', color: '#9d4edd', words: ['星', '宇宙', '重力', 'ブラックホール', '次元', '空間', 'グラビティ', '銀河'] },
  { id: 'light', name: '聖光', icon: '✨', color: '#fff099', words: ['光', '聖', '神', 'ホーリー', 'シャイン', '天', '創世', 'レーザー'] },
  { id: 'dark', name: '深淵', icon: '🌑', color: '#b366ff', words: ['闇', '影', '黒', 'ダーク', 'アビス', '混沌', 'カオス', '終焉', '虚無'] }
];

const BOSS_LIST = [
  { id: 1, name: 'スライムキング', icon: '👑', subIcon: '🟢', aura: 'slime', hp: 90000000, desc: '草原の王（HP 9,000万）', color: '#4dff88' },
  { id: 2, name: 'フレイムゴーレム', icon: '🗿', subIcon: '🔥', aura: 'fire', hp: 110000000, desc: '灼熱の巨兵（HP 1億1,000万）', color: '#ff4d4d' },
  { id: 3, name: 'ストームワイバーン', icon: '🐲', subIcon: '🌪️', aura: 'wind', hp: 130000000, desc: '天空の飛竜（HP 1億3,000万）', color: '#66ffcc' },
  { id: 4, name: 'アビスナイト', icon: '⚔️', subIcon: '🛡️', aura: 'dark', hp: 150000000, desc: '漆黒の重騎士（HP 1億5,000万）', color: '#b366ff' },
  { id: 5, name: 'フロストクイーン', icon: '👸', subIcon: '❄️', aura: 'ice', hp: 170000000, desc: '絶対零度の氷姫（HP 1億7,000万）', color: '#4dd2ff' },
  { id: 6, name: 'サンダーフェニックス', icon: '🦅', subIcon: '⚡', aura: 'thunder', hp: 190000000, desc: '不死の雷鳥（HP 1億9,000万）', color: '#ffd700' },
  { id: 7, name: 'エルダードラゴン', icon: '🐉', subIcon: '🔥', aura: 'dragon', hp: 210000000, desc: '古の竜王（HP 2億1,000万）', color: '#ff884d' },
  { id: 8, name: 'セラフィム・ゼロ', icon: '👼', subIcon: '✨', aura: 'angel', hp: 230000000, desc: '機械仕掛けの熾天使（HP 2億3,000万）', color: '#fff099' },
  { id: 9, name: 'カオスビースト', icon: '🦁', subIcon: '🟣', aura: 'chaos', hp: 250000000, desc: '混沌の魔獣（HP 2億5,000万）', color: '#ff3399' },
  { id: 10, name: 'クロノスロード', icon: '⏳', subIcon: '⚙️', aura: 'clock', hp: 270000000, desc: '時空の支配者（HP 2億7,000万）', color: '#99ccff' },
  { id: 11, name: '星喰らいのウロボロス', icon: '🐍', subIcon: '🌌', aura: 'space', hp: 290000000, desc: '星々を呑む大蛇（HP 2億9,000万）', color: '#cc66ff' },
  { id: 12, name: '創世神アルカディア', icon: '☀️', subIcon: '👑', aura: 'god', hp: 310000000, desc: '全てを司る究極の神（HP 3億1,000万）', color: '#ffffff' },
  { id: 13, name: '【裏】虚無の騎士王・オメガ', icon: '⚔️', subIcon: '🩸', aura: 'omega', hp: 20000000000, desc: '二刀流の魔剣を操る漆黒の騎士王（HP 200億）', color: '#ff0055', shadow: true }
];
const audio = {
  ctx: null, bgmEnabled: true, bgmType: 0, bgmNames: ['重厚バトル', '超疾走', '神秘覚醒'], timer: null, step: 0,
  init() {
    if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    const mon = document.getElementById('audioMonitor');
    if (mon) mon.textContent = this.bgmEnabled ? '音響: 稼働中' : '音響: ミュート';
    if (!this.timer) this.timer = setInterval(() => this.tickBGM(), 135);
  },
  tickBGM() {
    if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const s = this.step++;
    if (s % 4 === 0) this.playTone(110, 'sine', 0.14, 0.22, 32);
    if (s % 4 === 2) this.playNoise(0.08, 0.12);
    else if (s % 2 === 1) this.playNoise(0.03, 0.04);
    const bass = [[55,55,65.4,55,73.4,73.4,82.4,65.4],[110,110,130.8,146.8,164.8,146.8,130.8,98],[82.4,98,110,123.5,130.8,123.5,98,82.4]];
    const lead = [
      [220,261.6,329.6,440,392,329.6,293.7,329.6,220,261.6,329.6,523.3,493.9,440,392,329.6],
      [440,523.3,659.3,880,659.3,523.3,587.3,659.3,440,587.3,659.3,987.8,880,784,659.3,587.3],
      [329.6,392,493.9,659.3,587.3,493.9,440,493.9,329.6,440,587.3,784,659.3,587.3,493.9,392]
    ];
    if (s % 2 === 0) this.playTone(bass[this.bgmType][(s / 2) % 8], 'sawtooth', 0.14, 0.08);
    this.playTone(lead[this.bgmType][s % 16], 'triangle', 0.12, 0.06);
  },
  playTone(freq, type, dur, vol = 0.2, slideTo = null) {
    if (!this.bgmEnabled || !this.ctx) return;
    const now = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now + dur);
  },
  playNoise(dur, vol = 0.35) {
    if (!this.bgmEnabled || !this.ctx) return;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    src.buffer = buf; gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    src.connect(gain); gain.connect(this.ctx.destination); src.start();
  },
  playCast(rank) {
    this.init();
    const isTop = ['EX', 'ADMIN'].includes(rank);
    const base = isTop ? 980 : rank === 'SSS' ? 740 : rank === 'SS' ? 560 : 400;
    this.playTone(140, 'sawtooth', 0.28, 0.25, base * 2.2);
    setTimeout(() => {
      this.playNoise(0.55, isTop ? 0.45 : 0.3);
      this.playTone(110, 'sawtooth', 0.45, 0.3, 28);
      if (['SS', 'SSS', 'EX', 'ADMIN'].includes(rank)) {
        this.playTone(2200, 'sine', 0.3, 0.22, 3800);
        setTimeout(() => this.playNoise(0.3, 0.25), 50);
      }
    }, 180);
  }
};

const titleCanvas = document.getElementById('titleBgCanvas'), tCtx = titleCanvas ? titleCanvas.getContext('2d') : null;
let titleStars = Array.from({ length: 50 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 2 + 0.5, vy: Math.random() * 0.6 + 0.2 }));
function loopTitle() {
  if (!titleActive || !tCtx) return;
  titleCanvas.width = innerWidth; titleCanvas.height = innerHeight;
  tCtx.clearRect(0, 0, titleCanvas.width, titleCanvas.height); tCtx.fillStyle = 'rgba(180,210,255,0.7)';
  titleStars.forEach(s => { s.y -= s.vy; if (s.y < 0) { s.y = titleCanvas.height; s.x = Math.random() * titleCanvas.width; } tCtx.beginPath(); tCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2); tCtx.fill(); });
  requestAnimationFrame(loopTitle);
}
loopTitle();

function saveGame() {
  localStorage.setItem('arcanePlayer', JSON.stringify(player));
  localStorage.setItem('arcaneDexMagic', JSON.stringify(dexMagic));
  localStorage.setItem('arcaneDexSword', JSON.stringify(dexSword));
}
function addExp(amount) {
  player.exp += amount;
  while (player.exp >= player.level * 100) { player.exp -= player.level * 100; player.level++; }
  saveGame(); refreshUI();
}
function refreshUI() {
  const next = player.level * 100;
  document.getElementById('levelDisplay').textContent = `Lv.${player.level}`;
  document.getElementById('expText').textContent = `${player.exp} / ${next}`;
  document.getElementById('expBarFill').style.width = `${Math.min(100, (player.exp / next) * 100)}%`;
  const mBtn = document.getElementById('modeMagicBtn'), sBtn = document.getElementById('modeSwordBtn');
  if (player.level >= 10 || isAdminUnlocked) { sBtn.classList.remove('locked'); sBtn.textContent = '⚔️ 魔剣モード'; }
  else { sBtn.classList.add('locked'); sBtn.textContent = '🔒 魔剣 (Lv.10)'; }
  mBtn.classList.toggle('active-magic', mode === 'magic'); sBtn.classList.toggle('active-sword', mode === 'sword');
  const wHud = document.getElementById('arenaWeaponHud');
  if (wHud) wHud.textContent = mode === 'magic' ? '🪄 星詠みの結晶杖' : '⚔️ 蒼穹の魔剣・改';
  document.getElementById('dexTotalCount').textContent = dexMagic.length + dexSword.length;
}
const arenaQuickBar = document.createElement('div');
arenaQuickBar.style.cssText = 'position:fixed;bottom:54px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:50;flex-wrap:wrap;justify-content:center;width:95%;';
arenaQuickBar.innerHTML = `
  <button id="qRepeatBtn" style="background:linear-gradient(135deg,#ff007f,#7928ca);color:#fff;border:none;padding:10px 14px;border-radius:12px;font-weight:bold;font-size:13px;">🔥 連続詠唱</button>
  <button id="qBarrageBtn" style="background:linear-gradient(135deg,#00c6ff,#0072ff);color:#fff;border:none;padding:10px 14px;border-radius:12px;font-weight:bold;font-size:13px;">⚡ 5連バースト</button>
  <button id="qModeBtn" style="background:rgba(20,25,45,0.9);color:#ffd700;border:1px solid #ffd700;padding:10px 12px;border-radius:12px;font-weight:bold;font-size:13px;">⚔️ 武器切替</button>
  <button id="qAdm1" class="q-adm" style="display:none;background:#2a0845;color:#d580ff;border:1px solid #b366ff;padding:10px 10px;border-radius:12px;font-weight:bold;font-size:12px;">🔫 皇帝</button>
  <button id="qAdm2" class="q-adm" style="display:none;background:#332600;color:#ffd700;border:1px solid #ffd700;padding:10px 10px;border-radius:12px;font-weight:bold;font-size:12px;">⚔️ S&M</button>
  <button id="qAdm3" class="q-adm" style="display:none;background:#002b24;color:#00ffcc;border:1px solid #00ffcc;padding:10px 10px;border-radius:12px;font-weight:bold;font-size:12px;">⏳ clock</button>
`;
document.getElementById('arenaScreen').appendChild(arenaQuickBar);

function unlockAdminMode() {
  isAdminUnlocked = true; refreshUI();
  ['adminPanel', 'adminUltBtn', 'adminLvBtn', 'adminBossBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === 'adminPanel' ? 'flex' : 'inline-block';
  });
  document.querySelectorAll('.q-adm').forEach(b => b.style.display = 'inline-block');
}

function fireAdminArt(type) {
  audio.init(); unlockAdminMode();
  const map = {
    emperor: { name: '皇帝（エンペラー）', color: '#b366ff', attr: ATTRS[7], mode: 'magic', desc: '闇の空間から二丁の魔銃を召喚し、SS以上の全属性魔法を150連射！' },
    swordMagic: { name: 'ソード&マジック', color: '#ffd700', attr: ATTRS[6], mode: 'magic', desc: '空中に30本の光の剣を展開して投擲し、巨大魔法陣から極太ビームを放つ！' },
    clock: { name: '古代の旅行者clock', color: '#00ffcc', attr: ATTRS[1], mode: 'sword', desc: '時を止め、相手の周囲に数万本のナイフを配置。「そして時は動き出す」で滅多刺しにする！' }
  };
  const item = map[type];
  const res = { clean: item.name, attr: item.attr, rank: 'ADMIN', dmg: 99999999999, mode: item.mode, adminType: type };
  audio.playCast('ADMIN'); combo++;
  const sum = document.getElementById('lastResultSummary');
  sum.innerHTML = `<div id="admTitle" style="color:${item.color};font-weight:bold;"></div><div id="admDesc"></div>`;
  document.getElementById('admTitle').textContent = `💻 [ADMIN] 「${item.name}」発動！`;
  document.getElementById('admDesc').textContent = item.desc;
  document.getElementById('arenaScreen').style.display = 'flex';
  document.getElementById('arenaComboHud').textContent = `🔥 ${combo} COMBO`;
  document.getElementById('arenaMsgHud').textContent = `💻 [ADMIN] ${item.name} 発動！`;
  glassCutin = { timer: 0, text: item.name, rank: 'ADMIN', color: item.color, shards: Array.from({ length: 28 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24 - 4, size: Math.random() * 45 + 20, rot: Math.random() * Math.PI })) };
  spawnBattleEffects(res);
}

function evaluateSpell(rawText, currentMode) {
  const clean = rawText.trim();
  if (!clean) return null;
  if (clean.toLowerCase() === 'admin') { unlockAdminMode(); return { isAdminCmd: true }; }
  if (/皇帝|エンペラー/.test(clean)) return { directAdmin: 'emperor' };
  if (/ソード&マジック|ソード＆マジック/.test(clean)) return { directAdmin: 'swordMagic' };
  if (/古代の旅行者|clock/i.test(clean)) return { directAdmin: 'clock' };

  let attr = ATTRS[clean.length % ATTRS.length];
  for (const a of ATTRS) { if (a.words.some(w => clean.includes(w))) { attr = a; break; } }

  let skillType = 'orb';
  if (/レーザー|光線|砲|バスター|ビーム|閃光/.test(clean)) skillType = 'laser';
  else if (/メテオ|隕石|星落|落下|天変/.test(clean)) skillType = 'meteor';
  else if (/連弾|雨|乱舞|嵐|シャワー|無数|機関銃/.test(clean)) skillType = 'barrage';
  else if (/ブラックホール|重力|虚無|消滅|吸収|次元/.test(clean)) skillType = 'blackhole';
  else if (/爆|エクスプロージョン|核|ビッグバン|崩壊/.test(clean)) skillType = 'explosion';
  else if (/竜巻|トルネード|渦|旋風/.test(clean)) skillType = 'tornado';

  let score = clean.length * 14 + Math.floor(Math.random() * 25);
  if (/究極|創世|神|終焉/.test(clean)) score += 130;
  if (/奥義|絶|王|無限/.test(clean)) score += 65;

  let rank = 'D';
  if (score >= 260) rank = 'EX';
  else if (score >= 210) rank = 'SSS';
  else if (score >= 165) rank = 'SS';
  else if (score >= 125) rank = 'S';
  else if (score >= 90) rank = 'A';
  else if (score >= 60) rank = 'B';
  else if (score >= 35) rank = 'C';

  const mult = { D: 0.3, C: 0.6, B: 1.0, A: 1.8, S: 3.0, SS: 5.0, SSS: 9.0, EX: 18.0 }[rank];
  const dmg = Math.floor((3500000 + player.level * 600000 + clean.length * 350000) * mult * (1 + combo * 0.15));
  return { clean, attr, rank, dmg, mode: currentMode, skillType };
}

function triggerSpell(text) {
  const res = evaluateSpell(text, mode);
  if (!res) return;
  if (res.isAdminCmd) {
    audio.playCast('ADMIN');
    document.getElementById('lastResultSummary').innerHTML = `<div style="color:#00ffcc;font-weight:bold;">💻 [ADMIN UNLOCKED] 管理者権限解放！</div><div>空中戦画面でも「皇帝」「ソード&マジック」「clock」が連続発動できます！</div>`;
    return;
  }
  if (res.directAdmin) { fireAdminArt(res.directAdmin); return; }

  lastCastWord = res.clean;
  audio.playCast(res.rank); combo++;
  const list = res.mode === 'magic' ? dexMagic : dexSword;
  let isNew = false;
  if (!list.some(i => i.name === res.clean)) { list.push({ name: res.clean, rank: res.rank, attr: res.attr.id }); isNew = true; }
  const gainExp = Math.floor(30 + Math.sqrt(res.dmg) * 0.15);
  addExp(gainExp);

  const typeNames = { orb: '追尾魔弾', laser: '極太貫通砲', meteor: '隕石落星', barrage: '全方位連弾', blackhole: 'ブラックホール', explosion: '極大爆裂', tornado: '暴風竜巻' };
  const sum = document.getElementById('lastResultSummary');
  sum.innerHTML = `<div id="resHead" style="color:${res.attr.color};font-weight:bold;"></div><div>形式: 【${typeNames[res.skillType]}】 威力: <strong>${res.dmg.toLocaleString()}</strong>（+${gainExp} EXP / ${combo} COMBO）</div>`;
  document.getElementById('resHead').textContent = `${res.attr.icon} [${res.rank}] 「${res.clean}」 ${isNew ? '🆕' : ''}`;

  document.getElementById('arenaScreen').style.display = 'flex';
  document.getElementById('arenaComboHud').textContent = `🔥 ${combo} COMBO`;
  document.getElementById('arenaMsgHud').textContent = `${res.attr.icon} [${res.rank}] ${res.clean}（${typeNames[res.skillType]}）発動！`;
  if (['SS', 'SSS', 'EX', 'ADMIN'].includes(res.rank)) {
    glassCutin = { timer: 0, text: res.clean, rank: res.rank, color: res.attr.color, shards: Array.from({ length: 24 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 22 - 4, size: Math.random() * 45 + 20, rot: Math.random() * Math.PI })) };
  }
  spawnBattleEffects(res);
}const arenaCanvas = document.getElementById('arenaCanvas'), ctx = arenaCanvas.getContext('2d');
let pPos = { x: 110, y: 250, dashX: 0, dashY: 0 }, ePos = { x: 500, y: 220, phase: 0 };
let skyClouds = Array.from({ length: 28 }, () => ({ x: Math.random() * 1000, y: Math.random() * 600, len: Math.random() * 90 + 30, spd: Math.random() * 14 + 8, a: Math.random() * 0.35 + 0.1 }));
let afterImages = [];

arenaCanvas.addEventListener('pointermove', e => {
  if (e.buttons === 1 || e.pointerType === 'touch') {
    pPos.x = Math.max(50, Math.min(innerWidth * 0.45, e.clientX));
    pPos.y = Math.max(90, Math.min(innerHeight - 115, e.clientY));
  }
});

function spawnBattleEffects(res) {
  const W = arenaCanvas.width || innerWidth, H = arenaCanvas.height || innerHeight;

  if (res.adminType === 'emperor') {
    darkGuns = { timer: 0, maxT: 280 };
    for (let i = 0; i < 150; i++) {
      setTimeout(() => {
        if (document.getElementById('arenaScreen').style.display === 'none') return;
        const randAttr = ATTRS[i % ATTRS.length], subRank = ['SS', 'SSS', 'EX'][i % 3];
        const gunY = pPos.y + ((i % 2 === 0) ? -24 : 24);
        if (i % 3 === 0) { audio.playTone(750 + (i % 15) * 65, 'sawtooth', 0.08, 0.16, 220); audio.playNoise(0.08, 0.18); }
        beams.push({ x1: pPos.x + 35, y1: gunY, x2: ePos.x, y2: ePos.y + (Math.random() - 0.5) * 70, color: randAttr.color, width: 12, alpha: 0.95 });
        beams.push({ x1: pPos.x + 35, y1: gunY, x2: ePos.x, y2: ePos.y + (Math.random() - 0.5) * 70, color: '#ffffff', width: 4, alpha: 0.95 });
        if (i % 2 === 0) popups.push({ x: ePos.x + (Math.random() - 0.5) * 100, y: ePos.y - 30 + (Math.random() - 0.5) * 60, vy: -3.2, text: `${(666666666).toLocaleString()}`, sub: `[${subRank}]${randAttr.icon}`, big: false, subColor: randAttr.color, a: 0.95 });
        shakeTime = 6;
        if (i === 149) executeImpact(res);
      }, i * 30);
    }
    return;
  }

  if (res.adminType === 'swordMagic') {
    const swords = Array.from({ length: 30 }, (_, idx) => {
      const ang = -Math.PI * 0.75 + (idx / 29) * (Math.PI * 0.85);
      return { offX: Math.cos(ang) * 95, offY: Math.sin(ang) * 95, x: pPos.x, y: pPos.y, launched: false, hit: false };
    });
    swordMagicFx = { timer: 0, maxT: 140, swords };
    swords.forEach((sw, i) => {
      setTimeout(() => {
        if (document.getElementById('arenaScreen').style.display === 'none') return;
        sw.launched = true; audio.playTone(900 + i * 35, 'sine', 0.12, 0.16, 1800);
        setTimeout(() => {
          sw.hit = true; audio.playNoise(0.1, 0.18);
          slashes.push({ x: ePos.x + (Math.random() - 0.5) * 90, y: ePos.y + (Math.random() - 0.5) * 90, angle: (Math.random() - 0.5) * Math.PI, length: 130, width: 10, color: i % 2 === 0 ? '#ffd700' : '#fff099', alpha: 1 });
          popups.push({ x: ePos.x + (Math.random() - 0.5) * 100, y: ePos.y - 40 + (Math.random() - 0.5) * 60, vy: -2.8, text: `${(3333333333).toLocaleString()}`, sub: '⚔️LIGHT SWORD', big: false, subColor: '#ffd700', a: 0.95 });
          shakeTime = 8;
        }, 160);
      }, 350 + i * 40);
    });
    setTimeout(() => {
      if (document.getElementById('arenaScreen').style.display === 'none') return;
      beams.push({ x1: pPos.x + 20, y1: pPos.y, x2: ePos.x, y2: ePos.y, color: '#4dd2ff', width: 70, alpha: 1 });
      beams.push({ x1: pPos.x + 20, y1: pPos.y, x2: ePos.x, y2: ePos.y, color: '#ffffff', width: 28, alpha: 1 });
      executeImpact(res);
    }, 1550);
    return;
  }
  if (res.adminType === 'clock') {
    audio.playTone(95, 'sawtooth', 0.9, 0.35, 32);
    document.getElementById('arenaMsgHud').textContent = '⏸️ 時よ止まれ……！';
    const knives = Array.from({ length: 140 }, (_, i) => {
      const ang = (i / 140) * Math.PI * 2 + (Math.random() - 0.5) * 0.1, dist = 65 + (i % 5) * 22 + Math.random() * 15;
      return { x: ePos.x + Math.cos(ang) * dist, y: ePos.y + Math.sin(ang) * dist, ang: ang + Math.PI, visible: false, rush: false };
    });
    clockFx = { phase: 'stop', timer: 0, knives };
    knives.forEach((k, idx) => { setTimeout(() => { k.visible = true; if (idx % 12 === 0) audio.playTone(1400 + (idx % 10) * 80, 'sine', 0.05, 0.14); }, 250 + idx * 8); });
    setTimeout(() => {
      if (document.getElementById('arenaScreen').style.display === 'none') return;
      clockFx.phase = 'move';
      document.getElementById('arenaMsgHud').textContent = '▶️ 「そして時は動き出す」！！';
      glassCutin = { timer: 0, text: 'そして時は動き出す', rank: 'ADMIN', color: '#00ffcc', shards: Array.from({ length: 32 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 26 - 4, size: Math.random() * 45 + 20, rot: Math.random() * Math.PI })) };
      knives.forEach(k => { k.rush = true; });
      setTimeout(() => {
        for (let h = 0; h < 20; h++) {
          setTimeout(() => {
            audio.playNoise(0.08, 0.25);
            slashes.push({ x: ePos.x + (Math.random() - 0.5) * 110, y: ePos.y + (Math.random() - 0.5) * 110, angle: Math.random() * Math.PI * 2, length: 140, width: 8, color: h % 2 === 0 ? '#00ffcc' : '#ffffff', alpha: 1 });
            popups.push({ x: ePos.x + (Math.random() - 0.5) * 120, y: ePos.y - 30 + (Math.random() - 0.5) * 80, vy: -3.0, text: `${(4999999999).toLocaleString()}!`, sub: '🗡️STAB!', big: false, subColor: '#00ffcc', a: 1 });
          }, h * 25);
        }
        setTimeout(() => { clockFx = null; executeImpact(res); }, 520);
      }, 150);
    }, 1600);
    return;
  }

  activeCast = { phase: 'charge', timer: 0, maxC: 18, px: pPos.x + 25, py: pPos.y - 10, res };
  for (let i = 0; i < 3; i++) waves.push({ x: pPos.x + 25, y: pPos.y - 10, r: 90 + i * 35, sp: -4.8, lw: 6, col: i % 2 === 0 ? res.attr.color : '#ffffff', a: 1 });
}

function executeImpact(res) {
  const W = arenaCanvas.width || innerWidth;
  const isTop = ['EX', 'ADMIN'].includes(res.rank), isHigh = ['SS', 'SSS', 'EX', 'ADMIN'].includes(res.rank);
  const st = res.skillType || 'orb';
  flashCol = res.attr.color; flashAlpha = isTop ? 0.85 : 0.65;
  shakeTime = isTop ? 45 : isHigh ? 30 : 18;
  timeScale = isTop ? 0.08 : isHigh ? 0.14 : 0.3;

  if (res.mode === 'sword') {
    for (let i = 0; i < 16; i++) slashes.push({ x: ePos.x + (Math.random() - 0.5) * 120, y: ePos.y + (Math.random() - 0.5) * 120, angle: (Math.random() - 0.5) * Math.PI, length: isTop ? 240 : 170, width: isTop ? 22 : 14, color: i % 3 === 0 ? '#ffffff' : res.attr.color, alpha: 1 });
  } else if (st === 'laser') {
    beams.push({ x1: pPos.x + 25, y1: pPos.y - 10, x2: W, y2: ePos.y, color: res.attr.color, width: isTop ? 80 : 42, alpha: 1 });
    beams.push({ x1: pPos.x + 25, y1: pPos.y - 10, x2: W, y2: ePos.y, color: '#ffffff', width: isTop ? 32 : 16, alpha: 1 });
  } else if (st === 'meteor') {
    for (let m = 0; m < 6; m++) {
      beams.push({ x1: ePos.x - 180 + m * 45, y1: -60 - m * 40, x2: ePos.x + (Math.random() - 0.5) * 60, y2: ePos.y, color: res.attr.color, width: 28, alpha: 1 });
      particles.push({ x: ePos.x, y: ePos.y, vx: (Math.random() - 0.5) * 10, vy: -8, size: 22, col: '#ff8800', a: 1, emoji: '☄️' });
    }
  } else if (st === 'barrage') {
    for (let b = 0; b < 20; b++) beams.push({ x1: pPos.x + 20, y1: pPos.y - 140 + b * 14, x2: ePos.x + (Math.random() - 0.5) * 50, y2: ePos.y + (Math.random() - 0.5) * 50, color: b % 2 === 0 ? res.attr.color : '#ffffff', width: 10, alpha: 1 });
  } else if (st === 'blackhole') {
    waves.push({ x: ePos.x, y: ePos.y, r: 140, sp: -6, lw: 16, col: '#000000', a: 1 });
    waves.push({ x: ePos.x, y: ePos.y, r: 150, sp: -6, lw: 6, col: res.attr.color, a: 1 });
    for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2; particles.push({ x: ePos.x + Math.cos(a) * 160, y: ePos.y + Math.sin(a) * 160, vx: -Math.cos(a) * 9, vy: -Math.sin(a) * 9, size: 5, col: res.attr.color, a: 1 }); }
  } else if (st === 'explosion') {
    for (let e = 0; e < 6; e++) waves.push({ x: ePos.x + (Math.random() - 0.5) * 80, y: ePos.y + (Math.random() - 0.5) * 80, r: 15, sp: 18 + e * 5, lw: 14, col: e % 2 === 0 ? '#ff5500' : '#ffd700', a: 1 });
  } else if (st === 'tornado') {
    for (let t = -4; t <= 4; t++) waves.push({ x: ePos.x + Math.sin(t) * 20, y: ePos.y + t * 22, r: 25 + Math.abs(t) * 10, sp: 10, lw: 6, col: res.attr.color, a: 1 });
  } else {
    beams.push({ x1: pPos.x + 25, y1: pPos.y - 10, x2: ePos.x, y2: ePos.y, color: res.attr.color, width: isTop ? 60 : 30, alpha: 1 });
    beams.push({ x1: pPos.x + 25, y1: pPos.y - 10, x2: ePos.x, y2: ePos.y, color: '#ffffff', width: isTop ? 22 : 10, alpha: 1 });
  }

  for (let i = 0; i < 3; i++) waves.push({ x: ePos.x, y: ePos.y, r: 10, sp: 16 + i * 7, lw: 10 - i * 2, col: i === 1 ? '#ffffff' : res.attr.color, a: 1 });
  for (let i = 0; i < 110; i++) {
    const ang = Math.random() * Math.PI * 2, spd = Math.random() * 18 + 3;
    particles.push({ x: ePos.x, y: ePos.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: Math.random() * 8 + 2, col: i % 3 === 0 ? '#ffffff' : res.attr.color, a: 1, emoji: i < 12 ? res.attr.icon : null });
  }
  popups.push({ x: ePos.x, y: ePos.y - 50, vy: -2.0, text: `${res.dmg.toLocaleString()}!!`, sub: `[${res.rank}] ${res.attr.name}`, big: true, subColor: res.attr.color, a: 1 });

  if (battleType !== 'train') {
    eHP = Math.max(0, eHP - res.dmg);
    if (eHP <= 0) {
      bossAttacks = [];
      const rw = battleType === 'boss' && currentBoss ? Math.floor(currentBoss.hp * 0.0001) : 500;
      addExp(rw);
      if (battleType === 'boss') {
        if (bossIndex < 11) {
          pHP = Math.min(pMaxHP, pHP + Math.floor(pMaxHP * 0.25));
          document.getElementById('arenaMsgHud').textContent = `🏆 第${bossIndex + 1}層突破！ +${rw} EXP！次のボスが出現…！`;
          setTimeout(() => selectBoss(BOSS_LIST[bossIndex + 1], bossIndex + 1), 900);
        } else if (bossIndex === 11) {
          document.getElementById('arenaMsgHud').textContent = `🎊 全12層完全制覇！おめでとう……！？`;
          setTimeout(() => {
            audio.playTone(75, 'sawtooth', 1.2, 0.4, 25);
            flashCol = '#ff0044'; flashAlpha = 0.95; shakeTime = 50;
            glassCutin = { timer: 0, text: 'WARNING // 13体目 乱入', rank: 'OMEGA', color: '#ff0055', shards: Array.from({ length: 35 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 26 - 4, size: Math.random() * 45 + 20, rot: Math.random() * Math.PI })) };
            selectBoss(BOSS_LIST[12], 12);
          }, 1400);
        } else {
          document.getElementById('arenaMsgHud').textContent = `👑 神話達成！！裏ボス『虚無の騎士王・オメガ』完全撃破！！`;
          setTimeout(() => { eHP = eMaxHP; }, 1500);
        }
      } else {
        document.getElementById('arenaMsgHud').textContent = `🏆 1vs1勝利！ +${rw} EXP 獲得！`;
        setTimeout(() => { eHP = eMaxHP; }, 800);
      }
    }
  }
}

          setTimeout(() => {
            audio.playTone(75, 'sawtooth', 1.2, 0.4, 25);
            flashCol = '#ff0044'; flashAlpha = 0.95; shakeTime = 50;
            glassCutin = { timer: 0, text: 'WARNING // 13体目 乱入', rank: 'OMEGA', color: '#ff0055', shards: Array.from({ length: 35 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 26 - 4, size: Math.random() * 45 + 20, rot: Math.random() * Math.PI })) };
            selectBoss(BOSS_LIST[12], 12);
          }, 1400);
        } else {
          document.getElementById('arenaMsgHud').textContent = `👑 神話達成！！裏ボス『虚無の騎士王・オメガ』完全撃破！！`;
          setTimeout(() => { eHP = eMaxHP; }, 1500);
        }
      } else {
        document.getElementById('arenaMsgHud').textContent = `🏆 1vs1勝利！ +${rw} EXP 獲得！`;
        setTimeout(() => { eHP = eMaxHP; }, 800);
      }
    }
  }
}
let lastTime = performance.now(), frames = 0;
function renderArena(now) {
  requestAnimationFrame(renderArena);
  frames++;
  if (now - lastTime >= 1000) { const f = document.getElementById('fpsMonitor'); if (f) f.textContent = `FPS: ${frames}`; frames = 0; lastTime = now; }
  const pm = document.getElementById('particleMonitor'); if (pm) pm.textContent = `粒子: ${particles.length}`;
  if (document.getElementById('arenaScreen').style.display === 'none') return;

  if (timeScale < 1) timeScale = Math.min(1, timeScale + 0.014);
  const W = arenaCanvas.width = innerWidth, H = arenaCanvas.height = innerHeight;
  ctx.save();
  if (shakeTime > 0) { dummyHit = shakeTime; shakeTime--; const power = Math.min(35, shakeTime * 1.1); ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power); }

  const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#04091e'); grad.addColorStop(0.6, '#0d1f4d'); grad.addColorStop(1, '#1e1042');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  if (!clockFx || clockFx.phase !== 'stop') {
    skyClouds.forEach(c => { c.x -= c.spd * timeScale; if (c.x + c.len < 0) { c.x = W + 50; c.y = Math.random() * H; } ctx.strokeStyle = `rgba(180, 225, 255, ${c.a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + c.len, c.y); ctx.stroke(); });
    ePos.phase += 0.035 * timeScale;
    const targetEX = W - 120 + Math.cos(ePos.phase * 1.3) * 45, targetEY = H * 0.46 + Math.sin(ePos.phase * 1.8) * 85;
    const hitOffset = dummyHit > 0 ? Math.sin(dummyHit * 2.2) * 32 : 0;
    if (dummyHit > 0) dummyHit--;
    ePos.x += (targetEX - ePos.x) * 0.1 + hitOffset * 0.3; ePos.y += (targetEY - ePos.y) * 0.1; pPos.y += Math.sin(ePos.phase * 1.5) * 1.2 * timeScale;

    if (battleType !== 'train' && eHP > 0) {
      const isOmega = currentBoss && currentBoss.aura === 'omega';
      bossTimer += timeScale * (isOmega ? 2.1 : 1.0);
      if (bossTimer > 125) {
        bossTimer = 0; const bCol = currentBoss ? currentBoss.color : '#ff3399';
        if (isOmega) {
          audio.playTone(120, 'sawtooth', 0.45, 0.3, 45);
          if (Math.random() < 0.5) bossAttacks.push({ type: 'halfScreen', isTop: pPos.y < H * 0.5, color: '#ff0055', timer: 0, maxT: 78, hitDone: false });
          else for (let s = 0; s < 5; s++) setTimeout(() => { if (document.getElementById('arenaScreen').style.display !== 'none') bossAttacks.push({ type: 'omegaSlash', x: pPos.x + (Math.random() - 0.5) * 90, y: pPos.y + (Math.random() - 0.5) * 90, timer: 0, maxT: 38, hitDone: false }); }, s * 130);
        } else {
          audio.playTone(160, 'sawtooth', 0.4, 0.25, 60);
          if (Math.random() < 0.5) bossAttacks.push({ type: 'beam', x1: ePos.x - 30, y1: ePos.y, y2: pPos.y, color: bCol, timer: 0, maxT: 75 });
          else for (let a = -1; a <= 1; a++) { const ang = Math.atan2(pPos.y - ePos.y, pPos.x - ePos.x) + a * 0.28; bossAttacks.push({ type: 'orb', x: ePos.x - 20, y: ePos.y, vx: Math.cos(ang) * 9, vy: Math.sin(ang) * 9, r: 24, color: bCol, timer: 0, maxT: 120 }); }
        }
      }
    }
  }
  const drawX = pPos.x + pPos.dashX, drawY = pPos.y + pPos.dashY;
  pPos.dashX *= 0.82; pPos.dashY *= 0.82;

  if (Math.abs(pPos.dashX) > 8 || timeScale < 0.5) afterImages.push({ x: drawX, y: drawY, a: 0.5, icon: mode === 'magic' ? '🧙‍♂️' : '🥷' });
  for (let i = afterImages.length - 1; i >= 0; i--) { const af = afterImages[i]; af.a -= 0.05; if (af.a <= 0) { afterImages.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = af.a; ctx.font = '52px Arial'; ctx.textAlign = 'center'; ctx.fillText(af.icon, af.x, af.y + 10); ctx.restore(); }

  ctx.strokeStyle = mode === 'magic' ? '#4dd2ff' : '#ff4d88'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(drawX, drawY + 26, 44, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '54px Arial'; ctx.textAlign = 'center'; ctx.fillText(mode === 'magic' ? '🧙‍♂️' : '🥷', drawX, drawY + 10);

  if (battleType === 'train') {
    ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ePos.x, ePos.y + 30, 34, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#5c3a21'; ctx.fillRect(ePos.x - 6, ePos.y - 30, 12, 55); ctx.fillRect(ePos.x - 26, ePos.y - 14, 52, 10);
    ctx.fillStyle = '#d29b6e'; ctx.beginPath(); ctx.arc(ePos.x, ePos.y - 38, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ePos.x, ePos.y - 8, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#88ccff'; ctx.font = 'bold 11px Arial'; ctx.fillText('SKY DUMMY (DRAG TO FLY)', ePos.x, ePos.y + 46);
  } else if (battleType === 'vs') {
    ctx.font = '72px Arial'; ctx.fillText('🦹', ePos.x, ePos.y + 10);
  } else if (currentBoss) {
    ctx.save(); ctx.translate(ePos.x, ePos.y);
    const t = ePos.phase;
    if (currentBoss.aura === 'omega') {
      ctx.fillStyle = 'rgba(180, 0, 45, 0.75)';
      ctx.beginPath(); ctx.moveTo(-10, -25); ctx.lineTo(78 + Math.sin(t * 7) * 14, 48); ctx.lineTo(15, 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#181824'; ctx.strokeStyle = '#ff0055'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-24, -22); ctx.lineTo(24, -22); ctx.lineTo(18, 28); ctx.lineTo(-18, 28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b2b3d';
      ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-44, -14); ctx.lineTo(-22, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(44, -14); ctx.lineTo(22, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#222230'; ctx.beginPath(); ctx.arc(0, -38, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff0055';
      ctx.beginPath(); ctx.moveTo(-14, -48); ctx.lineTo(-28, -72); ctx.lineTo(-6, -54); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -48); ctx.lineTo(28, -72); ctx.lineTo(6, -54); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff3366'; ctx.shadowColor = '#ff0055'; ctx.shadowBlur = 10; ctx.fillRect(-12, -41, 24, 5); ctx.shadowBlur = 0;
      [-1, 1].forEach((side, idx) => {
        ctx.save(); ctx.translate(side * 42, 4 + Math.sin(t * 7 + idx * Math.PI) * 8); ctx.rotate(side * 0.45 + Math.sin(t * 5) * 0.15);
        ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ff0055'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = '#ffd700'; ctx.fillRect(-14, 8, 28, 5);
        ctx.fillStyle = '#333'; ctx.fillRect(-3, 13, 6, 16); ctx.restore();
      });
    } else {
      ctx.strokeStyle = currentBoss.color; ctx.lineWidth = 3; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(0, -10, 58 + Math.sin(t * 3) * 6, 0, Math.PI * 2); ctx.stroke();
      if (currentBoss.aura === 'angel' || currentBoss.aura === 'god') { ctx.fillStyle = 'rgba(255,240,150,0.25)'; ctx.beginPath(); ctx.arc(0, -15, 75, 0, Math.PI * 2); ctx.fill(); }
      else if (currentBoss.aura === 'slime') { ctx.fillStyle = 'rgba(77,255,136,0.45)'; ctx.beginPath(); ctx.ellipse(0, 5, 55, 42 + Math.sin(t * 4) * 5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.font = '74px Arial'; ctx.textAlign = 'center'; ctx.fillText(currentBoss.icon, 0, 14);
      ctx.font = '32px Arial'; ctx.fillText(currentBoss.subIcon, 36, -32);
    }
    ctx.restore();
  }

  for (let i = bossAttacks.length - 1; i >= 0; i--) {
    const ba = bossAttacks[i];
    if (!clockFx || clockFx.phase !== 'stop') ba.timer += timeScale;
    ctx.save();
    if (ba.type === 'halfScreen') {
      const areaY = ba.isTop ? 0 : H * 0.5, areaH = H * 0.5;
      if (ba.timer < 42) {
        ctx.fillStyle = 'rgba(255, 0, 60, 0.28)'; ctx.fillRect(0, areaY, W, areaH);
        ctx.strokeStyle = '#ff0055'; ctx.lineWidth = 4; ctx.strokeRect(0, areaY, W, areaH);
        ctx.fillStyle = '#ff3366'; ctx.font = '900 22px Arial'; ctx.textAlign = 'center';
        ctx.fillText('⚠️ DANGER // 画面半分消滅斬撃 ⚠️', W * 0.5, areaY + areaH * 0.5);
      } else {
        ctx.fillStyle = 'rgba(20, 0, 15, 0.9)'; ctx.fillRect(0, areaY, W, areaH);
        for (let k = 0; k < 14; k++) { ctx.strokeStyle = k % 2 === 0 ? '#ff0055' : '#ffffff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(W, areaY + (k / 14) * areaH); ctx.lineTo(0, areaY + ((k + 1) / 14) * areaH); ctx.stroke(); }
        if (!ba.hitDone) {
          ba.hitDone = true; audio.playNoise(0.55, 0.45); audio.playTone(65, 'sawtooth', 0.5, 0.35, 25); shakeTime = 30;
          if (ba.isTop ? (drawY < H * 0.5) : (drawY >= H * 0.5)) {
            const dmg = Math.floor(pMaxHP * 0.38); pHP = Math.max(0, pHP - dmg);
            popups.push({ x: drawX, y: drawY - 40, vy: -1.5, text: `-${dmg} CRITICAL!`, sub: '⚔️OMEGA SLASH', big: true, subColor: '#ff0055', a: 1 });
          } else popups.push({ x: drawX, y: drawY - 40, vy: -1.5, text: 'DODGE!!', sub: 'NICE FLY!', big: false, subColor: '#00ffcc', a: 1 });
        }
      }
    } else if (ba.type === 'omegaSlash') {
      if (ba.timer < 18) {
        ctx.strokeStyle = 'rgba(255, 0, 85, 0.75)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ba.x - 65, ba.y - 65); ctx.lineTo(ba.x + 65, ba.y + 65); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ba.x + 65, ba.y - 65); ctx.lineTo(ba.x - 65, ba.y + 65); ctx.stroke();
      } else {
        ctx.strokeStyle = '#ff0055'; ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(ba.x - 80, ba.y - 80); ctx.lineTo(ba.x + 80, ba.y + 80); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ba.x + 80, ba.y - 80); ctx.lineTo(ba.x - 80, ba.y + 80); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(ba.x - 80, ba.y - 80); ctx.lineTo(ba.x + 80, ba.y + 80); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ba.x + 80, ba.y - 80); ctx.lineTo(ba.x - 80, ba.y + 80); ctx.stroke();
        if (!ba.hitDone) {
          ba.hitDone = true; audio.playNoise(0.14, 0.25); shakeTime = 12;
          if (Math.hypot(drawX - ba.x, drawY - ba.y) < 62) { const dmg = Math.floor(pMaxHP * 0.14); pHP = Math.max(0, pHP - dmg); popups.push({ x: drawX, y: drawY - 35, vy: -1.5, text: `-${dmg}`, sub: '⚔️TWIN BLADE', big: false, subColor: '#ff0055', a: 1 }); }
        }
      }
    } else if (ba.type === 'beam') {
      ctx.strokeStyle = ba.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ba.x1, ba.y1, 55, 0, Math.PI * 2); ctx.stroke();
      if (ba.timer < 35) {
        ctx.strokeStyle = 'rgba(255, 50, 50, 0.7)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.moveTo(ba.x1, ba.y1); ctx.lineTo(0, ba.y2); ctx.stroke();
      } else {
        ctx.strokeStyle = ba.color; ctx.lineWidth = 48; ctx.beginPath(); ctx.moveTo(ba.x1, ba.y1); ctx.lineTo(0, ba.y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(ba.x1, ba.y1); ctx.lineTo(0, ba.y2); ctx.stroke();
        if (Math.floor(ba.timer) === 36 && Math.abs(drawY - ba.y2) < 38) { const dmg = Math.floor(pMaxHP * 0.18); pHP = Math.max(0, pHP - dmg); shakeTime = 20; popups.push({ x: drawX, y: drawY - 40, vy: -1.5, text: `-${dmg}`, sub: '💥BOSS LASER!', big: true, subColor: '#ff4d4d', a: 1 }); }
      }
    } else if (ba.type === 'orb') {
      if (!clockFx || clockFx.phase !== 'stop') { ba.x += ba.vx * timeScale; ba.y += ba.vy * timeScale; }
      ctx.fillStyle = ba.color; ctx.beginPath(); ctx.arc(ba.x, ba.y, ba.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ba.x, ba.y, ba.r * 0.45, 0, Math.PI * 2); ctx.fill();
      if (Math.hypot(drawX - ba.x, drawY - ba.y) < ba.r + 22) { const dmg = Math.floor(pMaxHP * 0.12); pHP = Math.max(0, pHP - dmg); shakeTime = 15; popups.push({ x: drawX, y: drawY - 40, vy: -1.5, text: `-${dmg}`, sub: '💥HIT!', big: false, subColor: '#ff4d4d', a: 1 }); bossAttacks.splice(i, 1); ctx.restore(); continue; }
    }
    ctx.restore();
    if (pHP <= 0) {
      bossAttacks = [];
      const reached = battleType === 'boss' ? `第${bossIndex + 1}層（${currentBoss.name}）` : '1vs1対戦';
      document.getElementById('arenaMsgHud').textContent = `💀 力尽きた……【記録：${reached}】`;
      setTimeout(() => { alert(`💀 敗北……！\n到達記録：${reached}\n詠唱画面に戻ります。`); document.getElementById('arenaScreen').style.display = 'none'; pHP = pMaxHP; }, 300);
      break;
    }
    if (ba.timer >= ba.maxT || ba.x < -50) bossAttacks.splice(i, 1);
  }
  if (activeCast) {
    activeCast.timer++;
    if (activeCast.phase === 'charge') {
      activeCast.px = drawX + 28; activeCast.py = drawY - 8;
      const prog = activeCast.timer / activeCast.maxC, r = 12 + prog * 54;
      ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, r * 1.35, prog * 8, prog * 8 + Math.PI * 1.4); ctx.stroke();
      ctx.fillStyle = activeCast.res.attr.color; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (activeCast.timer >= activeCast.maxC) {
        if (activeCast.res.mode === 'sword') { pPos.dashX = (ePos.x - 70) - pPos.x; pPos.dashY = ePos.y - pPos.y; executeImpact(activeCast.res); activeCast = null; }
        else activeCast.phase = 'fly';
      }
    } else if (activeCast.phase === 'fly') {
      const dx = ePos.x - activeCast.px, dy = ePos.y - activeCast.py, dist = Math.hypot(dx, dy);
      activeCast.px += (dx / dist) * 36; activeCast.py += (dy / dist) * 36;
      ctx.save(); ctx.fillStyle = activeCast.res.attr.color; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(activeCast.px, activeCast.py, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (dist < 42) { executeImpact(activeCast.res); activeCast = null; }
    }
  }

  if (darkGuns) {
    darkGuns.timer++;
    [drawY - 22, drawY + 22].forEach(gy => {
      ctx.save(); ctx.fillStyle = '#090014'; ctx.strokeStyle = '#b366ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(drawX + 18, gy, 9, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '20px Arial'; ctx.textAlign = 'center'; ctx.fillText('🔫', drawX + 24, gy + 7); ctx.restore();
    });
    if (darkGuns.timer >= darkGuns.maxT) darkGuns = null;
  }

  if (swordMagicFx) {
    swordMagicFx.timer++;
    ctx.save(); ctx.translate(drawX + 10, drawY); ctx.rotate(swordMagicFx.timer * 0.08);
    ctx.strokeStyle = '#4dd2ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 85, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    swordMagicFx.swords.forEach(sw => {
      if (sw.hit) return;
      if (!sw.launched) { sw.x = drawX + sw.offX; sw.y = drawY + sw.offY; }
      else { sw.x += (ePos.x - sw.x) * 0.28; sw.y += (ePos.y - sw.y) * 0.28; }
      ctx.save(); ctx.translate(sw.x, sw.y); ctx.rotate(Math.atan2(ePos.y - sw.y, ePos.x - sw.x));
      ctx.fillStyle = '#fff099'; ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-14, -4); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill(); ctx.restore();
    });
    if (swordMagicFx.timer >= swordMagicFx.maxT) swordMagicFx = null;
  }

  if (clockFx) {
    clockFx.timer++;
    if (clockFx.phase === 'stop') {
      ctx.save(); ctx.fillStyle = 'rgba(15, 0, 35, 0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.translate(ePos.x, ePos.y); ctx.strokeStyle = 'rgba(0, 255, 204, 0.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 145, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 125, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -105); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(75, 0); ctx.stroke(); ctx.restore();
    }
    clockFx.knives.forEach(k => {
      if (!k.visible) return;
      if (k.rush) { k.x += (ePos.x - k.x) * 0.35; k.y += (ePos.y - k.y) * 0.35; }
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.ang); ctx.fillStyle = '#e0ffff'; ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -3); ctx.lineTo(-10, 3); ctx.closePath(); ctx.fill(); ctx.restore();
    });
  }

  slashes.forEach((s, i) => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.globalAlpha = s.alpha; ctx.fillStyle = s.color; ctx.beginPath(); ctx.ellipse(0, 0, s.length, s.width, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); s.alpha -= 0.04 * timeScale; if (s.alpha <= 0) slashes.splice(i, 1); });
  beams.forEach((b, i) => { ctx.save(); ctx.globalAlpha = b.alpha; ctx.strokeStyle = b.color; ctx.lineWidth = b.width * b.alpha; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.restore(); b.alpha -= 0.04 * timeScale; if (b.alpha <= 0) beams.splice(i, 1); });
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.x += p.vx * timeScale; p.y += p.vy * timeScale; p.a -= 0.022 * timeScale; if (p.a <= 0) { particles.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = p.a; if (p.emoji) { ctx.font = '26px Arial'; ctx.fillText(p.emoji, p.x, p.y); } else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.r += w.sp * timeScale; w.a -= 0.03 * timeScale; if (w.a <= 0 || w.r <= 0) { waves.splice(i, 1); continue; } ctx.save(); ctx.strokeStyle = w.col; ctx.globalAlpha = w.a; ctx.lineWidth = w.lw; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  for (let i = popups.length - 1; i >= 0; i--) { const d = popups[i]; d.y += d.vy * timeScale; d.a -= 0.015 * timeScale; if (d.a <= 0) { popups.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = d.a; ctx.font = d.big ? '900 34px Arial' : '900 16px Arial'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = d.big ? 7 : 4; ctx.strokeText(d.text, d.x, d.y); ctx.fillStyle = '#fff'; ctx.fillText(d.text, d.x, d.y); ctx.font = 'bold 13px Arial'; ctx.fillStyle = d.subColor; ctx.fillText(d.sub, d.x, d.y - (d.big ? 30 : 18)); ctx.restore(); }

  if (battleType !== 'train') {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(16, 82, 210, 32); ctx.fillRect(W - 226, 82, 210, 32);
    ctx.fillStyle = '#00ff88'; ctx.fillRect(22, 100, 198 * Math.max(0, pHP / pMaxHP), 8);
    ctx.fillStyle = '#ff007f'; ctx.fillRect(W - 220, 100, 198 * Math.max(0, eHP / eMaxHP), 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText(`PLAYER HP: ${pHP}`, 22, 95); ctx.fillText(`${currentBoss ? currentBoss.name : 'RIVAL'} HP: ${eHP.toLocaleString()}`, W - 220, 95);
  }
  if (glassCutin) {
    glassCutin.timer++; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H * 0.34, W, 120);
    ctx.strokeStyle = glassCutin.color; ctx.lineWidth = 4; ctx.strokeRect(0, H * 0.34, W, 120);
    ctx.fillStyle = glassCutin.color; ctx.font = '900 32px Arial'; ctx.textAlign = 'center'; ctx.fillText(`[${glassCutin.rank}] ${glassCutin.text}`, W / 2, H * 0.34 + 70);
    glassCutin.shards.forEach(sh => { sh.x += sh.vx * timeScale; sh.y += sh.vy * timeScale; sh.vy += 0.6 * timeScale; ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(0, -sh.size / 2); ctx.lineTo(sh.size / 2, sh.size / 2); ctx.lineTo(-sh.size / 2, sh.size / 2); ctx.closePath(); ctx.fill(); ctx.restore(); });
    ctx.restore(); if (glassCutin.timer > 65) glassCutin = null;
  }
  ctx.restore();
  if (flashAlpha > 0.01) { ctx.save(); ctx.fillStyle = flashCol; ctx.globalAlpha = flashAlpha; ctx.fillRect(0, 0, W, H); ctx.restore(); flashAlpha *= 0.88; }
}
requestAnimationFrame(renderArena);
function selectBoss(b, idx = null) {
  battleType = 'boss';
  bossIndex = idx !== null ? idx : BOSS_LIST.findIndex(x => x.id === b.id);
  currentBoss = BOSS_LIST[bossIndex]; eMaxHP = eHP = currentBoss.hp;
  if (idx === 0 || idx === null) pMaxHP = pHP = 1000 + player.level * 150;
  bossAttacks = [];
  document.getElementById('bossModal').style.display = 'none';
  const floorLabel = bossIndex === 12 ? '【裏・最終層】' : `【第${bossIndex + 1}層 / 全12層】`;
  document.getElementById('currentTargetBanner').textContent = `${floorLabel} 👹 ${currentBoss.name} (HP: ${currentBoss.hp.toLocaleString()})`;
  document.getElementById('arenaMsgHud').textContent = `${floorLabel} ${currentBoss.name} 降臨！`;
}
function renderDex() {
  const grid = document.getElementById('dexGrid'); grid.innerHTML = '';
  const list = dexTab === 'magic' ? dexMagic : dexSword;
  if (!list.length) { grid.innerHTML = 'まだ記録された詠唱がありません'; return; }
  list.forEach(item => {
    const attr = ATTRS.find(a => a.id === item.attr) || ATTRS[0], card = document.createElement('div');
    card.className = 'dex-card'; card.innerHTML = `<div style="color:${attr.color};font-weight:bold;">${attr.icon} [${item.rank}]</div><div class="d-name"></div>`;
    card.querySelector('.d-name').textContent = item.name;
    card.addEventListener('click', () => { document.getElementById('dexModal').style.display = 'none'; mode = dexTab; refreshUI(); spellInput.value = item.name; triggerSpell(item.name); });
    grid.appendChild(card);
  });
}

document.getElementById('qRepeatBtn').addEventListener('click', () => { audio.init(); triggerSpell(lastCastWord); });
document.getElementById('qBarrageBtn').addEventListener('click', () => {
  audio.init();
  const spells = ['紅蓮のメテオバースト', '雷霆のライトニング・レーザー', '氷結の絶対零度ブリザード', '星重力のブラックホール・アビス', '創世のホーリー・エクスプロージョン'];
  spells.forEach((sp, idx) => setTimeout(() => triggerSpell(sp), idx * 240));
});
document.getElementById('qModeBtn').addEventListener('click', () => {
  if (player.level < 10 && !isAdminUnlocked) return alert('魔剣モードは Lv.10（またはAdmin解放）で使えます！');
  mode = mode === 'magic' ? 'sword' : 'magic'; refreshUI();
});
document.getElementById('qAdm1').addEventListener('click', () => fireAdminArt('emperor'));
document.getElementById('qAdm2').addEventListener('click', () => fireAdminArt('swordMagic'));
document.getElementById('qAdm3').addEventListener('click', () => fireAdminArt('clock'));

const spellInput = document.getElementById('spellInput');
document.getElementById('castBtn').addEventListener('click', () => { audio.init(); triggerSpell(spellInput.value); });
spellInput.addEventListener('keypress', e => { if (e.key === 'Enter') { audio.init(); triggerSpell(spellInput.value); } });
document.getElementById('adminExBtn').addEventListener('click', () => { audio.init(); triggerSpell('紅蓮の創世神話・終焉のインフィニティバースト'); });
document.getElementById('adminUltBtn').addEventListener('click', () => { const types = ['emperor', 'swordMagic', 'clock']; fireAdminArt(types[adminUltIndex++ % 3]); });
document.getElementById('adminLvBtn').addEventListener('click', () => { audio.init(); addExp(player.level * 100); });
document.getElementById('adminBossBtn').addEventListener('click', () => selectBoss(BOSS_LIST[Math.floor(Math.random() * BOSS_LIST.length)]));
document.getElementById('modeMagicBtn').addEventListener('click', () => { mode = 'magic'; refreshUI(); });
document.getElementById('modeSwordBtn').addEventListener('click', () => { if (player.level < 10 && !isAdminUnlocked) return alert('魔剣モードは Lv.10 で解放されます！'); mode = 'sword'; refreshUI(); });
document.getElementById('bgmSwitchBtn').addEventListener('click', function () { audio.init(); audio.bgmType = (audio.bgmType + 1) % 3; this.textContent = `🎵 曲: ${audio.bgmNames[audio.bgmType]}`; });
document.getElementById('bgmToggleBtn').addEventListener('click', function () { audio.init(); audio.bgmEnabled = !audio.bgmEnabled; this.textContent = audio.bgmEnabled ? '🔊 ON' : '🔇 OFF'; const m = document.getElementById('audioMonitor'); if (m) m.textContent = audio.bgmEnabled ? '音響: 再生中' : '音響: ミュート'; });
document.getElementById('openArenaBtn').addEventListener('click', () => document.getElementById('arenaScreen').style.display = 'flex');
document.getElementById('backToChantBtn').addEventListener('click', () => document.getElementById('arenaScreen').style.display = 'none');
document.getElementById('openBossBtn').addEventListener('click', () => {
  const box = document.getElementById('bossListContainer'); box.innerHTML = '';
  const towerBtn = document.createElement('div');
  towerBtn.className = 'boss-item';
  towerBtn.style.cssText = 'border:2px solid #ffd700; background:linear-gradient(135deg,#2b1055,#7597de); margin-bottom:10px;';
  towerBtn.innerHTML = `<div><strong style="color:#ffd700;font-size:1rem;">🗼 試練の塔に挑戦（1体目〜連戦）</strong><div style="font-size:0.75rem;color:#fff;">倒すたびに次のボスが出現！やられるまで戦い抜け！</div></div>`;
  towerBtn.addEventListener('click', () => { selectBoss(BOSS_LIST[0], 0); document.getElementById('arenaScreen').style.display = 'flex'; });
  box.appendChild(towerBtn);
  BOSS_LIST.filter(b => !b.shadow || isAdminUnlocked).forEach((b, i) => {
    const div = document.createElement('div'); div.className = 'boss-item' + (b.shadow ? ' shadow' : '');
    div.innerHTML = `<div><strong style="color:${b.color}">第${i + 1}層: ${b.name}</strong> (HP: ${b.hp.toLocaleString()})<div style="font-size:0.75rem;color:#aaa;">${b.desc}</div></div>`;
    div.addEventListener('click', () => selectBoss(b, i)); box.appendChild(div);
  });
  document.getElementById('bossModal').style.display = 'flex';
});
document.getElementById('closeBossModal').addEventListener('click', () => document.getElementById('bossModal').style.display = 'none');
document.getElementById('openVsBtn').addEventListener('click', () => { battleType = 'vs'; currentBoss = null; bossAttacks = []; pMaxHP = pHP = eMaxHP = eHP = 1000 + player.level * 150; document.getElementById('currentTargetBanner').textContent = '現在のターゲット：⚔️ 1vs1対戦（ライバル魔導士）'; document.getElementById('arenaScreen').style.display = 'flex'; document.getElementById('arenaMsgHud').textContent = '⚔️ 1vs1対戦開始！空を飛びながら連続詠唱で撃破せよ！'; });
document.getElementById('openDexBtn').addEventListener('click', () => { renderDex(); document.getElementById('dexModal').style.display = 'flex'; });
document.getElementById('closeDexModal').addEventListener('click', () => document.getElementById('dexModal').style.display = 'none');
document.getElementById('tabMagicDex').addEventListener('click', function () { dexTab = 'magic'; this.classList.add('active'); document.getElementById('tabSwordDex').classList.remove('active'); renderDex(); });
document.getElementById('tabSwordDex').addEventListener('click', function () { dexTab = 'sword'; this.classList.add('active'); document.getElementById('tabMagicDex').classList.remove('active'); renderDex(); });
document.getElementById('resetBtn').addEventListener('click', () => { if (confirm('全データをリセットしますか？')) { player = { level: 1, exp: 0 }; dexMagic = []; dexSword = []; combo = 0; saveGame(); refreshUI(); renderDex(); } });

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const rec = new SR(); rec.lang = 'ja-JP'; const vBtn = document.getElementById('voiceBtn');
  vBtn.addEventListener('click', () => { audio.init(); try { rec.start(); vBtn.classList.add('listening'); vBtn.textContent = '🎙️ 聞き取り中...'; } catch (e) {} });
  rec.onresult = e => { const s = e.results[0][0].transcript; spellInput.value = s; triggerSpell(s); };
  rec.onend = () => { vBtn.classList.remove('listening'); vBtn.textContent = '🎤 音声詠唱'; };
} else document.getElementById('voiceBtn').style.display = 'none';

refreshUI();
