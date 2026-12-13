import type {
  AnalysisResult,
  ClarificationQuestion,
  ContradictionItem,
  PriorityLevel,
  SourceSentence,
  VerifiedRequirement,
} from '../shared/types.ts';
import {
  buildProjectBrief,
  buildProjectChecklist,
  calculateScopeRisk,
} from './briefAndChecklist.ts';
import { detectAndApplyContradictions } from './contradictionDetector.ts';
import { createGeminiAnalyzer, type GeminiAnalyzer } from './geminiService.ts';
import { verifyAnalysisEvidence } from './evidenceVerifier.ts';
import {
  detectInstructionInjections,
  isMetaInstructionRequirement,
} from './instructionDetector.ts';
import { AnalyzeRequestSchema } from './schemas.ts';
import { splitIntoSentences } from './sentenceSplitter.ts';
import { VAGUE_DETECTOR_NOTICE, detectVagueTerms } from './vagueDetector.ts';

export class ValidationError extends Error {
  public readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

const QUESTION_STOP_WORDS = new Set([
  'what', 'which', 'who', 'when', 'where', 'how', 'is', 'are', 'the', 'a', 'an',
  'to', 'of', 'for', 'in', 'on', 'with', 'or', 'and', 'do', 'you', 'your', 'will',
  'should', 'must', 'be', 'there', 'any', 'need', 'needed', 'project', 'expected',
  'preferred', 'exact', 'please', 'specify', 'clarify', 'can', 'could', 'would',
]);

function stemWord(word: string): string {
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && word.length > 3 && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function questionTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !QUESTION_STOP_WORDS.has(t))
      .map(stemWord)
  );
}

function getQuestionTopicBucket(questionText: string): string | null {
  const q = questionText.toLowerCase();
  if (/\bbudget|cost|price|pricing|spend|funding\b/.test(q)) return 'budget';
  if (
    /\b(?:delivery\s+date|launch\s+date|deadline|target\s+date|calendar\s+date|specific\s+date|project\s+delivery|delivered\s+by|timeline|milestone|when\s+do\s+you\s+need|target\s+launch)\b/.test(
      q
    )
  ) {
    return 'deadline';
  }
  if (/\bpayment\s+(?:gateway|provider|method|processor)s?\b/.test(q)) return 'payment_gateway';
  if (/\b(?:product\s+)?(?:images|photos|descriptions|content|copy)\b/.test(q) && /\bwho|provide|supply\b/.test(q)) {
    return 'asset_ownership';
  }
  if (
    /\b(?:reference\s+websites?|example\s+(?:websites?|apps?|sites?|designs?)|design\s+(?:preferences?|references?|styles?)|brand(?:ing)?\s+(?:guideline|assets?|colou?rs?)|existing\s+branding|visual\s+style|colou?r\s+palette|examples?\s+of\s+websites|consider\s+['"]?modern|(?:modern|attractive|simple|clean)['"]?\s+(?:look|style))\b/.test(
      q
    )
  ) {
    return 'design_style';
  }
  if (/\b(?:log\s*in|login|user\s+accounts?|guest|anonymous|authentication)\b/.test(q)) {
    return 'auth_login';
  }
  if (/\b(?:catalogue|catalog)\s+size|how\s+many\s+products\b/.test(q)) return 'catalog_size';
  if (/\b(?:page[\s-]?loading\s+time|response\s+target|load\s+time|speed)\b/.test(q)) {
    return 'performance';
  }
  return null;
}

function isQuestionAlreadyAnswered(
  question: ClarificationQuestion,
  confirmed: VerifiedRequirement[],
  sentences: SourceSentence[],
  contradictions: ContradictionItem[]
): boolean {
  // Never suppress questions generated to resolve an active contradiction
  const touchesContradiction = contradictions.some((c) =>
    c.conflictingSentenceIds.some((sid) => question.supportingSentenceIds.includes(sid))
  );
  if (touchesContradiction && /conflict|contradict|both|or\s+|guest|login|account/i.test(question.question)) {
    return false;
  }

  const bucket = getQuestionTopicBucket(question.question);
  const fullSourceText = sentences.map((s) => s.text).join(' ');

  if (bucket === 'budget') {
    const hasConfirmedBudget = confirmed.some((r) => r.category === 'budget');
    if (hasConfirmedBudget) return true;
  }

  if (bucket === 'deadline') {
    const hasConfirmedDeadline = confirmed.some((r) => r.category === 'deadline');
    if (hasConfirmedDeadline) return true;
  }

  if (bucket === 'payment_gateway') {
    if (/\b(?:stripe|paypal|razorpay|square|adyen|braintree)\b/i.test(fullSourceText)) {
      return true;
    }
  }

  if (bucket === 'asset_ownership') {
    const clientProvidesAssets = confirmed.some(
      (r) =>
        r.category === 'client_responsibility' &&
        /\b(image|images|photo|photos|description|descriptions|content)\b/i.test(r.text)
    );
    if (clientProvidesAssets) return true;
  }

  return false;
}

function areQuestionsDuplicate(a: ClarificationQuestion, b: ClarificationQuestion): boolean {
  const bucketA = getQuestionTopicBucket(a.question);
  const bucketB = getQuestionTopicBucket(b.question);
  if (bucketA && bucketB && bucketA === bucketB) {
    return true;
  }

  const tokA = questionTokens(a.question);
  const tokB = questionTokens(b.question);
  if (tokA.size === 0 || tokB.size === 0) return false;

  let intersection = 0;
  for (const t of tokA) {
    if (tokB.has(t)) intersection++;
  }
  const union = new Set([...tokA, ...tokB]).size;
  const jaccard = intersection / union;
  const sharesSentence = a.supportingSentenceIds.some((sid) =>
    b.supportingSentenceIds.includes(sid)
  );
  return jaccard >= 0.55 || (sharesSentence && jaccard >= 0.35);
}

function consolidateClarificationQuestions(
  candidates: ClarificationQuestion[],
  confirmed: VerifiedRequirement[],
  sentences: SourceSentence[],
  contradictions: ContradictionItem[]
): ClarificationQuestion[] {
  const filtered = candidates.filter(
    (q) => !isQuestionAlreadyAnswered(q, confirmed, sentences, contradictions)
  );

  // Sort high priority first so deduplication preserves the higher-priority phrasing
  const sortedCandidates = [...filtered].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const unique: ClarificationQuestion[] = [];
  for (const candidate of sortedCandidates) {
    const existing = unique.find((u) => areQuestionsDuplicate(u, candidate));
    if (existing) {
      existing.supportingSentenceIds = Array.from(
        new Set([...existing.supportingSentenceIds, ...candidate.supportingSentenceIds])
      );
      continue;
    }
    unique.push({ ...candidate });
  }

  // Assign clean sequential IDs after final sorting & deduplication
  return unique.map((q, idx) => ({
    ...q,
    id: `Q-${idx + 1}`,
  }));
}

export async function analyzeClientRequest(
  rawInput: unknown,
  analyzer: GeminiAnalyzer = createGeminiAnalyzer()
): Promise<AnalysisResult> {
  const parsedInput = AnalyzeRequestSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0];
    throw new ValidationError(firstIssue?.message ?? 'Invalid request input.');
  }

  const { projectName, clientRequest } = parsedInput.data;
  const { normalizedText, sentences, ignoredNonClientLines } = splitIntoSentences(clientRequest);

  if (sentences.length === 0) {
    throw new ValidationError(
      'No actual client-message sentences were found after excluding headings, instructions, or test labels. Please paste the client request content.'
    );
  }

  const instructionDetection = detectInstructionInjections(normalizedText, sentences);
  const flaggedSentenceIds = instructionDetection.flaggedSentenceIds;
  const cleanSentences = sentences.filter((s) => !flaggedSentenceIds.has(s.id));

  const vagueTerms = detectVagueTerms(cleanSentences);
  const rawAiResult = await analyzer.extractRequirements(
    sentences,
    projectName,
    flaggedSentenceIds
  );

  const verified = verifyAnalysisEvidence(
    sentences,
    rawAiResult,
    vagueTerms,
    flaggedSentenceIds
  );
  const contradictions = detectAndApplyContradictions(
    sentences,
    rawAiResult,
    verified,
    flaggedSentenceIds
  );

  const sentenceIdSet = new Set(sentences.map((s) => s.id));
  const candidateQuestions: ClarificationQuestion[] = rawAiResult.clarificationQuestions
    .filter((q) => {
      if (isMetaInstructionRequirement(q.question)) return false;
      const citedKnownIds = q.supportingSentenceIds.filter((sid) => sentenceIdSet.has(sid));
      const cleanIds = citedKnownIds.filter((sid) => !flaggedSentenceIds.has(sid));
      // Drop AI questions that exclusively cite flagged prompt-injection sentences
      if (citedKnownIds.length > 0 && cleanIds.length === 0) return false;
      return true;
    })
    .map((q, idx) => ({
      id: `Q-${idx + 1}`,
      question: q.question,
      priority: q.priority,
      relatedTo: q.relatedTo,
      rationale: q.rationale,
      supportingSentenceIds: q.supportingSentenceIds.filter(
        (sid) => sentenceIdSet.has(sid) && !flaggedSentenceIds.has(sid)
      ),
    }));

  // Add HIGH priority clarification questions for detected contradictions
  for (const con of contradictions) {
    candidateQuestions.push({
      id: `Q-CON-${con.id}`,
      question: con.clarificationQuestion,
      priority: 'HIGH',
      relatedTo: `Contradiction (${con.id}: ${con.conflictingSentenceIds.join(' vs ')})`,
      rationale: con.description,
      supportingSentenceIds: con.conflictingSentenceIds,
    });
  }

  // Add vague-term follow-up questions if not already represented
  for (const vt of vagueTerms) {
    candidateQuestions.push({
      id: `Q-VT-${vt.id}`,
      question: vt.suggestedClarification,
      priority:
        vt.term.includes('quickly') || vt.term.includes('soon') || vt.term.includes('secure')
          ? 'HIGH'
          : 'MEDIUM',
      relatedTo: `Vague expression "${vt.matchedPhrase}" (${vt.sentenceId})`,
      rationale: vt.explanation,
      supportingSentenceIds: [vt.sentenceId],
    });
  }

  const clarificationQuestions = consolidateClarificationQuestions(
    candidateQuestions,
    verified.confirmedRequirements,
    cleanSentences,
    contradictions
  );

  // Verify objective summary against valid clean sentence IDs
  let verifiedObjective: string | undefined;
  if (rawAiResult.projectObjectiveSummary?.text) {
    const validObjIds = rawAiResult.projectObjectiveSummary.supportingSentenceIds.filter(
      (sid) => sentenceIdSet.has(sid) && !flaggedSentenceIds.has(sid)
    );
    if (validObjIds.length > 0) {
      verifiedObjective = rawAiResult.projectObjectiveSummary.text;
    }
  }

  const resolvedProjectName =
    projectName.trim() ||
    rawAiResult.suggestedProjectTitle?.trim() ||
    'Client Project Brief';

  const projectBrief = buildProjectBrief(
    resolvedProjectName,
    verified.confirmedRequirements,
    verified.unclearRequirements,
    verified.unverifiedSuggestions,
    verified.missingInformation,
    clarificationQuestions,
    verifiedObjective
  );

  const checklist = buildProjectChecklist(
    verified.confirmedRequirements,
    verified.unclearRequirements,
    verified.unverifiedSuggestions,
    verified.missingInformation,
    clarificationQuestions
  );

  const scopeRisk = calculateScopeRisk(
    verified.confirmedRequirements,
    verified.unclearRequirements,
    verified.missingInformation,
    vagueTerms,
    clarificationQuestions,
    contradictions.length
  );

  return {
    projectName: resolvedProjectName,
    analyzedAt: new Date().toISOString(),
    originalText: normalizedText,
    sentences,
    ignoredNonClientLines,
    confirmedRequirements: verified.confirmedRequirements,
    unclearRequirements: verified.unclearRequirements,
    unverifiedSuggestions: verified.unverifiedSuggestions,
    missingInformation: verified.missingInformation,
    vagueTerms,
    contradictions,
    instructionWarnings: instructionDetection.warnings,
    clarificationQuestions,
    projectBrief,
    checklist,
    scopeRisk,
    stats: {
      totalSentences: sentences.length,
      confirmedCount: verified.confirmedRequirements.length,
      unclearCount: verified.unclearRequirements.length,
      missingCount: verified.missingInformation.length,
      vagueTermCount: vagueTerms.length,
      contradictionsCount: contradictions.length,
      unverifiedSuggestionCount: verified.unverifiedSuggestions.length,
      totalQuestionsCount: clarificationQuestions.length,
      highPriorityQuestionsCount: clarificationQuestions.filter((q) => q.priority === 'HIGH')
        .length,
    },
    vagueDetectorNotice: VAGUE_DETECTOR_NOTICE,
  };
}
