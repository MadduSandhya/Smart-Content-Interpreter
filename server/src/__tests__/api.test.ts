import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { env } from '../config/env.js';

const app = createApp();

describe('Express API endpoints', () => {
  const originalGeminiKey = env.gemini.apiKey;
  const originalSupadataKey = env.youtube.supadataApiKey;

  afterEach(() => {
    env.gemini.apiKey = originalGeminiKey;
    env.youtube.supadataApiKey = originalSupadataKey;
  });

  it('GET /health returns status ok without exposing secrets', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
    expect(res.body.config).toBeDefined();
    expect(res.body.config.apiKey).toBeUndefined();
    expect(res.body.config.supadataApiKey).toBeUndefined();
  });

  it('GET /api/test returns endpoint manifest and supported languages', async () => {
    const res = await request(app).get('/api/test');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.endpoints).toContain('POST /api/process-youtube');
    expect(Array.isArray(res.body.supportedOutputLanguages)).toBe(true);
  });

  it('POST /api/summarize rejects empty content cleanly', async () => {
    const res = await request(app).post('/api/summarize').send({ text: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMPTY_CONTENT');
  });

  it('POST /api/summarize returns CONFIGURATION_REQUIRED when Gemini key is absent', async () => {
    env.gemini.apiKey = '';
    const res = await request(app)
      .post('/api/summarize')
      .send({ text: 'Thermodynamics describes relationships between heat, work, and energy.' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('CONFIGURATION_REQUIRED');
  });

  it('POST /api/process-file rejects missing files and unsupported extensions', async () => {
    const missing = await request(app).post('/api/process-file');
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('VALIDATION_ERROR');

    const unsupported = await request(app)
      .post('/api/process-file')
      .attach('file', Buffer.from('console.log(1)'), 'script.js');
    expect(unsupported.status).toBe(400);
    expect(unsupported.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');
  });

  it('POST /api/process-file rejects empty TXT file', async () => {
    const res = await request(app)
      .post('/api/process-file')
      .attach('file', Buffer.from('   '), 'empty.txt');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EMPTY_CONTENT');
  });

  it('POST /api/process-youtube validates invalid URLs and live streams', async () => {
    const invalid = await request(app)
      .post('/api/process-youtube')
      .send({ url: 'https://example.com/not-youtube' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('INVALID_YOUTUBE_URL');

    const live = await request(app)
      .post('/api/process-youtube')
      .send({ url: 'https://www.youtube.com/live/dQw4w9WgXcQ' });
    expect(live.status).toBe(400);
    expect(live.body.error.code).toBe('LIVE_STREAM_UNSUPPORTED');
  });

  it('POST /api/process-youtube returns CONFIGURATION_REQUIRED without Supadata key', async () => {
    env.youtube.supadataApiKey = '';
    const res = await request(app)
      .post('/api/process-youtube')
      .send({ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('CONFIGURATION_REQUIRED');
  });

  it('returns sanitized 404 JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('handles malformed JSON cleanly without exposing stack traces', async () => {
    const res = await request(app)
      .post('/api/summarize')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.stack).toBeUndefined();
  });
});
