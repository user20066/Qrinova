import { DESIGN_TEMPLATES, getRelativeLuminance, isValidHex } from './designTemplates';
import type { MenuDesignConfig, MenuTemplateId, RestaurantTheme } from '../types/saas';

export interface GeneratedLogoPalette {
  theme: RestaurantTheme;
  template: MenuTemplateId;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  accentColor: string;
}

export interface LogoPaletteResult {
  recommendedTheme: RestaurantTheme;
  recommended: GeneratedLogoPalette;
  darkPalette: GeneratedLogoPalette;
  lightPalette: GeneratedLogoPalette;
  swatches: string[];
  isMonochrome: boolean;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface HslColor {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function hexToRgb(hex: string): RgbColor {
  const clean = isValidHex(hex) ? hex.slice(1) : '000000';
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const safeAlpha = clamp(alpha, 0, 1);
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) {
    h = 60 * (((gn - bn) / delta) % 6);
  } else if (max === gn) {
    h = 60 * ((bn - rn) / delta + 2);
  } else {
    h = 60 * ((rn - gn) / delta + 4);
  }
  if (h < 0) h += 360;

  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 1);
  const ln = clamp(l, 0, 1);

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hn < 60) {
    rp = c;
    gp = x;
  } else if (hn < 120) {
    rp = x;
    gp = c;
  } else if (hn < 180) {
    gp = c;
    bp = x;
  } else if (hn < 240) {
    gp = x;
    bp = c;
  } else if (hn < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: (rp + m) * 255,
    g: (gp + m) * 255,
    b: (bp + m) * 255,
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function rgbDistance(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(((h1 % 360) + 360) % 360 - (((h2 % 360) + 360) % 360));
  return Math.min(d, 360 - d);
}

function pixelLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Guarantees primary text hits >= minRatio (WCAG AAA 7.0+) on both page background
 * and elevated card surface while staying tinted in the logo's hue family.
 */
function ensureTextContrast(
  baseText: HslColor,
  bgHex: string,
  surfaceHex: string,
  mode: RestaurantTheme,
  minRatio: number,
): string {
  let l = baseText.l;
  let s = baseText.s;
  let bestHex = hslToHex(baseText.h, s, l);
  let bestScore = Math.min(getContrastRatio(bestHex, bgHex), getContrastRatio(bestHex, surfaceHex));

  if (bestScore >= minRatio) return bestHex;

  for (let step = 0; step < 20; step += 1) {
    l = mode === 'dark' ? clamp(l + 0.015, 0.85, 0.99) : clamp(l - 0.012, 0.03, 0.22);
    s = clamp(s * 0.92, 0.04, 0.5);
    const candidate = hslToHex(baseText.h, s, l);
    const score = Math.min(getContrastRatio(candidate, bgHex), getContrastRatio(candidate, surfaceHex));
    if (score > bestScore) {
      bestScore = score;
      bestHex = candidate;
    }
    if (score >= minRatio) return candidate;
  }

  return bestHex;
}

/**
 * Keeps the authentic brand hue while nudging lightness until the accent passes
 * WCAG contrast on both the page background and elevated card surface.
 */
function balanceAccentForSurface(
  baseAccent: HslColor,
  bgHex: string,
  surfaceHex: string,
  mode: RestaurantTheme,
  minRatio: number,
): string {
  const targetSat = clamp(baseAccent.s, 0.42, 0.90);
  let lightness =
    mode === 'dark'
      ? clamp(baseAccent.l, 0.56, 0.78)
      : clamp(baseAccent.l, 0.26, 0.44);

  let bestHex = hslToHex(baseAccent.h, targetSat, lightness);
  let bestScore = Math.min(
    getContrastRatio(bestHex, bgHex),
    getContrastRatio(bestHex, surfaceHex),
  );

  if (bestScore >= minRatio) {
    return bestHex;
  }

  for (let step = 0; step < 28; step += 1) {
    lightness =
      mode === 'dark'
        ? clamp(lightness + 0.022, 0.52, 0.90)
        : clamp(lightness - 0.018, 0.14, 0.46);
    const candidate = hslToHex(baseAccent.h, targetSat, lightness);
    const ratio = Math.min(
      getContrastRatio(candidate, bgHex),
      getContrastRatio(candidate, surfaceHex),
    );
    if (ratio > bestScore) {
      bestScore = ratio;
      bestHex = candidate;
    }
    if (ratio >= minRatio) {
      return candidate;
    }
  }

  return bestHex;
}

function buildLogoPalettesFromAnalysis(params: {
  canvasHsl: HslColor;
  accentHsl: HslColor;
  backdropHsl: HslColor | null;
  isMonochrome: boolean;
  recommendedTheme: RestaurantTheme;
  swatches: string[];
}): LogoPaletteResult {
  const { canvasHsl, accentHsl, backdropHsl, isMonochrome, recommendedTheme, swatches } = params;

  const brandHue = isMonochrome ? 36 : canvasHsl.h;

  // ── Full-Brand Dark Palette ────────────────────────────────────────────
  // If the logo itself has a deep solid colored backdrop, preserve its rich tone closely.
  let darkBgL = 0.118;
  let darkBgS = isMonochrome ? 0.10 : clamp(canvasHsl.s * 0.74, 0.30, 0.60);

  if (backdropHsl && backdropHsl.l >= 0.06 && backdropHsl.l <= 0.26) {
    darkBgL = clamp(backdropHsl.l, 0.095, 0.185);
    darkBgS = backdropHsl.s >= 0.14 ? clamp(backdropHsl.s * 0.92, 0.28, 0.68) : 0.08;
  }

  const darkBg = hslToHex(brandHue, darkBgS, darkBgL);
  const darkSurfaceL = clamp(darkBgL + 0.072, 0.175, 0.265);
  const darkSurfaceS = isMonochrome ? 0.11 : clamp(darkBgS * 0.90, 0.26, 0.58);
  const darkSurface = hslToHex(brandHue, darkSurfaceS, darkSurfaceL);

  const darkText = ensureTextContrast(
    { h: brandHue, s: isMonochrome ? 0.10 : 0.20, l: 0.955 },
    darkBg,
    darkSurface,
    'dark',
    7.2,
  );

  const darkAccentBase: HslColor = isMonochrome
    ? { h: 36, s: 0.52, l: 0.65 }
    : accentHsl;
  const darkAccent = balanceAccentForSurface(darkAccentBase, darkBg, darkSurface, 'dark', 4.6);

  const darkPalette: GeneratedLogoPalette = {
    theme: 'dark',
    template: 'editorial-dark',
    backgroundColor: darkBg,
    surfaceColor: darkSurface,
    textColor: darkText,
    accentColor: darkAccent,
  };

  // ── Full-Brand Light Palette ───────────────────────────────────────────
  let lightBgL = 0.918;
  let lightBgS = isMonochrome ? 0.10 : clamp(canvasHsl.s * 0.52, 0.22, 0.48);

  if (backdropHsl && backdropHsl.l >= 0.76 && backdropHsl.l <= 0.96 && backdropHsl.s >= 0.14) {
    lightBgL = clamp(backdropHsl.l, 0.875, 0.935);
    lightBgS = clamp(backdropHsl.s * 0.80, 0.22, 0.54);
  }

  const lightBg = hslToHex(brandHue, lightBgS, lightBgL);
  const lightSurfaceL = clamp(lightBgL + 0.054, 0.962, 0.988);
  const lightSurfaceS = isMonochrome ? 0.06 : clamp(lightBgS * 0.66, 0.14, 0.34);
  const lightSurface = hslToHex(brandHue, lightSurfaceS, lightSurfaceL);

  const lightText = ensureTextContrast(
    { h: brandHue, s: isMonochrome ? 0.12 : clamp(canvasHsl.s * 0.62, 0.24, 0.52), l: 0.13 },
    lightBg,
    lightSurface,
    'light',
    7.5,
  );

  const lightAccentBase: HslColor = isMonochrome
    ? { h: 28, s: 0.48, l: 0.36 }
    : accentHsl;
  const lightAccent = balanceAccentForSurface(lightAccentBase, lightBg, lightSurface, 'light', 4.6);

  const lightPalette: GeneratedLogoPalette = {
    theme: 'light',
    template: 'bistro-light',
    backgroundColor: lightBg,
    surfaceColor: lightSurface,
    textColor: lightText,
    accentColor: lightAccent,
  };

  // Ensure swatches list includes balanced accents and unique extracted brand colors
  const finalSwatches: string[] = [];
  const pushUniqueHex = (hex: string) => {
    const upper = hex.toUpperCase();
    if (!isValidHex(upper)) return;
    if (finalSwatches.some((existing) => rgbDistance(hexToRgb(existing), hexToRgb(upper)) < 24)) {
      return;
    }
    finalSwatches.push(upper);
  };

  pushUniqueHex(recommendedTheme === 'dark' ? darkAccent : lightAccent);
  for (const s of swatches) {
    pushUniqueHex(s);
    if (finalSwatches.length >= 6) break;
  }
  pushUniqueHex(recommendedTheme === 'dark' ? darkBg : lightBg);
  pushUniqueHex(recommendedTheme === 'dark' ? lightAccent : darkAccent);

  return {
    recommendedTheme,
    recommended: recommendedTheme === 'dark' ? darkPalette : lightPalette,
    darkPalette,
    lightPalette,
    swatches: finalSwatches.slice(0, 6),
    isMonochrome,
  };
}

function loadImageForCanvas(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Loqo şəkli oxunmadı.'));
    img.src = src;
  });
}

/**
 * Extracts dominant brand colors (including colored logo backdrops + contrasting emblems)
 * and recommended dark/light theme polarity from a restaurant logo on an offscreen canvas.
 * Returns null gracefully if the image cannot be read (e.g., CORS-blocked external URL).
 */
export async function extractLogoPalette(imageUrl: string): Promise<LogoPaletteResult | null> {
  const cleanUrl = imageUrl.trim();
  if (!cleanUrl || typeof document === 'undefined') return null;

  try {
    const img = await loadImageForCanvas(cleanUrl);
    const maxDim = 64;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 64, img.naturalHeight || 64));
    const width = Math.max(8, Math.round((img.naturalWidth || 64) * scale));
    const height = Math.max(8, Math.round((img.naturalHeight || 64) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const { data } = ctx.getImageData(0, 0, width, height);

    // 1. Inspect outer 2px border ring to detect if the logo has an opaque solid backdrop
    const borderOpaque: RgbColor[] = [];
    let borderTotal = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const isEdge = x < 2 || y < 2 || x >= width - 2 || y >= height - 2;
        if (!isEdge) continue;
        borderTotal += 1;
        const idx = (y * width + x) * 4;
        const a = data[idx + 3];
        if (a >= 200) {
          borderOpaque.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
        }
      }
    }

    let hasSolidBackdrop = false;
    let backdropRgb: RgbColor = { r: 255, g: 255, b: 255 };
    let backdropLum = 1;
    let backdropHsl: HslColor | null = null;

    if (borderTotal > 0 && borderOpaque.length / borderTotal >= 0.62) {
      const avgR = borderOpaque.reduce((sum, c) => sum + c.r, 0) / borderOpaque.length;
      const avgG = borderOpaque.reduce((sum, c) => sum + c.g, 0) / borderOpaque.length;
      const avgB = borderOpaque.reduce((sum, c) => sum + c.b, 0) / borderOpaque.length;
      const meanEdge = { r: avgR, g: avgG, b: avgB };
      const closeCount = borderOpaque.filter((c) => rgbDistance(c, meanEdge) <= 38).length;
      if (closeCount / borderOpaque.length >= 0.68) {
        hasSolidBackdrop = true;
        backdropRgb = meanEdge;
        backdropLum = pixelLuminance(avgR, avgG, avgB);
        backdropHsl = rgbToHsl(avgR, avgG, avgB);
      }
    }

    // 2. Quantize opaque pixels into 16-step RGB buckets
    interface ColorBucket {
      rSum: number;
      gSum: number;
      bSum: number;
      count: number;
    }

    const fgBuckets = new Map<string, ColorBucket>();
    const allBuckets = new Map<string, ColorBucket>();
    let fgLumSum = 0;
    let fgCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const weight = a / 255;

      const qKey = `${r >> 4}-${g >> 4}-${b >> 4}`;
      const existingAll = allBuckets.get(qKey);
      if (existingAll) {
        existingAll.rSum += r * weight;
        existingAll.gSum += g * weight;
        existingAll.bSum += b * weight;
        existingAll.count += weight;
      } else {
        allBuckets.set(qKey, {
          rSum: r * weight,
          gSum: g * weight,
          bSum: b * weight,
          count: weight,
        });
      }

      const isBackdropPixel = hasSolidBackdrop && rgbDistance({ r, g, b }, backdropRgb) <= 36;
      if (isBackdropPixel) continue;

      fgLumSum += pixelLuminance(r, g, b) * weight;
      fgCount += weight;

      const existingFg = fgBuckets.get(qKey);
      if (existingFg) {
        existingFg.rSum += r * weight;
        existingFg.gSum += g * weight;
        existingFg.bSum += b * weight;
        existingFg.count += weight;
      } else {
        fgBuckets.set(qKey, {
          rSum: r * weight,
          gSum: g * weight,
          bSum: b * weight,
          count: weight,
        });
      }
    }

    const activeBuckets = fgBuckets.size > 0 ? fgBuckets : allBuckets;
    if (activeBuckets.size === 0) return null;

    // 3. Score chromatic foreground candidates by brand vibrancy + visual area
    interface RankedColor {
      rgb: RgbColor;
      hsl: HslColor;
      hex: string;
      count: number;
      score: number;
    }

    const chromaticCandidates: RankedColor[] = [];
    const neutralCandidates: RankedColor[] = [];

    for (const bucket of activeBuckets.values()) {
      if (bucket.count < 1.5) continue;
      const rgb = {
        r: bucket.rSum / bucket.count,
        g: bucket.gSum / bucket.count,
        b: bucket.bSum / bucket.count,
      };
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      const hex = rgbToHex(rgb.r, rgb.g, rgb.b);

      if (hsl.s >= 0.14 && hsl.l >= 0.06 && hsl.l <= 0.94) {
        const lightnessWeight = Math.max(0.28, 1 - Math.abs(hsl.l - 0.48) * 1.1);
        const satWeight = Math.pow(hsl.s, 1.3);
        const areaWeight = Math.log(bucket.count + 2);
        chromaticCandidates.push({
          rgb,
          hsl,
          hex,
          count: bucket.count,
          score: satWeight * lightnessWeight * areaWeight,
        });
      } else {
        neutralCandidates.push({
          rgb,
          hsl,
          hex,
          count: bucket.count,
          score: bucket.count,
        });
      }
    }

    chromaticCandidates.sort((a, b) => b.score - a.score);
    neutralCandidates.sort((a, b) => b.score - a.score);

    const hasColoredBackdrop = Boolean(
      hasSolidBackdrop &&
        backdropHsl &&
        backdropHsl.s >= 0.16 &&
        backdropHsl.l >= 0.06 &&
        backdropHsl.l <= 0.94,
    );

    const fgPrimary = chromaticCandidates[0] ?? null;
    const fgSecondary =
      fgPrimary
        ? chromaticCandidates.find(
            (c) =>
              hueDistance(c.hsl.h, fgPrimary.hsl.h) >= 28 ||
              rgbDistance(c.rgb, fgPrimary.rgb) >= 65,
          ) ?? null
        : null;

    const isMonochrome = !fgPrimary && !hasColoredBackdrop;

    // Decide Canvas Hue (background & cards) vs Accent Hue (prices, buttons, highlights)
    let canvasHsl: HslColor;
    let accentHsl: HslColor;

    if (hasColoredBackdrop && backdropHsl) {
      // Logo has a colored backdrop (e.g., emerald green card with gold/white mark)
      canvasHsl = backdropHsl;
      if (fgPrimary && hueDistance(fgPrimary.hsl.h, backdropHsl.h) >= 22) {
        accentHsl = fgPrimary.hsl;
      } else if (fgPrimary) {
        accentHsl = fgPrimary.hsl;
      } else {
        // White/cream text on colored logo backdrop -> vivid companion accent in logo hue
        accentHsl = { h: backdropHsl.h, s: clamp(backdropHsl.s + 0.18, 0.50, 0.88), l: 0.62 };
      }
    } else if (fgPrimary) {
      // Transparent logo or white/black backdrop
      canvasHsl = fgPrimary.hsl;
      accentHsl = fgSecondary ? fgSecondary.hsl : fgPrimary.hsl;
    } else {
      const fallbackNeutral = neutralCandidates[0];
      if (!fallbackNeutral) return null;
      canvasHsl = fallbackNeutral.hsl;
      accentHsl = fallbackNeutral.hsl;
    }

    // Collect distinct brand swatches (including colored backdrop if present)
    const swatches: string[] = [];
    const seenRgb: RgbColor[] = [];
    const pushCandidateSwatch = (rgb: RgbColor, hex: string) => {
      if (seenRgb.some((prev) => rgbDistance(prev, rgb) < 40)) return;
      seenRgb.push(rgb);
      swatches.push(hex);
    };

    if (hasColoredBackdrop) {
      pushCandidateSwatch(backdropRgb, rgbToHex(backdropRgb.r, backdropRgb.g, backdropRgb.b));
    }
    for (const candidate of [...chromaticCandidates, ...neutralCandidates]) {
      pushCandidateSwatch(candidate.rgb, candidate.hex);
      if (swatches.length >= 6) break;
    }

    // 4. Determine automatic Dark / Light theme polarity from logo tone
    let recommendedTheme: RestaurantTheme;
    if (hasSolidBackdrop) {
      recommendedTheme = backdropLum < 0.45 ? 'dark' : 'light';
    } else {
      const primaryRgb = fgPrimary?.rgb ?? neutralCandidates[0]?.rgb ?? { r: 200, g: 160, b: 100 };
      const avgFgLum =
        fgCount > 0 ? fgLumSum / fgCount : pixelLuminance(primaryRgb.r, primaryRgb.g, primaryRgb.b);
      // Bright/gold/pastel/white transparent logos shine on dark; deep/dark marks stay crisp on light
      recommendedTheme = avgFgLum > 0.44 ? 'dark' : 'light';
    }

    return buildLogoPalettesFromAnalysis({
      canvasHsl,
      accentHsl,
      backdropHsl: hasSolidBackdrop ? backdropHsl : null,
      isMonochrome,
      recommendedTheme,
      swatches,
    });
  } catch {
    return null;
  }
}

/**
 * Returns true if the restaurant has no saved designConfig or its background/surface/text
 * still match one of the 4 factory templates (meaning the owner has not manually customized
 * custom canvas colors, so full-brand logo colors should automatically take over).
 */
export function isFactoryDefaultDesign(config?: MenuDesignConfig | null): boolean {
  if (!config) return true;
  const bg = config.backgroundColor.toUpperCase();
  const surface = config.surfaceColor.toUpperCase();
  const text = config.textColor.toUpperCase();

  return DESIGN_TEMPLATES.some(
    (tpl) =>
      tpl.config.backgroundColor.toUpperCase() === bg &&
      tpl.config.surfaceColor.toUpperCase() === surface &&
      tpl.config.textColor.toUpperCase() === text,
  );
}

/**
 * Merges a generated logo palette into an existing MenuDesignConfig while
 * preserving typography, layout mode, corner radius, and visibility toggles.
 */
export function applyLogoPaletteToDesign(
  baseConfig: MenuDesignConfig,
  palette: GeneratedLogoPalette,
): MenuDesignConfig {
  return {
    ...baseConfig,
    template: palette.template,
    backgroundColor: palette.backgroundColor,
    surfaceColor: palette.surfaceColor,
    textColor: palette.textColor,
    accentColor: palette.accentColor,
  };
}
