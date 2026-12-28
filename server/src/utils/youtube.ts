import { AppError } from '../errors/appError.js';

export interface ParsedYouTubeUrl {
  videoId: string;
  canonicalUrl: string;
  isShort: boolean;
}

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Validates a YouTube URL and extracts its 11-character video ID.
 * Supports:
 * - Standard watch URLs (youtube.com/watch?v=VIDEO_ID)
 * - Shortened URLs (youtu.be/VIDEO_ID)
 * - YouTube Shorts URLs (youtube.com/shorts/VIDEO_ID)
 * - Embed URLs (youtube.com/embed/VIDEO_ID)
 * Rejects live streams, playlists without a video ID, channels, and non-YouTube domains.
 */
export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_YOUTUBE_URL',
      message: 'Please enter a YouTube video URL.',
      hint: 'Paste a youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/... link.',
    });
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_YOUTUBE_URL',
      message: 'That does not look like a valid URL.',
      hint: 'Example: https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_YOUTUBE_URL',
      message: 'Only http:// and https:// YouTube links are supported.',
    });
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_YOUTUBE_URL',
      message: 'Please provide a valid YouTube URL.',
      hint: 'Supported hosts: youtube.com, youtu.be, m.youtube.com, and youtube.com/shorts/.',
    });
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  let videoId = '';
  let isShort = false;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    videoId = segments[0] || '';
  } else if (segments[0] === 'live') {
    throw new AppError({
      statusCode: 400,
      code: 'LIVE_STREAM_UNSUPPORTED',
      message: 'Live stream URLs cannot be transcribed directly.',
      hint: 'Try again after the stream ends and a recorded video with captions is available.',
    });
  } else if (segments[0] === 'watch' || parsed.searchParams.has('v')) {
    videoId = parsed.searchParams.get('v') || '';
  } else if (segments[0] === 'shorts' && segments[1]) {
    videoId = segments[1];
    isShort = true;
  } else if (segments[0] === 'embed' && segments[1]) {
    videoId = segments[1];
  } else if (segments[0] === 'v' && segments[1]) {
    videoId = segments[1];
  }

  // Strip trailing query/punctuation if any accidentally slipped in
  videoId = videoId.trim();

  if (!VIDEO_ID_REGEX.test(videoId)) {
    throw new AppError({
      statusCode: 400,
      code: 'INVALID_YOUTUBE_URL',
      message: 'Could not find a valid YouTube video ID in that URL.',
      hint: 'Use a direct video link such as https://www.youtube.com/watch?v=VIDEO_ID, https://youtu.be/VIDEO_ID, or https://www.youtube.com/shorts/VIDEO_ID.',
    });
  }

  return {
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    isShort,
  };
}
