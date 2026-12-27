import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Star,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import {
  deleteCustomerReview,
  updateCustomerReviewStatus,
} from '../../lib/firestoreService';
import type { Language } from '../../types/menu';
import type { CustomerReviewDoc, ReviewTag } from '../../types/saas';

interface ReviewsPanelProps {
  restaurantId: string;
  reviews: CustomerReviewDoc[];
  sessionKey?: string;
  onChanged: () => Promise<void>;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    total: string;
    avg: string;
    googleCount: string;
    privateUnread: string;
    filterAll: string;
    filterPrivate: string;
    filterGoogle: string;
    empty: string;
    statusNew: string;
    statusResolved: string;
    markResolved: string;
    reopen: string;
    table: string;
    googleRouted: string;
    privateNote: string;
    noComment: string;
    tags: Record<ReviewTag, string>;
  }
> = {
  az: {
    title: 'Müştəri Dəyərləndirmələri və Rəylər',
    subtitle:
      '4–5 ulduzlu məmnun müştərilər Google Maps-ə yönləndirilir, 1–3 ulduzlu daxili rəylər isə birbaşa buraya düşür.',
    total: 'Ümumi rəy',
    avg: 'Orta bal',
    googleCount: 'Google Maps (4–5★)',
    privateUnread: 'Yeni daxili rəy (1–3★)',
    filterAll: 'Hamısı',
    filterPrivate: 'Daxili rəylər (1–3★)',
    filterGoogle: 'Google Maps (4–5★)',
    empty: 'Hələ müştəri dəyərləndirməsi yoxdur.',
    statusNew: 'Yeni',
    statusResolved: 'Həll olundu',
    markResolved: 'Həll olundu',
    reopen: 'Yenidən aç',
    table: 'Masa',
    googleRouted: 'Google Maps-ə yönləndirildi',
    privateNote: 'Daxili rəy',
    noComment: 'Əlavə qeyd yazılmayıb.',
    tags: {
      food: 'Mətbəx',
      service: 'Xidmət',
      speed: 'Sürət',
      ambience: 'Atmosfer',
      value: 'Qiymət',
    },
  },
  ru: {
    title: 'Оценки и отзывы гостей',
    subtitle:
      'Оценки 4–5★ направляются в Google Maps, а отзывы 1–3★ приходят напрямую в этот раздел.',
    total: 'Всего оценок',
    avg: 'Средний балл',
    googleCount: 'Google Maps (4–5★)',
    privateUnread: 'Новые внутренние (1–3★)',
    filterAll: 'Все',
    filterPrivate: 'Внутренние (1–3★)',
    filterGoogle: 'Google Maps (4–5★)',
    empty: 'Оценок гостей пока нет.',
    statusNew: 'Новый',
    statusResolved: 'Решён',
    markResolved: 'Отметить решённым',
    reopen: 'Открыть снова',
    table: 'Столик',
    googleRouted: 'Направлен в Google Maps',
    privateNote: 'Внутренний отзыв',
    noComment: 'Без текстового комментария.',
    tags: {
      food: 'Кухня',
      service: 'Сервис',
      speed: 'Скорость',
      ambience: 'Атмосфера',
      value: 'Цена',
    },
  },
  en: {
    title: 'Guest Ratings & Reviews',
    subtitle:
      '4–5★ ratings route guests to Google Maps, while 1–3★ improvement notes land privately right here.',
    total: 'Total ratings',
    avg: 'Average score',
    googleCount: 'Google Maps (4–5★)',
    privateUnread: 'New internal (1–3★)',
    filterAll: 'All',
    filterPrivate: 'Internal (1–3★)',
    filterGoogle: 'Google Maps (4–5★)',
    empty: 'No customer ratings submitted yet.',
    statusNew: 'New',
    statusResolved: 'Resolved',
    markResolved: 'Mark resolved',
    reopen: 'Reopen',
    table: 'Table',
    googleRouted: 'Routed to Google Maps',
    privateNote: 'Internal feedback',
    noComment: 'No written note provided.',
    tags: {
      food: 'Food',
      service: 'Service',
      speed: 'Speed',
      ambience: 'Ambience',
      value: 'Value',
    },
  },
};

export function ReviewsPanel({
  restaurantId,
  reviews,
  sessionKey,
  onChanged,
}: ReviewsPanelProps) {
  const { lang } = useLanguage();
  const c = COPY[lang];
  const [filter, setFilter] = useState<'all' | 'private' | 'google'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : '—';
    const googleCount = reviews.filter((r) => r.rating >= 4).length;
    const privateUnread = reviews.filter((r) => r.rating <= 3 && r.status === 'new').length;
    return { total, avg, googleCount, privateUnread };
  }, [reviews]);

  const filtered = useMemo(() => {
    if (filter === 'private') return reviews.filter((r) => r.rating <= 3);
    if (filter === 'google') return reviews.filter((r) => r.rating >= 4);
    return reviews;
  }, [reviews, filter]);

  const toggleStatus = async (review: CustomerReviewDoc) => {
    setBusyId(review.id);
    try {
      await updateCustomerReviewStatus(
        restaurantId,
        review.id,
        review.status === 'resolved' ? 'new' : 'resolved',
        sessionKey,
      );
      await onChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setBusyId(reviewId);
    try {
      await deleteCustomerReview(restaurantId, reviewId, sessionKey);
      await onChanged();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">{c.title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{c.subtitle}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <p className="text-xs text-zinc-400">{c.total}</p>
          <p className="mt-1.5 text-2xl font-bold text-white tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <p className="text-xs text-zinc-400">{c.avg}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-2xl font-bold text-amber-300 tabular-nums">
            <Star className="h-5 w-5 fill-amber-300 text-amber-300" />
            {stats.avg}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <p className="text-xs text-zinc-400">{c.googleCount}</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-400 tabular-nums">
            {stats.googleCount}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4">
          <p className="text-xs text-zinc-400">{c.privateUnread}</p>
          <p className="mt-1.5 text-2xl font-bold text-rose-300 tabular-nums">
            {stats.privateUnread}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: c.filterAll },
            { id: 'private', label: c.filterPrivate },
            { id: 'google', label: c.filterGoogle },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filter === tab.id
                ? 'bg-amber-400 text-zinc-950'
                : 'border border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-zinc-900/50 px-6 py-12 text-center text-sm text-zinc-400">
          <MessageSquare className="mx-auto mb-2.5 h-6 w-6 text-zinc-500" />
          {c.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => {
            const isHigh = rev.rating >= 4;
            const dateStr = rev.createdAt
              ? rev.createdAt.toDate().toLocaleString(lang === 'ru' ? 'ru-RU' : 'az-AZ', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            return (
              <div
                key={rev.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/75 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          isHigh ? 'text-emerald-400' : 'text-rose-300'
                        }`}
                      >
                        {isHigh ? (
                          <span className="inline-flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            {c.googleRouted}
                          </span>
                        ) : (
                          c.privateNote
                        )}
                      </span>
                      {rev.tableNumber && (
                        <span className="text-xs text-zinc-400">
                          · {c.table} #{rev.tableNumber}
                        </span>
                      )}
                      <span className="text-[11px] uppercase text-zinc-500">· {rev.lang}</span>
                      {dateStr && <span className="text-[11px] text-zinc-500">· {dateStr}</span>}
                    </div>

                    {rev.tags && rev.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rev.tags.map((tg) => (
                          <span
                            key={tg}
                            className="rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {c.tags[tg] ?? tg}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-sm text-zinc-200">
                      {rev.comment ? rev.comment : <span className="text-zinc-500">{c.noComment}</span>}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => toggleStatus(rev)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        rev.status === 'resolved'
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {rev.status === 'resolved' ? c.statusResolved : c.markResolved}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleDelete(rev.id)}
                      className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
