import type { StyleProfile, StyleProfileId } from './types.ts';

export const STYLE_PROFILES: Readonly<Record<StyleProfileId, StyleProfile>> = {
  'crisp-technical': {
    id: 'crisp-technical',
    name: 'Crisp Technical',
    shortName: 'Technical',
    tagline: 'Direct, scannable prose with zero filler and clear rhythm.',
    bestFor: 'RFCs, READMEs, engineering blogs, postmortems, PR descriptions',
    fkGrade: { min: 7.0, max: 11.5 },
    fleschEase: { min: 45, max: 75 },
    burstinessCv: { min: 0.4, max: 0.95 },
    avgSentenceWords: { min: 11, max: 19 },
    maxPassiveRatio: 0.14,
    maxFindingsPer100: 3.5,
  },
  'conversational-essay': {
    id: 'conversational-essay',
    name: 'Conversational Essay',
    shortName: 'Essay',
    tagline: 'Punchy, lively cadence that mixes short hooks with fuller thoughts.',
    bestFor: 'Newsletters, opinion pieces, talks, developer essays, blog posts',
    fkGrade: { min: 5.5, max: 10.0 },
    fleschEase: { min: 55, max: 85 },
    burstinessCv: { min: 0.45, max: 1.15 },
    avgSentenceWords: { min: 10, max: 18 },
    maxPassiveRatio: 0.1,
    maxFindingsPer100: 3.0,
  },
  'executive-brief': {
    id: 'executive-brief',
    name: 'Executive Brief',
    shortName: 'Brief',
    tagline: 'Bottom-line-up-front clarity without corporate jargon bloat.',
    bestFor: 'Decision memos, product updates, launch notes, board summaries',
    fkGrade: { min: 8.0, max: 12.0 },
    fleschEase: { min: 40, max: 68 },
    burstinessCv: { min: 0.35, max: 0.9 },
    avgSentenceWords: { min: 11, max: 17 },
    maxPassiveRatio: 0.12,
    maxFindingsPer100: 2.5,
  },
  'academic-abstract': {
    id: 'academic-abstract',
    name: 'Academic Abstract',
    shortName: 'Academic',
    tagline: 'Allows denser vocabulary and measured passive voice where methods demand it.',
    bestFor: 'Paper abstracts, methods sections, grant summaries, technical reports',
    fkGrade: { min: 11.0, max: 16.5 },
    fleschEase: { min: 15, max: 48 },
    burstinessCv: { min: 0.25, max: 0.72 },
    avgSentenceWords: { min: 17, max: 27 },
    maxPassiveRatio: 0.28,
    maxFindingsPer100: 4.5,
  },
};

export const STYLE_PROFILE_LIST: readonly StyleProfile[] = Object.values(STYLE_PROFILES);

export function getStyleProfile(id: StyleProfileId): StyleProfile {
  return STYLE_PROFILES[id];
}
