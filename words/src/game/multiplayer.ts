import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import {
  BoardMap,
  createTileBag,
  drawBalancedOpeningRack,
  RACK_SIZE,
  VenueTheme,
} from './board';
import { WordsMoveRecord, WordsPlayerInfo } from './storage';

export type OnlineWordsStatus = 'active' | 'finished';

export interface OnlineWordsMatchState {
  id: string;
  room_code: string;
  board_json: BoardMap;
  players_json: WordsPlayerInfo[];
  bag_count: number;
  turn_index: number;
  consecutive_passes: number;
  status: OnlineWordsStatus;
  winner_index: number | null;
  move_count: number;
  history_json: WordsMoveRecord[];
  theme: VenueTheme;
  updated_at: string;
}

export interface SeatInvite {
  seatIndex: number;
  playerName: string;
  seatCode: string;
}

export interface CreatedWordsMatchResult {
  match: OnlineWordsMatchState;
  yourRack: string[];
  seats: SeatInvite[];
}

export interface JoinedWordsMatchResult {
  match: OnlineWordsMatchState;
  yourSeatIndex: number;
  yourRack: string[];
  seatCode: string;
}

export interface ParsedWordsSeatCode {
  roomCode: string;
  seatNumber: number; // 1..6
  seatIndex: number; // 0..5
  seatCode: string;
}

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
 * Generates a Jackbox-style room + N personal seat codes (2 to 6 players):
 *   e.g. Room `W7K3` -> Player 1 `W7K3-P1A9`, Player 2 `W7K3-P2M4`, ..., Player 6 `W7K3-P6R2`
 */
export function generateWordsSeatCodes(playerNames: string[]): {
  roomCode: string;
  seats: SeatInvite[];
} {
  const roomCode = randomChars(4);
  const seats: SeatInvite[] = playerNames.map((name, idx) => ({
    seatIndex: idx,
    playerName: name.trim() || `Player ${idx + 1}`,
    seatCode: `${roomCode}-P${idx + 1}${randomChars(2)}`,
  }));
  return { roomCode, seats };
}

export function normalizeWordsSeatCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  if (trimmed.includes('code=')) {
    try {
      const url = new URL(trimmed);
      const param = url.searchParams.get('code');
      if (param) return normalizeWordsSeatCode(param);
    } catch {
      const m = trimmed.match(/code=([A-Za-z0-9-]+)/i);
      if (m?.[1]) return normalizeWordsSeatCode(m[1]);
    }
  }

  const cleaned = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }
  return trimmed.toUpperCase().replace(/\s+/g, '-');
}

export function parseWordsSeatCode(input: string): ParsedWordsSeatCode | null {
  const normalized = normalizeWordsSeatCode(input);
  const m = normalized.match(/^([A-Z0-9]{4})-P([1-6])([A-Z0-9]{2})$/);
  if (!m) return null;
  const seatNumber = Number(m[2]);
  return {
    roomCode: m[1],
    seatNumber,
    seatIndex: seatNumber - 1,
    seatCode: normalized,
  };
}

export function buildWordsInviteLink(seatCode: string): string {
  if (typeof window === 'undefined') return `?code=${encodeURIComponent(seatCode)}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('code', seatCode);
  return url.toString();
}

export function readWordsCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('code');
  if (!raw) return null;
  const parsed = parseWordsSeatCode(raw);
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
    throw new Error('Supabase keys are not configured yet.');
  }
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export async function createOnlineWordsMatch(
  playerNames: string[],
  theme: VenueTheme = 'theme-museum'
): Promise<CreatedWordsMatchResult> {
  const client = getSupabaseClient();
  const cleanNames = playerNames.slice(0, 6).map((n, i) => n.trim() || `Player ${i + 1}`);
  const { roomCode, seats } = generateWordsSeatCodes(cleanNames);

  // Deal balanced opening racks (2–3 vowels) & hidden bag cleanly before inserting
  let bag = createTileBag(cleanNames.length);
  const racks: string[][] = [];
  for (let i = 0; i < cleanNames.length; i++) {
    const deal = drawBalancedOpeningRack(bag, RACK_SIZE);
    racks.push(deal.drawn);
    bag = deal.remaining;
  }

  const players: WordsPlayerInfo[] = cleanNames.map((name, idx) => ({
    name,
    score: 0,
    seatIndex: idx,
  }));

  const seatPayloads = seats.map((s, idx) => ({
    seat_index: idx,
    seat_code: s.seatCode,
    rack_json: racks[idx],
  }));

  const { data, error } = await client.rpc('create_words_match', {
    p_room_code: roomCode,
    p_players_json: players,
    p_seats_json: seatPayloads,
    p_bag_json: bag,
    p_theme: theme,
  });

  if (error) {
    throw new Error(
      error.message?.includes('create_words_match')
        ? 'Run supabase/words_schema.sql in Supabase SQL Editor first to activate Swipe Words online play!'
        : error.message || 'Could not create online word room.'
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('Match creation returned empty response.');

  return {
    match: row as OnlineWordsMatchState,
    yourRack: racks[0],
    seats,
  };
}

export async function joinOnlineWordsByCode(rawCode: string): Promise<JoinedWordsMatchResult> {
  const parsed = parseWordsSeatCode(rawCode);
  if (!parsed) {
    throw new Error('Enter a valid seat code like W7K3-P1A9 or W7K3-P2M4.');
  }

  const client = getSupabaseClient();
  const { data, error } = await client.rpc('get_words_match_by_seat', {
    p_seat_code: parsed.seatCode,
  });

  if (error) throw new Error(error.message || 'Could not find that seat code.');
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('No active Swipe Words match found for that code.');

  const { your_seat_index, your_rack_json, ...matchFields } = row as OnlineWordsMatchState & {
    your_seat_index: number;
    your_rack_json: string[];
  };

  return {
    match: matchFields,
    yourSeatIndex: your_seat_index ?? parsed.seatIndex,
    yourRack: Array.isArray(your_rack_json) ? your_rack_json : [],
    seatCode: parsed.seatCode,
  };
}

export interface SubmitWordsMoveArgs {
  seatCode: string;
  expectedMoveCount: number;
  nextBoard: BoardMap;
  remainingRack: string[];
  scoreDelta: number;
  moveRecord: WordsMoveRecord;
}

export async function submitOnlineWordsMove(
  args: SubmitWordsMoveArgs
): Promise<{ match: OnlineWordsMatchState; yourRack: string[] }> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('submit_words_move', {
    p_seat_code: args.seatCode,
    p_expected_move_count: args.expectedMoveCount,
    p_board_json: args.nextBoard,
    p_remaining_rack_json: args.remainingRack,
    p_score_delta: args.scoreDelta,
    p_move_record: args.moveRecord,
  });

  if (error) throw new Error(error.message || 'Could not submit word.');
  const row = Array.isArray(data) ? data[0] : data;
  const { your_rack_json, ...matchFields } = row as OnlineWordsMatchState & {
    your_rack_json: string[];
  };
  return {
    match: matchFields,
    yourRack: Array.isArray(your_rack_json) ? your_rack_json : args.remainingRack,
  };
}

export async function passOnlineWordsTurn(
  seatCode: string,
  expectedMoveCount: number
): Promise<OnlineWordsMatchState> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('pass_words_turn', {
    p_seat_code: seatCode,
    p_expected_move_count: expectedMoveCount,
  });
  if (error) throw new Error(error.message || 'Could not pass turn.');
  const row = Array.isArray(data) ? data[0] : data;
  return row as OnlineWordsMatchState;
}

export async function swapOnlineWordsTiles(
  seatCode: string,
  expectedMoveCount: number,
  swapIndices: number[]
): Promise<{ match: OnlineWordsMatchState; yourRack: string[] }> {
  const client = getSupabaseClient();
  const { data, error } = await client.rpc('swap_words_tiles', {
    p_seat_code: seatCode,
    p_expected_move_count: expectedMoveCount,
    p_swap_indices: swapIndices,
  });
  if (error) throw new Error(error.message || 'Could not swap tiles.');
  const row = Array.isArray(data) ? data[0] : data;
  const { your_rack_json, ...matchFields } = row as OnlineWordsMatchState & {
    your_rack_json: string[];
  };
  return {
    match: matchFields,
    yourRack: Array.isArray(your_rack_json) ? your_rack_json : [],
  };
}

export function subscribeToOnlineWordsMatch(
  roomCode: string,
  onUpdate: (match: OnlineWordsMatchState) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  if (!isSupabaseConfigured()) return () => {};
  const client = getSupabaseClient();

  const channel: RealtimeChannel = client
    .channel(`words-room-${roomCode}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'words_matches',
        filter: `room_code=eq.${roomCode}`,
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as OnlineWordsMatchState);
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
