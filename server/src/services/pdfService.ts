import { PDFParse } from 'pdf-parse';
import { AppError } from '../errors/appError.js';
import { normalizeText } from '../utils/textChunker.js';

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
}

const PDF_MAGIC_BYTES = Buffer.from('%PDF-', 'ascii');

/**
 * Extracts readable text from a PDF buffer using pdf-parse v2.
 * Detects invalid/corrupted files, password-protected PDFs, and scanned/image-only PDFs.
 */
export async function extractPdfText(buffer: Buffer, fileName = 'document.pdf'): Promise<PdfExtractionResult> {
  if (!buffer || buffer.length === 0) {
    throw new AppError({
      statusCode: 400,
      code: 'EMPTY_CONTENT',
      message: `The file "${fileName}" is empty.`,
      hint: 'Please upload a PDF file that contains readable text.',
    });
  }

  // Verify PDF magic header somewhere in the first 1024 bytes (per PDF spec)
  const headerSlice = buffer.subarray(0, Math.min(1024, buffer.length));
  if (!headerSlice.includes(PDF_MAGIC_BYTES)) {
    throw new AppError({
      statusCode: 400,
      code: 'CORRUPTED_PDF',
      message: `The file "${fileName}" does not appear to be a valid PDF document.`,
      hint: 'Make sure the file is not corrupted or renamed from another format.',
    });
  }

  let parser: PDFParse | null = null;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const pageCount = result.total || result.pages?.length || 0;
    const rawPageText = Array.isArray(result.pages)
      ? result.pages.map((page) => page.text || '').join('\n\n')
      : (result.text || '').replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '');
    const cleanedText = normalizeText(rawPageText);

    if (!cleanedText || cleanedText.length < 10) {
      throw new AppError({
        statusCode: 422,
        code: 'SCANNED_PDF',
        message: 'No readable text could be extracted from this PDF.',
        hint: 'This looks like a scanned or image-only PDF. Try running OCR on it first or paste the text directly.',
      });
    }

    return {
      text: cleanedText,
      pageCount,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;

    const errName = err instanceof Error ? err.name : '';
    const errMsg = err instanceof Error ? err.message.toLowerCase() : '';

    if (errName === 'PasswordException' || errMsg.includes('password')) {
      throw new AppError({
        statusCode: 422,
        code: 'CORRUPTED_PDF',
        message: 'This PDF is password-protected and cannot be read.',
        hint: 'Remove the password protection before uploading, or paste the text directly.',
        cause: err,
      });
    }

    throw new AppError({
      statusCode: 422,
      code: 'CORRUPTED_PDF',
      message: `We could not parse "${fileName}". The PDF may be corrupted or use an unsupported structure.`,
      hint: 'Try re-exporting the PDF from your viewer or uploading a TXT copy.',
      cause: err,
    });
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {
        // Ignore cleanup errors on already-failed parsers
      });
    }
  }
}
