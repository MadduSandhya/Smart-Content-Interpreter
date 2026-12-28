export type ContentSourceType = 'text' | 'pdf' | 'txt' | 'youtube';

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

export interface InterpretationResponse {
  success: true;
  data: {
    notes: InterpretedNotes;
    metadata: ContentMetadata;
  };
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LARGE'
  | 'INVALID_YOUTUBE_URL'
  | 'VIDEO_UNAVAILABLE'
  | 'VIDEO_RESTRICTED'
  | 'LIVE_STREAM_UNSUPPORTED'
  | 'NO_TRANSCRIPT_AVAILABLE'
  | 'TRANSCRIPT_PROVIDER_ERROR'
  | 'TRANSCRIPT_QUOTA_EXCEEDED'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'CORRUPTED_PDF'
  | 'SCANNED_PDF'
  | 'INVALID_API_KEY'
  | 'QUOTA_EXCEEDED'
  | 'AI_SERVICE_ERROR'
  | 'INVALID_AI_RESPONSE'
  | 'CONFIGURATION_REQUIRED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    hint?: string;
  };
}
