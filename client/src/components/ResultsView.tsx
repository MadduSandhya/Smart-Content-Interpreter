import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileType2,
  Globe,
  Lightbulb,
  ListChecks,
  Network,
  RefreshCw,
  Sparkles,
  Target,
  Youtube,
} from 'lucide-react';
import type { InterpretationResult } from '../types/content';
import {
  copyToClipboard,
  downloadTextFile,
  formatNotesAsMarkdown,
  formatNotesAsText,
} from '../services/export';
import { MindMapView } from './MindMapView';

interface ResultsViewProps {
  result: InterpretationResult;
  canRegenerate: boolean;
  isRegenerating?: boolean;
  onRegenerate: () => void;
  onBackToWorkspace: () => void;
}

export function ResultsView({
  result,
  canRegenerate,
  isRegenerating = false,
  onRegenerate,
  onBackToWorkspace,
}: ResultsViewProps) {
  const { notes, metadata } = result;
  const [copiedTarget, setCopiedTarget] = useState<'summary' | 'all' | null>(null);
  const [copyError, setCopyError] = useState(false);

  const handleCopy = async (target: 'summary' | 'all') => {
    setCopyError(false);
    const content = target === 'summary' ? notes.summary : formatNotesAsMarkdown(result);
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 2200);
    } else {
      setCopyError(true);
    }
  };

  const handleDownload = (ext: 'txt' | 'md') => {
    const content =
      ext === 'md' ? formatNotesAsMarkdown(result) : formatNotesAsText(result);
    downloadTextFile(content, notes.title, ext);
  };

  const SourceIcon =
    metadata.sourceType === 'youtube'
      ? Youtube
      : metadata.sourceType === 'pdf'
        ? FileText
        : metadata.sourceType === 'txt'
          ? FileType2
          : Sparkles;

  const sourceLabel =
    metadata.sourceType === 'youtube'
      ? 'YouTube Video'
      : metadata.sourceType === 'pdf'
        ? 'PDF Document'
        : metadata.sourceType === 'txt'
          ? 'TXT File'
          : 'Direct Text';

  const insightParagraphs = notes.detailedInsight
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="animate-fade-up space-y-6">
      {/* Top navigation & actions bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          id="back-to-workspace-button"
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspace
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="copy-summary-button"
            type="button"
            onClick={() => handleCopy('summary')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            {copiedTarget === 'summary' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedTarget === 'summary' ? 'Copied summary' : 'Copy summary'}
          </button>

          <button
            id="copy-all-button"
            type="button"
            onClick={() => handleCopy('all')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            {copiedTarget === 'all' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedTarget === 'all' ? 'Copied all' : 'Copy all notes'}
          </button>

          <button
            id="download-txt-button"
            type="button"
            onClick={() => handleDownload('txt')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" />
            TXT
          </button>

          <button
            id="download-md-button"
            type="button"
            onClick={() => handleDownload('md')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" />
            Markdown
          </button>

          {canRegenerate && (
            <button
              id="regenerate-button"
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRegenerating ? 'animate-spin' : ''}`}
              />
              {isRegenerating ? 'Regenerating...' : 'Generate again'}
            </button>
          )}
        </div>
      </div>

      {copyError && (
        <p className="text-xs text-red-600 dark:text-red-400">
          Clipboard permission was blocked by the browser. Use the TXT or Markdown download buttons instead.
        </p>
      )}

      {/* Header card */}
      <header className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent-text">
            <SourceIcon className="h-3.5 w-3.5" />
            {sourceLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-medium text-ink-secondary">
            <Globe className="h-3.5 w-3.5 text-ink-muted" />
            {notes.sourceLanguage === notes.outputLanguage
              ? notes.sourceLanguage
              : `${notes.sourceLanguage} → ${notes.outputLanguage}`}
          </span>
          <span className="rounded-full bg-surface-muted px-3 py-1 font-mono text-ink-secondary">
            {metadata.wordCount.toLocaleString()} words
          </span>
          {metadata.pageCount && (
            <span className="rounded-full bg-surface-muted px-3 py-1 font-mono text-ink-secondary">
              {metadata.pageCount} {metadata.pageCount === 1 ? 'page' : 'pages'}
            </span>
          )}
          {metadata.transcriptLanguage && (
            <span className="rounded-full bg-surface-muted px-3 py-1 font-mono text-ink-secondary">
              captions: {metadata.transcriptLanguage}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-tight">
          {notes.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
          {metadata.fileName && (
            <span>
              File: <strong className="font-medium text-ink-secondary">{metadata.fileName}</strong>
            </span>
          )}
          {metadata.channelName && (
            <span>
              Channel: <strong className="font-medium text-ink-secondary">{metadata.channelName}</strong>
            </span>
          )}
          <span>Processed {new Date(metadata.processedAt).toLocaleString()}</span>
          {metadata.videoUrl && (
            <a
              href={metadata.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
            >
              Open video
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </header>

      {/* Main study notes grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Summary */}
          <section className="surface-card rounded-2xl p-6">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                <BookOpen className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-ink">Summary</h2>
            </div>
            <p className="font-serif text-[17px] leading-relaxed text-ink-secondary">
              {notes.summary}
            </p>
          </section>

          {/* Simple Explanation */}
          <section className="surface-card rounded-2xl p-6">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                <Lightbulb className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-ink">Simple Explanation</h2>
            </div>
            <p className="whitespace-pre-line text-[15px] leading-7 text-ink-secondary">
              {notes.simpleExplanation}
            </p>
          </section>

          {/* Detailed Insight */}
          <section className="surface-card rounded-2xl p-6">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                <Sparkles className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-ink">Detailed Insight</h2>
            </div>
            <div className="space-y-4 text-[15px] leading-7 text-ink-secondary">
              {insightParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </section>
        </div>

        {/* Right revision column */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Key Points */}
          <section className="surface-card rounded-2xl p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ListChecks className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-ink">Key Points</h2>
            </div>
            <ul className="space-y-3">
              {notes.keyPoints.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                >
                  <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-muted font-mono text-[11px] font-semibold text-ink-muted">
                    {idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Final Takeaway */}
          <section className="rounded-2xl border border-amber-200/80 bg-amber-soft p-6 dark:border-amber-800/40">
            <div className="mb-2.5 flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-text" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-text">
                Final Takeaway
              </h2>
            </div>
            <p className="font-serif text-base font-medium leading-relaxed text-ink">
              {notes.finalTakeaway}
            </p>
          </section>
        </aside>
      </div>

      {/* Mind Map section */}
      <section className="surface-card rounded-2xl p-6 sm:p-7">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Network className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-ink">Concept Mind Map</h2>
        </div>
        <MindMapView root={notes.mindMap} />
      </section>
    </article>
  );
}
