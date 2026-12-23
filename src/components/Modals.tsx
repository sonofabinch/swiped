import React from 'react';
import { Award, Crown, RotateCcw, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { GadgetIcon } from '../../shared-art/GadgetIcon';
import { PERK_AWARD_ICON } from '../game/modes';
import { HAND_DEFINITIONS } from '../game/poker';
import {
  BossRule,
  GameSettings,
  HighScoreRecord,
  RoyaleVenue,
  RunStats,
  TavernPerk,
} from '../game/types';

interface HandsModalProps {
  onClose: () => void;
}

export const HandsModal: React.FC<HandsModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Royal Hand Payouts</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="modal-sub">
          Tap any 2 cards to <strong>Swap</strong> (1 free per swipe), then swipe a row or column!{' '}
          <strong>Wild Jesters (♛)</strong> become any card needed for the strongest hand.
        </p>
        <div className="hands-table">
          {HAND_DEFINITIONS.map((h) => (
            <div key={h.id} className="hand-row">
              <div>
                <div className="hand-row-title">{h.label}</div>
                <div className="hand-row-ex">{h.example}</div>
              </div>
              <div className={`hand-row-pts ${h.basePoints === 0 ? 'is-zero' : ''}`}>
                {h.basePoints > 0 ? `+${h.basePoints}` : 'Refresh'}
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
  const toggle = (key: 'soundEnabled' | 'fourColorDeck' | 'diagonalsEnabled' | 'lineGlintEnabled') => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Tavern Settings</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-list">
          <label className="setting-item">
            <div>
              <div className="setting-title">4-Color Royal Deck</div>
              <div className="setting-desc">
                Crimson ♥, Charcoal ♠, Royal Blue ♦, Emerald ♣
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.fourColorDeck}
              onChange={() => toggle('fourColorDeck')}
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Royal Short Deck (6–Ace + 2 Jesters)</div>
              <div className="setting-desc">
                Off = Classic 52-card deck + 2 Jesters (applies next game)
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.deckStyle === 'royal'}
              onChange={() =>
                onChange({
                  ...settings,
                  deckStyle: settings.deckStyle === 'royal' ? 'classic' : 'royal',
                })
              }
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Golden Line Glints</div>
              <div className="setting-desc">
                Subtle edge gems glow when a row/col holds Trips or better
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.lineGlintEnabled}
              onChange={() => toggle('lineGlintEnabled')}
            />
          </label>

          <label className="setting-item">
            <div>
              <div className="setting-title">Diagonal Swipes (1.5× Bonus)</div>
              <div className="setting-desc">
                Allow swiping corner-to-corner along the 2 main diagonals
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
              <div className="setting-desc">Card swaps, sweeps, chimes, and shuffles</div>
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

interface PerkModalProps {
  clearedRound: number;
  bonusPoints: number;
  award: TavernPerk;
  nextVenue: RoyaleVenue;
  isNewAct: boolean;
  upcomingBoss: BossRule | null;
  onClaim: (perk: TavernPerk) => void;
}

export const PerkModal: React.FC<PerkModalProps> = ({
  clearedRound,
  bonusPoints,
  award,
  nextVenue,
  isNewAct,
  upcomingBoss,
  onClaim,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-card perk-modal royale-award-modal">
        <div className="gameover-badge">
          <Crown size={15} /> ROUND {clearedRound} CLEARED!
        </div>

        <div className="royale-award-stage">
          <div className="royale-award-ring" />
          <GadgetIcon id={PERK_AWARD_ICON[award.id]} className="royale-award-svg" />
        </div>

        <h2 className="perk-heading">{award.title}</h2>
        <p className="royale-award-desc">{award.description}</p>

        {bonusPoints > 0 && (
          <p className="perk-bonus">
            Leftover swipes earned <strong>+{bonusPoints} bonus points</strong>!
          </p>
        )}

        {isNewAct && (
          <div className="royale-venue-banner">
            <Sparkles size={14} /> ENTERING ACT {nextVenue.actNumber}:{' '}
            <strong>{nextVenue.name}</strong> ({nextVenue.materialLabel})
          </div>
        )}

        {upcomingBoss && (
          <div className="upcoming-boss-alert">
            <div className="upcoming-boss-head">
              <Swords size={14} /> INCOMING BOSS (ROUND {clearedRound + 1}): {upcomingBoss.title}
            </div>
            <div className="upcoming-boss-desc">{upcomingBoss.description}</div>
          </div>
        )}

        <button className="btn-primary" onClick={() => onClaim(award)}>
          <Crown size={17} /> Claim &amp; Advance to Round {clearedRound + 1}
        </button>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  stats: RunStats;
  highScore: HighScoreRecord;
  isNewBest: boolean;
  bestMissedHand: string | null;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  highScore,
  isNewBest,
  bestMissedHand,
  onPlayAgain,
  onBackToMenu,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-card gameover-card">
        <div className="gameover-badge">
          {isNewBest ? (
            <>
              <Trophy size={16} /> NEW ROYAL RECORD!
            </>
          ) : (
            <>
              <Award size={16} /> THE HOUSE CLAIMS THE TABLE
            </>
          )}
        </div>

        <h2 className="gameover-score">{stats.score.toLocaleString()}</h2>
        <div className="gameover-mode">
          {stats.mode === 'ante' ? 'Royal Ante (Relaxed)' : 'Tavern Stakes (Beat the House)'}
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-label">Round</span>
            <span className="stat-val">{stats.level}</span>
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
            <span className="stat-label">All-Time Best</span>
            <span className="stat-val">{highScore.bestScore.toLocaleString()}</span>
          </div>
        </div>

        {stats.bestHand && (
          <div className="gameover-highlight">
            Best Hand Swiped: <strong>{stats.bestHand.label}</strong>
          </div>
        )}

        {bestMissedHand && (
          <div className="gameover-missed">
            Still on the board: <strong>{bestMissedHand}</strong>
          </div>
        )}

        <div className="gameover-actions">
          <button className="btn-primary" onClick={onPlayAgain}>
            <RotateCcw size={18} /> Deal Again
          </button>
          <button className="btn-secondary" onClick={onBackToMenu}>
            Change Mode
          </button>
        </div>
      </div>
    </div>
  );
};
