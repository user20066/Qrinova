import { memo, useId } from 'react';
import type { ActiveSeasonalThemeId } from '../types/saas';
import { SEASONAL_THEMES } from '../lib/seasonalThemes';

interface SeasonalMenuFrameProps {
  themeId: ActiveSeasonalThemeId;
  isLight?: boolean;
  contained?: boolean;
}

const HORIZONTAL_SEGMENTS = [0, 600, 1200, 1800, 2400] as const;
const VERTICAL_SEGMENTS = [0, 600, 1200, 1800] as const;

/* ───────────────────────────────────────────────────────────────────────────
   Shared Realistic 3D Radial & Linear Gradients (scoped per SVG via useId)
   ─────────────────────────────────────────────────────────────────────────── */

function GarlandDefs({ uid, themeId }: { uid: string; themeId: ActiveSeasonalThemeId }) {
  return (
    <defs>
      {/* Balanced warm golden fairy-light bokeh blooms */}
      <radialGradient id={`gGlowWarmOuter-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.96" />
        <stop offset="28%" stopColor="#FFE99E" stopOpacity="0.82" />
        <stop offset="58%" stopColor="#F2B449" stopOpacity="0.34" />
        <stop offset="84%" stopColor="#E39224" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#D67A0E" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`gGlowWarmInner-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
        <stop offset="46%" stopColor="#FFF5BE" stopOpacity="0.84" />
        <stop offset="78%" stopColor="#FFD266" stopOpacity="0.36" />
        <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`gGlowAmberOuter-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFBF0" stopOpacity="0.95" />
        <stop offset="30%" stopColor="#FFDC85" stopOpacity="0.8" />
        <stop offset="60%" stopColor="#EA8E26" stopOpacity="0.34" />
        <stop offset="84%" stopColor="#D46A12" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#B8520A" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`gGlowAmberInner-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="46%" stopColor="#FFE89E" stopOpacity="0.82" />
        <stop offset="78%" stopColor="#FFB84D" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#E67A1E" stopOpacity="0" />
      </radialGradient>

      {themeId === 'new_year' && (
        <>
          <linearGradient id={`nyPineDark-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#082216" />
            <stop offset="100%" stopColor="#123D28" />
          </linearGradient>
          <linearGradient id={`nyPineMid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#154B31" />
            <stop offset="55%" stopColor="#216845" />
            <stop offset="100%" stopColor="#113A26" />
          </linearGradient>
          <linearGradient id={`nyPineHi-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#389464" />
            <stop offset="100%" stopColor="#1A5437" />
          </linearGradient>
          <linearGradient id={`nySnowCap-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="56%" stopColor="#F2F8FF" />
            <stop offset="100%" stopColor="#C3DAF2" />
          </linearGradient>
          <linearGradient id={`nySnowSoft-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#D7E8F9" stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id={`nyRedBall-${uid}`} cx="32%" cy="26%" r="72%">
            <stop offset="0%" stopColor="#FFA8B8" />
            <stop offset="26%" stopColor="#D12642" />
            <stop offset="72%" stopColor="#7E0D20" />
            <stop offset="100%" stopColor="#460510" />
          </radialGradient>
          <radialGradient id={`nyGoldBall-${uid}`} cx="32%" cy="26%" r="72%">
            <stop offset="0%" stopColor="#FFFBE6" />
            <stop offset="28%" stopColor="#ECC568" />
            <stop offset="74%" stopColor="#A67624" />
            <stop offset="100%" stopColor="#5E3E0C" />
          </radialGradient>
          <linearGradient id={`nyPinecone-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#855632" />
            <stop offset="55%" stopColor="#5B361C" />
            <stop offset="100%" stopColor="#331C0D" />
          </linearGradient>
          <radialGradient id={`nyBerry-${uid}`} cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FFA2B2" />
            <stop offset="40%" stopColor="#C41E36" />
            <stop offset="100%" stopColor="#6B0A19" />
          </radialGradient>
        </>
      )}

      {themeId === 'halloween' && (
        <>
          <radialGradient id={`hwPumpkin-${uid}`} cx="36%" cy="28%" r="74%">
            <stop offset="0%" stopColor="#F59B42" />
            <stop offset="48%" stopColor="#CA5619" />
            <stop offset="100%" stopColor="#722509" />
          </radialGradient>
          <radialGradient id={`hwPumpkinSide-${uid}`} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#D66824" />
            <stop offset="65%" stopColor="#9A3B12" />
            <stop offset="100%" stopColor="#5C1E07" />
          </radialGradient>
          <radialGradient id={`hwCandle-${uid}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FFFBE0" />
            <stop offset="55%" stopColor="#FFCA58" />
            <stop offset="100%" stopColor="#E67A1E" />
          </radialGradient>
          <linearGradient id={`hwLeaf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C25924" />
            <stop offset="60%" stopColor="#7E2E16" />
            <stop offset="100%" stopColor="#46180E" />
          </linearGradient>
        </>
      )}

      {themeId === 'novruz' && (
        <>
          <linearGradient id={`nvGrass-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94EE9D" />
            <stop offset="48%" stopColor="#329A5D" />
            <stop offset="100%" stopColor="#144F2E" />
          </linearGradient>
          <linearGradient id={`nvSilk-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8A141E" />
            <stop offset="50%" stopColor="#E63B47" />
            <stop offset="100%" stopColor="#7A1019" />
          </linearGradient>
          <radialGradient id={`nvEggRed-${uid}`} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#F58D96" />
            <stop offset="42%" stopColor="#BA2B35" />
            <stop offset="100%" stopColor="#691219" />
          </radialGradient>
          <radialGradient id={`nvEggTeal-${uid}`} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#8DE5DF" />
            <stop offset="45%" stopColor="#268782" />
            <stop offset="100%" stopColor="#114A48" />
          </radialGradient>
          <radialGradient id={`nvEggGold-${uid}`} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFF2B8" />
            <stop offset="45%" stopColor="#D49534" />
            <stop offset="100%" stopColor="#7A4C10" />
          </radialGradient>
        </>
      )}

      {themeId === 'valentine' && (
        <>
          <radialGradient id={`vlRoseCrimson-${uid}`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#F46E8C" />
            <stop offset="46%" stopColor="#B31F40" />
            <stop offset="100%" stopColor="#5C0B1F" />
          </radialGradient>
          <radialGradient id={`vlRoseBlush-${uid}`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFF0F5" />
            <stop offset="48%" stopColor="#E38CA9" />
            <stop offset="100%" stopColor="#994262" />
          </radialGradient>
          <linearGradient id={`vlLeaf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4A8E68" />
            <stop offset="100%" stopColor="#1B4630" />
          </linearGradient>
        </>
      )}

      {themeId === 'autumn' && (
        <>
          <linearGradient id={`auCopper-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#F2A444" />
            <stop offset="52%" stopColor="#C45E21" />
            <stop offset="100%" stopColor="#72290E" />
          </linearGradient>
          <linearGradient id={`auCrimson-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#D96B38" />
            <stop offset="52%" stopColor="#9E2D1D" />
            <stop offset="100%" stopColor="#57140D" />
          </linearGradient>
          <linearGradient id={`auGold-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#FFE17D" />
            <stop offset="55%" stopColor="#D48B28" />
            <stop offset="100%" stopColor="#7E4810" />
          </linearGradient>
          <radialGradient id={`auAcorn-${uid}`} cx="34%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#D89658" />
            <stop offset="55%" stopColor="#8A4D22" />
            <stop offset="100%" stopColor="#4A250E" />
          </radialGradient>
        </>
      )}

      {themeId === 'spring' && (
        <>
          <radialGradient id={`spPetal-${uid}`} cx="38%" cy="30%" r="74%">
            <stop offset="0%" stopColor="#FFF9FB" />
            <stop offset="52%" stopColor="#F8B6CF" />
            <stop offset="100%" stopColor="#D4749B" />
          </radialGradient>
          <linearGradient id={`spLeaf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7CE0A0" />
            <stop offset="100%" stopColor="#267349" />
          </linearGradient>
          <linearGradient id={`spTwig-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5C3E32" />
            <stop offset="50%" stopColor="#7A5545" />
            <stop offset="100%" stopColor="#422B22" />
          </linearGradient>
        </>
      )}
    </defs>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   Realistic 3D-Shaded Botanical & Holiday Primitives
   ─────────────────────────────────────────────────────────────────────────── */

function RealisticPineBough({
  uid,
  x,
  y,
  angle = 0,
  scale = 1,
  breezeClass = 'seasonal-breeze-a',
  frost = true,
}: {
  uid: string;
  x: number;
  y: number;
  angle?: number;
  scale?: number;
  breezeClass?: string;
  frost?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <g className={breezeClass}>
        <path d="M0 -1 C-19 -6 -29 -2 -36 6 C-24 7 -13 5 0 3 Z" fill={`url(#nyPineDark-${uid})`} />
        <path d="M0 -1 C19 -6 29 -2 36 6 C24 7 13 5 0 3 Z" fill={`url(#nyPineDark-${uid})`} />
        <path d="M0 0 C-15 1 -24 8 -30 17 C-17 13 -8 10 0 4 Z" fill={`url(#nyPineMid-${uid})`} />
        <path d="M0 0 C15 1 24 8 30 17 C17 13 8 10 0 4 Z" fill={`url(#nyPineMid-${uid})`} />
        <path d="M0 2 C-9 8 -14 16 -15 24 C-6 18 -2 12 0 5 Z" fill={`url(#nyPineHi-${uid})`} />
        <path d="M0 2 C9 8 14 16 15 24 C6 18 2 12 0 5 Z" fill={`url(#nyPineHi-${uid})`} />
        <path
          d="M-28 4 L-35 9 M-22 6 L-29 13 M-16 8 L-21 17 M-10 11 L-13 21 M-4 13 L-5 23 M28 4 L35 9 M22 6 L29 13 M16 8 L21 17 M10 11 L13 21 M4 13 L5 23"
          stroke="#52B07F"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.8"
        />
        <path d="M-8 0 Q0 2 8 0" stroke="#4D3321" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
        {frost && (
          <>
            {/* Minimalist, delicate snow dusting strictly along outer green spruce tips */}
            <path
              d="M-32 7.2 Q-28 9.2 -24.5 10.6 M-24 12.8 Q-20.5 14.8 -17.5 16.4 M-13.5 19.6 Q-10.5 21.4 -8 22.8 M32 7.2 Q28 9.2 24.5 10.6 M24 12.8 Q20.5 14.8 17.5 16.4 M13.5 19.6 Q10.5 21.4 8 22.8"
              fill="none"
              stroke={`url(#nySnowCap-${uid})`}
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.78"
            />
            <path
              d="M-29 4.8 L-23 6.2 M-18.5 9.8 L-13.5 12.2 M29 4.8 L23 6.2 M18.5 9.8 L13.5 12.2 M-2.2 19.2 Q0 21.8 2.2 19.2"
              fill="none"
              stroke={`url(#nySnowSoft-${uid})`}
              strokeWidth="1.35"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* Tiny crisp snow flecks resting on individual needle tips */}
            <circle cx="-33.2" cy="8.2" r="0.95" fill="#F4F9FF" opacity="0.76" />
            <circle cx="33.2" cy="8.2" r="0.95" fill="#F4F9FF" opacity="0.76" />
            <circle cx="-21.5" cy="15.8" r="0.9" fill="#FFFFFF" opacity="0.72" />
            <circle cx="21.5" cy="15.8" r="0.9" fill="#FFFFFF" opacity="0.72" />
            <circle cx="0" cy="22.8" r="1.0" fill="#F4F9FF" opacity="0.74" />
          </>
        )}
      </g>
    </g>
  );
}

function RealisticPinecone({
  uid,
  x,
  y,
  angle = 0,
  scale = 0.85,
}: {
  uid: string;
  x: number;
  y: number;
  angle?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <ellipse cx="0" cy="0" rx="5.2" ry="7.4" fill={`url(#nyPinecone-${uid})`} />
      <path
        d="M-3.8 -3.2 Q0 -1 3.8 -3.2 M-4.6 0 Q0 2.4 4.6 0 M-3.6 3.2 Q0 5.4 3.6 3.2"
        fill="none"
        stroke="#B38052"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path d="M-2 -4.8 L0 -3.4 L2 -4.8" fill="none" stroke="#E8D7C5" strokeWidth="0.7" opacity="0.48" />
    </g>
  );
}

function GlossyGlassBauble({
  uid,
  x,
  y,
  r = 8.4,
  color = 'red',
  altSway = false,
}: {
  uid: string;
  x: number;
  y: number;
  r?: number;
  color?: 'red' | 'gold';
  altSway?: boolean;
}) {
  const fillId = color === 'red' ? `url(#nyRedBall-${uid})` : `url(#nyGoldBall-${uid})`;
  const rimBounce = color === 'red' ? '#FFA8B8' : '#FFF5CC';
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={altSway ? 'seasonal-sway-alt' : 'seasonal-sway'}>
        <line x1="0" y1={-r - 7} x2="0" y2={-r - 1.5} stroke="#E4C682" strokeWidth="1.0" opacity="0.88" />
        <circle cx="0" cy={-r - 2.6} r="1.4" fill="none" stroke="#F8E2A3" strokeWidth="0.82" />
        <rect x={-2.8} y={-r - 2.0} width="5.6" height="3.0" rx="0.9" fill="#E9C878" stroke="#8F6720" strokeWidth="0.45" />
        <circle cx="0" cy="0" r={r} fill={fillId} stroke="rgba(255,248,225,0.28)" strokeWidth="0.65" />
        <ellipse
          cx={-r * 0.34}
          cy={-r * 0.34}
          rx={r * 0.29}
          ry={r * 0.17}
          transform={`rotate(-34 ${-r * 0.34} ${-r * 0.34})`}
          fill="#FFFFFF"
          opacity="0.84"
        />
        <circle cx={-r * 0.16} cy={-r * 0.54} r={r * 0.09} fill="#FFFFFF" opacity="0.95" />
        <path
          d={`M ${r * 0.15} ${r * 0.72} A ${r * 0.76} ${r * 0.76} 0 0 0 ${r * 0.72} ${r * 0.16}`}
          fill="none"
          stroke={rimBounce}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.48"
        />
      </g>
    </g>
  );
}

function GlossyHollyCluster({
  uid,
  x,
  y,
  scale = 0.9,
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-2.9" cy="1.7" r="2.5" fill={`url(#nyBerry-${uid})`} />
      <circle cx="2.9" cy="1.7" r="2.5" fill={`url(#nyBerry-${uid})`} />
      <circle cx="0" cy="-2.2" r="2.6" fill={`url(#nyBerry-${uid})`} />
      <circle cx="-3.6" cy="0.9" r="0.68" fill="#FFFFFF" opacity="0.84" />
      <circle cx="2.2" cy="0.9" r="0.68" fill="#FFFFFF" opacity="0.84" />
      <circle cx="-0.7" cy="-3.0" r="0.75" fill="#FFFFFF" opacity="0.9" />
    </g>
  );
}

/**
 * Balanced warm golden fairy light ("sweet spot"):
 * 1) Soft warm golden bokeh halo (r=15.5)
 * 2) Gentle bright inner golden-white aura (r=7.2)
 * 3) Refined 4-point warm-white star glint (10.2u) + delicate diagonal rays
 * 4) Crisp incandescent white core (r=2.45)
 * Grouped into 3 pure-opacity banks (.seasonal-light-bank-a|b|c) for smooth
 * twinkling on BOTH iPhone Safari and desktop with zero VRAM bloat.
 */
function SparklingLight({
  uid,
  x,
  y,
  scale = 1,
  amber = false,
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  amber?: boolean;
}) {
  const outerGlowId = amber ? `url(#gGlowAmberOuter-${uid})` : `url(#gGlowWarmOuter-${uid})`;
  const innerGlowId = amber ? `url(#gGlowAmberInner-${uid})` : `url(#gGlowWarmInner-${uid})`;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* 1. Balanced warm golden bokeh halo */}
      <circle cx="0" cy="0" r="15.5" fill={outerGlowId} opacity="0.84" />
      {/* 2. Soft bright inner golden-white aura */}
      <circle cx="0" cy="0" r="7.2" fill={innerGlowId} opacity="0.88" />
      {/* 3a. Delicate diagonal secondary star rays */}
      <path
        d="M-4.6 -4.6 L4.6 4.6 M4.6 -4.6 L-4.6 4.6"
        stroke="#FFE8A3"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.56"
      />
      {/* 3b. Crisp balanced 4-point warm-white star glint */}
      <path
        d="M0 -10.2 L1.2 -1.2 L10.2 0 L1.2 1.2 L0 10.2 L-1.2 1.2 L-10.2 0 L-1.2 -1.2 Z"
        fill="#FFFDF2"
        opacity="0.88"
      />
      {/* 4. Incandescent glass bulb filament core */}
      <circle cx="0" cy="0" r="2.45" fill="#FFFFFF" />
    </g>
  );
}

function RealisticPumpkin({
  uid,
  x,
  y,
  scale = 0.6,
  flip = false,
  breezeClass = 'seasonal-breeze-a',
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  breezeClass?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale}, ${scale})`}>
      <g className={breezeClass}>
        <circle cx="0" cy="3" r="28" fill={`url(#gGlowAmberOuter-${uid})`} opacity="0.58" />
        <path
          d="M-2.2 -13.5 C-3.4 -20.5 2.5 -24 6.8 -22.5 C4 -19.8 2.2 -17.2 2.2 -13 Z"
          fill="#55612D"
          stroke="#2D3516"
          strokeWidth="0.85"
        />
        <ellipse cx="-10.8" cy="2" rx="9.2" ry="13.4" fill={`url(#hwPumpkinSide-${uid})`} />
        <ellipse cx="10.8" cy="2" rx="9.2" ry="13.4" fill={`url(#hwPumpkinSide-${uid})`} />
        <ellipse cx="-5.2" cy="2" rx="9.2" ry="14.6" fill={`url(#hwPumpkin-${uid})`} />
        <ellipse cx="5.2" cy="2" rx="9.2" ry="14.6" fill={`url(#hwPumpkin-${uid})`} />
        <ellipse cx="0" cy="2" rx="8.0" ry="15.4" fill={`url(#hwPumpkin-${uid})`} />
        <path d="M-6 -10 Q-8 2 -6 14 M6 -10 Q8 2 6 14" fill="none" stroke="#FFD299" strokeWidth="0.7" opacity="0.3" />
        <polygon points="-8.6,-2.5 -2.8,-3.6 -5.8,2.2" fill={`url(#hwCandle-${uid})`} />
        <polygon points="8.6,-2.5 2.8,-3.6 5.8,2.2" fill={`url(#hwCandle-${uid})`} />
        <polygon points="0,0.8 -1.9,4.2 1.9,4.2" fill={`url(#hwCandle-${uid})`} />
        <path
          d="M-10.2 6 L-6.6 10.2 L-3.8 7.5 L0 11 L3.8 7.5 L6.6 10.2 L10.2 6 C7.8 12.2 3.8 13.8 0 13.8 C-3.8 13.8 -7.8 12.2 -10.2 6 Z"
          fill={`url(#hwCandle-${uid})`}
        />
      </g>
    </g>
  );
}

function BatSilhouette({
  x,
  y,
  scale = 0.85,
  angle = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  angle?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <g className="seasonal-bat-float">
        <path
          d="M0 2 C-3 -4 -10 -7 -16 -2 C-12 0 -10 3 -9 6 C-6 3 -3 3 0 5 C3 3 6 3 9 6 C10 3 12 0 16 -2 C10 -7 3 -4 0 2 Z"
          fill="#231633"
          stroke="#C4B5FD"
          strokeWidth="0.55"
          strokeOpacity="0.5"
        />
        <circle cx="-1.3" cy="1.2" r="0.65" fill="#FFD082" />
        <circle cx="1.3" cy="1.2" r="0.65" fill="#FFD082" />
      </g>
    </g>
  );
}

function GlossyPaintedEgg({
  uid,
  x,
  y,
  angle = 0,
  variant = 'red',
  altSway = false,
}: {
  uid: string;
  x: number;
  y: number;
  angle?: number;
  variant?: 'red' | 'teal' | 'gold';
  altSway?: boolean;
}) {
  const fillId =
    variant === 'teal'
      ? `url(#nvEggTeal-${uid})`
      : variant === 'gold'
        ? `url(#nvEggGold-${uid})`
        : `url(#nvEggRed-${uid})`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <g className={altSway ? 'seasonal-sway-alt' : 'seasonal-sway'}>
        <path
          d="M0 -8.5 C4.5 -8.5 6.8 -2 6.8 2.8 C6.8 7 3.8 9 0 9 C-3.8 9 -6.8 7 -6.8 2.8 C-6.8 -2 -4.5 -8.5 0 -8.5 Z"
          fill={fillId}
          stroke="rgba(255,245,215,0.3)"
          strokeWidth="0.6"
        />
        <path
          d="M-5.8 0.5 L-2.9 2.6 L0 0.5 L2.9 2.6 L5.8 0.5"
          fill="none"
          stroke="#F8E08E"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="0" cy="-3.2" r="1.15" fill="#FFF3C4" opacity="0.88" />
        <ellipse cx="-2.3" cy="-3.0" rx="1.2" ry="2.5" transform="rotate(-16 -2.3 -3.0)" fill="#FFFFFF" opacity="0.5" />
      </g>
    </g>
  );
}

function VelvetRose({
  uid,
  x,
  y,
  scale = 0.9,
  blush = false,
  breezeClass = 'seasonal-breeze-a',
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  blush?: boolean;
  breezeClass?: string;
}) {
  const fillId = blush ? `url(#vlRoseBlush-${uid})` : `url(#vlRoseCrimson-${uid})`;
  const hiStroke = blush ? '#FFF7FA' : '#FF9EB2';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={breezeClass}>
        <ellipse cx="-10" cy="3.8" rx="7.2" ry="3.3" transform="rotate(-24 -10 3.8)" fill={`url(#vlLeaf-${uid})`} />
        <ellipse cx="10" cy="3.8" rx="7.2" ry="3.3" transform="rotate(24 10 3.8)" fill={`url(#vlLeaf-${uid})`} />
        <circle cx="0" cy="0" r="8.6" fill={fillId} />
        <path
          d="M-5.8 -1.2 C-4.8 -5.4 1.8 -6.6 5.4 -2.8 C7.2 1.2 4.2 6.2 -1.2 6.0 C-5.2 5.8 -6.4 1.8 -3.6 -1.4 C-1.4 -3.6 2.8 -2.8 2.6 0.6 C2.4 2.8 -0.6 3.2 -1.4 1.2"
          fill="none"
          stroke={hiStroke}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.74"
        />
      </g>
    </g>
  );
}

function VeinedMapleLeaf({
  uid,
  x,
  y,
  angle = 0,
  scale = 0.88,
  variant = 'copper',
  breezeClass = 'seasonal-breeze-a',
}: {
  uid: string;
  x: number;
  y: number;
  angle?: number;
  scale?: number;
  variant?: 'copper' | 'crimson' | 'gold' | 'halloween';
  breezeClass?: string;
}) {
  const fillId =
    variant === 'crimson'
      ? `url(#auCrimson-${uid})`
      : variant === 'gold'
        ? `url(#auGold-${uid})`
        : variant === 'halloween'
          ? `url(#hwLeaf-${uid})`
          : `url(#auCopper-${uid})`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <g className={breezeClass}>
        <path
          d="M0 -13 L2.6 -6.2 L9.4 -7.8 L6.2 -1.8 L12.2 1.2 L5.8 3.9 L7.2 8.4 L1.4 6.4 L0 12 L-1.4 6.4 L-7.2 8.4 L-5.8 3.9 L-12.2 1.2 L-6.2 -1.8 L-9.4 -7.8 L-2.6 -6.2 Z"
          fill={fillId}
          stroke="#FFF0CE"
          strokeWidth="0.45"
          strokeOpacity="0.4"
        />
        <path
          d="M0 9 L0 -9 M0 2 L-7.5 -2 M0 2 L7.5 -2 M0 -2 L-5.2 -6 M0 -2 L5.2 -6"
          stroke="#FFE6B3"
          strokeWidth="0.55"
          strokeLinecap="round"
          opacity="0.46"
        />
      </g>
    </g>
  );
}

function RealisticAcorn({ uid, x, y, angle = 0 }: { uid: string; x: number; y: number; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M-4.6 -2 C-5 4 -2.5 8 0 9 C2.5 8 5 4 4.6 -2 Z" fill={`url(#auAcorn-${uid})`} />
      <path d="M-5.5 -2 C-5.5 -6.2 5.5 -6.2 5.5 -2 Z" fill="#522F18" stroke="#8C5932" strokeWidth="0.6" />
      <line x1="0" y1="-5.2" x2="0.8" y2="-8.2" stroke="#522F18" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="-1.8" cy="2.2" rx="1.1" ry="2.2" fill="#FFF0D4" opacity="0.38" />
    </g>
  );
}

function LuminousSakura({
  uid,
  x,
  y,
  scale = 0.9,
  angle = 0,
  breezeClass = 'seasonal-breeze-a',
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  angle?: number;
  breezeClass?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <g className={breezeClass}>
        <ellipse cx="-9.5" cy="4.5" rx="5.5" ry="2.4" transform="rotate(-28 -9.5 4.5)" fill={`url(#spLeaf-${uid})`} />
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            d="M0 -1.5 C3.8 -4.4 4.4 -9.4 1.2 -11.4 L0 -9.4 L-1.2 -11.4 C-4.4 -9.4 -3.8 -4.4 0 -1.5 Z"
            transform={`rotate(${deg})`}
            fill={`url(#spPetal-${uid})`}
            stroke="#FFF7FA"
            strokeWidth="0.55"
          />
        ))}
        <circle cx="0" cy="0" r="2.2" fill="#F6DC78" />
        <circle cx="0" cy="0" r="1.0" fill="#D15678" />
      </g>
    </g>
  );
}

const BREEZE_CLASSES = ['seasonal-breeze-a', 'seasonal-breeze-b', 'seasonal-breeze-c'] as const;

/* ───────────────────────────────────────────────────────────────────────────
   UNIFIED 600-UNIT SEAMLESS MODULAR GARLAND SEGMENT (all 6 seasons!)
   Used 1-to-1 identically across Top, Bottom, Left, AND Right edges!
   ─────────────────────────────────────────────────────────────────────────── */

function GarlandFoliageSegment({ uid, themeId }: { uid: string; themeId: ActiveSeasonalThemeId }) {
  if (themeId === 'new_year') {
    const tufts = [28, 86, 144, 202, 260, 318, 376, 434, 492, 550];
    return (
      <>
        {/* Continuous evergreen base swag bed (seamless from x=0 to x=600) */}
        <path
          d="M0 0 L600 0 L600 16 Q450 31 300 15 Q150 31 0 16 Z"
          fill="rgba(7, 26, 17, 0.74)"
        />
        {tufts.map((tx, i) => {
          const swagY = 3 + Math.round(Math.sin((tx / 300) * Math.PI) * 9);
          return (
            <RealisticPineBough
              key={tx}
              uid={uid}
              x={tx}
              y={swagY}
              angle={(i % 2 === 0 ? -9 : 9) + ((i % 3) - 1) * 3}
              scale={0.94 + (i % 3) * 0.05}
              breezeClass={BREEZE_CLASSES[i % 3]}
            />
          );
        })}

        {/* Natural pinecones tucked into evergreen boughs */}
        <RealisticPinecone uid={uid} x={108} y={17} angle={-18} scale={0.78} />
        <RealisticPinecone uid={uid} x={352} y={19} angle={16} scale={0.8} />
        <RealisticPinecone uid={uid} x={562} y={17} angle={-15} scale={0.76} />

        {/* Draped golden light wire (seamless join at y=14) */}
        <path
          d="M0 14 Q150 37 300 14 Q450 37 600 14"
          fill="none"
          stroke="#E0BD72"
          strokeWidth="1.25"
          strokeOpacity="0.74"
        />

        {/* Glossy 3D ruby & champagne-gold baubles */}
        <GlossyGlassBauble uid={uid} x={150} y={40} r={8.2} color="red" />
        <GlossyGlassBauble uid={uid} x={300} y={30} r={7.2} color="gold" altSway />
        <GlossyGlassBauble uid={uid} x={450} y={41} r={8.2} color="gold" />
        <GlossyGlassBauble uid={uid} x={596} y={31} r={7.8} color="red" altSway />

        {/* Glossy holly berry clusters */}
        <GlossyHollyCluster uid={uid} x={58} y={15} />
        <GlossyHollyCluster uid={uid} x={236} y={16} />
        <GlossyHollyCluster uid={uid} x={522} y={16} />
      </>
    );
  }

  if (themeId === 'halloween') {
    return (
      <>
        <g stroke="#C4B5FD" strokeOpacity="0.34" strokeWidth="0.9" fill="none">
          <line x1="0" y1="0" x2="72" y2="20" />
          <line x1="0" y1="0" x2="54" y2="42" />
          <path d="M0 18 Q18 16 26 0" />
          <path d="M0 32 Q32 28 46 0" />
        </g>
        <path
          d="M0 10 Q150 28 300 11 Q450 28 600 10"
          fill="none"
          stroke="#2E1D3B"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {[72, 224, 374, 524].map((lx, idx) => (
          <VeinedMapleLeaf
            key={lx}
            uid={uid}
            x={lx}
            y={idx % 2 === 0 ? 15 : 19}
            angle={idx % 2 === 0 ? -22 : 20}
            scale={0.78}
            variant="halloween"
            breezeClass={BREEZE_CLASSES[idx % 3]}
          />
        ))}
        <RealisticPumpkin uid={uid} x={152} y={27} scale={0.58} breezeClass="seasonal-breeze-a" />
        <RealisticPumpkin uid={uid} x={452} y={27} scale={0.6} flip breezeClass="seasonal-breeze-b" />
        <BatSilhouette x={300} y={31} scale={0.86} angle={-10} />
      </>
    );
  }

  if (themeId === 'novruz') {
    const blades = [36, 110, 184, 258, 332, 406, 480, 554];
    return (
      <>
        <path
          d="M0 7 Q150 24 300 9 Q450 24 600 7"
          fill="none"
          stroke={`url(#nvGrass-${uid})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        {blades.map((bx, i) => (
          <g key={bx} transform={`translate(${bx} ${8 + (i % 2) * 4})`}>
            <g className={BREEZE_CLASSES[i % 3]}>
              <path d="M0 0 Q-10 13 -15 22" stroke={`url(#nvGrass-${uid})`} strokeWidth="2.0" strokeLinecap="round" fill="none" />
              <path d="M0 0 Q0 15 2 25" stroke="#62CA85" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              <path d="M0 0 Q10 13 15 21" stroke={`url(#nvGrass-${uid})`} strokeWidth="2.0" strokeLinecap="round" fill="none" />
            </g>
          </g>
        ))}
        <path
          d="M0 11 Q150 29 300 12 Q450 29 600 11"
          fill="none"
          stroke={`url(#nvSilk-${uid})`}
          strokeWidth="2.3"
          strokeOpacity="0.88"
        />
        <GlossyPaintedEgg uid={uid} x={150} y={31} angle={-6} variant="red" />
        <GlossyPaintedEgg uid={uid} x={300} y={28} angle={0} variant="gold" altSway />
        <GlossyPaintedEgg uid={uid} x={450} y={31} angle={6} variant="teal" />
      </>
    );
  }

  if (themeId === 'valentine') {
    const roses = [66, 186, 300, 414, 534];
    return (
      <>
        <path
          d="M0 10 Q150 31 300 12 Q450 31 600 10"
          fill="none"
          stroke="#7A223A"
          strokeWidth="2.4"
          strokeOpacity="0.8"
        />
        {roses.map((rx, idx) => (
          <VelvetRose
            key={rx}
            uid={uid}
            x={rx}
            y={idx % 2 === 0 ? 19 : 25}
            scale={idx === 2 ? 1.0 : 0.88}
            blush={idx % 2 === 1}
            breezeClass={BREEZE_CLASSES[idx % 3]}
          />
        ))}
      </>
    );
  }

  if (themeId === 'autumn') {
    const leaves = [46, 132, 218, 300, 382, 468, 554];
    const variants: Array<'copper' | 'crimson' | 'gold'> = ['copper', 'crimson', 'gold', 'copper', 'crimson'];
    return (
      <>
        <path
          d="M0 10 Q150 26 300 11 Q450 26 600 10"
          fill="none"
          stroke="#633214"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {leaves.map((lx, idx) => (
          <VeinedMapleLeaf
            key={lx}
            uid={uid}
            x={lx}
            y={14 + (idx % 3) * 5}
            angle={(idx % 2 === 0 ? -20 : 20) + (idx % 3) * 4}
            scale={0.9 + (idx % 2) * 0.08}
            variant={variants[idx % variants.length]}
            breezeClass={BREEZE_CLASSES[idx % 3]}
          />
        ))}
        <RealisticAcorn uid={uid} x={176} y={25} angle={14} />
        <RealisticAcorn uid={uid} x={426} y={25} angle={-14} />
      </>
    );
  }

  // Spring — Luminous 3D sakura branches
  const blossoms = [64, 184, 300, 416, 536];
  return (
    <>
      <path
        d="M0 11 Q150 26 300 12 Q450 26 600 11"
        fill="none"
        stroke={`url(#spTwig-${uid})`}
        strokeWidth="3.0"
        strokeLinecap="round"
      />
      {blossoms.map((sx, idx) => (
        <LuminousSakura
          key={sx}
          uid={uid}
          x={sx}
          y={idx % 2 === 0 ? 19 : 24}
          scale={0.88 + (idx % 3) * 0.07}
          angle={idx * 22}
          breezeClass={BREEZE_CLASSES[idx % 3]}
        />
      ))}
    </>
  );
}

/**
 * Balanced warm golden sparkling lights along the draped garland wire for all 6 seasons,
 * split into 3 asynchronous pure-opacity banks across every 600-unit segment.
 */
function GarlandLightBanks({
  uid,
  themeId,
  segments,
}: {
  uid: string;
  themeId: ActiveSeasonalThemeId;
  segments: readonly number[];
}) {
  const isAmberSeason = themeId === 'halloween' || themeId === 'autumn';

  const bankAPoints = [
    { x: 52, y: 21, s: 0.94 },
    { x: 244, y: 22, s: 0.98 },
    { x: 432, y: 26, s: 1.0 },
  ];

  const bankBPoints = [
    { x: 118, y: 27, s: 1.02 },
    { x: 322, y: 19, s: 0.96 },
    { x: 512, y: 25, s: 0.98 },
  ];

  const bankCPoints = [
    { x: 186, y: 26, s: 0.94 },
    { x: 378, y: 26, s: 0.98 },
    { x: 572, y: 19, s: 0.92 },
  ];

  return (
    <>
      <g className="seasonal-light-bank-a">
        {segments.map((offset) =>
          bankAPoints.map((pt) => (
            <SparklingLight
              key={`a-${offset}-${pt.x}`}
              uid={uid}
              x={offset + pt.x}
              y={pt.y}
              scale={pt.s}
              amber={isAmberSeason}
            />
          ))
        )}
      </g>
      <g className="seasonal-light-bank-b">
        {segments.map((offset) =>
          bankBPoints.map((pt) => (
            <SparklingLight
              key={`b-${offset}-${pt.x}`}
              uid={uid}
              x={offset + pt.x}
              y={pt.y}
              scale={pt.s}
              amber={isAmberSeason && pt.x > 250}
            />
          ))
        )}
      </g>
      <g className="seasonal-light-bank-c">
        {segments.map((offset) =>
          bankCPoints.map((pt) => (
            <SparklingLight
              key={`c-${offset}-${pt.x}`}
              uid={uid}
              x={offset + pt.x}
              y={pt.y}
              scale={pt.s}
              amber={isAmberSeason}
            />
          ))
        )}
      </g>
    </>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   UNIFIED EDGE RENDERERS (Exact 1-to-1 scale on Top, Bottom, Left & Right!)
   - Horizontal: viewBox 0 0 3000 70 (xMidYMin slice)
   - Vertical:   viewBox 0 0 70 2400 (xMinYMid slice)
   Both lock 1 SVG unit = thickness / 70 CSS px across phones, tablets & desktop!
   ─────────────────────────────────────────────────────────────────────────── */

function UnifiedHorizontalGarland({
  uid,
  themeId,
}: {
  uid: string;
  themeId: ActiveSeasonalThemeId;
}) {
  return (
    <svg
      viewBox="0 0 3000 70"
      preserveAspectRatio="xMidYMin slice"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <GarlandDefs uid={uid} themeId={themeId} />
      {HORIZONTAL_SEGMENTS.map((offset) => (
        <g key={offset} transform={`translate(${offset} 0)`}>
          <GarlandFoliageSegment uid={uid} themeId={themeId} />
        </g>
      ))}
      <GarlandLightBanks uid={uid} themeId={themeId} segments={HORIZONTAL_SEGMENTS} />
    </svg>
  );
}

function UnifiedVerticalGarland({
  uid,
  themeId,
}: {
  uid: string;
  themeId: ActiveSeasonalThemeId;
}) {
  return (
    <svg
      viewBox="0 0 70 2400"
      preserveAspectRatio="xMinYMid slice"
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <GarlandDefs uid={uid} themeId={themeId} />
      {/* Transposes (x, y) -> (y, x): exact 1-to-1 match with Top garland! */}
      <g transform="rotate(90) scale(1 -1)">
        {VERTICAL_SEGMENTS.map((offset) => (
          <g key={offset} transform={`translate(${offset} 0)`}>
            <GarlandFoliageSegment uid={uid} themeId={themeId} />
          </g>
        ))}
        <GarlandLightBanks uid={uid} themeId={themeId} segments={VERTICAL_SEGMENTS} />
      </g>
    </svg>
  );
}

/**
 * 1-to-1 matched lush 4-edge holiday garlands (Top + Left + Right + Bottom)
 * with realistic 3D-shaded foliage, glossy ornaments, and blazing warm golden
 * 8-point star-glint sparkling lights across all 6 seasons — engineered for
 * buttery 60fps and zero tab crashes on iPhone Safari and desktop.
 */
export const SeasonalMenuFrame = memo(function SeasonalMenuFrame({
  themeId,
  isLight = false,
  contained = false,
}: SeasonalMenuFrameProps) {
  const rawUid = useId();
  const baseUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const meta = SEASONAL_THEMES[themeId];
  const palette = isLight ? meta.frameLight : meta.frameDark;

  // Exact unified thickness across ALL 4 edges for true 1-to-1 visual matching!
  const horizontalBandClass = contained
    ? 'h-[22px]'
    : 'h-[30px] sm:h-[38px] lg:h-[46px]';

  const verticalBandClass = contained
    ? 'w-[22px]'
    : 'w-[30px] sm:w-[38px] lg:w-[46px]';

  const lightModeClass = isLight ? 'seasonal-garland-light' : 'seasonal-garland-dark';

  return (
    <div
      aria-hidden="true"
      className={`seasonal-garland-root pointer-events-none select-none overflow-hidden transition-opacity duration-500 ${lightModeClass} ${
        contained ? 'absolute inset-0 z-20' : 'fixed inset-0 z-[35]'
      }`}
      style={{
        opacity: isLight ? 0.86 : 0.93,
        contain: 'strict',
      }}
    >
      {/* Subtle ambient holiday edge glow (omitted on New Year to keep menu edges crisp & free of white borders) */}
      {themeId !== 'new_year' && (
        <div
          className="absolute inset-0"
          style={{
            boxShadow: `inset 0 0 22px ${palette.glow}`,
          }}
        />
      )}

      {/* 1. Top Edge Garland */}
      <div className={`seasonal-garland-top absolute top-0 right-0 left-0 ${horizontalBandClass}`}>
        <UnifiedHorizontalGarland uid={`${baseUid}-t`} themeId={themeId} />
      </div>

      {/* 2. Left Edge Garland (1-to-1 identical thickness, density & sparkle to Top!) */}
      <div
        className={`seasonal-garland-side absolute left-0 ${
          contained ? 'top-[10px] bottom-[10px]' : 'top-[12px] bottom-[12px] sm:top-[16px] sm:bottom-[16px]'
        } ${verticalBandClass}`}
      >
        <UnifiedVerticalGarland uid={`${baseUid}-l`} themeId={themeId} />
      </div>

      {/* 3. Right Edge Garland (1-to-1 identical to Top, clearing bottom-right Qrinova AI dock) */}
      <div
        className={`seasonal-garland-side seasonal-garland-side-right absolute right-0 ${
          contained
            ? 'top-[10px] bottom-[10px]'
            : 'top-[12px] bottom-[96px] sm:top-[16px] sm:bottom-[104px]'
        } ${verticalBandClass}`}
      >
        <UnifiedVerticalGarland uid={`${baseUid}-r`} themeId={themeId} />
      </div>

      {/* 4. Bottom Edge Garland (1-to-1 identical to Top, clearing bottom-right Qrinova AI dock) */}
      <div
        className={`seasonal-garland-bottom absolute bottom-0 left-0 ${
          contained ? 'right-0' : 'right-[92px] sm:right-[104px]'
        } ${horizontalBandClass}`}
      >
        <UnifiedHorizontalGarland uid={`${baseUid}-b`} themeId={themeId} />
      </div>
    </div>
  );
});
