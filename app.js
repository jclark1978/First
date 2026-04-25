'use strict';

// ── Service worker ──────────────────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ── Preset games ────────────────────────────────────────────────────────────
const PRESETS = [
  { id: 'cribbage',  name: 'Cribbage',  icon: '♣',  desc: '2–4 players',  winCondition: 'target', target: 121, scoreMode: 'delta', quickScores: [1,2,3,4,5,6,8,10,12,15] },
  { id: 'hearts',    name: 'Hearts',    icon: '♥',  desc: '4 players',    winCondition: 'lowest', target: 100, scoreMode: 'delta', quickScores: [1,2,3,4,5,13,26] },
  { id: 'spades',    name: 'Spades',    icon: '♠',  desc: '2–4 players',  winCondition: 'target', target: 500, scoreMode: 'delta', quickScores: [10,20,30,40,50,100] },
  { id: 'rummy',     name: 'Rummy',     icon: '🃏', desc: '2–6 players',  winCondition: 'lowest', target: 500, scoreMode: 'delta', quickScores: [5,10,15,20,25,50] },
  { id: 'yahtzee',   name: 'Yahtzee',   icon: '🎲', desc: '2–6 players',  winCondition: 'highest', target: null, scoreMode: 'delta', quickScores: [5,10,15,20,25,30,35,40,50] },
  { id: 'poker',     name: 'Poker',     icon: '💰', desc: '2–9 players',  winCondition: 'highest', target: null, scoreMode: 'delta', quickScores: [5,10,20,25,50,100] },
  { id: 'scrabble',  name: 'Scrabble',  icon: '🔠', desc: '2–4 players',  winCondition: 'highest', target: null, scoreMode: 'delta', quickScores: [1,2,3,5,8,10,15,20] },
  { id: 'golf',      name: 'Golf',      icon: '⛳', desc: '2–8 players',  winCondition: 'lowest',  target: null, scoreMode: 'delta', quickScores: [1,2,3,4,5,6] },
];

const PLAYER_COLORS = ['#e94560','#f5a623','#4caf50','#2196f3','#9c27b0','#ff5722','#00bcd4','#8bc34a'];

// ── State ────────────────────────────────────────────────────────────────────
let state = {
  session: null,      // active game session
  selectedPlayer: -1, // index of player being scored
  scoreMode: 'delta', // 'delta' | 'absolute'
};

// ── Storage helpers ──────────────────────────────────────────────────────────
const store = {
  getSessions: () => JSON.parse(localStorage.getItem('sk_sessions') || '[]'),
  saveSession: (s) => {
    const all = store.getSessions().filter(x => x.id !== s.id);
    all.unshift(s);
    localStorage.setItem('sk_sessions', JSON.stringify(all.slice(0, 50)));
  },
};

// ── Router ───────────────────────────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}

// ── Home screen ──────────────────────────────────────────────────────────────
function renderHome() {
  renderGameGrid();
  renderRecent();
  showScreen('home');
}

function renderGameGrid() {
  const grid = document.getElementById('game-grid');
  grid.innerHTML = '';
  PRESETS.forEach(p => {
    const tile = document.createElement('div');
    tile.className = 'game-tile';
    tile.innerHTML = `<span class="tile-icon">${p.icon}</span><span class="tile-name">${p.name}</span><span class="tile-desc">${p.desc}</span>`;
    tile.addEventListener('click', () => openSetup(p));
    grid.appendChild(tile);
  });
}

function renderRecent() {
  const list = document.getElementById('recent-list');
  const sessions = store.getSessions();
  if (!sessions.length) {
    list.innerHTML = '<p class="empty-state">No recent games yet.</p>';
    return;
  }
  list.innerHTML = '';
  sessions.slice(0, 5).forEach(s => {
    const card = document.createElement('div');
    card.className = 'recent-card';
    const leaders = [...s.players].sort((a,b) => {
      if (s.winCondition === 'lowest') return a.score - b.score;
      return b.score - a.score;
    });
    const date = new Date(s.startedAt).toLocaleDateString();
    card.innerHTML = `
      <div class="recent-card-info">
        <span class="recent-card-name">${s.gameName}</span>
        <span class="recent-card-meta">${date} · ${s.players.length} players</span>
      </div>
      <span class="recent-card-score">${leaders[0]?.name || ''}: ${leaders[0]?.score ?? ''}</span>`;
    card.addEventListener('click', () => resumeSession(s));
    list.appendChild(card);
  });
}

// ── Setup screen ─────────────────────────────────────────────────────────────
let setupPreset = null;

function openSetup(preset) {
  setupPreset = preset;
  document.getElementById('setup-title').textContent = preset.name || 'New Game';
  document.getElementById('setup-game-name').value = preset.name || '';
  document.getElementById('setup-win-condition').value = preset.winCondition || 'highest';
  document.getElementById('setup-target').value = preset.target || 121;
  document.getElementById('setup-rounds').value = preset.rounds || 10;

  state.scoreMode = preset.scoreMode || 'delta';
  document.querySelectorAll('.toggle-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === state.scoreMode);
  });

  updateWinConditionUI();

  // Default players
  const defaults = preset.id === 'cribbage' ? ['Player 1', 'Player 2']
                 : preset.id === 'hearts'   ? ['Player 1', 'Player 2', 'Player 3', 'Player 4']
                 : ['Player 1', 'Player 2'];
  renderPlayerList(defaults);
  showScreen('setup');
}

function updateWinConditionUI() {
  const val = document.getElementById('setup-win-condition').value;
  document.getElementById('setup-target-row').classList.toggle('hidden', val !== 'target');
  document.getElementById('setup-rounds-row').classList.toggle('hidden', val !== 'rounds');
}

function renderPlayerList(names) {
  const list = document.getElementById('player-list');
  list.innerHTML = '';
  names.forEach((n, i) => addPlayerRow(n, i));
}

function addPlayerRow(name = '', index) {
  const list = document.getElementById('player-list');
  const i = index ?? list.children.length;
  const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
  const row = document.createElement('div');
  row.className = 'player-setup-row';
  row.dataset.index = i;
  row.innerHTML = `
    <span class="player-color-dot" style="background:${color}"></span>
    <input class="player-setup-input" type="text" value="${name}" placeholder="Player ${i + 1}" maxlength="24" />
    <button class="player-remove" title="Remove">✕</button>`;
  row.querySelector('.player-remove').addEventListener('click', () => {
    row.remove();
    renumberPlayers();
  });
  list.appendChild(row);
}

function renumberPlayers() {
  const rows = document.querySelectorAll('.player-setup-row');
  rows.forEach((row, i) => {
    row.dataset.index = i;
    row.querySelector('.player-color-dot').style.background = PLAYER_COLORS[i % PLAYER_COLORS.length];
    const inp = row.querySelector('.player-setup-input');
    if (!inp.value) inp.placeholder = `Player ${i + 1}`;
  });
}

function collectPlayers() {
  const rows = document.querySelectorAll('.player-setup-row');
  return Array.from(rows).map((row, i) => {
    const name = row.querySelector('.player-setup-input').value.trim() || `Player ${i + 1}`;
    return { name, score: 0, color: PLAYER_COLORS[i % PLAYER_COLORS.length] };
  });
}

function startGame() {
  const players = collectPlayers();
  if (!players.length) return;

  const winCondition = document.getElementById('setup-win-condition').value;
  const session = {
    id: Date.now().toString(),
    gameName: document.getElementById('setup-game-name').value.trim() || 'Game',
    icon: setupPreset?.icon || '🎮',
    winCondition,
    target: parseInt(document.getElementById('setup-target').value) || 121,
    totalRounds: parseInt(document.getElementById('setup-rounds').value) || 10,
    currentRound: 1,
    scoreMode: state.scoreMode,
    quickScores: setupPreset?.quickScores || [1, 2, 5, 10, 25, 50],
    players,
    history: [],
    startedAt: Date.now(),
    ended: false,
  };

  state.session = session;
  state.selectedPlayer = -1;
  store.saveSession(session);
  renderScoring();
}

// ── Scoring screen ────────────────────────────────────────────────────────────
function resumeSession(s) {
  state.session = s;
  state.selectedPlayer = -1;
  state.scoreMode = s.scoreMode;
  if (s.ended) { renderResults(); return; }
  renderScoring();
}

function renderScoring() {
  const s = state.session;
  document.getElementById('scoring-title').textContent = `${s.icon} ${s.gameName}`;
  updateRoundBadge();
  renderScoreboard();
  renderEntryPanel();
  renderHistory();
  showScreen('scoring');
}

function updateRoundBadge() {
  const s = state.session;
  const badge = document.getElementById('scoring-round');
  if (s.winCondition === 'rounds') {
    badge.textContent = `Round ${s.currentRound} / ${s.totalRounds}`;
    badge.style.display = '';
  } else if (s.winCondition === 'target') {
    badge.textContent = `First to ${s.target}`;
    badge.style.display = '';
  } else {
    badge.style.display = 'none';
  }
}

function renderScoreboard() {
  const s = state.session;
  const board = document.getElementById('scoreboard');
  board.innerHTML = '';

  const sorted = [...s.players].map((p, i) => ({ ...p, origIndex: i }))
    .sort((a, b) => s.winCondition === 'lowest' ? a.score - b.score : b.score - a.score);

  s.players.forEach((p, i) => {
    const rank = sorted.findIndex(x => x.origIndex === i) + 1;
    const rankStr = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    const card = document.createElement('div');
    card.className = 'player-card' + (i === state.selectedPlayer ? ' selected' : '');
    card.dataset.index = i;
    card.innerHTML = `
      <div class="player-card-delta" id="delta-${i}"></div>
      <div class="player-card-name" style="color:${p.color}">${p.name}</div>
      <div class="player-card-score">${p.score}</div>
      <div class="player-card-rank">${rankStr}</div>`;
    card.addEventListener('click', () => selectPlayer(i));
    board.appendChild(card);
  });
}

function selectPlayer(index) {
  state.selectedPlayer = index;
  renderScoreboard();
  const p = state.session.players[index];
  document.getElementById('entry-player-name').textContent = p.name;
  document.getElementById('entry-value').value = 1;
  renderEntryPanel();
}

function renderEntryPanel() {
  const panel = document.getElementById('score-entry-panel');
  const qc = document.getElementById('quick-scores');
  const s = state.session;

  if (state.selectedPlayer < 0) {
    panel.style.opacity = '.4';
    panel.style.pointerEvents = 'none';
    document.getElementById('entry-player-name').textContent = 'Tap a player card';
  } else {
    panel.style.opacity = '1';
    panel.style.pointerEvents = '';
  }

  qc.innerHTML = '';
  s.quickScores.forEach(v => {
    const chip = document.createElement('button');
    chip.className = 'quick-chip';
    chip.textContent = `+${v}`;
    chip.addEventListener('click', () => {
      document.getElementById('entry-value').value = v;
    });
    qc.appendChild(chip);
  });
}

function applyScore() {
  const s = state.session;
  const i = state.selectedPlayer;
  if (i < 0) return;

  const raw = parseInt(document.getElementById('entry-value').value) || 0;
  const p = s.players[i];
  const oldScore = p.score;

  if (state.scoreMode === 'absolute') {
    p.score = raw;
  } else {
    p.score += raw;
  }

  const delta = p.score - oldScore;

  s.history.unshift({
    round: s.currentRound,
    player: p.name,
    delta,
    newScore: p.score,
    ts: Date.now(),
  });

  store.saveSession(s);
  showDeltaFlash(i, delta);
  renderScoreboard();
  renderHistory();
  document.getElementById('entry-value').value = 1;

  checkWinCondition();
}

function showDeltaFlash(playerIndex, delta) {
  const el = document.getElementById(`delta-${playerIndex}`);
  if (!el) return;
  el.className = 'player-card-delta show ' + (delta >= 0 ? 'pos' : 'neg');
  el.textContent = (delta >= 0 ? '+' : '') + delta;
  setTimeout(() => el.classList.remove('show'), 1800);
}

function renderHistory() {
  const list = document.getElementById('history-list');
  list.innerHTML = '';
  (state.session.history || []).slice(0, 20).forEach(h => {
    const li = document.createElement('li');
    li.className = 'history-item';
    const sign = h.delta >= 0 ? '+' : '';
    li.innerHTML = `
      <span class="history-item-label">R${h.round} · ${h.player}</span>
      <span class="history-item-val ${h.delta >= 0 ? 'pos' : 'neg'}">${sign}${h.delta} → ${h.newScore}</span>`;
    list.appendChild(li);
  });
}

function checkWinCondition() {
  const s = state.session;
  if (s.winCondition === 'target') {
    const winner = s.players.find(p => p.score >= s.target);
    if (winner) endGame();
  } else if (s.winCondition === 'rounds') {
    // advance round after all players have been scored this round
    // simple heuristic: after each score entry, if round advances
    // (user manually ends via the ✓ button for rounds mode)
  }
}

function advanceRound() {
  const s = state.session;
  if (s.winCondition === 'rounds' && s.currentRound < s.totalRounds) {
    s.currentRound++;
    store.saveSession(s);
    updateRoundBadge();
  } else if (s.winCondition === 'rounds') {
    endGame();
  }
}

function endGame() {
  const s = state.session;
  s.ended = true;
  store.saveSession(s);
  renderResults();
}

// ── Results screen ────────────────────────────────────────────────────────────
function renderResults() {
  const s = state.session;
  const sorted = [...s.players].sort((a, b) =>
    s.winCondition === 'lowest' ? a.score - b.score : b.score - a.score
  );

  const winner = sorted[0];
  document.getElementById('winner-banner').innerHTML = `
    <div class="trophy">🏆</div>
    <h3>${winner.name} wins!</h3>
    <div class="winner-score">${s.gameName} · Final score: ${winner.score}</div>`;

  const standings = document.getElementById('final-standings');
  standings.innerHTML = '';
  sorted.forEach((p, i) => {
    const medals = ['🥇','🥈','🥉'];
    const li = document.createElement('li');
    li.className = 'standing-item';
    li.innerHTML = `
      <span class="standing-rank">${medals[i] || `#${i+1}`}</span>
      <span class="standing-name" style="color:${p.color}">${p.name}</span>
      <span class="standing-score">${p.score}</span>`;
    standings.appendChild(li);
  });

  showScreen('results');
}

// ── Event listeners ──────────────────────────────────────────────────────────
document.getElementById('btn-custom-game').addEventListener('click', () => {
  document.getElementById('dialog-custom').classList.remove('hidden');
});
document.getElementById('custom-cancel').addEventListener('click', () => {
  document.getElementById('dialog-custom').classList.add('hidden');
});
document.getElementById('custom-ok').addEventListener('click', () => {
  const name = document.getElementById('custom-name').value.trim() || 'Custom';
  document.getElementById('dialog-custom').classList.add('hidden');
  document.getElementById('custom-name').value = '';
  openSetup({ id: 'custom', name, icon: '🎮', winCondition: 'highest', target: null, scoreMode: 'delta', quickScores: [1,2,5,10,25,50] });
});

document.getElementById('setup-back').addEventListener('click', renderHome);
document.getElementById('setup-win-condition').addEventListener('change', updateWinConditionUI);
document.getElementById('btn-add-player').addEventListener('click', () => addPlayerRow());
document.getElementById('btn-start-game').addEventListener('click', startGame);

document.querySelectorAll('.toggle-btn').forEach(b => {
  b.addEventListener('click', () => {
    state.scoreMode = b.dataset.mode;
    document.querySelectorAll('.toggle-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
  });
});

document.getElementById('btn-decrement').addEventListener('click', () => {
  const inp = document.getElementById('entry-value');
  inp.value = Math.max(0, (parseInt(inp.value) || 0) - 1);
});
document.getElementById('btn-increment').addEventListener('click', () => {
  const inp = document.getElementById('entry-value');
  inp.value = (parseInt(inp.value) || 0) + 1;
});

document.getElementById('btn-apply-score').addEventListener('click', applyScore);

document.getElementById('btn-entry-close').addEventListener('click', () => {
  state.selectedPlayer = -1;
  renderScoreboard();
  renderEntryPanel();
});

document.getElementById('btn-end-game').addEventListener('click', () => {
  const s = state.session;
  if (s.winCondition === 'rounds' && !s.ended) {
    if (s.currentRound < s.totalRounds) {
      if (confirm(`Advance to round ${s.currentRound + 1}?`)) advanceRound();
    } else {
      endGame();
    }
  } else {
    if (confirm('End this game?')) endGame();
  }
});

document.getElementById('scoring-back').addEventListener('click', () => {
  store.saveSession(state.session);
  renderHome();
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  const s = state.session;
  openSetup({ id: s.id, name: s.gameName, icon: s.icon, winCondition: s.winCondition, target: s.target, rounds: s.totalRounds, scoreMode: s.scoreMode, quickScores: s.quickScores });
});
document.getElementById('btn-home').addEventListener('click', renderHome);

// ── Boot ─────────────────────────────────────────────────────────────────────
renderHome();
