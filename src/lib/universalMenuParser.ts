import type {
  ImportDraftCategory,
  ImportDraftItem,
  ParsedMenuResponse,
  RawSpreadsheetSheet,
  SpreadsheetColumnMapping,
  SpreadsheetColumnRole,
} from '../types/import';

export interface PdfStructuredLine {
  page: number;
  y: number;
  leftX: number;
  fontSize: number;
  isBold: boolean;
  text: string;
  segments: string[];
}

const BAR_KEYWORDS = [
  'bar', 'icki', 'ickiler', 'içki', 'içkilər', 'drink', 'drinks', 'beverage', 'beverages',
  'qehve', 'qəhvə', 'kofe', 'coffee', 'espresso', 'latte', 'cappuccino',
  'cay', 'çay', 'tea', 'kokteyl', 'cocktail', 'cocktails', 'mocktail', 'mocktails',
  'limonad', 'limonadlar', 'lemonade', 'lemonades', 'sire', 'şirə', 'juice', 'juices', 'fresh', 'fres', 'freş',
  'smoothie', 'smuzi', 'milkshake', 'milkseyk', 'serin', 'sərin', 'soyuq icki', 'isti icki',
  'serab', 'şərab', 'wine', 'wines', 'pive', 'pivə', 'beer', 'beers',
  'alkoqol', 'alcohol', 'spirtli', 'spirits', 'viski', 'whisky', 'whiskey', 'vodka', 'gin', 'rum', 'tequila', 'cognac', 'konyak', 'likor', 'likör',
  'qelyan', 'qəlyan', 'hookah', 'shisha', 'nargile', 'su', 'sular', 'water', 'soda', 'cola', 'energetik', 'energy',
  'напитки', 'напиток', 'бар', 'кофе', 'чай', 'коктейли', 'коктейль', 'лимонад', 'лимонады',
  'соки', 'сок', 'фреш', 'вино', 'вина', 'пиво', 'алкоголь', 'кальян', 'холодные напитки', 'горячие напитки',
  'içecek', 'içecekler', 'kahve', 'kokteyl', 'meşrubat',
];

const KNOWN_CATEGORY_KEYWORDS = [
  'metbex', 'mətbəx', 'kitchen', 'кухня', 'mutfak',
  'bar', 'бар',
  'seher yemeyi', 'səhər yeməyi', 'səhər yeməkləri', 'breakfast', 'завтрак', 'завтраки', 'kahvaltı',
  'salat', 'salatlar', 'salad', 'salads', 'салат', 'салаты', 'salata',
  'sorba', 'şorba', 'sorbalar', 'şorbalar', 'soup', 'soups', 'суп', 'супы', 'çorba', 'çorbalar',
  'qelyanalti', 'qəlyanaltı', 'qəlyanaltılar', 'soyuq qəlyanaltılar', 'isti qəlyanaltılar',
  'meze', 'məzə', 'məzələr', 'starter', 'starters', 'appetizer', 'appetizers', 'snacks', 'snack', 'закуски', 'закуска', 'холодные закуски', 'горячие закуски',
  'esas yemek', 'əsas yemək', 'əsas yeməklər', 'isti yemek', 'isti yemək', 'isti yeməklər',
  'main', 'mains', 'main course', 'main courses', 'hot dishes', 'entrees', 'горячее', 'горячие блюда', 'основные блюда', 'ana yemek', 'ana yemekler',
  'kabab', 'kabablar', 'manqal', 'mangal', 'qril', 'grill', 'steyk', 'steyklər', 'steak', 'steaks', 'bbq', 'шашлык', 'шашлыки', 'мангал', 'гриль', 'стейк', 'стейки', 'kebap', 'ızgara',
  'milli', 'milli yemekler', 'milli yeməklər', 'plov', 'plovlar', 'sac', 'xemir', 'xəmir', 'xəmir yeməkləri', 'qutab', 'düşbərə', 'xingal', 'xəngəl', 'мучные блюда', 'выпечка',
  'burger', 'burgerlər', 'burgerler', 'burgers', 'sendvic', 'sendviç', 'sandwiches', 'wrap', 'roll', 'rolls', 'tost', 'toast', 'бургеры', 'сэндвичи',
  'pizza', 'pizzalar', 'pizzas', 'пицца', 'pide', 'lahmacun',
  'pasta', 'pastalar', 'makaron', 'spaghetti', 'risotto', 'паста', 'ризотто',
  'susi', 'suşi', 'sushi', 'sashimi', 'set', 'setlər', 'sets', 'суши', 'роллы', 'сеты',
  'baliq', 'balıq', 'deniz mehsullari', 'dəniz məhsulları', 'seafood', 'fish', 'рыба', 'морепродукты',
  'qarnir', 'qarnirlər', 'garnish', 'sides', 'side dishes', 'гарнир', 'гарниры', 'sous', 'souslar', 'sauces', 'соусы',
  'desert', 'desertlər', 'dessert', 'desserts', 'sirniyyat', 'şirniyyat', 'şirniyyatlar', 'sweets', 'cake', 'cakes', 'dondurma', 'ice cream', 'десерт', 'десерты', 'сладости', 'tatlı', 'tatlılar',
  'usaq menyusu', 'uşaq menyusu', 'kids', 'kids menu', 'детское меню',
  'kombo', 'combo', 'biznes lanc', 'biznes lanç', 'business lunch', 'бизнес ланч',
  ...BAR_KEYWORDS,
];

const UMBRELLA_CATEGORY_KEYWORDS = [
  'metbex', 'mətbəx', 'kitchen', 'кухня', 'mutfak',
  'yemekler', 'yeməklər', 'food', 'foods', 'еда', 'блюда',
  'bar', 'бар',
  'ickiler', 'içkilər', 'drinks', 'beverages', 'напитки', 'içecekler',
  'esas yemekler', 'əsas yeməklər', 'main dishes', 'основные блюда',
];

const CULINARY_TRANSLATIONS: Array<{ keys: string[]; az: string; en: string; ru: string }> = [
  { keys: ['metbex', 'mətbəx', 'kitchen', 'кухня', 'mutfak'], az: 'Mətbəx', en: 'Kitchen', ru: 'Кухня' },
  { keys: ['bar', 'бар'], az: 'Bar', en: 'Bar', ru: 'Бар' },
  { keys: ['seher yemeyi', 'səhər yeməyi', 'seher yemekleri', 'səhər yeməkləri', 'breakfast', 'завтрак', 'завтраки', 'kahvalti'], az: 'Səhər yeməkləri', en: 'Breakfast', ru: 'Завтраки' },
  { keys: ['salat', 'salatlar', 'salad', 'salads', 'салат', 'салаты', 'salata', 'salatalar'], az: 'Salatlar', en: 'Salads', ru: 'Салаты' },
  { keys: ['sorba', 'şorba', 'sorbalar', 'şorbalar', 'soup', 'soups', 'суп', 'супы', 'corba', 'çorbalar'], az: 'Şorbalar', en: 'Soups', ru: 'Супы' },
  { keys: ['qelyanalti', 'qəlyanaltı', 'qelyanaltilar', 'qəlyanaltılar', 'appetizers', 'starters', 'snacks', 'закуски'], az: 'Qəlyanaltılar', en: 'Appetizers', ru: 'Закуски' },
  { keys: ['soyuq qelyanaltilar', 'soyuq qəlyanaltılar', 'cold appetizers', 'холодные закуски'], az: 'Soyuq qəlyanaltılar', en: 'Cold Appetizers', ru: 'Холодные закуски' },
  { keys: ['isti qelyanaltilar', 'isti qəlyanaltılar', 'hot appetizers', 'горячие закуски'], az: 'İsti qəlyanaltılar', en: 'Hot Appetizers', ru: 'Горячие закуски' },
  { keys: ['esas yemekler', 'əsas yeməklər', 'main courses', 'mains', 'main dishes', 'основные блюда', 'ana yemekler'], az: 'Əsas yeməklər', en: 'Main Courses', ru: 'Основные блюда' },
  { keys: ['isti yemekler', 'isti yeməklər', 'hot dishes', 'горячие блюда'], az: 'İsti yeməklər', en: 'Hot Dishes', ru: 'Горячие блюда' },
  { keys: ['kabab', 'kabablar', 'manqal', 'mangal', 'qril', 'grill', 'шашлык', 'шашлыки', 'мангал', 'гриль', 'kebaplar'], az: 'Kabablar və Manqal', en: 'Kebabs & Grill', ru: 'Шашлыки и Мангал' },
  { keys: ['steyk', 'steykler', 'steyklər', 'steak', 'steaks', 'стейки'], az: 'Steyklər', en: 'Steaks', ru: 'Стейки' },
  { keys: ['burger', 'burgerler', 'burgerlər', 'burgers', 'бургеры'], az: 'Burgerlər', en: 'Burgers', ru: 'Бургеры' },
  { keys: ['pizza', 'pizzalar', 'pizzas', 'пицца'], az: 'Pizzalar', en: 'Pizzas', ru: 'Пицца' },
  { keys: ['pasta', 'pastalar', 'паста'], az: 'Pastalar', en: 'Pasta', ru: 'Паста' },
  { keys: ['susi', 'suşi', 'sushi', 'суши'], az: 'Suşi', en: 'Sushi', ru: 'Суши' },
  { keys: ['baliq', 'balıq', 'deniz mehsullari', 'dəniz məhsulları', 'seafood', 'fish', 'рыба', 'морепродукты'], az: 'Dəniz məhsulları', en: 'Seafood', ru: 'Морепродукты' },
  { keys: ['qarnir', 'qarnirler', 'qarnirlər', 'sides', 'side dishes', 'гарниры'], az: 'Qarnirlər', en: 'Side Dishes', ru: 'Гарниры' },
  { keys: ['sous', 'souslar', 'sauces', 'соусы'], az: 'Souslar', en: 'Sauces', ru: 'Соусы' },
  { keys: ['desert', 'desertler', 'desertlər', 'dessert', 'desserts', 'sirniyyat', 'şirniyyatlar', 'десерты', 'tatlilar'], az: 'Dessertlər', en: 'Desserts', ru: 'Десерты' },
  { keys: ['icki', 'ickiler', 'içki', 'içkilər', 'drinks', 'beverages', 'напитки', 'icecekler'], az: 'İçkilər', en: 'Drinks', ru: 'Напитки' },
  { keys: ['serin ickiler', 'sərin içkilər', 'soyuq ickiler', 'soyuq içkilər', 'cold drinks', 'soft drinks', 'холодные напитки'], az: 'Sərin içkilər', en: 'Cold Drinks', ru: 'Холодные напитки' },
  { keys: ['isti ickiler', 'isti içkilər', 'hot drinks', 'горячие напитки'], az: 'İsti içkilər', en: 'Hot Drinks', ru: 'Горячие напитки' },
  { keys: ['qehve', 'qəhvə', 'kofe', 'coffee', 'кофе', 'kahve'], az: 'Qəhvə', en: 'Coffee', ru: 'Кофе' },
  { keys: ['cay', 'çay', 'tea', 'чай'], az: 'Çay', en: 'Tea', ru: 'Чай' },
  { keys: ['kokteyl', 'kokteyller', 'kokteyllər', 'cocktails', 'коктейли'], az: 'Kokteyllər', en: 'Cocktails', ru: 'Коктейли' },
  { keys: ['limonad', 'limonadlar', 'lemonades', 'лимонады'], az: 'Limonadlar', en: 'Lemonades', ru: 'Лимонады' },
  { keys: ['serab', 'şərab', 'serablar', 'şərablar', 'wine', 'wines', 'вино', 'вина'], az: 'Şərablar', en: 'Wines', ru: 'Вина' },
  { keys: ['pive', 'pivə', 'piveler', 'pivələr', 'beer', 'beers', 'пиво'], az: 'Pivə', en: 'Beer', ru: 'Пиво' },
  { keys: ['qelyan', 'qəlyan', 'hookah', 'shisha', 'кальян'], az: 'Qəlyan', en: 'Hookah', ru: 'Кальян' },
];

export function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ё/g, 'е')
    .replace(/[^a-z0-9а-я\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyGroup(text: string): 'kitchen' | 'bar' {
  const norm = normalizeKey(text);
  const padded = ` ${norm} `;
  for (const kw of BAR_KEYWORDS) {
    const clean = normalizeKey(kw);
    if (!clean) continue;
    if (clean.length <= 3) {
      if (padded.includes(` ${clean} `)) return 'bar';
    } else if (norm.includes(clean)) {
      return 'bar';
    }
  }
  return 'kitchen';
}

function isKnownCategoryName(text: string): boolean {
  const norm = normalizeKey(text);
  if (!norm || norm.length > 65) return false;
  const words = norm.split(' ');
  if (words.length > 5) return false;
  for (const kw of KNOWN_CATEGORY_KEYWORDS) {
    const clean = normalizeKey(kw);
    if (!clean) continue;
    if (norm === clean || (clean.length >= 4 && norm.includes(clean))) {
      return true;
    }
  }
  return false;
}

function isUmbrellaCategoryName(text: string): boolean {
  const norm = normalizeKey(text);
  return UMBRELLA_CATEGORY_KEYWORDS.some((kw) => {
    const clean = normalizeKey(kw);
    return norm === clean || norm.startsWith(`${clean} `);
  });
}

export function detectLanguageFromText(text: string): 'az' | 'en' | 'ru' | 'mixed' {
  const azChars = (text.match(/[əƏğĞşŞçÇöÖüÜıİ]/g) ?? []).length;
  const cyrillicChars = (text.match(/[а-яА-ЯёЁ]/g) ?? []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) ?? []).length;

  const hasAz = azChars >= 3;
  const hasRu = cyrillicChars >= 8;
  const hasEn = !hasAz && latinChars >= 12 && cyrillicChars < 5;

  if ((hasAz && hasRu) || (hasRu && latinChars > 40)) return 'mixed';
  if (hasAz) return 'az';
  if (hasRu) return 'ru';
  if (hasEn) return 'en';
  return 'az';
}

function localizeText(
  text: string,
  autoTranslate: boolean,
  maxLen: number,
  isCategory = false,
): { az: string; en: string; ru: string } {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  if (!clean) return { az: '', en: '', ru: '' };

  if (autoTranslate && isCategory) {
    const norm = normalizeKey(clean);
    const match = CULINARY_TRANSLATIONS.find((entry) => entry.keys.includes(norm));
    if (match) {
      return {
        az: match.az.slice(0, maxLen),
        en: match.en.slice(0, maxLen),
        ru: match.ru.slice(0, maxLen),
      };
    }
  }

  return { az: clean, en: clean, ru: clean };
}

function isSummaryOrTotalRow(text: string): boolean {
  const norm = normalizeKey(text);
  return /^(cemi|umumi|toplam|yekun|total|subtotal|grand total|sum|итого|всего|сумма|общая сумма)$/.test(norm);
}

export function isNoiseLine(text: string, allowShortDish = false): boolean {
  const t = text.trim();
  if (!t) return true;
  if (!allowShortDish && t.length < 2) return true;
  // Pure punctuation, dashes, or standalone numbers (serial numbers / page numbers)
  if (/^[\d\s./\-–—•·*_=|~№#]+$/.test(t)) return true;
  if (/^(page|səhifə|sehife|стр\.?|страница)\s*\d+/i.test(t)) return true;
  if (isSummaryOrTotalRow(t)) return true;
  // URLs, emails, Instagram handles, 8+ digit phone numbers, Wi-Fi passwords
  if (/(https?:\/\/|www\.|@[a-z0-9_.]{3,}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\+?\d[\d\s\-()]{8,}\d|\bwi-?fi\b|\bparol\b|\bpassword\b)/i.test(t)) {
    return true;
  }
  // Standalone MENU cover banner
  if (/^(menu|menyu|меню|food menu|drink menu|bar menu|qr menu|price list|qiymət cədvəli|прайс[- ]?лист)$/i.test(t)) {
    return true;
  }
  // Generic currency disclaimer footers
  if (/^(bütün qiymətlər|all prices|все цены|qiymətlər azn|prices are in|цены указаны|xidmət haqqı|service charge)/i.test(t)) {
    return true;
  }
  return false;
}

const PORTION_RE =
  /\b(\d+(?:[.,]\d+)?(?:\s*[-/]\s*\d+(?:[.,]\d+)?)?\s*(?:qram|qr|q|kq|kg|gr|g|ml|lt|l|sm|cm|ədəd|eded|əd|pcs|pc|pors|porsiya|шт|гр|г|кг|мл|л|см)\.?)\b/i;

function extractPortion(text: string): { portion: string; remainder: string } {
  const match = text.match(PORTION_RE);
  if (!match) return { portion: '', remainder: text.trim() };
  const portion = match[1].replace(/\s+/g, ' ').trim().slice(0, 40);
  const remainder = text
    .replace(match[0], ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\[\s*\]/g, '')
    .replace(/[\s,/\-–—·•|]+$/, '')
    .replace(/^[\s,/\-–—·•|]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { portion, remainder };
}

function parseNumericPrice(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.').replace(/,-$/, '');
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val < 0 || val > 100000) return 0;
  return Math.round(val * 100) / 100;
}

// Explicit currency price (e.g. "14.50 AZN", "14,50 ₼", "AZN 14", "14,-", "14 manat", "14m", "$12.50")
const CURRENCY_PRICE_RE =
  /(?:(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:azn|₼|manat|man\.?|m\b|usd|eur|rub|tl|₽|€|\$|,-)|(?:azn|₼|\$|€|£|₽)\s*(\d{1,5}(?:[.,]\d{1,2})?))/gi;

// Trailing bare numeric price separated by whitespace, dots, dash, or slash
const TRAILING_PRICE_RE =
  /^(.+?)(?:\s*[.…·•\-–—|]+\s*|\s{2,}|\s+)(\d{1,5}(?:[.,]\d{1,2})?)(?:\s*(?:azn|₼|manat|man\.?|m\.?|₽|€|\$|,-))?$/i;

// Standalone price line / cell (e.g. "12.50 AZN", "12 ₼", "14.00", "14,-", "AZN 12", "250 q - 14 AZN")
const STANDALONE_PRICE_RE =
  /^(?:(\d+(?:[.,]\d+)?\s*(?:qram|qr|q|kq|kg|gr|g|ml|lt|l|sm|cm|ədəd|eded|əd|pcs|шт|гр|г|мл|л)\.?)\s*[\s·•\-–—/|]+)?(?:(?:azn|₼|[$€£₽])\s*)?(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:azn|₼|manat|man\.?|m\.?|usd|eur|rub|tl|₽|€|\$|,-)?$/i;

// Multi-size patterns like "25 sm - 12 / 32 sm - 17" or "S 5 / M 7 / L 9" or "Kiçik 6 AZN / Böyük 9 AZN"
const MULTI_SIZE_PART_RE =
  /([A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё0-9][A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё0-9\s.]{0,22}?)\s*[-–—:=]?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:azn|₼|manat|m\.?|₽|€|\$|,-)?$/i;

interface ExtractedLinePrice {
  namePart: string;
  price: number;
  portion: string;
  hasSizes: boolean;
  sizes: Array<{ label: string; price: number }>;
}

function parseMultiSizeList(rawGroup: string): Array<{ label: string; price: number }> | null {
  if (!/[\/|]/.test(rawGroup)) return null;
  const parts = rawGroup
    .split(/[\/|]/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length < 2 || parts.length > 6) return null;

  const sizes: Array<{ label: string; price: number }> = [];
  for (const part of parts) {
    const m = part.match(MULTI_SIZE_PART_RE);
    if (!m) return null;
    const label = m[1].replace(/[-–—:=]+$/, '').trim();
    const price = parseNumericPrice(m[2]);
    if (!label || !/[A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]/.test(label) || price <= 0) return null;
    sizes.push({ label: label.slice(0, 50), price });
  }

  return sizes.length >= 2 ? sizes : null;
}

function tryExtractMultiSizes(line: string, segments: string[] = []): ExtractedLinePrice | null {
  if (segments.length >= 2) {
    const lastSeg = segments[segments.length - 1].replace(/^\(|\)$/g, '').trim();
    const segSizes = parseMultiSizeList(lastSeg);
    if (segSizes) {
      const prefix = segments.slice(0, -1).join(' ').replace(/[:–—-]+$/, '').trim();
      if (prefix.length >= 2) {
        return {
          namePart: prefix,
          price: Math.min(...segSizes.map((s) => s.price)),
          portion: '',
          hasSizes: true,
          sizes: segSizes,
        };
      }
    }
  }

  const delimMatch = line.match(/^(.+?)(?:\s*\(|\s*:\s*|\s{2,})(.+?)\)?$/);
  if (!delimMatch) return null;
  const prefixName = delimMatch[1].replace(/[:–—-]+$/, '').trim();
  const candidateGroup = delimMatch[2].replace(/\)$/, '').trim();
  const sizes = parseMultiSizeList(candidateGroup);

  if (!sizes || !prefixName || prefixName.length < 2) return null;

  return {
    namePart: prefixName,
    price: Math.min(...sizes.map((s) => s.price)),
    portion: '',
    hasSizes: true,
    sizes,
  };
}

function extractPriceFromLine(line: string, segments: string[]): ExtractedLinePrice | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  const multi = tryExtractMultiSizes(trimmed, segments);
  if (multi) return multi;

  if (segments.length >= 2) {
    const lastSeg = segments[segments.length - 1].trim();
    const standMatch = lastSeg.match(STANDALONE_PRICE_RE);
    if (standMatch) {
      const priceVal = parseNumericPrice(standMatch[2]);
      if (priceVal >= 0 && !(priceVal >= 1900 && priceVal <= 2100 && !/[.,]|azn|₼|manat/i.test(lastSeg))) {
        const leftJoined = segments.slice(0, -1).join(' ').trim();
        const { portion: extractedPortion, remainder } = extractPortion(leftJoined);
        const finalPortion = standMatch[1]?.trim() || extractedPortion;
        if (remainder.length >= 2) {
          return {
            namePart: remainder,
            price: priceVal,
            portion: finalPortion,
            hasSizes: false,
            sizes: [],
          };
        }
      }
    }
  }

  const currencyMatches = Array.from(trimmed.matchAll(CURRENCY_PRICE_RE));
  if (currencyMatches.length === 1) {
    const m = currencyMatches[0];
    const numStr = m[1] || m[2];
    const priceVal = parseNumericPrice(numStr);
    const matchIndex = m.index ?? 0;
    const before = trimmed.slice(0, matchIndex).replace(/[\s.…·•\-–—:|/]+$/, '').trim();
    const after = trimmed.slice(matchIndex + m[0].length).replace(/^[\s.…·•\-–—:|/]+/, '').trim();
    if (priceVal >= 0 && before.length >= 2) {
      const combined = after && after.length <= 24 ? `${before} ${after}` : before;
      const { portion, remainder } = extractPortion(combined);
      if (remainder.length >= 2) {
        return {
          namePart: remainder,
          price: priceVal,
          portion,
          hasSizes: false,
          sizes: [],
        };
      }
    }
  }

  const trailMatch = trimmed.match(TRAILING_PRICE_RE);
  if (trailMatch) {
    const rawName = trailMatch[1].replace(/[\s.…·•\-–—:|/]+$/, '').trim();
    const numRaw = trailMatch[2];
    const priceVal = parseNumericPrice(numRaw);
    const looksLikeYear = priceVal >= 1900 && priceVal <= 2100 && !/[.,]/.test(numRaw);
    const looksLikeSectionNum = /^(bölmə|bolme|section|part|menu|menyu|page|səhifə|№|#)/i.test(rawName);
    if (rawName.length >= 2 && priceVal > 0 && !looksLikeYear && !looksLikeSectionNum) {
      const { portion, remainder } = extractPortion(rawName);
      if (remainder.length >= 2) {
        return {
          namePart: remainder,
          price: priceVal,
          portion,
          hasSizes: false,
          sizes: [],
        };
      }
    }
  }

  return null;
}

// ─── Universal Header & Statistical Column Detection ────────────────────────

function matchHeaderCellRole(cell: string): SpreadsheetColumnRole | null {
  const norm = normalizeKey(cell);
  if (!norm || norm.length > 52) return null;

  // Explicitly ignore serial number / barcode / SKU / stock columns
  if (/^(no|nr|num|sira|sira nomresi|kod|code|sku|artikul|barkod|barcode|id|артикул|код|штрихкод|номер|п п)$/.test(norm)) {
    return 'ignore';
  }

  // Language-specific Name columns (e.g. "Ad (EN)", "Məhsul RU", "Name AZ", "Название EN")
  const hasEnTag = /(^|\s)(en|eng|english|ing|ingilis|англ|английский)(\s|$)/i.test(norm);
  const hasRuTag = /(^|\s)(ru|rus|russian|рус|русский)(\s|$)/i.test(norm);
  const hasAzTag = /(^|\s)(az|aze|azeri|azerbaijani|azerbaycan|аз|азерб)(\s|$)/i.test(norm);

  const isDescWord = /(tesvir|terkib|inqred|aciqlama|qeyd|desc|description|ingredients|notes|info|состав|описан|ингред|примеч|içindekiler|açıklama)/i.test(norm);
  if (isDescWord) {
    if (hasEnTag) return 'descEn';
    if (hasRuTag) return 'descRu';
    return 'descAz';
  }

  if (/(alt[\s-]*papka|alt[\s-]*kateqor|alt[\s-]*bolme|alt[\s-]*qrup|sub[\s-]*cat|sub[\s-]*folder|sub[\s-]*group|подкатегор|подраздел|подгрупп|alt kategori)/i.test(norm)) {
    return 'subCategory';
  }

  if (/(papka|kateqor|bolme|category|folder|section|department|категор|раздел|группа|отдел|kategori|bölüm)/i.test(norm)) {
    // Watch out for "Bölmə (mətbəx/bar)" -> group!
    if (/(metbex|bar|kitchen|кухня|tip|type|نوع)/i.test(norm)) {
      return 'group';
    }
    return 'category';
  }

  if (/(metbex|kitchen|кухня|\bbar\b|\bgroup\b|\bqrup\b|\btip\b|\btype\b|тип|цех|станция)/i.test(norm)) {
    return 'group';
  }

  if (/(qiymet|mebleg|satis|price|cost|amount|rate|azn|manat|fiyat|tutar|цена|стоимост|сумма|прайс)/i.test(norm)) {
    return 'price';
  }

  if (/(porsiy|ceki|hecm|qram|olcu|miqdar|portion|weight|size|volume|gram|unit|выход|вес|порц|объем|грамм|размер|ед изм|porsiyon|gramaj)/i.test(norm)) {
    return 'portion';
  }

  const isNameWord = /(mehsul|yemek|icki|cesid|pozisiya|malin adi|mal|menyu|menu|item|dish|product|title|name|urun|блюдо|назван|позиц|товар|наименован|меню|продукт|\bad\b|\badi\b)/i.test(norm);
  if (isNameWord) {
    if (hasEnTag) return 'nameEn';
    if (hasRuTag) return 'nameRu';
    return 'nameAz';
  }

  // Standalone language columns like "AZ" | "EN" | "RU"
  if (hasAzTag && norm.split(' ').length <= 2) return 'nameAz';
  if (hasEnTag && norm.split(' ').length <= 2) return 'nameEn';
  if (hasRuTag && norm.split(' ').length <= 2) return 'nameRu';

  return null;
}

function isPureSerialOrCodeColumn(values: string[]): boolean {
  if (values.length < 3) return false;
  let seqCount = 0;
  let codeLikeCount = 0;
  let prevNum = -Infinity;
  let increasingSteps = 0;

  for (const v of values) {
    const trimmed = v.trim();
    if (/^\d{1,5}$/.test(trimmed)) {
      const n = Number(trimmed);
      seqCount += 1;
      if (n === prevNum + 1) increasingSteps += 1;
      prevNum = n;
    } else if (/^(?:[A-Z]{1,4}[-_]?\d{2,}|\d{5,}|0\d{2,})$/i.test(trimmed)) {
      codeLikeCount += 1;
    }
  }

  // Strictly sequential 1, 2, 3, 4...
  if (seqCount / values.length >= 0.8 && increasingSteps >= Math.max(2, Math.floor(values.length * 0.55))) {
    return true;
  }
  // Mostly long numeric codes / SKUs / zero-padded barcodes
  if (codeLikeCount / values.length >= 0.7) {
    return true;
  }
  return false;
}

function looksLikePriceCell(v: string): boolean {
  const t = v.trim();
  if (!t) return false;
  if (parseMultiSizeList(t)) return true;
  const m = t.match(STANDALONE_PRICE_RE);
  if (!m) return false;
  const num = parseNumericPrice(m[2]);
  // Reject likely years (1900..2100) without decimal/currency
  if (num >= 1900 && num <= 2100 && !/[.,]|azn|₼|manat|€|\$|₽/i.test(t)) return false;
  // Reject 6+ digit IDs
  if (num >= 50000 && !/[.,]|azn|₼/i.test(t)) return false;
  return true;
}

function looksLikePortionCell(v: string): boolean {
  const t = v.trim();
  if (!t || t.length > 35) return false;
  const { portion, remainder } = extractPortion(t);
  return Boolean(portion) && remainder.length <= 6;
}

function looksLikeGroupCell(v: string): boolean {
  const norm = normalizeKey(v);
  return /^(metbex|bar|kitchen|drink|drinks|icki|ickiler|кухня|бар|напитки|mutfak)$/.test(norm);
}

function detectColumnScript(values: string[]): 'az' | 'ru' | 'en' | 'other' {
  const sample = values.join(' ');
  const az = (sample.match(/[əƏğĞşŞçÇöÖüÜıİ]/g) ?? []).length;
  const ru = (sample.match(/[а-яА-ЯёЁ]/g) ?? []).length;
  const lat = (sample.match(/[a-zA-Z]/g) ?? []).length;
  if (ru >= 6 && ru > lat * 0.5) return 'ru';
  if (az >= 2) return 'az';
  if (lat >= 6) return 'en';
  return 'other';
}

/**
 * Universally infers header row + column roles for ANY spreadsheet (with headers,
 * without headers, POS/1C/iiko/R-Keeper/Poster exports, multi-language columns).
 * Guarantees a product name column is ALWAYS identified whenever text data exists.
 */
export function detectSheetColumnMapping(rows: string[][]): SpreadsheetColumnMapping {
  const maxCols = Math.min(20, rows.reduce((m, r) => Math.max(m, r.length), 0));
  if (maxCols === 0) {
    return { headerRowIndex: -1, columns: [] };
  }

  // Stage 1: Scan first 20 rows for the strongest keyword header row
  let bestHeaderIdx = -1;
  let bestHeaderRoles: SpreadsheetColumnRole[] = [];
  let bestHeaderScore = 0;

  for (let i = 0; i < Math.min(rows.length, 20); i += 1) {
    const row = rows[i];
    const nonEmpty = row.filter(Boolean);
    if (nonEmpty.length < 2) continue;

    // A header row shouldn't be mostly numeric prices
    const numericCells = nonEmpty.filter((c) => /^\d+(?:[.,]\d+)?$/.test(c.trim())).length;
    if (numericCells / nonEmpty.length > 0.4) continue;

    const roles: SpreadsheetColumnRole[] = Array(maxCols).fill('ignore');
    const usedRoles = new Set<SpreadsheetColumnRole>();
    let matched = 0;
    let score = 0;

    for (let c = 0; c < Math.min(row.length, maxCols); c += 1) {
      const role = matchHeaderCellRole(row[c] ?? '');
      if (role === 'ignore') {
        roles[c] = 'ignore';
        score += 0.4; // Recognizing "№" or "Kod" is mild positive header signal
      } else if (role && !usedRoles.has(role)) {
        roles[c] = role;
        usedRoles.add(role);
        matched += 1;
        score += role === 'nameAz' || role === 'price' ? 2.5 : 1.8;
      }
    }

    // Require at least 2 meaningful recognized header columns (or 1 name/price + 1 ignore like "№ | Məhsul | Qiymət")
    if (matched >= 2 && score > bestHeaderScore) {
      bestHeaderScore = score;
      bestHeaderIdx = i;
      bestHeaderRoles = roles;
    }
  }

  const columns: SpreadsheetColumnRole[] =
    bestHeaderIdx >= 0 ? [...bestHeaderRoles] : Array(maxCols).fill('ignore');
  const dataStart = bestHeaderIdx >= 0 ? bestHeaderIdx + 1 : 0;

  // Gather sample data rows (skipping 1-cell section divider rows)
  const sampleRows = rows
    .slice(dataStart, dataStart + 100)
    .filter((r) => r.filter(Boolean).length >= 2 || maxCols === 1);

  if (sampleRows.length === 0) {
    // Fallback if every row only has 1 populated cell
    if (!columns.includes('nameAz') && maxCols >= 1) {
      columns[0] = 'nameAz';
    }
    return { headerRowIndex: bestHeaderIdx, columns };
  }

  // Stage 2: Statistical profiling of every column to fill missing roles (especially nameAz & price!)
  interface ColStats {
    idx: number;
    values: string[];
    fillRate: number;
    priceRate: number;
    portionRate: number;
    groupRate: number;
    isSerialOrCode: boolean;
    alphaRate: number;
    avgLen: number;
    uniqueRatio: number;
    knownCatRate: number;
    commaRate: number;
    script: 'az' | 'ru' | 'en' | 'other';
  }

  const stats: ColStats[] = [];
  for (let c = 0; c < maxCols; c += 1) {
    const vals = sampleRows.map((r) => (r[c] ?? '').trim()).filter(Boolean);
    const fillRate = vals.length / sampleRows.length;
    if (vals.length === 0) {
      stats.push({
        idx: c,
        values: [],
        fillRate: 0,
        priceRate: 0,
        portionRate: 0,
        groupRate: 0,
        isSerialOrCode: false,
        alphaRate: 0,
        avgLen: 0,
        uniqueRatio: 0,
        knownCatRate: 0,
        commaRate: 0,
        script: 'other',
      });
      continue;
    }

    const isSerialOrCode = isPureSerialOrCodeColumn(vals);
    const priceRate = isSerialOrCode
      ? 0
      : vals.filter((v) => looksLikePriceCell(v)).length / vals.length;
    const portionRate = vals.filter((v) => looksLikePortionCell(v)).length / vals.length;
    const groupRate = vals.filter((v) => looksLikeGroupCell(v)).length / vals.length;
    const alphaRate =
      vals.filter((v) => /[A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]{2,}/.test(v) && !looksLikePriceCell(v)).length /
      vals.length;
    const avgLen = vals.reduce((s, v) => s + v.length, 0) / vals.length;
    const uniqueCount = new Set(vals.map((v) => normalizeKey(v))).size;
    const uniqueRatio = uniqueCount / vals.length;
    const knownCatRate = vals.filter((v) => isKnownCategoryName(v)).length / vals.length;
    const commaRate = vals.filter((v) => (v.match(/,/g) ?? []).length >= 2).length / vals.length;

    stats.push({
      idx: c,
      values: vals,
      fillRate,
      priceRate,
      portionRate,
      groupRate,
      isSerialOrCode,
      alphaRate,
      avgLen,
      uniqueRatio,
      knownCatRate,
      commaRate,
      script: detectColumnScript(vals),
    });
  }

  const hasRole = (role: SpreadsheetColumnRole) => columns.includes(role);

  // 2a. Infer Price column if not already detected by header
  if (!hasRole('price')) {
    const priceCandidates = stats
      .filter((s) => columns[s.idx] === 'ignore' && !s.isSerialOrCode && s.values.length > 0 && s.priceRate >= 0.55)
      .sort((a, b) => b.priceRate * b.fillRate - a.priceRate * a.fillRate);
    if (priceCandidates.length > 0) {
      columns[priceCandidates[0].idx] = 'price';
    }
  }

  // 2b. Infer Group (mətbəx/bar) column if not already detected
  if (!hasRole('group')) {
    const groupCand = stats.find(
      (s) => columns[s.idx] === 'ignore' && s.values.length > 0 && s.groupRate >= 0.65,
    );
    if (groupCand) {
      columns[groupCand.idx] = 'group';
    }
  }

  // 2c. Infer Portion column if not already detected
  if (!hasRole('portion')) {
    const portionCand = stats.find(
      (s) => columns[s.idx] === 'ignore' && s.values.length > 0 && s.portionRate >= 0.55,
    );
    if (portionCand) {
      columns[portionCand.idx] = 'portion';
    }
  }

  // 2d. Infer Product Name column (CRITICAL: ensures we NEVER skip all rows due to missing nameIdx!)
  if (!hasRole('nameAz') && !hasRole('nameEn') && !hasRole('nameRu')) {
    const textCandidates = stats
      .filter(
        (s) =>
          columns[s.idx] === 'ignore' &&
          !s.isSerialOrCode &&
          s.values.length > 0 &&
          s.alphaRate >= 0.45 &&
          s.priceRate < 0.5,
      )
      .map((s) => {
        // Product names are typically high-cardinality, medium length (4..55 chars), high fill rate, low comma density
        const lenScore = s.avgLen >= 3 && s.avgLen <= 55 ? 2.0 : s.avgLen <= 95 ? 1.0 : 0.3;
        const uniquenessScore = s.uniqueRatio * 3.0;
        const fillScore = s.fillRate * 2.5;
        const commaPenalty = s.commaRate * 2.0;
        const knownCatPenalty = s.knownCatRate > 0.6 && s.uniqueRatio < 0.45 ? 2.5 : 0;
        return {
          stat: s,
          score: lenScore + uniquenessScore + fillScore - commaPenalty - knownCatPenalty,
        };
      })
      .sort((a, b) => b.score - a.score);

    if (textCandidates.length > 0) {
      columns[textCandidates[0].stat.idx] = 'nameAz';
    } else {
      // Ultimate fallback: pick the unassigned non-serial column with highest fill rate
      const fallbackCol = stats
        .filter((s) => columns[s.idx] === 'ignore' && !s.isSerialOrCode && s.values.length > 0)
        .sort((a, b) => b.fillRate - a.fillRate)[0];
      if (fallbackCol) {
        columns[fallbackCol.idx] = 'nameAz';
      }
    }
  }

  // 2e. Infer Category column from remaining unassigned repeating text columns (when >= 2 text cols exist)
  if (!hasRole('category')) {
    const catCandidates = stats
      .filter(
        (s) =>
          columns[s.idx] === 'ignore' &&
          !s.isSerialOrCode &&
          s.values.length >= 2 &&
          s.alphaRate >= 0.6 &&
          s.priceRate < 0.3 &&
          s.avgLen <= 45 &&
          (s.uniqueRatio <= 0.55 || s.knownCatRate >= 0.5),
      )
      .sort((a, b) => (b.knownCatRate + (1 - b.uniqueRatio)) - (a.knownCatRate + (1 - a.uniqueRatio)));
    if (catCandidates.length > 0) {
      columns[catCandidates[0].idx] = 'category';
    }
  }

  // 2f. Infer secondary language Name columns (EN / RU) or Description column from remaining text columns
  const remainingText = stats.filter(
    (s) =>
      columns[s.idx] === 'ignore' &&
      !s.isSerialOrCode &&
      s.values.length > 0 &&
      s.alphaRate >= 0.5 &&
      s.priceRate < 0.3,
  );
  const nameAzIdx = columns.indexOf('nameAz');
  const nameAzStat = nameAzIdx >= 0 ? stats[nameAzIdx] : null;

  for (const cand of remainingText) {
    // If same-ish length & high uniqueness as nameAz but different script -> multilingual name column!
    if (
      nameAzStat &&
      cand.uniqueRatio >= 0.55 &&
      cand.avgLen <= 65 &&
      cand.commaRate < 0.25 &&
      cand.script !== nameAzStat.script
    ) {
      if (cand.script === 'ru' && !hasRole('nameRu')) {
        columns[cand.idx] = 'nameRu';
        continue;
      }
      if (cand.script === 'en' && !hasRole('nameEn')) {
        columns[cand.idx] = 'nameEn';
        continue;
      }
    }
    // Longer / ingredient-heavy text column -> description
    if (!hasRole('descAz') && (cand.avgLen >= 18 || cand.commaRate >= 0.2 || cand.fillRate >= 0.2)) {
      columns[cand.idx] = 'descAz';
    }
  }

  return { headerRowIndex: bestHeaderIdx, columns };
}

/**
 * If a spreadsheet puts two independent menus side-by-side separated by a blank column
 * (e.g. Col A-B = Food & Price, Col C = blank, Col D-E = Drinks & Price), split them vertically.
 */
function normalizeSideBySideBlocks(rows: string[][]): string[][] {
  if (rows.length < 4) return rows;
  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  if (maxCols < 5 || maxCols > 14) return rows;

  // Find a completely empty column in the middle
  for (let splitCol = 2; splitCol <= maxCols - 3; splitCol += 1) {
    const isEmptyDivider = rows.every((r) => !(r[splitCol] ?? '').trim());
    if (!isEmptyDivider) continue;

    const leftRows = rows.map((r) => r.slice(0, splitCol)).filter((r) => r.some(Boolean));
    const rightRows = rows.map((r) => r.slice(splitCol + 1)).filter((r) => r.some(Boolean));
    if (leftRows.length < 3 || rightRows.length < 3) continue;

    const leftPriceRows = leftRows.filter((r) => r.some((c) => looksLikePriceCell(c))).length;
    const rightPriceRows = rightRows.filter((r) => r.some((c) => looksLikePriceCell(c))).length;
    if (leftPriceRows >= 2 && rightPriceRows >= 2) {
      return [...leftRows, ...rightRows];
    }
  }

  return rows;
}

function isGenericSheetName(name: string): boolean {
  const norm = normalizeKey(name);
  return !norm || /^(sheet\s*\d*|vereq\s*\d*|list\s*\d*|лист\s*\d*|sayfa\s*\d*|menyu|menu|меню|menyu csv|csv|data|table\s*\d*)$/.test(norm);
}

/**
 * Universal tabular menu parser supporting ANY Excel/CSV/table-PDF structure:
 * - Multi-sheet workbooks (each sheet becomes a folder when multi-sheet or named)
 * - Separate AZ / EN / RU name & description columns
 * - Automatic header + statistical column inference (or user-provided customMappings)
 * - Preserves priceless product rows with 0 AZN
 */
export function parseTabularRowsLocally(params: {
  sheets: Array<{ sheetName: string; rows: string[][] }>;
  fileName: string;
  fileType: 'excel' | 'pdf';
  autoTranslate: boolean;
  extraWarnings?: string[];
  customMappings?: Array<SpreadsheetColumnMapping | null>;
  useSheetNameAsFolder?: boolean;
  includeSpreadsheetPreview?: boolean;
}): ParsedMenuResponse {
  const categories: ImportDraftCategory[] = [];
  const items: ImportDraftItem[] = [];
  const warnings: string[] = [...(params.extraWarnings ?? [])];
  const catLookup = new Map<string, string>(); // `${parentTempId}::${normName}` -> tempId

  const ensureCategory = (
    rawName: string,
    parentTempId: string,
    explicitGroup?: string,
  ): string => {
    const clean = rawName
      .replace(/^[\d.\-)•·–—*#]+\s*/, '')
      .replace(/[:–—-]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
    if (!clean) return '';

    // Avoid duplicating a child folder with the exact same name as its parent
    if (parentTempId) {
      const parentObj = categories.find((c) => c.tempId === parentTempId);
      if (parentObj && normalizeKey(parentObj.name.az) === normalizeKey(clean)) {
        return parentTempId;
      }
    }

    const key = `${parentTempId}::${normalizeKey(clean)}`;
    const existing = catLookup.get(key);
    if (existing) return existing;

    const parentCat = parentTempId ? categories.find((c) => c.tempId === parentTempId) : undefined;
    const tempId = `cat_${categories.length + 1}`;
    const group: 'kitchen' | 'bar' =
      explicitGroup && /bar|içki|icki|drink|бар|напит/i.test(explicitGroup)
        ? 'bar'
        : explicitGroup && /mətbəx|metbex|kitchen|кухн/i.test(explicitGroup)
          ? 'kitchen'
          : classifyGroup(clean) === 'bar' || parentCat?.group === 'bar'
            ? 'bar'
            : 'kitchen';

    categories.push({
      tempId,
      parentTempId,
      group,
      name: localizeText(clean, params.autoTranslate, 100, true),
      included: true,
    });
    catLookup.set(key, tempId);
    return tempId;
  };

  const cleanedSheets = params.sheets
    .map((sheet) => {
      const rawClean = sheet.rows
        .map((r) => r.map((c) => String(c ?? '').replace(/\s+/g, ' ').trim()))
        .filter((r) => r.some((c) => c !== ''));
      return {
        sheetName: (sheet.sheetName || 'Menyu').trim(),
        rows: normalizeSideBySideBlocks(rawClean),
      };
    })
    .filter((s) => s.rows.length > 0);

  const isMultiSheet = cleanedSheets.length > 1;
  const useSheetNameAsFolder = params.useSheetNameAsFolder ?? isMultiSheet;
  const previewSheets: RawSpreadsheetSheet[] = [];

  let allTextSample = '';
  let missingPriceCount = 0;

  for (let sIdx = 0; sIdx < cleanedSheets.length; sIdx += 1) {
    const sheet = cleanedSheets[sIdx];
    const autoMapping = detectSheetColumnMapping(sheet.rows);
    const activeMapping = params.customMappings?.[sIdx] ?? autoMapping;

    if (params.includeSpreadsheetPreview) {
      previewSheets.push({
        sheetName: sheet.sheetName,
        rows: sheet.rows.slice(0, 450),
        autoMapping,
      });
    }

    const colIndices = {
      category: activeMapping.columns.indexOf('category'),
      subCategory: activeMapping.columns.indexOf('subCategory'),
      group: activeMapping.columns.indexOf('group'),
      nameAz: activeMapping.columns.indexOf('nameAz'),
      nameEn: activeMapping.columns.indexOf('nameEn'),
      nameRu: activeMapping.columns.indexOf('nameRu'),
      price: activeMapping.columns.indexOf('price'),
      portion: activeMapping.columns.indexOf('portion'),
      descAz: activeMapping.columns.indexOf('descAz'),
      descEn: activeMapping.columns.indexOf('descEn'),
      descRu: activeMapping.columns.indexOf('descRu'),
    };

    const hasAnyNameCol =
      colIndices.nameAz >= 0 || colIndices.nameEn >= 0 || colIndices.nameRu >= 0;

    // Sheet folder name: ALWAYS create per-sheet folder when multi-sheet (or when explicitly non-generic)
    const sheetFolderName =
      useSheetNameAsFolder
        ? sheet.sheetName || `Vərəq ${sIdx + 1}`
        : !isGenericSheetName(sheet.sheetName)
          ? sheet.sheetName
          : '';

    const sheetRootCatId = sheetFolderName ? ensureCategory(sheetFolderName, '') : '';
    let currentRootCatId = sheetRootCatId;
    let currentSubCatId = '';

    const dataStart = activeMapping.headerRowIndex >= 0 ? activeMapping.headerRowIndex + 1 : 0;

    if (hasAnyNameCol) {
      for (let r = dataStart; r < sheet.rows.length; r += 1) {
        const row = sheet.rows[r];
        const nonEmpty = row.filter(Boolean);
        if (nonEmpty.length === 0) continue;

        const rawGroup = colIndices.group >= 0 ? (row[colIndices.group] ?? '') : '';
        const rawCat = colIndices.category >= 0 ? (row[colIndices.category] ?? '') : '';
        const rawSub = colIndices.subCategory >= 0 ? (row[colIndices.subCategory] ?? '') : '';
        const rawNameAz = colIndices.nameAz >= 0 ? (row[colIndices.nameAz] ?? '') : '';
        const rawNameEn = colIndices.nameEn >= 0 ? (row[colIndices.nameEn] ?? '') : '';
        const rawNameRu = colIndices.nameRu >= 0 ? (row[colIndices.nameRu] ?? '') : '';
        const rawPriceStr = colIndices.price >= 0 ? (row[colIndices.price] ?? '') : '';
        const rawPortion = colIndices.portion >= 0 ? (row[colIndices.portion] ?? '') : '';
        const rawDescAz = colIndices.descAz >= 0 ? (row[colIndices.descAz] ?? '') : '';
        const rawDescEn = colIndices.descEn >= 0 ? (row[colIndices.descEn] ?? '') : '';
        const rawDescRu = colIndices.descRu >= 0 ? (row[colIndices.descRu] ?? '') : '';

        const primaryName = rawNameAz || rawNameEn || rawNameRu;
        allTextSample += ` ${rawCat} ${rawSub} ${primaryName} ${rawDescAz || rawDescEn || rawDescRu}`;

        // Skip repeated header rows embedded inside long spreadsheets
        if (activeMapping.headerRowIndex >= 0 && r > activeMapping.headerRowIndex) {
          const headerRow = sheet.rows[activeMapping.headerRowIndex];
          if (
            headerRow &&
            primaryName &&
            colIndices.nameAz >= 0 &&
            normalizeKey(primaryName) === normalizeKey(headerRow[colIndices.nameAz] ?? '')
          ) {
            continue;
          }
        }

        // Section divider row inside a sheet: ONLY 1 populated cell and no price,
        // AND followed by actual items AND visually/semantically a heading (so priceless product rows stay as 0 AZN items!)
        if (nonEmpty.length === 1 && !rawPriceStr && !isNoiseLine(nonEmpty[0])) {
          const dividerText = nonEmpty[0];
          const nextNonEmptyRow = sheet.rows
            .slice(r + 1, r + 4)
            .find((nr) => nr.some((c) => c.trim().length > 0));
          const nextHasPricedOrMultiCell = Boolean(
            nextNonEmptyRow &&
              (nextNonEmptyRow.filter((c) => c.trim().length > 0).length >= 2 ||
                (colIndices.price >= 0 && Boolean((nextNonEmptyRow[colIndices.price] ?? '').trim()))),
          );
          const prevRowEmpty =
            r === dataStart || (sheet.rows[r - 1]?.every((c) => !c.trim()) ?? false);
          const letters = dividerText.replace(/[^A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]/g, '');
          const isAllCaps =
            letters.length >= 3 &&
            letters === letters.toUpperCase() &&
            letters !== letters.toLowerCase();
          const populatedIdx = row.findIndex((c) => c.trim().length > 0);
          const isInCategoryCol =
            colIndices.category >= 0 && populatedIdx === colIndices.category;
          const looksLikeDividerHeading =
            isInCategoryCol ||
            isKnownCategoryName(dividerText) ||
            isAllCaps ||
            (prevRowEmpty && colIndices.category < 0 && dividerText.length <= 36 && !/\d/.test(dividerText));

          if (nextHasPricedOrMultiCell && looksLikeDividerHeading) {
            if (sheetRootCatId) {
              currentSubCatId = ensureCategory(dividerText, sheetRootCatId, rawGroup);
            } else {
              currentRootCatId = ensureCategory(dividerText, '', rawGroup);
              currentSubCatId = '';
            }
            continue;
          }
        }

        // Also handle 2-cell divider rows like ["", "SALATLAR"] where price is empty & name looks like an ALL-CAPS or known category header followed by priced items
        if (
          !rawPriceStr &&
          !rawCat &&
          !rawSub &&
          !rawDescAz &&
          primaryName &&
          !isNoiseLine(primaryName)
        ) {
          const nextRow = sheet.rows[r + 1];
          const nextHasPrice =
            nextRow &&
            colIndices.price >= 0 &&
            Boolean((nextRow[colIndices.price] ?? '').trim());
          const letters = primaryName.replace(/[^A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]/g, '');
          const isAllCapsHeading =
            letters.length >= 3 &&
            letters === letters.toUpperCase() &&
            letters !== letters.toLowerCase();
          if (nextHasPrice && (isKnownCategoryName(primaryName) || isAllCapsHeading)) {
            if (sheetRootCatId) {
              currentSubCatId = ensureCategory(primaryName, sheetRootCatId, rawGroup);
            } else {
              currentRootCatId = ensureCategory(primaryName, '', rawGroup);
              currentSubCatId = '';
            }
            continue;
          }
        }

        // Apply explicit Category & Subcategory columns
        if (rawCat) {
          if (sheetRootCatId && useSheetNameAsFolder) {
            // Multi-sheet mode: Sheet is root folder -> Category column nests cleanly as subfolder
            currentRootCatId = sheetRootCatId;
            currentSubCatId = ensureCategory(rawCat, sheetRootCatId, rawGroup);
            if (rawSub) {
              currentSubCatId = ensureCategory(rawSub, currentSubCatId, rawGroup);
            }
          } else {
            currentRootCatId = ensureCategory(rawCat, '', rawGroup);
            currentSubCatId = '';
            if (rawSub) {
              currentSubCatId = ensureCategory(rawSub, currentRootCatId, rawGroup);
            }
          }
        } else if (rawSub) {
          const parentForSub = currentRootCatId || sheetRootCatId;
          if (parentForSub) {
            currentSubCatId = ensureCategory(rawSub, parentForSub, rawGroup);
          } else {
            currentRootCatId = ensureCategory(rawSub, '', rawGroup);
          }
        }

        if (!primaryName || isNoiseLine(primaryName, true)) continue;

        const targetCatId =
          currentSubCatId ||
          currentRootCatId ||
          ensureCategory(sheetFolderName || 'Ümumi menyu', '', rawGroup);

        // Build localized name (preserving separate AZ / EN / RU columns if provided!)
        const buildLocalizedMultiCol = (
          azVal: string,
          enVal: string,
          ruVal: string,
          maxLen: number,
        ): { az: string; en: string; ru: string } => {
          const a = azVal.trim().slice(0, maxLen);
          const e = enVal.trim().slice(0, maxLen);
          const ru = ruVal.trim().slice(0, maxLen);
          const base = a || e || ru;
          if (!base) return { az: '', en: '', ru: '' };
          return {
            az: a || base,
            en: e || base,
            ru: ru || base,
          };
        };

        // Check for inline price inside name cell if there was no dedicated price column
        let effectiveNameAz = rawNameAz || primaryName;
        let effectivePriceStr = rawPriceStr;
        let inlinePortion = '';

        if (!effectivePriceStr && colIndices.price === -1) {
          const inlineExtracted = extractPriceFromLine(effectiveNameAz, [effectiveNameAz]);
          if (inlineExtracted && !inlineExtracted.hasSizes) {
            effectiveNameAz = inlineExtracted.namePart;
            effectivePriceStr = String(inlineExtracted.price);
            inlinePortion = inlineExtracted.portion;
          }
        }

        // Check multi-size price cell (e.g. "25 sm - 12 / 32 sm - 17")
        const multiSizes = effectivePriceStr
          ? parseMultiSizeList(effectivePriceStr.replace(/^\(|\)$/g, '').trim())
          : null;

        if (multiSizes) {
          items.push({
            tempId: `item_${items.length + 1}`,
            categoryTempId: targetCatId,
            name: buildLocalizedMultiCol(effectiveNameAz, rawNameEn, rawNameRu, 140),
            description: buildLocalizedMultiCol(rawDescAz, rawDescEn, rawDescRu, 500),
            price: Math.min(...multiSizes.map((s) => s.price)),
            portion: '',
            hasSizes: true,
            sizes: multiSizes.map((s, idx) => ({
              id: `sz-${idx + 1}`,
              name: localizeText(s.label, params.autoTranslate, 120),
              price: s.price,
            })),
            available: true,
            included: true,
          });
          if (items.length >= 380) break;
          continue;
        }

        const priceMatch = effectivePriceStr.match(/(\d{1,5}(?:[.,]\d{1,2})?)/);
        const priceVal = priceMatch ? parseNumericPrice(priceMatch[1]) : 0;
        if (priceVal <= 0) missingPriceCount += 1;

        const { portion: namePortion, remainder: cleanedNameAz } = extractPortion(effectiveNameAz);
        const finalName = buildLocalizedMultiCol(
          cleanedNameAz || effectiveNameAz,
          rawNameEn,
          rawNameRu,
          140,
        );

        items.push({
          tempId: `item_${items.length + 1}`,
          categoryTempId: targetCatId,
          name: finalName,
          description: buildLocalizedMultiCol(rawDescAz, rawDescEn, rawDescRu, 500),
          price: Math.max(0, priceVal),
          portion: (rawPortion || inlinePortion || namePortion).slice(0, 40),
          hasSizes: false,
          sizes: [],
          available: true,
          included: true,
        });

        if (items.length >= 380) break;
      }
    } else {
      // Fallback: unstructured rows -> line-based parser
      const virtualLines: PdfStructuredLine[] = sheet.rows.map((row, idx) => ({
        page: 1,
        y: 1000 - idx * 14,
        leftX: 0,
        fontSize: row.filter(Boolean).length === 1 ? 15 : 11,
        isBold: row.filter(Boolean).length === 1,
        text: row.filter(Boolean).join('  '),
        segments: row.filter(Boolean),
      }));
      const parsedSheet = parsePdfLinesLocally({
        lines: virtualLines,
        fileName: params.fileName,
        fileType: params.fileType,
        autoTranslate: params.autoTranslate,
        defaultCategoryName: sheetFolderName || undefined,
      });

      const idMap = new Map<string, string>();
      for (const cat of parsedSheet.categories) {
        const mappedParent = cat.parentTempId ? (idMap.get(cat.parentTempId) ?? '') : '';
        const newId = ensureCategory(cat.name.az, mappedParent, cat.group);
        idMap.set(cat.tempId, newId);
      }
      for (const item of parsedSheet.items) {
        if (items.length >= 380) break;
        const mappedCat = idMap.get(item.categoryTempId) ?? categories[0]?.tempId;
        if (!mappedCat) continue;
        items.push({
          ...item,
          tempId: `item_${items.length + 1}`,
          categoryTempId: mappedCat,
        });
      }
      allTextSample += ` ${virtualLines.map((l) => l.text).join(' ')}`;
    }
  }

  // Prune empty categories ONLY if there are other categories that have items
  const usedCatIds = new Set(items.map((it) => it.categoryTempId));
  const parentCatIds = new Set(
    categories.filter((c) => c.parentTempId && usedCatIds.has(c.tempId)).map((c) => c.parentTempId),
  );
  const grandParentIds = new Set(
    categories.filter((c) => c.parentTempId && parentCatIds.has(c.tempId)).map((c) => c.parentTempId),
  );
  const prunedCategories = categories.filter(
    (c) => usedCatIds.has(c.tempId) || parentCatIds.has(c.tempId) || grandParentIds.has(c.tempId),
  );
  const finalCategories = prunedCategories.length > 0 ? prunedCategories : categories;

  if (missingPriceCount > 0) {
    warnings.push(
      `${missingPriceCount} məhsulun qiyməti faylda qeyd edilməyib (0 AZN kimi əlavə edildi, önizləmədə düzəldə bilərsiniz).`,
    );
  }

  return {
    categories: finalCategories.slice(0, 120),
    items: items.slice(0, 380),
    warnings: warnings.slice(0, 8),
    detectedLanguage: detectLanguageFromText(allTextSample),
    fileName: params.fileName,
    fileType: params.fileType,
    ...(params.includeSpreadsheetPreview
      ? {
          spreadsheetPreview: {
            sheets: previewSheets,
            useSheetNameAsFolder,
          },
        }
      : {}),
  };
}

/**
 * Deterministic spatial & typography-aware parser for PDF restaurant menus.
 * Handles table PDFs, 1/2/3-column visual PDFs, Canva multi-line cards, and priceless PDF lists.
 */
export function parsePdfLinesLocally(params: {
  lines: PdfStructuredLine[];
  fileName: string;
  fileType: 'excel' | 'pdf';
  autoTranslate: boolean;
  defaultCategoryName?: string;
  extraWarnings?: string[];
}): ParsedMenuResponse {
  const { lines, autoTranslate } = params;
  const warnings: string[] = [...(params.extraWarnings ?? [])];

  // 1. Check if the PDF is actually a table-style export (e.g. Excel -> Save as PDF)
  const segmentedRows = lines.map((l) => l.segments).filter((s) => s.length >= 2);
  if (segmentedRows.length >= 3) {
    for (let i = 0; i < Math.min(lines.length, 10); i += 1) {
      if (lines[i].segments.length >= 3) {
        const matchedHeaders = lines[i].segments.filter((cell) => {
          const r = matchHeaderCellRole(cell);
          return r !== null && r !== 'ignore';
        }).length;
        if (matchedHeaders >= 2) {
          const tableRes = parseTabularRowsLocally({
            sheets: [{ sheetName: 'Menyu', rows: lines.slice(i).map((l) => l.segments) }],
            fileName: params.fileName,
            fileType: params.fileType,
            autoTranslate,
            extraWarnings: params.extraWarnings,
          });
          if (tableRes.items.length > 0) {
            return tableRes;
          }
        }
      }
    }
  }

  // 2. Estimate body font size from priced lines (or overall median)
  const priceLineSizes: number[] = [];
  const allFontSizes: number[] = [];
  for (const line of lines) {
    if (isNoiseLine(line.text)) continue;
    allFontSizes.push(line.fontSize);
    if (extractPriceFromLine(line.text, line.segments)) {
      priceLineSizes.push(line.fontSize);
    }
  }
  const refSizes = (priceLineSizes.length >= 3 ? priceLineSizes : allFontSizes).sort((a, b) => a - b);
  const medianBodyFont = refSizes.length > 0 ? refSizes[Math.floor(refSizes.length * 0.5)] : 11;

  const categories: ImportDraftCategory[] = [];
  const items: ImportDraftItem[] = [];
  const catLookup = new Map<string, string>();
  const catFontSizes = new Map<string, number>();

  const ensureCategory = (
    rawName: string,
    parentTempId: string,
    fontSize: number,
  ): string => {
    const clean = rawName
      .replace(/^[\d.\-)•·–—*#]+\s*/, '')
      .replace(/[:–—-]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
    if (!clean || clean.length < 2) return '';

    const key = `${parentTempId}::${normalizeKey(clean)}`;
    const existing = catLookup.get(key);
    if (existing) return existing;

    const parentCat = categories.find((c) => c.tempId === parentTempId);
    const group: 'kitchen' | 'bar' =
      classifyGroup(clean) === 'bar' || parentCat?.group === 'bar' ? 'bar' : 'kitchen';

    const tempId = `cat_${categories.length + 1}`;
    categories.push({
      tempId,
      parentTempId,
      group,
      name: localizeText(clean, autoTranslate, 100, true),
      included: true,
    });
    catLookup.set(key, tempId);
    catFontSizes.set(tempId, fontSize);
    return tempId;
  };

  let currentRootId = params.defaultCategoryName
    ? ensureCategory(params.defaultCategoryName, '', medianBodyFont * 1.4)
    : '';
  let currentSubId = '';
  let currentActiveCatId = currentRootId;
  let itemsInCurrentRootSinceHeader = 0;
  let lastItem: ImportDraftItem | null = null;
  let lastItemWasSamePage = -1;

  const isStandaloneMultiSizeLine = (candidate?: PdfStructuredLine): boolean => {
    if (!candidate) return false;
    if (candidate.segments.length >= 2) return false;
    if (extractPriceFromLine(candidate.text, candidate.segments)) return false;
    return Boolean(parseMultiSizeList(candidate.text.trim()));
  };

  const isHeadingCandidate = (
    line: PdfStructuredLine,
    nextLine?: PdfStructuredLine,
    thirdLine?: PdfStructuredLine,
  ): boolean => {
    const t = line.text.trim();
    if (!t || t.length < 2 || t.length > 68) return false;
    if (/[.!?]$/.test(t) && t.length > 26) return false;
    const commaCount = (t.match(/,/g) ?? []).length;
    if (commaCount >= 2) return false;

    const letters = t.replace(/[^A-Za-zƏəĞğŞşÇçÖöÜüİıА-Яа-яЁё]/g, '');
    if (letters.length < 2) return false;
    const isAllCaps = letters === letters.toUpperCase() && letters !== letters.toLowerCase();
    const isLargerFont = line.fontSize >= medianBodyFont * 1.16;
    const knownCat = isKnownCategoryName(t);

    if (
      nextLine &&
      (STANDALONE_PRICE_RE.test(nextLine.text.trim()) || isStandaloneMultiSizeLine(nextLine))
    ) {
      return false;
    }

    if (
      !knownCat &&
      !isAllCaps &&
      nextLine &&
      thirdLine &&
      nextLine.page === line.page &&
      thirdLine.page === line.page &&
      !STANDALONE_PRICE_RE.test(nextLine.text.trim()) &&
      !extractPriceFromLine(nextLine.text, nextLine.segments) &&
      (STANDALONE_PRICE_RE.test(thirdLine.text.trim()) || isStandaloneMultiSizeLine(thirdLine)) &&
      nextLine.fontSize <= line.fontSize * 0.95
    ) {
      return false;
    }

    if (knownCat) return true;
    if (isLargerFont && t.length <= 54) return true;
    if (isAllCaps && t.length <= 44 && !/^\d/.test(t)) return true;
    if (line.isBold && t.length <= 40 && commaCount === 0 && !/^[a-zəğşçöüıа-я]/.test(t)) {
      if (nextLine && extractPriceFromLine(nextLine.text, nextLine.segments)) {
        return true;
      }
    }
    return false;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const nextLine = lines[i + 1];
    const thirdLine = lines[i + 2];
    if (isNoiseLine(line.text)) continue;

    const extractedPrice = extractPriceFromLine(line.text, line.segments);

    if (!extractedPrice && isHeadingCandidate(line, nextLine, thirdLine)) {
      const headingText = line.text.trim();
      const nestedParts = headingText.split(/\s*[>»›]\s*/).filter(Boolean);
      if (nestedParts.length === 2 && nestedParts[0].length >= 2 && nestedParts[1].length >= 2) {
        currentRootId = ensureCategory(nestedParts[0], '', line.fontSize);
        currentSubId = ensureCategory(nestedParts[1], currentRootId, line.fontSize * 0.9);
        currentActiveCatId = currentSubId || currentRootId;
        itemsInCurrentRootSinceHeader = 0;
        lastItem = null;
        continue;
      }

      const rootFont = currentRootId ? (catFontSizes.get(currentRootId) ?? medianBodyFont * 1.35) : 0;
      const currentRootCat = categories.find((c) => c.tempId === currentRootId);

      const clearlySmallerThanRoot =
        Boolean(currentRootId) &&
        rootFont > 0 &&
        line.fontSize <= rootFont * 0.88 &&
        !isUmbrellaCategoryName(headingText);

      const followsEmptyUmbrellaRoot =
        Boolean(currentRootId) &&
        itemsInCurrentRootSinceHeader === 0 &&
        !currentSubId &&
        currentRootCat !== undefined &&
        (isUmbrellaCategoryName(currentRootCat.name.az) || line.fontSize < rootFont * 0.96) &&
        !isUmbrellaCategoryName(headingText);

      if (clearlySmallerThanRoot || followsEmptyUmbrellaRoot) {
        currentSubId = ensureCategory(headingText, currentRootId, line.fontSize);
        currentActiveCatId = currentSubId || currentRootId;
      } else {
        currentRootId = ensureCategory(headingText, '', line.fontSize);
        currentSubId = '';
        currentActiveCatId = currentRootId;
        itemsInCurrentRootSinceHeader = 0;
      }

      lastItem = null;
      continue;
    }

    let itemParsed = extractedPrice;
    let inlineDescription = '';
    if (!itemParsed && nextLine && nextLine.page === line.page) {
      const standNext = nextLine.text.trim().match(STANDALONE_PRICE_RE);
      const nextMultiSizes =
        !standNext && isStandaloneMultiSizeLine(nextLine)
          ? parseMultiSizeList(nextLine.text.trim())
          : null;
      if (standNext) {
        const priceVal = parseNumericPrice(standNext[2]);
        if (priceVal >= 0 && line.text.trim().length >= 2 && line.text.trim().length <= 130) {
          const { portion: linePortion, remainder } = extractPortion(line.text.trim());
          itemParsed = {
            namePart: remainder || line.text.trim(),
            price: priceVal,
            portion: standNext[1]?.trim() || linePortion,
            hasSizes: false,
            sizes: [],
          };
          i += 1;
        }
      } else if (nextMultiSizes && line.text.trim().length >= 2 && line.text.trim().length <= 130) {
        itemParsed = {
          namePart: line.text.trim(),
          price: Math.min(...nextMultiSizes.map((s) => s.price)),
          portion: '',
          hasSizes: true,
          sizes: nextMultiSizes,
        };
        i += 1;
      } else if (
        thirdLine &&
        thirdLine.page === line.page &&
        !isNoiseLine(nextLine.text) &&
        !extractPriceFromLine(nextLine.text, nextLine.segments) &&
        nextLine.fontSize <= line.fontSize * 0.98
      ) {
        const standThird = thirdLine.text.trim().match(STANDALONE_PRICE_RE);
        const thirdMultiSizes =
          !standThird && isStandaloneMultiSizeLine(thirdLine)
            ? parseMultiSizeList(thirdLine.text.trim())
            : null;
        if (standThird && line.text.trim().length >= 2 && line.text.trim().length <= 130) {
          const priceVal = parseNumericPrice(standThird[2]);
          if (priceVal >= 0) {
            const { portion: linePortion, remainder } = extractPortion(line.text.trim());
            const { portion: descPortion, remainder: descRemainder } = extractPortion(nextLine.text.trim());
            itemParsed = {
              namePart: remainder || line.text.trim(),
              price: priceVal,
              portion: standThird[1]?.trim() || linePortion || (descPortion && !descRemainder ? descPortion : ''),
              hasSizes: false,
              sizes: [],
            };
            if (descRemainder) {
              inlineDescription = nextLine.text.trim();
            }
            i += 2;
          }
        } else if (thirdMultiSizes && line.text.trim().length >= 2 && line.text.trim().length <= 130) {
          itemParsed = {
            namePart: line.text.trim(),
            price: Math.min(...thirdMultiSizes.map((s) => s.price)),
            portion: '',
            hasSizes: true,
            sizes: thirdMultiSizes,
          };
          inlineDescription = nextLine.text.trim();
          i += 2;
        }
      }
    }

    if (itemParsed) {
      if (items.length >= 380) break;
      const targetCatId =
        currentActiveCatId ||
        ensureCategory(params.defaultCategoryName || 'Ümumi menyu', '', medianBodyFont * 1.35);
      if (!currentRootId) {
        currentRootId = targetCatId;
        currentActiveCatId = targetCatId;
      }

      const newItem: ImportDraftItem = {
        tempId: `item_${items.length + 1}`,
        categoryTempId: targetCatId,
        name: localizeText(itemParsed.namePart, autoTranslate, 140),
        description: inlineDescription
          ? localizeText(inlineDescription, autoTranslate, 500)
          : { az: '', en: '', ru: '' },
        price: itemParsed.price,
        portion: itemParsed.hasSizes ? '' : itemParsed.portion.slice(0, 40),
        hasSizes: itemParsed.hasSizes,
        sizes: itemParsed.sizes.map((s, idx) => ({
          id: `sz-${idx + 1}`,
          name: localizeText(s.label, autoTranslate, 120),
          price: s.price,
        })),
        available: true,
        included: true,
      };

      items.push(newItem);
      itemsInCurrentRootSinceHeader += 1;
      lastItem = newItem;
      lastItemWasSamePage = line.page;
      continue;
    }

    if (lastItem && lastItemWasSamePage === line.page) {
      const descCandidate = line.text.trim();
      if (descCandidate.length >= 3 && descCandidate.length <= 260 && !isNoiseLine(descCandidate)) {
        const { portion, remainder } = extractPortion(descCandidate);
        if (portion && !remainder && !lastItem.portion && !lastItem.hasSizes) {
          lastItem.portion = portion;
          continue;
        }
        const combinedDesc = lastItem.description.az
          ? `${lastItem.description.az} ${descCandidate}`
          : descCandidate;
        lastItem.description = localizeText(combinedDesc, autoTranslate, 500);
      }
    }
  }

  // 3. Zero-loss recovery pass: if the PDF had real text lines but NO priced items were detected,
  //    recover dish lines under categories with 0 AZN so user never gets an empty product list!
  if (items.length === 0 && lines.length > 0) {
    let recCatId = params.defaultCategoryName
      ? ensureCategory(params.defaultCategoryName, '', medianBodyFont * 1.4)
      : '';
    for (const line of lines) {
      const t = line.text.trim();
      if (isNoiseLine(t, true) || t.length > 140) continue;
      if (isKnownCategoryName(t) || line.fontSize >= medianBodyFont * 1.2) {
        recCatId = ensureCategory(t, '', line.fontSize);
        continue;
      }
      if (items.length >= 380) break;
      const targetCatId =
        recCatId || ensureCategory(params.defaultCategoryName || 'Ümumi menyu', '', medianBodyFont * 1.35);
      const { portion, remainder } = extractPortion(t);
      items.push({
        tempId: `item_${items.length + 1}`,
        categoryTempId: targetCatId,
        name: localizeText(remainder || t, autoTranslate, 140),
        description: { az: '', en: '', ru: '' },
        price: 0,
        portion: portion.slice(0, 40),
        hasSizes: false,
        sizes: [],
        available: true,
        included: true,
      });
    }
    if (items.length > 0) {
      warnings.push(
        `${items.length} məhsul qiymətsiz sətir kimi bərpa edildi (0 AZN) — önizləmədə qiymətləri daxil edə bilərsiniz.`,
      );
    }
  }

  const usedCatIds = new Set(items.map((it) => it.categoryTempId));
  const parentCatIds = new Set(
    categories.filter((c) => c.parentTempId && usedCatIds.has(c.tempId)).map((c) => c.parentTempId),
  );
  const filteredCategories = categories.filter(
    (c) => usedCatIds.has(c.tempId) || parentCatIds.has(c.tempId),
  );
  const finalCategories = filteredCategories.length > 0 ? filteredCategories : categories;

  const rawSample = lines.map((l) => l.text).join(' ');
  return {
    categories: finalCategories.slice(0, 120),
    items: items.slice(0, 380),
    warnings: warnings.slice(0, 8),
    detectedLanguage: detectLanguageFromText(rawSample),
    fileName: params.fileName,
    fileType: params.fileType,
  };
}
