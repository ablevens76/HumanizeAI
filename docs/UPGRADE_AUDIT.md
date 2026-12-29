# Upgrade Audit — `HumanizeAI`

> Forensic transformation log documenting the shift from an AI Studio API-gated detector prototype to a **100% local Computational Stylometry, Prose Craft & Voice Diagnostics Workbench**.

---

## 1. Pre-Upgrade Forensic Findings (Original Repository)

All 13 original files were read prior to any edits.

| Severity | Finding | Original File Citation |
| --- | --- | --- |
| **Critical (Broken App)** | Missing `<script type="module" src="/index.tsx"></script>` entry tag — local Vite build/dev would not mount React. | `index.html` |
| **Critical (Secret Leak)** | Bundled `env.GEMINI_API_KEY` directly into client-side JS via Vite `define` (`process.env.API_KEY` and `process.env.GEMINI_API_KEY`). | `vite.config.ts:13-16` |
| **Critical (Hard API Wall)** | Module top-level `new GoogleGenAI({ apiKey: process.env.API_KEY })` with zero offline fallback or graceful key handling. | `services/gemini.ts:4` |
| **Critical (Pseudoscience)** | Asked `gemini-2.5-flash` at `temperature: 0.7` to *hallucinate* `aiScore`, `burstinessScore`, `perplexityScore`, and even `sentenceLengths` word counts instead of computing them deterministically. | `services/gemini.ts:6-38, 62-88` |
| **High (Dead/Broken CDN)** | Relied on `https://cdn.tailwindcss.com`, Google Fonts CDN, and an `<script type="importmap">` pointing to `https://aistudiocdn.com/...`. | `index.html:7-45` |
| **High (Security)** | Raw user input interpolated straight into the LLM prompt (`"${input}"`) with no length cap or delimiter hardening; dev server bound `host: '0.0.0.0'`. | `services/gemini.ts:66`, `vite.config.ts:10`, `App.tsx:64-70` |
| **High (Bloat)** | Bundled `@google/genai` and `recharts` solely to display a 10-bar chart of LLM-guessed word counts. | `package.json:13-15`, `components/AnalysisChart.tsx` |
| **Medium (Dead Metric)** | `perplexityScore` was requested from Gemini and typed, yet never rendered anywhere in `OutputPanel.tsx`. | `types.ts:18`, `components/OutputPanel.tsx` |
| **Medium (Identity Drift)** | Folder & HTML `<title>` said `HumanizeAI`, while `package.json`, `metadata.json`, and `App.tsx` said `PatternDetective`. | `index.html:6`, `package.json:2`, `metadata.json:2`, `App.tsx:43` |
| **Medium (UX / A11y / Quality)** | `overflow-hidden` clipped content on `<main>`, low-contrast `text-slate-600` on `bg-slate-950`, missing `aria-*` labels / `<label htmlFor>`, array-index keys, zero tests, zero linter, zero CI, zero `LICENSE`. | `App.tsx`, `components/OutputPanel.tsx`, `README.md` |

---

## 2. Round 1 — Architectural & Product Transformation

- **Re-framed ethically & scientifically:** Pivoted from deceptive "AI detector bypass / likelihood %" to a transparent **Prose Craft & Stylometry Workbench** with clear disclaimers and playful `ablevens76` copy.
- **Removed legacy bloat & leaks:** Deleted `services/gemini.ts`, `components/*`, `App.tsx`, `index.tsx`, `types.ts`, `metadata.json`; uninstalled `@google/genai` and `recharts`; stripped CDN Tailwind, Google Fonts, CDN importmap, and `GEMINI_API_KEY` client defines.
- **Added pure computational linguistics engine (`src/nlp/`):**
  - `types.ts` — erasable TypeScript interfaces, constants (`MAX_INPUT_CHARS = 100_000`, `READING_SPEED_WPM = 238`), category metadata.
  - `tokenize.ts` — CRLF/null sanitizer, abbreviation/URL/decimal/ellipsis-aware sentence splitter preserving exact UTF-16 offsets, exception-backed English syllable estimator, Gunning Fog inflection-aware complex-word check.
  - `metrics.ts` — burstiness (`μ`, sample `s`, population `σ`, `CV`, Goh–Barabási `B`, lag-1 autocorrelation `r₁`, IQR, uniform runs), lexical diversity (`TTR`, Guiraud `R`, Herdan's `C`, bidirectional `MTLD` at `0.72`, hapax ratio, content-word ratio), 5 readability formulas (`FRE`, `FKGL`, `FOG`, `CLI`, `ARI`).
  - `rules.ts` — curated transparent rule table (clichés, transitions, inflated verbs, hedges, nominalizations, irregular + adjective-filtered passive-voice heuristic, opener repetition) with overlap resolution and capitalization preservation.
  - `profiles.ts` — 4 Style Target Profiles (`Crisp Technical`, `Conversational Essay`, `Executive Brief`, `Academic Abstract`).
  - `diff.ts` — bounded prefix/suffix-trimmed word-level LCS diff engine (`MAX_DP_CELLS = 250_000` with line-level/block fallback).
  - `samples.ts` — 4 original demo passages showcasing high-slop, academic, crisp technical, and playful essay profiles.
  - `analyze.ts` — orchestrator, safe right-to-left batch fixer, sentence-start re-capitalization, telemetry delta comparator, Markdown & JSON report exporters.
- **Built editorial UI (`src/`):**
  - Editorial Paper (light default) + Midnight Ink (dark) theme persisted safely in `localStorage`, strict CSP (`connect-src 'self'`), custom SVG `RhythmBarcode` with baseline ghost overlay, safe React-node `AnnotatedEditor`, searchable `FindingsList`, `DiffView`, `MethodologyView`, undo stack, and export dropdown.
- **Added repo polish & automation:** `tests/nlp.test.ts`, `public/favicon.svg`, `docs/assets/banner.svg`, `LICENSE` (MIT, Aaron Blevens `ablevens76`), `eslint.config.js`, `.github/workflows/ci.yml` (`node-version: "24"`).

---

## 3. Critique 1 — Adversarial Review Findings

Running `typecheck`, `lint`, `test`, `build`, and live output inspection across all 4 built-in samples uncovered **9 real issues**:

1. **Syntax error (`src/nlp/tokenize.ts:63`):** Unquoted possessive object key `everyone's: 3` broke TypeScript parsing across `tsc`, `eslint`, `node --test`, and `vite build`.
2. **ESLint `prefer-const` (`src/nlp/analyze.ts:215`):** `let insert = replacement;` was never reassigned.
3. **ESLint `no-useless-escape` (`src/nlp/diff.ts:7`):** Unnecessary `\-` inside character class (also cleaned in `tokenize.ts`).
4. **Dead regex entries (`src/nlp/tokenize.ts`):** `hiatusPatterns` contained two skipped entries (`ia(?![nl]?$)` and `eu(?![ms]|r)`).
5. **Article collision bug (`src/nlp/rules.ts`):** Applying safe fixes to `corporate-slop` produced `"use a end-to-end approach"` (and `"ever-evolving"` → `"changing"` risked `"an changing"`).
6. **Syllable plural gap (`src/nlp/tokenize.ts`):** `create` was in the exception table, but inflected `creates`/`created`/`creating` could drop a syllable via silent-e stripping.
7. **React StrictMode side effect (`src/App.tsx`):** `handleUndo` called `setText` and `showToast` inside the `setUndoStack` functional updater; redundant guard in Baseline button `disabled` expression.
8. **Input cap consistency (`src/components/DiffView.tsx`):** Both baseline/current diff `<textarea>` fields lacked `maxLength={MAX_INPUT_CHARS}`.
9. **Static security scan false positive & test cleanup (`tests/nlp.test.ts`, `AnnotatedEditor.tsx`, `MethodologyView.tsx`):** Raw substring scan flagged prose/comments mentioning the forbidden DOM sink name; test `readability` also had a temporary unused `letters = 23` sanity variable.

Also noted during review: `eslint@9.39.5` emitted an npm deprecation warning during install; retained intentionally for stable compatibility with `eslint-plugin-react-hooks@5.2.0` and `typescript-eslint@8.46.0` (0 vulnerabilities in `npm audit`).

---

## 4. Round 2 — Hardening Fixes

- Removed redundant `everyone's` key (possessive `'s` is already stripped before exception lookup) and added `creates`, `created`, `creating`, `tables`, `smiles`, `makes` to `SYLLABLE_EXCEPTIONS`.
- Cleaned dead hiatus regexes and unnecessary hyphen escapes in `tokenize.ts` and `diff.ts`; fixed `prefer-const` and sanitized backticks in Markdown export inside `analyze.ts`.
- Added `cliche-a-holistic-approach` (`"a holistic approach"` → `"an end-to-end approach"`), updated `cliche-holistic-approach` → `"complete approach"`, changed `cliche-ever-evolving` → `"evolving"`, deduplicated `NON_PARTICIPLE_ED`, and replaced non-null assertion in `preserveCase`.
- Refactored `handleUndo` to execute state updates cleanly outside functional updaters; simplified Baseline `disabled={!hasChangesFromBaseline}`; added `maxLength={MAX_INPUT_CHARS}` on both diff textareas.
- Rephrased comment/copy mentioning raw HTML injection so the strict `src/` forbidden-token test passes with zero exceptions.
- Added regression assertions verifying zero `"a end-to-end"` / `"an changing"` collisions after batch safe fixes.

---

## 5. Final Verification Results

Executed on Windows PowerShell with **Node.js v24.22.1** and **npm 11.19.1**:

- `npm run typecheck` (`tsc --noEmit`): **Exit 0 — 0 errors, 0 warnings**
- `npm run lint` (`eslint .`): **Exit 0 — 0 errors, 0 warnings**
- `npm test` (`node --test tests/*.test.ts`): **Exit 0 — 19/19 passed across 9 suites (192.1 ms)**
- `npm run build` (`vite build`): **Exit 0 — built in 2.36s**
  - `dist/index.html`: `0.99 kB` (`gzip: 0.57 kB`)
  - `dist/assets/index-D1IdnPfy.css`: `20.37 kB` (`gzip: 4.90 kB`)
  - `dist/assets/index-1q-PdqoE.js`: `329.76 kB` (`gzip: 104.18 kB`)
  - **Total gzipped payload:** `~109.65 kB` (zero external network dependencies)
