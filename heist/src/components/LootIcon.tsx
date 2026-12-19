import React from 'react';
import { LootTier } from '../game/types';

interface LootIconProps {
  tier?: LootTier;
  isWild?: boolean;
  className?: string;
}

/**
 * Luminous sci-fi FUI / holographic vector treasure schematics inspired by
 * Jake Sargeant / MN8 Studio (TRON: Legacy & Oblivion HUD design):
 * crisp geometric silhouettes with glowing outer wireframes + bright inner cores.
 */
export const LootIcon: React.FC<LootIconProps> = React.memo(({ tier, isWild, className }) => {
  if (isWild) {
    // Holographic Master Key + Concentric FUI Reticle
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r="27"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeDasharray="6 5"
          opacity="0.7"
        />
        <circle cx="22" cy="24" r="11" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="22" cy="24" r="3.5" fill="#ffffff" />
        <path
          d="M31 29 L53 51 L48 56 L43 51 L39 55 L34 50 L39 45 L27 33 Z"
          fill="currentColor"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  switch (tier) {
    case 1:
      // Credit Cell / Coin Pouch (hexagonal cyber-stash pod)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M23 11 L41 11 L37 20 L27 20 Z"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M24 22 L40 22 L50 34 L45 53 L19 53 L14 34 Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="22" y1="22" x2="42" y2="22" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <text
            x="32"
            y="45"
            textAnchor="middle"
            fontSize="20"
            fontWeight="900"
            fill="#ffffff"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            $
          </text>
        </svg>
      );

    case 2:
      // Chrono-Dial / Pocket Watch (Oblivion-style concentric instrument)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="11" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.8" />
          <line x1="32" y1="15.5" x2="32" y2="19" stroke="currentColor" strokeWidth="3.5" />
          <circle
            cx="32"
            cy="38"
            r="19"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="3"
          />
          <circle
            cx="32"
            cy="38"
            r="13.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="3 4"
            opacity="0.85"
          />
          <path
            d="M32 27 L32 38 L41 42"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="38" r="2.8" fill="#ffffff" />
        </svg>
      );

    case 3:
      // Holo-Ring (neon band + floating cut gem)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="41"
            r="15.5"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="5"
          />
          <circle cx="32" cy="41" r="10.5" fill="none" stroke="#ffffff" strokeWidth="1.1" opacity="0.6" />
          <polygon
            points="32,6 45,17 32,28 19,17"
            fill="currentColor"
            fillOpacity="0.45"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="32,11 38,17 32,23 26,17" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    case 4:
      // Cyber-Chalice (sleek faceted goblet)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="15,12 49,12 45,30 32,40 19,30"
            fill="currentColor"
            fillOpacity="0.28"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="17" y1="18" x2="47" y2="18" stroke="#ffffff" strokeWidth="1.8" opacity="0.85" />
          <line x1="32" y1="40" x2="32" y2="52" stroke="currentColor" strokeWidth="4.5" />
          <polygon points="18,53 46,53 49,57 15,57" fill="currentColor" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="32,21 37,27 32,33 27,27" fill="#ffffff" />
        </svg>
      );

    case 5:
      // Core Medallion (TRON-style octagonal disc amulet)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="2.6" />
          <polygon
            points="32,15 48,22 53,38 43,54 21,54 11,38 16,22"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon
            points="32,21 43,27 46,38 39,48 25,48 18,38 21,27"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            opacity="0.7"
          />
          <polygon
            points="32,24 36,33 45,35 38,41 40,49 32,44 24,49 26,41 19,35 28,33"
            fill="#ffffff"
          />
        </svg>
      );

    case 6:
      // Energy Blade / Jeweled Dagger
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="55,9 44,35 29,20"
            fill="currentColor"
            fillOpacity="0.34"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <line x1="52" y1="12" x2="36" y2="28" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M21 20 L44 43"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M28 36 L14 50"
            stroke="currentColor"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="13" cy="51" r="5" fill="#ffffff" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="32.5" cy="31.5" r="3" fill="#ffffff" />
        </svg>
      );

    case 7:
      // Fabergé Capsule / Relic Egg (precision orbital rings)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 8 C46 8 51 28 49 42 C47 53 41 58 32 58 C23 58 17 53 15 42 C13 28 18 8 32 8 Z"
            fill="currentColor"
            fillOpacity="0.26"
            stroke="currentColor"
            strokeWidth="3"
          />
          <polyline
            points="15,35 22,28 28,36 32,27 36,36 42,28 49,35"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="32" cy="45" rx="10" ry="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="32" cy="45" r="3.2" fill="#ffffff" />
          <circle cx="32" cy="18" r="2.6" fill="#ffffff" />
        </svg>
      );

    case 8:
      // Sovereign Crown (razor-sharp angular vector crest)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="8,45 12,18 25,31 32,12 39,31 52,18 56,45"
            fill="currentColor"
            fillOpacity="0.32"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect
            x="10"
            y="47"
            width="44"
            height="7"
            rx="2"
            fill="currentColor"
            stroke="#ffffff"
            strokeWidth="1.4"
          />
          <polygon points="32,28 36,35 32,41 28,35" fill="#ffffff" />
          <circle cx="19" cy="37" r="2.6" fill="#ffffff" />
          <circle cx="45" cy="37" r="2.6" fill="#ffffff" />
        </svg>
      );

    case 9:
    default:
      // Star Prism Diamond (high-energy holographic faceted crystal)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="18,12 46,12 58,27 32,57 6,27"
            fill="currentColor"
            fillOpacity="0.32"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polyline
            points="6,27 58,27"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
          />
          <polyline
            points="18,12 24,27 32,57 40,27 46,12"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.8"
            opacity="0.9"
          />
          <polygon points="24,27 40,27 32,14" fill="#ffffff" opacity="0.5" />
          <polygon points="24,27 40,27 32,46" fill="currentColor" opacity="0.35" />
        </svg>
      );
  }
});
