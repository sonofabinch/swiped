import React from 'react';
import { Gem, Sparkles } from 'lucide-react';
import { LootItem } from '../game/types';
import { LootIcon } from './LootIcon';

export interface HaulCelebration {
  id: number;
  haulLabel: string;
  payoutText: string;
  subtitle: string;
  tier: number;
  items: LootItem[];
  scoringIndices: number[];
}

interface CelebrationOverlayProps {
  celebration: HaulCelebration | null;
  onDismiss: () => void;
}

const BURST_PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 2 === 0 ? 0.12 : -0.12);
  const dist = 95 + (i % 4) * 38;
  const x = Math.round(Math.cos(angle) * dist);
  const y = Math.round(Math.sin(angle) * dist - 20);
  const delay = (i % 5) * 0.035;
  const rot = (i % 2 === 0 ? 1 : -1) * (160 + (i % 4) * 60);
  const glyph = i % 3 === 0 ? '◆' : i % 3 === 1 ? '+' : '◇';
  return { id: i, x, y, delay, rot, glyph };
});

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  celebration,
  onDismiss,
}) => {
  if (!celebration) return null;

  const isMega = celebration.tier >= 6;
  const isBig = celebration.tier >= 3 && celebration.tier < 6;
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
      {(isBig || isMega) && (
        <>
          <div className="celebration-rays" aria-hidden="true" />
          <div className="celebration-shockwave" aria-hidden="true" />
        </>
      )}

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

      <div className={`celebration-banner tier-${Math.min(celebration.tier, 7)}`}>
        {isMega && (
          <div className="celebration-kicker">
            <Gem size={14} /> // VAULT BREACH JACKPOT // <Gem size={14} />
          </div>
        )}
        {isBig && (
          <div className="celebration-kicker">
            <Sparkles size={13} /> // CLEAN EXTRACTION //
          </div>
        )}

        <div className="celebration-title">
          {celebration.haulLabel}
          {isMega ? '!!' : isBig ? '!' : ''}
        </div>

        {!isSmall && (
          <div className="celebration-mini-items" aria-hidden="true">
            {celebration.items.map((item, idx) => {
              const isMatch = scoringSet.has(idx);
              if (item.isWild) {
                return (
                  <span
                    key={`${item.id}-${idx}`}
                    className={`mini-loot is-wild ${isMatch ? 'is-match' : ''}`}
                  >
                    <LootIcon isWild className="mini-loot-svg" />
                  </span>
                );
              }
              return (
                <span
                  key={`${item.id}-${idx}`}
                  className={`mini-loot loot-color-${item.color.toLowerCase()} ${
                    isMatch ? 'is-match' : 'is-dim'
                  }`}
                >
                  <span className="mini-loot-num">{item.tier}</span>
                  <LootIcon tier={item.tier} color={item.color} className="mini-loot-svg" />
                </span>
              );
            })}
          </div>
        )}

        <div className="celebration-points">{celebration.payoutText}</div>
        {celebration.subtitle && <div className="celebration-sub">{celebration.subtitle}</div>}
      </div>
    </div>
  );
};
