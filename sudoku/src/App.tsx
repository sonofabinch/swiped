import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Eraser,
  Grid3X3,
  HelpCircle,
  Home,
  Landmark,
  Lightbulb,
  Pencil,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Undo2,
  Vault,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GadgetIcon } from '../../shared-art/GadgetIcon';
import { LootDefs } from '../../shared-art/LootDefs';
import { LootIcon } from '../../shared-art/LootIcon';
import { ALL_LOOT_TIERS, GadgetId, LOOT_META, LootTier } from '../../shared-art/types';
import {
  playConflictBuzz,
  playPlaceSound,
  playSelectTick,
  playUnitClearChime,
  playVictoryFanfare,
  unlockAudio,
} from './game/sound';
import {
  DifficultyRecord,
  loadRecords,
  loadSavedSession,
  loadSettings,
  recordSolve,
  SavedSession,
  saveSession,
  saveSettings,
  SudokuSettings,
} from './game/storage';
import {
  CellValue,
  countRemainingPerTier,
  DIFFICULTIES,
  Difficulty,
  findConflicts,
  generatePuzzle,
  getCompletedUnitCells,
  isPuzzleSolved,
  SudokuPuzzle,
} from './game/sudoku';

type Screen = 'menu' | 'playing';

interface HistoryEntry {
  board: CellValue[][];
  notes: number[][][];
}

function emptyNotesGrid(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

function cloneBoard(b: CellValue[][]): CellValue[][] {
  return b.map((r) => [...r]);
}

function cloneNotes(n: number[][][]): number[][][] {
  return n.map((r) => r.map((c) => [...c]));
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [settings, setSettings] = useState<SudokuSettings>(() => loadSettings());
  const [records, setRecords] = useState<Record<Difficulty, DifficultyRecord>>(() =>
    loadRecords()
  );
  const [savedSession, setSavedSession] = useState<SavedSession | null>(() =>
    loadSavedSession()
  );

  // Active puzzle state
  const [puzzle, setPuzzle] = useState<SudokuPuzzle | null>(null);
  const [board, setBoard] = useState<CellValue[][]>(() =>
    Array.from({ length: 9 }, () => Array(9).fill(0))
  );
  const [notes, setNotes] = useState<number[][][]>(() => emptyNotesGrid());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [activeTierHighlight, setActiveTierHighlight] = useState<LootTier | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [flashCells, setFlashCells] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [showGuide, setShowGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [victory, setVictory] = useState<{
    difficulty: Difficulty;
    elapsedSec: number;
    isNewBestTime: boolean;
    awardId: GadgetId;
  } | null>(null);

  const activeTheme =
    screen === 'menu' || !puzzle
      ? 'theme-museum'
      : DIFFICULTIES[puzzle.difficulty].themeClass;

  useEffect(() => {
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(activeTheme);
  }, [activeTheme]);

  const isPaused = screen !== 'playing' || showGuide || showSettings || victory !== null;

  // Live puzzle timer
  useEffect(() => {
    if (isPaused || !puzzle) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaused, puzzle]);

  // Auto-save active session so iPhone app restarts resume right where you left off
  useEffect(() => {
    if (screen !== 'playing' || !puzzle || victory) return;
    const session: SavedSession = { puzzle, board, notes, elapsedSec, hintsLeft };
    saveSession(session);
    setSavedSession(session);
  }, [screen, puzzle, board, notes, elapsedSec, hintsLeft, victory]);

  const showToastMsg = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 1900);
  }, []);

  const updateSettings = useCallback((next: SudokuSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const startNewPuzzle = useCallback((difficulty: Difficulty) => {
    unlockAudio();
    const nextPuzzle = generatePuzzle(difficulty);
    setPuzzle(nextPuzzle);
    setBoard(cloneBoard(nextPuzzle.givens));
    setNotes(emptyNotesGrid());
    setHistory([]);
    setSelectedCell(null);
    setActiveTierHighlight(null);
    setNotesMode(false);
    setElapsedSec(0);
    setHintsLeft(3);
    setFlashCells(new Set());
    setVictory(null);
    setScreen('playing');
  }, []);

  const resumeSaved = useCallback(() => {
    if (!savedSession) return;
    unlockAudio();
    setPuzzle(savedSession.puzzle);
    setBoard(cloneBoard(savedSession.board));
    setNotes(cloneNotes(savedSession.notes));
    setHistory([]);
    setSelectedCell(null);
    setActiveTierHighlight(null);
    setNotesMode(false);
    setElapsedSec(savedSession.elapsedSec);
    setHintsLeft(savedSession.hintsLeft);
    setFlashCells(new Set());
    setVictory(null);
    setScreen('playing');
  }, [savedSession]);

  const conflicts = useMemo(() => findConflicts(board), [board]);
  const remainingCounts = useMemo(() => countRemainingPerTier(board), [board]);

  // Which treasure tier is currently highlighted across the whole 9×9 grid
  const highlightedTier: LootTier | null = useMemo(() => {
    if (!settings.highlightMatches) return null;
    if (selectedCell) {
      const cellVal = board[selectedCell.row][selectedCell.col];
      if (cellVal !== 0) return cellVal;
    }
    return activeTierHighlight;
  }, [settings.highlightMatches, selectedCell, board, activeTierHighlight]);

  const triggerCellFlash = useCallback((cells: Set<string>) => {
    if (cells.size === 0) return;
    setFlashCells(cells);
    window.setTimeout(() => setFlashCells(new Set()), 620);
  }, []);

  const checkWinAndCelebrate = useCallback(
    (nextBoard: CellValue[][], row: number, col: number) => {
      if (!puzzle) return;

      if (isPuzzleSolved(nextBoard, puzzle.solution)) {
        playVictoryFanfare(settings.soundEnabled);
        saveSession(null);
        setSavedSession(null);
        const { updated, isNewBestTime } = recordSolve(puzzle.difficulty, elapsedSec);
        setRecords(updated);
        const awards = DIFFICULTIES[puzzle.difficulty].awardChoices;
        const awardId = awards[Math.floor(Math.random() * awards.length)];
        setVictory({
          difficulty: puzzle.difficulty,
          elapsedSec,
          isNewBestTime,
          awardId,
        });
        return;
      }

      const completed = getCompletedUnitCells(nextBoard, puzzle.solution, row, col);
      if (completed.size > 0) {
        playUnitClearChime(settings.soundEnabled);
        triggerCellFlash(completed);
      }
    },
    [puzzle, settings.soundEnabled, elapsedSec, triggerCellFlash]
  );

  const handleSelectCell = (row: number, col: number) => {
    unlockAudio();
    playSelectTick(settings.soundEnabled);
    setSelectedCell({ row, col });
    const val = board[row][col];
    setActiveTierHighlight(val !== 0 ? val : null);
  };

  const handleDockTap = (tier: LootTier) => {
    unlockAudio();
    if (!puzzle || isPaused) return;

    // If no cell is selected or selected cell is a locked given, highlight all instances of that treasure!
    if (!selectedCell || puzzle.givens[selectedCell.row][selectedCell.col] !== 0) {
      playSelectTick(settings.soundEnabled);
      setActiveTierHighlight((prev) => (prev === tier ? null : tier));
      return;
    }

    const { row, col } = selectedCell;

    if (notesMode) {
      // Only toggle notes on empty cells
      if (board[row][col] !== 0) return;
      setHistory((h) => [...h.slice(-30), { board: cloneBoard(board), notes: cloneNotes(notes) }]);
      const nextNotes = cloneNotes(notes);
      const cellNotes = nextNotes[row][col];
      const idx = cellNotes.indexOf(tier);
      if (idx >= 0) cellNotes.splice(idx, 1);
      else cellNotes.push(tier);
      cellNotes.sort((a, b) => a - b);
      setNotes(nextNotes);
      playSelectTick(settings.soundEnabled);
      return;
    }

    // Place (or toggle off if tapping same treasure already in cell)
    const prevVal = board[row][col];
    const nextVal: CellValue = prevVal === tier ? 0 : tier;
    setHistory((h) => [...h.slice(-30), { board: cloneBoard(board), notes: cloneNotes(notes) }]);

    const nextBoard = cloneBoard(board);
    nextBoard[row][col] = nextVal;

    const nextNotes = cloneNotes(notes);
    if (nextVal !== 0) {
      nextNotes[row][col] = [];
      // Auto-clear matching candidate note from same row, column, and 3×3 chamber
      const br = Math.floor(row / 3) * 3;
      const bc = Math.floor(col / 3) * 3;
      for (let i = 0; i < 9; i++) {
        nextNotes[row][i] = nextNotes[row][i].filter((v) => v !== nextVal);
        nextNotes[i][col] = nextNotes[i][col].filter((v) => v !== nextVal);
      }
      for (let rr = br; rr < br + 3; rr++) {
        for (let cc = bc; cc < bc + 3; cc++) {
          nextNotes[rr][cc] = nextNotes[rr][cc].filter((v) => v !== nextVal);
        }
      }
    }

    setBoard(nextBoard);
    setNotes(nextNotes);
    setActiveTierHighlight(nextVal !== 0 ? nextVal : null);

    if (nextVal === 0) {
      playSelectTick(settings.soundEnabled);
      return;
    }

    const nextConflicts = findConflicts(nextBoard);
    if (nextConflicts.has(`${row}-${col}`)) {
      playConflictBuzz(settings.soundEnabled);
    } else {
      playPlaceSound(nextVal, settings.soundEnabled);
      checkWinAndCelebrate(nextBoard, row, col);
    }
  };

  const handleErase = () => {
    unlockAudio();
    if (!puzzle || !selectedCell || isPaused) return;
    const { row, col } = selectedCell;
    if (puzzle.givens[row][col] !== 0) return;
    if (board[row][col] === 0 && notes[row][col].length === 0) return;

    setHistory((h) => [...h.slice(-30), { board: cloneBoard(board), notes: cloneNotes(notes) }]);
    const nextBoard = cloneBoard(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[row][col] = 0;
    nextNotes[row][col] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    setActiveTierHighlight(null);
    playSelectTick(settings.soundEnabled);
  };

  const handleUndo = () => {
    unlockAudio();
    if (history.length === 0 || isPaused) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(last.board);
    setNotes(last.notes);
    playSelectTick(settings.soundEnabled);
  };

  const handleHint = () => {
    unlockAudio();
    if (!puzzle || hintsLeft <= 0 || isPaused) return;

    // Prefer selected cell if it is empty or wrong; otherwise pick first empty/wrong cell
    let target: { row: number; col: number } | null = null;
    if (
      selectedCell &&
      puzzle.givens[selectedCell.row][selectedCell.col] === 0 &&
      board[selectedCell.row][selectedCell.col] !==
        puzzle.solution[selectedCell.row][selectedCell.col]
    ) {
      target = selectedCell;
    } else {
      for (let r = 0; r < 9 && !target; r++) {
        for (let c = 0; c < 9 && !target; c++) {
          if (puzzle.givens[r][c] === 0 && board[r][c] !== puzzle.solution[r][c]) {
            target = { row: r, col: c };
          }
        }
      }
    }

    if (!target) return;
    const { row, col } = target;
    const answer = puzzle.solution[row][col];

    setHistory((h) => [...h.slice(-30), { board: cloneBoard(board), notes: cloneNotes(notes) }]);
    const nextBoard = cloneBoard(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[row][col] = answer;
    nextNotes[row][col] = [];
    setBoard(nextBoard);
    setNotes(nextNotes);
    setSelectedCell({ row, col });
    setActiveTierHighlight(answer);
    setHintsLeft((h) => h - 1);
    playPlaceSound(answer, settings.soundEnabled);
    triggerCellFlash(new Set([`${row}-${col}`]));
    showToastMsg(`Scanner placed ${LOOT_META[answer].name}`);
    checkWinAndCelebrate(nextBoard, row, col);
  };

  const diffInfo = puzzle ? DIFFICULTIES[puzzle.difficulty] : DIFFICULTIES.museum;

  return (
    <div className="app-shell">
      <LootDefs />

      {screen === 'menu' ? (
        <main className="menu-screen">
          <div className="menu-top-actions">
            <button
              className="icon-btn"
              onClick={() => setShowGuide(true)}
              aria-label="How to play"
            >
              <HelpCircle size={19} />
            </button>
            <button
              className="icon-btn"
              onClick={() => setShowSettings(true)}
              aria-label="Settings"
            >
              <Settings size={19} />
            </button>
          </div>

          <div className="brand-hero">
            <div className="brand-crest" aria-hidden="true">
              <Grid3X3 size={28} />
            </div>
            <h1 className="brand-title">SWIPE SUDOKU</h1>
            <p className="brand-tagline">
              Classic 9×9 Sudoku rebuilt with <strong>9 sculpted 3D heist treasures</strong>. Fill
              every row, column, and 3×3 vault chamber with one of each treasure!
            </p>
          </div>

          {savedSession && (
            <button className="resume-card" onClick={resumeSaved}>
              <Play size={18} />
              <div className="resume-text">
                <strong>Resume {DIFFICULTIES[savedSession.puzzle.difficulty].name}</strong>
                <span>
                  {DIFFICULTIES[savedSession.puzzle.difficulty].levelLabel} •{' '}
                  {formatTime(savedSession.elapsedSec)}
                </span>
              </div>
              <ArrowRight size={17} />
            </button>
          )}

          <div className="mode-cards">
            {(['mansion', 'museum', 'vault'] as Difficulty[]).map((diff) => {
              const cfg = DIFFICULTIES[diff];
              const rec = records[diff];
              const Icon =
                diff === 'mansion' ? Building2 : diff === 'museum' ? Landmark : Vault;
              return (
                <button
                  key={diff}
                  className={`mode-card is-${diff}`}
                  onClick={() => startNewPuzzle(diff)}
                >
                  <div className="mode-card-head">
                    <span className="mode-icon">
                      <Icon size={20} />
                    </span>
                    <div>
                      <div className="mode-name">{cfg.name}</div>
                      <div className="mode-sub">
                        {cfg.levelLabel} • {cfg.subtitle}
                      </div>
                    </div>
                    {rec.bestTimeSec !== null && (
                      <span className="mode-best">
                        <Trophy size={12} /> {formatTime(rec.bestTimeSec)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="menu-footer-links">
            <a className="sister-link" href="../heist/">
              <Sparkles size={14} /> Play <strong>SWIPE Heist (5×5)</strong>
            </a>
          </div>
        </main>
      ) : (
        <main className="sudoku-screen">
          {/* Compact MN8 FUI Header */}
          <header className="sudoku-hud">
            <button className="icon-btn" onClick={() => setScreen('menu')} aria-label="Menu">
              <Home size={18} />
            </button>

            <div className="score-cluster">
              <span className="location-pill">
                {diffInfo.name.toUpperCase()} • {diffInfo.levelLabel}
              </span>
              <span className="timer-value">{formatTime(elapsedSec)}</span>
            </div>

            <div className="hud-actions">
              <button
                className="icon-btn"
                onClick={handleHint}
                disabled={hintsLeft <= 0}
                aria-label={`Scanner hint (${hintsLeft} left)`}
              >
                <Lightbulb size={18} />
                <span className="icon-badge">{hintsLeft}</span>
              </button>
              <button className="icon-btn" onClick={() => setShowGuide(true)} aria-label="Guide">
                <HelpCircle size={18} />
              </button>
              <button
                className="icon-btn"
                onClick={() =>
                  updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                aria-label="Toggle sound"
              >
                {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button
                className="icon-btn"
                onClick={() => setShowSettings(true)}
                aria-label="Settings"
              >
                <Settings size={18} />
              </button>
            </div>
          </header>

          {/* 9×9 3D Treasure Vault Grid */}
          <div className="sudoku-stage">
            <div className="sudoku-frame">
              <svg className="fui-orbital-bg" viewBox="0 0 400 400" aria-hidden="true">
                <circle
                  cx="200"
                  cy="200"
                  r="188"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="18 10 4 10"
                  opacity="0.2"
                />
                <circle
                  cx="200"
                  cy="200"
                  r="156"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.8"
                  strokeDasharray="3 9"
                  opacity="0.24"
                />
              </svg>

              <div className="sudoku-grid" role="grid" aria-label="9 by 9 Treasure Sudoku">
                {board.map((rowVals, r) =>
                  rowVals.map((val, c) => {
                    const key = `${r}-${c}`;
                    const isGiven = Boolean(puzzle && puzzle.givens[r][c] !== 0);
                    const isSelected =
                      selectedCell !== null &&
                      selectedCell.row === r &&
                      selectedCell.col === c;
                    const isPeer =
                      selectedCell !== null &&
                      !isSelected &&
                      (selectedCell.row === r ||
                        selectedCell.col === c ||
                        (Math.floor(selectedCell.row / 3) === Math.floor(r / 3) &&
                          Math.floor(selectedCell.col / 3) === Math.floor(c / 3)));
                    const isMatch =
                      highlightedTier !== null && val !== 0 && val === highlightedTier;
                    const isConflict = conflicts.has(key);
                    const isFlashing = flashCells.has(key);
                    const cellNotes = notes[r][c];

                    // Subtle asynchronous optical-illusion phase per cell
                    const cellIndex = r * 9 + c;
                    const driftStyle = {
                      '--drift-dur': `${(9.6 + ((cellIndex * 13) % 9) * 0.45).toFixed(2)}s`,
                      '--drift-delay': `${(-((cellIndex * 1.43) % 12)).toFixed(2)}s`,
                    } as React.CSSProperties;

                    return (
                      <button
                        key={key}
                        type="button"
                        className={[
                          's-cell',
                          isGiven ? 'is-given' : 'is-editable',
                          isSelected ? 'is-selected' : '',
                          isPeer ? 'is-peer' : '',
                          isMatch ? 'is-match' : '',
                          isConflict ? 'is-conflict' : '',
                          isFlashing ? 'is-flash' : '',
                          c === 2 || c === 5 ? 'box-right' : '',
                          r === 2 || r === 5 ? 'box-bottom' : '',
                          cellIndex % 2 === 0 ? 'is-drift-rev' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={driftStyle}
                        onClick={() => handleSelectCell(r, c)}
                        aria-label={`Row ${r + 1} Column ${c + 1} ${
                          val !== 0 ? LOOT_META[val].name : 'Empty'
                        }`}
                      >
                        {val !== 0 ? (
                          <div className="s-cell-3d">
                            <div className="s-cell-obj">
                              <LootIcon tier={val} className="s-cell-svg" />
                            </div>
                            {settings.showNumbers && (
                              <span className="s-cell-num">{val}</span>
                            )}
                          </div>
                        ) : cellNotes.length > 0 ? (
                          <div
                            className={`s-notes-grid${
                              highlightedTier !== null && cellNotes.includes(highlightedTier)
                                ? ' has-match'
                                : ''
                            }`}
                          >
                            {ALL_LOOT_TIERS.map((t) => {
                              const isNoteMatch = highlightedTier === t;
                              return (
                                <span key={t} className="s-note-slot">
                                  {cellNotes.includes(t) ? (
                                    settings.showNumbers ? (
                                      <span
                                        className={`s-note-num${
                                          isNoteMatch ? ' is-note-match' : ''
                                        }`}
                                      >
                                        {t}
                                      </span>
                                    ) : (
                                      <LootIcon
                                        tier={t}
                                        className={`s-note-svg${
                                          isNoteMatch ? ' is-note-match' : ''
                                        }`}
                                      />
                                    )
                                  ) : null}
                                </span>
                              );
                            })}
                          </div>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Quick Controls Bar */}
          <div className="controls-bar">
            <button
              className="ctrl-btn"
              onClick={handleUndo}
              disabled={history.length === 0}
            >
              <Undo2 size={16} />
              <span>Undo</span>
            </button>
            <button
              className="ctrl-btn"
              onClick={handleErase}
              disabled={
                !selectedCell ||
                Boolean(puzzle && puzzle.givens[selectedCell.row][selectedCell.col] !== 0)
              }
            >
              <Eraser size={16} />
              <span>Erase</span>
            </button>
            <button
              className={`ctrl-btn ${notesMode ? 'is-active' : ''}`}
              onClick={() => {
                unlockAudio();
                playSelectTick(settings.soundEnabled);
                setNotesMode((m) => !m);
              }}
            >
              <Pencil size={16} />
              <span>Notes {notesMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Chunky 2-Row 3D Treasure Picker Dock (5 + 4) */}
          <div className="treasure-dock" aria-label="Treasure picker">
            {ALL_LOOT_TIERS.map((tier) => {
              const rem = remainingCounts[tier];
              const isDone = rem === 0;
              const isActive = highlightedTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  className={[
                    'dock-btn',
                    isDone ? 'is-done' : '',
                    isActive ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleDockTap(tier)}
                  aria-label={`Place ${LOOT_META[tier].name} (${rem} remaining)`}
                >
                  {settings.showNumbers && <span className="dock-num">{tier}</span>}
                  <LootIcon tier={tier} className="dock-svg" />
                  <span className="dock-count">
                    {isDone ? <Check size={10} /> : rem}
                  </span>
                </button>
              );
            })}
          </div>

          {toast && <div className="table-toast">{toast}</div>}
        </main>
      )}

      {/* How To Play / Treasure Legend Modal */}
      {showGuide && (
        <div className="modal-backdrop" onClick={() => setShowGuide(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Swipe Sudoku Guide</h2>
              <button className="icon-btn" onClick={() => setShowGuide(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <p className="modal-sub">
              Every <strong>row</strong>, every <strong>column</strong>, and every{' '}
              <strong>3×3 vault chamber</strong> must hold all <strong>9 distinct 3D treasures</strong>{' '}
              with no repeats!
            </p>
            <p className="modal-sub">
              Tap an empty box, then tap a treasure below to place it. Tap any placed treasure to
              highlight all matching treasures across the entire vault.
            </p>
            <div className="legend-grid">
              {ALL_LOOT_TIERS.map((t) => (
                <div key={t} className="legend-item">
                  <LootIcon tier={t} className="legend-svg" />
                  <span className="legend-name">{LOOT_META[t].shortName}</span>
                  <span className="legend-num">#{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Vault Settings</h2>
              <button
                className="icon-btn"
                onClick={() => setShowSettings(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="settings-list">
              <label className="setting-item">
                <div>
                  <div className="setting-title">Show Vault Numbers (1–9)</div>
                  <div className="setting-desc">
                    Off = pure 3D treasures • On = tiny 1–9 helper numbers
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showNumbers}
                  onChange={() =>
                    updateSettings({ ...settings, showNumbers: !settings.showNumbers })
                  }
                />
              </label>

              <label className="setting-item">
                <div>
                  <div className="setting-title">Highlight Matching Treasures</div>
                  <div className="setting-desc">
                    Glow all identical treasures across the grid when selected
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highlightMatches}
                  onChange={() =>
                    updateSettings({
                      ...settings,
                      highlightMatches: !settings.highlightMatches,
                    })
                  }
                />
              </label>

              <label className="setting-item">
                <div>
                  <div className="setting-title">Sound Effects</div>
                  <div className="setting-desc">Glass harmonic tones &amp; vault fanfare</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={() =>
                    updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                  }
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Victory 3D Trophy Award Modal */}
      {victory && (
        <div className="modal-backdrop">
          <div className="modal-card award-modal">
            <div className="gameover-badge">
              <Trophy size={15} />{' '}
              {victory.isNewBestTime ? 'NEW VAULT SPEED RECORD!' : 'VAULT CRACKED!'}
            </div>

            <div className="award-stage">
              <div className="award-rays" aria-hidden="true" />
              <div className="award-ring" aria-hidden="true" />
              <div className="award-shadow" aria-hidden="true" />
              <div className="award-3d-wrap">
                <GadgetIcon id={victory.awardId} className="award-icon-svg" />
              </div>
            </div>

            <div className="award-kicker">// 9×9 TREASURE VAULT SOLVED //</div>
            <h2 className="award-title">{formatTime(victory.elapsedSec)}</h2>
            <p className="award-desc">
              {DIFFICULTIES[victory.difficulty].name} ({DIFFICULTIES[victory.difficulty].levelLabel})
              cleared cleanly!
            </p>

            <div className="gameover-actions">
              <button
                className="btn-primary"
                onClick={() => startNewPuzzle(victory.difficulty)}
              >
                <RotateCcw size={17} /> Next Vault
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setVictory(null);
                  setScreen('menu');
                }}
              >
                Change Difficulty
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
