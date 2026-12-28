import type {
  BackendConfigStatus,
  ContentSourceType,
  InterpretationResult,
} from '../types/content';
import {
  InputWorkspace,
  type WorkspaceSubmitPayload,
} from '../components/InputWorkspace';
import { ResultsView } from '../components/ResultsView';
import { StatusBanner } from '../components/StatusBanner';

interface WorkspacePageProps {
  activeTab: ContentSourceType;
  onTabChange: (tab: ContentSourceType) => void;
  isProcessing: boolean;
  processingStage: string;
  error: { code: string; message: string; hint?: string } | null;
  onClearError: () => void;
  onSubmit: (payload: WorkspaceSubmitPayload) => void;
  activeResult: InterpretationResult | null;
  canRegenerate: boolean;
  onRegenerate: () => void;
  onBackToWorkspace: () => void;
  configStatus: BackendConfigStatus | null;
}

export function WorkspacePage({
  activeTab,
  onTabChange,
  isProcessing,
  processingStage,
  error,
  onClearError,
  onSubmit,
  activeResult,
  canRegenerate,
  onRegenerate,
  onBackToWorkspace,
  configStatus,
}: WorkspacePageProps) {
  if (activeResult) {
    return (
      <div className="space-y-4">
        {error && (
          <StatusBanner
            variant="error"
            title="Could not regenerate notes"
            message={error.message}
            hint={error.hint}
            onDismiss={onClearError}
          />
        )}
        <ResultsView
          result={activeResult}
          canRegenerate={canRegenerate}
          isRegenerating={isProcessing}
          onRegenerate={onRegenerate}
          onBackToWorkspace={onBackToWorkspace}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Interpretation Workspace
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
          Provide a YouTube URL, upload a PDF or TXT document, or paste text directly. The server extracts readable content and generates structured notes powered by Google Gemini.
        </p>
      </div>

      <InputWorkspace
        activeTab={activeTab}
        onTabChange={onTabChange}
        isProcessing={isProcessing}
        processingStage={processingStage}
        error={error}
        onClearError={onClearError}
        onSubmit={onSubmit}
        configStatus={configStatus}
      />
    </div>
  );
}
