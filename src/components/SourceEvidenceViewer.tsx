import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SourceSentence } from '../../shared/types';

interface SourceEvidenceViewerProps {
  sentences: SourceSentence[];
  ignoredNonClientLines: string[];
  highlightedSentenceIds: string[];
  onSelectSentence: (sentenceId: string | null) => void;
}

export function SourceEvidenceViewer({
  sentences,
  ignoredNonClientLines,
  highlightedSentenceIds,
  onSelectSentence,
}: SourceEvidenceViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const highlightedSet = new Set(highlightedSentenceIds);

  useEffect(() => {
    if (highlightedSentenceIds.length === 0 || !containerRef.current) {
      return;
    }
    const firstId = highlightedSentenceIds[0];
    const target = containerRef.current.querySelector<HTMLElement>(
      `[data-sentence-id="${firstId}"]`
    );
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [highlightedSentenceIds]);

  return (
    <div
      ref={containerRef}
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="font-display text-base font-bold text-slate-950">
              Indexed client message
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {sentences.length} sentence{sentences.length === 1 ? '' : 's'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Click any sentence below—or any sentence tag in the results—to inspect supporting evidence.
          </p>
        </div>

        {highlightedSentenceIds.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectSentence(null)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear highlight ({highlightedSentenceIds.join(', ')})</span>
          </button>
        )}
      </div>

      {ignoredNonClientLines.length > 0 && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
          Excluded <span className="font-mono font-semibold tabular-nums">{ignoredNonClientLines.length}</span> pasted
          heading, label, instruction, or test description line{ignoredNonClientLines.length === 1 ? '' : 's'} from client evidence.
        </div>
      )}

      <div className="mt-3.5 divide-y divide-slate-100 rounded-lg border border-slate-200/80 overflow-hidden">
        {sentences.map((sentence) => {
          const isActive = highlightedSet.has(sentence.id);
          return (
            <button
              key={sentence.id}
              type="button"
              data-sentence-id={sentence.id}
              onClick={() => onSelectSentence(isActive ? null : sentence.id)}
              className={`flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors duration-150 ${
                isActive
                  ? 'bg-indigo-50/90 text-slate-950'
                  : 'bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span
                className={`mt-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {sentence.id}
              </span>
              <span className="min-w-0 break-words text-sm leading-relaxed">{sentence.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
