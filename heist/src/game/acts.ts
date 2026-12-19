import { ActiveGadgets, BurglarGadget, HeistLocation, SecurityBoss } from './types';

export function getLocationForFloor(floor: number): HeistLocation {
  const zeroBased = Math.max(0, floor - 1);
  const actCycle = Math.floor(zeroBased / 3) % 3;
  const floorInAct = (zeroBased % 3) + 1;

  if (actCycle === 0) {
    return {
      act: 'mansion',
      name: 'The Mansion',
      subtitle: 'Billionaire Parlor & Parlor Safes',
      themeClass: 'theme-mansion',
      actNumber: 1,
      floorInAct,
    };
  }

  if (actCycle === 1) {
    return {
      act: 'museum',
      name: 'Grand Museum',
      subtitle: 'Moonlit Antiquities Gallery',
      themeClass: 'theme-museum',
      actNumber: 2,
      floorInAct,
    };
  }

  return {
    act: 'vault',
    name: 'Royal Bank Vault',
    subtitle: 'Safe Deposit Wall — High Security',
    themeClass: 'theme-vault',
    actNumber: 3,
    floorInAct,
  };
}

export const CAPER_CONFIG = {
  baseSwipesPerFloor: 7,
  baseSwapsPerTurn: 1,
  leftoverSwipeBonusK: 25,
  getFloorTargetK(floor: number): number {
    // Compounding heist target: F1=$290K, F2=$460K, F3=$700K, F4=$1,000K, F5=$1,360K, F6=$1,790K...
    const raw = 290 + (floor - 1) * 140 + Math.pow(floor - 1, 2) * 32;
    return Math.round(raw / 10) * 10;
  },
};

export const RUN_CONFIG = {
  startingStashK: 100,
  maxDisplayMeterK: 160,
  floorClearBonusK: 25,
  baseSwapsPerTurn: 1,
  getCutCostK(floor: number): number {
    return 16 + (floor - 1) * 4;
  },
  getFloorTargetK(floor: number): number {
    return 180 + (floor - 1) * 85;
  },
};

export const SECURITY_BOSSES: SecurityBoss[] = [
  {
    id: 'laser_grid',
    title: 'Laser Grid',
    description: 'Double Takes & Twin Hauls trip lasers ($0K) — go for Hat Tricks, Vault Combos & Full Duffels!',
  },
  {
    id: 'deadbolt',
    title: 'Deadbolt Cases',
    description: 'Tap-to-Swap is jammed on this floor — pure sharp-eyed swiping!',
  },
  {
    id: 'guard_patrol',
    title: 'Guard Patrol',
    description: 'Only 5 base Swipes before the guard rounds the corner!',
  },
  {
    id: 'silent_alarm',
    title: 'Silent Alarm',
    description: 'Streak resets to 1× and is capped at 2× max on this floor!',
  },
];

export function getSecurityBossForFloor(floor: number): SecurityBoss | null {
  if (floor < 3 || floor % 3 !== 0) return null;
  const idx = (Math.floor(floor / 3) - 1) % SECURITY_BOSSES.length;
  return SECURITY_BOSSES[idx];
}

export const DEFAULT_GADGETS: ActiveGadgets = {
  extraSwapsPerTurn: 0,
  extraKeys: 0,
  comboBonus: 0,
  matchBonus: 0,
  diagonalsUnlocked: false,
  extraSwipesPerFloor: 0,
};

export const BURGLAR_GADGET_POOL: BurglarGadget[] = [
  {
    id: 'velvet_gloves',
    title: 'Velvet Gloves',
    description: '+1 extra Tap-to-Swap available on every swipe',
  },
  {
    id: 'spare_key',
    title: 'Spare Skeleton Key',
    description: 'Slip another Wild Skeleton Key into the vault boxes',
  },
  {
    id: 'safe_cracker',
    title: 'Safe Cracker',
    description: 'Vault Combos & Crown Jewel Capers pay +$30K base value',
  },
  {
    id: 'lockpick_kit',
    title: 'Master Lockpicks',
    description: 'Double Takes, Twin Hauls & Hat Tricks pay +$8K base value',
  },
  {
    id: 'glass_cutter',
    title: 'Glass Cutter',
    description: 'Unlock corner-to-corner Diagonal Swipes for a 1.5× bonus',
  },
  {
    id: 'signal_jammer',
    title: 'Signal Jammer',
    description: '+1 extra Swipe per floor before security arrives',
  },
];

export function pickGadgetChoices(current: ActiveGadgets, count = 3): BurglarGadget[] {
  const eligible = BURGLAR_GADGET_POOL.filter((g) => {
    if (g.id === 'glass_cutter' && current.diagonalsUnlocked) return false;
    if (g.id === 'velvet_gloves' && current.extraSwapsPerTurn >= 1) return false;
    if (g.id === 'spare_key' && current.extraKeys >= 2) return false;
    if (g.id === 'signal_jammer' && current.extraSwipesPerFloor >= 2) return false;
    return true;
  });

  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function pickRandomGadget(current: ActiveGadgets): BurglarGadget {
  const picks = pickGadgetChoices(current, 1);
  return picks[0] ?? BURGLAR_GADGET_POOL[2];
}
