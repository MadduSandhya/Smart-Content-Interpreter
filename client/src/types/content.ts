export type ContentSourceType = 'text' | 'pdf' | 'txt' | 'youtube';

export type NavPage = 'home' | 'workspace' | 'history' | 'about';

export interface MindMapNode {
  id: string;
  label: string;
  description?: string;
  children?: MindMapNode[];
}

export interface InterpretedNotes {
  title: string;
  summary: string;
  simpleExplanation: string;
  keyPoints: string[];
  detailedInsight: string;
  finalTakeaway: string;
  sourceLanguage: string;
  outputLanguage: string;
  mindMap: MindMapNode;
}

export interface ContentMetadata {
  sourceType: ContentSourceType;
  title: string;
  fileName?: string;
  videoId?: string;
  videoUrl?: string;
  channelName?: string;
  transcriptLanguage?: string;
  availableLanguages?: string[];
  pageCount?: number;
  wordCount: number;
  charCount: number;
  chunkCount: number;
  processedAt: string;
  model: string;
}

export interface InterpretationResult {
  notes: InterpretedNotes;
  metadata: ContentMetadata;
}

export interface HistoryEntry {
  id: string;
  result: InterpretationResult;
  /** Stored only for direct text or YouTube URLs so "Generate again" can re-run smoothly */
  retryContext?: {
    sourceType: ContentSourceType;
    text?: string;
    title?: string;
    youtubeUrl?: string;
    preferredLanguage?: string;
    outputLanguage: string;
  };
}

export interface BackendConfigStatus {
  geminiConfigured: boolean;
  geminiModel: string;
  youtubeProvider: string;
  youtubeConfigured: boolean;
  youtubeMode: string;
  maxFileSizeMB: number;
  maxInputChars: number;
}

export interface ApiTestResponse {
  success: true;
  message: string;
  config: BackendConfigStatus;
  supportedOutputLanguages: Array<{ code: string; label: string }>;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  hint?: string;
}

export const OUTPUT_LANGUAGES = [
  { code: 'auto', label: 'Same as source (Auto)' },
  { code: 'English', label: 'English' },
  { code: 'Telugu', label: 'Telugu (తెలుగు)' },
  { code: 'Hindi', label: 'Hindi (हिन्दी)' },
  { code: 'Tamil', label: 'Tamil (தமிழ்)' },
  { code: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'Spanish', label: 'Spanish (Español)' },
  { code: 'French', label: 'French (Français)' },
  { code: 'German', label: 'German (Deutsch)' },
] as const;

export const TRANSCRIPT_LANG_OPTIONS = [
  { code: 'auto', label: 'Auto-detect available' },
  { code: 'en', label: 'English (en)' },
  { code: 'te', label: 'Telugu (te)' },
  { code: 'hi', label: 'Hindi (hi)' },
  { code: 'ta', label: 'Tamil (ta)' },
  { code: 'kn', label: 'Kannada (kn)' },
  { code: 'es', label: 'Spanish (es)' },
  { code: 'fr', label: 'French (fr)' },
  { code: 'de', label: 'German (de)' },
] as const;
