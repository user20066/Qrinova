import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Utensils,
} from 'lucide-react';
import {
  BODY_FONTS,
  COLOR_SWATCH_PRESETS,
  DESIGN_TEMPLATES,
  HEADING_FONTS,
  LAYOUT_OPTIONS,
  RADIUS_MAP,
  getContrastText,
  isDarkColor,
  isValidHex,
  mixHex,
  resolveDesignConfig,
} from '../../lib/designTemplates';
import { updateRestaurantDesign } from '../../lib/firestoreService';
import {
  applyLogoPaletteToDesign,
  extractLogoPalette,
  hexToRgba,
  isFactoryDefaultDesign,
  type GeneratedLogoPalette,
  type LogoPaletteResult,
} from '../../lib/logoPalette';
import { resolveCategoryImage, resolveItemImage } from '../../lib/menuImageMatcher';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';
import { formatItemPrice, HERO_IMAGE, MENU_IMAGES } from '../../data/menuData';
import { detectCalendarSeasonalTheme } from '../../lib/seasonalThemes';
import { SeasonalOverlay } from '../SeasonalOverlay';
import { SeasonalCardFrame } from '../SeasonalCardFrame';
import type {
  CategoryDoc,
  ItemDoc,
  MenuBodyFont,
  MenuCardRadius,
  MenuDesignConfig,
  MenuHeadingFont,
  RestaurantDoc,
} from '../../types/saas';

interface MenuDesignStudioProps {
  restaurant: RestaurantDoc;
  sessionKey?: string;
  categories: CategoryDoc[];
  items: ItemDoc[];
  onSaved: () => Promise<void>;
}

const PREVIEW_SAMPLE_FOLDER_IMAGES = [
  { id: 'prev-1', imageUrl: MENU_IMAGES.ribeyeGrill },
  { id: 'prev-2', imageUrl: MENU_IMAGES.saladFresh },
  { id: 'prev-3', imageUrl: MENU_IMAGES.coffeeEspresso },
];

const PREVIEW_SAMPLE_ITEM_META = [
  { id: 'p-1', folderId: 'prev-1', portion: '300 g', price: 38, imageUrl: MENU_IMAGES.ribeyeGrill },
  { id: 'p-2', folderId: 'prev-1', portion: '320 g', price: 16, imageUrl: MENU_IMAGES.burgerFries },
  { id: 'p-3', folderId: 'prev-2', portion: '240 g', price: 14, imageUrl: MENU_IMAGES.saladFresh },
  { id: 'p-4', folderId: 'prev-3', portion: '250 ml', price: 6, imageUrl: MENU_IMAGES.coffeeEspresso },
];

export function MenuDesignStudio({
  restaurant,
  sessionKey,
  categories,
  items,
  onSaved,
}: MenuDesignStudioProps) {
  const { lang } = useLanguage();
  const t = ADMIN_TRANSLATIONS[lang].designStudio;
  const settingsT = ADMIN_TRANSLATIONS[lang].settings;
  const commonT = ADMIN_TRANSLATIONS[lang].common;

  const initialConfig = useMemo(
    () => resolveDesignConfig(restaurant),
    [restaurant],
  );

  const [draft, setDraft] = useState<MenuDesignConfig>(initialConfig);
  const [device, setDevice] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [previewFolderId, setPreviewFolderId] = useState<string>('all');
  const [previewSlideDir, setPreviewSlideDir] = useState<'left' | 'right' | 'neutral'>('neutral');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoPalette, setLogoPalette] = useState<LogoPaletteResult | null>(null);

  useEffect(() => {
    setDraft(initialConfig);
  }, [initialConfig]);

  useEffect(() => {
    const logoSrc = restaurant.logoUrl?.trim();
    if (!logoSrc) {
      setLogoPalette(null);
      return;
    }
    let cancelled = false;
    extractLogoPalette(logoSrc).then((res) => {
      if (cancelled) return;
      setLogoPalette(res);
      if (res && isFactoryDefaultDesign(restaurant.designConfig)) {
        setDraft((prev) =>
          isFactoryDefaultDesign(prev) ? applyLogoPaletteToDesign(prev, res.recommended) : prev,
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [restaurant.logoUrl, restaurant.designConfig]);

  const applyLogoPaletteVariant = (palette: GeneratedLogoPalette) => {
    setSavedMsg(false);
    setDraft((prev) => applyLogoPaletteToDesign(prev, palette));
  };

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(initialConfig),
    [draft, initialConfig],
  );

  const calendarAutoTheme = useMemo(() => detectCalendarSeasonalTheme(), []);

  const previewFolders = useMemo(() => {
    if (categories.length > 0) {
      const sorted = [...categories].sort((a, b) => a.order - b.order);
      const map = new Map<string, CategoryDoc[]>();
      const catById = new Map(sorted.map((c) => [c.id, c]));
      const validIds = new Set(sorted.map((c) => c.id));
      for (const c of sorted) {
        const key = c.parentId && validIds.has(c.parentId) ? c.parentId : '';
        const arr = map.get(key) ?? [];
        arr.push(c);
        map.set(key, arr);
      }
      const flat: Array<{ id: string; name: string; imageUrl?: string }> = [];
      const seen = new Set<string>();
      const walk = (parentKey: string) => {
        for (const node of map.get(parentKey) ?? []) {
          if (seen.has(node.id)) continue;
          seen.add(node.id);
          const parentCat = node.parentId ? catById.get(node.parentId) : undefined;
          flat.push({
            id: node.id,
            name: (node.name[lang] && node.name[lang].trim()) || node.name.az,
            imageUrl: resolveCategoryImage(node, parentCat?.name),
          });
          walk(node.id);
        }
      };
      walk('');
      return flat;
    }
    return PREVIEW_SAMPLE_FOLDER_IMAGES.map((f, i) => ({
      ...f,
      name: t.sampleFolders[i] ?? f.id,
    }));
  }, [categories, lang, t.sampleFolders]);

  const handlePreviewTabSelect = (nextId: string) => {
    if (nextId === previewFolderId) return;
    const ids = ['all', ...previewFolders.map((f) => f.id)];
    const prevIdx = ids.indexOf(previewFolderId);
    const nextIdx = ids.indexOf(nextId);
    setPreviewSlideDir(
      prevIdx >= 0 && nextIdx >= 0 ? (nextIdx > prevIdx ? 'left' : 'right') : 'neutral',
    );
    setPreviewFolderId(nextId);
  };

  const previewItems = useMemo(() => {
    const catById = new Map(categories.map((c) => [c.id, c]));
    const source =
      items.length > 0
        ? items
            .filter((i) => i.available)
            .slice(0, 8)
            .map((i) => ({
              id: i.id,
              folderId: i.categoryId,
              name: (i.name[lang] && i.name[lang].trim()) || i.name.az,
              desc:
                (i.description?.[lang] && i.description[lang]!.trim()) ||
                i.description?.az ||
                '',
              portion:
                i.hasSizes && i.sizes && i.sizes.length > 0
                  ? t.previewSizesCount(i.sizes.length)
                  : i.portion ?? '',
              priceLabel: formatItemPrice(i.price, i.hasSizes, i.sizes),
              imageUrl: resolveItemImage(i, catById.get(i.categoryId)),
            }))
        : PREVIEW_SAMPLE_ITEM_META.map((meta, idx) => ({
            ...meta,
            name: t.sampleItems[idx]?.name ?? meta.id,
            desc: t.sampleItems[idx]?.desc ?? '',
            priceLabel: formatItemPrice(meta.price),
          }));

    if (previewFolderId === 'all') return source;
    const childIds = new Set(
      categories.filter((c) => c.parentId === previewFolderId).map((c) => c.id),
    );
    return source.filter(
      (i) => i.folderId === previewFolderId || childIds.has(i.folderId),
    );
  }, [items, categories, previewFolderId, lang, t]);

  const updateDraft = <K extends keyof MenuDesignConfig>(
    key: K,
    value: MenuDesignConfig[K],
  ) => {
    setSavedMsg(false);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const applyTemplate = (templateId: MenuDesignConfig['template']) => {
    const preset = DESIGN_TEMPLATES.find((t) => t.id === templateId);
    if (!preset) return;
    setSavedMsg(false);
    setDraft({ ...preset.config });
  };

  const handleReset = () => {
    setDraft(initialConfig);
    setSavedMsg(false);
    setError(null);
  };

  const handleSave = async () => {
    setError(null);
    if (
      !isValidHex(draft.backgroundColor) ||
      !isValidHex(draft.surfaceColor) ||
      !isValidHex(draft.textColor) ||
      !isValidHex(draft.accentColor)
    ) {
      setError(t.errInvalidHex);
      return;
    }

    setSaving(true);
    try {
      const derivedTheme = isDarkColor(draft.backgroundColor) ? 'dark' : 'light';
      await updateRestaurantDesign(restaurant.id, draft, derivedTheme, sessionKey);
      await onSaved();
      setSavedMsg(true);
      window.setTimeout(() => setSavedMsg(false), 3000);
    } catch {
      setError(t.errSave);
    } finally {
      setSaving(false);
    }
  };

  const btnTextOnAccent = getContrastText(draft.accentColor);
  const cardRadiusPx = RADIUS_MAP[draft.cardRadius];
  const prevBg = isValidHex(draft.backgroundColor) ? draft.backgroundColor : '#0E0D0C';
  const prevSurface = isValidHex(draft.surfaceColor) ? draft.surfaceColor : '#161412';
  const prevText = isValidHex(draft.textColor) ? draft.textColor : '#F3EFE8';
  const prevAccent = isValidHex(draft.accentColor) ? draft.accentColor : '#C9A46B';
  const prevIsLight = !isDarkColor(prevBg);
  const prevMuted = mixHex(prevText, prevBg, 0.34);
  const prevSubtle = mixHex(prevText, prevBg, 0.48);
  const prevBorder = mixHex(prevText, prevBg, prevIsLight ? 0.80 : 0.78);
  const prevImgFallback = mixHex(prevSurface, prevText, 0.08);

  const previewFrameClass =
    device === 'mobile'
      ? 'w-[340px] max-w-full'
      : device === 'tablet'
        ? 'w-[540px] max-w-full'
        : 'w-full';

  return (
    <div className="space-y-5">
      {/* Page Title & Action Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F8F5EF]">{t.title}</h2>
          <p className="text-sm text-[#A8A095]">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleReset}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
            <span>{t.resetBtn}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? commonT.saving : t.saveBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/35 bg-rose-500/14 px-4 py-2.5 text-sm text-rose-200 backdrop-blur-md">
          {error}
        </div>
      )}

      {savedMsg && (
        <div role="status" className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/14 px-4 py-2 text-xs font-medium text-emerald-200 backdrop-blur-md">
          <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          <span>{t.savedBanner}</span>
        </div>
      )}

      {/* Split Studio Layout: Controls (left) + Live Preview (right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
        {/* Controls Column */}
        <div className="space-y-6 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl xl:col-span-5">
          {/* 1. Templates */}
          <section>
            <h3 className="text-xs font-semibold text-[#A8A095]">{t.templatesTitle}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {DESIGN_TEMPLATES.map((tpl) => {
                const active = draft.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`cursor-pointer rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#C9A46B] bg-[#C9A46B]/14 ring-1 ring-[#C9A46B]/60'
                        : 'border-[#2E2923] bg-[#0F0D0B]/80 hover:border-[#4A4137] hover:bg-[#1A1714]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: tpl.config.backgroundColor }}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{ backgroundColor: tpl.config.surfaceColor }}
                      />
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: tpl.config.accentColor }}
                      />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#F5F1EA]">
                      {t.templateNames[tpl.id]?.name ?? tpl.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#9E968C]">
                      {t.templateNames[tpl.id]?.subtitle ?? tpl.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#2B251F]" />

          {/* 2. Colors */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#A8A095]">{t.colorsTitle}</h3>

            {restaurant.logoUrl && logoPalette && (
              <div className="space-y-2.5 rounded-lg border border-[#C9A46B]/28 bg-[#0E0C0A]/85 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <img
                      src={restaurant.logoUrl}
                      alt={restaurant.name}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 shrink-0 rounded-md border border-[#2E2923] bg-[#161311] object-contain p-0.5"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F5F1EA]">
                        {t.logoPaletteTitle}
                      </p>
                      <p className="text-[11px] text-[#9E968C]">
                        {t.logoPaletteRecommended(logoPalette.recommendedTheme === 'dark')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => applyLogoPaletteVariant(logoPalette.recommended)}
                    className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md bg-[#C9A46B] px-2.5 text-[11px] font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] whitespace-nowrap"
                  >
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.applyFromLogoBtn}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#25201B] pt-2">
                  <div className="inline-flex rounded-md border border-[#2E2923] bg-[#141210] p-0.5">
                    <button
                      type="button"
                      onClick={() => applyLogoPaletteVariant(logoPalette.darkPalette)}
                      className="cursor-pointer rounded px-2.5 py-1 text-[11px] font-medium text-[#D6CFC5] transition-colors hover:bg-[#24201B] hover:text-[#F8F5EF] whitespace-nowrap"
                    >
                      {t.logoDarkBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyLogoPaletteVariant(logoPalette.lightPalette)}
                      className="cursor-pointer rounded px-2.5 py-1 text-[11px] font-medium text-[#D6CFC5] transition-colors hover:bg-[#24201B] hover:text-[#F8F5EF] whitespace-nowrap"
                    >
                      {t.logoLightBtn}
                    </button>
                  </div>

                  {logoPalette.swatches.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-[#8F867B]">{t.logoSwatchesLabel}</span>
                      {logoPalette.swatches.map((hex) => {
                        const active = draft.accentColor.toLowerCase() === hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            title={hex}
                            onClick={() => updateDraft('accentColor', hex)}
                            className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                              active ? 'border-[#F8F5EF] ring-1 ring-[#F8F5EF]' : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          >
                            {active && (
                              <Check
                                className="h-2.5 w-2.5"
                                style={{ color: getContrastText(hex) }}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { key: 'backgroundColor', label: settingsT.tokenBg },
                  { key: 'surfaceColor', label: settingsT.tokenSurface },
                  { key: 'textColor', label: settingsT.tokenText },
                  { key: 'accentColor', label: settingsT.tokenAccent },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-[#D6CFC5]">{label}</label>
                  <div className="mt-1 flex items-center gap-2 rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-2 py-1.5">
                    <input
                      type="color"
                      value={isValidHex(draft[key]) ? draft[key] : '#000000'}
                      onChange={(e) => updateDraft(key, e.target.value)}
                      className="h-6 w-7 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      maxLength={7}
                      value={draft[key]}
                      onChange={(e) => updateDraft(key, e.target.value)}
                      className="w-full min-w-0 bg-transparent font-mono text-xs text-[#F5F1EA] uppercase focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-[#A8A095]">{t.quickAccentsLabel}</span>
              {COLOR_SWATCH_PRESETS.map((swatch) => {
                const active = draft.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    onClick={() => updateDraft('accentColor', swatch.hex)}
                    className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                      active ? 'border-[#F8F5EF]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {active && <Check className="h-3 w-3 text-white" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[#2B251F]" />

          {/* 3. Typography */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#A8A095]">{t.fontsTitle}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.headingFontLabel}
                </label>
                <select
                  value={draft.headingFont}
                  onChange={(e) => updateDraft('headingFont', e.target.value as MenuHeadingFont)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                >
                  {HEADING_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.bodyFontLabel}
                </label>
                <select
                  value={draft.bodyFont}
                  onChange={(e) => updateDraft('bodyFont', e.target.value as MenuBodyFont)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                >
                  {BODY_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <hr className="border-[#2B251F]" />

          {/* 4. Layout & Corner Radius */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#A8A095]">{t.layoutTitle}</h3>
            <div className="grid grid-cols-3 gap-2">
              {LAYOUT_OPTIONS.map((opt) => {
                const active = draft.layoutMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDraft('layoutMode', opt.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2.5 text-center transition-colors ${
                      active
                        ? 'border-[#C9A46B] bg-[#C9A46B] text-[#0E0D0C]'
                        : 'border-[#2E2923] bg-[#1B1815]/90 text-[#D6CFC5] hover:border-[#C9A46B]/45 hover:text-[#F8F5EF]'
                    }`}
                  >
                    <span className="block text-xs font-semibold">
                      {t.layoutLabels[opt.id] ?? opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <span className="block text-xs font-medium text-[#D6CFC5]">{t.radiusTitle}</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'sharp', label: t.radiusLabels.sharp },
                    { id: 'rounded', label: t.radiusLabels.rounded },
                    { id: 'soft', label: t.radiusLabels.soft },
                  ] as { id: MenuCardRadius; label: string }[]
                ).map((opt) => {
                  const active = draft.cardRadius === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDraft('cardRadius', opt.id)}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#C9A46B] bg-[#C9A46B]/18 text-[#F8F5EF]'
                          : 'border-[#2E2923] bg-[#1B1815]/90 text-[#A8A095] hover:border-[#C9A46B]/45 hover:text-[#F5F1EA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <hr className="border-[#2B251F]" />

          {/* 5. Visibility Toggles */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#A8A095]">{t.visibilityTitle}</h3>
            {(
              [
                { key: 'showCover', label: t.toggleShowCover },
                { key: 'showIngredients', label: t.toggleShowIngredients },
                { key: 'showFolderImages', label: t.toggleShowFolderImages },
              ] as const
            ).map(({ key, label }) => (
              <label key={key} className="flex cursor-pointer items-center justify-between gap-3 py-1">
                <span className="text-sm text-[#E8E2D8]">{label}</span>
                <input
                  type="checkbox"
                  checked={draft[key]}
                  onChange={(e) => updateDraft(key, e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-[#433B32] bg-[#0C0B0A] accent-[#C9A46B]"
                />
              </label>
            ))}
          </section>
        </div>

        {/* Live Interactive Preview Column */}
        <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/78 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-5 xl:sticky xl:top-20 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#F8F5EF]">{t.previewTitle}</p>
              <p className="text-[11px] text-[#A8A095]">
                {isDirty ? t.previewUnsaved : t.previewLive}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 p-0.5">
              {(
                [
                  { id: 'mobile', label: t.deviceMobile, Icon: Smartphone },
                  { id: 'tablet', label: t.deviceTablet, Icon: Tablet },
                  { id: 'desktop', label: t.deviceDesktop, Icon: Monitor },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  title={label}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    device === id
                      ? 'bg-[#C9A46B] text-[#0E0D0C]'
                      : 'text-[#A8A095] hover:text-[#F5F1EA]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <div
              className={`relative overflow-hidden border shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] transition-all duration-300 ${previewFrameClass}`}
              style={{
                borderRadius: device === 'mobile' ? '22px' : '12px',
                fontFamily: `"${draft.bodyFont}", sans-serif`,
                backgroundColor: prevBg,
                color: prevText,
                borderColor: prevBorder,
              }}
            >
              {/* Miniature ambient glow reflecting live logo/brand atmosphere */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 50% 18%, ${hexToRgba(prevAccent, prevIsLight ? 0.18 : 0.22)} 0%, ${hexToRgba(prevBg, 0)} 62%)`,
                }}
              />

              {/* Live Automatic Calendar Seasonal Atmosphere Preview */}
              <SeasonalOverlay
                themeId={calendarAutoTheme}
                isLight={prevIsLight}
                contained={true}
              />

              {/* Simulated Branded Header */}
              <div
                className="relative z-10 flex items-center justify-between gap-2 border-b px-4 py-3 backdrop-blur-md"
                style={{
                  borderColor: prevBorder,
                  backgroundColor: hexToRgba(prevBg, 0.92),
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {restaurant.logoUrl && (
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded border p-0.5"
                      style={{
                        borderColor: prevBorder,
                        backgroundColor: prevSurface,
                      }}
                    >
                      <img
                        src={restaurant.logoUrl}
                        alt={restaurant.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </span>
                  )}
                  <span
                    className="truncate text-lg font-semibold"
                    style={{ fontFamily: `"${draft.headingFont}", sans-serif`, color: prevText }}
                  >
                    {restaurant.name}
                  </span>
                </div>
                <span
                  className="shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase"
                  style={{ backgroundColor: prevAccent, color: btnTextOnAccent }}
                >
                  {lang}
                </span>
              </div>

              {/* Optional Banner */}
              {draft.showCover && (
                <div
                  className="relative z-10 h-28 w-full overflow-hidden border-b"
                  style={{ borderColor: prevBorder }}
                >
                  <img
                    src={restaurant.coverUrl || HERO_IMAGE}
                    alt={restaurant.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to top, ${hexToRgba(prevBg, 0.94)}, transparent)`,
                    }}
                  />
                </div>
              )}

              {/* Folder Filter Strip */}
              <div
                className="no-scrollbar relative z-10 flex items-center gap-1.5 overflow-x-auto border-b px-3 py-2 backdrop-blur-md"
                style={{
                  borderColor: prevBorder,
                  backgroundColor: hexToRgba(prevBg, 0.86),
                }}
              >
                <button
                  type="button"
                  onClick={() => handlePreviewTabSelect('all')}
                  className="shrink-0 cursor-pointer border px-2.5 py-1.5 text-[11px] font-medium transition-all duration-150 whitespace-nowrap"
                  style={{
                    borderRadius: cardRadiusPx,
                    borderColor: previewFolderId === 'all' ? prevAccent : prevBorder,
                    backgroundColor:
                      previewFolderId === 'all' ? hexToRgba(prevAccent, 0.20) : prevSurface,
                    color: previewFolderId === 'all' ? prevText : prevMuted,
                  }}
                >
                  {commonT.all}
                </button>
                {previewFolders.map((folder) => {
                  const active = previewFolderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => handlePreviewTabSelect(folder.id)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-all duration-150 whitespace-nowrap"
                      style={{
                        borderRadius: cardRadiusPx,
                        borderColor: active ? prevAccent : prevBorder,
                        backgroundColor: active ? hexToRgba(prevAccent, 0.20) : prevSurface,
                        color: active ? prevText : prevMuted,
                      }}
                    >
                      {draft.showFolderImages && folder.imageUrl && (
                        <img
                          src={folder.imageUrl}
                          alt={folder.name}
                          referrerPolicy="no-referrer"
                          className="h-4 w-4 rounded-full object-cover"
                        />
                      )}
                      <span>{folder.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Preview Items */}
              <div className="relative z-10 max-h-[460px] overflow-x-clip overflow-y-auto p-4">
                <div
                  key={`${previewFolderId}-${draft.layoutMode}`}
                  className={
                    previewSlideDir === 'left'
                      ? 'menu-slide-left'
                      : previewSlideDir === 'right'
                        ? 'menu-slide-right'
                        : 'menu-fade-reveal'
                  }
                >
                  {previewItems.length === 0 ? (
                    <p className="py-10 text-center text-xs" style={{ color: prevMuted }}>
                      {t.previewEmptyFolder}
                    </p>
                  ) : draft.layoutMode === 'grid' ? (
                    <div
                      className={`grid gap-3 ${
                        device === 'mobile'
                          ? 'grid-cols-1'
                          : device === 'tablet'
                            ? 'grid-cols-2'
                            : 'grid-cols-3'
                      }`}
                    >
                      {previewItems.map((item) => (
                        <div
                          key={item.id}
                          className="relative overflow-hidden border backdrop-blur-md"
                          style={{
                            borderRadius: cardRadiusPx,
                            borderColor: prevBorder,
                            backgroundColor: hexToRgba(prevSurface, 0.94),
                          }}
                        >
                          <SeasonalCardFrame themeId={calendarAutoTheme} isLight={prevIsLight} compact />
                          <div
                            className="aspect-[4/3] w-full overflow-hidden"
                            style={{ backgroundColor: prevImgFallback }}
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div
                                className="flex h-full w-full items-center justify-center"
                                style={{ color: prevSubtle }}
                              >
                                <Utensils className="h-6 w-6" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <h4
                              className="text-sm font-semibold leading-snug"
                              style={{ fontFamily: `"${draft.headingFont}", sans-serif`, color: prevText }}
                            >
                              {item.name}
                            </h4>
                            {draft.showIngredients && item.desc && (
                              <p
                                className="mt-1 line-clamp-2 text-[11px] leading-relaxed"
                                style={{ color: prevMuted }}
                              >
                                {item.desc}
                              </p>
                            )}
                            <div className="mt-2.5 flex items-baseline justify-between gap-2">
                              <span className="text-[11px]" style={{ color: prevSubtle }}>
                                {item.portion}
                              </span>
                              <span
                                className="font-mono text-sm font-semibold tabular-nums"
                                style={{ color: prevAccent }}
                              >
                                {item.priceLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : draft.layoutMode === 'editorial' ? (
                    <div className="space-y-2.5">
                      {previewItems.map((item) => (
                        <div
                          key={item.id}
                          className="relative flex items-center gap-3 overflow-hidden border p-3 backdrop-blur-md"
                          style={{
                            borderRadius: cardRadiusPx,
                            borderColor: prevBorder,
                            backgroundColor: hexToRgba(prevSurface, 0.94),
                          }}
                        >
                          <SeasonalCardFrame themeId={calendarAutoTheme} isLight={prevIsLight} compact />
                          <div className="min-w-0 flex-1">
                            <h4
                              className="truncate text-sm font-semibold"
                              style={{ fontFamily: `"${draft.headingFont}", sans-serif`, color: prevText }}
                            >
                              {item.name}
                            </h4>
                            {draft.showIngredients && item.desc && (
                              <p className="mt-0.5 line-clamp-2 text-[11px]" style={{ color: prevMuted }}>
                                {item.desc}
                              </p>
                            )}
                            <p
                              className="mt-1.5 font-mono text-xs font-semibold tabular-nums"
                              style={{ color: prevAccent }}
                            >
                              {item.priceLabel}
                              {item.portion ? (
                                <span
                                  className="ml-1.5 font-sans font-normal"
                                  style={{ color: prevSubtle }}
                                >
                                  · {item.portion}
                                </span>
                              ) : null}
                            </p>
                          </div>
                          <img
                            src={item.imageUrl || MENU_IMAGES.ribeyeGrill}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-16 w-20 shrink-0 object-cover"
                            style={{ borderRadius: cardRadiusPx }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      className="relative overflow-hidden border px-3.5 backdrop-blur-md"
                      style={{
                        borderRadius: cardRadiusPx,
                        borderColor: prevBorder,
                        backgroundColor: hexToRgba(prevSurface, 0.94),
                      }}
                    >
                      <SeasonalCardFrame themeId={calendarAutoTheme} isLight={prevIsLight} compact />
                      {previewItems.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-baseline justify-between gap-3 py-2.5"
                          style={idx > 0 ? { borderTop: `1px solid ${prevBorder}` } : undefined}
                        >
                          <div className="min-w-0 flex-1">
                            <h4
                              className="text-sm font-semibold"
                              style={{ fontFamily: `"${draft.headingFont}", sans-serif`, color: prevText }}
                            >
                              {item.name}
                            </h4>
                            {draft.showIngredients && item.desc && (
                              <p className="mt-0.5 line-clamp-1 text-[11px]" style={{ color: prevMuted }}>
                                {item.desc}
                              </p>
                            )}
                          </div>
                          <span
                            className="shrink-0 font-mono text-sm font-semibold tabular-nums"
                            style={{ color: prevAccent }}
                          >
                            {item.priceLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
