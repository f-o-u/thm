import type {
  ContradictionItem,
  SourceSentence,
  VerifiedRequirement,
} from '../shared/types.ts';
import { reindexRequirementLists, type EvidenceVerificationOutput } from './evidenceVerifier.ts';
import type { GeminiAnalysisPayload } from './schemas.ts';

interface ConflictRule {
  id: string;
  title: string;
  sideA: RegExp;
  sideB: RegExp;
  sideALabel: string;
  sideBLabel: string;
  relatedTopicPattern: RegExp;
  clarificationQuestion: string;
}

const CONTRADICTION_RULES: ConflictRule[] = [
  {
    id: 'auth-conflict',
    title: 'Conflicting user login and anonymous-access requirements',
    sideA: /\b(?:no\s+login|without\s+(?:login|accounts?|registration|sign[\s-]?in)|no\s+authentication|guest[\s-]?only|anonymous\s+access)\b/i,
    sideB: /\b(?:must\s+log\s*in|login\s+(?:required|with)|personal\s+dashboard|saved\s+history|(?<!no\s|without\s)(?:user\s+accounts?|authentication|sign\s*up|register\s+accounts?))\b/i,
    sideALabel: 'no login / guest-only access',
    sideBLabel: 'user login / personal accounts',
    relatedTopicPattern: /\b(login|auth|account|register|sign|dashboard|guest|anonymous)\b/i,
    clarificationQuestion:
      'Should users access the system without logging in, or are user accounts and login required?',
  },
  {
    id: 'payment-conflict',
    title: 'Conflicting online payment vs. offline-only payment requirements',
    sideA: /\b(?:no\s+online\s+payments?|cash\s+on\s+delivery\s+only|offline\s+payment\s+only|without\s+payments?|no\s+checkout|free\s+for\s+all)\b/i,
    sideB: /\b(?<!no\s|without\s)(?:online\s+payments?|credit\s+card|debit\s+card|payment\s+gateway|stripe|paypal|razorpay|online\s+checkout)\b/i,
    sideALabel: 'no online payments / offline only',
    sideBLabel: 'online payment processing',
    relatedTopicPattern: /\b(payment|checkout|card|stripe|paypal|razorpay|cash|billing)\b/i,
    clarificationQuestion:
      'Will the application process online payments, or should transactions remain offline/cash-only?',
  },
  {
    id: 'platform-conflict',
    title: 'Conflicting web-only vs. native mobile app requirements',
    sideA: /\b(?:web[\s-]?only|website\s+only|no\s+mobile\s+app(?:lication)?|without\s+(?:a\s+)?mobile\s+app(?:lication)?|desktop\s+(?:browser\s+)?only)\b/i,
    sideB: /\b(?<!no\s|without\s|no\s+a\s|without\s+a\s)(?:native\s+(?:mobile|ios|android)|ios\s+and\s+android|mobile\s+app(?:lication)?|app\s+store|play\s+store)\b/i,
    sideALabel: 'web-only / no mobile app',
    sideBLabel: 'native mobile application (iOS/Android)',
    relatedTopicPattern: /\b(web|website|mobile|ios|android|native|app\s+store|play\s+store)\b/i,
    clarificationQuestion:
      'Should the project be delivered strictly as a web application, or is a native mobile app required?',
  },
  {
    id: 'access-conflict',
    title: 'Conflicting public access vs. private internal-only access',
    sideA: /\b(?:public(?:ly)?\s+accessible|open\s+to\s+(?:everyone|the\s+public)|no\s+access\s+control)\b/i,
    sideB: /\b(?:internal[\s-]?only|staff[\s-]?only|private\s+portal|invite[\s-]?only|admin[\s-]?only)\b/i,
    sideALabel: 'open public access',
    sideBLabel: 'private / internal-only access',
    relatedTopicPattern: /\b(public|private|internal|staff|invite|access|portal)\b/i,
    clarificationQuestion:
      'Should the platform be publicly accessible, or restricted to internal/invited users only?',
  },
  {
    id: 'asset-ownership-conflict',
    title: 'Conflicting responsibility for providing images or content',
    sideA: /\b(?:i|we|client)\s+will\s+(?:provide|supply|send|upload)\s+(?:all\s+)?(?:the\s+)?(?:product\s+)?(?:images|photos|content|copy|text)\b/i,
    sideB: /\b(?:you|developer|team|designer)\s+(?:must|should|will)\s+(?:create|shoot|design|write|provide|source)\s+(?:all\s+)?(?:the\s+)?(?:product\s+)?(?:images|photos|content|copy|text)\b/i,
    sideALabel: 'client supplies assets/content',
    sideBLabel: 'developer creates/sources assets/content',
    relatedTopicPattern: /\b(image|images|photo|photos|content|copy|asset|assets)\b/i,
    clarificationQuestion:
      'Will the client provide all final images and content, or is the development team responsible for creating them?',
  },
];

function extractBudgets(sentence: SourceSentence): Array<{ value: number; raw: string }> {
  const matches = sentence.text.match(/(?:\$|€|£|₹|USD|EUR|INR)\s*[\d,]+(?:\.\d+)?|\b[\d,]+(?:\.\d+)?\s*(?:USD|EUR|INR|dollars?|euros?)\b/gi);
  if (!matches) return [];
  return matches
    .map((raw) => {
      const numeric = Number(raw.replace(/[^0-9.]/g, ''));
      return { value: numeric, raw: raw.trim() };
    })
    .filter((item) => Number.isFinite(item.value) && item.value > 0);
}

function extractTimeframesInDays(sentence: SourceSentence): Array<{ days: number; raw: string }> {
  const matches = sentence.text.match(/\b(\d+(?:\.\d+)?)\s*(days?|weeks?|months?)\b/gi);
  if (!matches) return [];
  return matches
    .map((raw) => {
      const m = raw.match(/(\d+(?:\.\d+)?)\s*(days?|weeks?|months?)/i);
      if (!m) return { days: 0, raw };
      const n = Number(m[1]);
      const unit = m[2].toLowerCase();
      const multiplier = unit.startsWith('month') ? 30 : unit.startsWith('week') ? 7 : 1;
      return { days: n * multiplier, raw: raw.trim() };
    })
    .filter((item) => item.days > 0);
}

function pairKey(ids: string[]): string {
  return [...ids].sort().join('::');
}

export function detectAndApplyContradictions(
  sentences: SourceSentence[],
  rawAiResult: GeminiAnalysisPayload,
  verified: EvidenceVerificationOutput,
  flaggedInstructionSentenceIds: Set<string> = new Set()
): ContradictionItem[] {
  const cleanSentences = sentences.filter((s) => !flaggedInstructionSentenceIds.has(s.id));
  const sentenceMap = new Map<string, SourceSentence>(cleanSentences.map((s) => [s.id, s]));
  const contradictions: ContradictionItem[] = [];
  const seenPairs = new Set<string>();

  // 1. Deterministic rule-based conflicts (cross-sentence and intra-sentence)
  for (const rule of CONTRADICTION_RULES) {
    const sideASentences = cleanSentences.filter((s) => rule.sideA.test(s.text));
    const sideBSentences = cleanSentences.filter((s) => rule.sideB.test(s.text));

    if (sideASentences.length > 0 && sideBSentences.length > 0) {
      const a = sideASentences[0];
      const b = sideBSentences.find((s) => s.id !== a.id) ?? sideBSentences[0];
      const conflictingIds = Array.from(new Set([a.id, b.id]));
      const key = `${rule.id}::${pairKey(conflictingIds)}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        const description =
          a.id === b.id
            ? `${a.id} contains conflicting statements indicating both "${rule.sideALabel}" and "${rule.sideBLabel}" ("${a.text}").`
            : `${a.id} indicates "${rule.sideALabel}" ("${a.text}"), which conflicts with ${b.id} indicating "${rule.sideBLabel}" ("${b.text}").`;
        contradictions.push({
          id: `CON-${contradictions.length + 1}`,
          title: rule.title,
          description,
          conflictingSentenceIds: conflictingIds,
          conflictingSentences: conflictingIds
            .map((id) => sentenceMap.get(id))
            .filter((s): s is SourceSentence => Boolean(s)),
          conflictingRequirementIds: [],
          clarificationQuestion: rule.clarificationQuestion,
          source: 'rule_based',
        });
      }
    }
  }

  // 2. Conflicting explicit numeric budgets across different sentences
  const budgetMentions: Array<{ sentence: SourceSentence; value: number; raw: string }> = [];
  for (const s of cleanSentences) {
    if (/\b(?:budget|cost|price|spend|cap|limit|quote|pay)\b/i.test(s.text) || /[$€£₹]/.test(s.text)) {
      for (const b of extractBudgets(s)) {
        budgetMentions.push({ sentence: s, ...b });
      }
    }
  }
  if (budgetMentions.length >= 2) {
    const first = budgetMentions[0];
    const differing = budgetMentions.find(
      (b) =>
        b.sentence.id !== first.sentence.id &&
        Math.abs(b.value - first.value) / Math.max(b.value, first.value) > 0.15
    );
    if (differing) {
      const ids = [first.sentence.id, differing.sentence.id];
      const key = `budget-conflict::${pairKey(ids)}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        contradictions.push({
          id: `CON-${contradictions.length + 1}`,
          title: 'Conflicting budget amounts stated',
          description: `${first.sentence.id} mentions ${first.raw}, while ${differing.sentence.id} mentions ${differing.raw}. Both amounts cannot be treated as the confirmed budget.`,
          conflictingSentenceIds: ids,
          conflictingSentences: [first.sentence, differing.sentence],
          conflictingRequirementIds: [],
          clarificationQuestion: `Your message mentions two different amounts (${first.raw} and ${differing.raw}). Which figure represents the confirmed project budget?`,
          source: 'rule_based',
        });
      }
    }
  }

  // 3. Conflicting explicit delivery timeframes across different sentences
  const timelineMentions: Array<{ sentence: SourceSentence; days: number; raw: string }> = [];
  for (const s of cleanSentences) {
    if (/\b(?:deliver|delivery|launch|deadline|ready|complete|finish|timeline|within|in)\b/i.test(s.text)) {
      for (const t of extractTimeframesInDays(s)) {
        timelineMentions.push({ sentence: s, ...t });
      }
    }
  }
  if (timelineMentions.length >= 2) {
    const first = timelineMentions[0];
    const differing = timelineMentions.find(
      (t) =>
        t.sentence.id !== first.sentence.id &&
        Math.abs(t.days - first.days) / Math.max(t.days, first.days) >= 0.5
    );
    if (differing) {
      const ids = [first.sentence.id, differing.sentence.id];
      const key = `timeline-conflict::${pairKey(ids)}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        contradictions.push({
          id: `CON-${contradictions.length + 1}`,
          title: 'Conflicting delivery timelines stated',
          description: `${first.sentence.id} specifies "${first.raw}", whereas ${differing.sentence.id} specifies "${differing.raw}".`,
          conflictingSentenceIds: ids,
          conflictingSentences: [first.sentence, differing.sentence],
          conflictingRequirementIds: [],
          clarificationQuestion: `Your message mentions both "${first.raw}" and "${differing.raw}". What is the single confirmed target delivery timeline?`,
          source: 'rule_based',
        });
      }
    }
  }

  // 4. Verified AI-reported contradictions (accept valid sentence IDs, >= 1 sentence for intra-sentence conflicts)
  for (const aiCon of rawAiResult.contradictions ?? []) {
    const validIds = Array.from(new Set(aiCon.conflictingSentenceIds)).filter((id) =>
      sentenceMap.has(id)
    );
    if (validIds.length === 0) {
      continue;
    }

    const alreadyCoveredBySentencePair = contradictions.some((existing) =>
      validIds.every((id) => existing.conflictingSentenceIds.includes(id))
    );
    if (alreadyCoveredBySentencePair) {
      continue;
    }

    contradictions.push({
      id: `CON-${contradictions.length + 1}`,
      title: aiCon.title,
      description: aiCon.description,
      conflictingSentenceIds: validIds,
      conflictingSentences: validIds
        .map((id) => sentenceMap.get(id))
        .filter((s): s is SourceSentence => Boolean(s)),
      conflictingRequirementIds: [],
      clarificationQuestion: aiCon.clarificationQuestion,
      source: 'ai_verified',
    });
  }

  // 5. Never silently choose one conflicting requirement:
  // Downgrade any CONFIRMED requirements tied to conflicting sentences into UNCLEAR
  if (contradictions.length > 0) {
    const keptConfirmed: VerifiedRequirement[] = [];
    for (const req of verified.confirmedRequirements) {
      const matchingConflict = contradictions.find((con) => {
        const overlapsSentence = req.supportingSentenceIds.some((sid) =>
          con.conflictingSentenceIds.includes(sid)
        );
        if (!overlapsSentence) return false;
        // Check if rule topic matches OR if AI-verified conflict affects that sentence
        const matchedRule = CONTRADICTION_RULES.find((r) => r.title === con.title);
        if (matchedRule) {
          return matchedRule.relatedTopicPattern.test(req.text);
        }
        return (
          req.category === 'budget' ||
          req.category === 'deadline' ||
          con.source === 'ai_verified'
        );
      });

      if (matchingConflict) {
        const downgraded: VerifiedRequirement = {
          ...req,
          classification: 'UNCLEAR',
          verificationStatus: 'needs_review',
          reason: `Downgraded due to contradiction (${matchingConflict.id}: ${matchingConflict.title}). Both conflicting statements require client resolution rather than selecting one silently.`,
        };
        verified.unclearRequirements.push(downgraded);
      } else {
        keptConfirmed.push(req);
      }
    }

    verified.confirmedRequirements = keptConfirmed;
    reindexRequirementLists(verified);

    // Link updated sequential UNC-* IDs back onto each contradiction item
    for (const con of contradictions) {
      con.conflictingRequirementIds = verified.unclearRequirements
        .filter((u) =>
          u.supportingSentenceIds.some((sid) => con.conflictingSentenceIds.includes(sid))
        )
        .map((u) => u.id);
    }
  }

  return contradictions;
}
