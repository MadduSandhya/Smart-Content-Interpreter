import { env, isYouTubeTranscriptConfigured } from '../config/env.js';
import { AppError } from '../errors/appError.js';
import { isValidIsoLangCode } from '../utils/language.js';
import { normalizeText } from '../utils/textChunker.js';
import { parseYouTubeUrl } from '../utils/youtube.js';

export interface TranscriptResult {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channelName?: string;
  transcript: string;
  transcriptLanguage: string;
  availableLanguages: string[];
  provider: string;
}

interface SupadataSegment {
  text?: string;
  offset?: number;
  duration?: number;
  lang?: string;
}

interface SupadataTranscriptResponse {
  content?: string | SupadataSegment[];
  lang?: string;
  availableLangs?: string[];
  jobId?: string;
  status?: 'queued' | 'active' | 'completed' | 'failed';
  error?: unknown;
}

interface YouTubeOEmbedResponse {
  title?: string;
  author_name?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractTextFromSupadataContent(content: SupadataTranscriptResponse['content']): string {
  if (typeof content === 'string') {
    return normalizeText(content);
  }
  if (Array.isArray(content)) {
    const joined = content
      .map((seg) => (typeof seg?.text === 'string' ? seg.text.trim() : ''))
      .filter(Boolean)
      .join(' ');
    return normalizeText(joined);
  }
  return '';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError({
        statusCode: 504,
        code: 'TIMEOUT',
        message: 'Fetching the video transcript took too long and timed out.',
        hint: 'Please try again in a moment, or try a shorter video.',
        cause: err,
      });
    }
    throw new AppError({
      statusCode: 502,
      code: 'TRANSCRIPT_PROVIDER_ERROR',
      message: 'Could not reach the transcript service. Please check your network connection and try again.',
      cause: err,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches basic public YouTube video metadata (title, channel) via YouTube's official oEmbed API.
 * Falls back gracefully if unavailable.
 */
async function fetchVideoMetadata(canonicalUrl: string): Promise<{ title?: string; channelName?: string }> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
    const response = await fetchWithTimeout(
      oembedUrl,
      { method: 'GET', headers: { Accept: 'application/json' } },
      5_000,
    );
    if (!response.ok) return {};
    const data = (await response.json()) as YouTubeOEmbedResponse;
    return {
      title: typeof data.title === 'string' ? data.title.trim() : undefined,
      channelName: typeof data.author_name === 'string' ? data.author_name.trim() : undefined,
    };
  } catch {
    return {};
  }
}

function mapSupadataHttpError(status: number, bodyText: string): AppError {
  const lower = bodyText.toLowerCase();

  if (status === 401) {
    return new AppError({
      statusCode: 502,
      code: 'INVALID_API_KEY',
      message: 'The transcript provider rejected the server API key.',
      hint: 'Verify SUPADATA_API_KEY in your server .env configuration.',
    });
  }

  if (status === 429 || lower.includes('quota') || lower.includes('limit') || lower.includes('credit')) {
    return new AppError({
      statusCode: 429,
      code: 'TRANSCRIPT_QUOTA_EXCEEDED',
      message: 'The YouTube transcript API quota or rate limit has been reached.',
      hint: 'Wait a bit or check your transcript provider usage limits.',
    });
  }

  if (status === 403 || lower.includes('private') || lower.includes('age') || lower.includes('restricted') || lower.includes('login')) {
    return new AppError({
      statusCode: 403,
      code: 'VIDEO_RESTRICTED',
      message: 'This YouTube video is restricted, private, age-gated, or requires sign-in.',
      hint: 'Only publicly accessible YouTube videos can be transcribed.',
    });
  }

  if (status === 404 || lower.includes('not found') || lower.includes('unavailable')) {
    return new AppError({
      statusCode: 404,
      code: 'VIDEO_UNAVAILABLE',
      message: 'This YouTube video could not be found or is unavailable.',
      hint: 'Double-check the URL and confirm the video is public.',
    });
  }

  if (lower.includes('live')) {
    return new AppError({
      statusCode: 400,
      code: 'LIVE_STREAM_UNSUPPORTED',
      message: 'Live streams cannot be transcribed while ongoing.',
      hint: 'Try again after the broadcast has ended and captions are published.',
    });
  }

  if (lower.includes('transcript-unavailable') || lower.includes('no captions') || lower.includes('no transcript')) {
    return new AppError({
      statusCode: 422,
      code: 'NO_TRANSCRIPT_AVAILABLE',
      message: 'No captions or transcript are available for this YouTube video.',
      hint: 'Try another video with captions enabled, or enable AI fallback mode (YOUTUBE_TRANSCRIPT_MODE=auto) on the server.',
    });
  }

  if (status >= 500) {
    return new AppError({
      statusCode: 502,
      code: 'TRANSCRIPT_PROVIDER_ERROR',
      message: 'The transcript service is temporarily unavailable.',
      hint: 'Please try again in a few moments.',
    });
  }

  return new AppError({
    statusCode: 422,
    code: 'TRANSCRIPT_PROVIDER_ERROR',
    message: 'Unable to retrieve a transcript for this video.',
    hint: 'Ensure the video is public, not a live stream, and has captions available.',
  });
}

async function pollSupadataJob(jobId: string, apiKey: string): Promise<SupadataTranscriptResponse> {
  const maxAttempts = 20;
  const pollIntervalMs = 1_000;
  const jobUrl = `${env.youtube.supadataBaseUrl}/transcript/${encodeURIComponent(jobId)}`;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    await sleep(pollIntervalMs);
    const response = await fetchWithTimeout(
      jobUrl,
      {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          Accept: 'application/json',
        },
      },
      env.youtube.timeoutMs,
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw mapSupadataHttpError(response.status, errorText);
    }

    const payload = (await response.json()) as SupadataTranscriptResponse;
    if (payload.status === 'completed') {
      return payload;
    }
    if (payload.status === 'failed') {
      throw new AppError({
        statusCode: 422,
        code: 'NO_TRANSCRIPT_AVAILABLE',
        message: 'Transcript generation failed for this video.',
        hint: 'Try another public video with captions enabled.',
      });
    }
  }

  throw new AppError({
    statusCode: 504,
    code: 'TIMEOUT',
    message: 'This video transcript is still processing and took longer than expected.',
    hint: 'Please try again in a minute or choose a shorter video.',
  });
}

async function fetchFromSupadata(
  videoUrl: string,
  preferredLanguage?: string,
): Promise<{ text: string; language: string; availableLanguages: string[] }> {
  const apiKey = env.youtube.supadataApiKey;
  const params = new URLSearchParams({
    url: videoUrl,
    text: 'true',
    mode: env.youtube.mode,
  });

  const isoLang = isValidIsoLangCode(preferredLanguage);
  if (isoLang) {
    params.set('lang', isoLang);
  }

  const endpoint = `${env.youtube.supadataBaseUrl}/transcript?${params.toString()}`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
    },
    env.youtube.timeoutMs,
  );

  // Supadata returns 206 when no transcript/captions are available
  if (response.status === 206) {
    throw new AppError({
      statusCode: 422,
      code: 'NO_TRANSCRIPT_AVAILABLE',
      message: 'No captions or transcript are available for this YouTube video.',
      hint: 'Try a video that has captions enabled, or set YOUTUBE_TRANSCRIPT_MODE=auto on the server to allow AI speech transcription.',
    });
  }

  if (response.status === 202) {
    const jobPayload = (await response.json()) as SupadataTranscriptResponse;
    if (!jobPayload.jobId) {
      throw new AppError({
        statusCode: 502,
        code: 'TRANSCRIPT_PROVIDER_ERROR',
        message: 'The transcript service accepted the job but did not return a job ID.',
      });
    }
    const completed = await pollSupadataJob(jobPayload.jobId, apiKey);
    const text = extractTextFromSupadataContent(completed.content);
    if (!text) {
      throw new AppError({
        statusCode: 422,
        code: 'NO_TRANSCRIPT_AVAILABLE',
        message: 'No spoken content or transcript could be extracted from this video.',
      });
    }
    return {
      text,
      language: completed.lang || isoLang || 'unknown',
      availableLanguages: Array.isArray(completed.availableLangs) ? completed.availableLangs : [],
    };
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw mapSupadataHttpError(response.status, errorText);
  }

  const payload = (await response.json()) as SupadataTranscriptResponse;
  const text = extractTextFromSupadataContent(payload.content);

  if (!text) {
    throw new AppError({
      statusCode: 422,
      code: 'NO_TRANSCRIPT_AVAILABLE',
      message: 'No captions or spoken transcript were found for this video.',
      hint: 'Try another educational video with captions enabled.',
    });
  }

  return {
    text,
    language: payload.lang || isoLang || 'unknown',
    availableLanguages: Array.isArray(payload.availableLangs) ? payload.availableLangs : [],
  };
}

/**
 * Validates a YouTube URL and retrieves its transcript via the configured third-party provider.
 * Uses only documented APIs; does not scrape YouTube pages or bypass protections.
 */
export async function fetchYouTubeTranscript(
  rawUrl: string,
  preferredLanguage?: string,
): Promise<TranscriptResult> {
  const parsed = parseYouTubeUrl(rawUrl);

  if (!isYouTubeTranscriptConfigured()) {
    throw new AppError({
      statusCode: 503,
      code: 'CONFIGURATION_REQUIRED',
      message: 'YouTube transcript extraction is not configured yet.',
      hint: 'Set SUPADATA_API_KEY in your server .env file (free tier available at https://supadata.ai) and restart the backend.',
    });
  }

  // Run transcript fetch and public oEmbed metadata lookup concurrently
  const [transcriptData, metadata] = await Promise.all([
    env.youtube.provider === 'supadata'
      ? fetchFromSupadata(parsed.canonicalUrl, preferredLanguage)
      : Promise.reject(
          new AppError({
            statusCode: 503,
            code: 'CONFIGURATION_REQUIRED',
            message: `Unsupported transcript provider "${env.youtube.provider}".`,
          }),
        ),
    fetchVideoMetadata(parsed.canonicalUrl),
  ]);

  return {
    videoId: parsed.videoId,
    canonicalUrl: parsed.canonicalUrl,
    title: metadata.title || `YouTube Video (${parsed.videoId})`,
    channelName: metadata.channelName,
    transcript: transcriptData.text,
    transcriptLanguage: transcriptData.language,
    availableLanguages: transcriptData.availableLanguages,
    provider: env.youtube.provider,
  };
}
