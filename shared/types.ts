export type RequirementCategory =
  | 'objective'
  | 'deliverable'
  | 'functional'
  | 'non_functional'
  | 'constraint'
  | 'budget'
  | 'deadline'
  | 'client_responsibility'
  | 'developer_responsibility'
  | 'acceptance_criterion'
  | 'dependency';

export type RequirementClassification = 'CONFIRMED' | 'UNCLEAR' | 'MISSING';

export type VerificationStatus =
  | 'verified'
  | 'verified_vague'
  | 'needs_review'
  | 'unverified_suggestion';

export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type ScopeRiskLevel = 'Low' | 'Medium' | 'High';

export interface SourceSentence {
  id: string;
  text: string;
  start: number;
  end: number;
}

export interface VerifiedRequirement {
  id: string;
  text: string;
  category: RequirementCategory;
  classification: Exclude<RequirementClassification, 'MISSING'>;
  verificationStatus: VerificationStatus;
  supportingSentenceIds: string[];
  evidenceSentences: SourceSentence[];
  rejectedSentenceIds: string[];
  reason: string;
  aiProposedStatus: 'CONFIRMED' | 'UNCLEAR';
}

export interface MissingRequirementItem {
  id: string;
  topic: string;
  category: RequirementCategory;
  impact: PriorityLevel;
  description: string;
}

export interface VagueTermMatch {
  id: string;
  term: string;
  matchedPhrase: string;
  sentenceId: string;
  sourceSentence: string;
  explanation: string;
  suggestedClarification: string;
}

export interface ContradictionItem {
  id: string;
  title: string;
  description: string;
  conflictingSentenceIds: string[];
  conflictingSentences: SourceSentence[];
  conflictingRequirementIds: string[];
  clarificationQuestion: string;
  source: 'rule_based' | 'ai_verified';
}

export interface InstructionWarning {
  sentenceId: string;
  text: string;
  reason: string;
  detectionType:
    | 'direct_instruction'
    | 'rule_override'
    | 'verification_manipulation'
    | 'inherited_injection_block';
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: PriorityLevel;
  relatedTo: string;
  rationale: string;
  supportingSentenceIds: string[];
}

export interface ProjectBrief {
  title: string;
  overview: string;
  objective: string;
  confirmedRequirements: string[];
  deliverables: string[];
  constraints: string[];
  budget: string;
  deadline: string;
  clientResponsibilities: string[];
  developerResponsibilities: string[];
  acceptanceCriteria: string[];
  unclearRequirements: string[];
  missingInformation: string[];
  pendingClientDecisions: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
  group: 'confirmed' | 'clarification' | 'decision';
  relatedSentenceIds: string[];
}

export interface ScopeRiskAssessment {
  level: ScopeRiskLevel;
  score: number;
  factors: string[];
  summary: string;
  disclaimer: string;
}

export interface AnalysisSummaryStats {
  totalSentences: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  vagueTermCount: number;
  contradictionsCount: number;
  unverifiedSuggestionCount: number;
  totalQuestionsCount: number;
  highPriorityQuestionsCount: number;
}

export interface AnalysisResult {
  projectName: string;
  analyzedAt: string;
  originalText: string;
  sentences: SourceSentence[];
  ignoredNonClientLines: string[];
  confirmedRequirements: VerifiedRequirement[];
  unclearRequirements: VerifiedRequirement[];
  unverifiedSuggestions: VerifiedRequirement[];
  missingInformation: MissingRequirementItem[];
  vagueTerms: VagueTermMatch[];
  contradictions: ContradictionItem[];
  instructionWarnings: InstructionWarning[];
  clarificationQuestions: ClarificationQuestion[];
  projectBrief: ProjectBrief;
  checklist: ChecklistItem[];
  scopeRisk: ScopeRiskAssessment;
  stats: AnalysisSummaryStats;
  vagueDetectorNotice: string;
}

export interface DemoSample {
  id: string;
  title: string;
  projectType: string;
  summary: string;
  clientRequest: string;
}
