export const SUPPORTED_OUTPUT_LANGUAGES = [
  { code: 'auto', label: 'Same as source (Auto)' },
  { code: 'English', label: 'English' },
  { code: 'Telugu', label: 'Telugu (తెలుగు)' },
  { code: 'Hindi', label: 'Hindi (हिन्दी)' },
  { code: 'Tamil', label: 'Tamil (தமிழ்)' },
  { code: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'Spanish', label: 'Spanish (Español)' },
  { code: 'French', label: 'French (Français)' },
  { code: 'German', label: 'German (Deutsch)' },
] as const;

export function normalizeOutputLanguage(raw?: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'auto') return 'auto';
  const matched = SUPPORTED_OUTPUT_LANGUAGES.find(
    (lang) =>
      lang.code.toLowerCase() === cleaned.toLowerCase() ||
      lang.label.toLowerCase() === cleaned.toLowerCase(),
  );
  if (matched) return matched.code;
  // Allow other valid human language names while restricting weird characters
  return cleaned.replace(/[^a-zA-Z0-9\s\-()]/g, '').slice(0, 40).trim() || 'auto';
}

export function isValidIsoLangCode(raw?: string): string | undefined {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned || cleaned === 'auto') return undefined;
  if (/^[a-z]{2,3}(-[a-z]{2,4})?$/.test(cleaned)) return cleaned;
  return undefined;
}
