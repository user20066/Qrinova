import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Star, X } from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import { submitCustomerReview } from '../lib/firestoreService';
import type { MenuLanguage } from '../types/menu';
import type { ReviewTag } from '../types/saas';

interface SmartRatingModalProps {
  open: boolean;
  restaurantId: string;
  restaurantName: string;
  googleMapsUrl?: string;
  initialTable?: string;
  lang: MenuLanguage;
  accentColor: string;
  onClose: () => void;
}

const ALL_TAGS: ReviewTag[] = ['food', 'service', 'speed', 'ambience', 'value'];

function sanitizeExternalUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

async function copyReviewTextSilently(text: string): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(clean);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = clean;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function SmartRatingModal({
  open,
  restaurantId,
  restaurantName,
  googleMapsUrl,
  initialTable = '',
  lang,
  accentColor,
  onClose,
}: SmartRatingModalProps) {
  const t = TRANSLATIONS[lang].rating;
  const isRtl = lang === 'ar';

  const [rating, setRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<ReviewTag[]>([]);
  const [tableNumber, setTableNumber] = useState(initialTable);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<'idle' | 'internal' | 'google'>('idle');
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);

  if (!open) return null;

  const safeGoogleUrl = sanitizeExternalUrl(googleMapsUrl);

  const resetAndClose = () => {
    setRating(0);
    setSelectedTags([]);
    setComment('');
    setSubmitting(false);
    setOutcome('idle');
    setCopiedToClipboard(false);
    onClose();
  };

  const toggleTag = (tag: ReviewTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag].slice(0, 5),
    );
  };

  const triggerGoogleNavigation = (url: string) => {
    try {
      const inIframe = window.self !== window.top;
      if (inIframe) {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        window.location.assign(url);
      }
    } catch {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5 || submitting) return;

    const isHigh = rating > 3;
    const shouldRouteToGoogle = isHigh && Boolean(safeGoogleUrl);
    const trimmedComment = comment.trim();

    setSubmitting(true);

    let copied = false;
    if (shouldRouteToGoogle && trimmedComment) {
      copied = await copyReviewTextSilently(trimmedComment);
    }

    const savePromise = submitCustomerReview({
      restaurantId,
      rating,
      routedToGoogle: shouldRouteToGoogle,
      tags: selectedTags,
      comment: trimmedComment,
      tableNumber: tableNumber || initialTable,
      lang,
    }).catch(() => {
      // keep UX smooth even if offline
    });

    if (shouldRouteToGoogle) {
      // Give Firestore a brief window to flush before navigating away
      await Promise.race([
        savePromise,
        new Promise<void>((resolve) => window.setTimeout(resolve, 750)),
      ]);
      setCopiedToClipboard(copied);
      setOutcome('google');
      setSubmitting(false);
      window.setTimeout(() => {
        triggerGoogleNavigation(safeGoogleUrl);
      }, 280);
      return;
    }

    await savePromise;
    setOutcome('internal');
    setSubmitting(false);
  };

  const isDone = outcome !== 'idle';

  return (
    <div
      role="dialog"
      aria-modal="true"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-white/12 bg-[#141210] p-5 text-[#F5F1EA] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#B8AE9E]">
              {restaurantName}
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-white">{t.sheetTitle}</h3>
            <p className="mt-0.5 text-xs text-[#A8A095]">{t.sheetSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label={t.closeBtn}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/8 text-zinc-300 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Unified 1-5 Star + Single Submit Form (background routing on submit) */}
        {!isDone && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-2xl border border-white/8 bg-[#0E0D0C] px-4 py-4 text-center">
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} / 5`}
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl transition-transform hover:scale-110 active:scale-95"
                    >
                      <Star
                        className="h-8 w-8 transition-colors"
                        style={{
                          color: active ? accentColor : 'rgba(255,255,255,0.22)',
                          fill: active ? accentColor : 'transparent',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
              {rating === 0 && <p className="mt-2 text-xs text-[#8E867B]">{t.tapStarHint}</p>}
            </div>

            {rating >= 1 && (
              <div className="space-y-3.5">
                <div>
                  <p className="mb-1.5 text-[11px] font-medium text-[#B8AE9E]">{t.tagsLabel}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_TAGS.map((tag) => {
                      const selected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className="min-h-[36px] cursor-pointer rounded-lg border px-3 text-xs font-medium transition"
                          style={{
                            borderColor: selected ? accentColor : 'rgba(255,255,255,0.12)',
                            backgroundColor: selected ? `${accentColor}22` : 'rgba(255,255,255,0.03)',
                            color: selected ? accentColor : '#D6CFC5',
                          }}
                        >
                          {t.tags[tag]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-1">
                    <label className="mb-1 block text-[11px] font-medium text-[#B8AE9E]">
                      {t.tableLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder={t.tablePlaceholder}
                      className="min-h-[44px] w-full rounded-xl border border-white/12 bg-[#0C0B0A] px-3 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-[#B8AE9E]">
                      {t.commentLabel}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={t.commentPlaceholder}
                      className="w-full rounded-xl border border-white/12 bg-[#0C0B0A] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                  style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
                >
                  {submitting ? t.submittingBtn : t.submitBtn}
                </button>
              </div>
            )}
          </form>
        )}

        {/* 1-3 Stars (or no Google URL) -> Quiet Thank You */}
        {outcome === 'internal' && (
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0E0D0C] p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
            <div>
              <h4 className="text-base font-bold text-white">{t.thanksLowTitle}</h4>
              <p className="mt-1 text-xs leading-relaxed text-[#B8AE9E]">
                {t.thanksLowSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
              style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
            >
              {t.closeBtn}
            </button>
          </div>
        )}

        {/* 4-5 Stars -> Copied & Direct Google Maps Handoff (with fallback button) */}
        {outcome === 'google' && (
          <div className="space-y-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
            <div>
              <h4 className="text-base font-bold text-white">{t.highTitle}</h4>
              <p className="mt-1 text-xs leading-relaxed text-[#CFC8BA]">
                {copiedToClipboard ? t.copiedGoogleSubtitle : t.redirectingGoogleSubtitle}
              </p>
            </div>
            {safeGoogleUrl && (
              <a
                href={safeGoogleUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={resetAndClose}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition hover:brightness-110"
                style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
              >
                <ExternalLink className="h-4 w-4" />
                <span>{t.openGoogleMapsBtn}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
