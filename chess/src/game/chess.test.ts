import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { computeMaterialAndCaptures, pickBotMove } from './bot';
import {
  generateSeatCodePair,
  normalizeSeatCode,
  parseSeatCode,
} from './multiplayer';

describe('Swipe Chess — Vault Bot & Material Tracking', () => {
  it('picks a legal opening move at every difficulty level', () => {
    const startFen = new Chess().fen();
    for (const diff of ['mansion', 'museum', 'vault'] as const) {
      const choice = pickBotMove(startFen, diff);
      expect(choice).not.toBeNull();
      const verify = new Chess(startFen);
      const played = verify.move({
        from: choice!.from,
        to: choice!.to,
        promotion: choice!.promotion,
      });
      expect(played).not.toBeNull();
    }
  });

  it('spots immediate mate-in-1 even on Mansion Guard (Easy)', () => {
    // Fool's mate setup: Black to play Qh4#
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2';
    const choice = pickBotMove(fen, 'mansion');
    expect(choice).not.toBeNull();
    expect(choice!.from).toBe('d8');
    expect(choice!.to).toBe('h4');
    expect(choice!.san).toBe('Qh4#');
  });

  it('computes captured pieces and material advantage accurately', () => {
    // White captured Black queen and a Black pawn; Black captured a White knight
    const fen = 'rnb1kbnr/pppp1ppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1';
    const summary = computeMaterialAndCaptures(fen);
    expect(summary.capturedByWhite).toEqual(['q', 'p']);
    expect(summary.capturedByBlack).toEqual(['n']);
    expect(summary.materialDiff).toBe(7); // +9 +1 -3 = +7
  });
});

describe('Swipe Chess — Jackbox Two-Code Multiplayer Helpers', () => {
  it('generates valid paired Ice-Silver (W) and Crimson-Obsidian (B) seat codes', () => {
    const pair = generateSeatCodePair();
    expect(pair.roomCode).toHaveLength(4);
    expect(pair.whiteCode.startsWith(`${pair.roomCode}-W`)).toBe(true);
    expect(pair.blackCode.startsWith(`${pair.roomCode}-B`)).toBe(true);

    const parsedW = parseSeatCode(pair.whiteCode);
    const parsedB = parseSeatCode(pair.blackCode);
    expect(parsedW).toEqual({
      roomCode: pair.roomCode,
      side: 'w',
      seatCode: pair.whiteCode,
    });
    expect(parsedB).toEqual({
      roomCode: pair.roomCode,
      side: 'b',
      seatCode: pair.blackCode,
    });
  });

  it('normalizes lowercase, missing hyphens, and pasted invite URLs', () => {
    expect(normalizeSeatCode('k7m2w9x4')).toBe('K7M2-W9X4');
    expect(normalizeSeatCode('  k7m2 - b3p8 ')).toBe('K7M2-B3P8');
    expect(
      normalizeSeatCode('https://sonofabinch.github.io/swiped/chess/?code=k7m2-b3p8')
    ).toBe('K7M2-B3P8');
    expect(parseSeatCode('INVALID')).toBeNull();
  });
});
