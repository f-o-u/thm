import { DatabaseZap, Server, ShieldCheck } from 'lucide-react';

export function PrivacyAndFooter() {
  return (
    <>
      <section id="privacy" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950">
              Privacy &amp; verification safeguards
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Client requests are transmitted server-side to Google Gemini solely to perform your
              requested analysis.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <DatabaseZap className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                <span>No application database storage</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                BriefReady processes requests statelessly without saving client messages to an
                application database or logging request bodies.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Server className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                <span>Server-side AI and validation</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                API keys remain exclusively on the server, and all inputs and model outputs are
                validated against strict Zod schemas.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                <span>Evidence-based confirmation</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Requirements without grounded source sentences are blocked from Confirmed status,
                while omitted details stay “To be confirmed”.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-7 text-xs sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-white">BriefReady</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>Developed by Lumina Forge (Project Lead: Gunja Pavani)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-slate-400">
            <a href="#how-it-works" className="hover:text-white transition-colors duration-150">
              How it works
            </a>
            <a href="#demo-samples" className="hover:text-white transition-colors duration-150">
              Demo samples
            </a>
            <a href="#workspace" className="hover:text-white transition-colors duration-150">
              Workspace
            </a>
            <a href="#privacy" className="hover:text-white transition-colors duration-150">
              Privacy
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
