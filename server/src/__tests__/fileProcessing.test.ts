import { describe, expect, it } from 'vitest';
import { AppError } from '../errors/appError.js';
import { extractPdfText } from '../services/pdfService.js';
import { extractTxtText } from '../services/txtService.js';

/**
 * Generates a minimal valid single-page PDF containing the given ASCII text.
 */
function buildMinimalPdfBuffer(text: string): Buffer {
  const escaped = text.replace(/([()\\])/g, '\\$1');
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, 'ascii');
}

describe('extractTxtText', () => {
  it('extracts UTF-8 text including Telugu and Hindi scripts', () => {
    const sample = 'Hello students! నమస్కారం విద్యార్థులారా. नमस्ते छात्रों।';
    const text = extractTxtText(Buffer.from(sample, 'utf-8'), 'multilingual.txt');
    expect(text).toContain('Hello students!');
    expect(text).toContain('నమస్కారం');
    expect(text).toContain('नमस्ते');
  });

  it('rejects empty or whitespace-only TXT files', () => {
    expect(() => extractTxtText(Buffer.alloc(0), 'empty.txt')).toThrow(AppError);
    expect(() => extractTxtText(Buffer.from('   \n\t  '), 'spaces.txt')).toThrow(AppError);
  });

  it('rejects binary buffers masquerading as TXT', () => {
    const binary = Buffer.alloc(200, 0);
    expect(() => extractTxtText(binary, 'fake.txt')).toThrow(AppError);
  });
});

describe('extractPdfText', () => {
  it('extracts text and page count from a valid minimal PDF', async () => {
    const buffer = buildMinimalPdfBuffer('Smart Content Interpreter PDF extraction test passed successfully.');
    const result = await extractPdfText(buffer, 'lesson.pdf');
    expect(result.pageCount).toBe(1);
    expect(result.text).toContain('Smart Content Interpreter');
  });

  it('rejects empty PDF buffers', async () => {
    await expect(extractPdfText(Buffer.alloc(0), 'empty.pdf')).rejects.toThrow(AppError);
  });

  it('rejects non-PDF / corrupted bytes', async () => {
    await expect(
      extractPdfText(Buffer.from('not a pdf at all'), 'broken.pdf'),
    ).rejects.toMatchObject({ code: 'CORRUPTED_PDF' });
  });

  it('detects image-only / blank text PDFs as SCANNED_PDF', async () => {
    const blankPdf = buildMinimalPdfBuffer('   ');
    await expect(extractPdfText(blankPdf, 'scanned.pdf')).rejects.toMatchObject({
      code: 'SCANNED_PDF',
    });
  });
});
