import { describe, expect, it } from 'vitest';
import { chunkText, countWords, normalizeText } from '../utils/textChunker.js';

describe('textChunker', () => {
  it('normalizes BOM, CRLF, null bytes, and excessive blank lines', () => {
    const raw = '\uFEFFHello\r\n\r\n\r\n\r\nworld\u0000!   \nLine 2';
    expect(normalizeText(raw)).toBe('Hello\n\nworld!\nLine 2');
  });

  it('counts words accurately including Unicode scripts', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('One two   three\nfour')).toBe(4);
    expect(countWords('నమస్కారం విద్యార్థులారా ఇది తెలుగు')).toBe(4);
  });

  it('returns a single chunk when text fits within maxSinglePassChars', () => {
    const result = chunkText('Short educational note about photosynthesis.', {
      maxSinglePassChars: 200,
    });
    expect(result.chunks).toHaveLength(1);
    expect(result.wasTruncated).toBe(false);
  });

  it('splits long text into overlapping chunks preferring boundaries', () => {
    const paragraph = 'Photosynthesis converts sunlight into chemical energy stored in glucose. ';
    const longText = `${paragraph.repeat(20)}\n\n${paragraph.repeat(20)}`;
    const result = chunkText(longText, {
      maxSinglePassChars: 400,
      chunkSizeChars: 500,
      overlapChars: 80,
      maxChunks: 10,
    });
    expect(result.chunks.length).toBeGreaterThan(2);
    expect(result.wasTruncated).toBe(false);
  });

  it('flags truncation when maxChunks is exceeded', () => {
    const huge = 'Word '.repeat(1000);
    const result = chunkText(huge, {
      maxSinglePassChars: 100,
      chunkSizeChars: 200,
      overlapChars: 20,
      maxChunks: 3,
    });
    expect(result.chunks).toHaveLength(3);
    expect(result.wasTruncated).toBe(true);
  });
});
