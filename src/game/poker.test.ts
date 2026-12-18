import { describe, expect, it } from 'vitest';
import {
  addWildJesterToShoe,
  createInitialShoe,
  swapGridCards,
  sweepLineAndRefill,
} from './deck';
import { getBossRuleForRound, STAKES_CONFIG } from './modes';
import { calculateSwipeReward, evaluateHand, findBestLineOnBoard, getLineSelection } from './poker';
import { Card, Rank, Suit } from './types';

function makeCards(specs: ([Rank, Suit] | 'WILD')[]): Card[] {
  let wildSeq = 1;
  return specs.map((spec, idx) => {
    if (spec === 'WILD') {
      return {
        id: `WILD_${wildSeq++}`,
        rank: 14,
        suit: 'S',
        isWild: true,
        dealSeq: idx + 1,
      };
    }
    const [rank, suit] = spec;
    return {
      id: `${rank}${suit}`,
      rank,
      suit,
      isWild: false,
      dealSeq: idx + 1,
    };
  });
}

describe('evaluateHand (natural hands)', () => {
  it('identifies Royal Flush', () => {
    const res = evaluateHand(
      makeCards([
        [10, 'S'],
        [11, 'S'],
        [12, 'S'],
        [13, 'S'],
        [14, 'S'],
      ])
    );
    expect(res.id).toBe('royal_flush');
    expect(res.basePoints).toBe(300);
    expect(res.scoringIndices).toEqual([0, 1, 2, 3, 4]);
  });

  it('identifies Ace-low Straight Flush (wheel)', () => {
    const res = evaluateHand(
      makeCards([
        [14, 'H'],
        [2, 'H'],
        [3, 'H'],
        [4, 'H'],
        [5, 'H'],
      ])
    );
    expect(res.id).toBe('straight_flush');
    expect(res.basePoints).toBe(180);
  });

  it('identifies Four of a Kind and marks only the 4 matching cards', () => {
    const res = evaluateHand(
      makeCards([
        [9, 'S'],
        [6, 'D'],
        [9, 'H'],
        [9, 'C'],
        [9, 'D'],
      ])
    );
    expect(res.id).toBe('four_of_a_kind');
    expect(res.scoringIndices.sort()).toEqual([0, 2, 3, 4]);
  });

  it('identifies Full House, Flush, Straight, Trips, Two Pair, Pair, and High Card', () => {
    expect(
      evaluateHand(
        makeCards([
          [13, 'S'],
          [13, 'H'],
          [7, 'D'],
          [13, 'C'],
          [7, 'S'],
        ])
      ).id
    ).toBe('full_house');

    expect(
      evaluateHand(
        makeCards([
          [6, 'C'],
          [8, 'C'],
          [10, 'C'],
          [12, 'C'],
          [14, 'C'],
        ])
      ).id
    ).toBe('flush');

    expect(
      evaluateHand(
        makeCards([
          [6, 'S'],
          [8, 'H'],
          [7, 'D'],
          [10, 'C'],
          [9, 'S'],
        ])
      ).id
    ).toBe('straight');

    expect(
      evaluateHand(
        makeCards([
          [11, 'S'],
          [6, 'H'],
          [11, 'D'],
          [6, 'C'],
          [9, 'S'],
        ])
      ).id
    ).toBe('two_pair');

    const pair = evaluateHand(
      makeCards([
        [14, 'S'],
        [8, 'H'],
        [6, 'D'],
        [14, 'C'],
        [9, 'S'],
      ])
    );
    expect(pair.id).toBe('one_pair');
    expect(pair.scoringIndices.sort()).toEqual([0, 3]);

    const high = evaluateHand(
      makeCards([
        [6, 'S'],
        [8, 'H'],
        [10, 'D'],
        [12, 'C'],
        [14, 'S'],
      ])
    );
    expect(high.id).toBe('high_card');
    expect(high.basePoints).toBe(0);
  });
});

describe('evaluateHand (Wild Jester cards)', () => {
  it('scores Five of a Kind with 1 or 2 Wild Jesters', () => {
    const withOne = evaluateHand(
      makeCards([[13, 'S'], [13, 'H'], [13, 'D'], [13, 'C'], 'WILD'])
    );
    expect(withOne.id).toBe('five_of_a_kind');
    expect(withOne.basePoints).toBe(320);

    const withTwo = evaluateHand(
      makeCards([[14, 'S'], 'WILD', [14, 'H'], 'WILD', [14, 'D']])
    );
    expect(withTwo.id).toBe('five_of_a_kind');
  });

  it('completes Royal Flush and Straight Flush with Wild Jesters', () => {
    const royal1 = evaluateHand(
      makeCards([[10, 'H'], [11, 'H'], 'WILD', [13, 'H'], [14, 'H']])
    );
    expect(royal1.id).toBe('royal_flush');

    const royal2 = evaluateHand(
      makeCards([[10, 'S'], 'WILD', [12, 'S'], 'WILD', [14, 'S']])
    );
    expect(royal2.id).toBe('royal_flush');

    const strFlush = evaluateHand(
      makeCards([[7, 'C'], [8, 'C'], 'WILD', [10, 'C'], [11, 'C']])
    );
    expect(strFlush.id).toBe('straight_flush');
  });

  it('completes Four of a Kind, Full House, Flush, Straight, Trips, and Pair with Wilds', () => {
    const quads = evaluateHand(
      makeCards([[9, 'S'], [9, 'H'], [9, 'D'], [13, 'C'], 'WILD'])
    );
    expect(quads.id).toBe('four_of_a_kind');
    expect(quads.scoringIndices.sort()).toEqual([0, 1, 2, 4]);

    const fullHouse = evaluateHand(
      makeCards([[8, 'S'], [8, 'H'], [12, 'D'], [12, 'C'], 'WILD'])
    );
    expect(fullHouse.id).toBe('full_house');

    const flush = evaluateHand(
      makeCards([[6, 'D'], [8, 'D'], [11, 'D'], [14, 'D'], 'WILD'])
    );
    expect(flush.id).toBe('flush');

    const straight = evaluateHand(
      makeCards([[6, 'S'], [7, 'H'], 'WILD', [9, 'D'], [10, 'C']])
    );
    expect(straight.id).toBe('straight');

    const trips = evaluateHand(
      makeCards([[10, 'S'], [10, 'H'], [6, 'D'], [14, 'C'], 'WILD'])
    );
    expect(trips.id).toBe('three_of_a_kind');

    const tripsTwoWilds = evaluateHand(
      makeCards([[6, 'S'], [9, 'H'], [14, 'D'], 'WILD', 'WILD'])
    );
    expect(tripsTwoWilds.id).toBe('three_of_a_kind');

    const onePair = evaluateHand(
      makeCards([[6, 'S'], [8, 'H'], [11, 'D'], [14, 'C'], 'WILD'])
    );
    expect(onePair.id).toBe('one_pair');
  });
});

describe('calculateSwipeReward', () => {
  it('applies streak multiplier, diagonal bonus, and perks', () => {
    const flush = evaluateHand(
      makeCards([
        [6, 'D'],
        [8, 'D'],
        [10, 'D'],
        [12, 'D'],
        [14, 'D'],
      ])
    );
    const reward = calculateSwipeReward(flush, 2, true, {
      extraSwapsPerTurn: 0,
      extraJesters: 0,
      flushStraightBonus: 35,
      pairBonus: 0,
      diagonalsUnlocked: true,
      extraSwipesPerRound: 0,
    });
    // (65 + 35) * 1.5 (streak) * 1.5 (diag) = 225
    expect(reward.points).toBe(225);
    expect(reward.nextStreak).toBe(3);
  });

  it('holds streak steady on One Pair and resets on High Card', () => {
    const pair = evaluateHand(
      makeCards([
        [14, 'S'],
        [14, 'H'],
        [6, 'D'],
        [9, 'C'],
        [11, 'S'],
      ])
    );
    const hold = calculateSwipeReward(pair, 3, false);
    expect(hold.nextStreak).toBe(3);
    expect(hold.streakBroken).toBe(false);

    const high = evaluateHand(
      makeCards([
        [6, 'S'],
        [8, 'H'],
        [10, 'D'],
        [12, 'C'],
        [14, 'S'],
      ])
    );
    const reset = calculateSwipeReward(high, 3, false);
    expect(reset.nextStreak).toBe(0);
    expect(reset.streakBroken).toBe(true);
  });

  it('enforces Tavern Stakes Boss Rules (Tax Collector & House Cut) and compounding targets', () => {
    expect(STAKES_CONFIG.getRoundTarget(1)).toBe(290);
    expect(STAKES_CONFIG.getRoundTarget(3)).toBe(700);
    expect(STAKES_CONFIG.getRoundTarget(6)).toBe(1790);

    const taxBoss = getBossRuleForRound(3);
    expect(taxBoss?.id).toBe('tax_collector');
    expect(getBossRuleForRound(2)).toBeNull();
    expect(getBossRuleForRound(6)?.id).toBe('iron_table');
    expect(getBossRuleForRound(9)?.id).toBe('short_fuse');

    const twoPair = evaluateHand(
      makeCards([
        [10, 'S'],
        [10, 'H'],
        [7, 'D'],
        [7, 'C'],
        [14, 'S'],
      ])
    );
    const taxed = calculateSwipeReward(twoPair, 3, false, undefined, taxBoss);
    expect(taxed.taxedByBoss).toBe(true);
    expect(taxed.points).toBe(0);
    expect(taxed.nextStreak).toBe(0);

    const trips = evaluateHand(
      makeCards([
        [10, 'S'],
        [10, 'H'],
        [10, 'D'],
        [7, 'C'],
        [14, 'S'],
      ])
    );
    const untaxed = calculateSwipeReward(trips, 2, false, undefined, taxBoss);
    expect(untaxed.taxedByBoss).toBe(false);
    expect(untaxed.points).toBe(53); // 35 * 1.5 = 52.5 -> 53

    const houseCutBoss = getBossRuleForRound(12);
    expect(houseCutBoss?.id).toBe('house_cut');
    const capped = calculateSwipeReward(trips, 5, false, undefined, houseCutBoss);
    expect(capped.multiplier).toBe(2); // capped from 3x down to 2x
    expect(capped.points).toBe(70);
  });
});

describe('Royal Deck (6-A + 2 Wild Jesters) & Tap-to-Swap invariants', () => {
  it('swaps two grid cards cleanly without losing or duplicating cards', () => {
    const shoe = createInitialShoe({ seed: 42, deckStyle: 'royal', jesterCount: 2 });
    const cardA = shoe.grid[0][0];
    const cardB = shoe.grid[4][4];
    const swapped = swapGridCards(shoe, { row: 0, col: 0 }, { row: 4, col: 4 });

    expect(swapped.grid[0][0].id).toBe(cardB.id);
    expect(swapped.grid[4][4].id).toBe(cardA.id);
    expect(new Set(swapped.grid.flat().map((c) => c.id)).size).toBe(25);
  });

  it('maintains 38 unique cards across 30 sweeps and reshuffles, plus adding a 3rd Jester', () => {
    let shoe = createInitialShoe({ seed: 999, deckStyle: 'royal', jesterCount: 2 });
    expect(shoe.drawPile.length).toBe(13); // 38 - 25 = 13

    for (let i = 0; i < 30; i++) {
      const line = i % 2 === 0 ? getLineSelection('row', i % 5) : getLineSelection('col', i % 5);
      const { nextShoe } = sweepLineAndRefill(shoe, line.cells);
      shoe = nextShoe;

      const boardIds = shoe.grid.flat().map((c) => c.id);
      const allIds = [
        ...boardIds,
        ...shoe.drawPile.map((c) => c.id),
        ...shoe.discardPile.map((c) => c.id),
      ];

      expect(new Set(boardIds).size).toBe(25);
      expect(allIds.length).toBe(38);
      expect(new Set(allIds).size).toBe(38);
    }

    const withThirdJester = addWildJesterToShoe(shoe);
    expect(withThirdJester.jesterCount).toBe(3);
    expect(
      withThirdJester.grid.flat().length +
        withThirdJester.drawPile.length +
        withThirdJester.discardPile.length
    ).toBe(39);

    const best = findBestLineOnBoard(withThirdJester.grid, true);
    expect(best.line.cells.length).toBe(5);
  });
});
