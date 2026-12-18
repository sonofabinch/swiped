import { Card, DeckStyle, GridCoord, Rank, Suit } from './types';

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
const ROYAL_RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14]; // 36 cards — rich hands!
const CLASSIC_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; // 52 cards

export interface ShoeState {
  grid: Card[][];
  drawPile: Card[];
  discardPile: Card[];
  nextDealSeq: number;
  reshuffleCount: number;
  rngState: number;
  seed: number;
  deckStyle: DeckStyle;
  jesterCount: number;
}

// Fast deterministic PRNG (Mulberry32)
export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, nextState];
}

export function shuffleCards<T>(items: T[], rngState: number): { shuffled: T[]; rngState: number } {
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

export function createDeck(deckStyle: DeckStyle = 'royal', jesterCount = 2): Card[] {
  const ranks = deckStyle === 'royal' ? ROYAL_RANKS : CLASSIC_RANKS;
  const deck: Card[] = [];

  for (const suit of SUITS) {
    for (const rank of ranks) {
      deck.push({
        id: `${rank}${suit}`,
        rank,
        suit,
        isWild: false,
        dealSeq: 0,
      });
    }
  }

  for (let w = 1; w <= jesterCount; w++) {
    deck.push({
      id: `WILD_${w}`,
      rank: 14,
      suit: 'S',
      isWild: true,
      dealSeq: 0,
    });
  }

  return deck;
}

export function createInitialShoe(options?: {
  seed?: number;
  deckStyle?: DeckStyle;
  jesterCount?: number;
}): ShoeState {
  const deckStyle = options?.deckStyle ?? 'royal';
  const jesterCount = options?.jesterCount ?? 2;
  const actualSeed = options?.seed ?? Math.floor(Math.random() * 0x7fffffff);
  const { shuffled, rngState } = shuffleCards(createDeck(deckStyle, jesterCount), actualSeed);

  let nextDealSeq = 1;
  const grid: Card[][] = [];
  let cursor = 0;

  for (let row = 0; row < 5; row++) {
    const rowCards: Card[] = [];
    for (let col = 0; col < 5; col++) {
      rowCards.push({ ...shuffled[cursor++], dealSeq: nextDealSeq++ });
    }
    grid.push(rowCards);
  }

  const drawPile = shuffled.slice(25);

  return {
    grid,
    drawPile,
    discardPile: [],
    nextDealSeq,
    reshuffleCount: 0,
    rngState,
    seed: actualSeed,
    deckStyle,
    jesterCount,
  };
}

export function swapGridCards(shoe: ShoeState, a: GridCoord, b: GridCoord): ShoeState {
  const nextGrid = shoe.grid.map((row) => [...row]);
  const cardA = nextGrid[a.row][a.col];
  const cardB = nextGrid[b.row][b.col];
  nextGrid[a.row][a.col] = cardB;
  nextGrid[b.row][b.col] = cardA;
  return {
    ...shoe,
    grid: nextGrid,
  };
}

export function addWildJesterToShoe(shoe: ShoeState): ShoeState {
  const nextJesterNum = shoe.jesterCount + 1;
  const newJester: Card = {
    id: `WILD_${nextJesterNum}`,
    rank: 14,
    suit: 'S',
    isWild: true,
    dealSeq: 0,
  };
  const { shuffled, rngState } = shuffleCards([...shoe.drawPile, newJester], shoe.rngState);
  return {
    ...shoe,
    drawPile: shuffled,
    rngState,
    jesterCount: nextJesterNum,
  };
}

export function sweepLineAndRefill(
  shoe: ShoeState,
  cells: GridCoord[]
): { nextShoe: ShoeState; reshuffled: boolean } {
  const nextGrid = shoe.grid.map((row) => [...row]);
  const sweptCards: Card[] = cells.map(({ row, col }) => nextGrid[row][col]);

  let drawPile = [...shoe.drawPile];
  let discardPile = [...shoe.discardPile, ...sweptCards];
  let rngState = shoe.rngState;
  let reshuffleCount = shoe.reshuffleCount;
  let reshuffled = false;

  if (drawPile.length < cells.length) {
    const result = shuffleCards(discardPile, rngState);
    rngState = result.rngState;
    drawPile = [...drawPile, ...result.shuffled];
    discardPile = [];
    reshuffleCount += 1;
    reshuffled = true;
  }

  let nextDealSeq = shoe.nextDealSeq;
  for (const { row, col } of cells) {
    const drawn = drawPile.shift();
    if (!drawn) {
      throw new Error('Shoe unexpectedly ran dry during refill');
    }
    nextGrid[row][col] = { ...drawn, dealSeq: nextDealSeq++ };
  }

  return {
    nextShoe: {
      ...shoe,
      grid: nextGrid,
      drawPile,
      discardPile,
      nextDealSeq,
      reshuffleCount,
      rngState,
    },
    reshuffled,
  };
}
