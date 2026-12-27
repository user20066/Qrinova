import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import { pickLocalized, type MenuLanguage } from '../types/menu';
import type { CampaignPopupConfig } from '../types/saas';

interface MenuCampaignPopupProps {
  restaurantId: string;
  popup?: CampaignPopupConfig;
  lang: MenuLanguage;
  accentColor: string;
  onJumpToCategory?: (categoryId: string) => void;
}

export function MenuCampaignPopup({
  restaurantId,
  popup,
  lang,
  accentColor,
  onJumpToCategory,
}: MenuCampaignPopupProps) {
  const [open, setOpen] = useState(false);
  const isRtl = lang === 'ar';
  const t = TRANSLATIONS[lang].stories;

  useEffect(() => {
    if (!popup || !popup.enabled) return;
    const hasContent = Boolean(
      popup.title?.az?.trim() || popup.body?.az?.trim() || popup.imageUrl?.trim(),
    );
    if (!hasContent) return;

    const storageKey = `qrinova_popup_seen_${restaurantId}`;
    if (popup.showOncePerSession) {
      try {
        if (window.sessionStorage.getItem(storageKey) === '1') return;
      } catch {
        // ignore storage restrictions
      }
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
      if (popup.showOncePerSession) {
        try {
          window.sessionStorage.setItem(storageKey, '1');
        } catch {
          // ignore
        }
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [restaurantId, popup]);

  if (!open || !popup) return null;

  const title = pickLocalized(popup.title, lang);
  const body = pickLocalized(popup.body, lang);
  const cta = pickLocalized(popup.ctaLabel, lang) || t.viewCategory;

  return (
    <div
      role="dialog"
      aria-modal="true"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/15 bg-[#141210] text-[#F5F1EA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t.close}
          className="absolute top-3 right-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/80"
        >
          <X className="h-4 w-4" />
        </button>

        {popup.imageUrl && (
          <div className="relative h-48 w-full overflow-hidden">
            <img
              src={popup.imageUrl}
              alt={title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-transparent to-black/25" />
          </div>
        )}

        <div className="space-y-3 p-5">
          {!popup.imageUrl && (
            <div
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
          )}

          {title && <h3 className="text-lg font-bold leading-snug text-white">{title}</h3>}
          {body && <p className="text-sm leading-relaxed text-[#C7BFAF]">{body}</p>}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                if (popup.linkedCategoryId && onJumpToCategory) {
                  onJumpToCategory(popup.linkedCategoryId);
                }
                setOpen(false);
              }}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition hover:brightness-110"
              style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
            >
              <span>{cta}</span>
              {isRtl ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
