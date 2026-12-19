import React from 'react';
import { GadgetId } from '../game/types';

interface GadgetIconProps {
  id: GadgetId;
  className?: string;
}

/**
 * Custom sculpted 3D PBR-lit Burglar Gadget award icons matching the
 * realistic multi-material 3D treasure style of SWIPE.
 */
export const GadgetIcon: React.FC<GadgetIconProps> = React.memo(({ id, className }) => {
  switch (id) {
    case 'velvet_gloves':
      // 3D Royal Velvet Thief Glove with 24K Gold Cuff & Cyan Swap Energy Ring
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Glowing holographic swap orbit ring */}
          <ellipse
            cx="32"
            cy="34"
            rx="26"
            ry="11"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeDasharray="10 6"
            transform="rotate(-18 32 34)"
            opacity="0.85"
          />
          {/* Sculpted 3D Glove silhouette (royal crimson-velvet & deep shadow) */}
          <path
            d="M19 36 L14 28 C12.5 25.5 15.5 22.5 18 24.5 L22 28 L22 14 C22 11 26.5 11 26.5 14 V24 L28 11 C28 8 33 8 33 11 V23 L35 12 C35 9 40 9 40 12 V25 L42 16 C42 13 46.5 13.5 46.5 16.5 V34 C46.5 42 42 47 36 49 H25 C21 47 19 42 19 36 Z"
            fill="url(#mat-crimson-velvet)"
            stroke="#fda4af"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Finger specular highlights */}
          <line x1="24" y1="14" x2="24" y2="23" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
          <line x1="30.5" y1="11" x2="30.5" y2="22" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
          <line x1="37.5" y1="12" x2="37.5" y2="23" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
          {/* 24K Gold sculpted cuff band */}
          <rect
            x="22"
            y="47"
            width="21"
            height="8.5"
            rx="3"
            fill="url(#mat-gold-cyl)"
            stroke="#fffdf0"
            strokeWidth="0.8"
          />
          <circle cx="32.5" cy="51.2" r="2.3" fill="url(#mat-sapphire-sphere)" stroke="#fff" strokeWidth="0.6" />
          <circle cx="29" cy="12" r="4.5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 'spare_key':
      // 3D Iridescent Platinum-Gold & Amethyst Master Skeleton Key + Aura
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#f0abfc"
            strokeWidth="1.6"
            strokeDasharray="7 5"
            opacity="0.7"
          />
          <path
            d="M28 28 L55 54 L50 59 L45 54 L41 58 L36 53 L41 48 L24 31 Z"
            fill="url(#pbr-wild-metal)"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <line x1="31" y1="31" x2="51" y2="51" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" opacity="0.88" />
          <circle cx="21" cy="22" r="13.5" fill="url(#pbr-wild-metal)" stroke="#fff" strokeWidth="1" />
          <circle cx="21" cy="22" r="8.2" fill="url(#pbr-wild-core)" />
          <polygon points="21,15 26.5,22 21,29 15.5,22" fill="#f5d0fe" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="15" cy="14" r="5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 'safe_cracker':
      // 3D Heavy Steel & 24K Gold Vault Combination Dial
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Outer extruded vault housing */}
          <circle cx="32" cy="34" r="24" fill="url(#mat-steel-lo)" />
          <circle cx="32" cy="32" r="24" fill="url(#mat-silver-cyl)" stroke="#ffffff" strokeWidth="0.9" />
          {/* Dark recessed combination face */}
          <circle cx="32" cy="32" r="19" fill="#091322" stroke="url(#mat-gold-hi)" strokeWidth="1.6" />
          {/* Glowing cyan dial notches */}
          <circle
            cx="32"
            cy="32"
            r="15.5"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.4"
            strokeDasharray="2 4.5"
          />
          {/* Top crimson index indicator */}
          <polygon points="32,10 35.5,16 28.5,16" fill="url(#mat-ruby-hi)" stroke="#fff" strokeWidth="0.6" />
          {/* Center 3D knurled brass/gold dial knob */}
          <circle cx="32" cy="33.5" r="9.5" fill="url(#mat-gold-lo)" />
          <circle cx="32" cy="32" r="9.5" fill="url(#mat-gold-sphere)" stroke="#fffdf0" strokeWidth="0.9" />
          <circle cx="32" cy="32" r="4" fill="url(#mat-steel-hi)" />
          <circle cx="27" cy="26" r="4.5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 'lockpick_kit':
      // 3D Crossed Mirror-Steel Master Lockpick & Tension Wrench with Gold Handles
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Tension Wrench (top-left to bottom-right) */}
          <path
            d="M14 13 L23 11 L24 16 L19 17 L48 46 L43 51 L13 21 Z"
            fill="url(#mat-silver-hi)"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Gold leather-trimmed grip on tension wrench */}
          <path d="M36 39 L51 54" stroke="url(#mat-gold-cyl)" strokeWidth="7.5" strokeLinecap="round" />
          {/* Hook Pick (bottom-left to top-right) */}
          <path
            d="M15 49 L44 20 L48 13 L53 16 L47 24 L20 53 Z"
            fill="url(#mat-steel-hi)"
            stroke="#ffffff"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          {/* Mahogany & gold handle on hook pick */}
          <path d="M27 37 L13 51" stroke="url(#mat-leather)" strokeWidth="8" strokeLinecap="round" />
          <circle cx="27" cy="37" r="3.6" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.7" />
          <circle cx="13" cy="51" r="4.2" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.7" />
          {/* Center emerald crest medallion binding the crossed picks */}
          <circle cx="32" cy="32" r="6.2" fill="url(#mat-emerald-sphere)" stroke="#d1fae5" strokeWidth="1" />
          <circle cx="49" cy="14" r="5" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 'glass_cutter':
      // 3D Diamond-Tipped Glass Cutter Slicing a Luminous Diagonal Laser Arc
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Glowing diagonal laser cut trail */}
          <path
            d="M10 54 Q28 42 52 14"
            fill="none"
            stroke="#00e5ff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M10 54 Q28 42 52 14"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* 3D Brass & Mahogany Cutter Handle */}
          <path d="M20 14 L42 36" stroke="url(#mat-gold-lo)" strokeWidth="10" strokeLinecap="round" />
          <path d="M20 12.5 L42 34.5" stroke="url(#mat-gold-cyl)" strokeWidth="8.5" strokeLinecap="round" />
          <circle cx="18" cy="12" r="4.8" fill="url(#mat-ruby-sphere)" stroke="#ffe4ec" strokeWidth="0.8" />
          {/* Mirror-steel cutting head */}
          <polygon
            points="39,33 50,39 54,48 45,45 36,38"
            fill="url(#mat-silver-hi)"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Blazing diamond cutter tip */}
          <polygon
            points="51,43 57,49 51,54 46,48"
            fill="url(#mat-dia-hi)"
            stroke="#ffffff"
            strokeWidth="0.9"
          />
          <circle cx="53" cy="49" r="7" fill="url(#pbr-sparkle)" />
        </svg>
      );

    case 'signal_jammer':
    default:
      // 3D MN8 Sci-Fi Metallic Signal Jammer Pod with Dual Antennas & Emerald Wave Arcs
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Glowing radio-jamming wave arcs */}
          <path d="M18 14 A18 18 0 0 1 46 14" fill="none" stroke="#10f5a0" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23 20 A11 11 0 0 1 41 20" fill="none" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" />
          {/* Dual metallic antennas */}
          <line x1="25" y1="22" x2="25" y2="36" stroke="url(#mat-silver-cyl)" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="39" y1="22" x2="39" y2="36" stroke="url(#mat-silver-cyl)" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="25" cy="21" r="2.6" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.6" />
          <circle cx="39" cy="21" r="2.6" fill="url(#mat-gold-sphere)" stroke="#fff" strokeWidth="0.6" />
          {/* Extruded 3D obsidian & brushed-steel jammer chassis */}
          <rect x="16" y="34" width="32" height="24" rx="6" fill="url(#mat-steel-lo)" />
          <rect
            x="16"
            y="32"
            width="32"
            height="23"
            rx="6"
            fill="url(#mat-silver-cyl)"
            stroke="#ffffff"
            strokeWidth="0.9"
          />
          <rect x="20" y="36" width="24" height="15" rx="3" fill="#071521" />
          {/* Glowing green jammer waveform & core LED */}
          <polyline
            points="22,44 26,44 29,39 33,48 36,41 39,44 42,44"
            fill="none"
            stroke="#10f5a0"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="14" r="5" fill="url(#pbr-sparkle)" />
        </svg>
      );
  }
});
