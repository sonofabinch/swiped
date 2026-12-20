import { GadgetId, LootTier } from '../../../shared-art/types';

export type Difficulty = 'mansion' | 'museum' | 'vault';

export interface DifficultyConfig {
  id: Difficulty;
  name: string;
  levelLabel: string;
  subtitle: string;
  themeClass: string;
  targetClues: number;
  awardChoices: GadgetId[];
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  mansion: {
    id: 'mansion',
    name: 'The Mansion',
    levelLabel: 'EASY',
    subtitle: '42 Vault Clues • Relaxed Crack',
    themeClass: 'theme-mansion',
    targetClues: 42,
    awardChoices: ['velvet_gloves', 'lockpick_kit'],
  },
  museum: {
    id: 'museum',
    name: 'Grand Museum',
    levelLabel: 'MEDIUM',
    subtitle: '34 Vault Clues • Tactical Scan',
    themeClass: 'theme-museum',
    targetClues: 34,
    awardChoices: ['glass_cutter', 'signal_jammer'],
  },
  vault: {
    id: 'vault',
    name: 'Royal Bank Vault',
    levelLabel: 'HARD',
    subtitle: '27 Vault Clues • Master Heist',
    themeClass: 'theme-vault',
    targetClues: 27,
    awardChoices: ['safe_cracker', 'spare_key'],
  },
};

export type CellValue = LootTier | 0;

export interface SudokuPuzzle {
  difficulty: Difficulty;
  seed: number;
  givens: CellValue[][];
  solution: LootTier[][];
}

// Fast deterministic Mulberry32 PRNG
function createRng(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isPlacementValid(board: number[][], row: number, col: number, val: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === val || board[i][col] === val) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (board[r][c] === val) return false;
    }
  }
  return true;
}

export function generateSolution(seed: number): LootTier[][] {
  const rand = createRng(seed);
  const board: number[][] = Array.from({ length: 9 }, () => Array(9).fill(0));
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  // Fill the 3 independent diagonal 3×3 chambers first for instant randomized seeding
  for (let box = 0; box < 9; box += 3) {
    const nums = shuffle(digits, rand);
    let k = 0;
    for (let r = box; r < box + 3; r++) {
      for (let c = box; c < box + 3; c++) {
        board[r][c] = nums[k++];
      }
    }
  }

  function fill(idx: number): boolean {
    if (idx === 81) return true;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    if (board[r][c] !== 0) return fill(idx + 1);

    const candidates = shuffle(digits, rand);
    for (const val of candidates) {
      if (isPlacementValid(board, r, c, val)) {
        board[r][c] = val;
        if (fill(idx + 1)) return true;
        board[r][c] = 0;
      }
    }
    return false;
  }

  fill(0);
  return board as LootTier[][];
}

/**
 * Exact MRV backtracking solver that counts valid solutions up to `limit` (default 2).
 * Used to guarantee every generated puzzle has ONE AND ONLY ONE unique solution.
 */
export function countSolutions(grid: number[][], limit = 2): number {
  const board = grid.map((r) => [...r]);
  let solutions = 0;

  function solve(): void {
    if (solutions >= limit) return;

    // Pick empty cell with fewest legal candidates (Minimum Remaining Values)
    let bestR = -1;
    let bestC = -1;
    let bestCandidates: number[] | null = null;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        const cands: number[] = [];
        for (let v = 1; v <= 9; v++) {
          if (isPlacementValid(board, r, c, v)) cands.push(v);
        }
        if (cands.length === 0) return; // dead end
        if (!bestCandidates || cands.length < bestCandidates.length) {
          bestCandidates = cands;
          bestR = r;
          bestC = c;
          if (cands.length === 1) break;
        }
      }
      if (bestCandidates && bestCandidates.length === 1) break;
    }

    if (bestR === -1) {
      solutions += 1;
      return;
    }

    for (const v of bestCandidates!) {
      board[bestR][bestC] = v;
      solve();
      board[bestR][bestC] = 0;
      if (solutions >= limit) return;
    }
  }

  solve();
  return solutions;
}

export function generatePuzzle(difficulty: Difficulty, seed?: number): SudokuPuzzle {
  const actualSeed = seed ?? Math.floor(Math.random() * 0x7fffffff);
  const rand = createRng(actualSeed ^ 0x5bf03635);
  const solution = generateSolution(actualSeed);
  const givens: CellValue[][] = solution.map((row) => [...row]);

  const targetClues = DIFFICULTIES[difficulty].targetClues;
  let remainingClues = 81;

  // Build symmetric cell pairs (0..40) so every puzzle has pleasing 180° rotational symmetry
  const pairIndices = shuffle(
    Array.from({ length: 41 }, (_, i) => i),
    rand
  );

  for (const idx of pairIndices) {
    if (remainingClues <= targetClues) break;
    const r1 = Math.floor(idx / 9);
    const c1 = idx % 9;
    const r2 = 8 - r1;
    const c2 = 8 - c1;
    const isCenter = r1 === r2 && c1 === c2;

    if (givens[r1][c1] === 0) continue;

    const saved1 = givens[r1][c1];
    const saved2 = givens[r2][c2];
    givens[r1][c1] = 0;
    givens[r2][c2] = 0;

    if (countSolutions(givens, 2) === 1) {
      remainingClues -= isCenter ? 1 : 2;
    } else {
      givens[r1][c1] = saved1;
      givens[r2][c2] = saved2;
    }
  }

  // If symmetrical removal left slightly above target on Hard, do a quick single-cell pass
  if (remainingClues > targetClues + 2) {
    const allCells = shuffle(
      Array.from({ length: 81 }, (_, i) => i),
      rand
    );
    for (const idx of allCells) {
      if (remainingClues <= targetClues) break;
      const r = Math.floor(idx / 9);
      const c = idx % 9;
      if (givens[r][c] === 0) continue;
      const saved = givens[r][c];
      givens[r][c] = 0;
      if (countSolutions(givens, 2) === 1) {
        remainingClues -= 1;
      } else {
        givens[r][c] = saved;
      }
    }
  }

  return { difficulty, seed: actualSeed, givens, solution };
}

export function findConflicts(board: CellValue[][]): Set<string> {
  const conflicts = new Set<string>();

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) continue;

      for (let i = 0; i < 9; i++) {
        if (i !== c && board[r][i] === val) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${r}-${i}`);
        }
        if (i !== r && board[i][c] === val) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${i}-${c}`);
        }
      }

      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let rr = br; rr < br + 3; rr++) {
        for (let cc = bc; cc < bc + 3; cc++) {
          if ((rr !== r || cc !== c) && board[rr][cc] === val) {
            conflicts.add(`${r}-${c}`);
            conflicts.add(`${rr}-${cc}`);
          }
        }
      }
    }
  }

  return conflicts;
}

export function countRemainingPerTier(board: CellValue[][]): Record<LootTier, number> {
  const counts: Record<LootTier, number> = {
    1: 9,
    2: 9,
    3: 9,
    4: 9,
    5: 9,
    6: 9,
    7: 9,
    8: 9,
    9: 9,
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v !== 0) counts[v] = Math.max(0, counts[v] - 1);
    }
  }
  return counts;
}

export function isPuzzleSolved(board: CellValue[][], solution: LootTier[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

export function getCompletedUnitCells(
  board: CellValue[][],
  solution: LootTier[][],
  row: number,
  col: number
): Set<string> {
  const flashCells = new Set<string>();

  // Check row
  let rowDone = true;
  for (let c = 0; c < 9; c++) {
    if (board[row][c] !== solution[row][c]) {
      rowDone = false;
      break;
    }
  }
  if (rowDone) {
    for (let c = 0; c < 9; c++) flashCells.add(`${row}-${c}`);
  }

  // Check col
  let colDone = true;
  for (let r = 0; r < 9; r++) {
    if (board[r][col] !== solution[r][col]) {
      colDone = false;
      break;
    }
  }
  if (colDone) {
    for (let r = 0; r < 9; r++) flashCells.add(`${r}-${col}`);
  }

  // Check 3×3 chamber
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  let boxDone = true;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (board[r][c] !== solution[r][c]) {
        boxDone = false;
        break;
      }
    }
    if (!boxDone) break;
  }
  if (boxDone) {
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) flashCells.add(`${r}-${c}`);
    }
  }

  return flashCells;
}
