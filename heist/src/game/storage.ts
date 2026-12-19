import { GameMode, GameSettings, HighScoreRecord, RunStats } from './types';

const SETTINGS_KEY = 'swipe_heist_settings_v1';
const SCORES_KEY = 'swipe_heist_scores_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  diagonalsEnabled: false,
  sensorPipsEnabled: true,
  showNumbers: false,
};

export const EMPTY_HIGH_SCORE: HighScoreRecord = {
  bestHaul: 0,
  bestFloor: 1,
  bestStreak: 0,
  bestHaulLabel: null,
  heistsPlayed: 0,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadAllHighScores(): Record<GameMode, HighScoreRecord> {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) {
      return {
        caper: { ...EMPTY_HIGH_SCORE },
        run: { ...EMPTY_HIGH_SCORE },
      };
    }
    const parsed = JSON.parse(raw);
    return {
      caper: { ...EMPTY_HIGH_SCORE, ...(parsed.caper ?? {}) },
      run: { ...EMPTY_HIGH_SCORE, ...(parsed.run ?? {}) },
    };
  } catch {
    return {
      caper: { ...EMPTY_HIGH_SCORE },
      run: { ...EMPTY_HIGH_SCORE },
    };
  }
}

export function recordHeistScore(stats: RunStats): {
  updated: Record<GameMode, HighScoreRecord>;
  isNewBest: boolean;
} {
  const all = loadAllHighScores();
  const prev = all[stats.mode];
  const isNewBest = stats.haulTotal > prev.bestHaul;

  all[stats.mode] = {
    bestHaul: Math.max(prev.bestHaul, stats.haulTotal),
    bestFloor: Math.max(prev.bestFloor, stats.floor),
    bestStreak: Math.max(prev.bestStreak, stats.maxStreak),
    bestHaulLabel:
      stats.bestHaul && (!prev.bestHaulLabel || stats.haulTotal >= prev.bestHaul)
        ? stats.bestHaul.label
        : prev.bestHaulLabel ?? stats.bestHaul?.label ?? null,
    heistsPlayed: prev.heistsPlayed + 1,
  };

  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }

  return { updated: all, isNewBest };
}
