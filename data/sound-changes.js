/* Tiarks (1833) Preliminary Remarks — Vowel Contraction Rules
 * Pure data definitions for zero-build global namespace: window.GreekDriller
 */
(function (root) {
  'use strict';

  const GD = (root.GreekDriller = root.GreekDriller || {});

  GD.SOUND_CATEGORIES = [
    { id: 'a-contract', label: 'α-Contractions', letters: 'α + V' },
    { id: 'e-contract', label: 'ε-Contractions', letters: 'ε + V' },
    { id: 'o-contract', label: 'ο-Contractions', letters: 'ο + V' },
    { id: 'diphthong', label: 'With Diphthongs', letters: 'V + ει/οι/ου/ῃ/ῳ' }
  ];

  GD.SOUND_ITEMS = [
    // α-Contractions
    {
      id: 'a-a',
      category: 'a-contract',
      prompt: 'α + α',
      expected: 'α',
      alternates: ['ᾱ'],
      rule: 'Two α-sounds contract to long α (ᾱ).',
      example: 'ἐτίμα-α → ἐτίμα'
    },
    {
      id: 'a-e',
      category: 'a-contract',
      prompt: 'α + ε',
      expected: 'α',
      alternates: ['ᾱ'],
      rule: 'α precedes ε or η: α prevails and contracts to long α (ᾱ).',
      example: 'τιμά-ετε → τιμᾶτε'
    },
    {
      id: 'a-eta',
      category: 'a-contract',
      prompt: 'α + η',
      expected: 'α',
      alternates: ['ᾱ'],
      rule: 'α precedes η: α prevails and contracts to long α (ᾱ).',
      example: 'τιμά-ητε → τιμᾶτε'
    },
    {
      id: 'a-o',
      category: 'a-contract',
      prompt: 'α + ο',
      expected: 'ω',
      alternates: [],
      rule: 'α + any O-sound (ο, ω, ου, οι) always contracts to ω.',
      example: 'τιμά-ομεν → τιμῶμεν'
    },
    {
      id: 'a-omega',
      category: 'a-contract',
      prompt: 'α + ω',
      expected: 'ω',
      alternates: [],
      rule: 'α + ω contracts to ω.',
      example: 'τιμά-ω → τιμῶ'
    },

    // ε-Contractions
    {
      id: 'e-e',
      category: 'e-contract',
      prompt: 'ε + ε',
      expected: 'ει',
      alternates: [],
      rule: 'ε + ε lengthens to the spurious diphthong ει.',
      example: 'φιλέ-ετε → φιλεῖτε'
    },
    {
      id: 'e-o',
      category: 'e-contract',
      prompt: 'ε + ο',
      expected: 'ου',
      alternates: [],
      rule: 'ε + ο contracts to the spurious diphthong ου.',
      example: 'φιλέ-ομεν → φιλοῦμεν'
    },
    {
      id: 'e-a',
      category: 'e-contract',
      prompt: 'ε + α',
      expected: 'η',
      alternates: [],
      rule: 'ε + α contracts to η (in verb/noun contraction; ε + α after vowel may give ᾱ).',
      example: 'γένε-α → γένη'
    },
    {
      id: 'e-eta',
      category: 'e-contract',
      prompt: 'ε + η',
      expected: 'η',
      alternates: [],
      rule: 'ε before a long vowel (η, ω) is absorbed: ε + η → η.',
      example: 'φιλέ-ητε → φιλῆτε'
    },
    {
      id: 'e-omega',
      category: 'e-contract',
      prompt: 'ε + ω',
      expected: 'ω',
      alternates: [],
      rule: 'ε before a long vowel (η, ω) is absorbed: ε + ω → ω.',
      example: 'φιλέ-ω → φιλῶ'
    },

    // ο-Contractions
    {
      id: 'o-o',
      category: 'o-contract',
      prompt: 'ο + ο',
      expected: 'ου',
      alternates: [],
      rule: 'ο + ο contracts to ου.',
      example: 'δηλό-ομεν → δηλοῦμεν'
    },
    {
      id: 'o-e',
      category: 'o-contract',
      prompt: 'ο + ε',
      expected: 'ου',
      alternates: [],
      rule: 'ο + ε contracts to ου.',
      example: 'δηλό-ετε → δηλοῦτε'
    },
    {
      id: 'o-eta',
      category: 'o-contract',
      prompt: 'ο + η',
      expected: 'ω',
      alternates: [],
      rule: 'ο + η contracts to ω.',
      example: 'δηλό-ητε → δηλῶτε'
    },
    {
      id: 'o-omega',
      category: 'o-contract',
      prompt: 'ο + ω',
      expected: 'ω',
      alternates: [],
      rule: 'ο + ω contracts to ω.',
      example: 'δηλό-ω → δηλῶ'
    },
    {
      id: 'o-a',
      category: 'o-contract',
      prompt: 'ο + α',
      expected: 'ω',
      alternates: [],
      rule: 'ο + α contracts to ω (ο prevails over α).',
      example: 'δηλό-ασι → (cf. αἰδό-α → αἰδῶ)'
    },

    // Contractions with Diphthongs
    {
      id: 'a-ei',
      category: 'diphthong',
      prompt: 'α + ει',
      expected: 'ᾳ',
      alternates: [],
      rule: 'α + ει: α absorbs ε, and ι becomes subscript → ᾳ.',
      example: 'τιμά-ει → τιμᾷ'
    },
    {
      id: 'a-eta-sub',
      category: 'diphthong',
      prompt: 'α + ῃ',
      expected: 'ᾳ',
      alternates: [],
      rule: 'α + ῃ: α prevails over η, keeping ι subscript → ᾳ.',
      example: 'τιμά-ῃ → τιμᾷ'
    },
    {
      id: 'a-oi',
      category: 'diphthong',
      prompt: 'α + οι',
      expected: 'ῳ',
      alternates: [],
      rule: 'α + οι: α + ο → ω, and ι becomes subscript → ῳ.',
      example: 'τιμά-οιμι → τιμῴην'
    },
    {
      id: 'a-ou',
      category: 'diphthong',
      prompt: 'α + ου',
      expected: 'ω',
      alternates: [],
      rule: 'α + ου: α + O-sound → ω (υ is dropped).',
      example: 'τιμά-ουσι → τιμῶσι'
    },
    {
      id: 'e-ei',
      category: 'diphthong',
      prompt: 'ε + ει',
      expected: 'ει',
      alternates: [],
      rule: 'ε is absorbed before a diphthong beginning with ε: ε + ει → ει.',
      example: 'φιλέ-ει → φιλεῖ'
    },
    {
      id: 'e-eta-sub',
      category: 'diphthong',
      prompt: 'ε + ῃ',
      expected: 'ῃ',
      alternates: [],
      rule: 'ε is absorbed before ῃ: ε + ῃ → ῃ.',
      example: 'φιλέ-ῃ → φιλῇ'
    },
    {
      id: 'e-oi',
      category: 'diphthong',
      prompt: 'ε + οι',
      expected: 'οι',
      alternates: [],
      rule: 'ε is absorbed before οι: ε + οι → οι.',
      example: 'φιλέ-οι → φιλοῖ'
    },
    {
      id: 'e-ou',
      category: 'diphthong',
      prompt: 'ε + ου',
      expected: 'ου',
      alternates: [],
      rule: 'ε is absorbed before ου: ε + ου → ου.',
      example: 'φιλέ-ουσι → φιλοῦσι'
    },
    {
      id: 'o-ei',
      category: 'diphthong',
      prompt: 'ο + ει',
      expected: 'οι',
      alternates: [],
      rule: 'ο + ει contracts to οι (in verbs; cf. ο + ειν → οῦν in infinitive).',
      example: 'δηλό-ει → δηλοῖ'
    },
    {
      id: 'o-eta-sub',
      category: 'diphthong',
      prompt: 'ο + ῃ',
      expected: 'οι',
      alternates: [],
      rule: 'ο + ῃ contracts to οι in the 2nd/3rd sg. subjunctive.',
      example: 'δηλό-ῃς → δηλοῖς'
    },
    {
      id: 'o-oi',
      category: 'diphthong',
      prompt: 'ο + οι',
      expected: 'οι',
      alternates: [],
      rule: 'ο is absorbed before οι: ο + οι → οι.',
      example: 'δηλό-οι → δηλοῖ'
    },
    {
      id: 'o-ou',
      category: 'diphthong',
      prompt: 'ο + ου',
      expected: 'ου',
      alternates: [],
      rule: 'ο is absorbed before ου: ο + ου → ου.',
      example: 'δηλό-ουσι → δηλοῦσι'
    }
  ];
})(window);
