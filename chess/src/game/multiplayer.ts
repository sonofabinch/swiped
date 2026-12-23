import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { ChessSide } from '../../../shared-art/ChessPieceIcon';

export type OnlineMatchStatus = 'active' | 'checkmate' | 'draw' | 'resigned';

export interface OnlineMatchState {
  id: string;
  room_code: string;
  fen: string;
  pgn: string;
  last_from: string | null;
  last_to: string | null;
  last_san: string | null;
  turn: ChessSide;
  status: OnlineMatchStatus;
  winner: ChessSide | 'draw' | null;
  move_count: number;
  theme: string;
  updated_at: string;
}

export interface CreatedMatchResult {
  match: OnlineMatchState;
  whiteCode: string;
  blackCode: string;
}

export interface JoinedMatchResult {
  match: OnlineMatchState;
  yourSide: ChessSide;
  seatCode: string;
}

export interface ParsedSeatCode {
  roomCode: string;
  side: ChessSide;
  seatCode: string;
}

// Unambiguous Jackbox-style alphabet (excludes 0/O, 1/I/L)
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomChars(len: number): string {
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  }
  return out;
}

/**
 * Generates a paired Jackbox-style room with two personal seat codes:
 *   e.g. Room `K7M2` → Ice-Silver `K7M2-W9X4`, Crimson-Obsidian `K7M2-B3P8`
 * Either player can switch devices anytime by entering their personal seat code.
 */
export function generateSeatCodePair(): {
  roomCode: string;
  whiteCode: string;
  blackCode: string;
} {
  const roomCode = randomChars(4);
  const whiteCode = `${roomCode}-W${randomChars(3)}`;
  const blackCode = `${roomCode}-B${randomChars(3)}`;
  return { roomCode, whiteCode, blackCode };
}

/**
 * Accepts either a raw code ("k7m2-w9x4", "K7M2 W9X4") or a full invite URL
 * ("https://.../chess/?code=K7M2-B3P8") and normalizes it.
 */
export function normalizeSeatCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Support pasting full invite URL
  if (trimmed.includes('code=')) {
    try {
      const url = new URL(trimmed);
      const fromParam = url.searchParams.get('code');
      if (fromParam) return normalizeSeatCode(fromParam);
    } catch {
      const m = trimmed.match(/code=([A-Za-z0-9-]+)/i);
      if (m?.[1]) return normalizeSeatCode(m[1]);
    }
  }

  const cleaned = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }
  return trimmed.toUpperCase().replace(/\s+/g, '-');
}

export function parseSeatCode(input: string): ParsedSeatCode | null {
  const normalized = normalizeSeatCode(input);
  const match = normalized.match(/^([A-Z0-9]{4})-([WB])([A-Z0-9]{3})$/);
  if (!match) return null;
  const roomCode = match[1];
  const side: ChessSide = match[2] === 'W' ? 'w' : 'b';
  return {
    roomCode,
    side,
    seatCode: normalized,
  };
}

export function buildInviteLink(seatCode: string): string {
  if (typeof window === 'undefined') return `?code=${encodeURIComponent(seatCode)}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('code', seatCode);
  return url.toString();
}

export function readCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('code');
  if (!raw) return null;
  const parsed = parseSeatCode(raw);
  return parsed ? parsed.seatCode : null;
}

export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const dashMatch = parsed.pathname.match(/\/project\/([a-z0-9]+)/i);
    if (parsed.hostname.endsWith('supabase.com') && dashMatch?.[1]) {
      return `https://${dashMatch[1]}.supabase.co`;
    }
    return parsed.origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

const SUPABASE_URL = normalizeSupabaseUrl(
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || ''
);
const SUPABASE_KEY = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  ''
).trim();

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Online multiplayer needs Supabase connected first. Play Solo vs. Vault Bot or Pass-and-Play now, and finish Supabase setup tonight!'
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export async function createOnlineMatch(theme = 'theme-museum'): Promise<CreatedMatchResult> {
  const client = getSupabaseClient();
  const { roomCode, whiteCode, blackCode } = generateSeatCodePair();

  const { data, error } = await client.rpc('create_chess_match', {
    p_room_code: roomCode,
    p_white_code: whiteCode,
    p_black_code: blackCode,
    p_theme: theme,
  });

  if (error) throw new Error(error.message || 'Could not create online match.');
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('Match creation returned no data.');

  return {
    match: row as OnlineMatchState,
    whiteCode,
    blackCode,
  };
}

export async function joinOnlineMatchByCode(rawCode: string): Promise<JoinedMatchResult> {
  const parsed = parseSeatCode(rawCode);
  if (!parsed) {
    throw new Error('Enter a valid seat code like K7M2-W9X4 or K7M2-B3P8.');
  }

  const client = getSupabaseClient();
  const { data, error } = await client.rpc('get_chess_match_by_seat', {
    p_seat_code: parsed.seatCode,
  });

  if (error) throw new Error(error.message || 'Could not find that match code.');
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('No active match found for that seat code.');

  const { your_side, ...matchFields } = row as OnlineMatchState & { your_side: ChessSide };
  return {
    match: matchFields,
    yourSide: your_side || parsed.side,
    seatCode: parsed.seatCode,
  };
}

export interface SubmitMovePayload {
  seatCode: string;
  expectedMoveCount: number;
  fen: string;
  pgn: string;
  lastFrom: string;
  lastTo: string;
  lastSan: string;
  nextTurn: ChessSide;
  status: OnlineMatchStatus;
  winner: ChessSide | 'draw' | null;
}

export async function submitOnlineMove(payload: SubmitMovePayload): Promise<OnlineMatchState> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('submit_chess_move', {
    p_seat_code: payload.seatCode,
    p_expected_move_count: payload.expectedMoveCount,
    p_fen: payload.fen,
    p_pgn: payload.pgn,
    p_last_from: payload.lastFrom,
    p_last_to: payload.lastTo,
    p_last_san: payload.lastSan,
    p_turn: payload.nextTurn,
    p_status: payload.status,
    p_winner: payload.winner,
  });

  if (error) throw new Error(error.message || 'Move could not be saved.');
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('Move update returned empty response.');
  return row as OnlineMatchState;
}

export async function resignOnlineMatch(seatCode: string): Promise<OnlineMatchState> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('resign_chess_match', {
    p_seat_code: seatCode,
  });
  if (error) throw new Error(error.message || 'Could not resign match.');
  const row = Array.isArray(data) ? data[0] : data;
  return row as OnlineMatchState;
}

export async function rematchOnlineMatch(seatCode: string): Promise<OnlineMatchState> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('rematch_chess_match', {
    p_seat_code: seatCode,
  });
  if (error) throw new Error(error.message || 'Could not start rematch.');
  const row = Array.isArray(data) ? data[0] : data;
  return row as OnlineMatchState;
}

/**
 * Subscribes to live move updates for a room via Supabase Realtime.
 * Returns a cleanup function that unsubscribes cleanly.
 */
export function subscribeToOnlineMatch(
  roomCode: string,
  onUpdate: (match: OnlineMatchState) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  if (!isSupabaseConfigured()) return () => {};
  const client = getSupabaseClient();

  const channel: RealtimeChannel = client
    .channel(`chess-room-${roomCode}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'chess_matches',
        filter: `room_code=eq.${roomCode}`,
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as OnlineMatchState);
        }
      }
    )
    .subscribe((status) => {
      onStatusChange?.(status === 'SUBSCRIBED');
    });

  return () => {
    void client.removeChannel(channel);
  };
}
