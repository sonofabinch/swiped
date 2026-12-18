import { GameMode, GameSettings, HighScoreRecord, RunStats } from './types';

const SETTINGS_KEY = 'swiped_settings_v2';
const SCORES_KEY = 'swiped_highscores_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  fourColorDeck: true,
  diagonalsEnabled: false,
  deckStyle: 'royal',
  lineGlintEnabled: true,
};

export const EMPTY_HIGH_SCORE: HighScoreRecord = {
  bestScore: 0,
  bestLevel: 1,
  bestStreak: 0,
  bestHandLabel: null,
  gamesPlayed: 0,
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
        ante: { ...EMPTY_HIGH_SCORE },
        stakes: { ...EMPTY_HIGH_SCORE },
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ante: { ...EMPTY_HIGH_SCORE, ...(parsed.ante ?? {}) },
      stakes: { ...EMPTY_HIGH_SCORE, ...(parsed.stakes ?? {}) },
    };
  } catch {
    return {
      ante: { ...EMPTY_HIGH_SCORE },
      stakes: { ...EMPTY_HIGH_SCORE },
    };
  }
}

export function recordRunHighScore(stats: RunStats): {
  updated: Record<GameMode, HighScoreRecord>;
  isNewBestScore: boolean;
} {
  const all = loadAllHighScores();
  const prev = all[stats.mode];
  const isNewBestScore = stats.score > prev.bestScore;

  all[stats.mode] = {
    bestScore: Math.max(prev.bestScore, stats.score),
    bestLevel: Math.max(prev.bestLevel, stats.level),
    bestStreak: Math.max(prev.bestStreak, stats.maxStreak),
    bestHandLabel:
      stats.bestHand && (!prev.bestHandLabel || stats.score >= prev.bestScore)
        ? stats.bestHand.label
        : prev.bestHandLabel ?? stats.bestHand?.label ?? null,
    gamesPlayed: prev.gamesPlayed + 1,
  };

  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }

  return { updated: all, isNewBestScore };
}
