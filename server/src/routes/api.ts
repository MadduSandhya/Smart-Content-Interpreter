import path from 'node:path';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { getPublicConfigStatus } from '../config/env.js';
import { AppError } from '../errors/appError.js';
import { uploadSingleFile } from '../middleware/upload.js';
import { generateStructuredNotes } from '../services/geminiService.js';
import { extractPdfText } from '../services/pdfService.js';
import { fetchYouTubeTranscript } from '../services/transcriptService.js';
import { extractTxtText } from '../services/txtService.js';
import type { InterpretationResponse } from '../types/api.js';
import { SUPPORTED_OUTPUT_LANGUAGES } from '../utils/language.js';
import { summarizeRequestSchema, youtubeRequestSchema } from '../utils/validation.js';

export const apiRouter = Router();

/**
 * GET /api/test
 * Diagnostic endpoint confirming backend API connectivity and configuration readiness.
 * Never returns secret API keys.
 */
apiRouter.get('/test', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Smart Content Interpreter API is running properly.',
    endpoints: [
      'GET /health',
      'GET /api/test',
      'POST /api/summarize',
      'POST /api/process-file',
      'POST /api/process-youtube',
    ],
    supportedOutputLanguages: SUPPORTED_OUTPUT_LANGUAGES,
    config: getPublicConfigStatus(),
    timestamp: new Date().toISOString(),
  });
});

/**
 * POST /api/summarize
 * Summarizes direct text input into structured learning notes + mind map.
 */
apiRouter.post('/summarize', async (req: Request, res: Response<InterpretationResponse>, next: NextFunction) => {
  try {
    const parsed = summarizeRequestSchema.parse(req.body ?? {});
    if (!parsed.text) {
      throw new AppError({
        statusCode: 400,
        code: 'EMPTY_CONTENT',
        message: 'Please paste or type some content before generating notes.',
      });
    }

    const result = await generateStructuredNotes({
      text: parsed.text,
      titleHint: parsed.title || undefined,
      outputLanguage: parsed.outputLanguage,
      sourceLabel: 'Direct text input',
    });

    res.status(200).json({
      success: true,
      data: {
        notes: result.notes,
        metadata: {
          sourceType: 'text',
          title: parsed.title || result.notes.title,
          wordCount: result.wordCount,
          charCount: result.charCount,
          chunkCount: result.chunkCount,
          processedAt: new Date().toISOString(),
          model: result.model,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/process-file
 * Handles PDF and TXT file uploads (max 10 MB), extracts text, and generates structured notes.
 */
apiRouter.post('/process-file', (req: Request, res: Response<InterpretationResponse>, next: NextFunction) => {
  uploadSingleFile(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      next(uploadErr);
      return;
    }

    try {
      const file = req.file;
      if (!file) {
        throw new AppError({
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Please select a PDF (.pdf) or TXT (.txt) file to upload.',
        });
      }

      const originalName = path.basename(file.originalname || 'document');
      const ext = path.extname(originalName).toLowerCase();
      const outputLanguage =
        typeof req.body?.outputLanguage === 'string' ? req.body.outputLanguage : 'auto';
      const baseTitle = path.basename(originalName, ext).replace(/[-_]+/g, ' ').trim();

      let extractedText = '';
      let pageCount: number | undefined;
      let sourceType: 'pdf' | 'txt' = 'txt';

      if (ext === '.pdf') {
        sourceType = 'pdf';
        const pdfResult = await extractPdfText(file.buffer, originalName);
        extractedText = pdfResult.text;
        pageCount = pdfResult.pageCount;
      } else if (ext === '.txt') {
        sourceType = 'txt';
        extractedText = extractTxtText(file.buffer, originalName);
      } else {
        throw new AppError({
          statusCode: 400,
          code: 'UNSUPPORTED_FILE_TYPE',
          message: 'Only PDF (.pdf) and plain text (.txt) files are supported.',
        });
      }

      const result = await generateStructuredNotes({
        text: extractedText,
        titleHint: baseTitle || originalName,
        outputLanguage,
        sourceLabel: sourceType === 'pdf' ? `PDF document (${originalName})` : `TXT file (${originalName})`,
      });

      res.status(200).json({
        success: true,
        data: {
          notes: result.notes,
          metadata: {
            sourceType,
            title: result.notes.title || baseTitle || originalName,
            fileName: originalName,
            ...(pageCount ? { pageCount } : {}),
            wordCount: result.wordCount,
            charCount: result.charCount,
            chunkCount: result.chunkCount,
            processedAt: new Date().toISOString(),
            model: result.model,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  });
});

/**
 * POST /api/process-youtube
 * Validates a YouTube URL, fetches transcript via the configured provider, and generates notes.
 */
apiRouter.post('/process-youtube', async (req: Request, res: Response<InterpretationResponse>, next: NextFunction) => {
  try {
    const parsed = youtubeRequestSchema.parse(req.body ?? {});

    const transcriptData = await fetchYouTubeTranscript(
      parsed.url,
      parsed.preferredLanguage,
    );

    const result = await generateStructuredNotes({
      text: transcriptData.transcript,
      titleHint: transcriptData.title,
      outputLanguage: parsed.outputLanguage,
      sourceLabel: 'YouTube video transcript',
    });

    res.status(200).json({
      success: true,
      data: {
        notes: {
          ...result.notes,
          title: transcriptData.title.startsWith('YouTube Video (')
            ? result.notes.title
            : transcriptData.title,
        },
        metadata: {
          sourceType: 'youtube',
          title: transcriptData.title.startsWith('YouTube Video (')
            ? result.notes.title
            : transcriptData.title,
          videoId: transcriptData.videoId,
          videoUrl: transcriptData.canonicalUrl,
          ...(transcriptData.channelName ? { channelName: transcriptData.channelName } : {}),
          transcriptLanguage: transcriptData.transcriptLanguage,
          availableLanguages: transcriptData.availableLanguages,
          wordCount: result.wordCount,
          charCount: result.charCount,
          chunkCount: result.chunkCount,
          processedAt: new Date().toISOString(),
          model: result.model,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
