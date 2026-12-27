export type ImageSlot = 'logo' | 'cover' | 'folder' | 'item';

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  outputBytes: number;
  mimeType: string;
  formatLabel: string;
  preservedTransparency: boolean;
}

interface SlotPreset {
  label: string;
  maxWidth: number;
  maxHeight: number;
  /** Maximum UTF-16 character length allowed for the data URL string */
  maxDataUrlChars: number;
  preferPngIfSmall: boolean;
}

export const SLOT_PRESETS: Record<ImageSlot, SlotPreset> = {
  logo: {
    label: 'Loqo',
    maxWidth: 512,
    maxHeight: 512,
    maxDataUrlChars: 220_000,
    preferPngIfSmall: true,
  },
  cover: {
    label: 'Örtük banneri',
    maxWidth: 1400,
    maxHeight: 900,
    maxDataUrlChars: 330_000,
    preferPngIfSmall: false,
  },
  folder: {
    label: 'Papka şəkli',
    maxWidth: 720,
    maxHeight: 540,
    maxDataUrlChars: 240_000,
    preferPngIfSmall: false,
  },
  item: {
    label: 'Məhsul şəkli',
    maxWidth: 960,
    maxHeight: 720,
    maxDataUrlChars: 300_000,
    preferPngIfSmall: false,
  },
};

export const IMAGE_ACCEPT_ATTR =
  'image/*,.jpg,.jpeg,.jpe,.jfif,.png,.webp,.gif,.svg,.avif,.bmp,.ico,.tif,.tiff,.heic,.heif';

const KNOWN_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'jpe',
  'jfif',
  'png',
  'webp',
  'gif',
  'svg',
  'avif',
  'bmp',
  'ico',
  'tif',
  'tiff',
  'heic',
  'heif',
  'apng',
  'dib',
]);

const MAX_RAW_FILE_BYTES = 25 * 1024 * 1024; // 25 MB safety limit before client-side compression

let cachedWebpSupport: boolean | null = null;

function supportsWebpEncode(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    cachedWebpSupport = c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

function getFileExtension(name: string): string {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  const ext = getFileExtension(file.name);
  return KNOWN_IMAGE_EXTENSIONS.has(ext);
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64Len = dataUrl.length - (commaIdx + 1);
  return Math.round((base64Len * 3) / 4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function formatLabelFromMime(mime: string): string {
  if (mime === 'image/webp') return 'WebP';
  if (mime === 'image/png') return 'PNG';
  if (mime === 'image/jpeg') return 'JPEG';
  if (mime === 'image/gif') return 'GIF';
  return 'Şəkil';
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Fayl oxuna bilmədi.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('DECODE_FAILED'));
    img.src = src;
  });
}

function detectTransparency(
  source: CanvasImageSource,
  width: number,
  height: number,
): boolean {
  try {
    const sampleSize = 96;
    const scale = Math.min(1, sampleSize / Math.max(width, height));
    const sw = Math.max(1, Math.round(width * scale));
    const sh = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(source, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 245) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function fitDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const safeW = srcWidth > 0 ? srcWidth : 512;
  const safeH = srcHeight > 0 ? srcHeight : 512;
  const ratio = Math.min(1, maxWidth / safeW, maxHeight / safeH);
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio)),
  };
}

/**
 * Accepts any browser-decodable image file from the user's device, preserves transparency
 * when needed (logos, PNG/WebP/SVG with alpha), rasterizes SVGs safely to avoid inline XSS,
 * and adaptively compresses the output to fit safely inside Firestore document limits.
 */
export async function processDeviceImage(
  file: File,
  slot: ImageSlot,
): Promise<ProcessedImageResult> {
  if (!isImageFile(file)) {
    throw new Error('Zəhmət olmasa yalnız şəkil faylı seçin.');
  }

  if (file.size === 0) {
    throw new Error('Seçilmiş fayl boşdur.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Fayl çox böyükdür. Maksimum 25 MB ölçüdə şəkil seçin.');
  }

  const preset = SLOT_PRESETS[slot];
  const ext = getFileExtension(file.name);
  const isSvg = file.type === 'image/svg+xml' || ext === 'svg';
  const isGif = file.type === 'image/gif' || ext === 'gif';

  // Preserve small animated GIFs directly when already under limit
  if (isGif) {
    const rawGifUrl = await readAsDataUrl(file);
    if (
      rawGifUrl.startsWith('data:image/gif;base64,') &&
      rawGifUrl.length <= preset.maxDataUrlChars
    ) {
      let gifW = 0;
      let gifH = 0;
      try {
        const img = await loadImageElement(rawGifUrl);
        gifW = img.naturalWidth;
        gifH = img.naturalHeight;
      } catch {
        // leave dimensions at 0 if unreadable
      }
      return {
        dataUrl: rawGifUrl,
        width: gifW,
        height: gifH,
        originalBytes: file.size,
        outputBytes: estimateDataUrlBytes(rawGifUrl),
        mimeType: 'image/gif',
        formatLabel: 'GIF',
        preservedTransparency: true,
      };
    }
  }

  // Decode into an HTMLImageElement via object URL (never injects SVG XML into the DOM)
  const objectUrl = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try {
    img = await loadImageElement(objectUrl);
  } catch {
    URL.revokeObjectURL(objectUrl);
    if (ext === 'heic' || ext === 'heif' || file.type.includes('heic') || file.type.includes('heif')) {
      throw new Error(
        'Bu brauzer HEIC/HEIF formatını birbaşa aça bilmir. Şəkli JPG və ya PNG kimi saxlayıb yenidən yükləyin.',
      );
    }
    throw new Error(
      'Bu şəkil formatı brauzer tərəfindən açıla bilmədi. Başqa şəkil formatı (JPG, PNG, WebP) seçin.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  const naturalW = img.naturalWidth || (isSvg ? 512 : 800);
  const naturalH = img.naturalHeight || (isSvg ? 512 : 800);

  let target = fitDimensions(naturalW, naturalH, preset.maxWidth, preset.maxHeight);
  const hasAlpha =
    isSvg ||
    detectTransparency(img, Math.min(naturalW, 512), Math.min(naturalH, 512));

  const webpOk = supportsWebpEncode();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Şəkil emalı üçün brauzer canvas dəstəyi mövcud deyil.');
  }

  const renderAtSize = (w: number, h: number, fillWhite: boolean) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    if (fillWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
  };

  let bestUrl = '';
  let bestMime = hasAlpha ? (webpOk ? 'image/webp' : 'image/png') : webpOk ? 'image/webp' : 'image/jpeg';

  // Try PNG first for compact logos with transparency when it fits easily
  if (hasAlpha && preset.preferPngIfSmall) {
    renderAtSize(target.width, target.height, false);
    const pngUrl = canvas.toDataURL('image/png');
    if (pngUrl.length <= preset.maxDataUrlChars) {
      return {
        dataUrl: pngUrl,
        width: target.width,
        height: target.height,
        originalBytes: file.size,
        outputBytes: estimateDataUrlBytes(pngUrl),
        mimeType: 'image/png',
        formatLabel: 'PNG',
        preservedTransparency: true,
      };
    }
  }

  const qualitySteps = hasAlpha
    ? [0.9, 0.82, 0.72, 0.6, 0.48, 0.36]
    : [0.86, 0.78, 0.7, 0.6, 0.5, 0.4];

  for (let pass = 0; pass < 6; pass++) {
    const useFillWhite = !hasAlpha && !webpOk;
    renderAtSize(target.width, target.height, useFillWhite);

    if (hasAlpha && !webpOk) {
      const pngCandidate = canvas.toDataURL('image/png');
      bestUrl = pngCandidate;
      bestMime = 'image/png';
      if (pngCandidate.length <= preset.maxDataUrlChars) {
        return {
          dataUrl: pngCandidate,
          width: target.width,
          height: target.height,
          originalBytes: file.size,
          outputBytes: estimateDataUrlBytes(pngCandidate),
          mimeType: bestMime,
          formatLabel: formatLabelFromMime(bestMime),
          preservedTransparency: true,
        };
      }
    } else {
      const encodeMime = hasAlpha ? 'image/webp' : webpOk ? 'image/webp' : 'image/jpeg';
      for (const q of qualitySteps) {
        const candidate = canvas.toDataURL(encodeMime, q);
        bestUrl = candidate;
        bestMime = encodeMime;
        if (candidate.length <= preset.maxDataUrlChars) {
          return {
            dataUrl: candidate,
            width: target.width,
            height: target.height,
            originalBytes: file.size,
            outputBytes: estimateDataUrlBytes(candidate),
            mimeType: bestMime,
            formatLabel: formatLabelFromMime(bestMime),
            preservedTransparency: hasAlpha,
          };
        }
      }
    }

    // Downscale further if still exceeding safe document budget
    const nextW = Math.round(target.width * 0.78);
    const nextH = Math.round(target.height * 0.78);
    if (nextW < 64 && nextH < 64) break;
    target = { width: Math.max(1, nextW), height: Math.max(1, nextH) };
  }

  if (bestUrl && bestUrl.length <= preset.maxDataUrlChars) {
    return {
      dataUrl: bestUrl,
      width: target.width,
      height: target.height,
      originalBytes: file.size,
      outputBytes: estimateDataUrlBytes(bestUrl),
      mimeType: bestMime,
      formatLabel: formatLabelFromMime(bestMime),
      preservedTransparency: hasAlpha,
    };
  }

  throw new Error('Şəkli lazımi ölçüdə optimallaşdırmaq mümkün olmadı. Başqa şəkil yoxlayın.');
}
