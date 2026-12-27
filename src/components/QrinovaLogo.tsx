import { useState } from 'react';
import qrinovaLogoImg from '../assets/images/qrinova_logo_emblem_1797757488337.jpg';

export type QrinovaLogoVariant = 'hero' | 'sidebar' | 'footer';

interface QrinovaLogoProps {
  variant?: QrinovaLogoVariant;
  subtitle?: string;
  className?: string;
  wordmarkClassName?: string;
  iconOnly?: boolean;
}

function QrinovaEmblemFallback({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="qrinovaGoldMark" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6DE92" />
          <stop offset="50%" stopColor="#D4AF55" />
          <stop offset="100%" stopColor="#A87A24" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0B0A09" />
      <path d="M12 12H24V16H16V24H12V12Z" fill="url(#qrinovaGoldMark)" />
      <rect x="18" y="18" width="4.5" height="4.5" rx="0.8" fill="url(#qrinovaGoldMark)" />
      <path d="M52 12H40V16H48V24H52V12Z" fill="url(#qrinovaGoldMark)" />
      <rect x="41.5" y="18" width="4.5" height="4.5" rx="0.8" fill="url(#qrinovaGoldMark)" />
      <path d="M12 52H24V48H16V40H12V52Z" fill="url(#qrinovaGoldMark)" />
      <rect x="18" y="41.5" width="4.5" height="4.5" rx="0.8" fill="url(#qrinovaGoldMark)" />
      <circle cx="32" cy="32" r="13.5" stroke="url(#qrinovaGoldMark)" strokeWidth="4.2" />
      <path d="M35.5 35.5L50 50" stroke="url(#qrinovaGoldMark)" strokeWidth="4.8" strokeLinecap="round" />
    </svg>
  );
}

export function QrinovaLogo({
  variant = 'sidebar',
  subtitle,
  className = '',
  wordmarkClassName = '',
  iconOnly = false,
}: QrinovaLogoProps) {
  const [imgError, setImgError] = useState(false);

  const iconSizeClass =
    variant === 'hero'
      ? 'h-12 w-12 rounded-xl'
      : variant === 'footer'
        ? 'h-5 w-5 rounded-[5px]'
        : 'h-8 w-8 rounded-lg';

  const textSizeClass =
    variant === 'hero'
      ? 'text-[30px] leading-none tracking-[-0.02em]'
      : variant === 'footer'
        ? 'text-xs leading-none tracking-tight'
        : 'text-xl leading-none tracking-[-0.015em]';

  const gapClass =
    variant === 'hero' ? 'gap-3.5' : variant === 'footer' ? 'gap-1.5' : 'gap-2.5';

  return (
    <span className={`inline-flex items-center ${gapClass} ${className}`}>
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#D4AF55]/35 bg-[#0B0A09] shadow-[0_6px_20px_-8px_rgba(212,175,85,0.45)] ${iconSizeClass}`}
      >
        {imgError ? (
          <QrinovaEmblemFallback className="h-full w-full" />
        ) : (
          <img
            src={qrinovaLogoImg}
            alt="Qrinova"
            onError={() => setImgError(true)}
            className="h-full w-full scale-[1.12] object-cover"
          />
        )}
      </span>

      {!iconOnly && (
        <span className="flex flex-col text-left">
          <span
            className={`font-bold ${textSizeClass} ${wordmarkClassName || 'text-[#F8F5EF]'}`}
            style={{ fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif' }}
          >
            <span className="bg-gradient-to-r from-[#F3D37A] via-[#D8B25C] to-[#C99B3B] bg-clip-text text-transparent">
              Qr
            </span>
            inova
          </span>
          {subtitle && (
            <span className="mt-1 text-[11px] font-medium tracking-wide text-[#A8A095]">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
