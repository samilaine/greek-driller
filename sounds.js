/* Tiarks (1833) Preliminary Remarks — Vowel Contraction Driller UI
 * Zero-build global namespace: window.GreekDriller
 */
(function (root) {
  'use strict';

  const GD = root.GreekDriller;
  const grader = GD.grader;

  const STORAGE_STATS_KEY = 'greekDriller.sounds.v1.stats';
  const STORAGE_PREFS_KEY = 'greekDriller.sounds.v1.prefs';

  const defaultStats = {
    totalAttempts: 0,
    totalCorrect: 0,
    streak: 0,
    byCategory: {},
    byItem: {}
  };

  const defaultPrefs = {
    categories: ['all'],
    gradingMode: 'strict'
  };

  let stats = loadJSON(STORAGE_STATS_KEY, defaultStats);
  let prefs = Object.assign({}, defaultPrefs, loadJSON(STORAGE_PREFS_KEY, {}));
  if (!Array.isArray(prefs.categories) || prefs.categories.length === 0) {
    prefs.categories = ['all'];
  }

  let currentItem = null;
  let answered = false;
  let lastItemId = '';

  const dom = {
    statAccuracy: document.getElementById('stat-accuracy'),
    statStreak: document.getElementById('stat-streak'),
    statPool: document.getElementById('stat-pool'),

    filterCategory: document.getElementById('filter-category'),
    btnGradingMode: document.getElementById('btn-grading-mode'),

    promptCategory: document.getElementById('prompt-category'),
    promptExpression: document.getElementById('prompt-expression'),

    drillForm: document.getElementById('drill-form'),
    answerInput: document.getElementById('answer-input'),
    betaPreviewText: document.getElementById('beta-preview-text'),
    btnSubmit: document.getElementById('btn-submit'),
    btnHint: document.getElementById('btn-hint'),
    btnReveal: document.getElementById('btn-reveal'),
    btnSkip: document.getElementById('btn-skip'),
    btnNext: document.getElementById('btn-next'),
    btnToggleBetaChart: document.getElementById('btn-toggle-beta-chart'),
    betaChart: document.getElementById('beta-chart'),

    hintBox: document.getElementById('hint-box'),
    feedbackPanel: document.getElementById('feedback-panel'),
    feedbackStatus: document.getElementById('feedback-status'),
    feedbackModeNote: document.getElementById('feedback-mode-note'),
    feedbackAnswer: document.getElementById('feedback-answer'),
    feedbackRulesList: document.getElementById('feedback-rules-list'),

    masteryGrid: document.getElementById('mastery-grid'),
    btnResetStats: document.getElementById('btn-reset-stats')
  };

  function loadJSON(key, fallback) {
    try {
      const raw = root.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(fallback));
    } catch (_err) {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function saveJSON(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getFilteredItems() {
    if (prefs.categories.indexOf('all') !== -1) {
      return GD.SOUND_ITEMS.slice();
    }
    return GD.SOUND_ITEMS.filter(function (item) {
      return prefs.categories.indexOf(item.category) !== -1;
    });
  }

  function pickNextItem() {
    const pool = getFilteredItems();
    if (pool.length === 0) return null;
    const candidates = pool.length > 1
      ? pool.filter(function (item) { return item.id !== lastItemId; })
      : pool;

    const weights = candidates.map(function (item) {
      const rec = stats.byItem[item.id];
      if (!rec || rec.attempts === 0) return 1.8;
      const acc = rec.correct / rec.attempts;
      return 0.6 + (1 - acc) * 2.2;
    });
    const total = weights.reduce(function (a, b) { return a + b; }, 0);
    let r = Math.random() * total;
    let chosen = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosen = candidates[i];
        break;
      }
    }
    lastItemId = chosen.id;
    return chosen;
  }

  function toggleCategory(value) {
    if (value === 'all') return ['all'];
    const next = prefs.categories.filter(function (v) { return v !== 'all'; });
    const idx = next.indexOf(value);
    if (idx !== -1) {
      next.splice(idx, 1);
    } else {
      next.push(value);
    }
    return next.length > 0 ? next : ['all'];
  }

  function categoryLabel(catId) {
    const found = GD.SOUND_CATEGORIES.find(function (c) { return c.id === catId; });
    return found ? found.label : catId;
  }

  function syncFilterUI() {
    Array.from(dom.filterCategory.querySelectorAll('.chip')).forEach(function (btn) {
      btn.classList.toggle('is-active', prefs.categories.indexOf(btn.dataset.category) !== -1);
    });
    const isStrict = prefs.gradingMode === 'strict';
    dom.btnGradingMode.setAttribute('aria-pressed', String(isStrict));
    dom.btnGradingMode.textContent = isStrict ? 'Strict Polytonic' : 'Base Greek (No Accents)';
    dom.statPool.textContent = String(getFilteredItems().length);
  }

  function renderStats() {
    const pct = stats.totalAttempts > 0
      ? Math.round((stats.totalCorrect / stats.totalAttempts) * 100) + '%'
      : '—';
    dom.statAccuracy.textContent = pct;
    dom.statStreak.textContent = String(stats.streak);

    dom.masteryGrid.innerHTML = '';
    GD.SOUND_CATEGORIES.forEach(function (cat) {
      const rec = stats.byCategory[cat.id] || { attempts: 0, correct: 0 };
      const acc = rec.attempts > 0 ? Math.round((rec.correct / rec.attempts) * 100) : 0;
      const card = document.createElement('div');
      card.className = 'mastery-card';
      card.innerHTML =
        '<div class="mastery-card-top">' +
          '<span class="mastery-title">' + escapeHtml(cat.label) + '</span>' +
          '<span class="mastery-letters">' + escapeHtml(cat.letters) + '</span>' +
        '</div>' +
        '<div class="mastery-bar"><div class="mastery-bar-fill" style="width:' + acc + '%"></div></div>' +
        '<div class="mastery-meta">' +
          (rec.attempts > 0
            ? acc + '% (' + rec.correct + '/' + rec.attempts + ')'
            : 'No attempts yet') +
        '</div>';
      dom.masteryGrid.appendChild(card);
    });
  }

  function updateBetaPreview() {
    const raw = dom.answerInput.value;
    if (!raw.trim()) {
      dom.betaPreviewText.textContent = 'Type Beta Code above (e.g. a| → ᾳ)';
      dom.betaPreviewText.classList.add('is-empty');
      return;
    }
    dom.betaPreviewText.textContent = grader.betaCodeToGreek(raw);
    dom.betaPreviewText.classList.remove('is-empty');
  }

  function loadNewPrompt() {
    currentItem = pickNextItem();
    answered = false;
    dom.hintBox.hidden = true;
    dom.hintBox.textContent = '';
    dom.feedbackPanel.hidden = true;
    dom.feedbackPanel.className = 'feedback-panel';
    dom.answerInput.disabled = false;
    dom.btnSubmit.disabled = false;
    dom.answerInput.value = '';
    updateBetaPreview();

    if (!currentItem) {
      dom.promptCategory.textContent = 'No match';
      dom.promptExpression.textContent = '—';
      dom.answerInput.disabled = true;
      dom.btnSubmit.disabled = true;
      return;
    }

    dom.promptCategory.textContent = categoryLabel(currentItem.category);
    dom.promptExpression.textContent = currentItem.prompt;
    dom.answerInput.focus();
  }

  function recordAttempt(isCorrect) {
    if (!currentItem) return;
    stats.totalAttempts += 1;
    if (isCorrect) {
      stats.totalCorrect += 1;
      stats.streak += 1;
    } else {
      stats.streak = 0;
    }

    if (!stats.byCategory[currentItem.category]) {
      stats.byCategory[currentItem.category] = { attempts: 0, correct: 0 };
    }
    stats.byCategory[currentItem.category].attempts += 1;
    if (isCorrect) stats.byCategory[currentItem.category].correct += 1;

    if (!stats.byItem[currentItem.id]) {
      stats.byItem[currentItem.id] = { attempts: 0, correct: 0 };
    }
    stats.byItem[currentItem.id].attempts += 1;
    if (isCorrect) stats.byItem[currentItem.id].correct += 1;

    saveJSON(STORAGE_STATS_KEY, stats);
    renderStats();
  }

  function showFeedback(outcome) {
    answered = true;
    dom.answerInput.disabled = true;
    dom.btnSubmit.disabled = true;

    const panel = dom.feedbackPanel;
    panel.hidden = false;
    panel.className = 'feedback-panel';

    if (outcome.revealed) {
      panel.classList.add('is-warn');
      dom.feedbackStatus.textContent = 'Answer Revealed';
      dom.feedbackModeNote.textContent = 'Not counted as correct';
    } else if (outcome.isCorrect) {
      panel.classList.add('is-correct');
      dom.feedbackStatus.textContent = 'Correct!';
      dom.feedbackModeNote.textContent = prefs.gradingMode === 'strict' ? 'Strict Polytonic' : 'Base Greek mode';
    } else if (outcome.errorKind === 'diacritic-only') {
      panel.classList.add('is-warn');
      dom.feedbackStatus.textContent = 'Almost! Check iota subscript or accents.';
      dom.feedbackModeNote.textContent = 'Base vowel matched';
    } else {
      panel.classList.add('is-error');
      dom.feedbackStatus.textContent = 'Not quite — check the contraction rule below.';
      dom.feedbackModeNote.textContent = prefs.gradingMode === 'strict' ? 'Strict Polytonic' : 'Base Greek mode';
    }

    dom.feedbackAnswer.innerHTML =
      '<span lang="grc">' + escapeHtml(currentItem.expected) + '</span>' +
      '<span class="beta-code-hint">Beta Code: <code>' +
      escapeHtml(grader.greekToBetaCode(currentItem.expected)) + '</code></span>';

    dom.feedbackRulesList.innerHTML =
      '<li>' + escapeHtml(currentItem.rule) + '</li>' +
      '<li>Example: <span lang="grc">' + escapeHtml(currentItem.example) + '</span></li>';

    dom.btnNext.focus();
  }

  function applyMarkToCursor(markType) {
    const input = dom.answerInput;
    if (input.disabled) return;
    const pos = input.selectionStart !== null ? input.selectionStart : input.value.length;
    const updated = grader.applyDeadKey(input.value, pos, markType);
    input.value = updated.text;
    updateBetaPreview();
    input.focus();
    input.setSelectionRange(updated.cursorPos, updated.cursorPos);
  }

  function toggleHint() {
    if (!currentItem) return;
    if (!dom.hintBox.hidden) {
      dom.hintBox.hidden = true;
      return;
    }
    dom.hintBox.textContent = currentItem.rule;
    dom.hintBox.hidden = false;
  }

  function bindEvents() {
    dom.filterCategory.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      prefs.categories = toggleCategory(btn.dataset.category);
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });

    dom.btnGradingMode.addEventListener('click', function () {
      prefs.gradingMode = prefs.gradingMode === 'strict' ? 'base' : 'strict';
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      if (!answered) dom.answerInput.focus();
    });

    dom.drillForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!currentItem) return;
      if (answered) {
        loadNewPrompt();
        return;
      }
      const userRaw = dom.answerInput.value.trim();
      if (!userRaw) return;
      const target = { form: currentItem.expected, alternateForms: currentItem.alternates };
      const outcome = grader.grade(userRaw, target, prefs.gradingMode);
      recordAttempt(outcome.isCorrect);
      showFeedback(outcome);
    });

    dom.answerInput.addEventListener('input', updateBetaPreview);

    Array.from(document.querySelectorAll('.dk-btn')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyMarkToCursor(btn.dataset.mark);
      });
    });

    dom.btnToggleBetaChart.addEventListener('click', function () {
      const opening = dom.betaChart.hidden;
      dom.betaChart.hidden = !opening;
      dom.btnToggleBetaChart.setAttribute('aria-expanded', String(opening));
      if (!answered) dom.answerInput.focus();
    });

    dom.btnHint.addEventListener('click', toggleHint);
    dom.btnReveal.addEventListener('click', function () {
      if (!currentItem || answered) return;
      recordAttempt(false);
      showFeedback({ revealed: true, isCorrect: false });
    });
    dom.btnSkip.addEventListener('click', loadNewPrompt);
    dom.btnNext.addEventListener('click', loadNewPrompt);

    dom.btnResetStats.addEventListener('click', function () {
      if (!root.confirm('Reset all recorded vowel contraction stats?')) return;
      stats = JSON.parse(JSON.stringify(defaultStats));
      saveJSON(STORAGE_STATS_KEY, stats);
      renderStats();
    });

    document.addEventListener('keydown', function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === '3') { e.preventDefault(); applyMarkToCursor('acute'); return; }
        if (e.key === '5') { e.preventDefault(); applyMarkToCursor('circumflex'); return; }
        if (e.key === '6') { e.preventDefault(); applyMarkToCursor('iota'); return; }
        if (e.key.toLowerCase() === 'g') { e.preventDefault(); dom.btnGradingMode.click(); return; }
        if (e.key.toLowerCase() === 'h') { e.preventDefault(); toggleHint(); return; }
      }
      if (e.key === 'Enter' && answered && document.activeElement !== dom.btnNext) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag !== 'BUTTON' && tag !== 'SELECT') {
          e.preventDefault();
          loadNewPrompt();
        }
      }
    });
  }

  syncFilterUI();
  renderStats();
  bindEvents();
  loadNewPrompt();
})(window);
