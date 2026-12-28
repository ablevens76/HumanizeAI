import type { TextSample } from './types.ts';

export const TEXT_SAMPLES: readonly TextSample[] = [
  {
    id: 'corporate-slop',
    name: 'Corporate / AI-ism Slop',
    badge: 'High flags',
    description: 'Watch "Apply All Safe Fixes" clear clichés, filler, and nominalizations in one click.',
    recommendedProfile: 'executive-brief',
    text: `In today's fast-paced digital landscape, organizations must delve into a rich tapestry of cutting-edge tools to unlock the full potential of their teams. Furthermore, it is important to note that many leaders leverage outdated workflows to conduct an analysis of quarterly performance. Additionally, decisions were made by committees that often failed to make improvements to response times.

At the end of the day, teams should utilize a holistic approach to navigate the complexities of modern delivery. Moreover, it is worth noting that communication plays a pivotal role in ensuring synergy across departments. Ultimately, this robust solution stands as a testament to our commitment to actionable insights.

In conclusion, organizations that embark on a journey to streamline operations will achieve a reduction in friction and deliver a true game-changer.`,
  },
  {
    id: 'academic-hedge',
    name: 'Academic Hedge Pile',
    badge: 'High grade',
    description: 'Shows how the same draft passes Academic Abstract yet trips Conversational Essay.',
    recommendedProfile: 'academic-abstract',
    text: `It should be noted that the observational parameters were evaluated across twelve longitudinal cohorts spanning urban transit corridors. Furthermore, the preliminary regression models seem to suggest that variance in commuter latency might potentially be explained by infrastructural bottlenecks rather than scheduling frequency.

An assessment was conducted by the research team to ascertain whether signal preemption would facilitate measurable stabilization during peak congestion intervals. Consequently, it appears that modest gains were observed in arterial throughput, although the findings remain somewhat constrained by seasonal precipitation anomalies and incomplete sensor telemetry.`,
  },
  {
    id: 'crisp-technical',
    name: 'Crisp Engineering Note',
    badge: 'Well-tuned',
    description: 'Short punchy leads, varied cadence, active verbs, and near-zero cliché density.',
    recommendedProfile: 'crisp-technical',
    text: `We cut p99 API latency from 420 ms to 95 ms on Tuesday. The culprit wasn't the database.

Every checkout request serialized the entire product catalog into JSON before reading three price fields. Moving to a narrow column query dropped payload size by 88% and freed two gigabytes of worker RAM inside twenty minutes.

Two trade-offs stay open. First, cold cache misses still stall for about 140 ms when a region restarts. Second, the legacy mobile client expects a deprecated tax field until v4.2 ships next month. We kept that single field in a side projection and scheduled removal for May 12.`,
  },
  {
    id: 'human-voice-essay',
    name: 'Human Voice Essay',
    badge: 'High burstiness',
    description: 'A playful riff on why "AI detector %" scores punish clear writers and love em-dashes.',
    recommendedProfile: 'conversational-essay',
    text: `Here is a fun party trick: hand a toaster-grade "AI detector" the U.S. Constitution, watch it shrug, and call it suspiciously robotic.

Why? Because style metrics aren't lie detectors. Sentence-length rhythm can spot lazy cadence, sure, and word variety catches pages that repeat the same three nouns like a skipping vinyl record. That helps editors tighten soggy drafts. It does not prove who sat at the keyboard.

Real humans write weirdly. Sometimes we drop a four-word punch. Then we wander down a side street with parentheses, a grumpy footnote, and a concrete memory about debugging DNS at 2 a.m. while cold coffee went stale beside the trackpad. Measure your craft, fix the fluff, and keep your own fingerprints on the page.`,
  },
];

export const DEFAULT_SAMPLE = TEXT_SAMPLES[0]!;
