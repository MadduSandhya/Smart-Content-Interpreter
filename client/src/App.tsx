import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import type { WorkspaceSubmitPayload } from './components/InputWorkspace';
import { useHistory } from './hooks/useHistory';
import { useTheme } from './hooks/useTheme';
import { AboutPage } from './pages/AboutPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { WorkspacePage } from './pages/WorkspacePage';
import {
  ClientApiError,
  fetchApiStatus,
  processUploadedFile,
  processYouTubeUrl,
  summarizeDirectText,
} from './services/api';
import type {
  BackendConfigStatus,
  ContentSourceType,
  HistoryEntry,
  InterpretationResult,
  NavPage,
} from './types/content';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    history,
    storageWarning,
    dismissStorageWarning,
    addEntry,
    removeEntry,
    clearHistory,
  } = useHistory();

  const [activePage, setActivePage] = useState<NavPage>('home');
  const [workspaceTab, setWorkspaceTab] = useState<ContentSourceType>('youtube');
  const [activeResult, setActiveResult] = useState<InterpretationResult | null>(null);
  const [lastPayload, setLastPayload] = useState<WorkspaceSubmitPayload | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [error, setError] = useState<{ code: string; message: string; hint?: string } | null>(null);
  const [configStatus, setConfigStatus] = useState<BackendConfigStatus | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetchApiStatus()
      .then((res) => {
        if (!active) return;
        setApiOnline(true);
        setConfigStatus(res.config);
      })
      .catch(() => {
        if (!active) return;
        setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runInterpretation = useCallback(
    async (payload: WorkspaceSubmitPayload) => {
      setError(null);
      setIsProcessing(true);

      let stageTimer: number | undefined;

      try {
        let result: InterpretationResult;

        if (payload.sourceType === 'youtube' && payload.youtubeUrl) {
          setProcessingStage('Fetching YouTube transcript...');
          stageTimer = window.setTimeout(() => {
            setProcessingStage('Generating structured notes and mind map with Gemini...');
          }, 2600);

          result = await processYouTubeUrl({
            url: payload.youtubeUrl,
            preferredLanguage: payload.preferredLanguage,
            outputLanguage: payload.outputLanguage,
          });
        } else if (
          (payload.sourceType === 'pdf' || payload.sourceType === 'txt') &&
          payload.file
        ) {
          setProcessingStage(
            payload.sourceType === 'pdf'
              ? 'Extracting text from PDF document...'
              : 'Reading UTF-8 text file...',
          );
          stageTimer = window.setTimeout(() => {
            setProcessingStage('Generating structured notes and mind map with Gemini...');
          }, 1800);

          result = await processUploadedFile({
            file: payload.file,
            outputLanguage: payload.outputLanguage,
          });
        } else if (payload.text) {
          setProcessingStage('Analyzing text and generating structured notes...');
          result = await summarizeDirectText({
            text: payload.text,
            title: payload.title,
            outputLanguage: payload.outputLanguage,
          });
        } else {
          throw new Error('Missing content to process.');
        }

        setActiveResult(result);
        setLastPayload(payload);
        setActivePage('workspace');
        addEntry(result, {
          sourceType: payload.sourceType,
          text: payload.text,
          title: payload.title,
          youtubeUrl: payload.youtubeUrl,
          preferredLanguage: payload.preferredLanguage,
          outputLanguage: payload.outputLanguage,
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (err instanceof ClientApiError) {
          setError({
            code: err.code,
            message: err.message,
            hint: err.hint,
          });
        } else {
          setError({
            code: 'UNKNOWN_ERROR',
            message: 'Something went wrong while processing your content. Please try again.',
          });
        }
      } finally {
        if (stageTimer !== undefined) window.clearTimeout(stageTimer);
        setIsProcessing(false);
        setProcessingStage('');
      }
    },
    [addEntry],
  );

  const handleStartWithSource = (source: ContentSourceType) => {
    setWorkspaceTab(source);
    setActiveResult(null);
    setError(null);
    setActivePage('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEntry = (entry: HistoryEntry) => {
    setActiveResult(entry.result);
    setError(null);
    if (entry.retryContext?.sourceType === 'youtube' && entry.retryContext.youtubeUrl) {
      setLastPayload({
        sourceType: 'youtube',
        youtubeUrl: entry.retryContext.youtubeUrl,
        preferredLanguage: entry.retryContext.preferredLanguage,
        outputLanguage: entry.retryContext.outputLanguage,
      });
    } else if (entry.retryContext?.sourceType === 'text' && entry.retryContext.text) {
      setLastPayload({
        sourceType: 'text',
        text: entry.retryContext.text,
        title: entry.retryContext.title,
        outputLanguage: entry.retryContext.outputLanguage,
      });
    } else {
      setLastPayload(null);
    }
    setActivePage('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToWorkspace = () => {
    setActiveResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegenerate = () => {
    if (!lastPayload || isProcessing) return;
    void runInterpretation(lastPayload);
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setError(null);
  };

  return (
    <Layout
      activePage={activePage}
      onNavigate={handleNavigate}
      theme={theme}
      onToggleTheme={toggleTheme}
      historyCount={history.length}
      apiOnline={apiOnline}
    >
      {activePage === 'home' && (
        <HomePage
          recentEntries={history}
          onStartWithSource={handleStartWithSource}
          onOpenEntry={handleOpenEntry}
          onOpenHistory={() => handleNavigate('history')}
        />
      )}

      {activePage === 'workspace' && (
        <WorkspacePage
          activeTab={workspaceTab}
          onTabChange={setWorkspaceTab}
          isProcessing={isProcessing}
          processingStage={processingStage}
          error={error}
          onClearError={() => setError(null)}
          onSubmit={runInterpretation}
          activeResult={activeResult}
          canRegenerate={Boolean(lastPayload)}
          onRegenerate={handleRegenerate}
          onBackToWorkspace={handleBackToWorkspace}
          configStatus={configStatus}
        />
      )}

      {activePage === 'history' && (
        <HistoryPage
          entries={history}
          storageWarning={storageWarning}
          onDismissWarning={dismissStorageWarning}
          onOpenEntry={handleOpenEntry}
          onDeleteEntry={removeEntry}
          onClearAll={clearHistory}
          onGoToWorkspace={() => handleStartWithSource('youtube')}
        />
      )}

      {activePage === 'about' && (
        <AboutPage configStatus={configStatus} apiOnline={apiOnline} />
      )}
    </Layout>
  );
}

export default App;
