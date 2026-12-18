import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  calculateSwipeReward,
  evaluateHand,
  findHotLines,
  formatRank,
  formatSuitSymbol,
  getLineCards,
  getLineSelection,
} from '../game/poker';
import {
  playCardPickSound,
  playCardSwapSound,
  playCatchSnapSound,
  playLineLockTick,
  unlockAudio,
} from '../game/sound';
import {
  ActivePerks,
  BossRule,
  Card,
  EvaluatedHand,
  GameMode,
  GridCoord,
  LineSelection,
} from '../game/types';
import { CelebrationOverlay, HandCelebration } from './CelebrationOverlay';
import { CardAnimPlan, PlayingCard } from './PlayingCard';

export interface LastHandRecord {
  handLabel: string;
  pointsText: string;
  tier: number;
  cards: Card[];
  scoringIndices: number[];
}

interface BoardProps {
  grid: Card[][];
  mode: GameMode;
  streak: number;
  anteCost: number;
  swapsLeft: number;
  perks: ActivePerks;
  bossRule: BossRule | null;
  fourColorDeck: boolean;
  diagonalsEnabled: boolean;
  lineGlintEnabled: boolean;
  soundEnabled: boolean;
  disabled: boolean;
  hintLine: LineSelection | null;
  celebration: HandCelebration | null;
  lastHand: LastHandRecord | null;
  onDismissCelebration: () => void;
  onCommitSwipe: (line: LineSelection, hand: EvaluatedHand, cards: Card[]) => void;
  onSwapCards: (a: GridCoord, b: GridCoord) => void;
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
  swipeForward: boolean; // true = left->right or top->bottom along line.cells; false = reverse
}

interface ActiveSwipeSequence {
  line: LineSelection;
  hand: EvaluatedHand;
  isDiag: boolean;
  stage: 'gathering' | 'exiting';
  plans: Map<string, CardAnimPlan>;
}

const PREVIEW_THRESHOLD_PX = 16;
const COMMIT_THRESHOLD_PX = 28;
const MS_PER_CELL = 105; // Constant glide speed so lead card catches each match right on time
const WIN_EXIT_MS = 210;

function lineKey(line: LineSelection | null): string {
  return line ? `${line.type}-${line.index}` : '';
}

export const Board: React.FC<BoardProps> = ({
  grid,
  mode,
  streak,
  anteCost,
  swapsLeft,
  perks,
  bossRule,
  fourColorDeck,
  diagonalsEnabled,
  lineGlintEnabled,
  soundEnabled,
  disabled,
  hintLine,
  celebration,
  lastHand,
  onDismissCelebration,
  onCommitSwipe,
  onSwapCards,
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
    if (!lineGlintEnabled) return { hotRows: new Set<number>(), hotCols: new Set<number>() };
    return findHotLines(grid);
  }, [grid, lineGlintEnabled]);

  const previewEval = useMemo(() => {
    const lineToPreview = activeLine ?? swipeSeq?.line ?? null;
    if (!lineToPreview) return null;
    const hand = swipeSeq ? swipeSeq.hand : evaluateHand(getLineCards(grid, lineToPreview));
    const isDiag =
      lineToPreview.type === 'diag_main' || lineToPreview.type === 'diag_anti';
    const reward = calculateSwipeReward(hand, streak, isDiag, perks, bossRule);
    return { hand, reward, isDiag, locked: Boolean(swipeSeq) };
  }, [activeLine, swipeSeq, grid, streak, perks, bossRule]);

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
            return {
              line: getLineSelection('diag_main', 0),
              swipeForward: dx >= 0,
            };
          }
          if (startRow + startCol === 4 && dx * dy < 0) {
            return {
              line: getLineSelection('diag_anti', 0),
              // diag_anti runs top-right (0,4) -> bottom-left (4,0), so forward = dy >= 0
              swipeForward: dy >= 0,
            };
          }
        }
      }

      if (absX >= absY) {
        return {
          line: getLineSelection('row', startRow),
          swipeForward: dx >= 0,
        };
      }

      return {
        line: getLineSelection('col', startCol),
        swipeForward: dy >= 0,
      };
    },
    [diagonalsEnabled]
  );

  /**
   * Builds the independent per-card "Catch & Stack" animation choreography!
   * Scoring cards glide in swipe order, picking each other up at the exact instant
   * they pass over the next matching card, fanning into a gleaming winning stack while
   * leftover non-scoring cards quietly slip off in the same direction.
   */
  const startCatchAndStackSequence = useCallback(
    (line: LineSelection, swipeForward: boolean) => {
      clearScheduledTimers();

      const cards = getLineCards(grid, line);
      const hand = evaluateHand(cards);
      const isDiag = line.type === 'diag_main' || line.type === 'diag_anti';

      // Measure real cell pitch from the live DOM grid for pixel-perfect catches
      const gridEl = gridRef.current;
      const rect = gridEl?.getBoundingClientRect();
      const innerW = rect ? rect.width - 14 : 340;
      const innerH = rect ? rect.height - 14 : 438;
      const cellStepX = (innerW + 6) / 5;
      const cellStepY = (innerH + 6) / 5;

      // Unit direction vector along the swipe
      let unitX = 0;
      let unitY = 0;
      if (line.type === 'row') {
        unitX = swipeForward ? 1 : -1;
      } else if (line.type === 'col') {
        unitY = swipeForward ? 1 : -1;
      } else if (line.type === 'diag_main') {
        unitX = swipeForward ? 1 : -1;
        unitY = swipeForward ? 1 : -1;
      } else {
        unitX = swipeForward ? -1 : 1;
        unitY = swipeForward ? 1 : -1;
      }

      // Position along swipe axis: 0 (start of swipe) .. 4 (end of swipe)
      const swipePosOf = (idx: number) => (swipeForward ? idx : 4 - idx);

      // High Card (tier 0) has no real match — quietly cascade all 5 off cleanly
      if (hand.tier === 0) {
        const plans = new Map<string, CardAnimPlan>();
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

        setSwipeSeq({ line, hand, isDiag, stage: 'gathering', plans });
        scheduleTimer(() => {
          setSwipeSeq(null);
          onCommitSwipe(line, hand, cards);
        }, 360);
        return;
      }

      // Scoring hand (Pair or better): Catch & Stack!
      const scoringSet = new Set(hand.scoringIndices);
      const orderedScoring = [...hand.scoringIndices].sort(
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

      // Fan offsets so every card in the winning stack is visibly fanned out and readable!
      const isHorizontal = line.type === 'row';
      const stackCount = orderedScoring.length;
      const fanSpacing = stackCount >= 4 ? 7 : 10;

      const phase1Plans = new Map<string, CardAnimPlan>();
      const phase2Plans = new Map<string, CardAnimPlan>();

      // Schedule ascending crisp catch snaps as each matching card joins the stack
      orderedScoring.forEach((idx, orderIdx) => {
        const cell = line.cells[idx];
        const coordKey = `${cell.row}-${cell.col}`;
        const pos = swipePosOf(idx);
        const cellsToTarget = targetPos - pos;
        const gatherX = Math.round(unitX * cellsToTarget * cellStepX);
        const gatherY = Math.round(unitY * cellsToTarget * cellStepY);

        // Fan the stacked winning cards slightly perpendicular to the swipe so all ranks peek out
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

        // Play crisp snap sound when card gets caught (orderIdx >= 1)
        if (orderIdx >= 1) {
          scheduleTimer(() => {
            playCatchSnapSound(orderIdx - 1, soundEnabled);
          }, (pos - leadPos) * MS_PER_CELL);
        } else {
          playCatchSnapSound(0, soundEnabled);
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

      // Non-scoring cards wait until the winning stack is forming, then quietly slide off in swipe order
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

      // Phase 1: Catch & Stack + Display the Winning Cards while junk slips quietly away
      setSwipeSeq({ line, hand, isDiag, stage: 'gathering', plans: phase1Plans });

      // Hold the displayed winning stack longer for bigger hands so you really savor it!
      const displayHoldMs = hand.tier >= 6 ? 560 : hand.tier >= 3 ? 460 : 340;
      const phase2StartMs = gatherTotalMs + displayHoldMs;

      // Phase 2: Sweep the proud collected winning stack off the table
      scheduleTimer(() => {
        setSwipeSeq((prev) =>
          prev ? { ...prev, stage: 'exiting', plans: phase2Plans } : null
        );
      }, phase2StartMs);

      // Finish: Deal 5 fresh cards & trigger full score + Celebration Overlay!
      scheduleTimer(() => {
        setSwipeSeq(null);
        onCommitSwipe(line, hand, cards);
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
        playCardPickSound(soundEnabled);
        setSwapSource(coord);
        return;
      }

      if (swapSource.row === coord.row && swapSource.col === coord.col) {
        setSwapSource(null);
        return;
      }

      const from = swapSource;
      setSwapSource(null);
      playCardSwapSound(soundEnabled);
      onSwapCards(from, coord);

      const keys = new Set([`${from.row}-${from.col}`, `${coord.row}-${coord.col}`]);
      setJustSwappedKeys(keys);
      window.setTimeout(() => setJustSwappedKeys(new Set()), 280);
    },
    [swapsLeft, swapSource, soundEnabled, onSwapCards, onNoSwapsLeft]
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
      if (line) {
        playLineLockTick(soundEnabled);
      }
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
    return new Set(previewEval?.hand.scoringIndices ?? []);
  }, [previewEval]);

  const hintCellSet = useMemo(() => {
    const set = new Set<string>();
    hintLine?.cells.forEach((c) => set.add(`${c.row}-${c.col}`));
    return set;
  }, [hintLine]);

  const previewNetText = useMemo(() => {
    if (!previewEval) return '';
    const { reward } = previewEval;
    if (reward.taxedByBoss) {
      return '0 pts (Taxed!)';
    }
    if (mode === 'ante') {
      const net = reward.points - anteCost;
      const sign = net >= 0 ? '+' : '';
      return `${sign}${net} gold (${reward.points} − ${anteCost})`;
    }
    return reward.points > 0 ? `+${reward.points} pts` : 'Refresh 5 cards';
  }, [previewEval, mode, anteCost]);

  const isMegaShaking = Boolean(celebration && celebration.tier >= 6);

  return (
    <div className="board-stage">
      {/* Live Hand Preview / Tap-to-Swap Prompt */}
      <div className="preview-bar" aria-live="polite">
        {previewEval ? (
          <div
            className={[
              'preview-pill',
              `tier-${Math.min(previewEval.hand.tier, 6)}`,
              readyToCommit || previewEval.locked ? 'is-ready' : '',
            ].join(' ')}
          >
            <span className="preview-hand-name">
              {previewEval.hand.label}
              {previewEval.isDiag ? ' ✦ DIAG' : ''}
            </span>
            <span className="preview-points">{previewNetText}</span>
            {previewEval.reward.multiplier > 1 && (
              <span className="preview-mult">{previewEval.reward.multiplier}×</span>
            )}
          </div>
        ) : swapSource ? (
          <div className="preview-pill is-swap-prompt">
            <ArrowLeftRight size={14} />
            <span>Tap a 2nd card to swap</span>
          </div>
        ) : (
          <div className="preview-hint-idle">
            {bossRule?.id === 'iron_table' ? (
              <>
                <strong>Iron Table Boss:</strong> Swaps locked — swipe a row or column!
              </>
            ) : swapsLeft > 0 ? (
              <>
                <strong>Tap 2 cards</strong> to swap ({swapsLeft} ready) • or{' '}
                <strong>swipe</strong> a row/col
              </>
            ) : (
              <>
                Swipe any <strong>row</strong> or <strong>column</strong> to score &amp; recharge
                swap
              </>
            )}
          </div>
        )}
      </div>

      {/* Board Frame with Subtle Hot-Line Glint Pips */}
      <div className={`board-frame ${isMegaShaking ? 'is-mega-shake' : ''}`}>
        <div className="glint-cols" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((c) => (
            <span key={c} className={`glint-pip ${hotLines.hotCols.has(c) ? 'is-hot' : ''}`} />
          ))}
        </div>

        <div className="board-mid-row">
          <div className="glint-rows" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((r) => (
              <span key={r} className={`glint-pip ${hotLines.hotRows.has(r) ? 'is-hot' : ''}`} />
            ))}
          </div>

          {/* 5×5 Card Grid */}
          <div
            ref={gridRef}
            className={`card-grid ${disabled ? 'is-disabled' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
          >
            {grid.map((rowCards, rowIdx) =>
              rowCards.map((card, colIdx) => {
                const coordKey = `${rowIdx}-${colIdx}`;
                const lineIdx = selectedCellMap.get(coordKey);
                const isSelected = lineIdx !== undefined;
                const isScoringCard = isSelected && scoringIndexSet.has(lineIdx);
                const animPlan = swipeSeq?.plans.get(coordKey) ?? null;
                const isHinted = hintCellSet.has(coordKey);
                const isSwapPicked =
                  swapSource !== null &&
                  swapSource.row === rowIdx &&
                  swapSource.col === colIdx;
                const isJustSwapped = justSwappedKeys.has(coordKey);

                return (
                  <div key={coordKey} className="grid-slot">
                    <PlayingCard
                      card={card}
                      fourColorDeck={fourColorDeck}
                      isSelected={isSelected}
                      isScoringCard={isScoringCard}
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
              fourColorDeck={fourColorDeck}
              onDismiss={onDismissCelebration}
            />
          </div>
        </div>
      </div>

      {/* Persistent Last-Hand Recap Strip */}
      <div className="last-hand-bar" aria-live="polite">
        {lastHand ? (
          <div className={`last-hand-inner tier-${Math.min(lastHand.tier, 6)}`}>
            <span className="last-hand-tag">LAST</span>
            <span className="last-hand-name">{lastHand.handLabel}</span>
            <div className="last-hand-cards">
              {lastHand.cards.map((card, idx) => {
                const isMatch = lastHand.scoringIndices.includes(idx);
                if (card.isWild) {
                  return (
                    <span
                      key={`${card.id}-${idx}`}
                      className={`lh-chip is-wild ${isMatch ? 'is-match' : ''}`}
                    >
                      ♛
                    </span>
                  );
                }
                const suitClass = fourColorDeck
                  ? `suit-4c-${card.suit.toLowerCase()}`
                  : card.suit === 'H' || card.suit === 'D'
                    ? 'suit-red'
                    : 'suit-black';
                return (
                  <span
                    key={`${card.id}-${idx}`}
                    className={`lh-chip ${suitClass} ${isMatch ? 'is-match' : 'is-dim'}`}
                  >
                    {formatRank(card.rank)}
                    {formatSuitSymbol(card.suit)}
                  </span>
                );
              })}
            </div>
            <span className="last-hand-pts">{lastHand.pointsText}</span>
          </div>
        ) : (
          <span className="last-hand-empty">Your last swiped hand will appear here</span>
        )}
      </div>
    </div>
  );
};
