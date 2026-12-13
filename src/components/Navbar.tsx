import { FileCheck2 } from 'lucide-react';

interface NavbarProps {
  onStartAnalysis: () => void;
}

export function Navbar({ onStartAnalysis }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 rounded font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-white">
            <FileCheck2 className="h-4 w-4 text-indigo-300" aria-hidden="true" />
          </span>
          <span>BriefReady</span>
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#how-it-works"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-950 hover:underline underline-offset-4"
          >
            How it works
          </a>
          <a
            href="#demo-samples"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-950 hover:underline underline-offset-4"
          >
            Demo samples
          </a>
          <a
            href="#workspace"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-950 hover:underline underline-offset-4"
          >
            Workspace
          </a>
          <a
            href="#privacy"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-950 hover:underline underline-offset-4"
          >
            Privacy
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onStartAnalysis}
            className="whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Analyse a Request
          </button>
        </div>
      </div>
    </header>
  );
}
