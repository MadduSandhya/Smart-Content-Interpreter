import type {
  ApiErrorPayload,
  ApiTestResponse,
  InterpretationResult,
} from '../types/content';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ClientApiError extends Error {
  public readonly code: string;
  public readonly hint?: string;
  public readonly status?: number;

  constructor(payload: ApiErrorPayload, status?: number) {
    super(payload.message);
    this.name = 'ClientApiError';
    this.code = payload.code;
    this.hint = payload.hint;
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit,
  timeoutMs = 95_000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ClientApiError({
        code: 'TIMEOUT',
        message: 'The request took too long to finish.',
        hint: 'Please try again or submit a shorter document.',
      });
    }
    throw new ClientApiError({
      code: 'NETWORK_ERROR',
      message: 'Could not connect to the Smart Content Interpreter server.',
      hint: 'Make sure the backend server is running and check your internet connection.',
    });
  } finally {
    clearTimeout(timer);
  }

  let body: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const errorObj = (body as { error?: ApiErrorPayload } | null)?.error;
    if (errorObj && typeof errorObj.message === 'string') {
      throw new ClientApiError(errorObj, response.status);
    }
    throw new ClientApiError(
      {
        code: 'SERVER_ERROR',
        message:
          response.status >= 500
            ? 'The server encountered an unexpected issue. Please try again shortly.'
            : 'The request could not be completed. Please review your input and try again.',
      },
      response.status,
    );
  }

  return body as T;
}

export async function fetchApiStatus(): Promise<ApiTestResponse> {
  return requestJson<ApiTestResponse>('/api/test', { method: 'GET' }, 10_000);
}

export async function summarizeDirectText(params: {
  text: string;
  title?: string;
  outputLanguage: string;
}): Promise<InterpretationResult> {
  const res = await requestJson<{ success: true; data: InterpretationResult }>(
    '/api/summarize',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
  );
  return res.data;
}

export async function processUploadedFile(params: {
  file: File;
  outputLanguage: string;
}): Promise<InterpretationResult> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('outputLanguage', params.outputLanguage);

  const res = await requestJson<{ success: true; data: InterpretationResult }>(
    '/api/process-file',
    {
      method: 'POST',
      body: formData,
    },
    120_000,
  );
  return res.data;
}

export async function processYouTubeUrl(params: {
  url: string;
  preferredLanguage?: string;
  outputLanguage: string;
}): Promise<InterpretationResult> {
  const res = await requestJson<{ success: true; data: InterpretationResult }>(
    '/api/process-youtube',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    },
    120_000,
  );
  return res.data;
}
