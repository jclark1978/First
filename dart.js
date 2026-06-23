'use strict';

// ── Constants ──────────────────────────────────────────────────────────────

const BOARD_ORDER   = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const CRICKET_NUMS  = [20,19,18,17,16,15,25];

// ── Checkout table (score → 3-dart suggestion) ─────────────────────────────

const CHECKOUTS = {
  170:'T20 T20 Bull', 167:'T20 T19 Bull', 164:'T20 T18 Bull',
  161:'T20 T17 Bull', 160:'T20 T20 D20',  158:'T20 T20 D19',
  157:'T20 T19 D20',  156:'T20 T20 D18',  155:'T20 T19 D19',
  154:'T20 T18 D20',  153:'T20 T19 D18',  152:'T20 T20 D16',
  151:'T20 T17 D20',  150:'T20 T18 D18',  149:'T20 T19 D16',
  148:'T20 T16 D20',  147:'T20 T17 D18',  146:'T20 T18 D16',
  145:'T20 T15 D20',  144:'T20 T20 D12',  143:'T20 T17 D16',
  142:'T20 T14 D20',  141:'T20 T19 D12',  140:'T20 T16 D16',
  139:'T20 T13 D20',  138:'T20 T18 D12',  137:'T20 T15 D16',
  136:'T20 T20 D8',   135:'T20 T17 D12',  134:'T20 T14 D16',
  133:'T20 T19 D8',   132:'T20 T16 D12',  131:'T20 T13 D16',
  130:'T20 T18 D8',   129:'T19 T16 D12',  128:'T20 T16 D10',
  127:'T20 T17 D8',   126:'T19 T19 D6',   125:'Bull T20 D20',
  124:'T20 T14 D8',   123:'T19 T16 D9',   122:'T18 T18 D7',
  121:'T20 T11 D14',  120:'T20 20 D20',   119:'T19 T10 D16',
  118:'T20 18 D20',   117:'T20 17 D20',   116:'T20 16 D20',
  115:'T20 15 D20',   114:'T20 14 D20',   113:'T20 13 D20',
  112:'T20 12 D20',   111:'T20 11 D20',   110:'T20 Bull D20',
  109:'T20 9 D20',    108:'T20 8 D20',    107:'T19 Bull D20',
  106:'T20 6 D20',    105:'T20 5 D20',    104:'T20 4 D20',
  103:'T20 3 D20',    102:'T20 2 D20',    101:'T20 1 D20',
  100:'T20 D20',       99:'T19 10 D16',    98:'T20 D19',
   97:'T19 D20',       96:'T20 D18',       95:'T19 D19',
   94:'T18 D20',       93:'T19 D18',       92:'T20 D16',
   91:'T17 D20',       90:'T18 D18',       89:'T19 D16',
   88:'T20 D14',       87:'T17 D18',       86:'T18 D16',
   85:'T15 D20',       84:'T20 D12',       83:'T17 D16',
   82:'T14 D20',       81:'T19 D12',       80:'T16 D16',
   79:'T13 D20',       78:'T18 D12',       77:'T15 D16',
   76:'T20 D8',        75:'T17 D12',       74:'T14 D16',
   73:'T19 D8',        72:'T16 D12',       71:'T13 D16',
   70:'T18 D8',        69:'T19 D6',        68:'T20 D4',
   67:'T17 D8',        66:'T10 D18',       65:'T19 D4',
   64:'T16 D8',        63:'T13 D12',       62:'T10 D16',
   61:'T15 D8',        60:'20 D20',        59:'19 D20',
   58:'18 D20',        57:'17 D20',        56:'16 D20',
   55:'15 D20',        54:'14 D20',        53:'13 D20',
   52:'12 D20',        51:'11 D20',        50:'Bull',
   49:'9 D20',         48:'16 D16',        47:'7 D20',
   46:'6 D20',         45:'5 D20',         44:'4 D20',
   43:'3 D20',         42:'10 D16',        41:'9 D16',
   40:'D20',           38:'D19',           36:'D18',
   34:'D17',           32:'D16',           30:'D15',
   28:'D14',           26:'D13',           24:'D12',
   22:'D11',           20:'D10',           18:'D9',
   16:'D8',            14:'D7',            12:'D6',
   10:'D5',             8:'D4',             6:'D3',
    4:'D2',             2:'D1',
};

function checkoutHint(score, dbl) {
  if (!dbl || score > 170 || score < 2) return '';
  return CHECKOUTS[score] ? `Checkout: ${CHECKOUTS[score]}` : '';
}

// ── State ──────────────────────────────────────────────────────────────────

let undoStack = [];

let gs = {};   // game state – populated by startGame()

// ── Helpers ────────────────────────────────────────────────────────────────

function $(id) { return document.getElementById(id); }

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(`screen-${id}`).classList.add('active');
}

function dartLabel(n, m) {
  if (n === 0)  return 'MISS';
  if (n === 25) return m === 2 ? "BULL'S" : 'BULL';
  return (m === 2 ? 'D' : m === 3 ? 'T' : '') + n;
}

function markGlyph(v) {
  if (v <= 0) return '';
  if (v === 1) return '/';
  if (v === 2) return 'X';
  return '⊗';
}

function markClass(v) {
  if (v <= 0) return 'mark-none';
  if (v >= 3) return 'mark-closed';
  return 'mark-open';
}

// ── Setup Screen ────────────────────────────────────────────────────────────

let _count = 2;

function adjustCount(d) {
  _count = Math.max(2, Math.min(4, _count + d));
  $('count-display').textContent = _count;
  $('count-minus').disabled = _count <= 2;
  $('count-plus').disabled  = _count >= 4;
  renderNameInputs();
}

function renderNameInputs() {
  const saved = [];
  for (let i = 0; i < 4; i++) {
    const inp = $(`pname-${i}`);
    saved[i] = inp ? inp.value : `Player ${i + 1}`;
  }
  let html = '';
  for (let i = 0; i < _count; i++) {
    const val = saved[i] || `Player ${i + 1}`;
    const initial = val.trim()[0]?.toUpperCase() || (i + 1);
    html += `
      <div class="player-name-row">
        <div class="player-avatar">${initial}</div>
        <input id="pname-${i}" class="player-name-input" type="text"
               value="${val}" placeholder="Player ${i + 1}" maxlength="12"
               oninput="updateAvatar(${i})">
      </div>`;
  }
  $('player-names').innerHTML = html;
}

function updateAvatar(i) {
  const inp = $(`pname-${i}`);
  const row = inp?.closest('.player-name-row');
  if (!row) return;
  const av = row.querySelector('.player-avatar');
  if (av) av.textContent = (inp.value.trim()[0] || (i + 1)).toString().toUpperCase();
}

function setupGameTypeButtons() {
  document.querySelectorAll('.game-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.game-type-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('double-out-section').style.display = btn.dataset.type === 'cricket' ? 'none' : '';
    });
  });
}

function startGame() {
  const type = document.querySelector('.game-type-btn.selected')?.dataset.type ?? '501';
  const dbl  = type !== 'cricket' && ($('double-out-toggle')?.checked ?? true);
  const names = [];
  for (let i = 0; i < _count; i++) {
    names.push(($(`pname-${i}`)?.value.trim() || `Player ${i + 1}`).slice(0, 12));
  }
  const start = type === '301' ? 301 : type === '501' ? 501 : 0;

  gs = {
    type,
    doubleOut: dbl,
    count: _count,
    players: names.map(name => ({
      name,
      score: start,
      marks: Object.fromEntries(CRICKET_NUMS.map(n => [n, 0])),
      points: 0,
    })),
    idx: 0,
    mult: 1,
    darts: [],
    turnStartPlayers: null,
    over: false,
    winner: null,
  };

  undoStack = [];
  saveTurnStart();
  showScreen('game');
  renderGame();
}

function saveTurnStart() {
  gs.turnStartPlayers = gs.players.map(p => ({
    score: p.score,
    marks: { ...p.marks },
    points: p.points,
  }));
}

// ── Undo ───────────────────────────────────────────────────────────────────

function saveUndo() {
  undoStack.push(JSON.stringify({
    players:          gs.players,
    idx:              gs.idx,
    mult:             gs.mult,
    darts:            gs.darts,
    turnStartPlayers: gs.turnStartPlayers,
    over:             gs.over,
    winner:           gs.winner,
  }));
  if (undoStack.length > 50) undoStack.shift();
}

function undo() {
  if (!undoStack.length) return;
  const prev = JSON.parse(undoStack.pop());
  Object.assign(gs, prev);
  renderGame();
}

// ── Dart Input ─────────────────────────────────────────────────────────────

function setMult(m) {
  gs.mult = m;
  renderGame();
}

function throwDart(n) {
  if (gs.over || gs.darts.length >= 3) return;
  saveUndo();

  // Bull can't be triple
  const m = (n === 25 && gs.mult === 3) ? 2 : gs.mult;

  if (gs.type === 'cricket') {
    cricketDart(n, m);
  } else {
    x01Dart(n, m);
  }

  gs.mult = 1;
  renderGame();
}

// ── X01 Logic ──────────────────────────────────────────────────────────────

function x01Dart(n, m) {
  const p    = gs.players[gs.idx];
  const pts  = n * m;
  const rem  = p.score - pts;
  const label = dartLabel(n, m);

  const bust =
    rem < 0 ||
    rem === 1 ||
    (rem === 0 && gs.doubleOut && m !== 2);

  if (bust) {
    gs.darts.push({ label, pts, bust: true });
    p.score = gs.turnStartPlayers[gs.idx].score;
    flashBust();
    nextTurn();
    return;
  }

  p.score = rem;
  gs.darts.push({ label, pts, bust: false });

  if (rem === 0) {
    gs.over   = true;
    gs.winner = p;
    nextTurn();
    setTimeout(() => showWinScreen(), 700);
    return;
  }

  if (gs.darts.length === 3) nextTurn();
}

// ── Cricket Logic ───────────────────────────────────────────────────────────

function cricketDart(n, m) {
  const p = gs.players[gs.idx];
  const label = dartLabel(n, m);
  let scored = 0;

  if (CRICKET_NUMS.includes(n)) {
    const before = p.marks[n];
    const total  = before + m;
    p.marks[n]   = Math.min(3, total);

    if (total > 3) {
      const over = total - Math.max(3, before);
      const anyOpen = gs.players.some((pl, i) => i !== gs.idx && pl.marks[n] < 3);
      if (anyOpen) {
        scored      = n * over;
        p.points   += scored;
      }
    }
  }

  gs.darts.push({ label, scored });

  if (cricketWin(gs.idx)) {
    gs.over   = true;
    gs.winner = p;
    nextTurn();
    setTimeout(() => showWinScreen(), 700);
    return;
  }

  if (gs.darts.length === 3) nextTurn();
}

function cricketWin(i) {
  const p = gs.players[i];
  if (!CRICKET_NUMS.every(n => p.marks[n] >= 3)) return false;
  return gs.players.every((pl, j) => j === i || pl.points <= p.points);
}

// ── Turn Management ────────────────────────────────────────────────────────

function nextTurn() {
  if (!gs.over) {
    gs.idx = (gs.idx + 1) % gs.count;
    gs.darts = [];
    gs.mult  = 1;
    saveTurnStart();
  }
}

function flashBust() {
  const body = $('game-body');
  body.classList.remove('bust-flash');
  void body.offsetWidth;
  body.classList.add('bust-flash');
  body.addEventListener('animationend', () => body.classList.remove('bust-flash'), { once: true });
}

// ── Render ─────────────────────────────────────────────────────────────────

function renderGame() {
  if (gs.type === 'cricket') renderCricket();
  else                       renderX01();
}

// ── X01 Render ──────────────────────────────────────────────────────────────

function renderX01() {
  const p     = gs.players[gs.idx];
  const hint  = checkoutHint(p.score, gs.doubleOut);
  const busy  = gs.darts.length >= 3 || gs.over;

  $('game-header').innerHTML = scoreboardHTML();

  $('game-body').innerHTML = `
    <div class="x01-body">
      <div class="current-player-turn">${p.name}'s Turn</div>
      <div class="current-player-score">${p.score}</div>
      <div class="checkout-hint">${hint}</div>
    </div>
    ${dartsTrackerHTML('x01')}
  `;

  $('game-input').innerHTML = `
    ${multRowHTML()}
    <div class="number-grid">
      ${BOARD_ORDER.map(n => `
        <button class="num-btn" onclick="throwDart(${n})" ${busy ? 'disabled' : ''}>${n}</button>
      `).join('')}
    </div>
    <div class="special-btns">
      <button class="spec-btn bull-btn" onclick="throwDart(25)" ${busy ? 'disabled' : ''}>
        <span>BULL</span>
        <span class="spec-sub">${gs.mult === 2 ? '50 pts' : '25 pts'}</span>
      </button>
      <button class="spec-btn miss-btn" onclick="throwDart(0)" ${busy ? 'disabled' : ''}>MISS</button>
    </div>
    ${actionRowHTML()}
  `;
}

// ── Cricket Render ──────────────────────────────────────────────────────────

function renderCricket() {
  const p    = gs.players[gs.idx];
  const busy = gs.darts.length >= 3 || gs.over;

  $('game-header').innerHTML = scoreboardHTML();

  // Build cricket board
  const multiPlayer = gs.count > 2;

  let boardRows = CRICKET_NUMS.map(num => {
    const allClosed = gs.players.every(pl => pl.marks[num] >= 3);
    const label     = num === 25 ? 'BULL' : num;

    if (multiPlayer) {
      return `
        <div class="cricket-row ${allClosed ? 'all-closed' : ''}">
          <div class="col-target ${allClosed ? 'all-closed' : ''}">${label}</div>
          ${gs.players.map(pl => `
            <div class="col-marks">
              <span class="${markClass(pl.marks[num])}">${markGlyph(pl.marks[num])}</span>
            </div>
          `).join('')}
        </div>`;
    } else {
      return `
        <div class="cricket-row ${allClosed ? 'all-closed' : ''}">
          <div class="col-marks">
            <span class="${markClass(gs.players[0].marks[num])}">${markGlyph(gs.players[0].marks[num])}</span>
          </div>
          <div class="col-target ${allClosed ? 'all-closed' : ''}">${label}</div>
          <div class="col-marks">
            <span class="${markClass(gs.players[1].marks[num])}">${markGlyph(gs.players[1].marks[num])}</span>
          </div>
        </div>`;
    }
  }).join('');

  const headerCols = multiPlayer
    ? `<div class="col-target"></div>${gs.players.map(pl => `<div class="col-marks" style="font-size:11px;color:var(--muted)">${pl.name}</div>`).join('')}`
    : `<div class="col-marks" style="font-size:11px;color:var(--muted)">${gs.players[0].name}</div>
       <div class="col-target"></div>
       <div class="col-marks" style="font-size:11px;color:var(--muted)">${gs.players[1].name}</div>`;

  const pointsCols = multiPlayer
    ? `<div class="col-pts-label">Pts</div>${gs.players.map(pl => `<div class="col-points">${pl.points}</div>`).join('')}`
    : `<div class="col-points">${gs.players[0].points}</div>
       <div class="col-pts-label">PTS</div>
       <div class="col-points">${gs.players[1].points}</div>`;

  $('game-body').innerHTML = `
    <div class="cricket-board">
      <div class="cricket-header">${headerCols}</div>
      ${boardRows}
      <div class="cricket-points">${pointsCols}</div>
    </div>
    ${dartsTrackerHTML('cricket')}
  `;

  // Cricket input buttons
  const cricketBtns = CRICKET_NUMS.map(n => {
    const playerClosed = p.marks[n] >= 3;
    const allClosed    = gs.players.every(pl => pl.marks[n] >= 3);
    const cls = allClosed ? 'cric-num-btn all-closed' : playerClosed ? 'cric-num-btn player-closed' : 'cric-num-btn';
    const label = n === 25 ? 'BULL' : n;
    return `
      <button class="${cls}" onclick="throwDart(${n})" ${busy ? 'disabled' : ''}>
        <span>${label}</span>
        <span class="cric-mark-indicator">${markGlyph(p.marks[n])}</span>
      </button>`;
  }).join('');

  $('game-input').innerHTML = `
    ${multRowHTML()}
    <div class="cricket-input-grid">
      ${cricketBtns}
      <button class="cric-num-btn cric-miss-btn" onclick="throwDart(0)" ${busy ? 'disabled' : ''}>MISS</button>
    </div>
    ${actionRowHTML()}
  `;
}

// ── Shared HTML builders ────────────────────────────────────────────────────

function scoreboardHTML() {
  return `
    <div class="scoreboard">
      ${gs.players.map((p, i) => `
        <div class="score-card ${i === gs.idx ? 'active' : ''}">
          <div class="score-card-name">${p.name}</div>
          <div class="score-card-score">
            ${gs.type === 'cricket' ? p.points : p.score}
          </div>
          ${i === gs.idx ? '<div class="active-arrow"></div>' : ''}
        </div>
      `).join('')}
    </div>`;
}

function dartsTrackerHTML(mode) {
  const slots = [0, 1, 2].map(i => {
    const d = gs.darts[i];
    if (!d) return `<div class="dart-slot"></div>`;
    const bust    = d.bust;
    const scored  = d.scored > 0;
    const cls     = bust ? 'dart-slot bust' : scored ? 'dart-slot points-scored' : 'dart-slot hit';
    const tag     = bust
      ? `<span class="bust-tag">BUST</span>`
      : scored
        ? `<span class="pts-tag">+${d.scored}</span>`
        : '';
    return `<div class="${cls}"><span>${d.label}</span>${tag}</div>`;
  }).join('');
  return `<div class="darts-tracker">${slots}</div>`;
}

function multRowHTML() {
  const m = gs.mult;
  return `
    <div class="multiplier-row">
      <button class="mult-btn ${m === 1 ? 'selected' : ''}" onclick="setMult(1)">Single</button>
      <button class="mult-btn double ${m === 2 ? 'selected' : ''}" onclick="setMult(2)">Double</button>
      <button class="mult-btn triple ${m === 3 ? 'selected' : ''}" onclick="setMult(3)">Triple</button>
    </div>`;
}

function actionRowHTML() {
  return `
    <div class="action-row">
      <button class="action-btn undo-btn" onclick="undo()" ${!undoStack.length ? 'disabled' : ''}>↩ Undo</button>
      <button class="action-btn home-btn" onclick="confirmHome()">⌂ Home</button>
    </div>`;
}

// ── Win Screen ──────────────────────────────────────────────────────────────

function showWinScreen() {
  const w = gs.winner;

  const scoreRows = gs.players.map(p => {
    const val = gs.type === 'cricket'
      ? `${p.points} pts`
      : `${p.score} left`;
    return `
      <div class="win-score-row ${p === w ? 'winner' : ''}">
        <span class="win-score-name">${p === w ? '🏆 ' : ''}${p.name}</span>
        <span class="win-score-val">${val}</span>
      </div>`;
  }).join('');

  $('win-content').innerHTML = `
    <div class="win-trophy">🏆</div>
    <div class="win-name">${w.name}</div>
    <div class="win-label">wins!</div>
    <div class="win-game-type">${gs.type.toUpperCase()}</div>
    <div class="win-scores">${scoreRows}</div>
    <div class="win-actions">
      <button class="win-btn win-btn-primary" onclick="rematch()">Play Again</button>
      <button class="win-btn win-btn-secondary" onclick="goHome()">Home</button>
    </div>
  `;

  showScreen('win');
}

function rematch() {
  const start = gs.type === '301' ? 301 : gs.type === '501' ? 501 : 0;
  gs.players.forEach(p => {
    p.score  = start;
    p.marks  = Object.fromEntries(CRICKET_NUMS.map(n => [n, 0]));
    p.points = 0;
  });
  gs.idx    = 0;
  gs.mult   = 1;
  gs.darts  = [];
  gs.over   = false;
  gs.winner = null;
  undoStack = [];
  saveTurnStart();
  showScreen('game');
  renderGame();
}

function goHome() {
  showScreen('setup');
}

function confirmHome() {
  if (gs.over || !gs.darts.length && gs.idx === 0) {
    goHome();
    return;
  }
  if (confirm('End the current game and return home?')) goHome();
}

// ── Init ───────────────────────────────────────────────────────────────────

(function init() {
  setupGameTypeButtons();
  renderNameInputs();
})();
