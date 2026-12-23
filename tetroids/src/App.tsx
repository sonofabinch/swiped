import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bomb,
  Crosshair,
  Flame,
  FlipHorizontal2,
  HelpCircle,
  Home,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { GadgetIcon } from '../../shared-art/GadgetIcon';
import { LootDefs } from '../../shared-art/LootDefs';
import { GadgetId } from '../../shared-art/types';
import {
  ActiveTetroid,
  applyCrossLaser,
  applyGravityCrush,
  applyNovaBomb,
  computeGhostDock,
  DockGrid,
  getRotatedCells,
  gridKey,
  isPerimeterBreached,
  parseGridKey,
  pickRandomShape,
  PowerUpType,
  resolveClears,
  SAFE_RADIUS,
  SPAWN_RADIUS,
  spawnTetroid,
  TETROID_SHAPES,
  TetroidShapeId,
  trimOutOfBoundsCells,
} from './game/engine';
import {
  playClearExplosion,
  playDockClunk,
  playFlipShimmer,
  playGameOverTone,
  playPowerUpBlast,
  playSpinWhoosh,
  unlockAudio,
} from './game/sound';
import {
  loadSettings,
  loadStats,
  recordRunStats,
  saveSettings,
  TetroidsSettings,
  TetroidsStats,
} from './game/storage';

type Screen = 'menu' | 'playing';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface LaserBeam {
  cx: number;
  cy: number;
  life: number;
}

const AWARD_IDS: GadgetId[] = [
  'velvet_gloves',
  'spare_key',
  'safe_cracker',
  'lockpick_kit',
  'glass_cutter',
  'signal_jammer',
];

function randomAward(): GadgetId {
  return AWARD_IDS[Math.floor(Math.random() * AWARD_IDS.length)];
}

const ARENA_CELLS = 22; // -11..+11 grid units visible -> sleek smaller blocks & wide orbital room

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [settings, setSettings] = useState<TetroidsSettings>(() => loadSettings());
  const [stats, setStats] = useState<TetroidsStats>(() => loadStats());
  const [showGuide, setShowGuide] = useState(false);

  // React HUD mirrors (updated only on discrete game events so 60fps loop stays buttery)
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [paused, setPaused] = useState(false);
  const [nextShape, setNextShape] = useState<TetroidShapeId>('T');
  const [powerCharge, setPowerCharge] = useState(0);
  const [shields, setShields] = useState(3);
  const [powerUps, setPowerUps] = useState<Record<PowerUpType, number>>({
    bomb: 1,
    laser: 1,
    crush: 1,
  });
  const [armedPowerUp, setArmedPowerUp] = useState<PowerUpType | null>(null);
  const [gameOver, setGameOver] = useState<{
    score: number;
    level: number;
    sectors: number;
    rings: number;
    isNewBest: boolean;
    awardId: GadgetId;
  } | null>(null);

  // Mutable 60fps game simulation state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<{
    grid: DockGrid;
    active: ActiveTetroid | null;
    nextShape: TetroidShapeId;
    nextId: number;
    score: number;
    level: number;
    sectorsCleared: number;
    ringsCleared: number;
    powerCharge: number;
    shields: number;
    particles: Particle[];
    shockwaves: Shockwave[];
    floats: FloatingText[];
    lasers: LaserBeam[];
    shake: number;
    stars: { x: number; y: number; r: number; a: number }[];
  }>({
    grid: {},
    active: null,
    nextShape: 'T',
    nextId: 1,
    score: 0,
    level: 1,
    sectorsCleared: 0,
    ringsCleared: 0,
    powerCharge: 0,
    shields: 3,
    particles: [],
    shockwaves: [],
    floats: [],
    lasers: [],
    shake: 0,
    stars: Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.4,
      a: 0.18 + Math.random() * 0.45,
    })),
  });

  const pointerRef = useRef<{
    active: boolean;
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    pieceStartX: number;
    pieceStartY: number;
    startTime: number;
    moved: boolean;
  }>({
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    pieceStartX: 0,
    pieceStartY: 0,
    startTime: 0,
    moved: false,
  });

  const lastTapRef = useRef<{ time: number; preTapAngle: number }>({
    time: 0,
    preTapAngle: 0,
  });

  const armedRef = useRef<PowerUpType | null>(null);
  const pausedRef = useRef<boolean>(false);
  const soundRef = useRef<boolean>(settings.soundEnabled);
  const gameOverRef = useRef<boolean>(false);

  useEffect(() => {
    armedRef.current = armedPowerUp;
  }, [armedPowerUp]);

  useEffect(() => {
    pausedRef.current = paused || showGuide;
  }, [paused, showGuide]);

  useEffect(() => {
    soundRef.current = settings.soundEnabled;
  }, [settings.soundEnabled]);

  useEffect(() => {
    gameOverRef.current = gameOver !== null;
  }, [gameOver]);

  // Apply shared venue theme (Mansion Carpet / Museum Marble / Vault Steel)
  useEffect(() => {
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(settings.venue);
  }, [settings.venue]);

  const updateSetting = useCallback(
    <K extends keyof TetroidsSettings>(key: K, val: TetroidsSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: val };
        saveSettings(next);
        return next;
      });
    },
    []
  );

  // Helper: spawn celebratory crystal shard particles in grid coordinates
  const emitParticles = useCallback((gx: number, gy: number, color: string, count = 10) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.8;
      sim.particles.push({
        x: gx,
        y: gy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 0.16 + Math.random() * 0.22,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }, []);

  const grantPowerCharge = useCallback((amount: number) => {
    const sim = simRef.current;
    sim.powerCharge += amount;
    while (sim.powerCharge >= 100) {
      sim.powerCharge -= 100;
      const types: PowerUpType[] = ['bomb', 'laser', 'crush'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      setPowerUps((prev) => ({ ...prev, [chosen]: Math.min(5, prev[chosen] + 1) }));
      sim.floats.push({
        x: 0,
        y: -2.2,
        text:
          chosen === 'bomb'
            ? '+1 NOVA BOMB!'
            : chosen === 'laser'
            ? '+1 CROSS LASER!'
            : '+1 GRAVITY CRUSH!',
        color: '#fef08a',
        life: 1.5,
      });
    }
    setPowerCharge(Math.round(sim.powerCharge));
  }, []);

  // Process any resulting 3x3 sectors or concentric rings after docking or Gravity Crush
  const processClearsAndAdvance = useCallback(
    (bonusPoints = 0) => {
      const sim = simRef.current;
      const cleared = resolveClears(sim.grid);
      sim.grid = cleared.grid;

      if (cleared.events.length > 0) {
        let totalRings = 0;
        let totalSectors = 0;
        for (const ev of cleared.events) {
          totalRings += ev.ringsCleared.length;
          totalSectors += ev.sectorsCleared.length;
          for (const c of ev.clearedCells) {
            emitParticles(c.x, c.y, ev.ringsCleared.length > 0 ? '#38bdf8' : '#fbbf24', 7);
          }
          if (ev.ringsCleared.length > 0) {
            sim.shockwaves.push({
              x: 0,
              y: 0,
              r: 0.6,
              maxR: Math.max(...ev.ringsCleared) + 2.8,
              color: '#38bdf8',
              life: 0.7,
            });
          }
          for (const sec of ev.sectorsCleared) {
            sim.shockwaves.push({
              x: sec.x + 1,
              y: sec.y + 1,
              r: 0.5,
              maxR: 3.4,
              color: '#facc15',
              life: 0.65,
            });
          }
          const label =
            ev.ringsCleared.length > 0 && ev.sectorsCleared.length > 0
              ? `HYBRID CLEAR! +${ev.points}`
              : ev.ringsCleared.length > 0
              ? `RING ${ev.ringsCleared.join('&')} COLLAPSE! +${ev.points}`
              : `3×3 SECTOR BLAST! +${ev.points}`;
          sim.floats.push({
            x: 0,
            y: -1.1 - (ev.combo - 1) * 0.9,
            text: ev.combo > 1 ? `${label} (×${ev.combo})` : label,
            color: ev.ringsCleared.length > 0 ? '#67f2ff' : '#fef08a',
            life: 1.5,
          });
        }
        sim.ringsCleared += totalRings;
        sim.sectorsCleared += totalSectors;
        sim.shake = Math.min(12, 5 + cleared.events.length * 3);
        playClearExplosion(soundRef.current, cleared.events.length);
        grantPowerCharge(totalRings * 60 + totalSectors * 45);
        // Clearing a Concentric Ring repairs +1 Containment Shield (up to 3)!
        if (totalRings > 0 && sim.shields < 3) {
          sim.shields = Math.min(3, sim.shields + 1);
          setShields(sim.shields);
          sim.floats.push({
            x: 0,
            y: -2.8,
            text: '+1 SHIELD RESTORED!',
            color: '#34d399',
            life: 1.4,
          });
        }
      }

      sim.score += bonusPoints + cleared.totalPoints;
      const nextLevel = 1 + Math.floor(sim.score / 750);
      sim.level = nextLevel;
      setScore(sim.score);
      setLevel(nextLevel);
    },
    [emitParticles, grantPowerCharge]
  );

  // Lock active Tetroid magnetically onto its Ghost Dock slot
  const dockActiveTetroid = useCallback(() => {
    const sim = simRef.current;
    if (!sim.active) return;
    const tetroid = sim.active;
    const ghost = computeGhostDock(sim.grid, tetroid);

    if (!ghost) {
      // No valid dock space left — breach!
      sim.active = null;
      playGameOverTone(soundRef.current);
      const prevHigh = stats.highScore;
      const updated = recordRunStats(sim.score, sim.level, sim.sectorsCleared, sim.ringsCleared);
      setStats(updated);
      setGameOver({
        score: sim.score,
        level: sim.level,
        sectors: sim.sectorsCleared,
        rings: sim.ringsCleared,
        isNewBest: sim.score > prevHigh && sim.score > 0,
        awardId: randomAward(),
      });
      return;
    }

    const now = Date.now();
    for (const c of ghost.cells) {
      sim.grid[gridKey(c.x, c.y)] = { shapeId: tetroid.shapeId, placedAt: now };
      emitParticles(c.x, c.y, TETROID_SHAPES[tetroid.shapeId].mid, 5);
    }

    playDockClunk(soundRef.current, tetroid.slamming);
    sim.shake = Math.max(sim.shake, tetroid.slamming ? 4 : 2);
    processClearsAndAdvance(tetroid.slamming ? 30 : 15);

    if (isPerimeterBreached(sim.grid)) {
      sim.shields -= 1;
      setShields(Math.max(0, sim.shields));

      if (sim.shields > 0) {
        // Containment Shield absorbs the hit & vaporizes overhanging out-of-bounds blocks!
        const trimmed = trimOutOfBoundsCells(sim.grid);
        sim.grid = trimmed.grid;
        for (const c of trimmed.trimmed) {
          emitParticles(c.x, c.y, '#fb3b6a', 9);
        }
        sim.shockwaves.push({
          x: 0,
          y: 0,
          r: SAFE_RADIUS - 0.5,
          maxR: SAFE_RADIUS + 1.8,
          color: '#fb3b6a',
          life: 0.7,
        });
        sim.floats.push({
          x: 0,
          y: -1.8,
          text: `SHIELD ABSORBED! (${sim.shields} LEFT)`,
          color: '#fda4af',
          life: 1.6,
        });
        sim.shake = 10;
        playPowerUpBlast(soundRef.current);
      } else {
        sim.active = null;
        playGameOverTone(soundRef.current);
        const prevHigh = stats.highScore;
        const updated = recordRunStats(sim.score, sim.level, sim.sectorsCleared, sim.ringsCleared);
        setStats(updated);
        setGameOver({
          score: sim.score,
          level: sim.level,
          sectors: sim.sectorsCleared,
          rings: sim.ringsCleared,
          isNewBest: sim.score > prevHigh && sim.score > 0,
          awardId: randomAward(),
        });
        return;
      }
    }

    // Spawn next free-floating Tetroid from a random 360-degree outer orbit
    const incomingShape = sim.nextShape;
    const queuedShape = pickRandomShape();
    sim.nextShape = queuedShape;
    setNextShape(queuedShape);
    sim.active = spawnTetroid(sim.nextId++, sim.level, incomingShape);
  }, [emitParticles, processClearsAndAdvance, stats.highScore]);

  // Start a fresh run
  const startNewRun = useCallback(() => {
    unlockAudio();
    const first = pickRandomShape();
    const second = pickRandomShape();
    simRef.current = {
      ...simRef.current,
      grid: {},
      active: spawnTetroid(1, 1, first),
      nextShape: second,
      nextId: 2,
      score: 0,
      level: 1,
      sectorsCleared: 0,
      ringsCleared: 0,
      powerCharge: 0,
      shields: 3,
      particles: [],
      shockwaves: [],
      floats: [],
      lasers: [],
      shake: 0,
    };
    setScore(0);
    setLevel(1);
    setNextShape(second);
    setPowerCharge(0);
    setShields(3);
    setPowerUps({ bomb: 1, laser: 1, crush: 1 });
    setArmedPowerUp(null);
    setPaused(false);
    setGameOver(null);
    setScreen('playing');
  }, []);

  // Spin helper (clockwise = +1, counter-clockwise = -1)
  const triggerSpin = useCallback((dir: 1 | -1, impulse = 1) => {
    const active = simRef.current.active;
    if (!active || pausedRef.current || gameOverRef.current) return;
    unlockAudio();
    // Apply smooth Asteroids angular momentum + snap bias so a light tap spins cleanly 90 deg
    active.omega += dir * (7.2 * impulse);
    playSpinWhoosh(soundRef.current);
  }, []);

  const triggerMirrorFlip = useCallback(() => {
    const active = simRef.current.active;
    if (!active || pausedRef.current || gameOverRef.current) return;
    unlockAudio();
    active.flipped = !active.flipped;
    active.flipProgress = 0; // kick off 0 -> 1 3D out-of-plane flip animation!
    emitParticles(active.x, active.y, TETROID_SHAPES[active.shapeId].rim, 7);
    playFlipShimmer(soundRef.current);
  }, [emitParticles]);

  const triggerSlamDock = useCallback(() => {
    const active = simRef.current.active;
    if (!active || pausedRef.current || gameOverRef.current) return;
    unlockAudio();
    active.slamming = true;
    const dist = Math.hypot(active.x, active.y) || 1;
    active.vx = (-active.x / dist) * 16;
    active.vy = (-active.y / dist) * 16;
  }, []);

  // Activate a Vault Power-Up
  const handlePowerUpClick = (type: PowerUpType) => {
    unlockAudio();
    if (pausedRef.current || gameOverRef.current) return;
    if (powerUps[type] <= 0) return;

    if (type === 'crush') {
      // Instant Gravity Crush — compacts all blocks tightly toward (0,0)!
      const sim = simRef.current;
      if (Object.keys(sim.grid).length === 0) return;
      setPowerUps((prev) => ({ ...prev, crush: prev.crush - 1 }));
      sim.grid = applyGravityCrush(sim.grid);
      sim.shockwaves.push({ x: 0, y: 0, r: 5.5, maxR: 0.4, color: '#4be8ff', life: 0.6 });
      sim.floats.push({ x: 0, y: -1.6, text: 'GRAVITY CRUSH!', color: '#67f2ff', life: 1.3 });
      playPowerUpBlast(soundRef.current);
      sim.shake = 7;
      processClearsAndAdvance(40);
      setArmedPowerUp(null);
      return;
    }

    // Bomb & Laser arm targeting mode on the canvas
    setArmedPowerUp((prev) => (prev === type ? null : type));
  };

  // Keyboard support on desktop
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const active = simRef.current.active;
      if (!active || pausedRef.current || gameOverRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        active.vx -= 3.2;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        active.vx += 3.2;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        active.vy -= 3.2;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        active.vy += 3.2;
      } else if (e.key === 'q' || e.key === 'Q') {
        triggerSpin(-1, 1);
      } else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        e.preventDefault();
        triggerSpin(1, 1);
      } else if (e.key === 'f' || e.key === 'F') {
        triggerMirrorFlip();
      } else if (e.key === 'Enter' || e.key === 'Shift') {
        triggerSlamDock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, triggerSpin, triggerMirrorFlip, triggerSlamDock]);

  // Convert canvas client coordinates to grid units
  const clientToGrid = (clientX: number, clientY: number): { gx: number; gy: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { gx: 0, gy: 0 };
    const rect = canvas.getBoundingClientRect();
    const cellPx = rect.width / ARENA_CELLS;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return {
      gx: (clientX - cx) / cellPx,
      gy: (clientY - cy) / cellPx,
    };
  };

  // Pointer controls:
  // - When Power-Up armed: tap target cell to detonate Nova Bomb or fire Cross Laser!
  // - Otherwise: Drag to steer freely in 360° zero-G, Quick Flick to spin with momentum, Tap to spin 90°!
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAudio();
    if (pausedRef.current || gameOverRef.current) return;

    const armed = armedRef.current;
    if (armed === 'bomb' || armed === 'laser') {
      const { gx, gy } = clientToGrid(e.clientX, e.clientY);
      const tx = Math.round(gx);
      const ty = Math.round(gy);
      const sim = simRef.current;

      if (armed === 'bomb') {
        const res = applyNovaBomb(sim.grid, tx, ty);
        sim.grid = res.grid;
        for (const c of res.destroyed) emitParticles(c.x, c.y, '#f97316', 11);
        sim.shockwaves.push({ x: tx, y: ty, r: 0.3, maxR: 3.1, color: '#fb923c', life: 0.65 });
        sim.floats.push({
          x: tx,
          y: ty - 0.6,
          text: `NOVA BLAST! (${res.destroyed.length})`,
          color: '#fed7aa',
          life: 1.3,
        });
      } else {
        const res = applyCrossLaser(sim.grid, tx, ty);
        sim.grid = res.grid;
        for (const c of res.destroyed) emitParticles(c.x, c.y, '#38bdf8', 9);
        sim.lasers.push({ cx: tx, cy: ty, life: 0.42 });
        sim.floats.push({
          x: tx,
          y: ty - 0.6,
          text: `CROSS LASER! (${res.destroyed.length})`,
          color: '#bae6fd',
          life: 1.3,
        });
      }

      playPowerUpBlast(soundRef.current);
      sim.shake = 10;
      setPowerUps((prev) => ({ ...prev, [armed]: Math.max(0, prev[armed] - 1) }));
      setArmedPowerUp(null);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const active = simRef.current.active;
    pointerRef.current = {
      active: true,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      pieceStartX: active ? active.x : 0,
      pieceStartY: active ? active.y : 0,
      startTime: performance.now(),
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    const active = simRef.current.active;
    if (!p.active || p.id !== e.pointerId || !active || pausedRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cellPx = rect.width / ARENA_CELLS;

    const dxPx = e.clientX - p.lastX;
    const dyPx = e.clientY - p.lastY;
    const totalDist = Math.hypot(e.clientX - p.startX, e.clientY - p.startY);
    if (totalDist > 12) p.moved = true;

    // Silky 1.35x 360° steering around the core — never locks mid-drag!
    active.x += (dxPx / cellPx) * 1.35;
    active.y += (dyPx / cellPx) * 1.35;
    // Clear old drift inertia while steering so releasing glides calmly straight inward
    active.vx = 0;
    active.vy = 0;
    active.slamming = false;

    // Keep smoothly within outer orbital ring
    const r = Math.hypot(active.x, active.y);
    if (r > SPAWN_RADIUS + 0.6) {
      active.x = (active.x / r) * (SPAWN_RADIUS + 0.6);
      active.y = (active.y / r) * (SPAWN_RADIUS + 0.6);
    }

    p.lastX = e.clientX;
    p.lastY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    p.active = false;

    const elapsed = performance.now() - p.startTime;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dist = Math.hypot(dx, dy);

    // Quick Tap -> single tap spins 90°, DOUBLE-TAP performs 3D Mirror Flip!
    if (elapsed < 220 && dist < 18) {
      const nowMs = performance.now();
      const active = simRef.current.active;
      if (nowMs - lastTapRef.current.time < 320 && active) {
        // Double-tap detected: restore pre-tap angle so flip happens cleanly without extra spin
        active.omega = 0;
        active.angle = lastTapRef.current.preTapAngle;
        lastTapRef.current.time = 0;
        triggerMirrorFlip();
        return;
      }
      if (active) {
        lastTapRef.current = { time: nowMs, preTapAngle: active.angle };
      }
      triggerSpin(1, 1);
      return;
    }

    // Fast short Whip-Flick (< 130ms) -> convert into pure zero-G spin without throwing piece off-course!
    if (elapsed < 130 && dist >= 28 && dist / Math.max(30, elapsed) > 0.75) {
      const active = simRef.current.active;
      if (active) {
        active.x = p.pieceStartX;
        active.y = p.pieceStartY;
      }
      const speed = dist / Math.max(35, elapsed);
      const dir: 1 | -1 = dx >= 0 ? 1 : -1;
      const impulse = Math.min(2.1, Math.max(1.0, speed * 0.85));
      triggerSpin(dir, impulse);
    }
  };

  // Main 60fps Physics + HiDPI 3D Canvas Render Loop
  useEffect(() => {
    if (screen !== 'playing') return;

    let rafId = 0;
    let lastTime = performance.now();

    const draw3DBlock = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      size: number,
      hi: string,
      mid: string,
      lo: string,
      rim: string,
      alpha = 1
    ) => {
      const half = size * 0.46;
      const r = Math.max(3, size * 0.16);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);

      // Rounded rect path
      const rr = (w: number, h: number, rad: number) => {
        ctx.beginPath();
        ctx.moveTo(-w + rad, -h);
        ctx.lineTo(w - rad, -h);
        ctx.quadraticCurveTo(w, -h, w, -h + rad);
        ctx.lineTo(w, h - rad);
        ctx.quadraticCurveTo(w, h, w - rad, h);
        ctx.lineTo(-w + rad, h);
        ctx.quadraticCurveTo(-w, h, -w, h - rad);
        ctx.lineTo(-w, -h + rad);
        ctx.quadraticCurveTo(-w, -h, -w + rad, -h);
        ctx.closePath();
      };

      // Body gradient
      const grad = ctx.createLinearGradient(-half, -half, half, half);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.45, mid);
      grad.addColorStop(1, lo);
      rr(half, half, r);
      ctx.fillStyle = grad;
      ctx.fill();

      // Top-left 3D beveled facet glint
      ctx.beginPath();
      ctx.moveTo(-half + r, -half + 1.5);
      ctx.lineTo(half - r, -half + 1.5);
      ctx.lineTo(half * 0.55, -half * 0.48);
      ctx.lineTo(-half * 0.55, -half * 0.48);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.fill();

      // Inner crystal core plate
      rr(half * 0.52, half * 0.52, r * 0.5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fill();

      // Crisp contour rim
      rr(half, half, r);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = rim;
      ctx.stroke();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;

      // 1. Step free-floating Asteroids physics when unpaused
      if (!pausedRef.current && !gameOverRef.current && sim.active) {
        const t = sim.active;
        const dist = Math.hypot(t.x, t.y);
        const dirX = dist > 0.001 ? -t.x / dist : 0;
        const dirY = dist > 0.001 ? -t.y / dist : 1;

        // Gentle gravitational pull toward center core (0, 0)
        const basePull = t.slamming ? 16 : Math.min(1.75, 0.62 + (sim.level - 1) * 0.1);
        if (!pointerRef.current.active) {
          t.vx += (dirX * basePull - t.vx) * Math.min(1, dt * (t.slamming ? 12 : 2.6));
          t.vy += (dirY * basePull - t.vy) * Math.min(1, dt * (t.slamming ? 12 : 2.6));
          t.x += t.vx * dt;
          t.y += t.vy * dt;
        }

        // Smooth Asteroids angular spin + subtle magnetic 90° alignment when slowing down
        t.angle += t.omega * dt;
        t.omega *= Math.pow(0.045, dt);
        if (Math.abs(t.omega) < 1.2) {
          const targetAngle = Math.round(t.angle / (Math.PI / 2)) * (Math.PI / 2);
          t.angle += (targetAngle - t.angle) * Math.min(1, dt * 8.5);
        }

        // Advance 3D out-of-plane mirror-flip tumble animation (0 -> 1 over 0.36s)
        if (t.flipProgress < 1) {
          t.flipProgress = Math.min(1, t.flipProgress + dt / 0.36);
        }

        // ONLY magnetically dock once the player releases their drag (never yank out of their finger!)
        if (!pointerRef.current.active) {
          const ghost = computeGhostDock(sim.grid, t);
          if (ghost) {
            const distToGhost = Math.hypot(t.x - ghost.ox, t.y - ghost.oy);
            if (distToGhost < 0.45 || dist < 0.9) {
              dockActiveTetroid();
            }
          }
        }
      }

      // 2. Update FX (particles, shockwaves, lasers, floats)
      sim.particles = sim.particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        return pt.life > 0;
      });
      sim.shockwaves = sim.shockwaves.filter((sw) => {
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8);
        sw.life -= dt;
        return sw.life > 0;
      });
      sim.lasers = sim.lasers.filter((l) => {
        l.life -= dt;
        return l.life > 0;
      });
      sim.floats = sim.floats.filter((fl) => {
        fl.y -= 0.9 * dt;
        fl.life -= dt;
        return fl.life > 0;
      });
      sim.shake *= Math.pow(0.008, dt);

      // 3. Render HiDPI 60fps Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = canvas.clientWidth;
        const cssH = canvas.clientHeight;
        if (cssW > 0 && (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr))) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, cssW, cssH);

          const cellPx = cssW / ARENA_CELLS;
          const shakeX = (Math.random() - 0.5) * sim.shake;
          const shakeY = (Math.random() - 0.5) * sim.shake;
          const cx = cssW / 2 + shakeX;
          const cy = cssH / 2 + shakeY;

          // Subtle Asteroids starfield
          for (const st of sim.stars) {
            ctx.fillStyle = `rgba(210, 238, 255, ${st.a})`;
            ctx.beginPath();
            ctx.arc(st.x * cssW, st.y * cssH, st.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle orbital concentric grid lines & safe perimeter boundary
          let maxDockedRing = 0;
          for (const k of Object.keys(sim.grid)) {
            const p = parseGridKey(k);
            maxDockedRing = Math.max(maxDockedRing, Math.abs(p.x), Math.abs(p.y));
          }

          // Draw subtle faint safe-zone cells (-5..+5)
          ctx.strokeStyle = 'rgba(148, 210, 255, 0.085)';
          ctx.lineWidth = 1;
          for (let gx = -SAFE_RADIUS; gx <= SAFE_RADIUS; gx++) {
            for (let gy = -SAFE_RADIUS; gy <= SAFE_RADIUS; gy++) {
              const px = cx + gx * cellPx - cellPx / 2;
              const py = cy + gy * cellPx - cellPx / 2;
              ctx.strokeRect(px, py, cellPx, cellPx);
            }
          }

          // Highlight Concentric Ring 1 guide (8 cells around core)
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(cx - cellPx * 1.5, cy - cellPx * 1.5, cellPx * 3, cellPx * 3);

          // Highlight Outer Containment Perimeter (Ring 5 boundary)
          const danger = maxDockedRing >= SAFE_RADIUS;
          ctx.save();
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = danger ? 'rgba(255, 59, 107, 0.85)' : 'rgba(255, 183, 3, 0.42)';
          ctx.lineWidth = danger ? 2.4 : 1.6;
          const perimHalf = (SAFE_RADIUS + 0.5) * cellPx;
          ctx.strokeRect(cx - perimHalf, cy - perimHalf, perimHalf * 2, perimHalf * 2);
          ctx.restore();

          // Rotating circular outer radar ring
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(now * 0.00018);
          ctx.beginPath();
          ctx.setLineDash([4, 10]);
          ctx.arc(0, 0, SPAWN_RADIUS * cellPx, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(75, 232, 255, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();

          // Draw Holographic Ghost Dock Preview & Approach Tether for Active Tetroid
          if (sim.active) {
            const ghost = computeGhostDock(sim.grid, sim.active);
            const style = TETROID_SHAPES[sim.active.shapeId];
            if (ghost) {
              // Dashed tether line from floating piece to magnetic snap target
              ctx.save();
              ctx.beginPath();
              ctx.setLineDash([4, 5]);
              ctx.moveTo(cx + sim.active.x * cellPx, cy + sim.active.y * cellPx);
              ctx.lineTo(cx + ghost.ox * cellPx, cy + ghost.oy * cellPx);
              ctx.strokeStyle = style.glow;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.restore();

              for (const gc of ghost.cells) {
                const px = cx + gc.x * cellPx;
                const py = cy + gc.y * cellPx;
                const h = cellPx * 0.44;
                ctx.save();
                ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
                ctx.strokeStyle = style.rim;
                ctx.lineWidth = 1.6;
                ctx.setLineDash([3, 3]);
                ctx.fillRect(px - h, py - h, h * 2, h * 2);
                ctx.strokeRect(px - h, py - h, h * 2, h * 2);
                ctx.restore();
              }
            }
          }

          // Draw Central Gravity Reactor Core at (0, 0)
          const pulse = 1 + Math.sin(now * 0.005) * 0.08;
          ctx.save();
          const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cellPx * 1.45 * pulse);
          coreGlow.addColorStop(0, 'rgba(255, 210, 80, 0.55)');
          coreGlow.addColorStop(1, 'rgba(255, 183, 3, 0)');
          ctx.fillStyle = coreGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, cellPx * 1.45 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          draw3DBlock(ctx, cx, cy, cellPx * 0.98, '#ffffff', '#ffb703', '#92400e', '#fef08a', 1);

          // Draw all docked 3D blocks
          for (const [k, cell] of Object.entries(sim.grid)) {
            const { x, y } = parseGridKey(k);
            const st = TETROID_SHAPES[cell.shapeId];
            draw3DBlock(
              ctx,
              cx + x * cellPx,
              cy + y * cellPx,
              cellPx,
              st.hi,
              st.mid,
              st.lo,
              st.rim,
              1
            );
          }

          // Draw Free-Floating Active Tetroid with true 3D floating depth & 3D Mirror-Flip tumble!
          if (sim.active) {
            const t = sim.active;
            const st = TETROID_SHAPES[t.shapeId];
            const isFlipping = t.flipProgress < 1;
            const phi = isFlipping ? t.flipProgress * Math.PI : 0;
            // Seamlessly swap mirrored geometry right at edge-on midpoint (phi = PI/2)
            const visualFlipped = isFlipping && t.flipProgress < 0.5 ? !t.flipped : t.flipped;
            const baseCells = getRotatedCells(t.shapeId, 0, visualFlipped);

            const hoverPulse = 1.04 + Math.sin(now * 0.0042) * 0.025;
            const depthLift = isFlipping ? 1 + Math.sin(phi) * 0.28 : 1;
            const flipScaleX = isFlipping ? Math.max(0.08, Math.abs(Math.cos(phi))) : 1;
            const edgeThick = isFlipping ? Math.sin(phi) * cellPx * 0.44 : 0;
            const shadowOffset = (isFlipping ? 9 + Math.sin(phi) * 14 : 6) * (cellPx / 22);

            const px = cx + t.x * cellPx;
            const py = cy + t.y * cellPx;

            // 1. Soft zero-G depth shadow projected onto orbital plane below
            ctx.save();
            ctx.translate(px + shadowOffset, py + shadowOffset * 1.15);
            ctx.rotate(t.angle);
            ctx.scale(flipScaleX * hoverPulse, hoverPulse);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            for (const c of baseCells) {
              const hs = cellPx * 0.44;
              ctx.fillRect(c.x * cellPx - hs, c.y * cellPx - hs, hs * 2, hs * 2);
            }
            ctx.restore();

            // 2. Sculpted 3D Floating Tetroid (with solid extruded side-wall thickness during 3D flip!)
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(t.angle);
            ctx.scale(depthLift * hoverPulse, depthLift * hoverPulse);
            ctx.shadowColor = st.glow;
            ctx.shadowBlur = isFlipping ? 20 : 12;

            for (const c of baseCells) {
              const bx = c.x * cellPx * flipScaleX;
              const by = c.y * cellPx;

              if (edgeThick > 1) {
                // Draw gleaming 3D side-wall slab thickness as the block tumbles edge-on
                const dirSign = t.flipProgress < 0.5 ? 1 : -1;
                const halfH = cellPx * 0.46;
                const halfW = cellPx * 0.46 * flipScaleX;
                ctx.fillStyle = st.lo;
                ctx.fillRect(
                  bx + (dirSign > 0 ? halfW - 1 : -halfW - edgeThick + 1),
                  by - halfH,
                  edgeThick,
                  halfH * 2
                );
                ctx.strokeStyle = st.rim;
                ctx.lineWidth = 1;
                ctx.strokeRect(
                  bx + (dirSign > 0 ? halfW - 1 : -halfW - edgeThick + 1),
                  by - halfH,
                  edgeThick,
                  halfH * 2
                );
              }

              ctx.save();
              ctx.translate(bx, by);
              ctx.scale(flipScaleX, 1);
              draw3DBlock(ctx, 0, 0, cellPx * 1.03, st.hi, st.mid, st.lo, '#ffffff', 0.99);
              if (isFlipping) {
                // Specular light flash sweeping across the 3D crystal face mid-flip
                const glare = Math.sin(phi) * 0.52;
                ctx.fillStyle = `rgba(255, 255, 255, ${glare})`;
                const h = cellPx * 0.44;
                ctx.fillRect(-h, -h, h * 2, h * 2);
              }
              ctx.restore();
            }
            ctx.restore();
          }

          // Draw Cross Laser beams
          for (const l of sim.lasers) {
            const lx = cx + l.cx * cellPx;
            const ly = cy + l.cy * cellPx;
            ctx.save();
            ctx.globalAlpha = Math.min(1, l.life * 2.5);
            ctx.strokeStyle = '#67f2ff';
            ctx.shadowColor = '#00e5ff';
            ctx.shadowBlur = 16;
            ctx.lineWidth = cellPx * 0.55;
            ctx.beginPath();
            ctx.moveTo(0, ly);
            ctx.lineTo(cssW, ly);
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, cssH);
            ctx.stroke();
            ctx.restore();
          }

          // Draw expanding shockwaves
          for (const sw of sim.shockwaves) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sw.life * 1.4);
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx + sw.x * cellPx, cy + sw.y * cellPx, sw.r * cellPx, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Draw crystal shard particles
          for (const pt of sim.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(cx + pt.x * cellPx, cy + pt.y * cellPx, pt.size * cellPx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Draw floating score callouts
          for (const fl of sim.floats) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, fl.life);
            ctx.font = '800 13px "Avenir Next", -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = fl.color;
            ctx.shadowColor = 'rgba(0,0,0,0.85)';
            ctx.shadowBlur = 8;
            ctx.fillText(fl.text, cx + fl.x * cellPx, cy + fl.y * cellPx);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [screen, dockActiveTetroid]);

  return (
    <div className="app-shell">
      <LootDefs />

      <div className="tetroids-app">
        {screen === 'menu' ? (
          <div className="t-menu">
            <header className="t-hero">
              <div className="t-hero-orb">
                <div className="t-hero-core" />
              </div>
              <h1 className="t-title">SWIPE TETROIDS</h1>
              <p className="t-subtitle">Zero-G Orbital Blocks • 3×3 &amp; Ring Blasts</p>
            </header>

            <section className="t-panel">
              <div className="t-panel-title">
                <Trophy size={15} color="#ffb703" />
                Orbital Telemetry
              </div>
              <div className="t-stats-row">
                <div className="t-stat-box">
                  <div className="t-stat-val">{stats.highScore.toLocaleString()}</div>
                  <div className="t-stat-lbl">Best Score</div>
                </div>
                <div className="t-stat-box">
                  <div className="t-stat-val">{stats.totalSectorsCleared}</div>
                  <div className="t-stat-lbl">3×3 Clears</div>
                </div>
                <div className="t-stat-box">
                  <div className="t-stat-val">{stats.totalRingsCleared}</div>
                  <div className="t-stat-lbl">Rings</div>
                </div>
              </div>
            </section>

            <section className="t-panel">
              <div className="t-panel-title">
                <Sparkles size={15} color="#4be8ff" />
                Select Venue
              </div>
              <div className="t-venue-row">
                {(
                  [
                    { id: 'theme-mansion', label: 'Mansion • Carpet' },
                    { id: 'theme-museum', label: 'Museum • Marble' },
                    { id: 'theme-vault', label: 'Vault • Steel' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    className={`t-venue-btn ${settings.venue === v.id ? 'active' : ''}`}
                    onClick={() => updateSetting('venue', v.id)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <p className="t-copy-muted">
                Blocks drift freely in from 360° toward the center core. <strong>Drag</strong> to
                orbit &amp; steer, <strong>Flick / Tap</strong> to spin, <strong>Double-Tap</strong>{' '}
                to 3D mirror-flip, fill any <strong>3×3 block</strong> or{' '}
                <strong>concentric ring</strong> to shatter it, and unleash{' '}
                <strong>Nova Bombs</strong>, <strong>Cross Lasers</strong>, &amp;{' '}
                <strong>Gravity Crush</strong>!
              </p>
              <button className="t-btn primary" onClick={startNewRun}>
                <Play size={18} />
                Launch Orbital Run
              </button>
            </section>

            <nav className="t-suite-links" aria-label="Swipe Games Suite">
              <a className="t-suite-link" href="../words/">
                Swipe Words
              </a>
              <a className="t-suite-link" href="../chess/">
                Swipe Chess
              </a>
              <a className="t-suite-link" href="../sudoku/">
                Swipe Sudoku
              </a>
              <a className="t-suite-link" href="../heist/">
                SWIPE Heist
              </a>
              <a className="t-suite-link" href="../">
                Swipe Royale
              </a>
            </nav>
          </div>
        ) : (
          <>
            {/* Top HUD */}
            <header className="t-topbar">
              <button
                className="t-icon-btn"
                aria-label="Back to menu"
                onClick={() => {
                  setGameOver(null);
                  setScreen('menu');
                }}
              >
                <Home size={17} />
              </button>

              <div className="t-hud-score">
                <div className="t-hud-lvl">ORBIT LEVEL {level}</div>
                <div className="t-hud-pts">{score.toLocaleString()}</div>
              </div>

              <div className="t-topbar-right">
                <button
                  className="t-icon-btn"
                  aria-label="Pause"
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button
                  className="t-icon-btn"
                  aria-label="How to play"
                  onClick={() => setShowGuide(true)}
                >
                  <HelpCircle size={16} />
                </button>
                <button
                  className="t-icon-btn"
                  aria-label="Toggle sound"
                  onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
                >
                  {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
              </div>
            </header>

            {/* Sub-HUD: Containment Shields + Power Charge Meter + Next Shape */}
            <div className="t-subhud">
              <div className="t-shields" title="Containment Shields">
                {[0, 1, 2].map((i) => (
                  <Shield
                    key={i}
                    size={15}
                    color={i < shields ? '#34d399' : 'rgba(134,168,201,0.28)'}
                    fill={i < shields ? 'rgba(52,211,153,0.32)' : 'none'}
                  />
                ))}
              </div>
              <div className="t-charge-wrap">
                <div className="t-charge-top">
                  <span>POWER CHARGE</span>
                  <span>{powerCharge}%</span>
                </div>
                <div className="t-charge-track">
                  <div className="t-charge-fill" style={{ width: `${powerCharge}%` }} />
                </div>
              </div>
              <div
                className="t-next-pill"
                style={{ borderColor: TETROID_SHAPES[nextShape].rim }}
              >
                <span style={{ color: 'var(--text-muted)' }}>NEXT</span>
                <span style={{ color: TETROID_SHAPES[nextShape].hi }}>
                  {nextShape}
                </span>
              </div>
            </div>

            {/* 60fps Free-Floating Asteroids Arena */}
            <main className="t-arena-stage">
              <div className={`t-canvas-frame ${armedPowerUp ? 'armed' : ''}`}>
                {armedPowerUp && (
                  <div className="t-armed-banner">
                    {armedPowerUp === 'bomb'
                      ? 'TAP CLUSTER TO DETONATE 3×3 BOMB'
                      : 'TAP CLUSTER TO FIRE CROSS LASER'}
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  className="t-canvas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                />
              </div>
            </main>

            {/* Explosive Vault Power-Ups */}
            <div className="t-powerups">
              <button
                className={`t-pu-btn ${armedPowerUp === 'bomb' ? 'armed' : ''}`}
                disabled={powerUps.bomb <= 0}
                onClick={() => handlePowerUpClick('bomb')}
              >
                <Bomb size={15} color="#fb923c" />
                <span>Bomb</span>
                <span className="t-pu-count">{powerUps.bomb}</span>
              </button>

              <button
                className={`t-pu-btn ${armedPowerUp === 'laser' ? 'armed' : ''}`}
                disabled={powerUps.laser <= 0}
                onClick={() => handlePowerUpClick('laser')}
              >
                <Zap size={15} color="#38bdf8" />
                <span>Laser</span>
                <span className="t-pu-count">{powerUps.laser}</span>
              </button>

              <button
                className="t-pu-btn"
                disabled={powerUps.crush <= 0}
                onClick={() => handlePowerUpClick('crush')}
              >
                <Magnet size={15} color="#c084fc" />
                <span>Crush</span>
                <span className="t-pu-count">{powerUps.crush}</span>
              </button>
            </div>

            {/* Spin, Mirror-Flip & Slam-Dock Thumb Controls */}
            <footer className="t-controls">
              <button className="t-ctrl-btn" onClick={() => triggerSpin(-1, 1)}>
                <RotateCcw size={16} />
                <span>Spin</span>
              </button>
              <button className="t-ctrl-btn" onClick={triggerMirrorFlip}>
                <FlipHorizontal2 size={16} />
                <span>Flip</span>
              </button>
              <button className="t-ctrl-btn slam" onClick={triggerSlamDock}>
                <Crosshair size={16} />
                <span>Slam</span>
              </button>
              <button className="t-ctrl-btn" onClick={() => triggerSpin(1, 1)}>
                <RotateCw size={16} />
                <span>Spin</span>
              </button>
            </footer>
          </>
        )}
      </div>

      {/* Game Over / 3D Trophy Award Modal */}
      {gameOver && (
        <div className="t-modal-backdrop">
          <div className="t-modal">
            <div className="t-modal-head">
              <h2 className="t-modal-title">Perimeter Breached</h2>
              <Flame size={18} color="#fb3b6a" />
            </div>
            <div className="t-award-stage">
              <div className="t-award-ring" />
              <GadgetIcon id={gameOver.awardId} className="t-award-svg" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 900, fontFamily: 'var(--font-mono)' }}>
                {gameOver.score.toLocaleString()} pts
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Level {gameOver.level} • {gameOver.sectors} 3×3 Sectors • {gameOver.rings} Rings
                {gameOver.isNewBest ? ' • NEW HIGH SCORE!' : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="t-btn primary" style={{ flex: 1 }} onClick={startNewRun}>
                Play Again
              </button>
              <button
                className="t-btn"
                onClick={() => {
                  setGameOver(null);
                  setScreen('menu');
                }}
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* How to Play Modal */}
      {showGuide && (
        <div className="t-modal-backdrop" onClick={() => setShowGuide(false)}>
          <div className="t-modal" onClick={(e) => e.stopPropagation()}>
            <div className="t-modal-head">
              <h2 className="t-modal-title">How to Play Tetroids</h2>
              <button className="t-icon-btn" onClick={() => setShowGuide(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="t-copy-muted">
              <strong>Steer, Spin &amp; 3D Flip:</strong> Drag anywhere to orbit the floating block
              around the center core. Tap or flick to spin in zero-G, and{' '}
              <strong>Double-Tap</strong> (or hit <strong>Flip</strong>) to 3D mirror-flip the
              piece through space! Watch the dashed holographic ghost to see where it will
              magnetically dock, or tap <strong>Slam</strong>.
            </p>
            <p className="t-copy-muted">
              <strong>Hybrid Clears:</strong> Fill any <strong>3×3 solid square (9 blocks)</strong>{' '}
              anywhere on the matrix to shatter it — OR complete an entire{' '}
              <strong>concentric ring</strong> around the center core to collapse all outer blocks
              inward for huge chain combos!
            </p>
            <p className="t-copy-muted">
              <strong>Power-Ups:</strong> Clearing blocks charges <strong>Nova Bombs</strong> (3×3
              explosion), <strong>Cross Lasers</strong> (full row + column slice), and{' '}
              <strong>Gravity Crush</strong> (pulls loose blocks tightly inward). Don&apos;t let any
              block lock past the outer Containment Perimeter!
            </p>
            <button className="t-btn primary" onClick={() => setShowGuide(false)}>
              Back to Orbit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
