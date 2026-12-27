import { useEffect, useMemo, useState } from 'react';
import { Utensils } from 'lucide-react';
import { MENU_IMAGES } from '../data/menuData';
import { isDarkColor, mixHex } from '../lib/designTemplates';
import type { BackdropMenuCard } from '../lib/menuImageMatcher';
import type { Language } from '../types/menu';

type FloatingMenuItem = BackdropMenuCard;

interface MenuRowConfig {
  id: string;
  reverse: boolean;
  duration: number;
  items: FloatingMenuItem[];
}

const FLOATING_MENU_ROWS: MenuRowConfig[] = [
  {
    id: 'row-1',
    reverse: false,
    duration: 46,
    items: [
      {
        id: 'ribeye',
        category: { az: 'Qril', ru: 'Гриль', en: 'Grill' },
        name: { az: 'Rib Eye steyk', ru: 'Стейк Рибай', en: 'Rib Eye Steak' },
        portion: '300 q',
        price: '38.00 ₼',
        image: MENU_IMAGES.ribeyeGrill,
      },
      {
        id: 'salad',
        category: { az: 'Salatlar', ru: 'Салаты', en: 'Salads' },
        name: { az: 'Avokado və straçatella', ru: 'Авокадо и страчателла', en: 'Avocado Stracciatella' },
        portion: '240 q',
        price: '14.00 ₼',
        image: MENU_IMAGES.saladFresh,
      },
      {
        id: 'cappuccino',
        category: { az: 'Kofe', ru: 'Кофе', en: 'Coffee' },
        name: { az: 'Cappuccino', ru: 'Капучино', en: 'Cappuccino' },
        portion: '250 ml',
        price: '6.00 ₼',
        image: MENU_IMAGES.coffeeEspresso,
      },
      {
        id: 'seabass',
        category: { az: 'Dəniz', ru: 'Морепродукты', en: 'Seafood' },
        name: { az: 'Qrildə levrek', ru: 'Сибас на гриле', en: 'Grilled Sea Bass' },
        portion: '320 q',
        price: '29.00 ₼',
        image: MENU_IMAGES.seabassFish,
      },
      {
        id: 'tiramisu',
        category: { az: 'Desert', ru: 'Десерт', en: 'Dessert' },
        name: { az: 'Klassik Tiramisu', ru: 'Классический Тирамису', en: 'Classic Tiramisu' },
        portion: '180 q',
        price: '9.50 ₼',
        image: MENU_IMAGES.tiramisuDessert,
      },
    ],
  },
  {
    id: 'row-2',
    reverse: true,
    duration: 52,
    items: [
      {
        id: 'burger',
        category: { az: 'Əsas', ru: 'Основные', en: 'Mains' },
        name: { az: 'Chef mal əti burger', ru: 'Шеф бургер с говядиной', en: 'Chef Beef Burger' },
        portion: '320 q',
        price: '16.50 ₼',
        image: MENU_IMAGES.burgerFries,
      },
      {
        id: 'tomyam',
        category: { az: 'Şorbalar', ru: 'Супы', en: 'Soups' },
        name: { az: 'Tom Yam krevet ilə', ru: 'Том Ям с креветками', en: 'Prawn Tom Yum' },
        portion: '300 ml',
        price: '15.00 ₼',
        image: MENU_IMAGES.soupTomYam,
      },
      {
        id: 'cocktails',
        category: { az: 'Bar', ru: 'Бар', en: 'Bar' },
        name: { az: 'Sitrus sprits', ru: 'Цитрусовый спритц', en: 'Citrus Spritz' },
        portion: '220 ml',
        price: '12.00 ₼',
        image: MENU_IMAGES.cocktailsDrinks,
      },
      {
        id: 'khachapuri',
        category: { az: 'Fırın', ru: 'Выпечка', en: 'Oven' },
        name: { az: 'Acar xaçapurisi', ru: 'Хачапури по-аджарски', en: 'Adjarian Khachapuri' },
        portion: '360 q',
        price: '13.50 ₼',
        image: MENU_IMAGES.khachapuriPizza,
      },
      {
        id: 'raf',
        category: { az: 'Desert', ru: 'Десерт', en: 'Dessert' },
        name: { az: 'Bal tortu və Raf', ru: 'Медовик и Раф', en: 'Honey Cake & Raf' },
        portion: '210 q',
        price: '11.00 ₼',
        image: MENU_IMAGES.rafHoneyCake,
      },
    ],
  },
  {
    id: 'row-3',
    reverse: false,
    duration: 42,
    items: [
      {
        id: 'rigatoni',
        category: { az: 'Pasta', ru: 'Паста', en: 'Pasta' },
        name: { az: 'Riqatoni can əti ilə', ru: 'Ригатони с вырезкой', en: 'Tenderloin Rigatoni' },
        portion: '290 q',
        price: '21.00 ₼',
        image: MENU_IMAGES.rigatoniTenderloin,
      },
      {
        id: 'lemonade',
        category: { az: 'Sərin', ru: 'Напитки', en: 'Drinks' },
        name: { az: 'Tərxun limonadı', ru: 'Лимонад Тархун', en: 'Tarragon Lemonade' },
        portion: '350 ml',
        price: '7.00 ₼',
        image: MENU_IMAGES.tarragonLemonade,
      },
      {
        id: 'pastrami',
        category: { az: 'Qəlyanaltı', ru: 'Закуски', en: 'Starters' },
        name: { az: 'Pastrami briosh', ru: 'Бриошь с пастрами', en: 'Pastrami Brioche' },
        portion: '250 q',
        price: '14.50 ₼',
        image: MENU_IMAGES.breadPastrami,
      },
      {
        id: 'skewers',
        category: { az: 'Manqal', ru: 'Мангал', en: 'Charcoal' },
        name: { az: 'Quzu tikə kababı', ru: 'Шашлык из ягнёнка', en: 'Lamb Skewers' },
        portion: '260 q',
        price: '19.00 ₼',
        image: MENU_IMAGES.skewersGrill,
      },
      {
        id: 'icedcoffee',
        category: { az: 'Kofe', ru: 'Кофе', en: 'Coffee' },
        name: { az: 'Buzlu Latte', ru: 'Айс Латте', en: 'Iced Latte' },
        portion: '300 ml',
        price: '7.50 ₼',
        image: MENU_IMAGES.icedCoffee,
      },
    ],
  },
  {
    id: 'row-4',
    reverse: true,
    duration: 49,
    items: [
      {
        id: 'breakfast',
        category: { az: 'Səhər', ru: 'Завтрак', en: 'Breakfast' },
        name: { az: 'Gəncə səhər yeməyi', ru: 'Завтрак по-гянджински', en: 'Ganja Breakfast Set' },
        portion: '450 q',
        price: '22.00 ₼',
        image: MENU_IMAGES.ganjaBreakfast,
      },
      {
        id: 'toast',
        category: { az: 'Branç', ru: 'Бранч', en: 'Brunch' },
        name: { az: 'Avokado tost', ru: 'Тост с авокадо', en: 'Avocado Sourdough Toast' },
        portion: '220 q',
        price: '12.50 ₼',
        image: MENU_IMAGES.sandwichToast,
      },
      {
        id: 'tea',
        category: { az: 'Çay', ru: 'Чай', en: 'Tea' },
        name: { az: 'Kəklikotulu çay', ru: 'Чай с чабрецом', en: 'Wild Thyme Tea Pot' },
        portion: '600 ml',
        price: '8.00 ₼',
        image: MENU_IMAGES.teaPot,
      },
      {
        id: 'borsch',
        category: { az: 'Şorbalar', ru: 'Супы', en: 'Soups' },
        name: { az: 'Ev üsulu borş', ru: 'Домашний борщ', en: 'House Borsch' },
        portion: '320 ml',
        price: '9.00 ₼',
        image: MENU_IMAGES.borschSoup,
      },
      {
        id: 'sundae',
        category: { az: 'Desert', ru: 'Десерт', en: 'Dessert' },
        name: { az: 'Fıstıqlı dondurma', ru: 'Фисташковое мороженое', en: 'Pistachio Sundae' },
        portion: '170 q',
        price: '8.50 ₼',
        image: MENU_IMAGES.iceCreamSundae,
      },
    ],
  },
  {
    id: 'row-5',
    reverse: false,
    duration: 54,
    items: [
      {
        id: 'eggs',
        category: { az: 'Səhər', ru: 'Завтрак', en: 'Breakfast' },
        name: { az: 'Poşe yumurta', ru: 'Яйца пашот', en: 'Poached Eggs' },
        portion: '230 q',
        price: '11.50 ₼',
        image: MENU_IMAGES.breakfastEggs,
      },
      {
        id: 'hotchoc',
        category: { az: 'İsti', ru: 'Горячее', en: 'Warm' },
        name: { az: 'Belçika isti şokoladı', ru: 'Бельгийский шоколад', en: 'Belgian Hot Chocolate' },
        portion: '240 ml',
        price: '8.00 ₼',
        image: MENU_IMAGES.hotChocolate,
      },
      {
        id: 'juice',
        category: { az: 'Təzə', ru: 'Фреш', en: 'Fresh' },
        name: { az: 'Nar və portağal freş', ru: 'Фреш гранат-апельсин', en: 'Pomegranate Citrus Fresh' },
        portion: '250 ml',
        price: '8.50 ₼',
        image: MENU_IMAGES.waterJuice,
      },
      {
        id: 'ribeye-2',
        category: { az: 'Şef seçimi', ru: 'От шефа', en: 'Chef Pick' },
        name: { az: 'Kömürdə steyk', ru: 'Стейк на углях', en: 'Chargrilled Steak' },
        portion: '300 q',
        price: '38.00 ₼',
        image: MENU_IMAGES.ribeyeGrill,
      },
      {
        id: 'tiramisu-2',
        category: { az: 'Şirniyyat', ru: 'Сладости', en: 'Sweets' },
        name: { az: 'Espresso Tiramisu', ru: 'Эспрессо Тирамису', en: 'Espresso Tiramisu' },
        portion: '180 q',
        price: '9.50 ₼',
        image: MENU_IMAGES.tiramisuDessert,
      },
    ],
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(201, 164, 107, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const ROW_TEMPLATES: Array<{ id: string; reverse: boolean; duration: number }> = [
  { id: 'row-1', reverse: false, duration: 46 },
  { id: 'row-2', reverse: true, duration: 52 },
  { id: 'row-3', reverse: false, duration: 42 },
  { id: 'row-4', reverse: true, duration: 49 },
  { id: 'row-5', reverse: false, duration: 54 },
];

function buildDynamicRows(source: FloatingMenuItem[], compact: boolean): MenuRowConfig[] {
  const templates = compact ? ROW_TEMPLATES.slice(0, 3) : ROW_TEMPLATES;
  const count = source.length;
  const perRow = compact
    ? Math.max(4, Math.min(5, Math.ceil(count / templates.length)))
    : Math.max(5, Math.min(8, Math.ceil(count / templates.length)));
  return templates.map((tpl, rowIdx) => {
    const offset = Math.floor((rowIdx * count) / templates.length);
    const rowItems: FloatingMenuItem[] = [];
    for (let i = 0; i < perRow; i += 1) {
      const picked = source[(offset + i) % count];
      rowItems.push({
        ...picked,
        id: `${picked.id}-r${rowIdx}-i${i}`,
      });
    }
    return {
      ...tpl,
      items: rowItems,
    };
  });
}

export type BackdropVariant = 'login' | 'dashboard' | 'menu';

export interface BackdropPalette {
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  accentColor: string;
}

interface AnimatedMenuBackdropProps {
  lang?: Language;
  variant?: BackdropVariant;
  accentColor?: string;
  palette?: BackdropPalette;
  items?: FloatingMenuItem[];
}

export function AnimatedMenuBackdrop({
  lang = 'az',
  variant = 'login',
  accentColor = '#C9A46B',
  palette,
  items,
}: AnimatedMenuBackdropProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsCompactViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const isDashboard = variant === 'dashboard';
  const isMenu = variant === 'menu';
  const useBrandPalette = Boolean(isMenu && palette);

  const effectiveBg = useBrandPalette && palette ? palette.backgroundColor : '#0B0A09';
  const effectiveSurface = useBrandPalette && palette ? palette.surfaceColor : '#151311';
  const effectiveText = useBrandPalette && palette ? palette.textColor : '#F3EFE8';
  const effectiveAccent = useBrandPalette && palette ? palette.accentColor : accentColor;
  const isLightBackdrop = useBrandPalette ? !isDarkColor(effectiveBg) : false;

  const cardBorder = useBrandPalette
    ? mixHex(effectiveText, effectiveBg, isLightBackdrop ? 0.82 : 0.78)
    : '#2B251F';
  const cardBg = useBrandPalette
    ? hexToRgba(effectiveSurface, isLightBackdrop ? 0.90 : 0.92)
    : 'rgba(21, 19, 17, 0.92)';
  const cardMutedText = useBrandPalette
    ? mixHex(effectiveText, effectiveBg, 0.42)
    : '#8F867B';
  const cardImgBg = useBrandPalette
    ? mixHex(effectiveSurface, effectiveText, 0.08)
    : '#1F1B17';

  const activeRows = useMemo(() => {
    if (items && items.length > 0) {
      return buildDynamicRows(items, isCompactViewport);
    }
    if (isCompactViewport) {
      return FLOATING_MENU_ROWS.slice(0, 3).map((row) => ({
        ...row,
        items: row.items.slice(0, 4),
      }));
    }
    return FLOATING_MENU_ROWS;
  }, [items, isCompactViewport]);

  const rowOpacityClass = isDashboard
    ? 'opacity-42'
    : isMenu
      ? isLightBackdrop
        ? 'opacity-38'
        : 'opacity-46'
      : 'opacity-55';

  const durationExtra = isDashboard ? 10 : isMenu ? 8 : 0;

  const scrimGradient = isDashboard
    ? 'radial-gradient(circle at 56% 42%, rgba(11,10,9,0.70) 0%, rgba(11,10,9,0.80) 52%, rgba(11,10,9,0.92) 100%)'
    : isMenu
      ? useBrandPalette
        ? isLightBackdrop
          ? `radial-gradient(circle at 50% 34%, ${hexToRgba(effectiveBg, 0.44)} 0%, ${hexToRgba(effectiveBg, 0.72)} 54%, ${hexToRgba(effectiveBg, 0.90)} 100%)`
          : `radial-gradient(circle at 50% 34%, ${hexToRgba(effectiveBg, 0.56)} 0%, ${hexToRgba(effectiveBg, 0.76)} 54%, ${hexToRgba(effectiveBg, 0.92)} 100%)`
        : 'radial-gradient(circle at 50% 34%, rgba(11,10,9,0.62) 0%, rgba(11,10,9,0.78) 54%, rgba(11,10,9,0.92) 100%)'
      : 'radial-gradient(circle at 50% 50%, rgba(11,10,9,0.78) 0%, rgba(11,10,9,0.58) 46%, rgba(11,10,9,0.88) 100%)';

  const glowAlpha = isDashboard ? 0.14 : isMenu ? (isLightBackdrop ? 0.24 : 0.22) : 0.22;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500 select-none"
      style={{ backgroundColor: effectiveBg, contain: 'strict' }}
    >
      <div
        className={`absolute -inset-x-[28%] -inset-y-[24%] flex -rotate-12 flex-col justify-center gap-4 transition-opacity duration-500 sm:gap-5 ${rowOpacityClass}`}
      >
        {activeRows.map((row) => (
          <div
            key={row.id}
            className={`flex w-max ${row.reverse ? 'login-marquee-right' : 'login-marquee-left'}`}
            style={{ animationDuration: `${row.duration + durationExtra}s` }}
          >
            {[0, 1].map((dup) => (
              <div
                key={`${row.id}-dup-${dup}`}
                className="flex shrink-0 items-stretch gap-4 pr-4 sm:gap-5 sm:pr-5"
              >
                {row.items.map((item) => {
                  const broken = !item.image || failedImages[item.image];
                  return (
                    <div
                      key={`${row.id}-${dup}-${item.id}`}
                      className="flex w-[256px] shrink-0 items-center gap-3.5 overflow-hidden rounded-xl border p-2.5 transition-colors duration-500 sm:w-[286px]"
                      style={{
                        borderColor: cardBorder,
                        backgroundColor: cardBg,
                      }}
                    >
                      <div
                        className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-lg"
                        style={{ backgroundColor: cardImgBg }}
                      >
                        {!broken ? (
                          <img
                            src={item.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [item.image]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center"
                            style={{ color: cardMutedText }}
                          >
                            <Utensils className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 pr-1">
                        <p className="truncate text-[11px]" style={{ color: cardMutedText }}>
                          {item.category[lang] || item.category.az}
                          {item.portion ? ` · ${item.portion}` : ''}
                        </p>
                        <p
                          className="mt-0.5 truncate text-sm font-semibold"
                          style={{ color: effectiveText }}
                        >
                          {item.name[lang] || item.name.az}
                        </p>
                        {item.price && (
                          <p
                            className="mt-1.5 font-mono text-xs font-semibold tabular-nums transition-colors duration-500"
                            style={{ color: isMenu || isDashboard ? effectiveAccent : '#C9A46B' }}
                          >
                            {item.price}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Calibrated Radial Scrim harmonized to the restaurant's logo/brand canvas */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{ background: scrimGradient }}
      />

      {/* Ambient Brand Accent Glow (pure radial-gradient without GPU blur-3xl pass) */}
      <div
        className={`login-glow-drift absolute rounded-full transition-all duration-700 ${
          isDashboard
            ? 'top-1/3 left-[58%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2'
            : isMenu
              ? 'top-[28%] left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2'
              : 'top-1/2 left-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2'
        }`}
        style={{
          background: `radial-gradient(circle, ${hexToRgba(effectiveAccent, glowAlpha)} 0%, ${hexToRgba(effectiveAccent, glowAlpha * 0.42)} 38%, ${hexToRgba(effectiveAccent, 0)} 72%)`,
        }}
      />
    </div>
  );
}
