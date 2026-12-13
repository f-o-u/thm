import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ProjectBrief } from '../../shared/types';

interface ProjectBriefEditorProps {
  brief: ProjectBrief;
  onChange: (updated: ProjectBrief) => void;
}

type ListFieldKey =
  | 'confirmedRequirements'
  | 'deliverables'
  | 'constraints'
  | 'clientResponsibilities'
  | 'developerResponsibilities'
  | 'acceptanceCriteria'
  | 'unclearRequirements'
  | 'missingInformation'
  | 'pendingClientDecisions';

interface EditableListSectionProps {
  label: string;
  items: string[];
  fieldKey: ListFieldKey;
  placeholder: string;
  onUpdateList: (key: ListFieldKey, items: string[]) => void;
}

function EditableListSection({
  label,
  items,
  fieldKey,
  placeholder,
  onUpdateList,
}: EditableListSectionProps) {
  const [newItem, setNewItem] = useState('');

  const handleItemChange = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onUpdateList(fieldKey, next);
  };

  const handleRemove = (index: number) => {
    const next = items.filter((_, i) => i !== index);
    onUpdateList(fieldKey, next.length > 0 ? next : ['To be confirmed']);
  };

  const handleAdd = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    const cleaned = items.filter((item) => item !== 'To be confirmed' && item !== 'None identified');
    onUpdateList(fieldKey, [...cleaned, trimmed]);
    setNewItem('');
  };

  return (
    <div className="border-t border-slate-100 pt-5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-display text-sm font-bold text-slate-950">{label}</h4>
        <span className="font-mono text-xs tabular-nums text-slate-500">
          {items.length} item{items.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="mt-2.5 space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => handleItemChange(idx, e.target.value)}
              aria-label={`${label} item ${idx + 1}`}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition-colors duration-150 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              aria-label={`Remove item ${idx + 1} from ${label}`}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors duration-150 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 shrink-0"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          aria-label={`Add new item to ${label}`}
          className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-indigo-600 focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}

function formatBriefAsText(brief: ProjectBrief): string {
  const formatList = (items: string[]) => items.map((item) => `- ${item}`).join('\n');

  return [
    `PROJECT BRIEF: ${brief.title}`,
    '',
    '1. PROJECT OVERVIEW',
    brief.overview,
    '',
    '2. PROJECT OBJECTIVE',
    brief.objective,
    '',
    '3. CONFIRMED REQUIREMENTS',
    formatList(brief.confirmedRequirements),
    '',
    '4. DELIVERABLES',
    formatList(brief.deliverables),
    '',
    '5. CONSTRAINTS & DEPENDENCIES',
    formatList(brief.constraints),
    '',
    `6. BUDGET: ${brief.budget}`,
    `7. DEADLINE: ${brief.deadline}`,
    '',
    '8. RESPONSIBILITIES',
    'Client Responsibilities:',
    formatList(brief.clientResponsibilities),
    'Developer Responsibilities:',
    formatList(brief.developerResponsibilities),
    '',
    '9. ACCEPTANCE CRITERIA',
    formatList(brief.acceptanceCriteria),
    '',
    '10. UNCLEAR REQUIREMENTS (NEEDS CLARIFICATION)',
    formatList(brief.unclearRequirements),
    '',
    '11. MISSING INFORMATION',
    formatList(brief.missingInformation),
    '',
    '12. PENDING CLIENT DECISIONS',
    formatList(brief.pendingClientDecisions),
  ].join('\n');
}

export function ProjectBriefEditor({ brief, onChange }: ProjectBriefEditorProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(formatBriefAsText(brief));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const updateList = (key: ListFieldKey, items: string[]) => {
    onChange({ ...brief, [key]: items });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-950">
            Editable Project Brief
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Generated strictly from verified facts. Missing fields stay marked “To be confirmed”.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-indigo-700"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              <span>Brief copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy project brief</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="brief-title" className="block text-sm font-semibold text-slate-950">
            Project title
          </label>
          <input
            id="brief-title"
            type="text"
            value={brief.title}
            onChange={(e) => onChange({ ...brief, title: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-950 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="brief-overview" className="block text-sm font-semibold text-slate-950">
            Project overview
          </label>
          <textarea
            id="brief-overview"
            rows={2}
            value={brief.overview}
            onChange={(e) => onChange({ ...brief, overview: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="brief-objective" className="block text-sm font-semibold text-slate-950">
            Project objective
          </label>
          <textarea
            id="brief-objective"
            rows={2}
            value={brief.objective}
            onChange={(e) => onChange({ ...brief, objective: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div>
          <label htmlFor="brief-budget" className="block text-sm font-semibold text-slate-950">
            Budget
          </label>
          <input
            id="brief-budget"
            type="text"
            value={brief.budget}
            onChange={(e) => onChange({ ...brief, budget: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>

        <div>
          <label htmlFor="brief-deadline" className="block text-sm font-semibold text-slate-950">
            Deadline / delivery schedule
          </label>
          <input
            id="brief-deadline"
            type="text"
            value={brief.deadline}
            onChange={(e) => onChange({ ...brief, deadline: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
          />
        </div>
      </div>

      <EditableListSection
        label="Confirmed requirements"
        items={brief.confirmedRequirements}
        fieldKey="confirmedRequirements"
        placeholder="Add a confirmed requirement..."
        onUpdateList={updateList}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditableListSection
          label="Deliverables"
          items={brief.deliverables}
          fieldKey="deliverables"
          placeholder="Add a deliverable..."
          onUpdateList={updateList}
        />

        <EditableListSection
          label="Constraints & dependencies"
          items={brief.constraints}
          fieldKey="constraints"
          placeholder="Add a technical or business constraint..."
          onUpdateList={updateList}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditableListSection
          label="Client responsibilities"
          items={brief.clientResponsibilities}
          fieldKey="clientResponsibilities"
          placeholder="Add a client responsibility..."
          onUpdateList={updateList}
        />

        <EditableListSection
          label="Developer responsibilities"
          items={brief.developerResponsibilities}
          fieldKey="developerResponsibilities"
          placeholder="Add a developer responsibility..."
          onUpdateList={updateList}
        />
      </div>

      <EditableListSection
        label="Acceptance criteria"
        items={brief.acceptanceCriteria}
        fieldKey="acceptanceCriteria"
        placeholder="Add measurable acceptance criteria..."
        onUpdateList={updateList}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditableListSection
          label="Unclear requirements"
          items={brief.unclearRequirements}
          fieldKey="unclearRequirements"
          placeholder="Add an unclear item..."
          onUpdateList={updateList}
        />

        <EditableListSection
          label="Missing information"
          items={brief.missingInformation}
          fieldKey="missingInformation"
          placeholder="Add missing information..."
          onUpdateList={updateList}
        />
      </div>

      <EditableListSection
        label="Pending client decisions"
        items={brief.pendingClientDecisions}
        fieldKey="pendingClientDecisions"
        placeholder="Add a pending client decision..."
        onUpdateList={updateList}
      />
    </div>
  );
}
