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
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-amber-50/45 to-amber-50/90 border border-amber-300/80 shadow-xs"
    >
      <div className="relative z-10 p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex-1 min-w-0 space-y-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-amber-700 tracking-wide">
                {eyebrow}
              </span>
              {highlightBadge && (
                <>
                  <span aria-hidden="true" className="text-neutral-300">
                    ·
                  </span>
                  <span className="font-mono font-semibold text-neutral-700">
                    {highlightBadge}
                  </span>
                </>
              )}
            </div>

            <h2 className="text-base sm:text-lg font-extrabold text-neutral-950 tracking-tight leading-snug mt-1 [text-wrap:balance]">
              {title}
            </h2>
            <p className="text-xs text-neutral-600 mt-1 leading-snug max-w-xl">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAction}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {secondaryLabel && onSecondaryAction && (
              <button
                type="button"
                onClick={onSecondaryAction}
                className="min-h-[36px] px-3.5 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-900 transition-colors whitespace-nowrap"
              >
                {secondaryLabel}
              </button>
            )}
          </div>
        </div>

        {/* Framed Visual Card on Desktop/Tablet */}
        <div className="hidden sm:flex items-center justify-center shrink-0">
          {imageSrc && !imgFailed ? (
            <div className="w-28 h-24 md:w-36 md:h-28 rounded-xl overflow-hidden border border-amber-300/80 bg-white shadow-xs">
              <img
                src={imageSrc}
                alt={imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-xl bg-[#FFD600]/20 border border-amber-300 flex items-center justify-center">
              <Gift className="w-8 h-8 text-amber-600" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
