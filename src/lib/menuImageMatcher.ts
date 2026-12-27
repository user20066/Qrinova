import { MENU_IMAGES, formatItemPrice } from '../data/menuData';
import type { LocalizedText, MenuItemSize } from '../types/menu';

export interface BackdropMenuCard {
  id: string;
  category: LocalizedText;
  name: LocalizedText;
  portion: string;
  price: string;
  image: string;
}

interface ImageRule {
  image: string;
  keywords: string[];
}

const IMAGE_RULES: ImageRule[] = [
  // Iced coffee & cold coffee drinks (check BEFORE generic coffee)
  {
    image: MENU_IMAGES.icedCoffee,
    keywords: [
      'buzlu', 'ays', 'iced', 'ice latte', 'ice coffee', 'cold brew', 'frappe', 'frappuc',
      'affogato', 'espresso tonic', 'bumble', 'айс', 'холодный кофе', 'фраппе', 'бамбл',
    ],
  },
  // Hot chocolate & cocoa
  {
    image: MENU_IMAGES.hotChocolate,
    keywords: [
      'isti sokolad', 'sokolad', 'kakao', 'hot chocolate', 'cocoa', 'sahlep', 'salep',
      'горячий шоколад', 'какао',
    ],
  },
  // Coffee & espresso
  {
    image: MENU_IMAGES.coffeeEspresso,
    keywords: [
      'kofe', 'qehve', 'espresso', 'amerikano', 'americano', 'kapucino', 'cappuccino',
      'latte', 'raf', 'flat white', 'moka', 'mocha', 'makiato', 'macchiato', 'kortado',
      'cortado', 'turk qehvesi', 'coffee', 'кофе', 'эспрессо', 'капучино', 'латте', 'американо',
    ],
  },
  // Tea
  {
    image: MENU_IMAGES.teaPot,
    keywords: [
      'cay', 'chay', 'tea', 'samovar', 'keklikotu', 'jasmin', 'yasil cay', 'qara cay',
      'meyve cayi', 'matcha', 'matca', 'чай', 'травяной', 'матча',
    ],
  },
  // Lemonades & mojitos
  {
    image: MENU_IMAGES.tarragonLemonade,
    keywords: [
      'limonad', 'terxun', 'moxito', 'mojito', 'sitrus', 'lemonade', 'lime', 'laym',
      'nanə', 'nane', 'лимонад', 'мохито', 'тархун',
    ],
  },
  // Cocktails, wine, beer, bar drinks
  {
    image: MENU_IMAGES.cocktailsDrinks,
    keywords: [
      'kokteyl', 'sprits', 'spritz', 'aperol', 'negroni', 'marqarita', 'margarita',
      'serab', 'vino', 'wine', 'pive', 'beer', 'viski', 'whiskey', 'cin', 'gin', 'rom',
      'rum', 'tekila', 'tequila', 'vodka', 'araq', 'konyak', 'alkoqol', 'mocktail',
      'mokteyl', 'cocktail', 'коктейль', 'вино', 'пиво', 'алкоголь', 'апероль', 'глинтвейн',
    ],
  },
  // Fresh juices, smoothies, water, soft drinks
  {
    image: MENU_IMAGES.waterJuice,
    keywords: [
      'fres', 'fresh', 'sire', 'sok', 'juice', 'su', 'water', 'mineral', 'qazli', 'qazsiz',
      'sirab', 'badamli', 'kola', 'cola', 'pepsi', 'fanta', 'sprite', 'red bull', 'enerji',
      'kompot', 'ayran', 'smuzi', 'smoothie', 'portagal', 'nar', 'alma', 'вода', 'сок',
      'фреш', 'смузи', 'компот', 'айран', 'газировка',
    ],
  },
  // Ice cream & milkshakes
  {
    image: MENU_IMAGES.iceCreamSundae,
    keywords: [
      'dondurma', 'sorbet', 'celato', 'gelato', 'sundae', 'ice cream', 'milkseyk',
      'milkshake', 'sejk', 'shake', 'мороженое', 'сорбет', 'милкшейк', 'молочный коктейль',
    ],
  },
  // Tiramisu & chocolate desserts
  {
    image: MENU_IMAGES.tiramisuDessert,
    keywords: [
      'tiramisu', 'brauni', 'brownie', 'fondan', 'fondant', 'vulkan', 'muss', 'mousse',
      'profiterol', 'sufle', 'souffle', 'panna cotta', 'panakota', 'тирамису', 'брауни', 'фондан',
    ],
  },
  // Cakes, pastries, cheesecakes, traditional sweets
  {
    image: MENU_IMAGES.rafHoneyCake,
    keywords: [
      'tort', 'balli', 'medovik', 'cizkeyk', 'cheesecake', 'san sebastian', 'napoleon',
      'paxlava', 'sekerbura', 'kunefe', 'trilice', 'ekler', 'kruassan', 'croissant',
      'vafli', 'waffle', 'sirniyyat', 'desert', 'dessert', 'cake', 'pastry', 'pie', 'piroq',
      'торт', 'медовик', 'чизкейк', 'наполеон', 'пахлава', 'круассан', 'вафли', 'десерт', 'сладости',
    ],
  },
  // Asian / spicy soups (check BEFORE generic soup)
  {
    image: MENU_IMAGES.soupTomYam,
    keywords: [
      'tom yam', 'tom yum', 'ramen', 'miso', 'fo bo', 'pho', 'том ям', 'рамен', 'мисо', 'фо бо',
    ],
  },
  // Classic soups
  {
    image: MENU_IMAGES.borschSoup,
    keywords: [
      'sorba', 'bors', 'borsch', 'merci', 'dusbere', 'dovga', 'piti', 'kufte', 'xas',
      'krem sorba', 'toyuq sorbasi', 'gobelek sorbasi', 'tomat sorbasi', 'soup', 'broth',
      'суп', 'борщ', 'солянка', 'окрошка', 'чечевичный', 'грибной', 'уха', 'бульон',
    ],
  },
  // Salads
  {
    image: MENU_IMAGES.saladFresh,
    keywords: [
      'salat', 'sezar', 'caesar', 'coban', 'yunan', 'greek', 'avokado', 'manqal salati',
      'paytaxt', 'mimoza', 'rukkola', 'burrata', 'stracatella', 'salad', 'салат', 'цезарь', 'греческий',
    ],
  },
  // Fish & seafood & sushi
  {
    image: MENU_IMAGES.seabassFish,
    keywords: [
      'baliq', 'levrek', 'seabass', 'qizilbaliq', 'salmon', 'somon', 'dorado', 'forel',
      'alabalıq', 'ner', 'kutum', 'krevet', 'prawn', 'shrimp', 'kalmar', 'midye', 'deniz',
      'susi', 'sushi', 'roll', 'filadelfiya', 'kaliforniya', 'seti', 'fish', 'seafood',
      'рыба', 'лосось', 'сибас', 'дорадо', 'форель', 'креветки', 'морепродукты', 'суши', 'роллы',
    ],
  },
  // Pizza, khachapuri, pide, lahmacun, qutab, oven bakery
  {
    image: MENU_IMAGES.khachapuriPizza,
    keywords: [
      'pizza', 'pitsa', 'marqarita', 'pepperoni', 'xacapuri', 'khachapuri', 'pide',
      'lahmacun', 'qutab', 'gutab', 'firin', 'tendir', 'xemir', 'corek', 'fokacca',
      'пицца', 'хачапури', 'пиде', 'лахмаджун', 'кутаб', 'выпечка',
    ],
  },
  // Burgers & fries
  {
    image: MENU_IMAGES.burgerFries,
    keywords: [
      'burger', 'cizburger', 'cheeseburger', 'fri', 'fries', 'kartof', 'naggets', 'nuggets',
      'hot dog', 'fast food', 'бургер', 'чизбургер', 'картофель фри', 'наггетсы',
    ],
  },
  // Pasta, noodles, risotto
  {
    image: MENU_IMAGES.rigatoniTenderloin,
    keywords: [
      'pasta', 'spagetti', 'spaghetti', 'riqatoni', 'rigatoni', 'fetucini', 'fettuccine',
      'penne', 'karbonara', 'carbonara', 'boloneze', 'bolognese', 'lazanya', 'lasagna',
      'rizotto', 'risotto', 'makaron', 'noodle', 'udon', 'vok', 'wok', 'xengel', 'mantı',
      'manti', 'pelmeni', 'vareniki', 'паста', 'спагетти', 'фетучини', 'карбонара', 'лазанья', 'ризотто', 'вок',
    ],
  },
  // Kebabs, skewers, mangal, doner
  {
    image: MENU_IMAGES.skewersGrill,
    keywords: [
      'kabab', 'kebab', 'tike', 'lule', 'lula', 'sis', 'shish', 'manqal', 'mangal', 'saslik',
      'shashlik', 'skewer', 'antrekot', 'quzu', 'toyuq sis', 'doner', 'doner', 'saurma',
      'shawarma', 'tantuni', 'sac', 'saj', 'plov', 'dolma', 'шашлык', 'люля', 'мангал', 'шаурма', 'донер', 'кебаб',
    ],
  },
  // Steaks, grill, beef/meat mains
  {
    image: MENU_IMAGES.ribeyeGrill,
    keywords: [
      'steyk', 'steak', 'ribeye', 'rib eye', 't-bone', 'tibon', 'file minyon', 'filet mignon',
      'can eti', 'mal eti', 'dana', 'qril', 'grill', 'medalyon', 'medallion', 'strogonof',
      'stroganoff', 'snitsel', 'schnitzel', 'kotlet', 'et yemeyi', 'beef', 'meat', 'стейк',
      'рибай', 'вырезка', 'говядина', 'гриль', 'медальон', 'мясо',
    ],
  },
  // Sandwiches, pastrami, toasts, wraps, bruschetta, starters
  {
    image: MENU_IMAGES.breadPastrami,
    keywords: [
      'pastrami', 'brios', 'brioche', 'brusketta', 'bruschetta', 'krostini', 'meze',
      'qelyanalti', 'starter', 'appetizer', 'закуски', 'брускетта', 'пастрами',
    ],
  },
  {
    image: MENU_IMAGES.sandwichToast,
    keywords: [
      'sendvic', 'sandwich', 'tost', 'toast', 'klab', 'club', 'panini', 'wrap', 'roll',
      'lavas', 'сэндвич', 'клаб', 'тост', 'панини',
    ],
  },
  // Breakfast sets & egg dishes
  {
    image: MENU_IMAGES.ganjaBreakfast,
    keywords: [
      'seher set', 'seher yemeyi', 'serpme', 'gence', 'kend seher', 'breakfast set',
      'branc', 'brunch', 'завтрак сет', 'завтрак',
    ],
  },
  {
    image: MENU_IMAGES.breakfastEggs,
    keywords: [
      'omlet', 'omelette', 'yumurta', 'qayganaq', 'pomidor yumurta', 'kuku', 'saksuka',
      'shakshuka', 'pose', 'poached', 'benedikt', 'benedict', 'blincik', 'sirnik', 'pankek',
      'pancake', 'kasa', 'yulaf', 'oatmeal', 'egg', 'breakfast', 'омлет', 'яичница', 'шакшука',
      'сырники', 'блины', 'панкейки', 'каша',
    ],
  },
];

const KITCHEN_FALLBACK_POOL: string[] = [
  MENU_IMAGES.ribeyeGrill,
  MENU_IMAGES.skewersGrill,
  MENU_IMAGES.saladFresh,
  MENU_IMAGES.rigatoniTenderloin,
  MENU_IMAGES.burgerFries,
  MENU_IMAGES.khachapuriPizza,
  MENU_IMAGES.seabassFish,
  MENU_IMAGES.breadPastrami,
  MENU_IMAGES.borschSoup,
  MENU_IMAGES.tiramisuDessert,
];

const BAR_FALLBACK_POOL: string[] = [
  MENU_IMAGES.coffeeEspresso,
  MENU_IMAGES.tarragonLemonade,
  MENU_IMAGES.cocktailsDrinks,
  MENU_IMAGES.teaPot,
  MENU_IMAGES.icedCoffee,
  MENU_IMAGES.waterJuice,
  MENU_IMAGES.hotChocolate,
];

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ё/g, 'е')
    .replace(/[^a-z0-9а-я\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function findKeywordImage(text: string): string | null {
  const normalized = normalizeForMatch(text);
  if (!normalized) return null;
  const padded = ` ${normalized} `;

  for (const rule of IMAGE_RULES) {
    for (const kw of rule.keywords) {
      const cleanKw = normalizeForMatch(kw);
      if (!cleanKw) continue;
      if (cleanKw.length <= 3) {
        // Short words like "su", "cay", "bar", "raf", "rom", "cin" match whole words to avoid false positives
        if (padded.includes(` ${cleanKw} `)) {
          return rule.image;
        }
      } else if (normalized.includes(cleanKw)) {
        return rule.image;
      }
    }
  }
  return null;
}

export function isStockAssetImage(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('/src/assets/images/') || url.startsWith('/assets/');
}

export function isCustomUploadedImage(url?: string): boolean {
  if (!url || !url.trim()) return false;
  return !isStockAssetImage(url.trim());
}

export function matchCategoryImage(params: {
  name: LocalizedText;
  group?: 'kitchen' | 'bar';
  parentName?: LocalizedText;
}): string {
  const ownText = `${params.name.az ?? ''} ${params.name.en ?? ''} ${params.name.ru ?? ''}`;
  const ownHit = findKeywordImage(ownText);
  if (ownHit) return ownHit;

  if (params.parentName) {
    const parentText = `${params.parentName.az ?? ''} ${params.parentName.en ?? ''} ${params.parentName.ru ?? ''}`;
    const parentHit = findKeywordImage(parentText);
    if (parentHit) return parentHit;
  }

  const pool = params.group === 'bar' ? BAR_FALLBACK_POOL : KITCHEN_FALLBACK_POOL;
  return pool[hashString(normalizeForMatch(ownText) || 'cat') % pool.length];
}

export function matchItemImage(params: {
  name: LocalizedText;
  description?: LocalizedText;
  categoryName?: LocalizedText;
  group?: 'kitchen' | 'bar';
}): string {
  // 1. Prioritize exact match on product name
  const nameText = `${params.name.az ?? ''} ${params.name.en ?? ''} ${params.name.ru ?? ''}`;
  const nameHit = findKeywordImage(nameText);
  if (nameHit) return nameHit;

  // 2. Match on category/folder name
  if (params.categoryName) {
    const catText = `${params.categoryName.az ?? ''} ${params.categoryName.en ?? ''} ${params.categoryName.ru ?? ''}`;
    const catHit = findKeywordImage(catText);
    if (catHit) return catHit;
  }

  // 3. Match on description/ingredients
  if (params.description) {
    const descText = `${params.description.az ?? ''} ${params.description.en ?? ''} ${params.description.ru ?? ''}`;
    const descHit = findKeywordImage(descText);
    if (descHit) return descHit;
  }

  // 4. Deterministic varied culinary fallback by kitchen/bar group
  const pool = params.group === 'bar' ? BAR_FALLBACK_POOL : KITCHEN_FALLBACK_POOL;
  return pool[hashString(normalizeForMatch(nameText) || 'item') % pool.length];
}

export function resolveCategoryImage(
  category: {
    imageUrl?: string;
    image?: string;
    name: LocalizedText;
    group?: 'kitchen' | 'bar';
  },
  parentName?: LocalizedText,
): string {
  const explicit = (category.imageUrl ?? category.image ?? '').trim();
  if (explicit) return explicit;
  return matchCategoryImage({
    name: category.name,
    group: category.group,
    parentName,
  });
}

export function resolveItemImage(
  item: {
    imageUrl?: string;
    image?: string;
    name: LocalizedText;
    description?: LocalizedText;
  },
  category?: {
    imageUrl?: string;
    image?: string;
    name: LocalizedText;
    group?: 'kitchen' | 'bar';
  },
): string {
  const itemImg = (item.imageUrl ?? item.image ?? '').trim();
  if (itemImg) return itemImg;

  // If the item has a strong direct culinary keyword match, prefer that over a generic folder image
  const directItemNameHit = findKeywordImage(
    `${item.name.az ?? ''} ${item.name.en ?? ''} ${item.name.ru ?? ''}`,
  );
  const catImg = (category?.imageUrl ?? category?.image ?? '').trim();

  // If restaurant uploaded a custom folder photo and item name has no direct dish match, inherit custom folder photo
  if (catImg && isCustomUploadedImage(catImg) && !directItemNameHit) {
    return catImg;
  }

  if (directItemNameHit) return directItemNameHit;

  if (catImg) return catImg;

  return matchItemImage({
    name: item.name,
    description: item.description,
    categoryName: category?.name,
    group: category?.group,
  });
}

export function buildRestaurantBackdropItems(params: {
  categories: Array<{
    id: string;
    name: LocalizedText;
    group?: 'kitchen' | 'bar';
    imageUrl?: string;
    image?: string;
  }>;
  items: Array<{
    id: string;
    categoryId: string;
    name: LocalizedText;
    description?: LocalizedText;
    portion?: string;
    price: number;
    hasSizes?: boolean;
    sizes?: MenuItemSize[];
    imageUrl?: string;
    image?: string;
  }>;
  coverUrl?: string;
}): BackdropMenuCard[] {
  const catMap = new Map(params.categories.map((c) => [c.id, c]));
  const cards: Array<{ card: BackdropMenuCard; hasCustomPhoto: boolean }> = [];

  for (const item of params.items) {
    const cat = catMap.get(item.categoryId);
    const resolvedImage = resolveItemImage(item, cat);
    const rawItemImg = (item.imageUrl ?? item.image ?? '').trim();
    const rawCatImg = (cat?.imageUrl ?? cat?.image ?? '').trim();
    const hasCustomPhoto =
      isCustomUploadedImage(rawItemImg) || isCustomUploadedImage(rawCatImg);

    const catName: LocalizedText = cat?.name ?? {
      az: 'Menyu',
      ru: 'Меню',
      en: 'Menu',
    };

    cards.push({
      hasCustomPhoto,
      card: {
        id: item.id,
        category: catName,
        name: item.name,
        portion:
          item.portion?.trim() ||
          (item.hasSizes && item.sizes && item.sizes.length > 0
            ? `${item.sizes.length} ölçü`
            : ''),
        price: formatItemPrice(item.price, item.hasSizes, item.sizes),
        image: resolvedImage,
      },
    });
  }

  // If the restaurant has categories but no items yet, showcase its categories on the backdrop
  if (cards.length === 0 && params.categories.length > 0) {
    for (const cat of params.categories) {
      const explicit = (cat.imageUrl ?? cat.image ?? '').trim();
      const fallbackImg = explicit || params.coverUrl?.trim() || resolveCategoryImage(cat);
      cards.push({
        hasCustomPhoto: isCustomUploadedImage(explicit),
        card: {
          id: `cat-${cat.id}`,
          category:
            cat.group === 'bar'
              ? { az: 'Bar', ru: 'Бар', en: 'Bar' }
              : { az: 'Mətbəx', ru: 'Кухня', en: 'Kitchen' },
          name: cat.name,
          portion: '',
          price: '',
          image: fallbackImg,
        },
      });
    }
  }

  // Prioritize cards that have the restaurant's own uploaded custom images first
  cards.sort((a, b) => Number(b.hasCustomPhoto) - Number(a.hasCustomPhoto));
  return cards.slice(0, 40).map((entry) => entry.card);
}
