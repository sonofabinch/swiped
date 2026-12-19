import { GridCoord, LootItem, LootTier } from './types';

const TIERS: LootTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const COPIES_PER_TIER = 4; // 9 treasures × 4 copies = 36 items + 2 Wild Keys = 38 total

export interface VaultState {
  grid: LootItem[][];
  reservePile: LootItem[];
  clearedPile: LootItem[];
  nextDealSeq: number;
  restockCount: number;
  rngState: number;
  seed: number;
  keyCount: number;
}

export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, nextState];
}

export function shuffleItems<T>(items: T[], rngState: number): { shuffled: T[]; rngState: number } {
  const copy = [...items];
  let state = rngState;
  for (let i = copy.length - 1; i > 0; i--) {
    const [rand, nextState] = nextRandom(state);
    state = nextState;
    const j = Math.floor(rand * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return { shuffled: copy, rngState: state };
}

export function createLootPool(keyCount = 2): LootItem[] {
  const pool: LootItem[] = [];
  for (const tier of TIERS) {
    for (let copy = 1; copy <= COPIES_PER_TIER; copy++) {
      pool.push({
        id: `${tier}_${copy}`,
        tier,
        isWild: false,
        dealSeq: 0,
      });
    }
  }
  for (let k = 1; k <= keyCount; k++) {
    pool.push({
      id: `KEY_${k}`,
      tier: 9,
      isWild: true,
      dealSeq: 0,
    });
  }
  return pool;
}

export function createInitialVault(options?: { seed?: number; keyCount?: number }): VaultState {
  const keyCount = options?.keyCount ?? 2;
  const actualSeed = options?.seed ?? Math.floor(Math.random() * 0x7fffffff);
  const { shuffled, rngState } = shuffleItems(createLootPool(keyCount), actualSeed);

  let nextDealSeq = 1;
  const grid: LootItem[][] = [];
  let cursor = 0;

  for (let row = 0; row < 5; row++) {
    const rowItems: LootItem[] = [];
    for (let col = 0; col < 5; col++) {
      rowItems.push({ ...shuffled[cursor++], dealSeq: nextDealSeq++ });
    }
    grid.push(rowItems);
  }

  return {
    grid,
    reservePile: shuffled.slice(25),
    clearedPile: [],
    nextDealSeq,
    restockCount: 0,
    rngState,
    seed: actualSeed,
    keyCount,
  };
}

export function swapVaultTiles(vault: VaultState, a: GridCoord, b: GridCoord): VaultState {
  const nextGrid = vault.grid.map((row) => [...row]);
  const itemA = nextGrid[a.row][a.col];
  const itemB = nextGrid[b.row][b.col];
  nextGrid[a.row][a.col] = itemB;
  nextGrid[b.row][b.col] = itemA;
  return { ...vault, grid: nextGrid };
}

export function addSkeletonKey(vault: VaultState): VaultState {
  const nextKeyNum = vault.keyCount + 1;
  const newKey: LootItem = {
    id: `KEY_${nextKeyNum}`,
    tier: 9,
    isWild: true,
    dealSeq: 0,
  };
  const { shuffled, rngState } = shuffleItems([...vault.reservePile, newKey], vault.rngState);
  return {
    ...vault,
    reservePile: shuffled,
    rngState,
    keyCount: nextKeyNum,
  };
}

export function swipeLineAndRefill(
  vault: VaultState,
  cells: GridCoord[]
): { nextVault: VaultState; restocked: boolean } {
  const nextGrid = vault.grid.map((row) => [...row]);
  const swipedItems = cells.map(({ row, col }) => nextGrid[row][col]);

  let reservePile = [...vault.reservePile];
  let clearedPile = [...vault.clearedPile, ...swipedItems];
  let rngState = vault.rngState;
  let restockCount = vault.restockCount;
  let restocked = false;

  if (reservePile.length < cells.length) {
    const res = shuffleItems(clearedPile, rngState);
    rngState = res.rngState;
    reservePile = [...reservePile, ...res.shuffled];
    clearedPile = [];
    restockCount += 1;
    restocked = true;
  }

  let nextDealSeq = vault.nextDealSeq;
  for (const { row, col } of cells) {
    const drawn = reservePile.shift();
    if (!drawn) throw new Error('Vault reserve unexpectedly empty');
    nextGrid[row][col] = { ...drawn, dealSeq: nextDealSeq++ };
  }

  return {
    nextVault: {
      ...vault,
      grid: nextGrid,
      reservePile,
      clearedPile,
      nextDealSeq,
      restockCount,
      rngState,
    },
    restocked,
  };
}
