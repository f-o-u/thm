import { MotionConfig } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type {
  AnalysisResult,
  ChecklistItem,
  DemoSample,
  ProjectBrief,
} from '../shared/types';
import { AnalysisWorkspace } from './components/AnalysisWorkspace';
import { LandingHero } from './components/LandingHero';
import { Navbar } from './components/Navbar';
import { PrivacyAndFooter } from './components/PrivacyAndFooter';
import { ResultsTabs } from './components/ResultsTabs';

export default function App() {
  const [projectName, setProjectName] = useState('');
  const [clientRequest, setClientRequest] = useState('');
  const [samples, setSamples] = useState<DemoSample[]>([]);
  const [samplesLoading, setSamplesLoading] = useState(true);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [editableBrief, setEditableBrief] = useState<ProjectBrief | null>(null);
  const [editableChecklist, setEditableChecklist] = useState<ChecklistItem[]>([]);
  const [highlightedSentenceIds, setHighlightedSentenceIds] = useState<string[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSamples() {
      try {
        const res = await fetch('/api/samples');
        if (!res.ok) {
          throw new Error('Failed to load demo samples.');
        }
        const data = (await res.json()) as { samples: DemoSample[] };
        if (active && Array.isArray(data.samples)) {
          setSamples(data.samples);
        }
      } catch {
        if (active) {
          setSamples([]);
        }
      } finally {
        if (active) {
          setSamplesLoading(false);
        }
      }
    }
    loadSamples();
    return () => {
      active = false;
    };
  }, []);

  const scrollToWorkspace = () => {
    const el = document.getElementById('workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 250);
  };

  const scrollToSamples = () => {
    const el = document.getElementById('demo-samples');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const runAnalysis = async (nameToAnalyze: string, requestToAnalyze: string) => {
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: nameToAnalyze,
          clientRequest: requestToAnalyze,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | AnalysisResult
        | { error?: string }
        | null;

      if (!response.ok) {
        const serverMessage =
          payload && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : `Request failed with status ${response.status}.`;
        throw new Error(serverMessage);
      }

      if (!payload || !('sentences' in payload)) {
        throw new Error('Unexpected response format received from server.');
      }

      setAnalysisResult(payload);
      setEditableBrief(payload.projectBrief);
      setEditableChecklist(payload.checklist);
      setHighlightedSentenceIds([]);

      setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the analysis server.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectSample = (sample: DemoSample, autoAnalyze: boolean) => {
    setProjectName(sample.title);
    setClientRequest(sample.clientRequest);
    setErrorMessage(null);

    if (autoAnalyze) {
      void runAnalysis(sample.title, sample.clientRequest);
    } else {
      scrollToWorkspace();
    }
  };

  const handleReset = () => {
    setProjectName('');
    setClientRequest('');
    setErrorMessage(null);
    setAnalysisResult(null);
    setEditableBrief(null);
    setEditableChecklist([]);
    setHighlightedSentenceIds([]);
  };

  const handleAnalyzeAnother = () => {
    handleReset();
    scrollToWorkspace();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar onStartAnalysis={scrollToWorkspace} />

      <main>
        <LandingHero
          onStartAnalysis={scrollToWorkspace}
          onJumpToSamples={scrollToSamples}
        />

        <AnalysisWorkspace
          projectName={projectName}
          clientRequest={clientRequest}
          samples={samples}
          samplesLoading={samplesLoading}
          isAnalyzing={isAnalyzing}
          errorMessage={errorMessage}
          hasResults={Boolean(analysisResult)}
          onProjectNameChange={setProjectName}
          onClientRequestChange={setClientRequest}
          onSelectSample={handleSelectSample}
          onSubmitAnalysis={() => void runAnalysis(projectName, clientRequest)}
          onReset={handleReset}
          textareaRef={textareaRef}
        />

        <div ref={resultsAnchorRef}>
          {analysisResult && editableBrief && (
            <ResultsTabs
              result={analysisResult}
              editableBrief={editableBrief}
              editableChecklist={editableChecklist}
              highlightedSentenceIds={highlightedSentenceIds}
              onHighlightSentences={setHighlightedSentenceIds}
              onBriefChange={setEditableBrief}
              onChecklistChange={setEditableChecklist}
              onAnalyzeAnother={handleAnalyzeAnother}
            />
          )}
        </div>
      </main>

      <PrivacyAndFooter />
    </div>
    </MotionConfig>
  );
}
