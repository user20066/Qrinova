import type { ActiveSeasonalThemeId } from '../types/saas';
import { detectCalendarSeasonalTheme } from './seasonalThemes';

export type RobotMood = 'idle' | 'thinking' | 'speaking';
export type RobotAction = 'hop' | 'spin360' | 'tilt';

export interface QrinovaRobotController {
  setMood: (mood: RobotMood) => void;
  setHovered: (hovered: boolean) => void;
  triggerGreet: () => void;
  triggerAction: (action: RobotAction) => void;
  dispose: () => void;
}

export interface MountRobotOptions {
  container: HTMLElement;
  size?: number;
  interactive?: boolean;
  initialMood?: RobotMood;
  seasonalTheme?: ActiveSeasonalThemeId | null;
  onWebGLUnavailable?: () => void;
}

let instanceSeq = 0;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Computes an exact (x, y) point along the rounded-rectangle golden outer frame
 * matching x=14..74, y=16..72, rx=18 (width=60, height=56) in the 88x88 viewBox.
 */
function sampleRoundedFrame(uRaw: number): { x: number; y: number } {
  const u = ((uRaw % 1) + 1) % 1;
  const x0 = 14;
  const y0 = 16;
  const w = 60;
  const h = 56;
  const r = 18;

  const topLen = w - 2 * r; // 24
  const rightLen = h - 2 * r; // 20
  const cornerLen = (Math.PI * r) / 2; // ~28.274
  const total = 2 * topLen + 2 * rightLen + 4 * cornerLen;

  let d = u * total;

  // 1. Top edge (left -> right)
  if (d <= topLen) {
    return { x: x0 + r + d, y: y0 };
  }
  d -= topLen;

  // 2. Top-right arc (-90deg -> 0deg)
  if (d <= cornerLen) {
    const a = -Math.PI / 2 + (d / cornerLen) * (Math.PI / 2);
    return { x: x0 + w - r + Math.cos(a) * r, y: y0 + r + Math.sin(a) * r };
  }
  d -= cornerLen;

  // 3. Right edge (top -> bottom)
  if (d <= rightLen) {
    return { x: x0 + w, y: y0 + r + d };
  }
  d -= rightLen;

  // 4. Bottom-right arc (0deg -> 90deg)
  if (d <= cornerLen) {
    const a = (d / cornerLen) * (Math.PI / 2);
    return { x: x0 + w - r + Math.cos(a) * r, y: y0 + h - r + Math.sin(a) * r };
  }
  d -= cornerLen;

  // 5. Bottom edge (right -> left)
  if (d <= topLen) {
    return { x: x0 + w - r - d, y: y0 + h };
  }
  d -= topLen;

  // 6. Bottom-left arc (90deg -> 180deg)
  if (d <= cornerLen) {
    const a = Math.PI / 2 + (d / cornerLen) * (Math.PI / 2);
    return { x: x0 + r + Math.cos(a) * r, y: y0 + h - r + Math.sin(a) * r };
  }
  d -= cornerLen;

  // 7. Left edge (bottom -> top)
  if (d <= rightLen) {
    return { x: x0, y: y0 + h - r - d };
  }
  d -= rightLen;

  // 8. Top-left arc (180deg -> 270deg)
  const a = Math.PI + (d / cornerLen) * (Math.PI / 2);
  return { x: x0 + r + Math.cos(a) * r, y: y0 + r + Math.sin(a) * r };
}

function buildSeasonalHatDefs(uid: string, theme: ActiveSeasonalThemeId | null): string {
  if (!theme) return '';
  if (theme === 'new_year') {
    return [
      `<linearGradient id="qrSantaRed-${uid}" x1="18%" y1="0%" x2="88%" y2="100%">`,
      '<stop offset="0%" stop-color="#E6394D"/>',
      '<stop offset="52%" stop-color="#B01529"/>',
      '<stop offset="100%" stop-color="#6A0816"/>',
      '</linearGradient>',
      `<linearGradient id="qrSantaFur-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">`,
      '<stop offset="0%" stop-color="#FFFDF8"/>',
      '<stop offset="65%" stop-color="#EFE6D6"/>',
      '<stop offset="100%" stop-color="#D4C5AE"/>',
      '</linearGradient>',
      `<radialGradient id="qrSantaPom-${uid}" cx="36%" cy="32%" r="68%">`,
      '<stop offset="0%" stop-color="#FFFFFF"/>',
      '<stop offset="65%" stop-color="#F5ECDC"/>',
      '<stop offset="100%" stop-color="#D8C7AE"/>',
      '</radialGradient>',
    ].join('');
  }
  if (theme === 'halloween') {
    return [
      `<linearGradient id="qrWitchHat-${uid}" x1="16%" y1="0%" x2="86%" y2="100%">`,
      '<stop offset="0%" stop-color="#6A3B9E"/>',
      '<stop offset="48%" stop-color="#351A54"/>',
      '<stop offset="100%" stop-color="#140922"/>',
      '</linearGradient>',
      `<linearGradient id="qrWitchBrim-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">`,
      '<stop offset="0%" stop-color="#532B7D"/>',
      '<stop offset="55%" stop-color="#281340"/>',
      '<stop offset="100%" stop-color="#12071F"/>',
      '</linearGradient>',
      `<linearGradient id="qrWitchBand-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">`,
      '<stop offset="0%" stop-color="#D96116"/>',
      '<stop offset="50%" stop-color="#FFA93D"/>',
      '<stop offset="100%" stop-color="#C85312"/>',
      '</linearGradient>',
    ].join('');
  }
  if (theme === 'novruz') {
    return [
      `<linearGradient id="qrNovruzLeaf-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">`,
      '<stop offset="0%" stop-color="#A8F0AA"/>',
      '<stop offset="55%" stop-color="#3DB36B"/>',
      '<stop offset="100%" stop-color="#1A663B"/>',
      '</linearGradient>',
      `<linearGradient id="qrNovruzRibbon-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">`,
      '<stop offset="0%" stop-color="#9A1724"/>',
      '<stop offset="50%" stop-color="#E23A46"/>',
      '<stop offset="100%" stop-color="#8C131F"/>',
      '</linearGradient>',
    ].join('');
  }
  if (theme === 'valentine') {
    return [
      `<linearGradient id="qrValHeart-${uid}" x1="20%" y1="0%" x2="85%" y2="100%">`,
      '<stop offset="0%" stop-color="#FFB3C6"/>',
      '<stop offset="48%" stop-color="#E93D6B"/>',
      '<stop offset="100%" stop-color="#96153C"/>',
      '</linearGradient>',
    ].join('');
  }
  if (theme === 'autumn') {
    return [
      `<linearGradient id="qrAutumnBeret-${uid}" x1="15%" y1="0%" x2="85%" y2="100%">`,
      '<stop offset="0%" stop-color="#A45526"/>',
      '<stop offset="58%" stop-color="#6B2F14"/>',
      '<stop offset="100%" stop-color="#3A1809"/>',
      '</linearGradient>',
      `<linearGradient id="qrAutumnLeaf-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">`,
      '<stop offset="0%" stop-color="#FFD06B"/>',
      '<stop offset="55%" stop-color="#E67A28"/>',
      '<stop offset="100%" stop-color="#A93814"/>',
      '</linearGradient>',
    ].join('');
  }
  if (theme === 'spring') {
    return [
      `<radialGradient id="qrSakuraPetal-${uid}" cx="35%" cy="30%" r="72%">`,
      '<stop offset="0%" stop-color="#FFF5F8"/>',
      '<stop offset="65%" stop-color="#F8B4CB"/>',
      '<stop offset="100%" stop-color="#DF7EA1"/>',
      '</radialGradient>',
    ].join('');
  }
  return '';
}

function buildSeasonalHatMarkup(uid: string, theme: ActiveSeasonalThemeId | null): string {
  if (!theme) return '';

  if (theme === 'new_year') {
    return [
      '<g data-role="holiday-hat">',
      // Soft contact shadow resting cleanly over the top gold rim
      '<ellipse cx="44" cy="18.2" rx="22" ry="3.2" fill="#000000" opacity="0.42"/>',
      // Plush velvet Santa hat main cone (slightly jaunty tilt to the right)
      `<path d="M22.5 16.5C24.5 2.5 34.5 -8.5 47.5 -9.2C54.5 -9.5 60.2 -6.2 63.6 -1.5C57.5 -2.2 52.8 1.4 51.8 7.5C57.8 9.2 62.2 12.6 64.5 16.5Z" fill="url(#qrSantaRed-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.15" stroke-linejoin="round"/>`,
      // Soft specular velvet sheen along left curve
      '<path d="M27.8 12.5C30.2 3.2 37.2 -4.2 46.2 -5.8" stroke="#FF9AA8" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>',
      // Animated drooping tip & bouncy snow-white pom-pom
      '<g data-role="hat-tip" data-pivot-x="56" data-pivot-y="-4">',
      `<path d="M51.5 -8.4C59.8 -7.8 66.8 -2.2 69.2 5.4L61.2 7.2C59.8 2.2 56.2 -1.2 50.8 -1.8Z" fill="url(#qrSantaRed-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.05" stroke-linejoin="round"/>`,
      `<circle cx="69.5" cy="6.4" r="5.6" fill="url(#qrSantaPom-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.0"/>`,
      '<circle cx="67.8" cy="4.7" r="1.65" fill="#FFFFFF" opacity="0.9"/>',
      '</g>',
      // Thin champagne-gold festive piping above cuff
      `<path d="M22.2 15.6C35 12.4 53 12.4 65.4 15.6" stroke="url(#qrLedGold-${uid})" stroke-width="1.4" stroke-linecap="round"/>`,
      // Plush scalloped ivory fur cuff hugging the robot's brow
      `<path d="M19.8 17.5C19.2 14.5 22.4 12.2 26.2 13.0C28.8 11.4 33.4 11.4 36.2 12.6C39.8 11.2 47.8 11.2 51.6 12.6C54.6 11.4 59.2 11.5 61.8 13.1C65.6 12.4 68.4 14.7 67.6 17.7C66.8 20.3 62.6 20.8 58.6 19.7C51.2 18.4 36.8 18.4 29.2 19.7C25.2 20.8 20.6 20.2 19.8 17.5Z" fill="url(#qrSantaFur-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.05" stroke-linejoin="round"/>`,
      // Tiny golden snowflake sparkle pin on left cuff
      '<path d="M28.2 14.3L28.8 15.7L30.2 16.3L28.8 16.9L28.2 18.3L27.6 16.9L26.2 16.3L27.6 15.7Z" fill="#F5C451" opacity="0.92"/>',
      '</g>',
    ].join('');
  }

  if (theme === 'halloween') {
    return [
      '<g data-role="holiday-hat">',
      // Soft contact shadow resting cleanly over the top gold rim
      '<ellipse cx="44" cy="18.6" rx="26" ry="3.5" fill="#000000" opacity="0.48"/>',
      // Sweeping expressive velvet-plum witch brim hugging the brow with luminous gold trim
      `<path d="M9.5 18.2C20.5 11.4 67.5 11.4 78.5 18.2C70.2 22.8 57.2 20.6 44 20.4C30.8 20.6 17.8 22.8 9.5 18.2Z" fill="url(#qrWitchBrim-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.35" stroke-linejoin="round"/>`,
      // Tall curved pointed witch crown
      `<path d="M23.5 16.4L34.2 -9.4C37.8 -15.6 46.8 -16.8 54.4 -12.2L59.2 16.4C49.2 14.0 33.8 14.0 23.5 16.4Z" fill="url(#qrWitchHat-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.2" stroke-linejoin="round"/>`,
      // Specular violet-lavender satin highlight along left curve
      '<path d="M28.2 12.2L36.2 -6.2C38.4 -10.4 42.8 -12.4 47.4 -11.6" stroke="#C59BFF" stroke-width="1.5" stroke-linecap="round" opacity="0.48"/>',
      // Animated jaunty crooked tip & dangling glowing pumpkin-gold star charm
      '<g data-role="hat-tip" data-pivot-x="46" data-pivot-y="-11">',
      `<path d="M44.5 -13.4C54.2 -15.8 63.5 -12.2 69.2 -5.8C63.6 -6.6 57.2 -5.2 52.6 -1.4Z" fill="url(#qrWitchHat-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.15" stroke-linejoin="round"/>`,
      '<line x1="68.0" y1="-5.6" x2="69.2" y2="2.6" stroke="#FFD066" stroke-width="1.0" opacity="0.92"/>',
      '<circle cx="69.2" cy="5.6" r="5.2" fill="#FFA93D" opacity="0.26"/>',
      '<path d="M69.2 1.0L70.6 4.2L73.8 5.5L70.6 6.8L69.2 10.0L67.8 6.8L64.6 5.5L67.8 4.2Z" fill="#FFD166" stroke="#FFF8DC" stroke-width="0.6"/>',
      '</g>',
      // Vibrant glowing pumpkin-orange satin sash band & gleaming gold buckle
      `<path d="M25.4 13.0C36.2 10.6 51.8 10.6 62.0 13.0L60.6 16.9C51.0 14.6 37.0 14.6 26.8 16.9Z" fill="url(#qrWitchBand-${uid})" stroke="#7A2B08" stroke-width="0.5"/>`,
      `<rect x="39.4" y="10.4" width="9.2" height="6.8" rx="1.8" fill="#1C0E2B" stroke="url(#qrLedGold-${uid})" stroke-width="1.65"/>`,
      '<rect x="42.2" y="12.6" width="3.6" height="2.4" rx="0.6" fill="#FFA93D" opacity="0.9"/>',
      '</g>',
    ].join('');
  }

  if (theme === 'novruz') {
    return [
      '<g data-role="holiday-hat">',
      '<ellipse cx="44" cy="17.8" rx="19" ry="2.8" fill="#000000" opacity="0.38"/>',
      // Animated lush emerald səməni wheat sprouts swaying gently
      '<g data-role="hat-tip" data-pivot-x="44" data-pivot-y="14">',
      `<path d="M35 14.5C30 6.5 27.5 -2.5 30.8 -8.2C33.5 -2.2 35.8 4.8 39 14.2Z" fill="url(#qrNovruzLeaf-${uid})" stroke="#A8F0AA" stroke-width="0.6"/>`,
      `<path d="M40.2 14.2C38.2 4.5 39.2 -5.5 43.2 -11.4C45.2 -4.8 45.4 4.2 44.5 14.2Z" fill="url(#qrNovruzLeaf-${uid})" stroke="#C6F7C2" stroke-width="0.65"/>`,
      `<path d="M45.8 14.2C47.8 4.5 51.2 -4.5 55.8 -9.4C55.4 -2.2 52.8 5.2 49.6 14.2Z" fill="url(#qrNovruzLeaf-${uid})" stroke="#A8F0AA" stroke-width="0.6"/>`,
      `<path d="M31.8 15.2C26.5 9.5 22.8 3.2 22.2 -1.6C26.8 1.8 31.2 7.5 35.4 14.8Z" fill="url(#qrNovruzLeaf-${uid})" opacity="0.92"/>`,
      `<path d="M51.5 14.8C56.5 8.5 61.5 2.8 64.2 -1.2C61.8 4.2 57.5 10.2 54.4 15.2Z" fill="url(#qrNovruzLeaf-${uid})" opacity="0.92"/>`,
      '</g>',
      // Crimson Novruz silk ribbon tying the səməni crown
      `<path d="M27.5 16.2C35.5 13.6 52.5 13.6 60.5 16.2C59.4 19.2 51.8 18.6 44 18.6C36.2 18.6 28.6 19.2 27.5 16.2Z" fill="url(#qrNovruzRibbon-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="0.95"/>`,
      // Central golden Azerbaijani Buta jewel
      `<path d="M44 10.5C47.5 10.8 49.2 13.8 47.4 16.8C46.0 19.0 42.0 19.0 40.6 16.8C39.2 14.6 40.5 12.2 43.2 12.2C42.2 11.4 42.8 10.4 44 10.5Z" fill="url(#qrLedGold-${uid})" stroke="#FFF6D6" stroke-width="0.7"/>`,
      '</g>',
    ].join('');
  }

  if (theme === 'valentine') {
    return [
      '<g data-role="holiday-hat">',
      // Delicate rose-gold tiara band curving along top rim
      `<path d="M24.5 17.5C32.5 12.2 55.5 12.2 63.5 17.5" stroke="url(#qrLedGold-${uid})" stroke-width="2.1" stroke-linecap="round"/>`,
      // Animated floating crystal heart crown
      '<g data-role="hat-tip" data-pivot-x="44" data-pivot-y="13">',
      `<path d="M44 13.6C44 13.6 35.6 8.2 35.6 3.6C35.6 0.6 38.0 -1.4 40.6 -1.4C42.3 -1.4 43.5 -0.4 44 0.9C44.5 -0.4 45.7 -1.4 47.4 -1.4C50.0 -1.4 52.4 0.6 52.4 3.6C52.4 8.2 44 13.6 44 13.6Z" fill="url(#qrValHeart-${uid})" stroke="#FFE0EA" stroke-width="0.9"/>`,
      '<circle cx="39.5" cy="2.1" r="1.2" fill="#FFFFFF" opacity="0.85"/>',
      // Twin mini rose-gold side hearts
      `<path d="M29.5 14.0C29.5 14.0 25.4 11.2 25.4 8.8C25.4 7.3 26.6 6.4 27.9 6.4C28.7 6.4 29.3 6.9 29.5 7.5C29.7 6.9 30.3 6.4 31.1 6.4C32.4 6.4 33.6 7.3 33.6 8.8C33.6 11.2 29.5 14.0 29.5 14.0Z" fill="url(#qrValHeart-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="0.65"/>`,
      `<path d="M58.5 14.0C58.5 14.0 54.4 11.2 54.4 8.8C54.4 7.3 55.6 6.4 56.9 6.4C57.7 6.4 58.3 6.9 58.5 7.5C58.7 6.9 59.3 6.4 60.1 6.4C61.4 6.4 62.6 7.3 62.6 8.8C62.6 11.2 58.5 14.0 58.5 14.0Z" fill="url(#qrValHeart-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="0.65"/>`,
      '</g>',
      '</g>',
    ].join('');
  }

  if (theme === 'autumn') {
    return [
      '<g data-role="holiday-hat">',
      '<ellipse cx="44" cy="18.2" rx="22" ry="3.0" fill="#000000" opacity="0.4"/>',
      // Warm cozy russet-amber beret resting on head
      `<path d="M21 16.5C21.5 7.2 31.5 2.5 45.2 2.8C57.8 3.1 66.8 8.2 66.8 16.5C58.5 19.2 29.5 19.2 21 16.5Z" fill="url(#qrAutumnBeret-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="1.2" stroke-linejoin="round"/>`,
      `<path d="M44 2.8L45.4 -1.6" stroke="url(#qrLedGold-${uid})" stroke-width="1.8" stroke-linecap="round"/>`,
      // Animated sculptural golden maple leaf & tiny acorn accent
      '<g data-role="hat-tip" data-pivot-x="57" data-pivot-y="12">',
      `<path d="M55 12.2L57.5 5.2L60.2 8.2L65.4 6.6L62.8 11.2L66.8 13.6L61.2 14.8L60.2 18.2L57.4 15.2L53.8 15.6Z" fill="url(#qrAutumnLeaf-${uid})" stroke="#FFE6A8" stroke-width="0.7" stroke-linejoin="round"/>`,
      '</g>',
      '</g>',
    ].join('');
  }

  if (theme === 'spring') {
    return [
      '<g data-role="holiday-hat">',
      // Fine champagne-gold spring botanical headband + mint leaves
      `<path d="M23.5 17.2C32 11.6 56 11.6 64.5 17.2" stroke="url(#qrLedGold-${uid})" stroke-width="1.6" stroke-linecap="round"/>`,
      '<path d="M26 14.6C23 11.2 23.2 8.2 26.8 8.4C28.8 10.6 28.4 13.2 26 14.6Z" fill="#5CC98C" stroke="#BDF2D2" stroke-width="0.5"/>',
      '<path d="M62 14.6C65 11.2 64.8 8.2 61.2 8.4C59.2 10.6 59.6 13.2 62 14.6Z" fill="#5CC98C" stroke="#BDF2D2" stroke-width="0.5"/>',
      // Animated twin luminous sakura blossoms
      '<g data-role="hat-tip" data-pivot-x="44" data-pivot-y="11">',
      // Left primary blossom at (35, 9.5)
      `<g transform="translate(35 9.5)">`,
      `<circle cx="0" cy="-4.2" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="4.0" cy="-1.3" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="2.5" cy="3.4" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="-2.5" cy="3.4" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="-4.0" cy="-1.3" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      '<circle cx="0" cy="0" r="2.0" fill="#F5C451"/>',
      '</g>',
      // Right companion blossom at (53.5, 10.5)
      `<g transform="translate(53.5 10.5) scale(0.84)">`,
      `<circle cx="0" cy="-4.2" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="4.0" cy="-1.3" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="2.5" cy="3.4" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="-2.5" cy="3.4" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      `<circle cx="-4.0" cy="-1.3" r="3.1" fill="url(#qrSakuraPetal-${uid})"/>`,
      '<circle cx="0" cy="0" r="2.0" fill="#F5C451"/>',
      '</g>',
      '</g>',
      '</g>',
    ].join('');
  }

  return '';
}

function buildRobotSvgMarkup(
  uid: string,
  sizePx: number,
  seasonalTheme: ActiveSeasonalThemeId | null,
): string {
  const s = Math.max(24, Math.round(sizePx));
  const initP1 = sampleRoundedFrame(0.14);
  const initP2 = sampleRoundedFrame(0.64);
  const sparkColorA =
    seasonalTheme === 'new_year'
      ? '#FFFDF5'
      : seasonalTheme === 'halloween'
        ? '#FFC971'
        : seasonalTheme === 'novruz'
          ? '#D6FFD8'
          : seasonalTheme === 'valentine'
            ? '#FFD1E0'
            : '#FFF8DC';
  const sparkColorB =
    seasonalTheme === 'new_year'
      ? '#DCEEFF'
      : seasonalTheme === 'halloween'
        ? '#D9A7FF'
        : '#FFE59D';

  return [
    `<svg width="${s}" height="${s}" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:100%;overflow:visible;pointer-events:none;" aria-hidden="true">`,
    '<defs>',
    `<radialGradient id="qrHeadBg-${uid}" cx="35%" cy="22%" r="76%">`,
    '<stop offset="0%" stop-color="#2E2A23"/>',
    '<stop offset="55%" stop-color="#111013"/>',
    '<stop offset="100%" stop-color="#060608"/>',
    '</radialGradient>',
    `<linearGradient id="qrLedGold-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">`,
    '<stop offset="0%" stop-color="#FFF5CC"/>',
    '<stop offset="46%" stop-color="#F5C451"/>',
    '<stop offset="100%" stop-color="#C89432"/>',
    '</linearGradient>',
    `<linearGradient id="qrEyeGold-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">`,
    '<stop offset="0%" stop-color="#FFF8DF"/>',
    '<stop offset="45%" stop-color="#FFE6A2"/>',
    '<stop offset="100%" stop-color="#F6C85A"/>',
    '</linearGradient>',
    `<radialGradient id="qrLedAura-${uid}" cx="50%" cy="50%" r="50%">`,
    '<stop offset="0%" stop-color="#F7CA5E" stop-opacity="0.64"/>',
    '<stop offset="65%" stop-color="#D6A240" stop-opacity="0.22"/>',
    '<stop offset="100%" stop-color="#D6A240" stop-opacity="0"/>',
    '</radialGradient>',
    `<radialGradient id="qrBeadGlow-${uid}" cx="50%" cy="50%" r="50%">`,
    '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/>',
    '<stop offset="45%" stop-color="#FFE79E" stop-opacity="0.9"/>',
    '<stop offset="100%" stop-color="#F5C451" stop-opacity="0"/>',
    '</radialGradient>',
    buildSeasonalHatDefs(uid, seasonalTheme),
    '</defs>',

    // Soft golden ambient halo
    `<circle data-role="aura" cx="44" cy="44" r="42" fill="url(#qrLedAura-${uid})" opacity="0.88"/>`,

    // Floating 4-point energy sparkles (flare outward on hop, spin, tilt & hover)
    '<g data-role="sparks">',
    `<path data-role="spark-0" d="M74 12L75.2 15.2L78.4 16.4L75.2 17.6L74 20.8L72.8 17.6L69.6 16.4L72.8 15.2Z" fill="${sparkColorA}" opacity="0.86"/>`,
    `<path data-role="spark-1" d="M13 66L13.9 68.5L16.4 69.4L13.9 70.3L13 72.8L12.1 70.3L9.6 69.4L12.1 68.5Z" fill="${sparkColorB}" opacity="0.76"/>`,
    `<path data-role="spark-2" d="M14 14L14.8 16.2L17 17L14.8 17.8L14 20L13.2 17.8L11 17L13.2 16.2Z" fill="${sparkColorA}" opacity="0.55"/>`,
    `<path data-role="spark-3" d="M75 66L75.8 68.2L78 69L75.8 69.8L75 72L74.2 69.8L72 69L74.2 68.2Z" fill="${sparkColorB}" opacity="0.55"/>`,
    '</g>',

    // Left & right side ear-pods
    '<g data-role="ears">',
    `<rect x="9" y="34" width="6" height="20" rx="3" fill="#171619" stroke="url(#qrLedGold-${uid})" stroke-width="1.45"/>`,
    `<rect x="73" y="34" width="6" height="20" rx="3" fill="#171619" stroke="url(#qrLedGold-${uid})" stroke-width="1.45"/>`,
    '</g>',

    // Obsidian glossy rounded-square head shell & outer gold contour
    `<rect x="14" y="16" width="60" height="56" rx="18" fill="url(#qrHeadBg-${uid})" stroke="url(#qrLedGold-${uid})" stroke-width="2.6"/>`,

    // Recessed pitch-black rounded-square visor & inner gold contour
    `<rect x="21" y="25" width="46" height="38" rx="12" fill="#050507" stroke="url(#qrLedGold-${uid})" stroke-width="1.85"/>`,

    // Expressive animated face group (gaze tracking, blinking, happy ^ ^ arcs, blush, smile)
    '<g data-role="face">',

    // Open warm-gold oval eyes with white catchlight (matches exact screenshot silhouette)
    '<g data-role="eyes-open">',
    '<g data-role="eye-left">',
    `<rect x="29" y="32" width="10" height="14" rx="5" fill="url(#qrEyeGold-${uid})"/>`,
    '<circle data-role="catchlight-l" cx="35.8" cy="35.5" r="2.05" fill="#FFFFFF"/>',
    '<circle cx="32.4" cy="42.4" r="0.95" fill="#FFFDF5" opacity="0.78"/>',
    '</g>',
    '<g data-role="eye-right">',
    `<rect x="49" y="32" width="10" height="14" rx="5" fill="url(#qrEyeGold-${uid})"/>`,
    '<circle data-role="catchlight-r" cx="55.8" cy="35.5" r="2.05" fill="#FFFFFF"/>',
    '<circle cx="52.4" cy="42.4" r="0.95" fill="#FFFDF5" opacity="0.78"/>',
    '</g>',
    '</g>',

    // Joyful anime ^ ^ happy arc eyes (shown during hover, greet, hop, spin360, tilt & speaking)
    '<g data-role="eyes-happy" opacity="0">',
    '<path d="M29.4 41.2C31.3 36.2 36.7 36.2 38.6 41.2" stroke="#FFEBA8" stroke-width="2.7" stroke-linecap="round"/>',
    '<path d="M49.4 41.2C51.3 36.2 56.7 36.2 58.6 41.2" stroke="#FFEBA8" stroke-width="2.7" stroke-linecap="round"/>',
    '</g>',

    // Rosy-peach cheek blush puffs
    '<g data-role="blush" opacity="0.65">',
    '<ellipse cx="28" cy="49.5" rx="3.9" ry="1.95" fill="#FFA888"/>',
    '<ellipse cx="60" cy="49.5" rx="3.9" ry="1.95" fill="#FFA888"/>',
    '</g>',

    // Warm golden smile arc
    '<g data-role="smile">',
    '<path d="M38.2 50.2C40.5 53.7 47.5 53.7 49.8 50.2" stroke="#F7D06B" stroke-width="2.2" stroke-linecap="round"/>',
    '</g>',

    '</g>',

    // Two luminous golden-white light beads orbiting the outer golden contour
    `<g data-role="bead-1" transform="translate(${initP1.x.toFixed(2)} ${initP1.y.toFixed(2)})">`,
    `<circle cx="0" cy="0" r="5.6" fill="url(#qrBeadGlow-${uid})" opacity="0.9"/>`,
    '<circle cx="0" cy="0" r="2.25" fill="#FFFDF4"/>',
    '</g>',
    `<g data-role="bead-2" transform="translate(${initP2.x.toFixed(2)} ${initP2.y.toFixed(2)})">`,
    `<circle cx="0" cy="0" r="4.6" fill="url(#qrBeadGlow-${uid})" opacity="0.8"/>`,
    '<circle cx="0" cy="0" r="1.8" fill="#FFF4D0"/>',
    '</g>',

    // Seasonal holiday headwear resting on the top rim of the head (animated with inertia!)
    buildSeasonalHatMarkup(uid, seasonalTheme),

    '</svg>',
  ].join('');
}

export function createFallbackRobotSvg(
  sizePx = 72,
  seasonalTheme?: ActiveSeasonalThemeId | null,
): string {
  instanceSeq += 1;
  const resolvedTheme =
    seasonalTheme === undefined ? detectCalendarSeasonalTheme() : seasonalTheme;
  return buildRobotSvgMarkup(`s${instanceSeq}`, sizePx, resolvedTheme);
}

/**
 * Mounts the exact sleek obsidian-and-gold Qrinova AI vector mascot with
 * always-alive 60fps GPU-composited blinking, eye gaze, joyful ^ ^ happy arcs,
 * orbiting golden LED beads, star sparkles, festive holiday headwear with reactive
 * inertia physics, energetic hops, 360° perspective spins, and expressive head-tilts.
 */
export function mountQrinovaRobot3D(options: MountRobotOptions): QrinovaRobotController {
  const {
    container,
    size = 78,
    interactive = true,
    initialMood = 'idle',
    seasonalTheme,
  } = options;

  const activeSeason: ActiveSeasonalThemeId | null =
    seasonalTheme === undefined ? detectCalendarSeasonalTheme() : seasonalTheme;

  instanceSeq += 1;
  const uid = `m${instanceSeq}`;

  // Perspective host + GPU-composited motion stage so 360° rotateY, hops & tilts feel genuinely dimensional
  const stageHost = document.createElement('div');
  stageHost.style.width = '100%';
  stageHost.style.height = '100%';
  stageHost.style.perspective = '420px';
  stageHost.style.display = 'flex';
  stageHost.style.alignItems = 'center';
  stageHost.style.justifyContent = 'center';
  stageHost.style.overflow = 'visible';
  stageHost.style.pointerEvents = 'none';

  const rigEl = document.createElement('div');
  rigEl.style.width = '100%';
  rigEl.style.height = '100%';
  rigEl.style.transformOrigin = '50% 56%';
  rigEl.style.transformStyle = 'preserve-3d';
  rigEl.style.willChange = 'transform';
  rigEl.style.overflow = 'visible';
  rigEl.style.pointerEvents = 'none';
  rigEl.innerHTML = buildRobotSvgMarkup(uid, size, activeSeason);

  stageHost.appendChild(rigEl);
  container.innerHTML = '';
  container.appendChild(stageHost);

  const svg = rigEl.querySelector('svg');
  const auraEl = svg?.querySelector<SVGCircleElement>('[data-role="aura"]') ?? null;
  const earsEl = svg?.querySelector<SVGGElement>('[data-role="ears"]') ?? null;
  const faceEl = svg?.querySelector<SVGGElement>('[data-role="face"]') ?? null;
  const eyesOpenEl = svg?.querySelector<SVGGElement>('[data-role="eyes-open"]') ?? null;
  const eyeLeftEl = svg?.querySelector<SVGGElement>('[data-role="eye-left"]') ?? null;
  const eyeRightEl = svg?.querySelector<SVGGElement>('[data-role="eye-right"]') ?? null;
  const eyesHappyEl = svg?.querySelector<SVGGElement>('[data-role="eyes-happy"]') ?? null;
  const blushEl = svg?.querySelector<SVGGElement>('[data-role="blush"]') ?? null;
  const smileEl = svg?.querySelector<SVGGElement>('[data-role="smile"]') ?? null;
  const bead1El = svg?.querySelector<SVGGElement>('[data-role="bead-1"]') ?? null;
  const bead2El = svg?.querySelector<SVGGElement>('[data-role="bead-2"]') ?? null;
  const holidayHatEl = svg?.querySelector<SVGGElement>('[data-role="holiday-hat"]') ?? null;
  const hatTipEl = svg?.querySelector<SVGGElement>('[data-role="hat-tip"]') ?? null;
  const hatTipPivotX = hatTipEl ? Number(hatTipEl.dataset.pivotX || '44') : 44;
  const hatTipPivotY = hatTipEl ? Number(hatTipEl.dataset.pivotY || '10') : 10;
  const sparkEls: Array<SVGPathElement | null> = [
    svg?.querySelector<SVGPathElement>('[data-role="spark-0"]') ?? null,
    svg?.querySelector<SVGPathElement>('[data-role="spark-1"]') ?? null,
    svg?.querySelector<SVGPathElement>('[data-role="spark-2"]') ?? null,
    svg?.querySelector<SVGPathElement>('[data-role="spark-3"]') ?? null,
  ];
  const sparkAnchors = [
    { x: 74, y: 16.4, dx: 5.0, dy: -4.8, phase: 0.0 },
    { x: 13, y: 69.4, dx: -4.8, dy: 4.2, phase: 1.7 },
    { x: 14, y: 17.0, dx: -4.5, dy: -4.0, phase: 3.1 },
    { x: 75, y: 69.0, dx: 4.8, dy: 4.0, phase: 4.5 },
  ];

  // Runtime animation state
  let mood: RobotMood = initialMood;
  let isHovered = false;
  let greetBurst = 0;
  let smoothHatLift = 0;
  let smoothTipRot = 0;

  let hopDuration = 0;
  let hopAge = 0;
  let spinDuration = 0;
  let spinAge = 0;
  let tiltDuration = 0;
  let tiltAge = 0;

  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let orbitPhase = 0.14;

  let nextBlinkAt = 1.2 + Math.random() * 1.1;
  let blinkProgress = -1;

  let gazeX = 0;
  let gazeY = 0;
  let targetLookX = 0;
  let targetLookY = 0;
  let hasPointer = false;
  let lastPointerMoveAt = 0;

  let smoothScale = 1;
  let smoothHappyBlend = 0;
  let smoothBlush = 0.65;
  let smoothAura = 0.88;

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;

  const handlePointerMove = (e: PointerEvent) => {
    if (!interactive || isCoarsePointer || disposed) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / Math.max(window.innerWidth * 0.42, 200);
    const dy = (e.clientY - cy) / Math.max(window.innerHeight * 0.42, 200);
    targetLookX = clamp(dx, -1, 1);
    targetLookY = clamp(dy, -1, 1);
    hasPointer = true;
    lastPointerMoveAt = performance.now();
  };

  if (interactive && !isCoarsePointer) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
  }

  const ensureRunning = () => {
    if (!disposed && !document.hidden && frameId === 0) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(tick);
    }
  };

  document.addEventListener('visibilitychange', ensureRunning);
  window.addEventListener('pageshow', ensureRunning);
  window.addEventListener('focus', ensureRunning);

  function triggerActionInternal(action: RobotAction) {
    if (action === 'hop') {
      hopDuration = 0.92;
      hopAge = 0;
    } else if (action === 'spin360') {
      spinDuration = 1.04;
      spinAge = 0;
    } else if (action === 'tilt') {
      tiltDuration = 1.24;
      tiltAge = 0;
    }
    ensureRunning();
  }

  function tick(now: number) {
    frameId = 0;
    if (disposed) return;

    if (document.hidden) {
      return;
    }

    const elapsedMs = now - lastTime;
    const isIdleMobile =
      isCoarsePointer &&
      hopDuration <= 0 &&
      spinDuration <= 0 &&
      tiltDuration <= 0 &&
      greetBurst <= 0 &&
      mood === 'idle';
    if (isIdleMobile && elapsedMs < 32) {
      frameId = requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(Math.max(elapsedMs / 1000, 0.001), 0.08);
    lastTime = now;
    elapsed += dt;

    // 1. Energetic Squash-and-Stretch Hop
    let hopActive = false;
    let hopY = 0;
    let hopScaleX = 1;
    let hopScaleY = 1;
    let hopEnergy = 0;
    if (hopDuration > 0) {
      hopAge += dt;
      if (hopAge >= hopDuration) {
        hopDuration = 0;
        hopAge = 0;
      } else {
        hopActive = true;
        const p = hopAge / hopDuration;
        if (p < 0.18) {
          const s = Math.sin((p / 0.18) * Math.PI * 0.5);
          hopY = 5.0 * s;
          hopScaleX = 1 + 0.15 * s;
          hopScaleY = 1 - 0.16 * s;
        } else if (p < 0.78) {
          const arc = Math.sin(((p - 0.18) / 0.6) * Math.PI);
          hopY = -17.5 * arc + 1.2 * (1 - arc);
          hopScaleX = 1 - 0.1 * arc;
          hopScaleY = 1 + 0.14 * arc;
          hopEnergy = arc;
        } else {
          const settle = Math.sin(((p - 0.78) / 0.22) * Math.PI);
          hopY = 3.5 * settle;
          hopScaleX = 1 + 0.09 * settle;
          hopScaleY = 1 - 0.1 * settle;
        }
      }
    }

    // 2. Full 360° Celebratory Twirl Spin (smooth 3D perspective rotateY)
    let spinActive = false;
    let spinDegY = 0;
    let spinLiftY = 0;
    let spinEnergy = 0;
    if (spinDuration > 0) {
      spinAge += dt;
      if (spinAge >= spinDuration) {
        spinDuration = 0;
        spinAge = 0;
      } else {
        spinActive = true;
        const p = spinAge / spinDuration;
        spinDegY = easeInOutCubic(p) * 360;
        spinEnergy = Math.sin(p * Math.PI);
        spinLiftY = -12.0 * spinEnergy;
      }
    }

    // 3. Expressive Cute Head-Tilt & Ear Wiggle
    let tiltActive = false;
    let tiltDegZ = 0;
    let tiltBounceY = 0;
    let tiltEnergy = 0;
    if (tiltDuration > 0) {
      tiltAge += dt;
      if (tiltAge >= tiltDuration) {
        tiltDuration = 0;
        tiltAge = 0;
      } else {
        tiltActive = true;
        const p = tiltAge / tiltDuration;
        const env = Math.sin(p * Math.PI);
        const wag = Math.sin(p * Math.PI * 3.0);
        tiltDegZ = wag * 14.5 * env;
        tiltBounceY = -Math.abs(wag) * 5.2 * env;
        tiltEnergy = env;
      }
    }

    if (greetBurst > 0) {
      greetBurst = Math.max(0, greetBurst - dt);
    }

    // Continuous lively levitation & playful head sway (always clearly visible!)
    const bobAmp = mood === 'speaking' ? 5.2 : isHovered ? 3.0 : 4.6;
    const bobFreq = mood === 'thinking' ? 3.5 : 2.55;
    const idleFloatY = Math.sin(elapsed * bobFreq) * bobAmp + (isHovered ? -2.4 : 0);
    const idleFloatX = isHovered ? 0 : Math.sin(elapsed * 1.4) * 2.2;
    const idleRotZ =
      mood === 'thinking'
        ? Math.sin(elapsed * 2.2) * 7.2
        : mood === 'speaking'
          ? Math.sin(elapsed * 3.4) * 5.0
          : isHovered
            ? 0
            : Math.sin(elapsed * 1.5 + 0.4) * 4.4;

    const greetRotZ = greetBurst > 0 ? Math.sin(greetBurst * 20) * 8.5 * greetBurst : 0;

    // Gaze parallax (looks toward cursor on desktop, or playfully glances side-to-side when idle)
    const pointerStale = !hasPointer || now - lastPointerMoveAt > 4000;
    let desiredGazeX = pointerStale ? Math.sin(elapsed * 1.15) * 2.5 : targetLookX * 2.8;
    let desiredGazeY = pointerStale ? Math.cos(elapsed * 0.85) * 1.3 : targetLookY * 1.7;
    if (mood === 'thinking') {
      desiredGazeX = Math.sin(elapsed * 2.8) * 2.8;
      desiredGazeY = -1.1 + Math.cos(elapsed * 2.1) * 0.7;
    } else if (tiltActive) {
      desiredGazeX += Math.sin(tiltAge * 7.5) * 1.3;
      desiredGazeY -= 0.75 * tiltEnergy;
    }
    gazeX = damp(gazeX, desiredGazeX, 8.5, dt);
    gazeY = damp(gazeY, desiredGazeY, 8.5, dt);

    // Subtle 3D tilt-towards-pointer / continuous dimensional sway
    const lookRotY = pointerStale ? Math.sin(elapsed * 1.1) * 8.5 : targetLookX * 11.5;
    const lookRotX = pointerStale ? Math.sin(elapsed * 0.85) * 4.2 : -targetLookY * 8.0;

    const targetScale = isHovered ? 1.07 : mood === 'speaking' ? 1.05 : 1.0 + spinEnergy * 0.07;
    smoothScale = damp(smoothScale, targetScale, 9.0, dt);
    const breathWave = Math.cos(elapsed * bobFreq) * (mood === 'speaking' ? 0.032 : 0.024);

    const totalX = idleFloatX;
    const totalY = idleFloatY + hopY + spinLiftY + tiltBounceY;
    const totalRotZ = idleRotZ + tiltDegZ + greetRotZ;
    const totalRotY = spinActive ? spinDegY : lookRotY;
    const totalRotX = spinActive ? 0 : lookRotX;
    const finalScaleX = smoothScale * (1 - breathWave) * hopScaleX;
    const finalScaleY = smoothScale * (1 + breathWave) * hopScaleY;

    rigEl.style.transform = `translate3d(${totalX.toFixed(2)}px, ${totalY.toFixed(2)}px, 0) rotateX(${totalRotX.toFixed(2)}deg) rotateY(${totalRotY.toFixed(2)}deg) rotateZ(${totalRotZ.toFixed(2)}deg) scale(${finalScaleX.toFixed(3)}, ${finalScaleY.toFixed(3)})`;

    // Expressive Face & Eye Rig
    if (faceEl) {
      faceEl.setAttribute('transform', `translate(${gazeX.toFixed(2)} ${gazeY.toFixed(2)})`);
    }
    if (earsEl) {
      const earShiftY = (hopEnergy * 1.9 - Math.abs(tiltDegZ) * 0.09).toFixed(2);
      earsEl.setAttribute('transform', `translate(0 ${earShiftY})`);
    }

    // Reactive holiday headwear & spring-lag pom-pom / tip physics
    if (holidayHatEl) {
      const targetHatLift = -hopEnergy * 2.4 + (hopActive && hopY > 0 ? hopY * 0.16 : 0) - spinEnergy * 1.1;
      smoothHatLift = damp(smoothHatLift, targetHatLift, 11.5, dt);
      const hatTilt = -totalRotZ * 0.14 + Math.sin(elapsed * 2.5) * 1.1;
      holidayHatEl.setAttribute(
        'transform',
        `translate(44 ${(16 + smoothHatLift).toFixed(2)}) rotate(${hatTilt.toFixed(2)}) translate(-44 -16)`,
      );
    }
    if (hatTipEl) {
      const breeze = Math.sin(elapsed * 3.1 + 0.6) * 4.8 + Math.cos(elapsed * 1.7) * 1.8;
      const reaction =
        -totalRotZ * 0.56 -
        hopEnergy * 16.5 +
        (hopActive && hopY > 0 ? hopY * 1.9 : 0) +
        (greetBurst > 0 ? Math.sin(greetBurst * 18) * 13.5 * greetBurst : 0) +
        (isHovered ? Math.sin(elapsed * 7.5) * 4.2 : 0);
      smoothTipRot = damp(smoothTipRot, clamp(breeze + reaction, -24, 24), 9.2, dt);
      const tipScale =
        activeSeason === 'valentine'
          ? 1 + Math.sin(elapsed * 4.2) * 0.055 + (isHovered ? 0.05 : 0)
          : 1 + hopEnergy * 0.05;
      hatTipEl.setAttribute(
        'transform',
        `translate(${hatTipPivotX} ${hatTipPivotY}) rotate(${smoothTipRot.toFixed(2)}) scale(${tipScale.toFixed(3)}) translate(${-hatTipPivotX} ${-hatTipPivotY})`,
      );
    }

    const showHappyArcs =
      mood === 'speaking' ||
      isHovered ||
      greetBurst > 0.14 ||
      hopActive ||
      spinActive ||
      tiltActive;

    smoothHappyBlend = damp(smoothHappyBlend, showHappyArcs ? 1 : 0, 14, dt);

    if (eyesOpenEl && eyesHappyEl) {
      eyesOpenEl.setAttribute('opacity', (1 - smoothHappyBlend).toFixed(3));
      eyesHappyEl.setAttribute('opacity', smoothHappyBlend.toFixed(3));

      if (smoothHappyBlend > 0.05) {
        const arcPulse = 1 + Math.sin(elapsed * 9.6) * 0.06;
        eyesHappyEl.setAttribute(
          'transform',
          `translate(44 39.5) scale(${arcPulse.toFixed(3)}) translate(-44 -39.5)`,
        );
      }
    }

    // Natural eye blinking + occasional cute quick double-blink
    if (!showHappyArcs) {
      if (blinkProgress < 0 && elapsed >= nextBlinkAt) {
        blinkProgress = 0;
      }
      let eyeScaleY = 1.0;
      if (blinkProgress >= 0) {
        blinkProgress += dt * 8.6;
        if (blinkProgress >= 1) {
          blinkProgress = -1;
          const doQuickDouble = Math.random() < 0.36;
          nextBlinkAt = elapsed + (doQuickDouble ? 0.14 : 1.7 + Math.random() * 1.6);
        } else {
          const s = Math.sin(blinkProgress * Math.PI);
          eyeScaleY = Math.max(0.08, 1 - s * 0.92);
        }
      }
      if (eyeLeftEl && eyeRightEl) {
        eyeLeftEl.setAttribute(
          'transform',
          `translate(34 39) scale(1 ${eyeScaleY.toFixed(3)}) translate(-34 -39)`,
        );
        eyeRightEl.setAttribute(
          'transform',
          `translate(54 39) scale(1 ${eyeScaleY.toFixed(3)}) translate(-54 -39)`,
        );
      }
    }

    // Rosy cheek blush & golden smile reactivity
    const targetBlush = showHappyArcs ? 0.96 : 0.64;
    smoothBlush = damp(smoothBlush, targetBlush, 8.5, dt);
    if (blushEl) {
      blushEl.setAttribute('opacity', smoothBlush.toFixed(3));
    }

    if (smileEl) {
      const smileScale =
        mood === 'speaking'
          ? 1.2 + Math.sin(elapsed * 11.4) * 0.11
          : showHappyArcs
            ? 1.16 + Math.sin(elapsed * 6.8) * 0.045
            : 1.0 + Math.sin(elapsed * 2.4) * 0.04;
      smileEl.setAttribute(
        'transform',
        `translate(44 51.5) scale(${smileScale.toFixed(3)} ${(1 + (smileScale - 1) * 0.85).toFixed(3)}) translate(-44 -51.5)`,
      );
    }

    // Orbiting Golden-White Perimeter Light Beads (visibly gliding continuously around outer gold bezel)
    const orbitSpeed =
      spinActive
        ? 0.88
        : mood === 'thinking'
          ? 0.62
          : mood === 'speaking' || hopActive
            ? 0.48
            : isHovered || tiltActive
              ? 0.38
              : 0.27;
    orbitPhase = (orbitPhase + dt * orbitSpeed) % 1;

    const p1 = sampleRoundedFrame(orbitPhase);
    const p2 = sampleRoundedFrame(orbitPhase + 0.5);
    const beadPulse = 1 + (spinEnergy + hopEnergy) * 0.28 + Math.sin(elapsed * 6.4) * 0.11;
    if (bead1El) {
      bead1El.setAttribute(
        'transform',
        `translate(${p1.x.toFixed(2)} ${p1.y.toFixed(2)}) scale(${beadPulse.toFixed(3)})`,
      );
    }
    if (bead2El) {
      bead2El.setAttribute(
        'transform',
        `translate(${p2.x.toFixed(2)} ${p2.y.toFixed(2)}) scale(${(beadPulse * 0.96).toFixed(3)})`,
      );
    }

    // Twinkling & radial-burst 4-point star sparkles
    const sparkBoost = Math.max(
      hopEnergy,
      spinEnergy,
      tiltEnergy * 0.75,
      isHovered ? 0.55 : 0,
      mood === 'speaking' ? 0.65 : 0,
    );
    for (let i = 0; i < sparkEls.length; i += 1) {
      const el = sparkEls[i];
      if (!el) continue;
      const anchor = sparkAnchors[i];
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 4.8 + anchor.phase);
      const baseVis = i < 2 ? 0.48 + twinkle * 0.48 : 0.18 + twinkle * 0.44;
      const opacity = clamp(baseVis + sparkBoost * 0.48, 0, 1);
      const sc = 0.82 + twinkle * 0.36 + sparkBoost * 0.42;
      const offX = anchor.dx * sparkBoost;
      const offY = anchor.dy * sparkBoost;
      const rot = (elapsed * 32 + anchor.phase * 40) % 360;
      el.setAttribute('opacity', opacity.toFixed(3));
      el.setAttribute(
        'transform',
        `translate(${(anchor.x + offX).toFixed(2)} ${(anchor.y + offY).toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)}) translate(${(-anchor.x).toFixed(2)} ${(-anchor.y).toFixed(2)})`,
      );
    }

    // Ambient golden aura breathing
    const targetAura =
      spinActive || hopActive || mood === 'speaking'
        ? 1.0
        : isHovered || tiltActive || mood === 'thinking'
          ? 0.95
          : 0.78 + Math.sin(elapsed * 2.6) * 0.14;
    smoothAura = damp(smoothAura, targetAura, 8.0, dt);
    if (auraEl) {
      auraEl.setAttribute('opacity', smoothAura.toFixed(3));
    }

    frameId = requestAnimationFrame(tick);
  }

  frameId = requestAnimationFrame(tick);

  return {
    setMood(nextMood: RobotMood) {
      mood = nextMood;
      ensureRunning();
    },
    setHovered(hovered: boolean) {
      if (isCoarsePointer) {
        if (hovered) {
          greetBurst = 0.5;
        }
        isHovered = false;
        return;
      }
      if (hovered && !isHovered) {
        greetBurst = 0.6;
        if (hopDuration <= 0 && spinDuration <= 0) {
          triggerActionInternal('tilt');
        }
      }
      isHovered = hovered;
    },
    triggerGreet() {
      greetBurst = 0.85;
      triggerActionInternal('tilt');
    },
    triggerAction(action: RobotAction) {
      triggerActionInternal(action);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      if (interactive && !isCoarsePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
      document.removeEventListener('visibilitychange', ensureRunning);
      window.removeEventListener('pageshow', ensureRunning);
      window.removeEventListener('focus', ensureRunning);
      container.innerHTML = '';
    },
  };
}
