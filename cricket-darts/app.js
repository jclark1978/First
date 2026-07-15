(function () {
  'use strict';

  var NUMBERS = [20, 19, 18, 17, 16, 15, 'B'];
  var VALUES = { 20: 20, 19: 19, 18: 18, 17: 17, 16: 16, 15: 15, B: 25 };
  var LABELS = { 20: '20', 19: '19', 18: '18', 17: '17', 16: '16', 15: '15', B: 'Bull' };
  var COLORS = ['#e94560', '#4ade80', '#6fb8ff', '#f5c542', '#c77dff', '#ff9f5a'];
  var STORAGE_KEY = 'cricket-darts-state-v1';

  var state = null;

  var el = {
    setupScreen: document.getElementById('screen-setup'),
    gameScreen: document.getElementById('screen-game'),
    playerList: document.getElementById('player-list'),
    btnAddPlayer: document.getElementById('btn-add-player'),
    btnStart: document.getElementById('btn-start'),
    board: document.getElementById('board'),
    currentPlayerName: document.getElementById('current-player-name'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnUndo: document.getElementById('btn-undo'),
    btnNextPlayer: document.getElementById('btn-next-player'),
    winnerOverlay: document.getElementById('winner-overlay'),
    winnerName: document.getElementById('winner-name'),
    finalStandings: document.getElementById('final-standings'),
    btnPlayAgain: document.getElementById('btn-play-again')
  };

  function freshMarks() {
    var m = {};
    NUMBERS.forEach(function (n) { m[n] = 0; });
    return m;
  }

  function newSetupState() {
    return {
      phase: 'setup',
      setupNames: ['Player 1', 'Player 2']
    };
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* storage unavailable, ignore */ }
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore corrupt state */ }
    return null;
  }

  // ---------- setup screen ----------

  function renderSetup() {
    el.playerList.innerHTML = '';
    state.setupNames.forEach(function (name, i) {
      var row = document.createElement('div');
      row.className = 'player-row';

      var swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.background = COLORS[i % COLORS.length];
      row.appendChild(swatch);

      var input = document.createElement('input');
      input.type = 'text';
      input.value = name;
      input.placeholder = 'Player ' + (i + 1);
      input.maxLength = 16;
      input.addEventListener('input', function () {
        state.setupNames[i] = input.value;
      });
      row.appendChild(input);

      if (state.setupNames.length > 1) {
        var btnRemove = document.createElement('button');
        btnRemove.className = 'btn-remove';
        btnRemove.textContent = '✕';
        btnRemove.addEventListener('click', function () {
          state.setupNames.splice(i, 1);
          renderSetup();
        });
        row.appendChild(btnRemove);
      }

      el.playerList.appendChild(row);
    });

    el.btnAddPlayer.disabled = state.setupNames.length >= 8;
    el.btnAddPlayer.style.opacity = el.btnAddPlayer.disabled ? '0.4' : '1';
  }

  el.btnAddPlayer.addEventListener('click', function () {
    if (state.setupNames.length >= 8) return;
    state.setupNames.push('Player ' + (state.setupNames.length + 1));
    renderSetup();
  });

  el.btnStart.addEventListener('click', function () {
    var players = state.setupNames.map(function (name, i) {
      var trimmed = (name || '').trim();
      return {
        name: trimmed || 'Player ' + (i + 1),
        color: COLORS[i % COLORS.length],
        marks: freshMarks(),
        score: 0
      };
    });

    state = {
      phase: 'game',
      players: players,
      current: 0,
      history: [],
      winner: null
    };
    save();
    showGame();
  });

  // ---------- game screen ----------

  function cellStatus(playerMarks, num) {
    var m = playerMarks[num];
    if (m >= 3) return 'closed';
    return 'open';
  }

  function marksGlyph(m) {
    if (m <= 0) return '';
    if (m === 1) return '╱';
    if (m === 2) return '╳';
    return '⊗';
  }

  function isDeadForAll(num) {
    return state.players.every(function (p) { return p.marks[num] >= 3; });
  }

  function renderGame() {
    var players = state.players;
    var current = players[state.current];
    el.currentPlayerName.textContent = current.name;
    el.currentPlayerName.style.color = current.color;
    el.btnUndo.style.visibility = state.history.length ? 'visible' : 'hidden';

    el.board.innerHTML = '';

    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    var cornerTh = document.createElement('th');
    cornerTh.className = 'num-col-head';
    headRow.appendChild(cornerTh);

    players.forEach(function (p, i) {
      var th = document.createElement('th');
      var wrap = document.createElement('div');
      wrap.className = 'player-head' + (i === state.current ? ' active' : '');
      var nameEl = document.createElement('div');
      nameEl.className = 'p-name';
      nameEl.textContent = p.name;
      nameEl.style.color = p.color;
      var scoreEl = document.createElement('div');
      scoreEl.className = 'p-score';
      scoreEl.textContent = p.score;
      wrap.appendChild(nameEl);
      wrap.appendChild(scoreEl);
      th.appendChild(wrap);
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    el.board.appendChild(thead);

    var tbody = document.createElement('tbody');
    NUMBERS.forEach(function (num) {
      var tr = document.createElement('tr');
      var numTd = document.createElement('td');
      numTd.className = 'num-cell';
      numTd.textContent = LABELS[num];
      tr.appendChild(numTd);

      var deadForAll = isDeadForAll(num);

      players.forEach(function (p, i) {
        var td = document.createElement('td');
        var m = p.marks[num];
        var classes = ['mark-cell'];
        if (m > 0) classes.push('has-marks');
        if (m >= 3) classes.push('closed');
        if (deadForAll) classes.push('dead');
        else if (m >= 3) classes.push('scoring');

        var isCurrent = i === state.current;
        var interactive = isCurrent && state.winner === null && !(deadForAll && m >= 3);
        if (interactive) classes.push('tappable');

        td.className = classes.join(' ');
        td.innerHTML = '<span class="marks">' + marksGlyph(m) + '</span>';

        if (interactive) {
          td.addEventListener('click', function (ev) { onCellTap(num, td, ev); });
        }

        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });
    el.board.appendChild(tbody);
  }

  function onCellTap(num, cellEl, ev) {
    var result = hit(num);
    if (!result) return;

    cellEl.classList.remove('tapped');
    // eslint-disable-next-line no-unused-expressions
    void cellEl.offsetWidth;
    cellEl.classList.add('tapped');

    if (result.scored) {
      var floater = document.createElement('div');
      floater.className = 'floater';
      floater.textContent = '+' + result.scored;
      var rect = cellEl.getBoundingClientRect();
      floater.style.left = (rect.left + rect.width / 2 - 10) + 'px';
      floater.style.top = (rect.top - 4) + 'px';
      document.body.appendChild(floater);
      setTimeout(function () { floater.remove(); }, 700);
    }

    renderGame();

    if (state.winner !== null) {
      setTimeout(showWinner, 350);
    }
  }

  function hit(num) {
    if (state.winner !== null) return null;
    var p = state.players[state.current];
    var prevMarks = p.marks[num];
    var prevScore = p.score;
    var scored = 0;

    if (prevMarks < 3) {
      p.marks[num] = prevMarks + 1;
    } else {
      if (isDeadForAll(num)) return null;
      scored = VALUES[num];
      p.score += scored;
    }

    state.history.push({
      playerIdx: state.current,
      num: num,
      prevMarks: prevMarks,
      prevScore: prevScore
    });

    checkWinner();
    save();
    return { scored: scored };
  }

  function checkWinner() {
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var closedAll = NUMBERS.every(function (n) { return p.marks[n] >= 3; });
      if (!closedAll) continue;
      var topScore = state.players.every(function (other) { return p.score >= other.score; });
      if (topScore) {
        state.winner = i;
        save();
        return;
      }
    }
  }

  function undo() {
    var last = state.history.pop();
    if (!last) return;
    var p = state.players[last.playerIdx];
    p.marks[last.num] = last.prevMarks;
    p.score = last.prevScore;
    state.current = last.playerIdx;
    state.winner = null;
    save();
    renderGame();
  }

  el.btnUndo.addEventListener('click', undo);

  el.btnNextPlayer.addEventListener('click', function () {
    if (state.winner !== null) return;
    state.current = (state.current + 1) % state.players.length;
    save();
    renderGame();
  });

  el.btnNewGame.addEventListener('click', function () {
    if (!confirm('Start a new game? Current progress will be lost.')) return;
    resetToSetup();
  });

  function showWinner() {
    var winner = state.players[state.winner];
    el.winnerName.textContent = winner.name + ' wins! 🎯';
    el.winnerName.style.color = winner.color;

    var ranked = state.players.slice().sort(function (a, b) { return b.score - a.score; });
    el.finalStandings.innerHTML = '';
    ranked.forEach(function (p, i) {
      var li = document.createElement('li');
      li.innerHTML = '<span><span class="rank">' + (i + 1) + '.</span>' + escapeHtml(p.name) + '</span><span>' + p.score + '</span>';
      el.finalStandings.appendChild(li);
    });

    el.winnerOverlay.classList.remove('hidden');
  }

  function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  el.btnPlayAgain.addEventListener('click', function () {
    el.winnerOverlay.classList.add('hidden');
    resetToSetup();
  });

  function resetToSetup() {
    var priorNames = state && state.players ? state.players.map(function (p) { return p.name; }) : ['Player 1', 'Player 2'];
    state = newSetupState();
    state.setupNames = priorNames;
    save();
    showSetup();
  }

  function showSetup() {
    el.setupScreen.classList.add('active');
    el.gameScreen.classList.remove('active');
    renderSetup();
  }

  function showGame() {
    el.setupScreen.classList.remove('active');
    el.gameScreen.classList.add('active');
    el.winnerOverlay.classList.add('hidden');
    renderGame();
    if (state.winner !== null) showWinner();
  }

  // ---------- boot ----------

  var loaded = load();
  if (loaded && loaded.phase === 'game' && loaded.players && loaded.players.length) {
    state = loaded;
    showGame();
  } else if (loaded && loaded.phase === 'setup' && loaded.setupNames) {
    state = loaded;
    showSetup();
  } else {
    state = newSetupState();
    showSetup();
  }
})();
