import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  FileType2,
  Globe,
  Network,
  Sparkles,
  Youtube,
} from 'lucide-react';
import type { ContentSourceType, HistoryEntry } from '../types/content';

interface HomePageProps {
  recentEntries: HistoryEntry[];
  onStartWithSource: (source: ContentSourceType) => void;
  onOpenEntry: (entry: HistoryEntry) => void;
  onOpenHistory: () => void;
}

const SOURCE_CARDS: Array<{
  type: ContentSourceType;
  title: string;
  description: string;
  badge: string;
  icon: typeof Youtube;
}> = [
  {
    type: 'youtube',
    title: 'YouTube Videos',
    description: 'Paste a watch link, youtu.be URL, or Short to convert captions into study notes.',
    badge: 'Primary',
    icon: Youtube,
  },
  {
    type: 'pdf',
    title: 'PDF Documents',
    description: 'Upload lecture slides, papers, or chapters up to 10 MB for fast text extraction.',
    badge: 'Up to 10 MB',
    icon: FileText,
  },
  {
    type: 'txt',
    title: 'TXT Files',
    description: 'Drop plain UTF-8 text notes or transcripts for instant structured breakdowns.',
    badge: 'UTF-8',
    icon: FileType2,
  },
  {
    type: 'text',
    title: 'Direct Text',
    description: 'Paste articles, excerpts, or study material directly with live word count.',
    badge: 'Long-text safe',
    icon: Sparkles,
  },
];

const FEATURES = [
  {
    icon: BookOpen,
    title: 'Layered explanations',
    description:
      'Every submission produces a crisp summary, beginner-friendly explanation, bulleted key points, deeper insights, and a clear takeaway.',
  },
  {
    icon: Network,
    title: 'Interactive concept maps',
    description:
      'Explore central ideas and expandable branches visually, or switch to a printable text outline for quick exam revision.',
  },
  {
    icon: Globe,
    title: 'Multilingual learning',
    description:
      'Detects the source language automatically and generates study notes in English, Telugu, Hindi, Tamil, Spanish, and more.',
  },
];

export function HomePage({
  recentEntries,
  onStartWithSource,
  onOpenEntry,
  onOpenHistory,
}: HomePageProps) {
  return (
    <div className="animate-fade-up space-y-12">
      {/* Welcome hero */}
      <section className="rounded-3xl border border-border-subtle bg-surface px-6 py-10 shadow-xs sm:px-10 sm:py-14">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-text">
            Smart Content Interpreter
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl leading-[1.12]">
            Transform Any Content Into Clear Knowledge.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            Turn long YouTube lectures, PDF documents, TXT files, and study notes into structured summaries, simple explanations, key points, and interactive mind maps built for faster learning.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              id="hero-open-workspace"
              type="button"
              onClick={() => onStartWithSource('youtube')}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" />
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              id="hero-paste-text"
              type="button"
              onClick={() => onStartWithSource('text')}
              className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              Paste Direct Text
            </button>
          </div>
        </div>
      </section>

      {/* Supported content types */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Choose a content source
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Pick any supported format to jump straight into the workspace.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SOURCE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.type}
                type="button"
                onClick={() => onStartWithSource(card.type)}
                className="surface-card surface-card-interactive group flex flex-col items-start rounded-2xl p-5 text-left"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-text transition-transform group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    {card.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">{card.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-secondary">
                  {card.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                  Get started
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent summaries */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Recent summaries
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Saved locally in your browser for quick revision.
            </p>
          </div>
          {recentEntries.length > 0 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {recentEntries.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-10 text-center">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-ink-muted">
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-ink">No summaries yet</p>
            <p className="mt-1 max-w-md text-sm text-ink-muted">
              Interpret your first YouTube video, PDF, TXT file, or text passage and it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recentEntries.slice(0, 3).map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onOpenEntry(entry)}
                className="surface-card surface-card-interactive flex flex-col items-start rounded-2xl p-5 text-left"
              >
                <div className="flex w-full items-center justify-between gap-2 text-[11px] font-medium text-ink-muted">
                  <span className="uppercase tracking-wide text-accent-text font-semibold">
                    {entry.result.metadata.sourceType}
                  </span>
                  <span>
                    {new Date(entry.result.metadata.processedAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="mt-2.5 line-clamp-2 text-base font-bold text-ink">
                  {entry.result.notes.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-secondary">
                  {entry.result.notes.summary}
                </p>
                <span className="mt-4 text-xs font-medium text-ink-muted">
                  {entry.result.metadata.wordCount.toLocaleString()} words ·{' '}
                  {entry.result.notes.outputLanguage}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Feature overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-ink">
          Designed for focused studying
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="surface-card rounded-2xl p-6 space-y-2.5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-surface-muted text-ink-secondary">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="text-base font-bold text-ink">{feat.title}</h3>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
