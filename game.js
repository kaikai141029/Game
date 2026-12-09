let player = JSON.parse(localStorage.getItem('arcanePlayer')) || { level: 1, exp: 0 };
let dexMagic = JSON.parse(localStorage.getItem('arcaneDexMagic')) || [];
let dexSword = JSON.parse(localStorage.getItem('arcaneDexSword')) || [];
let mode = 'magic', dexTab = 'magic', combo = 0, titleActive = true;
let battleType = 'train', currentBoss = null, pHP = 1000, pMaxHP = 1000, eHP = 1000, eMaxHP = 1000;
let particles = [], beams = [], slashes = [], waves = [], popups = [];
let flashAlpha = 0, flashCol = '#ffffff', shakeTime = 0, glassCutin = null;

const ATTRS = [
  { id: 'fire', name: '紅蓮', icon: '🔥', color: '#ff4d4d', words: ['炎', '火', '紅蓮', 'バーン', 'フレア', 'メテオ', '業火', '太陽'] },
  { id: 'ice', name: '氷結', icon: '❄️', color: '#4dd2ff', words: ['氷', '雪', '凍', 'ブリザード', 'アイス', '零度', '霜'] },
  { id: 'thunder', name: '雷霆', icon: '⚡', color: '#ffd700', words: ['雷', '電', '稲妻', 'サンダー', 'ボルト', 'ライトニング', '神鳴'] },
  { id: 'wind', name: '疾風', icon: '🌪️', color: '#4dff88', words: ['風', '嵐', '疾風', 'テンペスト', 'ウインド', 'トルネード', '空'] },
  { id: 'light', name: '聖光', icon: '✨', color: '#fff099', words: ['光', '聖', '神', 'ホーリー', 'シャイン', '星', '天', '創世'] },
  { id: 'dark', name: '深淵', icon: '🌑', color: '#b366ff', words: ['闇', '影', '黒', 'ダーク', 'アビス', '混沌', 'カオス', '終焉'] }
];

const BOSS_LIST = [
  { id: 1, name: 'スライムキング', hp: 500, desc: '草原の王。基本の詠唱で倒そう。', color: '#4dff88' },
  { id: 2, name: 'フレイムゴーレム', hp: 1200, desc: '灼熱の巨兵。高い火力が必要だ。', color: '#ff4d4d' },
  { id: 3, name: 'ストームワイバーン', hp: 2500, desc: '天空を駆ける飛竜。コンボを繋げ！', color: '#66ffcc' },
  { id: 4, name: 'アビスナイト', hp: 4500, desc: '漆黒の重騎士。魔剣モードも有効。', color: '#b366ff' },
  { id: 5, name: 'フロストクイーン', hp: 7500, desc: '絶対零度の氷姫。長い詠唱で砕け。', color: '#4dd2ff' },
  { id: 6, name: 'サンダーフェニックス', hp: 12000, desc: '不死の雷鳥。高ランク奥義を叩き込め。', color: '#ffd700' },
  { id: 7, name: 'エルダードラゴン', hp: 20000, desc: '古の竜王。圧倒的魔力でねじ伏せろ。', color: '#ff884d' },
  { id: 8, name: 'セラフィム・ゼロ', hp: 35000, desc: '機械仕掛けの熾天使。限界を超えろ。', color: '#fff099' },
  { id: 9, name: 'カオスビースト', hp: 55000, desc: '混沌の魔獣。UR以上の詠唱が鍵となる。', color: '#ff3399' },
  { id: 10, name: 'クロノスロード', hp: 85000, desc: '時空の支配者。最強の言葉を選べ。', color: '#99ccff' },
  { id: 11, name: '星喰らいのウロボロス', hp: 130000, desc: '星々を呑む大蛇。神話級の奥義が必要。', color: '#cc66ff' },
  { id: 12, name: '創世神アルカディア', hp: 250000, desc: '全てを司る究極の神。真の力を示せ。', color: '#ffffff' },
  { id: 13, name: '【裏】虚無の観測者', hp: 999999, desc: '理の外に存在する隠されし絶望。', color: '#ff0055', secret: true }
];
const audio = {
  ctx: null, bgmEnabled: true, bgmType: 0, bgmNames: ['重厚', '疾走', '神秘'], timer: null, step: 0,
  init() {
    if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    const mon = document.getElementById('audioMonitor');
    if (mon) mon.textContent = this.bgmEnabled ? '音響: 再生中' : '音響: ミュート';
    if (!this.timer) this.timer = setInterval(() => this.tickBGM(), 260);
  },
  tickBGM() {
    if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const scales = [[110,130.8,146.8,164.8,196,164.8,146.8,130.8],[220,261.6,329.6,392,440,392,329.6,261.6],[164.8,196,246.9,293.7,329.6,293.7,246.9,196]];
    this.playTone(scales[this.bgmType][this.step++ % 8], 'triangle', 0.18, 0.03);
  },
  playTone(freq, type, dur, vol = 0.12) {
    if (!this.bgmEnabled || !this.ctx) return;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(gain); gain.connect(this.ctx.destination); osc.start(); osc.stop(this.ctx.currentTime + dur);
  },
  playCast(rank) {
    this.init();
    const base = rank === 'LR' ? 880 : rank === 'UR' ? 660 : rank === 'SSR' ? 520 : 380;
    this.playTone(base, 'sawtooth', 0.35, 0.15);
    setTimeout(() => this.playTone(base * 1.5, 'sine', 0.45, 0.15), 80);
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
  if (player.level >= 10) { sBtn.classList.remove('locked'); sBtn.textContent = '⚔️ 魔剣モード'; }
  else { sBtn.classList.add('locked'); sBtn.textContent = '🔒 魔剣 (Lv.10)'; }
  mBtn.classList.toggle('active-magic', mode === 'magic'); sBtn.classList.toggle('active-sword', mode === 'sword');
  const wHud = document.getElementById('arenaWeaponHud');
  if (wHud) wHud.textContent = mode === 'magic' ? '🪄 星詠みの結晶杖' : '⚔️ 蒼穹の魔剣・改';
  document.getElementById('dexTotalCount').textContent = dexMagic.length + dexSword.length;
}
function evaluateSpell(rawText, currentMode) {
  const clean = rawText.trim();
  if (!clean) return null;
  if (clean.toLowerCase() === 'admin') {
    ['adminPanel', 'adminUltBtn', 'adminLvBtn', 'adminBossBtn'].forEach(id => document.getElementById(id).style.display = id === 'adminPanel' ? 'flex' : 'inline-block');
  }
  let attr = ATTRS[clean.length % ATTRS.length];
  for (const a of ATTRS) { if (a.words.some(w => clean.includes(w))) { attr = a; break; } }
  let score = clean.length * 12 + Math.floor(Math.random() * 30);
  if (/究極|創世|神|終焉/.test(clean)) score += 120;
  if (/奥義|絶|王|無限/.test(clean)) score += 60;
  const rank = score >= 220 ? 'LR' : score >= 160 ? 'UR' : score >= 110 ? 'SSR' : score >= 70 ? 'SR' : score >= 40 ? 'R' : 'N';
  const mult = { N: 1, R: 1.5, SR: 2.5, SSR: 4, UR: 7, LR: 12 }[rank];
  const dmg = Math.floor((80 + player.level * 25 + clean.length * 15) * mult * (1 + combo * 0.1));
  return { clean, attr, rank, dmg, mode: currentMode };
}

function triggerSpell(text) {
  const res = evaluateSpell(text, mode);
  if (!res) return;
  audio.playCast(res.rank); combo++;
  const list = res.mode === 'magic' ? dexMagic : dexSword;
  let isNew = false;
  if (!list.some(i => i.name === res.clean)) { list.push({ name: res.clean, rank: res.rank, attr: res.attr.id }); isNew = true; }
  const gainExp = Math.floor(25 + res.dmg * 0.05);
  addExp(gainExp);
  document.getElementById('lastResultSummary').innerHTML = `<div style="color:${res.attr.color};font-weight:bold;">${res.attr.icon} [${res.rank}] 「${res.clean}」 ${isNew ? '🆕' : ''}</div><div>威力: <strong>${res.dmg.toLocaleString()}</strong> ダメージ（+${gainExp} EXP / ${combo} COMBO）</div>`;
  document.getElementById('arenaScreen').style.display = 'flex';
  document.getElementById('arenaComboHud').textContent = `🔥 ${combo} COMBO`;
  document.getElementById('arenaMsgHud').textContent = `${res.attr.icon} ${res.clean} 発動！ ${res.dmg.toLocaleString()} DMG!`;
  if (['SSR', 'UR', 'LR'].includes(res.rank)) {
    glassCutin = { timer: 0, text: res.clean, rank: res.rank, color: res.attr.color, shards: Array.from({ length: 16 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 18 - 4, size: Math.random() * 40 + 20, rot: Math.random() * Math.PI })) };
  }
  spawnBattleEffects(res);
}

const arenaCanvas = document.getElementById('arenaCanvas'), ctx = arenaCanvas.getContext('2d');
function spawnBattleEffects(res) {
  const W = arenaCanvas.width || innerWidth, H = arenaCanvas.height || innerHeight, px = 110, py = H * 0.55, ex = W - 110, ey = H * 0.45;
  flashCol = res.attr.color; flashAlpha = 0.45; shakeTime = res.rank === 'LR' ? 25 : 12;
  if (res.mode === 'magic') beams.push({ x1: px + 20, y1: py - 10, x2: ex, y2: ey, color: res.attr.color, width: res.rank === 'LR' ? 32 : 16, alpha: 1 });
  else for (let i = 0; i < 4; i++) slashes.push({ x: ex + (Math.random() - 0.5) * 60, y: ey + (Math.random() - 0.5) * 60, angle: (Math.random() - 0.5) * 2.5, length: 140, width: 14, color: res.attr.color, alpha: 1 });
  waves.push({ x: ex, y: ey, r: 10, sp: 12, lw: 6, col: res.attr.color, a: 1 });
  for (let i = 0; i < 40; i++) {
    const ang = Math.random() * Math.PI * 2, spd = Math.random() * 9 + 2;
    particles.push({ x: ex, y: ey, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: Math.random() * 5 + 2, col: i % 2 === 0 ? res.attr.color : '#fff', a: 1, emoji: i < 5 ? res.attr.icon : null });
  }
  popups.push({ x: ex, y: ey - 40, vy: -1.5, text: `${res.dmg.toLocaleString()}!`, sub: `[${res.rank}] ${res.attr.name}`, big: ['SSR', 'UR', 'LR'].includes(res.rank), subColor: res.attr.color, a: 1 });
  if (battleType !== 'train') {
    eHP = Math.max(0, eHP - res.dmg);
    if (eHP <= 0) setTimeout(() => { const rw = battleType === 'boss' && currentBoss ? Math.floor(currentBoss.hp * 0.2) : 300; addExp(rw); document.getElementById('arenaMsgHud').textContent = `🏆 勝利！ +${rw} EXP 獲得！`; eHP = eMaxHP; }, 600);
    else setTimeout(() => { if (document.getElementById('arenaScreen').style.display === 'none') return; const ed = Math.floor(eMaxHP * 0.04 + Math.random() * 40); pHP = Math.max(1, pHP - ed); popups.push({ x: px, y: py - 40, vy: -1.2, text: `-${ed}`, sub: 'COUNTER', big: false, subColor: '#ff4d4d', a: 1 }); }, 500);
  }
}
let lastTime = performance.now(), frames = 0;
function renderArena(now) {
  requestAnimationFrame(renderArena);
  frames++;
  if (now - lastTime >= 1000) { const f = document.getElementById('fpsMonitor'); if (f) f.textContent = `FPS: ${frames}`; frames = 0; lastTime = now; }
  const pm = document.getElementById('particleMonitor'); if (pm) pm.textContent = `粒子: ${particles.length}`;
  if (document.getElementById('arenaScreen').style.display === 'none') return;
  const W = arenaCanvas.width = innerWidth, H = arenaCanvas.height = innerHeight;
  ctx.save();
  if (shakeTime > 0) { shakeTime--; ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14); }
  const grad = ctx.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, '#090d1e'); grad.addColorStop(1, '#1a103c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  const px = 110, py = H * 0.55, ex = W - 110, ey = H * 0.45;
  ctx.font = '48px Arial'; ctx.textAlign = 'center';
  ctx.fillText(mode === 'magic' ? '🧙‍♂️' : '🗡️', px, py);
  ctx.fillText(battleType === 'train' ? '🎯' : battleType === 'vs' ? '🥷' : (currentBoss && currentBoss.secret ? '👁️' : '🐉'), ex, ey);
  slashes.forEach((s, i) => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.globalAlpha = s.alpha; ctx.fillStyle = s.color; ctx.beginPath(); ctx.ellipse(0, 0, s.length, s.width, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); s.alpha -= 0.04; if (s.alpha <= 0) slashes.splice(i, 1); });
  beams.forEach((b, i) => { ctx.save(); ctx.globalAlpha = b.alpha; ctx.strokeStyle = b.color; ctx.lineWidth = b.width * b.alpha; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.restore(); b.alpha -= 0.04; if (b.alpha <= 0) beams.splice(i, 1); });
  for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.x += p.vx; p.y += p.vy; p.a -= 0.025; if (p.a <= 0) { particles.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = p.a; if (p.emoji) { ctx.font = '22px Arial'; ctx.fillText(p.emoji, p.x, p.y); } else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.r += w.sp; w.a -= 0.03; if (w.a <= 0) { waves.splice(i, 1); continue; } ctx.save(); ctx.strokeStyle = w.col; ctx.globalAlpha = w.a; ctx.lineWidth = w.lw; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  for (let i = popups.length - 1; i >= 0; i--) { const d = popups[i]; d.y += d.vy; d.a -= 0.015; if (d.a <= 0) { popups.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = d.a; ctx.font = d.big ? '900 30px Arial' : '900 22px Arial'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.strokeText(d.text, d.x, d.y); ctx.fillStyle = '#fff'; ctx.fillText(d.text, d.x, d.y); ctx.font = 'bold 14px Arial'; ctx.fillStyle = d.subColor; ctx.fillText(d.sub, d.x, d.y - 26); ctx.restore(); }
  if (battleType !== 'train') {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(16, 82, 210, 32); ctx.fillRect(W - 226, 82, 210, 32);
    ctx.fillStyle = '#00ff88'; ctx.fillRect(22, 100, 198 * Math.max(0, pHP / pMaxHP), 8);
    ctx.fillStyle = '#ff007f'; ctx.fillRect(W - 220, 100, 198 * Math.max(0, eHP / eMaxHP), 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText(`PLAYER HP: ${pHP}`, 22, 95); ctx.fillText(`${currentBoss ? currentBoss.name : 'RIVAL'} HP: ${eHP}`, W - 220, 95);
  }
  if (glassCutin) {
    glassCutin.timer++; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, H * 0.35, W, 110);
    ctx.strokeStyle = glassCutin.color; ctx.lineWidth = 3; ctx.strokeRect(0, H * 0.35, W, 110);
    ctx.fillStyle = glassCutin.color; ctx.font = '900 28px Arial'; ctx.textAlign = 'center'; ctx.fillText(`[${glassCutin.rank}] ${glassCutin.text}`, W / 2, H * 0.35 + 65);
    glassCutin.shards.forEach(sh => { sh.x += sh.vx; sh.y += sh.vy; sh.vy += 0.5; ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(0, -sh.size / 2); ctx.lineTo(sh.size / 2, sh.size / 2); ctx.lineTo(-sh.size / 2, sh.size / 2); ctx.closePath(); ctx.fill(); ctx.restore(); });
    ctx.restore(); if (glassCutin.timer > 55) glassCutin = null;
  }
  ctx.restore();
  if (flashAlpha > 0.01) { ctx.save(); ctx.fillStyle = flashCol; ctx.globalAlpha = flashAlpha; ctx.fillRect(0, 0, W, H); ctx.restore(); flashAlpha *= 0.88; }
}
requestAnimationFrame(renderArena);

function selectBoss(b) {
  battleType = 'boss'; currentBoss = b; eMaxHP = eHP = b.hp; pMaxHP = pHP = 1000 + player.level * 150;
  document.getElementById('bossModal').style.display = 'none';
  document.getElementById('currentTargetBanner').textContent = `現在のターゲット：👹 ${b.name} (HP: ${b.hp.toLocaleString()})`;
}
function renderDex() {
  const grid = document.getElementById('dexGrid'); grid.innerHTML = '';
  const list = dexTab === 'magic' ? dexMagic : dexSword;
  if (!list.length) { grid.innerHTML = 'まだ記録された詠唱がありません'; return; }
  list.forEach(item => {
    const attr = ATTRS.find(a => a.id === item.attr) || ATTRS[0], card = document.createElement('div');
    card.className = 'dex-card'; card.innerHTML = `<div style="color:${attr.color};font-weight:bold;">${attr.icon} [${item.rank}]</div><div>${item.name}</div>`;
    card.addEventListener('click', () => { document.getElementById('dexModal').style.display = 'none'; mode = dexTab; refreshUI(); spellInput.value = item.name; triggerSpell(item.name); });
    grid.appendChild(card);
  });
}

const spellInput = document.getElementById('spellInput');
document.getElementById('castBtn').addEventListener('click', () => { audio.init(); triggerSpell(spellInput.value); });
spellInput.addEventListener('keypress', e => { if (e.key === 'Enter') { audio.init(); triggerSpell(spellInput.value); } });
document.getElementById('adminExBtn').addEventListener('click', () => { audio.init(); triggerSpell('紅蓮の創世神話・終焉のインフィニティバースト'); });
document.getElementById('adminUltBtn').addEventListener('click', () => { audio.init(); const a = ['ソードアート・スターバースト', '天翔ける星詠みの極大消滅呪文', '深淵の虚無を裂く神滅の刃']; triggerSpell(a[Math.floor(Math.random() * a.length)]); });
document.getElementById('adminLvBtn').addEventListener('click', () => { audio.init(); addExp(player.level * 100); });
document.getElementById('adminBossBtn').addEventListener('click', () => selectBoss(BOSS_LIST[Math.floor(Math.random() * BOSS_LIST.length)]));
document.getElementById('modeMagicBtn').addEventListener('click', () => { mode = 'magic'; refreshUI(); });
document.getElementById('modeSwordBtn').addEventListener('click', () => { if (player.level < 10) return alert('魔剣モードは Lv.10 で解放されます！'); mode = 'sword'; refreshUI(); });
document.getElementById('bgmSwitchBtn').addEventListener('click', function () { audio.init(); audio.bgmType = (audio.bgmType + 1) % 3; this.textContent = `🎵 曲: ${audio.bgmNames[audio.bgmType]}`; });
document.getElementById('bgmToggleBtn').addEventListener('click', function () { audio.init(); audio.bgmEnabled = !audio.bgmEnabled; this.textContent = audio.bgmEnabled ? '🔊 ON' : '🔇 OFF'; const m = document.getElementById('audioMonitor'); if (m) m.textContent = audio.bgmEnabled ? '音響: 再生中' : '音響: ミュート'; });
document.getElementById('openArenaBtn').addEventListener('click', () => document.getElementById('arenaScreen').style.display = 'flex');
document.getElementById('backToChantBtn').addEventListener('click', () => document.getElementById('arenaScreen').style.display = 'none');
document.getElementById('openBossBtn').addEventListener('click', () => {
  const box = document.getElementById('bossListContainer'); box.innerHTML = '';
  BOSS_LIST.filter(b => !b.secret || player.level >= 20).forEach(b => {
    const div = document.createElement('div'); div.className = 'boss-item' + (b.secret ? ' shadow' : '');
    div.innerHTML = `<div><strong style="color:${b.color}">${b.name}</strong> (HP: ${b.hp.toLocaleString()})<div style="font-size:0.75rem;color:#aaa;">${b.desc}</div></div>`;
    div.addEventListener('click', () => selectBoss(b)); box.appendChild(div);
  });
  document.getElementById('bossModal').style.display = 'flex';
});
document.getElementById('closeBossModal').addEventListener('click', () => document.getElementById('bossModal').style.display = 'none');
document.getElementById('openVsBtn').addEventListener('click', () => { battleType = 'vs'; currentBoss = null; pMaxHP = pHP = eMaxHP = eHP = 1000 + player.level * 150; document.getElementById('currentTargetBanner').textContent = '現在のターゲット：⚔️ 1vs1対戦（ライバル魔導士）'; document.getElementById('arenaScreen').style.display = 'flex'; document.getElementById('arenaMsgHud').textContent = '⚔️ 1vs1対戦開始！詠唱画面に戻って技を放とう！'; });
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

