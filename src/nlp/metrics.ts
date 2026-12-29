import { READING_SPEED_WPM } from './types.ts';
import type {
  BurstinessMetrics,
  LexicalMetrics,
  ReadabilityMetrics,
  SentenceInfo,
  TokenInfo,
} from './types.ts';

export const MTLD_THRESHOLD = 0.72;
export const MTLD_MIN_TOKENS = 10;
export const MTLD_RELIABLE_TOKENS = 50;

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function computeQuantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const loVal = sorted[lo] ?? 0;
  const hiVal = sorted[hi] ?? loVal;
  return loVal + (hiVal - loVal) * (idx - lo);
}

/**
 * Computes sentence-length burstiness and rhythm statistics.
 * Uses sample stdDev (Bessel's n-1 correction) for CV when n >= 2.
 */
export function computeBurstiness(sentences: readonly SentenceInfo[]): BurstinessMetrics {
  const n = sentences.length;
  if (n === 0) {
    return {
      sentenceCount: 0,
      lengths: [],
      mean: 0,
      stdDev: 0,
      populationStdDev: 0,
      cv: 0,
      gohBarabasiB: null,
      lag1Autocorrelation: null,
      min: 0,
      max: 0,
      median: 0,
      iqr: 0,
      shortCount: 0,
      mediumCount: 0,
      longCount: 0,
      uniformRunMax: 0,
    };
  }

  const lengths = sentences.map((s) => s.wordCount);
  const sum = lengths.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  const sqDiffSum = lengths.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const populationStdDev = Math.sqrt(sqDiffSum / n);
  const stdDev = n >= 2 ? Math.sqrt(sqDiffSum / (n - 1)) : 0;
  const cv = mean > 0 ? stdDev / mean : 0;

  // Goh & Barabási (2008) burstiness parameter: B = (sigma - mu) / (sigma + mu)
  // Defined on [-1, 1]; -1 = strictly periodic, 0 = Poisson-like, +1 = maximally bursty
  const gohBarabasiB =
    n >= 2 && stdDev + mean > 0 ? (stdDev - mean) / (stdDev + mean) : null;

  // Lag-1 Pearson autocorrelation between L[i] and L[i+1]
  let lag1Autocorrelation: number | null = null;
  if (n >= 3) {
    const xs = lengths.slice(0, n - 1);
    const ys = lengths.slice(1);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0;
    let dx = 0;
    let dy = 0;
    for (let i = 0; i < xs.length; i += 1) {
      const a = (xs[i] ?? 0) - mx;
      const b = (ys[i] ?? 0) - my;
      num += a * b;
      dx += a * a;
      dy += b * b;
    }
    const denom = Math.sqrt(dx * dy);
    if (denom > 0) {
      lag1Autocorrelation = num / denom;
    }
  }

  const sorted = [...lengths].sort((a, b) => a - b);
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;
  const median = computeQuantile(sorted, 0.5);
  const q1 = computeQuantile(sorted, 0.25);
  const q3 = computeQuantile(sorted, 0.75);

  let shortCount = 0;
  let mediumCount = 0;
  let longCount = 0;
  let uniformRunMax = 1;
  let currentRun = 1;

  for (let i = 0; i < lengths.length; i += 1) {
    const len = lengths[i] ?? 0;
    if (len <= 10) shortCount += 1;
    else if (len <= 22) mediumCount += 1;
    else longCount += 1;

    if (i > 0) {
      const prev = lengths[i - 1] ?? 0;
      if (Math.abs(len - prev) <= 3) {
        currentRun += 1;
        if (currentRun > uniformRunMax) {
          uniformRunMax = currentRun;
        }
      } else {
        currentRun = 1;
      }
    }
  }

  return {
    sentenceCount: n,
    lengths,
    mean: round(mean, 2),
    stdDev: round(stdDev, 2),
    populationStdDev: round(populationStdDev, 2),
    cv: round(cv, 3),
    gohBarabasiB: gohBarabasiB === null ? null : round(gohBarabasiB, 3),
    lag1Autocorrelation:
      lag1Autocorrelation === null ? null : round(lag1Autocorrelation, 3),
    min,
    max,
    median: round(median, 1),
    iqr: round(q3 - q1, 1),
    shortCount,
    mediumCount,
    longCount,
    uniformRunMax,
  };
}

/**
 * Single-direction MTLD factor count (McCarthy & Jarvis, 2010).
 * Walks sequentially, closing a factor whenever segment TTR drops to <= threshold.
 */
function computeMtldDirection(tokens: readonly string[], threshold = MTLD_THRESHOLD): number | null {
  const n = tokens.length;
  if (n < MTLD_MIN_TOKENS) {
    return null;
  }

  let factors = 0;
  let segTokens = 0;
  const segTypes = new Set<string>();

  for (let i = 0; i < n; i += 1) {
    const tok = tokens[i];
    if (tok === undefined) continue;
    segTokens += 1;
    segTypes.add(tok);
    const ttr = segTypes.size / segTokens;
    if (ttr <= threshold) {
      factors += 1;
      segTokens = 0;
      segTypes.clear();
    }
  }

  // Add proportional partial factor for remaining tokens
  if (segTokens > 0) {
    const trailingTtr = segTypes.size / segTokens;
    const partial = (1 - trailingTtr) / (1 - threshold);
    if (partial > 0) {
      factors += partial;
    }
  }

  if (factors <= 0) {
    // Every token was unique (trailingTtr === 1); MTLD is mathematically undefined (∞)
    return null;
  }
  return n / factors;
}

/**
 * Computes lexical diversity indices: TTR, Guiraud's Root-TTR, Herdan's C,
 * bidirectional MTLD, hapax legomena ratio, and content-word ratio.
 */
export function computeLexicalDiversity(words: readonly TokenInfo[]): LexicalMetrics {
  const n = words.length;
  if (n === 0) {
    return {
      tokenCount: 0,
      typeCount: 0,
      ttr: 0,
      rootTtr: 0,
      herdanC: null,
      mtld: null,
      mtldForward: null,
      mtldBackward: null,
      mtldReliable: false,
      hapaxCount: 0,
      hapaxRatio: 0,
      contentWordRatio: 0,
    };
  }

  const freq = new Map<string, number>();
  const normalizedList: string[] = [];
  let contentCount = 0;

  for (const w of words) {
    normalizedList.push(w.normalized);
    freq.set(w.normalized, (freq.get(w.normalized) ?? 0) + 1);
    if (w.isContentWord) {
      contentCount += 1;
    }
  }

  const typeCount = freq.size;
  let hapaxCount = 0;
  for (const count of freq.values()) {
    if (count === 1) {
      hapaxCount += 1;
    }
  }

  const ttr = typeCount / n;
  const rootTtr = typeCount / Math.sqrt(n);
  const herdanC = n > 1 && typeCount > 1 ? Math.log(typeCount) / Math.log(n) : null;

  const mtldForward = computeMtldDirection(normalizedList);
  const reversed = [...normalizedList].reverse();
  const mtldBackward = computeMtldDirection(reversed);

  let mtld: number | null = null;
  if (mtldForward !== null && mtldBackward !== null) {
    mtld = (mtldForward + mtldBackward) / 2;
  } else if (mtldForward !== null) {
    mtld = mtldForward;
  } else if (mtldBackward !== null) {
    mtld = mtldBackward;
  }

  return {
    tokenCount: n,
    typeCount,
    ttr: round(ttr, 3),
    rootTtr: round(rootTtr, 2),
    herdanC: herdanC === null ? null : round(herdanC, 3),
    mtld: mtld === null ? null : round(mtld, 1),
    mtldForward: mtldForward === null ? null : round(mtldForward, 1),
    mtldBackward: mtldBackward === null ? null : round(mtldBackward, 1),
    mtldReliable: n >= MTLD_RELIABLE_TOKENS,
    hapaxCount,
    hapaxRatio: round(hapaxCount / n, 3),
    contentWordRatio: round(contentCount / n, 3),
  };
}

export function classifyFleschEase(score: number): string {
  if (score >= 90) return 'Very Easy (5th grade)';
  if (score >= 80) return 'Easy (6th grade)';
  if (score >= 70) return 'Fairly Easy (7th grade)';
  if (score >= 60) return 'Standard (8th–9th grade)';
  if (score >= 50) return 'Fairly Difficult (High school)';
  if (score >= 30) return 'Difficult (College)';
  return 'Very Difficult (Graduate+)';
}

/**
 * Computes standard English readability formulas:
 * - Flesch Reading Ease (Flesch, 1948)
 * - Flesch–Kincaid Grade Level (Kincaid et al., 1975)
 * - Gunning Fog Index (Gunning, 1952)
 * - Coleman–Liau Index (Coleman & Liau, 1975)
 * - Automated Readability Index (Senter & Smith, 1967)
 */
export function computeReadability(
  sentences: readonly SentenceInfo[],
  words: readonly TokenInfo[],
): ReadabilityMetrics {
  const sentenceCount = sentences.length;
  const wordCount = words.length;

  if (sentenceCount === 0 || wordCount === 0) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      letterCount: 0,
      charCount: 0,
      complexWordCount: 0,
      avgWordsPerSentence: 0,
      avgSyllablesPerWord: 0,
      fleschReadingEase: 0,
      fleschBand: 'No text yet',
      fleschKincaidGrade: 0,
      gunningFog: 0,
      colemanLiau: 0,
      automatedReadabilityIndex: 0,
      estimatedReadingSeconds: 0,
      isReliable: false,
    };
  }

  let syllableCount = 0;
  let letterCount = 0;
  let digitCount = 0;
  let complexWordCount = 0;

  for (const w of words) {
    syllableCount += w.syllables;
    letterCount += w.letters;
    digitCount += w.digits;
    if (w.isComplex) {
      complexWordCount += 1;
    }
  }

  const charCount = letterCount + digitCount;
  const wps = wordCount / sentenceCount;
  const spw = syllableCount / wordCount;

  const fre = 206.835 - 1.015 * wps - 84.6 * spw;
  const fkgl = Math.max(0, 0.39 * wps + 11.8 * spw - 15.59);
  const fog = Math.max(0, 0.4 * (wps + 100 * (complexWordCount / wordCount)));

  const L = (letterCount / wordCount) * 100;
  const S = (sentenceCount / wordCount) * 100;
  const cli = Math.max(0, 0.0588 * L - 0.296 * S - 15.8);

  const ari = Math.max(0, 4.71 * (charCount / wordCount) + 0.5 * wps - 21.43);

  const estimatedReadingSeconds = Math.max(1, Math.ceil((wordCount / READING_SPEED_WPM) * 60));

  return {
    wordCount,
    sentenceCount,
    syllableCount,
    letterCount,
    charCount,
    complexWordCount,
    avgWordsPerSentence: round(wps, 2),
    avgSyllablesPerWord: round(spw, 2),
    fleschReadingEase: round(fre, 1),
    fleschBand: classifyFleschEase(fre),
    fleschKincaidGrade: round(fkgl, 1),
    gunningFog: round(fog, 1),
    colemanLiau: round(cli, 1),
    automatedReadabilityIndex: round(ari, 1),
    estimatedReadingSeconds,
    isReliable: wordCount >= 40 && sentenceCount >= 2,
  };
}
