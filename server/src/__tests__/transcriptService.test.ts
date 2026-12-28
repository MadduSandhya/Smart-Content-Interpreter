import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';
import { fetchYouTubeTranscript } from '../services/transcriptService.js';

describe('fetchYouTubeTranscript', () => {
  const originalKey = env.youtube.supadataApiKey;

  afterEach(() => {
    env.youtube.supadataApiKey = originalKey;
    vi.restoreAllMocks();
  });

  it('returns CONFIGURATION_REQUIRED when SUPADATA_API_KEY is missing', async () => {
    env.youtube.supadataApiKey = '';
    await expect(
      fetchYouTubeTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).rejects.toMatchObject({ code: 'CONFIGURATION_REQUIRED', statusCode: 503 });
  });

  it('retrieves transcript text and oEmbed metadata on HTTP 200', async () => {
    env.youtube.supadataApiKey = 'test-supadata-key';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('supadata.ai')) {
        return new Response(
          JSON.stringify({
            content: 'Welcome to this physics lecture on Newton laws of motion.',
            lang: 'en',
            availableLangs: ['en', 'hi'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ title: 'Newton Laws Lecture', author_name: 'Physics Academy' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const result = await fetchYouTubeTranscript('https://youtu.be/dQw4w9WgXcQ', 'en');
    expect(fetchSpy).toHaveBeenCalled();
    expect(result.videoId).toBe('dQw4w9WgXcQ');
    expect(result.title).toBe('Newton Laws Lecture');
    expect(result.channelName).toBe('Physics Academy');
    expect(result.transcriptLanguage).toBe('en');
    expect(result.availableLanguages).toEqual(['en', 'hi']);
    expect(result.transcript).toContain('Newton laws');
  });

  it('maps HTTP 206 to NO_TRANSCRIPT_AVAILABLE', async () => {
    env.youtube.supadataApiKey = 'test-supadata-key';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('supadata.ai')) {
        return new Response('', { status: 206 });
      }
      return new Response('{}', { status: 404 });
    });

    await expect(
      fetchYouTubeTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).rejects.toMatchObject({ code: 'NO_TRANSCRIPT_AVAILABLE', statusCode: 422 });
  });

  it('maps HTTP 403 to VIDEO_RESTRICTED and HTTP 429 to TRANSCRIPT_QUOTA_EXCEEDED', async () => {
    env.youtube.supadataApiKey = 'test-supadata-key';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('supadata.ai')) {
        return new Response('forbidden', { status: 403 });
      }
      return new Response('{}', { status: 404 });
    });
    await expect(
      fetchYouTubeTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).rejects.toMatchObject({ code: 'VIDEO_RESTRICTED' });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('supadata.ai')) {
        return new Response('rate limit', { status: 429 });
      }
      return new Response('{}', { status: 404 });
    });
    await expect(
      fetchYouTubeTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    ).rejects.toMatchObject({ code: 'TRANSCRIPT_QUOTA_EXCEEDED', statusCode: 429 });
  });

  it('supports Supadata HTTP 202 async job polling', async () => {
    env.youtube.supadataApiKey = 'test-supadata-key';
    let polls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/transcript/job-123')) {
        polls += 1;
        return new Response(
          JSON.stringify({
            status: 'completed',
            content: [{ text: 'First line.' }, { text: 'Second line.' }],
            lang: 'en',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('supadata.ai')) {
        return new Response(JSON.stringify({ jobId: 'job-123' }), {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 404 });
    });

    const result = await fetchYouTubeTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(polls).toBe(1);
    expect(result.transcript).toBe('First line. Second line.');
  });
});
