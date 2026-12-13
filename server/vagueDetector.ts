import type { SourceSentence, VagueTermMatch } from '../shared/types.ts';

export interface VagueRule {
  term: string;
  pattern: RegExp;
  explanation: string;
  suggestedClarification: string;
}

export const VAGUE_LANGUAGE_RULES: VagueRule[] = [
  {
    term: 'modern',
    pattern: /\bmodern(?:\s+(?:look|design|ui|ux|interface|website|app|style|feel))?\b/gi,
    explanation:
      'Visual style is subjective ("modern" means different things across industries and brands) and lacks design references or layout constraints.',
    suggestedClarification:
      'Can you share 2–3 reference websites or brand guidelines that represent the visual style you want?',
  },
  {
    term: 'attractive',
    pattern: /\battractive\b/gi,
    explanation:
      '"Attractive" is subjective and does not specify colour palette, typography, brand identity, or layout expectations.',
    suggestedClarification:
      'What brand colours, visual style, or reference examples should guide the design?',
  },
  {
    term: 'user-friendly',
    pattern: /\buser[\s-]?friendly\b/gi,
    explanation:
      '"User-friendly" does not define target user personas, accessibility standards, or specific usability goals.',
    suggestedClarification:
      'Who are the primary users, what technical skill level do they have, and are there accessibility standards (e.g., WCAG) to meet?',
  },
  {
    term: 'easy to use',
    pattern: /\beasy\s+to\s+use\b/gi,
    explanation:
      '"Easy to use" does not specify user workflows, onboarding steps, or measurable usability criteria.',
    suggestedClarification:
      'Which key user tasks must be completed with minimal steps, and who are the primary user roles?',
  },
  {
    term: 'intuitive',
    pattern: /\bintuitive\b/gi,
    explanation:
      '"Intuitive" is subjective and does not specify navigation patterns, user flows, or usability benchmarks.',
    suggestedClarification:
      'Are there existing workflows or reference products whose navigation and interaction style your users already understand?',
  },
  {
    term: 'fast',
    pattern: /\b(?:fast|faster|speedy)\b/gi,
    explanation:
      'The required loading speed, response time, or performance benchmark is not quantified.',
    suggestedClarification:
      'What is the expected page-loading time or API response target under normal traffic, and how many concurrent users are expected?',
  },
  {
    term: 'quickly',
    pattern: /\b(?:quickly|quick)\b/gi,
    explanation:
      '"Quickly" does not specify an actual delivery deadline, milestone schedule, or turnaround window.',
    suggestedClarification:
      'What is the exact target launch date or milestone deadline for the first usable release?',
  },
  {
    term: 'soon / ASAP',
    pattern: /\b(?:soon|asap|as\s+soon\s+as\s+possible)\b/gi,
    explanation:
      'Timeline urgency is mentioned without a concrete target date, launch event, or fixed timeframe.',
    suggestedClarification:
      'What specific calendar date or week do you need the project or MVP delivered by?',
  },
  {
    term: 'secure',
    pattern: /\b(?:secure|security|safe)\b/gi,
    explanation:
      '"Secure" does not define required authentication methods, compliance standards (e.g., GDPR, PCI-DSS, HIPAA), or data-protection controls.',
    suggestedClarification:
      'What authentication methods, user data protections, or compliance standards (such as PCI-DSS or GDPR) are required?',
  },
  {
    term: 'professional',
    pattern: /\bprofessional\b/gi,
    explanation:
      '"Professional" does not specify visual tone, content quality expectations, or brand standards.',
    suggestedClarification:
      'Do you have existing brand assets, tone-of-voice guidelines, or competitor benchmarks to align with?',
  },
  {
    term: 'high quality',
    pattern: /\bhigh[\s-]?quality\b/gi,
    explanation:
      '"High quality" lacks measurable acceptance criteria such as test coverage, browser support, or QA benchmarks.',
    suggestedClarification:
      'What acceptance criteria, supported devices/browsers, or quality benchmarks must be met before sign-off?',
  },
  {
    term: 'scalable',
    pattern: /\bscalable\b/gi,
    explanation:
      '"Scalable" does not quantify expected user growth, data volume, or concurrency targets.',
    suggestedClarification:
      'What initial and 12-month user, transaction, or record volumes should the architecture support?',
  },
  {
    term: 'seamless',
    pattern: /\bseamless(?:ly)?\b/gi,
    explanation:
      '"Seamless" describes a desired experience without specifying the exact integrations, sync behaviour, or handoff steps.',
    suggestedClarification:
      'Which external systems or user steps need to integrate, and should synchronization happen in real time or on a schedule?',
  },
  {
    term: 'simple / clean',
    pattern: /\b(?:simple|clean)\s+(?:design|interface|layout|ui|ux|flow|experience|website|app)\b/gi,
    explanation:
      'Design simplicity is subjective and does not specify which features should be omitted or how content should be prioritized.',
    suggestedClarification:
      'Which core features must appear on the primary screen, and what content should stay secondary?',
  },
  {
    term: 'flexible',
    pattern: /\bflexible\b/gi,
    explanation:
      '"Flexible" does not specify which settings, workflows, or content areas need to be configurable without developer changes.',
    suggestedClarification:
      'Which parts of the system need admin configuration or customization after launch?',
  },
];

export const VAGUE_DETECTOR_NOTICE =
  'Rule-based detection flags common subjective or unquantified expressions for clarification; it assists review and does not claim to identify every ambiguous phrase.';

export function detectVagueTerms(sentences: SourceSentence[]): VagueTermMatch[] {
  const matches: VagueTermMatch[] = [];
  const seenKey = new Set<string>();
  let index = 1;

  for (const sentence of sentences) {
    for (const rule of VAGUE_LANGUAGE_RULES) {
      rule.pattern.lastIndex = 0;
      let execResult: RegExpExecArray | null;
      while ((execResult = rule.pattern.exec(sentence.text)) !== null) {
        const matchedPhrase = execResult[0];
        const dedupeKey = `${sentence.id}::${rule.term.toLowerCase()}`;
        if (seenKey.has(dedupeKey)) {
          continue;
        }
        seenKey.add(dedupeKey);

        matches.push({
          id: `VT${index++}`,
          term: rule.term,
          matchedPhrase,
          sentenceId: sentence.id,
          sourceSentence: sentence.text,
          explanation: rule.explanation,
          suggestedClarification: rule.suggestedClarification,
        });
      }
    }
  }

  return matches;
}

export function sentenceHasConcreteMetric(sentenceText: string): boolean {
  // Detects concrete quantitative metrics like "under 2 seconds", "$5,000", "2026-05-01", "June 15", "99.9%", "WCAG 2.1", "PCI-DSS"
  const concretePatterns = [
    /\b\d+(?:\.\d+)?\s*(?:ms|millisecond|seconds?|secs?|minutes?|mins?|hours?|days?|weeks?|months?|users?|products?|items?|gb|mb|%)\b/i,
    /(?:\$|€|£|₹|USD|EUR|INR)\s*\d[\d,.]*/i,
    /\b\d[\d,.]*\s*(?:USD|EUR|INR|dollars?|euros?)\b/i,
    /\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:,?\s*\d{4})?\b/i,
    /\b\d{4}-\d{2}-\d{2}\b/,
    /\b(?:wcag\s*2\.[012]|pci[\s-]?dss|hipaa|gdpr|soc\s*2|oauth\s*2\.0|sso)\b/i,
  ];
  return concretePatterns.some((re) => re.test(sentenceText));
}
