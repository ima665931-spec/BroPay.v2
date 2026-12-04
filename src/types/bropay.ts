export type MainTab = 'home' | 'order' | 'team' | 'wallet' | 'profile';

export type AuthStage = 'splash' | 'onboarding' | 'auth' | 'app';

export type TransactionType = 'deposit' | 'withdraw' | 'invest' | 'transfer' | 'returns';

export type TransactionStatus = 'completed' | 'pending' | 'failed';

export type TransactionFilter = 'all' | 'deposit' | 'invest' | 'withdraw' | 'transfer' | 'returns';

export type RiskLevel = 'Low' | 'Moderate' | 'High';

export type PlanCategory = 'All' | 'Fixed Yield' | 'Digital Gold' | 'Mutual Funds' | 'Equity';

export type UsdtNetworkType = 'TRC20' | 'BEP20' | 'ERC20';

export interface OrderFeedConfig {
  visibleOrderCount: number;
  minOrderAmountInr: number;
  maxOrderAmountInr: number;
  pointDiscountEnabled?: boolean;
  usdtMarketRateInr?: number;
  usdtBuyRateInr?: number;
  usdtSellRateInr?: number;
  usdtOrdersEnabled?: boolean;
  minUsdtOrderQty?: number;
  maxUsdtOrderQty?: number;
  usdtEnabledNetworks?: UsdtNetworkType[];
  updatedAt?: string;
}

export interface ReferralPayoutEntry {
  id: string;
  referenceId: string;
  buyerId: string;
  buyerName: string;
  orderCode: string;
  orderAmountInr: number;
  flatBonusInr: number;
  percentCommissionInr: number;
  totalCommissionInr: number;
  isFirstOrder: boolean;
  createdAtLabel: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  initials: string;
  phone: string;
  upiId: string;
  photoURL?: string;
  memberSince: string;
  authProvider: 'Google';
  dailyWithdrawalCountLimit?: number;
  dailyWithdrawalAmountLimit?: number;
  withdrawalRuleNote?: string;
  welcomeOfferExpiresAt?: number;
  dailyCheckInDate?: string;
  dailyCheckInStreak?: number;
  claimedOrderMilestonesDate?: string;
  claimedOrderMilestonesCount?: number;
  referredByCode?: string;
  referredByUserId?: string;
  referralFirstOrderRewarded?: boolean;
}

export interface InvestmentPlan {
  id: string;
  name: string;
  shortName: string;
  category: Exclude<PlanCategory, 'All'>;
  roiPct: number;
  unitPrice: number;
  unitLabel: string;
  durationMonths: number;
  durationLabel: string;
  risk: RiskLevel;
  minAmount: number;
  lockInLabel: string;
  rating: string;
  investorsCount: string;
  description: string;
  highlights: string[];
  payoutFrequency: string;
}

export type AlertMetric = 'roi' | 'price';
export type AlertDirection = 'above' | 'below';
export type AlertStatus = 'active' | 'triggered' | 'paused';

export interface PriceAlert {
  id: string;
  planId: string;
  planName: string;
  metric: AlertMetric;
  direction: AlertDirection;
  threshold: number;
  status: AlertStatus;
  createdAt: string;
  triggeredAt?: string;
  triggeredValue?: number;
}

export interface ActiveInvestment {
  id: string;
  planId: string;
  planName: string;
  category: Exclude<PlanCategory, 'All'> | 'USDT';
  investedAmount: number;
  currentValue: number;
  roiPct: number;
  startDate: string;
  maturityDate: string;
  dayChangeAmount: number;
  risk: RiskLevel;
  units?: number;
}

export interface Transaction {
  id: string;
  referenceId: string;
  title: string;
  subtitle: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  timestamp: string;
  dateLabel: string;
  paymentMethod: string;
  counterparty?: string;
  note?: string;
  orderCode?: string;
  utr?: string;
  feeInr?: number;
  categoryTag?: string;
}

export interface PaymentMethod {
  id: string;
  kind: 'upi' | 'bank' | 'card';
  label: string;
  identifier: string;
  isPrimary: boolean;
  provider: string;
}

export interface PromoBanner {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetTab: MainTab;
  targetPlanId?: string;
  accentVariant: 'gold' | 'carbon' | 'amber';
  imageSrc?: string;
  imageAlt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  category: 'wallet' | 'investment' | 'security' | 'promo';
  read: boolean;
}

export interface StatusResult {
  success: boolean;
  status?: 'success' | 'pending' | 'failed';
  actionType: 'deposit' | 'withdraw' | 'invest' | 'transfer' | 'redeem';
  title: string;
  subtitle: string;
  amount: number;
  amountLabel?: string;
  referenceId: string;
  timestamp: string;
  paymentMethod: string;
  errorReason?: string;
}

export interface AppSettings {
  biometricLock: boolean;
  pushAlerts: boolean;
  twoFactorEnabled: boolean;
  autoReinvestDividends: boolean;
}

export type ReferralStatus = 'joined' | 'invited';

export interface ReferralInvite {
  id: string;
  friendName: string;
  friendEmail: string;
  status: ReferralStatus;
  pointsAwarded: number;
  createdAt: string;
}
