import { describe, expect, it } from 'vitest';
import {
  countRemainingPerTier,
  countSolutions,
  findConflicts,
  generatePuzzle,
  generateSolution,
  isPuzzleSolved,
} from './sudoku';

describe('Swipe Sudoku Generator & Engine', () => {
  it('generates a completely valid 9x9 treasure solution with zero conflicts', () => {
    const sol = generateSolution(12345);
    expect(sol.length).toBe(9);
    expect(findConflicts(sol).size).toBe(0);
    const rem = countRemainingPerTier(sol);
    for (let t = 1; t <= 9; t++) {
      expect(rem[t as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9]).toBe(0);
    }
  });

  it('guarantees exactly ONE unique solution across Mansion (Easy), Museum (Medium), and Vault (Hard)', () => {
    for (const diff of ['mansion', 'museum', 'vault'] as const) {
      const puzzle = generatePuzzle(diff, 4200 + diff.length);
      expect(countSolutions(puzzle.givens, 2)).toBe(1);
      expect(isPuzzleSolved(puzzle.solution, puzzle.solution)).toBe(true);
      expect(isPuzzleSolved(puzzle.givens, puzzle.solution)).toBe(false);
    }
  });

  it('detects row, column, and 3x3 chamber conflicts accurately', () => {
    const puzzle = generatePuzzle('mansion', 999);
    const board = puzzle.solution.map((r) => [...r]);
    // Introduce a deliberate conflict by copying (0,0) into (0,1)
    board[0][1] = board[0][0];
    const conflicts = findConflicts(board);
    expect(conflicts.has('0-0')).toBe(true);
    expect(conflicts.has('0-1')).toBe(true);
  });
});
