import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  calculateSwipeHaul,
  evaluateHaul,
  findHotLines,
  formatCash,
  getLineItems,
  getLineSelection,
} from '../game/loot';
import {
  playCatchClinkSound,
  playTilePickSound,
  playTileSwapSound,
  playTumblerTick,
  unlockAudio,
} from '../game/sound';
import {
  ActiveGadgets,
  EvaluatedHaul,
  GameMode,
  GridCoord,
  LineSelection,
  LootItem,
  SecurityBoss,
} from '../game/types';
import { CelebrationOverlay, HaulCelebration } from './CelebrationOverlay';
import { LootIcon } from '../../../shared-art/LootIcon';
import { LootTile, TileAnimPlan } from './LootTile';

export interface LastHaulRecord {
  haulLabel: string;
  payoutText: string;
  tier: number;
  items: LootItem[];
  scoringIndices: number[];
}

interface VaultWallProps {
  grid: LootItem[][];
  mode: GameMode;
  streak: number;
  cutCostK: number;
  swapsLeft: number;
  gadgets: ActiveGadgets;
  boss: SecurityBoss | null;
  diagonalsEnabled: boolean;
  sensorPipsEnabled: boolean;
  showNumbers: boolean;
  soundEnabled: boolean;
  disabled: boolean;
  hintLine: LineSelection | null;
  celebration: HaulCelebration | null;
  lastHaul: LastHaulRecord | null;
  onDismissCelebration: () => void;
  onCommitSwipe: (line: LineSelection, haul: EvaluatedHaul, items: LootItem[]) => void;
  onSwapTiles: (a: GridCoord, b: GridCoord) => void;
  onNoSwapsLeft: () => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startRow: number;
  startCol: number;
  moved: boolean;
  activeLine: LineSelection | null;
  readyToCommit: boolean;
  swipeForward: boolean;
}

interface ActiveSwipeSequence {
  line: LineSelection;
  haul: EvaluatedHaul;
  isDiag: boolean;
  stage: 'gathering' | 'exiting';
  plans: Map<string, TileAnimPlan>;
}

const PREVIEW_THRESHOLD_PX = 16;
const COMMIT_THRESHOLD_PX = 28;
const MS_PER_CELL = 105;
const WIN_EXIT_MS = 210;

function lineKey(line: LineSelection | null): string {
  return line ? `${line.type}-${line.index}` : '';
}

export const VaultWall: React.FC<VaultWallProps> = ({
  grid,
  mode,
  streak,
  cutCostK,
  swapsLeft,
  gadgets,
  boss,
  diagonalsEnabled,
  sensorPipsEnabled,
  showNumbers,
  soundEnabled,
  disabled,
  hintLine,
  celebration,
  lastHaul,
  onDismissCelebration,
  onCommitSwipe,
  onSwapTiles,
  onNoSwapsLeft,
}) => {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const lastLockedKeyRef = useRef<string>('');
  const timersRef = useRef<number[]>([]);

  const [activeLine, setActiveLine] = useState<LineSelection | null>(null);
  const [readyToCommit, setReadyToCommit] = useState(false);
  const [swapSource, setSwapSource] = useState<GridCoord | null>(null);
  const [justSwappedKeys, setJustSwappedKeys] = useState<Set<string>>(new Set());
  const [swipeSeq, setSwipeSeq] = useState<ActiveSwipeSequence | null>(null);

  const isAnimating = swipeSeq !== null;

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const hotLines = useMemo(() => {
    if (!sensorPipsEnabled) return { hotRows: new Set<number>(), hotCols: new Set<number>() };
    return findHotLines(grid);
  }, [grid, sensorPipsEnabled]);

  const previewEval = useMemo(() => {
    const lineToPreview = activeLine ?? swipeSeq?.line ?? null;
    if (!lineToPreview) return null;
    const haul = swipeSeq ? swipeSeq.haul : evaluateHaul(getLineItems(grid, lineToPreview));
    const isDiag =
      lineToPreview.type === 'diag_main' || lineToPreview.type === 'diag_anti';
    const payout = calculateSwipeHaul(haul, streak, isDiag, gadgets, boss);
    return { haul, payout, isDiag, locked: Boolean(swipeSeq) };
  }, [activeLine, swipeSeq, grid, streak, gadgets, boss]);

  const getCellFromPoint = useCallback((clientX: number, clientY: number) => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    if (relX < 0 || relX >= 1 || relY < 0 || relY >= 1) return null;
    return {
      row: Math.min(4, Math.max(0, Math.floor(relY * 5))),
      col: Math.min(4, Math.max(0, Math.floor(relX * 5))),
    };
  }, []);

  const resolveLineFromDrag = useCallback(
    (
      startRow: number,
      startCol: number,
      dx: number,
      dy: number
    ): { line: LineSelection | null; swipeForward: boolean } => {
      const dist = Math.hypot(dx, dy);
      if (dist < PREVIEW_THRESHOLD_PX) {
        return { line: null, swipeForward: true };
      }

      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (diagonalsEnabled && absX > 10 && absY > 10) {
        const ratio = absX / absY;
        if (ratio >= 0.52 && ratio <= 1.92) {
          if (startRow === startCol && dx * dy > 0) {
            return { line: getLineSelection('diag_main', 0), swipeForward: dx >= 0 };
          }
          if (startRow + startCol === 4 && dx * dy < 0) {
            return { line: getLineSelection('diag_anti', 0), swipeForward: dy >= 0 };
          }
        }
      }

      if (absX >= absY) {
        return { line: getLineSelection('row', startRow), swipeForward: dx >= 0 };
      }
      return { line: getLineSelection('col', startCol), swipeForward: dy >= 0 };
    },
    [diagonalsEnabled]
  );

  const startCatchAndStackSequence = useCallback(
    (line: LineSelection, swipeForward: boolean) => {
      clearScheduledTimers();

      const items = getLineItems(grid, line);
      const haul = evaluateHaul(items);
      const isDiag = line.type === 'diag_main' || line.type === 'diag_anti';

      const gridEl = gridRef.current;
      const rect = gridEl?.getBoundingClientRect();
      const innerW = rect ? rect.width - 14 : 340;
      const innerH = rect ? rect.height - 14 : 410;
      const cellStepX = (innerW + 6) / 5;
      const cellStepY = (innerH + 6) / 5;

      let unitX = 0;
      let unitY = 0;
      if (line.type === 'row') unitX = swipeForward ? 1 : -1;
      else if (line.type === 'col') unitY = swipeForward ? 1 : -1;
      else if (line.type === 'diag_main') {
        unitX = swipeForward ? 1 : -1;
        unitY = swipeForward ? 1 : -1;
      } else {
        unitX = swipeForward ? -1 : 1;
        unitY = swipeForward ? 1 : -1;
      }

      const swipePosOf = (idx: number) => (swipeForward ? idx : 4 - idx);

      if (haul.tier === 0) {
        const plans = new Map<string, TileAnimPlan>();
        line.cells.forEach((cell, idx) => {
          const pos = swipePosOf(idx);
          const cellsToExit = 5.4 - pos;
          plans.set(`${cell.row}-${cell.col}`, {
            mode: 'quiet_exit',
            gatherX: 0,
            gatherY: 0,
            fanX: 0,
            fanY: 0,
            fanRot: 0,
            exitX: Math.round(unitX * cellsToExit * cellStepX),
            exitY: Math.round(unitY * cellsToExit * cellStepY),
            delayMs: pos * 34,
            durMs: 220,
            zIndex: 4 + pos,
          });
        });

        setSwipeSeq({ line, haul, isDiag, stage: 'gathering', plans });
        scheduleTimer(() => {
          setSwipeSeq(null);
          onCommitSwipe(line, haul, items);
        }, 360);
        return;
      }

      const scoringSet = new Set(haul.scoringIndices);
      const orderedScoring = [...haul.scoringIndices].sort(
        (a, b) => swipePosOf(a) - swipePosOf(b)
      );
      const nonScoring = [0, 1, 2, 3, 4]
        .filter((idx) => !scoringSet.has(idx))
        .sort((a, b) => swipePosOf(a) - swipePosOf(b));

      const leadIdx = orderedScoring[0];
      const targetIdx = orderedScoring[orderedScoring.length - 1];
      const leadPos = swipePosOf(leadIdx);
      const targetPos = swipePosOf(targetIdx);
      const totalSpanCells = Math.max(1, targetPos - leadPos);
      const gatherTotalMs = totalSpanCells * MS_PER_CELL;

      const isHorizontal = line.type === 'row';
      const stackCount = orderedScoring.length;
      const fanSpacing = stackCount >= 4 ? 7 : 10;

      const phase1Plans = new Map<string, TileAnimPlan>();
      const phase2Plans = new Map<string, TileAnimPlan>();

      orderedScoring.forEach((idx, orderIdx) => {
        const cell = line.cells[idx];
        const coordKey = `${cell.row}-${cell.col}`;
        const pos = swipePosOf(idx);
        const cellsToTarget = targetPos - pos;
        const gatherX = Math.round(unitX * cellsToTarget * cellStepX);
        const gatherY = Math.round(unitY * cellsToTarget * cellStepY);

        const centeredOffset = orderIdx - (stackCount - 1) / 2;
        const fanX = Math.round(
          isHorizontal ? centeredOffset * 5 : centeredOffset * fanSpacing
        );
        const fanY = Math.round(
          isHorizontal ? centeredOffset * -4 : centeredOffset * -5
        );
        const fanRot = Math.round(centeredOffset * (stackCount >= 4 ? 4.5 : 6));

        const cellsBeyondBoard = 5.6 - pos;
        const exitX = Math.round(unitX * cellsBeyondBoard * cellStepX);
        const exitY = Math.round(unitY * cellsBeyondBoard * cellStepY);

        const isTarget = idx === targetIdx;
        const startDelayMs = isTarget
          ? Math.max(0, gatherTotalMs - 25)
          : (pos - leadPos) * MS_PER_CELL;
        const moveDurMs = isTarget ? 170 : Math.max(110, cellsToTarget * MS_PER_CELL);

        if (orderIdx >= 1) {
          scheduleTimer(() => {
            playCatchClinkSound(orderIdx - 1, soundEnabled);
          }, (pos - leadPos) * MS_PER_CELL);
        } else {
          playCatchClinkSound(0, soundEnabled);
        }

        phase1Plans.set(coordKey, {
          mode: isTarget ? 'catch_target' : 'catch_move',
          gatherX,
          gatherY,
          fanX,
          fanY,
          fanRot,
          exitX,
          exitY,
          delayMs: startDelayMs,
          durMs: moveDurMs,
          zIndex: 12 + orderIdx,
        });

        phase2Plans.set(coordKey, {
          mode: 'win_exit',
          gatherX,
          gatherY,
          fanX,
          fanY,
          fanRot,
          exitX,
          exitY,
          delayMs: 0,
          durMs: WIN_EXIT_MS,
          zIndex: 12 + orderIdx,
        });
      });

      const quietStartBaseMs = Math.max(120, Math.round(gatherTotalMs * 0.72));
      nonScoring.forEach((idx, qOrder) => {
        const cell = line.cells[idx];
        const coordKey = `${cell.row}-${cell.col}`;
        const pos = swipePosOf(idx);
        const cellsToExit = 5.4 - pos;
        const exitX = Math.round(unitX * cellsToExit * cellStepX);
        const exitY = Math.round(unitY * cellsToExit * cellStepY);

        phase1Plans.set(coordKey, {
          mode: 'quiet_exit',
          gatherX: 0,
          gatherY: 0,
          fanX: 0,
          fanY: 0,
          fanRot: 0,
          exitX,
          exitY,
          delayMs: quietStartBaseMs + qOrder * 85,
          durMs: 280,
          zIndex: 3 + qOrder,
        });

        phase2Plans.set(coordKey, {
          mode: 'gone',
          gatherX: 0,
          gatherY: 0,
          fanX: 0,
          fanY: 0,
          fanRot: 0,
          exitX,
          exitY,
          delayMs: 0,
          durMs: 0,
          zIndex: 1,
        });
      });

      setSwipeSeq({ line, haul, isDiag, stage: 'gathering', plans: phase1Plans });

      const displayHoldMs = haul.tier >= 6 ? 560 : haul.tier >= 3 ? 460 : 340;
      const phase2StartMs = gatherTotalMs + displayHoldMs;

      scheduleTimer(() => {
        setSwipeSeq((prev) =>
          prev ? { ...prev, stage: 'exiting', plans: phase2Plans } : null
        );
      }, phase2StartMs);

      scheduleTimer(() => {
        setSwipeSeq(null);
        onCommitSwipe(line, haul, items);
      }, phase2StartMs + WIN_EXIT_MS);
    },
    [grid, soundEnabled, clearScheduledTimers, scheduleTimer, onCommitSwipe]
  );

  const handleCellTap = useCallback(
    (coord: GridCoord) => {
      if (swapsLeft <= 0) {
        setSwapSource(null);
        onNoSwapsLeft();
        return;
      }

      if (!swapSource) {
        playTilePickSound(soundEnabled);
        setSwapSource(coord);
        return;
      }

      if (swapSource.row === coord.row && swapSource.col === coord.col) {
        setSwapSource(null);
        return;
      }

      const from = swapSource;
      setSwapSource(null);
      playTileSwapSound(soundEnabled);
      onSwapTiles(from, coord);

      const keys = new Set([`${from.row}-${from.col}`, `${coord.row}-${coord.col}`]);
      setJustSwappedKeys(keys);
      window.setTimeout(() => setJustSwappedKeys(new Set()), 280);
    },
    [swapsLeft, swapSource, soundEnabled, onSwapTiles, onNoSwapsLeft]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    unlockAudio();
    if (celebration) onDismissCelebration();
    if (disabled || isAnimating) return;
    const cell = getCellFromPoint(e.clientX, e.clientY);
    if (!cell) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    lastLockedKeyRef.current = '';
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startRow: cell.row,
      startCol: cell.col,
      moved: false,
      activeLine: null,
      readyToCommit: false,
      swipeForward: true,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const dist = Math.hypot(dx, dy);

    if (dist >= PREVIEW_THRESHOLD_PX && !drag.moved) {
      drag.moved = true;
      setSwapSource(null);
    }

    const { line, swipeForward } = resolveLineFromDrag(drag.startRow, drag.startCol, dx, dy);
    const nextReady = Boolean(line) && dist >= COMMIT_THRESHOLD_PX;
    const nextKey = lineKey(line);

    if (nextKey !== lastLockedKeyRef.current) {
      lastLockedKeyRef.current = nextKey;
      if (line) playTumblerTick(soundEnabled);
      setActiveLine(line);
    }

    if (nextReady !== drag.readyToCommit) {
      setReadyToCommit(nextReady);
    }

    drag.activeLine = line;
    drag.readyToCommit = nextReady;
    drag.swipeForward = swipeForward;
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasTap = !cancelled && !drag.moved;
    const tapCoord = { row: drag.startRow, col: drag.startCol };
    const committedLine = !cancelled && drag.readyToCommit ? drag.activeLine : null;
    const swipeForward = drag.swipeForward;

    dragRef.current = null;
    lastLockedKeyRef.current = '';
    setActiveLine(null);
    setReadyToCommit(false);

    if (wasTap) {
      handleCellTap(tapCoord);
      return;
    }

    if (committedLine) {
      setSwapSource(null);
      startCatchAndStackSequence(committedLine, swipeForward);
    }
  };

  const selectedCellMap = useMemo(() => {
    const map = new Map<string, number>();
    activeLine?.cells.forEach((c, idx) => map.set(`${c.row}-${c.col}`, idx));
    return map;
  }, [activeLine]);

  const scoringIndexSet = useMemo(() => {
    return new Set(previewEval?.haul.scoringIndices ?? []);
  }, [previewEval]);

  const hintCellSet = useMemo(() => {
    const set = new Set<string>();
    hintLine?.cells.forEach((c) => set.add(`${c.row}-${c.col}`));
    return set;
  }, [hintLine]);

  const previewNetText = useMemo(() => {
    if (!previewEval) return '';
    const { payout } = previewEval;
    if (payout.blockedByBoss) return '$0K (Laser!)';
    if (mode === 'run') {
      const net = payout.valueK - cutCostK;
      const sign = net >= 0 ? '+' : '';
      return `${sign}${formatCash(net)} (${formatCash(payout.valueK)} − $${cutCostK}K)`;
    }
    return payout.valueK > 0 ? `+${formatCash(payout.valueK)}` : 'Clear 5 boxes';
  }, [previewEval, mode, cutCostK]);

  const isMegaShaking = Boolean(celebration && celebration.tier >= 6);

  return (
    <div className="board-stage">
      {/* Live Haul Preview / Swap Prompt */}
      <div className="preview-bar" aria-live="polite">
        {previewEval ? (
          <div
            className={[
              'preview-pill',
              `tier-${Math.min(previewEval.haul.tier, 6)}`,
              readyToCommit || previewEval.locked ? 'is-ready' : '',
            ].join(' ')}
          >
            <span className="preview-hand-name">
              {previewEval.haul.label}
              {previewEval.isDiag ? ' ✦ DIAG' : ''}
            </span>
            <span className="preview-points">{previewNetText}</span>
            {previewEval.payout.multiplier > 1 && (
              <span className="preview-mult">{previewEval.payout.multiplier}×</span>
            )}
          </div>
        ) : swapSource ? (
          <div className="preview-pill is-swap-prompt">
            <ArrowLeftRight size={14} />
            <span>Tap a 2nd box to swap loot</span>
          </div>
        ) : (
          <div className="preview-hint-idle">
            {boss?.id === 'deadbolt' ? (
              <>
                <strong>Deadbolt Active:</strong> Swaps jammed — swipe any row or column!
              </>
            ) : swapsLeft > 0 ? (
              <>
                <strong>Tap 2 boxes</strong> to swap ({swapsLeft} ready) • or{' '}
                <strong>swipe</strong> a row/col
              </>
            ) : (
              <>
                Swipe any <strong>row</strong> or <strong>column</strong> to loot &amp; recharge
                swap
              </>
            )}
          </div>
        )}
      </div>

      {/* 5×5 FUI Vault Matrix with Orbital HUD Reticle & Sensor Pips */}
      <div className={`board-frame ${isMegaShaking ? 'is-mega-shake' : ''}`}>
        {/* Subtle Oblivion / TRON rotating orbital HUD reticle behind the matrix */}
        <svg className="fui-orbital-bg" viewBox="0 0 400 400" aria-hidden="true">
          <circle
            cx="200"
            cy="200"
            r="186"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="18 10 4 10"
            opacity="0.22"
          />
          <circle
            cx="200"
            cy="200"
            r="152"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeDasharray="3 9"
            opacity="0.28"
          />
          <line x1="200" y1="2" x2="200" y2="24" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
          <line x1="200" y1="376" x2="200" y2="398" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
          <line x1="2" y1="200" x2="24" y2="200" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
          <line x1="376" y1="200" x2="398" y2="200" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
        </svg>

        <div className="glint-cols" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((c) => (
            <span key={c} className="glint-coord">
              <span className={`glint-pip ${hotLines.hotCols.has(c) ? 'is-hot' : ''}`} />
              <span className="coord-label">0{c + 1}</span>
            </span>
          ))}
        </div>

        <div className="board-mid-row">
          <div className="glint-rows" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((r) => (
              <span key={r} className={`glint-pip ${hotLines.hotRows.has(r) ? 'is-hot' : ''}`} />
            ))}
          </div>

          <div
            ref={gridRef}
            className={`vault-grid ${disabled ? 'is-disabled' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
          >
            {grid.map((rowItems, rowIdx) =>
              rowItems.map((item, colIdx) => {
                const coordKey = `${rowIdx}-${colIdx}`;
                const lineIdx = selectedCellMap.get(coordKey);
                const isSelected = lineIdx !== undefined;
                const isScoringTile = isSelected && scoringIndexSet.has(lineIdx);
                const animPlan = swipeSeq?.plans.get(coordKey) ?? null;
                const isHinted = hintCellSet.has(coordKey);
                const isSwapPicked =
                  swapSource !== null &&
                  swapSource.row === rowIdx &&
                  swapSource.col === colIdx;
                const isJustSwapped = justSwappedKeys.has(coordKey);

                return (
                  <div key={coordKey} className="grid-slot">
                    <LootTile
                      item={item}
                      showNumbers={showNumbers}
                      isSelected={isSelected}
                      isScoringTile={isScoringTile}
                      animPlan={animPlan}
                      isHinted={isHinted}
                      isSwapPicked={isSwapPicked}
                      isJustSwapped={isJustSwapped}
                    />
                  </div>
                );
              })
            )}

            <CelebrationOverlay
              celebration={celebration}
              showNumbers={showNumbers}
              onDismiss={onDismissCelebration}
            />
          </div>
        </div>
      </div>

      {/* Persistent Last-Haul Recap Strip */}
      <div className="last-hand-bar" aria-live="polite">
        {lastHaul ? (
          <div className={`last-hand-inner tier-${Math.min(lastHaul.tier, 6)}`}>
            <span className="last-hand-tag">LAST</span>
            <span className="last-hand-name">{lastHaul.haulLabel}</span>
            <div className="last-hand-cards">
              {lastHaul.items.map((item, idx) => {
                const isMatch = lastHaul.scoringIndices.includes(idx);
                if (item.isWild) {
                  return (
                    <span
                      key={`${item.id}-${idx}`}
                      className={`lh-chip is-wild ${isMatch ? 'is-match' : ''}`}
                    >
                      <LootIcon isWild className="lh-chip-svg" />
                    </span>
                  );
                }
                return (
                  <span
                    key={`${item.id}-${idx}`}
                    className={`lh-chip loot-cubby ${isMatch ? 'is-match' : 'is-dim'}`}
                  >
                    {showNumbers && item.tier}
                    <LootIcon tier={item.tier} className="lh-chip-svg" />
                  </span>
                );
              })}
            </div>
            <span className="last-hand-pts">{lastHaul.payoutText}</span>
          </div>
        ) : (
          <span className="last-hand-empty">Your last swiped haul will appear here</span>
        )}
      </div>
    </div>
  );
};
