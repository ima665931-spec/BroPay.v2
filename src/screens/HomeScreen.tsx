import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Gift,
  Send,
  TrendingUp,
  Users,
} from 'lucide-react';
import heroEarnDailyImg from '../assets/images/hero_earn_daily_banner_1795954187280.jpg';
import heroUsdtDiscountImg from '../assets/images/hero_usdt_discount_banner_1795954188182.jpg';
import {
  BindBotRewardIcon,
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
import { DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT } from '../utils/withdrawal';

interface HomeScreenProps {
  user: UserProfile;
  walletBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  portfolioSummary: PortfolioSummary;
  recentTransactions: Transaction[];
  firstBuyClaimed: boolean;
  botBound: boolean;
  onOpenSellRewards: () => void;
  onOpenServiceModal: () => void;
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
    line3: '3.7% trading profit · zero active effort',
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
  botBound,
  onOpenSellRewards,
  onOpenServiceModal,
  onNavigateTab,
  onOpenWalletAction,
  onSelectTransaction,
  onOpenHistory,
}) => {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const todayCounts = useMemo(
    () => computeTodayOrderCounts(recentTransactions),
    [recentTransactions]
  );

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
    <div className="space-y-2.5 sm:space-y-3">
      {/* Greeting row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-neutral-500 leading-tight">
            <span className="truncate min-w-0 font-mono">{user.upiId}</span>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
            <span className="shrink-0 whitespace-nowrap font-semibold text-emerald-600">Verified</span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-neutral-950 tracking-tight leading-tight truncate">
            {user.name}
          </h1>
        </div>
        <p className="text-[11px] font-mono text-neutral-500 tabular-nums whitespace-nowrap shrink-0">
          Limit ₹
          {(
            user.dailyWithdrawalAmountLimit ??
            DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT
          ).toLocaleString('en-IN')}
          /day
        </p>
      </div>

      {/* SECTION 1: Fixed-Height Compact Visual Hero Carousel */}
      <section
        aria-label="BroPay Hero Rewards"
        data-testid="home-hero-carousel"
        data-active-slide={heroSlideIdx}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-[#18181A] border border-neutral-200 shadow-xs h-[108px] sm:h-[144px]"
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

              <div className="relative z-10 h-full px-3.5 sm:px-6 pb-3 flex flex-col justify-center items-start max-w-lg">
                <p className="text-xs sm:text-base font-bold text-white leading-tight tracking-tight">
                  {slide.line1}
                </p>
                <p className="text-xl sm:text-[26px] font-extrabold text-[#FFD600] leading-none tracking-tight tabular-nums mt-0.5">
                  {slide.heroValue}
                </p>
                <p className="text-[11px] font-medium text-neutral-200 leading-tight mt-1 truncate max-w-full">
                  {slide.line3}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div
          className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5"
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

      {/* SECTION 2: Asset Balance + 1 BROPAY = 1 INR + Portfolio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        <section
          aria-label="Asset Balance"
          className="lg:col-span-7 min-w-0 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-amber-300/80 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] leading-none text-neutral-500 min-w-0">
                <span className="font-medium shrink-0">Asset Balance</span>
                <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                <span className="font-mono truncate">1 BROPAY = 1 INR</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-xs flex items-center justify-center shrink-0">
                  ₹
                </span>
                <p
                  data-testid="home-wallet-balance"
                  className="text-xl sm:text-2xl font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none truncate min-w-0"
                >
                  {formatCurrency(walletBalance, maskBalances)}
                </p>
              </div>
              <p className="text-[11px] text-neutral-500 leading-tight mt-1 truncate">
                IMPS &amp; UPI enabled · Zero top-up fee
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={maskBalances ? 'Show wallet balance' : 'Hide wallet balance'}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-600 hover:text-amber-700 transition-colors shrink-0"
            >
              {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mt-2.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`min-h-[44px] px-1 py-1.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors min-w-0 ${
                    action.highlight
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-950'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      action.highlight ? 'text-[#0A0A0A]' : 'text-amber-600'
                    }`}
                  />
                  <span className="text-[10px] sm:text-[11px] font-semibold leading-none tracking-tight text-center truncate max-w-full">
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
          className="lg:col-span-5 min-w-0 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-neutral-500 leading-none truncate">
                Investment Portfolio
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('order')}
                className="text-[11px] font-semibold text-amber-700 hover:underline inline-flex items-center gap-1 leading-none py-0.5 shrink-0 whitespace-nowrap"
              >
                <span>Order Now</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 mt-1.5 min-w-0">
              <p className="text-xl sm:text-2xl font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none truncate min-w-0">
                {formatCurrency(portfolioSummary.currentValue, maskBalances)}
              </p>
              <p className="text-[11px] font-mono font-semibold text-emerald-600 tabular-nums leading-none whitespace-nowrap shrink-0">
                +{formatCompactCurrency(portfolioSummary.totalPnL, maskBalances)} ({portfolioSummary.returnPct.toFixed(2)}%)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 mt-2 border-t border-neutral-100">
            <div className="min-w-0">
              <p className="text-[10px] text-neutral-500 leading-none truncate">Total Invested</p>
              <p className="text-xs sm:text-[13px] font-bold font-mono text-neutral-950 tabular-nums leading-tight mt-0.5 truncate">
                {formatCompactCurrency(portfolioSummary.totalInvested, maskBalances)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-neutral-500 leading-none truncate">Today&rsquo;s Gain</p>
              <p className="text-xs sm:text-[13px] font-bold font-mono text-emerald-600 tabular-nums leading-tight mt-0.5 truncate">
                +{formatCompactCurrency(portfolioSummary.dayChange, maskBalances)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 3: Sell Rewards Bar (Go -> Opens Sell Rewards Modal) */}
      <section
        aria-label="Sell Rewards shortcut"
        data-testid="home-sell-rewards-bar"
        className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-50 via-white to-white border border-amber-300 shadow-xs flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-950 leading-tight truncate">Sell Rewards</p>
            <p className="text-[11px] text-neutral-600 leading-tight truncate">
              Up to 0.4% tier bonus on GPay &amp; Paytm Business volume
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSellRewards}
          data-testid="sell-rewards-go-btn"
          className="min-h-[32px] px-3.5 rounded-full bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0 transition-colors"
        >
          Go
        </button>
      </section>

      {/* SECTION 4: Today's Buy & Today's Sell Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        <section aria-label="Today's Buy Status" className="space-y-1">
          <h2 className="text-xs font-bold text-neutral-700 tracking-tight">Today&rsquo;s Buy</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="px-2.5 py-2 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-lg font-extrabold font-mono text-neutral-950 tabular-nums leading-none"
                  data-testid="today-buy-intxn"
                >
                  {todayCounts.buyInTxn}
                </p>
                <p className="text-[10px] text-neutral-600 leading-tight mt-0.5 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-2.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-lg font-extrabold font-mono text-neutral-950 tabular-nums leading-none"
                  data-testid="today-buy-success"
                >
                  {todayCounts.buySuccess}
                </p>
                <p className="text-[10px] text-neutral-600 leading-tight mt-0.5 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>

        <section aria-label="Today's Sell Status" className="space-y-1">
          <h2 className="text-xs font-bold text-neutral-700 tracking-tight">Today&rsquo;s Sell</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="px-2.5 py-2 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-extrabold font-mono text-neutral-950 tabular-nums leading-none">
                  {todayCounts.sellInTxn}
                </p>
                <p className="text-[10px] text-neutral-600 leading-tight mt-0.5 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-2.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-lg font-extrabold font-mono text-neutral-950 tabular-nums leading-none">
                  {todayCounts.sellSuccess}
                </p>
                <p className="text-[10px] text-neutral-600 leading-tight mt-0.5 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 5: Trading Rewards, Team Rewards, & Platform Rewards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Trading Rewards */}
        <section
          aria-label="Trading Rewards"
          className="min-w-0 p-3 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-1.5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-bold text-neutral-950 leading-none truncate">Trading Rewards</h2>
            <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums leading-none shrink-0 whitespace-nowrap">
              {ORDER_COMMISSION_PCT}% profit
            </span>
          </div>
          <p className="text-[11px] text-neutral-600 leading-snug">
            Instant <span className="font-bold text-amber-700">{ORDER_COMMISSION_PCT}%</span> trading reward per settled order.
          </p>
          <div className="pt-1.5 border-t border-neutral-100 flex items-center gap-2 min-w-0">
            <TrendingUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <p className="text-[11px] text-neutral-600 leading-tight truncate">
              ₹5k × 20 orders/day →{' '}
              <span className="font-mono font-bold text-amber-700 tabular-nums">₹3,700/day</span>
            </p>
          </div>
        </section>

        {/* Team Rewards */}
        <section
          aria-label="Team Rewards"
          className="min-w-0 p-3 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-1.5 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-bold text-neutral-950 leading-none">Team Rewards</h2>
            <span className="text-[11px] font-mono font-bold text-emerald-600 tabular-nums leading-none">
              ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
            </span>
          </div>
          <p className="text-[11px] text-neutral-600 leading-snug">
            Earn <span className="font-bold text-amber-700">₹{REFERRAL_FIRST_ORDER_FLAT_INR}</span> on friend&apos;s 1st order + <span className="font-bold text-amber-700">{(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> on all buy orders.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('team')}
            className="w-full pt-1.5 border-t border-neutral-100 flex items-center justify-between gap-2 text-left hover:text-amber-700 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <p className="text-[11px] text-neutral-600 leading-tight truncate">
                50 invites × ₹1L orders →{' '}
                <span className="font-mono font-bold text-emerald-600 tabular-nums">₹35,850</span>
              </p>
            </div>
            <ArrowRight className="w-3 h-3 text-neutral-400 shrink-0" />
          </button>
        </section>

        {/* Platform Rewards */}
        <section
          aria-label="Platform Rewards"
          className="min-w-0 p-3 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden"
        >
          <h2 className="text-xs sm:text-sm font-bold text-neutral-950 leading-none mb-2">Platform Rewards</h2>

          <div className="divide-y divide-neutral-100">
            <div className="pb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FirstBuyRewardIcon className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-950 leading-tight truncate">Newbie First Buy</p>
                  <p className="text-[10px] text-neutral-500 leading-tight truncate">
                    Bonus on your first buy order
                  </p>
                </div>
              </div>
              <span className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${firstBuyClaimed ? 'text-emerald-600' : 'text-amber-700'}`}>
                {firstBuyClaimed ? 'Claimed' : `+₹${NEWBIE_FIRST_ORDER_BONUS_INR}`}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenServiceModal}
              className="w-full pt-1.5 flex items-center justify-between gap-2 text-left hover:opacity-85 transition-opacity"
            >
              <div className="flex items-center gap-2 min-w-0">
                <BindBotRewardIcon className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-950 leading-tight truncate">Bind Bot Reward</p>
                  <p className="text-[10px] text-neutral-500 leading-tight truncate">
                    Reward for BroPay Bot binding
                  </p>
                </div>
              </div>
              <span className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${botBound ? 'text-emerald-600' : 'text-amber-700'}`}>
                {botBound ? 'Bound' : 'Bind +₹50'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Recent Transactions */}
      <section aria-label="Recent Transactions">
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs sm:text-sm font-bold text-neutral-950">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => (onOpenHistory ? onOpenHistory() : onNavigateTab('wallet'))}
            className="text-xs font-semibold text-amber-700 hover:underline py-1"
          >
            View All
          </button>
        </div>

        <div className="rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-5 text-center">
              <p className="text-xs sm:text-sm font-semibold text-neutral-950">No transactions yet</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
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
