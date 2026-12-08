import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import type { ProjectBrief, SourceChannel } from './types/brief';
import { Sidebar, type BriefSectionFilter, type WorkspaceView } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { RequestInputView } from './components/RequestInputView';
import { LoadingBriefState } from './components/LoadingBriefState';
import { BriefWorkspaceView } from './components/BriefWorkspaceView';
import {
  copyTextToClipboard,
  downloadBriefFile,
  formatBriefAsMarkdown,
  formatClientQuestionsEmail,
} from './utils/exportBrief';
import { loadSavedBriefs, saveBriefsList } from './utils/storage';

interface ToastNotice {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [savedBriefs, setSavedBriefs] = useState<ProjectBrief[]>(() => loadSavedBriefs());
  const [activeView, setActiveView] = useState<WorkspaceView>('input');
  const [activeBriefId, setActiveBriefId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<BriefSectionFilter>('all');

  const [requestText, setRequestText] = useState('');
  const [sourceChannel, setSourceChannel] = useState<SourceChannel>('Email');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  const activeBrief = savedBriefs.find((b) => b.id === activeBriefId) ?? null;

  useEffect(() => {
    saveBriefsList(savedBriefs);
  }, [savedBriefs]);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  }, []);

  const handleAnalyzeBrief = async () => {
    if (inFlightRef.current || isAnalyzing) {
      return;
    }

    const trimmed = requestText.trim();
    if (!trimmed) {
      setErrorMessage('Please paste a client project request before generating a brief.');
      setErrorDetails(null);
      return;
    }
    if (trimmed.length < 12) {
      setErrorMessage(
        'Please include at least a sentence or two from the client so BriefReady can extract requirements accurately.'
      );
      setErrorDetails(null);
      return;
    }

    inFlightRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage(null);
    setErrorDetails(null);
    setAnalysisStatus('Sending client request to Gemini...');
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/analyze-brief', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify({
          requestText,
          sourceChannel,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';

      // Handle NDJSON streaming response with real progress + keepalive heartbeats
      if (contentType.includes('application/x-ndjson') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedBrief: ProjectBrief | null = null;
        let streamError: { error: string; details?: string; code?: string; status?: number } | null =
          null;

        const processLine = (line: string) => {
          const clean = line.trim();
          if (!clean) return;
          try {
            const event = JSON.parse(clean) as {
              type?: string;
              message?: string;
              brief?: ProjectBrief;
              error?: string;
              details?: string;
              code?: string;
              status?: number;
            };
            if (event.type === 'status' && event.message) {
              setAnalysisStatus(event.message);
            } else if (event.type === 'result' && event.brief) {
              receivedBrief = event.brief;
            } else if (event.type === 'error') {
              streamError = {
                error: event.error || 'Gemini analysis failed.',
                details: event.details,
                code: event.code,
                status: event.status,
              };
            }
          } catch {
            // Ignore malformed keepalive fragment
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            processLine(line);
          }
        }
        if (buffer.trim()) {
          processLine(buffer);
        }

        if (streamError) {
          const err = streamError as {
            error: string;
            details?: string;
            code?: string;
            status?: number;
          };
          setErrorMessage(err.error);
          setErrorDetails(
            err.details ||
              (err.code || err.status ? `Code: ${err.code ?? 'UNKNOWN'} (HTTP ${err.status ?? 500})` : null)
          );
          return;
        }

        if (receivedBrief) {
          const briefObj = receivedBrief as ProjectBrief;
          setSavedBriefs((prev) => [briefObj, ...prev]);
          setActiveBriefId(briefObj.id);
          setActiveSection('all');
          setActiveView('brief');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        setErrorMessage('The analysis stream ended before a project brief was returned. Please retry.');
        setErrorDetails(`HTTP ${response.status} (${contentType || 'no content-type'})`);
        return;
      }

      // Standard JSON / fallback response handling
      const rawBody = await response.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
      } catch {
        payload = {};
      }

      if (!response.ok || !payload?.brief) {
        const msg =
          typeof payload?.error === 'string'
            ? payload.error
            : `Analysis request failed (HTTP ${response.status}${
                response.statusText ? ` ${response.statusText}` : ''
              }). Please try again.`;
        const details =
          typeof payload?.details === 'string'
            ? payload.details
            : rawBody && !payload?.error
            ? `HTTP ${response.status}: ${rawBody.slice(0, 300)}`
            : typeof payload?.code === 'string'
            ? `Code: ${payload.code} (HTTP ${response.status})`
            : null;
        setErrorMessage(msg);
        setErrorDetails(details);
        return;
      }

      const generatedBrief = payload.brief as ProjectBrief;
      setSavedBriefs((prev) => [generatedBrief, ...prev]);
      setActiveBriefId(generatedBrief.id);
      setActiveSection('all');
      setActiveView('brief');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const reason = err instanceof Error ? err.message : String(err);
      setErrorMessage(
        'Network error while connecting to the BriefReady analysis server. Please check your connection and try again.'
      );
      setErrorDetails(reason);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      setIsAnalyzing(false);
      setAnalysisStatus(null);
    }
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    inFlightRef.current = false;
    setIsAnalyzing(false);
    setAnalysisStatus(null);
  };

  const handleUpdateBrief = (updated: ProjectBrief) => {
    setSavedBriefs((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleDeleteBrief = (id: string) => {
    setSavedBriefs((prev) => prev.filter((b) => b.id !== id));
    if (activeBriefId === id) {
      setActiveBriefId(null);
      setActiveView('input');
    }
    showToast('Saved brief removed');
  };

  const handleSelectBrief = (brief: ProjectBrief) => {
    setActiveBriefId(brief.id);
    setActiveSection('all');
    setActiveView('brief');
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewRequest = () => {
    setActiveView('input');
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReanalyzeRequest = () => {
    if (!activeBrief) return;
    setRequestText(activeBrief.originalRequest);
    setSourceChannel(activeBrief.sourceChannel);
    setActiveView('input');
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyBrief = async () => {
    if (!activeBrief) return;
    const markdown = formatBriefAsMarkdown(activeBrief);
    const ok = await copyTextToClipboard(markdown);
    if (ok) {
      setCopiedBrief(true);
      showToast('Project brief copied to clipboard');
      window.setTimeout(() => setCopiedBrief(false), 2000);
    } else {
      showToast('Could not access clipboard — try Download instead', 'error');
    }
  };

  const handleDownloadBrief = (format: 'md' | 'txt') => {
    if (!activeBrief) return;
    downloadBriefFile(activeBrief, format);
    showToast(`Downloaded brief as .${format}`);
  };

  const handleCopyQuestionsEmail = async () => {
    if (!activeBrief) return;
    const draft = formatClientQuestionsEmail(activeBrief);
    const ok = await copyTextToClipboard(draft);
    if (ok) {
      showToast('Client questions email draft copied to clipboard');
    } else {
      showToast('Could not access clipboard', 'error');
    }
  };

  const handleCopyOriginal = async () => {
    if (!activeBrief) return;
    const ok = await copyTextToClipboard(activeBrief.originalRequest);
    if (ok) {
      showToast('Original client request copied to clipboard');
    } else {
      showToast('Could not access clipboard', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-slate-900 flex">
      <Sidebar
        activeView={activeView}
        activeBrief={activeBrief}
        activeSection={activeSection}
        savedBriefs={savedBriefs}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNewRequest={handleNewRequest}
        onSelectBrief={handleSelectBrief}
        onDeleteBrief={handleDeleteBrief}
        onSelectSection={(section) => {
          setActiveSection(section);
          setActiveView('brief');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          activeBrief={activeBrief}
          copiedBrief={copiedBrief}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCopyBrief={handleCopyBrief}
          onDownloadBrief={handleDownloadBrief}
        />

        <main className="flex-1">
          {isAnalyzing ? (
            <LoadingBriefState
              statusMessage={analysisStatus}
              onCancel={handleCancelAnalysis}
            />
          ) : activeView === 'brief' && activeBrief ? (
            <BriefWorkspaceView
              key={activeBrief.id}
              brief={activeBrief}
              activeSection={activeSection}
              onChangeSection={setActiveSection}
              onUpdateBrief={handleUpdateBrief}
              onCopyQuestionsEmail={handleCopyQuestionsEmail}
              onCopyOriginal={handleCopyOriginal}
              onReanalyzeRequest={handleReanalyzeRequest}
            />
          ) : (
            <RequestInputView
              requestText={requestText}
              sourceChannel={sourceChannel}
              errorMessage={errorMessage}
              errorDetails={errorDetails}
              isSubmitting={isAnalyzing}
              onChangeText={(text) => {
                setRequestText(text);
                if (errorMessage) {
                  setErrorMessage(null);
                  setErrorDetails(null);
                }
              }}
              onChangeChannel={setSourceChannel}
              onSubmit={handleAnalyzeBrief}
            />
          )}
        </main>
      </div>

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-white/95 backdrop-blur-md border border-indigo-100 px-4 py-3 text-sm font-medium text-slate-800 shadow-xl shadow-indigo-950/12"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
