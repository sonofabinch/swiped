import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Crosshair,
  Globe,
  HelpCircle,
  History,
  Home,
  KeyRound,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Share2,
  Shuffle,
  Swords,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GadgetIcon } from '../../shared-art/GadgetIcon';
import { LootDefs } from '../../shared-art/LootDefs';
import { GadgetId } from '../../shared-art/types';
import {
  BoardMap,
  coordKey,
  createTileBag,
  drawBalancedOpeningRack,
  drawTiles,
  evaluatePlacement,
  getBoardBounds,
  getBonusAt,
  getPointsForTile,
  PendingTile,
  PLAYER_PALETTES,
  RACK_SIZE,
  shuffleArray,
  VenueTheme,
} from './game/board';
import { pickBotWordMove, WORDS_BOT_LEVELS, WordsBotDifficulty } from './game/bot';
import { loadDictionary } from './game/dictionary';
import {
  buildWordsInviteLink,
  createOnlineWordsMatch,
  isSupabaseConfigured,
  joinOnlineWordsByCode,
  OnlineWordsMatchState,
  passOnlineWordsTurn,
  readWordsCodeFromUrl,
  SeatInvite,
  submitOnlineWordsMove,
  subscribeToOnlineWordsMatch,
  swapOnlineWordsTiles,
} from './game/multiplayer';
import {
  playInvalidBuzz,
  playTilePlace,
  playTileTap,
  playWordScored,
  unlockAudio,
} from './game/sound';
import {
  loadSavedLocalWords,
  loadSavedOnlineWordsSeats,
  loadSettings,
  rememberOnlineWordsSeat,
  removeOnlineWordsSeat,
  SavedLocalWordsGame,
  SavedOnlineWordsSeat,
  saveLocalWords,
  saveSettings,
  WordsMoveRecord,
  WordsPlayerInfo,
  WordsSettings,
} from './game/storage';

type Screen = 'menu' | 'playing';
type GameMode = 'bot' | 'local' | 'online';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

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

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('bot');
  const [botDifficulty, setBotDifficulty] = useState<WordsBotDifficulty>('museum');
  const [venueTheme, setVenueTheme] = useState<VenueTheme>('theme-museum');

  // Menu builder options (2 to 6 players!)
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [customNames, setCustomNames] = useState<string[]>([
    'Player 1',
    'Player 2',
    'Player 3',
    'Player 4',
    'Player 5',
    'Player 6',
  ]);
  const [joinCodeInput, setJoinCodeInput] = useState('');

  // Persistence & Dictionary
  const [settings, setSettings] = useState<WordsSettings>(() => loadSettings());
  const [savedLocal, setSavedLocal] = useState<SavedLocalWordsGame | null>(() =>
    loadSavedLocalWords()
  );
  const [savedSeats, setSavedSeats] = useState<SavedOnlineWordsSeat[]>(() =>
    loadSavedOnlineWordsSeats()
  );
  const [dict, setDict] = useState<Set<string> | null>(null);
  const [dictLoading, setDictLoading] = useState(false);

  // Active Match State
  const [board, setBoard] = useState<BoardMap>({});
  const [players, setPlayers] = useState<WordsPlayerInfo[]>([]);
  const [racks, setRacks] = useState<string[][]>([]); // local/bot holds all racks; online holds your rack at [yourSeatIndex]
  const [bag, setBag] = useState<string[]>([]);
  const [bagCount, setBagCount] = useState<number>(0);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [consecutivePasses, setConsecutivePasses] = useState<number>(0);
  const [history, setHistory] = useState<WordsMoveRecord[]>([]);
  const [yourSeatIndex, setYourSeatIndex] = useState<number>(0);
  const [recentKeys, setRecentKeys] = useState<Set<string>>(new Set());

  // Placement & Board Camera
  const [selectedRackIdx, setSelectedRackIdx] = useState<number | null>(null);
  const [pending, setPending] = useState<PendingTile[]>([]);
  const [blankTarget, setBlankTarget] = useState<{ x: number; y: number; rackIndex: number } | null>(
    null
  );
  const [zoom, setZoom] = useState<number>(1);
  const [botThinking, setBotThinking] = useState(false);
  const [passCurtainPlayer, setPassCurtainPlayer] = useState<string | null>(null);

  // Online Multi-Seat State
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineConnected, setOnlineConnected] = useState(false);
  const [onlineMatch, setOnlineMatch] = useState<OnlineWordsMatchState | null>(null);
  const [mySeatCode, setMySeatCode] = useState<string | null>(null);
  const [roomSeats, setRoomSeats] = useState<SeatInvite[]>([]);
  const [showCodesModal, setShowCodesModal] = useState(false);

  // Modals & UI Helpers
  const [showHistory, setShowHistory] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapPicked, setSwapPicked] = useState<number[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [victory, setVictory] = useState<{
    winnerName: string;
    winnerScore: number;
    awardId: GadgetId;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Load English dictionary asynchronously on mount
  useEffect(() => {
    setDictLoading(true);
    loadDictionary()
      .then((d) => setDict(d))
      .catch(() => {})
      .finally(() => setDictLoading(false));
  }, []);

  // Sync shared venue theme (Mansion Carpet / Museum Marble / Vault Steel)
  useEffect(() => {
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(venueTheme);
  }, [venueTheme]);

  const updateSetting = useCallback(
    <K extends keyof WordsSettings>(key: K, val: WordsSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: val };
        saveSettings(next);
        return next;
      });
    },
    []
  );

  // Compute dynamic infinite board grid bounds
  const bounds = useMemo(() => getBoardBounds(board, pending, 3), [board, pending]);
  const cols = bounds.maxX - bounds.minX + 1;
  const rows = bounds.maxY - bounds.minY + 1;
  const tilePx = Math.round(42 * zoom);

  // Smoothly scroll viewport to center on coordinate (tx, ty)
  const centerOnCoord = useCallback(
    (tx: number, ty: number, smooth = true) => {
      const el = scrollRef.current;
      if (!el) return;
      const cellStep = tilePx + 3;
      const gx = (tx - bounds.minX) * cellStep + cellStep / 2 + 20;
      const gy = (ty - bounds.minY) * cellStep + cellStep / 2 + 20;
      el.scrollTo({
        left: Math.max(0, gx - el.clientWidth / 2),
        top: Math.max(0, gy - el.clientHeight / 2),
        behavior: smooth ? 'smooth' : 'auto',
      });
    },
    [bounds.minX, bounds.minY, tilePx]
  );

  // Center on (0,0) when entering a match
  useEffect(() => {
    if (screen !== 'playing') return;
    const t = window.setTimeout(() => centerOnCoord(0, 0, false), 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // Active rack for the current viewing player
  const activeRackIndex = mode === 'local' ? turnIndex : yourSeatIndex;
  const currentRack = racks[activeRackIndex] || [];
  const usedRackIndices = useMemo(() => new Set(pending.map((p) => p.rackIndex)), [pending]);

  const isMyTurn = useMemo(() => {
    if (victory) return false;
    if (mode === 'local') return !passCurtainPlayer;
    return turnIndex === yourSeatIndex;
  }, [victory, mode, passCurtainPlayer, turnIndex, yourSeatIndex]);

  // Live evaluation of tentative tiles
  const evaluation = useMemo(() => {
    if (pending.length === 0) return null;
    return evaluatePlacement(board, pending, dict, settings.strictDictionary);
  }, [board, pending, dict, settings.strictDictionary]);

  // Apply remote Supabase update
  const applyRemoteUpdate = useCallback(
    (incoming: OnlineWordsMatchState) => {
      setOnlineMatch((prev) => {
        const changed = !prev || incoming.move_count !== prev.move_count || incoming.status !== prev.status;
        if (changed) {
          setBoard(incoming.board_json || {});
          setPlayers(incoming.players_json || []);
          setBagCount(incoming.bag_count ?? 0);
          setTurnIndex(incoming.turn_index ?? 0);
          setConsecutivePasses(incoming.consecutive_passes ?? 0);
          setHistory(incoming.history_json || []);
          if (incoming.theme) setVenueTheme(incoming.theme);

          const latest = incoming.history_json?.[incoming.history_json.length - 1];
          if (latest && latest.type === 'play' && prev && incoming.move_count > prev.move_count) {
            playWordScored(settings.soundEnabled, latest.score >= 25);
            if (typeof latest.anchorX === 'number' && typeof latest.anchorY === 'number') {
              centerOnCoord(latest.anchorX, latest.anchorY, true);
            }
          }

          if (incoming.status === 'finished') {
            const sorted = [...(incoming.players_json || [])].sort((a, b) => b.score - a.score);
            const top = sorted[0];
            if (top) {
              setVictory({
                winnerName: top.name,
                winnerScore: top.score,
                awardId: randomAward(),
              });
            }
          }
        }
        return incoming;
      });
    },
    [settings.soundEnabled, centerOnCoord]
  );

  // Auto-join from invite URL (?code=W7K3-P2M4)
  useEffect(() => {
    const code = readWordsCodeFromUrl();
    if (!code || !supabaseReady) return;
    setJoinCodeInput(code);
    void (async () => {
      try {
        setOnlineBusy(true);
        const joined = await joinOnlineWordsByCode(code);
        setMode('online');
        setOnlineMatch(joined.match);
        setBoard(joined.match.board_json || {});
        setPlayers(joined.match.players_json || []);
        setBagCount(joined.match.bag_count ?? 0);
        setTurnIndex(joined.match.turn_index ?? 0);
        setHistory(joined.match.history_json || []);
        setVenueTheme(joined.match.theme || 'theme-museum');
        setYourSeatIndex(joined.yourSeatIndex);
        setMySeatCode(joined.seatCode);
        const nextRacks: string[][] = [];
        nextRacks[joined.yourSeatIndex] = joined.yourRack;
        setRacks(nextRacks);
        setRoomSeats([]);
        setPending([]);
        setSelectedRackIdx(null);
        setVictory(null);
        const pName =
          joined.match.players_json?.[joined.yourSeatIndex]?.name ||
          `Player ${joined.yourSeatIndex + 1}`;
        setSavedSeats(
          rememberOnlineWordsSeat({
            roomCode: joined.match.room_code,
            seatCode: joined.seatCode,
            seatIndex: joined.yourSeatIndex,
            playerName: pName,
            updatedAt: Date.now(),
          })
        );
        setScreen('playing');
        showToast(`Joined Room ${joined.match.room_code} as ${pName}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not join room code.');
      } finally {
        setOnlineBusy(false);
      }
    })();
  }, [supabaseReady, showToast]);

  // Supabase Realtime subscription + iPhone Safari visibility resync
  useEffect(() => {
    if (screen !== 'playing' || mode !== 'online' || !onlineMatch || !mySeatCode) return;

    const unsub = subscribeToOnlineWordsMatch(
      onlineMatch.room_code,
      applyRemoteUpdate,
      setOnlineConnected
    );

    const onVis = () => {
      if (document.visibilityState === 'visible' && mySeatCode) {
        joinOnlineWordsByCode(mySeatCode)
          .then((res) => {
            applyRemoteUpdate(res.match);
            setRacks((prev) => {
              const copy = [...prev];
              copy[res.yourSeatIndex] = res.yourRack;
              return copy;
            });
          })
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [screen, mode, onlineMatch?.room_code, mySeatCode, applyRemoteUpdate]);

  // Persist local/bot game automatically
  const persistLocalSnapshot = useCallback(
    (
      nextBoard: BoardMap,
      nextPlayers: WordsPlayerInfo[],
      nextRacks: string[][],
      nextBag: string[],
      nextTurn: number,
      nextPasses: number,
      nextHistory: WordsMoveRecord[],
      finished: boolean
    ) => {
      if (mode === 'online') return;
      if (finished) {
        saveLocalWords(null);
        setSavedLocal(null);
        return;
      }
      const snap: SavedLocalWordsGame = {
        mode,
        difficulty: botDifficulty,
        theme: venueTheme,
        board: nextBoard,
        players: nextPlayers,
        racks: nextRacks,
        bag: nextBag,
        turnIndex: nextTurn,
        consecutivePasses: nextPasses,
        history: nextHistory,
        updatedAt: Date.now(),
      };
      saveLocalWords(snap);
      setSavedLocal(snap);
    },
    [mode, botDifficulty, venueTheme]
  );

  // Start Solo vs Vault Bot
  const startBotMatch = (diff: WordsBotDifficulty) => {
    unlockAudio();
    const theme = WORDS_BOT_LEVELS[diff].themeClass;
    let freshBag = createTileBag(2);
    const d0 = drawBalancedOpeningRack(freshBag, RACK_SIZE);
    freshBag = d0.remaining;
    const d1 = drawBalancedOpeningRack(freshBag, RACK_SIZE);
    freshBag = d1.remaining;

    const initPlayers: WordsPlayerInfo[] = [
      { name: 'You', score: 0, seatIndex: 0 },
      { name: WORDS_BOT_LEVELS[diff].name, score: 0, seatIndex: 1 },
    ];
    const initRacks = [d0.drawn, d1.drawn];

    setMode('bot');
    setBotDifficulty(diff);
    setVenueTheme(theme);
    setBoard({});
    setPlayers(initPlayers);
    setRacks(initRacks);
    setBag(freshBag);
    setBagCount(freshBag.length);
    setTurnIndex(0);
    setYourSeatIndex(0);
    setConsecutivePasses(0);
    setHistory([]);
    setPending([]);
    setSelectedRackIdx(null);
    setRecentKeys(new Set());
    setPassCurtainPlayer(null);
    setOnlineMatch(null);
    setMySeatCode(null);
    setVictory(null);
    saveLocalWords({
      mode: 'bot',
      difficulty: diff,
      theme,
      board: {},
      players: initPlayers,
      racks: initRacks,
      bag: freshBag,
      turnIndex: 0,
      consecutivePasses: 0,
      history: [],
      updatedAt: Date.now(),
    });
    setSavedLocal(loadSavedLocalWords());
    setScreen('playing');
  };

  // Start Pass & Play Local (2 to 6 players!)
  const startLocalMatch = () => {
    unlockAudio();
    let freshBag = createTileBag(playerCount);
    const initPlayers: WordsPlayerInfo[] = [];
    const initRacks: string[][] = [];
    for (let i = 0; i < playerCount; i++) {
      const d = drawBalancedOpeningRack(freshBag, RACK_SIZE);
      freshBag = d.remaining;
      initRacks.push(d.drawn);
      initPlayers.push({
        name: customNames[i]?.trim() || `Player ${i + 1}`,
        score: 0,
        seatIndex: i,
      });
    }

    setMode('local');
    setBoard({});
    setPlayers(initPlayers);
    setRacks(initRacks);
    setBag(freshBag);
    setBagCount(freshBag.length);
    setTurnIndex(0);
    setYourSeatIndex(0);
    setConsecutivePasses(0);
    setHistory([]);
    setPending([]);
    setSelectedRackIdx(null);
    setRecentKeys(new Set());
    setPassCurtainPlayer(null);
    setOnlineMatch(null);
    setMySeatCode(null);
    setVictory(null);
    saveLocalWords({
      mode: 'local',
      difficulty: botDifficulty,
      theme: venueTheme,
      board: {},
      players: initPlayers,
      racks: initRacks,
      bag: freshBag,
      turnIndex: 0,
      consecutivePasses: 0,
      history: [],
      updatedAt: Date.now(),
    });
    setSavedLocal(loadSavedLocalWords());
    setScreen('playing');
  };

  const resumeSavedLocal = () => {
    if (!savedLocal) return;
    unlockAudio();
    setMode(savedLocal.mode);
    setBotDifficulty(savedLocal.difficulty);
    setVenueTheme(savedLocal.theme || 'theme-museum');
    setBoard(savedLocal.board || {});
    setPlayers(savedLocal.players);
    setRacks(savedLocal.racks);
    setBag(savedLocal.bag);
    setBagCount(savedLocal.bag.length);
    setTurnIndex(savedLocal.turnIndex);
    setYourSeatIndex(0);
    setConsecutivePasses(savedLocal.consecutivePasses || 0);
    setHistory(savedLocal.history || []);
    setPending([]);
    setSelectedRackIdx(null);
    setRecentKeys(new Set());
    setPassCurtainPlayer(null);
    setVictory(null);
    setScreen('playing');
  };

  // Create Online 2–6 Player Room on Supabase
  const handleCreateOnlineRoom = async () => {
    unlockAudio();
    if (!supabaseReady) {
      showToast('Connect Supabase secrets first to host online rooms.');
      return;
    }
    try {
      setOnlineBusy(true);
      const names = Array.from({ length: playerCount }, (_, i) =>
        customNames[i]?.trim() || `Player ${i + 1}`
      );
      const created = await createOnlineWordsMatch(names, venueTheme);
      setMode('online');
      setOnlineMatch(created.match);
      setBoard(created.match.board_json || {});
      setPlayers(created.match.players_json || []);
      setBagCount(created.match.bag_count ?? 0);
      setTurnIndex(0);
      setConsecutivePasses(0);
      setHistory([]);
      setYourSeatIndex(0);
      setMySeatCode(created.seats[0].seatCode);
      setRoomSeats(created.seats);
      setRacks([created.yourRack]);
      setPending([]);
      setSelectedRackIdx(null);
      setVictory(null);
      setSavedSeats(
        rememberOnlineWordsSeat({
          roomCode: created.match.room_code,
          seatCode: created.seats[0].seatCode,
          seatIndex: 0,
          playerName: names[0],
          allSeatCodes: created.seats,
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

  const handleJoinOnlineCode = async (
    rawCode: string,
    knownSeats?: { seatIndex: number; playerName: string; seatCode: string }[]
  ) => {
    unlockAudio();
    if (!supabaseReady) {
      showToast('Supabase keys not configured.');
      return;
    }
    try {
      setOnlineBusy(true);
      const joined = await joinOnlineWordsByCode(rawCode);
      setMode('online');
      setOnlineMatch(joined.match);
      setBoard(joined.match.board_json || {});
      setPlayers(joined.match.players_json || []);
      setBagCount(joined.match.bag_count ?? 0);
      setTurnIndex(joined.match.turn_index ?? 0);
      setConsecutivePasses(joined.match.consecutive_passes ?? 0);
      setHistory(joined.match.history_json || []);
      setVenueTheme(joined.match.theme || 'theme-museum');
      setYourSeatIndex(joined.yourSeatIndex);
      setMySeatCode(joined.seatCode);
      setRoomSeats(knownSeats || []);
      const nextRacks: string[][] = [];
      nextRacks[joined.yourSeatIndex] = joined.yourRack;
      setRacks(nextRacks);
      setPending([]);
      setSelectedRackIdx(null);
      setVictory(null);
      const pName =
        joined.match.players_json?.[joined.yourSeatIndex]?.name ||
        `Player ${joined.yourSeatIndex + 1}`;
      setSavedSeats(
        rememberOnlineWordsSeat({
          roomCode: joined.match.room_code,
          seatCode: joined.seatCode,
          seatIndex: joined.yourSeatIndex,
          playerName: pName,
          allSeatCodes: knownSeats,
          updatedAt: Date.now(),
        })
      );
      setScreen('playing');
      showToast(`Connected as ${pName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid seat code.');
    } finally {
      setOnlineBusy(false);
    }
  };

  // Vault Bot automatic turn in Solo mode
  useEffect(() => {
    if (screen !== 'playing' || mode !== 'bot' || victory) return;
    if (turnIndex !== 1) return;
    if (!dict) return;

    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const botRack = racks[1] || [];
      const move = pickBotWordMove(board, botRack, dict, botDifficulty);

      if (move) {
        const nextBoard: BoardMap = { ...board };
        const moveId = history.length + 1;
        const newKeys = new Set<string>();
        const usedIdx = new Set<number>();

        for (const p of move.placements) {
          const k = coordKey(p.x, p.y);
          nextBoard[k] = {
            letter: p.letter,
            isBlank: p.isBlank,
            points: p.points,
            playerIndex: 1,
            moveId,
          };
          newKeys.add(k);
          usedIdx.add(p.rackIndex);
        }

        const remainingRack = botRack.filter((_, idx) => !usedIdx.has(idx));
        const drawn = drawTiles(bag, RACK_SIZE - remainingRack.length);
        const refilledRack = [...remainingRack, ...drawn.drawn];
        const nextRacks = [racks[0], refilledRack];
        const nextPlayers = players.map((pl, idx) =>
          idx === 1 ? { ...pl, score: pl.score + move.score } : pl
        );
        const anchor = move.placements[0];
        const rec: WordsMoveRecord = {
          moveId,
          playerIndex: 1,
          playerName: players[1]?.name || 'Vault Bot',
          type: 'play',
          words: move.words,
          score: move.score,
          anchorX: anchor.x,
          anchorY: anchor.y,
        };
        const nextHistory = [...history, rec];
        const finished = drawn.remaining.length === 0 && refilledRack.length === 0;

        setBoard(nextBoard);
        setPlayers(nextPlayers);
        setRacks(nextRacks);
        setBag(drawn.remaining);
        setBagCount(drawn.remaining.length);
        setHistory(nextHistory);
        setConsecutivePasses(0);
        setRecentKeys(newKeys);
        setTurnIndex(0);
        setBotThinking(false);
        playWordScored(settings.soundEnabled, move.score >= 22);
        centerOnCoord(anchor.x, anchor.y, true);
        showToast(`${players[1]?.name} played ${move.words[0]} (+${move.score})`);
        persistLocalSnapshot(
          nextBoard,
          nextPlayers,
          nextRacks,
          drawn.remaining,
          0,
          0,
          nextHistory,
          finished
        );

        if (finished) {
          const sorted = [...nextPlayers].sort((a, b) => b.score - a.score);
          setVictory({
            winnerName: sorted[0].name,
            winnerScore: sorted[0].score,
            awardId: randomAward(),
          });
        }
      } else {
        // Bot passes cleanly
        const moveId = history.length + 1;
        const nextPasses = consecutivePasses + 1;
        const rec: WordsMoveRecord = {
          moveId,
          playerIndex: 1,
          playerName: players[1]?.name || 'Vault Bot',
          type: 'pass',
          words: [],
          score: 0,
        };
        const nextHistory = [...history, rec];
        const finished = nextPasses >= 4;

        setConsecutivePasses(nextPasses);
        setHistory(nextHistory);
        setTurnIndex(0);
        setBotThinking(false);
        showToast(`${players[1]?.name} passed`);
        persistLocalSnapshot(board, players, racks, bag, 0, nextPasses, nextHistory, finished);

        if (finished) {
          const sorted = [...players].sort((a, b) => b.score - a.score);
          setVictory({
            winnerName: sorted[0].name,
            winnerScore: sorted[0].score,
            awardId: randomAward(),
          });
        }
      }
    }, 950);

    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
  }, [
    screen,
    mode,
    victory,
    turnIndex,
    dict,
    racks,
    board,
    botDifficulty,
    history,
    bag,
    players,
    consecutivePasses,
    settings.soundEnabled,
    centerOnCoord,
    showToast,
    persistLocalSnapshot,
  ]);

  // Tap a square on the infinite board
  const handleCellTap = (x: number, y: number) => {
    if (dragStateRef.current.moved) return;
    unlockAudio();
    if (!isMyTurn || botThinking) {
      if (mode === 'online' && !victory) {
        showToast(`Waiting for ${players[turnIndex]?.name || 'next player'}…`);
      }
      return;
    }

    const key = coordKey(x, y);
    if (board[key]) return;

    // Tapping a pending tile returns it to rack
    const existingPendingIdx = pending.findIndex((p) => p.x === x && p.y === y);
    if (existingPendingIdx !== -1) {
      const removed = pending[existingPendingIdx];
      setPending((prev) => prev.filter((_, idx) => idx !== existingPendingIdx));
      setSelectedRackIdx(removed.rackIndex);
      playTileTap(settings.soundEnabled);
      return;
    }

    // Place currently selected rack tile (or auto-pick first unused rack tile!)
    let targetRackIdx = selectedRackIdx;
    if (targetRackIdx === null || usedRackIndices.has(targetRackIdx)) {
      targetRackIdx = currentRack.findIndex((_, idx) => !usedRackIndices.has(idx));
    }
    if (targetRackIdx === -1 || targetRackIdx === null) return;

    const rawLetter = currentRack[targetRackIdx];
    if (!rawLetter) return;

    if (rawLetter === '?') {
      setBlankTarget({ x, y, rackIndex: targetRackIdx });
      playTileTap(settings.soundEnabled);
      return;
    }

    const placed: PendingTile = {
      x,
      y,
      rackIndex: targetRackIdx,
      letter: rawLetter,
      isBlank: false,
      points: getPointsForTile(rawLetter, false),
    };
    const nextPending = [...pending, placed];
    setPending(nextPending);
    playTilePlace(settings.soundEnabled);

    // Auto-select next available tile in rack for smooth rapid word entry
    const nextUsed = new Set(nextPending.map((p) => p.rackIndex));
    const nextAvail = currentRack.findIndex((_, idx) => !nextUsed.has(idx));
    setSelectedRackIdx(nextAvail === -1 ? null : nextAvail);
  };

  // Pick letter A–Z for a Wild Blank '?' tile
  const handlePickBlankLetter = (letter: string) => {
    if (!blankTarget) return;
    const placed: PendingTile = {
      x: blankTarget.x,
      y: blankTarget.y,
      rackIndex: blankTarget.rackIndex,
      letter,
      isBlank: true,
      points: 0,
    };
    const nextPending = [...pending, placed];
    setPending(nextPending);
    setBlankTarget(null);
    playTilePlace(settings.soundEnabled);
    const nextUsed = new Set(nextPending.map((p) => p.rackIndex));
    const nextAvail = currentRack.findIndex((_, idx) => !nextUsed.has(idx));
    setSelectedRackIdx(nextAvail === -1 ? null : nextAvail);
  };

  // Commit valid word move
  const handlePlayWord = async () => {
    unlockAudio();
    if (!isMyTurn || !evaluation || !evaluation.valid) {
      playInvalidBuzz(settings.soundEnabled);
      if (evaluation?.reason) showToast(evaluation.reason);
      return;
    }

    const activePlayer = players[turnIndex];
    const moveId = history.length + 1;
    const nextBoard: BoardMap = { ...board };
    const newKeys = new Set<string>();

    for (const p of pending) {
      const k = coordKey(p.x, p.y);
      nextBoard[k] = {
        letter: p.letter,
        isBlank: p.isBlank,
        points: p.points,
        playerIndex: turnIndex,
        moveId,
      };
      newKeys.add(k);
    }

    const remainingRack = currentRack.filter((_, idx) => !usedRackIndices.has(idx));
    const anchor = pending[0];
    const moveRec: WordsMoveRecord = {
      moveId,
      playerIndex: turnIndex,
      playerName: activePlayer?.name || `Player ${turnIndex + 1}`,
      type: 'play',
      words: evaluation.words.map((w) => w.word),
      score: evaluation.totalScore,
      anchorX: anchor.x,
      anchorY: anchor.y,
    };

    if (mode === 'online' && mySeatCode && onlineMatch) {
      try {
        setOnlineBusy(true);
        const res = await submitOnlineWordsMove({
          seatCode: mySeatCode,
          expectedMoveCount: onlineMatch.move_count,
          nextBoard,
          remainingRack,
          scoreDelta: evaluation.totalScore,
          moveRecord: moveRec,
        });
        setPending([]);
        setSelectedRackIdx(null);
        setRecentKeys(newKeys);
        setRacks((prev) => {
          const copy = [...prev];
          copy[yourSeatIndex] = res.yourRack;
          return copy;
        });
        applyRemoteUpdate(res.match);
        playWordScored(settings.soundEnabled, evaluation.totalScore >= 25);
        showToast(`Played ${moveRec.words.join(' + ')} (+${evaluation.totalScore} pts)`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Sync conflict — refreshing');
        joinOnlineWordsByCode(mySeatCode)
          .then((r) => {
            applyRemoteUpdate(r.match);
            setRacks((prev) => {
              const copy = [...prev];
              copy[r.yourSeatIndex] = r.yourRack;
              return copy;
            });
          })
          .catch(() => {});
      } finally {
        setOnlineBusy(false);
      }
      return;
    }

    // Local / Solo Bot commit
    const drawn = drawTiles(bag, RACK_SIZE - remainingRack.length);
    const refilledRack = [...remainingRack, ...drawn.drawn];
    const nextRacks = racks.map((r, idx) => (idx === turnIndex ? refilledRack : r));
    const nextPlayers = players.map((pl, idx) =>
      idx === turnIndex ? { ...pl, score: pl.score + evaluation.totalScore } : pl
    );
    const nextTurn = (turnIndex + 1) % players.length;
    const nextHistory = [...history, moveRec];
    const finished = drawn.remaining.length === 0 && refilledRack.length === 0;

    setBoard(nextBoard);
    setPlayers(nextPlayers);
    setRacks(nextRacks);
    setBag(drawn.remaining);
    setBagCount(drawn.remaining.length);
    setHistory(nextHistory);
    setConsecutivePasses(0);
    setPending([]);
    setSelectedRackIdx(null);
    setRecentKeys(newKeys);
    setTurnIndex(nextTurn);
    playWordScored(settings.soundEnabled, evaluation.totalScore >= 25);
    showToast(`+${evaluation.totalScore} pts — ${moveRec.words.join(' + ')}`);
    persistLocalSnapshot(
      nextBoard,
      nextPlayers,
      nextRacks,
      drawn.remaining,
      nextTurn,
      0,
      nextHistory,
      finished
    );

    if (finished) {
      const sorted = [...nextPlayers].sort((a, b) => b.score - a.score);
      setVictory({
        winnerName: sorted[0].name,
        winnerScore: sorted[0].score,
        awardId: randomAward(),
      });
    } else if (mode === 'local') {
      setPassCurtainPlayer(nextPlayers[nextTurn].name);
    }
  };

  // Pass turn
  const handlePassTurn = async () => {
    setShowSwapModal(false);
    setPending([]);
    setSelectedRackIdx(null);

    if (mode === 'online' && mySeatCode && onlineMatch) {
      try {
        setOnlineBusy(true);
        const updated = await passOnlineWordsTurn(mySeatCode, onlineMatch.move_count);
        applyRemoteUpdate(updated);
        showToast('Turn passed');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not pass turn.');
      } finally {
        setOnlineBusy(false);
      }
      return;
    }

    const moveId = history.length + 1;
    const nextPasses = consecutivePasses + 1;
    const nextTurn = (turnIndex + 1) % players.length;
    const rec: WordsMoveRecord = {
      moveId,
      playerIndex: turnIndex,
      playerName: players[turnIndex]?.name || `Player ${turnIndex + 1}`,
      type: 'pass',
      words: [],
      score: 0,
    };
    const nextHistory = [...history, rec];
    const finished = nextPasses >= players.length * 2;

    setConsecutivePasses(nextPasses);
    setHistory(nextHistory);
    setTurnIndex(nextTurn);
    persistLocalSnapshot(board, players, racks, bag, nextTurn, nextPasses, nextHistory, finished);
    showToast('Turn passed');

    if (finished) {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      setVictory({
        winnerName: sorted[0].name,
        winnerScore: sorted[0].score,
        awardId: randomAward(),
      });
    } else if (mode === 'local') {
      setPassCurtainPlayer(players[nextTurn].name);
    }
  };

  // Swap selected tiles with bag
  const handleConfirmSwap = async () => {
    if (swapPicked.length === 0) return;
    setShowSwapModal(false);
    setPending([]);
    setSelectedRackIdx(null);

    if (mode === 'online' && mySeatCode && onlineMatch) {
      try {
        setOnlineBusy(true);
        const res = await swapOnlineWordsTiles(mySeatCode, onlineMatch.move_count, swapPicked);
        setRacks((prev) => {
          const copy = [...prev];
          copy[yourSeatIndex] = res.yourRack;
          return copy;
        });
        applyRemoteUpdate(res.match);
        setSwapPicked([]);
        showToast(`Swapped ${swapPicked.length} tile(s)`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not swap tiles.');
      } finally {
        setOnlineBusy(false);
      }
      return;
    }

    if (bag.length < swapPicked.length) {
      showToast('Not enough tiles left in bag');
      return;
    }

    const pickedSet = new Set(swapPicked);
    const kept = currentRack.filter((_, idx) => !pickedSet.has(idx));
    const returned = currentRack.filter((_, idx) => pickedSet.has(idx));
    const drawn = drawTiles(bag, swapPicked.length);
    const nextBag = shuffleArray([...drawn.remaining, ...returned]);
    const nextRacks = racks.map((r, idx) => (idx === turnIndex ? [...kept, ...drawn.drawn] : r));
    const nextTurn = (turnIndex + 1) % players.length;
    const rec: WordsMoveRecord = {
      moveId: history.length + 1,
      playerIndex: turnIndex,
      playerName: players[turnIndex]?.name || `Player ${turnIndex + 1}`,
      type: 'swap',
      words: [],
      score: 0,
    };
    const nextHistory = [...history, rec];

    setRacks(nextRacks);
    setBag(nextBag);
    setBagCount(nextBag.length);
    setHistory(nextHistory);
    setConsecutivePasses(0);
    setTurnIndex(nextTurn);
    setSwapPicked([]);
    persistLocalSnapshot(board, players, nextRacks, nextBag, nextTurn, 0, nextHistory, false);
    showToast(`Swapped ${swapPicked.length} tile(s)`);
    if (mode === 'local') {
      setPassCurtainPlayer(players[nextTurn].name);
    }
  };

  // Shuffle current player's rack
  const handleShuffleRack = () => {
    if (pending.length > 0) setPending([]);
    setSelectedRackIdx(null);
    setRacks((prev) =>
      prev.map((r, idx) => (idx === activeRackIndex ? shuffleArray(r) : r))
    );
    playTileTap(settings.soundEnabled);
  };

  // Mouse drag-to-pan on desktop
  const onPointerDownBoard = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
  };

  const onPointerMoveBoard = (e: React.MouseEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    const el = scrollRef.current;
    if (!st.active || !el) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      st.moved = true;
      setIsDragging(true);
    }
    if (st.moved) {
      el.scrollLeft = st.scrollLeft - dx;
      el.scrollTop = st.scrollTop - dy;
    }
  };

  const onPointerUpBoard = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 30);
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

  const shareSeatInvite = async (seat: SeatInvite) => {
    const link = buildWordsInviteLink(seat.seatCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Swipe Words — Join My Match',
          text: `Join Swipe Words as ${seat.playerName}! Seat code: ${seat.seatCode}`,
          url: link,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await copyText(link, seat.seatCode);
  };

  const activePalette = PLAYER_PALETTES[activeRackIndex % PLAYER_PALETTES.length];

  return (
    <div className="app-shell">
      <LootDefs />
      {toast && <div className="w-toast">{toast}</div>}

      <div className="words-app">
        {screen === 'menu' ? (
          <div className="w-menu">
            <header className="w-hero">
              <div className="w-hero-tiles">
                {[
                  { ch: 'W', pts: 4, p: 0 },
                  { ch: 'O', pts: 1, p: 1 },
                  { ch: 'R', pts: 1, p: 2 },
                  { ch: 'D', pts: 2, p: 3 },
                  { ch: 'S', pts: 1, p: 4 },
                ].map((t, i) => (
                  <div
                    key={t.ch}
                    className="w-hero-tile"
                    style={{
                      background: PLAYER_PALETTES[t.p].tileBg,
                      color: PLAYER_PALETTES[t.p].tileInk,
                      border: `1.5px solid ${PLAYER_PALETTES[t.p].border}`,
                      animationDelay: `${-i * 1.4}s`,
                    }}
                  >
                    {t.ch}
                    <sub>{t.pts}</sub>
                  </div>
                ))}
              </div>
              <h1 className="w-title">SWIPE WORDS</h1>
              <p className="w-subtitle">Infinite Board • 2–6 Players</p>
            </header>

            {savedLocal && (
              <button className="w-btn gold" onClick={resumeSavedLocal}>
                <Play size={16} />
                Resume{' '}
                {savedLocal.mode === 'bot'
                  ? `vs. ${WORDS_BOT_LEVELS[savedLocal.difficulty].name}`
                  : `${savedLocal.players.length}-Player Local Match`}
              </button>
            )}

            {/* Online 2–6 Player Multi-Seat Lobby */}
            <section className="w-panel">
              <div className="w-panel-head">
                <span className="w-panel-title">
                  <Globe size={15} color="#4be8ff" />
                  Online Multiplayer (2–6P)
                </span>
                <span className={`w-pill ${supabaseReady ? 'live' : 'amber'}`}>
                  {supabaseReady ? 'Supabase Live' : 'Setup Needed'}
                </span>
              </div>
              <p className="w-copy-muted">
                No edges — the board grows infinitely in every direction! Every player gets their
                own personal seat code with a private rack.
              </p>

              {/* Player count picker */}
              <div className="w-count-row">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    className={`w-count-btn ${playerCount === n ? 'active' : ''}`}
                    onClick={() => setPlayerCount(n)}
                  >
                    {n}P
                  </button>
                ))}
              </div>

              {/* Venue selector (Mansion Carpet / Museum Marble / Vault Steel) */}
              <div className="w-venue-row">
                {(
                  [
                    { id: 'theme-mansion', label: 'Mansion • Carpet' },
                    { id: 'theme-museum', label: 'Museum • Marble' },
                    { id: 'theme-vault', label: 'Vault • Steel' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    className={`w-venue-btn ${venueTheme === v.id ? 'active' : ''}`}
                    onClick={() => setVenueTheme(v.id)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {/* Editable player names */}
              <div className="w-names-grid">
                {Array.from({ length: playerCount }, (_, idx) => (
                  <input
                    key={idx}
                    className="w-name-input"
                    style={{ borderColor: `${PLAYER_PALETTES[idx].border}66` }}
                    value={customNames[idx]}
                    maxLength={14}
                    placeholder={`Player ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className="w-btn primary"
                  disabled={onlineBusy}
                  onClick={handleCreateOnlineRoom}
                >
                  <KeyRound size={15} />
                  {onlineBusy ? 'Creating…' : `Create ${playerCount}P Online`}
                </button>
                <button className="w-btn" onClick={startLocalMatch}>
                  <Users size={15} />
                  Pass &amp; Play ({playerCount}P)
                </button>
              </div>

              <div className="w-join-row">
                <input
                  className="w-input"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Enter seat code (e.g. W7K3-P2M4)"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button
                  className="w-btn compact"
                  disabled={onlineBusy || !joinCodeInput.trim()}
                  onClick={() => handleJoinOnlineCode(joinCodeInput)}
                >
                  Join
                </button>
              </div>

              {savedSeats.length > 0 && (
                <div className="w-seat-list">
                  {savedSeats.map((s) => (
                    <div key={s.seatCode} className="w-seat-row">
                      <button
                        className="w-seat-btn"
                        onClick={() => handleJoinOnlineCode(s.seatCode, s.allSeatCodes)}
                      >
                        <span
                          className="w-seat-dot"
                          style={{
                            background: PLAYER_PALETTES[s.seatIndex % PLAYER_PALETTES.length].accent,
                          }}
                        />
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700 }}>
                            {s.seatCode}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            Room {s.roomCode} • {s.playerName}
                          </div>
                        </div>
                      </button>
                      <button
                        className="w-icon-btn"
                        aria-label="Remove saved seat"
                        onClick={() => setSavedSeats(removeOnlineWordsSeat(s.seatCode))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Solo vs Vault Bot */}
            <section className="w-panel">
              <div className="w-panel-head">
                <span className="w-panel-title">
                  <Swords size={15} color="#ffb703" />
                  Solo vs. Vault Bot
                </span>
                <span className="w-pill">
                  {dictLoading ? 'Loading Dictionary…' : '275k Words Ready'}
                </span>
              </div>
              <div className="w-diff-grid">
                {(['mansion', 'museum', 'vault'] as WordsBotDifficulty[]).map((diff) => {
                  const meta = WORDS_BOT_LEVELS[diff];
                  return (
                    <button
                      key={diff}
                      className="w-diff-card"
                      onClick={() => startBotMatch(diff)}
                    >
                      <span className="w-diff-name">{meta.name.split(' ')[0]}</span>
                      <span className="w-diff-sub">
                        {diff === 'mansion' ? 'Carpet • Easy' : diff === 'museum' ? 'Marble • Med' : 'Steel • Hard'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <nav className="w-suite-links" aria-label="Swipe Games Suite">
              <a className="w-suite-link" href="../tetroids/">
                Swipe Tetroids
              </a>
              <a className="w-suite-link" href="../chess/">
                Swipe Chess
              </a>
              <a className="w-suite-link" href="../sudoku/">
                Swipe Sudoku
              </a>
              <a className="w-suite-link" href="../heist/">
                SWIPE Heist
              </a>
              <a className="w-suite-link" href="../">
                Swipe Royale
              </a>
            </nav>
          </div>
        ) : (
          <>
            {/* Top HUD */}
            <header className="w-topbar">
              <button
                className="w-icon-btn"
                aria-label="Back to menu"
                onClick={() => {
                  setVictory(null);
                  setPending([]);
                  setScreen('menu');
                }}
              >
                <Home size={17} />
              </button>

              <div className="w-topbar-center">
                <div className="w-mode-label">
                  {mode === 'online'
                    ? `ROOM ${onlineMatch?.room_code || ''} • INFINITE BOARD`
                    : mode === 'bot'
                    ? `SOLO • ${WORDS_BOT_LEVELS[botDifficulty].name}`
                    : `PASS & PLAY • ${players.length} PLAYERS`}
                </div>
                <div className="w-bag-line">
                  {mode === 'online' && (
                    <span className={`w-pill ${onlineConnected ? 'live' : 'amber'}`}>
                      {onlineConnected ? 'LIVE' : 'SYNC'}
                    </span>
                  )}
                  <span>
                    {botThinking
                      ? `${players[1]?.name} finding word…`
                      : `${
                          players[turnIndex]?.name?.trim().toLowerCase() === 'you'
                            ? 'Your Turn'
                            : `${players[turnIndex]?.name || 'Player'}'s Turn`
                        } • Bag: ${bagCount}`}
                  </span>
                </div>
              </div>

              <div className="w-topbar-actions">
                {mode === 'online' && (
                  <button
                    className="w-icon-btn"
                    aria-label="Room codes"
                    onClick={() => setShowCodesModal(true)}
                  >
                    <KeyRound size={16} />
                  </button>
                )}
                <button
                  className="w-icon-btn"
                  aria-label="How to play"
                  onClick={() => setShowGuide(true)}
                >
                  <HelpCircle size={16} />
                </button>
                <button
                  className="w-icon-btn"
                  aria-label="Toggle sound"
                  onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
                >
                  {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button
                  className="w-icon-btn"
                  aria-label="Settings"
                  onClick={() => setShowSettings(true)}
                >
                  <Settings size={16} />
                </button>
              </div>
            </header>

            {/* 2–6 Player Scoreboard */}
            <div className="w-scoreboard">
              {players.map((pl, idx) => {
                const pal = PLAYER_PALETTES[idx % PLAYER_PALETTES.length];
                const active = !victory && turnIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`w-score-chip ${active ? 'active' : ''}`}
                    style={
                      active
                        ? {
                            borderColor: pal.accent,
                            boxShadow: `0 0 12px ${pal.soft}`,
                          }
                        : undefined
                    }
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <span className="w-seat-dot" style={{ background: pal.accent }} />
                      <span className="w-score-name">{pl.name}</span>
                    </div>
                    <span className="w-score-pts">{pl.score}</span>
                  </div>
                );
              })}
            </div>

            {/* Infinite Expanding Board Viewport */}
            <main className="w-board-shell">
              <div
                ref={scrollRef}
                className={`w-board-scroll ${isDragging ? 'dragging' : ''}`}
                onMouseDown={onPointerDownBoard}
                onMouseMove={onPointerMoveBoard}
                onMouseUp={onPointerUpBoard}
                onMouseLeave={onPointerUpBoard}
              >
                <div
                  className="w-board-grid"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, ${tilePx}px)`,
                    gridTemplateRows: `repeat(${rows}, ${tilePx}px)`,
                  }}
                >
                  {Array.from({ length: rows }, (_, rIdx) => {
                    const y = bounds.minY + rIdx;
                    return Array.from({ length: cols }, (_, cIdx) => {
                      const x = bounds.minX + cIdx;
                      const key = coordKey(x, y);
                      const placed = board[key];
                      const pend = pending.find((p) => p.x === x && p.y === y);
                      const bonus = getBonusAt(x, y);

                      const tilePal = placed
                        ? PLAYER_PALETTES[placed.playerIndex % PLAYER_PALETTES.length]
                        : activePalette;

                      return (
                        <button
                          key={key}
                          type="button"
                          className={`w-cell ${bonus ? `bonus-${bonus}` : ''}`}
                          style={{ width: tilePx, height: tilePx }}
                          onClick={() => handleCellTap(x, y)}
                        >
                          {!placed && !pend && bonus && (
                            <span className="w-bonus-tag">
                              {bonus === 'START' ? '★' : bonus}
                            </span>
                          )}

                          {placed && (
                            <span
                              className={`w-tile ${recentKeys.has(key) ? 'recent' : ''} ${
                                placed.isBlank ? 'blank' : ''
                              }`}
                              style={{
                                background: tilePal.tileBg,
                                color: tilePal.tileInk,
                                borderColor: tilePal.border,
                                fontSize: Math.round(tilePx * 0.52),
                              }}
                            >
                              <span className="w-tile-letter">{placed.letter}</span>
                              <span
                                className="w-tile-pts"
                                style={{ fontSize: Math.max(8, Math.round(tilePx * 0.22)) }}
                              >
                                {placed.points}
                              </span>
                            </span>
                          )}

                          {pend && (
                            <span
                              className={`w-tile pending ${pend.isBlank ? 'blank' : ''}`}
                              style={{
                                background: activePalette.tileBg,
                                color: activePalette.tileInk,
                                fontSize: Math.round(tilePx * 0.52),
                              }}
                            >
                              <span className="w-tile-letter">{pend.letter}</span>
                              <span
                                className="w-tile-pts"
                                style={{ fontSize: Math.max(8, Math.round(tilePx * 0.22)) }}
                              >
                                {pend.points}
                              </span>
                            </span>
                          )}
                        </button>
                      );
                    });
                  })}
                </div>
              </div>

              {/* Board Zoom + Center Floating Controls */}
              <div className="w-zoom-hud">
                <button
                  className="w-zoom-btn"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.68, +(z - 0.16).toFixed(2)))}
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  className="w-zoom-btn"
                  aria-label="Center board"
                  onClick={() => centerOnCoord(0, 0, true)}
                >
                  <Crosshair size={14} />
                </button>
                <button
                  className="w-zoom-btn"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.16).toFixed(2)))}
                >
                  <ZoomIn size={14} />
                </button>
              </div>
            </main>

            {/* Live Word Score & Validation Banner */}
            <div
              className={`w-eval-bar ${
                evaluation ? (evaluation.valid ? 'valid' : 'invalid') : ''
              }`}
            >
              {evaluation ? (
                evaluation.valid ? (
                  <>
                    <span>
                      ✓ {evaluation.words.map((w) => w.word).join(' + ')}
                      {evaluation.usedAllSeven ? ' ★ SWIPE +35!' : ''}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                      +{evaluation.totalScore} pts
                    </span>
                  </>
                ) : (
                  <span>{evaluation.reason}</span>
                )
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  {isMyTurn
                    ? 'Tap a rack letter, then tap any square on the infinite board'
                    : `Waiting for ${players[turnIndex]?.name || 'opponent'}…`}
                </span>
              )}
            </div>

            {/* 7-Tile Player Rack */}
            <div className="w-rack">
              {Array.from({ length: RACK_SIZE }, (_, idx) => {
                const letter = currentRack[idx];
                const isUsed = usedRackIndices.has(idx);
                const isSelected = selectedRackIdx === idx && !isUsed;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={[
                      'w-rack-slot',
                      !letter ? 'empty' : '',
                      isUsed ? 'used' : '',
                      isSelected ? 'selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      letter
                        ? {
                            background: activePalette.tileBg,
                            color: activePalette.tileInk,
                            borderColor: activePalette.border,
                          }
                        : undefined
                    }
                    onClick={() => {
                      if (!letter || isUsed) return;
                      unlockAudio();
                      setSelectedRackIdx((prev) => (prev === idx ? null : idx));
                      playTileTap(settings.soundEnabled);
                    }}
                  >
                    {letter === '?' ? '★' : letter || ''}
                    {letter && <span className="w-rack-pts">{getPointsForTile(letter)}</span>}
                  </button>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <footer className="w-actions">
              <button
                className="w-act-btn"
                disabled={pending.length === 0}
                onClick={() => {
                  setPending([]);
                  setSelectedRackIdx(null);
                  playTileTap(settings.soundEnabled);
                }}
              >
                <RotateCcw size={16} />
                <span>Recall</span>
              </button>

              <button className="w-act-btn" onClick={handleShuffleRack}>
                <Shuffle size={16} />
                <span>Shuffle</span>
              </button>

              <button
                className="w-act-btn"
                disabled={!isMyTurn || onlineBusy}
                onClick={() => {
                  setSwapPicked([]);
                  setShowSwapModal(true);
                }}
              >
                <ArrowLeftRight size={16} />
                <span>Swap</span>
              </button>

              <button className="w-act-btn" onClick={() => setShowHistory(true)}>
                <History size={16} />
                <span>History</span>
                {history.length > 0 && <span className="w-badge">{history.length}</span>}
              </button>

              <button
                className={`w-act-btn ${evaluation?.valid && isMyTurn ? 'play-ready' : ''}`}
                disabled={!isMyTurn || !evaluation?.valid || onlineBusy}
                onClick={handlePlayWord}
              >
                <Send size={16} />
                <span>{evaluation?.valid ? `Play +${evaluation.totalScore}` : 'Play'}</span>
              </button>
            </footer>
          </>
        )}
      </div>

      {/* Wild Blank '?' Letter Picker */}
      {blankTarget && (
        <div className="w-modal-backdrop" onClick={() => setBlankTarget(null)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Pick Wild Letter</h2>
              <button className="w-icon-btn" onClick={() => setBlankTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="w-az-grid">
              {ALPHABET.map((ch) => (
                <button
                  key={ch}
                  className="w-az-btn"
                  onClick={() => handlePickBlankLetter(ch)}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pass & Play Privacy Curtain */}
      {passCurtainPlayer && (
        <div className="w-modal-backdrop">
          <div className="w-modal" style={{ textAlign: 'center' }}>
            <h2 className="w-modal-title">Pass Device</h2>
            <p className="w-copy-muted">
              Hand the device to <strong>{passCurtainPlayer}</strong> so nobody peeks at their
              letters!
            </p>
            <button
              className="w-btn primary"
              onClick={() => {
                setPassCurtainPlayer(null);
                playTileTap(settings.soundEnabled);
              }}
            >
              I&apos;m {passCurtainPlayer} — Show My Rack
            </button>
          </div>
        </div>
      )}

      {/* Swap Tiles or Pass Turn Modal */}
      {showSwapModal && (
        <div className="w-modal-backdrop" onClick={() => setShowSwapModal(false)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Swap or Pass</h2>
              <button className="w-icon-btn" onClick={() => setShowSwapModal(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="w-copy-muted">
              Tap letters below to swap with the bag ({bagCount} tiles left), or pass your turn.
            </p>
            <div className="w-swap-rack">
              {currentRack.map((ch, idx) => {
                const picked = swapPicked.includes(idx);
                return (
                  <button
                    key={idx}
                    className={`w-swap-tile ${picked ? 'picked' : ''}`}
                    onClick={() =>
                      setSwapPicked((prev) =>
                        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                      )
                    }
                  >
                    {ch === '?' ? '★' : ch}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="w-btn primary"
                style={{ flex: 1 }}
                disabled={swapPicked.length === 0 || bagCount < swapPicked.length}
                onClick={handleConfirmSwap}
              >
                Swap {swapPicked.length > 0 ? `(${swapPicked.length})` : ''}
              </button>
              <button className="w-btn gold" onClick={handlePassTurn}>
                Pass Turn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move History Modal (All Modes — tap any word to jump board camera right to it!) */}
      {showHistory && (
        <div className="w-modal-backdrop" onClick={() => setShowHistory(false)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Word History ({history.length})</h2>
              <button className="w-icon-btn" onClick={() => setShowHistory(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="w-copy-muted">
              Tap any played word to pan the infinite board directly to where it was placed.
            </p>
            {history.length === 0 ? (
              <p className="w-copy-muted" style={{ textAlign: 'center', padding: '16px 0' }}>
                No moves played yet.
              </p>
            ) : (
              <div className="w-history-list">
                {[...history].reverse().map((m) => {
                  const pal = PLAYER_PALETTES[m.playerIndex % PLAYER_PALETTES.length];
                  return (
                    <button
                      key={m.moveId}
                      className="w-history-item"
                      onClick={() => {
                        if (typeof m.anchorX === 'number' && typeof m.anchorY === 'number') {
                          centerOnCoord(m.anchorX, m.anchorY, true);
                          setShowHistory(false);
                        }
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="w-seat-dot" style={{ background: pal.accent }} />
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 800 }}>
                            {m.type === 'play'
                              ? m.words.join(' + ')
                              : m.type === 'swap'
                              ? 'Swapped tiles'
                              : 'Passed turn'}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            #{m.moveId} • {m.playerName}
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 13,
                          fontWeight: 800,
                          color: m.score > 0 ? '#34d399' : 'var(--text-muted)',
                        }}
                      >
                        {m.score > 0 ? `+${m.score}` : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <button className="w-btn primary" onClick={() => setShowHistory(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Online Room Seat Codes Modal (2–6 players!) */}
      {showCodesModal && onlineMatch && mySeatCode && (
        <div className="w-modal-backdrop" onClick={() => setShowCodesModal(false)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Room {onlineMatch.room_code} Seats</h2>
              <button className="w-icon-btn" onClick={() => setShowCodesModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="w-code-card">
              <span className="w-pill">Your Personal Seat Code</span>
              <div className="w-code-big">{mySeatCode}</div>
              <p className="w-copy-muted">
                Enter this code on any phone or computer to switch devices and keep your private
                letter rack.
              </p>
              <button
                className="w-btn compact primary"
                onClick={() => copyText(mySeatCode, 'my-code')}
              >
                {copiedTag === 'my-code' ? <Check size={14} /> : <Copy size={14} />}
                Copy My Code
              </button>
            </div>

            {roomSeats.length > 1 && (
              <>
                <p className="w-copy-muted">
                  Send each friend their personal seat link or code below:
                </p>
                {roomSeats
                  .filter((s) => s.seatIndex !== yourSeatIndex)
                  .map((seat) => {
                    const pal = PLAYER_PALETTES[seat.seatIndex % PLAYER_PALETTES.length];
                    return (
                      <div
                        key={seat.seatCode}
                        className="w-code-card"
                        style={{ borderColor: `${pal.border}88` }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="w-seat-dot" style={{ background: pal.accent }} />
                          <strong style={{ fontSize: 13 }}>{seat.playerName}</strong>
                        </div>
                        <div className="w-code-big">{seat.seatCode}</div>
                        <div style={{ display: 'flex', gap: 7 }}>
                          <button
                            className="w-btn compact primary"
                            style={{ flex: 1 }}
                            onClick={() => shareSeatInvite(seat)}
                          >
                            <Share2 size={13} />
                            Share Link
                          </button>
                          <button
                            className="w-btn compact"
                            onClick={() => copyText(seat.seatCode, seat.seatCode)}
                          >
                            {copiedTag === seat.seatCode ? <Check size={13} /> : <Copy size={13} />}
                            Copy
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </>
            )}

            <button
              className="w-btn"
              onClick={() => {
                if (!mySeatCode) return;
                joinOnlineWordsByCode(mySeatCode)
                  .then((r) => {
                    applyRemoteUpdate(r.match);
                    setRacks((prev) => {
                      const copy = [...prev];
                      copy[r.yourSeatIndex] = r.yourRack;
                      return copy;
                    });
                    showToast('Synced latest board & rack');
                  })
                  .catch(() => {});
              }}
            >
              <RefreshCw size={14} />
              Sync Now
            </button>
          </div>
        </div>
      )}

      {/* Victory 3D Award Modal */}
      {victory && (
        <div className="w-modal-backdrop" onClick={() => setVictory(null)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Match Complete</h2>
              <button className="w-icon-btn" onClick={() => setVictory(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="w-award-stage">
              <div className="w-award-ring" />
              <GadgetIcon id={victory.awardId} className="w-award-svg" />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 19, fontWeight: 800 }}>
                {victory.winnerName.trim().toLowerCase() === 'you'
                  ? 'You Win!'
                  : `${victory.winnerName} Wins!`}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                Final Score: {victory.winnerScore} pts
              </div>
            </div>
            <button
              className="w-btn primary"
              onClick={() => {
                setVictory(null);
                setScreen('menu');
              }}
            >
              Back to Menu
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="w-modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">Settings</h2>
              <button className="w-icon-btn" onClick={() => setShowSettings(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="w-setting-row">
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>Sound Effects</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Tile clicks &amp; word score chimes
                </div>
              </div>
              <button
                className={`w-switch ${settings.soundEnabled ? 'on' : ''}`}
                onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
              />
            </div>
            <div className="w-setting-row">
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>Strict English Dictionary</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Turn off for casual house rules / names
                </div>
              </div>
              <button
                className={`w-switch ${settings.strictDictionary ? 'on' : ''}`}
                onClick={() => updateSetting('strictDictionary', !settings.strictDictionary)}
              />
            </div>
          </div>
        </div>
      )}

      {/* How to Play Modal */}
      {showGuide && (
        <div className="w-modal-backdrop" onClick={() => setShowGuide(false)}>
          <div className="w-modal" onClick={(e) => e.stopPropagation()}>
            <div className="w-modal-head">
              <h2 className="w-modal-title">How to Play</h2>
              <button className="w-icon-btn" onClick={() => setShowGuide(false)}>
                <X size={16} />
              </button>
            </div>
            <p className="w-copy-muted">
              <strong>Infinite Board:</strong> Start on the golden Center Star ★. Whenever words
              grow outward, the board expands automatically in every direction — there are no edges!
              Drag to pan, use + / − to zoom, and tap the crosshair to recenter.
            </p>
            <p className="w-copy-muted">
              <strong>Scoring:</strong> Score all horizontal and vertical words formed each turn.
              Bonus squares (2L, 3L, 2W, 3W) stretch infinitely outward. Play all 7 tiles in one turn
              for a <strong>+35 pt SWIPE BONUS</strong>!
            </p>
            <p className="w-copy-muted">
              <strong>2–6 Players Online:</strong> Every player gets their own personal seat code
              and private letter rack synced live via Supabase.
            </p>
            <button className="w-btn primary" onClick={() => setShowGuide(false)}>
              Back to Board
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
