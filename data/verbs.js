/* Classical Greek Verb Driller — Tiarks (1833) Verb Dataset
 * Zero-build global namespace: window.GreekDriller
 * All roots and stems are lowercase, unaccented, without breathing marks (NFC).
 */
(function (root) {
  'use strict';

  const GD = (root.GreekDriller = root.GreekDriller || {});

  GD.CLASSES = {
    pure: {
      id: 'pure',
      label: 'Pure',
      summary: 'Root ends in a vowel (α, ε, ο, ι, υ).',
      subclasses: ['pure-uncontracted', 'pure-contract']
    },
    mute: {
      id: 'mute',
      label: 'Mute',
      summary: 'Root ends in one of the nine mute consonants (labial, palatal, lingual).',
      subclasses: ['mute-labial', 'mute-palatal', 'mute-lingual']
    },
    liquid: {
      id: 'liquid',
      label: 'Liquid',
      summary: 'Root ends in a liquid consonant (λ, μ, ν, ρ).',
      subclasses: ['liquid']
    }
  };

  GD.SUBCLASSES = {
    'pure-uncontracted': {
      id: 'pure-uncontracted',
      parent: 'pure',
      label: 'Pure Uncontracted',
      shortLabel: 'Uncontracted',
      letters: 'ι, υ',
      summary: 'Retains stem vowel without Attic contraction.'
    },
    'pure-contract': {
      id: 'pure-contract',
      parent: 'pure',
      label: 'Pure Contract',
      shortLabel: 'Contract',
      letters: 'α, ε, ο',
      summary: 'Contracts in Present/Imperfect; lengthens stem vowel before tense signs.'
    },
    'mute-labial': {
      id: 'mute-labial',
      parent: 'mute',
      label: 'Mute Labial',
      shortLabel: 'Labial',
      letters: 'π, β, φ',
      summary: '+σ → ψ, +μ → μμ, +τ → πτ, +θ → φθ, 1st Pf. → φ.'
    },
    'mute-palatal': {
      id: 'mute-palatal',
      parent: 'mute',
      label: 'Mute Palatal',
      shortLabel: 'Palatal',
      letters: 'κ, γ, χ',
      summary: '+σ → ξ, +μ → γμ, +τ → κτ, +θ → χθ, 1st Pf. → χ.'
    },
    'mute-lingual': {
      id: 'mute-lingual',
      parent: 'mute',
      label: 'Mute Lingual',
      shortLabel: 'Lingual',
      letters: 'τ, δ, θ',
      summary: '+σ → σ (drops), +μ → σμ, +τ → στ, +θ → σθ, +κ → κα (drops).'
    },
    liquid: {
      id: 'liquid',
      parent: 'liquid',
      label: 'Liquid',
      shortLabel: 'Liquid',
      letters: 'λ, μ, ν, ρ',
      summary: 'Contracted future (-ῶ/-οῦμαι); σ-less 1st aorist with compensatory lengthening.'
    }
  };

  GD.VERBS = [
    /* ===================== 1. PURE UNCONTRACTED (ι, υ) ===================== */
    {
      id: 'lyo',
      lemma: 'λύω',
      gloss: 'loose, set free, ransom',
      class: 'pure',
      subclass: 'pure-uncontracted',
      characteristic: 'υ',
      root: 'λυ',
      presentStem: 'λυ',
      vowelLength: {
        present: 'short',   // Attic υ is commonly short in Pres.
        future: 'long',     // λῡ́σω
        aorist: 'long',     // ἔλῡσα / λῦσαι
        perfect: 'short',   // λέλυκα, λέλυμαι
        aoristPass: 'short' // ἐλύθην
      },
      tiarksNote: 'Pure uncontracted (υ): no contraction; υ is long in Fut./1st Aor. A/M, short in Perf. & Aor. Pass.'
    },
    {
      id: 'paideuo',
      lemma: 'παιδεύω',
      gloss: 'educate, train',
      class: 'pure',
      subclass: 'pure-uncontracted',
      characteristic: 'υ',
      root: 'παιδευ',
      presentStem: 'παιδευ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure uncontracted (ευ diphthong): completely invariable stem throughout all tenses.'
    },
    {
      id: 'tio',
      lemma: 'τίω',
      gloss: 'honor, value',
      class: 'pure',
      subclass: 'pure-uncontracted',
      characteristic: 'ι',
      root: 'τι',
      presentStem: 'τι',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure uncontracted (ι): retains ι without contraction; Attic ι is long in all principal parts.'
    },
    {
      id: 'bouleuo',
      lemma: 'βουλεύω',
      gloss: 'plan, advise (mid. deliberate)',
      class: 'pure',
      subclass: 'pure-uncontracted',
      characteristic: 'υ',
      root: 'βουλευ',
      presentStem: 'βουλευ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure uncontracted (ευ diphthong): adds tense signs directly with no phonetic alteration.'
    },
    {
      id: 'pauo',
      lemma: 'παύω',
      gloss: 'stop, check (mid. cease)',
      class: 'pure',
      subclass: 'pure-uncontracted',
      characteristic: 'υ',
      root: 'παυ',
      presentStem: 'παυ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure uncontracted (αυ diphthong): retains αυ throughout; regular Attic paradigm verb.'
    },

    /* ===================== 2. PURE CONTRACT (α, ε, ο) ===================== */
    {
      id: 'timao',
      lemma: 'τιμάω',
      gloss: 'honor, esteem',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'α',
      root: 'τιμα',
      presentStem: 'τιμα',
      isPureAlpha: false,
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-άω): contracts in Pres./Impf.; α lengthens to η before tense signs (not after ε, ι, ρ).'
    },
    {
      id: 'nikao',
      lemma: 'νικάω',
      gloss: 'conquer, win',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'α',
      root: 'νικα',
      presentStem: 'νικα',
      isPureAlpha: false,
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-άω): contracts in Pres./Impf.; α lengthens to η in Fut., Aor., and Perf.'
    },
    {
      id: 'therao',
      lemma: 'θηράω',
      gloss: 'hunt, pursue',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'α',
      root: 'θηρα',
      presentStem: 'θηρα',
      isPureAlpha: true, // α follows ρ → lengthens to ᾱ
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-άω, pure α after ρ): α lengthens to long ᾱ (not η) before tense signs.'
    },
    {
      id: 'eao',
      lemma: 'ἐάω',
      gloss: 'allow, let be',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'α',
      root: 'εα',
      presentStem: 'εα',
      initialBreathing: 'smooth',
      isPureAlpha: true, // α follows ε → lengthens to ᾱ
      augmentOverride: 'ει', // ἐ → ει instead of η
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-άω, pure α after ε): α lengthens to ᾱ; augments ἐ- → ει- (εἴων, εἴασα).'
    },
    {
      id: 'phileo',
      lemma: 'φιλέω',
      gloss: 'love, treat kindly',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'ε',
      root: 'φιλε',
      presentStem: 'φιλε',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-έω): contracts in Pres./Impf.; ε lengthens to η before tense signs.'
    },
    {
      id: 'poieo',
      lemma: 'ποιέω',
      gloss: 'make, do',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'ε',
      root: 'ποιε',
      presentStem: 'ποιε',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-έω): ε+ε → ει, ε+ο → ου; ε lengthens to η before tense signs.'
    },
    {
      id: 'deloo',
      lemma: 'δηλόω',
      gloss: 'make clear, show',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'ο',
      root: 'δηλο',
      presentStem: 'δηλο',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-όω): ο+{ε,ο,ου} → ου, ο+{ει,οι,ῃ} → οι; ο lengthens to ω before tense signs.'
    },
    {
      id: 'chrysoo',
      lemma: 'χρυσόω',
      gloss: 'gild, overlay with gold',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'ο',
      root: 'χρυσο',
      presentStem: 'χρυσο',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-όω): contracts in Pres./Impf.; ο lengthens to ω before tense signs.'
    },
    {
      id: 'douloo',
      lemma: 'δουλόω',
      gloss: 'enslave',
      class: 'pure',
      subclass: 'pure-contract',
      characteristic: 'ο',
      root: 'δουλο',
      presentStem: 'δουλο',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Pure contract (-όω): contracts in Pres./Impf.; ο lengthens to ω before tense signs.'
    },

    /* ===================== 3. MUTE LABIAL (π, β, φ) ===================== */
    {
      id: 'tribo',
      lemma: 'τρίβω',
      gloss: 'rub, wear out',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'β',
      root: 'τριβ',
      presentStem: 'τριβ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Mute labial (β): +σ → ψ, +μ → μμ, +τ → πτ, +θ → φθ, 1st Pf. → φ.'
    },
    {
      id: 'grapho',
      lemma: 'γράφω',
      gloss: 'write, draw',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'φ',
      root: 'γραφ',
      presentStem: 'γραφ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      overrides: {
        aoristPassive: { kind: '2nd', stem: 'γραφ' } // ἐγράφην, γραφήσομαι
      },
      tiarksNote: 'Mute labial (φ): +σ → ψ, +μ → μμ, +τ → πτ, 1st Pf. γέγραφα; Attic uses 2nd Aor. Pass. ἐγράφην.'
    },
    {
      id: 'leipo',
      lemma: 'λείπω',
      gloss: 'leave, abandon',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'π',
      root: 'λειπ',
      presentStem: 'λειπ',
      vowelLength: { present: 'long', future: 'long', aorist: 'short', perfect: 'long', aoristPass: 'long' },
      overrides: {
        aoristActiveMiddle: { kind: '2nd', stem: 'λιπ' },   // ἔλιπον, ἐλιπόμην
        perfectActive: { kind: '2nd', stem: 'λοιπ' }        // λέλοιπα
      },
      tiarksNote: 'Mute labial (π) with ablaut: Fut. λείψω, 2nd Aor. ἔλιπον, 2nd Pf. λέλοιπα, Pf. M/P λέλειμμαι, Aor. Pass. ἐλείφθην.'
    },
    {
      id: 'pempo',
      lemma: 'πέμπω',
      gloss: 'send, escort',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'π',
      root: 'πεμπ',
      presentStem: 'πεμπ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      overrides: {
        perfectActive: { kind: '1st-aspirate', stem: 'πομφ' } // πέπομφα (ε → ο ablaut)
      },
      tiarksNote: 'Mute labial (π) after μ: μπ+σ → μψ, μπ+μ → μμ (πέπεμμαι), μπ+σθ → μφθ; 1st Pf. Act. shifts ε→ο (πέπομφα).'
    },
    {
      id: 'blapto',
      lemma: 'βλάπτω',
      gloss: 'harm, injure',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'β',
      root: 'βλαβ',
      presentStem: 'βλαπτ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute labial (root βλαβ-, pres. -πτω): β+σ → ψ, β+μ → μμ, β+τ → πτ, β+θ → φθ, 1st Pf. βέβλαφα.'
    },
    {
      id: 'thlibo',
      lemma: 'θλίβω',
      gloss: 'press, squeeze',
      class: 'mute',
      subclass: 'mute-labial',
      characteristic: 'β',
      root: 'θλιβ',
      presentStem: 'θλιβ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Mute labial (β) with initial aspirate θ: Grassmann’s Law dissimilates reduplication θ → τε-θ (τέθλιφα).'
    },

    /* ===================== 4. MUTE PALATAL (κ, γ, χ) ===================== */
    {
      id: 'pleko',
      lemma: 'πλέκω',
      gloss: 'plait, weave',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'κ',
      root: 'πλεκ',
      presentStem: 'πλεκ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute palatal (κ): +σ → ξ, +μ → γμ, +τ → κτ, +θ → χθ, 1st Pf. → χ.'
    },
    {
      id: 'ago',
      lemma: 'ἄγω',
      gloss: 'lead, drive, bring',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'γ',
      root: 'αγ',
      presentStem: 'αγ',
      initialBreathing: 'smooth',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'long', aoristPass: 'long' },
      overrides: {
        aoristActiveMiddle: { kind: '2nd', stem: 'αγαγ', alreadyAugmented: true, augmentPrefix: 'η' } // ἤγαγον
      },
      tiarksNote: 'Mute palatal (γ): temporal augment α→η; Attic reduplicated 2nd Aor. ἤγαγον; Pf. ἦχα / ἦγμαι, Aor. Pass. ἤχθην.'
    },
    {
      id: 'teucho',
      lemma: 'τεύχω',
      gloss: 'fashion, make, build',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'χ',
      root: 'τευχ',
      presentStem: 'τευχ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      overrides: {
        perfectMPStem: 'τυχ',
        aoristPassiveStem: 'τυχ'
      },
      tiarksNote: 'Mute palatal (χ): +σ → ξ, 1st Pf. τέτευχα; Pf. M/P τέτυγμαι and Aor. Pass. ἐτύχθην reduce ευ → υ.'
    },
    {
      id: 'dioko',
      lemma: 'διώκω',
      gloss: 'pursue, chase',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'κ',
      root: 'διωκ',
      presentStem: 'διωκ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Mute palatal (κ): textbook regular palatal (διώξω, ἐδίωξα, δεδίωχα, δεδίωγμαι, ἐδιώχθην).'
    },
    {
      id: 'archo',
      lemma: 'ἄρχω',
      gloss: 'rule, command (mid. begin)',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'χ',
      root: 'αρχ',
      presentStem: 'αρχ',
      initialBreathing: 'smooth',
      vowelLength: { present: 'short', future: 'short', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Mute palatal (χ) with temporal augment α→η: ἄρξω, ἦρξα, ἦρχα, ἦργμαι, ἤρχθην.'
    },
    {
      id: 'phylatto',
      lemma: 'φυλάττω',
      gloss: 'guard, watch over',
      class: 'mute',
      subclass: 'mute-palatal',
      characteristic: 'κ',
      root: 'φυλακ',
      presentStem: 'φυλαττ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute palatal (root φυλακ-, Attic pres. -ττω): +σ → ξ, +μ → γμ, +τ → κτ, +θ → χθ, 1st Pf. πεφύλαχα.'
    },

    /* ===================== 5. MUTE LINGUAL (τ, δ, θ) ===================== */
    {
      id: 'peitho',
      lemma: 'πείθω',
      gloss: 'persuade (mid./pass. obey)',
      class: 'mute',
      subclass: 'mute-lingual',
      characteristic: 'θ',
      root: 'πειθ',
      presentStem: 'πειθ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      tiarksNote: 'Mute lingual (θ): drops before σ and κ; becomes σ before μ, τ, θ (πέπεισμαι, πέπεισται, ἐπείσθην).'
    },
    {
      id: 'pseydo',
      lemma: 'ψεύδω',
      gloss: 'deceive (mid. lie)',
      class: 'mute',
      subclass: 'mute-lingual',
      characteristic: 'δ',
      root: 'ψευδ',
      presentStem: 'ψευδ',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      missingTenses: ['perfect:active', 'pluperfect:active', 'infinitive:perfect:active'],
      tiarksNote: 'Mute lingual (δ): initial double consonant ψ takes ἐ- (not reduplication) in Pf. M/P ἔψευσμαι; no Attic Pf. Act.'
    },
    {
      id: 'anyto',
      lemma: 'ἀνύτω',
      gloss: 'accomplish, finish',
      class: 'mute',
      subclass: 'mute-lingual',
      characteristic: 'τ',
      root: 'ανυτ',
      presentStem: 'ανυτ',
      initialBreathing: 'smooth',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute lingual (τ) with temporal augment α→η: drops before σ/κ; becomes σ before μ, τ, θ (ἤνυσμαι, ἠνύσθην).'
    },
    {
      id: 'phrazo',
      lemma: 'φράζω',
      gloss: 'tell, declare, explain',
      class: 'mute',
      subclass: 'mute-lingual',
      characteristic: 'δ',
      root: 'φραδ',
      presentStem: 'φραζ',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute lingual (root φραδ-, pres. -ζω): δ drops before σ/κ; becomes σ before μ, τ, θ (πέφρασμαι, ἐφράσθην).'
    },
    {
      id: 'onomazo',
      lemma: 'ὀνομάζω',
      gloss: 'name, call by name',
      class: 'mute',
      subclass: 'mute-lingual',
      characteristic: 'δ',
      root: 'ονομαδ',
      presentStem: 'ονομαζ',
      initialBreathing: 'smooth',
      vowelLength: { present: 'short', future: 'short', aorist: 'short', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Mute lingual (root ὀνομαδ-, pres. -ζω) with temporal augment ο→ω: ὠνόμακα, ὠνόμασμαι, ὠνομάσθην.'
    },

    /* ===================== 6. LIQUID (λ, μ, ν, ρ) ===================== */
    {
      id: 'angello',
      lemma: 'ἀγγέλλω',
      gloss: 'announce, report',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'λ',
      root: 'αγγελ',
      presentStem: 'αγγελλ',
      initialBreathing: 'smooth',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Liquid (λ): Fut. -ῶ/-οῦμαι (ἀγγελῶ); σ-less 1st Aor. lengthens ε→ει (ἤγγειλα); temporal augment α→η.'
    },
    {
      id: 'stello',
      lemma: 'στέλλω',
      gloss: 'send, dispatch, equip',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'λ',
      root: 'στελ',
      presentStem: 'στελλ',
      monosyllabicLiquid: true, // ε → α in Pf. & Aor. Pass.
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      overrides: {
        aoristPassive: { kind: '2nd', stem: 'σταλ' } // ἐστάλην, σταλήσομαι
      },
      tiarksNote: 'Monosyllabic liquid (λ): Fut. στελῶ; Aor. ἔστειλα (ε→ει); Pf. & 2nd Aor. Pass. show ε→α ablaut (ἔσταλκα, ἔσταλμαι, ἐστάλην).'
    },
    {
      id: 'krino',
      lemma: 'κρίνω',
      gloss: 'judge, decide, separate',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'ν',
      root: 'κριν',
      presentStem: 'κριν',
      dropsNuInPerfect: true, // κέκρικα, κέκριμαι, ἐκρίθην
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      tiarksNote: 'Liquid (ν): Fut. κρινῶ; 1st Aor. lengthens ῐ→ῑ (ἔκρινα); ν drops before κ, μ, τ, θ (κέκρικα, κέκριμαι, ἐκρίθην).'
    },
    {
      id: 'speiro',
      lemma: 'σπείρω',
      gloss: 'sow, scatter',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'ρ',
      root: 'σπερ',
      presentStem: 'σπειρ',
      monosyllabicLiquid: true, // ε → α in Pf. & Aor. Pass.
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      overrides: {
        aoristPassive: { kind: '2nd', stem: 'σπαρ' } // ἐσπάρην, σπαρήσομαι
      },
      tiarksNote: 'Monosyllabic liquid (ρ): Fut. σπερῶ; Aor. ἔσπειρα (ε→ει); Pf. & 2nd Aor. Pass. shift ε→α (ἔσπαρκα, ἔσπαρμαι, ἐσπάρην).'
    },
    {
      id: 'nemo',
      lemma: 'νέμω',
      gloss: 'distribute, allot, manage',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'μ',
      root: 'νεμ',
      presentStem: 'νεμ',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      overrides: {
        perfectActiveStem: 'νεμη',
        perfectMPStem: 'νεμη',
        aoristPassiveStem: 'νεμη'
      },
      tiarksNote: 'Liquid (μ): Fut. νεμῶ, Aor. ἔνειμα (ε→ει); Pf. & Aor. Pass. take thematic η (νενέμηκα, νενέμημαι, ἐνεμήθην).'
    },
    {
      id: 'meno',
      lemma: 'μένω',
      gloss: 'remain, wait, abide',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'ν',
      root: 'μεν',
      presentStem: 'μεν',
      vowelLength: { present: 'short', future: 'long', aorist: 'long', perfect: 'long', aoristPass: 'long' },
      availableVoices: ['active'],
      overrides: {
        perfectActiveStem: 'μενη'
      },
      tiarksNote: 'Liquid (ν, active only): Fut. μενῶ; Aor. ἔμεινα (ε→ει); Pf. μεμένηκα inserts thematic η.'
    },
    {
      id: 'phaino',
      lemma: 'φαίνω',
      gloss: 'show, reveal (mid./pass. appear)',
      class: 'liquid',
      subclass: 'liquid',
      characteristic: 'ν',
      root: 'φαν',
      presentStem: 'φαιν',
      vowelLength: { present: 'long', future: 'long', aorist: 'long', perfect: 'short', aoristPass: 'short' },
      overrides: {
        liquidAoristAlphaToEta: true, // ἔφηνα
        perfectActiveStem: 'φαγ',     // πέφαγκα (ν → γ before κ)
        perfectMPBase: 'φαν',         // πέφασμαι (ν+μ → σμ), πέφανσαι, πέφανται, πέφανθε
        altAoristPassive2nd: 'φαν'    // alternate ἐφάνην accepted
      },
      tiarksNote: 'Liquid (ν): Fut. φανῶ; Aor. ἔφηνα (α→η); Pf. Act. πέφαγκα (ν+κ→γκ); Pf. M/P πέφασμαι (ν+μ→σμ).'
    }
  ];

  GD.VERB_MAP = Object.create(null);
  GD.VERBS.forEach(function (v) {
    GD.VERB_MAP[v.id] = v;
  });
})(window);
