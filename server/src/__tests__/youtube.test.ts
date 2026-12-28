import { describe, expect, it } from 'vitest';
import { AppError } from '../errors/appError.js';
import { parseYouTubeUrl } from '../utils/youtube.js';

describe('parseYouTubeUrl', () => {
  it('parses standard watch URLs', () => {
    const result = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s');
    expect(result.videoId).toBe('dQw4w9WgXcQ');
    expect(result.canonicalUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(result.isShort).toBe(false);
  });

  it('parses mobile watch URLs without protocol', () => {
    const result = parseYouTubeUrl('m.youtube.com/watch?v=abcDEF_1234');
    expect(result.videoId).toBe('abcDEF_1234');
  });

  it('parses youtu.be short URLs', () => {
    const result = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?si=test');
    expect(result.videoId).toBe('dQw4w9WgXcQ');
    expect(result.canonicalUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('parses YouTube Shorts URLs', () => {
    const result = parseYouTubeUrl('https://www.youtube.com/shorts/abcdefghijk');
    expect(result.videoId).toBe('abcdefghijk');
    expect(result.isShort).toBe(true);
  });

  it('parses embed URLs', () => {
    const result = parseYouTubeUrl('https://www.youtube.com/embed/12345678901');
    expect(result.videoId).toBe('12345678901');
  });

  it('rejects live stream URLs with LIVE_STREAM_UNSUPPORTED', () => {
    expect(() => parseYouTubeUrl('https://www.youtube.com/live/dQw4w9WgXcQ')).toThrow(AppError);
    try {
      parseYouTubeUrl('https://www.youtube.com/live/dQw4w9WgXcQ');
    } catch (err) {
      expect((err as AppError).code).toBe('LIVE_STREAM_UNSUPPORTED');
    }
  });

  it('rejects non-YouTube domains', () => {
    expect(() => parseYouTubeUrl('https://vimeo.com/123456789')).toThrow(AppError);
    expect(() => parseYouTubeUrl('https://evil-youtube.com/watch?v=dQw4w9WgXcQ')).toThrow(AppError);
  });

  it('rejects empty input, playlists without video ID, and malformed IDs', () => {
    expect(() => parseYouTubeUrl('')).toThrow(AppError);
    expect(() => parseYouTubeUrl('https://www.youtube.com/playlist?list=PL12345')).toThrow(AppError);
    expect(() => parseYouTubeUrl('https://www.youtube.com/watch?v=short')).toThrow(AppError);
  });
});
