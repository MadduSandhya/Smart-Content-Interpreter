import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory or repository root (server/.env takes precedence if present)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export type TranscriptProviderName = 'supadata';
export type SupadataMode = 'native' | 'auto' | 'generate';

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseOrigins(raw: string | undefined): string[] {
  const defaults = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  if (!raw || !raw.trim()) return defaults;
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseMode(raw: string | undefined): SupadataMode {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'auto' || normalized === 'generate' || normalized === 'native') {
    return normalized;
  }
  return 'native';
}

function parseProvider(raw: string | undefined): TranscriptProviderName {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'supadata') return 'supadata';
  return 'supadata';
}

/**
 * Centralized application and AI model configuration.
 * Change `GEMINI_MODEL` or `YOUTUBE_TRANSCRIPT_PROVIDER` via environment variables
 * without modifying service code.
 */
export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parsePositiveInt(process.env.PORT, 3001),
  allowedOrigins: parseOrigins(process.env.ALLOWED_ORIGINS),

  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
  rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 30),

  maxFileSizeBytes: parsePositiveInt(process.env.MAX_FILE_SIZE_BYTES, 10 * 1024 * 1024),
  maxInputChars: parsePositiveInt(process.env.MAX_INPUT_CHARS, 250_000),

  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    timeoutMs: parsePositiveInt(process.env.GEMINI_TIMEOUT_MS, 60_000),
  },

  youtube: {
    provider: parseProvider(process.env.YOUTUBE_TRANSCRIPT_PROVIDER),
    supadataApiKey: (process.env.SUPADATA_API_KEY || '').trim(),
    supadataBaseUrl: (process.env.SUPADATA_BASE_URL || 'https://api.supadata.ai/v1')
      .trim()
      .replace(/\/+$/, ''),
    mode: parseMode(process.env.YOUTUBE_TRANSCRIPT_MODE),
    timeoutMs: parsePositiveInt(process.env.YOUTUBE_TIMEOUT_MS, 30_000),
  },
};

export function isGeminiConfigured(): boolean {
  return Boolean(env.gemini.apiKey && env.gemini.apiKey !== 'your_gemini_api_key_here');
}

export function isYouTubeTranscriptConfigured(): boolean {
  if (env.youtube.provider === 'supadata') {
    return Boolean(
      env.youtube.supadataApiKey &&
        env.youtube.supadataApiKey !== 'your_supadata_api_key_here',
    );
  }
  return false;
}

export function getPublicConfigStatus() {
  return {
    geminiConfigured: isGeminiConfigured(),
    geminiModel: env.gemini.model,
    youtubeProvider: env.youtube.provider,
    youtubeConfigured: isYouTubeTranscriptConfigured(),
    youtubeMode: env.youtube.mode,
    maxFileSizeMB: Math.round((env.maxFileSizeBytes / (1024 * 1024)) * 10) / 10,
    maxInputChars: env.maxInputChars,
  };
}
