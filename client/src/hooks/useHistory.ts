import { useCallback, useEffect, useState } from 'react';
import type { HistoryEntry, InterpretationResult } from '../types/content';

const STORAGE_KEY = 'sci_history_v1';
const MAX_HISTORY_ITEMS = 50;

function isValidHistoryEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<HistoryEntry>;
  if (typeof candidate.id !== 'string' || !candidate.result) return false;
  const notes = candidate.result.notes;
  const metadata = candidate.result.metadata;
  return Boolean(
    notes &&
      metadata &&
      typeof notes.title === 'string' &&
      typeof notes.summary === 'string' &&
      Array.isArray(notes.keyPoints) &&
      notes.mindMap &&
      typeof notes.mindMap.label === 'string' &&
      typeof metadata.sourceType === 'string' &&
      typeof metadata.processedAt === 'string',
  );
}

function loadHistorySafely(): { items: HistoryEntry[]; recovered: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], recovered: false };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { items: [], recovered: true };
    }
    const validItems = parsed.filter(isValidHistoryEntry).slice(0, MAX_HISTORY_ITEMS);
    const recovered = validItems.length !== parsed.length;
    if (recovered) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validItems));
    }
    return { items: validItems, recovered };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore secondary cleanup error
    }
    return { items: [], recovered: true };
  }
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    const { items, recovered } = loadHistorySafely();
    setHistory(items);
    if (recovered) {
      setStorageWarning(
        'Some corrupted local history data was safely cleared so the app continues working normally.',
      );
    }
  }, []);

  const persist = useCallback((entries: HistoryEntry[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Your browser storage is full or disabled. This note is visible now but could not be saved to History.',
      );
    }
  }, []);

  const addEntry = useCallback(
    (
      result: InterpretationResult,
      retryContext?: HistoryEntry['retryContext'],
    ): HistoryEntry => {
      // Never store API keys or large binary payloads in localStorage
      const safeRetryContext = retryContext
        ? {
            ...retryContext,
            text:
              retryContext.text && retryContext.text.length <= 25_000
                ? retryContext.text
                : undefined,
          }
        : undefined;

      const newEntry: HistoryEntry = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        result,
        retryContext: safeRetryContext,
      };

      setHistory((prev) => {
        const next = [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS);
        persist(next);
        return next;
      });

      return newEntry;
    },
    [persist],
  );

  const removeEntry = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      setStorageWarning(null);
    } catch {
      // Ignore storage error
    }
  }, []);

  return {
    history,
    storageWarning,
    dismissStorageWarning: () => setStorageWarning(null),
    addEntry,
    removeEntry,
    clearHistory,
  };
}
