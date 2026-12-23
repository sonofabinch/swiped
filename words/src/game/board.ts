export type BonusType = 'START' | '2L' | '3L' | '2W' | '3W' | null;
export type VenueTheme = 'theme-mansion' | 'theme-museum' | 'theme-vault';

export interface PlacedTile {
  letter: string; // 'A'..'Z'
  isBlank?: boolean;
  points: number;
  playerIndex: number;
  moveId: number;
}

export type BoardMap = Record<string, PlacedTile>;

export interface PendingTile {
  x: number;
  y: number;
  rackIndex: number;
  letter: string; // 'A'..'Z'
  isBlank: boolean;
  points: number;
}

export interface FormedWord {
  word: string;
  score: number;
  cells: { x: number; y: number }[];
}

export interface PlacementEvaluation {
  valid: boolean;
  reason?: string;
  invalidWords?: string[];
  words: FormedWord[];
  totalScore: number;
  usedAllSeven: boolean;
}

export interface PlayerPalette {
  name: string;
  accent: string;
  soft: string;
  tileBg: string;
  tileInk: string;
  border: string;
}

export const PLAYER_PALETTES: PlayerPalette[] = [
  {
    name: 'Ice-Silver',
    accent: '#4be8ff',
    soft: 'rgba(75, 232, 255, 0.2)',
    tileBg: 'linear-gradient(155deg, #ffffff 0%, #dff3ff 54%, #9cc8e6 100%)',
    tileInk: '#0b2239',
    border: '#38bdf8',
  },
  {
    name: 'Crimson-Ruby',
    accent: '#ff5c85',
    soft: 'rgba(255, 92, 133, 0.2)',
    tileBg: 'linear-gradient(155deg, #ffe4ec 0%, #fda4af 54%, #e11d48 100%)',
    tileInk: '#2c0410',
    border: '#fb3b6a',
  },
  {
    name: 'Solar Gold',
    accent: '#fbbf24',
    soft: 'rgba(251, 191, 36, 0.22)',
    tileBg: 'linear-gradient(155deg, #fffbeb 0%, #fde68a 54%, #eab308 100%)',
    tileInk: '#3b1d02',
    border: '#f59e0b',
  },
  {
    name: 'Matrix Emerald',
    accent: '#34d399',
    soft: 'rgba(52, 211, 153, 0.2)',
    tileBg: 'linear-gradient(155deg, #ecfdf5 0%, #a7f3d0 54%, #10b981 100%)',
    tileInk: '#042c1f',
    border: '#10b981',
  },
  {
    name: 'Royal Amethyst',
    accent: '#c084fc',
    soft: 'rgba(192, 132, 252, 0.22)',
    tileBg: 'linear-gradient(155deg, #faf5ff 0%, #e9d5ff 54%, #a855f7 100%)',
    tileInk: '#270a45',
    border: '#a855f7',
  },
  {
    name: 'Cobalt Sapphire',
    accent: '#60a5fa',
    soft: 'rgba(96, 165, 250, 0.22)',
    tileBg: 'linear-gradient(155deg, #eff6ff 0%, #bfdbfe 54%, #3b82f6 100%)',
    tileInk: '#0c1f4a',
    border: '#3b82f6',
  },
];

export const LETTER_POINTS: Record<string, number> = {
  A: 1,
  B: 3,
  C: 3,
  D: 2,
  E: 1,
  F: 4,
  G: 2,
  H: 4,
  I: 1,
  J: 8,
  K: 5,
  L: 1,
  M: 3,
  N: 1,
  O: 1,
  P: 3,
  Q: 10,
  R: 1,
  S: 1,
  T: 1,
  U: 1,
  V: 4,
  W: 4,
  X: 8,
  Y: 4,
  Z: 10,
  '?': 0,
};

// Balanced 100-tile English letter distribution (35% vowels / 63% consonants / 2 blanks)
// Trimmed from classic 42% vowels to reduce vowel-flood racks while boosting versatile consonants.
const BASE_DISTRIBUTION: Record<string, number> = {
  A: 8,
  B: 2,
  C: 3,
  D: 5,
  E: 10,
  F: 2,
  G: 3,
  H: 3,
  I: 7,
  J: 1,
  K: 1,
  L: 5,
  M: 3,
  N: 6,
  O: 7,
  P: 2,
  Q: 1,
  R: 7,
  S: 5,
  T: 6,
  U: 3,
  V: 2,
  W: 2,
  X: 1,
  Y: 2,
  Z: 1,
  '?': 2,
};

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const RACK_SIZE = 7;
export const FULL_RACK_BONUS = 35;

export function coordKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseCoordKey(key: string): { x: number; y: number } {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

/**
 * Deterministic infinite bonus-tile lattice across all (x, y) in Z^2.
 * Mirrors classic balanced Scrabble spacing outward forever so there is no edge!
 */
export function getBonusAt(x: number, y: number): BonusType {
  if (x === 0 && y === 0) return 'START';

  const ax = Math.abs(x) % 14;
  const ay = Math.abs(y) % 14;
  const dx = Math.min(ax, 14 - ax);
  const dy = Math.min(ay, 14 - ay);

  // Triple Word corners & mid-axes every 14 cells
  if ((dx === 7 && dy === 7) || (dx === 7 && dy === 0) || (dx === 0 && dy === 7)) {
    return '3W';
  }
  // Double Word diagonals
  if (dx === dy && dx >= 3 && dx <= 6) {
    return '2W';
  }
  // Triple Letter nodes
  if ((dx === 5 && dy === 1) || (dx === 1 && dy === 5) || (dx === 5 && dy === 5)) {
    return '3L';
  }
  // Double Letter nodes
  if (
    (dx === 3 && dy === 0) ||
    (dx === 0 && dy === 3) ||
    (dx === 6 && dy === 2) ||
    (dx === 2 && dy === 6) ||
    (dx === 1 && dy === 1)
  ) {
    return '2L';
  }

  return null;
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a shuffled letter bag scaled to player count so 3–6 player matches
 * have plenty of room to expand across the infinite board.
 */
export function createTileBag(playerCount = 2): string[] {
  const scale = playerCount <= 2 ? 1 : playerCount <= 4 ? 1.4 : 1.8;
  const bag: string[] = [];
  for (const [letter, count] of Object.entries(BASE_DISTRIBUTION)) {
    const qty = Math.max(1, Math.round(count * scale));
    for (let i = 0; i < qty; i++) {
      bag.push(letter);
    }
  }
  return shuffleArray(bag);
}

export function drawTiles(bag: string[], count: number): { drawn: string[]; remaining: string[] } {
  const n = Math.min(count, bag.length);
  return {
    drawn: bag.slice(0, n),
    remaining: bag.slice(n),
  };
}

/**
 * Draws an opening 7-tile rack guaranteed to contain 2 or 3 vowels (no 5-vowel floods
 * or 0-vowel bricks on Turn 1), while leaving the remaining bag cleanly shuffled.
 */
export function drawBalancedOpeningRack(
  bag: string[],
  count = RACK_SIZE
): { drawn: string[]; remaining: string[] } {
  if (bag.length <= count) {
    return { drawn: [...bag], remaining: [] };
  }

  const targetVowels = Math.random() < 0.55 ? 2 : 3;
  const vowelIndices: number[] = [];
  const otherIndices: number[] = [];

  for (let i = 0; i < bag.length; i++) {
    if (VOWELS.has(bag[i])) vowelIndices.push(i);
    else otherIndices.push(i);
  }

  const pickedIndices = new Set<number>();
  const takeVowels = Math.min(targetVowels, vowelIndices.length, count);
  for (let i = 0; i < takeVowels; i++) {
    pickedIndices.add(vowelIndices[i]);
  }

  const needOthers = count - pickedIndices.size;
  const takeOthers = Math.min(needOthers, otherIndices.length);
  for (let i = 0; i < takeOthers; i++) {
    pickedIndices.add(otherIndices[i]);
  }

  // Fallback fill if bag ever ran short on either side
  for (let i = 0; i < bag.length && pickedIndices.size < count; i++) {
    pickedIndices.add(i);
  }

  const drawn: string[] = [];
  const remaining: string[] = [];
  for (let i = 0; i < bag.length; i++) {
    if (pickedIndices.has(i)) drawn.push(bag[i]);
    else remaining.push(bag[i]);
  }

  return {
    drawn: shuffleArray(drawn),
    remaining: shuffleArray(remaining),
  };
}

export function getPointsForTile(letter: string, isBlank = false): number {
  if (isBlank || letter === '?') return 0;
  return LETTER_POINTS[letter.toUpperCase()] ?? 1;
}

/**
 * Computes the dynamic infinite grid bounds (always at least 11x11 centered at 0,0,
 * expanding seamlessly by `margin` cells beyond any placed or pending tile).
 */
export function getBoardBounds(
  board: BoardMap,
  pending: PendingTile[] = [],
  margin = 3
): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = -5;
  let maxX = 5;
  let minY = -5;
  let maxY = 5;

  for (const key of Object.keys(board)) {
    const { x, y } = parseCoordKey(key);
    if (x - margin < minX) minX = x - margin;
    if (x + margin > maxX) maxX = x + margin;
    if (y - margin < minY) minY = y - margin;
    if (y + margin > maxY) maxY = y + margin;
  }

  for (const p of pending) {
    if (p.x - margin < minX) minX = p.x - margin;
    if (p.x + margin > maxX) maxX = p.x + margin;
    if (p.y - margin < minY) minY = p.y - margin;
    if (p.y + margin > maxY) maxY = p.y + margin;
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Validates a set of tentative tile placements on the infinite board,
 * checks every formed main & cross word against the dictionary, and computes exact score.
 */
export function evaluatePlacement(
  board: BoardMap,
  pending: PendingTile[],
  dict: Set<string> | null,
  strictDictionary = true
): PlacementEvaluation {
  if (pending.length === 0) {
    return { valid: false, reason: 'Place tiles on the board', words: [], totalScore: 0, usedAllSeven: false };
  }

  const pendingMap = new Map<string, PendingTile>();
  for (const p of pending) {
    const key = coordKey(p.x, p.y);
    if (board[key]) {
      return { valid: false, reason: 'Square already occupied', words: [], totalScore: 0, usedAllSeven: false };
    }
    if (pendingMap.has(key)) {
      return { valid: false, reason: 'Duplicate tile coordinate', words: [], totalScore: 0, usedAllSeven: false };
    }
    pendingMap.set(key, p);
  }

  const boardIsEmpty = Object.keys(board).length === 0;

  // Check alignment (single row or single column)
  const xs = pending.map((p) => p.x);
  const ys = pending.map((p) => p.y);
  const sameRow = ys.every((y) => y === ys[0]);
  const sameCol = xs.every((x) => x === xs[0]);

  if (!sameRow && !sameCol) {
    return {
      valid: false,
      reason: 'Tiles must be in a single straight row or column',
      words: [],
      totalScore: 0,
      usedAllSeven: false,
    };
  }

  const hasTileAt = (x: number, y: number): boolean => {
    const k = coordKey(x, y);
    return Boolean(board[k] || pendingMap.get(k));
  };

  const getTileAt = (x: number, y: number): { letter: string; points: number; isNew: boolean } | null => {
    const k = coordKey(x, y);
    const p = pendingMap.get(k);
    if (p) return { letter: p.letter.toUpperCase(), points: p.points, isNew: true };
    const b = board[k];
    if (b) return { letter: b.letter.toUpperCase(), points: b.points, isNew: false };
    return null;
  };

  // First move rules
  if (boardIsEmpty) {
    if (pending.length < 2) {
      return {
        valid: false,
        reason: 'First word must be at least 2 letters',
        words: [],
        totalScore: 0,
        usedAllSeven: false,
      };
    }
    if (!pendingMap.has(coordKey(0, 0))) {
      return {
        valid: false,
        reason: 'First word must cover the Center Star ★',
        words: [],
        totalScore: 0,
        usedAllSeven: false,
      };
    }
  } else {
    // Must touch at least one existing board tile orthogonally
    let touchesExisting = false;
    for (const p of pending) {
      if (
        board[coordKey(p.x - 1, p.y)] ||
        board[coordKey(p.x + 1, p.y)] ||
        board[coordKey(p.x, p.y - 1)] ||
        board[coordKey(p.x, p.y + 1)]
      ) {
        touchesExisting = true;
        break;
      }
    }
    if (!touchesExisting) {
      return {
        valid: false,
        reason: 'Word must connect to existing tiles',
        words: [],
        totalScore: 0,
        usedAllSeven: false,
      };
    }
  }

  // Determine main axis & check contiguity (no gaps between min and max placed tiles)
  let horizontal = sameRow;
  if (pending.length === 1) {
    const p = pending[0];
    const hasHorizNeighbor = hasTileAt(p.x - 1, p.y) || hasTileAt(p.x + 1, p.y);
    const hasVertNeighbor = hasTileAt(p.x, p.y - 1) || hasTileAt(p.x, p.y + 1);
    horizontal = hasHorizNeighbor || !hasVertNeighbor;
  }

  if (horizontal) {
    const rowY = ys[0];
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    for (let x = minX; x <= maxX; x++) {
      if (!hasTileAt(x, rowY)) {
        return {
          valid: false,
          reason: 'No gaps allowed between letters',
          words: [],
          totalScore: 0,
          usedAllSeven: false,
        };
      }
    }
  } else {
    const colX = xs[0];
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    for (let y = minY; y <= maxY; y++) {
      if (!hasTileAt(colX, y)) {
        return {
          valid: false,
          reason: 'No gaps allowed between letters',
          words: [],
          totalScore: 0,
          usedAllSeven: false,
        };
      }
    }
  }

  // Helper to scan & score a full word passing through (sx, sy) along (dx, dy)
  const scanWord = (sx: number, sy: number, dx: number, dy: number): FormedWord | null => {
    let cx = sx;
    let cy = sy;
    while (hasTileAt(cx - dx, cy - dy)) {
      cx -= dx;
      cy -= dy;
    }
    const cells: { x: number; y: number }[] = [];
    let word = '';
    let baseScore = 0;
    let wordMult = 1;

    while (hasTileAt(cx, cy)) {
      const tile = getTileAt(cx, cy)!;
      cells.push({ x: cx, y: cy });
      word += tile.letter;

      let letterScore = tile.points;
      if (tile.isNew) {
        const bonus = getBonusAt(cx, cy);
        if (bonus === '2L') letterScore *= 2;
        else if (bonus === '3L') letterScore *= 3;
        else if (bonus === '2W' || bonus === 'START') wordMult *= 2;
        else if (bonus === '3W') wordMult *= 3;
      }
      baseScore += letterScore;
      cx += dx;
      cy += dy;
    }

    if (cells.length < 2) return null;
    return { word, score: baseScore * wordMult, cells };
  };

  const words: FormedWord[] = [];
  const mainDx = horizontal ? 1 : 0;
  const mainDy = horizontal ? 0 : 1;
  const crossDx = horizontal ? 0 : 1;
  const crossDy = horizontal ? 1 : 0;

  const mainWord = scanWord(pending[0].x, pending[0].y, mainDx, mainDy);
  if (mainWord) words.push(mainWord);

  for (const p of pending) {
    const cross = scanWord(p.x, p.y, crossDx, crossDy);
    if (cross) words.push(cross);
  }

  if (words.length === 0) {
    return {
      valid: false,
      reason: 'Form a word of at least 2 letters',
      words: [],
      totalScore: 0,
      usedAllSeven: false,
    };
  }

  // Dictionary verification
  if (strictDictionary && dict) {
    const invalidWords = words.map((w) => w.word).filter((w) => !dict.has(w));
    if (invalidWords.length > 0) {
      return {
        valid: false,
        reason: `Not in dictionary: ${invalidWords.join(', ')}`,
        invalidWords,
        words,
        totalScore: 0,
        usedAllSeven: false,
      };
    }
  }

  const usedAllSeven = pending.length >= RACK_SIZE;
  const totalScore =
    words.reduce((sum, w) => sum + w.score, 0) + (usedAllSeven ? FULL_RACK_BONUS : 0);

  return {
    valid: true,
    words,
    totalScore,
    usedAllSeven,
  };
}
