import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Building2,
  Gem,
  HelpCircle,
  KeyRound,
  Landmark,
  Settings,
  Sparkles,
  Trophy,
  Vault,
} from 'lucide-react';
import { HaulCelebration } from './components/CelebrationOverlay';
import { Hud } from './components/Hud';
import { LootDefs } from '../../shared-art/LootDefs';
import { GadgetAwardModal, GameOverModal, GuideModal, SettingsModal } from './components/Modals';
import { LastHaulRecord, VaultWall } from './components/VaultWall';
import {
  CAPER_CONFIG,
  DEFAULT_GADGETS,
  getLocationForFloor,
  getSecurityBossForFloor,
  pickRandomGadget,
  RUN_CONFIG,
} from './game/acts';
import { calculateSwipeHaul, findBestLineOnWall, formatCash } from './game/loot';
import {
  playBustedSound,
  playFloorClearSound,
  playHaulSound,
  playRestockSound,
  unlockAudio,
} from './game/sound';
import {
  loadAllHighScores,
  loadSettings,
  recordHeistScore,
  saveSettings,
} from './game/storage';
import {
  ActiveGadgets,
  BurglarGadget,
  EvaluatedHaul,
  GadgetId,
  GameMode,
  GameSettings,
  GridCoord,
  HighScoreRecord,
  LineSelection,
  LootItem,
  RunStats,
} from './game/types';
import {
  addSkeletonKey,
  createInitialVault,
  swapVaultTiles,
  swipeLineAndRefill,
  VaultState,
} from './game/vault';

type Screen = 'menu' | 'playing';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('caper');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [highScores, setHighScores] = useState<Record<GameMode, HighScoreRecord>>(() =>
    loadAllHighScores()
  );

  const [vault, setVault] = useState<VaultState>(() => createInitialVault({ keyCount: 2 }));
  const [haulTotal, setHaulTotal] = useState(0);
  const [stashK, setStashK] = useState(RUN_CONFIG.startingStashK);
  const [floor, setFloor] = useState(1);
  const [floorProgressK, setFloorProgressK] = useState(0);
  const [swipesRemaining, setSwipesRemaining] = useState(CAPER_CONFIG.baseSwipesPerFloor);
  const [swapsLeft, setSwapsLeft] = useState(1);
  const [gadgets, setGadgets] = useState<ActiveGadgets>({ ...DEFAULT_GADGETS });
  const [earnedGadgetIds, setEarnedGadgetIds] = useState<GadgetId[]>([]);
  const [gadgetAward, setGadgetAward] = useState<{
    clearedFloor: number;
    bonusK: number;
    award: BurglarGadget;
  } | null>(null);

  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [swipes, setSwipes] = useState(0);
  const [bestHaul, setBestHaul] = useState<EvaluatedHaul | null>(null);
  const [peekRemaining, setPeekRemaining] = useState(2);
  const [hintLine, setHintLine] = useState<LineSelection | null>(null);
  const [celebration, setCelebration] = useState<HaulCelebration | null>(null);
  const [lastHaul, setLastHaul] = useState<LastHaulRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [showGuide, setShowGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [gameOver, setGameOver] = useState<{
    stats: RunStats;
    isNewBest: boolean;
    bestMissedHaul: string | null;
  } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const celebrationSeqRef = useRef<number>(1);
  const celebrationTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const bustedRef = useRef<boolean>(false);

  const location = getLocationForFloor(floor);
  const boss = mode === 'caper' ? getSecurityBossForFloor(floor) : null;
  const diagonalsActive = settings.diagonalsEnabled || gadgets.diagonalsUnlocked;
  const maxSwapsPerTurn =
    boss?.id === 'deadbolt'
      ? 0
      : (mode === 'run' ? RUN_CONFIG.baseSwapsPerTurn : CAPER_CONFIG.baseSwapsPerTurn) +
        gadgets.extraSwapsPerTurn;

  // Apply dynamic Act theme class to document body so full-bleed backdrop shifts smoothly!
  useEffect(() => {
    const theme = screen === 'menu' ? 'theme-vault' : location.themeClass;
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(theme);
  }, [screen, location.themeClass]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const dismissCelebration = useCallback(() => {
    if (celebrationTimerRef.current) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
    setCelebration(null);
  }, []);

  const showCelebration = useCallback(
    (haul: EvaluatedHaul, items: LootItem[], payoutText: string, subtitle: string) => {
      const id = celebrationSeqRef.current++;
      setCelebration({
        id,
        haulLabel: haul.label,
        payoutText,
        subtitle,
        tier: haul.tier,
        items,
        scoringIndices: haul.scoringIndices,
      });
      setLastHaul({
        haulLabel: haul.label,
        payoutText,
        tier: haul.tier,
        items,
        scoringIndices: haul.scoringIndices,
      });

      if (celebrationTimerRef.current) window.clearTimeout(celebrationTimerRef.current);
      const durationMs = haul.tier >= 6 ? 2400 : haul.tier >= 3 ? 1700 : 1100;
      celebrationTimerRef.current = window.setTimeout(() => {
        setCelebration((prev) => (prev && prev.id === id ? null : prev));
      }, durationMs);
    },
    []
  );

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const triggerBusted = useCallback(
    (finalStats: RunStats, currentVault: VaultState) => {
      if (bustedRef.current) return;
      bustedRef.current = true;
      playBustedSound(settings.soundEnabled);

      const bestOnWall = findBestLineOnWall(currentVault.grid, diagonalsActive);
      const { updated, isNewBest } = recordHeistScore(finalStats);
      setHighScores(updated);
      setHintLine(bestOnWall.line);
      setGameOver({
        stats: finalStats,
        isNewBest,
        bestMissedHaul:
          bestOnWall.haul.tier > 0
            ? `${bestOnWall.haul.label} (+${formatCash(bestOnWall.haul.baseValue)})`
            : null,
      });
    },
    [settings.soundEnabled, diagonalsActive]
  );

  const startNewHeist = useCallback((selectedMode: GameMode) => {
    unlockAudio();
    bustedRef.current = false;
    startedAtRef.current = Date.now();
    setMode(selectedMode);
    setVault(createInitialVault({ keyCount: 2 }));
    setHaulTotal(0);
    setStashK(RUN_CONFIG.startingStashK);
    setFloor(1);
    setFloorProgressK(0);
    setSwipesRemaining(CAPER_CONFIG.baseSwipesPerFloor);
    setSwapsLeft(1);
    setGadgets({ ...DEFAULT_GADGETS });
    setEarnedGadgetIds([]);
    setGadgetAward(null);
    setStreak(0);
    setMaxStreak(0);
    setSwipes(0);
    setBestHaul(null);
    setPeekRemaining(selectedMode === 'caper' ? 2 : 3);
    setHintLine(null);
    dismissCelebration();
    setLastHaul(null);
    setToast(null);
    setGameOver(null);
    setScreen('playing');
  }, [dismissCelebration]);

  const isPaused =
    screen !== 'playing' || showGuide || showSettings || gameOver !== null || gadgetAward !== null;

  const handleUsePeek = useCallback(() => {
    if (peekRemaining <= 0 || isPaused) return;
    unlockAudio();
    const best = findBestLineOnWall(vault.grid, diagonalsActive);
    setPeekRemaining((p) => p - 1);
    setHintLine(best.line);
    showToast(`Scanner found: ${best.haul.label}`);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintLine(null), 2600);
  }, [peekRemaining, isPaused, vault.grid, diagonalsActive, showToast]);

  const handleSwapTiles = useCallback(
    (a: GridCoord, b: GridCoord) => {
      if (swapsLeft <= 0 || isPaused) return;
      setVault((prev) => swapVaultTiles(prev, a, b));
      setSwapsLeft((prev) => Math.max(0, prev - 1));
      setHintLine(null);
    },
    [swapsLeft, isPaused]
  );

  const handleNoSwapsLeft = useCallback(() => {
    if (boss?.id === 'deadbolt') {
      showToast('Deadbolt Cases: Swaps jammed on this floor!');
    } else {
      showToast('Swap used — swipe a 5-box line to recharge!');
    }
  }, [boss, showToast]);

  const handleClaimAward = useCallback(() => {
    if (!gadgetAward) return;
    unlockAudio();
    const gadget = gadgetAward.award;
    const nextGadgets: ActiveGadgets = { ...gadgets };
    let nextVault = vault;

    if (gadget.id === 'velvet_gloves') nextGadgets.extraSwapsPerTurn += 1;
    else if (gadget.id === 'spare_key') {
      nextGadgets.extraKeys += 1;
      nextVault = addSkeletonKey(vault);
    } else if (gadget.id === 'safe_cracker') nextGadgets.comboBonus += 30;
    else if (gadget.id === 'lockpick_kit') nextGadgets.matchBonus += 8;
    else if (gadget.id === 'glass_cutter') nextGadgets.diagonalsUnlocked = true;
    else if (gadget.id === 'signal_jammer') nextGadgets.extraSwipesPerFloor += 1;

    const nextFloor = gadgetAward.clearedFloor + 1;
    const nextBoss = getSecurityBossForFloor(nextFloor);
    const nextLoc = getLocationForFloor(nextFloor);
    const baseSwipes =
      nextBoss?.id === 'guard_patrol' ? 5 : CAPER_CONFIG.baseSwipesPerFloor;

    setGadgets(nextGadgets);
    setEarnedGadgetIds((prev) => [...prev, gadget.id]);
    setVault(nextVault);
    setFloor(nextFloor);
    setFloorProgressK(0);
    setSwipesRemaining(baseSwipes + nextGadgets.extraSwipesPerFloor);
    setSwapsLeft(
      nextBoss?.id === 'deadbolt'
        ? 0
        : CAPER_CONFIG.baseSwapsPerTurn + nextGadgets.extraSwapsPerTurn
    );
    if (nextBoss?.id === 'silent_alarm') {
      setStreak(0);
    }
    setGadgetAward(null);
    showToast(
      nextBoss
        ? `SECURITY FLOOR ${nextFloor}: ${nextBoss.title}!`
        : `${nextLoc.name} — ${gadget.title} active!`
    );
  }, [gadgets, vault, gadgetAward, showToast]);

  const handleCommitSwipe = useCallback(
    (line: LineSelection, haul: EvaluatedHaul, swipedItems: LootItem[]) => {
      if (bustedRef.current) return;

      const isDiag = line.type === 'diag_main' || line.type === 'diag_anti';
      const payout = calculateSwipeHaul(haul, streak, isDiag, gadgets, boss);

      playHaulSound(payout.blockedByBoss ? 0 : haul.tier, settings.soundEnabled);

      const { nextVault, restocked } = swipeLineAndRefill(vault, line.cells);
      setVault(nextVault);
      setHintLine(null);
      setSwapsLeft(maxSwapsPerTurn);

      if (restocked) {
        playRestockSound(settings.soundEnabled);
        showToast('Fresh vault boxes rotated in!');
      }

      const nextSwipes = swipes + 1;
      const nextHaulTotal = haulTotal + payout.valueK;
      const nextMaxStreak = Math.max(maxStreak, payout.nextStreak);
      const nextBestHaul =
        !bestHaul || haul.rankScore > bestHaul.rankScore ? haul : bestHaul;

      setSwipes(nextSwipes);
      setHaulTotal(nextHaulTotal);
      setStreak(payout.nextStreak);
      setMaxStreak(nextMaxStreak);
      setBestHaul(nextBestHaul);

      if (mode === 'run') {
        const cut = RUN_CONFIG.getCutCostK(floor);
        const target = RUN_CONFIG.getFloorTargetK(floor);
        const totalProg = floorProgressK + payout.valueK;
        let nextFloor = floor;
        let nextProg = totalProg;
        let bonusK = 0;

        if (totalProg >= target) {
          nextFloor = floor + 1;
          nextProg = totalProg - target;
          bonusK = RUN_CONFIG.floorClearBonusK;
          playFloorClearSound(settings.soundEnabled);
          const nextLoc = getLocationForFloor(nextFloor);
          showToast(
            nextLoc.act !== location.act
              ? `Infiltrated ${nextLoc.name}! +${formatCash(bonusK)}`
              : `Floor ${nextFloor}! +${formatCash(bonusK)} bonus`
          );
        }

        const nextStash = payout.jackpotBurst
          ? Math.max(stashK + payout.valueK, RUN_CONFIG.maxDisplayMeterK)
          : stashK - cut + payout.valueK + bonusK;

        setFloor(nextFloor);
        setFloorProgressK(nextProg);
        setStashK(Math.max(0, nextStash));

        const net = payout.valueK - cut + bonusK;
        const netLabel = `${net >= 0 ? '+' : ''}${formatCash(net)}`;
        const subParts: string[] = [];
        if (payout.multiplier > 1) subParts.push(`${payout.multiplier}× Streak`);
        if (payout.diagonalBonus) subParts.push('1.5× Diag');
        if (nextFloor > floor) subParts.push(`FLOOR ${nextFloor}!`);

        showCelebration(haul, swipedItems, netLabel, subParts.join(' • '));

        if (nextStash <= 0) {
          const finalStats: RunStats = {
            mode,
            haulTotal: nextHaulTotal,
            swipes: nextSwipes,
            bestHaul: nextBestHaul,
            maxStreak: nextMaxStreak,
            floor: nextFloor,
            locationName: getLocationForFloor(nextFloor).name,
            durationSec: Math.round((Date.now() - startedAtRef.current) / 1000),
          };
          window.setTimeout(() => triggerBusted(finalStats, nextVault), 260);
        }
      } else {
        // The Caper (3-Act Heist)
        const target = CAPER_CONFIG.getFloorTargetK(floor);
        const nextProg = floorProgressK + payout.valueK;
        const nextSwipesLeft = swipesRemaining - 1;

        setFloorProgressK(nextProg);
        setSwipesRemaining(nextSwipesLeft);

        const subParts: string[] = [];
        if (payout.blockedByBoss) subParts.push('Tripped Lasers!');
        if (payout.multiplier > 1) subParts.push(`${payout.multiplier}× Streak`);
        if (payout.diagonalBonus) subParts.push('1.5× Diag');

        showCelebration(
          haul,
          swipedItems,
          payout.blockedByBoss
            ? 'LASERS ($0K)'
            : payout.valueK > 0
              ? `+${formatCash(payout.valueK)}`
              : 'REFILL',
          subParts.join(' • ')
        );

        if (nextProg >= target) {
          const bonusK = nextSwipesLeft * CAPER_CONFIG.leftoverSwipeBonusK;
          setHaulTotal(nextHaulTotal + bonusK);
          playFloorClearSound(settings.soundEnabled);
          const award = pickRandomGadget(gadgets);
          window.setTimeout(() => {
            setGadgetAward({ clearedFloor: floor, bonusK, award });
          }, 340);
        } else if (nextSwipesLeft <= 0) {
          const finalStats: RunStats = {
            mode,
            haulTotal: nextHaulTotal,
            swipes: nextSwipes,
            bestHaul: nextBestHaul,
            maxStreak: nextMaxStreak,
            floor,
            locationName: location.name,
            durationSec: Math.round((Date.now() - startedAtRef.current) / 1000),
          };
          window.setTimeout(() => triggerBusted(finalStats, nextVault), 300);
        }
      }
    },
    [
      streak,
      gadgets,
      boss,
      settings.soundEnabled,
      vault,
      maxSwapsPerTurn,
      swipes,
      haulTotal,
      maxStreak,
      bestHaul,
      mode,
      floor,
      floorProgressK,
      stashK,
      swipesRemaining,
      location.act,
      location.name,
      showToast,
      showCelebration,
      triggerBusted,
    ]
  );

  const cutCostK = mode === 'run' ? RUN_CONFIG.getCutCostK(floor) : 0;
  const floorTargetK =
    mode === 'run' ? RUN_CONFIG.getFloorTargetK(floor) : CAPER_CONFIG.getFloorTargetK(floor);

  const nextDraftLocation = gadgetAward
    ? getLocationForFloor(gadgetAward.clearedFloor + 1)
    : location;
  const isNewActOnDraft = Boolean(
    gadgetAward &&
      getLocationForFloor(gadgetAward.clearedFloor).act !== nextDraftLocation.act
  );

  return (
    <div className="app-shell">
      <LootDefs />
      {screen === 'menu' ? (
        <main className="menu-screen">
          <div className="menu-top-actions">
            <button
              className="icon-btn"
              onClick={() => setShowGuide(true)}
              aria-label="Loot payout guide"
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
              <Gem size={28} />
            </div>
            <h1 className="brand-title">SWIPE</h1>
            <p className="brand-tagline">
              Crack 25 safe-deposit boxes! Match identical 3D treasures or line up{' '}
              <strong>Vault Combos</strong> with <strong>Skeleton Key Wilds</strong>.
            </p>

            {/* 3-Act Heist Roadmap Strip */}
            <div className="acts-strip" aria-label="Heist acts">
              <span className="act-chip">
                <Building2 size={12} /> 1. Mansion
              </span>
              <span className="act-arrow">→</span>
              <span className="act-chip">
                <Landmark size={12} /> 2. Museum
              </span>
              <span className="act-arrow">→</span>
              <span className="act-chip">
                <Vault size={12} /> 3. Bank Vault
              </span>
            </div>
          </div>

          <div className="mode-cards">
            <button className="mode-card is-caper" onClick={() => startNewHeist('caper')}>
              <div className="mode-card-head">
                <span className="mode-icon">
                  <KeyRound size={20} />
                </span>
                <div>
                  <div className="mode-name">The Caper</div>
                  <div className="mode-sub">3-Act Heist • Gadgets &amp; Security</div>
                </div>
                {highScores.caper.bestHaul > 0 && (
                  <span className="mode-best">
                    <Trophy size={13} /> {formatCash(highScores.caper.bestHaul)}
                  </span>
                )}
              </div>
              <p className="mode-desc">
                Hit each floor’s loot quota in 7 swipes, grab <strong>Burglar Gadgets</strong>, and
                beat Security Bosses from the Mansion to the Royal Bank Vault!
              </p>
            </button>

            <button className="mode-card is-run" onClick={() => startNewHeist('run')}>
              <div className="mode-card-head">
                <span className="mode-icon">
                  <Banknote size={20} />
                </span>
                <div>
                  <div className="mode-name">Vault Run</div>
                  <div className="mode-sub">Relaxed • Endless Fence Cut</div>
                </div>
                {highScores.run.bestHaul > 0 && (
                  <span className="mode-best">
                    <Trophy size={13} /> {formatCash(highScores.run.bestHaul)}
                  </span>
                )}
              </div>
              <p className="mode-desc">
                Zero clock stress. Every swipe pays the Fence’s Cut—use your free Tap-to-Swap and
                Skeleton Keys to rack up massive streaks across all 3 acts.
              </p>
            </button>
          </div>

          <div className="menu-tip">
            <Sparkles size={15} />
            <span>
              <strong>Easy to learn:</strong> Match identical treasures or 5 in sequence—or{' '}
              <a href="../sudoku/" style={{ color: 'var(--hud-accent)', fontWeight: 800 }}>
                try SWIPE Sudoku →
              </a>
            </span>
          </div>
        </main>
      ) : (
        <main className="table-screen">
          <Hud
            mode={mode}
            location={location}
            haulTotal={haulTotal}
            stashK={stashK}
            floor={floor}
            floorProgressK={floorProgressK}
            floorTargetK={floorTargetK}
            swipesRemaining={swipesRemaining}
            swapsLeft={swapsLeft}
            streak={streak}
            reserveCount={vault.reservePile.length}
            soundEnabled={settings.soundEnabled}
            peekRemaining={peekRemaining}
            boss={boss}
            earnedGadgetIds={earnedGadgetIds}
            onToggleSound={() =>
              updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            onOpenGuide={() => setShowGuide(true)}
            onOpenSettings={() => setShowSettings(true)}
            onGoHome={() => setScreen('menu')}
            onUsePeek={handleUsePeek}
          />

          <VaultWall
            grid={vault.grid}
            mode={mode}
            streak={streak}
            cutCostK={cutCostK}
            swapsLeft={swapsLeft}
            gadgets={gadgets}
            boss={boss}
            diagonalsEnabled={diagonalsActive}
            sensorPipsEnabled={settings.sensorPipsEnabled}
            showNumbers={settings.showNumbers}
            soundEnabled={settings.soundEnabled}
            disabled={isPaused}
            hintLine={hintLine}
            celebration={celebration}
            lastHaul={lastHaul}
            onDismissCelebration={dismissCelebration}
            onCommitSwipe={handleCommitSwipe}
            onSwapTiles={handleSwapTiles}
            onNoSwapsLeft={handleNoSwapsLeft}
          />

          {toast && <div className="table-toast">{toast}</div>}
        </main>
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {gadgetAward && (
        <GadgetAwardModal
          clearedFloor={gadgetAward.clearedFloor}
          nextLocation={nextDraftLocation}
          isNewAct={isNewActOnDraft}
          bonusK={gadgetAward.bonusK}
          award={gadgetAward.award}
          upcomingBoss={getSecurityBossForFloor(gadgetAward.clearedFloor + 1)}
          onContinue={handleClaimAward}
        />
      )}

      {gameOver && (
        <GameOverModal
          stats={gameOver.stats}
          highScore={highScores[gameOver.stats.mode]}
          isNewBest={gameOver.isNewBest}
          bestMissedHaul={gameOver.bestMissedHaul}
          earnedGadgetIds={earnedGadgetIds}
          onPlayAgain={() => startNewHeist(gameOver.stats.mode)}
          onBackToMenu={() => {
            setGameOver(null);
            setScreen('menu');
          }}
        />
      )}
    </div>
  );
};

export default App;
