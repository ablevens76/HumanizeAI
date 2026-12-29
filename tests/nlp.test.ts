import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeText,
  applyAllSafeFixes,
  applySingleFix,
  applySpanReplacement,
  computeDeltas,
  exportReportJson,
  exportReportMarkdown,
} from '../src/nlp/analyze.ts';
import { computeWordDiff } from '../src/nlp/diff.ts';
import {
  computeBurstiness,
  computeLexicalDiversity,
  computeReadability,
} from '../src/nlp/metrics.ts';
import { getStyleProfile } from '../src/nlp/profiles.ts';
import { preserveCase, runLintRules } from '../src/nlp/rules.ts';
import { TEXT_SAMPLES } from '../src/nlp/samples.ts';
import {
  countParagraphs,
  countSyllables,
  isComplexWordForFog,
  sanitizeInputText,
  splitSentences,
  tokenizeWords,
} from '../src/nlp/tokenize.ts';
import { MAX_INPUT_CHARS } from '../src/nlp/types.ts';

describe('syllable counting & Fog complexity', () => {
  it('handles tricky English monosyllables, silent-e, hiatus, and exceptions', () => {
    const cases: Array<[string, number]> = [
      ['', 0],
      ['the', 1],
      ['cat', 1],
      ['make', 1],
      ['queue', 1],
      ['smile', 1],
      ['hour', 1],
      ['table', 2],
      ['subtle', 2],
      ['people', 2],
      ['started', 2],
      ['needed', 2],
      ['walked', 1],
      ['business', 2],
      ['chocolate', 2],
      ['idea', 3],
      ['video', 3],
      ['area', 3],
      ['algorithm', 4],
      ['immediately', 5],
      ['api', 3],
      ['json', 2],
      ['well-known', 2],
      ["don't", 1],
    ];
    for (const [word, expected] of cases) {
      assert.equal(countSyllables(word), expected, `Expected "${word}" to have ${expected} syllable(s)`);
    }
  });

  it('excludes simple -ed/-es/-ing inflections in Gunning Fog complex-word check', () => {
    assert.equal(isComplexWordForFog('created', countSyllables('created')), false);
    assert.equal(isComplexWordForFog('operating', countSyllables('operating')), true);
    assert.equal(isComplexWordForFog('algorithm', countSyllables('algorithm')), true);
    assert.equal(isComplexWordForFog('simple', countSyllables('simple')), false);
    assert.equal(isComplexWordForFog('well-informed', countSyllables('well-informed')), false);
  });
});

describe('sentence splitting & exact offsets', () => {
  it('respects abbreviations, decimals, ellipses, URLs, and quoted endings', () => {
    const text =
      'Dr. Smith measured 3.14 seconds in the U.S. lab! Wait... see https://example.com/a.b for details. "Really?" she asked.';
    const sentences = splitSentences(text);
    assert.equal(sentences.length, 4);
    assert.equal(sentences[0]?.text, 'Dr. Smith measured 3.14 seconds in the U.S. lab!');
    assert.equal(sentences[1]?.text, 'Wait... see https://example.com/a.b for details.');
    assert.equal(sentences[2]?.text, '"Really?"');
    assert.equal(sentences[3]?.text, 'she asked.');

    // Verify exact UTF-16 offset invariant for every sentence and word token
    for (const s of sentences) {
      assert.equal(text.slice(s.start, s.end), s.text);
      for (const w of s.words) {
        assert.equal(text.slice(w.start, w.end), w.text);
      }
    }
  });

  it('sanitizes null bytes, normalizes CRLF, and caps huge input', () => {
    const dirty = 'Hello\0 world\r\nSecond line\rThird';
    const clean = sanitizeInputText(dirty);
    assert.equal(clean.truncated, false);
    assert.equal(clean.text, 'Hello world\nSecond line\nThird');

    const huge = 'a'.repeat(MAX_INPUT_CHARS + 500);
    const capped = sanitizeInputText(huge);
    assert.equal(capped.truncated, true);
    assert.equal(capped.text.length, MAX_INPUT_CHARS);
  });

  it('counts paragraphs cleanly', () => {
    assert.equal(countParagraphs('   '), 0);
    assert.equal(countParagraphs('One paragraph.'), 1);
    assert.equal(countParagraphs('One.\n\nTwo.\n   \nThree.'), 3);
  });
});

describe('burstiness & rhythm math', () => {
  it('returns zeroed metrics for empty text and safe defaults for 1 sentence', () => {
    const empty = computeBurstiness([]);
    assert.equal(empty.sentenceCount, 0);
    assert.equal(empty.cv, 0);
    assert.equal(empty.gohBarabasiB, null);
    assert.equal(empty.lag1Autocorrelation, null);

    const one = computeBurstiness(splitSentences('Just one short sentence here.'));
    assert.equal(one.sentenceCount, 1);
    assert.equal(one.stdDev, 0);
    assert.equal(one.cv, 0);
    assert.equal(one.gohBarabasiB, null);
    assert.equal(one.lag1Autocorrelation, null);
  });

  it('detects metronomic equal lengths (CV = 0, B = -1)', () => {
    const text = 'One two three four. Five six seven eight. Nine ten one two. Three four five six.';
    const b = computeBurstiness(splitSentences(text));
    assert.equal(b.sentenceCount, 4);
    assert.equal(b.mean, 4);
    assert.equal(b.stdDev, 0);
    assert.equal(b.cv, 0);
    assert.equal(b.gohBarabasiB, -1);
    assert.equal(b.lag1Autocorrelation, null);
    assert.equal(b.uniformRunMax, 4);
  });

  it('computes exact lag-1 autocorrelation for alternating and ramping lengths', () => {
    const makeSent = (wordCount: number, idx: number) => ({
      index: idx,
      text: Array(wordCount).fill('word').join(' '),
      start: 0,
      end: 0,
      words: [],
      wordCount,
      firstWord: 'word',
      firstWordStart: 0,
      firstWordEnd: 4,
    });
    const alternating = computeBurstiness([
      makeSent(4, 0),
      makeSent(14, 1),
      makeSent(4, 2),
      makeSent(14, 3),
      makeSent(4, 4),
      makeSent(14, 5),
    ]);
    assert.equal(alternating.lag1Autocorrelation, -1);

    const ramping = computeBurstiness([
      makeSent(5, 0),
      makeSent(10, 1),
      makeSent(15, 2),
      makeSent(20, 3),
    ]);
    assert.equal(ramping.lag1Autocorrelation, 1);
  });
});

describe('lexical diversity & MTLD bounds', () => {
  it('handles empty text, single repeated token, and all-unique short text', () => {
    const empty = computeLexicalDiversity([]);
    assert.equal(empty.ttr, 0);
    assert.equal(empty.mtld, null);

    const uniqueShort = computeLexicalDiversity(tokenizeWords('alpha beta gamma delta epsilon zeta'));
    assert.equal(uniqueShort.ttr, 1);
    assert.equal(uniqueShort.mtld, null);
    assert.equal(uniqueShort.hapaxCount, 6);
    assert.equal(uniqueShort.hapaxRatio, 1);
    assert.equal(uniqueShort.rootTtr, Math.round((6 / Math.sqrt(6)) * 100) / 100);

    const repeated = computeLexicalDiversity(
      tokenizeWords(Array(20).fill('spam').join(' ')),
    );
    assert.equal(repeated.typeCount, 1);
    assert.equal(repeated.ttr, 0.05);
    assert.equal(repeated.hapaxCount, 0);
    assert.ok(repeated.mtld !== null && repeated.mtld > 0 && repeated.mtld <= 10);
  });

  it('produces higher MTLD for rich prose than repetitive filler', () => {
    const rich = analyzeText(TEXT_SAMPLES[3]!.text, 'conversational-essay');
    const repetitive = analyzeText(
      Array(8).fill('The system runs the fast system loop and the system logs the loop.').join(' '),
      'conversational-essay',
    );
    assert.ok(rich.lexical.mtld !== null && repetitive.lexical.mtld !== null);
    assert.ok(rich.lexical.mtld > repetitive.lexical.mtld);
  });
});

describe('readability exact formula math', () => {
  it('matches hand-calculated Flesch Reading Ease, FKGL, Fog, CLI, and ARI', () => {
    // 2 sentences, 4 words each = 8 words total, all 1-syllable simple words ("The cat sat on. A dog ran fast.")
    const text = 'The cat sat on. A dog ran fast.';
    const sentences = splitSentences(text);
    const words = sentences.flatMap((s) => s.words);
    const r = computeReadability(sentences, words);

    assert.equal(r.sentenceCount, 2);
    assert.equal(r.wordCount, 8);
    assert.equal(r.syllableCount, 8);
    assert.equal(r.complexWordCount, 0);

    const wps = 4;
    const spw = 1;
    const expectedFre = Math.round((206.835 - 1.015 * wps - 84.6 * spw) * 10) / 10;
    const expectedFkgl = Math.round(Math.max(0, 0.39 * wps + 11.8 * spw - 15.59) * 10) / 10;
    const expectedFog = Math.round(0.4 * wps * 10) / 10;
    // The(3)+cat(3)+sat(3)+on(2)+A(1)+dog(3)+ran(3)+fast(4) = 22
    assert.equal(r.letterCount, 22);
    const expectedCli =
      Math.round(Math.max(0, 0.0588 * ((22 / 8) * 100) - 0.296 * ((2 / 8) * 100) - 15.8) * 10) / 10;
    const expectedAri =
      Math.round(Math.max(0, 4.71 * (22 / 8) + 0.5 * wps - 21.43) * 10) / 10;

    assert.equal(r.fleschReadingEase, expectedFre);
    assert.equal(r.fleschKincaidGrade, expectedFkgl);
    assert.equal(r.gunningFog, expectedFog);
    assert.equal(r.colemanLiau, expectedCli);
    assert.equal(r.automatedReadabilityIndex, expectedAri);
    assert.equal(r.isReliable, false);
  });
});

describe('lint rules, passive heuristics & non-overlapping spans', () => {
  it('flags AI-isms, inflated verbs, hedges, nominalizations, passives, and openers with zero overlap', () => {
    const slop = TEXT_SAMPLES[0]!.text;
    const sentences = splitSentences(slop);
    const words = sentences.flatMap((s) => s.words);
    const { findings, summary } = runLintRules(slop, sentences, words.length);

    assert.ok(summary.byCategory.cliche >= 6);
    assert.ok(summary.byCategory.inflated_verb >= 2);
    assert.ok(summary.byCategory.transition >= 3);
    assert.ok(summary.byCategory.nominalization >= 2);
    assert.ok(summary.byCategory.passive >= 1);

    // Non-overlapping & exact slice check
    for (let i = 0; i < findings.length; i += 1) {
      const f = findings[i]!;
      assert.equal(slop.slice(f.start, f.end), f.matchedText);
      if (i > 0) {
        assert.ok(f.start >= findings[i - 1]!.end, 'Findings must not overlap');
      }
    }
  });

  it('avoids common predicate-adjective false positives in passive-voice scan', () => {
    const text = 'She was excited about the release. The parser is complicated. They were interested.';
    const sentences = splitSentences(text);
    const words = sentences.flatMap((s) => s.words);
    const { summary } = runLintRules(text, sentences, words.length);
    assert.equal(summary.byCategory.passive, 0);

    const realPassive = 'The release was deployed by Alice.';
    const pSent = splitSentences(realPassive);
    const pRes = runLintRules(realPassive, pSent, pSent.flatMap((s) => s.words).length);
    assert.equal(pRes.summary.byCategory.passive, 1);
  });

  it('flags consecutive repeated sentence starters', () => {
    const text = 'The build passed. The tests ran fast. The deploy succeeded.';
    const s = splitSentences(text);
    const { summary } = runLintRules(text, s, s.flatMap((x) => x.words).length);
    assert.ok(summary.byCategory.opener >= 2);
  });
});

describe('1-click fixes, batch safe apply & exports', () => {
  it('preserves capitalization and re-capitalizes after sentence-start deletion', () => {
    assert.equal(preserveCase('Leverage', 'use'), 'Use');
    assert.equal(preserveCase('UTILIZE', 'use'), 'USE');
    assert.equal(preserveCase('leverage', 'use'), 'use');

    const text = 'It is important to note that the server recovered.';
    const report = analyzeText(text, 'crisp-technical');
    const first = report.findings[0]!;
    const fixed = applySingleFix(text, first);
    assert.equal(fixed.applied, true);
    assert.equal(fixed.nextText, 'The server recovered.');

    // Reject stale offsets cleanly
    const stale = applySpanReplacement('Different text', 0, 5, 'Hello', 'Hi');
    assert.equal(stale.applied, false);
  });

  it('dramatically reduces flag density when applying all safe fixes to corporate slop', () => {
    const slop = TEXT_SAMPLES[0]!.text;
    const before = analyzeText(slop, 'executive-brief');
    const batch = applyAllSafeFixes(slop, before.findings);
    assert.ok(batch.count >= 10);
    assert.equal(batch.nextText.includes('a end-to-end'), false);
    assert.equal(batch.nextText.includes('an end-to-end approach'), true);
    assert.equal(batch.nextText.includes('an changing'), false);

    const after = analyzeText(batch.nextText, 'executive-brief');
    assert.ok(after.lintSummary.total < before.lintSummary.total);
    assert.ok(after.lintSummary.per100Words < before.lintSummary.per100Words);

    const deltas = computeDeltas(before, after, getStyleProfile('executive-brief'));
    const flagDelta = deltas.find((d) => d.id === 'flags-per-100');
    assert.equal(flagDelta?.direction, 'improved');

    const md = exportReportMarkdown(after, getStyleProfile('executive-brief'), before);
    assert.ok(md.includes('Before vs. After Delta'));
    assert.ok(md.includes('does **not** detect AI authorship'));

    const json = JSON.parse(exportReportJson(after, getStyleProfile('executive-brief'), before));
    assert.equal(json.version, '2.0.0');
    assert.ok(Array.isArray(json.findings));
    assert.ok(Array.isArray(json.deltas));
  });
});

describe('word-level LCS diff engine', () => {
  it('computes exact word edits and stays bounded on huge divergent inputs', () => {
    const same = computeWordDiff('Hello world.', 'Hello world.');
    assert.equal(same.stats.addedWords, 0);
    assert.equal(same.stats.removedWords, 0);

    const edited = computeWordDiff(
      'We should utilize caching to improve speed.',
      'We should use caching to boost speed.',
    );
    assert.equal(edited.stats.removedWords, 2);
    assert.equal(edited.stats.addedWords, 2);
    assert.equal(edited.stats.netWords, 0);
    assert.equal(edited.stats.usedFallback, false);

    // Trigger bounded fallback (exceeds 250,000 DP cells)
    const bigA = Array(600).fill('alpha').join(' ');
    const bigB = Array(600).fill('beta').join(' ');
    const fallback = computeWordDiff(bigA, bigB);
    assert.equal(fallback.stats.usedFallback, true);
    assert.equal(fallback.stats.removedWords, 600);
    assert.equal(fallback.stats.addedWords, 600);
  });
});

describe('security & offline-first invariants', () => {
  it('handles raw HTML/XSS payloads as plain text without throwing or corrupting offsets', () => {
    const payload = '<script>alert(1)</script> We should utilize <img src=x onerror=alert(2)> safely.';
    const report = analyzeText(payload, 'crisp-technical');
    assert.ok(report.findings.some((f) => f.matchedText === 'utilize'));
    const md = exportReportMarkdown(report, getStyleProfile('crisp-technical'));
    assert.ok(md.includes('utilize'));
  });

  it('contains zero dangerous DOM sinks, secret env keys, or AI SDK bloat under src/', () => {
    const srcDir = path.resolve(process.cwd(), 'src');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });
    const files = walk(srcDir);
    const forbidden = [
      'dangerouslySetInnerHTML',
      'innerHTML',
      'outerHTML',
      'document.write',
      'GEMINI_API_KEY',
      '@google/genai',
      'recharts',
    ];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const token of forbidden) {
        assert.equal(
          content.includes(token),
          false,
          `Forbidden token "${token}" found in ${file}`,
        );
      }
    }
  });
});
