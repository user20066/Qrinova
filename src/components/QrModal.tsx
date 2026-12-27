import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  buildPublicMenuUrl,
  isPrivatePreviewUrl,
  normalizeOriginInput,
  readSavedCustomOrigin,
  resolveAutoPublicOrigin,
  resolvePublicMenuOrigin,
  saveCustomOrigin,
  subscribePublicOriginChange,
} from '../lib/publicLinks';
import { isDarkColor, isValidHex, mixHex } from '../lib/designTemplates';
import type { MenuLanguage } from '../types/menu';
import type { UITranslations } from '../data/translations';

export interface QrRestaurantMeta {
  name: string;
  slug: string;
  tagline?: string;
  instagramHandle?: string;
  phone?: string;
  hours?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  logoUrl?: string;
  defaultTheme?: 'dark' | 'light';
}

interface QrModalProps {
  open: boolean;
  lang: MenuLanguage;
  t: UITranslations;
  initialTable: string;
  restaurant: QrRestaurantMeta;
  onTestMenu?: () => void;
  onClose: () => void;
}

type CardTheme = 'brand' | 'dark' | 'light';

export function QrModal({
  open,
  lang,
  t,
  initialTable,
  restaurant,
  onTestMenu,
  onClose,
}: QrModalProps) {
  const meta: QrRestaurantMeta = useMemo(
    () => ({
      name: restaurant.name,
      slug: restaurant.slug,
      tagline: restaurant.tagline,
      instagramHandle: restaurant.instagramHandle,
      phone: restaurant.phone,
      hours: restaurant.hours,
      accentColor: restaurant.accentColor ?? '#C9A46B',
      backgroundColor: restaurant.backgroundColor,
      surfaceColor: restaurant.surfaceColor,
      textColor: restaurant.textColor,
      logoUrl: restaurant.logoUrl,
      defaultTheme: restaurant.defaultTheme ?? 'dark',
    }),
    [restaurant],
  );

  const hasBrandColors = Boolean(
    meta.backgroundColor && isValidHex(meta.backgroundColor) &&
    meta.textColor && isValidHex(meta.textColor),
  );

  const autoPublicOrigin = useMemo(() => resolveAutoPublicOrigin(), []);

  const [baseOrigin, setBaseOrigin] = useState(() => resolvePublicMenuOrigin());
  const [savedOrigin, setSavedOrigin] = useState<string | null>(() => readSavedCustomOrigin());
  const [tableInput, setTableInput] = useState(initialTable);
  const [cardTheme, setCardTheme] = useState<CardTheme>(
    hasBrandColors ? 'brand' : (meta.defaultTheme ?? 'dark'),
  );
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const syncOrigin = () => {
      const latestSaved = readSavedCustomOrigin();
      setSavedOrigin(latestSaved);
      setBaseOrigin(latestSaved ?? autoPublicOrigin);
    };
    if (open) {
      syncOrigin();
      setTableInput(initialTable);
      setCardTheme(hasBrandColors ? 'brand' : (meta.defaultTheme ?? 'dark'));
    }
    return subscribePublicOriginChange(syncOrigin);
  }, [open, initialTable, meta.defaultTheme, meta.slug, autoPublicOrigin, hasBrandColors]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const enteredOrigin = useMemo(() => normalizeOriginInput(baseOrigin), [baseOrigin]);

  const activeUrl = useMemo(
    () =>
      buildPublicMenuUrl(meta.slug, {
        baseUrl: enteredOrigin ?? resolvePublicMenuOrigin(),
        table: tableInput,
        lang,
      }),
    [enteredOrigin, meta.slug, tableInput, lang],
  );

  const hasPrivateUrl = useMemo(() => isPrivatePreviewUrl(activeUrl), [activeUrl]);
  const canSaveCustomDomain = Boolean(
    enteredOrigin &&
      !isPrivatePreviewUrl(enteredOrigin) &&
      enteredOrigin !== autoPublicOrigin &&
      enteredOrigin !== savedOrigin,
  );
  const showResetPublic = Boolean(
    savedOrigin || (enteredOrigin && enteredOrigin !== autoPublicOrigin) || hasPrivateUrl,
  );

  const handleSaveCustomDomain = () => {
    if (!enteredOrigin || isPrivatePreviewUrl(enteredOrigin)) return;
    saveCustomOrigin(enteredOrigin);
    setSavedOrigin(enteredOrigin);
    setBaseOrigin(enteredOrigin);
    setFeedback(t.qr.domainSaved);
  };

  const handleResetPublicUrl = () => {
    saveCustomOrigin(null);
    setSavedOrigin(null);
    setBaseOrigin(autoPublicOrigin);
    setFeedback(t.qr.resetPublicUrl);
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const generate = async () => {
      try {
        const [dataUrl, svgString] = await Promise.all([
          QRCode.toDataURL(activeUrl, {
            errorCorrectionLevel: 'M',
            margin: 4,
            width: 720,
            color: {
              dark: '#000000',
              light: '#FFFFFF',
            },
          }),
          QRCode.toString(activeUrl, {
            type: 'svg',
            errorCorrectionLevel: 'M',
            margin: 4,
            color: {
              dark: '#000000',
              light: '#FFFFFF',
            },
          }),
        ]);
        if (!cancelled) {
          setQrDataUrl(dataUrl);
          setQrSvg(svgString);
        }
      } catch {
        if (!cancelled) {
          setQrDataUrl('');
          setQrSvg('');
        }
      }
    };

    generate();
    return () => {
      cancelled = true;
    };
  }, [open, activeUrl]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (!open) return null;

  const accent = meta.accentColor || '#C9A46B';
  const useBrandCard = cardTheme === 'brand' && hasBrandColors && meta.backgroundColor && meta.textColor;
  const cardBg = useBrandCard
    ? meta.backgroundColor!
    : cardTheme === 'dark'
      ? '#0E0D0C'
      : '#F8F5EF';
  const cardSurface = useBrandCard && meta.surfaceColor && isValidHex(meta.surfaceColor)
    ? meta.surfaceColor
    : cardBg;
  const cardIsDark = isDarkColor(cardBg);
  const cardText = useBrandCard
    ? meta.textColor!
    : cardIsDark
      ? '#F3EFE8'
      : '#161412';
  const cardMuted = useBrandCard
    ? mixHex(cardText, cardBg, 0.36)
    : cardIsDark
      ? '#A8A095'
      : '#655D53';
  const cardBorder = useBrandCard
    ? mixHex(cardText, cardBg, 0.78)
    : cardIsDark
      ? '#3A3126'
      : '#D5CBBE';
  const cardFooterBorder = useBrandCard
    ? mixHex(cardText, cardBg, 0.84)
    : cardIsDark
      ? '#2A2520'
      : '#DFD6C9';
  const footerLine = [meta.phone, meta.hours].filter(Boolean).join('  ·  ');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      setFeedback(t.qr.copied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback(activeUrl);
    }
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const suffix = tableInput.trim() ? `-masa-${tableInput.trim()}` : '';
    link.href = url;
    link.download = `${meta.slug}-qr-menyu${suffix}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback(t.qr.svgDownloaded);
  };

  const handleDownloadPng = async () => {
    if (!qrDataUrl) return;
    await document.fonts?.ready;

    const canvas = document.createElement('canvas');
    const width = 1080;
    const height = 1520;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = cardBg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, width - 96, height - 96);

    // Optional brand logo at top center of the printable card
    let topOffset = 165;
    if (meta.logoUrl) {
      try {
        const logoImg = new Image();
        if (!meta.logoUrl.startsWith('data:')) {
          logoImg.crossOrigin = 'anonymous';
        }
        await new Promise<void>((resolve, reject) => {
          logoImg.onload = () => resolve();
          logoImg.onerror = () => reject(new Error('Logo load failed'));
          logoImg.src = meta.logoUrl!;
        });
        const maxLogoSize = 112;
        const scale = Math.min(
          maxLogoSize / (logoImg.naturalWidth || maxLogoSize),
          maxLogoSize / (logoImg.naturalHeight || maxLogoSize),
        );
        const lw = Math.round((logoImg.naturalWidth || maxLogoSize) * scale);
        const lh = Math.round((logoImg.naturalHeight || maxLogoSize) * scale);
        ctx.drawImage(logoImg, (width - lw) / 2, 92 + (maxLogoSize - lh) / 2, lw, lh);
        topOffset = 250;
      } catch {
        // Ignore CORS-blocked logo images on canvas export
      }
    }

    ctx.textAlign = 'center';
    if (meta.instagramHandle) {
      ctx.fillStyle = accent;
      ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(meta.instagramHandle, width / 2, topOffset);
      topOffset += 95;
    } else {
      topOffset += 55;
    }

    ctx.fillStyle = cardText;
    const fontSize = meta.name.length > 18 ? 72 : 96;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(meta.name, width / 2, topOffset, width - 160);

    if (meta.tagline) {
      ctx.fillStyle = cardMuted;
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(meta.tagline, width / 2, topOffset + 56, width - 160);
    }

    if (tableInput.trim()) {
      ctx.fillStyle = accent;
      ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${t.qr.tableBadgePrefix} ${tableInput.trim()}`, width / 2, topOffset + 115);
    }

    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = () => reject(new Error('QR load failed'));
      qrImg.src = qrDataUrl;
    });

    const boxSize = 590;
    const boxX = (width - boxSize) / 2;
    const boxY = Math.max(465, topOffset + (tableInput.trim() ? 150 : 105));

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(boxX - 24, boxY - 24, boxSize + 48, boxSize + 48);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX - 24, boxY - 24, boxSize + 48, boxSize + 48);
    ctx.drawImage(qrImg, boxX, boxY, boxSize, boxSize);

    ctx.fillStyle = cardText;
    ctx.font = '600 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(t.qr.scanPrompt, width / 2, boxY + boxSize + 108);

    ctx.fillStyle = cardMuted;
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(t.qr.scanHint, width / 2, boxY + boxSize + 156);

    if (footerLine) {
      ctx.fillStyle = cardMuted;
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(footerLine, width / 2, height - 105, width - 160);
    }

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const suffix = tableInput.trim() ? `-masa-${tableInput.trim()}` : '';
    link.href = pngUrl;
    link.download = `${meta.slug}-qr-menyu${suffix}.png`;
    link.click();
    setFeedback(t.qr.pngDownloaded);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="modal-backdrop-in fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#060505]/82 p-4 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="modal-sheet-in relative my-auto w-full max-w-4xl overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#2A2520] px-6 py-5 sm:px-8">
          <div>
            <h2
              id="qr-modal-title"
              className="font-display text-3xl font-semibold text-[#F3EFE8]"
            >
              {t.qr.title}
            </h2>
            <p className="mt-1 text-sm text-[#A8A095]">{t.qr.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.qr.close}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#2A2520] text-[#A8A095] transition-colors hover:border-[#C9A46B]/60 hover:text-[#F3EFE8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          {/* Printable Table Card */}
          <div className="qr-print-target flex justify-center lg:col-span-6">
            <div
              className="qr-print-card w-full max-w-[340px] rounded-xl border p-7 text-center transition-colors"
              style={{
                borderColor: cardBorder,
                backgroundColor: cardBg,
                color: cardText,
              }}
            >
              {meta.logoUrl && (
                <div className="mb-3 flex justify-center">
                  <span
                    className="inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border p-1"
                    style={{
                      borderColor: cardBorder,
                      backgroundColor: cardSurface,
                    }}
                  >
                    <img
                      src={meta.logoUrl}
                      alt={meta.name}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain"
                    />
                  </span>
                </div>
              )}

              {meta.instagramHandle && (
                <p className="text-xs font-medium tracking-wide" style={{ color: accent }}>
                  {meta.instagramHandle}
                </p>
              )}

              <h3 className="mt-2 font-display text-4xl font-semibold tracking-wide">
                {meta.name}
              </h3>

              {meta.tagline && (
                <p className="mt-1 text-xs" style={{ color: cardMuted }}>
                  {meta.tagline}
                </p>
              )}

              {tableInput.trim() && (
                <p className="mt-3 text-xs font-semibold tracking-wide" style={{ color: accent }}>
                  {t.qr.tableBadgePrefix} {tableInput.trim()}
                </p>
              )}

              <div
                className="relative mx-auto mt-5 inline-block overflow-hidden rounded-lg border-2 bg-white p-2.5"
                style={{ borderColor: hasPrivateUrl ? '#F59E0B' : accent }}
              >
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`${meta.name} QR code`}
                    style={{ imageRendering: 'pixelated' }}
                    className={`h-48 w-48 sm:h-52 sm:w-52 ${
                      hasPrivateUrl ? 'pointer-events-none select-none opacity-25 blur-[6px]' : ''
                    }`}
                  />
                ) : (
                  <div className="flex h-48 w-48 items-center justify-center bg-[#EFEAE0] text-xs text-[#655D53] sm:h-52 sm:w-52">
                    QR...
                  </div>
                )}
                {hasPrivateUrl && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0E0D0C]/88 p-4 text-center">
                    <AlertTriangle className="h-6 w-6 text-amber-400" aria-hidden="true" />
                    <p className="mt-2 text-xs font-semibold leading-snug text-[#F8F5EF]">
                      {t.qr.previewQrBlockedTitle}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#D6CFC5]">
                      {t.qr.previewQrBlockedHint}
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-5 text-sm font-semibold">{t.qr.scanPrompt}</p>
              <p className="mt-1 text-xs" style={{ color: cardMuted }}>
                {t.qr.scanHint}
              </p>
              {footerLine && (
                <p
                  className="mt-4 border-t pt-3 text-[11px] tabular-nums"
                  style={{
                    borderColor: cardFooterBorder,
                    color: cardMuted,
                  }}
                >
                  {footerLine}
                </p>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div>
              <label
                htmlFor="qr-table-input"
                className="block text-xs font-medium tracking-wide text-[#A8A095]"
              >
                {t.qr.tableNumberLabel}
              </label>
              <input
                id="qr-table-input"
                type="text"
                maxLength={12}
                value={tableInput}
                onChange={(e) => setTableInput(e.target.value)}
                placeholder={t.qr.tableNumberPlaceholder}
                className="mt-2 min-h-[44px] w-full rounded-md border border-[#2A2520] bg-[#0E0D0C] px-3.5 text-sm text-[#F3EFE8] placeholder:text-[#7C7469] focus:border-[#C9A46B]/70 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="qr-url-input"
                  className="block text-xs font-medium tracking-wide text-[#A8A095]"
                >
                  {t.qr.domainInputLabel}
                </label>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    hasPrivateUrl
                      ? 'border-amber-500/40 bg-amber-500/12 text-amber-200'
                      : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                  }`}
                >
                  {hasPrivateUrl ? (
                    <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
                  )}
                  <span>{hasPrivateUrl ? t.qr.publicStatusPreview : t.qr.publicStatusReady}</span>
                </span>
              </div>
              <input
                id="qr-url-input"
                type="url"
                value={baseOrigin}
                onChange={(e) => setBaseOrigin(e.target.value)}
                placeholder={t.qr.domainPlaceholder}
                className="mt-2 min-h-[44px] w-full rounded-md border border-[#2A2520] bg-[#0E0D0C] px-3.5 text-sm text-[#F3EFE8] placeholder:text-[#7C7469] focus:border-[#C9A46B]/70 focus:outline-none"
              />
              {(canSaveCustomDomain || showResetPublic) && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {canSaveCustomDomain && (
                    <button
                      type="button"
                      onClick={handleSaveCustomDomain}
                      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded border border-[#C9A46B]/50 bg-[#C9A46B]/10 px-2.5 text-xs font-medium text-[#C9A46B] transition-colors hover:bg-[#C9A46B]/20"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.qr.saveDomain}</span>
                    </button>
                  )}
                  {showResetPublic && (
                    <button
                      type="button"
                      onClick={handleResetPublicUrl}
                      className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded border border-[#2A2520] bg-[#1D1A17] px-2.5 text-xs font-medium text-[#A8A095] transition-colors hover:border-[#3D352C] hover:text-[#F3EFE8]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.qr.resetPublicUrl}</span>
                    </button>
                  )}
                </div>
              )}
              {hasPrivateUrl && (
                <div
                  role="alert"
                  className="mt-2.5 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{t.qr.privateUrlWarning}</span>
                </div>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium tracking-wide text-[#A8A095]">
                {t.qr.themeLabel}
              </span>
              <div className="mt-2 inline-flex rounded-md border border-[#2A2520] bg-[#0E0D0C] p-1">
                {hasBrandColors && (
                  <button
                    type="button"
                    onClick={() => setCardTheme('brand')}
                    className={`min-h-[36px] cursor-pointer rounded px-4 text-xs font-semibold transition-colors ${
                      cardTheme === 'brand' ? 'bg-[#C9A46B] text-[#0E0D0C]' : 'text-[#A8A095] hover:text-[#F3EFE8]'
                    }`}
                  >
                    {t.qr.themeBrand}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCardTheme('dark')}
                  className={`min-h-[36px] cursor-pointer rounded px-4 text-xs font-semibold transition-colors ${
                    cardTheme === 'dark' ? 'bg-[#C9A46B] text-[#0E0D0C]' : 'text-[#A8A095] hover:text-[#F3EFE8]'
                  }`}
                >
                  {t.qr.themeDark}
                </button>
                <button
                  type="button"
                  onClick={() => setCardTheme('light')}
                  className={`min-h-[36px] cursor-pointer rounded px-4 text-xs font-semibold transition-colors ${
                    cardTheme === 'light' ? 'bg-[#C9A46B] text-[#0E0D0C]' : 'text-[#A8A095] hover:text-[#F3EFE8]'
                  }`}
                >
                  {t.qr.themeLight}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md border border-[#2A2520] bg-[#0E0D0C] px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#7C7469]">{t.qr.menuUrlLabel}</p>
                <p className="mt-0.5 truncate font-mono text-xs text-[#C9A46B]">{activeUrl}</p>
              </div>
              {onTestMenu ? (
                <button
                  type="button"
                  onClick={onTestMenu}
                  className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded border border-[#332D26] bg-[#1B1815] px-2.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/60 hover:text-[#C9A46B] whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.qr.testMenu}</span>
                </button>
              ) : !hasPrivateUrl ? (
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded border border-[#332D26] bg-[#1B1815] px-2.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/60 hover:text-[#C9A46B] whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.qr.testMenu}</span>
                </a>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={hasPrivateUrl}
                onClick={handleDownloadPng}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#C9A46B] px-4 py-2.5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.qr.downloadPng}</span>
              </button>

              <button
                type="button"
                disabled={hasPrivateUrl}
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#C9A46B]/50 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#F3EFE8] transition-colors hover:border-[#C9A46B] hover:text-[#C9A46B] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.qr.printCard}</span>
              </button>

              <button
                type="button"
                disabled={hasPrivateUrl}
                onClick={handleDownloadSvg}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2A2520] bg-[#1D1A17] px-4 py-2.5 text-sm font-medium text-[#F3EFE8] transition-colors hover:border-[#3D352C] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.qr.downloadSvg}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2A2520] bg-[#1D1A17] px-4 py-2.5 text-sm font-medium text-[#F3EFE8] transition-colors hover:border-[#3D352C]"
              >
                {copied ? (
                  <Check className="h-4 w-4 shrink-0 text-[#C9A46B]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{copied ? t.qr.copied : t.qr.copyLink}</span>
              </button>
            </div>

            {feedback && (
              <p role="status" className="text-xs text-[#C9A46B]">
                {feedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
