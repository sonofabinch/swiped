export type LootColor = 'R' | 'B' | 'G' | 'Y'; // Ruby, Sapphire, Emerald, Gold

export type LootTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface LootItem {
  id: string; // e.g., "9B" or "KEY_1"
  tier: LootTier; // 1..9 (ignored when isWild is true)
  color: LootColor; // R/B/G/Y (ignored when isWild is true)
  isWild?: boolean; // Skeleton Key Wild
  dealSeq: number;
}

export type HaulRankId =
  | 'master_heist'
  | 'crown_jewel_caper'
  | 'vault_cracker'
  | 'grand_larceny'
  | 'full_duffel'
  | 'color_sweep'
  | 'vault_combo'
  | 'hat_trick'
  | 'twin_haul'
  | 'double_take'
  | 'empty_boxes';

export interface EvaluatedHaul {
  id: HaulRankId;
  label: string;
  shortLabel: string;
  baseValue: number; // in $K
  tier: number; // 0..10
  scoringIndices: number[];
  rankScore: number;
}

export interface GridCoord {
  row: number;
  col: number;
}

export type LineType = 'row' | 'col' | 'diag_main' | 'diag_anti';

export interface LineSelection {
  type: LineType;
  index: number;
  cells: GridCoord[];
}

export type HeistActId = 'mansion' | 'museum' | 'vault';

export interface HeistLocation {
  act: HeistActId;
  name: string;
  subtitle: string;
  themeClass: string;
  actNumber: number;
  floorInAct: number;
}

export type GameMode = 'caper' | 'run';

export interface GameSettings {
  soundEnabled: boolean;
  diagonalsEnabled: boolean;
  sensorPipsEnabled: boolean;
}

export type GadgetId =
  | 'velvet_gloves'
  | 'spare_key'
  | 'color_scanner'
  | 'lockpick_kit'
  | 'glass_cutter'
  | 'signal_jammer';

export interface BurglarGadget {
  id: GadgetId;
  title: string;
  description: string;
}

export interface ActiveGadgets {
  extraSwapsPerTurn: number;
  extraKeys: number;
  sweepComboBonus: number;
  matchBonus: number;
  diagonalsUnlocked: boolean;
  extraSwipesPerFloor: number;
}

export type SecurityBossId = 'laser_grid' | 'deadbolt' | 'guard_patrol' | 'silent_alarm';

export interface SecurityBoss {
  id: SecurityBossId;
  title: string;
  description: string;
}

export interface RunStats {
  mode: GameMode;
  haulTotal: number; // in $K
  swipes: number;
  bestHaul: EvaluatedHaul | null;
  maxStreak: number;
  floor: number;
  locationName: string;
  durationSec: number;
}

export interface HighScoreRecord {
  bestHaul: number;
  bestFloor: number;
  bestStreak: number;
  bestHaulLabel: string | null;
  heistsPlayed: number;
}
