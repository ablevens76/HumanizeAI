export const MAX_INPUT_CHARS = 100_000;
export const READING_SPEED_WPM = 238; // Brysbaert (2019) adult silent non-fiction mean

export const STYLE_PROFILE_IDS = [
  'crisp-technical',
  'conversational-essay',
  'executive-brief',
  'academic-abstract',
] as const;

export type StyleProfileId = (typeof STYLE_PROFILE_IDS)[number];

export const LINT_CATEGORIES = [
  'cliche',
  'transition',
  'inflated_verb',
  'hedging',
  'passive',
  'nominalization',
  'opener',
] as const;

export type LintCategory = (typeof LINT_CATEGORIES)[number];

export const LINT_CATEGORY_META: Record<
  LintCategory,
  { label: string; shortLabel: string; description: string; colorVar: string }
> = {
  cliche: {
    label: 'AI-ism / Cliché',
    shortLabel: 'Cliché',
    description: 'Overused LLM-era phrases and corporate buzzwords that flatten voice.',
    colorVar: '--cat-cliche',
  },
  transition: {
    label: 'Filler Transition',
    shortLabel: 'Transition',
    description: 'Formulaic signpost connectors that often work better deleted or replaced.',
    colorVar: '--cat-transition',
  },
  inflated_verb: {
    label: 'Inflated Verb',
    shortLabel: 'Inflated Verb',
    description: 'Polysyllabic boardroom verbs with crisper everyday equivalents.',
    colorVar: '--cat-verb',
  },
  hedging: {
    label: 'Hedging / Throat-Clearing',
    shortLabel: 'Hedge',
    description: 'Stacked qualifiers and lead-ins that delay the actual claim.',
    colorVar: '--cat-hedge',
  },
  passive: {
    label: 'Passive Voice',
    shortLabel: 'Passive',
    description: 'Heuristic be-verb + past-participle scan (false positives possible for adjectives).',
    colorVar: '--cat-passive',
  },
  nominalization: {
    label: 'Nominalization',
    shortLabel: 'Nominalization',
    description: 'Verbs trapped inside abstract nouns paired with weak light verbs.',
    colorVar: '--cat-nominal',
  },
  opener: {
    label: 'Opener Repetition',
    shortLabel: 'Opener',
    description: 'Consecutive or over-represented identical sentence starters.',
    colorVar: '--cat-opener',
  },
};

export interface TokenInfo {
  readonly text: string;
  readonly normalized: string;
  readonly start: number;
  readonly end: number;
  readonly letters: number;
  readonly digits: number;
  readonly syllables: number;
  readonly isComplex: boolean;
  readonly isContentWord: boolean;
}

export interface SentenceInfo {
  readonly index: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly words: TokenInfo[];
  readonly wordCount: number;
  readonly firstWord: string;
  readonly firstWordStart: number;
  readonly firstWordEnd: number;
}

export interface BurstinessMetrics {
  readonly sentenceCount: number;
  readonly lengths: number[];
  readonly mean: number;
  /** Sample standard deviation (Bessel's n-1 correction) when n >= 2, else 0. */
  readonly stdDev: number;
  /** Population standard deviation (denominator n) for descriptive comparison. */
  readonly populationStdDev: number;
  /** Coefficient of variation (stdDev / mean); dimensionless burstiness ratio. */
  readonly cv: number;
  /** Goh–Barabási (2008) burstiness parameter B = (sigma - mu) / (sigma + mu) in [-1, 1]. */
  readonly gohBarabasiB: number | null;
  /** Lag-1 Pearson autocorrelation of sentence lengths; null when n < 3 or zero variance. */
  readonly lag1Autocorrelation: number | null;
  readonly min: number;
  readonly max: number;
  readonly median: number;
  readonly iqr: number;
  readonly shortCount: number;
  readonly mediumCount: number;
  readonly longCount: number;
  readonly uniformRunMax: number;
}

export interface LexicalMetrics {
  readonly tokenCount: number;
  readonly typeCount: number;
  /** Raw Type-Token Ratio (V / N). Sensitive to text length. */
  readonly ttr: number;
  /** Guiraud's Index / Root-TTR (V / sqrt(N)). */
  readonly rootTtr: number;
  /** Herdan's C (log(V) / log(N)) when N > 1 and V > 1. */
  readonly herdanC: number | null;
  /** Bidirectional MTLD (McCarthy & Jarvis, 2010), threshold 0.72. Null when undefined (all unique or < 10 tokens). */
  readonly mtld: number | null;
  readonly mtldForward: number | null;
  readonly mtldBackward: number | null;
  /** True when tokenCount >= 50 (recommended floor for stable MTLD). */
  readonly mtldReliable: boolean;
  readonly hapaxCount: number;
  /** Fraction of tokens occurring exactly once (V1 / N). */
  readonly hapaxRatio: number;
  readonly contentWordRatio: number;
}

export interface ReadabilityMetrics {
  readonly wordCount: number;
  readonly sentenceCount: number;
  readonly syllableCount: number;
  readonly letterCount: number;
  readonly charCount: number;
  readonly complexWordCount: number;
  readonly avgWordsPerSentence: number;
  readonly avgSyllablesPerWord: number;
  readonly fleschReadingEase: number;
  readonly fleschBand: string;
  readonly fleschKincaidGrade: number;
  readonly gunningFog: number;
  readonly colemanLiau: number;
  readonly automatedReadabilityIndex: number;
  readonly estimatedReadingSeconds: number;
  /** True when wordCount >= 40 and sentenceCount >= 2. */
  readonly isReliable: boolean;
}

export type FindingSeverity = 'warn' | 'advisory';
export type FindingConfidence = 'high' | 'medium';

export interface LintFinding {
  readonly id: string;
  readonly ruleId: string;
  readonly category: LintCategory;
  readonly severity: FindingSeverity;
  readonly confidence: FindingConfidence;
  readonly title: string;
  readonly explanation: string;
  readonly matchedText: string;
  readonly start: number;
  readonly end: number;
  readonly sentenceIndex: number;
  /** Concrete replacement string (empty string means clean deletion), or null if manual edit required. */
  readonly replacement: string | null;
  /** True when blind automatic replacement is grammatically low-risk. */
  readonly autoSafe: boolean;
  readonly displaySuggestion: string;
}

export interface LintSummary {
  readonly total: number;
  readonly autoSafeCount: number;
  readonly per100Words: number;
  readonly passiveSentenceCount: number;
  readonly passiveRatio: number;
  readonly byCategory: Record<LintCategory, number>;
}

export interface MetricBand {
  readonly min: number;
  readonly max: number;
  readonly unit?: string;
}

export interface StyleProfile {
  readonly id: StyleProfileId;
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly bestFor: string;
  readonly fkGrade: MetricBand;
  readonly fleschEase: MetricBand;
  readonly burstinessCv: MetricBand;
  readonly avgSentenceWords: MetricBand;
  readonly maxPassiveRatio: number;
  readonly maxFindingsPer100: number;
}

export type CheckStatus = 'pass' | 'near' | 'miss' | 'insufficient';

export interface ProfileCheck {
  readonly id: string;
  readonly label: string;
  readonly value: number | null;
  readonly formattedValue: string;
  readonly targetLabel: string;
  readonly status: CheckStatus;
  readonly note: string;
}

export interface StylometryReport {
  readonly textLength: number;
  readonly truncated: boolean;
  readonly paragraphCount: number;
  readonly profileId: StyleProfileId;
  readonly burstiness: BurstinessMetrics;
  readonly lexical: LexicalMetrics;
  readonly readability: ReadabilityMetrics;
  readonly findings: LintFinding[];
  readonly lintSummary: LintSummary;
  readonly profileChecks: ProfileCheck[];
  readonly checksPassed: number;
  readonly checksEvaluated: number;
  readonly sentences: SentenceInfo[];
  readonly warnings: string[];
}

export type DeltaDirection = 'improved' | 'regressed' | 'neutral';

export interface MetricDelta {
  readonly id: string;
  readonly label: string;
  readonly beforeFormatted: string;
  readonly afterFormatted: string;
  readonly deltaFormatted: string;
  readonly rawDelta: number | null;
  readonly direction: DeltaDirection;
}

export interface DiffSegment {
  readonly type: 'equal' | 'add' | 'remove';
  readonly text: string;
}

export interface DiffStats {
  readonly addedWords: number;
  readonly removedWords: number;
  readonly unchangedWords: number;
  readonly netWords: number;
  readonly usedFallback: boolean;
}

export interface DiffResult {
  readonly segments: DiffSegment[];
  readonly stats: DiffStats;
}

export interface TextSample {
  readonly id: string;
  readonly name: string;
  readonly badge: string;
  readonly description: string;
  readonly recommendedProfile: StyleProfileId;
  readonly text: string;
}
