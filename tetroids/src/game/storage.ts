import { VenueTheme } from './engine';

export interface TetroidsSettings {
  soundEnabled: boolean;
  venue: VenueTheme;
}

export interface TetroidsStats {
  highScore: number;
  bestLevel: number;
  totalSectorsCleared: number;
  totalRingsCleared: number;
  gamesPlayed: number;
}

const SETTINGS_KEY = 'swipe-tetroids:settings:v1';
const STATS_KEY = 'swipe-tetroids:stats:v1';

const DEFAULT_SETTINGS: TetroidsSettings = {
  soundEnabled: true,
  venue: 'theme-vault',
};

const DEFAULT_STATS: TetroidsStats = {
  highScore: 0,
  bestLevel: 1,
  totalSectorsCleared: 0,
  totalRingsCleared: 0,
  gamesPlayed: 0,
};

export function loadSettings(): TetroidsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: TetroidsSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export function loadStats(): TetroidsStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

export function recordRunStats(
  score: number,
  level: number,
  sectors: number,
  rings: number
): TetroidsStats {
  const prev = loadStats();
  const next: TetroidsStats = {
    highScore: Math.max(prev.highScore, score),
    bestLevel: Math.max(prev.bestLevel, level),
    totalSectorsCleared: prev.totalSectorsCleared + sectors,
    totalRingsCleared: prev.totalRingsCleared + rings,
    gamesPlayed: prev.gamesPlayed + 1,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
