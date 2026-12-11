import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  showTagline?: boolean;
  accentLabel?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showText = true,
  showTagline = true,
  accentLabel = 'STORE',
}) => {
  const iconBoxSize =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-[19px]';

  const isDarkSurface = variant === 'dark';

  return (
    <div className="inline-flex items-center gap-3 select-none group">
      {/* Custom Fashion Emblem SVG: Hanger Crest + Architectural 'FS' Monogram */}
      <div
        className={`${iconBoxSize} shrink-0 transition-transform duration-300 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-sm"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fsBgGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="55%" stopColor="#1a2744" />
              <stop offset="100%" stopColor="#0b1120" />
            </linearGradient>
            <linearGradient id="fsGoldGrad" x1="12" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>

          {/* Architectural Chamfered Badge */}
          <rect
            x="2"
            y="2"
            width="44"
            height="44"
            rx="12"
            fill="url(#fsBgGrad)"
            stroke={isDarkSurface ? 'rgba(255,255,255,0.22)' : '#1e293b'}
            strokeWidth="1.2"
          />
          {/* Subtle Inner Couture Stitching Border */}
          <rect
            x="5"
            y="5"
            width="38"
            height="38"
            rx="9.5"
            stroke="url(#fsGoldGrad)"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeDasharray="2 2"
          />

          {/* Stylised Gold Hanger Hook */}
          <path
            d="M21.5 12.2C21.5 10.1 26.5 10.1 26.5 12.2C26.5 13.7 24 14.3 24 15.8"
            stroke="url(#fsGoldGrad)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Sloped Atelier Hanger Shoulders */}
          <path
            d="M12.5 21.8L24 15.8L35.5 21.8"
            stroke="url(#fsGoldGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Bold Architectural Monogram 'F' with Tailored Gold Accent Bar */}
          <path
            d="M19 23.2H31.2L29.6 26.4H22.6V29.3H28.4L27 32.3H22.6V37.6H19V23.2Z"
            fill="#FFFFFF"
          />
          {/* Signature Diamond Stitch Accent */}
          <path
            d="M32 34L34 36L32 38L30 36L32 34Z"
            fill="url(#fsGoldGrad)"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className={`flex items-baseline gap-1 tracking-tight ${titleSize}`}>
            <span
              className={`font-black ${
                isDarkSurface ? 'text-white' : 'text-slate-950'
              }`}
            >
              FASHION
            </span>
            <span
              className={`font-light tracking-[0.14em] ${
                isDarkSurface ? 'text-amber-400' : 'text-amber-600'
              }`}
            >
              {accentLabel}
            </span>
          </div>
          {showTagline && (
            <span
              className={`mt-1 text-[8.5px] font-bold tracking-[0.28em] uppercase ${
                isDarkSurface ? 'text-slate-400' : 'text-slate-400'
              }`}
            >
              ATELIER · EST. 2026
            </span>
          )}
        </div>
      )}
    </div>
  );
};
