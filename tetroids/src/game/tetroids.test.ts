import { describe, expect, it } from 'vitest';
import {
  applyCrossLaser,
  applyGravityCrush,
  applyNovaBomb,
  computeGhostDock,
  DockGrid,
  getRingCells,
  getRotatedCells,
  gridKey,
  isPerimeterBreached,
  resolveClears,
  SAFE_RADIUS,
  spawnTetroid,
  trimOutOfBoundsCells,
} from './engine';

describe('Swipe Tetroids — Orbital Physics, Hybrid Clears & Power-Ups', () => {
  it('projects a valid magnetic ghost dock position adjacent to the center core', () => {
    const grid: DockGrid = {};
    const t = spawnTetroid(1, 1, 'T');
    t.x = 6;
    t.y = 0;
    t.angle = 0;

    const ghost = computeGhostDock(grid, t);
    expect(ghost).not.toBeNull();
    expect(ghost!.cells).toHaveLength(4);
    // Must not overlap core (0,0) and must touch (0,0)
    const touchesCore = ghost!.cells.some(
      (c) => Math.abs(c.x) + Math.abs(c.y) === 1
    );
    expect(touchesCore).toBe(true);
    expect(ghost!.cells.some((c) => c.x === 0 && c.y === 0)).toBe(false);
  });

  it('clears a complete Concentric Ring 1 and pulls outer Ring 2 blocks inward', () => {
    const grid: DockGrid = {};
    for (const c of getRingCells(1)) {
      grid[gridKey(c.x, c.y)] = { shapeId: 'I', placedAt: 1 };
    }
    // Add an outer block on Ring 2 at (2, 0)
    grid[gridKey(2, 0)] = { shapeId: 'O', placedAt: 2 };

    const res = resolveClears(grid);
    expect(res.events.length).toBeGreaterThanOrEqual(1);
    expect(res.events[0].ringsCleared).toContain(1);
    expect(res.totalPoints).toBeGreaterThanOrEqual(300);
    // Outer (2, 0) block should collapse inward to (1, 0)!
    expect(res.grid[gridKey(1, 0)]?.shapeId).toBe('O');
    expect(res.grid[gridKey(2, 0)]).toBeUndefined();
  });

  it('clears any solid 3x3 sector (9 blocks) anywhere on the orbital grid', () => {
    const grid: DockGrid = {};
    for (let x = 1; x <= 3; x++) {
      for (let y = 1; y <= 3; y++) {
        grid[gridKey(x, y)] = { shapeId: 'S', placedAt: 1 };
      }
    }
    // Keep one extra block outside the 3x3
    grid[gridKey(-1, 0)] = { shapeId: 'Z', placedAt: 1 };

    const res = resolveClears(grid);
    expect(res.events).toHaveLength(1);
    expect(res.events[0].sectorsCleared).toEqual([{ x: 1, y: 1 }]);
    expect(res.totalClearedCount).toBe(9);
    expect(res.totalPoints).toBe(250);
    expect(res.grid[gridKey(-1, 0)]?.shapeId).toBe('Z');
    expect(res.grid[gridKey(2, 2)]).toBeUndefined();
  });

  it('applies Nova Bomb, Cross Laser, Gravity Crush, and detects Perimeter Breach', () => {
    const grid: DockGrid = {
      [gridKey(1, 0)]: { shapeId: 'I', placedAt: 1 },
      [gridKey(2, 0)]: { shapeId: 'O', placedAt: 1 },
      [gridKey(2, 1)]: { shapeId: 'T', placedAt: 1 },
      [gridKey(0, 4)]: { shapeId: 'Z', placedAt: 1 },
    };

    const bombed = applyNovaBomb(grid, 2, 0);
    expect(bombed.destroyed.length).toBe(3);
    expect(bombed.grid[gridKey(0, 4)]).toBeDefined();

    const lasered = applyCrossLaser(grid, 2, 0);
    expect(lasered.destroyed.length).toBe(3); // (1,0), (2,0), (2,1)

    const crushed = applyGravityCrush({ [gridKey(0, 4)]: { shapeId: 'Z', placedAt: 1 } });
    expect(crushed[gridKey(0, 1)]?.shapeId).toBe('Z');

    expect(isPerimeterBreached(grid)).toBe(false);
    const breachedGrid: DockGrid = {
      ...grid,
      [gridKey(SAFE_RADIUS + 1, 0)]: { shapeId: 'I', placedAt: 1 },
    };
    expect(isPerimeterBreached(breachedGrid)).toBe(true);
    const trimmed = trimOutOfBoundsCells(breachedGrid);
    expect(trimmed.trimmed).toEqual([{ x: SAFE_RADIUS + 1, y: 0 }]);
    expect(isPerimeterBreached(trimmed.grid)).toBe(false);
  });

  it('mirror-flips asymmetric shapes cleanly (e.g. L mirrors horizontally into J geometry)', () => {
    const normalL = getRotatedCells('L', 0, false);
    const flippedL = getRotatedCells('L', 0, true);
    expect(normalL).toContainEqual({ x: 1, y: 1 });
    expect(flippedL).toContainEqual({ x: -1, y: 1 });
    expect(flippedL).not.toContainEqual({ x: 1, y: 1 });
  });
});
