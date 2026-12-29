import { computeWordDiff } from './diff.ts';
import { computeBurstiness, computeLexicalDiversity, computeReadability } from './metrics.ts';
import { getStyleProfile } from './profiles.ts';
import { runLintRules } from './rules.ts';
import { countParagraphs, sanitizeInputText, splitSentences } from './tokenize.ts';
import { MAX_INPUT_CHARS } from './types.ts';
import type {
  CheckStatus,
  DeltaDirection,
  LintFinding,
  MetricDelta,
  ProfileCheck,
  StyleProfile,
  StyleProfileId,
  StylometryReport,
  TokenInfo,
} from './types.ts';

function evaluateBand(value: number, min: number, max: number, nearPad: number): CheckStatus {
  if (value >= min && value <= max) return 'pass';
  if (value >= min - nearPad && value <= max + nearPad) return 'near';
  return 'miss';
}

function evaluateMax(value: number, max: number, nearPad: number): CheckStatus {
  if (value <= max) return 'pass';
  if (value <= max + nearPad) return 'near';
  return 'miss';
}

function buildProfileChecks(
  profile: StyleProfile,
  report: Pick<StylometryReport, 'burstiness' | 'readability' | 'lintSummary'>,
): ProfileCheck[] {
  const enoughForReadability = report.readability.wordCount >= 25 && report.readability.sentenceCount >= 2;
  const enoughForBurstiness = report.burstiness.sentenceCount >= 3;
  const hasWords = report.readability.wordCount >= 10;

  return [
    {
      id: 'fk-grade',
      label: 'Flesch–Kincaid Grade',
      value: enoughForReadability ? report.readability.fleschKincaidGrade : null,
      formattedValue: enoughForReadability
        ? `Grade ${report.readability.fleschKincaidGrade.toFixed(1)}`
        : 'Need 25+ words',
      targetLabel: `Grade ${profile.fkGrade.min.toFixed(1)}–${profile.fkGrade.max.toFixed(1)}`,
      status: enoughForReadability
        ? evaluateBand(
            report.readability.fleschKincaidGrade,
            profile.fkGrade.min,
            profile.fkGrade.max,
            1.5,
          )
        : 'insufficient',
      note: 'Derived from words/sentence and estimated syllables/word (Kincaid et al., 1975).',
    },
    {
      id: 'burstiness-cv',
      label: 'Burstiness CV (s / μ)',
      value: enoughForBurstiness ? report.burstiness.cv : null,
      formattedValue: enoughForBurstiness ? report.burstiness.cv.toFixed(2) : 'Need 3+ sentences',
      targetLabel: `${profile.burstinessCv.min.toFixed(2)}–${profile.burstinessCv.max.toFixed(2)}`,
      status: enoughForBurstiness
        ? evaluateBand(
            report.burstiness.cv,
            profile.burstinessCv.min,
            profile.burstinessCv.max,
            0.08,
          )
        : 'insufficient',
      note: 'Low CV means metronomic sentence lengths; higher CV mixes punchy and fuller lines.',
    },
    {
      id: 'avg-sentence',
      label: 'Avg Sentence Length',
      value: report.readability.sentenceCount >= 1 ? report.readability.avgWordsPerSentence : null,
      formattedValue:
        report.readability.sentenceCount >= 1
          ? `${report.readability.avgWordsPerSentence.toFixed(1)} words`
          : '—',
      targetLabel: `${profile.avgSentenceWords.min}–${profile.avgSentenceWords.max} words`,
      status:
        report.readability.sentenceCount >= 2
          ? evaluateBand(
              report.readability.avgWordsPerSentence,
              profile.avgSentenceWords.min,
              profile.avgSentenceWords.max,
              3,
            )
          : 'insufficient',
      note: 'Shorter sentences scan faster; occasional long ones add nuance.',
    },
    {
      id: 'passive-ratio',
      label: 'Passive Sentences',
      value: report.readability.sentenceCount >= 2 ? report.lintSummary.passiveRatio : null,
      formattedValue:
        report.readability.sentenceCount >= 1
          ? `${Math.round(report.lintSummary.passiveRatio * 100)}%`
          : '—',
      targetLabel: `≤ ${Math.round(profile.maxPassiveRatio * 100)}%`,
      status:
        report.readability.sentenceCount >= 2
          ? evaluateMax(report.lintSummary.passiveRatio, profile.maxPassiveRatio, 0.08)
          : 'insufficient',
      note: 'Share of sentences with a heuristic be-verb + participle match.',
    },
    {
      id: 'findings-density',
      label: 'Pattern Flag Density',
      value: hasWords ? report.lintSummary.per100Words : null,
      formattedValue: hasWords ? `${report.lintSummary.per100Words.toFixed(1)} / 100w` : '—',
      targetLabel: `≤ ${profile.maxFindingsPer100.toFixed(1)} / 100w`,
      status: hasWords
        ? evaluateMax(report.lintSummary.per100Words, profile.maxFindingsPer100, 1.5)
        : 'insufficient',
      note: 'Clichés, filler transitions, inflated verbs, hedges, nominalizations, passives & openers.',
    },
  ];
}

/**
 * Full synchronous, offline stylometry analysis pipeline.
 */
export function analyzeText(
  rawText: string,
  profileId: StyleProfileId = 'crisp-technical',
): StylometryReport {
  const { text, truncated } = sanitizeInputText(rawText);
  const profile = getStyleProfile(profileId);
  const sentences = splitSentences(text);
  const words: TokenInfo[] = sentences.flatMap((s) => s.words);
  const paragraphCount = countParagraphs(text);

  const burstiness = computeBurstiness(sentences);
  const lexical = computeLexicalDiversity(words);
  const readability = computeReadability(sentences, words);
  const { findings, summary: lintSummary } = runLintRules(text, sentences, words.length);

  const warnings: string[] = [];
  if (truncated) {
    warnings.push(
      `Input exceeded ${MAX_INPUT_CHARS.toLocaleString('en-US')} characters and was truncated for analysis stability.`,
    );
  }
  if (words.length > 0 && words.length < 40) {
    warnings.push(
      'Short sample (< 40 words): readability grades and burstiness vary wildly on tiny excerpts.',
    );
  }
  if (words.length >= 40 && !lexical.mtldReliable) {
    warnings.push('MTLD works best on 50+ words (McCarthy & Jarvis, 2010).');
  }
  if (burstiness.uniformRunMax >= 4) {
    warnings.push(
      `Metronomic run detected: ${burstiness.uniformRunMax} consecutive sentences within ±3 words of each other.`,
    );
  }

  const profileChecks = buildProfileChecks(profile, {
    burstiness,
    readability,
    lintSummary,
  });
  const checksEvaluated = profileChecks.filter((c) => c.status !== 'insufficient').length;
  const checksPassed = profileChecks.filter((c) => c.status === 'pass').length;

  return {
    textLength: text.length,
    truncated,
    paragraphCount,
    profileId,
    burstiness,
    lexical,
    readability,
    findings,
    lintSummary,
    profileChecks,
    checksPassed,
    checksEvaluated,
    sentences,
    warnings,
  };
}

function isSentenceStartBefore(text: string, index: number): boolean {
  const before = text.slice(0, index);
  const trimmed = before.replace(/[ \t]+$/, '');
  if (trimmed.length === 0) return true;
  const last = trimmed[trimmed.length - 1] ?? '';
  return last === '\n' || last === '.' || last === '!' || last === '?';
}

/**
 * Replaces a verified span with `replacement`, cleaning whitespace/orphan
 * capitalization when a phrase is deleted cleanly.
 */
export function applySpanReplacement(
  text: string,
  start: number,
  end: number,
  expectedMatch: string,
  replacement: string,
): { nextText: string; applied: boolean } {
  if (start < 0 || end > text.length || start >= end) {
    return { nextText: text, applied: false };
  }
  if (text.slice(start, end) !== expectedMatch) {
    return { nextText: text, applied: false };
  }

  const prefix = text.slice(0, start);
  let suffix = text.slice(end);
  const insert = replacement;

  // Smart cleanup when deleting a phrase entirely
  if (insert === '') {
    // If deleting a lead-in phrase at sentence start, capitalize the next letter
    if (isSentenceStartBefore(text, start)) {
      suffix = suffix.replace(/^[ \t]+/, '');
      if (/^[a-z]/.test(suffix)) {
        suffix = suffix[0]!.toUpperCase() + suffix.slice(1);
      }
    } else if (prefix.endsWith(' ') && /^[ \t]/.test(suffix)) {
      suffix = suffix.replace(/^[ \t]+/, '');
    } else if (prefix.endsWith(' ') && /^[.,;:!?]/.test(suffix)) {
      return {
        nextText: prefix.slice(0, -1) + suffix,
        applied: true,
      };
    }
  } else if (insert.endsWith(' ') && suffix.startsWith(' ')) {
    suffix = suffix.replace(/^[ \t]+/, '');
  }

  return {
    nextText: prefix + insert + suffix,
    applied: true,
  };
}

export function applySingleFix(
  text: string,
  finding: LintFinding,
): { nextText: string; applied: boolean } {
  if (finding.replacement === null) {
    return { nextText: text, applied: false };
  }
  return applySpanReplacement(
    text,
    finding.start,
    finding.end,
    finding.matchedText,
    finding.replacement,
  );
}

/**
 * Applies all non-overlapping `autoSafe` findings from right to left so earlier
 * character offsets remain exact throughout the batch pass.
 */
export function applyAllSafeFixes(
  text: string,
  findings: readonly LintFinding[],
): { nextText: string; count: number } {
  const safe = findings
    .filter((f) => f.autoSafe && f.replacement !== null)
    .sort((a, b) => b.start - a.start);

  let nextText = text;
  let count = 0;
  let lastAppliedStart = Number.POSITIVE_INFINITY;

  for (const finding of safe) {
    if (finding.end > lastAppliedStart) {
      continue; // guard against any overlap
    }
    const res = applySingleFix(nextText, finding);
    if (res.applied) {
      nextText = res.nextText;
      lastAppliedStart = finding.start;
      count += 1;
    }
  }
  return { nextText, count };
}

function bandDistance(value: number, min: number, max: number): number {
  if (value < min) return min - value;
  if (value > max) return value - max;
  return 0;
}

function formatSigned(value: number, decimals: number, suffix = ''): string {
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) return `0${suffix}`;
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(decimals)}${suffix}`;
}

export function computeDeltas(
  baseline: StylometryReport,
  current: StylometryReport,
  profile: StyleProfile,
): MetricDelta[] {
  const deltas: MetricDelta[] = [];

  // Flags per 100w (lower is better)
  const flagDelta = current.lintSummary.per100Words - baseline.lintSummary.per100Words;
  deltas.push({
    id: 'flags-per-100',
    label: 'Pattern Flags / 100w',
    beforeFormatted: baseline.lintSummary.per100Words.toFixed(1),
    afterFormatted: current.lintSummary.per100Words.toFixed(1),
    deltaFormatted: formatSigned(flagDelta, 1),
    rawDelta: flagDelta,
    direction:
      Math.abs(flagDelta) < 0.05 ? 'neutral' : flagDelta < 0 ? 'improved' : 'regressed',
  });

  // Total flags
  const totalDelta = current.lintSummary.total - baseline.lintSummary.total;
  deltas.push({
    id: 'total-flags',
    label: 'Total Findings',
    beforeFormatted: String(baseline.lintSummary.total),
    afterFormatted: String(current.lintSummary.total),
    deltaFormatted: formatSigned(totalDelta, 0),
    rawDelta: totalDelta,
    direction: totalDelta === 0 ? 'neutral' : totalDelta < 0 ? 'improved' : 'regressed',
  });

  // Burstiness CV (closer to target band is better)
  const cvDelta = current.burstiness.cv - baseline.burstiness.cv;
  const cvBeforeDist = bandDistance(
    baseline.burstiness.cv,
    profile.burstinessCv.min,
    profile.burstinessCv.max,
  );
  const cvAfterDist = bandDistance(
    current.burstiness.cv,
    profile.burstinessCv.min,
    profile.burstinessCv.max,
  );
  deltas.push({
    id: 'burstiness-cv',
    label: 'Burstiness CV',
    beforeFormatted: baseline.burstiness.cv.toFixed(2),
    afterFormatted: current.burstiness.cv.toFixed(2),
    deltaFormatted: formatSigned(cvDelta, 2),
    rawDelta: cvDelta,
    direction:
      Math.abs(cvAfterDist - cvBeforeDist) < 0.01
        ? 'neutral'
        : cvAfterDist < cvBeforeDist
          ? 'improved'
          : 'regressed',
  });

  // FK Grade (closer to profile band is better)
  const fkDelta = current.readability.fleschKincaidGrade - baseline.readability.fleschKincaidGrade;
  const fkBeforeDist = bandDistance(
    baseline.readability.fleschKincaidGrade,
    profile.fkGrade.min,
    profile.fkGrade.max,
  );
  const fkAfterDist = bandDistance(
    current.readability.fleschKincaidGrade,
    profile.fkGrade.min,
    profile.fkGrade.max,
  );
  deltas.push({
    id: 'fk-grade',
    label: 'Flesch–Kincaid Grade',
    beforeFormatted: baseline.readability.fleschKincaidGrade.toFixed(1),
    afterFormatted: current.readability.fleschKincaidGrade.toFixed(1),
    deltaFormatted: formatSigned(fkDelta, 1),
    rawDelta: fkDelta,
    direction:
      Math.abs(fkAfterDist - fkBeforeDist) < 0.1
        ? 'neutral'
        : fkAfterDist < fkBeforeDist
          ? 'improved'
          : 'regressed',
  });

  // MTLD (neutral informational unless both exist)
  const bMtld = baseline.lexical.mtld;
  const cMtld = current.lexical.mtld;
  const mtldDelta = bMtld !== null && cMtld !== null ? cMtld - bMtld : null;
  deltas.push({
    id: 'mtld',
    label: 'MTLD Lexical Diversity',
    beforeFormatted: bMtld !== null ? bMtld.toFixed(1) : 'N/A',
    afterFormatted: cMtld !== null ? cMtld.toFixed(1) : 'N/A',
    deltaFormatted: mtldDelta !== null ? formatSigned(mtldDelta, 1) : '—',
    rawDelta: mtldDelta,
    direction: 'neutral' as DeltaDirection,
  });

  // Passive ratio (lower is better when above cap)
  const passiveDeltaPct = (current.lintSummary.passiveRatio - baseline.lintSummary.passiveRatio) * 100;
  deltas.push({
    id: 'passive-pct',
    label: 'Passive Sentences',
    beforeFormatted: `${Math.round(baseline.lintSummary.passiveRatio * 100)}%`,
    afterFormatted: `${Math.round(current.lintSummary.passiveRatio * 100)}%`,
    deltaFormatted: formatSigned(passiveDeltaPct, 0, '%'),
    rawDelta: passiveDeltaPct,
    direction:
      Math.abs(passiveDeltaPct) < 1
        ? 'neutral'
        : passiveDeltaPct < 0
          ? 'improved'
          : 'regressed',
  });

  // Word count (neutral)
  const wcDelta = current.readability.wordCount - baseline.readability.wordCount;
  deltas.push({
    id: 'word-count',
    label: 'Word Count',
    beforeFormatted: String(baseline.readability.wordCount),
    afterFormatted: String(current.readability.wordCount),
    deltaFormatted: formatSigned(wcDelta, 0),
    rawDelta: wcDelta,
    direction: 'neutral',
  });

  return deltas;
}

export function formatReadingTime(seconds: number): string {
  if (seconds <= 0) return '0s';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function exportReportMarkdown(
  report: StylometryReport,
  profile: StyleProfile,
  baseline?: StylometryReport | null,
): string {
  const lines: string[] = [
    '# HumanizeAI — Prose Craft & Stylometry Report',
    '',
    `> Generated locally on ${new Date().toISOString().slice(0, 10)} · Target Profile: **${profile.name}**`,
    '> Note: This report measures statistical style and readability features only. It does **not** detect AI authorship or guarantee any detector outcome.',
    '',
    '## Summary',
    '',
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Words / Sentences / Paragraphs | ${report.readability.wordCount} / ${report.readability.sentenceCount} / ${report.paragraphCount} |`,
    `| Est. Reading Time (238 wpm) | ${formatReadingTime(report.readability.estimatedReadingSeconds)} |`,
    `| Style Targets Met | ${report.checksPassed} / ${report.checksEvaluated} |`,
    `| Pattern Flags (per 100 words) | ${report.lintSummary.total} (${report.lintSummary.per100Words.toFixed(1)}) |`,
    `| Passive-Voice Sentences | ${report.lintSummary.passiveSentenceCount} (${Math.round(report.lintSummary.passiveRatio * 100)}%) |`,
    '',
    '## Rhythm & Burstiness',
    '',
    `- Mean sentence length: **${report.burstiness.mean.toFixed(2)} words** (median ${report.burstiness.median}, range ${report.burstiness.min}–${report.burstiness.max})`,
    `- Sample std dev (s): **${report.burstiness.stdDev.toFixed(2)}** · Burstiness CV (s/μ): **${report.burstiness.cv.toFixed(3)}**`,
    `- Goh–Barabási B: **${report.burstiness.gohBarabasiB !== null ? report.burstiness.gohBarabasiB.toFixed(3) : 'N/A'}** · Lag-1 autocorrelation (r₁): **${report.burstiness.lag1Autocorrelation !== null ? report.burstiness.lag1Autocorrelation.toFixed(3) : 'N/A'}**`,
    '',
    '## Lexical Diversity',
    '',
    `- Types / Tokens: **${report.lexical.typeCount} / ${report.lexical.tokenCount}** (TTR ${report.lexical.ttr.toFixed(3)})`,
    `- Guiraud Root-TTR: **${report.lexical.rootTtr.toFixed(2)}** · Herdan's C: **${report.lexical.herdanC !== null ? report.lexical.herdanC.toFixed(3) : 'N/A'}**`,
    `- Bidirectional MTLD (0.72): **${report.lexical.mtld !== null ? report.lexical.mtld.toFixed(1) : 'N/A'}**${report.lexical.mtldReliable ? '' : ' (low confidence: < 50 words)'}`,
    `- Hapax legomena ratio: **${(report.lexical.hapaxRatio * 100).toFixed(1)}%** · Content-word ratio: **${(report.lexical.contentWordRatio * 100).toFixed(1)}%**`,
    '',
    '## Readability Indices',
    '',
    `- Flesch Reading Ease: **${report.readability.fleschReadingEase.toFixed(1)}** (${report.readability.fleschBand})`,
    `- Flesch–Kincaid Grade: **${report.readability.fleschKincaidGrade.toFixed(1)}**`,
    `- Gunning Fog Index: **${report.readability.gunningFog.toFixed(1)}**`,
    `- Coleman–Liau Index: **${report.readability.colemanLiau.toFixed(1)}**`,
    `- Automated Readability Index: **${report.readability.automatedReadabilityIndex.toFixed(1)}**`,
  ];

  if (baseline) {
    const deltas = computeDeltas(baseline, report, profile);
    lines.push('', '## Before vs. After Delta', '', '| Metric | Before | After | Delta |', '| --- | --- | --- | --- |');
    for (const d of deltas) {
      lines.push(`| ${d.label} | ${d.beforeFormatted} | ${d.afterFormatted} | ${d.deltaFormatted} |`);
    }
  }

  if (report.findings.length > 0) {
    lines.push('', `## Findings (${report.findings.length})`, '');
    for (const f of report.findings) {
      const safeMatch = f.matchedText.trim().replace(/\n+/g, ' ').replace(/`/g, "'");
      lines.push(`- **[${f.category}]** \`${safeMatch}\` — ${f.displaySuggestion} *(rule: ${f.ruleId})*`);
    }
  } else {
    lines.push('', '## Findings', '', 'No lint findings matched the active rule table.');
  }

  return lines.join('\n') + '\n';
}

export function exportReportJson(
  report: StylometryReport,
  profile: StyleProfile,
  baseline?: StylometryReport | null,
): string {
  const payload = {
    tool: 'HumanizeAI — Prose Craft & Stylometry Workbench',
    version: '2.0.0',
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Measures transparent computational stylometry and readability signals only. Not an AI-authorship detector.',
    profile: {
      id: profile.id,
      name: profile.name,
    },
    metrics: {
      paragraphCount: report.paragraphCount,
      burstiness: report.burstiness,
      lexical: report.lexical,
      readability: report.readability,
      lintSummary: report.lintSummary,
      profileChecks: report.profileChecks,
    },
    findings: report.findings.map((f) => ({
      ruleId: f.ruleId,
      category: f.category,
      severity: f.severity,
      confidence: f.confidence,
      matchedText: f.matchedText,
      sentenceIndex: f.sentenceIndex,
      start: f.start,
      end: f.end,
      replacement: f.replacement,
      suggestion: f.displaySuggestion,
    })),
    deltas: baseline ? computeDeltas(baseline, report, profile) : null,
    warnings: report.warnings,
  };
  return JSON.stringify(payload, null, 2);
}

export { computeWordDiff };
