export const DEFAULT_MAX_SINGLE_PASS_CHARS = 60_000;
export const DEFAULT_CHUNK_SIZE_CHARS = 45_000;
export const DEFAULT_CHUNK_OVERLAP_CHARS = 1_500;
export const DEFAULT_MAX_CHUNKS = 10;

export function normalizeText(text: string): string {
  return text
    .replace(/\uFEFF/g, '') // strip UTF-8 BOM
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u0000/g, '') // strip null bytes
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export interface ChunkOptions {
  maxSinglePassChars?: number;
  chunkSizeChars?: number;
  overlapChars?: number;
  maxChunks?: number;
}

export interface ChunkResult {
  chunks: string[];
  wasTruncated: boolean;
}

/**
 * Splits long text into overlapping chunks preferring paragraph and sentence boundaries.
 * Returns a single chunk when the input fits comfortably within `maxSinglePassChars`.
 */
export function chunkText(rawText: string, options: ChunkOptions = {}): ChunkResult {
  const text = normalizeText(rawText);
  if (!text) return { chunks: [], wasTruncated: false };

  const maxSinglePassChars = options.maxSinglePassChars ?? DEFAULT_MAX_SINGLE_PASS_CHARS;
  const chunkSizeChars = options.chunkSizeChars ?? DEFAULT_CHUNK_SIZE_CHARS;
  const overlapChars = Math.min(
    options.overlapChars ?? DEFAULT_CHUNK_OVERLAP_CHARS,
    Math.floor(chunkSizeChars / 4),
  );
  const maxChunks = options.maxChunks ?? DEFAULT_MAX_CHUNKS;

  if (text.length <= maxSinglePassChars) {
    return { chunks: [text], wasTruncated: false };
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length && chunks.length < maxChunks) {
    const targetEnd = Math.min(start + chunkSizeChars, text.length);
    let end = targetEnd;

    if (targetEnd < text.length) {
      const searchFloor = start + Math.floor(chunkSizeChars * 0.65);
      const windowSlice = text.slice(searchFloor, targetEnd);

      const lastParagraph = windowSlice.lastIndexOf('\n\n');
      const lastLine = windowSlice.lastIndexOf('\n');
      const lastSentence = Math.max(
        windowSlice.lastIndexOf('. '),
        windowSlice.lastIndexOf('! '),
        windowSlice.lastIndexOf('? '),
        windowSlice.lastIndexOf('। '), // Devanagari danda
      );
      const lastSpace = windowSlice.lastIndexOf(' ');

      if (lastParagraph >= 0) {
        end = searchFloor + lastParagraph + 2;
      } else if (lastSentence >= 0) {
        end = searchFloor + lastSentence + 2;
      } else if (lastLine >= 0) {
        end = searchFloor + lastLine + 1;
      } else if (lastSpace >= 0) {
        end = searchFloor + lastSpace + 1;
      }
    }

    const piece = text.slice(start, end).trim();
    if (piece) chunks.push(piece);

    if (end >= text.length) break;
    const nextStart = Math.max(end - overlapChars, start + 1);
    start = nextStart;
  }

  const wasTruncated = start < text.length && chunks.length >= maxChunks;
  return { chunks, wasTruncated };
}
