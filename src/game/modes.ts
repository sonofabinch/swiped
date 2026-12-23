import { GadgetId } from '../../shared-art/types';
import { ActivePerks, BossRule, GameMode, PerkId, RoyaleVenue, TavernPerk } from './types';

export function getVenueForRound(round: number): RoyaleVenue {
  const zeroBased = Math.max(0, round - 1);
  const actCycle = Math.floor(zeroBased / 3) % 3;
  const floorInAct = (zeroBased % 3) + 1;

  if (actCycle === 0) {
    return {
      act: 'mansion',
      name: 'The Mansion',
      materialLabel: 'Royal Carpet',
      subtitle: 'Velvet Parlor Table',
      themeClass: 'theme-mansion',
      actNumber: 1,
      floorInAct,
    };
  }

  if (actCycle === 1) {
    return {
      act: 'museum',
      name: 'Grand Museum',
      materialLabel: 'Gallery Marble',
      subtitle: 'Moonlit Marble Hall',
      themeClass: 'theme-museum',
      actNumber: 2,
      floorInAct,
    };
  }

  return {
    act: 'vault',
    name: 'Royal Bank Vault',
    materialLabel: 'Brushed Steel',
    subtitle: 'High-Stakes Steel Vault',
    themeClass: 'theme-vault',
    actNumber: 3,
    floorInAct,
  };
}

export const PERK_AWARD_ICON: Record<PerkId, GadgetId> = {
  extra_swap: 'velvet_gloves',
  extra_jester: 'spare_key',
  flush_straight_boost: 'safe_cracker',
  pair_boost: 'lockpick_kit',
  unlock_diagonals: 'glass_cutter',
  extra_swipe: 'signal_jammer',
};

export const ANTE_CONFIG = {
  startingGold: 100,
  maxDisplayMeter: 160,
  roundClearGoldBonus: 25,
  baseSwapsPerTurn: 1,
  getAnteCost(round: number): number {
    // Relaxed progression: Round 1 = -16, Round 2 = -20, Round 3 = -24...
    return 16 + (round - 1) * 4;
  },
  getRoundTarget(round: number): number {
    return 180 + (round - 1) * 85;
  },
};

export const STAKES_CONFIG = {
  baseSwipesPerRound: 7,
  baseSwapsPerTurn: 1,
  leftoverSwipeBonus: 25,
  getRoundTarget(round: number): number {
    // Compounding challenge curve: R1=290, R2=460, R3=700, R4=1000, R5=1360, R6=1790...
    const raw = 290 + (round - 1) * 140 + Math.pow(round - 1, 2) * 32;
    return Math.round(raw / 10) * 10;
  },
};

export const BOSS_RULES: BossRule[] = [
  {
    id: 'tax_collector',
    title: 'The Tax Collector',
    description: 'Pairs & Two Pair score 0 this round — hunt Trips, Straights & Flushes!',
  },
  {
    id: 'iron_table',
    title: 'Iron Table',
    description: 'Card Swaps are locked this round — pure sight-reading!',
  },
  {
    id: 'short_fuse',
    title: 'Short Fuse',
    description: 'Only 5 base Swipes to beat the House target!',
  },
  {
    id: 'house_cut',
    title: 'The House Cut',
    description: 'Streak resets to 1× and is capped at 2× max this round!',
  },
];

export function getBossRuleForRound(round: number): BossRule | null {
  if (round < 3 || round % 3 !== 0) return null;
  const bossIdx = (Math.floor(round / 3) - 1) % BOSS_RULES.length;
  return BOSS_RULES[bossIdx];
}

export const DEFAULT_PERKS: ActivePerks = {
  extraSwapsPerTurn: 0,
  extraJesters: 0,
  flushStraightBonus: 0,
  pairBonus: 0,
  diagonalsUnlocked: false,
  extraSwipesPerRound: 0,
};

export const TAVERN_PERK_POOL: TavernPerk[] = [
  {
    id: 'extra_swap',
    title: 'Sleight of Hand',
    description: '+1 extra Card Swap available on every swipe',
  },
  {
    id: 'extra_jester',
    title: 'Court Jester',
    description: 'Shuffle an extra Wild Jester card into the Royal Shoe',
  },
  {
    id: 'flush_straight_boost',
    title: 'Royal Banner',
    description: 'Flushes & Straights pay +25 bonus base points',
  },
  {
    id: 'pair_boost',
    title: 'Lucky Tavern Coins',
    description: 'Pairs, Two Pairs & Trips pay +8 bonus base points',
  },
  {
    id: 'unlock_diagonals',
    title: 'Crossed Swords',
    description: 'Unlock corner-to-corner Diagonal Swipes for a 1.5× bonus',
  },
  {
    id: 'extra_swipe',
    title: 'Another Round!',
    description: '+1 extra Swipe per round in Tavern Stakes',
  },
];

export function pickPerkChoices(
  current: ActivePerks,
  count = 3,
  mode: GameMode = 'stakes'
): TavernPerk[] {
  const eligible = TAVERN_PERK_POOL.filter((p) => {
    if (p.id === 'unlock_diagonals' && current.diagonalsUnlocked) return false;
    if (p.id === 'extra_swap' && current.extraSwapsPerTurn >= 1) return false;
    if (p.id === 'extra_jester' && current.extraJesters >= 2) return false;
    if (p.id === 'extra_swipe' && (mode === 'ante' || current.extraSwipesPerRound >= 2)) {
      return false;
    }
    return true;
  });

  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function pickRandomPerk(current: ActivePerks, mode: GameMode = 'stakes'): TavernPerk {
  const picks = pickPerkChoices(current, 1, mode);
  return picks[0] ?? TAVERN_PERK_POOL[2];
}
