import { BoardMap, VenueTheme } from './board';
import { WordsBotDifficulty } from './bot';

export interface WordsSettings {
  soundEnabled: boolean;
  strictDictionary: boolean;
}

export interface WordsPlayerInfo {
  name: string;
  score: number;
  seatIndex: number;
}

export interface WordsMoveRecord {
  moveId: number;
  playerIndex: number;
  playerName: string;
  type: 'play' | 'swap' | 'pass';
  words: string[];
  score: number;
  anchorX?: number;
  anchorY?: number;
}

export interface SavedLocalWordsGame {
  mode: 'bot' | 'local';
  difficulty: WordsBotDifficulty;
  theme: VenueTheme;
  board: BoardMap;
  players: WordsPlayerInfo[];
  racks: string[][];
  bag: string[];
  turnIndex: number;
  consecutivePasses: number;
  history: WordsMoveRecord[];
  updatedAt: number;
}

export interface SavedOnlineWordsSeat {
  roomCode: string;
  seatCode: string;
  seatIndex: number;
  playerName: string;
  allSeatCodes?: { seatIndex: number; playerName: string; seatCode: string }[];
  updatedAt: number;
}

const SETTINGS_KEY = 'swipe-words:settings:v1';
const LOCAL_SAVE_KEY = 'swipe-words:local-save:v1';
const ONLINE_SEATS_KEY = 'swipe-words:online-seats:v1';

const DEFAULT_SETTINGS: WordsSettings = {
  soundEnabled: true,
  strictDictionary: true,
};

export function loadSettings(): WordsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: WordsSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export function loadSavedLocalWords(): SavedLocalWordsGame | null {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedLocalWordsGame;
    if (!parsed || !Array.isArray(parsed.players)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalWords(game: SavedLocalWordsGame | null): void {
  try {
    if (!game) {
      localStorage.removeItem(LOCAL_SAVE_KEY);
      return;
    }
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(game));
  } catch {
    // ignore
  }
}

export function loadSavedOnlineWordsSeats(): SavedOnlineWordsSeat[] {
  try {
    const raw = localStorage.getItem(ONLINE_SEATS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberOnlineWordsSeat(seat: SavedOnlineWordsSeat): SavedOnlineWordsSeat[] {
  const existing = loadSavedOnlineWordsSeats().filter((s) => s.seatCode !== seat.seatCode);
  const next = [seat, ...existing].slice(0, 8);
  try {
    localStorage.setItem(ONLINE_SEATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeOnlineWordsSeat(seatCode: string): SavedOnlineWordsSeat[] {
  const next = loadSavedOnlineWordsSeats().filter((s) => s.seatCode !== seatCode);
  try {
    localStorage.setItem(ONLINE_SEATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
