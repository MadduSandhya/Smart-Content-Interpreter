import type { GoogleGenAI } from '@google/genai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';
import { generateStructuredNotes } from '../services/geminiService.js';

const MOCK_NOTES_JSON = JSON.stringify({
  title: 'Cell Division Overview',
  summary:
    'Mitosis enables organisms to grow and repair tissue by dividing a single cell into two genetically identical daughter cells through prophase, metaphase, anaphase, and telophase.',
  simpleExplanation:
    'Mitosis is like photocopying a full book of instructions so both new cells receive an exact copy.',
  keyPoints: [
    'Produces two genetically identical cells',
    'Follows PMAT stages in order',
    'Essential for growth and tissue repair',
  ],
  detailedInsight:
    'Before mitosis begins, DNA replicates during interphase so each daughter cell inherits a complete chromosome set without losing genetic fidelity.',
  finalTakeaway: 'Mitosis keeps multicellular bodies growing and healing with exact genetic copies.',
  sourceLanguage: 'English',
  outputLanguage: 'English',
  mindMap: {
    label: 'Mitosis',
    children: [
      { label: 'Stages', children: [{ label: 'Prophase' }, { label: 'Metaphase' }] },
      { label: 'Purpose', children: [{ label: 'Growth' }, { label: 'Repair' }] },
    ],
  },
});

describe('generateStructuredNotes', () => {
  const originalKey = env.gemini.apiKey;

  afterEach(() => {
    env.gemini.apiKey = originalKey;
  });

  it('throws CONFIGURATION_REQUIRED when GEMINI_API_KEY is missing', async () => {
    env.gemini.apiKey = '';
    await expect(
      generateStructuredNotes({ text: 'Sample educational paragraph with enough words.' }),
    ).rejects.toMatchObject({ code: 'CONFIGURATION_REQUIRED', statusCode: 503 });
  });

  it('returns validated structured notes from mocked Gemini client', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: MOCK_NOTES_JSON });
    const mockClient = { models: { generateContent } } as unknown as GoogleGenAI;

    const result = await generateStructuredNotes(
      { text: 'Mitosis divides one cell into two identical cells.', outputLanguage: 'English' },
      mockClient,
    );

    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(result.notes.title).toBe('Cell Division Overview');
    expect(result.notes.mindMap.id).toBe('node');
    expect(result.wordCount).toBe(8);
  });

  it('retries once when the model returns malformed JSON', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: '{ broken json' })
      .mockResolvedValueOnce({ text: MOCK_NOTES_JSON });
    const mockClient = { models: { generateContent } } as unknown as GoogleGenAI;

    const result = await generateStructuredNotes(
      { text: 'Mitosis divides one cell into two identical cells.' },
      mockClient,
    );

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(result.notes.keyPoints).toHaveLength(3);
  });

  it('maps quota errors to QUOTA_EXCEEDED (429)', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED: quota exceeded'));
    const mockClient = { models: { generateContent } } as unknown as GoogleGenAI;

    await expect(
      generateStructuredNotes({ text: 'Some educational text here.' }, mockClient),
    ).rejects.toMatchObject({ code: 'QUOTA_EXCEEDED', statusCode: 429 });
  });
});
