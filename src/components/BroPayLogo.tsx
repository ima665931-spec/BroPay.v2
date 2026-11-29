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
        <rect width="64" height="64" rx="16" fill="#FFD600" />
        {/* Stylized geometric vault 'B' + upward bolt */}
        <path
          d="M19 16H35.5C41.8513 16 46 19.866 46 25.2C46 28.45 44.15 31.1 41.2 32.35C44.9 33.65 47 36.8 47 40.7C47 46.5 42.3 50 35.4 50H19V16Z"
          fill="#0A0A0A"
        />
        <path
          d="M26.5 22.5V29.5H34.2C36.8 29.5 38.4 28.15 38.4 26C38.4 23.85 36.8 22.5 34.2 22.5H26.5Z"
          fill="#FFD600"
        />
        <path
          d="M26.5 35.5V43.5H34.8C37.75 43.5 39.4 41.95 39.4 39.5C39.4 37.05 37.75 35.5 34.8 35.5H26.5Z"
          fill="#FFD600"
        />
        {/* Upward growth notch on bottom right */}
        <path d="M47 16L52 16L47 21V16Z" fill="#0A0A0A" />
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
