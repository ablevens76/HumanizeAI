import { MAX_INPUT_CHARS } from './types.ts';
import type { SentenceInfo, TokenInfo } from './types.ts';

/**
 * Common English function words excluded from the content-word ratio metric.
 * Intentionally compact and transparent so results are reproducible offline.
 */
export const FUNCTION_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'nor', 'so', 'yet', 'for',
  'in', 'on', 'at', 'to', 'of', 'by', 'up', 'as', 'if', 'it',
  'with', 'from', 'into', 'onto', 'upon', 'over', 'under', 'after', 'before',
  'between', 'through', 'during', 'without', 'within', 'about', 'against',
  'among', 'around', 'across', 'behind', 'beyond', 'near', 'since', 'until',
  'while', 'where', 'when', 'that', 'this', 'these', 'those', 'which', 'who',
  'whom', 'whose', 'what', 'there', 'here', 'then', 'than', 'also', 'too',
  'very', 'just', 'only', 'even', 'still', 'both', 'each', 'every', 'either',
  'neither', 'some', 'any', 'all', 'most', 'more', 'less', 'few', 'many', 'much',
  'such', 'own', 'same', 'other', 'another',
  'i', 'me', 'my', 'mine', 'myself', 'we', 'us', 'our', 'ours', 'ourselves',
  'you', 'your', 'yours', 'yourself', 'he', 'him', 'his', 'himself',
  'she', 'her', 'hers', 'herself', 'its', 'itself', 'they', 'them', 'their',
  'theirs', 'themselves',
  'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being',
  'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'not', 'no', 'yes', 'because', 'although', 'though', 'unless', 'whether',
  'how', 'why', 'now', 'ever', 'never', 'always', 'often',
]);

/**
 * Curated exception dictionary for English words whose orthography breaks
 * simple vowel-group syllable heuristics (e.g., silent letters, hiatus, acronyms).
 */
const SYLLABLE_EXCEPTIONS: Readonly<Record<string, number>> = {
  // Single-syllable tricky words
  are: 1, were: 1, there: 1, where: 1, here: 1, whole: 1, whose: 1,
  one: 1, once: 1, none: 1, done: 1, gone: 1, some: 1, come: 1,
  queue: 1, queued: 1, ache: 1, aisle: 1, hour: 1, hours: 1,
  our: 1, ours: 1, fire: 1, sure: 1, pure: 1, more: 1, core: 1,
  bore: 1, sore: 1, tore: 1, wore: 1, score: 1, shore: 1, store: 1,
  smile: 1, while: 1, mile: 1, file: 1, style: 1, type: 1, hype: 1,
  the: 1, make: 1, take: 1, like: 1, time: 1, life: 1, line: 1,
  code: 1, mode: 1, node: 1, role: 1, home: 1, note: 1, vote: 1,
  hope: 1, size: 1, wide: 1, side: 1, rule: 1, cute: 1, huge: 1,
  use: 1, used: 1, give: 1, live: 1, love: 1, move: 1, have: 1,
  close: 1, write: 1, prose: 1, voice: 1, choice: 1, noise: 1,
  piece: 1, niece: 1, brief: 1, chief: 1, grief: 1, thief: 1,
  // Common 2-syllable exceptions
  maybe: 2, every: 2, people: 2, subtle: 2, table: 2, little: 2,
  simple: 2, single: 2, double: 2, handle: 2, sample: 2, middle: 2,
  purple: 2, circle: 2, cycle: 2, science: 2, quiet: 2, create: 2,
  lion: 2, poet: 2, poem: 2, diet: 2, fluid: 2, giant: 2, chaos: 2,
  being: 2, doing: 2, going: 2, seeing: 2, saying: 2, business: 2,
  actually: 3, basically: 3, literally: 3, chocolate: 2, different: 3,
  // 3+ syllable exceptions
  area: 3, areas: 3, idea: 3, ideas: 3, creates: 2, created: 3, creating: 3,
  tables: 2, smiles: 1, makes: 1, video: 3, audio: 3, radio: 3,
  media: 3, studio: 3, variable: 4, various: 3, serious: 3, obvious: 3,
  previous: 3, curious: 3, furious: 3, recipe: 3, average: 3, family: 3,
  favorite: 3, camera: 3, separate: 3, several: 3, general: 3, federal: 3,
  interesting: 3, comfortable: 3, temperature: 4, vegetable: 3, library: 3,
  february: 4, wednesday: 2, definitely: 4, immediately: 5, environment: 4,
  algorithm: 4, cooperate: 4, coordinate: 4, recreate: 3, experience: 4,
  everything: 3, everyone: 3, usually: 4, finally: 3,
  really: 2, poetry: 3, theory: 3, reality: 4, quality: 3, society: 4,
  variety: 4, anxiety: 4, priority: 4, dialogue: 3, analysis: 4,
  // Common tech acronyms (pronounced letter-by-letter)
  api: 3, apis: 3, url: 3, urls: 3, sql: 3, css: 3, html: 4,
  http: 4, cli: 3, svg: 3, llm: 3, ai: 2, ui: 2, ux: 2,
  pdf: 3, cpu: 3, gpu: 3, sdk: 3, rfc: 3, pr: 2, qa: 2,
  // Acronyms pronounced as words
  json: 2, yaml: 2, saas: 1, gui: 2,
};

const ABBREVIATIONS: ReadonlySet<string> = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'rev', 'hon', 'gen', 'gov',
  'sen', 'rep', 'st', 'ave', 'blvd', 'rd', 'ln', 'vs', 'etc', 'eg', 'ie',
  'e.g', 'i.e', 'cf', 'al', 'fig', 'vol', 'no', 'pp', 'ed', 'eds', 'inc',
  'ltd', 'corp', 'co', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug',
  'sep', 'sept', 'oct', 'nov', 'dec', 'u.s', 'u.k', 'ph.d', 'm.s', 'b.s',
]);

const WORD_REGEX = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const LETTER_REGEX = /\p{L}/gu;
const DIGIT_REGEX = /\p{N}/gu;

/**
 * Normalizes line endings and strips null control characters without altering
 * prose characters. Enforces MAX_INPUT_CHARS to protect against browser hangs.
 */
export function sanitizeInputText(raw: string): { text: string; truncated: boolean } {
  const cleaned = raw.replace(/\0/g, '').replace(/\r\n?/g, '\n');
  if (cleaned.length > MAX_INPUT_CHARS) {
    return { text: cleaned.slice(0, MAX_INPUT_CHARS), truncated: true };
  }
  return { text: cleaned, truncated: false };
}

/** Normalize curly apostrophes to straight apostrophe for matching/counting. */
export function normalizeTokenText(raw: string): string {
  return raw.toLowerCase().replace(/’/g, "'");
}

function countSinglePartSyllables(part: string): number {
  const word = part.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) {
    return 1; // numeric tokens (e.g., "2026") count as 1 syllable fallback
  }
  const exact = SYLLABLE_EXCEPTIONS[word];
  if (exact !== undefined) {
    return exact;
  }
  if (word.length <= 3) {
    return 1;
  }

  let working = word;
  // Strip silent trailing -e (keep -le after consonant, handled below)
  const isConsonantLe = /[^aeiouy]le$/.test(working);
  if (!isConsonantLe) {
    working = working.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, (match) => {
      // Preserve syllables for -ted/-ded endings (e.g., "started", "needed")
      if (match === 'ed' && /[td]ed$/.test(word)) {
        return match;
      }
      // Preserve syllable for -ces/-ges/-ses/-xes/-zes/-ches/-shes
      if (match.endsWith('es') && /(?:[sxz]|ch|sh)es$/.test(word)) {
        return match;
      }
      return '';
    });
  }

  // Collapse initial silent/semivowel y so "yellow" doesn't double-count
  working = working.replace(/^y/, '');

  const vowelGroups = working.match(/[aeiouy]{1,2}/g);
  let count = vowelGroups ? vowelGroups.length : 1;

  // Handle common English vowel hiatuses split across two syllables
  const hiatusPatterns = [
    /io(?!n)/g, // radio, lion, pioneer (excluding -tion/-sion/-cion)
    /[aeiou]ing$/g, // being, going, doing
    /eo(?!u)/g, // video, neon
    /iu/g, // medium, stadium
    /oa(?![dtlrsk])/g, // oasis, proactive
    /ua(?=[lt])/g, // dual, actual
  ];
  if (/ia$/.test(word) && !/(?:cia|tia|sia)$/.test(word)) {
    count += 1; // utopia, sepia (while avoiding special/inertia)
  }
  for (const pat of hiatusPatterns) {
    const matches = word.match(pat);
    if (!matches) continue;
    if (pat.source === '[aeiou]ing$' && /(?:tion|sion)/.test(word)) continue;
    count += matches.length;
  }
  // Adjust for -y-hiatus like "cooperate" handled by exceptions; avoid overcount on "really", "early", "busy"
  if (/(?:[aeiou]{3})/.test(working) && !/(?:eau|iou|ueu)/.test(working)) {
    count += 1;
  }

  return Math.max(1, count);
}

/**
 * Estimates English syllable count for a single word token.
 * Uses a compact exception table plus orthographic vowel-group rules.
 * Known limitation: rare loanwords, proper names, and novel jargon may be off by ±1.
 */
export function countSyllables(rawWord: string): number {
  const normalized = normalizeTokenText(rawWord).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  if (!normalized) {
    return 0;
  }
  const direct = SYLLABLE_EXCEPTIONS[normalized];
  if (direct !== undefined) {
    return direct;
  }
  // Strip possessive 's for syllable lookup
  const base = normalized.endsWith("'s") ? normalized.slice(0, -2) : normalized;
  const baseException = SYLLABLE_EXCEPTIONS[base];
  if (baseException !== undefined) {
    return baseException;
  }
  // Hyphenated compounds sum their parts
  if (base.includes('-')) {
    const parts = base.split('-').filter((p) => p.length > 0);
    if (parts.length > 1) {
      return parts.reduce((sum, part) => sum + countSinglePartSyllables(part), 0);
    }
  }
  // Contractions like "don't", "can't", "we're" -> ignore apostrophe for syllable pass
  const collapsed = base.replace(/'/g, '');
  return countSinglePartSyllables(collapsed);
}

/**
 * Gunning Fog complex-word test:
 * 3+ syllables, excluding words that only reach 3 syllables via common
 * inflectional suffixes (-ed, -es, -ing) and excluding hyphenated compounds
 * made of shorter parts.
 */
export function isComplexWordForFog(rawWord: string, syllables: number): boolean {
  if (syllables < 3) {
    return false;
  }
  const clean = normalizeTokenText(rawWord).replace(/[^a-z-]/g, '');
  if (!clean) {
    return false;
  }
  if (clean.includes('-')) {
    const parts = clean.split('-').filter(Boolean);
    return parts.some((p) => countSinglePartSyllables(p) >= 3);
  }
  for (const suffix of ['ing', 'es', 'ed']) {
    if (clean.endsWith(suffix) && clean.length > suffix.length + 2) {
      const stem = clean.slice(0, -suffix.length);
      if (countSinglePartSyllables(stem) < 3) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Extracts word tokens with exact UTF-16 character offsets into `text`.
 * Optionally skips tokens outside a slice when `baseOffset` is supplied.
 */
export function tokenizeWords(text: string, baseOffset = 0): TokenInfo[] {
  const tokens: TokenInfo[] = [];
  WORD_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WORD_REGEX.exec(text)) !== null) {
    const raw = match[0];
    const start = baseOffset + match.index;
    const end = start + raw.length;
    const normalized = normalizeTokenText(raw);
    const letterMatches = raw.match(LETTER_REGEX);
    const digitMatches = raw.match(DIGIT_REGEX);
    const letters = letterMatches ? letterMatches.length : 0;
    const digits = digitMatches ? digitMatches.length : 0;
    // Skip pure punctuation artifacts
    if (letters === 0 && digits === 0) {
      continue;
    }
    const syllables = countSyllables(raw);
    const isComplex = isComplexWordForFog(raw, syllables);
    tokens.push({
      text: raw,
      normalized,
      start,
      end,
      letters,
      digits,
      syllables,
      isComplex,
      isContentWord: letters > 0 && !FUNCTION_WORDS.has(normalized),
    });
  }
  return tokens;
}

function getTrailingWordBeforeDot(text: string, dotIndex: number): string {
  let start = dotIndex - 1;
  while (start >= 0 && /[A-Za-z.]/.test(text[start] ?? '')) {
    start -= 1;
  }
  return text.slice(start + 1, dotIndex).toLowerCase();
}

function isAbbreviationAt(text: string, dotIndex: number): boolean {
  const token = getTrailingWordBeforeDot(text, dotIndex);
  if (!token) {
    return false;
  }
  if (ABBREVIATIONS.has(token)) {
    return true;
  }
  // Single capital initial (e.g. "J. R. R. Tolkien")
  if (token.length === 1 && /[A-Z]/.test(text[dotIndex - 1] ?? '')) {
    return true;
  }
  // Dotted initials like "U.S" or "e.g"
  if (/^(?:[a-z]\.)+[a-z]$/.test(token)) {
    return true;
  }
  return false;
}

function isInsideUrl(text: string, dotIndex: number): boolean {
  let left = dotIndex - 1;
  while (left >= 0 && !/\s/.test(text[left] ?? '')) {
    left -= 1;
  }
  const tokenStart = left + 1;
  const prefix = text.slice(tokenStart, dotIndex + 2);
  if (/^https?:\/\//i.test(prefix) || /^www\./i.test(prefix)) {
    return true;
  }
  const nextChar = text[dotIndex + 1] ?? '';
  const prevChar = text[dotIndex - 1] ?? '';
  // File extensions / domains like "example.com" or "index.ts"
  if (/[A-Za-z0-9]/.test(prevChar) && /[a-z0-9]/i.test(nextChar)) {
    return true;
  }
  return false;
}

/**
 * Splits prose into sentences while preserving exact UTF-16 offsets into `text`.
 * Respects common abbreviations, decimal numbers, ellipses, URLs, and paragraph breaks.
 */
export function splitSentences(text: string): SentenceInfo[] {
  const sentences: SentenceInfo[] = [];
  const len = text.length;
  let cursor = 0;

  const pushSentence = (rawStart: number, rawEnd: number) => {
    let start = rawStart;
    let end = rawEnd;
    while (start < end && /\s/.test(text[start] ?? '')) start += 1;
    while (end > start && /\s/.test(text[end - 1] ?? '')) end -= 1;
    if (start >= end) return;
    const slice = text.slice(start, end);
    const words = tokenizeWords(slice, start);
    if (words.length === 0) return;
    const first = words[0];
    if (!first) return;
    sentences.push({
      index: sentences.length,
      text: slice,
      start,
      end,
      words,
      wordCount: words.length,
      firstWord: first.normalized,
      firstWordStart: first.start,
      firstWordEnd: first.end,
    });
  };

  let i = 0;
  while (i < len) {
    const ch = text[i] ?? '';

    // Blank line (paragraph boundary) always breaks sentences cleanly
    if (ch === '\n') {
      let j = i + 1;
      while (j < len && (text[j] === ' ' || text[j] === '\t')) j += 1;
      if (j < len && text[j] === '\n') {
        pushSentence(cursor, i);
        while (j < len && /\s/.test(text[j] ?? '')) j += 1;
        cursor = j;
        i = j;
        continue;
      }
      // Single newline before markdown bullet/heading also ends the line cleanly
      const restLine = text.slice(j, j + 4);
      if (/^(?:[-*+]\s|#+\s|\d+[.)]\s)/.test(restLine)) {
        pushSentence(cursor, i);
        cursor = j;
        i = j;
        continue;
      }
    }

    if (ch === '.' || ch === '!' || ch === '?') {
      // Ellipsis "..." does not terminate unless followed by blank line / EOF
      if (ch === '.' && (text[i + 1] === '.' || text[i - 1] === '.')) {
        i += 1;
        continue;
      }
      // Decimal number like 3.14
      if (
        ch === '.' &&
        /\d/.test(text[i - 1] ?? '') &&
        /\d/.test(text[i + 1] ?? '')
      ) {
        i += 1;
        continue;
      }
      // URLs or domain tokens
      if (ch === '.' && isInsideUrl(text, i)) {
        i += 1;
        continue;
      }
      // Common abbreviations
      if (ch === '.' && isAbbreviationAt(text, i)) {
        i += 1;
        continue;
      }

      // Consume repeated terminal punctuation ("?!") and closing quotes/brackets
      let end = i + 1;
      while (end < len && /[.!?"'”’)\]]/.test(text[end] ?? '')) {
        end += 1;
      }

      // Only split on EOF or whitespace after terminal punctuation
      if (end >= len || /\s/.test(text[end] ?? '')) {
        pushSentence(cursor, end);
        cursor = end;
        i = end;
        continue;
      }
    }

    i += 1;
  }

  if (cursor < len) {
    pushSentence(cursor, len);
  }

  return sentences;
}

export function countParagraphs(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\n\s*\n+/).filter((p) => p.trim().length > 0).length;
}
