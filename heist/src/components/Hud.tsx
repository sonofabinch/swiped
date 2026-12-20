import React from 'react';
import {
  ArrowLeftRight,
  Flame,
  HelpCircle,
  Home,
  Lightbulb,
  Settings,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RUN_CONFIG } from '../game/acts';
import { formatCash, getStreakMultiplier } from '../game/loot';
import { GadgetId, GameMode, HeistLocation, SecurityBoss } from '../game/types';
import { GadgetIcon } from '../../../shared-art/GadgetIcon';

interface HudProps {
  mode: GameMode;
  location: HeistLocation;
  haulTotal: number;
  stashK: number;
  floor: number;
  floorProgressK: number;
  floorTargetK: number;
  swipesRemaining: number;
  swapsLeft: number;
  streak: number;
  reserveCount: number;
  soundEnabled: boolean;
  peekRemaining: number;
  boss: SecurityBoss | null;
  earnedGadgetIds: GadgetId[];
  onToggleSound: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
  onUsePeek: () => void;
}

export const Hud: React.FC<HudProps> = ({
  mode,
  location,
  haulTotal,
  stashK,
  floor,
  floorProgressK,
  floorTargetK,
  swipesRemaining,
  swapsLeft,
  streak,
  reserveCount,
  soundEnabled,
  peekRemaining,
  boss,
  earnedGadgetIds,
  onToggleSound,
  onOpenGuide,
  onOpenSettings,
  onGoHome,
  onUsePeek,
}) => {
  const isRun = mode === 'run';
  const meterPct = isRun
    ? Math.max(0, Math.min(100, (stashK / RUN_CONFIG.maxDisplayMeterK) * 100))
    : Math.max(0, Math.min(100, (floorProgressK / Math.max(1, floorTargetK)) * 100));

  const isDanger = isRun
    ? stashK <= RUN_CONFIG.getCutCostK(floor)
    : swipesRemaining <= 2 && floorProgressK < floorTargetK;
  const progressPct = Math.min(100, (floorProgressK / Math.max(1, floorTargetK)) * 100);
  const multiplier = getStreakMultiplier(streak);

  return (
    <header className="hud">
      {/* Top Action Bar */}
      <div className="hud-top-row">
        <button className="icon-btn" onClick={onGoHome} aria-label="Menu">
          <Home size={18} />
        </button>

        <div className="score-cluster">
          <span className="location-pill">
            SEC-0{location.actNumber} // {location.name.toUpperCase()} • FL 0{floor}
          </span>
          <span className="score-value">{formatCash(haulTotal)}</span>
        </div>

        <div className="hud-actions">
          <button
            className="icon-btn"
            onClick={onUsePeek}
            disabled={peekRemaining <= 0}
            aria-label={`Scan best loot (${peekRemaining} left)`}
            title="Scan best loot line on the wall"
          >
            <Lightbulb size={18} />
            <span className="icon-badge">{peekRemaining}</span>
          </button>
          <button className="icon-btn" onClick={onOpenGuide} aria-label="Loot payout guide">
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

      {/* Vault Quota / Stash Meter */}
      <div className={`meter-panel ${isDanger ? 'is-danger' : ''} ${boss ? 'is-boss' : ''}`}>
        {boss && (
          <div className="boss-strip">
            <ShieldAlert size={13} />
            <strong>SECURITY: {boss.title}</strong>
            <span>— {boss.description}</span>
          </div>
        )}

        <div className="meter-header">
          <span className="meter-title">
            {isRun
              ? `STASH ${formatCash(stashK)}`
              : `QUOTA ${formatCash(Math.min(floorProgressK, floorTargetK))} / ${formatCash(floorTargetK)}`}
          </span>
          <span className="house-rate">
            {isRun
              ? `Fence Cut −$${RUN_CONFIG.getCutCostK(floor)}K / swipe`
              : `${swipesRemaining} ${swipesRemaining === 1 ? 'swipe' : 'swipes'} left`}
          </span>
        </div>

        <div className="meter-track">
          <div className="meter-fill" style={{ width: `${meterPct}%` }} />
          {isRun && (
            <div
              className="ante-marker"
              style={{
                left: `${Math.min(95, (RUN_CONFIG.getCutCostK(floor) / RUN_CONFIG.maxDisplayMeterK) * 100)}%`,
              }}
              title="Next Fence Cut threshold"
            />
          )}
        </div>

        <div className="hud-meta-row">
          {isRun ? (
            <div className="level-progress-wrap">
              <span className="meta-label">
                Next Fl {formatCash(Math.min(floorProgressK, floorTargetK))}/{formatCash(floorTargetK)}
              </span>
              <div className="level-track">
                <div className="level-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          ) : (
            <div className="level-progress-wrap">
              {earnedGadgetIds.length > 0 ? (
                <div className="hud-gear-row" title="Earned Burglar Gear Awards">
                  <span className="hud-gear-tag">GEAR</span>
                  {earnedGadgetIds.slice(-6).map((gid, idx) => (
                    <span key={`${gid}-${idx}`} className="hud-gear-chip">
                      <GadgetIcon id={gid} className="hud-gear-svg" />
                    </span>
                  ))}
                </div>
              ) : (
                <span className="meta-label">Crack quota to win a Gear Award!</span>
              )}
            </div>
          )}

          <div className="hud-pills">
            <span
              className={`swap-pill ${swapsLeft > 0 ? 'is-ready' : 'is-spent'}`}
              title="Tap 2 boxes to swap loot before swiping"
            >
              <ArrowLeftRight size={11} /> {swapsLeft}
            </span>
            {streak > 0 && (
              <span className="streak-pill">
                <Flame size={12} /> {multiplier}×
              </span>
            )}
            <span className="shoe-pill" title="Fresh vault boxes remaining before restock">
              Box {reserveCount}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
