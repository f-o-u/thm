import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  HelpCircle,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface LandingHeroProps {
  onStartAnalysis: () => void;
  onJumpToSamples: () => void;
}

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Paste client request',
    description: 'Drop in an email, chat thread, or discovery note.',
    icon: FileSearch,
  },
  {
    number: '02',
    title: 'AI extracts and verifies requirements',
    description: 'Server checks trace every requirement to exact source sentences.',
    icon: ShieldCheck,
  },
  {
    number: '03',
    title: 'Generate brief and clarification questions',
    description: 'Review ambiguities, conflicts, and an editable scope brief.',
    icon: ClipboardCheck,
  },
];

const CORE_FEATURES = [
  {
    title: 'Evidence Verification',
    description:
      'Every confirmed requirement must cite exact source sentences from the client message.',
    icon: CheckCircle2,
  },
  {
    title: 'Vague Language Detection',
    description:
      'Flags subjective terms such as “modern” or “quickly” with measurable follow-up prompts.',
    icon: MessageSquareWarning,
  },
  {
    title: 'Contradiction Detection',
    description:
      'Surfaces conflicting requirements across sentences without silently choosing either side.',
    icon: AlertTriangle,
  },
  {
    title: 'Missing Information Detection',
    description:
      'Captures omitted budgets, deadlines, and technical details and marks them To be confirmed.',
    icon: Sparkles,
  },
];

export function LandingHero({ onStartAnalysis, onJumpToSamples }: LandingHeroProps) {
  return (
    <div id="top">
      {/* Hero Section */}
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column: Value Proposition */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-indigo-300">
                Requirement Verification for Freelancers &amp; Product Teams
              </p>
              <h1 className="mt-3 max-w-2xl text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.1]">
                Turn vague client requests into clear project briefs.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Extract scope, flag subjective phrasing, and surface missing details before quoting.
                BriefReady only marks a requirement Confirmed when the server verifies supporting
                evidence in the original message.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onStartAnalysis}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  <span>Analyse a Request</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onJumpToSamples}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-200 transition-colors duration-150 hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  <span>Explore 5 demo requests</span>
                </button>
              </div>
            </div>

            {/* Right Column: Visual Evidence Verification Preview */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <span className="text-xs font-semibold text-indigo-300">
                    Evidence Verification Preview
                  </span>
                  <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                    Illustrative example
                  </span>
                </div>

                {/* Mini Source Excerpt */}
                <div className="mt-4 space-y-1.5 border-b border-slate-800/80 pb-4 font-mono text-xs text-slate-300">
                  <p className="leading-relaxed">
                    <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">
                      S1
                    </span>
                    “Include online payments.”
                  </p>
                  <p className="leading-relaxed">
                    <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                      S2
                    </span>
                    “Make it modern and delivered quickly.”
                  </p>
                </div>
              </div>

              {/* Verified Classification Output Rows */}
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white">Online payment integration</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Verified in <span className="font-mono text-indigo-300">S1</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>CONFIRMED</span>
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-slate-800/80 pt-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white">Modern look &amp; quick delivery</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Subjective terms in <span className="font-mono text-amber-300">S2</span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>UNCLEAR</span>
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-slate-800/80 pt-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white">Project budget &amp; launch date</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Omitted · Marked To be confirmed
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-300 whitespace-nowrap shrink-0">
                    <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>MISSING</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works + Core Features */}
      <section id="how-it-works" className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14">
          {/* 3 Compact Visual Steps */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                How it works
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Three steps from unstructured client notes to a verified scope brief.
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold tabular-nums text-indigo-600">
                      Step {step.number}
                    </p>
                    <h3 className="mt-0.5 font-display text-sm font-bold text-slate-950">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4 Clean Feature Cards */}
          <div className="mt-10 border-t border-slate-200 pt-10">
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950">
              Core verification safeguards
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-slate-200 bg-white p-4 transition-colors duration-150 hover:border-slate-300"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4.5 w-4.5 shrink-0 text-indigo-600" aria-hidden="true" />
                      <h3 className="font-display text-sm font-bold text-slate-950">
                        {feature.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
