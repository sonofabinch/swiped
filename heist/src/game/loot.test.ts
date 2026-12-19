import { describe, expect, it } from 'vitest';
import {
  CAPER_CONFIG,
  getLocationForFloor,
  getSecurityBossForFloor,
} from './acts';
import {
  calculateSwipeHaul,
  evaluateHaul,
  findBestLineOnWall,
  getLineSelection,
} from './loot';
import { LootItem, LootTier } from './types';
import {
  addSkeletonKey,
  createInitialVault,
  swapVaultTiles,
  swipeLineAndRefill,
} from './vault';

function makeItems(specs: (LootTier | 'KEY')[]): LootItem[] {
  let keySeq = 1;
  return specs.map((spec, idx) => {
    if (spec === 'KEY') {
      return {
        id: `KEY_${keySeq++}`,
        tier: 9,
        isWild: true,
        dealSeq: idx + 1,
      };
    }
    return { id: `${spec}_${idx + 1}`, tier: spec, isWild: false, dealSeq: idx + 1 };
  });
}

describe('SWIPE Natural-Loot Evaluator (No Color Flushes)', () => {
  it('scores Crown Jewel Caper (5-6-7-8-9) and Vault Combo (any 5 in sequence)', () => {
    const crown = evaluateHaul(makeItems([5, 6, 7, 8, 9]));
    expect(crown.id).toBe('crown_jewel_caper');
    expect(crown.baseValue).toBe(220);

    const combo = evaluateHaul(makeItems([2, 4, 3, 6, 5]));
    expect(combo.id).toBe('vault_combo');
    expect(combo.baseValue).toBe(65);
  });

  it('scores Master Heist, Grand Larceny, Full Duffel, Hat Trick, Twin Haul, Double Take, Empty Boxes', () => {
    expect(evaluateHaul(makeItems([8, 8, 8, 8, 'KEY'])).id).toBe('master_heist');
    expect(evaluateHaul(makeItems([4, 4, 4, 4, 9])).id).toBe('grand_larceny');
    expect(evaluateHaul(makeItems([7, 7, 3, 7, 3])).id).toBe('full_duffel');
    expect(evaluateHaul(makeItems([6, 6, 6, 2, 9])).id).toBe('hat_trick');
    expect(evaluateHaul(makeItems([2, 2, 5, 5, 9])).id).toBe('twin_haul');
    expect(evaluateHaul(makeItems([9, 9, 1, 4, 7])).id).toBe('double_take');
    expect(evaluateHaul(makeItems([1, 3, 5, 7, 9])).id).toBe('empty_boxes');
  });

  it('completes hauls cleanly with 1 or 2 Skeleton Key Wilds', () => {
    expect(evaluateHaul(makeItems([5, 6, 'KEY', 8, 9])).id).toBe('crown_jewel_caper');
    expect(evaluateHaul(makeItems([4, 4, 7, 7, 'KEY'])).id).toBe('full_duffel');
    expect(evaluateHaul(makeItems([2, 4, 'KEY', 5, 6])).id).toBe('vault_combo');
    expect(evaluateHaul(makeItems([1, 4, 9, 'KEY', 'KEY'])).id).toBe('hat_trick');
  });
});

describe('3-Act Progression, Security Bosses & Vault Refill Invariants', () => {
  it('progresses Mansion (1-3) -> Grand Museum (4-6) -> Royal Bank Vault (7-9)', () => {
    expect(getLocationForFloor(1).act).toBe('mansion');
    expect(getLocationForFloor(4).act).toBe('museum');
    expect(getLocationForFloor(7).act).toBe('vault');
    expect(getLocationForFloor(10).act).toBe('mansion');
  });

  it('enforces Security Bosses and compounding floor quotas', () => {
    expect(CAPER_CONFIG.getFloorTargetK(1)).toBe(290);
    expect(CAPER_CONFIG.getFloorTargetK(3)).toBe(700);
    expect(CAPER_CONFIG.getFloorTargetK(6)).toBe(1790);

    const laserBoss = getSecurityBossForFloor(3);
    expect(laserBoss?.id).toBe('laser_grid');

    const pair = evaluateHaul(makeItems([5, 5, 1, 3, 9]));
    const blocked = calculateSwipeHaul(pair, 2, false, undefined, laserBoss);
    expect(blocked.blockedByBoss).toBe(true);
    expect(blocked.valueK).toBe(0);
    expect(blocked.nextStreak).toBe(0);
  });

  it('maintains 38 unique loot items across swaps, 30 swipes, restocks, and extra keys', () => {
    let vault = createInitialVault({ seed: 777, keyCount: 2 });
    expect(vault.reservePile.length).toBe(13);

    const a = vault.grid[0][0];
    const b = vault.grid[4][4];
    vault = swapVaultTiles(vault, { row: 0, col: 0 }, { row: 4, col: 4 });
    expect(vault.grid[0][0].id).toBe(b.id);
    expect(vault.grid[4][4].id).toBe(a.id);

    for (let i = 0; i < 30; i++) {
      const line = i % 2 === 0 ? getLineSelection('row', i % 5) : getLineSelection('col', i % 5);
      const { nextVault } = swipeLineAndRefill(vault, line.cells);
      vault = nextVault;

      const boardIds = vault.grid.flat().map((x) => x.id);
      const allIds = [
        ...boardIds,
        ...vault.reservePile.map((x) => x.id),
        ...vault.clearedPile.map((x) => x.id),
      ];
      expect(new Set(boardIds).size).toBe(25);
      expect(allIds.length).toBe(38);
      expect(new Set(allIds).size).toBe(38);
    }

    const withKey = addSkeletonKey(vault);
    expect(withKey.keyCount).toBe(3);
    expect(findBestLineOnWall(withKey.grid, true).line.cells.length).toBe(5);
  });
});
