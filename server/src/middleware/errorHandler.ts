import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { isAppError } from '../errors/appError.js';
import type { ApiErrorResponse } from '../types/api.js';

export function notFoundHandler(_req: Request, res: Response<ApiErrorResponse>): void {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API endpoint was not found.',
    },
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  if (isAppError(err)) {
    if (err.statusCode >= 500 && process.env.NODE_ENV !== 'test') {
      console.error(`[AppError] ${err.code}: ${err.message}`);
    }
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.expose ? err.message : 'Something went wrong while processing your request.',
        ...(err.hint ? { hint: err.hint } : {}),
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMB = Math.round((env.maxFileSizeBytes / (1024 * 1024)) * 10) / 10;
      res.status(413).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: `This file exceeds the maximum allowed size of ${maxMB} MB.`,
          hint: 'Compress the PDF or split it into smaller parts before uploading.',
        },
      });
      return;
    }
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Could not process the uploaded file. Please try again with a single PDF or TXT file.',
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: firstIssue?.message || 'Invalid request data.',
      },
    });
    return;
  }

  // Handle malformed JSON body or body-parser payload limit
  if (typeof err === 'object' && err !== null) {
    const parserErr = err as { type?: string; status?: number };
    if (parserErr.type === 'entity.too.large' || parserErr.status === 413) {
      res.status(413).json({
        success: false,
        error: {
          code: 'CONTENT_TOO_LARGE',
          message: 'The submitted content is too large for a single request.',
          hint: 'Try pasting a shorter excerpt or uploading the document as a file.',
        },
      });
      return;
    }
    if (parserErr.type === 'entity.parse.failed') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid JSON request payload.',
        },
      });
      return;
    }
  }

  if (process.env.NODE_ENV !== 'test') {
    const safeMsg = err instanceof Error ? err.message : 'Unknown error';
    console.error(`[UnhandledError] ${safeMsg}`);
  }

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred. Please try again shortly.',
    },
  });
}
