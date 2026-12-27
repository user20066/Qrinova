import { useMemo } from 'react';
import { ArrowRight, BarChart3, Eye, MessageSquare, Star, TrendingUp, Utensils } from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import type { Language } from '../../types/menu';
import type {
  AnalyticsMetricDoc,
  CategoryDoc,
  CustomerReviewDoc,
  ItemDoc,
  ReviewTag,
} from '../../types/saas';

interface AnalyticsPanelProps {
  metrics: AnalyticsMetricDoc[];
  categories: CategoryDoc[];
  items: ItemDoc[];
  reviews: CustomerReviewDoc[];
  onOpenReviews?: () => void;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    totalViews: string;
    last7Views: string;
    avgRating: string;
    googleRedirects: string;
    dailyTitle: string;
    topCategories: string;
    topItems: string;
    ratingDist: string;
    internalReviewsTitle: string;
    internalReviewsSub: string;
    openAllReviews: string;
    noInternalReviews: string;
    noComment: string;
    table: string;
    statusNew: string;
    statusResolved: string;
    tags: Record<ReviewTag, string>;
    noData: string;
    viewsUnit: string;
  }
> = {
  az: {
    title: 'Sadə Menyu Statistikası',
    subtitle:
      'QR menyunun açılış sayı, son 7 günlük dinamika, ən çox baxılan bölmə və məhsullar, həmçinin 1–3★ daxili rəylər.',
    totalViews: 'Ümumi menyu baxışı',
    last7Views: 'Son 7 gün',
    avgRating: 'Orta dəyərləndirmə',
    googleRedirects: 'Google Maps yönləndirmə',
    dailyTitle: 'Son 7 günün menyu baxışları',
    topCategories: 'Ən çox baxılan kateqoriyalar',
    topItems: 'Ən çox baxılan məhsullar',
    ratingDist: 'Ulduz paylanması',
    internalReviewsTitle: 'Daxili dəyərləndirmələr və rəylər (1–3★)',
    internalReviewsSub: '1–3 ulduzlu dəyərləndirmələr avtomatik olaraq birbaşa buraya və Rəylər bölməsinə düşür.',
    openAllReviews: 'Bütün rəylərə bax',
    noInternalReviews: 'Hələ 1–3 ulduzlu daxili rəy daxil olmayıb.',
    noComment: 'Əlavə rəy mətni yazılmayıb.',
    table: 'Masa',
    statusNew: 'Yeni',
    statusResolved: 'Həll olundu',
    tags: {
      food: 'Mətbəx',
      service: 'Xidmət',
      speed: 'Sürət',
      ambience: 'Atmosfer',
      value: 'Qiymət',
    },
    noData: 'Məlumatlar qonaqlar menyunu açdıqca avtomatik toplanacaq.',
    viewsUnit: 'baxış',
  },
  ru: {
    title: 'Простая статистика меню',
    subtitle:
      'Открытия QR-меню, динамика за 7 дней, популярные разделы и блюда, а также внутренние отзывы 1–3★.',
    totalViews: 'Всего открытий',
    last7Views: 'За последние 7 дней',
    avgRating: 'Средняя оценка',
    googleRedirects: 'Переходы в Google Maps',
    dailyTitle: 'Просмотры меню за 7 дней',
    topCategories: 'Популярные категории',
    topItems: 'Популярные блюда',
    ratingDist: 'Распределение оценок',
    internalReviewsTitle: 'Внутренние оценки и отзывы (1–3★)',
    internalReviewsSub: 'Оценки 1–3★ автоматически попадают сюда и в раздел «Отзывы».',
    openAllReviews: 'Все отзывы',
    noInternalReviews: 'Внутренних отзывов с оценкой 1–3★ пока нет.',
    noComment: 'Без текстового комментария.',
    table: 'Столик',
    statusNew: 'Новый',
    statusResolved: 'Решён',
    tags: {
      food: 'Кухня',
      service: 'Сервис',
      speed: 'Скорость',
      ambience: 'Атмосфера',
      value: 'Цена',
    },
    noData: 'Статистика появится автоматически, когда гости откроют меню.',
    viewsUnit: 'просм.',
  },
  en: {
    title: 'Simple Menu Analytics',
    subtitle:
      'Track total menu opens, 7-day visit trends, top categories, most viewed dishes, and internal 1–3★ feedback.',
    totalViews: 'Total menu views',
    last7Views: 'Last 7 days',
    avgRating: 'Average rating',
    googleRedirects: 'Google Maps redirects',
    dailyTitle: 'Menu views (last 7 days)',
    topCategories: 'Top viewed categories',
    topItems: 'Top viewed dishes',
    ratingDist: 'Rating distribution',
    internalReviewsTitle: 'Internal ratings & reviews (1–3★)',
    internalReviewsSub: '1–3★ ratings and written notes automatically land right here and in the Reviews tab.',
    openAllReviews: 'View all reviews',
    noInternalReviews: 'No 1–3★ internal reviews received yet.',
    noComment: 'No written review provided.',
    table: 'Table',
    statusNew: 'New',
    statusResolved: 'Resolved',
    tags: {
      food: 'Food',
      service: 'Service',
      speed: 'Speed',
      ambience: 'Ambience',
      value: 'Value',
    },
    noData: 'Analytics will populate automatically as guests browse your QR menu.',
    viewsUnit: 'views',
  },
};

function buildLast7Days(): { key: string; shortLabel: string }[] {
  const days: { key: string; shortLabel: string }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      key: `day-${yyyy}-${mm}-${dd}`,
      shortLabel: `${dd}.${mm}`,
    });
  }
  return days;
}

export function AnalyticsPanel({
  metrics,
  categories,
  items,
  reviews,
  onOpenReviews,
}: AnalyticsPanelProps) {
  const { lang } = useLanguage();
  const c = COPY[lang];

  const { totalViews, dailyBars, last7Total, topCategories, topItems, ratingStats, internalReviews } =
    useMemo(() => {
      const byId = new Map(metrics.map((m) => [m.id, m]));
      const catMap = new Map(categories.map((cat) => [cat.id, cat]));
      const itemMap = new Map(items.map((it) => [it.id, it]));

      const overviewCount = byId.get('overview')?.count ?? 0;

      const last7 = buildLast7Days().map((d) => ({
        ...d,
        count: byId.get(d.key)?.count ?? 0,
      }));
      const last7Sum = last7.reduce((sum, d) => sum + d.count, 0);

      const catList = metrics
        .filter((m) => m.kind === 'category' && m.targetId)
        .map((m) => ({
          id: m.targetId!,
          name: catMap.get(m.targetId!)?.name.az ?? m.label ?? m.targetId!,
          count: m.count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const itemList = metrics
        .filter((m) => m.kind === 'item' && m.targetId)
        .map((m) => ({
          id: m.targetId!,
          name: itemMap.get(m.targetId!)?.name.az ?? m.label ?? m.targetId!,
          imageUrl: itemMap.get(m.targetId!)?.imageUrl ?? '',
          count: m.count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      const dist = [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: reviews.filter((r) => r.rating === stars).length,
      }));
      const totalRev = reviews.length;
      const avg =
        totalRev > 0
          ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalRev).toFixed(1)
          : '—';
      const googleRedirects = reviews.filter((r) => r.routedToGoogle).length;
      const lowReviews = reviews.filter((r) => r.rating <= 3).slice(0, 12);

      return {
        totalViews: Math.max(overviewCount, last7Sum),
        dailyBars: last7,
        last7Total: last7Sum,
        topCategories: catList,
        topItems: itemList,
        ratingStats: { dist, totalRev, avg, googleRedirects },
        internalReviews: lowReviews,
      };
    }, [metrics, categories, items, reviews]);

  const maxDay = Math.max(1, ...dailyBars.map((d) => d.count));
  const maxCat = Math.max(1, ...topCategories.map((x) => x.count));
  const maxItem = Math.max(1, ...topItems.map((x) => x.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">{c.title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{c.subtitle}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{c.totalViews}</span>
            <Eye className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">{totalViews}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{c.last7Views}</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">{last7Total}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{c.avgRating}</span>
            <Star className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-300 tabular-nums">{ratingStats.avg}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{c.googleRedirects}</span>
            <BarChart3 className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums">
            {ratingStats.googleRedirects}
          </p>
        </div>
      </div>

      {/* 7-day trend + rating distribution */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-white">{c.dailyTitle}</h2>
          <div className="mt-5 grid grid-cols-7 items-end gap-2.5 h-44">
            {dailyBars.map((bar) => {
              const pct = Math.max(6, Math.round((bar.count / maxDay) * 100));
              return (
                <div key={bar.key} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300 tabular-nums">
                    {bar.count}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-amber-500/70 to-amber-300 transition-all"
                      style={{ height: `${bar.count === 0 ? 6 : pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500 tabular-nums">{bar.shortLabel}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
          <h2 className="text-sm font-semibold text-white">{c.ratingDist}</h2>
          <div className="mt-4 space-y-2.5">
            {ratingStats.dist.map((row) => {
              const pct =
                ratingStats.totalRev > 0
                  ? Math.round((row.count / ratingStats.totalRev) * 100)
                  : 0;
              return (
                <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 font-semibold text-amber-300 tabular-nums">
                    {row.stars}★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-zinc-400 tabular-nums">{row.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Internal 1–3★ Ratings & Written Reviews inside Statistics */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              {c.internalReviewsTitle}{' '}
              <span className="ml-1 text-xs font-normal text-zinc-400 tabular-nums">
                ({internalReviews.length})
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">{c.internalReviewsSub}</p>
          </div>
          {onOpenReviews && (
            <button
              type="button"
              onClick={onOpenReviews}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/20"
            >
              <span>{c.openAllReviews}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {internalReviews.length === 0 ? (
          <div className="flex items-center gap-2.5 py-6 text-xs text-zinc-500">
            <MessageSquare className="h-4 w-4 shrink-0 text-zinc-600" />
            <span>{c.noInternalReviews}</span>
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {internalReviews.map((rev) => {
              const dateStr = rev.createdAt
                ? rev.createdAt.toDate().toLocaleString(lang === 'ru' ? 'ru-RU' : 'az-AZ', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';
              const tagText =
                rev.tags && rev.tags.length > 0
                  ? rev.tags.map((tg) => c.tags[tg] ?? tg).join(', ')
                  : '';

              return (
                <div key={rev.id} className="py-3.5 first:pt-4 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-zinc-400">
                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-300 tabular-nums">
                        {rev.rating}★
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={rev.status === 'resolved' ? 'text-emerald-400' : 'text-rose-300'}>
                        {rev.status === 'resolved' ? c.statusResolved : c.statusNew}
                      </span>
                      {rev.tableNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {c.table} #{rev.tableNumber}
                          </span>
                        </>
                      )}
                      {tagText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-zinc-300">{tagText}</span>
                        </>
                      )}
                    </div>
                    {dateStr && <span className="text-[11px] text-zinc-500 tabular-nums">{dateStr}</span>}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
                    {rev.comment ? rev.comment : <span className="text-zinc-500">{c.noComment}</span>}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Categories & Top Items */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
          <h2 className="text-sm font-semibold text-white">{c.topCategories}</h2>
          {topCategories.length === 0 ? (
            <p className="mt-4 text-xs text-zinc-500">{c.noData}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-zinc-200">{cat.name}</span>
                    <span className="shrink-0 text-zinc-400 tabular-nums">
                      {cat.count} {c.viewsUnit}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-amber-400/85"
                      style={{ width: `${Math.max(8, Math.round((cat.count / maxCat) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
          <h2 className="text-sm font-semibold text-white">{c.topItems}</h2>
          {topItems.length === 0 ? (
            <p className="mt-4 text-xs text-zinc-500">{c.noData}</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topItems.map((it) => (
                <div key={it.id} className="flex items-center gap-3">
                  {it.imageUrl ? (
                    <img
                      src={it.imageUrl}
                      alt={it.name}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-500">
                      <Utensils className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-zinc-200">{it.name}</span>
                      <span className="shrink-0 text-zinc-400 tabular-nums">
                        {it.count} {c.viewsUnit}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-emerald-400/85"
                        style={{
                          width: `${Math.max(8, Math.round((it.count / maxItem) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
