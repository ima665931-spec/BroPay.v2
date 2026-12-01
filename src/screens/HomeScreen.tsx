import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import heroEarnDailyImg from '../assets/images/hero_earn_daily_banner_1795954187280.jpg';
import heroUsdtDiscountImg from '../assets/images/hero_usdt_discount_banner_1795954188182.jpg';
import {
  FirstBuyRewardIcon,
  PendingHourglassIcon,
  SuccessTickIcon,
} from '../components/BroPayStatusIcons';
import { TransactionRow } from '../components/TransactionRow';
import type { WalletActionKind } from '../components/WalletModals';
import type {
  MainTab,
  Transaction,
  UserProfile,
} from '../types/bropay';
import { computeTodayOrderCounts } from '../utils/bropaySections';
import type { PortfolioSummary } from '../utils/finance';
import { formatCompactCurrency, formatCurrency } from '../utils/finance';
import { ORDER_COMMISSION_PCT } from '../utils/orders';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
} from '../utils/referrals';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  DAILY_CHECKIN_REWARDS_INR,
  NEW_USER_BOOST_EXTRA_PCT,
  NEW_USER_BOOST_MIN_ORDER_INR,
  ORDER_MILESTONES,
  evaluateDailyCheckIn,
  evaluateOrderMilestones,
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';

interface HomeScreenProps {
  user: UserProfile;
  walletBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  portfolioSummary: PortfolioSummary;
  recentTransactions: Transaction[];
  firstBuyClaimed: boolean;
  onClaimDailyCheckIn: () => void;
  onClaimOrderMilestone: (targetCount: number) => void;
  onOpenSellRewards: () => void;
  onNavigateTab: (tab: MainTab, planId?: string) => void;
  onOpenWalletAction: (kind: WalletActionKind) => void;
  onSelectTransaction: (txn: Transaction) => void;
  onOpenHistory?: () => void;
}

const HERO_SLIDES = [
  {
    id: 'hero-1',
    line1: 'Earn 2000+ Everyday',
    heroValue: '₹2,000+ / Day',
    line3: 'Up to 5.0% boosted reward on ₹4,600+ orders',
    target: 'order' as MainTab,
    imageSrc: heroEarnDailyImg,
    imageAlt: 'BroPay Earn 2000+ Everyday gift box with gold rupee and Tether USDT coins',
  },
  {
    id: 'hero-2',
    line1: 'Buy USDT',
    heroValue: '@ ₹3 Below Market',
    line3: 'Instant INR payment via verified UPI QR',
    target: 'order' as MainTab,
    imageSrc: heroUsdtDiscountImg,
    imageAlt: 'BroPay Buy USDT at ₹3 below market promotional banner with Tether and gold rupee coins',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  walletBalance,
  maskBalances,
  onToggleMask,
  portfolioSummary,
  recentTransactions,
  firstBuyClaimed,
  onClaimDailyCheckIn,
  onClaimOrderMilestone,
  onOpenSellRewards,
  onNavigateTab,
  onOpenWalletAction,
  onSelectTransaction,
  onOpenHistory,
}) => {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  // 1-second timer for 48h welcome boost countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayCounts = useMemo(
    () => computeTodayOrderCounts(recentTransactions),
    [recentTransactions]
  );

  const welcomeOffer = useMemo(
    () => getWelcomeOfferRemaining(user.welcomeOfferExpiresAt, nowMs),
    [user.welcomeOfferExpiresAt, nowMs]
  );

  const dailyCheckIn = useMemo(() => {
    const res = evaluateDailyCheckIn({
      lastCheckInDate: user.dailyCheckInDate,
      currentStreak: user.dailyCheckInStreak,
      now: new Date(nowMs),
    });
    const displayStreakDay =
      ((Math.max(1, res.nextStreak) - 1) % DAILY_CHECKIN_REWARDS_INR.length) + 1;
    return {
      ...res,
      canClaim: res.canClaimToday,
      claimedToday: !res.canClaimToday,
      displayStreakDay,
      todayRewardInr: res.rewardInr,
    };
  }, [user.dailyCheckInDate, user.dailyCheckInStreak, nowMs]);

  const orderMilestones = useMemo(() => {
    const evalResult = evaluateOrderMilestones({
      todayCompletedOrders: todayCounts.buySuccess,
      claimedDate: user.claimedOrderMilestonesDate,
      claimedCount: user.claimedOrderMilestonesCount,
      now: new Date(nowMs),
    });
    return ORDER_MILESTONES.map((tier) => {
      const claimed = evalResult.effectiveClaimedCount >= tier.count;
      const unlocked = todayCounts.buySuccess >= tier.count && !claimed;
      return {
        ...tier,
        targetCount: tier.count,
        claimed,
        unlocked,
      };
    });
  }, [
    todayCounts.buySuccess,
    user.claimedOrderMilestonesDate,
    user.claimedOrderMilestonesCount,
    nowMs,
  ]);

  const quickActions: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    highlight?: boolean;
  }[] = [
    {
      id: 'add-money',
      label: 'Add Money',
      icon: ArrowDownLeft,
      onClick: () => onNavigateTab('order'),
      highlight: true,
    },
    {
      id: 'order-now',
      label: 'Buy / Order',
      icon: ArrowLeftRight,
      onClick: () => onNavigateTab('order'),
    },
    {
      id: 'withdraw',
      label: 'Withdraw',
      icon: ArrowUpRight,
      onClick: () => onOpenWalletAction('withdraw'),
    },
    {
      id: 'transfer',
      label: 'Transfer',
      icon: Send,
      onClick: () => onOpenWalletAction('transfer'),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Greeting row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0 text-xs text-neutral-500 leading-tight">
            <span className="truncate min-w-0 font-mono">{user.upiId}</span>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
            <span className="shrink-0 whitespace-nowrap font-semibold text-emerald-600">Verified</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight leading-tight truncate mt-0.5">
            {user.name}
          </h1>
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0">
          Unlimited Payouts
        </div>
      </div>

      {/* SECTION 0: 48-Hour Limited Welcome Offer (+1.3% Extra on >= ₹4,600 Orders) */}
      {welcomeOffer.active && (
        <section
          aria-label="48 Hour Welcome Commission Boost"
          data-testid="welcome-boost-banner"
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#141416] via-[#1C1A10] to-[#0A0A0A] text-white border border-amber-400/50 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FFD600] uppercase tracking-wide">
              <Flame className="w-4 h-4 shrink-0" />
              <span>Limited Time · +{NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% Extra Commission</span>
            </div>
            <div
              data-testid="welcome-boost-timer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/40 font-mono text-xs font-extrabold text-[#FFD600] tabular-nums"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatCountdownHms(welcomeOffer.remainingMs)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                Earn <span className="text-[#FFD600]">{BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% Total Reward</span> on orders ₹{NEW_USER_BOOST_MIN_ORDER_INR.toLocaleString('en-IN')}+
              </h2>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Standard {ORDER_COMMISSION_PCT}% + {NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% welcome boost auto-credits to your wallet on approval before the timer expires.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('order')}
              data-testid="welcome-boost-cta"
              className="min-h-[42px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
            >
              <span>Grab ₹4,600+ Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* SECTION 1: Hero Carousel */}
      <section
        aria-label="BroPay Hero Rewards"
        data-testid="home-hero-carousel"
        data-active-slide={heroSlideIdx}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative overflow-hidden rounded-2xl bg-[#18181A] border border-neutral-200 shadow-xs h-[126px] sm:h-[154px]"
      >
        <div
          className={`flex h-full w-full transform-gpu will-change-transform transition-transform duration-500 ease-out ${
            heroSlideIdx === 0 ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => onNavigateTab(slide.target)}
              data-testid={`hero-slide-${idx}`}
              aria-label={`${slide.line1} ${slide.heroValue} ${slide.line3}`}
              className="relative w-full h-full shrink-0 text-left block overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD600]"
            >
              {!heroImgFailed[slide.id] ? (
                <div
                  className="absolute inset-0 pointer-events-none select-none"
                  aria-hidden="true"
                >
                  <img
                    src={slide.imageSrc}
                    alt={slide.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setHeroImgFailed((prev) => ({ ...prev, [slide.id]: true }))
                    }
                    className="w-full h-full object-cover object-right opacity-85 sm:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#141416] via-[#141416]/85 sm:via-[#141416]/50 to-transparent" />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none bg-gradient-to-br from-[#1B1912] via-[#18181A] to-[#0A0A0A]"
                />
              )}

              <div className="relative z-10 h-full px-4 sm:px-6 pb-3 flex flex-col justify-center items-start max-w-lg">
                <p className="text-xs sm:text-base font-bold text-white leading-tight tracking-tight">
                  {slide.line1}
                </p>
                <p className="text-xl sm:text-[26px] font-extrabold text-[#FFD600] leading-none tracking-tight tabular-nums mt-1">
                  {slide.heroValue}
                </p>
                <p className="text-xs font-medium text-neutral-200 leading-tight mt-1.5 truncate max-w-full">
                  {slide.line3}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5"
          role="group"
          aria-label="Hero banner slides"
        >
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show banner ${idx + 1}`}
              aria-pressed={heroSlideIdx === idx}
              data-testid={`hero-dot-${idx}`}
              onClick={() => setHeroSlideIdx(idx)}
              className="p-1 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  heroSlideIdx === idx
                    ? 'w-4 bg-[#FFD600]'
                    : 'w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: Asset Balance & Portfolio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <section
          aria-label="Asset Balance"
          className="lg:col-span-7 min-w-0 p-4 sm:p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs leading-none text-neutral-500 min-w-0">
                <span className="font-medium shrink-0">Asset Balance</span>
                <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                <span className="font-mono truncate">1 BROPAY = 1 INR</span>
              </div>
              <div className="flex items-center gap-2.5 mt-2 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center shrink-0">
                  ₹
                </span>
                <p
                  data-testid="home-wallet-balance"
                  className="text-2xl sm:text-[28px] font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none truncate min-w-0"
                >
                  {formatCurrency(walletBalance, maskBalances)}
                </p>
              </div>
              <p className="text-xs text-neutral-500 leading-tight mt-1.5 truncate">
                IMPS &amp; UPI enabled · Zero top-up fee
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={maskBalances ? 'Show wallet balance' : 'Hide wallet balance'}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-600 hover:text-amber-700 transition-colors shrink-0"
            >
              {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`min-h-[50px] px-1.5 py-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors min-w-0 ${
                    action.highlight
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-950'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      action.highlight ? 'text-[#0A0A0A]' : 'text-amber-600'
                    }`}
                  />
                  <span className="text-xs font-semibold leading-none tracking-tight text-center truncate max-w-full">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Investment Portfolio Summary */}
        <section
          aria-label="Investment Portfolio"
          className="lg:col-span-5 min-w-0 p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-neutral-500 leading-none truncate">
                Investment Portfolio
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('order')}
                className="text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1 leading-none py-0.5 shrink-0 whitespace-nowrap"
              >
                <span>Order Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 mt-2 min-w-0">
              <p className="text-2xl font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none truncate min-w-0">
                {formatCurrency(portfolioSummary.currentValue, maskBalances)}
              </p>
              <p className="text-xs font-mono font-semibold text-emerald-600 tabular-nums leading-none whitespace-nowrap shrink-0">
                +{formatCompactCurrency(portfolioSummary.totalPnL, maskBalances)} ({portfolioSummary.returnPct.toFixed(2)}%)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 mt-3 border-t border-neutral-100">
            <div className="min-w-0">
              <p className="text-xs text-neutral-500 leading-none truncate">Total Invested</p>
              <p className="text-sm font-bold font-mono text-neutral-950 tabular-nums leading-tight mt-1 truncate">
                {formatCompactCurrency(portfolioSummary.totalInvested, maskBalances)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-neutral-500 leading-none truncate">Today&rsquo;s Gain</p>
              <p className="text-sm font-bold font-mono text-emerald-600 tabular-nums leading-tight mt-1 truncate">
                +{formatCompactCurrency(portfolioSummary.dayChange, maskBalances)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 3: Daily Check-In (₹2–₹10) & Daily Order Milestones (+₹25 / +₹60 / +₹150) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Daily Check-In Card */}
        <section
          aria-label="Daily Check-In Rewards"
          data-testid="daily-checkin-card"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Daily Cash Check-In · Day {dailyCheckIn.displayStreakDay} of 7</span>
              </div>
              <h2 className="text-base font-extrabold text-neutral-950 mt-0.5">
                {dailyCheckIn.claimedToday
                  ? `₹${dailyCheckIn.todayRewardInr} Claimed Today`
                  : `Claim +₹${dailyCheckIn.todayRewardInr} Instant Cash`}
              </h2>
            </div>

            <button
              type="button"
              disabled={!dailyCheckIn.canClaim}
              onClick={onClaimDailyCheckIn}
              data-testid="claim-daily-checkin-btn"
              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                dailyCheckIn.canClaim
                  ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              }`}
            >
              {dailyCheckIn.canClaim ? (
                <>
                  <Gift className="w-4 h-4" />
                  <span>Claim ₹{dailyCheckIn.todayRewardInr}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Claimed</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAILY_CHECKIN_REWARDS_INR.map((amt, idx) => {
              const dayNum = idx + 1;
              const isCompleted = dailyCheckIn.claimedToday
                ? dayNum <= dailyCheckIn.displayStreakDay
                : dayNum < dailyCheckIn.displayStreakDay;
              const isToday = dayNum === dailyCheckIn.displayStreakDay;
              return (
                <div
                  key={dayNum}
                  className={`py-2 px-1 rounded-xl border text-center ${
                    isCompleted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : isToday
                      ? 'bg-amber-50 border-amber-400 text-amber-800'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-500'
                  }`}
                >
                  <p className="text-[11px] font-semibold">D{dayNum}</p>
                  <p className="text-xs font-extrabold font-mono mt-0.5">₹{amt}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily Order Streak Milestones */}
        <section
          aria-label="Daily Order Milestones"
          data-testid="order-milestones-card"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-700">
                Daily Order Streak · {todayCounts.buySuccess} Completed Today
              </p>
              <h2 className="text-base font-extrabold text-neutral-950 mt-0.5">
                Complete Orders, Unlock Cash Bonuses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('order')}
              className="text-xs font-bold text-amber-700 hover:underline shrink-0"
            >
              Buy Orders →
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {orderMilestones.map((tier) => (
              <div
                key={tier.targetCount}
                className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${
                  tier.claimed
                    ? 'bg-emerald-50 border-emerald-200'
                    : tier.unlocked
                    ? 'bg-amber-50 border-amber-400'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-neutral-950">{tier.label}</p>
                  <p className="text-sm font-extrabold font-mono text-amber-700 mt-0.5">
                    +₹{tier.bonusInr}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!tier.unlocked || tier.claimed}
                  onClick={() => onClaimOrderMilestone(tier.targetCount)}
                  data-testid={`claim-milestone-${tier.targetCount}`}
                  className={`min-h-[32px] w-full rounded-lg text-xs font-bold transition-colors ${
                    tier.claimed
                      ? 'bg-emerald-100 text-emerald-700'
                      : tier.unlocked
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-neutral-200/70 text-neutral-500'
                  }`}
                >
                  {tier.claimed
                    ? 'Claimed'
                    : tier.unlocked
                    ? 'Claim'
                    : `${Math.min(todayCounts.buySuccess, tier.targetCount)}/${tier.targetCount}`}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* SECTION 4: Sell Rewards Bar */}
      <section
        aria-label="Sell Rewards shortcut"
        data-testid="home-sell-rewards-bar"
        className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-white border border-amber-300 shadow-xs flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-neutral-950 leading-tight truncate">Sell Rewards</p>
            <p className="text-xs text-neutral-600 leading-tight mt-0.5 truncate">
              Up to 0.4% tier bonus on GPay &amp; Paytm Business volume
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSellRewards}
          data-testid="sell-rewards-go-btn"
          className="min-h-[36px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0 transition-colors"
        >
          Go
        </button>
      </section>

      {/* SECTION 5: Today's Buy & Today's Sell Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <section aria-label="Today's Buy Status" className="space-y-1.5">
          <h2 className="text-xs font-bold text-neutral-700 tracking-tight">Today&rsquo;s Buy</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3.5 py-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xl font-extrabold font-mono text-neutral-950 tabular-nums leading-none"
                  data-testid="today-buy-intxn"
                >
                  {todayCounts.buyInTxn}
                </p>
                <p className="text-xs text-neutral-600 leading-tight mt-1 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-3.5 py-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xl font-extrabold font-mono text-neutral-950 tabular-nums leading-none"
                  data-testid="today-buy-success"
                >
                  {todayCounts.buySuccess}
                </p>
                <p className="text-xs text-neutral-600 leading-tight mt-1 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>

        <section aria-label="Today's Sell Status" className="space-y-1.5">
          <h2 className="text-xs font-bold text-neutral-700 tracking-tight">Today&rsquo;s Sell</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3.5 py-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xl font-extrabold font-mono text-neutral-950 tabular-nums leading-none">
                  {todayCounts.sellInTxn}
                </p>
                <p className="text-xs text-neutral-600 leading-tight mt-1 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-3.5 py-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xl font-extrabold font-mono text-neutral-950 tabular-nums leading-none">
                  {todayCounts.sellSuccess}
                </p>
                <p className="text-xs text-neutral-600 leading-tight mt-1 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 6: Trading Rewards, Team Rewards, & Newbie First Buy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section
          aria-label="Trading Rewards"
          className="min-w-0 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-950 leading-none truncate">Trading Rewards</h2>
            <span className="text-xs font-mono font-bold text-amber-700 tabular-nums leading-none shrink-0 whitespace-nowrap">
              {ORDER_COMMISSION_PCT}% profit
            </span>
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Instant <span className="font-bold text-amber-700">{ORDER_COMMISSION_PCT}%</span> base reward (or <span className="font-bold text-emerald-700">5.0%</span> boosted) per settled order.
          </p>
          <div className="pt-2 border-t border-neutral-100 flex items-center gap-2 min-w-0">
            <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-xs text-neutral-600 leading-tight truncate">
              ₹5k × 20 orders/day →{' '}
              <span className="font-mono font-bold text-amber-700 tabular-nums">₹3,700+/day</span>
            </p>
          </div>
        </section>

        <section
          aria-label="Team Rewards"
          className="min-w-0 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-950 leading-none">Team Rewards</h2>
            <span className="text-xs font-mono font-bold text-emerald-600 tabular-nums leading-none">
              ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
            </span>
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Earn <span className="font-bold text-amber-700">₹{REFERRAL_FIRST_ORDER_FLAT_INR}</span> on friend&apos;s 1st order + <span className="font-bold text-amber-700">{(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> on every buy order.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('team')}
            className="w-full pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-left hover:text-amber-700 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-xs text-neutral-600 leading-tight truncate">
                Invite via personal link → <span className="font-bold text-emerald-600">Team Tab</span>
              </p>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          </button>
        </section>

        <section
          aria-label="Platform Rewards"
          className="min-w-0 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2.5 overflow-hidden"
        >
          <h2 className="text-sm font-bold text-neutral-950 leading-none">Newbie Bonus</h2>
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <FirstBuyRewardIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-950 leading-tight truncate">
                  First Buy Reward
                </p>
                <p className="text-xs text-neutral-500 leading-tight mt-0.5 truncate">
                  Credited automatically on 1st order
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-extrabold tabular-nums shrink-0 ${
                firstBuyClaimed ? 'text-emerald-600' : 'text-amber-700'
              }`}
            >
              {firstBuyClaimed ? 'Claimed' : `+₹${NEWBIE_FIRST_ORDER_BONUS_INR}`}
            </span>
          </div>
        </section>
      </div>

      {/* Recent Transactions */}
      <section aria-label="Recent Transactions">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-neutral-950">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => (onOpenHistory ? onOpenHistory() : onNavigateTab('wallet'))}
            className="text-xs font-bold text-amber-700 hover:underline py-1"
          >
            View All
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-semibold text-neutral-950">No transactions yet</p>
              <p className="text-xs text-neutral-500 mt-1">
                Add funds or place a buy order to see activity here.
              </p>
            </div>
          ) : (
            recentTransactions.slice(0, 4).map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                masked={maskBalances}
                onSelect={onSelectTransaction}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
};
