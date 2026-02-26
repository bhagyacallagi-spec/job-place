import type { AnalysisResult } from './skillExtractor';
import { sanitizeAnalysisEntry, type StandardizedAnalysisEntry } from './schema';

const STORAGE_KEY = 'placement_readiness_history';
const CORRUPTED_KEY = 'placement_readiness_corrupted_count';

export interface HistoryLoadResult {
  entries: StandardizedAnalysisEntry[];
  corruptedCount: number;
  hasCorrupted: boolean;
}

export function saveAnalysis(result: AnalysisResult | StandardizedAnalysisEntry): void {
  const history = getHistory();
  history.unshift(result as StandardizedAnalysisEntry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

export function getHistory(): StandardizedAnalysisEntry[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    
    // Filter and sanitize entries
    const validEntries: StandardizedAnalysisEntry[] = [];
    let corruptedCount = 0;
    
    for (const entry of parsed) {
      const sanitized = sanitizeAnalysisEntry(entry);
      if (sanitized) {
        validEntries.push(sanitized);
      } else {
        corruptedCount++;
      }
    }
    
    // Store corrupted count for UI notification
    if (corruptedCount > 0) {
      localStorage.setItem(CORRUPTED_KEY, corruptedCount.toString());
    }
    
    return validEntries;
  } catch {
    return [];
  }
}

export function getHistoryWithStatus(): HistoryLoadResult {
  if (typeof window === 'undefined') {
    return { entries: [], corruptedCount: 0, hasCorrupted: false };
  }
  
  const stored = localStorage.getItem(STORAGE_KEY);
  const corruptedStored = localStorage.getItem(CORRUPTED_KEY);
  const previousCorrupted = parseInt(corruptedStored || '0', 10);
  
  if (!stored) {
    return { entries: [], corruptedCount: 0, hasCorrupted: false };
  }
  
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return { entries: [], corruptedCount: 0, hasCorrupted: false };
    }
    
    const validEntries: StandardizedAnalysisEntry[] = [];
    let corruptedCount = 0;
    
    for (const entry of parsed) {
      const sanitized = sanitizeAnalysisEntry(entry);
      if (sanitized) {
        validEntries.push(sanitized);
      } else {
        corruptedCount++;
      }
    }
    
    // Clear corrupted count after reading
    localStorage.removeItem(CORRUPTED_KEY);
    
    return {
      entries: validEntries,
      corruptedCount,
      hasCorrupted: corruptedCount > 0 || previousCorrupted > 0
    };
  } catch {
    return { entries: [], corruptedCount: 0, hasCorrupted: false };
  }
}

export function getAnalysisById(id: string): StandardizedAnalysisEntry | null {
  const history = getHistory();
  const entry = history.find(item => item.id === id);
  return entry || null;
}

export function updateAnalysis(updatedResult: StandardizedAnalysisEntry | AnalysisResult): void {
  const history = getHistory();
  const index = history.findIndex(item => item.id === updatedResult.id);
  if (index !== -1) {
    const entry = history[index];
    entry.skillConfidenceMap = updatedResult.skillConfidenceMap;
    // Use finalScore if available, otherwise compute from baseScore and confidence
    const baseScore = entry.baseScore || 0;
    let adjustment = 0;
    Object.values(updatedResult.skillConfidenceMap).forEach(confidence => {
      adjustment += confidence === 'know' ? 2 : -2;
    });
    entry.finalScore = Math.max(0, Math.min(100, baseScore + adjustment));
    entry.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }
}

export function deleteAnalysis(id: string): void {
  const history = getHistory().filter(item => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(CORRUPTED_KEY);
}
