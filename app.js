/* Classical Greek Verb Driller — UI State, Tiarks Filters & Mastery Tracking
 * Zero-build global namespace: window.GreekDriller
 */
(function (root) {
  'use strict';

  const GD = root.GreekDriller;
  const conj = GD.conjugator;
  const grader = GD.grader;

  const STORAGE_STATS_KEY = 'greekDriller.v1.stats';
  const STORAGE_PREFS_KEY = 'greekDriller.v1.prefs';

  const VALID_TENSES_BY_MOOD = {
    all: ['present', 'imperfect', 'future', 'aorist', 'perfect', 'pluperfect'],
    indicative: ['present', 'imperfect', 'future', 'aorist', 'perfect', 'pluperfect'],
    subjunctive: ['present', 'aorist'],
    imperative: ['present', 'aorist'],
    infinitive: ['present', 'future', 'aorist', 'perfect']
  };

  const BETA_CHART_ENTRIES = [
    { key: 'a', greek: 'α' }, { key: 'b', greek: 'β' }, { key: 'g', greek: 'γ' },
    { key: 'd', greek: 'δ' }, { key: 'e', greek: 'ε' }, { key: 'z', greek: 'ζ' },
    { key: 'h', greek: 'η' }, { key: 'q', greek: 'θ' }, { key: 'i', greek: 'ι' },
    { key: 'k', greek: 'κ' }, { key: 'l', greek: 'λ' }, { key: 'm', greek: 'μ' },
    { key: 'n', greek: 'ν' }, { key: 'c', greek: 'ξ' }, { key: 'o', greek: 'ο' },
    { key: 'p', greek: 'π' }, { key: 'r', greek: 'ρ' }, { key: 's', greek: 'σ/ς' },
    { key: 't', greek: 'τ' }, { key: 'u', greek: 'υ' }, { key: 'f', greek: 'φ' },
    { key: 'x', greek: 'χ' }, { key: 'y', greek: 'ψ' }, { key: 'w', greek: 'ω' },
    { key: ' ', greek: '␣' }
  ];

  /* ======================== DEFAULT STATE ======================== */

  const defaultStats = {
    totalAttempts: 0,
    totalCorrect: 0,
    streak: 0,
    bestStreak: 0,
    bySubclass: {}, // { 'mute-labial': { attempts, correct } }
    bySlot: {}      // { 'tribo|indicative|aorist|active|0': { attempts, correct, lastSeen } }
  };

  const defaultPrefs = {
    classFilter: 'all',
    subclassFilter: 'all',
    moodFilter: ['indicative'],
    tenseFilter: ['all'],
    voiceFilter: ['all'],
    gradingMode: 'strict' // 'strict' | 'base'
  };

  function normalizeMultiPref(val, fallback) {
    if (Array.isArray(val)) return val.length > 0 ? val : fallback.slice();
    if (typeof val === 'string' && val) return [val];
    return fallback.slice();
  }

  let stats = loadJSON(STORAGE_STATS_KEY, defaultStats);
  let prefs = Object.assign({}, defaultPrefs, loadJSON(STORAGE_PREFS_KEY, {}));
  prefs.moodFilter = normalizeMultiPref(prefs.moodFilter, defaultPrefs.moodFilter);
  prefs.tenseFilter = normalizeMultiPref(prefs.tenseFilter, defaultPrefs.tenseFilter);
  prefs.voiceFilter = normalizeMultiPref(prefs.voiceFilter, defaultPrefs.voiceFilter);
  let currentPrompt = null;   // { verb, mood, tense, voice, personNumber, result }
  let answered = false;
  let lastPromptKey = '';

  /* ======================== DOM REFERENCES ======================== */

  const dom = {
    statAccuracy: document.getElementById('stat-accuracy'),
    statStreak: document.getElementById('stat-streak'),
    statPool: document.getElementById('stat-pool'),

    filterClass: document.getElementById('filter-class'),
    filterSubclass: document.getElementById('filter-subclass'),
    filterMood: document.getElementById('filter-mood'),
    filterTense: document.getElementById('filter-tense'),
    filterVoice: document.getElementById('filter-voice'),
    btnGradingMode: document.getElementById('btn-grading-mode'),

    promptClass: document.getElementById('prompt-class'),
    promptChar: document.getElementById('prompt-char'),
    promptLemma: document.getElementById('prompt-lemma'),
    promptGloss: document.getElementById('prompt-gloss'),
    promptSpec: document.getElementById('prompt-spec'),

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
    betaChartLetters: document.getElementById('beta-chart-letters'),

    hintBox: document.getElementById('hint-box'),
    feedbackPanel: document.getElementById('feedback-panel'),
    feedbackStatus: document.getElementById('feedback-status'),
    feedbackModeNote: document.getElementById('feedback-mode-note'),
    feedbackAnswer: document.getElementById('feedback-answer'),
    feedbackDiff: document.getElementById('feedback-diff'),
    feedbackRules: document.getElementById('feedback-rules'),
    feedbackRulesList: document.getElementById('feedback-rules-list'),

    btnShowTable: document.getElementById('btn-show-table'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    paradigmDrawer: document.getElementById('paradigm-drawer'),
    drawerTitle: document.getElementById('drawer-title'),
    drawerNote: document.getElementById('drawer-note'),
    drawerPartsBody: document.querySelector('#drawer-parts-table tbody'),

    masteryGrid: document.getElementById('mastery-grid'),
    btnResetStats: document.getElementById('btn-reset-stats')
  };

  /* ======================== STORAGE HELPERS ======================== */

  function loadJSON(key, fallback) {
    try {
      const raw = root.localStorage.getItem(key);
      if (!raw) return clone(fallback);
      return JSON.parse(raw);
    } catch (_err) {
      return clone(fallback);
    }
  }

  function saveJSON(key, value) {
    try {
      root.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore quota / restricted file:// storage errors gracefully
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ======================== FILTERING & PROMPT SELECTION ======================== */

  function getFilteredVerbs() {
    return GD.VERBS.filter(function (v) {
      if (prefs.classFilter !== 'all' && v.class !== prefs.classFilter) return false;
      if (prefs.subclassFilter !== 'all' && v.subclass !== prefs.subclassFilter) return false;
      return true;
    });
  }

  function toggleMultiFilter(current, value) {
    if (value === 'all') return ['all'];
    const next = current.filter(function (v) { return v !== 'all'; });
    const idx = next.indexOf(value);
    if (idx !== -1) {
      next.splice(idx, 1);
    } else {
      next.push(value);
    }
    return next.length > 0 ? next : ['all'];
  }

  function getValidTensesForMoods(moodFilter) {
    if (moodFilter.indexOf('all') !== -1) {
      return VALID_TENSES_BY_MOOD.all.slice();
    }
    const allowed = {};
    moodFilter.forEach(function (m) {
      (VALID_TENSES_BY_MOOD[m] || []).forEach(function (t) {
        allowed[t] = true;
      });
    });
    return VALID_TENSES_BY_MOOD.all.filter(function (t) { return allowed[t]; });
  }

  function getCandidatePrompts() {
    const verbs = getFilteredVerbs();
    const moods = prefs.moodFilter.indexOf('all') !== -1
      ? GD.MOODS.map(function (m) { return m.id; })
      : prefs.moodFilter;
    const voices = prefs.voiceFilter.indexOf('all') !== -1
      ? GD.VOICES.map(function (v) { return v.id; })
      : prefs.voiceFilter;
    const allTensesSelected = prefs.tenseFilter.indexOf('all') !== -1;

    const slots = [];
    verbs.forEach(function (verb) {
      moods.forEach(function (mood) {
        const validTenses = VALID_TENSES_BY_MOOD[mood] || [];
        const tenses = allTensesSelected
          ? validTenses
          : validTenses.filter(function (t) { return prefs.tenseFilter.indexOf(t) !== -1; });

        tenses.forEach(function (tense) {
          voices.forEach(function (voice) {
            const pns = mood === 'infinitive'
              ? [0]
              : (mood === 'imperative' ? [1, 2, 4, 5] : [0, 1, 2, 3, 4, 5]);
            pns.forEach(function (pn) {
              if (conj.isSlotAvailable(verb, mood, tense, voice, pn)) {
                slots.push({ verb: verb, mood: mood, tense: tense, voice: voice, personNumber: pn });
              }
            });
          });
        });
      });
    });

    return slots;
  }

  function slotKey(p) {
    return [p.verb.id, p.mood, p.tense, p.voice, p.personNumber].join('|');
  }

  /* Weighted selection: avoids immediate repeats & biases toward weaker slots */
  function pickNextPrompt() {
    const pool = getCandidatePrompts();
    if (pool.length === 0) return null;

    let candidates = pool;
    if (pool.length > 1) {
      candidates = pool.filter(function (p) { return slotKey(p) !== lastPromptKey; });
    }

    // Weight by error rate + light bias for unseen items
    const weights = candidates.map(function (p) {
      const rec = stats.bySlot[slotKey(p)];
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

    const result = conj.conjugate(chosen.verb, chosen);
    if (!result) return null;

    lastPromptKey = slotKey(chosen);
    return {
      verb: chosen.verb,
      mood: chosen.mood,
      tense: chosen.tense,
      voice: chosen.voice,
      personNumber: chosen.personNumber,
      result: result
    };
  }

  /* ======================== LABEL FORMATTING ======================== */

  function labelFor(list, id) {
    const item = list.find(function (x) { return x.id === id; });
    return item ? item.label : id;
  }

  function formatPromptSpec(p) {
    const tense = labelFor(GD.TENSES, p.tense);
    const voice = labelFor(GD.VOICES, p.voice);
    const mood = labelFor(GD.MOODS, p.mood);
    if (p.mood === 'infinitive') {
      return tense + ' ' + voice + ' Infinitive';
    }
    const person = GD.PERSONS[p.personNumber] ? GD.PERSONS[p.personNumber].label : '';
    return tense + ' ' + voice + ' ' + mood + ' · ' + person;
  }

  /* ======================== RENDERING ======================== */

  function syncFilterUI() {
    // Primary class chips
    Array.from(dom.filterClass.querySelectorAll('.chip')).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.class === prefs.classFilter);
    });

    // Subclass chips (disable incompatible ones when a primary class is selected)
    Array.from(dom.filterSubclass.querySelectorAll('.chip')).forEach(function (btn) {
      const subId = btn.dataset.subclass;
      btn.classList.toggle('is-active', subId === prefs.subclassFilter);
      if (subId === 'all' || prefs.classFilter === 'all') {
        btn.disabled = false;
      } else {
        const subMeta = GD.SUBCLASSES[subId];
        btn.disabled = !subMeta || subMeta.parent !== prefs.classFilter;
      }
    });

    // Mood chips (multi-select)
    Array.from(dom.filterMood.querySelectorAll('.chip')).forEach(function (btn) {
      btn.classList.toggle('is-active', prefs.moodFilter.indexOf(btn.dataset.mood) !== -1);
    });

    // Enable/disable tense chips valid for the union of selected moods
    const validTenses = getValidTensesForMoods(prefs.moodFilter);
    if (prefs.tenseFilter.indexOf('all') === -1) {
      const stillValid = prefs.tenseFilter.filter(function (t) { return validTenses.indexOf(t) !== -1; });
      prefs.tenseFilter = stillValid.length > 0 ? stillValid : ['all'];
    }
    Array.from(dom.filterTense.querySelectorAll('.chip')).forEach(function (btn) {
      const t = btn.dataset.tense;
      btn.disabled = t !== 'all' && validTenses.indexOf(t) === -1;
      btn.classList.toggle('is-active', prefs.tenseFilter.indexOf(t) !== -1);
    });
    // Voice chips (multi-select)
    Array.from(dom.filterVoice.querySelectorAll('.chip')).forEach(function (btn) {
      btn.classList.toggle('is-active', prefs.voiceFilter.indexOf(btn.dataset.voice) !== -1);
    });

    const isStrict = prefs.gradingMode === 'strict';
    dom.btnGradingMode.setAttribute('aria-pressed', String(isStrict));
    dom.btnGradingMode.textContent = isStrict ? 'Strict Polytonic' : 'Base Greek (No Accents)';

    dom.statPool.textContent = String(getFilteredVerbs().length);
  }

  function renderStats() {
    const pct = stats.totalAttempts > 0
      ? Math.round((stats.totalCorrect / stats.totalAttempts) * 100) + '%'
      : '—';
    dom.statAccuracy.textContent = pct;
    dom.statStreak.textContent = String(stats.streak);

    dom.masteryGrid.innerHTML = '';
    Object.keys(GD.SUBCLASSES).forEach(function (subId) {
      const meta = GD.SUBCLASSES[subId];
      const rec = stats.bySubclass[subId] || { attempts: 0, correct: 0 };
      const acc = rec.attempts > 0 ? Math.round((rec.correct / rec.attempts) * 100) : 0;

      const card = document.createElement('div');
      card.className = 'mastery-card';
      card.innerHTML =
        '<div class="mastery-card-top">' +
          '<span class="mastery-title">' + escapeHtml(meta.label) + '</span>' +
          '<span class="mastery-letters">' + escapeHtml(meta.letters) + '</span>' +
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

  function loadNewPrompt() {
    currentPrompt = pickNextPrompt();
    answered = false;

    dom.hintBox.hidden = true;
    dom.hintBox.textContent = '';
    dom.feedbackPanel.hidden = true;
    dom.feedbackPanel.className = 'feedback-panel';
    dom.feedbackDiff.hidden = true;
    dom.feedbackRules.hidden = true;
    dom.answerInput.disabled = false;
    dom.btnSubmit.disabled = false;
    dom.answerInput.value = '';
    updateBetaPreview();

    if (!currentPrompt) {
      dom.promptClass.textContent = 'No match';
      dom.promptChar.textContent = '—';
      dom.promptLemma.textContent = '—';
      dom.promptGloss.textContent = 'No verbs match the current filter combination.';
      dom.promptSpec.textContent = 'Adjust class, mood, tense, or voice filters above.';
      dom.answerInput.disabled = true;
      dom.btnSubmit.disabled = true;
      return;
    }

    const v = currentPrompt.verb;
    const subMeta = GD.SUBCLASSES[v.subclass];

    dom.promptClass.textContent = subMeta ? subMeta.label : v.class;
    dom.promptChar.textContent = 'root -' + v.characteristic;
    dom.promptLemma.textContent = v.lemma;
    dom.promptGloss.textContent = v.gloss;
    dom.promptSpec.textContent = formatPromptSpec(currentPrompt);

    if (!dom.paradigmDrawer.hidden) {
      renderParadigmDrawer(v);
    }

    dom.answerInput.focus();
  }

  function renderDiffTokens(tokens) {
    return tokens.map(function (t) {
      const safe = escapeHtml(t.ch === ' ' ? '\u00a0' : t.ch);
      if (t.status === 'match') return safe;
      return '<span class="tok-' + t.status + '">' + safe + '</span>';
    }).join('');
  }

  function showFeedback(outcome, userRaw) {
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
      dom.feedbackStatus.textContent = outcome.usedAlternate ? 'Correct! (Accepted variant)' : 'Correct!';
      dom.feedbackModeNote.textContent = prefs.gradingMode === 'strict' ? 'Strict Polytonic' : 'Base Greek mode';
    } else if (outcome.errorKind === 'diacritic-only') {
      panel.classList.add('is-warn');
      dom.feedbackStatus.textContent = 'Almost! Check accents, breathings, or iota subscript.';
      dom.feedbackModeNote.textContent = 'Stem & euphony matched';
    } else {
      panel.classList.add('is-error');
      dom.feedbackStatus.textContent = 'Not quite — check the Tiarks rule below.';
      dom.feedbackModeNote.textContent = prefs.gradingMode === 'strict' ? 'Strict Polytonic' : 'Base Greek mode';
    }

    // Main answer + Perseus Beta Code equivalent + accepted alternates
    const res = currentPrompt.result;
    let ansHtml = '<span lang="grc">' + escapeHtml(res.form) + '</span>' +
      '<span class="beta-code-hint">Beta Code: <code>' +
      escapeHtml(grader.greekToBetaCode(res.form)) + '</code></span>';
    if (res.alternateForms && res.alternateForms.length > 0) {
      ansHtml += '<span class="alt-forms">Also accepted: ' +
        res.alternateForms.map(function (a) {
          return '<span class="grc" lang="grc">' + escapeHtml(a) + '</span>' +
            ' (<code>' + escapeHtml(grader.greekToBetaCode(a)) + '</code>)';
        }).join(', ') + '</span>';
    }
    dom.feedbackAnswer.innerHTML = ansHtml;

    // Diff block (only on wrong/diacritic errors)
    if (!outcome.revealed && !outcome.isCorrect && outcome.diff) {
      const rawNote = userRaw && grader.hasLatinLetters(userRaw)
        ? '<span class="diff-raw">(' + escapeHtml(userRaw) + ')</span>'
        : '';
      dom.feedbackDiff.hidden = false;
      dom.feedbackDiff.innerHTML =
        '<div class="diff-line"><span class="diff-label">You typed</span><span class="diff-text" lang="grc">' +
          (userRaw ? renderDiffTokens(outcome.diff.userTokens) : '<em>(empty)</em>') +
        '</span>' + rawNote + '</div>' +
        '<div class="diff-line"><span class="diff-label">Expected</span><span class="diff-text" lang="grc">' +
          renderDiffTokens(outcome.diff.expectedTokens) +
        '</span></div>';
    } else {
      dom.feedbackDiff.hidden = true;
    }

    // Rules list (always show on mismatch/reveal; also show on correct for reinforcement)
    const rules = res.rulesTriggered || [];
    if (rules.length > 0) {
      dom.feedbackRules.hidden = false;
      dom.feedbackRulesList.innerHTML = rules.map(function (r) {
        return '<li>' + escapeHtml(r.label) + '</li>';
      }).join('');
    } else if (currentPrompt.verb.subclass === 'pure-uncontracted') {
      dom.feedbackRules.hidden = false;
      dom.feedbackRulesList.innerHTML =
        '<li>Pure uncontracted verb (-' + escapeHtml(currentPrompt.verb.characteristic) +
        '): attaches tense sign and ending without contraction or consonant assimilation.</li>';
    } else {
      dom.feedbackRules.hidden = true;
    }

    dom.btnNext.focus();
  }

  function renderParadigmDrawer(verb) {
    dom.drawerTitle.textContent = verb.lemma + ' — Principal Parts & Key Forms';
    dom.drawerNote.textContent = verb.tiarksNote || '';
    dom.drawerPartsBody.innerHTML = '';

    const specs = [
      { label: 'Present Active 1sg', mood: 'indicative', tense: 'present', voice: 'active', pn: 0 },
      { label: 'Present Active Inf.', mood: 'infinitive', tense: 'present', voice: 'active', pn: 0 },
      { label: 'Imperfect Active 1sg', mood: 'indicative', tense: 'imperfect', voice: 'active', pn: 0 },
      { label: 'Future Active 1sg', mood: 'indicative', tense: 'future', voice: 'active', pn: 0 },
      { label: 'Future Middle 1sg', mood: 'indicative', tense: 'future', voice: 'middle', pn: 0 },
      { label: 'Aorist Active 1sg', mood: 'indicative', tense: 'aorist', voice: 'active', pn: 0 },
      { label: 'Aorist Active Inf.', mood: 'infinitive', tense: 'aorist', voice: 'active', pn: 0 },
      { label: 'Perfect Active 1sg', mood: 'indicative', tense: 'perfect', voice: 'active', pn: 0 },
      { label: 'Perfect M/P 1sg', mood: 'indicative', tense: 'perfect', voice: 'middle', pn: 0 },
      { label: 'Perfect M/P 3sg', mood: 'indicative', tense: 'perfect', voice: 'middle', pn: 2 },
      { label: 'Perfect M/P 3pl', mood: 'indicative', tense: 'perfect', voice: 'middle', pn: 5 },
      { label: 'Aorist Passive 1sg', mood: 'indicative', tense: 'aorist', voice: 'passive', pn: 0 },
      { label: 'Future Passive 1sg', mood: 'indicative', tense: 'future', voice: 'passive', pn: 0 }
    ];

    specs.forEach(function (s) {
      const res = conj.conjugate(verb, {
        mood: s.mood,
        tense: s.tense,
        voice: s.voice,
        personNumber: s.pn
      });
      if (!res) return;

      const ruleText = res.rulesTriggered.length > 0
        ? res.rulesTriggered.map(function (r) { return r.label; }).join('; ')
        : 'Regular uncontracted attachment';

      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + escapeHtml(s.label) + '</td>' +
        '<td class="grc-cell" lang="grc">' + escapeHtml(res.form) + '</td>' +
        '<td>' + escapeHtml(ruleText) + '</td>';
      dom.drawerPartsBody.appendChild(tr);
    });
  }

  /* ======================== STATS RECORDING ======================== */

  function recordAttempt(isCorrect) {
    if (!currentPrompt) return;
    const sub = currentPrompt.verb.subclass;
    const key = slotKey(currentPrompt);

    stats.totalAttempts += 1;
    if (isCorrect) {
      stats.totalCorrect += 1;
      stats.streak += 1;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
    } else {
      stats.streak = 0;
    }

    if (!stats.bySubclass[sub]) {
      stats.bySubclass[sub] = { attempts: 0, correct: 0 };
    }
    stats.bySubclass[sub].attempts += 1;
    if (isCorrect) stats.bySubclass[sub].correct += 1;

    if (!stats.bySlot[key]) {
      stats.bySlot[key] = { attempts: 0, correct: 0, lastSeen: 0 };
    }
    stats.bySlot[key].attempts += 1;
    if (isCorrect) stats.bySlot[key].correct += 1;
    stats.bySlot[key].lastSeen = Date.now();

    saveJSON(STORAGE_STATS_KEY, stats);
    renderStats();
  }

  /* ======================== EVENT HANDLERS ======================== */

  function buildBetaChart() {
    dom.betaChartLetters.innerHTML = '';
    BETA_CHART_ENTRIES.forEach(function (entry) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'beta-key-btn';
      btn.title = entry.key === ' '
        ? 'Insert space'
        : 'Insert "' + entry.key + '" (' + entry.greek + ')';
      btn.innerHTML =
        '<span class="beta-key-latin">' + (entry.key === ' ' ? '␣' : escapeHtml(entry.key)) + '</span>' +
        '<span class="beta-key-greek" lang="grc">' + (entry.key === ' ' ? 'sp' : escapeHtml(entry.greek)) + '</span>';
      btn.addEventListener('click', function () {
        insertAtCursor(entry.key);
      });
      dom.betaChartLetters.appendChild(btn);
    });
  }

  function updateBetaPreview() {
    const raw = dom.answerInput.value;
    if (!raw.trim()) {
      dom.betaPreviewText.textContent = 'Type Beta Code above (e.g. lu/w → λύω)';
      dom.betaPreviewText.classList.add('is-empty');
      return;
    }
    dom.betaPreviewText.textContent = grader.betaCodeToGreek(raw);
    dom.betaPreviewText.classList.remove('is-empty');
  }

  function insertAtCursor(str) {
    const input = dom.answerInput;
    if (input.disabled) return;
    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const val = input.value;
    input.value = val.slice(0, start) + str + val.slice(end);
    const nextPos = start + str.length;
    updateBetaPreview();
    input.focus();
    input.setSelectionRange(nextPos, nextPos);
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
    if (!currentPrompt) return;
    if (!dom.hintBox.hidden) {
      dom.hintBox.hidden = true;
      return;
    }
    const v = currentPrompt.verb;
    const res = currentPrompt.result;
    const subMeta = GD.SUBCLASSES[v.subclass];
    const hintParts = [
      '<strong>' + escapeHtml(subMeta ? subMeta.label : v.class) + '</strong>: root <code>-' +
      escapeHtml(v.root) + '</code> (characteristic <strong>' + escapeHtml(v.characteristic) + '</strong>)'
    ];
    if (res.tenseSign) {
      hintParts.push('tense sign: <code>' + escapeHtml(res.tenseSign) + '</code>');
    }
    if (res.rulesTriggered.length > 0) {
      hintParts.push('Key rule: ' + escapeHtml(res.rulesTriggered[0].label));
    } else if (v.tiarksNote) {
      hintParts.push(escapeHtml(v.tiarksNote));
    }
    dom.hintBox.innerHTML = hintParts.join(' &middot; ');
    dom.hintBox.hidden = false;
  }

  function bindEvents() {
    // Primary class filter
    dom.filterClass.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      prefs.classFilter = btn.dataset.class;
      if (prefs.subclassFilter !== 'all') {
        const subMeta = GD.SUBCLASSES[prefs.subclassFilter];
        if (prefs.classFilter !== 'all' && (!subMeta || subMeta.parent !== prefs.classFilter)) {
          prefs.subclassFilter = 'all';
        }
      }
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });

    // Subclass filter
    dom.filterSubclass.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn || btn.disabled) return;
      const subId = btn.dataset.subclass;
      prefs.subclassFilter = subId;
      if (subId !== 'all' && GD.SUBCLASSES[subId]) {
        prefs.classFilter = GD.SUBCLASSES[subId].parent;
      }
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });

    // Mood multi-select chips
    dom.filterMood.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn || btn.disabled) return;
      prefs.moodFilter = toggleMultiFilter(prefs.moodFilter, btn.dataset.mood);
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });

    // Tense multi-select chips
    dom.filterTense.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn || btn.disabled) return;
      prefs.tenseFilter = toggleMultiFilter(prefs.tenseFilter, btn.dataset.tense);
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });
    // Voice multi-select chips
    dom.filterVoice.addEventListener('click', function (e) {
      const btn = e.target.closest('.chip');
      if (!btn || btn.disabled) return;
      prefs.voiceFilter = toggleMultiFilter(prefs.voiceFilter, btn.dataset.voice);
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      loadNewPrompt();
    });

    // Strict vs Base Greek toggle
    dom.btnGradingMode.addEventListener('click', function () {
      prefs.gradingMode = prefs.gradingMode === 'strict' ? 'base' : 'strict';
      saveJSON(STORAGE_PREFS_KEY, prefs);
      syncFilterUI();
      if (!answered) dom.answerInput.focus();
    });

    // Submit form
    dom.drillForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!currentPrompt) return;
      if (answered) {
        loadNewPrompt();
        return;
      }
      const userRaw = dom.answerInput.value.trim();
      if (!userRaw) return;
      const outcome = grader.grade(userRaw, currentPrompt.result, prefs.gradingMode);
      recordAttempt(outcome.isCorrect);
      showFeedback(outcome, userRaw);
    });

    // Live Beta Code → Greek preview
    dom.answerInput.addEventListener('input', updateBetaPreview);

    // Dead-key buttons
    Array.from(document.querySelectorAll('.dk-btn')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyMarkToCursor(btn.dataset.mark);
      });
    });

    // Beta Code reference chart toggle
    dom.btnToggleBetaChart.addEventListener('click', function () {
      const opening = dom.betaChart.hidden;
      dom.betaChart.hidden = !opening;
      dom.btnToggleBetaChart.setAttribute('aria-expanded', String(opening));
      if (!answered) dom.answerInput.focus();
    });

    // Action buttons
    dom.btnHint.addEventListener('click', toggleHint);
    dom.btnReveal.addEventListener('click', function () {
      if (!currentPrompt || answered) return;
      recordAttempt(false);
      showFeedback({ revealed: true, isCorrect: false }, '');
    });
    dom.btnSkip.addEventListener('click', loadNewPrompt);
    dom.btnNext.addEventListener('click', loadNewPrompt);

    // Verb overview drawer
    dom.btnShowTable.addEventListener('click', function () {
      if (!currentPrompt) return;
      const opening = dom.paradigmDrawer.hidden;
      dom.paradigmDrawer.hidden = !opening;
      dom.btnShowTable.setAttribute('aria-expanded', String(opening));
      if (opening) renderParadigmDrawer(currentPrompt.verb);
    });
    dom.btnCloseDrawer.addEventListener('click', function () {
      dom.paradigmDrawer.hidden = true;
      dom.btnShowTable.setAttribute('aria-expanded', 'false');
    });

    // Reset progress
    dom.btnResetStats.addEventListener('click', function () {
      if (!root.confirm('Reset all recorded accuracy and mastery stats?')) return;
      stats = clone(defaultStats);
      saveJSON(STORAGE_STATS_KEY, stats);
      renderStats();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const markMap = {
          '1': 'smooth',
          '2': 'rough',
          '3': 'acute',
          '4': 'grave',
          '5': 'circumflex',
          '6': 'iota',
          '7': 'diaeresis'
        };
        if (markMap[e.key]) {
          e.preventDefault();
          applyMarkToCursor(markMap[e.key]);
          return;
        }
        if (e.key.toLowerCase() === 'g') {
          e.preventDefault();
          dom.btnGradingMode.click();
          return;
        }
        if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          toggleHint();
          return;
        }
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

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ======================== INITIALIZATION ======================== */

  function init() {
    buildBetaChart();
    syncFilterUI();
    renderStats();
    bindEvents();
    loadNewPrompt();
  }

  init();
})(window);
