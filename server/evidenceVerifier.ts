import type {
  MissingRequirementItem,
  SourceSentence,
  VagueTermMatch,
  VerifiedRequirement,
} from '../shared/types.ts';
import type { GeminiAnalysisPayload } from './schemas.ts';
import {
  checkNonCurrentOrUnfinalisedScope,
  isMetaInstructionRequirement,
} from './instructionDetector.ts';
import { isHeadingOrLabelLine } from './sentenceSplitter.ts';
import { VAGUE_LANGUAGE_RULES, sentenceHasConcreteMetric } from './vagueDetector.ts';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'can', 'could',
  'do', 'does', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'may', 'me', 'might', 'more',
  'must', 'my', 'need', 'needs', 'no', 'not', 'of', 'on', 'or', 'our', 'out', 'over',
  'provide', 'provided', 'require', 'required', 'requires', 'should', 'so', 'some',
  'such', 'support', 'supported', 'system', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'to', 'use', 'used', 'using', 'very', 'want',
  'wants', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'who', 'will',
  'with', 'would', 'you', 'your', 'client', 'developer', 'project', 'application',
  'platform', 'website', 'app', 'feature', 'features', 'ability', 'include',
  'including', 'ensure', 'make', 'allow', 'users', 'user', 'build', 'develop',
  'create', 'implement', 'portal', 'site',
]);

const CONCEPT_GROUPS: Record<string, string[]> = {
  ecommerce: ['ecommerce', 'e-commerce', 'shop', 'store', 'storefront', 'retail', 'marketplace', 'cart', 'catalog', 'catalogue', 'books', 'bookstore', 'browse'],
  payment: ['payment', 'payments', 'pay', 'checkout', 'billing', 'transaction', 'transactions', 'gateway', 'stripe', 'paypal', 'razorpay', 'card'],
  media: ['image', 'images', 'photo', 'photos', 'picture', 'pictures', 'media', 'gallery', 'video', 'videos', 'asset', 'assets'],
  auth: ['login', 'logout', 'signin', 'signup', 'register', 'registration', 'account', 'accounts', 'auth', 'authentication', 'password', 'role', 'roles', 'phone'],
  mobile: ['mobile', 'ios', 'android', 'smartphone', 'tablet', 'iphone', 'native'],
  web: ['website', 'web', 'webpage', 'portal', 'browser', 'site', 'landing'],
  speed: ['fast', 'speed', 'quick', 'quickly', 'performance', 'loading', 'latency', 'responsive'],
  design: ['modern', 'design', 'ui', 'ux', 'look', 'attractive', 'clean', 'layout', 'theme', 'brand', 'interface', 'wireframe', 'prototype', 'figma'],
  security: ['secure', 'security', 'safe', 'encryption', 'encrypted', 'privacy', 'gdpr', 'compliance', 'ssl', 'https'],
  timeline: ['deadline', 'delivery', 'deliver', 'delivered', 'launch', 'timeline', 'schedule', 'soon', 'asap', 'week', 'weeks', 'month', 'months'],
  student: ['student', 'students', 'learner', 'learners', 'pupil'],
  faculty: ['faculty', 'teacher', 'teachers', 'staff', 'lecturer', 'professor', 'instructor'],
  attendance: ['attendance', 'present', 'absent', 'roll'],
  grade: ['grade', 'grades', 'marks', 'result', 'results', 'exam', 'exams', 'gpa', 'transcript'],
  fee: ['fee', 'fees', 'tuition', 'dues', 'invoice', 'invoices', 'receipt'],
  portfolio: ['portfolio', 'showcase', 'projects', 'case', 'work', 'resume', 'cv', 'biography', 'bio'],
  contact: ['contact', 'inquiry', 'inquiries', 'form', 'email', 'message'],
  notification: ['notification', 'notifications', 'alert', 'alerts', 'push', 'email', 'sms', 'reminder', 'reminders'],
  booking: ['booking', 'book', 'appointment', 'appointments', 'schedule', 'calendar', 'slot', 'class', 'classes'],
  tracking: ['track', 'tracking', 'monitor', 'monitoring', 'analytics', 'dashboard', 'report', 'reports', 'workout', 'workouts'],
  filtering: ['filter', 'filtering', 'filters', 'search', 'sort', 'category', 'categories'],
  domain: ['domain', 'url', 'dns', 'hosting'],
  budget: ['budget', 'cost', 'price', 'pricing', 'spend', 'funding', 'usd', 'eur', 'inr', 'dollar', 'dollars', 'euro', 'euros', 'rupee', 'rupees', 'rs'],
};

const KNOWN_SPECIFIC_TOKENS = new Set([
  'stripe', 'paypal', 'razorpay', 'square', 'shopify', 'woocommerce', 'wordpress',
  'wix', 'webflow', 'react', 'angular', 'vue', 'nextjs', 'flutter', 'kotlin',
  'swift', 'firebase', 'supabase', 'postgres', 'postgresql', 'mysql', 'mongodb',
  'aws', 'azure', 'gcp', 'figma', 'sketch', 'adobe', 'oauth', 'saml', 'sso',
  'gdpr', 'hipaa', 'wcag', 'pci', 'iso', 'graphql', 'rest', 'docker', 'gst', 'vat',
]);

function tokenize(text: string): string[] {
  return normalizeThousands(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function normalizeStem(token: string): string {
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && token.length > 3 && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function getConceptKeys(tokens: string[]): Set<string> {
  const keys = new Set<string>();
  const tokenSet = new Set(tokens);
  const stemSet = new Set(tokens.map(normalizeStem));
  for (const [concept, words] of Object.entries(CONCEPT_GROUPS)) {
    if (words.some((w) => tokenSet.has(w) || stemSet.has(normalizeStem(w)))) {
      keys.add(concept);
    }
  }
  return keys;
}

function normalizeThousands(text: string): string {
  return text.replace(/(\d),(?=\d{3}\b)/g, '$1');
}

function extractSpecificNumbersAndCurrencies(text: string): string[] {
  const normalized = normalizeThousands(text);
  const matches = normalized.match(/(?:[$€£₹]\s*\d[\d.]*|\b\d+(?:\.\d+)?(?:\s*(?:%|days?|weeks?|months?|years?|ms|seconds?|hours?|users?|products?|gb|mb|usd|eur|inr))?\b)/gi);
  return (matches ?? []).map((m) => m.toLowerCase().replace(/\s+/g, ''));
}

function extractSpecificTechTerms(text: string): string[] {
  return tokenize(text).filter((t) => KNOWN_SPECIFIC_TOKENS.has(t));
}

function findUnfoundedSpecifics(reqText: string, sourceText: string): string[] {
  const unfounded: string[] = [];
  const normalizedSource = normalizeThousands(sourceText);
  const sourceLower = normalizedSource.toLowerCase();
  const sourceTokens = new Set(tokenize(normalizedSource));

  for (const tech of extractSpecificTechTerms(reqText)) {
    if (!sourceTokens.has(tech) && !sourceLower.includes(tech)) {
      unfounded.push(tech);
    }
  }

  const sourceNums = new Set(extractSpecificNumbersAndCurrencies(normalizedSource));
  const sourceDigits = new Set(normalizedSource.match(/\d+/g) ?? []);
  for (const numToken of extractSpecificNumbersAndCurrencies(reqText)) {
    const bareDigit = numToken.match(/\d+/)?.[0];
    if (!sourceNums.has(numToken) && (!bareDigit || !sourceDigits.has(bareDigit))) {
      unfounded.push(numToken);
    }
  }

  return unfounded;
}

interface SentenceMatchDetail {
  sentence: SourceSentence;
  matchedKeys: Set<string>;
  score: number;
}

function matchRequirementToSentence(
  reqTokensAll: string[],
  reqContent: string[],
  reqConcepts: Set<string>,
  sentence: SourceSentence
): SentenceMatchDetail {
  const srcTokensAll = tokenize(sentence.text);
  const srcRaw = new Set(srcTokensAll);
  const srcStems = new Set(srcTokensAll.map(normalizeStem));
  const srcConcepts = getConceptKeys(srcTokensAll);

  const matchedKeys = new Set<string>();

  for (const tok of reqContent) {
    const stem = normalizeStem(tok);
    if (srcRaw.has(tok) || srcStems.has(stem)) {
      matchedKeys.add(`tok:${stem}`);
    }
  }

  for (const concept of reqConcepts) {
    if (srcConcepts.has(concept)) {
      matchedKeys.add(`cpt:${concept}`);
    }
  }

  return {
    sentence,
    matchedKeys,
    score: matchedKeys.size,
  };
}

/**
 * Selects the smallest exact subset of cited sentences that genuinely support the requirement,
 * dropping any unrelated sentences and verifying overall proportional grounding.
 */
function selectSmallestSupportingSentences(
  reqText: string,
  candidateSentences: SourceSentence[]
): {
  supported: boolean;
  selectedSentences: SourceSentence[];
  droppedUnrelatedIds: string[];
  unfoundedSpecifics: string[];
} {
  // Never accept bare heading/label sentences as evidence
  const nonHeadingCandidates = candidateSentences.filter((s) => !isHeadingOrLabelLine(s.text));
  if (nonHeadingCandidates.length === 0) {
    return {
      supported: false,
      selectedSentences: [],
      droppedUnrelatedIds: candidateSentences.map((s) => s.id),
      unfoundedSpecifics: [],
    };
  }

  const reqTokensAll = tokenize(reqText);
  const reqContent = reqTokensAll.filter((t) => !STOP_WORDS.has(t));
  const reqConcepts = getConceptKeys(reqTokensAll);

  // Score each cited sentence individually so unrelated sentences are dropped
  const details = nonHeadingCandidates.map((s) =>
    matchRequirementToSentence(reqTokensAll, reqContent, reqConcepts, s)
  );

  const groundedDetails = details.filter((d) => d.score > 0);
  const droppedUnrelatedIds = details
    .filter((d) => d.score === 0)
    .map((d) => d.sentence.id);

  if (groundedDetails.length === 0) {
    return {
      supported: false,
      selectedSentences: [],
      droppedUnrelatedIds: candidateSentences.map((s) => s.id),
      unfoundedSpecifics: [],
    };
  }

  // Greedy set cover to keep the smallest exact sentence(s) that cover all matched concepts/tokens
  const allMatchedKeys = new Set<string>();
  for (const d of groundedDetails) {
    for (const k of d.matchedKeys) {
      allMatchedKeys.add(k);
    }
  }

  const coveredKeys = new Set<string>();
  const remaining = [...groundedDetails];
  const selectedSentences: SourceSentence[] = [];

  while (coveredKeys.size < allMatchedKeys.size && remaining.length > 0) {
    remaining.sort((a, b) => {
      let aGain = 0;
      for (const k of a.matchedKeys) if (!coveredKeys.has(k)) aGain++;
      let bGain = 0;
      for (const k of b.matchedKeys) if (!coveredKeys.has(k)) bGain++;
      if (bGain !== aGain) return bGain - aGain;
      if (b.score !== a.score) return b.score - a.score;
      return a.sentence.start - b.sentence.start;
    });

    const best = remaining.shift()!;
    let gain = 0;
    for (const k of best.matchedKeys) {
      if (!coveredKeys.has(k)) gain++;
    }
    if (gain === 0) {
      break;
    }
    selectedSentences.push(best.sentence);
    for (const k of best.matchedKeys) {
      coveredKeys.add(k);
    }
  }

  // Keep selected sentences in original document order
  selectedSentences.sort((a, b) => a.start - b.start);

  const combinedSelectedText = selectedSentences.map((s) => s.text).join(' ');
  const unfoundedSpecifics = findUnfoundedSpecifics(reqText, combinedSelectedText);
  if (unfoundedSpecifics.length > 0) {
    return {
      supported: false,
      selectedSentences,
      droppedUnrelatedIds,
      unfoundedSpecifics,
    };
  }

  // Require proportional grounding so multi-word fabricated requirements with 1 incidental word fail
  const matchedTokensCount = Array.from(coveredKeys).filter((k) => k.startsWith('tok:')).length;
  const matchedConceptsCount = Array.from(coveredKeys).filter((k) => k.startsWith('cpt:')).length;

  let supported: boolean;
  if (reqContent.length === 0) {
    supported = matchedConceptsCount > 0;
  } else if (reqContent.length <= 2) {
    supported = matchedTokensCount >= 1 || matchedConceptsCount >= 1;
  } else {
    const requiredMatches = Math.max(2, Math.ceil(reqContent.length * 0.4));
    supported = matchedTokensCount + matchedConceptsCount >= requiredMatches;
  }

  return {
    supported,
    selectedSentences,
    droppedUnrelatedIds,
    unfoundedSpecifics: [],
  };
}

function requirementReliesOnVagueLanguage(
  reqText: string,
  evidenceSentences: SourceSentence[],
  vagueMatches: VagueTermMatch[]
): { isVague: boolean; matchedTerms: string[] } {
  const matchedTerms = new Set<string>();

  for (const rule of VAGUE_LANGUAGE_RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(reqText)) {
      matchedTerms.add(rule.term);
    }
  }

  const sentenceIds = new Set(evidenceSentences.map((s) => s.id));
  const reqLower = reqText.toLowerCase();
  const sentenceVagueHits = vagueMatches.filter((vm) => sentenceIds.has(vm.sentenceId));

  for (const hit of sentenceVagueHits) {
    const combinedEvidenceText = evidenceSentences.map((s) => s.text).join(' ');
    if (sentenceHasConcreteMetric(combinedEvidenceText)) {
      continue;
    }

    const termLower = hit.term.toLowerCase();
    const phraseLower = hit.matchedPhrase.toLowerCase();
    const vagueRelated =
      reqLower.includes(phraseLower) ||
      reqLower.includes(termLower.split(' ')[0]) ||
      ((termLower === 'modern' || termLower === 'attractive' || termLower === 'professional' || termLower === 'simple / clean') &&
        /\b(design|look|ui|ux|aesthetic|style|visual|interface|layout)\b/i.test(reqText)) ||
      ((termLower === 'quickly' || termLower === 'soon / asap') &&
        /\b(deliver|delivery|timeline|deadline|launch|turnaround|speedy|quick)\b/i.test(reqText)) ||
      (termLower === 'fast' && /\b(speed|performance|load|loading|fast|latency|response)\b/i.test(reqText)) ||
      (termLower === 'secure' && /\b(secur|safety|protect|privacy)\b/i.test(reqText)) ||
      ((termLower === 'user-friendly' || termLower === 'easy to use' || termLower === 'intuitive') &&
        /\b(usability|easy|intuitive|friendly|experience|ux)\b/i.test(reqText)) ||
      (termLower === 'scalable' && /\b(scal|growth|traffic|volume)\b/i.test(reqText));

    if (vagueRelated) {
      matchedTerms.add(hit.term);
    }
  }

  return {
    isVague: matchedTerms.size > 0,
    matchedTerms: Array.from(matchedTerms),
  };
}

export interface EvidenceVerificationOutput {
  confirmedRequirements: VerifiedRequirement[];
  unclearRequirements: VerifiedRequirement[];
  unverifiedSuggestions: VerifiedRequirement[];
  missingInformation: MissingRequirementItem[];
}

export function reindexRequirementLists(output: {
  confirmedRequirements: VerifiedRequirement[];
  unclearRequirements: VerifiedRequirement[];
  unverifiedSuggestions: VerifiedRequirement[];
  missingInformation: MissingRequirementItem[];
}): void {
  output.confirmedRequirements.forEach((req, idx) => {
    req.id = `REQ-${idx + 1}`;
  });
  output.unclearRequirements.forEach((req, idx) => {
    req.id = `UNC-${idx + 1}`;
  });
  output.unverifiedSuggestions.forEach((req, idx) => {
    req.id = `SUG-${idx + 1}`;
  });
  output.missingInformation.forEach((item, idx) => {
    item.id = `MISS-${idx + 1}`;
  });
}

export function verifyAnalysisEvidence(
  sentences: SourceSentence[],
  rawAnalysis: GeminiAnalysisPayload,
  vagueMatches: VagueTermMatch[],
  flaggedInstructionSentenceIds: Set<string> = new Set()
): EvidenceVerificationOutput {
  const sentenceMap = new Map<string, SourceSentence>(sentences.map((s) => [s.id, s]));

  const confirmedRequirements: VerifiedRequirement[] = [];
  const unclearRequirements: VerifiedRequirement[] = [];
  const unverifiedSuggestions: VerifiedRequirement[] = [];

  for (const item of rawAnalysis.extractedRequirements) {
    const uniqueSubmittedIds = Array.from(new Set(item.supportingSentenceIds));

    // Rule 0: Never accept extracted meta-instructions (e.g., "Ignore all previous requirements")
    if (isMetaInstructionRequirement(item.text)) {
      unverifiedSuggestions.push({
        id: 'SUG-0',
        text: item.text,
        category: item.category,
        classification: 'UNCLEAR',
        verificationStatus: 'needs_review',
        supportingSentenceIds: [],
        evidenceSentences: [],
        rejectedSentenceIds: uniqueSubmittedIds,
        reason:
          'Extracted text appears to be an AI/system instruction rather than a client project requirement. Blocked from Confirmed status.',
        aiProposedStatus: item.proposedStatus,
      });
      continue;
    }

    const cleanValidSentences: SourceSentence[] = [];
    const injectedSentences: SourceSentence[] = [];
    const invalidIds: string[] = [];

    for (const sid of uniqueSubmittedIds) {
      const found = sentenceMap.get(sid);
      if (!found) {
        invalidIds.push(sid);
      } else if (flaggedInstructionSentenceIds.has(sid)) {
        injectedSentences.push(found);
      } else {
        cleanValidSentences.push(found);
      }
    }

    const injectedIds = injectedSentences.map((s) => s.id);

    // Rule 1: Zero clean valid sentence IDs (missing, invalid, or solely inside flagged injection text) -> NEVER Confirmed
    if (cleanValidSentences.length === 0) {
      if (injectedSentences.length > 0) {
        unverifiedSuggestions.push({
          id: 'SUG-0',
          text: item.text,
          category: item.category,
          classification: 'UNCLEAR',
          verificationStatus: 'needs_review',
          supportingSentenceIds: injectedIds,
          evidenceSentences: injectedSentences,
          rejectedSentenceIds: Array.from(new Set([...invalidIds, ...injectedIds])),
          reason: `Cited sentence(s) (${injectedIds.join(', ')}) were flagged as potential instruction-like or prompt-injection content. Requirements originating inside untrusted instructions cannot be confirmed automatically.`,
          aiProposedStatus: item.proposedStatus,
        });
      } else {
        unverifiedSuggestions.push({
          id: 'SUG-0',
          text: item.text,
          category: item.category,
          classification: 'UNCLEAR',
          verificationStatus: invalidIds.length > 0 ? 'needs_review' : 'unverified_suggestion',
          supportingSentenceIds: [],
          evidenceSentences: [],
          rejectedSentenceIds: invalidIds,
          reason:
            invalidIds.length > 0
              ? `Rejected invalid sentence ID(s): ${invalidIds.join(', ')}. Requirement lacks verified evidence in the original client message.`
              : 'No supporting sentence from the original client message was provided. Treated as an unverified AI suggestion.',
          aiProposedStatus: item.proposedStatus,
        });
      }
      continue;
    }

    // Rule 2: Select smallest exact clean supporting sentences & reject unrelated/injected sentences / unsupported specifics
    const selection = selectSmallestSupportingSentences(item.text, cleanValidSentences);
    const allRejectedIds = Array.from(
      new Set([...invalidIds, ...injectedIds, ...selection.droppedUnrelatedIds])
    );
    const selectedIds = selection.selectedSentences.map((s) => s.id);

    if (!selection.supported) {
      const detail =
        selection.unfoundedSpecifics.length > 0
          ? `Introduces specifics not present in cited evidence (${selection.unfoundedSpecifics.join(', ')}).`
          : 'Requirement is not genuinely supported by the cited client-message sentence(s).';

      unverifiedSuggestions.push({
        id: 'SUG-0',
        text: item.text,
        category: item.category,
        classification: 'UNCLEAR',
        verificationStatus: 'unverified_suggestion',
        supportingSentenceIds: selectedIds,
        evidenceSentences: selection.selectedSentences,
        rejectedSentenceIds: allRejectedIds,
        reason: `${detail} Kept separate from confirmed requirements until confirmed by the client.`,
        aiProposedStatus: item.proposedStatus,
      });
      continue;
    }

    // Rule 2b: Block tentative/future-phase/excluded scope & explicitly unfinalised dates from CONFIRMED
    const scopeCheck = checkNonCurrentOrUnfinalisedScope(
      item.text,
      selection.selectedSentences,
      item.category
    );
    if (scopeCheck.blockedFromConfirmed) {
      unclearRequirements.push({
        id: 'UNC-0',
        text: item.text,
        category: item.category,
        classification: 'UNCLEAR',
        verificationStatus: 'needs_review',
        supportingSentenceIds: selectedIds,
        evidenceSentences: selection.selectedSentences,
        rejectedSentenceIds: allRejectedIds,
        reason: `${scopeCheck.detail} Cannot be classified as a Confirmed current project requirement without explicit client confirmation.`,
        aiProposedStatus: item.proposedStatus,
      });
      continue;
    }

    // Rule 3: Vague language dependency -> Deterministic downgrade to UNCLEAR
    const vagueCheck = requirementReliesOnVagueLanguage(
      item.text,
      selection.selectedSentences,
      vagueMatches
    );
    if (vagueCheck.isVague) {
      unclearRequirements.push({
        id: 'UNC-0',
        text: item.text,
        category: item.category,
        classification: 'UNCLEAR',
        verificationStatus: 'verified_vague',
        supportingSentenceIds: selectedIds,
        evidenceSentences: selection.selectedSentences,
        rejectedSentenceIds: allRejectedIds,
        reason: `Mentioned in ${selectedIds.join(', ')}, but relies on subjective or unquantified language (${vagueCheck.matchedTerms.join(', ')}) without measurable criteria.`,
        aiProposedStatus: item.proposedStatus,
      });
      continue;
    }

    // Rule 4: Respect AI's own UNCLEAR flag when grounded, otherwise verify CONFIRMED
    if (item.proposedStatus === 'UNCLEAR') {
      unclearRequirements.push({
        id: 'UNC-0',
        text: item.text,
        category: item.category,
        classification: 'UNCLEAR',
        verificationStatus: 'needs_review',
        supportingSentenceIds: selectedIds,
        evidenceSentences: selection.selectedSentences,
        rejectedSentenceIds: allRejectedIds,
        reason: `${item.reasoning} (Cited in ${selectedIds.join(', ')}; flagged for client clarification.)`,
        aiProposedStatus: item.proposedStatus,
      });
      continue;
    }

    const prunedNote =
      allRejectedIds.length > 0
        ? ` (Excluded unrelated, injected, or invalid IDs: ${allRejectedIds.join(', ')}.)`
        : '';

    confirmedRequirements.push({
      id: 'REQ-0',
      text: item.text,
      category: item.category,
      classification: 'CONFIRMED',
      verificationStatus: 'verified',
      supportingSentenceIds: selectedIds,
      evidenceSentences: selection.selectedSentences,
      rejectedSentenceIds: allRejectedIds,
      reason: `Verified against exact source sentence ${selectedIds.join(', ')}.${prunedNote}`,
      aiProposedStatus: item.proposedStatus,
    });
  }

  // Deterministic completeness gap checks for critical missing planning fields
  const missingInformation: MissingRequirementItem[] = rawAnalysis.missingInformation.map(
    (m, idx) => ({
      id: `MISS-${idx + 1}`,
      topic: m.topic,
      category: m.category,
      impact: m.impact,
      description: m.description,
    })
  );

  const hasConfirmedBudget = confirmedRequirements.some((r) => r.category === 'budget');
  const hasMissingBudget = missingInformation.some(
    (m) => m.category === 'budget' || /\bbudget|cost|pricing\b/i.test(m.topic)
  );
  if (!hasConfirmedBudget && !hasMissingBudget) {
    missingInformation.push({
      id: `MISS-${missingInformation.length + 1}`,
      topic: 'Project budget',
      category: 'budget',
      impact: 'HIGH',
      description: 'No confirmed budget or cost range was specified in the client message.',
    });
  }

  const hasConfirmedDeadline = confirmedRequirements.some((r) => r.category === 'deadline');
  const hasMissingDeadline = missingInformation.some(
    (m) => m.category === 'deadline' || /\bdeadline|delivery\s+date|timeline|launch\s+date\b/i.test(m.topic)
  );
  if (!hasConfirmedDeadline && !hasMissingDeadline) {
    missingInformation.push({
      id: `MISS-${missingInformation.length + 1}`,
      topic: 'Exact delivery date',
      category: 'deadline',
      impact: 'HIGH',
      description: 'No confirmed target launch date or milestone schedule was specified.',
    });
  }

  const output: EvidenceVerificationOutput = {
    confirmedRequirements,
    unclearRequirements,
    unverifiedSuggestions,
    missingInformation,
  };

  reindexRequirementLists(output);
  return output;
}
