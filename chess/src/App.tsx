import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, PieceSymbol, Square } from 'chess.js';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Flag,
  Globe,
  HelpCircle,
  History,
  Home,
  KeyRound,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChessPieceIcon, ChessSide } from '../../shared-art/ChessPieceIcon';
import { GadgetIcon } from '../../shared-art/GadgetIcon';
import { LootDefs } from '../../shared-art/LootDefs';
import { GadgetId } from '../../shared-art/types';
import {
  BOT_LEVELS,
  BotDifficulty,
  computeMaterialAndCaptures,
  pickBotMove,
} from './game/bot';
import {
  buildInviteLink,
  createOnlineMatch,
  generateSeatCodePair,
  isSupabaseConfigured,
  joinOnlineMatchByCode,
  OnlineMatchState,
  OnlineMatchStatus,
  readCodeFromUrl,
  rematchOnlineMatch,
  resignOnlineMatch,
  submitOnlineMove,
  subscribeToOnlineMatch,
} from './game/multiplayer';
import {
  playCaptureSound,
  playCheckSound,
  playMoveSound,
  playSelectSound,
  playVictorySound,
  unlockAudio,
} from './game/sound';
import {
  ChessRecords,
  ChessSettings,
  loadRecords,
  loadSavedLocalGame,
  loadSavedOnlineSeats,
  loadSettings,
  rememberOnlineSeat,
  removeOnlineSeat,
  SavedLocalGame,
  SavedOnlineSeat,
  saveLocalGame,
  saveRecords,
  saveSettings,
} from './game/storage';

type Screen = 'menu' | 'playing';
type GameMode = 'bot' | 'local' | 'online';
type BotStage = 'piece' | 'options' | 'target';

interface BotPreview {
  from: Square;
  to: Square;
  san: string;
  stage: BotStage;
}

interface HistoryPly {
  ply: number;
  moveNumber: number;
  side: ChessSide;
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  fen: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

const AWARD_IDS: GadgetId[] = [
  'velvet_gloves',
  'spare_key',
  'safe_cracker',
  'lockpick_kit',
  'glass_cutter',
  'signal_jammer',
];

const AWARD_TITLES: Record<GadgetId, string> = {
  velvet_gloves: 'Velvet Strategist Gloves',
  spare_key: 'Sovereign Vault Key',
  safe_cracker: 'Precision Dial Trophy',
  lockpick_kit: 'Master Tactician Kit',
  glass_cutter: 'Diamond Edge Cutter',
  signal_jammer: 'Vault Signal Disruptor',
};

function randomAward(): GadgetId {
  return AWARD_IDS[Math.floor(Math.random() * AWARD_IDS.length)];
}

function sideLabel(side: ChessSide): string {
  return side === 'w' ? 'Ice-Silver' : 'Crimson-Obsidian';
}

function determineOutcome(chess: Chess): {
  status: OnlineMatchStatus;
  winner: ChessSide | 'draw' | null;
  headline: string;
} {
  if (chess.isCheckmate()) {
    const winner: ChessSide = chess.turn() === 'w' ? 'b' : 'w';
    return {
      status: 'checkmate',
      winner,
      headline: `Checkmate — ${sideLabel(winner)} Wins!`,
    };
  }
  if (chess.isStalemate()) {
    return { status: 'draw', winner: 'draw', headline: 'Stalemate — Draw' };
  }
  if (chess.isThreefoldRepetition()) {
    return { status: 'draw', winner: 'draw', headline: 'Draw by Repetition' };
  }
  if (chess.isInsufficientMaterial()) {
    return { status: 'draw', winner: 'draw', headline: 'Draw — Insufficient Material' };
  }
  if (chess.isDraw()) {
    return { status: 'draw', winner: 'draw', headline: 'Draw' };
  }
  return { status: 'active', winner: null, headline: '' };
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('bot');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('museum');
  const [playerSide, setPlayerSide] = useState<ChessSide>('w');
  const [boardFlipped, setBoardFlipped] = useState(false);

  const [settings, setSettings] = useState<ChessSettings>(() => loadSettings());
  const [records, setRecords] = useState<ChessRecords>(() => loadRecords());
  const [savedLocal, setSavedLocal] = useState<SavedLocalGame | null>(() => loadSavedLocalGame());
  const [savedSeats, setSavedSeats] = useState<SavedOnlineSeat[]>(() => loadSavedOnlineSeats());

  // Core chess state
  const [fen, setFen] = useState<string>(() => new Chess().fen());
  const [pgn, setPgn] = useState<string>('');
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(
    null
  );
  const [botThinking, setBotThinking] = useState(false);
  const [botPreview, setBotPreview] = useState<BotPreview | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [reviewPly, setReviewPly] = useState<number | null>(null);

  // Online Jackbox Two-Code state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineConnected, setOnlineConnected] = useState(false);
  const [onlineMatch, setOnlineMatch] = useState<OnlineMatchState | null>(null);
  const [mySeatCode, setMySeatCode] = useState<string | null>(null);
  const [friendSeatCode, setFriendSeatCode] = useState<string | null>(null);
  const [showCodesModal, setShowCodesModal] = useState(false);
  const [showPreviewSetupModal, setShowPreviewSetupModal] = useState(false);
  const [previewPair] = useState(() => generateSeatCodePair());

  // Modals & notifications
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [victory, setVictory] = useState<{
    headline: string;
    subline: string;
    winner: ChessSide | 'draw';
    awardId: GadgetId;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const supabaseReady = isSupabaseConfigured();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Reconstruct live chess engine from FEN/PGN
  const chess = useMemo(() => {
    const c = new Chess();
    if (pgn) {
      try {
        c.loadPgn(pgn);
        if (c.fen() === fen) return c;
      } catch {
        // fallback to FEN
      }
    }
    try {
      c.load(fen);
    } catch {
      c.reset();
    }
    return c;
  }, [fen, pgn]);

  const activeTheme = useMemo(() => {
    if (screen === 'menu') return 'theme-museum';
    if (mode === 'bot') return BOT_LEVELS[botDifficulty].themeClass;
    if (mode === 'online') return onlineMatch?.theme || 'theme-museum';
    return 'theme-mansion';
  }, [screen, mode, botDifficulty, onlineMatch]);

  useEffect(() => {
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(activeTheme);
  }, [activeTheme]);

  // Persist settings
  const updateSetting = useCallback(
    <K extends keyof ChessSettings>(key: K, val: ChessSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: val };
        saveSettings(next);
        return next;
      });
    },
    []
  );

  // Build non-destructive move history frames from PGN (works in Solo, Local & Online)
  const historyFrames = useMemo<HistoryPly[]>(() => {
    if (!pgn) return [];
    const parsed = new Chess();
    try {
      parsed.loadPgn(pgn);
    } catch {
      return [];
    }
    const verboseMoves = parsed.history({ verbose: true });
    const replay = new Chess();
    const frames: HistoryPly[] = [];
    verboseMoves.forEach((m, idx) => {
      replay.move(m);
      frames.push({
        ply: idx + 1,
        moveNumber: Math.floor(idx / 2) + 1,
        side: m.color,
        san: m.san,
        from: m.from as Square,
        to: m.to as Square,
        piece: m.piece,
        fen: replay.fen(),
      });
    });
    return frames;
  }, [pgn]);

  const historyPairs = useMemo(() => {
    const rows: { moveNumber: number; white?: HistoryPly; black?: HistoryPly }[] = [];
    for (let i = 0; i < historyFrames.length; i += 2) {
      rows.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: historyFrames[i],
        black: historyFrames[i + 1],
      });
    }
    return rows;
  }, [historyFrames]);

  const isReviewing = reviewPly !== null;

  // Board displayed on screen (either live game OR non-destructive historical snapshot)
  const displayFen = useMemo(() => {
    if (reviewPly === null) return fen;
    if (reviewPly <= 0) return new Chess().fen();
    const frame = historyFrames[Math.min(reviewPly, historyFrames.length) - 1];
    return frame ? frame.fen : fen;
  }, [reviewPly, historyFrames, fen]);

  const displayChess = useMemo(() => {
    if (reviewPly === null) return chess;
    const c = new Chess();
    try {
      c.load(displayFen);
    } catch {
      c.reset();
    }
    return c;
  }, [reviewPly, chess, displayFen]);

  const displayLastMove = useMemo(() => {
    if (reviewPly === null) return lastMove;
    if (reviewPly <= 0) return null;
    const frame = historyFrames[Math.min(reviewPly, historyFrames.length) - 1];
    return frame ? { from: frame.from, to: frame.to } : null;
  }, [reviewPly, historyFrames, lastMove]);

  // Legal moves for currently selected square (or for Vault Bot's telegraphed piece in Stage 2/3)
  const legalTargets = useMemo(() => {
    const map = new Map<Square, { isCapture: boolean; isPromotion: boolean }>();
    if (isReviewing) return map;

    const originSquare: Square | null =
      botPreview && (botPreview.stage === 'options' || botPreview.stage === 'target')
        ? botPreview.from
        : selectedSquare;

    if (!originSquare) return map;
    const moves = chess.moves({ square: originSquare, verbose: true });
    for (const m of moves) {
      map.set(m.to as Square, {
        isCapture: Boolean(m.captured),
        isPromotion: Boolean(m.promotion),
      });
    }
    return map;
  }, [chess, selectedSquare, botPreview, isReviewing]);

  // Find king square if in check
  const checkedKingSquare = useMemo<Square | null>(() => {
    if (!displayChess.inCheck()) return null;
    const turn = displayChess.turn();
    const board = displayChess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = board[r][c];
        if (sq && sq.type === 'k' && sq.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [displayChess]);

  const captures = useMemo(() => computeMaterialAndCaptures(displayFen), [displayFen]);

  const matchStatus: OnlineMatchStatus = useMemo(() => {
    if (mode === 'online' && onlineMatch) return onlineMatch.status;
    return determineOutcome(chess).status;
  }, [mode, onlineMatch, chess]);

  const isGameOver = matchStatus !== 'active';

  // Auto-join if URL contains ?code=XXXX-W###
  useEffect(() => {
    const urlCode = readCodeFromUrl();
    if (!urlCode) return;
    setJoinCodeInput(urlCode);
    if (!supabaseReady) {
      setShowPreviewSetupModal(true);
      return;
    }
    void (async () => {
      try {
        setOnlineBusy(true);
        const joined = await joinOnlineMatchByCode(urlCode);
        setMode('online');
        setOnlineMatch(joined.match);
        setPlayerSide(joined.yourSide);
        setBoardFlipped(joined.yourSide === 'b');
        setMySeatCode(joined.seatCode);
        setFriendSeatCode(null);
        setFen(joined.match.fen);
        setPgn(joined.match.pgn);
        setLastMove(
          joined.match.last_from && joined.match.last_to
            ? { from: joined.match.last_from, to: joined.match.last_to }
            : null
        );
        setSavedSeats(
          rememberOnlineSeat({
            roomCode: joined.match.room_code,
            seatCode: joined.seatCode,
            side: joined.yourSide,
            updatedAt: Date.now(),
          })
        );
        setScreen('playing');
        showToast(`Joined Room ${joined.match.room_code} as ${sideLabel(joined.yourSide)}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not join room code.');
      } finally {
        setOnlineBusy(false);
      }
    })();
  }, [supabaseReady, showToast]);

  // Apply remote online match update
  const applyRemoteUpdate = useCallback(
    (incoming: OnlineMatchState) => {
      setOnlineMatch((prev) => {
        const isNewMove = !prev || incoming.move_count !== prev.move_count || incoming.status !== prev.status;
        if (isNewMove) {
          setFen(incoming.fen);
          setPgn(incoming.pgn || '');
          setLastMove(
            incoming.last_from && incoming.last_to
              ? { from: incoming.last_from, to: incoming.last_to }
              : null
          );
          setSelectedSquare(null);
          setHintMove(null);

          if (incoming.status === 'checkmate' || incoming.status === 'resigned') {
            const winSide = incoming.winner === 'w' || incoming.winner === 'b' ? incoming.winner : 'draw';
            playVictorySound(settings.soundEnabled);
            setVictory({
              headline:
                incoming.status === 'resigned'
                  ? `${sideLabel(winSide === 'w' ? 'w' : 'b')} Wins by Resignation`
                  : `Checkmate — ${sideLabel(winSide === 'w' ? 'w' : 'b')} Wins!`,
              subline: `Room ${incoming.room_code} • ${incoming.move_count} moves`,
              winner: winSide,
              awardId: randomAward(),
            });
          } else if (incoming.status === 'draw') {
            setVictory({
              headline: 'Match Drawn',
              subline: `Room ${incoming.room_code}`,
              winner: 'draw',
              awardId: randomAward(),
            });
          } else if (prev && incoming.move_count > prev.move_count) {
            if (incoming.last_san?.includes('+')) playCheckSound(settings.soundEnabled);
            else if (incoming.last_san?.includes('x')) playCaptureSound(settings.soundEnabled);
            else playMoveSound(settings.soundEnabled);
          }
        }
        return incoming;
      });
    },
    [settings.soundEnabled]
  );

  // Realtime subscription + iPhone Safari wake-up resync for Online mode
  useEffect(() => {
    if (screen !== 'playing' || mode !== 'online' || !onlineMatch || !mySeatCode) return;

    const unsubscribe = subscribeToOnlineMatch(
      onlineMatch.room_code,
      applyRemoteUpdate,
      setOnlineConnected
    );

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && mySeatCode) {
        joinOnlineMatchByCode(mySeatCode)
          .then((res) => applyRemoteUpdate(res.match))
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [screen, mode, onlineMatch?.room_code, mySeatCode, applyRemoteUpdate]);

  // Execute a move (handles local, bot, and online Supabase RPC)
  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const nextEngine = new Chess();
      if (pgn) {
        try {
          nextEngine.loadPgn(pgn);
        } catch {
          nextEngine.load(fen);
        }
      } else {
        nextEngine.load(fen);
      }

      const played = nextEngine.move({ from, to, promotion: promotion || 'q' });
      if (!played) return false;

      const nextFen = nextEngine.fen();
      const nextPgn = nextEngine.pgn();
      const outcome = determineOutcome(nextEngine);

      setFen(nextFen);
      setPgn(nextPgn);
      setLastMove({ from: played.from, to: played.to });
      setSelectedSquare(null);
      setHintMove(null);
      setPendingPromotion(null);

      // Tactile audio feedback
      if (outcome.status === 'checkmate') {
        playVictorySound(settings.soundEnabled);
      } else if (nextEngine.inCheck()) {
        playCheckSound(settings.soundEnabled);
      } else if (played.captured) {
        playCaptureSound(settings.soundEnabled);
      } else {
        playMoveSound(settings.soundEnabled);
      }

      // Auto-flip in Pass-and-Play if enabled
      if (mode === 'local' && settings.autoFlipLocal && outcome.status === 'active') {
        setBoardFlipped(nextEngine.turn() === 'b');
      }

      // Persist local or bot session
      if (mode === 'bot' || mode === 'local') {
        if (outcome.status === 'active') {
          const snapshot: SavedLocalGame = {
            mode,
            difficulty: botDifficulty,
            playerSide,
            fen: nextFen,
            pgn: nextPgn,
            lastFrom: played.from,
            lastTo: played.to,
            updatedAt: Date.now(),
          };
          saveLocalGame(snapshot);
          setSavedLocal(snapshot);
        } else {
          saveLocalGame(null);
          setSavedLocal(null);
        }
      }

      // Victory modal & records for local/bot
      if (mode !== 'online' && outcome.status !== 'active') {
        if (mode === 'bot' && outcome.winner === playerSide) {
          setRecords((prev) => {
            const next: ChessRecords = {
              ...prev,
              botWins: {
                ...prev.botWins,
                [botDifficulty]: (prev.botWins[botDifficulty] || 0) + 1,
              },
            };
            saveRecords(next);
            return next;
          });
        } else if (mode === 'local') {
          setRecords((prev) => {
            const next = { ...prev, localGames: prev.localGames + 1 };
            saveRecords(next);
            return next;
          });
        }

        setVictory({
          headline: outcome.headline,
          subline:
            mode === 'bot'
              ? `vs. ${BOT_LEVELS[botDifficulty].name}`
              : '2-Player Pass-and-Play',
          winner: outcome.winner || 'draw',
          awardId: randomAward(),
        });
      }

      // Sync move to Supabase if Online
      if (mode === 'online' && mySeatCode && onlineMatch) {
        const expectedCount = onlineMatch.move_count;
        void submitOnlineMove({
          seatCode: mySeatCode,
          expectedMoveCount: expectedCount,
          fen: nextFen,
          pgn: nextPgn,
          lastFrom: played.from,
          lastTo: played.to,
          lastSan: played.san,
          nextTurn: nextEngine.turn(),
          status: outcome.status,
          winner: outcome.winner,
        })
          .then((updated) => {
            setOnlineMatch(updated);
            if (outcome.status !== 'active') {
              if (outcome.winner === playerSide) {
                setRecords((prev) => {
                  const next = { ...prev, onlineWins: prev.onlineWins + 1 };
                  saveRecords(next);
                  return next;
                });
              }
              setVictory({
                headline: outcome.headline,
                subline: `Room ${updated.room_code}`,
                winner: outcome.winner || 'draw',
                awardId: randomAward(),
              });
            }
          })
          .catch((err) => {
            showToast(err instanceof Error ? err.message : 'Sync conflict — refreshing board');
            joinOnlineMatchByCode(mySeatCode)
              .then((res) => applyRemoteUpdate(res.match))
              .catch(() => {});
          });
      }

      return true;
    },
    [
      fen,
      pgn,
      mode,
      botDifficulty,
      playerSide,
      settings.soundEnabled,
      settings.autoFlipLocal,
      mySeatCode,
      onlineMatch,
      showToast,
      applyRemoteUpdate,
    ]
  );

  // Trigger telegraphed step-by-step Vault Bot move when it's the bot's turn:
  // 1. Highlight moving piece -> 2. Show its legal moves -> 3. Highlight chosen target -> 4. Move
  useEffect(() => {
    if (screen !== 'playing' || mode !== 'bot' || isGameOver || isReviewing) return;
    if (chess.turn() === playerSide) return;

    let cancelled = false;
    const timers: number[] = [];
    setBotThinking(true);
    setBotPreview(null);

    // Step 0: brief pause after player's move so the board feels calm & readable
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return;
        const choice = pickBotMove(fen, botDifficulty);
        if (!choice) {
          setBotThinking(false);
          return;
        }

        const fromSq = choice.from as Square;
        const toSq = choice.to as Square;

        // Stage 1: Highlight the bot's moving piece
        setBotPreview({ from: fromSq, to: toSq, san: choice.san, stage: 'piece' });
        playSelectSound(settings.soundEnabled);

        // Stage 2: Reveal all possible moves for that piece
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setBotPreview({ from: fromSq, to: toSq, san: choice.san, stage: 'options' });
          }, 620)
        );

        // Stage 3: Highlight the exact target square it is about to move to
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setBotPreview({ from: fromSq, to: toSq, san: choice.san, stage: 'target' });
            playSelectSound(settings.soundEnabled);
          }, 1340)
        );

        // Stage 4: Execute the move
        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setBotPreview(null);
            setBotThinking(false);
            commitMove(fromSq, toSq, choice.promotion);
          }, 2060)
        );
      }, 420)
    );

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      setBotPreview(null);
      setBotThinking(false);
    };
  }, [
    screen,
    mode,
    isGameOver,
    isReviewing,
    chess,
    playerSide,
    fen,
    botDifficulty,
    settings.soundEnabled,
    commitMove,
  ]);

  // Square tap handler
  const handleSquareTap = useCallback(
    (sq: Square) => {
      unlockAudio();
      if (isReviewing) {
        showToast('Viewing history — tap Live to resume playing');
        return;
      }
      if (isGameOver || botThinking) return;

      const currentTurn = chess.turn();
      if (mode === 'bot' && currentTurn !== playerSide) return;
      if (mode === 'online' && currentTurn !== playerSide) {
        showToast(`Waiting for ${sideLabel(currentTurn)} to move`);
        return;
      }

      // If tapping a legal destination for the selected piece
      if (selectedSquare && legalTargets.has(sq)) {
        const info = legalTargets.get(sq)!;
        if (info.isPromotion) {
          setPendingPromotion({ from: selectedSquare, to: sq });
          playSelectSound(settings.soundEnabled);
          return;
        }
        commitMove(selectedSquare, sq);
        return;
      }

      // Otherwise check if tapping one of the active side's pieces
      const piece = chess.get(sq);
      if (piece && piece.color === currentTurn) {
        if (selectedSquare === sq) {
          setSelectedSquare(null);
        } else {
          setSelectedSquare(sq);
          playSelectSound(settings.soundEnabled);
        }
      } else {
        setSelectedSquare(null);
      }
    },
    [
      isReviewing,
      isGameOver,
      botThinking,
      chess,
      mode,
      playerSide,
      selectedSquare,
      legalTargets,
      settings.soundEnabled,
      commitMove,
      showToast,
    ]
  );

  // Start Solo vs Vault Bot
  const startBotGame = (diff: BotDifficulty) => {
    unlockAudio();
    const fresh = new Chess();
    setMode('bot');
    setBotDifficulty(diff);
    setBoardFlipped(playerSide === 'b');
    setFen(fresh.fen());
    setPgn('');
    setLastMove(null);
    setSelectedSquare(null);
    setHintMove(null);
    setReviewPly(null);
    setShowHistory(false);
    setVictory(null);
    setOnlineMatch(null);
    setMySeatCode(null);
    setFriendSeatCode(null);
    saveLocalGame({
      mode: 'bot',
      difficulty: diff,
      playerSide,
      fen: fresh.fen(),
      pgn: '',
      lastFrom: null,
      lastTo: null,
      updatedAt: Date.now(),
    });
    setSavedLocal(loadSavedLocalGame());
    setScreen('playing');
  };

  // Start Pass-and-Play Local
  const startLocalGame = () => {
    unlockAudio();
    const fresh = new Chess();
    setMode('local');
    setPlayerSide('w');
    setBoardFlipped(false);
    setFen(fresh.fen());
    setPgn('');
    setLastMove(null);
    setSelectedSquare(null);
    setHintMove(null);
    setReviewPly(null);
    setShowHistory(false);
    setVictory(null);
    setOnlineMatch(null);
    setMySeatCode(null);
    setFriendSeatCode(null);
    saveLocalGame({
      mode: 'local',
      difficulty: 'mansion',
      playerSide: 'w',
      fen: fresh.fen(),
      pgn: '',
      lastFrom: null,
      lastTo: null,
      updatedAt: Date.now(),
    });
    setSavedLocal(loadSavedLocalGame());
    setScreen('playing');
  };

  // Resume saved solo/local match
  const resumeSavedLocal = () => {
    if (!savedLocal) return;
    unlockAudio();
    setMode(savedLocal.mode);
    setBotDifficulty(savedLocal.difficulty);
    setPlayerSide(savedLocal.playerSide);
    setBoardFlipped(savedLocal.playerSide === 'b');
    setFen(savedLocal.fen);
    setPgn(savedLocal.pgn || '');
    setLastMove(
      savedLocal.lastFrom && savedLocal.lastTo
        ? { from: savedLocal.lastFrom, to: savedLocal.lastTo }
        : null
    );
    setSelectedSquare(null);
    setHintMove(null);
    setReviewPly(null);
    setShowHistory(false);
    setVictory(null);
    setScreen('playing');
  };

  // Create Online Two-Code Room
  const handleCreateOnlineRoom = async () => {
    unlockAudio();
    if (!supabaseReady) {
      setShowPreviewSetupModal(true);
      return;
    }
    try {
      setOnlineBusy(true);
      const created = await createOnlineMatch('theme-museum');
      setMode('online');
      setOnlineMatch(created.match);
      setPlayerSide('w');
      setBoardFlipped(false);
      setMySeatCode(created.whiteCode);
      setFriendSeatCode(created.blackCode);
      setFen(created.match.fen);
      setPgn(created.match.pgn);
      setLastMove(null);
      setSelectedSquare(null);
      setReviewPly(null);
      setShowHistory(false);
      setVictory(null);
      setSavedSeats(
        rememberOnlineSeat({
          roomCode: created.match.room_code,
          seatCode: created.whiteCode,
          side: 'w',
          friendCode: created.blackCode,
          updatedAt: Date.now(),
        })
      );
      setScreen('playing');
      setShowCodesModal(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create online room.');
    } finally {
      setOnlineBusy(false);
    }
  };

  // Join or resume Online match by personal code
  const handleJoinOnlineCode = async (rawCode: string, knownFriendCode?: string) => {
    unlockAudio();
    if (!supabaseReady) {
      setShowPreviewSetupModal(true);
      return;
    }
    try {
      setOnlineBusy(true);
      const joined = await joinOnlineMatchByCode(rawCode);
      setMode('online');
      setOnlineMatch(joined.match);
      setPlayerSide(joined.yourSide);
      setBoardFlipped(joined.yourSide === 'b');
      setMySeatCode(joined.seatCode);
      setFriendSeatCode(knownFriendCode || null);
      setFen(joined.match.fen);
      setPgn(joined.match.pgn);
      setLastMove(
        joined.match.last_from && joined.match.last_to
          ? { from: joined.match.last_from, to: joined.match.last_to }
          : null
      );
      setSelectedSquare(null);
      setReviewPly(null);
      setShowHistory(false);
      setVictory(null);
      setSavedSeats(
        rememberOnlineSeat({
          roomCode: joined.match.room_code,
          seatCode: joined.seatCode,
          side: joined.yourSide,
          friendCode: knownFriendCode,
          updatedAt: Date.now(),
        })
      );
      setScreen('playing');
      showToast(`Connected as ${sideLabel(joined.yourSide)}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid seat code.');
    } finally {
      setOnlineBusy(false);
    }
  };

  // Undo (local & bot modes)
  const handleUndo = () => {
    if (mode === 'online' || botThinking || !pgn) return;
    const clone = new Chess();
    try {
      clone.loadPgn(pgn);
    } catch {
      return;
    }
    // In bot mode, undo both bot's reply and user's last move so it's user's turn again
    const steps = mode === 'bot' && clone.turn() === playerSide ? 2 : 1;
    let undone = false;
    for (let i = 0; i < steps; i++) {
      if (clone.undo()) undone = true;
    }
    if (!undone) return;

    const history = clone.history({ verbose: true });
    const prev = history[history.length - 1];
    const nextFen = clone.fen();
    const nextPgn = clone.pgn();
    setFen(nextFen);
    setPgn(nextPgn);
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
    setSelectedSquare(null);
    setHintMove(null);
    setVictory(null);
    playSelectSound(settings.soundEnabled);
  };

  // Tactical Hint (solo/local)
  const handleHint = () => {
    if (isGameOver || botThinking || mode === 'online') return;
    const suggestion = pickBotMove(fen, 'vault');
    if (suggestion) {
      setHintMove({ from: suggestion.from, to: suggestion.to });
      setSelectedSquare(suggestion.from as Square);
      playSelectSound(settings.soundEnabled);
      showToast(`Tactical Hint: ${suggestion.san}`);
    }
  };

  // Resign or Reset
  const handleResignOrReset = async () => {
    if (mode === 'online' && mySeatCode) {
      if (isGameOver) {
        try {
          const reset = await rematchOnlineMatch(mySeatCode);
          applyRemoteUpdate(reset);
          setVictory(null);
          showToast('Fresh rematch started!');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not start rematch.');
        }
      } else {
        try {
          const res = await resignOnlineMatch(mySeatCode);
          applyRemoteUpdate(res);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not resign.');
        }
      }
      return;
    }

    if (mode === 'bot') startBotGame(botDifficulty);
    else startLocalGame();
  };

  const copyText = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTag(tag);
      showToast('Copied to clipboard!');
      window.setTimeout(() => setCopiedTag(null), 1800);
    } catch {
      showToast('Copy failed — select and copy manually.');
    }
  };

  const shareFriendInvite = async (code: string) => {
    const link = buildInviteLink(code);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Swipe Chess — Join My Match',
          text: `Play Swipe Chess with me! Your Crimson-Obsidian seat code is ${code}`,
          url: link,
        });
        return;
      } catch {
        // user cancelled or unsupported — fall through to clipboard
      }
    }
    await copyText(link, 'friend-link');
  };

  // Build ordered board squares for rendering based on orientation
  const renderedSquares = useMemo(() => {
    const rankOrder = boardFlipped ? [...RANKS].reverse() : [...RANKS];
    const fileOrder = boardFlipped ? [...FILES].reverse() : [...FILES];
    const list: { sq: Square; rIdx: number; cIdx: number; isLight: boolean; rank: string; file: string }[] = [];
    rankOrder.forEach((rank, rIdx) => {
      fileOrder.forEach((file, cIdx) => {
        const sq = `${file}${rank}` as Square;
        const origFileIdx = FILES.indexOf(file);
        const origRankIdx = RANKS.indexOf(rank);
        const isLight = (origFileIdx + origRankIdx) % 2 === 0;
        list.push({ sq, rIdx, cIdx, isLight, rank, file });
      });
    });
    return list;
  }, [boardFlipped]);

  const topSide: ChessSide = boardFlipped ? 'w' : 'b';
  const bottomSide: ChessSide = boardFlipped ? 'b' : 'w';
  const currentTurn = chess.turn();

  const playerDisplayName = (side: ChessSide) => {
    if (mode === 'bot') {
      return side === playerSide ? `You • ${sideLabel(side)}` : BOT_LEVELS[botDifficulty].name;
    }
    if (mode === 'online') {
      return side === playerSide ? `You • ${sideLabel(side)}` : `Friend • ${sideLabel(side)}`;
    }
    return `Player ${side === 'w' ? '1' : '2'} • ${sideLabel(side)}`;
  };

  const statusText = useMemo(() => {
    if (isReviewing) {
      if (reviewPly === 0) return 'History • Starting Position';
      const frame = historyFrames[(reviewPly || 1) - 1];
      return frame
        ? `History • #${frame.moveNumber} ${sideLabel(frame.side)}: ${frame.san}`
        : 'Viewing Move History';
    }
    if (victory) return victory.headline;
    if (botPreview) {
      if (botPreview.stage === 'piece') {
        return `${BOT_LEVELS[botDifficulty].name} selects ${botPreview.from.toUpperCase()}…`;
      }
      if (botPreview.stage === 'options') {
        return `${BOT_LEVELS[botDifficulty].name} eyeing moves…`;
      }
      return `${BOT_LEVELS[botDifficulty].name} moving to ${botPreview.to.toUpperCase()} (${botPreview.san})`;
    }
    if (botThinking) return `${BOT_LEVELS[botDifficulty].name} thinking…`;
    if (chess.inCheck()) return `CHECK — ${sideLabel(currentTurn)} to move`;
    if (mode === 'online') {
      return currentTurn === playerSide
        ? 'Your Turn — Move Now'
        : `Waiting for ${sideLabel(currentTurn)}…`;
    }
    return `${sideLabel(currentTurn)} to move`;
  }, [
    isReviewing,
    reviewPly,
    historyFrames,
    victory,
    botPreview,
    botThinking,
    botDifficulty,
    chess,
    currentTurn,
    mode,
    playerSide,
  ]);

  return (
    <div className="app-shell">
      <LootDefs />

      {toast && <div className="c-toast">{toast}</div>}

      <div className="chess-app">
        {screen === 'menu' ? (
          <div className="chess-menu">
            {/* Hero Crest */}
            <header className="c-hero">
              <div className="c-hero-emblem">
                <ChessPieceIcon type="k" side="w" className="c-hero-piece ice" />
                <ChessPieceIcon type="q" side="b" className="c-hero-piece obsidian" />
              </div>
              <h1 className="c-title">SWIPE CHESS</h1>
              <p className="c-subtitle">Ice-Silver vs. Crimson-Obsidian</p>
            </header>

            {/* Resume Local Game Banner */}
            {savedLocal && (
              <button className="c-btn gold" onClick={resumeSavedLocal}>
                <Play size={16} />
                Resume{' '}
                {savedLocal.mode === 'bot'
                  ? `vs. ${BOT_LEVELS[savedLocal.difficulty].name}`
                  : 'Pass-and-Play Match'}
              </button>
            )}

            {/* Jackbox Two-Code Online Lobby */}
            <section className="c-panel">
              <div className="c-panel-head">
                <span className="c-panel-title">
                  <Globe size={15} color="#00e5ff" />
                  Online 2-Player
                </span>
                <span className={`c-pill ${supabaseReady ? 'live' : 'amber'}`}>
                  {supabaseReady ? 'Supabase Live' : 'Setup Tonight'}
                </span>
              </div>
              <p className="c-copy-muted">
                Every online match gives each player a personal seat code (Ice-Silver &amp;
                Crimson-Obsidian) so you can jump in from any phone or computer.
              </p>
              <button
                className="c-btn primary"
                disabled={onlineBusy}
                onClick={handleCreateOnlineRoom}
              >
                <KeyRound size={16} />
                {onlineBusy ? 'Creating Room…' : 'Create 2-Code Match'}
              </button>

              <div className="c-join-row">
                <input
                  className="c-input"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Enter code (e.g. K7M2-B3P8)"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button
                  className="c-btn compact"
                  disabled={onlineBusy || !joinCodeInput.trim()}
                  onClick={() => handleJoinOnlineCode(joinCodeInput)}
                >
                  Join
                </button>
              </div>

              {savedSeats.length > 0 && (
                <div className="c-seat-list">
                  {savedSeats.map((seat) => (
                    <div key={seat.seatCode} className="c-seat-row">
                      <button
                        className="c-seat-btn"
                        onClick={() => handleJoinOnlineCode(seat.seatCode, seat.friendCode)}
                      >
                        <ChessPieceIcon
                          type="k"
                          side={seat.side}
                          className="c-side-mini"
                        />
                        <div>
                          <div className="c-seat-code">{seat.seatCode}</div>
                          <div className="c-seat-side">
                            Room {seat.roomCode} • {sideLabel(seat.side)}
                          </div>
                        </div>
                      </button>
                      <button
                        className="c-icon-btn"
                        aria-label="Remove saved seat"
                        onClick={() => setSavedSeats(removeOnlineSeat(seat.seatCode))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Solo vs Vault Bot */}
            <section className="c-panel">
              <div className="c-panel-head">
                <span className="c-panel-title">
                  <Swords size={15} color="#ffb703" />
                  Solo vs. Vault Bot
                </span>
                <span className="c-pill">Play Now</span>
              </div>

              <div className="c-side-toggle">
                <button
                  className={`c-side-btn ice ${playerSide === 'w' ? 'active' : ''}`}
                  onClick={() => setPlayerSide('w')}
                >
                  <ChessPieceIcon type="k" side="w" className="c-side-mini" />
                  Ice-Silver
                </button>
                <button
                  className={`c-side-btn obsidian ${playerSide === 'b' ? 'active' : ''}`}
                  onClick={() => setPlayerSide('b')}
                >
                  <ChessPieceIcon type="k" side="b" className="c-side-mini" />
                  Crimson-Obsidian
                </button>
              </div>

              <div className="c-diff-grid">
                {(['mansion', 'museum', 'vault'] as BotDifficulty[]).map((diff) => {
                  const meta = BOT_LEVELS[diff];
                  return (
                    <button
                      key={diff}
                      className={`c-diff-card ${diff}`}
                      onClick={() => startBotGame(diff)}
                    >
                      <span className="c-diff-name">{meta.name.split(' ')[0]}</span>
                      <span className="c-diff-sub">
                        {diff === 'mansion' ? 'Easy' : diff === 'museum' ? 'Medium' : 'Hard'}
                      </span>
                      <span className="c-diff-wins">
                        {records.botWins[diff] || 0} wins
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2-Player Pass & Play */}
            <button className="c-btn" onClick={startLocalGame}>
              <Users size={16} />
              Pass &amp; Play (Same Device)
            </button>

            {/* Suite Links */}
            <nav className="c-suite-links" aria-label="Swipe Games Suite">
              <a className="c-suite-link" href="../tetroids/">
                Swipe Tetroids
              </a>
              <a className="c-suite-link" href="../words/">
                Swipe Words
              </a>
              <a className="c-suite-link" href="../heist/">
                SWIPE Heist
              </a>
              <a className="c-suite-link" href="../sudoku/">
                Swipe Sudoku
              </a>
              <a className="c-suite-link" href="../">
                Swipe Royale
              </a>
            </nav>
          </div>
        ) : (
          <>
            {/* Top Game HUD */}
            <header className="c-topbar">
              <button
                className="c-icon-btn"
                aria-label="Back to menu"
                onClick={() => {
                  setVictory(null);
                  setReviewPly(null);
                  setShowHistory(false);
                  setScreen('menu');
                }}
              >
                <Home size={18} />
              </button>

              <div className="c-topbar-center">
                <div className="c-mode-label">
                  {mode === 'bot'
                    ? `VAULT BOT • ${BOT_LEVELS[botDifficulty].name}`
                    : mode === 'online'
                    ? `ONLINE ROOM ${onlineMatch?.room_code || ''}`
                    : 'PASS & PLAY • 2P LOCAL'}
                </div>
                <div className={`c-status-line ${chess.inCheck() ? 'check' : ''}`}>
                  {mode === 'online' && (
                    <span className={`c-pill ${onlineConnected ? 'live' : 'amber'}`}>
                      {onlineConnected ? 'LIVE' : 'SYNC'}
                    </span>
                  )}
                  <span>{statusText}</span>
                </div>
              </div>

              <div className="c-topbar-actions">
                <button
                  className="c-icon-btn"
                  aria-label="How to play"
                  onClick={() => setShowGuide(true)}
                >
                  <HelpCircle size={17} />
                </button>
                <button
                  className="c-icon-btn"
                  aria-label="Toggle sound"
                  onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
                >
                  {settings.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </button>
                <button
                  className="c-icon-btn"
                  aria-label="Settings"
                  onClick={() => setShowSettings(true)}
                >
                  <Settings size={17} />
                </button>
              </div>
            </header>

            {/* Non-Destructive History Review Scrubber Banner */}
            {isReviewing && (
              <div className="c-review-bar">
                <div className="c-review-nav">
                  <button
                    className="c-review-btn"
                    aria-label="Start of game"
                    disabled={reviewPly <= 0}
                    onClick={() => setReviewPly(0)}
                  >
                    <ChevronsLeft size={15} />
                  </button>
                  <button
                    className="c-review-btn"
                    aria-label="Previous move"
                    disabled={reviewPly <= 0}
                    onClick={() => setReviewPly((p) => Math.max(0, (p ?? 0) - 1))}
                  >
                    <ChevronLeft size={15} />
                  </button>
                </div>
                <span className="c-review-label">
                  Move {reviewPly} / {historyFrames.length}
                </span>
                <div className="c-review-nav">
                  <button
                    className="c-review-btn"
                    aria-label="Next move"
                    disabled={reviewPly >= historyFrames.length}
                    onClick={() =>
                      setReviewPly((p) =>
                        p === null ? null : p + 1 >= historyFrames.length ? null : p + 1
                      )
                    }
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    className="c-review-btn"
                    aria-label="Return to live board"
                    onClick={() => setReviewPly(null)}
                  >
                    <ChevronsRight size={15} />
                  </button>
                  <button
                    className="c-btn compact gold"
                    style={{ padding: '4px 9px', fontSize: 11 }}
                    onClick={() => setReviewPly(null)}
                  >
                    Live
                  </button>
                </div>
              </div>
            )}

            {/* Top Player Bar */}
            <div
              className={`c-player-bar ${
                !isGameOver && currentTurn === topSide
                  ? topSide === 'w'
                    ? 'active-ice'
                    : 'active-obsidian'
                  : ''
              }`}
            >
              <div className="c-player-id">
                <ChessPieceIcon type="k" side={topSide} className="c-player-avatar" />
                <span className="c-player-name">{playerDisplayName(topSide)}</span>
                {!isGameOver && currentTurn === topSide && (
                  <span className={`c-turn-dot ${topSide === 'w' ? 'ice' : 'obsidian'}`} />
                )}
              </div>
              <div className="c-captures">
                {(topSide === 'w' ? captures.capturedByWhite : captures.capturedByBlack).map(
                  (p, i) => (
                    <ChessPieceIcon
                      key={`${p}-${i}`}
                      type={p}
                      side={topSide === 'w' ? 'b' : 'w'}
                      className="c-cap-icon"
                    />
                  )
                )}
                {topSide === 'w' && captures.materialDiff > 0 && (
                  <span className="c-mat-lead">+{captures.materialDiff}</span>
                )}
                {topSide === 'b' && captures.materialDiff < 0 && (
                  <span className="c-mat-lead">+{Math.abs(captures.materialDiff)}</span>
                )}
              </div>
            </div>

            {/* 8x8 Obsidian-Glass Chessboard */}
            <main className="c-board-stage">
              <div className="c-orbital-ring" aria-hidden="true" />
              <div className="c-board-frame">
                <div className="c-board-grid" role="grid" aria-label="Swipe Chess Board">
                  {renderedSquares.map(({ sq, rIdx, cIdx, isLight, rank, file }) => {
                    const piece = displayChess.get(sq);
                    const isSelected = !isReviewing && selectedSquare === sq;
                    const isBotOrigin = !isReviewing && botPreview?.from === sq;
                    const isBotTarget =
                      !isReviewing && botPreview?.stage === 'target' && botPreview.to === sq;
                    const legal = legalTargets.get(sq);
                    const isLast =
                      displayLastMove &&
                      (displayLastMove.from === sq || displayLastMove.to === sq);
                    const isHint =
                      !isReviewing && hintMove && (hintMove.from === sq || hintMove.to === sq);
                    const isCheckSq = checkedKingSquare === sq;
                    const delaySec = -((rIdx * 8 + cIdx) % 11) * 1.15;

                    return (
                      <button
                        key={sq}
                        type="button"
                        className={[
                          'c-sq',
                          isLight ? 'light' : 'dark',
                          isLast ? 'last-move' : '',
                          isHint ? 'hint-sq' : '',
                          isSelected ? 'selected' : '',
                          isBotOrigin ? 'bot-origin' : '',
                          isBotTarget ? 'bot-target' : '',
                          isCheckSq ? 'in-check' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-label={`${sq}${piece ? ` ${sideLabel(piece.color)} ${piece.type}` : ''}`}
                        onClick={() => handleSquareTap(sq)}
                      >
                        {settings.showCoords && cIdx === 0 && (
                          <span className="c-coord rank">{rank}</span>
                        )}
                        {settings.showCoords && rIdx === 7 && (
                          <span className="c-coord file">{file}</span>
                        )}

                        {legal && !legal.isCapture && <span className="c-legal-dot" />}
                        {legal && legal.isCapture && <span className="c-capture-ring" />}

                        {piece && (
                          <span
                            className="c-piece-wrap"
                            style={{ animationDelay: `${delaySec}s` }}
                          >
                            <ChessPieceIcon
                              type={piece.type}
                              side={piece.color}
                              className={`c-piece-svg side-${piece.color}`}
                            />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </main>

            {/* Bottom Player Bar */}
            <div
              className={`c-player-bar ${
                !isGameOver && currentTurn === bottomSide
                  ? bottomSide === 'w'
                    ? 'active-ice'
                    : 'active-obsidian'
                  : ''
              }`}
            >
              <div className="c-player-id">
                <ChessPieceIcon type="k" side={bottomSide} className="c-player-avatar" />
                <span className="c-player-name">{playerDisplayName(bottomSide)}</span>
                {!isGameOver && currentTurn === bottomSide && (
                  <span className={`c-turn-dot ${bottomSide === 'w' ? 'ice' : 'obsidian'}`} />
                )}
              </div>
              <div className="c-captures">
                {(bottomSide === 'w' ? captures.capturedByWhite : captures.capturedByBlack).map(
                  (p, i) => (
                    <ChessPieceIcon
                      key={`${p}-${i}`}
                      type={p}
                      side={bottomSide === 'w' ? 'b' : 'w'}
                      className="c-cap-icon"
                    />
                  )
                )}
                {bottomSide === 'w' && captures.materialDiff > 0 && (
                  <span className="c-mat-lead">+{captures.materialDiff}</span>
                )}
                {bottomSide === 'b' && captures.materialDiff < 0 && (
                  <span className="c-mat-lead">+{Math.abs(captures.materialDiff)}</span>
                )}
              </div>
            </div>

            {/* Bottom Controls */}
            <footer className="c-controls">
              {mode === 'online' ? (
                <button className="c-ctrl-btn" onClick={() => setShowCodesModal(true)}>
                  <KeyRound size={17} />
                  <span>Codes</span>
                </button>
              ) : (
                <button className="c-ctrl-btn" disabled={!pgn || botThinking} onClick={handleUndo}>
                  <Undo2 size={17} />
                  <span>Undo</span>
                </button>
              )}

              {mode === 'online' ? (
                <button
                  className="c-ctrl-btn"
                  onClick={() => {
                    if (!mySeatCode) return;
                    joinOnlineMatchByCode(mySeatCode)
                      .then((r) => {
                        applyRemoteUpdate(r.match);
                        showToast('Board synced');
                      })
                      .catch(() => showToast('Sync failed'));
                  }}
                >
                  <RefreshCw size={17} />
                  <span>Sync</span>
                </button>
              ) : (
                <button
                  className="c-ctrl-btn"
                  disabled={isGameOver || botThinking}
                  onClick={handleHint}
                >
                  <Lightbulb size={17} />
                  <span>Hint</span>
                </button>
              )}

              <button
                className={`c-ctrl-btn ${showHistory || isReviewing ? 'active' : ''}`}
                onClick={() => setShowHistory(true)}
              >
                <History size={17} />
                <span>History</span>
                {historyFrames.length > 0 && (
                  <span className="c-ctrl-badge">{historyFrames.length}</span>
                )}
              </button>

              <button
                className="c-ctrl-btn"
                onClick={() => setBoardFlipped((f) => !f)}
              >
                <RotateCcw size={17} />
                <span>Flip</span>
              </button>

              <button className="c-ctrl-btn" onClick={handleResignOrReset}>
                {mode === 'online' && !isGameOver ? <Flag size={17} /> : <Sparkles size={17} />}
                <span>{mode === 'online' ? (isGameOver ? 'Rematch' : 'Resign') : 'New'}</span>
              </button>
            </footer>
          </>
        )}
      </div>

      {/* Pawn Promotion 3D Picker Modal */}
      {pendingPromotion && (
        <div className="c-modal-backdrop">
          <div className="c-modal">
            <div className="c-modal-head">
              <h2 className="c-modal-title">Promote Pawn</h2>
              <button
                className="c-icon-btn"
                aria-label="Cancel promotion"
                onClick={() => setPendingPromotion(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="c-promo-grid">
              {(['q', 'r', 'b', 'n'] as const).map((p) => (
                <button
                  key={p}
                  className="c-promo-btn"
                  onClick={() => commitMove(pendingPromotion.from, pendingPromotion.to, p)}
                >
                  <ChessPieceIcon
                    type={p}
                    side={chess.turn()}
                    className={`c-promo-svg c-piece-svg side-${chess.turn()}`}
                  />
                  <span>
                    {p === 'q' ? 'Queen' : p === 'r' ? 'Rook' : p === 'b' ? 'Bishop' : 'Knight'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Online Seat Codes Modal */}
      {showCodesModal && onlineMatch && mySeatCode && (
        <div className="c-modal-backdrop" onClick={() => setShowCodesModal(false)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">Room {onlineMatch.room_code} Codes</h2>
              <button className="c-icon-btn" onClick={() => setShowCodesModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div className={`c-code-card ${playerSide === 'w' ? 'ice' : 'obsidian'}`}>
              <span className="c-pill">Your Personal Seat ({sideLabel(playerSide)})</span>
              <div className="c-code-big">{mySeatCode}</div>
              <p className="c-copy-muted">
                Use this code on any iPhone, iPad, or desktop browser to jump right back into your
                seat.
              </p>
              <div className="c-code-actions">
                <button
                  className="c-btn compact primary"
                  onClick={() => copyText(mySeatCode, 'my-code')}
                >
                  {copiedTag === 'my-code' ? <Check size={14} /> : <Copy size={14} />}
                  Copy My Code
                </button>
              </div>
            </div>

            {friendSeatCode && (
              <div className="c-code-card obsidian">
                <span className="c-pill crimson">Friend&apos;s Invite (Crimson-Obsidian)</span>
                <div className="c-code-big">{friendSeatCode}</div>
                <p className="c-copy-muted">
                  Text this link or code to your friend — tapping the link drops them straight into
                  their Crimson-Obsidian seat.
                </p>
                <div className="c-code-actions">
                  <button
                    className="c-btn compact crimson"
                    onClick={() => shareFriendInvite(friendSeatCode)}
                  >
                    <Share2 size={14} />
                    Share Invite Link
                  </button>
                  <button
                    className="c-btn compact"
                    onClick={() => copyText(friendSeatCode, 'friend-code')}
                  >
                    {copiedTag === 'friend-code' ? <Check size={14} /> : <Copy size={14} />}
                    Copy Code
                  </button>
                </div>
              </div>
            )}

            <button className="c-btn" onClick={() => setShowCodesModal(false)}>
              Back to Board
            </button>
          </div>
        </div>
      )}

      {/* Supabase Preview Modal (shown only before Supabase keys are wired tonight) */}
      {showPreviewSetupModal && (
        <div className="c-modal-backdrop" onClick={() => setShowPreviewSetupModal(false)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">2-Code Sync Ready</h2>
              <button className="c-icon-btn" onClick={() => setShowPreviewSetupModal(false)}>
                <X size={16} />
              </button>
            </div>

            <p className="c-copy-muted">
              Swipe Chess is fully pre-wired for Supabase Realtime! Tonight once you connect
              Supabase, every room will generate two personal seat codes like this:
            </p>

            <div className="c-code-card ice">
              <span className="c-pill">Player 1 • Ice-Silver</span>
              <div className="c-code-big">{previewPair.whiteCode}</div>
            </div>

            <div className="c-code-card obsidian">
              <span className="c-pill crimson">Player 2 • Crimson-Obsidian</span>
              <div className="c-code-big">{previewPair.blackCode}</div>
            </div>

            <p className="c-copy-muted">
              While you&apos;re traveling, try <strong>Solo vs. Vault Bot</strong> or{' '}
              <strong>Pass &amp; Play</strong> right now!
            </p>

            <button
              className="c-btn primary"
              onClick={() => setShowPreviewSetupModal(false)}
            >
              Got It — Play Solo Now
            </button>
          </div>
        </div>
      )}

      {/* Checkmate / Match Finished 3D Award Modal */}
      {victory && (
        <div className="c-modal-backdrop" onClick={() => setVictory(null)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">Match Complete</h2>
              <button className="c-icon-btn" onClick={() => setVictory(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="c-award-stage">
              <div className="c-award-ring" />
              <GadgetIcon id={victory.awardId} className="c-award-svg" />
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{victory.headline}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                {victory.subline} • Award: {AWARD_TITLES[victory.awardId]}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="c-btn primary"
                style={{ flex: 1 }}
                onClick={() => {
                  setVictory(null);
                  void handleResignOrReset();
                }}
              >
                Play Again
              </button>
              <button
                className="c-btn"
                onClick={() => {
                  setVictory(null);
                  setReviewPly(null);
                  setShowHistory(false);
                  setScreen('menu');
                }}
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="c-modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">Settings</h2>
              <button className="c-icon-btn" onClick={() => setShowSettings(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="c-setting-row">
              <div className="c-setting-label">
                Sound Effects
                <span className="c-setting-hint">Obsidian glass move, capture &amp; check tones</span>
              </div>
              <button
                className={`c-switch ${settings.soundEnabled ? 'on' : ''}`}
                aria-label="Toggle sound"
                onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
              />
            </div>

            <div className="c-setting-row">
              <div className="c-setting-label">
                Board Coordinates (a–h / 1–8)
                <span className="c-setting-hint">Subtle technical coordinates along the edges</span>
              </div>
              <button
                className={`c-switch ${settings.showCoords ? 'on' : ''}`}
                aria-label="Toggle coordinates"
                onClick={() => updateSetting('showCoords', !settings.showCoords)}
              />
            </div>

            <div className="c-setting-row">
              <div className="c-setting-label">
                Auto-Flip in Pass &amp; Play
                <span className="c-setting-hint">Rotate board automatically after each turn</span>
              </div>
              <button
                className={`c-switch ${settings.autoFlipLocal ? 'on' : ''}`}
                aria-label="Toggle auto-flip"
                onClick={() => updateSetting('autoFlipLocal', !settings.autoFlipLocal)}
              />
            </div>
          </div>
        </div>
      )}

      {/* How to Play Guide Modal */}
      {showGuide && (
        <div className="c-modal-backdrop" onClick={() => setShowGuide(false)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">How to Play</h2>
              <button className="c-icon-btn" onClick={() => setShowGuide(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="c-copy-muted">
              <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              <strong>Ice-Silver</strong> plays first (White) against{' '}
              <strong>Crimson-Obsidian</strong> (Black). Tap any of your pieces to see glowing cyan
              move targets and crimson capture rings.
            </p>
            <p className="c-copy-muted">
              <strong>Two-Code Multiplayer:</strong> Each online game creates two personal seat
              codes — one for Ice-Silver and one for Crimson-Obsidian. Switch from your iPhone to an
              iPad or laptop anytime just by entering your seat code.
            </p>
            <p className="c-copy-muted">
              All standard rules apply: castling (tap King then 2 squares toward the Rook), en
              passant, and 3D pawn promotion.
            </p>
            <button className="c-btn primary" onClick={() => setShowGuide(false)}>
              Back to Board
            </button>
          </div>
        </div>
      )}

      {/* Non-Destructive Move History Modal (All Modes: Solo, Local, Online) */}
      {showHistory && (
        <div className="c-modal-backdrop" onClick={() => setShowHistory(false)}>
          <div className="c-modal" onClick={(e) => e.stopPropagation()}>
            <div className="c-modal-head">
              <h2 className="c-modal-title">Move History ({historyFrames.length})</h2>
              <button className="c-icon-btn" onClick={() => setShowHistory(false)}>
                <X size={16} />
              </button>
            </div>

            <p className="c-copy-muted">
              Tap any move below to preview the board at that moment without undoing or affecting
              the live game.
            </p>

            {historyPairs.length === 0 ? (
              <div className="c-history-empty">No moves played yet.</div>
            ) : (
              <div className="c-history-list">
                {historyPairs.map((pair) => (
                  <div key={pair.moveNumber} className="c-history-row">
                    <span className="c-history-num">{pair.moveNumber}.</span>
                    {pair.white ? (
                      <button
                        className={`c-history-cell ice ${
                          (reviewPly === null && pair.white.ply === historyFrames.length) ||
                          reviewPly === pair.white.ply
                            ? 'current'
                            : ''
                        }`}
                        onClick={() => {
                          setReviewPly(
                            pair.white!.ply === historyFrames.length ? null : pair.white!.ply
                          );
                          setShowHistory(false);
                        }}
                      >
                        <ChessPieceIcon
                          type={pair.white.piece}
                          side="w"
                          className="c-history-icon"
                        />
                        <span>{pair.white.san}</span>
                      </button>
                    ) : (
                      <div />
                    )}
                    {pair.black ? (
                      <button
                        className={`c-history-cell obsidian ${
                          (reviewPly === null && pair.black.ply === historyFrames.length) ||
                          reviewPly === pair.black.ply
                            ? 'current'
                            : ''
                        }`}
                        onClick={() => {
                          setReviewPly(
                            pair.black!.ply === historyFrames.length ? null : pair.black!.ply
                          );
                          setShowHistory(false);
                        }}
                      >
                        <ChessPieceIcon
                          type={pair.black.piece}
                          side="b"
                          className="c-history-icon"
                        />
                        <span>{pair.black.san}</span>
                      </button>
                    ) : (
                      <div />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              {historyFrames.length > 0 && (
                <button
                  className="c-btn compact"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setReviewPly(0);
                    setShowHistory(false);
                  }}
                >
                  Replay from Start
                </button>
              )}
              <button
                className="c-btn compact primary"
                style={{ flex: 1 }}
                onClick={() => {
                  setReviewPly(null);
                  setShowHistory(false);
                }}
              >
                {isReviewing ? 'Return to Live' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
