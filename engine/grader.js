/* Classical Greek Verb Driller — Polytonic Input Normalizer, Beta Code & Grader
 * Zero-build global namespace: window.GreekDriller
 *
 * Handles:
 *  - Perseus Hopper Beta Code ↔ Polytonic Unicode Greek conversion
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

  /* ======================== PERSEUS BETA CODE ======================== */

  const BETA_TO_GREEK = {
    a: 'α', b: 'β', g: 'γ', d: 'δ', e: 'ε', z: 'ζ', h: 'η', q: 'θ',
    i: 'ι', k: 'κ', l: 'λ', m: 'μ', n: 'ν', c: 'ξ', o: 'ο', p: 'π',
    r: 'ρ', s: 'σ', t: 'τ', u: 'υ', f: 'φ', x: 'χ', y: 'ψ', w: 'ω'
  };

  const GREEK_TO_BETA = {};
  Object.keys(BETA_TO_GREEK).forEach(function (k) {
    GREEK_TO_BETA[BETA_TO_GREEK[k]] = k;
  });
  GREEK_TO_BETA['ς'] = 's';

  const BETA_TO_MARK = {
    ')': '\u0313', // smooth breathing (psili)
    '(': '\u0314', // rough breathing (dasia)
    '/': '\u0301', // acute (oxia/tonos)
    '\\': '\u0300', // grave (varia)
    '=': '\u0342', // circumflex (perispomeni)
    '|': '\u0345', // iota subscript (ypogegrammeni)
    '+': '\u0308'  // diaeresis (dialytika)
  };

  const MARK_TO_BETA = {
    '\u0313': ')',
    '\u0314': '(',
    '\u0301': '/',
    '\u0300': '\\',
    '\u0342': '=',
    '\u0345': '|',
    '\u0308': '+'
  };

  const BETA_MARK_KEY = {
    smooth: ')',
    rough: '(',
    acute: '/',
    grave: '\\',
    circumflex: '=',
    iota: '|',
    diaeresis: '+'
  };

  // Canonical output order for Perseus Beta Code modifiers: breathing → diaeresis → accent → iota
  const BETA_MOD_ORDER = {
    ')': 1,
    '(': 1,
    '+': 2,
    '/': 3,
    '\\': 3,
    '=': 3,
    '|': 4
  };

  function isBetaLetter(ch) {
    if (!ch) return false;
    const lc = ch.toLowerCase();
    return Object.prototype.hasOwnProperty.call(BETA_TO_GREEK, lc) || lc === 'j';
  }

  function isGreekLetter(ch) {
    if (!ch) return false;
    return /^[α-ωΑ-Ωά-ώϊϋΐΰςΆ-Ώἀ-ᾯ]$/.test(ch);
  }

  function isMarkAllowedOnBase(lowerGreekBase, mark) {
    const isVowel = /^[αεηιουω]$/.test(lowerGreekBase);
    if (mark === '\u0345') return /^[αηω]$/.test(lowerGreekBase);
    if (mark === '\u0314' || mark === '\u0313') return isVowel || lowerGreekBase === 'ρ';
    return isVowel;
  }

  function hasLatinLetters(str) {
    return /[A-Za-z*()/\\=|+]/u.test(str || '');
  }

  /* Check if input at index `idx` starts a letter (used to disambiguate final sigma ς) */
  function startsLetterAt(str, idx) {
    if (idx >= str.length) return false;
    const ch = str[idx];
    if (isBetaLetter(ch) || isGreekLetter(ch)) return true;
    if (ch === '*') {
      let k = idx + 1;
      while (k < str.length && Object.prototype.hasOwnProperty.call(BETA_TO_MARK, str[k])) {
        k += 1;
      }
      return k < str.length && isBetaLetter(str[k]);
    }
    return false;
  }

  /* Convert Perseus Hopper Beta Code string to canonical NFC Polytonic Greek.
   * Existing Unicode Greek characters pass through untouched, so mixed or
   * native Greek keyboard input continues to work seamlessly. */
  function betaCodeToGreek(raw) {
    if (!raw) return '';
    const src = String(raw);
    const out = [];
    let i = 0;

    while (i < src.length) {
      const ch = src[i];

      // Handle TLG/Perseus uppercase prefix `*` (e.g., *a, *(a, *)/a, *a)/)
      if (ch === '*') {
        let j = i + 1;
        const preMarks = [];
        while (j < src.length && Object.prototype.hasOwnProperty.call(BETA_TO_MARK, src[j])) {
          preMarks.push(BETA_TO_MARK[src[j]]);
          j += 1;
        }
        if (j < src.length && isBetaLetter(src[j])) {
          const lc = src[j].toLowerCase();
          const lowerGreek = lc === 'j' ? 'σ' : BETA_TO_GREEK[lc];
          j += 1;
          const postMarks = [];
          while (j < src.length && Object.prototype.hasOwnProperty.call(BETA_TO_MARK, src[j])) {
            postMarks.push(BETA_TO_MARK[src[j]]);
            j += 1;
          }
          const validMarks = [];
          const stray = [];
          preMarks.concat(postMarks).forEach(function (m) {
            if (isMarkAllowedOnBase(lowerGreek, m)) {
              validMarks.push(m);
            } else {
              stray.push(MARK_TO_BETA[m] || m);
            }
          });
          validMarks.sort(function (a, b) {
            return (MARK_ORDER[a] || 9) - (MARK_ORDER[b] || 9);
          });
          const upperGreek = lowerGreek.toUpperCase();
          out.push((upperGreek + validMarks.join('')).normalize('NFC') + stray.join(''));
          i = j;
          continue;
        }
      }

      const lc = ch.toLowerCase();

      // Explicit final sigma variant `j`
      if (lc === 'j') {
        out.push('ς');
        i += 1;
        continue;
      }

      // Standard Beta Code letters (a..z except j, v)
      if (Object.prototype.hasOwnProperty.call(BETA_TO_GREEK, lc)) {
        let baseGreek = BETA_TO_GREEK[lc];
        let nextIdx = i + 1;

        // Sigma disambiguation: s1 → σ, s2 → ς, bare s → ς at word end / σ before letter
        if (lc === 's') {
          if (src[nextIdx] === '1') {
            baseGreek = 'σ';
            nextIdx += 1;
          } else if (src[nextIdx] === '2') {
            baseGreek = 'ς';
            nextIdx += 1;
          } else if (!startsLetterAt(src, nextIdx)) {
            baseGreek = 'ς';
          }
        }

        // Collect any trailing Beta Code diacritic modifiers
        const validMarks = [];
        const stray = [];
        while (nextIdx < src.length && Object.prototype.hasOwnProperty.call(BETA_TO_MARK, src[nextIdx])) {
          const modChar = src[nextIdx];
          const comb = BETA_TO_MARK[modChar];
          if (isMarkAllowedOnBase(baseGreek, comb)) {
            validMarks.push(comb);
          } else {
            stray.push(modChar);
          }
          nextIdx += 1;
        }

        if (validMarks.length > 0) {
          validMarks.sort(function (a, b) {
            return (MARK_ORDER[a] || 9) - (MARK_ORDER[b] || 9);
          });
        }

        out.push((baseGreek + validMarks.join('')).normalize('NFC') + stray.join(''));
        i = nextIdx;
        continue;
      }

      // Pass through Unicode Greek, whitespace, punctuation, and unmapped characters
      out.push(ch);
      i += 1;
    }

    return out.join('').normalize('NFC');
  }

  /* Convert Polytonic Unicode Greek to Perseus Hopper Beta Code (for display hints) */
  function greekToBetaCode(raw) {
    if (!raw) return '';
    const nfd = foldOxia(String(raw)).normalize('NFD').replace(COMB_LENGTH, '');
    const chars = Array.from(nfd);
    let out = '';
    let i = 0;

    while (i < chars.length) {
      const ch = chars[i];
      const marks = [];
      let j = i + 1;
      while (j < chars.length && /[\u0300-\u036f]/.test(chars[j])) {
        if (MARK_TO_BETA[chars[j]]) marks.push(MARK_TO_BETA[chars[j]]);
        j += 1;
      }
      marks.sort(function (a, b) {
        return (BETA_MOD_ORDER[a] || 9) - (BETA_MOD_ORDER[b] || 9);
      });

      const lower = ch.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(GREEK_TO_BETA, lower)) {
        const isUpper = ch !== lower;
        if (isUpper) {
          out += '*' + marks.join('') + GREEK_TO_BETA[lower];
        } else {
          out += GREEK_TO_BETA[lower] + marks.join('');
        }
      } else {
        out += ch;
      }
      i = j;
    }

    return out;
  }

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

  /* Normalize for Strict Polytonic grading (auto-decodes Perseus Beta Code) */
  function normalizeStrict(raw) {
    if (!raw) return '';
    let s = foldOxia(betaCodeToGreek(String(raw)))
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .normalize('NFD')
      .replace(COMB_LENGTH, '');
    s = canonicalizeCombiningOrder(s);
    // Keep grave distinct in strict mode since isolated verb forms take acute/circumflex.
    return s.normalize('NFC');
  }

  /* Normalize for Base Greek grading (auto-decodes Beta Code; ignores diacritics) */
  function normalizeBase(raw) {
    if (!raw) return '';
    let s = foldOxia(betaCodeToGreek(String(raw)))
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

  /* Helper used by the polytonic diacritic toolbar in app.js:
   * Supports BOTH Perseus Beta Code input (inserts/toggles ), (, /, \, =, |, +)
   * AND native Unicode Greek input (inserts/toggles combining marks). */
  function applyDeadKey(text, cursorPos, markType) {
    if (cursorPos <= 0 || cursorPos > text.length) {
      return { text: text, cursorPos: cursorPos };
    }

    const before = text.slice(0, cursorPos);
    const after = text.slice(cursorPos);

    // Check if the character sequence immediately before cursor is a Latin Beta Code base + modifiers
    const betaKey = BETA_MARK_KEY[markType];
    if (betaKey) {
      let idx = before.length - 1;
      while (idx > 0 && Object.prototype.hasOwnProperty.call(BETA_TO_MARK, before[idx])) {
        idx -= 1;
      }
      const prevCh = before[idx];
      const lowerPrev = prevCh ? prevCh.toLowerCase() : '';
      if (Object.prototype.hasOwnProperty.call(BETA_TO_GREEK, lowerPrev)) {
        const greekBase = BETA_TO_GREEK[lowerPrev];
        const combMark = BETA_TO_MARK[betaKey];
        if (!isMarkAllowedOnBase(greekBase, combMark)) {
          return { text: text, cursorPos: cursorPos };
        }
        const prefix = before.slice(0, idx);
        const modSlice = before.slice(idx + 1).split('');
        const GROUP_BREATH_BETA = [')', '('];
        const GROUP_ACCENT_BETA = ['/', '\\', '='];
        const alreadyHas = modSlice.indexOf(betaKey) !== -1;

        const nextMods = modSlice.filter(function (m) {
          if (m === betaKey) return false; // toggle off
          if (GROUP_BREATH_BETA.indexOf(betaKey) !== -1 && GROUP_BREATH_BETA.indexOf(m) !== -1) return false;
          if (GROUP_ACCENT_BETA.indexOf(betaKey) !== -1 && GROUP_ACCENT_BETA.indexOf(m) !== -1) return false;
          return true;
        });
        if (!alreadyHas) nextMods.push(betaKey);
        nextMods.sort(function (a, b) {
          return (BETA_MOD_ORDER[a] || 9) - (BETA_MOD_ORDER[b] || 9);
        });

        const newBefore = prefix + prevCh + nextMods.join('');
        return {
          text: newBefore + after,
          cursorPos: newBefore.length
        };
      }
    }

    // Split text into grapheme-like base + combining sequences up to cursorPos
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
    betaCodeToGreek: betaCodeToGreek,
    greekToBetaCode: greekToBetaCode,
    hasLatinLetters: hasLatinLetters,
    applyDeadKey: applyDeadKey,
    BETA_TO_GREEK: BETA_TO_GREEK,
    BETA_MARK_KEY: BETA_MARK_KEY,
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
