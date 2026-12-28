import { useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  FileType2,
  Search,
  Sparkles,
  Trash2,
  Youtube,
} from 'lucide-react';
import type { ContentSourceType, HistoryEntry } from '../types/content';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBanner } from '../components/StatusBanner';

interface HistoryPageProps {
  entries: HistoryEntry[];
  storageWarning: string | null;
  onDismissWarning: () => void;
  onOpenEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToWorkspace: () => void;
}

const FILTERS: Array<{ id: 'all' | ContentSourceType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'pdf', label: 'PDF' },
  { id: 'txt', label: 'TXT' },
  { id: 'text', label: 'Text' },
];

export function HistoryPage({
  entries,
  storageWarning,
  onDismissWarning,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
  onGoToWorkspace,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | ContentSourceType>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.result.metadata.sourceType !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.result.notes.title.toLowerCase().includes(q) ||
        entry.result.notes.summary.toLowerCase().includes(q) ||
        (entry.result.metadata.fileName || '').toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  const getSourceIcon = (sourceType: ContentSourceType) => {
    if (sourceType === 'youtube') return Youtube;
    if (sourceType === 'pdf') return FileText;
    if (sourceType === 'txt') return FileType2;
    return Sparkles;
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Study History
          </h1>
          <p className="text-sm text-ink-secondary">
            Stored locally in your browser (no API keys or sensitive credentials are ever saved).
          </p>
        </div>

        {entries.length > 0 && (
          <button
            id="clear-history-button"
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </button>
        )}
      </div>

      {storageWarning && (
        <StatusBanner
          variant="warning"
          title="Local storage notice"
          message={storageWarning}
          onDismiss={onDismissWarning}
        />
      )}

      {entries.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-ink-muted">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-ink">Your history is empty</h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-muted">
            Every YouTube video, document, or passage you interpret is automatically saved here for revision.
          </p>
          <button
            type="button"
            onClick={onGoToWorkspace}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <Sparkles className="h-4 w-4" />
            Interpret content
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved notes..."
                className="w-full rounded-xl border border-border-subtle bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === f.id
                      ? 'bg-accent-soft text-accent-text font-semibold'
                      : 'border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-ink-muted">
              No saved summaries match your current search or filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((entry) => {
                const Icon = getSourceIcon(entry.result.metadata.sourceType);
                return (
                  <div
                    key={entry.id}
                    className="surface-card surface-card-interactive flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEntry(entry)}
                      className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                    >
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-bold text-ink">
                          {entry.result.notes.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-ink-secondary">
                          {entry.result.notes.summary}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                          <span className="font-semibold uppercase text-accent-text">
                            {entry.result.metadata.sourceType}
                          </span>
                          <span>
                            {new Date(
                              entry.result.metadata.processedAt,
                            ).toLocaleString()}
                          </span>
                          <span className="font-mono">
                            {entry.result.metadata.wordCount.toLocaleString()} words
                          </span>
                          <span>{entry.result.notes.outputLanguage}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenEntry(entry)}
                        className="rounded-xl border border-border-subtle bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="rounded-xl border border-border-subtle p-2 text-ink-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label={`Delete ${entry.result.notes.title}`}
                        title="Delete entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all history?"
        description="This will permanently remove all saved summaries from this browser's local storage. This action cannot be undone."
        confirmLabel="Clear all"
        destructive
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
