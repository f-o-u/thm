import { AlertCircle, ArrowUpRight, FileText, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { DemoSample } from '../../shared/types';

interface AnalysisWorkspaceProps {
  projectName: string;
  clientRequest: string;
  samples: DemoSample[];
  samplesLoading: boolean;
  isAnalyzing: boolean;
  errorMessage: string | null;
  hasResults: boolean;
  onProjectNameChange: (value: string) => void;
  onClientRequestChange: (value: string) => void;
  onSelectSample: (sample: DemoSample, autoAnalyze: boolean) => void;
  onSubmitAnalysis: () => void;
  onReset: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const MIN_CHARS = 20;
const MAX_CHARS = 15000;

export function AnalysisWorkspace({
  projectName,
  clientRequest,
  samples,
  samplesLoading,
  isAnalyzing,
  errorMessage,
  hasResults,
  onProjectNameChange,
  onClientRequestChange,
  onSelectSample,
  onSubmitAnalysis,
  onReset,
  textareaRef,
}: AnalysisWorkspaceProps) {
  const trimmedLength = clientRequest.trim().length;
  const isTooShort = trimmedLength > 0 && trimmedLength < MIN_CHARS;
  const isTooLong = trimmedLength > MAX_CHARS;
  const canSubmit = trimmedLength >= MIN_CHARS && !isTooLong && !isAnalyzing;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSubmit) {
      onSubmitAnalysis();
    }
  };

  return (
    <section id="workspace" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
      {/* Main Input Workspace (Prominent Product Core) */}
      <form
        onSubmit={handleFormSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
              Analysis workspace
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Paste a client email, message, or discovery note to generate an evidence-verified brief.
            </p>
          </div>
          {(clientRequest.length > 0 || projectName.length > 0 || hasResults) && (
            <button
              type="button"
              onClick={onReset}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-950 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset workspace</span>
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="project-name-input"
              className="block text-sm font-semibold text-slate-900"
            >
              Project name <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="project-name-input"
              type="text"
              maxLength={120}
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              disabled={isAnalyzing}
              placeholder="e.g., Handmade Ceramics E-Commerce Store"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 transition-colors duration-150 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:bg-slate-50"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="client-request-textarea"
                className="block text-sm font-semibold text-slate-900"
              >
                Client request message
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isTooLong
                    ? 'font-semibold text-rose-600'
                    : isTooShort
                      ? 'font-medium text-amber-700'
                      : 'text-slate-500'
                }`}
              >
                {trimmedLength.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
              </span>
            </div>
            <textarea
              ref={textareaRef}
              id="client-request-textarea"
              rows={7}
              value={clientRequest}
              onChange={(e) => onClientRequestChange(e.target.value)}
              disabled={isAnalyzing}
              placeholder="Paste the client's message here, e.g. 'I need a modern e-commerce website. It should be easy to use, secure and delivered quickly. Include online payments. I will provide the product images.'"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-950 placeholder:text-slate-400 transition-colors duration-150 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:bg-slate-50"
            />
            {isTooShort && (
              <p className="mt-1.5 text-xs font-medium text-amber-700">
                Enter at least {MIN_CHARS} characters ({MIN_CHARS - trimmedLength} more needed).
              </p>
            )}
            {isTooLong && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                Client request exceeds the {MAX_CHARS.toLocaleString()} character limit.
              </p>
            )}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">Analysis could not be completed</p>
              <p className="mt-0.5 text-rose-800">{errorMessage}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            Minimum {MIN_CHARS} characters · Verified server-side against source sentences.
          </p>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Verifying &amp; Analysing...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Analyse Request</span>
              </>
            )}
          </button>
        </div>

        {isAnalyzing && (
          <div
            aria-live="polite"
            className="mt-4 flex items-center gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-950"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" aria-hidden="true" />
            <span>
              Indexing source sentences, extracting requirements via Gemini, and verifying evidence
              on the server...
            </span>
          </div>
        )}
      </form>

      {/* 5 Demo Samples Section */}
      <div id="demo-samples" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950">
              Demo client requests
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Test five realistic project scenarios through the live Gemini analysis pipeline.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            5 live scenarios
          </span>
        </div>

        {samplesLoading ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {samples.map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors duration-150 hover:border-slate-300"
              >
                <div>
                  <p className="text-xs font-semibold text-indigo-600">{sample.projectType}</p>
                  <h3 className="mt-1 font-display text-sm font-bold text-slate-950">
                    {sample.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {sample.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => onSelectSample(sample, true)}
                    className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 border border-indigo-200 transition-colors duration-150 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Load &amp; analyse</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => onSelectSample(sample, false)}
                    className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>Load text</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
