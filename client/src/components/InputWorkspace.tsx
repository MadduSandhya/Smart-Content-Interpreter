import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  FileText,
  FileType2,
  Globe,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import {
  OUTPUT_LANGUAGES,
  TRANSCRIPT_LANG_OPTIONS,
  type BackendConfigStatus,
  type ContentSourceType,
} from '../types/content';
import { StatusBanner } from './StatusBanner';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface WorkspaceSubmitPayload {
  sourceType: ContentSourceType;
  outputLanguage: string;
  youtubeUrl?: string;
  preferredLanguage?: string;
  file?: File;
  text?: string;
  title?: string;
}

interface InputWorkspaceProps {
  initialTab?: ContentSourceType;
  activeTab: ContentSourceType;
  onTabChange: (tab: ContentSourceType) => void;
  isProcessing: boolean;
  processingStage: string;
  error: { code: string; message: string; hint?: string } | null;
  onClearError: () => void;
  onSubmit: (payload: WorkspaceSubmitPayload) => void;
  configStatus: BackendConfigStatus | null;
  compact?: boolean;
}

const TABS: Array<{
  id: ContentSourceType;
  label: string;
  shortDesc: string;
  icon: typeof Youtube;
}> = [
  { id: 'youtube', label: 'YouTube Video', shortDesc: 'Watch, youtu.be, Shorts', icon: Youtube },
  { id: 'pdf', label: 'PDF Document', shortDesc: 'Text PDFs up to 10 MB', icon: FileText },
  { id: 'txt', label: 'TXT File', shortDesc: 'Plain UTF-8 notes', icon: FileType2 },
  { id: 'text', label: 'Direct Text', shortDesc: 'Paste or write notes', icon: Sparkles },
];

function extractPreviewVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(candidate);
    const host = u.hostname.toLowerCase();
    const parts = u.pathname.split('/').filter(Boolean);
    let id = '';
    if (host === 'youtu.be' || host === 'www.youtu.be') {
      id = parts[0] || '';
    } else if (host.includes('youtube')) {
      if (parts[0] === 'watch' || u.searchParams.has('v')) {
        id = u.searchParams.get('v') || '';
      } else if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'v') {
        id = parts[1] || '';
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InputWorkspace({
  activeTab,
  onTabChange,
  isProcessing,
  processingStage,
  error,
  onClearError,
  onSubmit,
  configStatus,
}: InputWorkspaceProps) {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [preferredLang, setPreferredLang] = useState('auto');
  const [outputLanguage, setOutputLanguage] = useState('auto');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [txtFile, setTxtFile] = useState<File | null>(null);
  const [directText, setDirectText] = useState('');
  const [directTitle, setDirectTitle] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewVideoId = useMemo(() => extractPreviewVideoId(youtubeUrl), [youtubeUrl]);

  const wordCount = useMemo(() => {
    const trimmed = directText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [directText]);

  const selectedFile = activeTab === 'pdf' ? pdfFile : activeTab === 'txt' ? txtFile : null;

  const setValidationMessage = (msg: string | null) => {
    setLocalValidationError(msg);
    if (msg) onClearError();
  };

  const handleFilePick = (file: File | undefined, targetType: 'pdf' | 'txt') => {
    setValidationMessage(null);
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (ext !== targetType) {
      setValidationMessage(
        targetType === 'pdf'
          ? 'Please select a valid .pdf document.'
          : 'Please select a valid .txt file.',
      );
      return;
    }

    if (file.size === 0) {
      setValidationMessage('The selected file is empty. Please choose a file with readable content.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setValidationMessage(
        `This file is ${formatBytes(file.size)}. Please upload a file under 10 MB.`,
      );
      return;
    }

    if (targetType === 'pdf') setPdfFile(file);
    else setTxtFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetType: 'pdf' | 'txt') => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFilePick(file, targetType);
  };

  const handleTabSwitch = (tab: ContentSourceType) => {
    onTabChange(tab);
    setLocalValidationError(null);
    onClearError();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationMessage(null);
    onClearError();

    if (activeTab === 'youtube') {
      if (!youtubeUrl.trim()) {
        setValidationMessage('Please enter a YouTube video URL to continue.');
        return;
      }
      if (youtubeUrl.toLowerCase().includes('/live/')) {
        setValidationMessage(
          'Live stream URLs cannot be transcribed while ongoing. Please try a recorded video.',
        );
        return;
      }
      if (!previewVideoId) {
        setValidationMessage(
          'Please enter a valid YouTube watch, youtu.be, or Shorts link containing a video ID.',
        );
        return;
      }
      onSubmit({
        sourceType: 'youtube',
        youtubeUrl: youtubeUrl.trim(),
        preferredLanguage: preferredLang === 'auto' ? undefined : preferredLang,
        outputLanguage,
      });
      return;
    }

    if (activeTab === 'pdf') {
      if (!pdfFile) {
        setValidationMessage('Please select or drop a PDF file to upload.');
        return;
      }
      onSubmit({ sourceType: 'pdf', file: pdfFile, outputLanguage });
      return;
    }

    if (activeTab === 'txt') {
      if (!txtFile) {
        setValidationMessage('Please select or drop a TXT file to upload.');
        return;
      }
      onSubmit({ sourceType: 'txt', file: txtFile, outputLanguage });
      return;
    }

    if (!directText.trim()) {
      setValidationMessage('Please paste or type some text content before generating notes.');
      return;
    }
    if (wordCount < 5) {
      setValidationMessage('Please enter at least a short sentence (5+ words) for meaningful study notes.');
      return;
    }
    onSubmit({
      sourceType: 'text',
      text: directText.trim(),
      title: directTitle.trim() || undefined,
      outputLanguage,
    });
  };

  const missingGeminiKey = configStatus !== null && !configStatus.geminiConfigured;
  const missingSupadataKey =
    configStatus !== null && activeTab === 'youtube' && !configStatus.youtubeConfigured;

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-7">
      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Content input type"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={isProcessing}
              onClick={() => handleTabSwitch(tab.id)}
              className={`flex flex-col items-start gap-1 rounded-xl border px-3.5 py-3 text-left transition-all disabled:opacity-60 ${
                isActive
                  ? 'border-accent bg-accent-soft text-accent-text shadow-xs'
                  : 'border-border-subtle bg-surface hover:border-border-strong hover:bg-surface-muted/60 text-ink-secondary'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </span>
              <span className="text-[11px] leading-tight text-ink-muted">
                {tab.shortDesc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Config notice when API keys aren't set yet */}
      {(missingGeminiKey || missingSupadataKey) && (
        <div className="mt-5">
          <StatusBanner
            variant="warning"
            title="Server API key setup needed"
            message={
              missingGeminiKey && missingSupadataKey
                ? 'GEMINI_API_KEY and SUPADATA_API_KEY are not configured on the backend server yet.'
                : missingSupadataKey
                  ? 'SUPADATA_API_KEY is not configured yet for YouTube transcript extraction.'
                  : 'GEMINI_API_KEY is not configured yet for AI note generation.'
            }
            hint="Add the missing key(s) to your local .env file (see .env.example) and restart the backend server. Keys are always kept server-side."
          />
        </div>
      )}

      {/* Validation or API error */}
      {(localValidationError || error) && (
        <div className="mt-5">
          <StatusBanner
            variant="error"
            title={localValidationError ? 'Check your input' : 'Could not process content'}
            message={localValidationError || error?.message || 'Something went wrong.'}
            hint={localValidationError ? undefined : error?.hint}
            onDismiss={() => {
              setLocalValidationError(null);
              onClearError();
            }}
          />
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="mt-6 space-y-5">
        {/* YouTube Panel */}
        {activeTab === 'youtube' && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="youtube-url-input"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                YouTube Video URL
              </label>
              <div className="relative">
                <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  id="youtube-url-input"
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value);
                    setLocalValidationError(null);
                  }}
                  disabled={isProcessing}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="w-full rounded-xl border border-border-subtle bg-canvas py-3 pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                />
                {youtubeUrl && !isProcessing && (
                  <button
                    type="button"
                    onClick={() => {
                      setYoutubeUrl('');
                      setLocalValidationError(null);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                    aria-label="Clear YouTube URL"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Supports standard watch URLs, <span className="font-mono">youtu.be</span> links, and YouTube Shorts. Public videos with captions work best; live streams and private videos are not supported.
              </p>
            </div>

            {previewVideoId && (
              <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-muted/50 px-3.5 py-2.5 text-xs">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text font-semibold">
                  ✓
                </span>
                <span className="text-ink-secondary">
                  Valid YouTube video detected — ID:{' '}
                  <span className="font-mono font-medium text-ink">{previewVideoId}</span>
                </span>
              </div>
            )}

            <div className="max-w-xs">
              <label
                htmlFor="transcript-lang-select"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                Preferred transcript language (when available)
              </label>
              <select
                id="transcript-lang-select"
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value)}
                disabled={isProcessing}
                className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {TRANSCRIPT_LANG_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* PDF / TXT Upload Panel */}
        {(activeTab === 'pdf' || activeTab === 'txt') && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-ink">
              {activeTab === 'pdf' ? 'Upload PDF Document' : 'Upload Plain Text File (.txt)'}
            </label>
            <input
              ref={fileInputRef}
              id={`file-input-${activeTab}`}
              type="file"
              accept={activeTab === 'pdf' ? '.pdf,application/pdf' : '.txt,text/plain'}
              onChange={(e) => {
                handleFilePick(e.target.files?.[0], activeTab);
                e.target.value = '';
              }}
              className="hidden"
              disabled={isProcessing}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isProcessing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => handleDrop(e, activeTab)}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!isProcessing) fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                isDragging
                  ? 'border-accent bg-accent-soft'
                  : 'border-border-strong bg-canvas hover:border-accent/60 hover:bg-surface-muted/50'
              } ${isProcessing ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-text">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ink">
                {selectedFile
                  ? 'Click or drop to replace file'
                  : `Drop your ${activeTab.toUpperCase()} file here, or click to browse`}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {activeTab === 'pdf'
                  ? 'Maximum 10 MB · Selectable text PDFs (scanned image-only PDFs require OCR first)'
                  : 'Maximum 10 MB · UTF-8 encoded plain text (.txt)'}
              </p>
            </div>

            {selectedFile && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-muted/60 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  {activeTab === 'pdf' ? (
                    <FileText className="h-5 w-5 shrink-0 text-accent-text" />
                  ) : (
                    <FileType2 className="h-5 w-5 shrink-0 text-accent-text" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {formatBytes(selectedFile.size)} · Ready to extract and interpret
                    </p>
                  </div>
                </div>
                {!isProcessing && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTab === 'pdf') setPdfFile(null);
                      else setTxtFile(null);
                    }}
                    className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface hover:text-red-600"
                    aria-label="Remove selected file"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Direct Text Panel */}
        {activeTab === 'text' && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="direct-title-input"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                Optional title
              </label>
              <input
                id="direct-title-input"
                type="text"
                value={directTitle}
                onChange={(e) => setDirectTitle(e.target.value)}
                disabled={isProcessing}
                maxLength={200}
                placeholder="e.g., Chapter 4: Photosynthesis Lecture Notes"
                className="w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="direct-text-input"
                  className="text-sm font-semibold text-ink"
                >
                  Paste or type your content
                </label>
                <span className="font-mono text-xs text-ink-muted">
                  {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                  {directText.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="direct-text-input"
                rows={8}
                value={directText}
                onChange={(e) => {
                  setDirectText(e.target.value);
                  setLocalValidationError(null);
                }}
                disabled={isProcessing}
                placeholder="Paste an article, lecture notes, textbook excerpt, or study material in English, Telugu, Hindi, or any language..."
                className="w-full resize-y rounded-xl border border-border-subtle bg-canvas p-4 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
              />
              {directText.length > 60_000 && (
                <p className="mt-1.5 text-xs text-amber-text">
                  Long content detected — the backend will automatically chunk and synthesize it safely.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Footer action row: Output language + Clear + Submit */}
        <div className="flex flex-col gap-4 border-t border-border-subtle pt-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-[230px]">
            <label
              htmlFor="output-language-select"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-secondary"
            >
              <Globe className="h-3.5 w-3.5 text-ink-muted" />
              Output notes language
            </label>
            <select
              id="output-language-select"
              value={outputLanguage}
              onChange={(e) => setOutputLanguage(e.target.value)}
              disabled={isProcessing}
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {OUTPUT_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            {activeTab === 'text' && directText && !isProcessing && (
              <button
                id="clear-text-button"
                type="button"
                onClick={() => {
                  setDirectText('');
                  setDirectTitle('');
                  setLocalValidationError(null);
                }}
                className="rounded-xl border border-border-subtle px-4 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                Clear
              </button>
            )}

            <button
              id="interpret-submit-button"
              type="submit"
              disabled={isProcessing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Generate Notes</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live progress bar */}
        {isProcessing && (
          <div className="animate-fade-up rounded-xl border border-border-subtle bg-surface-muted/60 p-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-ink">{processingStage}</span>
              <span className="font-mono text-xs text-ink-muted">Please wait</span>
            </div>
            <div className="relative mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-border-subtle">
              <div className="progress-shimmer h-full w-2/5 rounded-full bg-accent" />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
