import type {
  MenuBodyFont,
  MenuCardRadius,
  MenuDesignConfig,
  MenuHeadingFont,
  MenuLayoutMode,
  MenuTemplateId,
  RestaurantDoc,
  RestaurantTheme,
} from '../types/saas';

export interface DesignTemplatePreset {
  id: MenuTemplateId;
  name: string;
  subtitle: string;
  theme: RestaurantTheme;
  config: MenuDesignConfig;
}

export const HEADING_FONTS: MenuHeadingFont[] = [
  'Cormorant Garamond',
  'Playfair Display',
  'Plus Jakarta Sans',
  'DM Sans',
  'Manrope',
  'Outfit',
];

export const BODY_FONTS: MenuBodyFont[] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Manrope',
  'Outfit',
];

export const DESIGN_TEMPLATES: DesignTemplatePreset[] = [
  {
    id: 'editorial-dark',
    name: 'Editorial Tünd',
    subtitle: 'Zərif axşam restoranı, qızılı vurğu və serif başlıqlar',
    theme: 'dark',
    config: {
      template: 'editorial-dark',
      backgroundColor: '#0E0D0C',
      surfaceColor: '#161412',
      textColor: '#F3EFE8',
      accentColor: '#C9A46B',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'Plus Jakarta Sans',
      layoutMode: 'grid',
      cardRadius: 'rounded',
      showCover: true,
      showIngredients: true,
      showFolderImages: true,
    },
  },
  {
    id: 'bistro-light',
    name: 'Bistro İşıqlı',
    subtitle: 'Təmiz ağ-krem tonlar, aydın oxunuş və klassik düzülüş',
    theme: 'light',
    config: {
      template: 'bistro-light',
      backgroundColor: '#F8F7F4',
      surfaceColor: '#FFFFFF',
      textColor: '#171512',
      accentColor: '#B45309',
      headingFont: 'Playfair Display',
      bodyFont: 'DM Sans',
      layoutMode: 'editorial',
      cardRadius: 'rounded',
      showCover: true,
      showIngredients: true,
      showFolderImages: true,
    },
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    subtitle: 'Sürətli skan edilən kompakt siyahı və kəskin xətlər',
    theme: 'light',
    config: {
      template: 'modern-minimal',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F4F6F8',
      textColor: '#0F172A',
      accentColor: '#2563EB',
      headingFont: 'Manrope',
      bodyFont: 'Manrope',
      layoutMode: 'list',
      cardRadius: 'sharp',
      showCover: false,
      showIngredients: true,
      showFolderImages: false,
    },
  },
  {
    id: 'vibrant-cafe',
    name: 'Kafe & Lounge',
    subtitle: 'Müasir mavi-firuzəyi atmosfer, yumşaq kartlar',
    theme: 'light',
    config: {
      template: 'vibrant-cafe',
      backgroundColor: '#F1F5F9',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      accentColor: '#0891B2',
      headingFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      layoutMode: 'grid',
      cardRadius: 'soft',
      showCover: true,
      showIngredients: true,
      showFolderImages: true,
    },
  },
];

export const RADIUS_MAP: Record<MenuCardRadius, string> = {
  sharp: '4px',
  rounded: '12px',
  soft: '20px',
};

export const LAYOUT_OPTIONS: { id: MenuLayoutMode; label: string; desc: string }[] = [
  { id: 'grid', label: 'Şəbəkə', desc: 'Böyük şəkilli kartlar' },
  { id: 'editorial', label: 'Üfüqi kart', desc: 'Tərkib + sağda şəkil' },
  { id: 'list', label: 'Kompakt siyahı', desc: 'Sürətli qiymət axtarışı' },
];

export const COLOR_SWATCH_PRESETS = [
  { label: 'Qızılı', hex: '#C9A46B' },
  { label: 'Firuzəyi', hex: '#0891B2' },
  { label: 'Kral Mavi', hex: '#2563EB' },
  { label: 'Zümrüd', hex: '#059669' },
  { label: 'Bordo', hex: '#E11D48' },
  { label: 'Kəhrəba', hex: '#D97706' },
  { label: 'Bənövşəyi', hex: '#7C3AED' },
  { label: 'Qrafit', hex: '#334155' },
] as const;

export function isValidHex(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

/**
 * Computes relative luminance (WCAG) so buttons/text on custom backgrounds stay readable.
 */
export function getRelativeLuminance(hex: string): number {
  const clean = isValidHex(hex) ? hex.slice(1) : '000000';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isDarkColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.45;
}

export function getContrastText(bgHex: string): string {
  return isDarkColor(bgHex) ? '#FFFFFF' : '#0F172A';
}

export function mixHex(hex1: string, hex2: string, weight: number): string {
  if (!isValidHex(hex1) || !isValidHex(hex2)) return hex1;
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hex1);
  const [r2, g2, b2] = parse(hex2);
  const mix = (a: number, b: number) => Math.round(a * (1 - weight) + b * weight);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(mix(r1, r2))}${toHex(mix(g1, g2))}${toHex(mix(b1, b2))}`;
}

export function resolveDesignConfig(
  restaurant?: Pick<RestaurantDoc, 'theme' | 'accentColor' | 'designConfig'> | null,
): MenuDesignConfig {
  const isLight = restaurant?.theme === 'light';
  const base = isLight ? DESIGN_TEMPLATES[1].config : DESIGN_TEMPLATES[0].config;
  const dc = restaurant?.designConfig;
  if (dc) {
    return {
      ...base,
      ...dc,
      backgroundColor: isValidHex(dc.backgroundColor) ? dc.backgroundColor : base.backgroundColor,
      surfaceColor: isValidHex(dc.surfaceColor) ? dc.surfaceColor : base.surfaceColor,
      textColor: isValidHex(dc.textColor) ? dc.textColor : base.textColor,
      accentColor: isValidHex(dc.accentColor) ? dc.accentColor : base.accentColor,
      cardRadius: dc.cardRadius && dc.cardRadius in RADIUS_MAP ? dc.cardRadius : base.cardRadius,
    };
  }
  return {
    ...base,
    accentColor:
      restaurant?.accentColor && isValidHex(restaurant.accentColor)
        ? restaurant.accentColor
        : base.accentColor,
  };
}
