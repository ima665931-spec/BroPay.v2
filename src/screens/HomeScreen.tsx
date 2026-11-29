import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Coins,
  Eye,
  EyeOff,
  Gift,
  Hourglass,
  Send,
  TrendingUp,
  Users,
} from 'lucide-react';
import heroEarnDailyImg from '../assets/images/hero_earn_daily_banner_1795954187280.jpg';
import heroUsdtDiscountImg from '../assets/images/hero_usdt_discount_banner_1795954188182.jpg';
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
import { PLATFORM_FEE_PCT } from '../utils/orders';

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
}

const HERO_SLIDES = [
  {
    id: 'hero-1',
    line1: 'Earn 2000+ Everyday',
    heroValue: '₹2,000+ / Day',
    line3: '3.7% trading profit · zero active effort',
    target: 'order' as MainTab,
    imageSrc: heroEarnDailyImg,
    imageAlt: 'BroPay Earn 2000+ Everyday dark gift box with gold rupee and Tether USDT coins',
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
      onClick: () => onOpenWalletAction('deposit'),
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
    <div className="space-y-6">
      {/* Greeting row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-neutral-400">
            Welcome back · {user.upiId}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
            {user.name}
          </h1>
        </div>
        <p className="text-xs text-neutral-400">
          Verified Member · Daily Limit ₹2,00,000
        </p>
      </div>

      {/* SECTION 1: Fixed-Height Compact Visual Hero Carousel (2s Auto-Scroll, Zero Movement) */}
      <section
        aria-label="BroPay Hero Rewards"
        data-testid="home-hero-carousel"
        data-active-slide={heroSlideIdx}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative overflow-hidden rounded-2xl bg-[#18181A] border border-neutral-800 h-[168px] sm:h-[200px]"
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

              <div className="relative z-10 h-full px-5 sm:px-8 pb-4 flex flex-col justify-center items-start">
                <p className="text-lg sm:text-2xl font-bold text-white leading-tight tracking-tight whitespace-nowrap">
                  {slide.line1}
                </p>
                <p className="text-[26px] sm:text-[40px] font-extrabold text-[#FFD600] leading-none tracking-tight tabular-nums whitespace-nowrap mt-1">
                  {slide.heroValue}
                </p>
                <p className="text-[11px] sm:text-sm font-medium text-neutral-200 leading-snug whitespace-nowrap mt-2">
                  {slide.line3}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div
          className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5"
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
                className={`block w-2 h-2 rounded-full transition-colors duration-200 ${
                  heroSlideIdx === idx
                    ? 'bg-white'
                    : 'bg-white/35 hover:bg-white/60'
                }`}
              />
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: Asset Balance + 1 BROPAY = 1 INR + Portfolio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section
          aria-label="Asset Balance"
          className="lg:col-span-7 p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-neutral-400">
                  Asset Balance
                </p>
                <span className="text-neutral-600">·</span>
                <p className="text-xs font-mono text-neutral-400">
                  1 BROPAY = 1 INR
                </p>
              </div>
              <div className="flex items-center gap-2.5 mt-1.5">
                <span className="w-8 h-8 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-base flex items-center justify-center shrink-0">
                  ₹
                </span>
                <p
                  data-testid="home-wallet-balance"
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-white tabular-nums truncate"
                >
                  {formatCurrency(walletBalance, maskBalances)}
                </p>
              </div>
              <p className="text-xs text-neutral-400 mt-1.5">
                Instant IMPS &amp; UPI enabled · Zero top-up fee
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={maskBalances ? 'Show wallet balance' : 'Hide wallet balance'}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/50 flex items-center justify-center text-neutral-300 hover:text-[#FFD600] transition-colors shrink-0"
            >
              {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5 mt-6">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`min-h-[70px] p-2.5 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors ${
                    action.highlight
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-[#0A0A0A] hover:bg-[#1D1D1D] border border-neutral-800 text-white'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${
                      action.highlight ? 'text-[#0A0A0A]' : 'text-[#FFD600]'
                    }`}
                  />
                  <span className="text-xs font-semibold whitespace-nowrap">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Investment Portfolio Card */}
        <section
          aria-label="Investment Summary"
          className="lg:col-span-5 p-6 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-neutral-400">
                Investment Portfolio
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="text-xs font-semibold text-[#FFD600] hover:underline inline-flex items-center gap-1 min-h-[32px]"
              >
                <span>View Portfolio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-3xl font-extrabold font-mono text-white tabular-nums mt-1.5">
              {formatCurrency(portfolioSummary.currentValue, maskBalances)}
            </p>
            <p className="text-xs font-mono text-[#FFD600] tabular-nums mt-1">
              +{formatCompactCurrency(portfolioSummary.totalPnL, maskBalances)} (
              {portfolioSummary.returnPct.toFixed(2)}% overall)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 mt-6 border-t border-neutral-800">
            <div>
              <p className="text-xs text-neutral-400">Total Invested</p>
              <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                {formatCompactCurrency(portfolioSummary.totalInvested, maskBalances)}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-400">Today&rsquo;s Gain</p>
              <p className="text-sm font-bold font-mono text-[#FFD600] tabular-nums mt-0.5">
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
        className="p-4 rounded-2xl bg-gradient-to-r from-[#231E06] via-[#141414] to-[#141414] border border-[#FFD600]/45 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">Sell Rewards</p>
            <p className="text-xs text-neutral-400 truncate">
              Earn up to 0.4% extra tier bonus on GPay &amp; Paytm Business volume
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSellRewards}
          data-testid="sell-rewards-go-btn"
          className="min-h-[38px] px-5 rounded-full bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0"
        >
          Go
        </button>
      </section>

      {/* SECTION 4: Today's Buy & Today's Sell Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section aria-label="Today's Buy Status" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Today&rsquo;s Buy</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#231D08] to-[#141414] border border-[#FFD600]/25 flex items-center justify-between gap-2">
              <div>
                <p
                  className="text-2xl font-extrabold font-mono text-white tabular-nums"
                  data-testid="today-buy-intxn"
                >
                  {todayCounts.buyInTxn}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">In Transaction</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Hourglass className="w-5 h-5 text-amber-400" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F1B2D] to-[#141414] border border-sky-500/25 flex items-center justify-between gap-2">
              <div>
                <p
                  className="text-2xl font-extrabold font-mono text-white tabular-nums"
                  data-testid="today-buy-success"
                >
                  {todayCounts.buySuccess}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">Success</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-sky-400" />
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Today's Sell Status" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Today&rsquo;s Sell</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#231D08] to-[#141414] border border-[#FFD600]/25 flex items-center justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold font-mono text-white tabular-nums">
                  {todayCounts.sellInTxn}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">In Transaction</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Hourglass className="w-5 h-5 text-amber-400" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F1B2D] to-[#141414] border border-sky-500/25 flex items-center justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold font-mono text-white tabular-nums">
                  {todayCounts.sellSuccess}
                </p>
                <p className="text-xs text-neutral-400 mt-0.5">Success</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-sky-400" />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 5: Trading Rewards, Team Rewards, & Platform Rewards (Screenshot 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trading Rewards */}
        <section
          aria-label="Trading Rewards"
          className="p-5 rounded-2xl bg-[#141414] border border-[#FFD600]/30 space-y-3"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Trading Rewards</h2>
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
          </div>
          <p className="text-xs text-center text-neutral-300">
            You will receive <span className="font-bold text-[#FFD600]">{PLATFORM_FEE_PCT}%</span> of your transaction amount as your profit
          </p>
          <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/35 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-[#FFD600]" />
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              <span className="font-bold text-white">For example:</span> If you trade ₹5,000 each time and do it 20 times a day, you complete ₹1,00,000 and earn{' '}
              <span className="font-mono font-bold text-[#FFD600]">₹3,700/day</span>.
            </p>
          </div>
        </section>

        {/* Team Rewards */}
        <section
          aria-label="Team Rewards"
          className="p-5 rounded-2xl bg-[#141414] border border-[#FFD600]/30 space-y-3"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Team Rewards</h2>
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
          </div>
          <p className="text-xs text-center text-neutral-300">
            You will get <span className="font-bold text-[#FFD600]">0.3%</span> of your team&rsquo;s each buy transaction
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="w-full p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/45 flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">
              <span className="font-bold text-white">For example:</span> Invite 50 people trading ₹1,00,000/day each and earn{' '}
              <span className="font-mono font-bold text-emerald-400">₹15,000/day</span>.
            </p>
          </button>
        </section>

        {/* Platform Rewards */}
        <section
          aria-label="Platform Rewards"
          className="p-5 rounded-2xl bg-[#141414] border border-[#FFD600]/30 space-y-3"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Platform Rewards</h2>
            <span className="w-1.5 h-3.5 rounded-full bg-[#FFD600]" />
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">First Buy Reward</p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Get ₹50 reward on your first buy order
                  </p>
                </div>
              </div>
              <span className={`text-[11px] font-bold shrink-0 ${firstBuyClaimed ? 'text-emerald-400' : 'text-[#FFD600]'}`}>
                {firstBuyClaimed ? 'Claimed' : '+₹50'}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenServiceModal}
              className="w-full p-3 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/45 flex items-center justify-between gap-2.5 text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">Bind Bot Reward</p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Get ₹50 reward for BroPay Bot binding
                  </p>
                </div>
              </div>
              <span className={`text-[11px] font-bold shrink-0 ${botBound ? 'text-emerald-400' : 'text-[#FFD600]'}`}>
                {botBound ? 'Bound' : 'Bind +₹50'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Recent Transactions */}
      <section aria-label="Recent Transactions">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-white">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('wallet')}
            className="text-xs font-semibold text-[#FFD600] hover:underline min-h-[36px]"
          >
            View All
          </button>
        </div>

        <div className="rounded-2xl bg-[#141414] border border-neutral-800 overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-white">No transactions yet</p>
              <p className="text-xs text-neutral-400 mt-1">
                Add funds or buy an order to see activity here.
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
