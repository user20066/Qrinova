import type { Timestamp } from 'firebase/firestore';
import type { FeaturedBadge, LocalizedText, MenuItemSize, MenuLanguage } from './menu';

export type RestaurantTheme = 'dark' | 'light';

export type SeasonalThemeId =
  | 'auto'
  | 'none'
  | 'new_year'
  | 'novruz'
  | 'halloween'
  | 'valentine'
  | 'autumn'
  | 'spring';

export type ActiveSeasonalThemeId = Exclude<SeasonalThemeId, 'auto' | 'none'>;

export type MenuTemplateId =
  | 'editorial-dark'
  | 'bistro-light'
  | 'modern-minimal'
  | 'vibrant-cafe';

export type MenuHeadingFont =
  | 'Cormorant Garamond'
  | 'Playfair Display'
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Manrope'
  | 'Outfit';

export type MenuBodyFont = 'Plus Jakarta Sans' | 'DM Sans' | 'Manrope' | 'Outfit';

export type MenuLayoutMode = 'grid' | 'list' | 'editorial';

export type MenuCardRadius = 'sharp' | 'rounded' | 'soft';

export interface MenuDesignConfig {
  template: MenuTemplateId;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  accentColor: string;
  headingFont: MenuHeadingFont;
  bodyFont: MenuBodyFont;
  layoutMode: MenuLayoutMode;
  cardRadius: MenuCardRadius;
  showCover: boolean;
  showIngredients: boolean;
  showFolderImages: boolean;
}

export interface CampaignPopupConfig {
  enabled: boolean;
  title: LocalizedText;
  body: LocalizedText;
  ctaLabel: LocalizedText;
  imageUrl: string;
  linkedCategoryId?: string;
  showOncePerSession: boolean;
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DayHoursSchedule {
  open: string;
  close: string;
  closed: boolean;
}

export type WeeklyHoursSchedule = Record<DayKey, DayHoursSchedule>;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  restaurantId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RestaurantDoc {
  id: string;
  ownerId: string;
  slug: string;
  name: string;
  theme: RestaurantTheme;
  accentColor: string;
  designConfig?: MenuDesignConfig;
  loginName?: string;
  logoUrl?: string;
  coverUrl?: string;
  address?: string;
  hours?: string;
  weeklyHours?: WeeklyHoursSchedule;
  wifiName?: string;
  wifiPassword?: string;
  aiAssistantEnabled?: boolean;
  seasonalTheme?: SeasonalThemeId;
  phone?: string;
  instagram?: string;
  serviceChargePercent?: number;
  googleMapsUrl?: string;
  campaignPopup?: CampaignPopupConfig;
  active: boolean;
  setupCompleted: boolean;
  menuImportUsed?: boolean;
  menuImportCompletedAt?: Timestamp;
  sessionStartAt?: Timestamp;
  sessionExpiresAt?: Timestamp;
  paymentConfirmedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CategoryDoc {
  id: string;
  restaurantId: string;
  parentId?: string;
  group: 'kitchen' | 'bar';
  order: number;
  name: LocalizedText;
  imageUrl: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ItemDoc {
  id: string;
  restaurantId: string;
  categoryId: string;
  price: number;
  hasSizes?: boolean;
  sizes?: MenuItemSize[];
  available: boolean;
  featured?: boolean;
  featuredBadge?: FeaturedBadge;
  order: number;
  portion?: string;
  name: LocalizedText;
  description?: LocalizedText;
  imageUrl: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StoryDoc {
  id: string;
  restaurantId: string;
  title: LocalizedText;
  caption: LocalizedText;
  badge?: LocalizedText;
  ctaLabel?: LocalizedText;
  linkedCategoryId?: string;
  imageUrl: string;
  order: number;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ReviewTag = 'food' | 'service' | 'speed' | 'ambience' | 'value';
export type ReviewStatus = 'new' | 'resolved';

export interface CustomerReviewDoc {
  id: string;
  restaurantId: string;
  rating: number;
  routedToGoogle: boolean;
  tags?: ReviewTag[];
  comment: string;
  tableNumber?: string;
  lang: MenuLanguage;
  status: ReviewStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AnalyticsMetricKind = 'overview' | 'day' | 'category' | 'item';

export interface AnalyticsMetricDoc {
  id: string;
  restaurantId: string;
  kind: AnalyticsMetricKind;
  targetId?: string;
  label?: string;
  count: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type DemoRequestStatus = 'new' | 'contacted' | 'closed';
export type DemoRequestPlanId = 'starter' | 'pro' | 'premium' | 'custom';
export type DemoRequestBillingCycle = 'monthly' | 'annual';

export interface DemoRequestDoc {
  id: string;
  restaurantName: string;
  contactName: string;
  phone: string;
  planId: DemoRequestPlanId;
  billingCycle: DemoRequestBillingCycle;
  note: string;
  lang: 'az' | 'ru' | 'en';
  status: DemoRequestStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function sanitizeId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
