import { describe, expect, it } from 'vitest';
import {
  BoardMap,
  coordKey,
  createTileBag,
  drawBalancedOpeningRack,
  evaluatePlacement,
  FULL_RACK_BONUS,
  getBoardBounds,
  getBonusAt,
  getPointsForTile,
  PendingTile,
} from './board';
import { pickBotWordMove } from './bot';
import { loadDictionary } from './dictionary';
import {
  generateWordsSeatCodes,
  normalizeSupabaseUrl,
  normalizeWordsSeatCode,
  parseWordsSeatCode,
} from './multiplayer';

describe('Swipe Words — Infinite Board & Scoring Engine', () => {
  it('generates symmetric procedural bonus squares infinitely far from origin', () => {
    expect(getBonusAt(0, 0)).toBe('START');
    expect(getBonusAt(7, 0)).toBe('3W');
    expect(getBonusAt(-7, 7)).toBe('3W');
    // Expands far beyond classic 15x15 bounds seamlessly!
    expect(getBonusAt(21, 0)).toBe('3W');
    expect(getBonusAt(-21, -21)).toBe('3W');
    expect(getBonusAt(3, 3)).toBe('2W');
  });

  it('expands dynamic board bounds outward as words grow past the initial frame', () => {
    const emptyBounds = getBoardBounds({});
    expect(emptyBounds).toEqual({ minX: -5, maxX: 5, minY: -5, maxY: 5 });

    const farBoard: BoardMap = {
      [coordKey(14, -12)]: { letter: 'Q', points: 10, playerIndex: 0, moveId: 1 },
    };
    const expanded = getBoardBounds(farBoard, [], 3);
    expect(expanded.maxX).toBe(17);
    expect(expanded.minY).toBe(-15);
  });

  it('validates center-star first word, cross-words, multipliers, and 7-tile bonus', async () => {
    const dict = await loadDictionary();

    // First word "VAULT" across (-2,0)..(2,0) covering (0,0) START (2W)
    const firstWord: PendingTile[] = ['V', 'A', 'U', 'L', 'T'].map((ch, idx) => ({
      x: idx - 2,
      y: 0,
      rackIndex: idx,
      letter: ch,
      isBlank: false,
      points: getPointsForTile(ch),
    }));
    const eval1 = evaluatePlacement({}, firstWord, dict, true);
    expect(eval1.valid).toBe(true);
    expect(eval1.words.map((w) => w.word)).toEqual(['VAULT']);
    // V(4)+A(1)+U(1)+L(1)+T(1) = 8 * 2 (START 2W) = 16
    expect(eval1.totalScore).toBe(16);

    // Rejects gibberish when strict dictionary is on
    const bogus: PendingTile[] = ['X', 'Z', 'Q'].map((ch, idx) => ({
      x: idx - 1,
      y: 0,
      rackIndex: idx,
      letter: ch,
      isBlank: false,
      points: getPointsForTile(ch),
    }));
    const evalBogus = evaluatePlacement({}, bogus, dict, true);
    expect(evalBogus.valid).toBe(false);
    expect(evalBogus.invalidWords).toContain('XZQ');

    // Accepts 7-tile bingo and adds FULL_RACK_BONUS (+35)
    const sevenTile: PendingTile[] = ['Q', 'U', 'A', 'R', 'T', 'Z', 'Y'].map((ch, idx) => ({
      x: idx - 3,
      y: 0,
      rackIndex: idx,
      letter: ch,
      isBlank: false,
      points: getPointsForTile(ch),
    }));
    const evalSeven = evaluatePlacement({}, sevenTile, null, false);
    expect(evalSeven.valid).toBe(true);
    expect(evalSeven.usedAllSeven).toBe(true);
    expect(evalSeven.totalScore).toBeGreaterThanOrEqual(FULL_RACK_BONUS);
  });

  it('scales tile bag cleanly for 2, 4, and 6 players with ~35% vowels and balanced opening racks', () => {
    const bag2 = createTileBag(2);
    expect(bag2.length).toBe(100);
    const vowelCount = bag2.filter((ch) => 'AEIOU'.includes(ch)).length;
    expect(vowelCount).toBe(35);

    const deal = drawBalancedOpeningRack(bag2, 7);
    expect(deal.drawn.length).toBe(7);
    expect(deal.remaining.length).toBe(93);
    const rackVowels = deal.drawn.filter((ch) => 'AEIOU'.includes(ch)).length;
    expect(rackVowels).toBeGreaterThanOrEqual(2);
    expect(rackVowels).toBeLessThanOrEqual(3);

    expect(createTileBag(4).length).toBeGreaterThan(120);
    expect(createTileBag(6).length).toBeGreaterThan(160);
  });
});

describe('Swipe Words — Vault Bot & 2–6 Player Seat Codes', () => {
  it('Vault Bot finds a valid opening word and a valid connected reply', async () => {
    const dict = await loadDictionary();
    const opening = pickBotWordMove({}, ['S', 'W', 'I', 'P', 'E', 'A', 'T'], dict, 'vault');
    expect(opening).not.toBeNull();
    expect(opening!.score).toBeGreaterThan(0);

    const board: BoardMap = {};
    for (const p of opening!.placements) {
      board[coordKey(p.x, p.y)] = {
        letter: p.letter,
        points: p.points,
        playerIndex: 0,
        moveId: 1,
      };
    }

    const reply = pickBotWordMove(board, ['R', 'A', 'T', 'E', 'S', 'O', 'N'], dict, 'museum');
    expect(reply).not.toBeNull();
    expect(reply!.words.length).toBeGreaterThan(0);
  });

  it('generates and parses 6 unique personal seat codes cleanly', () => {
    const { roomCode, seats } = generateWordsSeatCodes([
      'Steven',
      'Daughter',
      'Alex',
      'Sam',
      'Jordan',
      'Taylor',
    ]);
    expect(roomCode).toHaveLength(4);
    expect(seats).toHaveLength(6);

    seats.forEach((seat, idx) => {
      const parsed = parseWordsSeatCode(seat.seatCode);
      expect(parsed).toEqual({
        roomCode,
        seatNumber: idx + 1,
        seatIndex: idx,
        seatCode: seat.seatCode,
      });
    });

    expect(
      normalizeWordsSeatCode('https://sonofabinch.github.io/swiped/words/?code=w7k3-p4m9')
    ).toBe('W7K3-P4M9');
    expect(parseWordsSeatCode('W7K3-P7AA')).toBeNull();
  });

  it('normalizes Supabase URLs even when /rest/v1 or dashboard paths are pasted', () => {
    expect(normalizeSupabaseUrl('https://zkgkzhuojmlbtllbkndz.supabase.co/rest/v1')).toBe(
      'https://zkgkzhuojmlbtllbkndz.supabase.co'
    );
    expect(normalizeSupabaseUrl('https://zkgkzhuojmlbtllbkndz.supabase.co/rest/v1/')).toBe(
      'https://zkgkzhuojmlbtllbkndz.supabase.co'
    );
    expect(
      normalizeSupabaseUrl('https://supabase.com/dashboard/project/zkgkzhuojmlbtllbkndz')
    ).toBe('https://zkgkzhuojmlbtllbkndz.supabase.co');
  });
});
