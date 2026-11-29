import React from 'react';
import type { UpiAppId } from '../utils/upiCheckout';

interface UpiAppIconProps {
  id: UpiAppId;
  className?: string;
}

export const UpiAppIcon: React.FC<UpiAppIconProps> = ({ id, className = 'w-9 h-9' }) => {
  switch (id) {
    case 'phonepe':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#5F259F" />
          {/* PhonePe Devanagari 'पे' stylized emblem */}
          <path
            d="M12 12.5h15.5v2.8H24v12.2h-2.9V18.8c-1.1 2.2-2.9 3.6-5 3.6-2.5 0-4.1-1.9-4.1-4.8v-2.3h2.8v2.2c0 1.3.7 2.2 1.8 2.2 1.5 0 3.2-1.8 3.9-4.4H12v-2.8z"
            fill="#FFFFFF"
          />
          <circle cx="29.5" cy="11.5" r="2.1" fill="#FFD600" />
        </svg>
      );

    case 'paytm':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#002970" />
          <rect x="4" y="23" width="32" height="11" rx="4" fill="#00BAF2" />
          <path
            d="M10.5 19V10.5h4.2c2.1 0 3.4 1.2 3.4 2.9 0 1.8-1.3 3-3.4 3h-1.6V19h-2.6zm2.6-4.7h1.3c.8 0 1.3-.4 1.3-1s-.5-1-1.3-1h-1.3v2zm7.4 4.7V12.5h2.2v1c.5-.8 1.3-1.2 2.4-1.2 1.7 0 2.9 1.2 2.9 3.2V19h-2.5v-3.1c0-.9-.5-1.5-1.3-1.5s-1.3.6-1.3 1.5V19h-2.4z"
            fill="#FFFFFF"
          />
          <path
            d="M13 28.5h14"
            stroke="#002970"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'mobikwik':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#0067FF" />
          <path
            d="M8.5 27.5L13 13h3.8l3.2 8.8L23.2 13H27l4.5 14.5h-3.8l-2.4-8.3-3.2 8.3h-4.2l-3.2-8.3-2.4 8.3H8.5z"
            fill="#FFFFFF"
          />
          <path
            d="M27.5 10.5l4 2.5-4 2.5v-5z"
            fill="#00E5FF"
          />
        </svg>
      );

    case 'freecharge':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#E3714D" />
          <circle cx="20" cy="20" r="13" fill="#1C1917" fillOpacity="0.18" />
          <path
            d="M23.5 9.5l-9.2 11.4h6.2l-3 9.6 9.7-12h-6.1l2.4-9z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'navi':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#0E1726" />
          <path
            d="M11 28V12h4.2l8.6 10.2V12H28v16h-4.2l-8.6-10.2V28H11z"
            fill="#2ED16C"
          />
          <circle cx="28.5" cy="11.5" r="2.2" fill="#FFD600" />
        </svg>
      );

    case 'airtel':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#E40000" />
          <path
            d="M12.5 24.5c2.2-6.8 7.4-11.8 12.6-12.5 3.1-.4 4.8 1.4 3.8 4.4-1 3-4.6 5.6-8.4 6.1-2.5.3-4.1-.7-4-2.5 0-1.3 1.1-2.5 2.6-2.8 1.2-.2 2.2.4 2.1 1.4-.1.7-.7 1.2-1.5 1.3 1.9.1 4.1-1.3 4.8-3.1.6-1.5-.1-2.6-1.8-2.3-3.6.6-7.3 4.8-8.8 10h-1.4z"
            fill="#FFFFFF"
          />
          <path
            d="M14 27.5c4.2 1.1 8.5.7 12.5-1.1"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'slice':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#6D28D9" />
          <path
            d="M10.5 24.5L26 9.5l3.5 10.2L15.8 30.5 10.5 24.5z"
            fill="#E9D5FF"
          />
          <path
            d="M15.8 30.5l13.7-10.8-3.2 9.8-10.5 1z"
            fill="#FFD600"
          />
        </svg>
      );

    case 'gpay':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#1F2937" />
          <path
            d="M29.4 20.2c0-.7-.1-1.3-.2-2H20v3.9h5.3c-.2 1.2-1 2.3-2 3v2.5h3.3c1.9-1.7 2.8-4.3 2.8-7.4z"
            fill="#4285F4"
          />
          <path
            d="M20 29.8c2.7 0 4.9-.9 6.6-2.4l-3.3-2.5c-.9.6-2 .9-3.3.9-2.5 0-4.7-1.7-5.5-4h-3.4v2.6c1.7 3.3 5 5.4 8.9 5.4z"
            fill="#34A853"
          />
          <path
            d="M14.5 21.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8v-2.6h-3.4C10.4 17 10 18.5 10 20s.4 3 1.1 4.4l3.4-2.6z"
            fill="#FBBC05"
          />
          <path
            d="M20 14.2c1.5 0 2.8.5 3.8 1.5l2.8-2.8C24.9 11.3 22.7 10.2 20 10.2c-3.9 0-7.2 2.1-8.9 5.4l3.4 2.6c.8-2.3 3-4 5.5-4z"
            fill="#EA4335"
          />
        </svg>
      );

    case 'bhim':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#18181B" />
          <path d="M18 9.5L27.5 20 18 30.5l-2.5-3.2L22 20l-6.5-7.3L18 9.5z" fill="#FF9933" />
          <path d="M13 12L21.5 20 13 28l-2-2.7L16.5 20 11 14.7 13 12z" fill="#138808" />
        </svg>
      );
  }
};
