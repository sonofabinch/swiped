import React from 'react';

interface Palette {
  id: string;
  spec: string;
  light: string;
  mid: string;
  dark: string;
  deep: string;
  rim: string;
}

const MATERIAL_PALETTES: Palette[] = [
  {
    // Ruby — deep cut crimson crystal & rose-ruby chrome
    id: 'r',
    spec: '#fff0f5',
    light: '#ff7096',
    mid: '#e6194b',
    dark: '#8a0829',
    deep: '#380211',
    rim: '#ff9ebb',
  },
  {
    // Sapphire — luminous TRON cyan / star-sapphire glass
    id: 'b',
    spec: '#f0feff',
    light: '#67f2ff',
    mid: '#00b4e6',
    dark: '#005689',
    deep: '#021c38',
    rim: '#9ef8ff',
  },
  {
    // Emerald — faceted imperial jade & cyber-emerald crystal
    id: 'g',
    spec: '#f0fff8',
    light: '#6effc4',
    mid: '#0ec97d',
    dark: '#05633e',
    deep: '#012618',
    rim: '#9effda',
  },
  {
    // Gold — 24K sculpted bullion gold & solar amber
    id: 'y',
    spec: '#fffef2',
    light: '#ffe47a',
    mid: '#f5a60a',
    dark: '#9c5200',
    deep: '#421d00',
    rim: '#ffefad',
  },
];

/**
 * Shared hidden SVG <defs> providing physically-inspired 3D volumetric gradients,
 * metallic cylinder shaders, crystal facet shaders, and specular rim glows for
 * all 4 loot materials + Wild Skeleton Key. Mounted once at app root so Safari
 * renders every gradient cleanly at 60-120fps with zero ID collisions.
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
      {MATERIAL_PALETTES.map((p) => (
        <React.Fragment key={p.id}>
          {/* 3D Spherical / Curved Volume Shader (top-left key light + bottom-right rim bounce) */}
          <radialGradient id={`pbr-sphere-${p.id}`} cx="32%" cy="26%" r="72%" fx="28%" fy="22%">
            <stop offset="0%" stopColor={p.spec} />
            <stop offset="20%" stopColor={p.light} />
            <stop offset="56%" stopColor={p.mid} />
            <stop offset="86%" stopColor={p.dark} />
            <stop offset="100%" stopColor={p.rim} />
          </radialGradient>

          {/* 3D Cylindrical Lathe Shader (metallic vertical specular streak + curved core shadow) */}
          <linearGradient id={`pbr-cyl-${p.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.dark} />
            <stop offset="18%" stopColor={p.light} />
            <stop offset="32%" stopColor={p.spec} />
            <stop offset="50%" stopColor={p.mid} />
            <stop offset="78%" stopColor={p.deep} />
            <stop offset="92%" stopColor={p.dark} />
            <stop offset="100%" stopColor={p.rim} />
          </linearGradient>

          {/* 3D Diagonal Bevel / Facet Light Shader */}
          <linearGradient id={`pbr-facet-hi-${p.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.spec} />
            <stop offset="38%" stopColor={p.light} />
            <stop offset="100%" stopColor={p.mid} />
          </linearGradient>

          {/* 3D Shadowed Back/Side Extrusion Shader */}
          <linearGradient id={`pbr-facet-lo-${p.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.mid} />
            <stop offset="55%" stopColor={p.dark} />
            <stop offset="100%" stopColor={p.deep} />
          </linearGradient>

          {/* Deep Recessed Cavity / Interior Shadow */}
          <radialGradient id={`pbr-cavity-${p.id}`} cx="50%" cy="60%" r="60%">
            <stop offset="0%" stopColor={p.deep} />
            <stop offset="70%" stopColor={p.dark} />
            <stop offset="100%" stopColor={p.mid} />
          </radialGradient>
        </React.Fragment>
      ))}

      {/* Wild Skeleton Key: Iridescent Sculpted Platinum & Gold-Amethyst */}
      <linearGradient id="pbr-wild-metal" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="22%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="78%" stopColor="#a855f7" />
        <stop offset="100%" stopColor="#fde047" />
      </linearGradient>

      <radialGradient id="pbr-wild-core" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="30%" stopColor="#f0abfc" />
        <stop offset="70%" stopColor="#7e22ce" />
        <stop offset="100%" stopColor="#2e1065" />
      </radialGradient>

      {/* Shared Specular Glass Dome Glare */}
      <linearGradient id="pbr-glass-glare" x1="15%" y1="5%" x2="75%" y2="85%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
        <stop offset="35%" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
      </linearGradient>

      {/* Watch Face Curved Dial */}
      <radialGradient id="pbr-watch-dial" cx="36%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="65%" stopColor="#d7e4f2" />
        <stop offset="100%" stopColor="#7b93ad" />
      </radialGradient>

      {/* Realistic Ground Contact Ambient Occlusion Shadow */}
      <radialGradient id="pbr-ao-shadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.72" />
        <stop offset="62%" stopColor="#000000" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>

      {/* Blinding Crystal Sparkle Flare */}
      <radialGradient id="pbr-sparkle" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="35%" stopColor="#ffffff" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
));
