import React from 'react';

export type ChessPieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type ChessSide = 'w' | 'b';

interface ChessPieceIconProps {
  type: ChessPieceType;
  side: ChessSide;
  className?: string;
}

/**
 * Physically-shaded 3D chess pieces with bold, unmistakable macro-silhouettes
 * designed for instant at-a-glance readability on mobile & desktop:
 * - White ('w'): Mirror Ice-Silver / Platinum with crisp deep-navy contour edges
 * - Black ('b'): Luminous Sculpted Crimson-Obsidian Ruby with bold garnet-obsidian depth
 */
export const ChessPieceIcon: React.FC<ChessPieceIconProps> = React.memo(
  ({ type, side, className }) => {
    const isIce = side === 'w';
    const cyl = isIce ? 'url(#chess-ice-cyl)' : 'url(#chess-obs-cyl)';
    const sphere = isIce ? 'url(#chess-ice-sphere)' : 'url(#chess-obs-sphere)';
    const hi = isIce ? 'url(#chess-ice-hi)' : 'url(#chess-obs-hi)';
    const gem = isIce ? 'url(#mat-dia-mid)' : 'url(#mat-ruby-sphere)';

    // Strong outer contour keeps silhouettes razor-sharp on BOTH light & dark tiles
    const outline = isIce ? '#0d223b' : '#26030d';
    const innerRim = isIce ? '#ffffff' : '#ffb3c6';
    const bandAccent = isIce ? '#0ea5e9' : '#ff6b8b';

    switch (type) {
      case 'k':
        // KING — Tallest piece with unmistakable HUGE Sovereign Cross finial on top
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Oversized bold sovereign cross */}
            <path
              d="M28.5 3 H35.5 V8 H42 V14.5 H35.5 V20 H28.5 V14.5 H22 V8 H28.5 Z"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="11.2" r="2.2" fill={gem} stroke={innerRim} strokeWidth="0.7" />

            {/* Broad imperial crown head */}
            <path
              d="M15 26 C15 19 49 19 49 26 L44 37 H20 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Sculpted waist collar */}
            <ellipse
              cx="32"
              cy="37"
              rx="13.5"
              ry="3.2"
              fill={hi}
              stroke={outline}
              strokeWidth="1.6"
            />
            {/* Sturdy tapered column */}
            <path
              d="M21 39 L16 52 H48 L43 39 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Heavy stepped 3D base */}
            <rect
              x="11"
              y="51"
              width="42"
              height="8"
              rx="4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            {/* Subtle specular highlights */}
            <line x1="16" y1="53.5" x2="36" y2="53.5" stroke={innerRim} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
            <circle cx="24" cy="24" r="3.6" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'q':
        // QUEEN — Dramatic wide 5-point starburst tiara with 5 prominent glossy orb tips
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Wide 5-peak fanned coronet */}
            <path
              d="M8 19 L19 33 L21 13 L32 30 L43 13 L45 33 L56 19 L47 40 H17 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* 5 prominent spherical crown orbs */}
            <circle cx="8" cy="16.5" r="3.8" fill={sphere} stroke={outline} strokeWidth="1.6" />
            <circle cx="21" cy="11" r="3.8" fill={sphere} stroke={outline} strokeWidth="1.6" />
            <circle cx="32" cy="9" r="4.4" fill={gem} stroke={outline} strokeWidth="1.6" />
            <circle cx="43" cy="11" r="3.8" fill={sphere} stroke={outline} strokeWidth="1.6" />
            <circle cx="56" cy="16.5" r="3.8" fill={sphere} stroke={outline} strokeWidth="1.6" />

            {/* Pinched waist ring */}
            <ellipse
              cx="32"
              cy="40"
              rx="15"
              ry="3.4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.6"
            />
            {/* Flared lower dress */}
            <path
              d="M19 42 L15 52 H49 L45 42 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Heavy pedestal */}
            <rect
              x="11"
              y="51"
              width="42"
              height="8"
              rx="4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            <line x1="16" y1="53.5" x2="36" y2="53.5" stroke={innerRim} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
            <circle cx="31" cy="8.2" r="3.2" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'r':
        // ROOK — Flat-topped boxy fortress castle with 3 BIG square battlements
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Chunky 3-merlon battlement head */}
            <path
              d="M12 10 H22 V19 H27 V10 H37 V19 H42 V10 H52 V27 H12 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Bold stone ledge */}
            <rect
              x="11"
              y="24"
              width="42"
              height="6"
              rx="2"
              fill={hi}
              stroke={outline}
              strokeWidth="1.8"
            />
            {/* Wide sturdy straight castle tower */}
            <path
              d="M17 30 L15 52 H49 L47 30 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Subtle glowing slit */}
            <rect
              x="29.5"
              y="35"
              width="5"
              height="11"
              rx="2.5"
              fill={bandAccent}
              stroke={outline}
              strokeWidth="1.2"
            />
            {/* Heavy flat fortress base */}
            <rect
              x="10"
              y="51"
              width="44"
              height="8"
              rx="3"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            <line x1="15" y1="26.5" x2="35" y2="26.5" stroke={innerRim} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          </svg>
        );

      case 'b':
        // BISHOP — Sleek pointed teardrop miter with top orb & BIG deep diagonal notch
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Top spherical finial */}
            <circle cx="32" cy="8.5" r="4.5" fill={sphere} stroke={outline} strokeWidth="1.7" />
            {/* Pointed teardrop miter dome with bold carved diagonal notch */}
            <path
              d="M32 13 C20 19 17 33 21 40 H43 C47 34 46 25 43 20 L35 28 L31 24 L39 16 C37 14.5 34.5 13.5 32 13 Z"
              fill={sphere}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Sculpted collar */}
            <ellipse
              cx="32"
              cy="40.5"
              rx="13"
              ry="3.4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.7"
            />
            {/* Tapered shaft */}
            <path
              d="M23 42.5 L17 52 H47 L41 42.5 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Pedestal base */}
            <rect
              x="12"
              y="51"
              width="40"
              height="8"
              rx="4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            <circle cx="26" cy="22" r="3.6" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 'n':
        // KNIGHT — Bold unmistakable classic 3D armored horse head profile
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Sculpted horse head, pointed ear, projecting muzzle & arched mane */}
            <path
              d="M25 7 L31 12 C42 12 52 21 52 37 C52 43 49 48 47 52 H17 C17 44 23 39 27 33 L16 36 C12 37 8 34 8 30 C8 27 10 24 13 22 L22 14 L22 7 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Bright sculpted front cheek & muzzle plane for strong 3D form */}
            <path
              d="M24 11 L32 15 L31 28 L14 34 C11 34 9.5 32 9.5 29.5 C9.5 27.5 11 25 14 23 L23 15 Z"
              fill={hi}
              opacity="0.88"
            />
            {/* Mane ridge highlight curves */}
            <path
              d="M38 16 C44 19 47 26 47 34"
              fill="none"
              stroke={innerRim}
              strokeWidth="2.1"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* Clear eye & nostril accents */}
            <circle cx="22" cy="21" r="2.4" fill={outline} />
            <circle cx="21.4" cy="20.4" r="0.9" fill={innerRim} />
            <circle cx="12.5" cy="29.5" r="1.3" fill={outline} />

            {/* Heavy pedestal base */}
            <rect
              x="11"
              y="51"
              width="42"
              height="8"
              rx="4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            <line x1="16" y1="53.5" x2="36" y2="53.5" stroke={innerRim} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </svg>
        );

      case 'p':
      default:
        // PAWN — Noticeably shorter & simpler: big glossy round sphere head + clean conical base
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Big clean glossy orb head */}
            <circle
              cx="32"
              cy="24"
              r="11.5"
              fill={sphere}
              stroke={outline}
              strokeWidth="1.9"
            />
            <circle cx="27.5" cy="19.5" r="4" fill="url(#pbr-sparkle)" />
            {/* Collar ring */}
            <ellipse
              cx="32"
              cy="36"
              rx="10.5"
              ry="3"
              fill={hi}
              stroke={outline}
              strokeWidth="1.7"
            />
            {/* Simple sturdy cone body */}
            <path
              d="M24 38 L17 52 H47 L40 38 Z"
              fill={cyl}
              stroke={outline}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Compact pedestal base */}
            <rect
              x="13"
              y="51"
              width="38"
              height="8"
              rx="4"
              fill={hi}
              stroke={outline}
              strokeWidth="1.9"
            />
            <line x1="18" y1="53.5" x2="35" y2="53.5" stroke={innerRim} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </svg>
        );
    }
  }
);
