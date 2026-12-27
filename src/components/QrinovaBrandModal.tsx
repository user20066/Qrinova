import { useEffect } from 'react';
import { Download, X } from 'lucide-react';
import qrinovaIconImg from '../assets/images/qrinova_app_icon_1797761002151.jpg';
import qrinovaFullLogoImg from '../assets/images/qrinova_full_logo_qr_gold_1797761575641.jpg';
import { useLanguage } from '../lib/LanguageContext';
import type { Language } from '../types/menu';

interface QrinovaBrandModalProps {
  open: boolean;
  onClose: () => void;
}

const BRAND_MODAL_COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    iconTitle: string;
    iconDesc: string;
    fullTitle: string;
    fullDesc: string;
    downloadBtn: string;
    closeAria: string;
  }
> = {
  az: {
    title: 'Qrinova Loqosu',
    subtitle: 'Brend loqosunu yüksək keyfiyyətli şəkil (JPG) formatında yükləyin.',
    iconTitle: 'Tətbiq ikonu (1:1)',
    iconDesc: 'Profil şəkli, favicon və mobil tətbiq ikonu üçün',
    fullTitle: 'Tam brend loqosu (16:9)',
    fullDesc: 'Sosial media, təqdimat və örtük şəkli üçün',
    downloadBtn: 'Şəkli yüklə (JPG)',
    closeAria: 'Bağla',
  },
  ru: {
    title: 'Логотип Qrinova',
    subtitle: 'Скачайте логотип бренда в высоком качестве (JPG).',
    iconTitle: 'Иконка приложения (1:1)',
    iconDesc: 'Для аватара, иконки и профиля',
    fullTitle: 'Полный логотип (16:9)',
    fullDesc: 'Для соцсетей, презентаций и обложек',
    downloadBtn: 'Скачать (JPG)',
    closeAria: 'Закрыть',
  },
  en: {
    title: 'Qrinova Brand Logo',
    subtitle: 'Download the high-resolution brand logo images (JPG).',
    iconTitle: 'App icon (1:1)',
    iconDesc: 'Ideal for avatars, app icons, and square slots',
    fullTitle: 'Full wordmark logo (16:9)',
    fullDesc: 'Ideal for banners, decks, and social media',
    downloadBtn: 'Download (JPG)',
    closeAria: 'Close',
  },
};

export function QrinovaBrandModal({ open, onClose }: QrinovaBrandModalProps) {
  const { lang } = useLanguage();
  const copy = BRAND_MODAL_COPY[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const triggerDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qrinova-brand-modal-title"
      onClick={onClose}
      className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#060505]/82 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-sheet-in w-full max-w-2xl overflow-hidden rounded-xl border border-[#C9A46B]/30 bg-[#141210]/96 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#2A2520] px-6 py-4">
          <div>
            <h2
              id="qrinova-brand-modal-title"
              className="font-display text-2xl font-semibold text-[#F8F5EF]"
            >
              {copy.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#A8A095]">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAria}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#2A2520] text-[#A8A095] transition-colors hover:border-[#C9A46B]/60 hover:text-[#F3EFE8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-12">
          <div className="flex flex-col rounded-xl border border-[#2A2520] bg-[#0B0A09] p-4 sm:col-span-5">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-[#2A2520] bg-[#0B0A09]">
              <img
                src={qrinovaIconImg}
                alt="Qrinova Icon"
                className="h-full w-full object-contain"
              />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-[#F8F5EF]">{copy.iconTitle}</h3>
            <p className="mt-0.5 text-xs text-[#8F867B]">{copy.iconDesc}</p>
            <button
              type="button"
              onClick={() => triggerDownload(qrinovaIconImg, 'qrinova-icon.jpg')}
              className="mt-4 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-3 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.downloadBtn}</span>
            </button>
          </div>

          <div className="flex flex-col rounded-xl border border-[#2A2520] bg-[#0B0A09] p-4 sm:col-span-7">
            <div className="flex aspect-video flex-1 items-center justify-center overflow-hidden rounded-lg border border-[#2A2520] bg-[#0B0A09]">
              <img
                src={qrinovaFullLogoImg}
                alt="Qrinova Full Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-[#F8F5EF]">{copy.fullTitle}</h3>
            <p className="mt-0.5 text-xs text-[#8F867B]">{copy.fullDesc}</p>
            <button
              type="button"
              onClick={() => triggerDownload(qrinovaFullLogoImg, 'qrinova-logo.jpg')}
              className="mt-4 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#C9A46B]/55 bg-[#C9A46B]/14 px-3 text-xs font-semibold text-[#F8F5EF] transition-colors hover:border-[#C9A46B] hover:bg-[#C9A46B]/24"
            >
              <Download className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
              <span>{copy.downloadBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
