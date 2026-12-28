import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../errors/appError.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'application/x-pdf',
  'application/octet-stream', // some browsers/clients send generic mime for .txt/.pdf
]);

export const uploadSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
  fileFilter(_req, file, callback) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return callback(
        new AppError({
          statusCode: 400,
          code: 'UNSUPPORTED_FILE_TYPE',
          message: 'Only PDF (.pdf) and plain text (.txt) files are supported.',
          hint: 'Convert your document to PDF or TXT and try uploading again.',
        }),
      );
    }

    if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
      return callback(
        new AppError({
          statusCode: 400,
          code: 'UNSUPPORTED_FILE_TYPE',
          message: 'The uploaded file type does not match a supported PDF or TXT file.',
          hint: 'Please upload a valid .pdf or .txt document.',
        }),
      );
    }

    callback(null, true);
  },
}).single('file');
