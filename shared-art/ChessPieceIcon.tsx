import React from 'react';

export type ChessPieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type ChessSide = 'w' | 'b';

interface ChessPieceIconProps {
  type: ChessPieceType;
  side: ChessSide;
  className?: string;
}

/**
 * Physically-shaded 3D luxury chess pieces in two high-contrast MN8 Studio materials:
 * - White ('w'): Liquid Ice-Silver / Platinum with electric cyan crystal cores
 * - Black ('b'): Sculpted Volcanic Obsidian Chrome with glowing Burmese-Ruby crimson cores
 */
export const ChessPieceIcon: React.FC<ChessPieceIconProps> = React.memo(
  ({ type, side, className }) => {
    const isIce = side === 'w';
    const cyl = isIce ? 'url(#chess-ice-cyl)' : 'url(#chess-obs-cyl)';
    const sphere = isIce ? 'url(#chess-ice-sphere)' : 'url(#chess-obs-sphere)';
    const hi = isIce ? 'url(#chess-ice-hi)' : 'url(#chess-obs-hi)';
    const gem = isIce ? 'url(#mat-dia-mid)' : 'url(#mat-ruby-sphere)';
    const rim = isIce ? '#ffffff' : '#ff6b93';
    const rimSoft = isIce ? 'rgba(255,255,255,0.75)' : 'rgba(255,92,138,0.72)';
    const accentGlow = isIce ? '#67f2ff' : '#ff3b6b';

    switch (type) {
      case 'k':
        // 3D Sovereign King — tall fluted spire + glowing faceted cross finial
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Cross finial */}
            <rect x="29.5" y="4" width="5" height="14" rx="1.5" fill={cyl} stroke={rim} strokeWidth="0.7" />
            <rect x="24.5" y="8" width="15" height="4.8" rx="1.5" fill={hi} stroke={rim} strokeWidth="0.7" />
            <circle cx="32" cy="10.4" r="2.2" fill={gem} stroke="#fff" strokeWidth="0.5" />
            {/* Crown collar & arched sovereign head */}
            <path
              d="M17 24 C17 17 47 17 47 24 L43 34 H21 Z"
              fill={cyl}
              stroke={rimSoft}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            {/* Glowing energy band */}
            <ellipse cx="32" cy="34" rx="12" ry="3" fill={hi} stroke={accentGlow} strokeWidth="1" />
            {/* Tapered lathed torso */}
            <path d="M22 35 L18 50 H46 L42 35 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.7" />
            {/* Central jewel crest */}
            <polygon points="32,20 36,26 32,32 28,26" fill={gem} stroke="#ffffff" strokeWidth="0.7" />
            {/* Heavy stepped 3D pedestal base */}
            <path d="M13 55 C13 49 51 49 51 55 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="55.5" rx="19" ry="4" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
            <circle cx="24" cy="21" r="4" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'q':
        // 3D Imperial Queen — 5-peak coronet with glowing orb finials & hourglass spire
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* 5-peak sculpted coronet */}
            <path
              d="M12 20 L21 31 L24 14 L32 29 L40 14 L43 31 L52 20 L46 36 H18 Z"
              fill={cyl}
              stroke={rimSoft}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            {/* Peak orb finials */}
            <circle cx="12" cy="18.5" r="2.8" fill={sphere} stroke={rim} strokeWidth="0.6" />
            <circle cx="24" cy="12.5" r="3" fill={sphere} stroke={rim} strokeWidth="0.6" />
            <circle cx="32" cy="10.5" r="3.6" fill={gem} stroke="#fff" strokeWidth="0.7" />
            <circle cx="40" cy="12.5" r="3" fill={sphere} stroke={rim} strokeWidth="0.6" />
            <circle cx="52" cy="18.5" r="2.8" fill={sphere} stroke={rim} strokeWidth="0.6" />
            {/* Waist ring */}
            <ellipse cx="32" cy="36.5" rx="14" ry="3.2" fill={hi} stroke={accentGlow} strokeWidth="1" />
            {/* Sculpted body */}
            <path d="M21 38 L17 50 H47 L43 38 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.7" />
            <polygon points="32,39 35.5,44 32,48.5 28.5,44" fill={gem} stroke="#ffffff" strokeWidth="0.6" />
            {/* Pedestal base */}
            <path d="M13 55 C13 49 51 49 51 55 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="55.5" rx="19" ry="4" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
            <circle cx="31" cy="10" r="4" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'r':
        // 3D Fortress Rook — heavy cylindrical tower with beveled battlements & core slit
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Battlement crown */}
            <path
              d="M15 11 H23 V18 H28 V11 H36 V18 H41 V11 H49 V26 H15 Z"
              fill={cyl}
              stroke={rimSoft}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            {/* Beveled ledge */}
            <rect x="14" y="24" width="36" height="4.5" rx="1.8" fill={hi} stroke={accentGlow} strokeWidth="0.85" />
            {/* Heavy cylindrical tower shaft */}
            <path d="M19 28.5 L17 50 H47 L45 28.5 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.75" />
            {/* Glowing vertical arrow slit */}
            <rect x="29.5" y="33" width="5" height="12" rx="2.5" fill={gem} stroke="#fff" strokeWidth="0.6" />
            {/* Heavy fortress pedestal */}
            <path d="M13 55 C13 49 51 49 51 55 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="55.5" rx="19" ry="4" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
            <circle cx="19" cy="14" r="3.5" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'b':
        // 3D Mitered Bishop — sculpted dome with diagonal cleft & glowing crystal core
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Top orb finial */}
            <circle cx="32" cy="9.5" r="4" fill={gem} stroke="#ffffff" strokeWidth="0.8" />
            {/* Sculpted mitered dome */}
            <path
              d="M32 13 C44 18 46 31 41 37 H23 C18 31 20 18 32 13 Z"
              fill={sphere}
              stroke={rimSoft}
              strokeWidth="0.85"
            />
            {/* Precision diagonal miter cleft */}
            <path
              d="M35 19 L43 27"
              stroke={isIce ? '#0f172a' : '#ff4d7d'}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path d="M35 19 L42 26" stroke={accentGlow} strokeWidth="1.2" strokeLinecap="round" />
            {/* Center cross emblem */}
            <circle cx="31" cy="27" r="3" fill={gem} stroke="#fff" strokeWidth="0.6" />
            {/* Collar ring */}
            <ellipse cx="32" cy="38" rx="11.5" ry="3" fill={hi} stroke={accentGlow} strokeWidth="0.95" />
            {/* Tapered shaft */}
            <path d="M23 40 L18 51 H46 L41 40 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.7" />
            {/* Base */}
            <path d="M14 55.5 C14 50 50 50 50 55.5 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="56" rx="18" ry="3.8" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
            <circle cx="27" cy="20" r="4" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'n':
        // 3D Armored Knight — angular sculpted steed head with glowing visor eye & mane ridges
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Back armored mane plate */}
            <path
              d="M33 10 C46 13 51 27 47 48 H22 C24 39 29 36 31 32 L17 34 L12 28 L23 16 L24 9 Z"
              fill={cyl}
              stroke={rimSoft}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Sculpted bright cheek/jaw facet */}
            <path
              d="M24 10 L32 14 L34 25 L16 32 L12 28 L23 16 Z"
              fill={hi}
              opacity="0.85"
            />
            {/* Armored mane energy ribs */}
            <path d="M37 15 L44 21 M39 23 L46 29 M38 32 L45 38" stroke={accentGlow} strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
            {/* Glowing cyber-steed eye */}
            <polygon points="22,20 26.5,21.5 23,24.5" fill={gem} stroke="#ffffff" strokeWidth="0.7" />
            {/* Flared pedestal */}
            <path d="M14 55 C14 48.5 50 48.5 50 55 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="55.5" rx="18.5" ry="3.8" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
            <circle cx="25" cy="14" r="4" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'p':
      default:
        // 3D Sculpted Pawn — glossy orb crown, energy collar, and heavy flared pedestal
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Spherical orb head */}
            <circle cx="32" cy="21" r="10.5" fill={sphere} stroke={rimSoft} strokeWidth="0.9" />
            <circle cx="28" cy="17" r="4" fill="url(#pbr-sparkle)" />
            {/* Glowing collar ring */}
            <ellipse cx="32" cy="32.5" rx="10" ry="3" fill={hi} stroke={accentGlow} strokeWidth="1" />
            {/* Tapered body */}
            <path d="M25 34.5 L19 50 H45 L39 34.5 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.75" />
            {/* Subtle jewel dot */}
            <circle cx="32" cy="42" r="2.4" fill={gem} stroke="#fff" strokeWidth="0.55" />
            {/* Pedestal base */}
            <path d="M15 55 C15 49.5 49 49.5 49 55 Z" fill={cyl} stroke={rimSoft} strokeWidth="0.8" />
            <ellipse cx="32" cy="55.5" rx="17" ry="3.6" fill={hi} stroke={accentGlow} strokeWidth="0.9" />
          </svg>
        );
    }
  }
);
