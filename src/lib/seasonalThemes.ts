import type { ActiveSeasonalThemeId, SeasonalThemeId } from '../types/saas';
import type { MenuLanguage } from '../types/menu';

export const SEASONAL_THEME_IDS: readonly SeasonalThemeId[] = [
  'auto',
  'none',
  'new_year',
  'novruz',
  'halloween',
  'valentine',
  'autumn',
  'spring',
] as const;

export interface SeasonalFramePalette {
  primary: string;
  secondary: string;
  hairline: string;
  innerHairline: string;
  shimmer: string;
  glow: string;
}

export interface SeasonalThemeMeta {
  id: ActiveSeasonalThemeId;
  accentHex: string;
  secondaryHex: string;
  topBarGradient: string;
  ambientGlowDark: string;
  ambientGlowLight: string;
  frameDark: SeasonalFramePalette;
  frameLight: SeasonalFramePalette;
  particleKind: 'snow' | 'novruz' | 'halloween' | 'valentine' | 'autumn' | 'spring';
  label: Record<MenuLanguage, string>;
  greeting: Record<MenuLanguage, string>;
  dateHint: Record<'az' | 'ru' | 'en', string>;
}

export const SEASONAL_THEMES: Record<ActiveSeasonalThemeId, SeasonalThemeMeta> = {
  new_year: {
    id: 'new_year',
    accentHex: '#F3D184',
    secondaryHex: '#E8F3FF',
    topBarGradient:
      'linear-gradient(90deg, rgba(243,209,132,0) 0%, #F3D184 28%, #FFFFFF 50%, #F3D184 72%, rgba(243,209,132,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 42% at 50% 0%, rgba(232, 243, 255, 0.12) 0%, rgba(243, 209, 132, 0.08) 44%, rgba(0, 0, 0, 0) 76%)',
    ambientGlowLight:
      'radial-gradient(65% 42% at 50% 0%, rgba(196, 152, 72, 0.16) 0%, rgba(168, 204, 236, 0.12) 48%, rgba(255, 255, 255, 0) 76%)',
    frameDark: {
      primary: '#F3D184',
      secondary: '#DCEEFF',
      hairline: 'rgba(243, 209, 132, 0.42)',
      innerHairline: 'rgba(220, 238, 255, 0.18)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(243,209,132,0.55) 35%, #FFFFFF 50%, rgba(243,209,132,0.55) 65%, transparent 100%)',
      glow: 'rgba(243, 209, 132, 0.28)',
    },
    frameLight: {
      primary: '#A87D2D',
      secondary: '#4E7CA6',
      hairline: 'rgba(168, 125, 45, 0.42)',
      innerHairline: 'rgba(78, 124, 166, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(168,125,45,0.4) 35%, #D9B15F 50%, rgba(168,125,45,0.4) 65%, transparent 100%)',
      glow: 'rgba(168, 125, 45, 0.18)',
    },
    particleKind: 'snow',
    label: {
      az: 'Yeni il',
      ru: 'Новый год',
      en: 'New Year',
      ar: 'رأس السنة',
    },
    greeting: {
      az: 'Yeni iliniz mübarək',
      ru: 'С Новым годом',
      en: 'Season’s Greetings',
      ar: 'عام جديد سعيد',
    },
    dateHint: {
      az: '10 Dek – 15 Yan',
      ru: '10 дек – 15 янв',
      en: 'Dec 10 – Jan 15',
    },
  },
  novruz: {
    id: 'novruz',
    accentHex: '#68C98F',
    secondaryHex: '#F0C565',
    topBarGradient:
      'linear-gradient(90deg, rgba(104,201,143,0) 0%, #4FB57B 28%, #F3CE78 52%, #E88B44 74%, rgba(232,139,68,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 42% at 50% 0%, rgba(79, 181, 123, 0.15) 0%, rgba(240, 197, 101, 0.09) 46%, rgba(0, 0, 0, 0) 78%)',
    ambientGlowLight:
      'radial-gradient(65% 42% at 50% 0%, rgba(56, 154, 98, 0.14) 0%, rgba(214, 165, 68, 0.11) 48%, rgba(255, 255, 255, 0) 78%)',
    frameDark: {
      primary: '#F0C565',
      secondary: '#68C98F',
      hairline: 'rgba(104, 201, 143, 0.42)',
      innerHairline: 'rgba(240, 197, 101, 0.24)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(104,201,143,0.6) 32%, #F5D57C 52%, rgba(232,139,68,0.55) 72%, transparent 100%)',
      glow: 'rgba(104, 201, 143, 0.26)',
    },
    frameLight: {
      primary: '#A87822',
      secondary: '#267A4A',
      hairline: 'rgba(38, 122, 74, 0.4)',
      innerHairline: 'rgba(168, 120, 34, 0.26)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(38,122,74,0.45) 32%, #C99230 52%, rgba(196,104,40,0.4) 72%, transparent 100%)',
      glow: 'rgba(38, 122, 74, 0.16)',
    },
    particleKind: 'novruz',
    label: {
      az: 'Novruz',
      ru: 'Новруз',
      en: 'Novruz',
      ar: 'نوروز',
    },
    greeting: {
      az: 'Novruz bayramınız mübarək',
      ru: 'С праздником Новруз',
      en: 'Happy Novruz',
      ar: 'نوروز مبارك',
    },
    dateHint: {
      az: '10 Mar – 28 Mar',
      ru: '10 мар – 28 мар',
      en: 'Mar 10 – Mar 28',
    },
  },
  halloween: {
    id: 'halloween',
    accentHex: '#EB8C34',
    secondaryHex: '#F7C974',
    topBarGradient:
      'linear-gradient(90deg, rgba(235,140,52,0) 0%, #C85A1E 26%, #F4A242 50%, #C85A1E 74%, rgba(235,140,52,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 44% at 50% 0%, rgba(235, 140, 52, 0.17) 0%, rgba(124, 52, 168, 0.09) 50%, rgba(0, 0, 0, 0) 78%)',
    ambientGlowLight:
      'radial-gradient(65% 44% at 50% 0%, rgba(214, 110, 32, 0.15) 0%, rgba(145, 75, 185, 0.08) 50%, rgba(255, 255, 255, 0) 78%)',
    frameDark: {
      primary: '#F4A242',
      secondary: '#B37CE8',
      hairline: 'rgba(235, 140, 52, 0.42)',
      innerHairline: 'rgba(179, 124, 232, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(200,90,30,0.55) 30%, #FFCA6B 50%, rgba(179,124,232,0.55) 70%, transparent 100%)',
      glow: 'rgba(235, 140, 52, 0.28)',
    },
    frameLight: {
      primary: '#B85418',
      secondary: '#763B9E',
      hairline: 'rgba(184, 84, 24, 0.4)',
      innerHairline: 'rgba(118, 59, 158, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(184,84,24,0.45) 30%, #D9852C 50%, rgba(118,59,158,0.4) 70%, transparent 100%)',
      glow: 'rgba(184, 84, 24, 0.16)',
    },
    particleKind: 'halloween',
    label: {
      az: 'Halloween',
      ru: 'Хэллоуин',
      en: 'Halloween',
      ar: 'هالوين',
    },
    greeting: {
      az: 'Halloween gecəsi',
      ru: 'Атмосфера Хэллоуина',
      en: 'Halloween Edition',
      ar: 'أمسية الهالوين',
    },
    dateHint: {
      az: '23 Okt – 2 Noy',
      ru: '23 окт – 2 ноя',
      en: 'Oct 23 – Nov 2',
    },
  },
  valentine: {
    id: 'valentine',
    accentHex: '#E58A9E',
    secondaryHex: '#F3C8A4',
    topBarGradient:
      'linear-gradient(90deg, rgba(229,138,158,0) 0%, #D96B84 30%, #F5C9A8 50%, #D96B84 70%, rgba(229,138,158,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 42% at 50% 0%, rgba(229, 138, 158, 0.16) 0%, rgba(243, 200, 164, 0.08) 46%, rgba(0, 0, 0, 0) 78%)',
    ambientGlowLight:
      'radial-gradient(65% 42% at 50% 0%, rgba(217, 107, 132, 0.15) 0%, rgba(226, 174, 132, 0.1) 46%, rgba(255, 255, 255, 0) 78%)',
    frameDark: {
      primary: '#F090A6',
      secondary: '#F5C9A8',
      hairline: 'rgba(240, 144, 166, 0.42)',
      innerHairline: 'rgba(245, 201, 168, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(217,107,132,0.55) 32%, #FFE2CE 50%, rgba(217,107,132,0.55) 68%, transparent 100%)',
      glow: 'rgba(240, 144, 166, 0.28)',
    },
    frameLight: {
      primary: '#B84763',
      secondary: '#B87C58',
      hairline: 'rgba(184, 71, 99, 0.38)',
      innerHairline: 'rgba(184, 124, 88, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(184,71,99,0.42) 32%, #E29B80 50%, rgba(184,71,99,0.42) 68%, transparent 100%)',
      glow: 'rgba(184, 71, 99, 0.16)',
    },
    particleKind: 'valentine',
    label: {
      az: 'Sevgililər',
      ru: 'День влюблённых',
      en: 'Valentine’s',
      ar: 'عيد الحب',
    },
    greeting: {
      az: 'Sevgililər günü',
      ru: 'С Днём влюблённых',
      en: 'Valentine’s Edition',
      ar: 'أمسية رومانسية',
    },
    dateHint: {
      az: '7 Fev – 16 Fev',
      ru: '7 фев – 16 фев',
      en: 'Feb 7 – Feb 16',
    },
  },
  autumn: {
    id: 'autumn',
    accentHex: '#D98E45',
    secondaryHex: '#E7B96B',
    topBarGradient:
      'linear-gradient(90deg, rgba(217,142,69,0) 0%, #B8652E 28%, #E7B96B 52%, #C97A36 74%, rgba(217,142,69,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 42% at 50% 0%, rgba(217, 142, 69, 0.15) 0%, rgba(168, 86, 36, 0.08) 48%, rgba(0, 0, 0, 0) 78%)',
    ambientGlowLight:
      'radial-gradient(65% 42% at 50% 0%, rgba(196, 118, 48, 0.15) 0%, rgba(220, 174, 96, 0.1) 48%, rgba(255, 255, 255, 0) 78%)',
    frameDark: {
      primary: '#E7B96B',
      secondary: '#D97B38',
      hairline: 'rgba(231, 185, 107, 0.4)',
      innerHairline: 'rgba(217, 123, 56, 0.22)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(201,122,54,0.55) 32%, #F6D896 50%, rgba(201,122,54,0.55) 68%, transparent 100%)',
      glow: 'rgba(217, 142, 69, 0.26)',
    },
    frameLight: {
      primary: '#A65B22',
      secondary: '#B3802E',
      hairline: 'rgba(166, 91, 34, 0.4)',
      innerHairline: 'rgba(179, 128, 46, 0.24)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(166,91,34,0.4) 32%, #D49C46 50%, rgba(166,91,34,0.4) 68%, transparent 100%)',
      glow: 'rgba(166, 91, 34, 0.16)',
    },
    particleKind: 'autumn',
    label: {
      az: 'Payız',
      ru: 'Осень',
      en: 'Autumn',
      ar: 'الخريف',
    },
    greeting: {
      az: 'Payız mövsümü',
      ru: 'Осенний сезон',
      en: 'Autumn Harvest',
      ar: 'موسم الخريف',
    },
    dateHint: {
      az: '20 Sen – 30 Noy',
      ru: '20 сен – 30 ноя',
      en: 'Sep 20 – Nov 30',
    },
  },
  spring: {
    id: 'spring',
    accentHex: '#E7A8BE',
    secondaryHex: '#9FD4A8',
    topBarGradient:
      'linear-gradient(90deg, rgba(231,168,190,0) 0%, #E7A8BE 30%, #F8E2C8 50%, #9FD4A8 72%, rgba(159,212,168,0) 100%)',
    ambientGlowDark:
      'radial-gradient(65% 42% at 50% 0%, rgba(231, 168, 190, 0.14) 0%, rgba(159, 212, 168, 0.08) 48%, rgba(0, 0, 0, 0) 78%)',
    ambientGlowLight:
      'radial-gradient(65% 42% at 50% 0%, rgba(218, 146, 172, 0.15) 0%, rgba(126, 186, 138, 0.11) 48%, rgba(255, 255, 255, 0) 78%)',
    frameDark: {
      primary: '#F2B8CC',
      secondary: '#9FD4A8',
      hairline: 'rgba(242, 184, 204, 0.4)',
      innerHairline: 'rgba(159, 212, 168, 0.24)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(231,168,190,0.55) 30%, #FFF0DF 50%, rgba(159,212,168,0.55) 70%, transparent 100%)',
      glow: 'rgba(231, 168, 190, 0.25)',
    },
    frameLight: {
      primary: '#B85D7E',
      secondary: '#458A55',
      hairline: 'rgba(184, 93, 126, 0.38)',
      innerHairline: 'rgba(69, 138, 85, 0.24)',
      shimmer: 'linear-gradient(90deg, transparent 0%, rgba(184,93,126,0.4) 30%, #D9B08C 50%, rgba(69,138,85,0.4) 70%, transparent 100%)',
      glow: 'rgba(184, 93, 126, 0.16)',
    },
    particleKind: 'spring',
    label: {
      az: 'Yaz',
      ru: 'Весна',
      en: 'Spring',
      ar: 'الربيع',
    },
    greeting: {
      az: 'Yaz təravəti',
      ru: 'Весенний сезон',
      en: 'Spring Bloom',
      ar: 'إشراقة الربيع',
    },
    dateHint: {
      az: '29 Mar – 31 May',
      ru: '29 мар – 31 май',
      en: 'Mar 29 – May 31',
    },
  },
};

export function isValidSeasonalTheme(value: unknown): value is SeasonalThemeId {
  return typeof value === 'string' && (SEASONAL_THEME_IDS as readonly string[]).includes(value);
}

/**
 * Evaluates current date in Asia/Baku (GMT+4) and picks the matching seasonal/holiday theme.
 */
export function detectCalendarSeasonalTheme(now: Date = new Date()): ActiveSeasonalThemeId | null {
  let month = now.getMonth() + 1;
  let day = now.getDate();

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Baku',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const mPart = parts.find((p) => p.type === 'month')?.value;
    const dPart = parts.find((p) => p.type === 'day')?.value;
    if (mPart && dPart) {
      month = Number(mPart);
      day = Number(dPart);
    }
  } catch {
    // Fallback to local clock if timezone formatting unavailable
  }

  // New Year & Winter Holidays: Dec 10 – Jan 15
  if ((month === 12 && day >= 10) || (month === 1 && day <= 15)) {
    return 'new_year';
  }
  // Valentine's Week: Feb 7 – Feb 16
  if (month === 2 && day >= 7 && day <= 16) {
    return 'valentine';
  }
  // Novruz Holiday: Mar 10 – Mar 28
  if (month === 3 && day >= 10 && day <= 28) {
    return 'novruz';
  }
  // Spring: Mar 29 – May 31
  if ((month === 3 && day >= 29) || month === 4 || month === 5) {
    return 'spring';
  }
  // Halloween: Oct 23 – Nov 2
  if ((month === 10 && day >= 23) || (month === 11 && day <= 2)) {
    return 'halloween';
  }
  // Autumn: Sep 20 – Oct 22 and Nov 3 – Nov 30
  if (
    (month === 9 && day >= 20) ||
    (month === 10 && day <= 22) ||
    (month === 11 && day >= 3)
  ) {
    return 'autumn';
  }
  return null;
}

export function resolveActiveSeasonalTheme(
  setting?: SeasonalThemeId,
  now?: Date,
): ActiveSeasonalThemeId | null {
  const mode: SeasonalThemeId = isValidSeasonalTheme(setting) ? setting : 'auto';
  if (mode === 'none') return null;
  if (mode === 'auto') return detectCalendarSeasonalTheme(now);
  return mode;
}
