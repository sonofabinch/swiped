import React from 'react';
import { ArrowRight, Award, KeyRound, RotateCcw, ShieldAlert, Trophy, X } from 'lucide-react';
import { formatCash, HAUL_DEFINITIONS } from '../game/loot';
import {
  BurglarGadget,
  GadgetId,
  GameSettings,
  HeistLocation,
  HighScoreRecord,
  LootTier,
  RunStats,
  SecurityBoss,
} from '../game/types';
import { GadgetIcon } from '../../../shared-art/GadgetIcon';
import { LootIcon } from '../../../shared-art/LootIcon';

const ALL_TIERS: LootTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Heist Loot Guide</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="modal-sub">
          Tap any 2 boxes to <strong>Swap</strong> (1 free per swipe), then swipe across any row or
          column! Match identical treasures or line up 5 in rarity order (<strong>Vault Combo</strong>
          ). <strong>Skeleton Keys</strong> are <strong>WILD</strong>!
        </p>
        <div className="guide-order-strip" aria-label="Treasure order 1 to 9">
          {ALL_TIERS.map((t) => (
            <span key={t} className="guide-order-item">
              <LootIcon tier={t} className="guide-order-svg" />
              <span>{t}</span>
            </span>
          ))}
        </div>
        <div className="hands-table">
          {HAUL_DEFINITIONS.map((h) => (
            <div key={h.id} className="hand-row">
              <div>
                <div className="hand-row-title">{h.label}</div>
                <div className="hand-row-ex">{h.example}</div>
              </div>
              <div className={`hand-row-pts ${h.baseValue === 0 ? 'is-zero' : ''}`}>
                {h.baseValue > 0 ? `+${formatCash(h.baseValue)}` : 'Refill'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onChange, onClose }) => {
  const toggle = (key: keyof GameSettings) => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Burglar Gear Settings</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-list">
          <label className="setting-item">
            <div>
              <div className="setting-title">Show Vault Numbers (1–9)</div>
              <div className="setting-desc">
                Off = pure 3D treasures only • On = show numbers for spotting Vault Combos
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showNumbers}
              onChange={() => toggle('showNumbers')}
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Vault Sensor Pips</div>
              <div className="setting-desc">
                Subtle edge sensors glow when a row/col holds a Hat Trick (3+) or better
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.sensorPipsEnabled}
              onChange={() => toggle('sensorPipsEnabled')}
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Diagonal Swipes (1.5× Bonus)</div>
              <div className="setting-desc">
                Allow swiping corner-to-corner across the vault wall
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.diagonalsEnabled}
              onChange={() => toggle('diagonalsEnabled')}
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Sound Effects</div>
              <div className="setting-desc">Lock clicks, treasure clinks, and vault fanfare</div>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={() => toggle('soundEnabled')}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

interface GadgetAwardModalProps {
  clearedFloor: number;
  nextLocation: HeistLocation;
  isNewAct: boolean;
  bonusK: number;
  award: BurglarGadget;
  upcomingBoss: SecurityBoss | null;
  onContinue: () => void;
}

export const GadgetAwardModal: React.FC<GadgetAwardModalProps> = ({
  clearedFloor,
  nextLocation,
  isNewAct,
  bonusK,
  award,
  upcomingBoss,
  onContinue,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-card award-modal">
        <div className="gameover-badge">
          <KeyRound size={14} /> FLOOR {clearedFloor} CRACKED!
        </div>

        {/* Sculpted 3D Trophy Pedestal Showcase */}
        <div className="award-stage">
          <div className="award-rays" aria-hidden="true" />
          <div className="award-ring" aria-hidden="true" />
          <div className="award-shadow" aria-hidden="true" />
          <div className="award-3d-wrap">
            <GadgetIcon id={award.id} className="award-icon-svg" />
          </div>
        </div>

        <div className="award-kicker">// GEAR AWARD UNLOCKED //</div>
        <h2 className="award-title">{award.title}</h2>
        <p className="award-desc">{award.description}</p>

        {bonusK > 0 && (
          <p className="perk-bonus">
            Spare swipes netted <strong>+{formatCash(bonusK)} getaway bonus</strong>!
          </p>
        )}

        {isNewAct && (
          <p className="new-act-banner">
            Infiltrating <strong>{nextLocation.name}</strong> — {nextLocation.subtitle}
          </p>
        )}

        {upcomingBoss && (
          <div className="upcoming-boss-alert">
            <div className="upcoming-boss-head">
              <ShieldAlert size={14} /> SECURITY ALERT (FLOOR {clearedFloor + 1}):{' '}
              {upcomingBoss.title}
            </div>
            <div className="upcoming-boss-desc">{upcomingBoss.description}</div>
          </div>
        )}

        <button className="btn-primary award-cta" onClick={onContinue}>
          Equip &amp; Floor {clearedFloor + 1} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  stats: RunStats;
  highScore: HighScoreRecord;
  isNewBest: boolean;
  bestMissedHaul: string | null;
  earnedGadgetIds: GadgetId[];
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  highScore,
  isNewBest,
  bestMissedHaul,
  earnedGadgetIds,
  onPlayAgain,
  onBackToMenu,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-card gameover-card">
        <div className="gameover-badge">
          {isNewBest ? (
            <>
              <Trophy size={16} /> NEW HEIST RECORD!
            </>
          ) : (
            <>
              <Award size={16} /> CAUGHT BY SECURITY!
            </>
          )}
        </div>

        <h2 className="gameover-score">{formatCash(stats.haulTotal)}</h2>
        <div className="gameover-mode">
          {stats.mode === 'caper' ? 'The Caper (3-Act Heist)' : 'Vault Run (Relaxed)'} •{' '}
          {stats.locationName}
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-label">Floor</span>
            <span className="stat-val">{stats.floor}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Swipes</span>
            <span className="stat-val">{stats.swipes}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Best Streak</span>
            <span className="stat-val">{stats.maxStreak}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">All-Time Haul</span>
            <span className="stat-val">{formatCash(highScore.bestHaul)}</span>
          </div>
        </div>

        {stats.bestHaul && (
          <div className="gameover-highlight">
            Biggest Score: <strong>{stats.bestHaul.label}</strong>
          </div>
        )}

        {bestMissedHaul && (
          <div className="gameover-missed">
            Left in the vault: <strong>{bestMissedHaul}</strong>
          </div>
        )}

        {earnedGadgetIds.length > 0 && (
          <div className="gameover-gear-box">
            <span className="gameover-gear-label">AWARDS EARNED</span>
            <div className="gameover-gear-row">
              {earnedGadgetIds.map((gid, idx) => (
                <span key={`${gid}-${idx}`} className="gameover-gear-chip">
                  <GadgetIcon id={gid} className="gameover-gear-svg" />
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="gameover-actions">
          <button className="btn-primary" onClick={onPlayAgain}>
            <RotateCcw size={18} /> Pull Another Job
          </button>
          <button className="btn-secondary" onClick={onBackToMenu}>
            Change Mode
          </button>
        </div>
      </div>
    </div>
  );
};
