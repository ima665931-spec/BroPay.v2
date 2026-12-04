import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Multi-tone glossy amber hourglass icon for "In Transaction" / Pending cards
 */
export const PendingHourglassIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-hg-bg" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF4CC" />
        <stop offset="100%" stopColor="#FDE073" />
      </linearGradient>
      <linearGradient id="bp-hg-frame" x1="9" y1="7" x2="27" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#B45309" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>
      <linearGradient id="bp-hg-sand" x1="12" y1="12" x2="24" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-hg-bg)" stroke="#F59E0B" strokeOpacity="0.45" />
    {/* Top & Bottom caps */}
    <rect x="10" y="7" width="16" height="2.6" rx="1.3" fill="url(#bp-hg-frame)" />
    <rect x="10" y="26.4" width="16" height="2.6" rx="1.3" fill="url(#bp-hg-frame)" />
    {/* Glass chamber */}
    <path
      d="M12 9.6H24V12.2C24 14.9 21.1 16.9 19.2 18C21.1 19.1 24 21.1 24 23.8V26.4H12V23.8C12 21.1 14.9 19.1 16.8 18C14.9 16.9 12 14.9 12 12.2V9.6Z"
      fill="#FFFBEB"
      stroke="#B45309"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Top sand wedge */}
    <path d="M13.6 12.3H22.4C22.2 14.1 20 15.6 18 16.6C16 15.6 13.8 14.1 13.6 12.3Z" fill="url(#bp-hg-sand)" />
    {/* Falling stream + bottom sand mound */}
    <line x1="18" y1="17.2" x2="18" y2="22.8" stroke="#D97706" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="1.5 1.5" />
    <path d="M13.4 25.4C14.3 23.1 16.2 22.1 18 22.1C19.8 22.1 21.7 23.1 22.6 25.4H13.4Z" fill="url(#bp-hg-sand)" />
  </svg>
);

/**
 * Multi-tone glossy verified emerald green checkmark badge for Success states & Popups
 */
export const SuccessTickIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-tick-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22C55E" />
        <stop offset="55%" stopColor="#16A34A" />
        <stop offset="100%" stopColor="#15803D" />
      </linearGradient>
      <linearGradient id="bp-tick-shine" x1="10" y1="6" x2="24" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-tick-grad)" />
    <circle cx="20" cy="20" r="17.2" stroke="#86EFAC" strokeOpacity="0.55" strokeWidth="1.2" />
    <path
      d="M7.5 14.5C10.5 8.8 16.5 6.2 23 6.8C27.5 7.2 30.8 9.8 32 13C27 10.6 15.5 10.8 7.5 14.5Z"
      fill="url(#bp-tick-shine)"
    />
    <path
      d="M12.5 20.5L17.4 25.4L27.8 14.8"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Glossy crimson red cross badge for Failed popups (Buy/Add & Sell/Withdraw)
 */
export const FailedCrossIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-fail-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F87171" />
        <stop offset="55%" stopColor="#EF4444" />
        <stop offset="100%" stopColor="#B91C1C" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-fail-grad)" />
    <circle cx="20" cy="20" r="17.2" stroke="#FCA5A5" strokeOpacity="0.6" strokeWidth="1.2" />
    <path
      d="M14 14L26 26M26 14L14 26"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Glossy 3D Gold Coin + Rupee badge for First Buy Reward
 */
export const FirstBuyRewardIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-coin-outer" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDBA74" />
        <stop offset="50%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id="bp-coin-inner" x1="8" y1="7" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-coin-outer)" />
    <circle cx="18" cy="18" r="10.5" fill="url(#bp-coin-inner)" stroke="#FFFBEB" strokeWidth="1.2" />
    <path
      d="M14.5 13H21.8M14.5 16.3H21.8M18.6 13C19.9 13 20.8 13.8 20.8 14.9C20.8 16.3 19.6 17.3 17.6 17.3H15L20.5 23.2"
      stroke="#7C2D12"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Sparkle star */}
    <path d="M27.5 6.5L28.3 8.4L30.2 9.2L28.3 10L27.5 11.9L26.7 10L24.8 9.2L26.7 8.4L27.5 6.5Z" fill="#FEF9C3" />
  </svg>
);

/**
 * BroPay Robot badge for Bind Bot Reward
 */
export const BindBotRewardIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-bot-bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#BAE6FD" />
      </linearGradient>
      <linearGradient id="bp-bot-head" x1="9" y1="11" x2="27" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-bot-bg)" stroke="#38BDF8" strokeOpacity="0.6" />
    {/* Antenna */}
    <line x1="18" y1="7.2" x2="18" y2="11" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="18" cy="6.5" r="2" fill="#FACC15" stroke="#B45309" strokeWidth="0.9" />
    {/* Robot ears */}
    <rect x="7" y="16" width="2.4" height="6" rx="1.2" fill="#0284C7" />
    <rect x="26.6" y="16" width="2.4" height="6" rx="1.2" fill="#0284C7" />
    {/* Head */}
    <rect x="9.5" y="11" width="17" height="15" rx="5" fill="url(#bp-bot-head)" />
    {/* Visor */}
    <rect x="12" y="14.2" width="12" height="6.2" rx="2.6" fill="#0F172A" />
    {/* Eyes */}
    <circle cx="15.3" cy="17.3" r="1.4" fill="#38BDF8" />
    <circle cx="20.7" cy="17.3" r="1.4" fill="#38BDF8" />
    {/* Mouth */}
    <path d="M15.2 22.8C16.2 23.6 19.8 23.6 20.8 22.8" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/**
 * Authentic Tether USDT emerald coin badge used across USDT Wallet, orders & rates
 */
export const UsdtCoinIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-usdt-bg" x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="45%" stopColor="#26A17B" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
      <linearGradient id="bp-usdt-shine" x1="8" y1="5" x2="26" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-usdt-bg)" />
    <circle cx="20" cy="20" r="16.9" stroke="#A7F3D0" strokeOpacity="0.65" strokeWidth="1.2" />
    <path
      d="M7 15C10.5 8.5 16.5 6 23.5 6.8C27.5 7.2 31 9.5 32.5 13C27 10.2 15 10.6 7 15Z"
      fill="url(#bp-usdt-shine)"
    />
    {/* Top Tether bar */}
    <rect x="11.5" y="10.8" width="17" height="3.2" rx="1.6" fill="#FFFFFF" />
    {/* Vertical stem */}
    <rect x="18.2" y="13.2" width="3.6" height="16" rx="1.8" fill="#FFFFFF" />
    {/* Horizontal elliptical ring around stem */}
    <path
      d="M11 19.2C11 17.5 15 16.4 20 16.4C25 16.4 29 17.5 29 19.2C29 20.9 25 22 20 22C15 22 11 20.9 11 19.2Z"
      stroke="#FFFFFF"
      strokeWidth="2.1"
    />
  </svg>
);

/**
 * Rich gold BroPay INR coin emblem
 */
export const InrCoinIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-inr-bg" x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-inr-bg)" />
    <circle cx="20" cy="20" r="16.8" stroke="#FEF9C3" strokeWidth="1.2" />
    <path
      d="M14.5 13H25.5M14.5 17.5H25.5M20.2 13C22.3 13 23.8 14.3 23.8 16.2C23.8 18.4 22.1 20 19.3 20H15.2L24.2 28.5"
      stroke="#0A0A0A"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Scalloped emerald verified seal icon for Claimed rewards (replaces generic outline checkmarks)
 */
export const RealClaimedBadgeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-claimed-seal" x1="3" y1="2" x2="25" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <path
      d="M14 2L16.9 4.1L20.5 3.6L21.9 7L25 8.8L24.4 12.4L26 15.6L23.4 18.1L23.5 21.7L20 22.8L17.9 25.8L14.3 24.9L10.7 25.8L8.6 22.8L5.1 21.7L5.2 18.1L2.6 15.6L4.2 12.4L3.6 8.8L6.7 7L8.1 3.6L11.7 4.1L14 2Z"
      fill="url(#bp-claimed-seal)"
    />
    <path
      d="M9.6 14.3L12.6 17.3L18.7 11.1"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Gold trophy crown emblem for Rewards Hub & Milestone achievements
 */
export const RewardCrownIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-crown-bg" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7CC" />
        <stop offset="100%" stopColor="#FDE047" />
      </linearGradient>
      <linearGradient id="bp-crown-gold" x1="8" y1="10" x2="28" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-crown-bg)" stroke="#F59E0B" strokeOpacity="0.5" />
    <path
      d="M8.5 23.5L7 12.5L13 17L18 10L23 17L29 12.5L27.5 23.5H8.5Z"
      fill="url(#bp-crown-gold)"
      stroke="#78350F"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect x="8.5" y="25" width="19" height="2.6" rx="1.3" fill="#78350F" />
    <circle cx="18" cy="10" r="1.6" fill="#FEF08A" />
    <circle cx="7" cy="12.5" r="1.4" fill="#FEF08A" />
    <circle cx="29" cy="12.5" r="1.4" fill="#FEF08A" />
  </svg>
);

/**
 * Multi-tone metallic gold/obsidian Admin Shield badge for header & sidebar
 */
export const AdminShieldBadgeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-adm-shield" x1="4" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE14D" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <path
      d="M14 2.2L23.5 6.2V13.4C23.5 19.2 19.4 23.9 14 25.8C8.6 23.9 4.5 19.2 4.5 13.4V6.2L14 2.2Z"
      fill="url(#bp-adm-shield)"
      stroke="#78350F"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M14 5.2L20.6 8V13.2C20.6 17.4 17.8 20.9 14 22.5V5.2Z"
      fill="#FFFBEB"
      fillOpacity="0.25"
    />
    <path
      d="M10.2 14L12.9 16.7L18.1 11.4"
      stroke="#0A0A0A"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Brushed obsidian & gold vault lock emblem for top header security lock button
 */
export const VaultLockBadgeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-vlock-body" x1="5" y1="11" x2="23" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#262626" />
        <stop offset="100%" stopColor="#0A0A0A" />
      </linearGradient>
      <linearGradient id="bp-vlock-shackle" x1="9" y1="3" x2="19" y2="12" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE14D" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <path
      d="M9.5 11.5V8.5C9.5 6 11.5 4 14 4C16.5 4 18.5 6 18.5 8.5V11.5"
      stroke="url(#bp-vlock-shackle)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <rect x="5.5" y="11" width="17" height="13.5" rx="4" fill="url(#bp-vlock-body)" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.1" />
    <circle cx="14" cy="16.5" r="2.1" fill="#FFD600" />
    <rect x="13.1" y="17.5" width="1.8" height="3.6" rx="0.9" fill="#FFD600" />
  </svg>
);

/**
 * Polished 3D gold notification bell emblem for top header alerts button
 */
export const NotificationBellBadgeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-bell-grad" x1="6" y1="4" x2="22" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE45E" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <circle cx="14" cy="4.4" r="1.7" fill="#B45309" />
    <path
      d="M14 5.5C9.8 5.5 7 8.4 7 12.6V16.6L5.1 19.6C4.7 20.2 5.1 21 5.9 21H22.1C22.9 21 23.3 20.2 22.9 19.6L21 16.6V12.6C21 8.4 18.2 5.5 14 5.5Z"
      fill="url(#bp-bell-grad)"
      stroke="#78350F"
      strokeWidth="1.15"
      strokeLinejoin="round"
    />
    <path
      d="M10.2 9C11 7.6 12.4 6.9 14 6.9"
      stroke="#FFFBEB"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path d="M11.6 21.5C12 23 12.9 23.8 14 23.8C15.1 23.8 16 23 16.4 21.5" fill="#78350F" />
  </svg>
);

