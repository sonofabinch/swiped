import React from 'react';
import { LootColor, LootTier } from '../game/types';

interface LootIconProps {
  tier?: LootTier;
  color?: LootColor;
  isWild?: boolean;
  className?: string;
}

/**
 * Physically-shaded, multi-faceted 3D treasure objects sculpted with
 * volumetric gradients, extruded bevel depth, specular Fresnel rims,
 * and glossy glass/crystal highlights so each piece pops off the glass.
 */
export const LootIcon: React.FC<LootIconProps> = React.memo(
  ({ tier, color = 'B', isWild, className }) => {
    const c = color.toLowerCase();
    const sphere = `url(#pbr-sphere-${c})`;
    const cyl = `url(#pbr-cyl-${c})`;
    const hi = `url(#pbr-facet-hi-${c})`;
    const lo = `url(#pbr-facet-lo-${c})`;
    const cavity = `url(#pbr-cavity-${c})`;

    if (isWild) {
      // Sculpted 3D Platinum & Amethyst Master Skeleton Key
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Extruded dark 3D drop bevel */}
          <g transform="translate(1.5, 2.5)" opacity="0.45" fill="#140326">
            <circle cx="21" cy="23" r="13.5" />
            <path d="M29 29 L55 55 L50 60 L44 54 L40 58 L35 53 L40 48 L25 33 Z" />
          </g>
          {/* Key shaft with metallic 3D cylindrical sheen */}
          <path
            d="M28 28 L55 54 L50 59 L45 54 L41 58 L36 53 L41 48 L24 31 Z"
            fill="url(#pbr-wild-metal)"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Lengthwise bright specular ridge along the key shaft */}
          <line
            x1="31"
            y1="31"
            x2="51"
            y2="51"
            stroke="#ffffff"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Ornate 3D beveled key bow */}
          <circle cx="21" cy="22" r="13.5" fill="url(#pbr-wild-metal)" stroke="#fff" strokeWidth="1" />
          <circle cx="21" cy="22" r="8.2" fill="url(#pbr-wild-core)" />
          {/* Inset glowing amethyst core crystal */}
          <polygon
            points="21,15 26.5,22 21,29 15.5,22"
            fill="#f5d0fe"
            stroke="#ffffff"
            strokeWidth="0.9"
          />
          <polygon points="21,15 24,20.5 18,20.5" fill="#ffffff" opacity="0.9" />
          {/* Specular lens glint */}
          <circle cx="15" cy="14" r="4.5" fill="url(#pbr-sparkle)" />
        </svg>
      );
    }

    switch (tier) {
      case 1:
        // 3D Beveled Minted Coin Stack (3 stacked perspective coins with cylindrical edge ridges)
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Bottom coin extrusion */}
            <path d="M12 44 V50 A20 9 0 0 0 52 50 V44 Z" fill={cyl} />
            <ellipse cx="32" cy="44" rx="20" ry="9" fill={lo} />
            {/* Middle coin extrusion (slightly offset for organic 3D stack) */}
            <path d="M14 34 V40 A20 9 0 0 0 54 40 V34 Z" fill={cyl} />
            <ellipse cx="34" cy="34" rx="20" ry="9" fill={lo} />
            {/* Top hero coin extrusion */}
            <path d="M10 23 V30 A21 9.5 0 0 0 52 30 V23 Z" fill={cyl} />
            {/* Top coin sculpted rim & recessed face */}
            <ellipse cx="31" cy="23" rx="21" ry="9.5" fill={hi} stroke="#ffffff" strokeWidth="0.8" />
            <ellipse cx="31" cy="23" rx="16.5" ry="6.8" fill={sphere} stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" />
            {/* Embossed 3D Dollar Sign */}
            <text
              x="31"
              y="26.5"
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#ffffff"
              opacity="0.95"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              $
            </text>
            {/* Top-left glossy metallic glint */}
            <ellipse cx="22" cy="19" rx="7" ry="2.2" fill="#ffffff" opacity="0.55" transform="rotate(-10 22 19)" />
          </svg>
        );

      case 2:
        // 3D Domed-Crystal Luxury Chronometer / Pocket Watch
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Top 3D ring & knurled crown */}
            <ellipse cx="32" cy="11" rx="7" ry="5.5" fill="none" stroke={cyl} strokeWidth="3.2" />
            <rect x="27.5" y="14" width="9" height="6" rx="2" fill={cyl} />
            {/* Watch outer 3D rim thickness (slight vertical extrusion) */}
            <circle cx="32" cy="40" r="20.5" fill={lo} />
            {/* Sculpted metallic bezel */}
            <circle cx="32" cy="38" r="20.5" fill={sphere} stroke="#ffffff" strokeWidth="0.8" />
            <circle cx="32" cy="38" r="16.5" fill={cavity} />
            {/* Curved ceramic/glass dial */}
            <circle cx="32" cy="38" r="15" fill="url(#pbr-watch-dial)" />
            {/* Precision dial ticks */}
            <circle
              cx="32"
              cy="38"
              r="12.2"
              fill="none"
              stroke="rgba(15,23,42,0.55)"
              strokeWidth="1.6"
              strokeDasharray="1.5 4.9"
            />
            {/* Hands shadow + crisp metallic hands */}
            <path
              d="M33 28 L33 39 L41 43"
              fill="none"
              stroke="rgba(0,0,0,0.25)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M32 27 L32 38 L40 42"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="38" r="2.6" fill={hi} stroke="#0f172a" strokeWidth="0.9" />
            {/* Domed sapphire crystal specular glare */}
            <path
              d="M19 33 A14.5 14.5 0 0 1 42 26 C35 31 27 33 19 33 Z"
              fill="url(#pbr-glass-glare)"
            />
          </svg>
        );

      case 3:
        // 3D Solitaire Gem Ring (curved metallic band + prong-set faceted gem)
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Back inner band arc (dark shadowed interior) */}
            <ellipse cx="32" cy="40" rx="16.5" ry="13.5" fill="none" stroke={lo} strokeWidth="6.5" />
            {/* Front curved metallic band with 3D sheen */}
            <path
              d="M15.5 39 A16.5 14 0 0 0 48.5 39 A16.5 16.5 0 0 1 15.5 39 Z"
              fill={cyl}
            />
            <ellipse
              cx="32"
              cy="39.5"
              rx="16.5"
              ry="13.5"
              fill="none"
              stroke={hi}
              strokeWidth="3.2"
              strokeDasharray="48 60"
              strokeDashoffset="-6"
            />
            {/* Sculpted 3D prong setting */}
            <polygon points="24,27 40,27 36,33 28,33" fill={cyl} />
            {/* Multi-faceted 3D Cut Gemstone */}
            <polygon points="32,7 46,17 32,29 18,17" fill={lo} stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
            <polygon points="32,7 40,16 24,16" fill={hi} />
            <polygon points="18,17 24,16 32,29" fill={sphere} />
            <polygon points="46,17 40,16 32,29" fill={lo} />
            <polygon points="24,16 40,16 32,23" fill="#ffffff" opacity="0.65" />
            <circle cx="27" cy="13" r="5" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 4:
        // 3D Lathed Royal Chalice / Goblet
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Domed 3D pedestal base */}
            <path d="M16 55 C16 49 48 49 48 55 Z" fill={cyl} />
            <ellipse cx="32" cy="55" rx="16" ry="3.6" fill={lo} />
            {/* Sculpted stem + central 3D sphere knop */}
            <rect x="28.5" y="38" width="7" height="13" fill={cyl} />
            <ellipse cx="32" cy="44" rx="5.8" ry="3.8" fill={sphere} />
            {/* Curved 3D cup exterior */}
            <path
              d="M14 14 H50 V22 C50 33 42 40 32 40 C22 40 14 33 14 22 Z"
              fill={cyl}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.7"
            />
            {/* Hollow elliptical top rim showing shadowed interior depth */}
            <ellipse cx="32" cy="14" rx="18" ry="5" fill={hi} stroke="#ffffff" strokeWidth="0.8" />
            <ellipse cx="32" cy="14.2" rx="14.5" ry="3.2" fill={cavity} />
            {/* Raised 3D inset jewel on the cup front */}
            <polygon points="32,22 37.5,27.5 32,33 26.5,27.5" fill={sphere} stroke="#ffffff" strokeWidth="0.8" />
            <polygon points="32,23.5 35,27.5 29,27.5" fill="#ffffff" opacity="0.75" />
            {/* Vertical glossy highlight down cup left curve */}
            <path d="M20 19 C20 27 23 33 27 36" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          </svg>
        );

      case 5:
        // 3D Extruded Octagonal Medallion with Raised Star Jewel
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Top bail ring */}
            <circle cx="32" cy="10" r="4.5" fill="none" stroke={cyl} strokeWidth="3" />
            {/* Extruded 3D thickness edge */}
            <polygon
              points="32,18 49,25 54,41 44,57 20,57 10,41 15,25"
              fill={lo}
            />
            {/* Outer beveled octagonal frame */}
            <polygon
              points="32,14 49,21 54,37 44,53 20,53 10,37 15,21"
              fill={hi}
              stroke="#ffffff"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Recessed glossy basin */}
            <polygon
              points="32,19 44.5,24.5 48.5,36.5 40.5,48.5 23.5,48.5 15.5,36.5 19.5,24.5"
              fill={cavity}
            />
            {/* Raised 3D faceted 5-point star */}
            <polygon
              points="32,22 35.8,31.2 45.5,32.2 38,38.8 40.2,48 32,43 23.8,48 26,38.8 18.5,32.2 28.2,31.2"
              fill={sphere}
              stroke="#ffffff"
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
            {/* Star top-left lit facets */}
            <polygon points="32,22 35.8,31.2 32,35.5 28.2,31.2" fill="#ffffff" opacity="0.65" />
            <circle cx="24" cy="24" r="5" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 6:
        // 3D Bevel-Ground Ceremonial Energy Dagger
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* 3D Split-bevel blade: bright lit top edge vs deep shadowed bottom edge */}
            <polygon points="56,8 40,32 33,25" fill={hi} stroke="#ffffff" strokeWidth="0.7" strokeLinejoin="round" />
            <polygon points="56,8 46,37 40,32" fill={lo} stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" strokeLinejoin="round" />
            {/* Razor specular blade spine */}
            <line x1="55" y1="9" x2="36.5" y2="28.5" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
            {/* Sculpted 3D crossguard */}
            <path
              d="M21 21 L44 44"
              stroke={lo}
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <path
              d="M21 19.5 L44 42.5"
              stroke={cyl}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Ribbed 3D handle */}
            <path d="M29 36 L14 51" stroke={cyl} strokeWidth="7.5" strokeLinecap="round" />
            <line x1="25" y1="36" x2="29" y2="40" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" />
            <line x1="21" y1="40" x2="25" y2="44" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" />
            <line x1="17" y1="44" x2="21" y2="48" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" />
            {/* Glowing 3D orb pommel & guard gem */}
            <circle cx="13" cy="52" r="5.8" fill={sphere} stroke="#ffffff" strokeWidth="0.9" />
            <circle cx="32.5" cy="31" r="4" fill={sphere} stroke="#ffffff" strokeWidth="0.8" />
            <circle cx="51" cy="13" r="5.5" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 7:
        // 3D Imperial Fabergé Egg on Pedestal
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Sculpted gold/metallic base pedestal */}
            <ellipse cx="32" cy="56" rx="13" ry="3.8" fill={cyl} />
            <rect x="26" y="51" width="12" height="5" rx="1.5" fill={cyl} />
            {/* True 3D ovoid egg volume */}
            <path
              d="M32 7 C46 7 52 26 50 40 C48 50 41 55 32 55 C23 55 16 50 14 40 C12 26 18 7 32 7 Z"
              fill={sphere}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.8"
            />
            {/* Curved 3D equatorial filigree band wrapping around the egg */}
            <path
              d="M13.5 34 Q32 42 50.5 34"
              fill="none"
              stroke="rgba(0,0,0,0.35)"
              strokeWidth="5"
            />
            <path
              d="M13.5 32.5 Q32 40.5 50.5 32.5"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.8"
              opacity="0.9"
            />
            {/* Decorative 3D curved chevron ribs */}
            <path
              d="M16 25 Q24 21 32 27 Q40 21 48 25"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.6"
              opacity="0.72"
            />
            {/* Inset sparkling 3D gems along the curved equator */}
            <circle cx="22" cy="36" r="2.8" fill={hi} stroke="#ffffff" strokeWidth="0.8" />
            <circle cx="32" cy="38.2" r="3.6" fill="#ffffff" stroke={lo} strokeWidth="0.9" />
            <circle cx="42" cy="36" r="2.8" fill={hi} stroke="#ffffff" strokeWidth="0.8" />
            {/* Glossy top-left egg dome reflection */}
            <ellipse
              cx="25"
              cy="19"
              rx="4.8"
              ry="8.5"
              fill="#ffffff"
              opacity="0.48"
              transform="rotate(18 25 19)"
            />
          </svg>
        );

      case 8:
        // 3D Cylindrical Sovereign Crown (inner back rim + sculpted front peaks + 3D jewels)
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Dark shadowed inner crown back wall for true 3D depth */}
            <path d="M12 45 L18 22 L32 30 L46 22 L52 45 Z" fill={cavity} />
            {/* Sculpted 3D front crown body */}
            <path
              d="M9 46 L11 20 L24 33 L32 14 L40 33 L53 20 L55 46 Q32 51 9 46 Z"
              fill={cyl}
              stroke="#ffffff"
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            {/* Curved 3D lower headband with specular sheen */}
            <path
              d="M9 44 Q32 50 55 44 L54 51 Q32 57 10 51 Z"
              fill={hi}
              stroke="#ffffff"
              strokeWidth="0.8"
            />
            {/* 3D Sphere Finials on top of every crown peak */}
            <circle cx="11" cy="18.5" r="3.6" fill={sphere} stroke="#ffffff" strokeWidth="0.7" />
            <circle cx="32" cy="12.5" r="4.5" fill={sphere} stroke="#ffffff" strokeWidth="0.8" />
            <circle cx="53" cy="18.5" r="3.6" fill={sphere} stroke="#ffffff" strokeWidth="0.7" />
            {/* Faceted center jewel & side gems */}
            <polygon points="32,33 36.5,39 32,44.5 27.5,39" fill="#ffffff" stroke={lo} strokeWidth="0.9" />
            <circle cx="19" cy="48.5" r="2.6" fill={sphere} stroke="#ffffff" strokeWidth="0.7" />
            <circle cx="32" cy="50.5" r="3" fill="#ffffff" />
            <circle cx="45" cy="48.5" r="2.6" fill={sphere} stroke="#ffffff" strokeWidth="0.7" />
            <circle cx="30" cy="11" r="4.5" fill="url(#pbr-sparkle)" />
          </svg>
        );

      case 9:
      default:
        // 3D Photorealistic Multi-Faceted Brilliant-Cut Star Diamond
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Outer diamond silhouette base */}
            <polygon points="18,12 46,12 58,27 32,57 6,27" fill={lo} />
            {/* Crown upper facets (individually lit for real crystal refraction!) */}
            <polygon points="18,12 46,12 41,23 23,23" fill="#ffffff" opacity="0.88" />
            <polygon points="18,12 23,23 6,27" fill={hi} />
            <polygon points="46,12 58,27 41,23" fill={sphere} />
            <polygon points="23,23 41,23 32,27" fill={hi} />
            <polygon points="6,27 23,23 32,27" fill="#ffffff" opacity="0.55" />
            <polygon points="58,27 41,23 32,27" fill={lo} />
            {/* Lower pavilion depth facets */}
            <polygon points="6,27 22,27 32,57" fill={sphere} />
            <polygon points="22,27 32,27 32,57" fill={hi} />
            <polygon points="32,27 42,27 32,57" fill={lo} />
            <polygon points="42,27 58,27 32,57" fill={cavity} />
            {/* Razor-crisp facet edge highlights */}
            <polygon
              points="18,12 46,12 58,27 32,57 6,27"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <polyline points="6,27 58,27" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.85" />
            {/* Blinding crystal star-flare on top-left crown */}
            <circle cx="21" cy="15" r="7.5" fill="url(#pbr-sparkle)" />
            <path d="M21 8 L22.2 13.8 L28 15 L22.2 16.2 L21 22 L19.8 16.2 L14 15 L19.8 13.8 Z" fill="#ffffff" />
          </svg>
        );
    }
  }
);
