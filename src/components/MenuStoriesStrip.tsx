import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import { pickLocalized, type MenuLanguage } from '../types/menu';
import type { StoryDoc } from '../types/saas';

interface MenuStoriesStripProps {
  stories: StoryDoc[];
  lang: MenuLanguage;
  accentColor: string;
  textColor: string;
  surfaceColor: string;
  onJumpToCategory?: (categoryId: string) => void;
}

const STORY_DURATION_MS = 5200;

export function MenuStoriesStrip({
  stories,
  lang,
  accentColor,
  textColor,
  surfaceColor,
  onJumpToCategory,
}: MenuStoriesStripProps) {
  const activeStories = stories.filter((s) => s.active !== false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [viewedIds, setViewedIds] = useState<Record<string, boolean>>({});
  const t = TRANSLATIONS[lang].stories;
  const isRtl = lang === 'ar';

  useEffect(() => {
    if (openIndex === null) return;
    const current = activeStories[openIndex];
    if (!current) {
      setOpenIndex(null);
      return;
    }
    setViewedIds((prev) => (prev[current.id] ? prev : { ...prev, [current.id]: true }));
    setProgress(0);

    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= STORY_DURATION_MS) {
        window.clearInterval(timer);
        setOpenIndex((idx) => {
          if (idx === null) return null;
          return idx + 1 < activeStories.length ? idx + 1 : null;
        });
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [openIndex, activeStories.length]);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenIndex(null);
      if (e.key === 'ArrowRight') {
        setOpenIndex((idx) => {
          if (idx === null) return null;
          const next = isRtl ? idx - 1 : idx + 1;
          return next >= 0 && next < activeStories.length ? next : null;
        });
      }
      if (e.key === 'ArrowLeft') {
        setOpenIndex((idx) => {
          if (idx === null) return null;
          const next = isRtl ? idx + 1 : idx - 1;
          return next >= 0 && next < activeStories.length ? next : idx;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex, activeStories.length, isRtl]);

  if (activeStories.length === 0) return null;

  const activeStory = openIndex !== null ? activeStories[openIndex] : null;

  const goPrev = () => {
    setOpenIndex((idx) => (idx !== null && idx > 0 ? idx - 1 : idx));
  };
  const goNext = () => {
    setOpenIndex((idx) =>
      idx !== null && idx + 1 < activeStories.length ? idx + 1 : null,
    );
  };

  return (
    <>
      <section aria-label={t.sectionLabel} className="mb-4">
        <div className="flex gap-3.5 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {activeStories.map((story, idx) => {
            const seen = Boolean(viewedIds[story.id]);
            const title = pickLocalized(story.title, lang);
            const badge = pickLocalized(story.badge, lang);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => setOpenIndex(idx)}
                className="group flex w-[76px] shrink-0 cursor-pointer flex-col items-center gap-1.5 text-center focus:outline-none"
              >
                <div
                  className="relative h-[68px] w-[68px] rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-[1.04]"
                  style={{
                    background: seen
                      ? 'rgba(160,160,160,0.3)'
                      : `linear-gradient(135deg, ${accentColor}, #F3D99B, ${accentColor})`,
                  }}
                >
                  <div
                    className="h-full w-full overflow-hidden rounded-full p-[2px]"
                    style={{ backgroundColor: surfaceColor }}
                  >
                    {story.imageUrl ? (
                      <img
                        src={story.imageUrl}
                        alt={title}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center rounded-full"
                        style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
                      >
                        <Sparkles className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  {badge && (
                    <span
                      className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 truncate max-w-[68px] rounded px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-wider shadow"
                      style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <span
                  className="line-clamp-1 w-full text-[11px] font-medium"
                  style={{ color: textColor, opacity: seen ? 0.65 : 0.94 }}
                >
                  {title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {activeStory && openIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-0 sm:p-6 backdrop-blur-md"
          onClick={() => setOpenIndex(null)}
        >
          <div
            className="relative flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#0E0D0C] sm:h-[82vh] sm:max-h-[760px] sm:rounded-3xl sm:border sm:border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Background visual */}
            {activeStory.imageUrl ? (
              <img
                src={activeStory.imageUrl}
                alt={pickLocalized(activeStory.title, lang)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 30% 25%, ${accentColor}44, #0E0D0C 72%)`,
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/92" />

            {/* Top Progress Bars */}
            <div className="relative z-20 flex gap-1.5 px-4 pt-4">
              {activeStories.map((st, idx) => (
                <div
                  key={st.id}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
                >
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-75"
                    style={{
                      width:
                        idx < openIndex
                          ? '100%'
                          : idx === openIndex
                            ? `${progress}%`
                            : '0%',
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Header */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-3">
              <div className="flex items-center gap-2">
                {pickLocalized(activeStory.badge, lang) && (
                  <span
                    className="rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
                  >
                    {pickLocalized(activeStory.badge, lang)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpenIndex(null)}
                aria-label={t.close}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tap navigation zones */}
            <div className="relative z-10 flex flex-1">
              <button
                type="button"
                aria-label="Previous"
                onClick={isRtl ? goNext : goPrev}
                className="h-full w-1/3 cursor-pointer bg-transparent focus:outline-none"
              />
              <button
                type="button"
                aria-label="Next"
                onClick={isRtl ? goPrev : goNext}
                className="h-full w-2/3 cursor-pointer bg-transparent focus:outline-none"
              />
            </div>

            {/* Footer content */}
            <div className="relative z-20 space-y-3 px-5 pb-7 pt-4 text-white">
              <h3 className="text-2xl font-bold leading-tight">
                {pickLocalized(activeStory.title, lang)}
              </h3>
              {pickLocalized(activeStory.caption, lang) && (
                <p className="text-sm leading-relaxed text-white/85">
                  {pickLocalized(activeStory.caption, lang)}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                {activeStory.linkedCategoryId && onJumpToCategory ? (
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToCategory(activeStory.linkedCategoryId!);
                      setOpenIndex(null);
                    }}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-lg transition hover:brightness-110"
                    style={{ backgroundColor: accentColor, color: '#0E0D0C' }}
                  >
                    <span>
                      {pickLocalized(activeStory.ctaLabel, lang) || t.viewCategory}
                    </span>
                    {isRtl ? (
                      <ChevronLeft className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                ) : (
                  <span className="text-xs text-white/55">{t.tapHint}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
