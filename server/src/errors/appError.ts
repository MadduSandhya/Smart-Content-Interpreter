import type { ErrorCode } from '../types/api.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly hint?: string;
  public readonly expose: boolean;

  constructor(options: {
    statusCode: number;
    code: ErrorCode;
    message: string;
    hint?: string;
    expose?: boolean;
    cause?: unknown;
  }) {
    super(options.message, options.cause ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.hint = options.hint;
    this.expose = options.expose ?? true;
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
