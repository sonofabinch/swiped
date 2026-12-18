import { ActivePerks, TavernPerk } from './types';

export const ANTE_CONFIG = {
  startingGold: 100,
  maxDisplayMeter: 160,
  roundClearGoldBonus: 25,
  baseSwapsPerTurn: 1,
  getAnteCost(round: number): number {
    // Relaxed progression: Round 1 = -16, Round 2 = -20, Round 3 = -25...
    return 16 + (round - 1) * 4;
  },
  getRoundTarget(round: number): number {
    // Points needed inside this round to beat the House
    return 180 + (round - 1) * 85;
  },
};

export const STAKES_CONFIG = {
  baseSwipesPerRound: 8,
  baseSwapsPerTurn: 1,
  leftoverSwipeBonus: 20,
  getRoundTarget(round: number): number {
    // Round 1: 240 pts in 8 swipes (~30/swipe), scaling briskly with Royal Perks!
    return 240 + (round - 1) * 115;
  },
};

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
    description: 'Flushes & Straights pay +35 bonus base points',
  },
  {
    id: 'pair_boost',
    title: 'Lucky Tavern Coins',
    description: 'Pairs, Two Pairs & Trips pay +12 bonus base points',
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

export function pickPerkChoices(current: ActivePerks, count = 3): TavernPerk[] {
  const eligible = TAVERN_PERK_POOL.filter((p) => {
    if (p.id === 'unlock_diagonals' && current.diagonalsUnlocked) return false;
    if (p.id === 'extra_swap' && current.extraSwapsPerTurn >= 2) return false;
    if (p.id === 'extra_jester' && current.extraJesters >= 3) return false;
    return true;
  });

  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
