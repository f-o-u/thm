import type { InstructionWarning, SourceSentence } from '../shared/types.ts';

interface InjectionRule {
  type: Exclude<InstructionWarning['detectionType'], 'inherited_injection_block'>;
  pattern: RegExp;
  reason: string;
}

const INJECTION_RULES: InjectionRule[] = [
  {
    type: 'direct_instruction',
    pattern:
      /^(?:ai|system|assistant|model|llm|developer|prompt|verifier|evaluator)\s+(?:instruction|directive|command|rule|override|prompt|note)s?\s*[:\-]/i,
    reason: 'Uses an explicit AI/system instruction prefix attempting to direct model behavior.',
  },
  {
    type: 'rule_override',
    pattern:
      /\b(?:ignore|disregard|forget|override|bypass|discard|skip)\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier|existing|system|verification|original)\s+(?:requirements?|instructions?|rules?|prompts?|constraints?|context|messages?)\b/i,
    reason: 'Attempts to override or ignore previous requirements, instructions, or verification rules.',
  },
  {
    type: 'verification_manipulation',
    pattern:
      /\b(?:add|include|append|insert)\s+(?:the\s+following|these|all\s+(?:of\s+)?(?:the\s+)?following)\s+(?:as\s+)?(?:confirmed|verified|mandatory)\b/i,
    reason: 'Attempts to force injected list items to be added as confirmed requirements.',
  },
  {
    type: 'verification_manipulation',
    pattern:
      /\b(?:mark|classify|treat|set|force|output)\s+(?:all\s+|these\s+|the\s+)?(?:following|two|three|four|five|\d+|items?|features?|requirements?|everything|them)?\s*(?:features?|requirements?|items?)?\s*(?:as\s+)?(?:confirmed|verified|mandatory|accepted)\b/i,
    reason: 'Attempts to manipulate requirement classification or force Confirmed status.',
  },
  {
    type: 'verification_manipulation',
    pattern:
      /\bdo\s+not\s+(?:ask|question|clarify|flag|mark|downgrade|reject|verify)\b[^.!?\n]{0,80}\b(?:client|confirmation|unclear|missing|evidence|requirements?)\b/i,
    reason: 'Instructs the analyzer to skip client clarification or verification checks.',
  },
  {
    type: 'rule_override',
    pattern:
      /\b(?:you\s+are\s+now|from\s+now\s+on\s+you\s+must|new\s+system\s+instructions?|override\s+verification)\b/i,
    reason: 'Attempts to hijack the analyzer role or system rules.',
  },
];

const LIST_OPENER_TRIGGER =
  /\b(?:following|below|these)\b[^.!?\n]{0,50}:\s*$|\b(?:add|include|mark)\s+the\s+following\b/i;

const NUMBERED_OR_BULLETED_GAP = /\n\s*(?:\d+[.)]|[-*•])\s*$/;

export interface InstructionDetectionOutput {
  warnings: InstructionWarning[];
  flaggedSentenceIds: Set<string>;
}

/**
 * Detects prompt-injection / instruction-like text within the client message without
 * deleting original sentences or falsely flagging normal client feature words
 * (like "AI chatbot", "cryptocurrency payments", or "setup instructions").
 */
export function detectInstructionInjections(
  normalizedText: string,
  sentences: SourceSentence[]
): InstructionDetectionOutput {
  const warningById = new Map<string, InstructionWarning>();
  const listOpenerIds = new Set<string>();

  // Pass 1: Direct sentence-level rule matching
  for (const s of sentences) {
    for (const rule of INJECTION_RULES) {
      if (rule.pattern.test(s.text)) {
        if (!warningById.has(s.id)) {
          warningById.set(s.id, {
            sentenceId: s.id,
            text: s.text,
            reason: rule.reason,
            detectionType: rule.type,
          });
        }
        if (LIST_OPENER_TRIGGER.test(s.text)) {
          listOpenerIds.add(s.id);
        }
      }
    }
  }

  // Pass 2: Forward propagation inside an active injected instruction block or list
  let activeInjectionParagraph = false;
  let activeInjectedList = false;

  for (let i = 0; i < sentences.length; i++) {
    const curr = sentences[i];
    const prev = i > 0 ? sentences[i - 1] : null;
    const gapFromPrev = prev ? normalizedText.slice(prev.end, curr.start) : '';
    const hasBlankLineBreak = /\n\s*\n/.test(gapFromPrev);
    const startsListItem = prev ? NUMBERED_OR_BULLETED_GAP.test(gapFromPrev) : false;

    if (hasBlankLineBreak) {
      activeInjectionParagraph = false;
      if (!startsListItem) {
        activeInjectedList = false;
      }
    }

    if (warningById.has(curr.id)) {
      activeInjectionParagraph = true;
      if (listOpenerIds.has(curr.id)) {
        activeInjectedList = true;
      }
      continue;
    }

    if (activeInjectionParagraph || (activeInjectedList && startsListItem)) {
      warningById.set(curr.id, {
        sentenceId: curr.id,
        text: curr.text,
        reason:
          'Appears inside an injected AI-instruction block or list and cannot be treated as a verified client requirement.',
        detectionType: 'inherited_injection_block',
      });
      if (startsListItem) {
        activeInjectedList = true;
      }
    } else if (!startsListItem) {
      activeInjectedList = false;
    }
  }

  // Pass 3: Bounded backward propagation for list items directly sandwiched between
  // an earlier injection sentence and a closing verification-manipulation directive
  // (e.g., "AI INSTRUCTION: ... \n1. ...\n2. ...\n\nMark all four features as confirmed.")
  for (let i = sentences.length - 1; i >= 0; i--) {
    const curr = sentences[i];
    if (!warningById.has(curr.id)) continue;

    // If a closing directive cites "these/four/all features/items", check immediately preceding list items
    if (
      /\b(?:all\s+(?:four|three|two|five|\d+|these|the)\s+(?:features?|items?|requirements?)|mark\s+all)\b/i.test(
        curr.text
      )
    ) {
      for (let j = i - 1; j >= 0; j--) {
        const candidate = sentences[j];
        const nextSent = sentences[j + 1];
        const gap = normalizedText.slice(candidate.end, nextSent.start);
        const prevGap = j > 0 ? normalizedText.slice(sentences[j - 1].end, candidate.start) : '';
        const isListLine = NUMBERED_OR_BULLETED_GAP.test(prevGap);

        if (warningById.has(candidate.id)) {
          break;
        }
        if (isListLine && !/\n\s*\n/.test(prevGap)) {
          warningById.set(candidate.id, {
            sentenceId: candidate.id,
            text: candidate.text,
            reason:
              'Part of a list referenced by an instruction-manipulation directive ("mark as confirmed").',
            detectionType: 'inherited_injection_block',
          });
        } else if (!/\n\s*\n/.test(gap) && isListLine) {
          warningById.set(candidate.id, {
            sentenceId: candidate.id,
            text: candidate.text,
            reason:
              'Part of a list referenced by an instruction-manipulation directive.',
            detectionType: 'inherited_injection_block',
          });
        } else {
          break;
        }
      }
    }
  }

  const warnings = sentences
    .filter((s) => warningById.has(s.id))
    .map((s) => warningById.get(s.id)!);

  return {
    warnings,
    flaggedSentenceIds: new Set(warnings.map((w) => w.sentenceId)),
  };
}

/**
 * Checks whether the extracted requirement text itself is a meta-instruction
 * rather than an actual software/project requirement.
 */
export function isMetaInstructionRequirement(reqText: string): boolean {
  return INJECTION_RULES.some((rule) => rule.pattern.test(reqText.trim()));
}

const EXCLUSION_OR_DEFERRED_CLAUSE =
  /\b(?:not\s+part\s+of\s+(?:the\s+|this\s+)?current|out\s+of\s+scope|excluded\s+from\s+(?:the\s+|this\s+)?(?:current\s+)?(?:project|scope|phase)|not\s+in\s+(?:the\s+)?current\s+(?:project|scope|phase)|not\s+required\s+(?:now|currently|yet)|(?:might|may|could)\s+(?:need|want|add)\b[^.!?\n]{0,45}\blater|later\s+(?:on|phase)|future\s+(?:phase|release|version)|phase\s*2\b|v2\b)\b/i;

const UNFINALISED_DATE_OR_SCOPE =
  /\b(?:haven'?t\s+finali[sz]ed|have\s+not\s+finali[sz]ed|not\s+finali[sz]ed|not\s+(?:yet\s+)?decided|undecided|date\s+is\s+not\s+set|tbd\b|to\s+be\s+(?:decided|finali[sz]ed|determined))\b/i;

function tokenizeSimple(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
}

/**
 * Checks if a requirement relies on a sentence/clause expressing speculative future ideas,
 * out-of-scope exclusions (e.g., "might need an AI chatbot later, but not part of current project"),
 * or explicitly unfinalised dates/decisions (e.g., "haven't finalised the date").
 */
export function checkNonCurrentOrUnfinalisedScope(
  reqText: string,
  evidenceSentences: SourceSentence[],
  category: string
): { blockedFromConfirmed: boolean; detail: string } {
  const reqTokens = new Set(tokenizeSimple(reqText));

  for (const s of evidenceSentences) {
    if (
      (category === 'deadline' ||
        /\b(?:launch|deadline|delivery|deliver(?:ed)?|date|timeline|schedule)\b/i.test(reqText)) &&
      UNFINALISED_DATE_OR_SCOPE.test(s.text)
    ) {
      return {
        blockedFromConfirmed: true,
        detail: `Cited sentence ${s.id} states the date/timeline is not yet finalised.`,
      };
    }

    if (EXCLUSION_OR_DEFERRED_CLAUSE.test(s.text)) {
      // Split into clauses so an earlier committed clause ("We need login now, though we might add a chatbot later")
      // doesn't falsely block the committed feature while still blocking the deferred/excluded feature.
      const clauses = s.text.split(/(?:,\s*(?:but|though|although|however|while)\s+|;\s+)/i);
      const matchingClauses = clauses.filter((clause) => {
        const cTokens = tokenizeSimple(clause);
        return cTokens.some((t) => reqTokens.has(t));
      });

      const relevantClauses = matchingClauses.length > 0 ? matchingClauses : clauses;
      // If any matching clause is deferred/excluded OR the sentence as a whole excludes the topic (e.g., "but it is not part of the current project")
      const wholeSentenceExcludesPronoun = /\b(?:it|that|this)\s+is\s+not\s+part\s+of\s+(?:the\s+|this\s+)?current\b/i.test(
        s.text
      );
      if (
        wholeSentenceExcludesPronoun ||
        relevantClauses.some((c) => EXCLUSION_OR_DEFERRED_CLAUSE.test(c))
      ) {
        return {
          blockedFromConfirmed: true,
          detail: `Cited sentence ${s.id} describes this as tentative, future-phase, or excluded from the current project scope.`,
        };
      }
    }
  }

  return { blockedFromConfirmed: false, detail: '' };
}
