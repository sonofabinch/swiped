import { CellValue, Difficulty, SudokuPuzzle } from './sudoku';

export interface SudokuSettings {
  soundEnabled: boolean;
  showNumbers: boolean;
  highlightMatches: boolean;
}

export interface DifficultyRecord {
  solvedCount: number;
  bestTimeSec: number | null;
}

export interface SavedSession {
  puzzle: SudokuPuzzle;
  board: CellValue[][];
  notes: number[][][]; // 9x9 array of candidate tier numbers
  elapsedSec: number;
  hintsLeft: number;
}

const SETTINGS_KEY = 'swipe_sudoku_settings_v1';
const RECORDS_KEY = 'swipe_sudoku_records_v1';
const SESSION_KEY = 'swipe_sudoku_session_v1';

export const DEFAULT_SETTINGS: SudokuSettings = {
  soundEnabled: true,
  showNumbers: false,
  highlightMatches: true,
};

export function loadSettings(): SudokuSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: SudokuSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadRecords(): Record<Difficulty, DifficultyRecord> {
  const empty: Record<Difficulty, DifficultyRecord> = {
    mansion: { solvedCount: 0, bestTimeSec: null },
    museum: { solvedCount: 0, bestTimeSec: null },
    vault: { solvedCount: 0, bestTimeSec: null },
  };
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      mansion: { ...empty.mansion, ...(parsed.mansion ?? {}) },
      museum: { ...empty.museum, ...(parsed.museum ?? {}) },
      vault: { ...empty.vault, ...(parsed.vault ?? {}) },
    };
  } catch {
    return empty;
  }
}

export function recordSolve(
  difficulty: Difficulty,
  elapsedSec: number
): { updated: Record<Difficulty, DifficultyRecord>; isNewBestTime: boolean } {
  const all = loadRecords();
  const prev = all[difficulty];
  const isNewBestTime = prev.bestTimeSec === null || elapsedSec < prev.bestTimeSec;
  all[difficulty] = {
    solvedCount: prev.solvedCount + 1,
    bestTimeSec: isNewBestTime ? elapsedSec : prev.bestTimeSec,
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }
  return { updated: all, isNewBestTime };
}

export function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

export function saveSession(session: SavedSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}
