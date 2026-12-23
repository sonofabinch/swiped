import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Crown, HelpCircle, Settings, Shield, Sparkles, Trophy } from 'lucide-react';
import { LootDefs } from '../shared-art/LootDefs';
import { Board, LastHandRecord } from './components/Board';
import { HandCelebration } from './components/CelebrationOverlay';
import { Hud } from './components/Hud';
import { GameOverModal, HandsModal, PerkModal, SettingsModal } from './components/Modals';
import {
  addWildJesterToShoe,
  createInitialShoe,
  ShoeState,
  swapGridCards,
  sweepLineAndRefill,
} from './game/deck';
import {
  ANTE_CONFIG,
  DEFAULT_PERKS,
  getBossRuleForRound,
  getVenueForRound,
  pickRandomPerk,
  STAKES_CONFIG,
} from './game/modes';
import { calculateSwipeReward, findBestLineOnBoard } from './game/poker';
import {
  playBustSound,
  playLevelUpSound,
  playReshuffleSound,
  playSwipeSound,
  unlockAudio,
} from './game/sound';
import {
  loadAllHighScores,
  loadSettings,
  recordRunHighScore,
  saveSettings,
} from './game/storage';
import {
  ActivePerks,
  Card,
  EvaluatedHand,
  GameMode,
  GameSettings,
  GridCoord,
  HighScoreRecord,
  LineSelection,
  PerkId,
  RunStats,
  TavernPerk,
} from './game/types';

type Screen = 'menu' | 'playing';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('ante');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [highScores, setHighScores] = useState<Record<GameMode, HighScoreRecord>>(() =>
    loadAllHighScores()
  );

  // Active game state
  const [shoe, setShoe] = useState<ShoeState>(() =>
    createInitialShoe({ deckStyle: settings.deckStyle, jesterCount: 2 })
  );
  const [score, setScore] = useState(0);
  const [meter, setMeter] = useState(ANTE_CONFIG.startingGold);
  const [level, setLevel] = useState(1);
  const [levelProgress, setLevelProgress] = useState(0);
  const [swipesRemaining, setSwipesRemaining] = useState(STAKES_CONFIG.baseSwipesPerRound);
  const [swapsLeft, setSwapsLeft] = useState(1);
  const [perks, setPerks] = useState<ActivePerks>({ ...DEFAULT_PERKS });
  const [earnedPerkIds, setEarnedPerkIds] = useState<PerkId[]>([]);
  const [perkAward, setPerkAward] = useState<{
    clearedRound: number;
    bonusPoints: number;
    award: TavernPerk;
    advanceLevel: boolean;
  } | null>(null);

  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [swipes, setSwipes] = useState(0);
  const [bestHand, setBestHand] = useState<EvaluatedHand | null>(null);
  const [handsCount, setHandsCount] = useState<RunStats['handsCount']>({});
  const [peekRemaining, setPeekRemaining] = useState(3);
  const [hintLine, setHintLine] = useState<LineSelection | null>(null);
  const [celebration, setCelebration] = useState<HandCelebration | null>(null);
  const [lastHand, setLastHand] = useState<LastHandRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modals & end state
  const [showHands, setShowHands] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [gameOver, setGameOver] = useState<{
    stats: RunStats;
    isNewBest: boolean;
    bestMissedHand: string | null;
  } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const celebrationSeqRef = useRef<number>(1);
  const celebrationTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const bustedRef = useRef<boolean>(false);

  const venue = getVenueForRound(level);
  const bossRule = mode === 'stakes' ? getBossRuleForRound(level) : null;
  const diagonalsActive = settings.diagonalsEnabled || perks.diagonalsUnlocked;
  const maxSwapsPerTurn =
    bossRule?.id === 'iron_table'
      ? 0
      : (mode === 'ante' ? ANTE_CONFIG.baseSwapsPerTurn : STAKES_CONFIG.baseSwapsPerTurn) +
        perks.extraSwapsPerTurn;

  // Apply dynamic Mansion (Carpet) -> Museum (Marble) -> Vault (Steel) backdrop theme!
  useEffect(() => {
    const activeTheme = screen === 'menu' ? 'theme-mansion' : venue.themeClass;
    document.body.classList.remove('theme-mansion', 'theme-museum', 'theme-vault');
    document.body.classList.add(activeTheme);
  }, [screen, venue.themeClass]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const dismissCelebration = useCallback(() => {
    if (celebrationTimerRef.current) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
    setCelebration(null);
  }, []);

  const showCelebration = useCallback(
    (
      hand: EvaluatedHand,
      cards: Card[],
      pointsText: string,
      subtitle: string
    ) => {
      const id = celebrationSeqRef.current++;
      setCelebration({
        id,
        handLabel: hand.label,
        pointsText,
        subtitle,
        tier: hand.tier,
        cards,
        scoringIndices: hand.scoringIndices,
      });
      setLastHand({
        handLabel: hand.label,
        pointsText,
        tier: hand.tier,
        cards,
        scoringIndices: hand.scoringIndices,
      });

      if (celebrationTimerRef.current) window.clearTimeout(celebrationTimerRef.current);
      // Mega hands (Full House+) linger longer so you savor the fanfare; tap anytime to dismiss early
      const durationMs = hand.tier >= 6 ? 2400 : hand.tier >= 3 ? 1700 : 1100;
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

  const triggerBust = useCallback(
    (finalStats: RunStats, currentShoe: ShoeState) => {
      if (bustedRef.current) return;
      bustedRef.current = true;
      playBustSound(settings.soundEnabled);

      const bestOnBoard = findBestLineOnBoard(currentShoe.grid, diagonalsActive);
      const { updated, isNewBestScore } = recordRunHighScore(finalStats);
      setHighScores(updated);
      setHintLine(bestOnBoard.line);
      setGameOver({
        stats: finalStats,
        isNewBest: isNewBestScore,
        bestMissedHand:
          bestOnBoard.hand.tier > 0
            ? `${bestOnBoard.hand.label} (+${bestOnBoard.hand.basePoints})`
            : null,
      });
    },
    [settings.soundEnabled, diagonalsActive]
  );

  const startNewGame = useCallback(
    (selectedMode: GameMode) => {
      unlockAudio();
      bustedRef.current = false;
      startedAtRef.current = Date.now();
      setMode(selectedMode);
      setShoe(createInitialShoe({ deckStyle: settings.deckStyle, jesterCount: 2 }));
      setScore(0);
      setMeter(ANTE_CONFIG.startingGold);
      setLevel(1);
      setLevelProgress(0);
      setSwipesRemaining(STAKES_CONFIG.baseSwipesPerRound);
      setSwapsLeft(1);
      setPerks({ ...DEFAULT_PERKS });
      setEarnedPerkIds([]);
      setPerkAward(null);
      setStreak(0);
      setMaxStreak(0);
      setSwipes(0);
      setBestHand(null);
      setHandsCount({});
      setPeekRemaining(selectedMode === 'stakes' ? 2 : 3);
      setHintLine(null);
      dismissCelebration();
      setLastHand(null);
      setToast(null);
      setGameOver(null);
      setScreen('playing');
    },
    [settings.deckStyle, dismissCelebration]
  );

  const isPaused =
    screen !== 'playing' || showHands || showSettings || gameOver !== null || perkAward !== null;

  const handleUsePeek = useCallback(() => {
    if (peekRemaining <= 0 || isPaused) return;
    unlockAudio();
    const best = findBestLineOnBoard(shoe.grid, diagonalsActive);
    setPeekRemaining((p) => p - 1);
    setHintLine(best.line);
    showToast(`Best hand right now: ${best.hand.label}`);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintLine(null), 2600);
  }, [peekRemaining, isPaused, shoe.grid, diagonalsActive, showToast]);

  const handleSwapCards = useCallback(
    (a: GridCoord, b: GridCoord) => {
      if (swapsLeft <= 0 || isPaused) return;
      setShoe((prev) => swapGridCards(prev, a, b));
      setSwapsLeft((prev) => Math.max(0, prev - 1));
      setHintLine(null);
    },
    [swapsLeft, isPaused]
  );

  const handleNoSwapsLeft = useCallback(() => {
    if (bossRule?.id === 'iron_table') {
      showToast('Iron Table Boss: Card Swaps are locked this round!');
    } else {
      showToast('Swap spent — swipe a 5-card line to recharge!');
    }
  }, [bossRule, showToast]);

  const handleClaimAward = useCallback(
    (perk: TavernPerk) => {
      unlockAudio();
      const nextPerks: ActivePerks = { ...perks };
      let nextShoe = shoe;

      if (perk.id === 'extra_swap') {
        nextPerks.extraSwapsPerTurn += 1;
      } else if (perk.id === 'extra_jester') {
        nextPerks.extraJesters += 1;
        nextShoe = addWildJesterToShoe(shoe);
      } else if (perk.id === 'flush_straight_boost') {
        nextPerks.flushStraightBonus += 25;
      } else if (perk.id === 'pair_boost') {
        nextPerks.pairBonus += 8;
      } else if (perk.id === 'unlock_diagonals') {
        nextPerks.diagonalsUnlocked = true;
      } else if (perk.id === 'extra_swipe') {
        nextPerks.extraSwipesPerRound += 1;
      }

      setPerks(nextPerks);
      setEarnedPerkIds((prev) => [...prev, perk.id]);
      setShoe(nextShoe);

      if (perkAward?.advanceLevel) {
        const nextRound = perkAward.clearedRound + 1;
        const nextBoss = mode === 'stakes' ? getBossRuleForRound(nextRound) : null;
        const baseRoundSwipes =
          nextBoss?.id === 'short_fuse' ? 5 : STAKES_CONFIG.baseSwipesPerRound;
        const nextVenue = getVenueForRound(nextRound);

        setLevel(nextRound);
        setLevelProgress(0);
        setSwipesRemaining(baseRoundSwipes + nextPerks.extraSwipesPerRound);
        setSwapsLeft(
          nextBoss?.id === 'iron_table'
            ? 0
            : STAKES_CONFIG.baseSwapsPerTurn + nextPerks.extraSwapsPerTurn
        );
        if (nextBoss?.id === 'house_cut') {
          setStreak(0);
        }
        showToast(
          nextBoss
            ? `BOSS ROUND ${nextRound}: ${nextBoss.title}!`
            : `${nextVenue.name} • Award active: ${perk.title}!`
        );
      } else {
        setSwapsLeft(ANTE_CONFIG.baseSwapsPerTurn + nextPerks.extraSwapsPerTurn);
        showToast(`Royal Award active: ${perk.title}!`);
      }

      setPerkAward(null);
    },
    [perks, shoe, perkAward, mode, showToast]
  );

  const handleCommitSwipe = useCallback(
    (line: LineSelection, hand: EvaluatedHand, sweptCards: Card[]) => {
      if (bustedRef.current) return;

      const isDiag = line.type === 'diag_main' || line.type === 'diag_anti';
      const reward = calculateSwipeReward(hand, streak, isDiag, perks, bossRule);

      playSwipeSound(reward.taxedByBoss ? 0 : hand.tier, settings.soundEnabled);

      const { nextShoe, reshuffled } = sweepLineAndRefill(shoe, line.cells);
      setShoe(nextShoe);
      setHintLine(null);
      // Recharge Tap-to-Swap on every swipe!
      setSwapsLeft(maxSwapsPerTurn);

      if (reshuffled) {
        playReshuffleSound(settings.soundEnabled);
        showToast('Royal Shoe reshuffled!');
      }

      const nextSwipes = swipes + 1;
      const nextScore = score + reward.points;
      const nextMaxStreak = Math.max(maxStreak, reward.nextStreak);
      const nextBestHand =
        !bestHand || hand.rankScore > bestHand.rankScore ? hand : bestHand;
      const nextHandsCount = {
        ...handsCount,
        [hand.id]: (handsCount[hand.id] ?? 0) + 1,
      };

      setSwipes(nextSwipes);
      setScore(nextScore);
      setStreak(reward.nextStreak);
      setMaxStreak(nextMaxStreak);
      setBestHand(nextBestHand);
      setHandsCount(nextHandsCount);

      if (mode === 'ante') {
        const ante = ANTE_CONFIG.getAnteCost(level);
        const target = ANTE_CONFIG.getRoundTarget(level);
        const totalProg = levelProgress + reward.points;
        let nextLevel = level;
        let nextProg = totalProg;
        let bonusGold = 0;

        if (totalProg >= target) {
          nextLevel = level + 1;
          nextProg = totalProg - target;
          bonusGold = ANTE_CONFIG.roundClearGoldBonus;
          playLevelUpSound(settings.soundEnabled);
          const nextV = getVenueForRound(nextLevel);
          const prevV = getVenueForRound(level);
          if (nextV.act !== prevV.act) {
            const award = pickRandomPerk(perks, 'ante');
            window.setTimeout(() => {
              setPerkAward({
                clearedRound: level,
                bonusPoints: bonusGold,
                award,
                advanceLevel: false,
              });
            }, 340);
          } else {
            showToast(`${nextV.name} • Round ${nextLevel}! +${bonusGold} bonus gold`);
          }
        }

        const nextGold = reward.jackpotBurst
          ? Math.max(meter + reward.points, ANTE_CONFIG.maxDisplayMeter)
          : meter - ante + reward.points + bonusGold;

        setLevel(nextLevel);
        setLevelProgress(nextProg);
        setMeter(Math.max(0, nextGold));

        const net = reward.points - ante + bonusGold;
        const netLabel = `${net >= 0 ? '+' : ''}${net} gold`;
        const subParts: string[] = [];
        if (reward.multiplier > 1) subParts.push(`${reward.multiplier}× Streak`);
        if (reward.diagonalBonus) subParts.push('1.5× Diag');
        if (nextLevel > level) subParts.push(`ROUND ${nextLevel}!`);

        showCelebration(hand, sweptCards, netLabel, subParts.join(' • '));

        if (nextGold <= 0) {
          const finalStats: RunStats = {
            mode,
            score: nextScore,
            swipes: nextSwipes,
            bestHand: nextBestHand,
            maxStreak: nextMaxStreak,
            level: nextLevel,
            handsCount: nextHandsCount,
            durationSec: Math.round((Date.now() - startedAtRef.current) / 1000),
          };
          window.setTimeout(() => triggerBust(finalStats, nextShoe), 260);
        }
      } else {
        // Tavern Stakes mode: Fill House Target within limited swipes, then pick a Royal Perk!
        const target = STAKES_CONFIG.getRoundTarget(level);
        const nextProg = levelProgress + reward.points;
        const nextSwipesLeft = swipesRemaining - 1;

        setLevelProgress(nextProg);
        setSwipesRemaining(nextSwipesLeft);

        const subParts: string[] = [];
        if (reward.taxedByBoss) subParts.push('Taxed by Boss!');
        if (reward.multiplier > 1) subParts.push(`${reward.multiplier}× Streak`);
        if (reward.diagonalBonus) subParts.push('1.5× Diag');

        showCelebration(
          hand,
          sweptCards,
          reward.taxedByBoss ? 'TAXED (0)' : reward.points > 0 ? `+${reward.points}` : 'REFRESH',
          subParts.join(' • ')
        );

        if (nextProg >= target) {
          const bonusPoints = nextSwipesLeft * STAKES_CONFIG.leftoverSwipeBonus;
          const totalWithBonus = nextScore + bonusPoints;
          setScore(totalWithBonus);
          playLevelUpSound(settings.soundEnabled);
          const award = pickRandomPerk(perks, 'stakes');
          window.setTimeout(() => {
            setPerkAward({
              clearedRound: level,
              bonusPoints,
              award,
              advanceLevel: true,
            });
          }, 340);
        } else if (nextSwipesLeft <= 0) {
          const finalStats: RunStats = {
            mode,
            score: nextScore,
            swipes: nextSwipes,
            bestHand: nextBestHand,
            maxStreak: nextMaxStreak,
            level,
            handsCount: nextHandsCount,
            durationSec: Math.round((Date.now() - startedAtRef.current) / 1000),
          };
          window.setTimeout(() => triggerBust(finalStats, nextShoe), 300);
        }
      }
    },
    [
      streak,
      perks,
      bossRule,
      settings.soundEnabled,
      shoe,
      maxSwapsPerTurn,
      swipes,
      score,
      maxStreak,
      bestHand,
      handsCount,
      mode,
      level,
      levelProgress,
      meter,
      swipesRemaining,
      showToast,
      showCelebration,
      triggerBust,
    ]
  );

  const anteCost = mode === 'ante' ? ANTE_CONFIG.getAnteCost(level) : 0;
  const levelTarget =
    mode === 'ante' ? ANTE_CONFIG.getRoundTarget(level) : STAKES_CONFIG.getRoundTarget(level);

  return (
    <div className="app-shell">
      <LootDefs />
      {screen === 'menu' ? (
        <main className="menu-screen">
          <div className="menu-top-actions">
            <button
              className="icon-btn"
              onClick={() => setShowHands(true)}
              aria-label="Hand payouts"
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
              <Crown size={28} />
            </div>
            <div className="brand-suits" aria-hidden="true">
              <span>♠</span>
              <span className="red">♥</span>
              <span className="blue">♦</span>
              <span className="green">♣</span>
            </div>
            <h1 className="brand-title">SWIPE ROYALE</h1>
            <p className="brand-tagline">
              Tap 2 cards to swap, then swipe the strongest 5-card row or column. Powered by the{' '}
              <strong>Royal Deck</strong> &amp; <strong>2 Wild Jesters</strong>!
            </p>
            <div className="royale-acts-strip" aria-label="3-Act Venue Progression">
              <span className="royale-act-chip">I • Mansion</span>
              <span className="royale-act-sep">→</span>
              <span className="royale-act-chip">II • Museum</span>
              <span className="royale-act-sep">→</span>
              <span className="royale-act-chip">III • Vault</span>
            </div>
          </div>

          <div className="mode-cards">
            <button className="mode-card is-ante" onClick={() => startNewGame('ante')}>
              <div className="mode-card-head">
                <span className="mode-icon">
                  <Coins size={20} />
                </span>
                <div>
                  <div className="mode-name">Royal Ante</div>
                  <div className="mode-sub">Relaxed • Classic House Toll</div>
                </div>
                {highScores.ante.bestScore > 0 && (
                  <span className="mode-best">
                    <Trophy size={13} /> {highScores.ante.bestScore.toLocaleString()}
                  </span>
                )}
              </div>
              <p className="mode-desc">
                No clock pressure. Every swipe pays the House Ante—use your free Tap-to-Swap and
                Wild Jesters to craft huge Flushes &amp; Full Houses.
              </p>
            </button>

            <button className="mode-card is-stakes" onClick={() => startNewGame('stakes')}>
              <div className="mode-card-head">
                <span className="mode-icon">
                  <Shield size={20} />
                </span>
                <div>
                  <div className="mode-name">Tavern Stakes</div>
                  <div className="mode-sub">Beat the House • Royal Perks</div>
                </div>
                {highScores.stakes.bestScore > 0 && (
                  <span className="mode-best">
                    <Trophy size={13} /> {highScores.stakes.bestScore.toLocaleString()}
                  </span>
                )}
              </div>
              <p className="mode-desc">
                Beat escalating House targets in 7 swipes, draft <strong>Royal Perks</strong>, and
                survive ruthless <strong>Boss Rounds</strong> every 3rd round!
              </p>
            </button>
          </div>

          <div className="menu-tip">
            <Sparkles size={15} />
            <span>
              <strong>Tip:</strong> Clear every 3 rounds to advance through{' '}
              <strong>Mansion → Museum → Vault</strong> and claim 3D Royal Awards!
            </span>
          </div>

          <nav className="royale-suite-links" aria-label="Swipe Games Suite">
            <a className="royale-suite-link" href="./heist/">
              Heist
            </a>
            <a className="royale-suite-link" href="./sudoku/">
              Sudoku
            </a>
            <a className="royale-suite-link" href="./chess/">
              Chess
            </a>
            <a className="royale-suite-link" href="./words/">
              Words
            </a>
            <a className="royale-suite-link" href="./tetroids/">
              Tetroids
            </a>
          </nav>
        </main>
      ) : (
        <main className="table-screen">
          <Hud
            mode={mode}
            score={score}
            meter={meter}
            level={level}
            venue={venue}
            earnedPerkIds={earnedPerkIds}
            levelProgress={levelProgress}
            levelTarget={levelTarget}
            swipesRemaining={swipesRemaining}
            swapsLeft={swapsLeft}
            streak={streak}
            drawPileCount={shoe.drawPile.length}
            soundEnabled={settings.soundEnabled}
            peekRemaining={peekRemaining}
            bossRule={bossRule}
            onToggleSound={() =>
              updateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            onOpenHands={() => setShowHands(true)}
            onOpenSettings={() => setShowSettings(true)}
            onGoHome={() => setScreen('menu')}
            onUsePeek={handleUsePeek}
          />

          <Board
            grid={shoe.grid}
            mode={mode}
            streak={streak}
            anteCost={anteCost}
            swapsLeft={swapsLeft}
            perks={perks}
            bossRule={bossRule}
            fourColorDeck={settings.fourColorDeck}
            diagonalsEnabled={diagonalsActive}
            lineGlintEnabled={settings.lineGlintEnabled}
            soundEnabled={settings.soundEnabled}
            disabled={isPaused}
            hintLine={hintLine}
            celebration={celebration}
            lastHand={lastHand}
            onDismissCelebration={dismissCelebration}
            onCommitSwipe={handleCommitSwipe}
            onSwapCards={handleSwapCards}
            onNoSwapsLeft={handleNoSwapsLeft}
          />

          {toast && <div className="table-toast">{toast}</div>}
        </main>
      )}

      {showHands && <HandsModal onClose={() => setShowHands(false)} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {perkAward && (
        <PerkModal
          clearedRound={perkAward.clearedRound}
          bonusPoints={perkAward.bonusPoints}
          award={perkAward.award}
          nextVenue={getVenueForRound(perkAward.clearedRound + 1)}
          isNewAct={
            getVenueForRound(perkAward.clearedRound + 1).act !==
            getVenueForRound(perkAward.clearedRound).act
          }
          upcomingBoss={mode === 'stakes' ? getBossRuleForRound(perkAward.clearedRound + 1) : null}
          onClaim={handleClaimAward}
        />
      )}

      {gameOver && (
        <GameOverModal
          stats={gameOver.stats}
          highScore={highScores[gameOver.stats.mode]}
          isNewBest={gameOver.isNewBest}
          bestMissedHand={gameOver.bestMissedHand}
          onPlayAgain={() => startNewGame(gameOver.stats.mode)}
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
