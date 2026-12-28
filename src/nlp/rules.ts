import { LINT_CATEGORIES } from './types.ts';
import type {
  FindingConfidence,
  FindingSeverity,
  LintCategory,
  LintFinding,
  LintSummary,
  SentenceInfo,
} from './types.ts';

interface PhraseRule {
  readonly id: string;
  readonly category: Exclude<LintCategory, 'passive' | 'opener'>;
  readonly regex: RegExp;
  readonly title: string;
  readonly explanation: string;
  /** Empty string = clean deletion; null = advisory manual edit. */
  readonly replacement: string | null;
  readonly autoSafe: boolean;
  readonly severity: FindingSeverity;
  readonly confidence: FindingConfidence;
  readonly displaySuggestion: string;
}

function makePhraseRule(
  id: string,
  category: Exclude<LintCategory, 'passive' | 'opener'>,
  source: string,
  title: string,
  explanation: string,
  replacement: string | null,
  autoSafe = replacement !== null,
  severity: FindingSeverity = 'warn',
  confidence: FindingConfidence = 'high',
  displaySuggestion?: string,
): PhraseRule {
  return {
    id,
    category,
    regex: new RegExp(source, 'gi'),
    title,
    explanation,
    replacement,
    autoSafe: autoSafe && replacement !== null,
    severity,
    confidence,
    displaySuggestion:
      displaySuggestion ??
      (replacement === ''
        ? 'Delete this phrase.'
        : replacement !== null
          ? `Replace with "${replacement}".`
          : 'Rewrite with a concrete, specific phrasing.'),
  };
}

/**
 * Curated, transparent, zero-black-box rule table.
 * Ordered with longer multi-word patterns first; overlap resolution further
 * guarantees no duplicate or nested spans ever reach the highlighter.
 */
export const PHRASE_RULES: readonly PhraseRule[] = [
  // --- AI-isms & Corporate Clichés ---
  makePhraseRule(
    'cliche-fast-paced',
    'cliche',
    "\\bin today['’]s fast-paced (?:digital )?(?:world|landscape|environment|era),?\\s*",
    'Opening cliché',
    'Boilerplate lead-in that signals zero specific context about your actual topic.',
    '',
    true,
    'warn',
    'high',
    'Cut it and open directly with your concrete subject.',
  ),
  makePhraseRule(
    'cliche-digital-landscape',
    'cliche',
    "\\bin today['’]s (?:ever-evolving )?(?:digital )?landscape,?\\s*",
    'Generic landscape opener',
    'Almost every sentence that survives deleting this opener reads stronger without it.',
    '',
    true,
    'warn',
    'high',
    'Delete the opener and start with the actor or claim.',
  ),
  makePhraseRule(
    'cliche-ever-evolving',
    'cliche',
    '\\bever-evolving\\b',
    'Overused modifier: "ever-evolving"',
    'Usually filler; name what actually changed and how fast.',
    'evolving',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-delve-into',
    'cliche',
    '\\bdelv(?:e|es|ed|ing) into\\b',
    'AI-era favorite: "delve into"',
    'Fine once in a century; distracting as a default verb for reading or analyzing.',
    'explore',
    false,
    'warn',
    'high',
    'Try "explore", "examine", or "dig into" (check tense).',
  ),
  makePhraseRule(
    'cliche-rich-tapestry',
    'cliche',
    '\\b(?:a )?rich tapestry of\\b',
    'Overused metaphor: "rich tapestry"',
    'Reached meme status as an LLM cliché unless you are literally reviewing textiles.',
    'a mix of',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-tapestry',
    'cliche',
    '\\btapestry\\b',
    'Overused metaphor: "tapestry"',
    'Prefer the concrete noun (history, network, mix, blend, system).',
    null,
    false,
    'warn',
    'high',
    'Replace with a concrete noun: "mix", "network", or "history".',
  ),
  makePhraseRule(
    'cliche-testament-to',
    'cliche',
    '\\bstands as a testament to\\b',
    'Grandiose phrase: "stands as a testament to"',
    'Inflates ordinary evidence into a monument. Say "shows" or "proves".',
    'shows',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-testament',
    'cliche',
    '\\ba testament to\\b',
    'Cliché: "a testament to"',
    'Usually a puffier way of saying "proof of" or "evidence of".',
    'evidence of',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-unlock-potential',
    'cliche',
    '\\bunlock(?:s|ed|ing)? the full potential of\\b',
    'Marketing cliché: "unlock the full potential"',
    'Name the exact capability or outcome instead of a metaphorical padlock.',
    null,
    false,
    'warn',
    'high',
    'State what the reader actually gets or can do faster.',
  ),
  makePhraseRule(
    'cliche-navigate-complexities',
    'cliche',
    '\\bnavigate the complexities of\\b',
    'Vague cliché: "navigate the complexities"',
    'Replace with the specific obstacle (compliance, migration, trade-offs).',
    'handle',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-myriad-of',
    'cliche',
    '\\ba myriad of\\b',
    'Wordy quantifier: "a myriad of"',
    'Usually sounds stiffer than "many", "dozens of", or an actual count.',
    'many',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-plethora-of',
    'cliche',
    '\\ba plethora of\\b',
    'Overused quantifier: "a plethora of"',
    'Historically meant an unhealthy excess. Use "many" or name the number.',
    'many',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-pivotal-role',
    'cliche',
    '\\bplays? a pivotal role in\\b',
    'Inflated phrase: "plays a pivotal role in"',
    'Replace with the specific verb describing what it caused or drove.',
    'drives',
    false,
    'warn',
    'high',
    'Try a direct verb like "drives", "shapes", or "blocks".',
  ),
  makePhraseRule(
    'cliche-underscore-importance',
    'cliche',
    '\\bunderscores? the importance of\\b',
    'AI-ism: "underscores the importance of"',
    'State why the thing matters directly instead of underlining it.',
    'shows why',
    false,
    'warn',
    'high',
    'Rewrite directly: e.g., "X matters because..."',
  ),
  makePhraseRule(
    'cliche-seamlessly',
    'cliche',
    '\\bseamlessly\\b',
    'Buzzword adverb: "seamlessly"',
    'Nothing in software or operations is seamless; explain how friction dropped.',
    'smoothly',
    true,
    'advisory',
    'high',
    'Replace with "smoothly" or delete and cite a concrete metric.',
  ),
  makePhraseRule(
    'cliche-game-changer',
    'cliche',
    '\\bgame-changer\\b',
    'Hype cliché: "game-changer"',
    'Weakens credibility. Quantify what changed instead of announcing victory.',
    null,
    false,
    'warn',
    'high',
    'Describe the measurable shift (time saved, cost cut, new workflow).',
  ),
  makePhraseRule(
    'cliche-paradigm-shift',
    'cliche',
    '\\bparadigm shift\\b',
    'Buzzword: "paradigm shift"',
    'Reserved for Thomas Kuhn and actual scientific revolutions — otherwise say "shift".',
    'major shift',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-a-holistic-approach',
    'cliche',
    '\\ba holistic approach\\b',
    'Corporate buzzword: "a holistic approach"',
    'Tell the reader which parts of the system you actually considered.',
    'an end-to-end approach',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-holistic-approach',
    'cliche',
    '\\bholistic approach\\b',
    'Corporate buzzword: "holistic approach"',
    'Tell the reader which parts of the system you actually considered.',
    'complete approach',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-double-edged-sword',
    'cliche',
    '\\ba double-edged sword\\b',
    'Cliché metaphor: "double-edged sword"',
    'Name the upside and the downside plainly.',
    'a trade-off',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-embark-journey',
    'cliche',
    '\\bembark on a journey\\b',
    'Melodramatic cliché: "embark on a journey"',
    'Unless there is a literal ship involved, use "start" or "begin".',
    'start',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-cutting-edge',
    'cliche',
    '\\bcutting-edge\\b',
    'Vague hype: "cutting-edge"',
    'Prefer the actual version, year, technique, or benchmark.',
    'modern',
    false,
    'advisory',
    'high',
    'Say "modern" or cite the specific technique/benchmark.',
  ),
  makePhraseRule(
    'cliche-robust-solution',
    'cliche',
    '\\brobust solution\\b',
    'Empty noun phrase: "robust solution"',
    'State what failure mode it handles (retries, schema checks, failover).',
    null,
    false,
    'warn',
    'high',
    'Replace with the specific mechanism (e.g. "fault-tolerant parser").',
  ),
  makePhraseRule(
    'cliche-synergy',
    'cliche',
    '\\bsynerg(?:y|ies|istic)\\b',
    'Corporate jargon: "synergy"',
    'Almost always disguises two teams or tools working together.',
    null,
    false,
    'warn',
    'high',
    'Describe how the two parts actually reinforce each other.',
  ),
  makePhraseRule(
    'cliche-actionable-insights',
    'cliche',
    '\\bactionable insights\\b',
    'Corporate cliché: "actionable insights"',
    'Prefer "concrete findings", "recommendations", or the actions themselves.',
    'concrete findings',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-move-the-needle',
    'cliche',
    '\\bmove the needle\\b',
    'Corporate idiom: "move the needle"',
    'Say which metric changes and by how much.',
    'change results',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-low-hanging-fruit',
    'cliche',
    '\\blow-hanging fruit\\b',
    'Corporate cliché: "low-hanging fruit"',
    'Call them "quick wins" or just name the task.',
    'quick wins',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-circle-back',
    'cliche',
    '\\bcircle back\\b',
    'Meeting jargon: "circle back"',
    'Say "follow up" and give a date.',
    'follow up',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-realm-of',
    'cliche',
    '\\bin the realm of\\b',
    'Stilted phrasing: "in the realm of"',
    'Shortens cleanly to "in" or "across".',
    'in',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-at-the-end-of-the-day',
    'cliche',
    '\\bat the end of the day,?\\s*',
    'Filler cliché: "at the end of the day"',
    'Cut it or replace with "ultimately" only if a summary is truly needed.',
    '',
    true,
    'warn',
    'high',
    'Delete it — the sentence usually hits harder without it.',
  ),
  makePhraseRule(
    'cliche-best-in-class',
    'cliche',
    '\\bbest-in-class\\b',
    'Unsubstantiated superlative: "best-in-class"',
    'Claim a specific benchmark or comparison instead.',
    null,
    false,
    'warn',
    'high',
    'Replace with a measurable rank or drop the boast.',
  ),
  makePhraseRule(
    'cliche-beacon-of',
    'cliche',
    '\\ba beacon of\\b',
    'Overwritten metaphor: "a beacon of"',
    'Unless discussing lighthouses, describe the actual example directly.',
    'a model of',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-meticulously-crafted',
    'cliche',
    '\\bmeticulously crafted\\b',
    'LLM blurb phrase: "meticulously crafted"',
    'Show the craft with a concrete detail instead of declaring it.',
    'carefully built',
    true,
    'warn',
  ),
  makePhraseRule(
    'cliche-deep-dive',
    'cliche',
    '\\ba deep dive into\\b',
    'Buzz phrase: "a deep dive into"',
    'Plain alternatives: "a close look at" or "an analysis of".',
    'a close look at',
    true,
    'advisory',
  ),
  makePhraseRule(
    'cliche-think-outside-box',
    'cliche',
    '\\bthink outside the box\\b',
    'Tired idiom: "think outside the box"',
    'Literally the most inside-the-box way to ask for originality.',
    'try a fresh angle',
    true,
    'warn',
  ),

  // --- Filler Transitions ---
  makePhraseRule(
    'trans-worth-noting',
    'transition',
    '\\bit is worth noting that\\s+',
    'Throat-clearing: "it is worth noting that"',
    'If it is worth noting, just note it directly.',
    '',
    true,
    'warn',
    'high',
    'Delete it and let the claim lead the sentence.',
  ),
  makePhraseRule(
    'trans-furthermore',
    'transition',
    '\\bfurthermore,\\s*',
    'Formal connector: "furthermore"',
    'Often sounds robotic in modern prose. Cut it or use "and" / "also".',
    '',
    true,
    'advisory',
    'high',
    'Delete it, or swap for "also" if a bridge is genuinely needed.',
  ),
  makePhraseRule(
    'trans-moreover',
    'transition',
    '\\bmoreover,\\s*',
    'Formal connector: "moreover"',
    'Frequently overused in generated paragraphs; let the next idea earn its link.',
    '',
    true,
    'advisory',
    'high',
    'Delete it or link with concrete cause-and-effect.',
  ),
  makePhraseRule(
    'trans-additionally',
    'transition',
    '\\badditionally,\\s*',
    'Stiff transition: "additionally"',
    'Often cleaner as "also" or nothing at all.',
    '',
    true,
    'advisory',
    'high',
    'Delete it, or use "also".',
  ),
  makePhraseRule(
    'trans-consequently',
    'transition',
    '\\bconsequently,\\s*',
    'Heavy connector: "consequently"',
    'Usually reads more naturally as "so" or "as a result".',
    'So, ',
    false,
    'advisory',
    'high',
    'Swap for "So" or restructure to show direct causation.',
  ),
  makePhraseRule(
    'trans-subsequently',
    'transition',
    '\\bsubsequently,\\s*',
    'Stiff connector: "subsequently"',
    'Plain alternative: "later" or "then".',
    'Later, ',
    true,
    'advisory',
  ),
  makePhraseRule(
    'trans-in-conclusion',
    'transition',
    '\\bin conclusion,\\s*',
    'Five-paragraph-essay cue: "in conclusion"',
    'Readers can already see the last paragraph. End on the takeaway itself.',
    '',
    true,
    'warn',
    'high',
    'Delete it and lead with your strongest closing sentence.',
  ),
  makePhraseRule(
    'trans-to-summarize',
    'transition',
    '\\b(?:to summarize|in summary),\\s*',
    'Formulaic wrap-up',
    'Usually redundant unless summarizing a long multi-section report.',
    '',
    true,
    'advisory',
    'high',
    'Delete it and state the takeaway directly.',
  ),
  makePhraseRule(
    'trans-that-being-said',
    'transition',
    '\\bthat being said,\\s*',
    'Filler pivot: "that being said"',
    'Shortens crisply to "still" or "even so".',
    'Still, ',
    true,
    'advisory',
  ),
  makePhraseRule(
    'trans-with-that-in-mind',
    'transition',
    '\\bwith that in mind,\\s*',
    'Verbose pivot: "with that in mind"',
    'Often replaceable with "so" or deleted outright.',
    '',
    true,
    'advisory',
  ),
  makePhraseRule(
    'trans-goes-without-saying',
    'transition',
    '\\bit goes without saying(?: that)?\\s*',
    'Irony alert: "it goes without saying"',
    'If it goes without saying, cut the clause — or just state the fact.',
    '',
    true,
    'warn',
  ),
  makePhraseRule(
    'trans-needless-to-say',
    'transition',
    '\\bneedless to say,?\\s*',
    'Self-contradicting filler',
    'If it is needless to say, stop saying it.',
    '',
    true,
    'warn',
  ),
  makePhraseRule(
    'trans-in-other-words',
    'transition',
    '\\bin other words,\\s*',
    'Restatement signal: "in other words"',
    'Ask whether the first sentence can simply be written as clearly as the second.',
    '',
    false,
    'advisory',
    'high',
    'Delete it or replace the preceding vague sentence with this clearer one.',
  ),
  makePhraseRule(
    'trans-importantly-notably',
    'transition',
    '\\b(?:importantly|notably|interestingly|ultimately),\\s*',
    'Editorial adverb opener',
    'Show importance or interest via specifics rather than labeling it at the comma.',
    '',
    true,
    'advisory',
  ),

  // --- Inflated Verbs ---
  makePhraseRule('verb-utilize', 'inflated_verb', '\\butilize\\b', 'Inflated verb: "utilize"', 'Unless emphasizing an unusual repurposing, "use" says the same thing in one syllable.', 'use', true, 'warn'),
  makePhraseRule('verb-utilizes', 'inflated_verb', '\\butilizes\\b', 'Inflated verb: "utilizes"', 'Shorter and clearer: "uses".', 'uses', true, 'warn'),
  makePhraseRule('verb-utilized', 'inflated_verb', '\\butilized\\b', 'Inflated verb: "utilized"', 'Shorter and clearer: "used".', 'used', true, 'warn'),
  makePhraseRule('verb-utilizing', 'inflated_verb', '\\butilizing\\b', 'Inflated verb: "utilizing"', 'Shorter and clearer: "using".', 'using', true, 'warn'),
  makePhraseRule('verb-leverage', 'inflated_verb', '\\bleverage\\b', 'Corporate verb: "leverage"', 'Fine in finance and physics; in prose, "use" or "build on" is cleaner.', 'use', true, 'warn'),
  makePhraseRule('verb-leverages', 'inflated_verb', '\\bleverages\\b', 'Corporate verb: "leverages"', 'Plain alternative: "uses".', 'uses', true, 'warn'),
  makePhraseRule('verb-leveraged', 'inflated_verb', '\\bleveraged\\b', 'Corporate verb: "leveraged"', 'Plain alternative: "used".', 'used', true, 'warn'),
  makePhraseRule('verb-leveraging', 'inflated_verb', '\\bleveraging\\b', 'Corporate verb: "leveraging"', 'Plain alternative: "using".', 'using', true, 'warn'),
  makePhraseRule('verb-facilitate', 'inflated_verb', '\\bfacilitate\\b', 'Inflated verb: "facilitate"', 'Prefer "help", "enable", or "run" depending on the object.', 'help', false, 'warn', 'high', 'Replace with "help", "support", or "run".'),
  makePhraseRule('verb-endeavor', 'inflated_verb', '\\bendeavor to\\b', 'Archaic verb: "endeavor to"', 'Just say "try to".', 'try to', true, 'warn'),
  makePhraseRule('verb-commence', 'inflated_verb', '\\bcommence\\b', 'Stilted verb: "commence"', 'Use "start" or "begin".', 'start', true, 'warn'),
  makePhraseRule('verb-ascertain', 'inflated_verb', '\\bascertain\\b', 'Stilted verb: "ascertain"', 'Use "find out" or "verify".', 'find out', true, 'warn'),
  makePhraseRule('verb-elucidate', 'inflated_verb', '\\belucidate\\b', 'Stilted verb: "elucidate"', 'Plain equivalent: "explain" or "clarify".', 'explain', true, 'warn'),
  makePhraseRule('verb-spearhead', 'inflated_verb', '\\bspearhead(?:ed|ing|s)?\\b', 'Buzz verb: "spearhead"', 'Say "lead", "led", or "run" — fewer imaginary spears.', null, false, 'advisory', 'high', 'Swap for "lead" / "led" / "leading".'),
  makePhraseRule('verb-bolster', 'inflated_verb', '\\bbolster\\b', 'AI-era favorite verb: "bolster"', 'Use "strengthen" or "back up".', 'strengthen', true, 'advisory'),
  makePhraseRule('verb-foster', 'inflated_verb', '\\bfoster\\b', 'Vague verb: "foster"', 'Prefer "build", "encourage", or "support".', 'encourage', false, 'advisory', 'high', 'Try "build", "encourage", or "support".'),
  makePhraseRule('verb-streamline', 'inflated_verb', '\\bstreamline\\b', 'Buzz verb: "streamline"', 'Explain what step you removed; otherwise say "simplify".', 'simplify', true, 'advisory'),
  makePhraseRule('verb-harness', 'inflated_verb', '\\bharness\\b', 'Dramatic verb: "harness"', 'Fine for horses and hydro dams; usually "use" reads cleaner.', 'use', false, 'advisory', 'high', 'Try "use" or "tap into".'),
  makePhraseRule('verb-ameliorate', 'inflated_verb', '\\bameliorate\\b', 'Pompous verb: "ameliorate"', 'Almost always better as "improve" or "ease".', 'improve', true, 'warn'),
  makePhraseRule('verb-showcase', 'inflated_verb', '\\bshowcases?\\b', 'Promo verb: "showcase"', 'Try "show" / "shows" or "present".', null, false, 'advisory', 'high', 'Replace with "show" or "shows".'),

  // --- Hedging Stacks & Throat-Clearing ---
  makePhraseRule(
    'hedge-important-to-note',
    'hedging',
    '\\bit is (?:important|crucial|essential|critical) to note that\\s+',
    'Throat-clearing stack',
    'Classic filler lead-in; deleting it tightens pacing immediately.',
    '',
    true,
    'warn',
    'high',
    'Delete the lead-in and state the claim directly.',
  ),
  makePhraseRule(
    'hedge-should-be-noted',
    'hedging',
    '\\bit should be noted that\\s+',
    'Passive throat-clearing',
    'Delays the real subject and verb by five empty words.',
    '',
    true,
    'warn',
    'high',
    'Cut it and lead with the actual subject.',
  ),
  makePhraseRule(
    'hedge-double-modal',
    'hedging',
    '\\b(?:might potentially|could possibly|may perhaps|would potentially)\\b',
    'Double hedge stack',
    'Stacking two uncertainty modals cancels nuance into mush. Keep one.',
    'might',
    false,
    'warn',
    'high',
    'Keep a single modal ("might", "could", or "may") and delete the second.',
  ),
  makePhraseRule(
    'hedge-seem-to-suggest',
    'hedging',
    '\\bseems? to suggest\\b',
    'Layered hedge: "seem to suggest"',
    'Two softeners back to back. Use "suggests" or cite the uncertainty explicitly.',
    'suggests',
    false,
    'warn',
    'high',
    'Prefer "suggests" or state the actual confidence interval.',
  ),
  makePhraseRule(
    'hedge-it-appears-that',
    'hedging',
    '\\bit (?:appears|seems) that\\s+',
    'Impersonal hedge',
    'Often better deleted or attributed to the actual evidence/observer.',
    '',
    false,
    'advisory',
    'high',
    'Cut it, or name the evidence (e.g., "Logs show...").',
  ),
  makePhraseRule(
    'hedge-to-some-extent',
    'hedging',
    '\\bto some extent,?\\s*',
    'Fuzzy hedge: "to some extent"',
    'Say to *what* extent (a percentage, case, or condition).',
    '',
    false,
    'advisory',
    'high',
    'Cut it or quantify the boundary condition.',
  ),
  makePhraseRule(
    'hedge-arguably',
    'hedging',
    '\\barguably\\b',
    'Weasel hedge: "arguably"',
    'If there is a counterargument, state it briefly instead of hiding behind "arguably".',
    null,
    false,
    'advisory',
    'high',
    'Drop it or name who disagrees.',
  ),
  makePhraseRule(
    'hedge-in-order-to',
    'hedging',
    '\\bin order to\\b',
    'Wordy infinitive: "in order to"',
    'Nearly always tightens cleanly to "to".',
    'to',
    true,
    'advisory',
  ),
  makePhraseRule(
    'hedge-due-to-fact',
    'hedging',
    '\\bdue to the fact that\\b',
    'Verbose causal phrase',
    'Four filler words doing the job of "because".',
    'because',
    true,
    'warn',
  ),

  // --- Nominalizations (weak light-verb + abstract noun) ---
  makePhraseRule('nom-make-decision', 'nominalization', '\\bmake a decision\\b', 'Nominalization: "make a decision"', 'Unpack the verb hidden inside "decision".', 'decide', true, 'warn'),
  makePhraseRule('nom-made-decision', 'nominalization', '\\bmade a decision\\b', 'Nominalization: "made a decision"', 'Unpack the verb hidden inside "decision".', 'decided', true, 'warn'),
  makePhraseRule('nom-conduct-analysis', 'nominalization', '\\bconduct an analysis of\\b', 'Nominalization: "conduct an analysis of"', 'Four words doing the job of "analyze".', 'analyze', true, 'warn'),
  makePhraseRule('nom-perform-assessment', 'nominalization', '\\bperform an assessment of\\b', 'Nominalization: "perform an assessment of"', 'Plain active verb: "assess".', 'assess', true, 'warn'),
  makePhraseRule('nom-give-consideration', 'nominalization', '\\bgive consideration to\\b', 'Nominalization: "give consideration to"', 'Plain active verb: "consider".', 'consider', true, 'warn'),
  makePhraseRule('nom-reach-conclusion', 'nominalization', '\\breach a conclusion\\b', 'Nominalization: "reach a conclusion"', 'Plain active verb: "conclude".', 'conclude', true, 'warn'),
  makePhraseRule('nom-provide-explanation', 'nominalization', '\\bprovide an explanation for\\b', 'Nominalization: "provide an explanation for"', 'Plain active verb: "explain".', 'explain', true, 'warn'),
  makePhraseRule('nom-have-impact', 'nominalization', '\\bhave an impact on\\b', 'Nominalization: "have an impact on"', 'Plain active verb: "affect".', 'affect', true, 'warn'),
  makePhraseRule('nom-make-improvement', 'nominalization', '\\bmake improvements to\\b', 'Nominalization: "make improvements to"', 'Plain active verb: "improve".', 'improve', true, 'warn'),
  makePhraseRule('nom-offer-assistance', 'nominalization', '\\boffer assistance to\\b', 'Nominalization: "offer assistance to"', 'Plain active verb: "help".', 'help', true, 'warn'),
  makePhraseRule('nom-carry-out-investigation', 'nominalization', '\\bcarry out an investigation of\\b', 'Nominalization: "carry out an investigation of"', 'Plain active verb: "investigate".', 'investigate', true, 'warn'),
  makePhraseRule('nom-achieve-reduction', 'nominalization', '\\bachieve a reduction in\\b', 'Nominalization: "achieve a reduction in"', 'Plain active verb: "reduce".', 'reduce', true, 'warn'),
  makePhraseRule('nom-place-emphasis', 'nominalization', '\\bplace emphasis on\\b', 'Nominalization: "place emphasis on"', 'Plain active verb: "emphasize".', 'emphasize', true, 'warn'),
  makePhraseRule('nom-make-recommendation', 'nominalization', '\\bmake a recommendation\\b', 'Nominalization: "make a recommendation"', 'Plain active verb: "recommend".', 'recommend', true, 'warn'),
  makePhraseRule('nom-conduct-review', 'nominalization', '\\bconduct a review of\\b', 'Nominalization: "conduct a review of"', 'Plain active verb: "review".', 'review', true, 'warn'),
  makePhraseRule('nom-bring-about-change', 'nominalization', '\\bbring about a change in\\b', 'Nominalization: "bring about a change in"', 'Plain active verb: "change".', 'change', true, 'warn'),
  makePhraseRule('nom-take-action', 'nominalization', '\\btake action on\\b', 'Nominalization: "take action on"', 'Plain active verb: "act on".', 'act on', true, 'advisory'),
  makePhraseRule('nom-draw-distinction', 'nominalization', '\\bdraw a distinction between\\b', 'Nominalization: "draw a distinction between"', 'Plain active verb: "distinguish".', 'distinguish', true, 'advisory'),
];

const IRREGULAR_PARTICIPLES: ReadonlySet<string> = new Set([
  'arisen', 'awoken', 'beaten', 'begun', 'bent', 'bitten', 'blown', 'born',
  'borne', 'broken', 'brought', 'built', 'bought', 'cast', 'caught', 'chosen',
  'clung', 'cost', 'cut', 'dealt', 'done', 'drawn', 'driven', 'eaten', 'fallen',
  'fed', 'felt', 'fought', 'found', 'flung', 'flown', 'forbidden', 'forgotten',
  'forgiven', 'frozen', 'given', 'gone', 'grown', 'held', 'hidden', 'hit',
  'hung', 'hurt', 'kept', 'known', 'laid', 'led', 'left', 'lent', 'let', 'lit',
  'lost', 'made', 'meant', 'met', 'misunderstood', 'overcome', 'paid', 'proven',
  'put', 'read', 'ridden', 'risen', 'run', 'said', 'seen', 'sent', 'set',
  'shaken', 'shed', 'shot', 'shown', 'shut', 'sold', 'sought', 'spent', 'split',
  'spread', 'stolen', 'struck', 'sung', 'sunk', 'swept', 'sworn', 'taken',
  'taught', 'thought', 'thrown', 'told', 'torn', 'understood', 'undergone',
  'upset', 'withdrawn', 'won', 'worn', 'woven', 'written',
]);

/**
 * Common predicate adjectives ending in -ed that trigger false positives in
 * lightweight passive-voice regex heuristics (no POS tagger offline).
 */
const ADJECTIVE_ED_STOPLIST: ReadonlySet<string> = new Set([
  'accustomed', 'advanced', 'aged', 'amazed', 'annoyed', 'armed', 'ashamed',
  'balanced', 'based', 'beloved', 'biased', 'blessed', 'bored', 'committed',
  'complicated', 'concerned', 'confused', 'connected', 'convinced', 'cramped',
  'crowded', 'cursed', 'dated', 'dedicated', 'delighted', 'depressed',
  'detailed', 'determined', 'disappointed', 'divorced', 'embarrassed',
  'excited', 'exhausted', 'experienced', 'fixed', 'focused', 'forced',
  'frightened', 'frustrated', 'gifted', 'heated', 'impressed', 'interested',
  'involved', 'isolated', 'learned', 'limited', 'located', 'marked', 'married',
  'mixed', 'motivated', 'naked', 'nervous', 'noted', 'nuanced', 'organized',
  'overwhelmed', 'pleased', 'polished', 'prepared', 'pronounced', 'qualified',
  'ragged', 'refined', 'related', 'relaxed', 'relieved', 'required',
  'reserved', 'rugged', 'sacred', 'satisfied', 'scared', 'seasoned', 'shocked',
  'skilled', 'sophisticated', 'stressed', 'structured', 'supposed',
  'surprised', 'talented', 'targeted', 'tired', 'united', 'upset', 'used',
  'varied', 'weighted', 'wicked', 'worried',
]);

// Bounded adverb gap (max 2 short words ending in -ly or common adverbs) prevents ReDoS
const PASSIVE_REGEX =
  /\b(am|is|are|was|were|be|been|being)\s+((?:(?:not|never|also|still|often|always|just|already|widely|largely|mostly|commonly|generally|frequently|rarely|easily|quickly|carefully|directly|automatically|properly|fully|partially|newly|currently|previously|initially|eventually|typically)\s+){0,2})([a-z]{3,})\b/gi;

// Exclude common non-participle words ending in -ed (not already in ADJECTIVE_ED_STOPLIST)
const NON_PARTICIPLE_ED: ReadonlySet<string> = new Set([
  'bed', 'bled', 'bred', 'fed', 'fled', 'hundred', 'indeed', 'need', 'red',
  'seed', 'shed', 'sled', 'speed', 'wed',
]);

function isLikelyPastParticiple(word: string): boolean {
  const lower = word.toLowerCase();
  if (ADJECTIVE_ED_STOPLIST.has(lower) || NON_PARTICIPLE_ED.has(lower)) {
    return false;
  }
  if (IRREGULAR_PARTICIPLES.has(lower)) {
    return true;
  }
  return lower.length >= 4 && lower.endsWith('ed');
}

/**
 * Matches capitalization pattern of `original` onto `replacement`.
 * Leaves empty replacements untouched.
 */
export function preserveCase(original: string, replacement: string): string {
  if (!replacement) return '';
  const trimmedOrig = original.trimStart();
  if (!trimmedOrig) return replacement;
  const firstChar = trimmedOrig[0] ?? '';
  if (
    trimmedOrig.length > 1 &&
    trimmedOrig === trimmedOrig.toUpperCase() &&
    /[A-Z]/.test(trimmedOrig)
  ) {
    return replacement.toUpperCase();
  }
  if (firstChar >= 'A' && firstChar <= 'Z') {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function findSentenceIndexForOffset(sentences: readonly SentenceInfo[], offset: number): number {
  let lo = 0;
  let hi = sentences.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = sentences[mid];
    if (!s) break;
    if (offset < s.start) {
      hi = mid - 1;
    } else if (offset >= s.end) {
      lo = mid + 1;
    } else {
      return s.index;
    }
  }
  return 0;
}

function resolveOverlaps(findings: LintFinding[]): LintFinding[] {
  const categoryPriority: Record<LintCategory, number> = {
    cliche: 7,
    nominalization: 6,
    hedging: 5,
    inflated_verb: 4,
    transition: 3,
    passive: 2,
    opener: 1,
  };

  const sorted = [...findings].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return categoryPriority[b.category] - categoryPriority[a.category];
  });

  const accepted: LintFinding[] = [];
  for (const item of sorted) {
    const prev = accepted[accepted.length - 1];
    if (!prev || item.start >= prev.end) {
      accepted.push(item);
    } else {
      // Keep higher-priority or longer earlier span
      const itemLen = item.end - item.start;
      const prevLen = prev.end - prev.start;
      if (
        categoryPriority[item.category] > categoryPriority[prev.category] &&
        itemLen >= prevLen
      ) {
        accepted[accepted.length - 1] = item;
      }
    }
  }
  return accepted;
}

/**
 * Runs all transparent lint rules against `text` and `sentences`.
 * Returns non-overlapping spans sorted by document offset plus category totals.
 */
export function runLintRules(
  text: string,
  sentences: readonly SentenceInfo[],
  wordCount: number,
): { findings: LintFinding[]; summary: LintSummary } {
  const rawFindings: LintFinding[] = [];
  let seq = 0;

  // 1. Curated phrase rules
  for (const rule of PHRASE_RULES) {
    rule.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(text)) !== null) {
      const matchedText = match[0];
      if (!matchedText) {
        rule.regex.lastIndex += 1;
        continue;
      }
      const start = match.index;
      const end = start + matchedText.length;
      const replacement =
        rule.replacement === null ? null : preserveCase(matchedText, rule.replacement);
      seq += 1;
      rawFindings.push({
        id: `${rule.id}-${start}-${seq}`,
        ruleId: rule.id,
        category: rule.category,
        severity: rule.severity,
        confidence: rule.confidence,
        title: rule.title,
        explanation: rule.explanation,
        matchedText,
        start,
        end,
        sentenceIndex: findSentenceIndexForOffset(sentences, start),
        replacement,
        autoSafe: rule.autoSafe,
        displaySuggestion: rule.displaySuggestion,
      });
    }
  }

  // 2. Passive-voice heuristic
  PASSIVE_REGEX.lastIndex = 0;
  let passiveMatch: RegExpExecArray | null;
  while ((passiveMatch = PASSIVE_REGEX.exec(text)) !== null) {
    const participle = passiveMatch[3] ?? '';
    if (!isLikelyPastParticiple(participle)) {
      continue;
    }
    const matchedText = passiveMatch[0];
    const start = passiveMatch.index;
    const end = start + matchedText.length;
    seq += 1;
    rawFindings.push({
      id: `passive-${start}-${seq}`,
      ruleId: 'passive-be-participle',
      category: 'passive',
      severity: 'advisory',
      confidence: 'medium',
      title: `Possible passive voice: "${matchedText}"`,
      explanation:
        'Heuristic match for be-verb + past participle. Passive voice is useful when the actor is unknown or unimportant, though active voice is usually punchier. Predicate adjectives may trigger false positives.',
      matchedText,
      start,
      end,
      sentenceIndex: findSentenceIndexForOffset(sentences, start),
      replacement: null,
      autoSafe: false,
      displaySuggestion: 'Name who performed the action and make them the subject (if clearer).',
    });
  }

  // 3. Repeated sentence-opener detection
  if (sentences.length >= 2) {
    const openerCounts = new Map<string, number>();
    for (const s of sentences) {
      openerCounts.set(s.firstWord, (openerCounts.get(s.firstWord) ?? 0) + 1);
    }
    for (let i = 0; i < sentences.length; i += 1) {
      const curr = sentences[i];
      if (!curr) continue;
      const prev = i > 0 ? sentences[i - 1] : undefined;
      const isConsecutiveRepeat = prev !== undefined && prev.firstWord === curr.firstWord;
      const count = openerCounts.get(curr.firstWord) ?? 0;
      const isOverrepresented =
        sentences.length >= 4 && count >= 3 && count / sentences.length >= 0.3;

      if (isConsecutiveRepeat || (isOverrepresented && i > 0)) {
        const matchedText = text.slice(curr.firstWordStart, curr.firstWordEnd);
        seq += 1;
        rawFindings.push({
          id: `opener-${curr.firstWordStart}-${seq}`,
          ruleId: isConsecutiveRepeat ? 'opener-consecutive' : 'opener-frequent',
          category: 'opener',
          severity: 'advisory',
          confidence: 'high',
          title: isConsecutiveRepeat
            ? `Repeated sentence starter: "${matchedText}"`
            : `Frequent opener: "${matchedText}" (${count}/${sentences.length} sentences)`,
          explanation: isConsecutiveRepeat
            ? 'Back-to-back sentences starting with the same word create a metronomic drumbeat.'
            : `Over ${Math.round((count / sentences.length) * 100)}% of sentences begin with "${curr.firstWord}". Varying openings improves cadence.`,
          matchedText,
          start: curr.firstWordStart,
          end: curr.firstWordEnd,
          sentenceIndex: curr.index,
          replacement: null,
          autoSafe: false,
          displaySuggestion: 'Open with the action, a short transition clause, or combine sentences.',
        });
      }
    }
  }

  const findings = resolveOverlaps(rawFindings);

  const byCategory: Record<LintCategory, number> = {
    cliche: 0,
    transition: 0,
    inflated_verb: 0,
    hedging: 0,
    passive: 0,
    nominalization: 0,
    opener: 0,
  };
  let autoSafeCount = 0;
  const passiveSentenceSet = new Set<number>();

  for (const cat of LINT_CATEGORIES) {
    byCategory[cat] = 0;
  }
  for (const f of findings) {
    byCategory[f.category] += 1;
    if (f.autoSafe && f.replacement !== null) {
      autoSafeCount += 1;
    }
    if (f.category === 'passive') {
      passiveSentenceSet.add(f.sentenceIndex);
    }
  }

  const per100Words =
    wordCount > 0 ? Math.round((findings.length / wordCount) * 1000) / 10 : 0;
  const passiveRatio =
    sentences.length > 0
      ? Math.round((passiveSentenceSet.size / sentences.length) * 1000) / 1000
      : 0;

  return {
    findings,
    summary: {
      total: findings.length,
      autoSafeCount,
      per100Words,
      passiveSentenceCount: passiveSentenceSet.size,
      passiveRatio,
      byCategory,
    },
  };
}
