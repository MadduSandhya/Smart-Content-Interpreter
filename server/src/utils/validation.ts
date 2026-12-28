import { z } from 'zod';
import type { MindMapNode } from '../types/api.js';

export const summarizeRequestSchema = z.object({
  text: z
    .string({ error: 'Please provide some text to interpret.' })
    .transform((val) => val.trim()),
  title: z.string().trim().max(200).optional(),
  outputLanguage: z.string().trim().max(40).optional().default('auto'),
});

export const youtubeRequestSchema = z.object({
  url: z
    .string({ error: 'Please provide a YouTube video URL.' })
    .transform((val) => val.trim()),
  preferredLanguage: z.string().trim().max(12).optional(),
  outputLanguage: z.string().trim().max(40).optional().default('auto'),
});

// Recursive Zod schema for MindMapNode (bounded depth/size for safety)
const mindMapLeafSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  label: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400).optional(),
});

const mindMapBranchSchema = mindMapLeafSchema.extend({
  children: z.array(mindMapLeafSchema).max(12).optional().default([]),
});

export const rawMindMapSchema = mindMapLeafSchema.extend({
  children: z.array(mindMapBranchSchema).max(12).min(1),
});

export const aiNotesSchema = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(10).max(4000),
  simpleExplanation: z.string().trim().min(10).max(6000),
  keyPoints: z.array(z.string().trim().min(2).max(600)).min(2).max(20),
  detailedInsight: z.string().trim().min(10).max(8000),
  finalTakeaway: z.string().trim().min(5).max(1500),
  sourceLanguage: z.string().trim().min(2).max(60),
  outputLanguage: z.string().trim().min(2).max(60),
  mindMap: rawMindMapSchema,
});

export type ValidatedAiNotes = z.infer<typeof aiNotesSchema>;

/**
 * Ensures every mind map node has a unique deterministic ID.
 */
export function ensureMindMapIds(
  node: z.infer<typeof rawMindMapSchema>,
  prefix = 'node',
): MindMapNode {
  const assign = (
    current: { id?: string; label: string; description?: string; children?: Array<{ id?: string; label: string; description?: string; children?: unknown[] }> },
    pathId: string,
  ): MindMapNode => {
    const cleanId = current.id && /^[a-zA-Z0-9_-]+$/.test(current.id) ? current.id : pathId;
    const out: MindMapNode = {
      id: cleanId,
      label: current.label.trim(),
    };
    if (current.description && current.description.trim()) {
      out.description = current.description.trim();
    }
    if (Array.isArray(current.children) && current.children.length > 0) {
      out.children = current.children.map((child, idx) =>
        assign(
          child as { id?: string; label: string; description?: string; children?: Array<{ id?: string; label: string; description?: string }> },
          `${pathId}-${idx + 1}`,
        ),
      );
    }
    return out;
  };

  return assign(node, prefix);
}

/**
 * Safely strips optional markdown code fences before JSON parsing.
 */
export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}
