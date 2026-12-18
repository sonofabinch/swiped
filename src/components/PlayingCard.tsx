import React from 'react';
import { formatRank, formatSuitSymbol } from '../game/poker';
import { Card } from '../game/types';

export type CardAnimMode =
  | 'idle'
  | 'catch_move'
  | 'catch_target'
  | 'quiet_exit'
  | 'win_exit'
  | 'gone';

export interface CardAnimPlan {
  mode: CardAnimMode;
  gatherX: number;
  gatherY: number;
  fanX: number;
  fanY: number;
  fanRot: number;
  exitX: number;
  exitY: number;
  delayMs: number;
  durMs: number;
  zIndex: number;
}

export interface PlayingCardProps {
  card: Card;
  fourColorDeck: boolean;
  isSelected: boolean;
  isScoringCard: boolean;
  animPlan: CardAnimPlan | null;
  isHinted: boolean;
  isSwapPicked: boolean;
  isJustSwapped: boolean;
}

function getCourtWatermark(rank: number): string | null {
  switch (rank) {
    case 14:
      return '✦';
    case 13:
      return '♔';
    case 12:
      return '♕';
    case 11:
      return '⚔';
    default:
      return null;
  }
}

function getAnimClassesAndStyle(animPlan: CardAnimPlan | null): {
  animClass: string;
  style: React.CSSProperties | undefined;
} {
  if (!animPlan || animPlan.mode === 'idle') {
    return { animClass: 'is-dealt', style: undefined };
  }

  const modeClassMap: Record<Exclude<CardAnimMode, 'idle'>, string> = {
    catch_move: 'anim-catch-move',
    catch_target: 'anim-catch-target',
    quiet_exit: 'anim-quiet-exit',
    win_exit: 'anim-win-exit',
    gone: 'anim-gone',
  };

  return {
    animClass: modeClassMap[animPlan.mode],
    style: {
      '--gather-x': `${animPlan.gatherX}px`,
      '--gather-y': `${animPlan.gatherY}px`,
      '--fan-x': `${animPlan.fanX}px`,
      '--fan-y': `${animPlan.fanY}px`,
      '--fan-rot': `${animPlan.fanRot}deg`,
      '--exit-x': `${animPlan.exitX}px`,
      '--exit-y': `${animPlan.exitY}px`,
      '--anim-delay': `${animPlan.delayMs}ms`,
      '--anim-dur': `${animPlan.durMs}ms`,
      zIndex: animPlan.zIndex,
    } as React.CSSProperties,
  };
}

export const PlayingCard: React.FC<PlayingCardProps> = React.memo(
  ({
    card,
    fourColorDeck,
    isSelected,
    isScoringCard,
    animPlan,
    isHinted,
    isSwapPicked,
    isJustSwapped,
  }) => {
    const { animClass, style } = getAnimClassesAndStyle(animPlan);

    if (card.isWild) {
      return (
        <div
          key={card.dealSeq}
          className={[
            'playing-card',
            'is-wild',
            isSelected ? 'is-selected' : '',
            isScoringCard ? 'is-scoring' : '',
            animClass,
            isHinted ? 'is-hinted' : '',
            isSwapPicked ? 'is-swap-picked' : '',
            isJustSwapped ? 'is-just-swapped' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={style}
          aria-label="Wild Jester"
        >
          <div className="wild-shine" aria-hidden="true" />
          <div className="wild-crown-big" aria-hidden="true">
            ♛
          </div>
          <div className="wild-banner">WILD</div>
        </div>
      );
    }

    const rankStr = formatRank(card.rank);
    const suitSym = formatSuitSymbol(card.suit);
    const isFace = card.rank >= 11;
    const courtMark = getCourtWatermark(card.rank);

    const suitClass = fourColorDeck
      ? `suit-4c-${card.suit.toLowerCase()}`
      : card.suit === 'H' || card.suit === 'D'
        ? 'suit-red'
        : 'suit-black';

    return (
      <div
        key={card.dealSeq}
        className={[
          'playing-card',
          suitClass,
          isFace ? 'is-face-card' : '',
          rankStr === '10' ? 'is-ten' : '',
          isSelected ? 'is-selected' : '',
          isScoringCard ? 'is-scoring' : '',
          animClass,
          isHinted ? 'is-hinted' : '',
          isSwapPicked ? 'is-swap-picked' : '',
          isJustSwapped ? 'is-just-swapped' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={style}
        aria-label={`${rankStr} of ${card.suit}`}
      >
        <div className="card-bg-suit" aria-hidden="true">
          {suitSym}
        </div>
        <div className="card-hero-rank">{rankStr}</div>
        <div className="card-bottom-row" aria-hidden="true">
          {courtMark && <span className="card-court-mark">{courtMark}</span>}
          <span className="card-suit-bold">{suitSym}</span>
        </div>
      </div>
    );
  }
);
