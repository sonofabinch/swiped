import {
  ActivePerks,
  BossRule,
  Card,
  EvaluatedHand,
  GridCoord,
  HandRankId,
  LineSelection,
  LineType,
  Rank,
  Suit,
} from './types';

export interface HandDefinition {
  id: HandRankId;
  label: string;
  shortLabel: string;
  basePoints: number;
  tier: number;
  example: string;
}

export const HAND_DEFINITIONS: HandDefinition[] = [
  { id: 'five_of_a_kind', label: 'Five of a Kind', shortLabel: 'FIVE KIND', basePoints: 320, tier: 10, example: '4 of a kind + Wild Jester' },
  { id: 'royal_flush', label: 'Royal Flush', shortLabel: 'ROYAL', basePoints: 300, tier: 9, example: '10 J Q K A same suit' },
  { id: 'straight_flush', label: 'Straight Flush', shortLabel: 'STR FLUSH', basePoints: 180, tier: 8, example: '5 in a row, same suit' },
  { id: 'four_of_a_kind', label: 'Four of a Kind', shortLabel: '4 OF A KIND', basePoints: 120, tier: 7, example: '4 matching ranks' },
  { id: 'full_house', label: 'Full House', shortLabel: 'FULL HOUSE', basePoints: 85, tier: 6, example: '3 of a kind + a pair' },
  { id: 'flush', label: 'Flush', shortLabel: 'FLUSH', basePoints: 65, tier: 5, example: 'Any 5 same suit' },
  { id: 'straight', label: 'Straight', shortLabel: 'STRAIGHT', basePoints: 50, tier: 4, example: '5 sequential ranks' },
  { id: 'three_of_a_kind', label: 'Three of a Kind', shortLabel: '3 OF A KIND', basePoints: 35, tier: 3, example: '3 matching ranks' },
  { id: 'two_pair', label: 'Two Pair', shortLabel: 'TWO PAIR', basePoints: 22, tier: 2, example: '2 separate pairs' },
  { id: 'one_pair', label: 'One Pair', shortLabel: 'PAIR', basePoints: 12, tier: 1, example: '2 matching ranks' },
  { id: 'high_card', label: 'High Card', shortLabel: 'HIGH CARD', basePoints: 0, tier: 0, example: 'No match — refreshes 5 cards' },
];

const HAND_DEF_MAP: Record<HandRankId, HandDefinition> = HAND_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<HandRankId, HandDefinition>
);

export const STREAK_MULTIPLIERS = [1, 1.25, 1.5, 2, 2.5, 3] as const;

export const DIAGONAL_MULTIPLIER = 1.5;

export function getStreakMultiplier(streak: number): number {
  const clamped = Math.max(0, Math.min(streak, STREAK_MULTIPLIERS.length - 1));
  return STREAK_MULTIPLIERS[clamped];
}

export function formatRank(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

export function formatSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'S':
      return '♠';
    case 'H':
      return '♥';
    case 'D':
      return '♦';
    case 'C':
      return '♣';
  }
}

function encodeRankScore(tier: number, kickers: number[]): number {
  let score = tier;
  for (let i = 0; i < 5; i++) {
    score = score * 16 + (kickers[i] ?? 0);
  }
  return score;
}

/**
 * Checks whether a set of distinct natural ranks can be completed into a 5-card straight
 * using the remaining wild cards. Returns the highest possible top rank of the straight, or 0.
 */
function findBestStraightHigh(distinctNaturalRanks: number[]): number {
  // Check high-to-low standard 5-rank windows: [10..14] down to [2..6]
  for (let high = 14; high >= 6; high--) {
    const low = high - 4;
    if (distinctNaturalRanks.every((r) => r >= low && r <= high)) {
      return high;
    }
  }
  // Check Ace-low wheel straight [14, 2, 3, 4, 5]
  if (distinctNaturalRanks.every((r) => r === 14 || (r >= 2 && r <= 5))) {
    return 5;
  }
  return 0;
}

export function evaluateHand(cards: Card[]): EvaluatedHand {
  if (cards.length !== 5) {
    throw new Error(`evaluateHand requires exactly 5 cards, received ${cards.length}`);
  }

  const wildIndices: number[] = [];
  const naturalEntries: { card: Card; idx: number }[] = [];

  cards.forEach((card, idx) => {
    if (card.isWild) {
      wildIndices.push(idx);
    } else {
      naturalEntries.push({ card, idx });
    }
  });

  const wildCount = wildIndices.length;
  const allIndices = [0, 1, 2, 3, 4];

  // Edge case: all 5 wilds
  if (naturalEntries.length === 0) {
    const def = HAND_DEF_MAP.five_of_a_kind;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [14]),
    };
  }

  const isFlush = naturalEntries.every(({ card }) => card.suit === naturalEntries[0].card.suit);

  // Group natural cards by rank while preserving original indices
  const rankGroups = new Map<Rank, number[]>();
  naturalEntries.forEach(({ card, idx }) => {
    const existing = rankGroups.get(card.rank);
    if (existing) {
      existing.push(idx);
    } else {
      rankGroups.set(card.rank, [idx]);
    }
  });

  // Sort groups by count descending, then rank descending
  const groups = Array.from(rankGroups.entries()).sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  const topGroupRank = groups[0][0];
  const topGroupIndices = groups[0][1];
  const maxNaturalCount = topGroupIndices.length;
  const allNaturalDistinct = groups.length === naturalEntries.length;

  // 1. Five of a Kind (requires at least 1 wild card)
  if (maxNaturalCount + wildCount >= 5) {
    const def = HAND_DEF_MAP.five_of_a_kind;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [topGroupRank]),
    };
  }

  // 2 & 3. Royal Flush / Straight Flush
  const straightHigh = allNaturalDistinct
    ? findBestStraightHigh(groups.map(([r]) => r))
    : 0;

  if (isFlush && straightHigh > 0) {
    if (straightHigh === 14) {
      const def = HAND_DEF_MAP.royal_flush;
      return {
        ...def,
        scoringIndices: allIndices,
        rankScore: encodeRankScore(def.tier, [14]),
      };
    }
    const def = HAND_DEF_MAP.straight_flush;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [straightHigh]),
    };
  }

  // 4. Four of a Kind
  if (maxNaturalCount + wildCount >= 4) {
    const def = HAND_DEF_MAP.four_of_a_kind;
    const kicker = groups[1]?.[0] ?? 14;
    return {
      ...def,
      scoringIndices: [...topGroupIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, [topGroupRank, kicker]),
    };
  }

  // 5. Full House
  // Natural 3+2 (0 wilds) OR Natural 2+2 + 1 wild
  if (
    groups.length >= 2 &&
    ((maxNaturalCount === 3 && groups[1][1].length === 2) ||
      (wildCount === 1 && maxNaturalCount === 2 && groups[1][1].length === 2))
  ) {
    const def = HAND_DEF_MAP.full_house;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [topGroupRank, groups[1][0]]),
    };
  }

  // 6. Flush
  if (isFlush) {
    const def = HAND_DEF_MAP.flush;
    const kickers = [
      ...Array(wildCount).fill(14),
      ...naturalEntries.map(({ card }) => card.rank).sort((a, b) => b - a),
    ].slice(0, 5);
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 7. Straight
  if (straightHigh > 0) {
    const def = HAND_DEF_MAP.straight;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [straightHigh]),
    };
  }

  // 8. Three of a Kind
  if (maxNaturalCount + wildCount >= 3) {
    const def = HAND_DEF_MAP.three_of_a_kind;
    const kickers = [topGroupRank, ...groups.slice(1).map(([r]) => r)];
    return {
      ...def,
      scoringIndices: [...topGroupIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 9. Two Pair (0 wilds only; with a wild + pair, Trips is already higher)
  if (groups.length >= 2 && maxNaturalCount === 2 && groups[1][1].length === 2) {
    const def = HAND_DEF_MAP.two_pair;
    const kickers = [topGroupRank, groups[1][0], groups[2]?.[0] ?? 0];
    return {
      ...def,
      scoringIndices: [...topGroupIndices, ...groups[1][1]],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 10. One Pair
  if (maxNaturalCount + wildCount >= 2) {
    const def = HAND_DEF_MAP.one_pair;
    const kickers = [topGroupRank, ...groups.slice(1).map(([r]) => r)];
    return {
      ...def,
      scoringIndices: [...topGroupIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 11. High Card
  const def = HAND_DEF_MAP.high_card;
  const kickers = groups.map(([r]) => r);
  return {
    ...def,
    scoringIndices: [...topGroupIndices],
    rankScore: encodeRankScore(def.tier, kickers),
  };
}

export interface SwipeReward {
  points: number;
  multiplier: number;
  diagonalBonus: boolean;
  nextStreak: number;
  streakBroken: boolean;
  jackpotBurst: boolean;
  taxedByBoss: boolean;
}

export function calculateSwipeReward(
  hand: EvaluatedHand,
  currentStreak: number,
  isDiagonal: boolean,
  perks?: ActivePerks,
  bossRule?: BossRule | null
): SwipeReward {
  const isHighCard = hand.tier === 0;
  const taxedByBoss = bossRule?.id === 'tax_collector' && hand.tier > 0 && hand.tier <= 2;

  let nextStreak = currentStreak;
  let streakBroken = false;

  if (isHighCard || taxedByBoss) {
    streakBroken = currentStreak > 0;
    nextStreak = 0;
  } else if (hand.tier >= 2) {
    // Two Pair or better builds Streak Multiplier; One Pair holds streak steady!
    nextStreak = Math.min(currentStreak + 1, STREAK_MULTIPLIERS.length - 1);
  }

  let base = taxedByBoss ? 0 : hand.basePoints;
  if (perks && !isHighCard && !taxedByBoss) {
    if (
      perks.flushStraightBonus > 0 &&
      (hand.id === 'flush' ||
        hand.id === 'straight' ||
        hand.id === 'straight_flush' ||
        hand.id === 'royal_flush')
    ) {
      base += perks.flushStraightBonus;
    }
    if (
      perks.pairBonus > 0 &&
      (hand.id === 'one_pair' || hand.id === 'two_pair' || hand.id === 'three_of_a_kind')
    ) {
      base += perks.pairBonus;
    }
  }

  let multiplier = isHighCard || taxedByBoss ? 1 : getStreakMultiplier(currentStreak);
  if (bossRule?.id === 'house_cut') {
    multiplier = Math.min(multiplier, 2);
  }
  const diagMult = !isHighCard && !taxedByBoss && isDiagonal ? DIAGONAL_MULTIPLIER : 1;
  const points = Math.round(base * multiplier * diagMult);

  return {
    points,
    multiplier,
    diagonalBonus: !isHighCard && !taxedByBoss && isDiagonal,
    nextStreak,
    streakBroken,
    jackpotBurst: hand.id === 'royal_flush' || hand.id === 'five_of_a_kind',
    taxedByBoss,
  };
}

export function getLineSelection(type: LineType, index: number): LineSelection {
  const cells: GridCoord[] = [];
  if (type === 'row') {
    for (let col = 0; col < 5; col++) cells.push({ row: index, col });
  } else if (type === 'col') {
    for (let row = 0; row < 5; row++) cells.push({ row, col: index });
  } else if (type === 'diag_main') {
    for (let i = 0; i < 5; i++) cells.push({ row: i, col: i });
  } else {
    for (let i = 0; i < 5; i++) cells.push({ row: i, col: 4 - i });
  }
  return { type, index, cells };
}

export function getAllLines(includeDiagonals: boolean): LineSelection[] {
  const lines: LineSelection[] = [];
  for (let i = 0; i < 5; i++) {
    lines.push(getLineSelection('row', i));
    lines.push(getLineSelection('col', i));
  }
  if (includeDiagonals) {
    lines.push(getLineSelection('diag_main', 0));
    lines.push(getLineSelection('diag_anti', 0));
  }
  return lines;
}

export function getLineCards(grid: Card[][], line: LineSelection): Card[] {
  return line.cells.map(({ row, col }) => grid[row][col]);
}

export function findBestLineOnBoard(
  grid: Card[][],
  includeDiagonals: boolean
): { line: LineSelection; hand: EvaluatedHand } {
  const lines = getAllLines(includeDiagonals);
  let bestLine = lines[0];
  let bestHand = evaluateHand(getLineCards(grid, bestLine));

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const hand = evaluateHand(getLineCards(grid, line));
    if (hand.rankScore > bestHand.rankScore) {
      bestLine = line;
      bestHand = hand;
    }
  }
  return { line: bestLine, hand: bestHand };
}

/**
 * Returns row/col indices that currently hold a strong hand (tier >= 3: 3-of-a-Kind or better)
 * for subtle golden edge glints on the table frame.
 */
export function findHotLines(grid: Card[][]): { hotRows: Set<number>; hotCols: Set<number> } {
  const hotRows = new Set<number>();
  const hotCols = new Set<number>();

  for (let i = 0; i < 5; i++) {
    const rowHand = evaluateHand(getLineCards(grid, getLineSelection('row', i)));
    if (rowHand.tier >= 3) hotRows.add(i);

    const colHand = evaluateHand(getLineCards(grid, getLineSelection('col', i)));
    if (colHand.tier >= 3) hotCols.add(i);
  }
  return { hotRows, hotCols };
}
