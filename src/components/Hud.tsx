import React from 'react';
import {
  ArrowLeftRight,
  Flame,
  HelpCircle,
  Home,
  Lightbulb,
  Settings,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ANTE_CONFIG, PERK_AWARD_ICON } from '../game/modes';
import { getStreakMultiplier } from '../game/poker';
import { BossRule, GameMode, PerkId, RoyaleVenue } from '../game/types';
import { GadgetIcon } from '../../shared-art/GadgetIcon';

interface HudProps {
  mode: GameMode;
  score: number;
  meter: number; // Gold in Royal Ante, Round Score in Tavern Stakes
  level: number;
  venue: RoyaleVenue;
  earnedPerkIds: PerkId[];
  levelProgress: number;
  levelTarget: number;
  swipesRemaining: number; // used in Tavern Stakes
  swapsLeft: number;
  streak: number;
  drawPileCount: number;
  soundEnabled: boolean;
  peekRemaining: number;
  bossRule: BossRule | null;
  onToggleSound: () => void;
  onOpenHands: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
  onUsePeek: () => void;
}

export const Hud: React.FC<HudProps> = ({
  mode,
  score,
  meter,
  level,
  venue,
  earnedPerkIds,
  levelProgress,
  levelTarget,
  swipesRemaining,
  swapsLeft,
  streak,
  drawPileCount,
  soundEnabled,
  peekRemaining,
  bossRule,
  onToggleSound,
  onOpenHands,
  onOpenSettings,
  onGoHome,
  onUsePeek,
}) => {
  const isAnte = mode === 'ante';
  const meterPct = isAnte
    ? Math.max(0, Math.min(100, (meter / ANTE_CONFIG.maxDisplayMeter) * 100))
    : Math.max(0, Math.min(100, (levelProgress / Math.max(1, levelTarget)) * 100));

  const isDanger = isAnte ? meter <= ANTE_CONFIG.getAnteCost(level) : swipesRemaining <= 2 && levelProgress < levelTarget;
  const progressPct = Math.min(100, (levelProgress / Math.max(1, levelTarget)) * 100);
  const multiplier = getStreakMultiplier(streak);

  return (
    <header className="hud">
      {/* Top Action Bar */}
      <div className="hud-top-row">
        <button className="icon-btn" onClick={onGoHome} aria-label="Menu">
          <Home size={18} />
        </button>

        <div className="score-cluster">
          <span className="score-label">
            ACT {venue.actNumber} • {venue.name.toUpperCase()} ({venue.floorInAct}/3)
          </span>
          <span className="score-value">{score.toLocaleString()}</span>
        </div>

        <div className="hud-actions">
          <button
            className="icon-btn"
            onClick={onUsePeek}
            disabled={peekRemaining <= 0}
            aria-label={`Peek best hand (${peekRemaining} left)`}
            title="Highlight best hand on board"
          >
            <Lightbulb size={18} />
            <span className="icon-badge">{peekRemaining}</span>
          </button>
          <button className="icon-btn" onClick={onOpenHands} aria-label="Hand payouts">
            <HelpCircle size={18} />
          </button>
          <button className="icon-btn" onClick={onToggleSound} aria-label="Toggle sound">
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className="icon-btn" onClick={onOpenSettings} aria-label="Settings">
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* House Point / Gold Meter */}
      <div
        className={`meter-panel ${isDanger ? 'is-danger' : ''} ${bossRule ? 'is-boss' : ''}`}
      >
        {bossRule && (
          <div className="boss-strip">
            <Swords size={13} />
            <strong>BOSS: {bossRule.title}</strong>
            <span>— {bossRule.description}</span>
          </div>
        )}
        <div className="meter-header">
          <span className="meter-title">
            {isAnte
              ? `GOLD ${Math.round(meter)}`
              : `HOUSE TARGET ${Math.min(levelProgress, levelTarget)} / ${levelTarget}`}
          </span>
          <span className="house-rate">
            {isAnte
              ? `House Ante −${ANTE_CONFIG.getAnteCost(level)} / swipe`
              : `${swipesRemaining} ${swipesRemaining === 1 ? 'swipe' : 'swipes'} left`}
          </span>
        </div>

        <div className="meter-track">
          <div className="meter-fill" style={{ width: `${meterPct}%` }} />
          {isAnte && (
            <div
              className="ante-marker"
              style={{
                left: `${Math.min(95, (ANTE_CONFIG.getAnteCost(level) / ANTE_CONFIG.maxDisplayMeter) * 100)}%`,
              }}
              title="Next Ante threshold"
            />
          )}
        </div>

        {/* Sub-bar: Round progress (Ante) + Swap Badge + Streak + Shoe */}
        <div className="hud-meta-row">
          {isAnte ? (
            <div className="level-progress-wrap">
              <span className="meta-label">
                Beat Rnd {Math.min(levelProgress, levelTarget)}/{levelTarget}
              </span>
              <div className="level-track">
                <div className="level-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          ) : (
            <div className="level-progress-wrap">
              <span className="meta-label">
                Round {level} • {venue.materialLabel}
              </span>
              {earnedPerkIds.length > 0 && (
                <div className="hud-awards-row" aria-label="Earned Royal Awards">
                  {earnedPerkIds.slice(-4).map((pid, idx) => (
                    <GadgetIcon key={`${pid}-${idx}`} id={PERK_AWARD_ICON[pid]} className="hud-award-mini" />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="hud-pills">
            <span
              className={`swap-pill ${swapsLeft > 0 ? 'is-ready' : 'is-spent'}`}
              title="Tap 2 cards to swap them before swiping"
            >
              <ArrowLeftRight size={11} /> {swapsLeft}
            </span>
            {streak > 0 && (
              <span className="streak-pill">
                <Flame size={12} /> {multiplier}×
              </span>
            )}
            <span className="shoe-pill" title="Cards remaining in shoe before reshuffle">
              Shoe {drawPileCount}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
