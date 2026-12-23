export type TetroidShapeId = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L' | 'V';
export type PowerUpType = 'bomb' | 'laser' | 'crush';
export type VenueTheme = 'theme-mansion' | 'theme-museum' | 'theme-vault';

export interface CellCoord {
  x: number;
  y: number;
}

export interface TetroidStyle {
  id: TetroidShapeId;
  name: string;
  hi: string;
  mid: string;
  lo: string;
  glow: string;
  rim: string;
  cells: CellCoord[];
}

export interface DockedCell {
  shapeId: TetroidShapeId;
  placedAt: number;
}

export type DockGrid = Record<string, DockedCell>;

export interface ActiveTetroid {
  id: number;
  shapeId: TetroidShapeId;
  /** Continuous position in grid units relative to core (0, 0) */
  x: number;
  y: number;
  /** Continuous velocity in grid units / sec */
  vx: number;
  vy: number;
  /** Continuous rotation angle in radians */
  angle: number;
  /** Continuous angular velocity in rad / sec */
  omega: number;
  /** Mirror-flipped across local X axis (e.g. S <-> Z, J <-> L) */
  flipped: boolean;
  /** 3D out-of-plane flip animation progress (0 -> 1, 1 = resting) */
  flipProgress: number;
  /** True when player slammed it inward for fast dock */
  slamming: boolean;
}

export interface ClearEvent {
  clearedCells: CellCoord[];
  ringsCleared: number[];
  sectorsCleared: CellCoord[]; // top-left corner of each 3x3 sector cleared
  points: number;
  combo: number;
}

export const SAFE_RADIUS = 8; // -8..+8 generous 17x17 safe zone inside 22x22 arena!
export const SPAWN_RADIUS = 9.8;

export const TETROID_SHAPES: Record<TetroidShapeId, TetroidStyle> = {
  I: {
    id: 'I',
    name: 'Ice Beam',
    hi: '#e0faff',
    mid: '#38bdf8',
    lo: '#0369a1',
    glow: 'rgba(56, 189, 248, 0.72)',
    rim: '#bae6fd',
    cells: [
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ],
  },
  O: {
    id: 'O',
    name: 'Vault Bullion',
    hi: '#fef9c3',
    mid: '#f59e0b',
    lo: '#92400e',
    glow: 'rgba(251, 191, 36, 0.72)',
    rim: '#fde68a',
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
  },
  T: {
    id: 'T',
    name: 'Amethyst Prism',
    hi: '#f3e8ff',
    mid: '#a855f7',
    lo: '#581c87',
    glow: 'rgba(192, 132, 252, 0.72)',
    rim: '#e9d5ff',
    cells: [
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ],
  },
  S: {
    id: 'S',
    name: 'Emerald Shard',
    hi: '#d1fae5',
    mid: '#10b981',
    lo: '#065f46',
    glow: 'rgba(52, 211, 153, 0.72)',
    rim: '#a7f3d0',
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: -1, y: 1 },
      { x: 0, y: 1 },
    ],
  },
  Z: {
    id: 'Z',
    name: 'Ruby Core',
    hi: '#ffe4ec',
    mid: '#f43f5e',
    lo: '#881337',
    glow: 'rgba(251, 113, 133, 0.75)',
    rim: '#fecdd3',
    cells: [
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
  },
  J: {
    id: 'J',
    name: 'Sapphire Hook',
    hi: '#dbeafe',
    mid: '#3b82f6',
    lo: '#1e3a8a',
    glow: 'rgba(96, 165, 250, 0.72)',
    rim: '#bfdbfe',
    cells: [
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: -1, y: 1 },
    ],
  },
  L: {
    id: 'L',
    name: 'Topaz Angle',
    hi: '#ffedd5',
    mid: '#fb923c',
    lo: '#9a3412',
    glow: 'rgba(251, 146, 60, 0.72)',
    rim: '#fed7aa',
    cells: [
      { x: -1, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ],
  },
  V: {
    id: 'V',
    name: 'Platinum Corner',
    hi: '#ffffff',
    mid: '#cbd5e1',
    lo: '#475569',
    glow: 'rgba(226, 232, 240, 0.72)',
    rim: '#f8fafc',
    cells: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ],
  },
};

const ALL_SHAPE_IDS: TetroidShapeId[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L', 'V'];

export function gridKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseGridKey(key: string): CellCoord {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

export function isCore(x: number, y: number): boolean {
  return x === 0 && y === 0;
}

export function isOccupied(grid: DockGrid, x: number, y: number): boolean {
  return isCore(x, y) || Boolean(grid[gridKey(x, y)]);
}

/**
 * Rotates (and optionally mirror-flips) a shape's local integer cells by `steps` 90° CW turns.
 */
export function getRotatedCells(
  shapeId: TetroidShapeId,
  steps: number,
  flipped = false
): CellCoord[] {
  const norm = ((steps % 4) + 4) % 4;
  return TETROID_SHAPES[shapeId].cells.map((c) => {
    let x = flipped ? -c.x : c.x;
    let y = c.y;
    for (let i = 0; i < norm; i++) {
      const nx = -y;
      const ny = x;
      x = nx;
      y = ny;
    }
    return { x, y };
  });
}

export function snapAngleToSteps(angleRad: number): number {
  const raw = Math.round(angleRad / (Math.PI / 2));
  return ((raw % 4) + 4) % 4;
}

export function pickRandomShape(): TetroidShapeId {
  return ALL_SHAPE_IDS[Math.floor(Math.random() * ALL_SHAPE_IDS.length)];
}

/**
 * Spawns a free-floating Tetroid at a random 360-degree angle along the outer space perimeter,
 * drifting inward toward the central gravity core.
 */
export function spawnTetroid(
  id: number,
  level: number,
  forcedShape?: TetroidShapeId
): ActiveTetroid {
  const shapeId = forcedShape ?? pickRandomShape();
  const spawnTheta = Math.random() * Math.PI * 2;
  const x = Math.cos(spawnTheta) * SPAWN_RADIUS;
  const y = Math.sin(spawnTheta) * SPAWN_RADIUS;
  const baseSpeed = Math.min(1.75, 0.62 + (level - 1) * 0.1);
  const vx = -Math.cos(spawnTheta) * baseSpeed;
  const vy = -Math.sin(spawnTheta) * baseSpeed;
  const rotStep = Math.floor(Math.random() * 4);
  const angle = rotStep * (Math.PI / 2);

  return {
    id,
    shapeId,
    x,
    y,
    vx,
    vy,
    angle,
    omega: (Math.random() - 0.5) * 0.5, // gentle zero-G tumble on arrival
    flipped: false,
    flipProgress: 1,
    slamming: false,
  };
}

/**
 * Checks whether a candidate integer placement (origin ox, oy + rotated cells)
 * is completely collision-free AND orthogonally touches the core or an existing block.
 */
export function isValidDockPosition(
  grid: DockGrid,
  cells: CellCoord[],
  ox: number,
  oy: number
): { valid: boolean; touchesCluster: boolean } {
  let touchesCluster = false;
  for (const c of cells) {
    const gx = ox + c.x;
    const gy = oy + c.y;
    if (isOccupied(grid, gx, gy)) {
      return { valid: false, touchesCluster: false };
    }
    if (
      isOccupied(grid, gx + 1, gy) ||
      isOccupied(grid, gx - 1, gy) ||
      isOccupied(grid, gx, gy + 1) ||
      isOccupied(grid, gx, gy - 1)
    ) {
      touchesCluster = true;
    }
  }
  return { valid: true, touchesCluster };
}

/**
 * Projects the free-floating Tetroid inward toward (0, 0) along its approach vector
 * to compute the exact holographic magnetic Ghost Dock cells where it will snap!
 */
export function computeGhostDock(
  grid: DockGrid,
  tetroid: ActiveTetroid
): { ox: number; oy: number; cells: CellCoord[]; steps: number } | null {
  const steps = snapAngleToSteps(tetroid.angle);
  const localCells = getRotatedCells(tetroid.shapeId, steps, tetroid.flipped);

  const dist = Math.hypot(tetroid.x, tetroid.y);
  const dirX = dist > 0.001 ? -tetroid.x / dist : 0;
  const dirY = dist > 0.001 ? -tetroid.y / dist : 1;

  let bestValid: { ox: number; oy: number } | null = null;
  const maxSteps = Math.ceil((dist + 2) / 0.22);

  for (let i = 0; i <= maxSteps; i++) {
    const px = tetroid.x + dirX * (i * 0.22);
    const py = tetroid.y + dirY * (i * 0.22);
    const ox = Math.round(px);
    const oy = Math.round(py);

    const check = isValidDockPosition(grid, localCells, ox, oy);
    if (!check.valid) {
      // Hit the cluster — return the last valid touching position right before collision!
      if (bestValid) break;
      continue;
    }
    if (check.touchesCluster) {
      bestValid = { ox, oy };
    }
  }

  // Fallback spiral search around current rounded position if already deep near center
  if (!bestValid) {
    const baseOx = Math.round(tetroid.x);
    const baseOy = Math.round(tetroid.y);
    let bestDistSq = Infinity;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const ox = baseOx + dx;
        const oy = baseOy + dy;
        const check = isValidDockPosition(grid, localCells, ox, oy);
        if (check.valid && check.touchesCluster) {
          const dSq = (ox - tetroid.x) ** 2 + (oy - tetroid.y) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestValid = { ox, oy };
          }
        }
      }
    }
  }

  if (!bestValid) return null;

  return {
    ox: bestValid.ox,
    oy: bestValid.oy,
    steps,
    cells: localCells.map((c) => ({ x: bestValid!.ox + c.x, y: bestValid!.oy + c.y })),
  };
}

/**
 * Checks if a continuous floating Tetroid has physically reached/touched the docked cluster
 * and should magnetically snap into place right now.
 */
export function hasTouchedCluster(grid: DockGrid, tetroid: ActiveTetroid): boolean {
  const steps = snapAngleToSteps(tetroid.angle);
  const localCells = getRotatedCells(tetroid.shapeId, steps, tetroid.flipped);
  const ox = Math.round(tetroid.x);
  const oy = Math.round(tetroid.y);

  // If the current rounded slot already overlaps OR is touching while very close to integer snap
  const check = isValidDockPosition(grid, localCells, ox, oy);
  if (!check.valid) return true;

  if (check.touchesCluster) {
    // Check if advancing slightly further inward would collide — if so, dock cleanly right here!
    const dist = Math.hypot(tetroid.x, tetroid.y);
    if (dist < 0.05) return true;
    const nx = Math.round(tetroid.x - (tetroid.x / dist) * 0.65);
    const ny = Math.round(tetroid.y - (tetroid.y / dist) * 0.65);
    if (nx !== ox || ny !== oy) {
      const nextCheck = isValidDockPosition(grid, localCells, nx, ny);
      if (!nextCheck.valid) return true;
    }
  }
  return false;
}

/**
 * Checks whether any docked cell exceeds the safe orbital containment perimeter.
 */
export function isPerimeterBreached(grid: DockGrid): boolean {
  for (const key of Object.keys(grid)) {
    const { x, y } = parseGridKey(key);
    if (Math.max(Math.abs(x), Math.abs(y)) > SAFE_RADIUS) {
      return true;
    }
  }
  return false;
}

/**
 * Vaporizes any docked cells that poked outside SAFE_RADIUS when a Containment Shield absorbs a hit.
 */
export function trimOutOfBoundsCells(grid: DockGrid): {
  grid: DockGrid;
  trimmed: CellCoord[];
} {
  const next: DockGrid = {};
  const trimmed: CellCoord[] = [];
  for (const [key, val] of Object.entries(grid)) {
    const { x, y } = parseGridKey(key);
    if (Math.max(Math.abs(x), Math.abs(y)) > SAFE_RADIUS) {
      trimmed.push({ x, y });
    } else {
      next[key] = val;
    }
  }
  return { grid: next, trimmed };
}

/**
 * Returns all integer cells on Chebyshev concentric ring `r` around (0, 0).
 */
export function getRingCells(r: number): CellCoord[] {
  const out: CellCoord[] = [];
  for (let x = -r; x <= r; x++) {
    for (let y = -r; y <= r; y++) {
      if (Math.max(Math.abs(x), Math.abs(y)) === r) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

/**
 * Pulls all docked blocks beyond ring `clearedRing` one step radially toward (0, 0).
 */
function collapseOutsideRing(grid: DockGrid, clearedRing: number): DockGrid {
  const entries = Object.entries(grid)
    .map(([k, val]) => ({ ...parseGridKey(k), val }))
    .sort(
      (a, b) =>
        Math.max(Math.abs(a.x), Math.abs(a.y)) - Math.max(Math.abs(b.x), Math.abs(b.y))
    );

  const next: DockGrid = {};
  for (const item of entries) {
    const ring = Math.max(Math.abs(item.x), Math.abs(item.y));
    if (ring <= clearedRing) {
      next[gridKey(item.x, item.y)] = item.val;
      continue;
    }
    const tx = item.x - Math.sign(item.x);
    const ty = item.y - Math.sign(item.y);
    if (!isOccupied(next, tx, ty)) {
      next[gridKey(tx, ty)] = item.val;
    } else if (item.x !== 0 && !isOccupied(next, item.x - Math.sign(item.x), item.y)) {
      next[gridKey(item.x - Math.sign(item.x), item.y)] = item.val;
    } else if (item.y !== 0 && !isOccupied(next, item.x, item.y - Math.sign(item.y))) {
      next[gridKey(item.x, item.y - Math.sign(item.y))] = item.val;
    } else {
      next[gridKey(item.x, item.y)] = item.val;
    }
  }
  return next;
}

/**
 * Resolves ALL Hybrid Clears:
 *  1. Complete Concentric Rings (r = 1..SAFE_RADIUS) around (0, 0) -> collapse outer blocks inward!
 *  2. Solid 3x3 Blocks (9 docked cells) anywhere on the grid -> shatter!
 * Loops automatically to detect chain combos after ring gravity collapses!
 */
export function resolveClears(initialGrid: DockGrid): {
  grid: DockGrid;
  events: ClearEvent[];
  totalPoints: number;
  totalClearedCount: number;
} {
  let grid: DockGrid = { ...initialGrid };
  const events: ClearEvent[] = [];
  let combo = 0;
  let totalPoints = 0;
  let totalClearedCount = 0;

  while (true) {
    const ringsCleared: number[] = [];
    const sectorsCleared: CellCoord[] = [];
    const toRemove = new Set<string>();

    // 1. Check Concentric Rings (1..SAFE_RADIUS)
    for (let r = 1; r <= SAFE_RADIUS; r++) {
      const ringCells = getRingCells(r);
      if (ringCells.every((c) => Boolean(grid[gridKey(c.x, c.y)]))) {
        ringsCleared.push(r);
        for (const c of ringCells) toRemove.add(gridKey(c.x, c.y));
      }
    }

    // 2. Check Solid 3x3 Blocks (9 player-placed tiles anywhere on grid)
    for (let bx = -SAFE_RADIUS; bx <= SAFE_RADIUS - 2; bx++) {
      for (let by = -SAFE_RADIUS; by <= SAFE_RADIUS - 2; by++) {
        let allNine = true;
        for (let dx = 0; dx < 3 && allNine; dx++) {
          for (let dy = 0; dy < 3; dy++) {
            const cx = bx + dx;
            const cy = by + dy;
            if (isCore(cx, cy) || !grid[gridKey(cx, cy)]) {
              allNine = false;
              break;
            }
          }
        }
        if (allNine) {
          sectorsCleared.push({ x: bx, y: by });
          for (let dx = 0; dx < 3; dx++) {
            for (let dy = 0; dy < 3; dy++) {
              toRemove.add(gridKey(bx + dx, by + dy));
            }
          }
        }
      }
    }

    if (toRemove.size === 0) break;

    combo += 1;
    const clearedCells = Array.from(toRemove).map(parseGridKey);
    for (const k of toRemove) delete grid[k];

    // Apply inward gravity collapse for each cleared concentric ring (innermost first)
    for (const r of [...ringsCleared].sort((a, b) => a - b)) {
      grid = collapseOutsideRing(grid, r);
    }

    const ringPts = ringsCleared.reduce((s, r) => s + r * 300, 0);
    const sectorPts = sectorsCleared.length * 250;
    const pts = (ringPts + sectorPts) * combo;

    totalPoints += pts;
    totalClearedCount += clearedCells.length;
    events.push({
      clearedCells,
      ringsCleared,
      sectorsCleared,
      points: pts,
      combo,
    });

    // Only continue loop if a ring collapse occurred that could create a new clear
    if (ringsCleared.length === 0) break;
  }

  return { grid, events, totalPoints, totalClearedCount };
}

/**
 * Power-Up 1: Nova Bomb — blasts a 3x3 crater centered on (cx, cy), preserving core (0,0).
 */
export function applyNovaBomb(
  grid: DockGrid,
  cx: number,
  cy: number
): { grid: DockGrid; destroyed: CellCoord[] } {
  const next: DockGrid = { ...grid };
  const destroyed: CellCoord[] = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const x = cx + dx;
      const y = cy + dy;
      if (isCore(x, y)) continue;
      const k = gridKey(x, y);
      if (next[k]) {
        delete next[k];
        destroyed.push({ x, y });
      }
    }
  }
  return { grid: next, destroyed };
}

/**
 * Power-Up 2: Cross Laser — slices all docked blocks along row cy and column cx.
 */
export function applyCrossLaser(
  grid: DockGrid,
  cx: number,
  cy: number
): { grid: DockGrid; destroyed: CellCoord[] } {
  const next: DockGrid = { ...grid };
  const destroyed: CellCoord[] = [];
  for (const key of Object.keys(next)) {
    const { x, y } = parseGridKey(key);
    if (x === cx || y === cy) {
      delete next[key];
      destroyed.push({ x, y });
    }
  }
  return { grid: next, destroyed };
}

/**
 * Power-Up 3: Gravity Crush — compacts every docked block tightly inward toward (0,0),
 * closing 1-cell gaps and often triggering instant chain clears!
 */
export function applyGravityCrush(grid: DockGrid): DockGrid {
  let current = { ...grid };
  for (let pass = 0; pass < 3; pass++) {
    current = collapseOutsideRing(current, 0);
  }
  return current;
}
