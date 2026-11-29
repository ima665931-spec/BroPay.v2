import React, { useState } from 'react';
import { ArrowRight, Gift } from 'lucide-react';

interface PromoShowcaseBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  highlightBadge?: string;
  ctaLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  imageSrc?: string;
  imageAlt?: string;
  testId?: string;
}

export const PromoShowcaseBanner: React.FC<PromoShowcaseBannerProps> = ({
  eyebrow,
  title,
  subtitle,
  highlightBadge,
  ctaLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  imageSrc,
  imageAlt = 'BroPay promotional visual',
  testId,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      data-testid={testId}
      aria-label={title}
      className="relative overflow-hidden rounded-2xl bg-[#111111] border border-[#FFD600]/35"
    >
      {/* Artwork Backdrop on Right */}
      {imageSrc && !imgFailed ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none"
        >
          <img
            src={imageSrc}
            alt={imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-right opacity-55 sm:opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/95 sm:via-[#0A0A0A]/85 to-[#0A0A0A]/60 sm:to-[#0A0A0A]/25" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0A0A0A] via-[#141414] to-[#1F1A06]"
        >
          <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-15">
            <Gift className="w-24 h-24 text-[#FFD600]" />
          </div>
        </div>
      )}

      {/* Foreground Content */}
      <div className="relative z-10 p-5 sm:p-6 lg:px-7 lg:py-6 max-w-2xl flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#FFD600] tracking-wide">
              {eyebrow}
            </span>
            {highlightBadge && (
              <>
                <span aria-hidden="true" className="text-neutral-600">
                  ·
                </span>
                <span className="font-mono font-semibold text-neutral-200">
                  {highlightBadge}
                </span>
              </>
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-snug mt-1.5 [text-wrap:balance]">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-300 mt-1.5 leading-relaxed max-w-xl">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAction}
            className="min-h-[42px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[42px] px-4 rounded-xl bg-[#0A0A0A]/85 hover:bg-[#1A1A1A] border border-neutral-700 hover:border-[#FFD600]/45 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
