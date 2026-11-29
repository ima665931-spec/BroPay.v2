export interface InvestmentPlan {
  id: string;
  name: string;
  category: 'Fixed Yield' | 'Digital Gold' | 'Mutual Funds' | 'Equity';
  roiPct: number;
  unitPrice: number;
  durationMonths: number;
  durationLabel: string;
  risk: 'Low' | 'Moderate' | 'High';
  minAmount: number;
  description: string;
  highlights: string[];
}

export interface PriceAlert {
  id: string;
  planId: string;
  planName: string;
  metric: 'roi' | 'price';
  direction: 'above' | 'below';
  threshold: number;
  status: 'active' | 'triggered' | 'paused';
  createdAt: string;
}

export interface ActiveInvestment {
  id: string;
  planId: string;
  planName: string;
  category: string;
  investedAmount: number;
  currentValue: number;
  roiPct: number;
  startDate: string;
  maturityDate: string;
  dayChange: number;
}

export interface TransactionItem {
  id: string;
  referenceId: string;
  title: string;
  subtitle: string;
  type: 'deposit' | 'withdraw' | 'invest' | 'transfer' | 'returns';
  amount: number;
  status: 'completed' | 'failed';
  timestamp: string;
  paymentMethod: string;
}

export interface PromoBanner {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  variant: 'yellow' | 'dark';
  planId?: string;
  targetScreen?: 'Profile' | 'Wallet' | 'Order';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
}

export interface ReferralInvite {
  id: string;
  friendName: string;
  friendEmail: string;
  status: 'joined' | 'invited';
  pointsAwarded: number;
  createdAt: string;
}

export const PLATFORM_FEE_PCT = 3.7;
export const USDT_MARKET_PRICE_INR = 87;
export const USDT_DISCOUNT_INR = 3;

export const ONBOARDING_SLIDES = [
  {
    id: '1',
    eyebrow: '01 · INSTANT WALLET',
    title: 'Move money at lightning speed.',
    description:
      'Add money via UPI in seconds, send to friends, and withdraw 24x7 to your bank account with zero hidden fees.',
    metric: '0% Fee on UPI Top-Ups',
  },
  {
    id: '2',
    eyebrow: '02 · CURATED PLANS',
    title: 'Grow every rupee with clarity.',
    description:
      'Invest in fixed-yield vaults, 24K digital gold, and direct index funds with transparent ROI and lock-in terms.',
    metric: 'Up to 16.8% Historical ROI',
  },
  {
    id: '3',
    eyebrow: '03 · LIVE PORTFOLIO',
    title: 'Track P&L down to the decimal.',
    description:
      'Monitor your daily returns, asset allocation, and maturity schedule from one dark fintech command center.',
    metric: 'Real-Time Gain Tracking',
  },
  {
    id: '4',
    eyebrow: '04 · PROTECTED VAULT',
    title: 'Bank-grade security, Google verified.',
    description:
      'Sign in with Google, complete instant KYC, and lock your wallet with biometric authentication.',
    metric: '256-Bit Encrypted Security',
  },
];

export const INVESTMENT_PLANS: InvestmentPlan[] = [
  {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    category: 'Fixed Yield',
    roiPct: 11.4,
    unitPrice: 1000,
    durationMonths: 12,
    durationLabel: '12 Months',
    risk: 'Low',
    minAmount: 1000,
    description:
      'Corporate treasury-backed fixed yield instrument offering predictable returns with low volatility.',
    highlights: [
      'Fixed 11.4% p.a. target annualized return',
      'Backed by AAA-rated short-term paper',
      'Instant exit after 90 days',
    ],
  },
  {
    id: 'plan-sovereign-gold',
    name: '24K Digital Gold Vault',
    category: 'Digital Gold',
    roiPct: 13.2,
    unitPrice: 7420,
    durationMonths: 24,
    durationLabel: '24 Months',
    risk: 'Low',
    minAmount: 500,
    description:
      'Accumulate 999.9 pure insured physical gold paired with a +2.5% annual bullion lease bonus.',
    highlights: [
      '100% insured vault storage',
      'Zero lock-in · Sell back to wallet anytime',
      'Start with ₹500',
    ],
  },
  {
    id: 'plan-nifty-alpha',
    name: 'Nifty 50 Momentum Index',
    category: 'Equity',
    roiPct: 16.8,
    unitPrice: 248.6,
    durationMonths: 36,
    durationLabel: '36 Months',
    risk: 'High',
    minAmount: 1500,
    description:
      'Direct growth equity basket tracking top high-momentum large-cap leaders with a transparent 3.7% platform fee.',
    highlights: [
      '3.7% flat platform fee · Direct Plan',
      'Quarterly momentum rebalancing',
      'Ideal for 3Y+ compounding',
    ],
  },
];

export const INITIAL_PRICE_ALERTS: PriceAlert[] = [
  {
    id: 'a-1',
    planId: 'plan-sovereign-gold',
    planName: '24K Digital Gold Vault',
    metric: 'price',
    direction: 'above',
    threshold: 7500,
    status: 'active',
    createdAt: 'Today',
  },
];

export const INITIAL_HOLDINGS: ActiveInvestment[] = [
  {
    id: 'h-1',
    planId: 'plan-prime-yield',
    planName: 'BroPay Prime Fixed Yield',
    category: 'Fixed Yield',
    investedAmount: 35000,
    currentValue: 38420,
    roiPct: 11.4,
    startDate: '14 Jan 2026',
    maturityDate: '14 Jan 2027',
    dayChange: 112.4,
  },
  {
    id: 'h-2',
    planId: 'plan-sovereign-gold',
    planName: '24K Digital Gold Vault',
    category: 'Digital Gold',
    investedAmount: 22000,
    currentValue: 25190,
    roiPct: 13.2,
    startDate: '03 Mar 2026',
    maturityDate: '03 Mar 2028',
    dayChange: 245.0,
  },
];

export const INITIAL_TRANSACTIONS: TransactionItem[] = [
  {
    id: 't-1',
    referenceId: 'BP84920144',
    title: 'Added via Google Pay UPI',
    subtitle: 'Wallet Top-up',
    type: 'deposit',
    amount: 10000,
    status: 'completed',
    timestamp: 'Today, 09:42 AM',
    paymentMethod: 'aarav.mehta@okhdfcbank',
  },
  {
    id: 't-2',
    referenceId: 'BP84919820',
    title: 'BroPay Prime Fixed Yield',
    subtitle: 'Investment Purchase',
    type: 'invest',
    amount: -5000,
    status: 'completed',
    timestamp: 'Yesterday, 04:18 PM',
    paymentMethod: 'BroPay Wallet',
  },
  {
    id: 't-3',
    referenceId: 'BP84890112',
    title: 'Bank Withdrawal',
    subtitle: 'HDFC Bank •••• 4821',
    type: 'withdraw',
    amount: -3200,
    status: 'completed',
    timestamp: '12 Nov, 02:35 PM',
    paymentMethod: 'IMPS Instant',
  },
];

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'b-referral',
    eyebrow: 'REFER & EARN PROGRAM',
    title: 'Earn +250 pts per Friend',
    subtitle: 'Invite friends & convert 100 pts = ₹50 wallet cash.',
    ctaLabel: 'Invite Now',
    variant: 'yellow',
    targetScreen: 'Profile',
  },
  {
    id: 'b-1',
    eyebrow: 'FEATURED PLAN',
    title: 'Earn 11.4% p.a. with Prime Yield',
    subtitle: '3.7% platform fee · Flexible exit after 90 days.',
    ctaLabel: 'Explore Plan',
    variant: 'dark',
    planId: 'plan-prime-yield',
  },
  {
    id: 'b-2',
    eyebrow: '24K DIGITAL GOLD',
    title: 'Zero making charges on Gold Vault',
    subtitle: 'Insured 999.9 purity starting from ₹500.',
    ctaLabel: 'Buy Gold',
    variant: 'dark',
    planId: 'plan-sovereign-gold',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: '₹10,000.00 added to your wallet',
    message: 'Your Google Pay UPI top-up settled instantly.',
    timeAgo: '2h ago',
    read: false,
  },
  {
    id: 'n-2',
    title: 'Portfolio up +0.77% today',
    message: 'Your holdings gained ₹357.40 in today’s session.',
    timeAgo: '5h ago',
    read: false,
  },
];

export const INITIAL_REFERRALS: ReferralInvite[] = [
  {
    id: 'ref-1',
    friendName: 'Rohan Kapoor',
    friendEmail: 'rohan.kapoor@gmail.com',
    status: 'joined',
    pointsAwarded: 250,
    createdAt: '5 days ago',
  },
  {
    id: 'ref-2',
    friendName: 'Ananya Verma',
    friendEmail: 'ananya.verma@gmail.com',
    status: 'joined',
    pointsAwarded: 250,
    createdAt: '2 days ago',
  },
  {
    id: 'ref-3',
    friendName: 'Vikram Nair',
    friendEmail: 'vikram.nair@gmail.com',
    status: 'invited',
    pointsAwarded: 50,
    createdAt: 'Yesterday',
  },
];
