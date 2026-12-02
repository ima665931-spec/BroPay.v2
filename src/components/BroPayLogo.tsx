import React from 'react';

interface BroPayLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BroPayLogo: React.FC<BroPayLogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const iconDimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        {/* Obsidian Hexagonal Bro Crest Tile */}
        <rect x="2" y="2" width="60" height="60" rx="16" fill="#0A0A0A" />
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="57"
          rx="14.5"
          stroke="#FFD600"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Gold outer vault shield frame */}
        <path
          d="M32 10L50 18.5V33.5C50 43.2 42.2 50.8 32 54C21.8 50.8 14 43.2 14 33.5V18.5L32 10Z"
          fill="#151517"
          stroke="#FFD600"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Stylised interlocking 'BR' + upward vault arrow in gold & white */}
        <path
          d="M21 22H31.2C35.2 22 37.8 24.1 37.8 27.3C37.8 29.4 36.6 31.1 34.7 31.9C37.1 32.7 38.6 34.8 38.6 37.4C38.6 41.2 35.6 43.5 31.2 43.5H21V22Z"
          fill="#FFD600"
        />
        <path
          d="M26 26.2V30.4H30.5C32.1 30.4 33 29.5 33 28.3C33 27 32.1 26.2 30.5 26.2H26Z"
          fill="#0A0A0A"
        />
        <path
          d="M26 34.2V39.3H30.9C32.7 39.3 33.8 38.3 33.8 36.7C33.8 35.1 32.7 34.2 30.9 34.2H26Z"
          fill="#0A0A0A"
        />
        {/* Ascending growth chevron on right side of crest ("Bro" velocity mark) */}
        <path
          d="M40.5 23.5L45.5 20L44 26L42.6 24.7L38 29.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="42.5" cy="39.5" r="2.8" fill="#10B981" />
      </svg>
      {showWordmark && (
        <span
          className={`${textSize} font-extrabold tracking-tight text-neutral-950 whitespace-nowrap`}
        >
          Bro<span className="text-amber-600">Pay</span>
        </span>
      )}
    </div>
  );
};
