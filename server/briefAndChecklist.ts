import type {
  ChecklistItem,
  ClarificationQuestion,
  MissingRequirementItem,
  ProjectBrief,
  ScopeRiskAssessment,
  VagueTermMatch,
  VerifiedRequirement,
} from '../shared/types.ts';

const TBC = 'To be confirmed';

export function buildProjectBrief(
  projectTitle: string,
  confirmed: VerifiedRequirement[],
  unclear: VerifiedRequirement[],
  unverified: VerifiedRequirement[],
  missing: MissingRequirementItem[],
  questions: ClarificationQuestion[],
  verifiedObjectiveSummary?: string
): ProjectBrief {
  const objectiveItems = confirmed.filter((r) => r.category === 'objective');
  const deliverableItems = confirmed.filter((r) => r.category === 'deliverable');
  const functionalAndNonFunctional = confirmed.filter(
    (r) => r.category === 'functional' || r.category === 'non_functional'
  );
  const constraintItems = confirmed.filter(
    (r) => r.category === 'constraint' || r.category === 'dependency'
  );
  const budgetItems = confirmed.filter((r) => r.category === 'budget');
  const deadlineItems = confirmed.filter((r) => r.category === 'deadline');
  const clientRespItems = confirmed.filter((r) => r.category === 'client_responsibility');
  const devRespItems = confirmed.filter((r) => r.category === 'developer_responsibility');
  const acceptanceItems = confirmed.filter((r) => r.category === 'acceptance_criterion');

  const objective =
    verifiedObjectiveSummary && verifiedObjectiveSummary.trim().length > 0
      ? verifiedObjectiveSummary.trim()
      : objectiveItems.length > 0
        ? objectiveItems.map((o) => o.text).join(' ')
        : deliverableItems.length > 0
          ? `Deliver ${deliverableItems.map((d) => d.text).join('; ')} based on confirmed client requirements.`
          : TBC;

  const confirmedList = confirmed.map(
    (r) => `${r.text} [${r.supportingSentenceIds.join(', ')}]`
  );

  const overviewParts: string[] = [];
  if (confirmed.length > 0) {
    overviewParts.push(
      `This brief captures ${confirmed.length} verified requirement${confirmed.length === 1 ? '' : 's'} supported directly by the client's original message.`
    );
  } else {
    overviewParts.push(
      'No requirements could be confirmed directly from the client message without further clarification.'
    );
  }
  if (unclear.length > 0 || missing.length > 0) {
    overviewParts.push(
      `${unclear.length} unclear item${unclear.length === 1 ? '' : 's'} and ${missing.length} missing detail${missing.length === 1 ? '' : 's'} require client confirmation before implementation begins.`
    );
  }

  const allUnclearForBrief = [
    ...unclear.map((u) => `${u.text} (${u.supportingSentenceIds.join(', ') || 'Needs review'})`),
    ...unverified.map((u) => `${u.text} (Unverified suggestion — requires client confirmation)`),
  ];

  const pendingDecisions = questions
    .filter((q) => q.priority === 'HIGH' || q.priority === 'MEDIUM')
    .map((q) => q.question);

  return {
    title: projectTitle.trim() || 'Untitled Project Brief',
    overview: overviewParts.join(' '),
    objective,
    confirmedRequirements:
      confirmedList.length > 0
        ? confirmedList
        : functionalAndNonFunctional.map((r) => r.text).length > 0
          ? functionalAndNonFunctional.map((r) => r.text)
          : [TBC],
    deliverables:
      deliverableItems.length > 0 ? deliverableItems.map((d) => d.text) : [TBC],
    constraints:
      constraintItems.length > 0 ? constraintItems.map((c) => c.text) : [TBC],
    budget:
      budgetItems.length > 0 ? budgetItems.map((b) => b.text).join('; ') : TBC,
    deadline:
      deadlineItems.length > 0 ? deadlineItems.map((d) => d.text).join('; ') : TBC,
    clientResponsibilities:
      clientRespItems.length > 0 ? clientRespItems.map((c) => c.text) : [TBC],
    developerResponsibilities:
      devRespItems.length > 0 ? devRespItems.map((d) => d.text) : [TBC],
    acceptanceCriteria:
      acceptanceItems.length > 0 ? acceptanceItems.map((a) => a.text) : [TBC],
    unclearRequirements:
      allUnclearForBrief.length > 0 ? allUnclearForBrief : ['None identified'],
    missingInformation:
      missing.length > 0
        ? missing.map((m) => `${m.topic}: ${m.description}`)
        : ['None identified'],
    pendingClientDecisions:
      pendingDecisions.length > 0 ? pendingDecisions : [TBC],
  };
}

export function buildProjectChecklist(
  confirmed: VerifiedRequirement[],
  unclear: VerifiedRequirement[],
  unverified: VerifiedRequirement[],
  missing: MissingRequirementItem[],
  questions: ClarificationQuestion[]
): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let idx = 1;

  for (const req of confirmed) {
    items.push({
      id: `CHK-${idx++}`,
      text: `Confirm implementation plan for: ${req.text}`,
      completed: false,
      group: 'confirmed',
      relatedSentenceIds: req.supportingSentenceIds,
    });
  }

  for (const req of unclear) {
    items.push({
      id: `CHK-${idx++}`,
      text: `Clarify ambiguous requirement: ${req.text}`,
      completed: false,
      group: 'clarification',
      relatedSentenceIds: req.supportingSentenceIds,
    });
  }

  for (const req of unverified) {
    items.push({
      id: `CHK-${idx++}`,
      text: `Verify unconfirmed suggestion with client: ${req.text}`,
      completed: false,
      group: 'clarification',
      relatedSentenceIds: req.supportingSentenceIds,
    });
  }

  const seenDecision = new Set<string>();
  for (const q of questions.filter((item) => item.priority === 'HIGH')) {
    const key = q.question.toLowerCase();
    if (!seenDecision.has(key)) {
      seenDecision.add(key);
      items.push({
        id: `CHK-${idx++}`,
        text: q.question,
        completed: false,
        group: 'decision',
        relatedSentenceIds: q.supportingSentenceIds,
      });
    }
  }

  for (const m of missing) {
    if (m.impact === 'HIGH' && items.filter((i) => i.group === 'decision').length < 8) {
      const text = `Obtain missing ${m.topic.toLowerCase()} details from client`;
      if (!seenDecision.has(text.toLowerCase())) {
        seenDecision.add(text.toLowerCase());
        items.push({
          id: `CHK-${idx++}`,
          text,
          completed: false,
          group: 'decision',
          relatedSentenceIds: [],
        });
      }
    }
  }

  return items;
}

export function calculateScopeRisk(
  confirmed: VerifiedRequirement[],
  unclear: VerifiedRequirement[],
  missing: MissingRequirementItem[],
  vagueTerms: VagueTermMatch[],
  questions: ClarificationQuestion[],
  contradictionsCount = 0
): ScopeRiskAssessment {
  const factors: string[] = [];
  let score = 0;

  const highMissing = missing.filter((m) => m.impact === 'HIGH');
  const highQuestions = questions.filter((q) => q.priority === 'HIGH');
  const hasConfirmedDeadline = confirmed.some((r) => r.category === 'deadline');
  const hasConfirmedBudget = confirmed.some((r) => r.category === 'budget');

  if (contradictionsCount > 0) {
    score += contradictionsCount * 3;
    factors.push(
      `${contradictionsCount} conflicting requirement${contradictionsCount === 1 ? '' : 's'} detected in the client message.`
    );
  }

  if (highMissing.length > 0) {
    score += highMissing.length * 2;
    factors.push(
      `${highMissing.length} high-impact missing requirement${highMissing.length === 1 ? '' : 's'} (e.g., ${highMissing
        .slice(0, 2)
        .map((m) => m.topic)
        .join(', ')}).`
    );
  }

  if (highQuestions.length > 0) {
    score += highQuestions.length * 2;
    factors.push(
      `${highQuestions.length} high-priority clarification question${highQuestions.length === 1 ? '' : 's'} affecting scope, cost, or timeline.`
    );
  }

  if (unclear.length > 0 || vagueTerms.length > 0) {
    score += Math.min(4, unclear.length + Math.ceil(vagueTerms.length / 2));
    factors.push(
      `${unclear.length} unclear requirement${unclear.length === 1 ? '' : 's'} and ${vagueTerms.length} vague expression${vagueTerms.length === 1 ? '' : 's'} lacking measurable acceptance criteria.`
    );
  }

  if (!hasConfirmedDeadline) {
    score += 2;
    factors.push('No confirmed delivery date or milestone schedule is stated.');
  }

  if (!hasConfirmedBudget) {
    score += 1;
    factors.push('No confirmed budget range is stated.');
  }

  let level: 'Low' | 'Medium' | 'High' = 'Low';
  if (score >= 9) {
    level = 'High';
  } else if (score >= 4) {
    level = 'Medium';
  }

  const summary =
    level === 'High'
      ? 'Significant scope ambiguity, contradictions, or missing delivery/cost constraints make estimation unreliable until key questions are answered.'
      : level === 'Medium'
        ? 'Core intent is visible, but several unquantified terms or missing constraints should be clarified before committing to a fixed timeline.'
        : 'Most key requirements are clearly supported by evidence with minimal unresolved ambiguity.';

  return {
    level,
    score,
    factors,
    summary,
    disclaimer:
      'Preliminary planning indicator derived from deterministic rule-based counts of missing details, vague expressions, contradictions, and open high-priority questions — not a scientifically validated prediction of project outcome.',
  };
}
