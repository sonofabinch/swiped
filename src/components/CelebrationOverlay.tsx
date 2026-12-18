import React from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { formatRank, formatSuitSymbol } from '../game/poker';
import { Card } from '../game/types';

export interface HandCelebration {
  id: number;
  handLabel: string;
  pointsText: string;
  subtitle: string;
  tier: number; // 0..10
  cards: Card[];
  scoringIndices: number[];
}

interface CelebrationOverlayProps {
  celebration: HandCelebration | null;
  fourColorDeck: boolean;
  onDismiss: () => void;
}

// Deterministic burst particles for crisp zero-layout-thrash CSS animations
const BURST_PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 2 === 0 ? 0.12 : -0.12);
  const dist = 95 + (i % 4) * 38;
  const x = Math.round(Math.cos(angle) * dist);
  const y = Math.round(Math.sin(angle) * dist - 20);
  const delay = (i % 5) * 0.035;
  const rot = (i % 2 === 0 ? 1 : -1) * (160 + (i % 4) * 60);
  const glyph = i % 3 === 0 ? '★' : i % 3 === 1 ? '●' : '✦';
  return { id: i, x, y, delay, rot, glyph };
});

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  celebration,
  fourColorDeck,
  onDismiss,
}) => {
  if (!celebration) return null;

  const isMega = celebration.tier >= 6; // Full House, Quads, Straight Flush, Royal, 5-of-a-Kind
  const isBig = celebration.tier >= 3 && celebration.tier < 6; // Trips, Straight, Flush
  const isSmall = celebration.tier < 3;

  const scoringSet = new Set(celebration.scoringIndices);
  const particleCount = isMega ? 22 : isBig ? 12 : 0;

  return (
    <div
      key={celebration.id}
      className={[
        'celebration-layer',
        isMega ? 'is-mega' : isBig ? 'is-big' : 'is-small',
      ].join(' ')}
      onClick={isMega ? onDismiss : undefined}
    >
      {/* Radiant sunburst glow for Big & Mega hands */}
      {(isBig || isMega) && <div className="celebration-rays" aria-hidden="true" />}

      {/* Flying gold coins & royal stars */}
      {particleCount > 0 && (
        <div className="particle-origin" aria-hidden="true">
          {BURST_PARTICLES.slice(0, particleCount).map((p) => (
            <span
              key={p.id}
              className={`burst-particle ${p.id % 2 === 0 ? 'is-coin' : 'is-star'}`}
              style={
                {
                  '--px': `${p.x}px`,
                  '--py': `${p.y}px`,
                  '--prot': `${p.rot}deg`,
                  '--pdelay': `${p.delay}s`,
                } as React.CSSProperties
              }
            >
              {p.glyph}
            </span>
          ))}
        </div>
      )}

      {/* Main Callout Card */}
      <div className={`celebration-banner tier-${Math.min(celebration.tier, 7)}`}>
        {isMega && (
          <div className="celebration-kicker">
            <Crown size={15} /> ROYAL JACKPOT! <Crown size={15} />
          </div>
        )}
        {isBig && (
          <div className="celebration-kicker">
            <Sparkles size={13} /> GREAT HAND!
          </div>
        )}

        <div className="celebration-title">
          {celebration.handLabel}
          {isMega ? '!!' : isBig ? '!' : ''}
        </div>

        {/* Fanned Mini Winning Cards — never wonder what hand you just hit! */}
        {!isSmall && (
          <div className="celebration-mini-cards" aria-hidden="true">
            {celebration.cards.map((card, idx) => {
              const isMatch = scoringSet.has(idx);
              if (card.isWild) {
                return (
                  <span
                    key={`${card.id}-${idx}`}
                    className={`mini-card is-wild ${isMatch ? 'is-match' : ''}`}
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
                  className={`mini-card ${suitClass} ${isMatch ? 'is-match' : 'is-dim'}`}
                >
                  {formatRank(card.rank)}
                  {formatSuitSymbol(card.suit)}
                </span>
              );
            })}
          </div>
        )}

        <div className="celebration-points">{celebration.pointsText}</div>
        {celebration.subtitle && <div className="celebration-sub">{celebration.subtitle}</div>}
      </div>
    </div>
  );
};
