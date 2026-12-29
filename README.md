<div align="center">
  <img src="./docs/assets/banner.svg" alt="HumanizeAI — Computational Stylometry, Prose Craft & Voice Diagnostics Workbench" width="100%" />

  <p>
    <strong>Write like <em>you</em> — not a committee of polite robots.</strong><br />
    Measure sentence rhythm, burstiness, lexical richness, hedging, clichés &amp; readability 100% locally in your browser.<br />
    Zero “AI detector bypass” theater. Zero cloud. Zero API keys.
  </p>

  <p>
    <img alt="TypeScript Strict" src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111" />
    <img alt="Offline First" src="https://img.shields.io/badge/Runtime-100%25_Offline-1F6A47?style=flat-square" />
    <img alt="Node 24 Tests" src="https://img.shields.io/badge/Tests-19%2F19_Passing-5FC793?style=flat-square" />
    <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-B43F26?style=flat-square" />
  </p>
</div>

---

## Why This Exists (and What Changed)

The original AI Studio prototype billed itself as *"make your work sound less generated, but we totally know it was"* — and ironically asked an LLM at `temperature: 0.7` to hallucinate AI probability percentages, perplexity scores, and even its own sentence word counts, while bundling `GEMINI_API_KEY` into client JavaScript.

**HumanizeAI v2.0** replaces the detector-evasion theater with a **scientifically honest, deterministic, local-first Computational Stylometry & Prose Craft Workbench**. Every number comes from transparent linguistics formulas and curated lint rules running right inside your browser tab — zero text ever leaves your machine.

> **Honest Scope:** HumanizeAI measures **style, rhythm, clarity, and cliché density** — *not* whether a human or LLM pressed the keys. Clear technical prose and non-native English frequently trigger commercial “AI detectors” (e.g., Liang et al., 2023, *Patterns*). Use this tool to sharpen your own voice, never to spoof authorship checks.

---

## Features

- **Sentence Burstiness & Rhythm Barcode (Custom SVG)**
  - Computes mean, median, IQR, sample std dev (`s`), **Coefficient of Variation** (`CV = s / μ`), **Goh–Barabási burstiness parameter** (`B = (s − μ)/(s + μ)`), **lag-1 autocorrelation** (`r₁`), and longest metronomic run.
  - Interactive SVG barcode with dashed mean line, baseline ghost overlay, keyboard navigation, and click-to-highlight sentence focus.
- **Lexical Diversity Suite**
  - Raw **Type-Token Ratio** (`V / N`), **Guiraud’s Root-TTR** (`V / √N`), **Herdan’s C** (`log(V) / log(N)`), **Hapax Legomena Ratio** (`V₁ / N`), content-word ratio, and **bidirectional MTLD** (`TTR₀ = 0.72`, McCarthy & Jarvis, 2010) with explicit reliability flagging below 50 tokens.
- **5-Index Readability Suite**
  - **Flesch Reading Ease**, **Flesch–Kincaid Grade Level**, **Gunning Fog Index** (with inflection-aware complex-word filtering), **Coleman–Liau Index**, **Automated Readability Index (ARI)**, plus silent reading time at **238 WPM** (Brysbaert, 2019).
- **Transparent AI-ism / Corporate-Slop & Passive-Voice Linter**
  - Curated rule table across 7 categories: `AI-ism / Cliché`, `Filler Transition`, `Inflated Verb`, `Hedging / Throat-Clearing`, `Passive Voice` (heuristic with irregular participles + predicate-adjective stoplist), `Nominalization`, and `Opener Repetition`.
  - Safe React-node inline highlights (zero raw HTML injection), searchable findings drawer, **1-click concrete rewrite suggestions**, right-to-left **Apply Safe Fixes** batch cleanup, and undo stack.
- **Side-by-Side Diff, Style Target Profiles & Export**
  - 4 target profiles (`Crisp Technical`, `Conversational Essay`, `Executive Brief`, `Academic Abstract`).
  - Bounded word-level LCS diff engine comparing any locked **Before** baseline against **After**, complete with directional **Telemetry Delta** table.
  - Export full **Markdown** or structured **JSON** reports (plus clipboard copy).
- **Editorial Paper & Midnight Ink Themes**
  - Warm daylight paper default + dark Ink toggle persisted in `localStorage`, system font stacks (zero Google Fonts CDN), WCAG-conscious contrast, responsive layout, print styles, and strict CSP (`connect-src 'self'`).

---

## Architecture

```mermaid
flowchart LR
  Input["Draft Text (<= 100,000 chars)"] --> Sanitize["sanitizeInputText & splitSentences\n(src/nlp/tokenize.ts)"]
  Sanitize --> Metrics["Burstiness · Lexical/MTLD · 5× Readability\n(src/nlp/metrics.ts)"]
  Sanitize --> Rules["Curated Rules · Passive · Openers\n(src/nlp/rules.ts)"]
  Metrics --> Analyze["Orchestrator & Profile Checks\n(src/nlp/analyze.ts)"]
  Rules --> Analyze
  Profiles["4 Style Target Profiles\n(src/nlp/profiles.ts)"] --> Analyze
  Baseline["Locked Baseline Draft"] --> Diff["Bounded Word-Level LCS Diff\n(src/nlp/diff.ts)"]
  Input --> Diff
  Analyze --> UI["React 19 Editorial Workbench\nBarcode · Highlight Inspector · Export"]
  Diff --> UI
```

---

## Quickstart

**Prerequisites:** Node.js `>= 22.6` (CI & native `.ts` test runner target **Node.js 24**).

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`). Everything works completely offline with zero environment variables or API keys.

### Verification Commands

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run lint        # ESLint 9 flat config check
npm test            # Node native unit test suite (node --test tests/*.test.ts)
npm run build       # Production Vite bundle -> dist/
npm run check       # Runs all four checks sequentially
```

---

## Sample Benchmark (Built-in Corporate Slop Fixture)

| Metric | Before (Raw Sample) | After 1-Click Safe Fixes (21 edits) |
| --- | ---: | ---: |
| Word Count | 128 | 81 |
| Pattern Flags | 29 (22.7 / 100w) | 8 (9.9 / 100w) |
| Flesch–Kincaid Grade | 14.0 | 11.2 |
| Executive Brief Targets Met | 0 / 5 | 2 / 5 |

*(The remaining 8 flags are intentionally advisory/manual — passive voice, hype adjectives, and contextual verb choices that deserve human judgment instead of blind regex replacement.)*

---

## Hidden High-Leverage Uses

1. **PR / RFC Prose Linting** — Strip nominalizations and throat-clearing before asking teammates to review a design doc.
2. **ESL Fairness Check** — Audit clarity and sentence variety without submitting writing to opaque, biased AI-authorship detectors.
3. **Talk / Podcast Script Pacing** — Scan the rhythm barcode for breathless 30-word walls or monotonous metronomic runs.
4. **Release-Note Compression** — Lock the first draft as Baseline, run `Fix Safe`, inspect the word-level diff, and export the Markdown delta report.
5. **Personal Voice Drift Tracking** — Save exported JSON snapshots over time to see how your mean sentence length, burstiness CV, and MTLD evolve across essays.

---

## Repository Structure

```text
├── .github/workflows/ci.yml      # GitHub Actions CI (Node 24)
├── docs/
│   ├── assets/banner.svg         # Handcrafted SVG hero banner
│   └── UPGRADE_AUDIT.md          # Forensic audit, Critique 1 & Round 2 hardening log
├── public/favicon.svg            # Custom SVG rhythm-barcode favicon
├── src/
│   ├── components/
│   │   ├── AnnotatedEditor.tsx   # Safe React-node highlight inspector & fix popover
│   │   ├── DiffView.tsx          # Bounded LCS diff + Before/After delta table
│   │   ├── FindingsList.tsx      # Searchable, category-filtered rule diagnostics
│   │   ├── MethodologyView.tsx   # Formulas, citations, caveats & privacy notes
│   │   └── RhythmBarcode.tsx     # Interactive SVG sentence-rhythm barcode
│   ├── nlp/
│   │   ├── analyze.ts            # Pipeline, fix appliers, deltas, MD/JSON export
│   │   ├── diff.ts               # Bounded word-level LCS diff engine
│   │   ├── metrics.ts            # Burstiness, MTLD/lexical & 5× readability math
│   │   ├── profiles.ts           # 4 Style Target Profiles
│   │   ├── rules.ts              # Transparent phrase, passive & opener rules
│   │   ├── samples.ts            # 4 built-in original demo passages
│   │   ├── tokenize.ts           # Offset-preserving tokenizer & syllable estimator
│   │   └── types.ts              # Pure erasable TypeScript interfaces & constants
│   ├── App.tsx                   # Workbench shell, undo stack, theme & export menu
│   ├── main.tsx                  # React 19 root mount
│   └── styles.css                # Editorial Paper & Midnight Ink design system
├── tests/nlp.test.ts             # 19 unit tests across 9 suites
├── index.html                    # Strict CSP & local entry script
└── vite.config.ts                # Clean Vite config (no API-key client defines)
```

---

## Scientific Notes & References

- **Flesch Reading Ease** (1948): `206.835 − 1.015(W/S) − 84.6(Syl/W)`
- **Flesch–Kincaid Grade Level** (Kincaid et al., 1975): `0.39(W/S) + 11.8(Syl/W) − 15.59`
- **Gunning Fog Index** (1952): `0.4 × ((W/S) + 100 × (Complex/W))`
- **Coleman–Liau Index** (1975): `0.0588·L − 0.296·S − 15.8`
- **Automated Readability Index** (Senter & Smith, 1967): `4.71(Chars/W) + 0.5(W/S) − 21.43`
- **MTLD** (McCarthy & Jarvis, 2010): Bidirectional average factor length at `TTR = 0.72`.
- **Burstiness B** (Goh & Barabási, 2008): `(s − μ) / (s + μ) ∈ [−1, 1]`.
- **Silent Reading Rate** (Brysbaert, 2019): 238 WPM English non-fiction average.
- **Detector Bias Context** (Liang et al., 2023, *Patterns*): Non-native English essays show elevated false-positive rates in commercial GPT detectors.

**Known limitations:** Syllable estimation uses an exception table plus orthographic rules (±1 on rare loanwords, surnames, or novel jargon). Passive-voice scanning uses a bounded regex heuristic with an adjective stoplist rather than a neural POS tagger; every passive hit is labeled advisory.

---

## Credits & License

- **Creator:** Aaron Blevens ([`ablevens76`](https://github.com/ablevens76))
- **Portfolio Upgrade & Engineering:** Upgraded with Google Antigravity
- **License:** [MIT License](./LICENSE)
