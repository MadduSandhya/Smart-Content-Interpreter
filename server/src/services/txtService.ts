import { AppError } from '../errors/appError.js';
import { normalizeText } from '../utils/textChunker.js';

/**
 * Extracts and validates UTF-8 text from an uploaded .txt file buffer.
 */
export function extractTxtText(buffer: Buffer, fileName = 'document.txt'): string {
  if (!buffer || buffer.length === 0) {
    throw new AppError({
      statusCode: 400,
      code: 'EMPTY_CONTENT',
      message: `The file "${fileName}" is empty.`,
      hint: 'Please upload a TXT file containing readable text.',
    });
  }

  // Reject binary files masquerading as .txt by checking for excessive null bytes
  const sample = buffer.subarray(0, Math.min(4096, buffer.length));
  let nullBytes = 0;
  for (const byte of sample) {
    if (byte === 0) nullBytes += 1;
  }
  if (nullBytes > sample.length * 0.05) {
    throw new AppError({
      statusCode: 400,
      code: 'UNSUPPORTED_FILE_TYPE',
      message: `The file "${fileName}" appears to be binary rather than plain UTF-8 text.`,
      hint: 'Save the document as a UTF-8 encoded .txt file and try again.',
    });
  }

  let decoded: string;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    decoded = decoder.decode(buffer);
  } catch (err) {
    throw new AppError({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: `Unable to read "${fileName}" as UTF-8 text.`,
      cause: err,
    });
  }

  const cleaned = normalizeText(decoded);
  if (!cleaned) {
    throw new AppError({
      statusCode: 400,
      code: 'EMPTY_CONTENT',
      message: `The file "${fileName}" does not contain any readable text.`,
      hint: 'Upload a TXT file with study notes, articles, or lecture text.',
    });
  }

  return cleaned;
}
