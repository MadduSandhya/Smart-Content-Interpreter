import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { env, isGeminiConfigured } from '../config/env.js';
import { AppError } from '../errors/appError.js';
import type { InterpretedNotes } from '../types/api.js';
import { normalizeOutputLanguage } from '../utils/language.js';
import { chunkText, countWords, normalizeText } from '../utils/textChunker.js';
import {
  aiNotesSchema,
  ensureMindMapIds,
  extractJsonString,
} from '../utils/validation.js';

export interface SummarizeOptions {
  text: string;
  titleHint?: string;
  outputLanguage?: string;
  sourceLabel?: string;
}

export interface SummarizeResult {
  notes: InterpretedNotes;
  wordCount: number;
  charCount: number;
  chunkCount: number;
  model: string;
  wasTruncated: boolean;
}

const MIND_MAP_LEAF_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    label: { type: Type.STRING },
    description: { type: Type.STRING },
  },
  required: ['label'],
};

const MIND_MAP_BRANCH_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    label: { type: Type.STRING },
    description: { type: Type.STRING },
    children: {
      type: Type.ARRAY,
      items: MIND_MAP_LEAF_SCHEMA,
    },
  },
  required: ['label', 'children'],
};

const INTERPRETED_NOTES_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    simpleExplanation: { type: Type.STRING },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    detailedInsight: { type: Type.STRING },
    finalTakeaway: { type: Type.STRING },
    sourceLanguage: { type: Type.STRING },
    outputLanguage: { type: Type.STRING },
    mindMap: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        label: { type: Type.STRING },
        description: { type: Type.STRING },
        children: {
          type: Type.ARRAY,
          items: MIND_MAP_BRANCH_SCHEMA,
        },
      },
      required: ['label', 'children'],
    },
  },
  required: [
    'title',
    'summary',
    'simpleExplanation',
    'keyPoints',
    'detailedInsight',
    'finalTakeaway',
    'sourceLanguage',
    'outputLanguage',
    'mindMap',
  ],
};

function createGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new AppError({
      statusCode: 503,
      code: 'CONFIGURATION_REQUIRED',
      message: 'Google Gemini API is not configured yet.',
      hint: 'Set GEMINI_API_KEY in your server .env file (get a key at https://aistudio.google.com/apikey) and restart the backend.',
    });
  }
  return new GoogleGenAI({ apiKey: env.gemini.apiKey });
}

function mapGeminiError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('timeout') || lower.includes('abort')) {
    return new AppError({
      statusCode: 504,
      code: 'TIMEOUT',
      message: 'The AI summarization request timed out.',
      hint: 'Please try again, or shorten the submitted content.',
      cause: err,
    });
  }

  if (
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('401') ||
    lower.includes('unauthenticated')
  ) {
    return new AppError({
      statusCode: 502,
      code: 'INVALID_API_KEY',
      message: 'The configured Gemini API key is invalid or unauthorized.',
      hint: 'Check GEMINI_API_KEY in your server .env file and ensure it is active in Google AI Studio.',
      cause: err,
    });
  }

  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted')
  ) {
    return new AppError({
      statusCode: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'Gemini API quota or rate limit was exceeded.',
      hint: 'Please wait a short while and try again, or check your quota in Google AI Studio.',
      cause: err,
    });
  }

  if (lower.includes('safety') || lower.includes('blocked')) {
    return new AppError({
      statusCode: 422,
      code: 'AI_SERVICE_ERROR',
      message: 'The content could not be processed due to AI safety filters.',
      hint: 'Try reviewing or editing the submitted text.',
      cause: err,
    });
  }

  return new AppError({
    statusCode: 502,
    code: 'AI_SERVICE_ERROR',
    message: 'Could not generate study notes from the AI service right now.',
    hint: 'Please try again in a moment. If the issue persists, verify GEMINI_MODEL and network connectivity.',
    cause: err,
  });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini request timeout')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function buildLanguageInstruction(outputLanguage: string): string {
  if (outputLanguage === 'auto') {
    return 'Detect the primary language of the source content automatically and write all output fields (title, summary, simpleExplanation, keyPoints, detailedInsight, finalTakeaway, and mindMap labels/descriptions) in that SAME language. Set sourceLanguage and outputLanguage to the detected language name in English (e.g., "English", "Telugu", "Hindi").';
  }
  return `Detect the primary language of the source content automatically and set sourceLanguage to its name in English (e.g., "English", "Telugu", "Hindi"). Write ALL output fields (title, summary, simpleExplanation, keyPoints, detailedInsight, finalTakeaway, and mindMap labels/descriptions) clearly in ${outputLanguage}. Set outputLanguage to "${outputLanguage}".`;
}

function buildMainPrompt(content: string, options: { titleHint?: string; outputLanguage: string; sourceLabel?: string; isMergedChunks?: boolean }): string {
  const titleContext = options.titleHint ? `Known source title/filename: "${options.titleHint}"\n` : '';
  const sourceContext = options.sourceLabel ? `Source type: ${options.sourceLabel}\n` : '';
  const chunkNote = options.isMergedChunks
    ? 'Note: The text below is a structured set of condensed notes extracted sequentially from a long document. Synthesize them into one unified, coherent set of study notes without repeating points.\n'
    : '';

  return [
    'You are an expert educational tutor helping students understand complex content quickly and accurately.',
    'Analyze ONLY the information present in the provided source content.',
    'Do NOT invent facts, statistics, citations, or claims not grounded in the source.',
    buildLanguageInstruction(options.outputLanguage),
    '',
    'Produce a JSON object with these exact fields:',
    '- title: Clear, concise study title (if a known title is provided, preserve or cleanly refine it).',
    '- summary: A concise summary in approximately 4 to 6 sentences.',
    '- simpleExplanation: A beginner-friendly explanation using plain language and helpful framing strictly faithful to the source.',
    '- keyPoints: 5 to 10 crisp bullet points capturing the most important ideas (no leading bullet symbols).',
    '- detailedInsight: Deeper concepts, cause-and-effect relationships, context, and important connections from the source (2 to 4 well-structured paragraphs separated by blank lines).',
    '- finalTakeaway: A memorable 1 to 2 sentence conclusion expressing the core idea.',
    '- sourceLanguage: Detected source language name in English.',
    '- outputLanguage: Language used for the generated notes in English.',
    '- mindMap: A hierarchical concept map with:',
    '  - label: Central topic (short phrase)',
    '  - description: Optional one-line focus',
    '  - children: 3 to 6 major branches, each with a concise label, optional short description, and 2 to 4 child subtopics (label + optional short description).',
    '',
    titleContext + sourceContext + chunkNote,
    '=== SOURCE CONTENT START ===',
    content,
    '=== SOURCE CONTENT END ===',
  ].join('\n');
}

function buildChunkPrompt(chunk: string, index: number, total: number): string {
  return [
    `Extract the key facts, arguments, concepts, examples, and definitions from part ${index + 1} of ${total} of a longer educational document.`,
    'Stay strictly faithful to the text. Do not invent facts or add outside knowledge.',
    'Keep the output concise, clear, and well-organized as plain text notes in the same language as the source.',
    '',
    '=== CHUNK START ===',
    chunk,
    '=== CHUNK END ===',
  ].join('\n');
}

export function validateAndNormalizeNotes(rawText: string): InterpretedNotes {
  const jsonString = extractJsonString(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err) {
    throw new AppError({
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      message: 'The AI returned an unexpected response format. Please try generating again.',
      cause: err,
    });
  }

  const validation = aiNotesSchema.safeParse(parsed);
  if (!validation.success) {
    throw new AppError({
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      message: 'The AI response was missing required study note sections. Please try again.',
    });
  }

  const data = validation.data;
  return {
    title: data.title,
    summary: data.summary,
    simpleExplanation: data.simpleExplanation,
    keyPoints: data.keyPoints,
    detailedInsight: data.detailedInsight,
    finalTakeaway: data.finalTakeaway,
    sourceLanguage: data.sourceLanguage,
    outputLanguage: data.outputLanguage,
    mindMap: ensureMindMapIds(data.mindMap),
  };
}

/**
 * Generates structured learning notes and a mind map using the configured Gemini model.
 * Automatically handles long inputs safely using chunked map-reduce summarization.
 */
export async function generateStructuredNotes(
  options: SummarizeOptions,
  clientOverride?: GoogleGenAI,
): Promise<SummarizeResult> {
  const cleanedText = normalizeText(options.text);
  if (!cleanedText) {
    throw new AppError({
      statusCode: 400,
      code: 'EMPTY_CONTENT',
      message: 'Please provide some text content to summarize.',
    });
  }

  if (cleanedText.length > env.maxInputChars) {
    throw new AppError({
      statusCode: 413,
      code: 'CONTENT_TOO_LARGE',
      message: `Content is too long (${cleanedText.length.toLocaleString()} characters). Maximum allowed is ${env.maxInputChars.toLocaleString()} characters.`,
      hint: 'Please split the document into smaller sections and process them separately.',
    });
  }

  const wordCount = countWords(cleanedText);
  const outputLanguage = normalizeOutputLanguage(options.outputLanguage);
  const { chunks, wasTruncated } = chunkText(cleanedText);
  const ai = clientOverride || createGeminiClient();
  const model = env.gemini.model;

  let contentForSynthesis = cleanedText;
  if (chunks.length > 1) {
    try {
      const chunkSummaries: string[] = [];
      for (let i = 0; i < chunks.length; i += 1) {
        const chunkResponse = await withTimeout(
          ai.models.generateContent({
            model,
            contents: buildChunkPrompt(chunks[i]!, i, chunks.length),
          }),
          env.gemini.timeoutMs,
        );
        const chunkTextOut = (chunkResponse.text || '').trim();
        if (chunkTextOut) {
          chunkSummaries.push(`## Part ${i + 1}\n${chunkTextOut}`);
        }
      }
      if (chunkSummaries.length === 0) {
        throw new AppError({
          statusCode: 502,
          code: 'INVALID_AI_RESPONSE',
          message: 'Could not extract intermediate notes from the long document.',
        });
      }
      contentForSynthesis = chunkSummaries.join('\n\n');
    } catch (err) {
      throw mapGeminiError(err);
    }
  }

  const prompt = buildMainPrompt(contentForSynthesis, {
    titleHint: options.titleHint,
    outputLanguage,
    sourceLabel: options.sourceLabel,
    isMergedChunks: chunks.length > 1,
  });

  // Allow one automatic retry if the model emits malformed JSON
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: INTERPRETED_NOTES_RESPONSE_SCHEMA,
          },
        }),
        env.gemini.timeoutMs,
      );

      const rawOutput = (response.text || '').trim();
      if (!rawOutput) {
        throw new AppError({
          statusCode: 502,
          code: 'INVALID_AI_RESPONSE',
          message: 'The AI returned an empty response. Please try again.',
        });
      }

      const notes = validateAndNormalizeNotes(rawOutput);
      return {
        notes,
        wordCount,
        charCount: cleanedText.length,
        chunkCount: chunks.length,
        model,
        wasTruncated,
      };
    } catch (err) {
      lastError = err;
      const isParseRetryable =
        err instanceof AppError && err.code === 'INVALID_AI_RESPONSE' && attempt === 0;
      if (!isParseRetryable) {
        throw mapGeminiError(err);
      }
    }
  }

  throw mapGeminiError(lastError);
}
