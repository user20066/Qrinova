import { HERO_IMAGE, MENU_IMAGES } from '../data/menuData';

export interface GalleryAsset {
  id: string;
  label: string;
  category: string;
  url: string;
}

export const STUDIO_GALLERY: GalleryAsset[] = [
  { id: 'hero-table', label: 'Təndir & şam masası', category: 'Ümumi', url: HERO_IMAGE },
  { id: 'bread-pastrami', label: '4 pendir pastrami', category: 'Təndir', url: MENU_IMAGES.breadPastrami },
  { id: 'khachapuri', label: 'Acar xaçapuri', category: 'Təndir', url: MENU_IMAGES.khachapuriPizza },
  { id: 'ganja-breakfast', label: 'Gəncə səhəri', category: 'Səhər', url: MENU_IMAGES.ganjaBreakfast },
  { id: 'breakfast-eggs', label: 'Pomidor yumurta & blinçik', category: 'Səhər', url: MENU_IMAGES.breakfastEggs },
  { id: 'ribeye', label: 'Rib eye steyk', category: 'Əsas', url: MENU_IMAGES.ribeyeGrill },
  { id: 'skewers', label: 'Ət və toyuq şişləri', category: 'Əsas', url: MENU_IMAGES.skewersGrill },
  { id: 'burger-fries', label: 'Chef burger & kartof', category: 'Əsas', url: MENU_IMAGES.burgerFries },
  { id: 'seabass', label: 'Balıq / Seabass', category: 'Əsas', url: MENU_IMAGES.seabassFish },
  { id: 'rigatoni', label: 'Rigatoni pasta', category: 'Pasta', url: MENU_IMAGES.rigatoniTenderloin },
  { id: 'salad', label: 'Avokado & straçatella salat', category: 'Salat', url: MENU_IMAGES.saladFresh },
  { id: 'tomyam', label: 'Tom Yam şorbası', category: 'Şorba', url: MENU_IMAGES.soupTomYam },
  { id: 'borsch', label: 'Borş', category: 'Şorba', url: MENU_IMAGES.borschSoup },
  { id: 'sandwich', label: 'Qara çörək sendviç', category: 'Sendviç', url: MENU_IMAGES.sandwichToast },
  { id: 'honey-cake', label: 'Ballı tort & kofe', category: 'Şirniyyat', url: MENU_IMAGES.rafHoneyCake },
  { id: 'tiramisu', label: 'Tiramisu', category: 'Şirniyyat', url: MENU_IMAGES.tiramisuDessert },
  { id: 'ice-cream', label: 'Dondurma sundae', category: 'Şirniyyat', url: MENU_IMAGES.iceCreamSundae },
  { id: 'coffee', label: 'Cappuccino / Latte', category: 'Bar', url: MENU_IMAGES.coffeeEspresso },
  { id: 'iced-coffee', label: 'Buzlu kofe / Espresso', category: 'Bar', url: MENU_IMAGES.icedCoffee },
  { id: 'hot-chocolate', label: 'İsti şokolad', category: 'Bar', url: MENU_IMAGES.hotChocolate },
  { id: 'tea', label: 'Portağal & Jasmin çay', category: 'Bar', url: MENU_IMAGES.teaPot },
  { id: 'berry-mocktail', label: 'Giləmeyvə limonad', category: 'Bar', url: MENU_IMAGES.cocktailsDrinks },
  { id: 'tarragon', label: 'Tərxun / Sitrus limonad', category: 'Bar', url: MENU_IMAGES.tarragonLemonade },
  { id: 'water-juice', label: 'Mineral su & Portağal fresh', category: 'Bar', url: MENU_IMAGES.waterJuice },
];

export const ACCENT_PRESETS = [
  { label: 'Qızılı', hex: '#C9A46B' },
  { label: 'Zümrüd', hex: '#10B981' },
  { label: 'Mavi', hex: '#3B82F6' },
  { label: 'Bordo', hex: '#E11D48' },
  { label: 'Terrakota', hex: '#D97706' },
  { label: 'Gümüş', hex: '#94A3B8' },
] as const;
