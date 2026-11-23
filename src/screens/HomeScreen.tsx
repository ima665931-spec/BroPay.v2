import React from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Send,
} from 'lucide-react';
import { TransactionRow } from '../components/TransactionRow';
import type { PortfolioSummary } from '../utils/finance';
import { formatCompactCurrency, formatCurrency } from '../utils/finance';
import type {
  MainTab,
  PromoBanner,
  Transaction,
  UserProfile,
} from '../types/bropay';
import type { WalletActionKind } from '../components/WalletModals';

interface HomeScreenProps {
  user: UserProfile;
  walletBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  portfolioSummary: PortfolioSummary;
  banners: PromoBanner[];
  recentTransactions: Transaction[];
  onNavigateTab: (tab: MainTab, planId?: string) => void;
  onOpenWalletAction: (kind: WalletActionKind) => void;
  onSelectTransaction: (txn: Transaction) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  walletBalance,
  maskBalances,
  onToggleMask,
  portfolioSummary,
  banners,
  recentTransactions,
  onNavigateTab,
  onOpenWalletAction,
  onSelectTransaction,
}) => {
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
      label: 'Order',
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
            Good morning · {user.upiId}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
            {user.name}
          </h1>
        </div>
        <p className="text-xs text-neutral-400">
          KYC {user.kycStatus} · Daily Limit ₹2,00,000
        </p>
      </div>

      {/* Hero Split: Wallet Balance Card + Investment Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section
          aria-label="Wallet Balance"
          className="lg:col-span-7 p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-neutral-400">
                BroPay Wallet Balance
              </p>
              <p
                data-testid="home-wallet-balance"
                className="text-3xl sm:text-4xl font-extrabold font-mono text-white tabular-nums mt-1.5"
              >
                {formatCurrency(walletBalance, maskBalances)}
              </p>
              <p className="text-xs text-neutral-400 mt-1.5">
                Instant IMPS &amp; UPI enabled · Zero top-up fee
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={maskBalances ? 'Show wallet balance' : 'Hide wallet balance'}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/50 flex items-center justify-center text-neutral-300 hover:text-[#FFD600] transition-colors"
            >
              {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-4 gap-2.5 mt-6">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`min-h-[72px] p-2.5 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors ${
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

        {/* Investment Summary Card */}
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

      {/* Promotional Banners (Horizontal Scroll on mobile, 3-up on desktop) */}
      <section aria-label="Featured Offers">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-white">Curated For You</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('order')}
            className="text-xs font-semibold text-[#FFD600] hover:underline min-h-[36px]"
          >
            Live Orders
          </button>
        </div>

        <div className="flex lg:grid lg:grid-cols-3 gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x">
          {banners.map((banner) => {
            const isGold = banner.accentVariant === 'gold';
            return (
              <button
                key={banner.id}
                type="button"
                onClick={() => onNavigateTab(banner.targetTab, banner.targetPlanId)}
                className={`min-w-[270px] lg:min-w-0 snap-start p-5 rounded-2xl text-left flex flex-col justify-between transition-transform active:scale-[0.99] ${
                  isGold
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'bg-[#141414] border border-[#FFD600]/25 text-white hover:border-[#FFD600]/60'
                }`}
              >
                <div>
                  <p
                    className={`text-xs font-semibold ${
                      isGold ? 'text-[#0A0A0A]/75' : 'text-[#FFD600]'
                    }`}
                  >
                    {banner.eyebrow}
                  </p>
                  <h3 className="text-base font-extrabold leading-snug mt-1">
                    {banner.title}
                  </h3>
                  <p
                    className={`text-xs mt-1.5 ${
                      isGold ? 'text-[#0A0A0A]/80' : 'text-neutral-400'
                    }`}
                  >
                    {banner.subtitle}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold">
                  <span>{banner.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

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
                Add funds or start an investment plan to see activity here.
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
