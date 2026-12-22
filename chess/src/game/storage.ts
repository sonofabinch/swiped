import { ChessSide } from '../../../shared-art/ChessPieceIcon';
import { BotDifficulty } from './bot';

export interface ChessSettings {
  soundEnabled: boolean;
  showCoords: boolean;
  autoFlipLocal: boolean;
}

export interface ChessRecords {
  botWins: Record<BotDifficulty, number>;
  localGames: number;
  onlineWins: number;
}

export interface SavedLocalGame {
  mode: 'bot' | 'local';
  difficulty: BotDifficulty;
  playerSide: ChessSide;
  fen: string;
  pgn: string;
  lastFrom: string | null;
  lastTo: string | null;
  updatedAt: number;
}

export interface SavedOnlineSeat {
  roomCode: string;
  seatCode: string;
  side: ChessSide;
  friendCode?: string;
  updatedAt: number;
}

const SETTINGS_KEY = 'swipe-chess:settings:v1';
const RECORDS_KEY = 'swipe-chess:records:v1';
const LOCAL_SAVE_KEY = 'swipe-chess:local-save:v1';
const ONLINE_SEATS_KEY = 'swipe-chess:online-seats:v1';

const DEFAULT_SETTINGS: ChessSettings = {
  soundEnabled: true,
  showCoords: true,
  autoFlipLocal: false,
};

const DEFAULT_RECORDS: ChessRecords = {
  botWins: { mansion: 0, museum: 0, vault: 0 },
  localGames: 0,
  onlineWins: 0,
};

export function loadSettings(): ChessSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: ChessSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

export function loadRecords(): ChessRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return DEFAULT_RECORDS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_RECORDS,
      ...parsed,
      botWins: { ...DEFAULT_RECORDS.botWins, ...(parsed.botWins || {}) },
    };
  } catch {
    return DEFAULT_RECORDS;
  }
}

export function saveRecords(r: ChessRecords): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(r));
  } catch {
    // ignore
  }
}

export function loadSavedLocalGame(): SavedLocalGame | null {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedLocalGame;
    if (!parsed?.fen) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalGame(game: SavedLocalGame | null): void {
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

export function loadSavedOnlineSeats(): SavedOnlineSeat[] {
  try {
    const raw = localStorage.getItem(ONLINE_SEATS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberOnlineSeat(seat: SavedOnlineSeat): SavedOnlineSeat[] {
  const existing = loadSavedOnlineSeats().filter((s) => s.seatCode !== seat.seatCode);
  const next = [seat, ...existing].slice(0, 6);
  try {
    localStorage.setItem(ONLINE_SEATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeOnlineSeat(seatCode: string): SavedOnlineSeat[] {
  const next = loadSavedOnlineSeats().filter((s) => s.seatCode !== seatCode);
  try {
    localStorage.setItem(ONLINE_SEATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
