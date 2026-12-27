import { memo } from 'react';
import type { ActiveSeasonalThemeId } from '../types/saas';
import { SEASONAL_THEMES } from '../lib/seasonalThemes';

interface SeasonalCardFrameProps {
  themeId: ActiveSeasonalThemeId | null;
  isLight?: boolean;
  compact?: boolean;
}

function CardCornerSvg({
  themeId,
  primary,
  secondary,
  flipX = false,
  flipY = false,
  sizeClass,
}: {
  themeId: ActiveSeasonalThemeId;
  primary: string;
  secondary: string;
  flipX?: boolean;
  flipY?: boolean;
  sizeClass: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`block shrink-0 ${sizeClass}`}
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
      }}
      aria-hidden="true"
    >
      {/* Ultra-fine luxury corner L-bracket */}
      <path
        d="M2 24V6.5C2 4.01 4.01 2 6.5 2H24"
        stroke={primary}
        strokeWidth="0.95"
        strokeOpacity="0.82"
        strokeLinecap="round"
      />
      <path
        d="M5.5 18V8.5C5.5 6.84 6.84 5.5 8.5 5.5H18"
        stroke={secondary}
        strokeWidth="0.55"
        strokeOpacity="0.5"
        strokeLinecap="round"
      />

      {themeId === 'new_year' && (
        <g transform="translate(12 12)" stroke={primary} strokeWidth="1" strokeLinecap="round">
          <line x1="0" y1="-4.8" x2="0" y2="4.8" />
          <line x1="-4.1" y1="-2.4" x2="4.1" y2="2.4" />
          <line x1="-4.1" y1="2.4" x2="4.1" y2="-2.4" />
          <circle cx="0" cy="0" r="1.25" fill={secondary} stroke="none" />
        </g>
      )}

      {themeId === 'novruz' && (
        <g>
          <path
            d="M8.5 16.5C7 13.5 7.8 9.2 11 8C13.6 7 16.2 8.6 16.8 11.2C17.3 13.4 15.8 16 13.1 17C11.1 17.7 9.4 17.5 8.5 16.5Z"
            stroke={primary}
            strokeWidth="1.1"
            fill={secondary}
            fillOpacity="0.18"
          />
          <circle cx="12.2" cy="12.4" r="1.2" fill={primary} />
        </g>
      )}

      {themeId === 'valentine' && (
        <path
          d="M12.2 16.8C9.2 14.5 7.8 12.7 7.8 10.8C7.8 9.2 9 8.1 10.4 8.1C11.2 8.1 11.9 8.6 12.2 9.4C12.5 8.6 13.2 8.1 14 8.1C15.4 8.1 16.6 9.2 16.6 10.8C16.6 12.7 15.2 14.5 12.2 16.8Z"
          stroke={primary}
          strokeWidth="1.1"
          fill={primary}
          fillOpacity="0.2"
        />
      )}

      {themeId === 'halloween' && (
        <g>
          <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" stroke={primary} strokeWidth="0.8" strokeOpacity="0.8" />
          <line x1="5.5" y1="5.5" x2="22" y2="11.5" stroke={secondary} strokeWidth="0.7" strokeOpacity="0.65" />
          <line x1="5.5" y1="5.5" x2="11.5" y2="22" stroke={secondary} strokeWidth="0.7" strokeOpacity="0.65" />
          <path d="M5.5 12.5C9 12 12 9 12.5 5.5" stroke={primary} strokeWidth="0.85" />
          <path d="M5.5 18.5C11.8 17.2 17.2 11.8 18.5 5.5" stroke={secondary} strokeWidth="0.75" strokeOpacity="0.75" />
          <circle cx="24" cy="5.5" r="1.2" fill={primary} />
        </g>
      )}

      {themeId === 'autumn' && (
        <g>
          <path
            d="M8 17C8.4 12.4 11.2 8.8 16.4 8C15.8 12.8 12.6 15.8 8 17Z"
            stroke={primary}
            strokeWidth="1.1"
            fill={primary}
            fillOpacity="0.18"
          />
          <path d="M8 17L15 9.5" stroke={secondary} strokeWidth="0.85" strokeLinecap="round" />
        </g>
      )}

      {themeId === 'spring' && (
        <g transform="translate(12 12)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M0 -1.2C1.4 -3.1 1.3 -5 0 -5.4C-1.3 -5 -1.4 -3.1 0 -1.2Z"
              transform={`rotate(${deg})`}
              fill={primary}
              fillOpacity="0.75"
            />
          ))}
          <circle cx="0" cy="0" r="1.2" fill={secondary} />
        </g>
      )}
    </svg>
  );
}

/**
 * Luxury fine holiday border & 4-corner ornament overlay placed neatly around
 * individual food/dish cards so every dish card carries subtle festive polish
 * without obscuring dish photos, titles, or prices.
 */
export const SeasonalCardFrame = memo(function SeasonalCardFrame({
  themeId,
  isLight = false,
  compact = false,
}: SeasonalCardFrameProps) {
  if (!themeId) return null;
  const meta = SEASONAL_THEMES[themeId];
  const palette = isLight ? meta.frameLight : meta.frameDark;
  const sizeClass = compact ? 'h-4 w-4' : 'h-4 w-4 sm:h-5 sm:w-5';
  const offset = compact ? '1.5px' : '2px';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      style={{
        borderRadius: 'inherit',
        contain: 'layout paint style',
        boxShadow: `inset 0 0 0 0.75px ${palette.hairline}, inset 0 0 7px ${palette.glow}`,
      }}
    >
      <div className="absolute" style={{ top: offset, left: offset }}>
        <CardCornerSvg
          themeId={themeId}
          primary={palette.primary}
          secondary={palette.secondary}
          sizeClass={sizeClass}
        />
      </div>
      <div className="absolute" style={{ top: offset, right: offset }}>
        <CardCornerSvg
          themeId={themeId}
          primary={palette.primary}
          secondary={palette.secondary}
          sizeClass={sizeClass}
          flipX
        />
      </div>
      <div className="absolute" style={{ bottom: offset, left: offset }}>
        <CardCornerSvg
          themeId={themeId}
          primary={palette.primary}
          secondary={palette.secondary}
          sizeClass={sizeClass}
          flipY
        />
      </div>
      <div className="absolute" style={{ bottom: offset, right: offset }}>
        <CardCornerSvg
          themeId={themeId}
          primary={palette.primary}
          secondary={palette.secondary}
          sizeClass={sizeClass}
          flipX
          flipY
        />
      </div>
    </div>
  );
});
