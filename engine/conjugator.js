/* Classical Greek Verb Driller — Tiarks (1833) Morphological & Euphonic Engine
 * Zero-build global namespace: window.GreekDriller
 *
 * Implements:
 *  - Pure Uncontracted (ι, υ) & Pure Contract (α, ε, ο) verbs
 *  - Mute Labial (π, β, φ), Palatal (κ, γ, χ), and Lingual (τ, δ, θ) verbs
 *  - Liquid (λ, μ, ν, ρ) verbs (contracted future, σ-less 1st aorist, ablaut, ν rules)
 *  - Moods: indicative, subjunctive, imperative, infinitive
 *  - Accentuation (recessive, contracted circumflex/acute, fixed infinitive/2nd-aorist rules)
 *  - Structured diagnostic rule trail (rulesTriggered[]) for pedagogical error feedback
 */
(function (root) {
  'use strict';

  const GD = (root.GreekDriller = root.GreekDriller || {});

  /* ======================== UNICODE & PHONETIC TABLES ======================== */

  const COMB_SMOOTH = '\u0313';
  const COMB_ROUGH  = '\u0314';
  const COMB_ACUTE  = '\u0301';
  const COMB_GRAVE  = '\u0300';
  const COMB_CIRC   = '\u0342';
  const COMB_IOTA   = '\u0345';

  const BASE_VOWELS = new Set(['α', 'ε', 'η', 'ι', 'ο', 'υ', 'ω']);
  const LONG_VOWELS = new Set(['η', 'ω']);
  const TRUE_DIPHTHONGS = new Set(['αι', 'ει', 'οι', 'υι', 'αυ', 'ευ', 'ηυ', 'ου']);
  const LABIALS  = new Set(['π', 'β', 'φ']);
  const PALATALS = new Set(['κ', 'γ', 'χ']);
  const LINGUALS = new Set(['τ', 'δ', 'θ']);
  const LIQUIDS  = new Set(['λ', 'μ', 'ν', 'ρ']);
  const MUTES    = new Set(['π', 'β', 'φ', 'κ', 'γ', 'χ', 'τ', 'δ', 'θ']);
  const ASPIRATES_MAP = { φ: 'π', θ: 'τ', χ: 'κ' };

  /* Attic vowel contraction tables (Pres./Impf. for pure-contract; Fut. for liquid).
   * Returns { text: unaccentedNFC, hasIotaSub, isLong }. */
  const CONTRACT_ALPHA = {
    'ε':  'α',  // long ᾱ
    'ει': 'ᾳ',
    'ο':  'ω',
    'ου': 'ω',
    'ω':  'ω',
    'οι': 'ῳ',
    'η':  'α',  // long ᾱ
    'ῃ':  'ᾳ',
    'α':  'α'   // long ᾱ
  };

  const CONTRACT_EPSILON = {
    'ε':  'ει',
    'ει': 'ει',
    'ο':  'ου',
    'ου': 'ου',
    'ω':  'ω',
    'οι': 'οι',
    'η':  'η',
    'ῃ':  'ῃ',
    'α':  'η'
  };

  const CONTRACT_OMICRON = {
    'ε':  'ου',
    'ο':  'ου',
    'ου': 'ου',
    'ει': 'οι',
    'οι': 'οι',
    'ῃ':  'οι',
    'η':  'ω',
    'ω':  'ω',
    'α':  'ω'
  };

  /* ======================== LOW-LEVEL GREEK UTILITIES ======================== */

  function isVowel(ch) {
    return BASE_VOWELS.has(ch);
  }

  function stripToBase(str) {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC');
  }

  /* Split a lowercase unaccented Greek string (which may contain iota subscript ᾳ, ῃ, ῳ)
   * into vowel-centered nuclei: [{ start, end, text, hasIotaSub, isDiphthong }] */
  function extractNuclei(word) {
    const chars = Array.from(word);
    const nuclei = [];
    let i = 0;

    while (i < chars.length) {
      const ch = chars[i];
      const nfd = ch.normalize('NFD');
      const base = nfd[0];
      const hasIota = nfd.includes(COMB_IOTA);

      if (!isVowel(base)) {
        i += 1;
        continue;
      }

      // Check diphthong if current char has no iota subscript
      if (!hasIota && i + 1 < chars.length) {
        const nextNfd = chars[i + 1].normalize('NFD');
        const nextBase = nextNfd[0];
        const nextHasIota = nextNfd.includes(COMB_IOTA);
        const pair = base + nextBase;
        if (!nextHasIota && isVowel(nextBase) && TRUE_DIPHTHONGS.has(pair)) {
          nuclei.push({
            start: i,
            end: i + 2,
            text: pair,
            hasIotaSub: false,
            isDiphthong: true
          });
          i += 2;
          continue;
        }
      }

      nuclei.push({
        start: i,
        end: i + 1,
        text: ch,
        hasIotaSub: hasIota,
        isDiphthong: false
      });
      i += 1;
    }

    return nuclei;
  }

  /* Place accent ('acute' | 'circumflex') on nuclei[idx] */
  function placeAccentOnNucleus(word, nuclei, idx, kind) {
    if (idx < 0 || idx >= nuclei.length) return word;
    const chars = Array.from(word);
    const nuc = nuclei[idx];
    const targetPos = nuc.isDiphthong ? nuc.start + 1 : nuc.start;
    const mark = kind === 'circumflex' ? COMB_CIRC : COMB_ACUTE;
    chars[targetPos] = (chars[targetPos] + mark).normalize('NFC');
    return chars.join('');
  }

  /* Place breathing mark on the initial vowel/diphthong (or rough on initial ρ) */
  function applyBreathing(word, breathing) {
    if (!word) return word;
    const chars = Array.from(word);
    const firstNfd = chars[0].normalize('NFD');
    const firstBase = firstNfd[0];

    if (firstBase === 'ρ') {
      chars[0] = (chars[0] + COMB_ROUGH).normalize('NFC');
      return chars.join('');
    }
    if (!isVowel(firstBase)) return word;

    const mark = breathing === 'rough' ? COMB_ROUGH : COMB_SMOOTH;
    const nuclei = extractNuclei(word);
    if (!nuclei.length || nuclei[0].start !== 0) return word;
    const targetPos = nuclei[0].isDiphthong ? nuclei[0].start + 1 : nuclei[0].start;
    chars[targetPos] = (chars[targetPos] + mark).normalize('NFC');
    return chars.join('');
  }

  /* Determine whether a nucleus is prosodically long for accent placement */
  function isNucleusLong(nuc, idx, total, opts) {
    const base = stripToBase(nuc.text);
    const isFinal = idx === total - 1;
    if (nuc.hasIotaSub) return true;
    if (LONG_VOWELS.has(base)) return true;

    if (nuc.isDiphthong) {
      if (isFinal && (base === 'αι' || base === 'οι') && !(opts && opts.finalAiOiLong)) {
        // Check if word actually ends in -αι / -οι (not -αις, -οιν, -αιτ, etc.)
        if (opts && opts.wordEndsInAiOi) return false;
      }
      return true;
    }

    // Dichronic single vowel (α, ι, υ)
    if (base === 'α' || base === 'ι' || base === 'υ') {
      if (opts && opts.longNuclei && opts.longNuclei.has(idx)) return true;
    }
    return false;
  }

  function endsWithBareAiOi(word) {
    const plain = stripToBase(word);
    return plain.endsWith('αι') || plain.endsWith('οι');
  }

  /* Apply recessive accent (with optional overrides for fixed/contracted forms)
   * opts:
   *  - breathing: 'smooth' | 'rough'
   *  - longIndicesFromEnd: array of 0-based indices from last nucleus that are long dichronics
   *  - fixedFromEnd: number (0 = ultima, 1 = penult, 2 = antepenult)
   *  - fixedKind: 'acute' | 'circumflex'
   *  - finalAiOiLong: boolean
   */
  function accentAndBreathe(rawWord, opts) {
    opts = opts || {};
    const breathing = opts.breathing || 'smooth';
    const nuclei = extractNuclei(rawWord);
    const n = nuclei.length;
    if (n === 0) return rawWord;

    const longNuclei = new Set();
    if (opts.longIndicesFromEnd) {
      opts.longIndicesFromEnd.forEach(function (offset) {
        const idx = n - 1 - offset;
        if (idx >= 0 && idx < n) longNuclei.add(idx);
      });
    }

    const lengthOpts = {
      longNuclei: longNuclei,
      finalAiOiLong: !!opts.finalAiOiLong,
      wordEndsInAiOi: endsWithBareAiOi(rawWord)
    };

    const ultimaLong = isNucleusLong(nuclei[n - 1], n - 1, n, lengthOpts);
    let targetIdx;
    let accentKind = 'acute';

    if (typeof opts.fixedFromEnd === 'number') {
      targetIdx = Math.max(0, n - 1 - opts.fixedFromEnd);
      if (opts.fixedKind) {
        accentKind = opts.fixedKind;
      } else if (targetIdx === n - 2) {
        const penultLong = isNucleusLong(nuclei[targetIdx], targetIdx, n, lengthOpts);
        accentKind = penultLong && !ultimaLong ? 'circumflex' : 'acute';
      }
    } else {
      // Standard Greek recessive verb accent
      if (n === 1) {
        targetIdx = 0;
        const onlyLong = isNucleusLong(nuclei[0], 0, n, lengthOpts);
        accentKind = opts.monosyllableCircumflex && onlyLong ? 'circumflex' : 'acute';
      } else if (n === 2) {
        targetIdx = 0;
        const penultLong = isNucleusLong(nuclei[0], 0, n, lengthOpts);
        accentKind = penultLong && !ultimaLong ? 'circumflex' : 'acute';
      } else {
        targetIdx = ultimaLong ? n - 2 : n - 3;
        accentKind = 'acute';
      }
    }

    // Apply breathing first so combining order follows Unicode canonical combining classes
    // (breathing 214? No, breathing is 0x0313/0x0314 class 230, acute/circ class 230:
    //  putting breathing BEFORE accent produces standard NFC precomposed Greek letters!)
    let out = applyBreathing(rawWord, breathing);
    const updatedNuclei = extractNuclei(out);
    out = placeAccentOnNucleus(out, updatedNuclei, targetIdx, accentKind);
    return out.normalize('NFC');
  }

  /* ======================== AUGMENT & REDUPLICATION ======================== */

  function applyTemporalAugment(stem, verb, rules) {
    if (verb.augmentOverride) {
      // e.g. ἐάω → εἰάω
      const rest = stem.slice(1);
      rules.push({
        code: 'augment-override',
        label: 'Attic augment: ' + stem[0] + ' → ' + verb.augmentOverride + ' (' + verb.lemma + ')'
      });
      return { stem: verb.augmentOverride + rest, isLongInitial: true };
    }

    const first2 = stem.slice(0, 2);
    if (first2 === 'αι') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: αι → ῃ' });
      return { stem: 'ῃ' + stem.slice(2), isLongInitial: true };
    }
    if (first2 === 'αυ') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: αυ → ηυ' });
      return { stem: 'ηυ' + stem.slice(2), isLongInitial: true };
    }
    if (first2 === 'οι') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: οι → ῳ' });
      return { stem: 'ῳ' + stem.slice(2), isLongInitial: true };
    }
    if (first2 === 'ει' || first2 === 'ευ' || first2 === 'ηυ' || first2 === 'ου') {
      rules.push({ code: 'augment-unchanged', label: 'Diphthong ' + first2 + ' remains unchanged in augment' });
      return { stem: stem, isLongInitial: true };
    }

    const first = stem[0];
    if (first === 'α') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: α → η' });
      return { stem: 'η' + stem.slice(1), isLongInitial: true };
    }
    if (first === 'ε') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: ε → η' });
      return { stem: 'η' + stem.slice(1), isLongInitial: true };
    }
    if (first === 'ο') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: ο → ω' });
      return { stem: 'ω' + stem.slice(1), isLongInitial: true };
    }
    if (first === 'ι' || first === 'υ') {
      rules.push({ code: 'augment-temporal', label: 'Temporal augment: ' + first + ' lengthens (' + first + ' → ' + first + '̄)' });
      return { stem: stem, isLongInitial: true };
    }
    // Already long (η, ω)
    return { stem: stem, isLongInitial: true };
  }

  function applyAugment(stem, verb, rules) {
    const first = stem[0];
    if (isVowel(first) || first === 'ᾳ' || first === 'ῃ' || first === 'ῳ') {
      return applyTemporalAugment(stem, verb, rules);
    }
    if (first === 'ρ') {
      rules.push({ code: 'augment-rho', label: 'Syllabic augment before ρ doubles consonant: ἐρρ-' });
      return { stem: 'ερρ' + stem.slice(1), isLongInitial: false };
    }
    rules.push({ code: 'augment-syllabic', label: 'Syllabic augment: ἐ- prefix' });
    return { stem: 'ε' + stem, isLongInitial: false };
  }

  function isVowelInitial(stem) {
    const c = stripToBase(stem[0] || '');
    return isVowel(c);
  }

  /* Returns { stem, isAugmented } */
  function applyReduplication(stem, verb, rules) {
    const first = stem[0];
    const second = stem[1] || '';

    // Vowel initial → temporal augment
    if (isVowelInitial(stem)) {
      const aug = applyTemporalAugment(stem, verb, rules);
      return { stem: aug.stem, alreadyAugmented: true };
    }

    // Double consonants (ζ, ξ, ψ) or ρ → syllabic augment ἐ-
    if (first === 'ζ' || first === 'ξ' || first === 'ψ' || first === 'ρ') {
      const aug = applyAugment(stem, verb, rules);
      rules.push({
        code: 'redup-as-augment',
        label: 'Initial ' + first + ' takes ἐ- instead of reduplication'
      });
      return { stem: aug.stem, alreadyAugmented: true };
    }

    // Two consonants: reduplicate only if mute + liquid (except γν, etc.)
    const twoConsonants = !isVowel(second);
    const isMutePlusLiquid = MUTES.has(first) && LIQUIDS.has(second) && !(first === 'γ' && second === 'ν');
    if (twoConsonants && !isMutePlusLiquid) {
      rules.push({
        code: 'redup-cluster',
        label: 'Initial cluster ' + first + second + ' takes ἐ- instead of reduplication'
      });
      return { stem: 'ε' + stem, alreadyAugmented: true };
    }

    // Aspirate dissimilation (Grassmann's Law): φ→π, θ→τ, χ→κ
    if (ASPIRATES_MAP[first]) {
      const unasp = ASPIRATES_MAP[first];
      rules.push({
        code: 'redup-grassmann',
        label: 'Reduplication with Grassmann’s Law: ' + first + ' → ' + unasp + 'ε-' + first
      });
      return { stem: unasp + 'ε' + stem, alreadyAugmented: false };
    }

    rules.push({
      code: 'redup-regular',
      label: 'Reduplication: ' + first + 'ε- prefix'
    });
    return { stem: first + 'ε' + stem, alreadyAugmented: false };
  }

  /* ======================== PURE CONTRACT HELPERS ======================== */

  function contractVowelPair(stemVowel, ending, rules, contextLabel) {
    const m = ending.match(/^([αεηοιυωᾳῃῳ]+)(.*)$/);
    if (!m) return { result: stemVowel + ending, contractedNucleusFromEnd: null };
    const endVowels = m[1];
    const rest = m[2];

    // Special Attic rule: α + ειν → ᾶν (no iota subscript), ο + ειν → οῦν
    if (contextLabel === 'infinitive') {
      if (stemVowel === 'α' && endVowels === 'ει' && rest === 'ν') {
        rules.push({
          code: 'contract-inf-alpha',
          label: 'Contract (-άω infinitive): α + ειν → ᾶν (no iota subscript)'
        });
        return { result: 'αν', isContracted: true, contractedFromEnd: 0, forceKind: 'circumflex' };
      }
      if (stemVowel === 'ο' && endVowels === 'ει' && rest === 'ν') {
        rules.push({
          code: 'contract-inf-omicron',
          label: 'Contract (-όω infinitive): ο + ειν → οῦν'
        });
        return { result: 'ουν', isContracted: true, contractedFromEnd: 0, forceKind: 'circumflex' };
      }
    }

    let table = CONTRACT_EPSILON;
    if (stemVowel === 'α') table = CONTRACT_ALPHA;
    else if (stemVowel === 'ο') table = CONTRACT_OMICRON;

    const contracted = table[endVowels];
    if (!contracted) {
      return { result: stemVowel + ending, isContracted: false };
    }

    const displayOut = (stemVowel === 'α' && (endVowels === 'ε' || endVowels === 'η' || endVowels === 'α'))
      ? 'ᾱ' : contracted;

    rules.push({
      code: 'contract-' + stemVowel,
      label: (contextLabel === 'liquid-future' ? 'Liquid future contraction: ' : 'Attic contraction: ')
        + stemVowel + ' + ' + endVowels + ' → ' + displayOut
    });

    const outWord = contracted + rest;
    const restNuclei = extractNuclei(rest).length;
    return {
      result: outWord,
      isContracted: true,
      contractedFromEnd: restNuclei, // index from end of the contracted syllable
      contractedIsLong: true
    };
  }

  /* ======================== TENSE-SIGN LENGTHENING (PURE) ======================== */

  function lengthenPureStem(stem, verb, rules) {
    const last = stem[stem.length - 1];
    if (last === 'α') {
      if (verb.isPureAlpha) {
        rules.push({
          code: 'pure-alpha-long',
          label: 'Pure α after ε, ι, or ρ lengthens to ᾱ before tense sign'
        });
        return { stem: stem, isLongPenult: true }; // remains α (long ᾱ)
      }
      rules.push({
        code: 'pure-alpha-eta',
        label: 'Contract stem vowel α lengthens to η before tense sign'
      });
      return { stem: stem.slice(0, -1) + 'η', isLongPenult: true };
    }
    if (last === 'ε') {
      rules.push({
        code: 'pure-epsilon-eta',
        label: 'Contract stem vowel ε lengthens to η before tense sign'
      });
      return { stem: stem.slice(0, -1) + 'η', isLongPenult: true };
    }
    if (last === 'ο') {
      rules.push({
        code: 'pure-omicron-omega',
        label: 'Contract stem vowel ο lengthens to ω before tense sign'
      });
      return { stem: stem.slice(0, -1) + 'ω', isLongPenult: true };
    }
    return { stem: stem, isLongPenult: (verb.vowelLength && verb.vowelLength.future === 'long') };
  }

  /* ======================== MUTE & LIQUID EUPHONY ======================== */

  function getMuteGroup(ch) {
    if (LABIALS.has(ch)) return 'labial';
    if (PALATALS.has(ch)) return 'palatal';
    if (LINGUALS.has(ch)) return 'lingual';
    return null;
  }

  function joinStemAndEnding(stem, ending, verb, rules) {
    const last = stem[stem.length - 1];
    const prev = stem.length >= 2 ? stem[stem.length - 2] : '';
    const base = stem.slice(0, -1);
    const muteGroup = getMuteGroup(last);

    /* ---------- MUTE VERBS ---------- */
    if (muteGroup) {
      // + σ (Future, 1st Aorist A/M, Pf. M/P 2sg)
      if (ending.startsWith('σθ')) {
        // Pf. M/P 2pl (-σθε), Inf. (-σθαι): internal σ drops between consonants
        if (muteGroup === 'labial') {
          rules.push({
            code: 'mute-labial-sth',
            label: 'Mute Labial (' + last + ') + σθ → φθ (σ drops, labial aspirates)'
          });
          return base + 'φθ' + ending.slice(2);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-sth',
            label: 'Mute Palatal (' + last + ') + σθ → χθ (σ drops, palatal aspirates)'
          });
          return base + 'χθ' + ending.slice(2);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-sth',
            label: 'Mute Lingual (' + last + ') + σθ → σθ (lingual drops before σ)'
          });
          return base + 'σθ' + ending.slice(2);
        }
      }

      if (ending.startsWith('σ')) {
        if (muteGroup === 'labial') {
          rules.push({
            code: 'mute-labial-sigma',
            label: 'Mute Labial (' + last + ') + σ → ψ'
          });
          return base + 'ψ' + ending.slice(1);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-sigma',
            label: 'Mute Palatal (' + last + ') + σ → ξ'
          });
          return base + 'ξ' + ending.slice(1);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-sigma',
            label: 'Mute Lingual (' + last + ') + σ → σ (lingual drops)'
          });
          return base + 'σ' + ending.slice(1);
        }
      }

      // + μ (Pf. M/P 1sg, 1pl, Plpf. M/P 1sg, 1pl)
      if (ending.startsWith('μ')) {
        if (muteGroup === 'labial') {
          if (prev === 'μ') {
            // πέμπω: μπ + μ → μμ (avoid triple μ)
            rules.push({
              code: 'mute-labial-mu-cluster',
              label: 'Mute Labial cluster (μ' + last + ') + μ → μμ (simplified)'
            });
            return base + 'μ' + ending.slice(1);
          }
          rules.push({
            code: 'mute-labial-mu',
            label: 'Mute Labial (' + last + ') + μ → μμ'
          });
          return base + 'μμ' + ending.slice(1);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-mu',
            label: 'Mute Palatal (' + last + ') + μ → γμ'
          });
          return base + 'γμ' + ending.slice(1);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-mu',
            label: 'Mute Lingual (' + last + ') + μ → σμ'
          });
          return base + 'σμ' + ending.slice(1);
        }
      }

      // + τ (Pf. M/P 3sg, Plpf. M/P 3sg)
      if (ending.startsWith('τ')) {
        if (muteGroup === 'labial') {
          rules.push({
            code: 'mute-labial-tau',
            label: 'Mute Labial (' + last + ') + τ → πτ'
          });
          return base + 'πτ' + ending.slice(1);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-tau',
            label: 'Mute Palatal (' + last + ') + τ → κτ'
          });
          return base + 'κτ' + ending.slice(1);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-tau',
            label: 'Mute Lingual (' + last + ') + τ → στ'
          });
          return base + 'στ' + ending.slice(1);
        }
      }

      // + θ (1st Aor. Pass., Fut. Pass.)
      if (ending.startsWith('θ')) {
        if (muteGroup === 'labial') {
          rules.push({
            code: 'mute-labial-theta',
            label: 'Mute Labial (' + last + ') + θ → φθ'
          });
          return base + 'φθ' + ending.slice(1);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-theta',
            label: 'Mute Palatal (' + last + ') + θ → χθ'
          });
          return base + 'χθ' + ending.slice(1);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-theta',
            label: 'Mute Lingual (' + last + ') + θ → σθ'
          });
          return base + 'σθ' + ending.slice(1);
        }
      }

      // + κ (1st Perfect Active)
      if (ending.startsWith('κ')) {
        if (muteGroup === 'labial') {
          rules.push({
            code: 'mute-labial-kappa',
            label: 'Mute Labial (' + last + ') aspirates in 1st Perfect Active → φ'
          });
          return base + 'φ' + ending.slice(1);
        }
        if (muteGroup === 'palatal') {
          rules.push({
            code: 'mute-palatal-kappa',
            label: 'Mute Palatal (' + last + ') aspirates in 1st Perfect Active → χ'
          });
          return base + 'χ' + ending.slice(1);
        }
        if (muteGroup === 'lingual') {
          rules.push({
            code: 'mute-lingual-kappa',
            label: 'Mute Lingual (' + last + ') drops before -κα'
          });
          return base + 'κ' + ending.slice(1);
        }
      }
    }

    /* ---------- LIQUID VERBS ---------- */
    if (LIQUIDS.has(last)) {
      if (ending.startsWith('σθ')) {
        // After liquid consonant, internal σ drops: ἤγγελθε, ἔσταλθε, ἔσπαρθε, πέφανθε
        rules.push({
          code: 'liquid-sth',
          label: 'Liquid (' + last + ') + σθ → ' + last + 'θ (σ drops after consonant)'
        });
        return stem + 'θ' + ending.slice(2);
      }
      if (last === 'ν' && ending.startsWith('μ')) {
        // φαίνω → πέφασμαι
        rules.push({
          code: 'liquid-nu-mu',
          label: 'Liquid ν + μ → σμ (Attic Perfect M/P)'
        });
        return base + 'σμ' + ending.slice(1);
      }
    }

    return stem + ending;
  }

  /* Compensatory lengthening of the last stem vowel for liquid 1st Aorist A/M */
  function lengthenLiquidAoristStem(stem, verb, rules) {
    if (verb.overrides && verb.overrides.liquidAoristAlphaToEta) {
      const idx = stem.lastIndexOf('α');
      if (idx !== -1) {
        rules.push({
          code: 'liquid-aor-alpha-eta',
          label: 'Liquid 1st Aorist: σ drops, stem vowel lengthens α → η'
        });
        return stem.slice(0, idx) + 'η' + stem.slice(idx + 1);
      }
    }

    const chars = Array.from(stem);
    for (let i = chars.length - 1; i >= 0; i--) {
      const ch = chars[i];
      if (!isVowel(ch)) continue;
      if (ch === 'ε') {
        chars[i] = 'ει';
        rules.push({
          code: 'liquid-aor-e-ei',
          label: 'Liquid 1st Aorist: σ drops, stem vowel lengthens ε → ει'
        });
        return chars.join('');
      }
      if (ch === 'α') {
        const prev = i > 0 ? chars[i - 1] : '';
        if (prev === 'ε' || prev === 'ι' || prev === 'ρ') {
          rules.push({
            code: 'liquid-aor-a-long',
            label: 'Liquid 1st Aorist: σ drops, stem vowel lengthens α → ᾱ (after ε, ι, ρ)'
          });
          return stem;
        }
        chars[i] = 'η';
        rules.push({
          code: 'liquid-aor-a-eta',
          label: 'Liquid 1st Aorist: σ drops, stem vowel lengthens α → η'
        });
        return chars.join('');
      }
      if (ch === 'ι' || ch === 'υ') {
        rules.push({
          code: 'liquid-aor-' + ch,
          label: 'Liquid 1st Aorist: σ drops, stem vowel lengthens ' + ch + ' → ' + ch + '̄'
        });
        return stem;
      }
      break;
    }
    return stem;
  }

  /* Liquid monosyllabic ε → α ablaut (στέλλω → σταλ, σπείρω → σπαρ) */
  function applyLiquidPerfectStem(verb, rules) {
    let stem = verb.root;
    if (verb.dropsNuInPerfect && stem.endsWith('ν')) {
      rules.push({
        code: 'liquid-nu-drop',
        label: 'Liquid ν drops before κ, μ, τ, θ (' + verb.lemma + ')'
      });
      return stem.slice(0, -1);
    }
    if (verb.monosyllabicLiquid) {
      const idx = stem.lastIndexOf('ε');
      if (idx !== -1) {
        rules.push({
          code: 'liquid-ablaut-e-a',
          label: 'Monosyllabic liquid stem ablaut: ε → α'
        });
        stem = stem.slice(0, idx) + 'α' + stem.slice(idx + 1);
      }
    }
    return stem;
  }

  /* ======================== ENDING TABLES ======================== */

  const ENDINGS = {
    presIndAct:  ['ω', 'εις', 'ει', 'ομεν', 'ετε', 'ουσι'],
    presIndMid:  ['ομαι', 'ει', 'εται', 'ομεθα', 'εσθε', 'ονται'],
    presIndMidAlt2: 'ῃ',

    impfIndAct:  ['ον', 'ες', 'ε', 'ομεν', 'ετε', 'ον'],
    impfIndMid:  ['ομην', 'ου', 'ετο', 'ομεθα', 'εσθε', 'οντο'],

    aor1IndAct:  ['α', 'ας', 'ε', 'αμεν', 'ατε', 'αν'],
    aor1IndMid:  ['αμην', 'ω', 'ατο', 'αμεθα', 'ασθε', 'αντο'],

    pfIndAct:    ['α', 'ας', 'ε', 'αμεν', 'ατε', 'ασι'],
    plpfIndAct:  ['η', 'ης', 'ει', 'εμεν', 'ετε', 'εσαν'],
    plpfIndActAlt: ['ειν', 'εις', 'ει', 'εμεν', 'ετε', 'εσαν'],

    pfIndMP:     ['μαι', 'σαι', 'ται', 'μεθα', 'σθε', 'νται'],
    plpfIndMP:   ['μην', 'σο', 'το', 'μεθα', 'σθε', 'ντο'],

    aorPassInd:  ['ην', 'ης', 'η', 'ημεν', 'ητε', 'ησαν'],
    aorPassSubj: ['ω', 'ῃς', 'ῃ', 'ωμεν', 'ητε', 'ωσι'],

    subjAct:     ['ω', 'ῃς', 'ῃ', 'ωμεν', 'ητε', 'ωσι'],
    subjMid:     ['ωμαι', 'ῃ', 'ηται', 'ωμεθα', 'ησθε', 'ωνται'],

    // Imperative indices: 2sg=1, 3sg=2, 2pl=4, 3pl=5
    presImpvAct: { 1: 'ε', 2: 'ετω', 4: 'ετε', 5: 'οντων' },
    presImpvMid: { 1: 'ου', 2: 'εσθω', 4: 'εσθε', 5: 'εσθων' },
    aor1ImpvAct: { 1: 'ον', 2: 'ατω', 4: 'ατε', 5: 'αντων' },
    aor1ImpvMid: { 1: 'αι', 2: 'ασθω', 4: 'ασθε', 5: 'ασθων' },
    aorPassImpv1: { 1: 'ητι', 2: 'ητω', 4: 'ητε', 5: 'εντων' },
    aorPassImpv2: { 1: 'ηθι', 2: 'ητω', 4: 'ητε', 5: 'εντων' }
  };

  /* Movable ν helper for 3sg -ε(ν) / 3pl -σι(ν) */
  function withMovableNu(form, tense, voice, mood, pnIndex) {
    const plain = stripToBase(form);
    if (mood === 'indicative') {
      // 3pl -σι(ν): Present/Future Act., Perfect Act.
      if (pnIndex === 5 && voice === 'active' && (tense === 'present' || tense === 'future' || tense === 'perfect')) {
        if (plain.endsWith('σι')) return [form + 'ν'];
      }
      // 3sg -ε(ν): Imperfect Act., 1st/2nd Aorist Act., Perfect Act.
      if (pnIndex === 2 && voice === 'active' && (tense === 'imperfect' || tense === 'aorist' || tense === 'perfect')) {
        if (plain.endsWith('ε')) return [form + 'ν'];
      }
      // 3sg Pluperfect Act. -ει(ν)
      if (pnIndex === 2 && voice === 'active' && tense === 'pluperfect') {
        if (plain.endsWith('ει')) return [form + 'ν'];
      }
    }
    if (mood === 'subjunctive' && pnIndex === 5 && voice === 'active' && plain.endsWith('σι')) {
      return [form + 'ν'];
    }
    return [];
  }

  /* Periphrastic 3pl Pf./Plpf. M/P participle stem helper (masculine nom. pl. -μένοι) */
  function buildPeriphrastic3pl(perfMPStem, verb, isPluperfect, rules) {
    const dummyRules = [];
    const partBase = joinStemAndEnding(perfMPStem, 'μενοι', verb, dummyRules);
    dummyRules.forEach(function (r) { rules.push(r); });
    const part = accentAndBreathe(partBase, {
      breathing: verb.initialBreathing || 'smooth',
      fixedFromEnd: 1,
      fixedKind: 'acute' // -μένοι always paroxytone!
    });
    const copula = isPluperfect ? 'ἦσαν' : 'εἰσί';
    rules.push({
      code: 'pf-mp-periphrasis',
      label: 'Consonant stem 3rd pl. Pf./Plpf. M/P uses periphrasis (-μένοι ' + (isPluperfect ? 'ἦσαν' : 'εἰσί(ν)') + ')'
    });
    const alt = isPluperfect ? [] : [part + ' εἰσίν'];
    return { form: part + ' ' + copula, alternateForms: alt };
  }

  /* Helper: check whether a slot exists for this verb */
  function isSlotAvailable(verb, mood, tense, voice, pnIndex) {
    if (verb.availableVoices && verb.availableVoices.indexOf(voice) === -1) return false;
    const missing = verb.missingTenses || [];
    if (missing.indexOf(tense + ':' + voice) !== -1) return false;
    if (missing.indexOf(mood + ':' + tense + ':' + voice) !== -1) return false;

    if (mood === 'indicative') {
      return pnIndex >= 0 && pnIndex <= 5;
    }
    if (mood === 'subjunctive') {
      if (tense !== 'present' && tense !== 'aorist') return false;
      return pnIndex >= 0 && pnIndex <= 5;
    }
    if (mood === 'imperative') {
      if (tense !== 'present' && tense !== 'aorist') return false;
      return pnIndex === 1 || pnIndex === 2 || pnIndex === 4 || pnIndex === 5;
    }
    if (mood === 'infinitive') {
      return ['present', 'future', 'aorist', 'perfect'].indexOf(tense) !== -1;
    }
    return false;
  }

  /* Contract a verb stem ending in α/ε/ο with an ending, then apply Attic contraction accent */
  function buildContractedForm(stemBeforeVowel, contractVowel, ending, breathing, opts, rules) {
    const context = opts.context || 'present';
    const c = contractVowelPair(contractVowel, ending, rules, context);
    if (!c.isContracted) {
      return accentAndBreathe(c.result, { breathing: breathing });
    }

    const fullRaw = stemBeforeVowel + c.result;
    const nuclei = extractNuclei(fullRaw);
    const n = nuclei.length;
    const contractedIdx = n - 1 - c.contractedFromEnd;

    // Determine where the UNcontracted recessive accent would have fallen
    const uncontractedRaw = stemBeforeVowel + contractVowel + ending;
    const uNuclei = extractNuclei(uncontractedRaw);
    const uN = uNuclei.length;
    const uUltimaLong = isNucleusLong(uNuclei[uN - 1], uN - 1, uN, {
      wordEndsInAiOi: endsWithBareAiOi(uncontractedRaw),
      finalAiOiLong: !!opts.finalAiOiLong
    });
    const uAccentIdx = uN <= 2 ? 0 : (uUltimaLong ? uN - 2 : uN - 3);
    const stemVowelPos = uNuclei.length - 1 - extractNuclei(ending).length;

    let accentOpts = { breathing: breathing };
    if (c.forceKind) {
      accentOpts.fixedFromEnd = c.contractedFromEnd;
      accentOpts.fixedKind = c.forceKind;
    } else if (opts.forceContractedFromEnd !== undefined) {
      accentOpts.fixedFromEnd = opts.forceContractedFromEnd;
      accentOpts.fixedKind = opts.forceContractedKind || 'circumflex';
    } else if (uAccentIdx < stemVowelPos) {
      // Uncontracted accent precedes the contracted pair → stays on same syllable
      const distFromEnd = (uN - 1) - uAccentIdx - 1; // shifted down by 1 merged syllable
      // Actually calculate directly from left index:
      accentOpts.fixedFromEnd = (n - 1) - uAccentIdx;
      accentOpts.fixedKind = 'acute';
      // Ensure circumflex if that happens to be penult long + ultima short
      const ultimaLong = isNucleusLong(nuclei[n - 1], n - 1, n, {
        wordEndsInAiOi: endsWithBareAiOi(fullRaw),
        finalAiOiLong: !!opts.finalAiOiLong
      });
      if (uAccentIdx === n - 2 && isNucleusLong(nuclei[uAccentIdx], uAccentIdx, n, {
        wordEndsInAiOi: endsWithBareAiOi(fullRaw),
        finalAiOiLong: !!opts.finalAiOiLong
      }) && !ultimaLong) {
        accentOpts.fixedKind = 'circumflex';
      }
      // If law of limitation pulls it onto the contracted syllable
      if (ultimaLong && uAccentIdx < n - 2) {
        accentOpts.fixedFromEnd = 1;
        accentOpts.fixedKind = 'acute';
      }
    } else if (uAccentIdx === stemVowelPos) {
      // Accent was on the first vowel of the contraction → CIRCUMFLEX!
      // Exception: if ultima is long, Attic uses ACUTE on the penult (e.g. ἐτιμώμην, τιμῶμαι?
      // Wait: -αι in τιμῶμαι is short → circumflex! -ην in ἐτιμώμην is long → acute!)
      const ultimaLong = contractedIdx === n - 1
        ? false
        : isNucleusLong(nuclei[n - 1], n - 1, n, {
            wordEndsInAiOi: endsWithBareAiOi(fullRaw),
            finalAiOiLong: !!opts.finalAiOiLong
          });
      accentOpts.fixedFromEnd = c.contractedFromEnd;
      accentOpts.fixedKind = ultimaLong ? 'acute' : 'circumflex';
    } else if (uAccentIdx === stemVowelPos + 1) {
      // Accent was on the second vowel of the contraction → ACUTE
      accentOpts.fixedFromEnd = c.contractedFromEnd;
      accentOpts.fixedKind = 'acute';
    } else {
      accentOpts.fixedFromEnd = (n - 1) - (uAccentIdx - 1);
      accentOpts.fixedKind = 'acute';
    }

    return accentAndBreathe(fullRaw, accentOpts);
  }

  /* ======================== MAIN CONJUGATOR ======================== */

  /* personNumber index:
   *  0 = 1st sg., 1 = 2nd sg., 2 = 3rd sg., 3 = 1st pl., 4 = 2nd pl., 5 = 3rd pl.
   */
  function conjugate(verb, spec) {
    if (typeof verb === 'string') verb = GD.VERB_MAP[verb];
    if (!verb) return null;

    const mood = spec.mood || 'indicative';
    const tense = spec.tense;
    const voice = spec.voice;
    const pn = typeof spec.personNumber === 'number' ? spec.personNumber : 0;

    if (!isSlotAvailable(verb, mood, tense, voice, pn)) return null;

    const rules = [];
    const breathing = verb.initialBreathing || 'smooth';
    const overrides = verb.overrides || {};
    const vLen = verb.vowelLength || {};
    const isContract = verb.subclass === 'pure-contract';
    const isPure = verb.class === 'pure';
    const isMute = verb.class === 'mute';
    const isLiquid = verb.class === 'liquid';
    const char = verb.characteristic;

    let form = '';
    let alternateForms = [];
    let stemUsed = verb.root;
    let tenseSign = '';
    let endingUsed = '';

    /* ------------------- 1. PRESENT SYSTEM ------------------- */
    if (tense === 'present' || tense === 'imperfect') {
      const presStem = verb.presentStem || verb.root;
      stemUsed = presStem;

      let workStem = presStem;
      if (tense === 'imperfect') {
        const aug = applyAugment(presStem, verb, rules);
        workStem = aug.stem;
      }

      const isActive = voice === 'active';
      let ending = '';
      if (mood === 'indicative') {
        if (tense === 'present') {
          ending = isActive ? ENDINGS.presIndAct[pn] : ENDINGS.presIndMid[pn];
        } else {
          ending = isActive ? ENDINGS.impfIndAct[pn] : ENDINGS.impfIndMid[pn];
        }
      } else if (mood === 'subjunctive') {
        ending = isActive ? ENDINGS.subjAct[pn] : ENDINGS.subjMid[pn];
      } else if (mood === 'imperative') {
        ending = isActive ? ENDINGS.presImpvAct[pn] : ENDINGS.presImpvMid[pn];
      } else if (mood === 'infinitive') {
        ending = isActive ? 'ειν' : 'εσθαι';
      }
      endingUsed = ending;

      if (isContract) {
        const base = workStem.slice(0, -1);
        const cv = workStem[workStem.length - 1];
        const ctx = mood === 'infinitive' ? 'infinitive' : 'present';
        form = buildContractedForm(base, cv, ending, breathing, { context: ctx }, rules);

        // Alternate 2sg Pres. Mid./Pass. -ει / -ῃ
        if (mood === 'indicative' && tense === 'present' && !isActive && pn === 1) {
          const altRules = [];
          const alt = buildContractedForm(base, cv, 'ῃ', breathing, { context: 'present' }, altRules);
          if (alt !== form) alternateForms.push(alt);
        }
      } else {
        const raw = workStem + ending;
        const longFromEnd = (vLen.present === 'long' && extractNuclei(ending).length === 1) ? [1] : [];
        form = accentAndBreathe(raw, {
          breathing: breathing,
          longIndicesFromEnd: longFromEnd
        });
        if (mood === 'indicative' && tense === 'present' && !isActive && pn === 1) {
          alternateForms.push(accentAndBreathe(workStem + 'ῃ', {
            breathing: breathing,
            longIndicesFromEnd: longFromEnd
          }));
        }
      }

      if (mood !== 'infinitive') {
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      }
    }

    /* ------------------- 2. FUTURE ACTIVE & MIDDLE ------------------- */
    else if (tense === 'future' && (voice === 'active' || voice === 'middle')) {
      const isActive = voice === 'active';
      const ending = mood === 'infinitive'
        ? (isActive ? 'ειν' : 'εσθαι')
        : (isActive ? ENDINGS.presIndAct[pn] : ENDINGS.presIndMid[pn]);
      endingUsed = ending;

      if (isLiquid) {
        // Liquid future: rejects σ, contracts -έω → -ῶ / -έομαι → -οῦμαι on short root
        tenseSign = 'ε (no σ)';
        stemUsed = verb.root;
        rules.push({
          code: 'liquid-future',
          label: 'Liquid Future (' + char + '): rejects σ, adds contracted -έω → -ῶ / -έομαι → -οῦμαι'
        });
        const ctx = mood === 'infinitive' ? 'infinitive' : 'liquid-future';
        form = buildContractedForm(verb.root, 'ε', ending, breathing, { context: ctx }, rules);
        if (mood === 'indicative' && !isActive && pn === 1) {
          alternateForms.push(buildContractedForm(verb.root, 'ε', 'ῃ', breathing, { context: 'liquid-future' }, []));
        }
      } else {
        tenseSign = 'σ';
        let futStem = verb.root;
        if (isContract) {
          futStem = lengthenPureStem(futStem, verb, rules).stem;
        }
        stemUsed = futStem;
        const raw = joinStemAndEnding(futStem, 'σ' + ending, verb, rules);
        const longFromEnd = (vLen.future === 'long' && extractNuclei(ending).length === 1) ? [1] : [];
        form = accentAndBreathe(raw, {
          breathing: breathing,
          longIndicesFromEnd: longFromEnd
        });
        if (mood === 'indicative' && !isActive && pn === 1) {
          alternateForms.push(accentAndBreathe(joinStemAndEnding(futStem, 'σῃ', verb, []), {
            breathing: breathing,
            longIndicesFromEnd: longFromEnd
          }));
        }
      }

      if (mood !== 'infinitive') {
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      }
    }

    /* ------------------- 3. FUTURE PASSIVE ------------------- */
    else if (tense === 'future' && voice === 'passive') {
      const aorPassOv = overrides.aoristPassive;
      const is2nd = aorPassOv && aorPassOv.kind === '2nd';
      const baseStem = is2nd
        ? aorPassOv.stem
        : (overrides.aoristPassiveStem || (isContract
            ? lengthenPureStem(verb.root, verb, rules).stem
            : (isLiquid ? applyLiquidPerfectStem(verb, rules) : verb.root)));
      stemUsed = baseStem;

      const ending = mood === 'infinitive' ? 'εσθαι' : ENDINGS.presIndMid[pn];
      endingUsed = ending;

      if (is2nd) {
        tenseSign = 'ησ';
        rules.push({
          code: 'fut-pass-2nd',
          label: 'Future Passive from 2nd Aorist Passive stem: -ήσομαι'
        });
        form = accentAndBreathe(baseStem + 'ησ' + ending, { breathing: breathing });
        if (mood === 'indicative' && pn === 1) {
          alternateForms.push(accentAndBreathe(baseStem + 'ησῃ', { breathing: breathing }));
        }
      } else {
        tenseSign = 'θησ';
        const raw = joinStemAndEnding(baseStem, 'θησ' + ending, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
        if (mood === 'indicative' && pn === 1) {
          alternateForms.push(accentAndBreathe(joinStemAndEnding(baseStem, 'θησῃ', verb, []), { breathing: breathing }));
        }
      }
    }

    /* ------------------- 4. AORIST ACTIVE & MIDDLE ------------------- */
    else if (tense === 'aorist' && (voice === 'active' || voice === 'middle')) {
      const isActive = voice === 'active';
      const aorOv = overrides.aoristActiveMiddle;

      if (aorOv && aorOv.kind === '2nd') {
        // 2nd Aorist Active/Middle (e.g. ἔλιπον, ἤγαγον)
        tenseSign = '2nd (thematic)';
        let workStem = aorOv.stem;
        stemUsed = workStem;

        if (mood === 'indicative') {
          if (aorOv.alreadyAugmented) {
            workStem = aorOv.augmentPrefix + workStem.slice(1);
            rules.push({
              code: 'aor-2nd-attic-redup',
              label: 'Attic reduplicated 2nd Aorist with temporal augment (' + verb.lemma + ')'
            });
          } else {
            workStem = applyAugment(workStem, verb, rules).stem;
          }
          const ending = isActive ? ENDINGS.impfIndAct[pn] : ENDINGS.impfIndMid[pn];
          endingUsed = ending;
          form = accentAndBreathe(workStem + ending, { breathing: breathing });
        } else if (mood === 'subjunctive') {
          const ending = isActive ? ENDINGS.subjAct[pn] : ENDINGS.subjMid[pn];
          endingUsed = ending;
          form = accentAndBreathe(workStem + ending, { breathing: breathing });
        } else if (mood === 'imperative') {
          const ending = isActive ? ENDINGS.presImpvAct[pn] : ENDINGS.presImpvMid[pn];
          endingUsed = ending;
          const impvOpts = { breathing: breathing };
          if (!isActive && pn === 1) {
            // 2sg 2nd Aor. Mid. Impv. is always perispomenon -οῦ (λιποῦ, ἀγαγοῦ)
            impvOpts.fixedFromEnd = 0;
            impvOpts.fixedKind = 'circumflex';
          }
          form = accentAndBreathe(workStem + ending, impvOpts);
        } else if (mood === 'infinitive') {
          if (isActive) {
            endingUsed = 'ειν';
            form = accentAndBreathe(workStem + 'ειν', {
              breathing: breathing,
              fixedFromEnd: 0,
              fixedKind: 'circumflex' // λιπεῖν, ἀγαγεῖν
            });
          } else {
            endingUsed = 'εσθαι';
            form = accentAndBreathe(workStem + 'εσθαι', {
              breathing: breathing,
              fixedFromEnd: 1,
              fixedKind: 'acute' // λιπέσθαι, ἀγαγέσθαι
            });
          }
        }
      } else {
        // 1st Aorist Active/Middle
        let aorStem = verb.root;
        if (isContract) {
          aorStem = lengthenPureStem(aorStem, verb, rules).stem;
        } else if (isLiquid) {
          aorStem = lengthenLiquidAoristStem(aorStem, verb, rules);
        }
        stemUsed = aorStem;

        const sign = isLiquid ? '' : 'σ';
        tenseSign = isLiquid ? '∅ (liquid)' : 'σ';

        let workStem = aorStem;
        if (mood === 'indicative') {
          workStem = applyAugment(aorStem, verb, rules).stem;
        }

        let ending = '';
        if (mood === 'indicative') {
          ending = isActive ? ENDINGS.aor1IndAct[pn] : ENDINGS.aor1IndMid[pn];
        } else if (mood === 'subjunctive') {
          ending = isActive ? ENDINGS.subjAct[pn] : ENDINGS.subjMid[pn];
        } else if (mood === 'imperative') {
          ending = isActive ? ENDINGS.aor1ImpvAct[pn] : ENDINGS.aor1ImpvMid[pn];
        } else if (mood === 'infinitive') {
          ending = isActive ? 'αι' : 'ασθαι';
        }
        endingUsed = ending;

        const raw = joinStemAndEnding(workStem, sign + ending, verb, rules);
        const longPenult = (vLen.aorist === 'long' || isLiquid || isContract ||
          (isMute && (raw.includes('ψ') || raw.includes('ξ'))));
        const aOpts = { breathing: breathing };

        if (mood === 'infinitive' && isActive) {
          // 1st Aor. Act. Inf. ALWAYS accented on penult (λῦσαι, παιδεῦσαι, γράψαι)
          aOpts.fixedFromEnd = 1;
          aOpts.longIndicesFromEnd = vLen.aorist === 'long' ? [1] : [];
        } else if (mood === 'imperative' && isActive && pn === 1) {
          // λῦσον, τρῖψον, κρῖνον (circumflex if penult dichronic is long)
          aOpts.longIndicesFromEnd = vLen.aorist === 'long' ? [1] : [];
        } else if (mood === 'imperative' && !isActive && pn === 1) {
          // παίδευσαι (recessive), λῦσαι / τρῖψαι / κρῖναι (circumflex if 2 syllables + long penult)
          aOpts.longIndicesFromEnd = vLen.aorist === 'long' ? [1] : [];
        } else if (mood === 'infinitive' && !isActive && vLen.aorist === 'long') {
          aOpts.longIndicesFromEnd = [2];
        }

        form = accentAndBreathe(raw, aOpts);
      }

      if (mood !== 'infinitive') {
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      }
    }

    /* ------------------- 5. AORIST PASSIVE ------------------- */
    else if (tense === 'aorist' && voice === 'passive') {
      const aorPassOv = overrides.aoristPassive;
      const is2nd = aorPassOv && aorPassOv.kind === '2nd';
      const baseStem = is2nd
        ? aorPassOv.stem
        : (overrides.aoristPassiveStem || (isContract
            ? lengthenPureStem(verb.root, verb, rules).stem
            : (isLiquid ? applyLiquidPerfectStem(verb, rules) : verb.root)));
      stemUsed = baseStem;
      const sign = is2nd ? '' : 'θ';
      tenseSign = is2nd ? 'η (2nd pass.)' : 'θη';

      if (is2nd) {
        rules.push({
          code: 'aor-pass-2nd',
          label: '2nd Aorist Passive (-ην, no θ) on short/ablaut stem'
        });
      }

      let workStem = baseStem;
      if (mood === 'indicative') {
        workStem = applyAugment(baseStem, verb, rules).stem;
        endingUsed = ENDINGS.aorPassInd[pn];
        const raw = joinStemAndEnding(workStem, sign + endingUsed, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
      } else if (mood === 'subjunctive') {
        endingUsed = ENDINGS.aorPassSubj[pn];
        const raw = joinStemAndEnding(workStem, sign + endingUsed, verb, rules);
        form = accentAndBreathe(raw, {
          breathing: breathing,
          fixedFromEnd: (pn === 0 || pn === 1 || pn === 2) ? 0 : 1,
          fixedKind: 'circumflex' // λυθῶ, λυθῇς, λυθῇ, λυθῶμεν, λυθῆτε, λυθῶσι
        });
      } else if (mood === 'imperative') {
        endingUsed = is2nd ? ENDINGS.aorPassImpv2[pn] : ENDINGS.aorPassImpv1[pn];
        if (!is2nd && pn === 1) {
          rules.push({
            code: 'aor-pass-impv-ti',
            label: '1st Aorist Passive Imperative 2sg dissimilates θ...θι → -θητι'
          });
        }
        const raw = joinStemAndEnding(workStem, sign + endingUsed, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
      } else if (mood === 'infinitive') {
        endingUsed = 'ηναι';
        const raw = joinStemAndEnding(workStem, sign + 'ηναι', verb, rules);
        form = accentAndBreathe(raw, {
          breathing: breathing,
          fixedFromEnd: 1,
          fixedKind: 'circumflex' // λυθῆναι, γραφῆναι, σταλῆναι
        });
      }

      if (overrides.altAoristPassive2nd) {
        const altStem = overrides.altAoristPassive2nd;
        if (mood === 'indicative') {
          const altWork = applyAugment(altStem, verb, []).stem;
          alternateForms.push(accentAndBreathe(altWork + ENDINGS.aorPassInd[pn], { breathing: breathing }));
        } else if (mood === 'infinitive') {
          alternateForms.push(accentAndBreathe(altStem + 'ηναι', {
            breathing: breathing,
            fixedFromEnd: 1,
            fixedKind: 'circumflex'
          }));
        }
      }

      if (mood !== 'infinitive') {
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      }
    }

    /* ------------------- 6. PERFECT & PLUPERFECT ACTIVE ------------------- */
    else if ((tense === 'perfect' || tense === 'pluperfect') && voice === 'active') {
      const pfOv = overrides.perfectActive;
      let pfBase;
      let useKappa = true;

      if (pfOv && pfOv.kind === '2nd') {
        pfBase = pfOv.stem;
        useKappa = false;
        rules.push({
          code: 'pf-2nd',
          label: '2nd Perfect Active (no κ, ablaut stem ' + pfBase + ')'
        });
      } else if (pfOv && pfOv.kind === '1st-aspirate') {
        pfBase = pfOv.stem;
        useKappa = false;
        rules.push({
          code: 'pf-1st-aspirate',
          label: '1st Perfect Active aspirates labial/palatal with ε → ο ablaut (' + verb.lemma + ')'
        });
      } else if (overrides.perfectActiveStem) {
        pfBase = overrides.perfectActiveStem;
        if (verb.id === 'phaino') {
          rules.push({
            code: 'liquid-nu-kappa',
            label: 'Liquid ν before -κα nasalizes to γ (πέφαγκα)'
          });
        }
      } else if (isContract) {
        pfBase = lengthenPureStem(verb.root, verb, rules).stem;
      } else if (isLiquid) {
        pfBase = applyLiquidPerfectStem(verb, rules);
      } else {
        pfBase = verb.root;
      }

      const redup = applyReduplication(pfBase, verb, rules);
      let workStem = redup.stem;

      if (tense === 'pluperfect' && !redup.alreadyAugmented) {
        workStem = 'ε' + workStem;
        rules.push({
          code: 'plpf-augment',
          label: 'Pluperfect adds syllabic augment ἐ- before reduplicated stem'
        });
      }

      stemUsed = workStem;
      const sign = useKappa ? 'κ' : '';
      tenseSign = useKappa ? 'κ' : 'aspirate/2nd';

      if (mood === 'infinitive') {
        endingUsed = 'εναι';
        const raw = overrides.perfectActiveStem
          ? workStem + sign + 'εναι'
          : joinStemAndEnding(workStem, sign + 'εναι', verb, rules);
        form = accentAndBreathe(raw, {
          breathing: breathing,
          fixedFromEnd: 1,
          fixedKind: 'acute' // λελυκέναι, γεγραφέναι, πεπλεχέναι
        });
      } else if (tense === 'perfect') {
        endingUsed = ENDINGS.pfIndAct[pn];
        const raw = overrides.perfectActiveStem
          ? workStem + sign + endingUsed
          : joinStemAndEnding(workStem, sign + endingUsed, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      } else {
        // Pluperfect Active (Classical Attic -η, -ης, -ει, -εμεν, -ετε, -εσαν)
        endingUsed = ENDINGS.plpfIndAct[pn];
        const raw = overrides.perfectActiveStem
          ? workStem + sign + endingUsed
          : joinStemAndEnding(workStem, sign + endingUsed, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
        // Accept later Attic/Koine -ειν, -εις, -ει as alternates
        if (pn === 0 || pn === 1) {
          const altRaw = overrides.perfectActiveStem
            ? workStem + sign + ENDINGS.plpfIndActAlt[pn]
            : joinStemAndEnding(workStem, sign + ENDINGS.plpfIndActAlt[pn], verb, []);
          alternateForms.push(accentAndBreathe(altRaw, { breathing: breathing }));
        }
        alternateForms = alternateForms.concat(withMovableNu(form, tense, voice, mood, pn));
      }
    }

    /* ------------------- 7. PERFECT & PLUPERFECT MIDDLE/PASSIVE ------------------- */
    else if ((tense === 'perfect' || tense === 'pluperfect') && (voice === 'middle' || voice === 'passive')) {
      let pfBase;
      if (overrides.perfectMPBase) {
        pfBase = overrides.perfectMPBase;
      } else if (overrides.perfectMPStem) {
        pfBase = overrides.perfectMPStem;
      } else if (isContract) {
        pfBase = lengthenPureStem(verb.root, verb, rules).stem;
      } else if (isLiquid) {
        pfBase = applyLiquidPerfectStem(verb, rules);
      } else {
        pfBase = verb.root;
      }

      const redup = applyReduplication(pfBase, verb, rules);
      let workStem = redup.stem;

      if (tense === 'pluperfect' && !redup.alreadyAugmented) {
        workStem = 'ε' + workStem;
        rules.push({
          code: 'plpf-augment',
          label: 'Pluperfect adds syllabic augment ἐ- before reduplicated stem'
        });
      }

      stemUsed = workStem;
      const lastChar = pfBase[pfBase.length - 1];
      const isConsonantStem = MUTES.has(lastChar) || LIQUIDS.has(lastChar);

      if (mood === 'infinitive') {
        endingUsed = 'σθαι';
        const raw = joinStemAndEnding(workStem, 'σθαι', verb, rules);
        const penultLong = (isContract || vLen.perfect === 'long' ||
          (isMute && (pfBase.includes('ει') || pfBase.includes('ευ') || pfBase.includes('ω'))));
        form = accentAndBreathe(raw, {
          breathing: breathing,
          fixedFromEnd: 1,
          longIndicesFromEnd: penultLong ? [1] : []
        });
      } else if (pn === 5 && isConsonantStem) {
        // 3rd pl. Pf./Plpf. M/P on consonant stems uses periphrasis (-μένοι εἰσί(ν) / ἦσαν)
        // Note: the participle NEVER takes the Pluperfect augment — only ἦσαν carries past tense.
        const peri = buildPeriphrastic3pl(redup.stem, verb, tense === 'pluperfect', rules);
        form = peri.form;
        alternateForms = peri.alternateForms;
        endingUsed = tense === 'pluperfect' ? '-μένοι ἦσαν' : '-μένοι εἰσί(ν)';
      } else {
        endingUsed = tense === 'perfect' ? ENDINGS.pfIndMP[pn] : ENDINGS.plpfIndMP[pn];
        const raw = joinStemAndEnding(workStem, endingUsed, verb, rules);
        form = accentAndBreathe(raw, { breathing: breathing });
      }
    }

    if (!form) return null;

    // Deduplicate alternateForms and exclude main form
    const seen = new Set([form.normalize('NFC')]);
    const uniqueAlts = [];
    alternateForms.forEach(function (alt) {
      const nfc = alt.normalize('NFC');
      if (nfc && !seen.has(nfc)) {
        seen.add(nfc);
        uniqueAlts.push(nfc);
      }
    });

    return {
      form: form.normalize('NFC'),
      alternateForms: uniqueAlts,
      stemUsed: stemUsed,
      tenseSign: tenseSign,
      ending: endingUsed,
      rulesTriggered: deduplicateRules(rules)
    };
  }

  function deduplicateRules(rules) {
    const seen = new Set();
    return rules.filter(function (r) {
      if (seen.has(r.code + ':' + r.label)) return false;
      seen.add(r.code + ':' + r.label);
      return true;
    });
  }

  GD.TENSES = [
    { id: 'present', label: 'Present' },
    { id: 'imperfect', label: 'Imperfect' },
    { id: 'future', label: 'Future' },
    { id: 'aorist', label: 'Aorist' },
    { id: 'perfect', label: 'Perfect' },
    { id: 'pluperfect', label: 'Pluperfect' }
  ];

  GD.VOICES = [
    { id: 'active', label: 'Active' },
    { id: 'middle', label: 'Middle' },
    { id: 'passive', label: 'Passive' }
  ];

  GD.MOODS = [
    { id: 'indicative', label: 'Indicative' },
    { id: 'subjunctive', label: 'Subjunctive' },
    { id: 'imperative', label: 'Imperative' },
    { id: 'infinitive', label: 'Infinitive' }
  ];

  GD.PERSONS = [
    { index: 0, label: '1st sg.', short: '1sg' },
    { index: 1, label: '2nd sg.', short: '2sg' },
    { index: 2, label: '3rd sg.', short: '3sg' },
    { index: 3, label: '1st pl.', short: '1pl' },
    { index: 4, label: '2nd pl.', short: '2pl' },
    { index: 5, label: '3rd pl.', short: '3pl' }
  ];

  GD.conjugator = {
    conjugate: conjugate,
    isSlotAvailable: isSlotAvailable,
    stripToBase: stripToBase
  };
})(window);
