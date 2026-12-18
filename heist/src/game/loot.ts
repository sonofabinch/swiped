import {
  ActiveGadgets,
  EvaluatedHaul,
  GridCoord,
  HaulRankId,
  LineSelection,
  LineType,
  LootColor,
  LootItem,
  LootTier,
  SecurityBoss,
} from './types';

export interface LootMeta {
  tier: LootTier;
  name: string;
  shortName: string;
}

export const LOOT_META: Record<LootTier, LootMeta> = {
  1: { tier: 1, name: 'Coin Pouch', shortName: 'Pouch' },
  2: { tier: 2, name: 'Pocket Watch', shortName: 'Watch' },
  3: { tier: 3, name: 'Gem Ring', shortName: 'Ring' },
  4: { tier: 4, name: 'Royal Chalice', shortName: 'Chalice' },
  5: { tier: 5, name: 'Medallion', shortName: 'Amulet' },
  6: { tier: 6, name: 'Jeweled Dagger', shortName: 'Dagger' },
  7: { tier: 7, name: 'Fabergé Egg', shortName: 'Egg' },
  8: { tier: 8, name: 'Royal Crown', shortName: 'Crown' },
  9: { tier: 9, name: 'Star Diamond', shortName: 'Diamond' },
};

export const COLOR_NAMES: Record<LootColor, string> = {
  R: 'Ruby',
  B: 'Sapphire',
  G: 'Emerald',
  Y: 'Gold',
};

export interface HaulDefinition {
  id: HaulRankId;
  label: string;
  shortLabel: string;
  baseValue: number;
  tier: number;
  example: string;
}

export const HAUL_DEFINITIONS: HaulDefinition[] = [
  { id: 'master_heist', label: 'Master Heist', shortLabel: 'MASTER', baseValue: 320, tier: 10, example: '4 matching items + Skeleton Key' },
  { id: 'crown_jewel_caper', label: 'Crown Jewel Caper', shortLabel: 'CROWN CAPER', baseValue: 300, tier: 9, example: '5-6-7-8-9 all in one color' },
  { id: 'vault_cracker', label: 'Vault Cracker', shortLabel: 'CRACKER', baseValue: 180, tier: 8, example: '5 numbers in order, same color' },
  { id: 'grand_larceny', label: 'Grand Larceny', shortLabel: '4 OF A KIND', baseValue: 120, tier: 7, example: '4 identical treasures' },
  { id: 'full_duffel', label: 'Full Duffel', shortLabel: 'FULL DUFFEL', baseValue: 85, tier: 6, example: '3 of one item + 2 of another' },
  { id: 'color_sweep', label: 'Color Sweep', shortLabel: 'COLOR SWEEP', baseValue: 65, tier: 5, example: 'Any 5 of the same gem color' },
  { id: 'vault_combo', label: 'Vault Combo', shortLabel: 'VAULT COMBO', baseValue: 50, tier: 4, example: '5 numbers in sequence (e.g. 3-4-5-6-7)' },
  { id: 'hat_trick', label: 'Hat Trick', shortLabel: 'HAT TRICK', baseValue: 35, tier: 3, example: '3 identical treasures' },
  { id: 'twin_haul', label: 'Twin Haul', shortLabel: 'TWIN HAUL', baseValue: 22, tier: 2, example: '2 separate matching pairs' },
  { id: 'double_take', label: 'Double Take', shortLabel: 'PAIR', baseValue: 12, tier: 1, example: '2 matching treasures' },
  { id: 'empty_boxes', label: 'Empty Boxes', shortLabel: 'CLEAR', baseValue: 0, tier: 0, example: 'No match — swaps in 5 fresh boxes' },
];

const HAUL_DEF_MAP: Record<HaulRankId, HaulDefinition> = HAUL_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<HaulRankId, HaulDefinition>
);

export const STREAK_MULTIPLIERS = [1, 1.25, 1.5, 2, 2.5, 3] as const;

export const DIAGONAL_MULTIPLIER = 1.5;

export function getStreakMultiplier(streak: number): number {
  const clamped = Math.max(0, Math.min(streak, STREAK_MULTIPLIERS.length - 1));
  return STREAK_MULTIPLIERS[clamped];
}

export function formatCash(amountK: number): string {
  const abs = Math.abs(Math.round(amountK));
  const sign = amountK < 0 ? '−' : '';
  return `${sign}$${abs.toLocaleString()}K`;
}

function encodeRankScore(tier: number, kickers: number[]): number {
  let score = tier;
  for (let i = 0; i < 5; i++) {
    score = score * 16 + (kickers[i] ?? 0);
  }
  return score;
}

/**
 * Checks whether distinct natural loot tiers (1..9) fit inside a 5-number sequence
 * [low..low+4] using remaining Skeleton Key wilds. Returns highest top number (5..9), or 0.
 */
function findBestComboHigh(distinctNaturalTiers: number[]): number {
  for (let high = 9; high >= 5; high--) {
    const low = high - 4;
    if (distinctNaturalTiers.every((t) => t >= low && t <= high)) {
      return high;
    }
  }
  return 0;
}

export function evaluateHaul(items: LootItem[]): EvaluatedHaul {
  if (items.length !== 5) {
    throw new Error(`evaluateHaul requires exactly 5 items, received ${items.length}`);
  }

  const wildIndices: number[] = [];
  const naturalEntries: { item: LootItem; idx: number }[] = [];

  items.forEach((item, idx) => {
    if (item.isWild) {
      wildIndices.push(idx);
    } else {
      naturalEntries.push({ item, idx });
    }
  });

  const wildCount = wildIndices.length;
  const allIndices = [0, 1, 2, 3, 4];

  if (naturalEntries.length === 0) {
    const def = HAUL_DEF_MAP.master_heist;
    return { ...def, scoringIndices: allIndices, rankScore: encodeRankScore(def.tier, [9]) };
  }

  const isColorSweep = naturalEntries.every(
    ({ item }) => item.color === naturalEntries[0].item.color
  );

  const tierGroups = new Map<LootTier, number[]>();
  naturalEntries.forEach(({ item, idx }) => {
    const existing = tierGroups.get(item.tier);
    if (existing) existing.push(idx);
    else tierGroups.set(item.tier, [idx]);
  });

  const groups = Array.from(tierGroups.entries()).sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  const topTier = groups[0][0];
  const topIndices = groups[0][1];
  const maxNaturalCount = topIndices.length;
  const allNaturalDistinct = groups.length === naturalEntries.length;

  // 1. Master Heist (5 of a Kind via Skeleton Keys)
  if (maxNaturalCount + wildCount >= 5) {
    const def = HAUL_DEF_MAP.master_heist;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [topTier]),
    };
  }

  // 2 & 3. Crown Jewel Caper (5-6-7-8-9 same color) / Vault Cracker (any 5-run same color)
  const comboHigh = allNaturalDistinct ? findBestComboHigh(groups.map(([t]) => t)) : 0;
  if (isColorSweep && comboHigh > 0) {
    if (comboHigh === 9) {
      const def = HAUL_DEF_MAP.crown_jewel_caper;
      return {
        ...def,
        scoringIndices: allIndices,
        rankScore: encodeRankScore(def.tier, [9]),
      };
    }
    const def = HAUL_DEF_MAP.vault_cracker;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [comboHigh]),
    };
  }

  // 4. Grand Larceny (4 of a Kind)
  if (maxNaturalCount + wildCount >= 4) {
    const def = HAUL_DEF_MAP.grand_larceny;
    const kicker = groups[1]?.[0] ?? 9;
    return {
      ...def,
      scoringIndices: [...topIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, [topTier, kicker]),
    };
  }

  // 5. Full Duffel (3 + 2)
  if (
    groups.length >= 2 &&
    ((maxNaturalCount === 3 && groups[1][1].length === 2) ||
      (wildCount === 1 && maxNaturalCount === 2 && groups[1][1].length === 2))
  ) {
    const def = HAUL_DEF_MAP.full_duffel;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [topTier, groups[1][0]]),
    };
  }

  // 6. Color Sweep (Flush)
  if (isColorSweep) {
    const def = HAUL_DEF_MAP.color_sweep;
    const kickers = [
      ...Array(wildCount).fill(9),
      ...naturalEntries.map(({ item }) => item.tier).sort((a, b) => b - a),
    ].slice(0, 5);
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 7. Vault Combo (Straight)
  if (comboHigh > 0) {
    const def = HAUL_DEF_MAP.vault_combo;
    return {
      ...def,
      scoringIndices: allIndices,
      rankScore: encodeRankScore(def.tier, [comboHigh]),
    };
  }

  // 8. Hat Trick (3 of a Kind)
  if (maxNaturalCount + wildCount >= 3) {
    const def = HAUL_DEF_MAP.hat_trick;
    const kickers = [topTier, ...groups.slice(1).map(([t]) => t)];
    return {
      ...def,
      scoringIndices: [...topIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 9. Twin Haul (Two Pair)
  if (groups.length >= 2 && maxNaturalCount === 2 && groups[1][1].length === 2) {
    const def = HAUL_DEF_MAP.twin_haul;
    const kickers = [topTier, groups[1][0], groups[2]?.[0] ?? 0];
    return {
      ...def,
      scoringIndices: [...topIndices, ...groups[1][1]],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 10. Double Take (One Pair)
  if (maxNaturalCount + wildCount >= 2) {
    const def = HAUL_DEF_MAP.double_take;
    const kickers = [topTier, ...groups.slice(1).map(([t]) => t)];
    return {
      ...def,
      scoringIndices: [...topIndices, ...wildIndices],
      rankScore: encodeRankScore(def.tier, kickers),
    };
  }

  // 11. Empty Boxes (No Match)
  const def = HAUL_DEF_MAP.empty_boxes;
  return {
    ...def,
    scoringIndices: [...topIndices],
    rankScore: encodeRankScore(def.tier, groups.map(([t]) => t)),
  };
}

export interface SwipePayout {
  valueK: number;
  multiplier: number;
  diagonalBonus: boolean;
  nextStreak: number;
  streakBroken: boolean;
  jackpotBurst: boolean;
  blockedByBoss: boolean;
}

export function calculateSwipeHaul(
  haul: EvaluatedHaul,
  currentStreak: number,
  isDiagonal: boolean,
  gadgets?: ActiveGadgets,
  boss?: SecurityBoss | null
): SwipePayout {
  const isEmpty = haul.tier === 0;
  const blockedByBoss = boss?.id === 'laser_grid' && haul.tier > 0 && haul.tier <= 2;

  let nextStreak = currentStreak;
  let streakBroken = false;

  if (isEmpty || blockedByBoss) {
    streakBroken = currentStreak > 0;
    nextStreak = 0;
  } else if (haul.tier >= 2) {
    nextStreak = Math.min(currentStreak + 1, STREAK_MULTIPLIERS.length - 1);
  }

  let base = blockedByBoss ? 0 : haul.baseValue;
  if (gadgets && !isEmpty && !blockedByBoss) {
    if (
      gadgets.sweepComboBonus > 0 &&
      (haul.id === 'color_sweep' ||
        haul.id === 'vault_combo' ||
        haul.id === 'vault_cracker' ||
        haul.id === 'crown_jewel_caper')
    ) {
      base += gadgets.sweepComboBonus;
    }
    if (
      gadgets.matchBonus > 0 &&
      (haul.id === 'double_take' || haul.id === 'twin_haul' || haul.id === 'hat_trick')
    ) {
      base += gadgets.matchBonus;
    }
  }

  let multiplier = isEmpty || blockedByBoss ? 1 : getStreakMultiplier(currentStreak);
  if (boss?.id === 'silent_alarm') {
    multiplier = Math.min(multiplier, 2);
  }
  const diagMult = !isEmpty && !blockedByBoss && isDiagonal ? DIAGONAL_MULTIPLIER : 1;
  const valueK = Math.round(base * multiplier * diagMult);

  return {
    valueK,
    multiplier,
    diagonalBonus: !isEmpty && !blockedByBoss && isDiagonal,
    nextStreak,
    streakBroken,
    jackpotBurst: haul.id === 'crown_jewel_caper' || haul.id === 'master_heist',
    blockedByBoss,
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

export function getLineItems(grid: LootItem[][], line: LineSelection): LootItem[] {
  return line.cells.map(({ row, col }) => grid[row][col]);
}

export function findBestLineOnWall(
  grid: LootItem[][],
  includeDiagonals: boolean
): { line: LineSelection; haul: EvaluatedHaul } {
  const lines = getAllLines(includeDiagonals);
  let bestLine = lines[0];
  let bestHaul = evaluateHaul(getLineItems(grid, bestLine));

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const haul = evaluateHaul(getLineItems(grid, line));
    if (haul.rankScore > bestHaul.rankScore) {
      bestLine = line;
      bestHaul = haul;
    }
  }
  return { line: bestLine, haul: bestHaul };
}

export function findHotLines(grid: LootItem[][]): {
  hotRows: Set<number>;
  hotCols: Set<number>;
} {
  const hotRows = new Set<number>();
  const hotCols = new Set<number>();

  for (let i = 0; i < 5; i++) {
    const rowHaul = evaluateHaul(getLineItems(grid, getLineSelection('row', i)));
    if (rowHaul.tier >= 3) hotRows.add(i);

    const colHaul = evaluateHaul(getLineItems(grid, getLineSelection('col', i)));
    if (colHaul.tier >= 3) hotCols.add(i);
  }
  return { hotRows, hotCols };
}
