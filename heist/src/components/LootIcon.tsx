import React from 'react';
import { LootTier } from '../game/types';

interface LootIconProps {
  tier?: LootTier;
  isWild?: boolean;
  className?: string;
}

/**
 * Hand-crafted, bold, high-contrast SVG treasure silhouettes engineered
 * for instant readability in a 5×5 grid on iPhone screens.
 */
export const LootIcon: React.FC<LootIconProps> = React.memo(({ tier, isWild, className }) => {
  if (isWild) {
    // Skeleton Key Wild
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g fill="currentColor" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5">
          <circle cx="21" cy="24" r="13" fill="none" stroke="currentColor" strokeWidth="6" />
          <circle cx="21" cy="24" r="4" />
          <path d="M31 28 L56 53 L50 59 L45 54 L41 58 L36 53 L41 48 L26 33 Z" />
        </g>
      </svg>
    );
  }

  switch (tier) {
    case 1:
      // Coin Pouch
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M23 11 L41 11 L37 21 L27 21 Z"
            fill="currentColor"
            opacity="0.88"
          />
          <path
            d="M25 22 C13 28 11 45 17 53 C21 58 43 58 47 53 C53 45 51 28 39 22 Z"
            fill="currentColor"
          />
          <rect x="24" y="19" width="16" height="5" rx="2.5" fill="rgba(255,255,255,0.65)" />
          <text
            x="32"
            y="47"
            textAnchor="middle"
            fontSize="21"
            fontWeight="900"
            fill="rgba(255,255,255,0.9)"
            fontFamily="system-ui, sans-serif"
          >
            $
          </text>
        </svg>
      );

    case 2:
      // Pocket Watch
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="11" r="5" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <rect x="28" y="15" width="8" height="5" rx="2" fill="currentColor" />
          <circle cx="32" cy="38" r="20" fill="currentColor" />
          <circle cx="32" cy="38" r="14" fill="rgba(255,255,255,0.88)" />
          <path
            d="M32 28 L32 38 L40 42"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="38" r="2.6" fill="currentColor" />
        </svg>
      );

    case 3:
      // Gem Ring
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="41"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
          />
          <polygon
            points="32,7 45,18 32,29 19,18"
            fill="currentColor"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="32,11 39,18 32,24 25,18" fill="rgba(255,255,255,0.42)" />
        </svg>
      );

    case 4:
      // Royal Chalice
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M15 11 H49 V22 C49 33 42 40 32 40 C22 40 15 33 15 22 Z"
            fill="currentColor"
          />
          <rect x="28" y="38" width="8" height="14" fill="currentColor" />
          <rect x="18" y="51" width="28" height="6" rx="3" fill="currentColor" />
          <path
            d="M21 17 H43"
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="32" cy="27" r="4" fill="rgba(255,255,255,0.75)" />
        </svg>
      );

    case 5:
      // Medallion / Amulet
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="11" r="5" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <polygon
            points="32,16 48,24 52,40 42,54 22,54 12,40 16,24"
            fill="currentColor"
          />
          <polygon
            points="32,23 36,33 46,35 38,42 40,51 32,46 24,51 26,42 18,35 28,33"
            fill="rgba(255,255,255,0.82)"
          />
        </svg>
      );

    case 6:
      // Jeweled Dagger
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M54 10 L44 34 L30 20 Z" fill="currentColor" />
          <path d="M51 13 L37 27" stroke="rgba(255,255,255,0.7)" strokeWidth="2.8" />
          <path
            d="M22 20 L44 42"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M28 36 L14 50"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="13" cy="51" r="5.5" fill="currentColor" stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
          <circle cx="33" cy="31" r="3.5" fill="rgba(255,255,255,0.85)" />
        </svg>
      );

    case 7:
      // Fabergé Egg
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 8 C46 8 52 28 50 42 C48 53 41 58 32 58 C23 58 16 53 14 42 C12 28 18 8 32 8 Z"
            fill="currentColor"
          />
          <polyline
            points="15,35 22,28 28,36 32,27 36,36 42,28 49,35"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="45" r="4.5" fill="rgba(255,255,255,0.8)" />
          <circle cx="32" cy="18" r="3" fill="rgba(255,255,255,0.75)" />
        </svg>
      );

    case 8:
      // Royal Crown
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M8 46 L12 19 L25 32 L32 14 L39 32 L52 19 L56 46 Z"
            fill="currentColor"
            strokeLinejoin="round"
          />
          <rect x="10" y="47" width="44" height="8" rx="3" fill="currentColor" />
          <circle cx="32" cy="36" r="4" fill="rgba(255,255,255,0.88)" />
          <circle cx="20" cy="39" r="3" fill="rgba(255,255,255,0.75)" />
          <circle cx="44" cy="39" r="3" fill="rgba(255,255,255,0.75)" />
        </svg>
      );

    case 9:
    default:
      // Star Diamond
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="18,12 46,12 58,27 32,57 6,27"
            fill="currentColor"
            strokeLinejoin="round"
          />
          <polyline
            points="6,27 58,27"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="2.8"
          />
          <polyline
            points="18,12 24,27 32,57 40,27 46,12"
            fill="none"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="2.5"
          />
          <polygon points="24,27 40,27 32,14" fill="rgba(255,255,255,0.35)" />
        </svg>
      );
  }
});
