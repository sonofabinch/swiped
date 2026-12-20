export type LootTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type GadgetId =
  | 'velvet_gloves'
  | 'spare_key'
  | 'safe_cracker'
  | 'lockpick_kit'
  | 'glass_cutter'
  | 'signal_jammer';

export interface LootMeta {
  tier: LootTier;
  name: string;
  shortName: string;
}

export const LOOT_META: Record<LootTier, LootMeta> = {
  1: { tier: 1, name: 'Gold Coins', shortName: 'Coins' },
  2: { tier: 2, name: 'Brass Pocket Watch', shortName: 'Watch' },
  3: { tier: 3, name: 'Ruby Ring', shortName: 'Ring' },
  4: { tier: 4, name: 'Emerald Chalice', shortName: 'Chalice' },
  5: { tier: 5, name: 'Sapphire Medallion', shortName: 'Amulet' },
  6: { tier: 6, name: 'Jeweled Dagger', shortName: 'Dagger' },
  7: { tier: 7, name: 'Fabergé Egg', shortName: 'Egg' },
  8: { tier: 8, name: 'Royal Crown', shortName: 'Crown' },
  9: { tier: 9, name: 'Star Diamond', shortName: 'Diamond' },
};

export const ALL_LOOT_TIERS: LootTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
