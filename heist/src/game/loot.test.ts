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
import { LootColor, LootItem, LootTier } from './types';
import {
  addSkeletonKey,
  createInitialVault,
  swapVaultTiles,
  swipeLineAndRefill,
} from './vault';

function makeItems(specs: ([LootTier, LootColor] | 'KEY')[]): LootItem[] {
  let keySeq = 1;
  return specs.map((spec, idx) => {
    if (spec === 'KEY') {
      return {
        id: `KEY_${keySeq++}`,
        tier: 9,
        color: 'Y',
        isWild: true,
        dealSeq: idx + 1,
      };
    }
    const [tier, color] = spec;
    return { id: `${tier}${color}`, tier, color, isWild: false, dealSeq: idx + 1 };
  });
}

describe('SWIPE Heist Loot Evaluator', () => {
  it('scores Crown Jewel Caper (5-6-7-8-9 same color) and Vault Cracker', () => {
    const crown = evaluateHaul(
      makeItems([
        [5, 'B'],
        [6, 'B'],
        [7, 'B'],
        [8, 'B'],
        [9, 'B'],
      ])
    );
    expect(crown.id).toBe('crown_jewel_caper');
    expect(crown.baseValue).toBe(300);

    const cracker = evaluateHaul(
      makeItems([
        [2, 'R'],
        [3, 'R'],
        [4, 'R'],
        [5, 'R'],
        [6, 'R'],
      ])
    );
    expect(cracker.id).toBe('vault_cracker');
    expect(cracker.baseValue).toBe(180);
  });

  it('scores Master Heist, Grand Larceny, Full Duffel, Color Sweep, Vault Combo, Hat Trick, Twin Haul, Double Take, Empty Boxes', () => {
    expect(
      evaluateHaul(makeItems([[8, 'R'], [8, 'B'], [8, 'G'], [8, 'Y'], 'KEY'])).id
    ).toBe('master_heist');

    expect(
      evaluateHaul(makeItems([[4, 'R'], [4, 'B'], [4, 'G'], [4, 'Y'], [9, 'R']])).id
    ).toBe('grand_larceny');

    expect(
      evaluateHaul(makeItems([[7, 'R'], [7, 'B'], [3, 'G'], [7, 'Y'], [3, 'R']])).id
    ).toBe('full_duffel');

    expect(
      evaluateHaul(makeItems([[1, 'G'], [3, 'G'], [5, 'G'], [7, 'G'], [9, 'G']])).id
    ).toBe('color_sweep');

    expect(
      evaluateHaul(makeItems([[3, 'R'], [5, 'B'], [4, 'G'], [7, 'Y'], [6, 'R']])).id
    ).toBe('vault_combo');

    expect(
      evaluateHaul(makeItems([[6, 'R'], [6, 'B'], [6, 'G'], [2, 'Y'], [9, 'R']])).id
    ).toBe('hat_trick');

    expect(
      evaluateHaul(makeItems([[2, 'R'], [2, 'B'], [5, 'G'], [5, 'Y'], [9, 'R']])).id
    ).toBe('twin_haul');

    expect(
      evaluateHaul(makeItems([[9, 'R'], [9, 'B'], [1, 'G'], [4, 'Y'], [7, 'R']])).id
    ).toBe('double_take');

    expect(
      evaluateHaul(makeItems([[1, 'R'], [3, 'B'], [5, 'G'], [7, 'Y'], [9, 'R']])).id
    ).toBe('empty_boxes');
  });

  it('completes hauls accurately with 1 or 2 Skeleton Key Wilds', () => {
    expect(
      evaluateHaul(makeItems([[5, 'G'], [6, 'G'], 'KEY', [8, 'G'], [9, 'G']])).id
    ).toBe('crown_jewel_caper');

    expect(
      evaluateHaul(makeItems([[4, 'R'], [4, 'B'], [7, 'G'], [7, 'Y'], 'KEY'])).id
    ).toBe('full_duffel');

    expect(
      evaluateHaul(makeItems([[2, 'B'], [4, 'R'], 'KEY', [5, 'G'], [6, 'Y']])).id
    ).toBe('vault_combo');

    expect(
      evaluateHaul(makeItems([[1, 'R'], [4, 'B'], [9, 'G'], 'KEY', 'KEY'])).id
    ).toBe('hat_trick');
  });
});

describe('3-Act Progression, Security Bosses & Vault Refill Invariants', () => {
  it('progresses Mansion (1-3) -> Grand Museum (4-6) -> Royal Bank Vault (7-9)', () => {
    expect(getLocationForFloor(1).act).toBe('mansion');
    expect(getLocationForFloor(3).act).toBe('mansion');
    expect(getLocationForFloor(4).act).toBe('museum');
    expect(getLocationForFloor(6).act).toBe('museum');
    expect(getLocationForFloor(7).act).toBe('vault');
    expect(getLocationForFloor(9).act).toBe('vault');
    expect(getLocationForFloor(10).act).toBe('mansion');
  });

  it('enforces Security Bosses and compounding floor quotas', () => {
    expect(CAPER_CONFIG.getFloorTargetK(1)).toBe(290);
    expect(CAPER_CONFIG.getFloorTargetK(3)).toBe(700);
    expect(CAPER_CONFIG.getFloorTargetK(6)).toBe(1790);

    const laserBoss = getSecurityBossForFloor(3);
    expect(laserBoss?.id).toBe('laser_grid');

    const pair = evaluateHaul(
      makeItems([[5, 'R'], [5, 'B'], [1, 'G'], [3, 'Y'], [9, 'R']])
    );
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
