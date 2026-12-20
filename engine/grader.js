/* Classical Greek Verb Driller — Polytonic Input Normalizer & Grader
 * Zero-build global namespace: window.GreekDriller
 *
 * Handles:
 *  - Unicode NFD/NFC canonicalization
 *  - Greek Extended Oxia ↔ Tonos equivalence (via NFD → sort combining marks → NFC)
 *  - Combining mark order independence (breathing before/after accent)
 *  - Macron/breve tolerance (never penalizes omitting length marks)
 *  - Strict Polytonic vs. Base Greek (ignores accents, breathings, iota subscript)
 *  - Periphrastic whitespace normalization & movable ν alternates
 *  - Character-level diff + error categorization for Tiarks rule diagnostics
 */
(function (root) {
  'use strict';

  const GD = (root.GreekDriller = root.GreekDriller || {});

  const COMB_LENGTH = /[\u0304\u0306]/g;               // macron, breve
  const COMB_BREATH_ACCENT_IOTA = /[\u0300\u0301\u0302\u0308\u0313\u0314\u0342\u0345]/g;
  const COMB_ALL_DIACRITICS = /[\u0300-\u036f]/g;

  // Map Greek Extended Oxia codepoints to standard Tonos equivalents (safe across engines)
  const OXIA_TO_TONOS = {
    '\u1F71': '\u03AC', // ά
    '\u1F73': '\u03AD', // έ
    '\u1F75': '\u03AE', // ή
    '\u1F77': '\u03AF', // ί
    '\u1F79': '\u03CC', // ό
    '\u1F7B': '\u03CD', // ύ
    '\u1F7D': '\u03CE'  // ώ
  };

  /* Deterministic sort order for Greek combining marks on a single base letter:
   * diaeresis → breathing → accent → iota subscript */
  const MARK_ORDER = {
    '\u0308': 1, // diaeresis
    '\u0313': 2, // smooth breathing
    '\u0314': 2, // rough breathing
    '\u0300': 3, // grave
    '\u0301': 3, // acute
    '\u0342': 3, // circumflex
    '\u0345': 4  // iota subscript
  };

  function foldOxia(str) {
    return str.replace(/[\u1F71\u1F73\u1F75\u1F77\u1F79\u1F7B\u1F7D]/g, function (ch) {
      return OXIA_TO_TONOS[ch] || ch;
    });
  }

  /* Sort combining marks attached to each base character so typing order never fails */
  function canonicalizeCombiningOrder(nfdStr) {
    const chars = Array.from(nfdStr);
    let out = '';
    let i = 0;

    while (i < chars.length) {
      const base = chars[i];
      const marks = [];
      let j = i + 1;
      while (j < chars.length && /[\u0300-\u036f]/.test(chars[j])) {
        marks.push(chars[j]);
        j += 1;
      }
      if (marks.length > 1) {
        marks.sort(function (a, b) {
          return (MARK_ORDER[a] || 9) - (MARK_ORDER[b] || 9);
        });
      }
      out += base + marks.join('');
      i = j;
    }

    return out;
  }

  /* Normalize for Strict Polytonic grading */
  function normalizeStrict(raw) {
    if (!raw) return '';
    let s = foldOxia(String(raw))
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .normalize('NFD')
      .replace(COMB_LENGTH, '');
    s = canonicalizeCombiningOrder(s);
    // Normalize Greek grave accent `̀` (sometimes typed for sentence-final oxytone) → acute?
    // Keep grave distinct in strict mode since isolated verb forms take acute/circumflex.
    return s.normalize('NFC');
  }

  /* Normalize for Base Greek grading (ignore accents, breathings, iota subscript, diaeresis) */
  function normalizeBase(raw) {
    if (!raw) return '';
    let s = foldOxia(String(raw))
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .normalize('NFD')
      .replace(COMB_ALL_DIACRITICS, '')
      .normalize('NFC');
    // Normalize medial/final sigma at word endings (so typing σ at end matches ς in base mode)
    s = s.replace(/σ(?=\s|$)/g, 'ς');
    return s;
  }

  /* Compute simple character-level diff (Levenshtein alignment) between user and target */
  function buildDiff(actualStr, expectedStr) {
    const a = Array.from(actualStr);
    const b = Array.from(expectedStr);
    const m = a.length;
    const n = b.length;

    const dp = Array.from({ length: m + 1 }, function () {
      return new Array(n + 1).fill(0);
    });
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }

    const userTokens = [];
    const expectedTokens = [];
    let i = m;
    let j = n;

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
        userTokens.unshift({ ch: a[i - 1], status: 'match' });
        expectedTokens.unshift({ ch: b[j - 1], status: 'match' });
        i -= 1;
        j -= 1;
      } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
        userTokens.unshift({ ch: a[i - 1], status: 'wrong' });
        expectedTokens.unshift({ ch: b[j - 1], status: 'wrong' });
        i -= 1;
        j -= 1;
      } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
        userTokens.unshift({ ch: a[i - 1], status: 'extra' });
        i -= 1;
      } else {
        expectedTokens.unshift({ ch: b[j - 1], status: 'missing' });
        j -= 1;
      }
    }

    return { userTokens: userTokens, expectedTokens: expectedTokens };
  }

  /* Main grading entry point
   * userInput: string
   * result: object returned by GreekDriller.conjugator.conjugate(...)
   * mode: 'strict' | 'base'
   */
  function grade(userInput, result, mode) {
    const gradingMode = mode === 'base' ? 'base' : 'strict';
    const candidates = [result.form].concat(result.alternateForms || []);

    const normFn = gradingMode === 'strict' ? normalizeStrict : normalizeBase;
    const normUser = normFn(userInput);
    const normCandidates = candidates.map(normFn);

    const exactMatchIndex = normCandidates.indexOf(normUser);
    if (exactMatchIndex !== -1) {
      return {
        isCorrect: true,
        matchedForm: candidates[exactMatchIndex],
        usedAlternate: exactMatchIndex > 0,
        errorKind: 'correct',
        userNormalized: normUser,
        expectedNormalized: normCandidates[0],
        diff: null,
        rulesTriggered: result.rulesTriggered || []
      };
    }

    // Check if Base Greek matches (for strict-mode diacritic-only feedback)
    const userBase = normalizeBase(userInput);
    const baseCandidates = candidates.map(normalizeBase);
    const baseMatchIdx = baseCandidates.indexOf(userBase);

    if (gradingMode === 'strict' && baseMatchIdx !== -1) {
      const target = candidates[baseMatchIdx];
      return {
        isCorrect: false,
        matchedForm: target,
        usedAlternate: false,
        errorKind: 'diacritic-only',
        userNormalized: normUser,
        expectedNormalized: normalizeStrict(target),
        diff: buildDiff(normUser, normalizeStrict(target)),
        rulesTriggered: result.rulesTriggered || []
      };
    }

    // Otherwise stem/consonant/contraction mismatch — show closest candidate diff
    const bestTarget = candidates[0];
    const normTarget = normFn(bestTarget);
    return {
      isCorrect: false,
      matchedForm: bestTarget,
      usedAlternate: false,
      errorKind: 'euphonic-mismatch',
      userNormalized: normUser,
      expectedNormalized: normTarget,
      diff: buildDiff(normUser, normTarget),
      rulesTriggered: result.rulesTriggered || []
    };
  }

  /* Helper used by the polytonic dead-key toolbar in app.js:
   * Apply a combining diacritic mark to the vowel before the cursor in `text`.
   * Toggles the mark off if already present; replaces mutually exclusive marks
   * (e.g. smooth ↔ rough breathing, acute ↔ grave ↔ circumflex). */
  function applyDeadKey(text, cursorPos, markType) {
    if (cursorPos <= 0 || cursorPos > text.length) {
      return { text: text, cursorPos: cursorPos };
    }

    // Split text into grapheme-like base + combining sequences up to cursorPos
    const before = text.slice(0, cursorPos);
    const after = text.slice(cursorPos);
    const nfdBefore = before.normalize('NFD');
    const chars = Array.from(nfdBefore);

    // Find the start of the last base character + its combining marks
    let baseIdx = chars.length - 1;
    while (baseIdx > 0 && /[\u0300-\u036f]/.test(chars[baseIdx])) {
      baseIdx -= 1;
    }

    const prefix = chars.slice(0, baseIdx).join('');
    const base = chars[baseIdx];
    const marks = chars.slice(baseIdx + 1).filter(function (m) {
      return /[\u0300-\u036f]/.test(m);
    });

    const MARK_CHAR = {
      smooth: '\u0313',
      rough: '\u0314',
      acute: '\u0301',
      grave: '\u0300',
      circumflex: '\u0342',
      iota: '\u0345',
      diaeresis: '\u0308'
    };

    const targetMark = MARK_CHAR[markType];
    if (!targetMark) return { text: text, cursorPos: cursorPos };

    // Only apply iota subscript to α, η, ω; breathing/accent to Greek vowels (or ρ for rough)
    const lowerBase = base.toLowerCase();
    const isGreekVowel = /^[αεηιουω]$/.test(lowerBase);
    if (markType === 'iota' && !/^[αηω]$/.test(lowerBase)) {
      return { text: text, cursorPos: cursorPos };
    }
    if (markType === 'rough' && lowerBase !== 'ρ' && !isGreekVowel) {
      return { text: text, cursorPos: cursorPos };
    }
    if (markType !== 'rough' && markType !== 'iota' && !isGreekVowel) {
      return { text: text, cursorPos: cursorPos };
    }

    const GROUP_BREATHING = ['\u0313', '\u0314'];
    const GROUP_ACCENT = ['\u0300', '\u0301', '\u0342'];

    const alreadyHas = marks.indexOf(targetMark) !== -1;
    let nextMarks = marks.filter(function (m) {
      if (m === targetMark) return false; // toggle off
      if (GROUP_BREATHING.indexOf(targetMark) !== -1 && GROUP_BREATHING.indexOf(m) !== -1) return false;
      if (GROUP_ACCENT.indexOf(targetMark) !== -1 && GROUP_ACCENT.indexOf(m) !== -1) return false;
      return true;
    });
    if (!alreadyHas) {
      nextMarks.push(targetMark);
    }

    nextMarks.sort(function (a, b) {
      return (MARK_ORDER[a] || 9) - (MARK_ORDER[b] || 9);
    });

    const newBefore = (prefix + base + nextMarks.join('')).normalize('NFC');
    return {
      text: newBefore + after,
      cursorPos: newBefore.length
    };
  }

  GD.grader = {
    grade: grade,
    normalizeStrict: normalizeStrict,
    normalizeBase: normalizeBase,
    applyDeadKey: applyDeadKey,
    COMB_MARKS: {
      SMOOTH: '\u0313',
      ROUGH: '\u0314',
      ACUTE: '\u0301',
      GRAVE: '\u0300',
      CIRCUMFLEX: '\u0342',
      IOTA_SUB: '\u0345',
      DIAERESIS: '\u0308'
    }
  };
})(window);
