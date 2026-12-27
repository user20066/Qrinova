export type Language = 'az' | 'en' | 'ru';

export type MenuLanguage = 'az' | 'en' | 'ru' | 'ar';

export type MenuGroup = 'all' | 'kitchen' | 'bar';

export type FeaturedBadge = '' | 'chef' | 'popular' | 'new';

export interface LocalizedText {
  az: string;
  en: string;
  ru: string;
  ar?: string;
}

export function pickLocalized(
  text: LocalizedText | undefined,
  lang: MenuLanguage,
): string {
  if (!text) return '';
  if (lang === 'ar') {
    return (text.ar && text.ar.trim()) || (text.en && text.en.trim()) || text.az || '';
  }
  return (text[lang] && text[lang].trim()) || text.az || text.en || text.ru || '';
}

export interface MenuCategory {
  id: string;
  group: 'kitchen' | 'bar';
  order: number;
  name: LocalizedText;
  image: string;
}

export interface MenuItemSize {
  id: string;
  name: LocalizedText;
  price: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  price: number;
  hasSizes?: boolean;
  sizes?: MenuItemSize[];
  name: LocalizedText;
  description?: LocalizedText;
  portion?: string;
  featured?: boolean;
  featuredBadge?: FeaturedBadge;
  image?: string;
  searchTerms?: string;
}
