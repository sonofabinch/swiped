import React from 'react';
import { COLOR_NAMES, LOOT_META } from '../game/loot';
import { LootColor, LootItem } from '../game/types';
import { LootIcon } from './LootIcon';

export type TileAnimMode =
  | 'idle'
  | 'catch_move'
  | 'catch_target'
  | 'quiet_exit'
  | 'win_exit'
  | 'gone';

export interface TileAnimPlan {
  mode: TileAnimMode;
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

export interface LootTileProps {
  item: LootItem;
  isSelected: boolean;
  isScoringTile: boolean;
  animPlan: TileAnimPlan | null;
  isHinted: boolean;
  isSwapPicked: boolean;
  isJustSwapped: boolean;
}

const COLOR_PIP: Record<LootColor, string> = {
  R: '◆',
  B: '●',
  G: '▲',
  Y: '★',
};

function getAnimClassesAndStyle(
  animPlan: TileAnimPlan | null,
  dealSeq: number
): {
  animClass: string;
  style: React.CSSProperties;
} {
  // Deterministic, asynchronous optical-illusion micro-rotation phase per tile
  // so no two neighboring treasures drift in sync!
  const driftDur = (9.4 + ((dealSeq * 17) % 11) * 0.42).toFixed(2);
  const driftDelay = (-(((dealSeq * 2.37) % 12.5))).toFixed(2);
  const baseDriftVars: Record<string, string | number> = {
    '--drift-dur': `${driftDur}s`,
    '--drift-delay': `${driftDelay}s`,
  };

  if (!animPlan || animPlan.mode === 'idle') {
    return {
      animClass: 'is-dealt',
      style: baseDriftVars as React.CSSProperties,
    };
  }

  const modeClassMap: Record<Exclude<TileAnimMode, 'idle'>, string> = {
    catch_move: 'anim-catch-move',
    catch_target: 'anim-catch-target',
    quiet_exit: 'anim-quiet-exit',
    win_exit: 'anim-win-exit',
    gone: 'anim-gone',
  };

  return {
    animClass: modeClassMap[animPlan.mode],
    style: {
      ...baseDriftVars,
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

export const LootTile: React.FC<LootTileProps> = React.memo(
  ({
    item,
    isSelected,
    isScoringTile,
    animPlan,
    isHinted,
    isSwapPicked,
    isJustSwapped,
  }) => {
    const { animClass, style } = getAnimClassesAndStyle(animPlan, item.dealSeq);
    const reverseDrift = item.dealSeq % 2 === 0;

    if (item.isWild) {
      return (
        <div
          key={item.dealSeq}
          className={[
            'loot-tile',
            'is-wild',
            reverseDrift ? 'is-drift-rev' : '',
            isSelected ? 'is-selected' : '',
            isScoringTile ? 'is-scoring' : '',
            animClass,
            isHinted ? 'is-hinted' : '',
            isSwapPicked ? 'is-swap-picked' : '',
            isJustSwapped ? 'is-just-swapped' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={style}
          aria-label="Skeleton Key Wild"
        >
          <div className="wild-shine" aria-hidden="true" />
          <div className="tile-fui-corners" aria-hidden="true" />
          <div className="tile-3d-stage is-wild-stage">
            <div className="tile-3d-shadow" aria-hidden="true" />
            <div className="tile-3d-object">
              <LootIcon isWild className="wild-key-svg" />
            </div>
          </div>
          <div className="wild-banner">KEY // WILD</div>
        </div>
      );
    }

    const meta = LOOT_META[item.tier];

    return (
      <div
        key={item.dealSeq}
        className={[
          'loot-tile',
          `loot-color-${item.color.toLowerCase()}`,
          reverseDrift ? 'is-drift-rev' : '',
          isSelected ? 'is-selected' : '',
          isScoringTile ? 'is-scoring' : '',
          animClass,
          isHinted ? 'is-hinted' : '',
          isSwapPicked ? 'is-swap-picked' : '',
          isJustSwapped ? 'is-just-swapped' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={style}
        aria-label={`${COLOR_NAMES[item.color]} ${meta.name} (${item.tier})`}
      >
        {/* Precision FUI corner reticles */}
        <div className="tile-fui-corners" aria-hidden="true" />

        {/* Top bar: Luminous Geometric Number + Channel Pip */}
        <div className="tile-top-row">
          <span className="tile-number">{item.tier}</span>
          <span className="tile-color-pip" aria-hidden="true">
            {COLOR_PIP[item.color]}
          </span>
        </div>

        {/* 3D Floating Object Stage with Counter-Shifting Shadow & Micro-Rotation */}
        <div className="tile-3d-stage">
          <div className="tile-3d-shadow" aria-hidden="true" />
          <div className="tile-3d-object">
            <LootIcon tier={item.tier} color={item.color} className="tile-svg-icon" />
          </div>
        </div>
      </div>
    );
  }
);
