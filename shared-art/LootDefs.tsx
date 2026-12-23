import React from 'react';

/**
 * Shared photorealistic PBR-inspired SVG <defs> for real-world luxury materials:
 * 24K Gold, Antique Brass, Mirror Platinum/Silver, Damascus Steel, Mahogany Leather,
 * Burmese Ruby, Imperial Emerald, Royal Sapphire, Fabergé Peacock Enamel, Crimson Velvet,
 * and Pure Star Diamond.
 */
export const LootDefs: React.FC = React.memo(() => (
  <svg
    width="0"
    height="0"
    style={{
      position: 'absolute',
      width: 0,
      height: 0,
      overflow: 'hidden',
      pointerEvents: 'none',
    }}
    aria-hidden="true"
  >
    <defs>
      {/* 24K SOLID GOLD */}
      <linearGradient id="mat-gold-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#8a4b00" />
        <stop offset="18%" stopColor="#ffd866" />
        <stop offset="32%" stopColor="#fffbe0" />
        <stop offset="52%" stopColor="#eab308" />
        <stop offset="78%" stopColor="#592c00" />
        <stop offset="93%" stopColor="#b4690e" />
        <stop offset="100%" stopColor="#ffe58f" />
      </linearGradient>
      <radialGradient id="mat-gold-sphere" cx="32%" cy="26%" r="72%" fx="28%" fy="22%">
        <stop offset="0%" stopColor="#fffef0" />
        <stop offset="22%" stopColor="#ffe47a" />
        <stop offset="56%" stopColor="#f5a60a" />
        <stop offset="86%" stopColor="#944d00" />
        <stop offset="100%" stopColor="#ffea99" />
      </radialGradient>
      <linearGradient id="mat-gold-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fffef2" />
        <stop offset="40%" stopColor="#ffe066" />
        <stop offset="100%" stopColor="#d98a00" />
      </linearGradient>
      <linearGradient id="mat-gold-lo" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#c47a00" />
        <stop offset="58%" stopColor="#7a3e00" />
        <stop offset="100%" stopColor="#3b1a00" />
      </linearGradient>

      {/* ANTIQUE BURNISHED BRASS (Pocket Watch) */}
      <radialGradient id="mat-brass-sphere" cx="30%" cy="25%" r="74%">
        <stop offset="0%" stopColor="#fff8dc" />
        <stop offset="24%" stopColor="#edc572" />
        <stop offset="58%" stopColor="#b87a24" />
        <stop offset="88%" stopColor="#5e3508" />
        <stop offset="100%" stopColor="#d49b42" />
      </radialGradient>
      <linearGradient id="mat-brass-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#5c3307" />
        <stop offset="24%" stopColor="#f5d58e" />
        <stop offset="42%" stopColor="#fff7d6" />
        <stop offset="68%" stopColor="#9e6216" />
        <stop offset="100%" stopColor="#472404" />
      </linearGradient>

      {/* MIRROR PLATINUM / STERLING SILVER */}
      <linearGradient id="mat-silver-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="20%" stopColor="#e2edf7" />
        <stop offset="34%" stopColor="#ffffff" />
        <stop offset="54%" stopColor="#94a3b8" />
        <stop offset="80%" stopColor="#1e293b" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </linearGradient>
      <linearGradient id="mat-silver-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#dce7f2" />
        <stop offset="100%" stopColor="#8fa3b8" />
      </linearGradient>
      <linearGradient id="mat-silver-lo" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7b8fa6" />
        <stop offset="55%" stopColor="#3c4b5e" />
        <stop offset="100%" stopColor="#141c29" />
      </linearGradient>

      {/* DAMASCUS POLISHED STEEL (Dagger Blade) */}
      <linearGradient id="mat-steel-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="mat-steel-lo" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#64748b" />
        <stop offset="55%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>

      {/* MAHOGANY LEATHER GRIP */}
      <linearGradient id="mat-leather" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9a4e1c" />
        <stop offset="50%" stopColor="#5e2a0c" />
        <stop offset="100%" stopColor="#291003" />
      </linearGradient>

      {/* BURMESE RUBY GEMSTONE */}
      <radialGradient id="mat-ruby-sphere" cx="32%" cy="26%" r="72%">
        <stop offset="0%" stopColor="#fff0f5" />
        <stop offset="22%" stopColor="#ff5c8a" />
        <stop offset="58%" stopColor="#d9043d" />
        <stop offset="88%" stopColor="#6e021f" />
        <stop offset="100%" stopColor="#ff8fb0" />
      </radialGradient>
      <linearGradient id="mat-ruby-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff2f6" />
        <stop offset="40%" stopColor="#ff5c8a" />
        <stop offset="100%" stopColor="#c80638" />
      </linearGradient>
      <linearGradient id="mat-ruby-lo" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#b80634" />
        <stop offset="58%" stopColor="#63021a" />
        <stop offset="100%" stopColor="#2e000b" />
      </linearGradient>

      {/* IMPERIAL EMERALD GEMSTONE */}
      <radialGradient id="mat-emerald-sphere" cx="32%" cy="26%" r="72%">
        <stop offset="0%" stopColor="#eafff5" />
        <stop offset="22%" stopColor="#4ade9f" />
        <stop offset="58%" stopColor="#059669" />
        <stop offset="88%" stopColor="#02422d" />
        <stop offset="100%" stopColor="#6ee7b7" />
      </radialGradient>

      {/* ROYAL STAR SAPPHIRE */}
      <radialGradient id="mat-sapphire-sphere" cx="32%" cy="26%" r="72%">
        <stop offset="0%" stopColor="#eff8ff" />
        <stop offset="24%" stopColor="#60b8ff" />
        <stop offset="58%" stopColor="#1d4ed8" />
        <stop offset="88%" stopColor="#0f236b" />
        <stop offset="100%" stopColor="#93c5fd" />
      </radialGradient>
      <radialGradient id="mat-navy-velvet" cx="50%" cy="45%" r="65%">
        <stop offset="0%" stopColor="#1e3a8a" />
        <stop offset="65%" stopColor="#0f1c4d" />
        <stop offset="100%" stopColor="#070d26" />
      </radialGradient>

      {/* ROYAL CRIMSON VELVET (Inside Sovereign Crown) */}
      <radialGradient id="mat-crimson-velvet" cx="50%" cy="35%" r="68%">
        <stop offset="0%" stopColor="#dc2626" />
        <stop offset="60%" stopColor="#88131d" />
        <stop offset="100%" stopColor="#3b050a" />
      </radialGradient>

      {/* IMPERIAL PEACOCK-TEAL ENAMEL (Fabergé Egg) */}
      <radialGradient id="mat-faberge-enamel" cx="30%" cy="24%" r="74%">
        <stop offset="0%" stopColor="#d5fffb" />
        <stop offset="20%" stopColor="#2dd4bf" />
        <stop offset="55%" stopColor="#0d9488" />
        <stop offset="85%" stopColor="#064e4b" />
        <stop offset="100%" stopColor="#5eead4" />
      </radialGradient>

      {/* PURE BRILLIANT-CUT STAR DIAMOND */}
      <linearGradient id="mat-dia-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#e0f7ff" />
        <stop offset="100%" stopColor="#7dd3fc" />
      </linearGradient>
      <radialGradient id="mat-dia-mid" cx="32%" cy="28%" r="74%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#bae6fd" />
        <stop offset="70%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#0369a1" />
      </radialGradient>
      <linearGradient id="mat-dia-lo" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="55%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#082f49" />
      </linearGradient>
      <linearGradient id="mat-dia-deep" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0369a1" />
        <stop offset="100%" stopColor="#04192b" />
      </linearGradient>

      {/* WILD SKELETON KEY (Iridescent Platinum-Gold & Royal Amethyst) */}
      <linearGradient id="pbr-wild-metal" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="22%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="78%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#fde047" />
      </linearGradient>
      <radialGradient id="pbr-wild-core" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#f0abfc" />
        <stop offset="70%" stopColor="#7e22ce" />
        <stop offset="100%" stopColor="#2e1065" />
      </radialGradient>

      {/* SHARED IVORY WATCH DIAL, GLASS GLARE & SPARKLE */}
      <radialGradient id="pbr-watch-dial" cx="36%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#fffef8" />
        <stop offset="68%" stopColor="#f0e8d5" />
        <stop offset="100%" stopColor="#bba885" />
      </radialGradient>
      <linearGradient id="pbr-glass-glare" x1="15%" y1="5%" x2="75%" y2="85%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
        <stop offset="35%" stopColor="#ffffff" stopOpacity="0.3" />
        <stop offset="62%" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
      </linearGradient>
      <radialGradient id="pbr-sparkle" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="35%" stopColor="#ffffff" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>

      {/* SWIPE CHESS — ICE-SILVER (WHITE SIDE: bright mirror-platinum & glacier ice) */}
      <linearGradient id="chess-ice-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#9ec2de" />
        <stop offset="16%" stopColor="#f2fbff" />
        <stop offset="34%" stopColor="#ffffff" />
        <stop offset="58%" stopColor="#cce8fa" />
        <stop offset="82%" stopColor="#6a95b8" />
        <stop offset="94%" stopColor="#b8dcf5" />
        <stop offset="100%" stopColor="#eefaff" />
      </linearGradient>
      <radialGradient id="chess-ice-sphere" cx="30%" cy="24%" r="74%" fx="26%" fy="20%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#eefaff" />
        <stop offset="64%" stopColor="#b0d9f5" />
        <stop offset="90%" stopColor="#5c88ab" />
        <stop offset="100%" stopColor="#dff5ff" />
      </radialGradient>
      <linearGradient id="chess-ice-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#e2f5ff" />
        <stop offset="100%" stopColor="#91c2e3" />
      </linearGradient>

      {/* SWIPE CHESS — CRIMSON-OBSIDIAN (BLACK SIDE: luminous sculpted ruby-crimson & obsidian) */}
      <linearGradient id="chess-obs-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#590a20" />
        <stop offset="18%" stopColor="#e11d48" />
        <stop offset="33%" stopColor="#ff7a99" />
        <stop offset="52%" stopColor="#b9113a" />
        <stop offset="78%" stopColor="#3b0514" />
        <stop offset="92%" stopColor="#9f1239" />
        <stop offset="100%" stopColor="#ff4d79" />
      </linearGradient>
      <radialGradient id="chess-obs-sphere" cx="30%" cy="24%" r="74%" fx="26%" fy="20%">
        <stop offset="0%" stopColor="#ffc2d1" />
        <stop offset="22%" stopColor="#fb3b6a" />
        <stop offset="58%" stopColor="#a80d34" />
        <stop offset="88%" stopColor="#3a0413" />
        <stop offset="100%" stopColor="#ff5c85" />
      </radialGradient>
      <linearGradient id="chess-obs-hi" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8aa6" />
        <stop offset="44%" stopColor="#d41442" />
        <stop offset="100%" stopColor="#5c081f" />
      </linearGradient>
    </defs>
  </svg>
));
