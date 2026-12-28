import { describe, expect, it } from 'vitest';
import {
  aiNotesSchema,
  ensureMindMapIds,
  extractJsonString,
} from '../utils/validation.js';
import { validateAndNormalizeNotes } from '../services/geminiService.js';

const validPayload = {
  title: 'Photosynthesis Basics',
  summary:
    'Photosynthesis is the process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen. It occurs inside chloroplasts using chlorophyll pigments.',
  simpleExplanation:
    'Think of a plant leaf like a solar-powered kitchen. It takes in sunlight, water, and air to cook its own sugar food and releases oxygen.',
  keyPoints: [
    'Occurs inside chloroplasts containing chlorophyll',
    'Uses sunlight, water (H2O), and carbon dioxide (CO2)',
    'Produces glucose for energy and releases oxygen (O2)',
  ],
  detailedInsight:
    'Photosynthesis operates in two main stages: light-dependent reactions inside thylakoid membranes and the light-independent Calvin cycle inside the stroma.',
  finalTakeaway: 'Plants convert solar energy into chemical energy that sustains most life on Earth.',
  sourceLanguage: 'English',
  outputLanguage: 'English',
  mindMap: {
    label: 'Photosynthesis',
    children: [
      {
        label: 'Inputs',
        children: [{ label: 'Sunlight' }, { label: 'Water & CO2' }],
      },
      {
        label: 'Outputs',
        children: [{ label: 'Glucose' }, { label: 'Oxygen' }],
      },
    ],
  },
};

describe('validation utilities', () => {
  it('strips markdown code fences before extracting JSON', () => {
    const fenced = '```json\n{"hello":"world"}\n```';
    expect(extractJsonString(fenced)).toBe('{"hello":"world"}');
  });

  it('validates complete structured notes and assigns deterministic mind map IDs', () => {
    const parsed = aiNotesSchema.parse(validPayload);
    const withIds = ensureMindMapIds(parsed.mindMap);
    expect(withIds.id).toBe('node');
    expect(withIds.children?.[0]?.id).toBe('node-1');
    expect(withIds.children?.[0]?.children?.[1]?.id).toBe('node-1-2');
  });

  it('validateAndNormalizeNotes rejects invalid JSON and missing fields', () => {
    expect(() => validateAndNormalizeNotes('not valid json')).toThrow();
    expect(() =>
      validateAndNormalizeNotes(JSON.stringify({ title: 'Incomplete only' })),
    ).toThrow();
  });

  it('validateAndNormalizeNotes accepts fenced valid JSON output', () => {
    const notes = validateAndNormalizeNotes(`\`\`\`json\n${JSON.stringify(validPayload)}\n\`\`\``);
    expect(notes.title).toBe('Photosynthesis Basics');
    expect(notes.mindMap.children?.length).toBe(2);
  });
});
