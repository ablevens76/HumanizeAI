import type { DiffResult, DiffSegment } from './types.ts';

const MAX_DP_CELLS = 250_000;

function splitDiffTokens(text: string): string[] {
  if (!text) return [];
  return text.match(/\s+|[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu) ?? [];
}

function isWordToken(tok: string): boolean {
  return /[\p{L}\p{N}]/u.test(tok);
}

function mergeAdjacent(segments: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) continue;
    const prev = out[out.length - 1];
    if (prev && prev.type === seg.type) {
      out[out.length - 1] = { type: prev.type, text: prev.text + seg.text };
    } else {
      out.push(seg);
    }
  }
  return out;
}

function countDiffStats(segments: DiffSegment[], usedFallback: boolean) {
  let addedWords = 0;
  let removedWords = 0;
  let unchangedWords = 0;
  for (const seg of segments) {
    const tokens = splitDiffTokens(seg.text);
    const words = tokens.filter(isWordToken).length;
    if (seg.type === 'add') addedWords += words;
    else if (seg.type === 'remove') removedWords += words;
    else unchangedWords += words;
  }
  return {
    addedWords,
    removedWords,
    unchangedWords,
    netWords: addedWords - removedWords,
    usedFallback,
  };
}

function computeLcsSegments(a: string[], b: string[]): DiffSegment[] {
  const m = a.length;
  const n = b.length;
  const stride = n + 1;
  const dp = new Uint32Array((m + 1) * stride);

  for (let i = m - 1; i >= 0; i -= 1) {
    const aTok = a[i];
    for (let j = n - 1; j >= 0; j -= 1) {
      if (aTok === b[j]) {
        dp[i * stride + j] = (dp[(i + 1) * stride + (j + 1)] ?? 0) + 1;
      } else {
        const down = dp[(i + 1) * stride + j] ?? 0;
        const right = dp[i * stride + (j + 1)] ?? 0;
        dp[i * stride + j] = down >= right ? down : right;
      }
    }
  }

  const out: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    const aTok = a[i] ?? '';
    const bTok = b[j] ?? '';
    if (aTok === bTok) {
      out.push({ type: 'equal', text: aTok });
      i += 1;
      j += 1;
    } else {
      const down = dp[(i + 1) * stride + j] ?? 0;
      const right = dp[i * stride + (j + 1)] ?? 0;
      if (down >= right) {
        out.push({ type: 'remove', text: aTok });
        i += 1;
      } else {
        out.push({ type: 'add', text: bTok });
        j += 1;
      }
    }
  }
  while (i < m) {
    out.push({ type: 'remove', text: a[i] ?? '' });
    i += 1;
  }
  while (j < n) {
    out.push({ type: 'add', text: b[j] ?? '' });
    j += 1;
  }
  return out;
}

/**
 * Computes a bounded word-level diff between `before` and `after`.
 * Trims common prefix/suffix first; falls back to line-level LCS or block diff
 * if the changed middle exceeds MAX_DP_CELLS so large documents never hang.
 */
export function computeWordDiff(before: string, after: string): DiffResult {
  if (before === after) {
    const segments: DiffSegment[] = before ? [{ type: 'equal', text: before }] : [];
    return { segments, stats: countDiffStats(segments, false) };
  }

  const a = splitDiffTokens(before);
  const b = splitDiffTokens(after);

  let prefix = 0;
  const maxPrefix = Math.min(a.length, b.length);
  while (prefix < maxPrefix && a[prefix] === b[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  const maxSuffix = Math.min(a.length - prefix, b.length - prefix);
  while (
    suffix < maxSuffix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);

  const prefixSegs: DiffSegment[] =
    prefix > 0 ? [{ type: 'equal', text: a.slice(0, prefix).join('') }] : [];
  const suffixSegs: DiffSegment[] =
    suffix > 0 ? [{ type: 'equal', text: a.slice(a.length - suffix).join('') }] : [];

  let midSegs: DiffSegment[];
  let usedFallback = false;

  if (midA.length === 0 && midB.length === 0) {
    midSegs = [];
  } else if (midA.length * midB.length <= MAX_DP_CELLS) {
    midSegs = computeLcsSegments(midA, midB);
  } else {
    usedFallback = true;
    const beforeMid = midA.join('');
    const afterMid = midB.join('');
    const linesA = beforeMid.match(/[^\n]*\n|[^\n]+/g) ?? [];
    const linesB = afterMid.match(/[^\n]*\n|[^\n]+/g) ?? [];
    if (linesA.length * linesB.length <= MAX_DP_CELLS) {
      midSegs = computeLcsSegments(linesA, linesB);
    } else {
      midSegs = [
        ...(beforeMid ? [{ type: 'remove' as const, text: beforeMid }] : []),
        ...(afterMid ? [{ type: 'add' as const, text: afterMid }] : []),
      ];
    }
  }

  const segments = mergeAdjacent([...prefixSegs, ...midSegs, ...suffixSegs]);
  return {
    segments,
    stats: countDiffStats(segments, usedFallback),
  };
}
