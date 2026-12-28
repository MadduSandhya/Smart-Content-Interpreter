import { CheckCircle2, Info, Lock, Server, ShieldCheck } from 'lucide-react';
import type { BackendConfigStatus } from '../types/content';

interface AboutPageProps {
  configStatus: BackendConfigStatus | null;
  apiOnline: boolean | null;
}

export function AboutPage({ configStatus, apiOnline }: AboutPageProps) {
  return (
    <div className="animate-fade-up space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          About Smart Content Interpreter
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary sm:text-base">
          Smart Content Interpreter is a full-stack AI learning assistant built to help students turn long lectures, research papers, documents, and articles into structured, memorable study notes.
        </p>
      </div>

      {/* Live backend status */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Server className="h-5 w-5 text-accent-text" />
          <h2 className="text-lg font-bold text-ink">System Status</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <p className="text-xs font-medium text-ink-muted">Backend API</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  apiOnline ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {apiOnline === null
                ? 'Checking...'
                : apiOnline
                  ? 'Connected'
                  : 'Offline'}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <p className="text-xs font-medium text-ink-muted">Gemini Summarization</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {configStatus
                ? configStatus.geminiConfigured
                  ? `Ready (${configStatus.geminiModel})`
                  : 'Needs GEMINI_API_KEY'
                : 'Unknown'}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas p-4">
            <p className="text-xs font-medium text-ink-muted">YouTube Transcripts</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {configStatus
                ? configStatus.youtubeConfigured
                  ? `Ready (${configStatus.youtubeProvider})`
                  : 'Needs SUPADATA_API_KEY'
                : 'Unknown'}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-accent-text" />
            <h2 className="text-lg font-bold text-ink">What it produces</h2>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <li>• Concise 4–6 line Summary for rapid overview</li>
            <li>• Beginner-friendly Simple Explanation</li>
            <li>• Numbered Key Points for revision</li>
            <li>• Detailed Insight connecting deeper concepts</li>
            <li>• Final Takeaway capturing the core message</li>
            <li>• Interactive Mind Map with text-outline fallback</li>
          </ul>
        </section>

        <section className="surface-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-accent-text" />
            <h2 className="text-lg font-bold text-ink">Security & Privacy</h2>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-ink-secondary">
            <li className="flex items-start gap-2">
              <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" />
              <span>API keys stay exclusively in server-side environment variables and are never sent to the browser.</span>
            </li>
            <li className="flex items-start gap-2">
              <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" />
              <span>Uploaded PDF and TXT files are processed in memory and not stored permanently on disk.</span>
            </li>
            <li className="flex items-start gap-2">
              <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted" />
              <span>History is kept locally in your browser via <span className="font-mono text-xs">localStorage</span> and can be cleared at any time.</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="surface-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Info className="h-5 w-5 text-amber-text" />
          <h2 className="text-lg font-bold text-ink">Known limitations</h2>
        </div>
        <ul className="space-y-2 text-sm leading-relaxed text-ink-secondary">
          <li>• YouTube transcript extraction uses a documented third-party API (Supadata) rather than scraping. Videos that are private, age-restricted, live streams, or lack captions (in native mode) cannot always be transcribed.</li>
          <li>• Scanned or image-only PDFs do not contain selectable text and require OCR before uploading.</li>
          <li>• Extremely long content is chunked automatically up to a configured safety limit to stay within API timeouts and quotas.</li>
          <li>• AI-generated summaries are strictly instructed to stay faithful to the source, but students should always verify critical exam facts against the original material.</li>
        </ul>
      </section>
    </div>
  );
}
