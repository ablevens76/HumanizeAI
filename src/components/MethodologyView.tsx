import React from 'react';

export const MethodologyView: React.FC = () => {
  return (
    <div className="docs-grid">
      <article className="doc-card">
        <h3>Why No “AI Probability %” Score?</h3>
        <p>
          Earlier prototypes asked a language model at <code>temperature: 0.7</code> to hallucinate
          an “AI likelihood %”, a “perplexity score”, and even its own sentence word counts. That
          was theater, not linguistics.
        </p>
        <ul>
          <li>
            Published evaluations (e.g., Liang et al., 2023, <em>Patterns</em>) show commercial AI
            detectors frequently misclassify clear, lower-perplexity prose by non-native English
            writers as synthetic.
          </li>
          <li>
            Domain shifts, light editing, and short samples swing black-box detector scores wildly
            with zero reproducible math.
          </li>
          <li>
            <strong>Honest scope:</strong> HumanizeAI measures transparent prose-craft signals so
            you write crisply in <em>your own voice</em> — never to spoof authorship detectors.
          </li>
        </ul>
      </article>

      <article className="doc-card">
        <h3>Burstiness &amp; Cadence Formulas</h3>
        <p>Computed directly on segmented sentence word counts <code>L₁ … Lₙ</code>:</p>
        <div className="formula-box">CV = s / μ   (s = sample std dev, n − 1)</div>
        <div className="formula-box">B = (s − μ) / (s + μ)   [Goh &amp; Barabási, 2008]</div>
        <div className="formula-box">r₁ = Pearson(L[1..n−1], L[2..n])   (n ≥ 3)</div>
        <ul>
          <li>
            <strong>CV</strong> is dimensionless: ~0.2 feels flat/metronomic; 0.45–0.90 reads
            varied without whiplash.
          </li>
          <li>
            <strong>Goh–Barabási B</strong> lives in <code>[−1, +1]</code>: −1 is identical
            sentence lengths, 0 is exponential/Poisson-like spread, &gt; 0 is strongly bursty.
          </li>
          <li>
            <strong>Lag-1 autocorrelation (r₁)</strong>: positive = runs of similar-length lines;
            negative = deliberate short–long–short alternation.
          </li>
        </ul>
      </article>

      <article className="doc-card">
        <h3>Lexical Diversity</h3>
        <div className="formula-box">TTR = V / N   ·   Guiraud R = V / √N</div>
        <div className="formula-box">Herdan’s C = log(V) / log(N)   ·   Hapax = V₁ / N</div>
        <div className="formula-box">MTLD = (MTLD_fwd + MTLD_bwd) / 2   (TTR₀ = 0.72)</div>
        <p>
          Raw <strong>TTR</strong> drops mechanically as documents grow longer, so never compare
          raw TTR between a tweet and a thesis. <strong>Bidirectional MTLD</strong> (McCarthy &amp;
          Jarvis, 2010) measures mean factor length before TTR hits 0.72 and stabilizes once a text
          reaches ~50+ words. If every single token is unique (no repeats), MTLD is mathematically
          unbounded and reported as <code>N/A</code>.
        </p>
      </article>

      <article className="doc-card">
        <h3>Readability Indices</h3>
        <div className="formula-box">FRE = 206.835 − 1.015(W/S) − 84.6(Syl/W)</div>
        <div className="formula-box">FKGL = 0.39(W/S) + 11.8(Syl/W) − 15.59</div>
        <div className="formula-box">FOG = 0.4 × ((W/S) + 100 × (Complex/W))</div>
        <div className="formula-box">CLI = 0.0588·L − 0.296·S − 15.8</div>
        <div className="formula-box">ARI = 4.71(Chars/W) + 0.5(W/S) − 21.43</div>
        <p>
          <strong>Known limitation:</strong> syllable counting uses a curated exception dictionary
          plus English orthographic rules (typically ±1 on rare loanwords, surnames, or novel
          acronyms). Reading time assumes <strong>238 WPM</strong> adult silent non-fiction speed
          (Brysbaert, 2019).
        </p>
      </article>

      <article className="doc-card">
        <h3>Rule Table &amp; Heuristic Caveats</h3>
        <ul>
          <li>
            <strong>Phrase rules</strong> (clichés, filler transitions, inflated verbs, hedging
            stacks, light-verb nominalizations) are curated, deterministic, and inspectable by
            <code>ruleId</code> in <code>src/nlp/rules.ts</code>.
          </li>
          <li>
            <strong>Passive-voice scan</strong> uses a bounded <code>be</code>-verb + optional
            adverb + past-participle regex with an irregular-participle list and an adjective
            stoplist. Without a full neural POS tagger, occasional predicate adjectives can still
            false-positive — every passive hit is flagged <em>heuristic / advisory</em>.
          </li>
          <li>
            <strong>Safe batch fixes</strong> only rewrite unambiguous spans marked
            <code>autoSafe: true</code>, applied right-to-left so character offsets stay exact.
          </li>
        </ul>
      </article>

      <article className="doc-card">
        <h3>Hidden High-Leverage Uses &amp; Privacy</h3>
        <ul>
          <li><strong>PR / RFC prose linting:</strong> catch bloated nominalizations before review.</li>
          <li><strong>ESL fairness audit:</strong> verify clarity without trusting biased AI-detector scores.</li>
          <li><strong>Podcast / talk script pacing:</strong> inspect the rhythm barcode for breathless long runs.</li>
          <li><strong>Release-note compression:</strong> lock baseline, apply safe fixes, export Delta Markdown.</li>
          <li><strong>Personal voice drift tracking:</strong> save exported JSON snapshots across essays.</li>
        </ul>
        <p style={{ marginTop: '0.65rem' }}>
          <strong>Privacy guarantee:</strong> 100% of parsing, math, diffing, and exporting executes
          locally in your browser. Zero network requests, zero API keys, zero telemetry, strict CSP
          (<code>connect-src 'self'</code>), and zero raw HTML injection sinks.
        </p>
      </article>
    </div>
  );
};
