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
    size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-16 h-16 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <img
        src="/assets/aistudio/bropay_abc2cf3b.jpg"
        alt="BroPay"
        className={`${iconDimensions} shrink-0 object-cover shadow-xs ring-1 ring-black/10 select-none`}
        draggable={false}
      />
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
