import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ChecklistItem } from '../../shared/types';

interface ChecklistManagerProps {
  items: ChecklistItem[];
  onChange: (updated: ChecklistItem[]) => void;
  onHighlightSentences: (sentenceIds: string[]) => void;
}

const GROUPS: Array<{
  key: ChecklistItem['group'];
  title: string;
  description: string;
}> = [
  {
    key: 'confirmed',
    title: 'Confirmed tasks',
    description: 'Preparation steps backed by verified client requirements.',
  },
  {
    key: 'clarification',
    title: 'Tasks requiring clarification',
    description: 'Ambiguous requirements or unverified suggestions to confirm with the client.',
  },
  {
    key: 'decision',
    title: 'Pending client decisions',
    description: 'High-impact scope, budget, or timeline decisions needed before kickoff.',
  },
];

export function ChecklistManager({
  items,
  onChange,
  onHighlightSentences,
}: ChecklistManagerProps) {
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskGroup, setNewTaskGroup] = useState<ChecklistItem['group']>('confirmed');

  const completedCount = items.filter((item) => item.completed).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const toggleItem = (id: string) => {
    onChange(
      items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const updateItemText = (id: string, text: string) => {
    onChange(items.map((item) => (item.id === id ? { ...item, text } : item)));
  };

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const nextItem: ChecklistItem = {
      id: `CHK-CUSTOM-${Date.now()}`,
      text: trimmed,
      completed: false,
      group: newTaskGroup,
      relatedSentenceIds: [],
    };
    onChange([...items, nextItem]);
    setNewTaskText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-950">
            Project Preparation Checklist
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Track readiness across confirmed tasks, clarifications, and pending decisions.
          </p>
        </div>
        <div className="font-mono text-xs font-semibold tabular-nums text-slate-800">
          {completedCount} / {items.length} completed ({progressPercent}%)
        </div>
      </div>

      {/* Add new checklist item */}
      <form
        onSubmit={handleAddItem}
        className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
      >
        <select
          aria-label="Checklist group"
          value={newTaskGroup}
          onChange={(e) => setNewTaskGroup(e.target.value as ChecklistItem['group'])}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
        >
          <option value="confirmed">Confirmed task</option>
          <option value="clarification">Requires clarification</option>
          <option value="decision">Pending decision</option>
        </select>
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Add a custom preparation task..."
          aria-label="New checklist task"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newTaskText.trim()}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add task</span>
        </button>
      </form>

      {/* Grouped checklist sections */}
      <div className="space-y-6">
        {GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group.key);
          return (
            <div key={group.key} className="border-t border-slate-100 pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-slate-950">{group.title}</h4>
                  <p className="text-xs text-slate-500">{group.description}</p>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {groupItems.filter((i) => i.completed).length}/{groupItems.length}
                </span>
              </div>

              {groupItems.length === 0 ? (
                <p className="mt-3 text-xs italic text-slate-500">
                  No tasks in this category. Add one above if needed.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {groupItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 transition-colors duration-150 hover:bg-slate-50/70"
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        aria-label={item.completed ? 'Mark task incomplete' : 'Mark task complete'}
                        className="shrink-0 rounded text-indigo-600 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-600"
                      >
                        {item.completed ? (
                          <CheckSquare className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-400" aria-hidden="true" />
                        )}
                      </button>

                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) => updateItemText(item.id, e.target.value)}
                        aria-label="Edit checklist task"
                        className={`flex-1 bg-transparent text-sm focus:outline-none ${
                          item.completed ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      />

                      {item.relatedSentenceIds.length > 0 && (
                        <div className="hidden sm:flex items-center gap-1 shrink-0">
                          {item.relatedSentenceIds.map((sid) => (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => onHighlightSentences([sid])}
                              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:bg-indigo-100 hover:text-indigo-800"
                            >
                              {sid}
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="Delete checklist task"
                        className="shrink-0 rounded p-1.5 text-slate-400 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
