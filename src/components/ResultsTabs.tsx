import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  HelpCircle,
  Info,
  MessageSquareWarning,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type {
  AnalysisResult,
  ChecklistItem,
  PriorityLevel,
  ProjectBrief,
  VerifiedRequirement,
} from '../../shared/types';
import { ChecklistManager } from './ChecklistManager';
import { ProjectBriefEditor } from './ProjectBriefEditor';
import { SourceEvidenceViewer } from './SourceEvidenceViewer';

export type ResultTabId =
  | 'confirmed'
  | 'unclear'
  | 'missing'
  | 'vague'
  | 'evidence'
  | 'questions'
  | 'brief'
  | 'checklist';

interface ResultsTabsProps {
  result: AnalysisResult;
  editableBrief: ProjectBrief;
  editableChecklist: ChecklistItem[];
  highlightedSentenceIds: string[];
  onHighlightSentences: (sentenceIds: string[]) => void;
  onBriefChange: (updated: ProjectBrief) => void;
  onChecklistChange: (updated: ChecklistItem[]) => void;
  onAnalyzeAnother: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  objective: 'Objective',
  deliverable: 'Deliverable',
  functional: 'Functional',
  non_functional: 'Non-functional',
  constraint: 'Constraint',
  budget: 'Budget',
  deadline: 'Deadline',
  client_responsibility: 'Client responsibility',
  developer_responsibility: 'Developer responsibility',
  acceptance_criterion: 'Acceptance criterion',
  dependency: 'Dependency',
};

function PriorityTag({ priority }: { priority: PriorityLevel }) {
  const styles =
    priority === 'HIGH'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : priority === 'MEDIUM'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${styles}`}
    >
      {priority} PRIORITY
    </span>
  );
}

function RequirementCard({
  req,
  onSelectEvidence,
}: {
  req: VerifiedRequirement;
  onSelectEvidence: (sentenceIds: string[]) => void;
}) {
  const isConfirmed = req.classification === 'CONFIRMED';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold tabular-nums text-slate-700">{req.id}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[req.category] ?? req.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">
              {req.verificationStatus === 'verified'
                ? 'Evidence verified'
                : req.verificationStatus === 'verified_vague'
                  ? 'Grounded but vague'
                  : req.verificationStatus === 'unverified_suggestion'
                    ? 'Unverified AI suggestion'
                    : 'Needs review'}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-950 leading-snug">{req.text}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
            isConfirmed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {isConfirmed ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{req.classification}</span>
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">Reason:</span> {req.reason}
      </p>

      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">
            Supporting evidence ({req.evidenceSentences.length})
          </span>
          {req.evidenceSentences.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectEvidence(req.supportingSentenceIds)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline whitespace-nowrap shrink-0"
            >
              Highlight in message
            </button>
          )}
        </div>
        {req.evidenceSentences.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            No valid supporting sentence found in the original client message.
          </p>
        ) : (
          <div className="space-y-1.5">
            {req.evidenceSentences.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEvidence([ev.id])}
                className="flex w-full items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-left text-xs text-slate-800 transition-colors duration-150 hover:bg-indigo-50/70"
              >
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-800 shrink-0">
                  {ev.id}
                </span>
                <span className="min-w-0 break-words leading-relaxed">“{ev.text}”</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ResultsTabs({
  result,
  editableBrief,
  editableChecklist,
  highlightedSentenceIds,
  onHighlightSentences,
  onBriefChange,
  onChecklistChange,
  onAnalyzeAnother,
}: ResultsTabsProps) {
  const [activeTab, setActiveTab] = useState<ResultTabId>('confirmed');
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const tabs: Array<{ id: ResultTabId; label: string; count?: number }> = [
    { id: 'confirmed', label: 'Confirmed', count: result.confirmedRequirements.length },
    {
      id: 'unclear',
      label: 'Unclear & Unverified',
      count: result.unclearRequirements.length + result.unverifiedSuggestions.length,
    },
    { id: 'missing', label: 'Missing', count: result.missingInformation.length },
    { id: 'vague', label: 'Vague terms', count: result.vagueTerms.length },
    { id: 'evidence', label: 'Evidence', count: result.sentences.length },
    { id: 'questions', label: 'Questions', count: result.clarificationQuestions.length },
    { id: 'brief', label: 'Project brief' },
    { id: 'checklist', label: 'Checklist', count: editableChecklist.length },
  ];

  const handleCopyQuestions = async () => {
    const lines = [`Clarification Questions — ${result.projectName}`, ''];
    for (const level of ['HIGH', 'MEDIUM', 'LOW'] as PriorityLevel[]) {
      const items = result.clarificationQuestions.filter((q) => q.priority === level);
      if (items.length === 0) continue;
      lines.push(`${level} PRIORITY:`);
      items.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.question}`);
      });
      lines.push('');
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 2000);
    } catch {
      setCopiedQuestions(false);
    }
  };

  const riskBadgeStyles =
    result.scopeRisk.level === 'High'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : result.scopeRisk.level === 'Medium'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-emerald-200 bg-emerald-50 text-emerald-800';

  const summaryMetrics = [
    { label: 'Confirmed', value: result.stats.confirmedCount, tone: 'text-emerald-700' },
    { label: 'Unclear', value: result.stats.unclearCount, tone: 'text-amber-700' },
    { label: 'Unverified AI', value: result.stats.unverifiedSuggestionCount, tone: 'text-slate-900' },
    { label: 'Missing items', value: result.stats.missingCount, tone: 'text-rose-700' },
    { label: 'Vague terms', value: result.stats.vagueTermCount, tone: 'text-slate-900' },
    { label: 'Contradictions', value: result.stats.contradictionsCount, tone: 'text-rose-700' },
    { label: 'Questions', value: result.stats.totalQuestionsCount, tone: 'text-indigo-700' },
    { label: 'High-priority Qs', value: result.stats.highPriorityQuestionsCount, tone: 'text-indigo-700' },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Analysis results"
      className="mx-auto max-w-6xl space-y-6 px-4 pb-16 sm:px-6"
    >
      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
        <div>
          <p className="text-xs font-semibold text-indigo-600">
            Evidence-verified analysis complete
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-950">
            {result.projectName}
          </h2>
        </div>
        <button
          type="button"
          onClick={onAnalyzeAnother}
          className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-950"
        >
          Analyse another request
        </button>
      </div>

      {/* Summary Counts Grid + Scope Risk Indicator */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 lg:col-span-7">
          {summaryMetrics.map((metric, idx) => (
            <div
              key={metric.label}
              className={`p-4 ${idx < 4 ? 'border-b border-slate-100' : ''} ${
                idx % 2 === 0 ? 'border-r border-slate-100 sm:border-r' : 'sm:border-r sm:border-slate-100'
              } ${idx === 3 || idx === 7 ? 'sm:border-r-0' : ''}`}
            >
              <p className="text-xs font-medium text-slate-500">{metric.label}</p>
              <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${metric.tone}`}>
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {/* Scope Risk Indicator */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-slate-700" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-slate-950">
                  Scope Risk Indicator
                </h3>
              </div>
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${riskBadgeStyles}`}
              >
                {result.scopeRisk.level} Risk
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
              {result.scopeRisk.summary}
            </p>
            {result.scopeRisk.factors.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">
                {result.scopeRisk.factors.map((factor, idx) => (
                  <li key={idx}>{factor}</li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
            {result.scopeRisk.disclaimer}
          </p>
        </div>
      </div>

      {/* Detected Contradictions Alert */}
      {result.contradictions.length > 0 && (
        <div
          role="region"
          aria-label="Conflicting requirements detected"
          className="rounded-xl border border-rose-200 bg-rose-50/50 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-950">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-rose-600" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold">
                Conflicting requirements detected ({result.contradictions.length})
              </h3>
            </div>
            <span className="text-xs font-medium text-rose-800">
              Requires client resolution
            </span>
          </div>
          <p className="mt-1 text-xs text-rose-900">
            BriefReady never silently selects one conflicting statement. Confirm which side holds
            before quoting.
          </p>

          <div className="mt-3.5 divide-y divide-rose-200/70 overflow-hidden rounded-lg border border-rose-200 bg-white">
            {result.contradictions.map((con) => (
              <div key={con.id} className="p-3.5 text-xs text-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-rose-700">{con.id}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-semibold text-slate-950">{con.title}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {con.conflictingSentenceIds.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onHighlightSentences(con.conflictingSentenceIds)}
                        className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-800 transition-colors hover:bg-rose-200"
                      >
                        {sid}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-600">{con.description}</p>
                <p className="mt-1.5 font-medium text-indigo-950">
                  Clarification question: “{con.clarificationQuestion}”
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Untrusted / Instruction-Like Content Warning */}
      {(result.instructionWarnings?.length ?? 0) > 0 && (
        <div
          role="region"
          aria-label="Potential instruction-like content detected"
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-950">
              <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-amber-700" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold">
                Potential instruction-like content detected ({result.instructionWarnings.length})
              </h3>
            </div>
            <span className="text-xs font-medium text-amber-900">
              Blocked from automatic confirmation
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">
            The client message contains text attempting to direct AI analysis or override verification
            rules. Original sentences remain visible below for audit, but requirements from flagged
            lines cannot be marked Confirmed without manual client verification.
          </p>

          <div className="mt-3.5 divide-y divide-amber-200/70 overflow-hidden rounded-lg border border-amber-200 bg-white">
            {result.instructionWarnings.map((warn) => (
              <div key={warn.sentenceId} className="p-3 text-xs text-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onHighlightSentences([warn.sentenceId])}
                      className="mt-0.5 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-amber-900 transition-colors hover:bg-amber-200 shrink-0"
                    >
                      {warn.sentenceId}
                    </button>
                    <p className="min-w-0 break-words font-medium text-slate-950">“{warn.text}”</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onHighlightSentences([warn.sentenceId])}
                    className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap shrink-0"
                  >
                    Inspect sentence
                  </button>
                </div>
                <p className="mt-1 pl-8 text-[11px] leading-relaxed text-slate-600">
                  {warn.reason}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Persistent Indexed Source Message Viewer */}
      <SourceEvidenceViewer
        sentences={result.sentences}
        ignoredNonClientLines={result.ignoredNonClientLines}
        highlightedSentenceIds={highlightedSentenceIds}
        onSelectSentence={(sid) => onHighlightSentences(sid ? [sid] : [])}
      />

      {/* Segmented Tabs Navigation */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div
          role="tablist"
          aria-label="Analysis result sections"
          className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/80 p-2"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-950'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-indigo-300' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* 1. CONFIRMED REQUIREMENTS */}
          {activeTab === 'confirmed' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Confirmed requirements
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Explicitly stated requirements verified against exact client sentences on the server.
                </p>
              </div>
              {result.confirmedRequirements.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                  No requirements met strict confirmation rules. Review Unclear and Missing tabs to
                  clarify scope with the client.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {result.confirmedRequirements.map((req) => (
                    <RequirementCard
                      key={req.id}
                      req={req}
                      onSelectEvidence={onHighlightSentences}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. UNCLEAR REQUIREMENTS & UNVERIFIED SUGGESTIONS */}
          {activeTab === 'unclear' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Unclear requirements
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Client statements containing subjective or conflicting phrasing that cannot be
                  marked Confirmed yet.
                </p>
                {result.unclearRequirements.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    No vague or ambiguous requirements flagged in this request.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {result.unclearRequirements.map((req) => (
                      <RequirementCard
                        key={req.id}
                        req={req}
                        onSelectEvidence={onHighlightSentences}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="font-display text-base font-bold text-slate-950">
                  Unverified AI suggestions
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  AI-suggested items blocked from Confirmed status because they lacked valid or
                  grounded evidence in the message.
                </p>
                {result.unverifiedSuggestions.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    All extracted items matched valid sentences from the original request.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {result.unverifiedSuggestions.map((req) => (
                      <RequirementCard
                        key={req.id}
                        req={req}
                        onSelectEvidence={onHighlightSentences}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. MISSING INFORMATION */}
          {activeTab === 'missing' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Missing information
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Critical scope, cost, timeline, or technical details omitted from the request.
                </p>
              </div>
              {result.missingInformation.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  No major missing information detected.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {result.missingInformation.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold tabular-nums text-slate-700">
                              {item.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
                          </div>
                          <h4 className="mt-1 text-sm font-semibold text-slate-950">
                            {item.topic}
                          </h4>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-800 whitespace-nowrap shrink-0">
                          <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>MISSING · {item.impact}</span>
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. VAGUE TERMS */}
          {activeTab === 'vague' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Vague terminology detected
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Rule-based audit highlighting subjective phrases and the concrete criteria needed.
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>{result.vagueDetectorNotice}</span>
              </div>

              {result.vagueTerms.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  No common vague expressions matched in the client message.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {result.vagueTerms.map((vt) => (
                    <div
                      key={vt.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <MessageSquareWarning
                            className="h-4 w-4 shrink-0 text-amber-600"
                            aria-hidden="true"
                          />
                          <span className="text-sm font-bold text-slate-950">
                            “{vt.matchedPhrase}”
                          </span>
                          <span className="text-xs text-slate-500">· {vt.term}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onHighlightSentences([vt.sentenceId])}
                          className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0"
                        >
                          Source: {vt.sentenceId}
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Sentence:</span> “
                        {vt.sourceSentence}”
                      </p>
                      <p className="mt-1.5 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Why vague:</span>{' '}
                        {vt.explanation}
                      </p>
                      <p className="mt-1.5 text-xs text-indigo-900">
                        <span className="font-semibold">Ask client:</span> “
                        {vt.suggestedClarification}”
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. EVIDENCE MATRIX */}
          {activeTab === 'evidence' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Sentence-by-sentence evidence audit
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Trace every requirement and vague expression directly back to its source sentence.
                </p>
              </div>
              <div className="space-y-3">
                {result.sentences.map((sentence) => {
                  const linkedConfirmed = result.confirmedRequirements.filter((r) =>
                    r.supportingSentenceIds.includes(sentence.id)
                  );
                  const linkedUnclear = result.unclearRequirements.filter((r) =>
                    r.supportingSentenceIds.includes(sentence.id)
                  );
                  const linkedVague = result.vagueTerms.filter(
                    (v) => v.sentenceId === sentence.id
                  );

                  return (
                    <div
                      key={sentence.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 rounded bg-slate-950 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-white shrink-0">
                            {sentence.id}
                          </span>
                          <p className="text-sm font-medium text-slate-950">“{sentence.text}”</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onHighlightSentences([sentence.id])}
                          className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap shrink-0"
                        >
                          Focus
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3">
                        <div>
                          <p className="font-semibold text-emerald-800">
                            Confirmed ({linkedConfirmed.length})
                          </p>
                          {linkedConfirmed.length === 0 ? (
                            <p className="mt-1 text-slate-400">None</p>
                          ) : (
                            <ul className="mt-1 space-y-1 text-slate-700">
                              {linkedConfirmed.map((r) => (
                                <li key={r.id}>• {r.text}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-amber-800">
                            Unclear ({linkedUnclear.length})
                          </p>
                          {linkedUnclear.length === 0 ? (
                            <p className="mt-1 text-slate-400">None</p>
                          ) : (
                            <ul className="mt-1 space-y-1 text-slate-700">
                              {linkedUnclear.map((r) => (
                                <li key={r.id}>• {r.text}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            Vague phrases ({linkedVague.length})
                          </p>
                          {linkedVague.length === 0 ? (
                            <p className="mt-1 text-slate-400">None</p>
                          ) : (
                            <ul className="mt-1 space-y-1 text-slate-700">
                              {linkedVague.map((v) => (
                                <li key={v.id}>• “{v.matchedPhrase}”</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. PRIORITISED CLARIFICATION QUESTIONS */}
          {activeTab === 'questions' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-950">
                    Prioritised clarification questions
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Deduplicated questions ordered by impact on scope, budget, and delivery timeline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  disabled={result.clarificationQuestions.length === 0}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copiedQuestions ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span>Questions copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy clarification questions</span>
                    </>
                  )}
                </button>
              </div>

              {result.clarificationQuestions.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  No open clarification questions were generated for this request.
                </p>
              ) : (
                (['HIGH', 'MEDIUM', 'LOW'] as PriorityLevel[]).map((level) => {
                  const items = result.clarificationQuestions.filter((q) => q.priority === level);
                  if (items.length === 0) return null;

                  return (
                    <div key={level} className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <PriorityTag priority={level} />
                        <span className="text-xs text-slate-500">
                          {level === 'HIGH'
                            ? 'Affects project scope, budget, or delivery timeline'
                            : level === 'MEDIUM'
                              ? 'Determines technical implementation details'
                              : 'Preferences and optional refinements'}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {items.map((q) => (
                          <div key={q.id} className="p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <span className="mt-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700 shrink-0">
                                  {q.id}
                                </span>
                                <p className="text-sm font-semibold text-slate-950">{q.question}</p>
                              </div>
                              {q.supportingSentenceIds.length > 0 && (
                                <div className="flex items-center gap-1 shrink-0">
                                  {q.supportingSentenceIds.map((sid) => (
                                    <button
                                      key={sid}
                                      type="button"
                                      onClick={() => onHighlightSentences([sid])}
                                      className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                                    >
                                      {sid}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <p className="mt-1.5 text-xs text-slate-600 pl-9">
                              <span className="font-semibold text-slate-800">Context:</span>{' '}
                              {q.relatedTo} · {q.rationale}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 7. PROJECT BRIEF WORKSPACE */}
          {activeTab === 'brief' && (
            <ProjectBriefEditor brief={editableBrief} onChange={onBriefChange} />
          )}

          {/* 8. CHECKLIST */}
          {activeTab === 'checklist' && (
            <ChecklistManager
              items={editableChecklist}
              onChange={onChecklistChange}
              onHighlightSentences={onHighlightSentences}
            />
          )}
        </div>
      </div>
    </motion.section>
  );
}
