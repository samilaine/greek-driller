# Project: Classical Greek Verb Driller (Tiarks 1833 Taxonomy)

## Role & Workflow Expectations
- Act as a careful developer implementing the lead architect's specification.
- Before creating or modifying files, outline the proposed file structure, data schema, and phonetic transformation rules for review.
- Keep commits/changes modular so diffs are easy to audit line-by-line.

## Tech Stack & Architecture Constraints
- **Zero Build Step:** Pure vanilla HTML5, CSS3, and modern ES6+ JavaScript. No Node.js, npm, bundlers, or external frameworks. Must run cleanly via `file://` or any static server in a Mac browser.
- **Separation of Concerns:**
  - `index.html`: Minimal semantic markup and accessible keyboard-first UI.
  - `styles.css`: Clean, readable typography supporting polytonic Greek (e.g., Gentium Plus, Palatino, or system serif fallbacks).
  - `data/verbs.js`: Pure data definitions for verb roots, lexical forms, translations, and Tiarks's class metadata.
  - `engine/conjugator.js`: Morphological and euphonic rules implementing Tiarks's stem-to-ending transformations.
  - `engine/grader.js`: Input normalization (Unicode NFC/NFD handling, toggleable strict polytonic vs. stripped-diacritic grading).
  - `app.js`: UI state, filtering by Tiarks verb class/tense/voice, and `localStorage` mastery tracking.

## Linguistic & Taxonomic Specification (Tiarks, 1833)
All regular `-ω` verbs in `data/verbs.js` and `engine/conjugator.js` must be classified and conjugated according to Johann Gerhard Tiarks's *The Conjugation of the Greek Verb* (1833), based on the **characteristic (final) letter of the verb root**:

### 1. Pure Verbs (`pure`)
- **Definition:** Roots ending in a vowel (`α, ε, ο, ι, υ`).
- **Subclasses:**
  - `pure-uncontracted`: Roots in `ι, υ` (e.g., *λύω*, *παιδεύω*, *τίω*) — retain short/long stem vowels without contraction.
  - `pure-contract`: Roots in `α, ε, ο` (e.g., *τιμάω*, *φιλέω*, *δηλόω*) — apply Attic vowel contraction rules in Present and Imperfect systems, and lengthen the stem vowel (`α -> η` or `ᾱ` after `ε, ι, ρ`; `ε -> η`; `ο -> ω`) before tense signs in Future, Aorist, and Perfect.

### 2. Mute Verbs (`mute`)
- **Definition:** Roots ending in one of the nine mute consonants, subdivided into three organ groups:
  - `mute-labial` (**π, β, φ** — e.g., *τρίβω*, *γράφω*, *λείπω*):
    - Before `σ` (Future / 1st Aorist Active & Middle) -> coalesces to **`ψ`**.
    - Before `μ` (Perfect Middle/Passive 1st sg.) -> assimilates to **`μμ`**.
    - Before `τ` (Perfect Middle/Passive 3rd sg.) -> assimilates to **`πτ`**.
    - Before `θ` (1st Aorist Passive) -> assimilates to **`φθ`**.
    - 1st Perfect Active -> aspirates to **`φ`** (or aspirate perfect without `κ`).
  - `mute-palatal` (**κ, γ, χ** — e.g., *πλέκω*, *ἄγω*, *τεύχω*):
    - Before `σ` -> coalesces to **`ξ`**.
    - Before `μ` -> assimilates to **`γμ`**.
    - Before `τ` -> assimilates to **`κτ`**.
    - Before `θ` -> assimilates to **`χθ`**.
    - 1st Perfect Active -> aspirates to **`χ`**.
  - `mute-lingual` (**τ, δ, θ** — e.g., *πείθω*, *ψεύδω*, *ἀνύτω*):
    - Before `σ` -> drops out (`τ, δ, θ` elide before `σ`).
    - Before `μ` -> changes to **`σμ`**.
    - Before `τ` -> changes to **`στ`**.
    - Before `θ` -> changes to **`σθ`**.
    - Before `κ` (1st Perfect Active) -> drops out before `-κα`.

### 3. Liquid Verbs (`liquid`)
- **Definition:** Roots ending in one of the four liquids (**λ, μ, ν, ρ** — e.g., *ἀγγέλλω*, *νέμω*, *κρίνω*, *σπείρω*).
- **Morphological Rules:**
  - **Future Active & Middle:** Rejects `σ`; adds `-έω -> -ῶ` (contracted future, e.g., *ἀγγελῶ*, *ἀγγελοῦμαι*) with a shortened stem vowel.
  - **1st Aorist Active & Middle:** Rejects `σ`; lengthens the preceding stem vowel in compensation (`α -> η` or `ᾱ`, `ε -> ει`, `ῐ -> ῑ`, `ῠ -> ῡ`, e.g., *ἤγγειλα*, *ἔκρινα*).
  - **Perfect & 1st Aorist Passive:** Applies liquid-specific stem adjustments (e.g., monosyllabic `ε -> α` ablaut in *στέλλω -> ἔσταλκα / ἐστάλην*, and `ν` assimilation/elision rules).

## UI & Pedagogical Requirements
- **Drill Filters:** Users must be able to filter drills by Tiarks's three primary classes (`Pure`, `Mute`, `Liquid`), by subclass (`Labial`, `Palatal`, `Lingual`, `Contract`, `Uncontracted`), and by Tense/Voice/Mood.
- **Diagnostic Feedback:** When a user makes an error on a Mute or Liquid verb, display the specific Tiarks euphonic rule triggered (e.g., *"Mute Labial (β) + σ -> ψ"* or *"Liquid stem: σ drops, stem vowel lengthens ε -> ει"*).
- **Polytonic Input Helpers:** Provide clickable/shortcut dead-key buttons for breathings, acute/grave/circumflex accents, and iota subscript, plus a toggle between **Strict Polytonic** and **Base Greek (Ignore Accents/Breathings)** grading.
