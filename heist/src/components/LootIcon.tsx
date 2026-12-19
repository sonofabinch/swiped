import React from 'react';
import { LootTier } from '../game/types';

interface LootIconProps {
  tier?: LootTier;
  isWild?: boolean;
  className?: string;
}

/**
 * Photorealistic multi-material 3D treasure objects in natural real-world colors:
 * 1: 24K Gold Coin Stack, 2: Antique Brass Pocket Watch, 3: Platinum & Burmese Ruby Ring,
 * 4: Solid Gold & Emerald Chalice, 5: Silver & Royal Sapphire Medallion,
 * 6: Damascus Steel & Gold Jeweled Dagger, 7: Peacock-Enamel & Gold Fabergé Egg,
 * 8: 24K Gold & Crimson-Velvet Sovereign Crown, 9: Ice-White Brilliant Star Diamond,
 * WILD: Platinum-Gold & Amethyst Master Skeleton Key.
 */
export const LootIcon: React.FC<LootIconProps> = React.memo(({ tier, isWild, className }) => {
  if (isWild) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <g transform="translate(1.5, 2.5)" opacity="0.45" fill="#140326">
          <circle cx="21" cy="23" r="13.5" />
          <path d="M29 29 L55 55 L50 60 L44 54 L40 58 L35 53 L40 48 L25 33 Z" />
        </g>
        <path
          d="M28 28 L55 54 L50 59 L45 54 L41 58 L36 53 L41 48 L24 31 Z"
          fill="url(#pbr-wild-metal)"
          stroke="#ffffff"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <line
          x1="31"
          y1="31"
          x2="51"
          y2="51"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.88"
        />
        <circle cx="21" cy="22" r="13.5" fill="url(#pbr-wild-metal)" stroke="#fff" strokeWidth="1" />
        <circle cx="21" cy="22" r="8.2" fill="url(#pbr-wild-core)" />
        <polygon
          points="21,15 26.5,22 21,29 15.5,22"
          fill="#f5d0fe"
          stroke="#ffffff"
          strokeWidth="0.9"
        />
        <polygon points="21,15 24,20.5 18,20.5" fill="#ffffff" opacity="0.9" />
        <circle cx="15" cy="14" r="4.5" fill="url(#pbr-sparkle)" />
      </svg>
    );
  }

  switch (tier) {
    case 1:
      // 1 — 24K Solid Gold Bullion Coin Stack
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 44 V50 A20 9 0 0 0 52 50 V44 Z" fill="url(#mat-gold-cyl)" />
          <ellipse cx="32" cy="44" rx="20" ry="9" fill="url(#mat-gold-lo)" />
          <path d="M14 34 V40 A20 9 0 0 0 54 40 V34 Z" fill="url(#mat-gold-cyl)" />
          <ellipse cx="34" cy="34" rx="20" ry="9" fill="url(#mat-gold-lo)" />
          <path d="M10 23 V30 A21 9.5 0 0 0 52 30 V23 Z" fill="url(#mat-gold-cyl)" />
          <ellipse
            cx="31"
            cy="23"
            rx="21"
            ry="9.5"
            fill="url(#mat-gold-hi)"
            stroke="#fffdf0"
            strokeWidth="0.8"
          />
          <ellipse
            cx="31"
            cy="23"
            rx="16.5"
            ry="6.8"
            fill="url(#mat-gold-sphere)"
            stroke="rgba(120,53,15,0.45)"
            strokeWidth="0.8"
          />
          <text
            x="31"
            y="26.5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="900"
            fill="#fffef2"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            $
          </text>
          <ellipse
            cx="22"
            cy="19"
            rx="7"
            ry="2.2"
            fill="#ffffff"
            opacity="0.6"
            transform="rotate(-10 22 19)"
          />
        </svg>
      );

    case 2:
      // 2 — Antique Burnished Brass Pocket Watch with Ivory Porcelain Dial & Blued-Steel Hands
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse
            cx="32"
            cy="11"
            rx="7"
            ry="5.5"
            fill="none"
            stroke="url(#mat-brass-cyl)"
            strokeWidth="3.2"
          />
          <rect x="27.5" y="14" width="9" height="6" rx="2" fill="url(#mat-brass-cyl)" />
          <circle cx="32" cy="40" r="20.5" fill="url(#mat-gold-lo)" />
          <circle
            cx="32"
            cy="38"
            r="20.5"
            fill="url(#mat-brass-sphere)"
            stroke="#fff7d6"
            strokeWidth="0.8"
          />
          <circle cx="32" cy="38" r="16.5" fill="#472404" />
          <circle cx="32" cy="38" r="15" fill="url(#pbr-watch-dial)" />
          <circle
            cx="32"
            cy="38"
            r="12.2"
            fill="none"
            stroke="rgba(30,41,59,0.65)"
            strokeWidth="1.6"
            strokeDasharray="1.5 4.9"
          />
          <path
            d="M33 28 L33 39 L41 43"
            fill="none"
            stroke="rgba(0,0,0,0.22)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M32 27 L32 38 L40 42"
            fill="none"
            stroke="#1e3a8a"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="38" r="2.6" fill="url(#mat-gold-hi)" stroke="#1e293b" strokeWidth="0.9" />
          <path
            d="M19 33 A14.5 14.5 0 0 1 42 26 C35 31 27 33 19 33 Z"
            fill="url(#pbr-glass-glare)"
          />
        </svg>
      );

    case 3:
      // 3 — Mirror Platinum Ring Crowned with a Blazing Burmese Ruby
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse
            cx="32"
            cy="40"
            rx="16.5"
            ry="13.5"
            fill="none"
            stroke="url(#mat-silver-lo)"
            strokeWidth="6.5"
          />
          <path
            d="M15.5 39 A16.5 14 0 0 0 48.5 39 A16.5 16.5 0 0 1 15.5 39 Z"
            fill="url(#mat-silver-cyl)"
          />
          <ellipse
            cx="32"
            cy="39.5"
            rx="16.5"
            ry="13.5"
            fill="none"
            stroke="url(#mat-silver-hi)"
            strokeWidth="3.2"
            strokeDasharray="48 60"
            strokeDashoffset="-6"
          />
          <polygon points="24,27 40,27 36,33 28,33" fill="url(#mat-silver-cyl)" />
          <polygon
            points="32,7 46,17 32,29 18,17"
            fill="url(#mat-ruby-lo)"
            stroke="#ffe4ec"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <polygon points="32,7 40,16 24,16" fill="url(#mat-ruby-hi)" />
          <polygon points="18,17 24,16 32,29" fill="url(#mat-ruby-sphere)" />
          <polygon points="46,17 40,16 32,29" fill="url(#mat-ruby-lo)" />
          <polygon points="24,16 40,16 32,23" fill="#ffffff" opacity="0.58" />
          <circle cx="27" cy="13" r="5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 4:
      // 4 — Solid 24K Gold Royal Chalice Studded with Imperial Emeralds
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 55 C16 49 48 49 48 55 Z" fill="url(#mat-gold-cyl)" />
          <ellipse cx="32" cy="55" rx="16" ry="3.6" fill="url(#mat-gold-lo)" />
          <rect x="28.5" y="38" width="7" height="13" fill="url(#mat-gold-cyl)" />
          <ellipse cx="32" cy="44" rx="5.8" ry="3.8" fill="url(#mat-gold-sphere)" />
          <path
            d="M14 14 H50 V22 C50 33 42 40 32 40 C22 40 14 33 14 22 Z"
            fill="url(#mat-gold-cyl)"
            stroke="rgba(255,250,220,0.5)"
            strokeWidth="0.7"
          />
          <ellipse
            cx="32"
            cy="14"
            rx="18"
            ry="5"
            fill="url(#mat-gold-hi)"
            stroke="#fffdf0"
            strokeWidth="0.8"
          />
          <ellipse cx="32" cy="14.2" rx="14.5" ry="3.2" fill="#4a2100" />
          {/* Inset glowing Imperial Emeralds */}
          <polygon
            points="32,21 38.5,27.5 32,34 25.5,27.5"
            fill="url(#mat-emerald-sphere)"
            stroke="#d1fae5"
            strokeWidth="0.9"
          />
          <polygon points="32,22.5 35.5,27.5 28.5,27.5" fill="#ffffff" opacity="0.62" />
          <circle cx="20.5" cy="27.5" r="2.7" fill="url(#mat-emerald-sphere)" stroke="#fff" strokeWidth="0.6" />
          <circle cx="43.5" cy="27.5" r="2.7" fill="url(#mat-emerald-sphere)" stroke="#fff" strokeWidth="0.6" />
          <path
            d="M19 19 C19 26 22 33 26 36"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      );

    case 5:
      // 5 — Burnished Silver & Gold Octagonal Medallion with Royal Sapphire Star
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="10" r="4.5" fill="none" stroke="url(#mat-gold-cyl)" strokeWidth="3" />
          <polygon
            points="32,18 49,25 54,41 44,57 20,57 10,41 15,25"
            fill="url(#mat-silver-lo)"
          />
          <polygon
            points="32,14 49,21 54,37 44,53 20,53 10,37 15,21"
            fill="url(#mat-silver-hi)"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <polygon
            points="32,19 44.5,24.5 48.5,36.5 40.5,48.5 23.5,48.5 15.5,36.5 19.5,24.5"
            fill="url(#mat-navy-velvet)"
            stroke="url(#mat-gold-hi)"
            strokeWidth="1.4"
          />
          <polygon
            points="32,22 35.8,31.2 45.5,32.2 38,38.8 40.2,48 32,43 23.8,48 26,38.8 18.5,32.2 28.2,31.2"
            fill="url(#mat-sapphire-sphere)"
            stroke="#dbeafe"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <polygon points="32,22 35.8,31.2 32,35.5 28.2,31.2" fill="#ffffff" opacity="0.65" />
          <circle cx="24" cy="24" r="5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 6:
      // 6 — Mirror Damascus Steel Dagger with 24K Gold Guard, Leather Grip & Ruby Pommel
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="56,8 40,32 33,25"
            fill="url(#mat-steel-hi)"
            stroke="#ffffff"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <polygon
            points="56,8 46,37 40,32"
            fill="url(#mat-steel-lo)"
            stroke="rgba(15,23,42,0.45)"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
          <line x1="55" y1="9" x2="36.5" y2="28.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M21 21 L44 44" stroke="url(#mat-gold-lo)" strokeWidth="8.5" strokeLinecap="round" />
          <path d="M21 19.5 L44 42.5" stroke="url(#mat-gold-cyl)" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M29 36 L14 51" stroke="url(#mat-leather)" strokeWidth="7.5" strokeLinecap="round" />
          <line x1="25" y1="36" x2="29" y2="40" stroke="#ffd866" strokeWidth="1.3" opacity="0.7" />
          <line x1="21" y1="40" x2="25" y2="44" stroke="#ffd866" strokeWidth="1.3" opacity="0.7" />
          <line x1="17" y1="44" x2="21" y2="48" stroke="#ffd866" strokeWidth="1.3" opacity="0.7" />
          <circle cx="13" cy="52" r="5.8" fill="url(#mat-ruby-sphere)" stroke="#ffe4ec" strokeWidth="0.9" />
          <circle cx="32.5" cy="31" r="4" fill="url(#mat-ruby-sphere)" stroke="#ffe4ec" strokeWidth="0.8" />
          <circle cx="51" cy="13" r="5.5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 7:
      // 7 — Imperial Peacock-Teal Enamel & 24K Gold Filigree Fabergé Egg
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="13" ry="3.8" fill="url(#mat-gold-cyl)" />
          <rect x="26" y="51" width="12" height="5" rx="1.5" fill="url(#mat-gold-cyl)" />
          <path
            d="M32 7 C46 7 52 26 50 40 C48 50 41 55 32 55 C23 55 16 50 14 40 C12 26 18 7 32 7 Z"
            fill="url(#mat-faberge-enamel)"
            stroke="rgba(204,251,241,0.5)"
            strokeWidth="0.8"
          />
          <path d="M13.5 34 Q32 42 50.5 34" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="5" />
          <path d="M13.5 32.5 Q32 40.5 50.5 32.5" fill="none" stroke="url(#mat-gold-hi)" strokeWidth="3.2" />
          <path
            d="M16 25 Q24 21 32 27 Q40 21 48 25"
            fill="none"
            stroke="url(#mat-gold-hi)"
            strokeWidth="1.9"
          />
          <circle cx="22" cy="36" r="2.9" fill="url(#mat-ruby-sphere)" stroke="#ffe4ec" strokeWidth="0.7" />
          <circle cx="32" cy="38.2" r="3.7" fill="#fffdf8" stroke="url(#mat-gold-lo)" strokeWidth="0.9" />
          <circle cx="42" cy="36" r="2.9" fill="url(#mat-ruby-sphere)" stroke="#ffe4ec" strokeWidth="0.7" />
          <ellipse
            cx="25"
            cy="19"
            rx="4.8"
            ry="8.5"
            fill="#ffffff"
            opacity="0.5"
            transform="rotate(18 25 19)"
          />
        </svg>
      );

    case 8:
      // 8 — Solid 24K Gold Sovereign Crown with Royal Crimson Velvet & Multi-Gem Studs
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M13 44 C15 24 22 18 32 18 C42 18 49 24 51 44 Z" fill="url(#mat-crimson-velvet)" />
          <path
            d="M9 46 L11 20 L24 33 L32 14 L40 33 L53 20 L55 46 Q32 51 9 46 Z"
            fill="url(#mat-gold-cyl)"
            stroke="#fffdf0"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          <path
            d="M9 44 Q32 50 55 44 L54 51 Q32 57 10 51 Z"
            fill="url(#mat-gold-hi)"
            stroke="#fffdf0"
            strokeWidth="0.8"
          />
          <circle cx="11" cy="18.5" r="3.6" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.7" />
          <circle cx="32" cy="12.5" r="4.5" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.8" />
          <circle cx="53" cy="18.5" r="3.6" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.7" />
          {/* Multi-gem royal jewels (Ruby center, Sapphire & Emerald sides!) */}
          <polygon
            points="32,33 36.8,39 32,44.8 27.2,39"
            fill="url(#mat-ruby-sphere)"
            stroke="#ffe4ec"
            strokeWidth="0.8"
          />
          <circle cx="19" cy="48.5" r="2.8" fill="url(#mat-emerald-sphere)" stroke="#fff" strokeWidth="0.65" />
          <circle cx="32" cy="50.5" r="3.2" fill="url(#mat-sapphire-sphere)" stroke="#fff" strokeWidth="0.7" />
          <circle cx="45" cy="48.5" r="2.8" fill="url(#mat-emerald-sphere)" stroke="#fff" strokeWidth="0.65" />
          <circle cx="30" cy="11" r="4.5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 9:
    default:
      // 9 — Pure Ice-White & Sky-Blue Refracting Brilliant-Cut Star Diamond
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="18,12 46,12 58,27 32,57 6,27" fill="url(#mat-dia-lo)" />
          <polygon points="18,12 46,12 41,23 23,23" fill="#ffffff" opacity="0.94" />
          <polygon points="18,12 23,23 6,27" fill="url(#mat-dia-hi)" />
          <polygon points="46,12 58,27 41,23" fill="url(#mat-dia-mid)" />
          <polygon points="23,23 41,23 32,27" fill="url(#mat-dia-hi)" />
          <polygon points="6,27 23,23 32,27" fill="#ffffff" opacity="0.62" />
          <polygon points="58,27 41,23 32,27" fill="url(#mat-dia-lo)" />
          <polygon points="6,27 22,27 32,57" fill="url(#mat-dia-mid)" />
          <polygon points="22,27 32,27 32,57" fill="url(#mat-dia-hi)" />
          <polygon points="32,27 42,27 32,57" fill="url(#mat-dia-lo)" />
          <polygon points="42,27 58,27 32,57" fill="url(#mat-dia-deep)" />
          <polygon
            points="18,12 46,12 58,27 32,57 6,27"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <polyline points="6,27 58,27" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.9" />
          <circle cx="21" cy="15" r="7.5" fill="url(#pbr-sparkle)" />
          <path
            d="M21 8 L22.2 13.8 L28 15 L22.2 16.2 L21 22 L19.8 16.2 L14 15 L19.8 13.8 Z"
            fill="#ffffff"
          />
        </svg>
      );
  }
});
