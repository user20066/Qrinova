import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Check, Loader2, Trash2, Upload, X } from 'lucide-react';
import {
  IMAGE_ACCEPT_ATTR,
  formatBytes,
  processDeviceImage,
  type ImageSlot,
  type ProcessedImageResult,
} from '../../lib/imageUpload';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';

interface ImagePickerModalProps {
  open: boolean;
  slot: ImageSlot;
  currentUrl: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

export function ImagePickerModal({
  open,
  slot,
  currentUrl,
  onSelect,
  onClose,
}: ImagePickerModalProps) {
  const { lang } = useLanguage();
  const t = ADMIN_TRANSLATIONS[lang].imagePicker;
  const commonT = ADMIN_TRANSLATIONS[lang].common;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedImageResult | null>(null);

  useEffect(() => {
    if (open) {
      setResult(null);
      setError(null);
      setDragging(false);
      setProcessing(false);
    }
  }, [open, slot]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const slotLabel = t.slotLabels[slot];

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setProcessing(true);
    try {
      const processed = await processDeviceImage(file, slot);
      setResult(processed);
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message ? err.message : t.errProcess;
      setError(message);
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const previewUrl = result?.dataUrl || currentUrl;

  const handleConfirm = () => {
    if (!result) return;
    onSelect(result.dataUrl);
    onClose();
  };

  const handleRemove = () => {
    onSelect('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-upload-title"
      className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="modal-sheet-in flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
          <div>
            <h3 id="image-upload-title" className="text-base font-semibold text-[#F8F5EF]">
              {slotLabel} {t.titleSuffix}
            </h3>
            <p className="text-xs text-[#A8A095]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={commonT.close}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_ACCEPT_ATTR}
            onChange={handleInputChange}
            className="hidden"
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => !processing && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !processing) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`flex min-h-[148px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] ${
              dragging
                ? 'border-[#C9A46B] bg-[#C9A46B]/12'
                : 'border-[#3A332B] bg-[#0C0B0A]/80 hover:border-[#C9A46B]/55 hover:bg-[#1B1815]/80'
            }`}
          >
            {processing ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-[#C9A46B]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-[#F8F5EF]">{t.optimizing}</p>
                <p className="mt-1 text-xs text-[#A8A095]">{t.optimizingHint}</p>
              </>
            ) : (
              <>
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#332D26] bg-[#1B1815] text-[#C9A46B]">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[#F8F5EF]">
                  {result || currentUrl ? t.replaceHint : t.selectHint}
                </p>
                <p className="mt-1 text-xs text-[#8F867B]">{t.formatsHint}</p>
              </>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/35 bg-rose-500/14 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </div>
          )}

          {previewUrl && !processing && (
            <div className="space-y-2.5">
              <div
                className={`relative flex items-center justify-center overflow-hidden rounded-lg border border-[#2E2923] bg-[repeating-conic-gradient(#1f1b17_0%_25%,#12100e_0%_50%)] bg-[length:16px_16px] ${
                  slot === 'logo' ? 'h-40 p-4' : 'aspect-[16/10] w-full'
                }`}
              >
                <img
                  src={previewUrl}
                  alt={slotLabel}
                  className={
                    slot === 'logo'
                      ? 'max-h-full max-w-full object-contain'
                      : 'h-full w-full object-cover'
                  }
                />
              </div>

              {result ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A095] tabular-nums">
                  <span>
                    {result.formatLabel}
                    {result.width > 0 && result.height > 0 ? ` · ${result.width}×${result.height}` : ''}
                    {result.preservedTransparency ? t.transparencyPreserved : ''}
                  </span>
                  <span className="font-mono text-[11px] text-[#C9A46B]">
                    {formatBytes(result.originalBytes)} → {formatBytes(result.outputBytes)}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#8F867B]">{t.currentSavedImage}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B251F] bg-[#100E0C]/85 px-5 py-3.5">
          <div>
            {currentUrl && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={processing}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/16 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.removeImage}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
            >
              {commonT.cancel}
            </button>
            <button
              type="button"
              disabled={!result || processing}
              onClick={handleConfirm}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{t.confirmImage}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
