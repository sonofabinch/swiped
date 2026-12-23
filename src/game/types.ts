export type Suit = 'S' | 'H' | 'D' | 'C';

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string; // e.g., "14S" or "WILD_1"
  rank: Rank; // ignored when isWild is true
  suit: Suit; // ignored when isWild is true
  isWild?: boolean;
  dealSeq: number;
}

export type HandRankId =
  | 'five_of_a_kind'
  | 'royal_flush'
  | 'straight_flush'
  | 'four_of_a_kind'
  | 'full_house'
  | 'flush'
  | 'straight'
  | 'three_of_a_kind'
  | 'two_pair'
  | 'one_pair'
  | 'high_card';

export interface EvaluatedHand {
  id: HandRankId;
  label: string;
  shortLabel: string;
  basePoints: number;
  tier: number; // 0 = high_card .. 10 = five_of_a_kind
  scoringIndices: number[]; // indices (0..4) in the 5-card line that form the hand
  rankScore: number; // comparable strength including tie-breakers
}

export interface GridCoord {
  row: number;
  col: number;
}

export type LineType = 'row' | 'col' | 'diag_main' | 'diag_anti';

export interface LineSelection {
  type: LineType;
  index: number; // 0..4 for row/col, 0 for diagonals
  cells: GridCoord[];
}

export type GameMode = 'ante' | 'stakes';

export type DeckStyle = 'royal' | 'classic';

export interface GameSettings {
  soundEnabled: boolean;
  fourColorDeck: boolean;
  diagonalsEnabled: boolean;
  deckStyle: DeckStyle;
  lineGlintEnabled: boolean;
}

export type PerkId =
  | 'extra_swap'
  | 'extra_jester'
  | 'flush_straight_boost'
  | 'pair_boost'
  | 'unlock_diagonals'
  | 'extra_swipe';

export interface TavernPerk {
  id: PerkId;
  title: string;
  description: string;
}

export interface ActivePerks {
  extraSwapsPerTurn: number;
  extraJesters: number;
  flushStraightBonus: number;
  pairBonus: number;
  diagonalsUnlocked: boolean;
  extraSwipesPerRound: number;
}

export type BossRuleId = 'tax_collector' | 'iron_table' | 'short_fuse' | 'house_cut';

export interface BossRule {
  id: BossRuleId;
  title: string;
  description: string;
}

export type RoyaleAct = 'mansion' | 'museum' | 'vault';

export interface RoyaleVenue {
  act: RoyaleAct;
  name: string;
  materialLabel: string;
  subtitle: string;
  themeClass: 'theme-mansion' | 'theme-museum' | 'theme-vault';
  actNumber: number;
  floorInAct: number;
}

export interface RunStats {
  mode: GameMode;
  score: number;
  swipes: number;
  bestHand: EvaluatedHand | null;
  maxStreak: number;
  level: number;
  handsCount: Partial<Record<HandRankId, number>>;
  durationSec: number;
}

export interface HighScoreRecord {
  bestScore: number;
  bestLevel: number;
  bestStreak: number;
  bestHandLabel: string | null;
  gamesPlayed: number;
}
