'use strict';

// ── Konstanten ────────────────────────────────────────────────────────────────
const COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12',
  '#9b59b6', '#1abc9c', '#e67e22', '#e91e63',
];
const NUM_SEGMENTS = 8; // nur für Freizeit & Strafen (Pool-Räder)

// ── Fallback-Daten (greift bei file://-Protokoll, wenn fetch scheitert) ───────
const FB_ACTIVITIES = [
  { id:1,  name:'Grillen',         emoji:'🔥' }, { id:2,  name:'Fußball',        emoji:'⚽' },
  { id:3,  name:'Bowling',         emoji:'🎳' }, { id:4,  name:'Dart',           emoji:'🎯' },
  { id:5,  name:'Billard',         emoji:'🎱' }, { id:6,  name:'Skat',           emoji:'🎴' },
  { id:7,  name:'Lasertag',        emoji:'🔦' }, { id:8,  name:'Paintball',      emoji:'💥' },
  { id:9,  name:'Escape Room',     emoji:'🔐' }, { id:10, name:'Minigolf',       emoji:'⛳' },
  { id:11, name:'Go-Kart',         emoji:'🏎️' }, { id:12, name:'Klettern',       emoji:'🧗' },
  { id:13, name:'Bogenschießen',   emoji:'🏹' }, { id:14, name:'Biertasting',    emoji:'🍺' },
  { id:15, name:'Whisky Tasting',  emoji:'🥃' }, { id:16, name:'Pokerabend',     emoji:'🃏' },
  { id:17, name:'Camping',         emoji:'⛺' }, { id:18, name:'Angeln',         emoji:'🎣' },
  { id:19, name:'Wandern',         emoji:'🥾' }, { id:20, name:'Radtour',        emoji:'🚴' },
  { id:21, name:'Kanu fahren',     emoji:'🛶' }, { id:22, name:'Beachvolleyball',emoji:'🏐' },
  { id:23, name:'Tischtennis',     emoji:'🏓' }, { id:24, name:'Sauna Abend',    emoji:'🧖' },
  { id:25, name:'LAN-Party',       emoji:'🎮' }, { id:26, name:'Kochwettbewerb', emoji:'👨‍🍳' },
  { id:27, name:'Skifahren',       emoji:'🎿' }, { id:28, name:'SUP-Tour',       emoji:'🏄' },
  { id:29, name:'Kinoabend',       emoji:'🎬' }, { id:30, name:'Casino Abend',   emoji:'🎰' },
];

const FB_PUNISHMENTS = [
  { id:1,  name:'10 Liegestütze',          emoji:'💪' }, { id:2,  name:'20 Kniebeugen',           emoji:'🦵' },
  { id:3,  name:'Shot auf ex',             emoji:'🥃' }, { id:4,  name:'Runde zahlen',            emoji:'💸' },
  { id:5,  name:'3 Runden Pause',          emoji:'⏸️' }, { id:6,  name:'Controller abgeben',      emoji:'🎮' },
  { id:7,  name:'Peinlicher Tanz',         emoji:'💃' }, { id:8,  name:'Laut singen 30s',         emoji:'🎤' },
  { id:9,  name:'Snacks für alle holen',   emoji:'🍟' }, { id:10, name:'Planke 60 Sek',           emoji:'🏋️' },
  { id:11, name:'Nur Wasser 1h',           emoji:'💧' }, { id:12, name:'Falsche Hand 5 Min',      emoji:'🤚' },
  { id:13, name:'Highscore löschen',       emoji:'🗑️' }, { id:14, name:'30 Sit-Ups',              emoji:'🏃' },
  { id:15, name:'Chips aufessen',          emoji:'🍿' }, { id:16, name:'Peinliches Foto zeigen',  emoji:'📸' },
  { id:17, name:'Verlierer-Selfie posten', emoji:'🤳' }, { id:18, name:'Schlechten Witz erzählen',emoji:'😬' },
  { id:19, name:'Gegner wählt Charakter',  emoji:'😈' }, { id:20, name:'Handy weg 5 Min',         emoji:'📵' },
  { id:21, name:'Getränke für alle holen', emoji:'🥤' }, { id:22, name:'Nächste Pizza zahlen',    emoji:'🍕' },
  { id:23, name:'Freestyle Rap 30s',       emoji:'🎵' }, { id:24, name:'15 Burpees',              emoji:'😮‍💨' },
  { id:25, name:'Peinlichen Status setzen',emoji:'📱' }, { id:26, name:'Gegner 5 Min loben',      emoji:'🙏' },
  { id:27, name:'Im Stehen spielen',       emoji:'🧍' }, { id:28, name:'Blind spielen 2 Min',     emoji:'🙈' },
  { id:29, name:'Verlierer-Lied singen',   emoji:'😭' }, { id:30, name:'Fehler laut zugeben',     emoji:'🙋' },
];

// ── Helper ────────────────────────────────────────────────────────────────────
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
  return t + '…';
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── WheelController ───────────────────────────────────────────────────────────
//
// directMode = true  → kein Randomisieren-Button; wheel = pool direkt;
//                       Segmentanzahl = Anzahl Einträge (Custom-Rad)
// directMode = false → klassischer Pool-Modus mit Randomisieren (Freizeit/Strafen)
//
class WheelController {
  constructor(canvasId, randBtnId, spinBtnId, infoId, resultLabel, directMode = false) {
    this.canvas     = document.getElementById(canvasId);
    this.ctx        = this.canvas.getContext('2d');
    this.randBtn    = randBtnId ? document.getElementById(randBtnId) : null;
    this.spinBtn    = document.getElementById(spinBtnId);
    this.infoEl     = infoId ? document.getElementById(infoId) : null;
    this.label      = resultLabel || 'Das Glücksrad hat entschieden:';
    this.directMode = directMode;

    this.pool    = [];
    this.wheel   = [];
    this.rotation = 0;
    this.spinning = false;

    if (this.randBtn) this.randBtn.addEventListener('click', () => this.randomize());
    this.spinBtn.addEventListener('click', () => this.spin());
  }

  sizeCanvas() {
    const size = Math.min(window.innerWidth - 32, 420);
    this.canvas.width  = size;
    this.canvas.height = size;
  }

  setPool(items) {
    this.pool = items;
    if (this.infoEl) this.infoEl.textContent = `${items.length} Einträge im Pool`;

    if (this.directMode) {
      // Alle Einträge direkt auf das Rad – keine Randomisierung
      this.wheel = [...items];
      this.spinBtn.disabled = items.length < 2;
    } else {
      if (this.randBtn) this.randBtn.disabled = items.length === 0;
    }
    this.draw();
  }

  randomize() {
    if (this.spinning) return;
    const pool = [...this.pool].sort(() => Math.random() - 0.5);
    this.wheel    = pool.slice(0, NUM_SEGMENTS);
    this.rotation = 0;
    hideResult();
    this.draw();
    this.spinBtn.disabled = this.wheel.length === 0;
  }

  draw() {
    const { canvas, ctx } = this;
    const W  = canvas.width;
    const cx = W / 2, cy = W / 2;
    const r  = cx - 12;
    const n  = this.wheel.length; // tatsächliche Segmentanzahl

    ctx.clearRect(0, 0, W, W);

    if (n === 0) {
      this._drawPlaceholder(cx, cy, r);
      return;
    }

    const segAngle = (2 * Math.PI) / n; // variabel je nach Einträgen

    for (let i = 0; i < n; i++) {
      const start = this.rotation + i * segAngle;
      const end   = start + segAngle;
      const mid   = start + segAngle / 2;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length]; // zyklisch für >8 Einträge
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      this._drawSegmentText(cx, cy, r, mid, this.wheel[i].name, n);
    }

    // Gold-Ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,215,0,0.75)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Mittelknopf
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
    grad.addColorStop(0, '#FFE55C');
    grad.addColorStop(1, '#B8860B');
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  _drawSegmentText(cx, cy, r, midAngle, name, n) {
    const ctx = this.ctx;

    // Schriftgröße: etwas kleiner als zuvor, passt besser für mehrzeiligen Text
    // r*0.07 → ~13px bei 420px Canvas, genug für die längsten Strafen-Namen
    const fontSize = Math.max(9, Math.floor(r * 0.07));

    // Textmittelpunkt: radiale Mitte des sichtbaren Bereichs (ohne Mittelknopf)
    const textDist = (22 + r) / 2;

    // Maximale Textbreite: großzügig genug für ~15-Zeichen-Namen bei 13px
    const maxWidth = r * 0.47;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle);
    ctx.textAlign    = 'center'; // zentriert statt rechtsbündig
    ctx.textBaseline = 'middle';
    ctx.fillStyle    = '#fff';
    ctx.shadowColor  = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur   = 3;
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;

    const words = name.split(' ');
    if (words.length === 1 || ctx.measureText(name).width <= maxWidth) {
      ctx.fillText(fitText(ctx, name, maxWidth), textDist, 0);
    } else {
      // 2-Zeilen-Layout: gleichmäßig über und unter der Mittellinie
      const split = Math.ceil(words.length / 2);
      const l1 = words.slice(0, split).join(' ');
      const l2 = words.slice(split).join(' ');
      const ls = fontSize * 0.68; // Zeilenabstand (halber Versatz)
      ctx.fillText(fitText(ctx, l1, maxWidth), textDist, -ls);
      ctx.fillText(fitText(ctx, l2, maxWidth), textDist,  ls);
    }
    ctx.restore();
  }

  _drawPlaceholder(cx, cy, r) {
    const { ctx } = this;
    const segs = NUM_SEGMENTS;
    const segAngle = (2 * Math.PI) / segs;
    for (let i = 0; i < segs; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, i * segAngle, (i + 1) * segAngle);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#252548' : '#1c1c3a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,215,0,0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const fs = Math.floor(r * 0.09);
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle    = 'rgba(255,255,255,0.22)';
    ctx.font = `bold ${fs}px Arial`;
    ctx.fillText(this.directMode ? '✏️ Einträge hinzufügen' : '🎲 Randomisieren', cx, cy - 12);
    ctx.font = `${Math.floor(fs * 0.85)}px Arial`;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillText('und dann Drehen!', cx, cy + 14);
  }

  spin() {
    if (this.spinning || this.wheel.length < 2) return;
    this.spinning = true;
    this.spinBtn.disabled = true;
    if (this.randBtn) this.randBtn.disabled = true;
    hideResult();

    const totalSpin = (6 + Math.random() * 6) * 2 * Math.PI;
    const duration  = 4500 + Math.random() * 1500;
    const startRot  = this.rotation;
    const t0        = performance.now();

    const step = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      this.rotation = startRot + totalSpin * (1 - Math.pow(1 - p, 4));
      this.draw();
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        this.spinning = false;
        // Im directMode bleibt Drehen aktiv solange ≥ 2 Einträge vorhanden
        this.spinBtn.disabled = this.directMode ? this.wheel.length < 2 : false;
        if (this.randBtn) this.randBtn.disabled = false;
        this._showResult();
      }
    };
    requestAnimationFrame(step);
  }

  _getWinner() {
    const n = this.wheel.length;
    if (n === 0) return null;
    const segAngle = (2 * Math.PI) / n; // variabel, passend zur Segmentanzahl
    const angle = ((-Math.PI / 2 - this.rotation) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    return this.wheel[Math.floor(angle / segAngle) % n];
  }

  _showResult() {
    const winner = this._getWinner();
    if (!winner) return;
    document.getElementById('resultEmoji').textContent = winner.emoji || '🎉';
    document.getElementById('resultName').textContent  = winner.name;
    document.getElementById('resultLabel').textContent = this.label;
    document.getElementById('resultOverlay').classList.add('visible');
  }
}

// ── Router ────────────────────────────────────────────────────────────────────
const PAGES = {
  home:     document.getElementById('page-home'),
  freizeit: document.getElementById('page-freizeit'),
  strafen:  document.getElementById('page-strafen'),
  custom:   document.getElementById('page-custom'),
};

function navigate(to) {
  Object.values(PAGES).forEach(p => p.classList.remove('active'));
  PAGES[to].classList.add('active');
  window.scrollTo(0, 0);

  if (to === 'freizeit') { freizeitWheel.sizeCanvas(); freizeitWheel.draw(); }
  if (to === 'strafen')  { strafenWheel.sizeCanvas();  strafenWheel.draw(); }
  if (to === 'custom')   { customWheel.sizeCanvas();   customWheel.draw(); }
}

function hideResult() {
  document.getElementById('resultOverlay').classList.remove('visible');
}

// ── Custom-Rad-Verwaltung ─────────────────────────────────────────────────────
let customItems   = [];
let customCounter = 0;

function addCustomItem() {
  const input = document.getElementById('custom-input');
  const name  = input.value.trim();
  if (!name) return;
  customItems.push({ id: ++customCounter, name, emoji: '✏️' });
  input.value = '';
  input.focus();
  renderCustomList();
  customWheel.setPool(customItems);
}

function removeCustomItem(id) {
  customItems = customItems.filter(item => item.id !== id);
  renderCustomList();
  customWheel.setPool(customItems);
}

function renderCustomList() {
  const ul    = document.getElementById('custom-list');
  const count = document.getElementById('custom-count');

  ul.innerHTML = '';
  customItems.forEach((item, idx) => {
    const li = document.createElement('li');
    li.innerHTML =
      `<span class="item-num">${idx + 1}.</span>` +
      `<span class="item-name">${escapeHtml(item.name)}</span>` +
      `<button class="del-btn" data-id="${item.id}" aria-label="Löschen">×</button>`;
    ul.appendChild(li);
  });

  ul.querySelectorAll('.del-btn').forEach(btn =>
    btn.addEventListener('click', () => removeCustomItem(Number(btn.dataset.id)))
  );

  const n = customItems.length;
  count.textContent = n === 0
    ? 'Noch keine Einträge'
    : n === 1
      ? '1 Eintrag – mind. 2 zum Drehen'
      : `${n} Einträge – bereit zum Drehen!`;
}

// ── Instanzen ─────────────────────────────────────────────────────────────────
const freizeitWheel = new WheelController(
  'wheel-freizeit', 'rand-freizeit', 'spin-freizeit',
  'info-freizeit', 'Das Glücksrad hat entschieden:'
);
const strafenWheel = new WheelController(
  'wheel-strafen', 'rand-strafen', 'spin-strafen',
  'info-strafen', 'Deine Strafe ist:'
);
// directMode = true: kein Randomisieren-Button, Segmente = Einträge
const customWheel = new WheelController(
  'wheel-custom', null, 'spin-custom',
  null, 'Das Rad hat gewählt:', true
);

[freizeitWheel, strafenWheel, customWheel].forEach(w => { w.sizeCanvas(); w.draw(); });

// ── Event-Listener ────────────────────────────────────────────────────────────
document.querySelectorAll('[data-nav]').forEach(btn =>
  btn.addEventListener('click', () => navigate(btn.dataset.nav))
);

document.getElementById('closeResult').addEventListener('click', hideResult);
document.getElementById('resultOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('resultOverlay')) hideResult();
});

document.getElementById('custom-add-btn').addEventListener('click', addCustomItem);
document.getElementById('custom-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addCustomItem();
});

window.addEventListener('resize', () => {
  [freizeitWheel, strafenWheel, customWheel].forEach(w => { w.sizeCanvas(); w.draw(); });
});

// ── Daten laden ───────────────────────────────────────────────────────────────
async function loadData() {
  let acts = FB_ACTIVITIES;
  try {
    const r = await fetch('activities.json');
    if (r.ok) acts = (await r.json()).activities;
  } catch { /* Fallback */ }
  freizeitWheel.setPool(acts);

  let puns = FB_PUNISHMENTS;
  try {
    const r = await fetch('punishments.json');
    if (r.ok) puns = (await r.json()).punishments;
  } catch { /* Fallback */ }
  strafenWheel.setPool(puns);
}

loadData();
renderCustomList();
