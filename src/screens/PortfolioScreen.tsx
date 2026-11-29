import React from 'react';
import { ArrowDownLeft, ArrowUpRight, TrendingUp } from 'lucide-react';
import { PortfolioChart } from '../components/PortfolioChart';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
import type { ActiveInvestment } from '../types/bropay';
import type { PortfolioSummary } from '../utils/finance';
import {
  buildPortfolioChartSeries,
  formatCompactCurrency,
  formatCurrency,
} from '../utils/finance';

interface PortfolioScreenProps {
  holdings: ActiveInvestment[];
  summary: PortfolioSummary;
  maskBalances: boolean;
  onExplorePlans: () => void;
  onOpenReferrals: () => void;
  onRedeemHolding: (holding: ActiveInvestment) => void;
}

export const PortfolioScreen: React.FC<PortfolioScreenProps> = ({
  holdings,
  summary,
  maskBalances,
  onExplorePlans,
  onOpenReferrals,
  onRedeemHolding,
}) => {
  const isPositive = summary.totalPnL >= 0;
  const chartSeries = buildPortfolioChartSeries(holdings);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Portfolio</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Live valuation, profit &amp; loss, and active holdings
          </p>
        </div>

        <button
          type="button"
          onClick={onExplorePlans}
          className="min-h-[40px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs transition-colors whitespace-nowrap"
        >
          + Add Investment
        </button>
      </div>

      {/* Total Portfolio Value + Profit/Loss Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section
          aria-label="Portfolio Value Summary"
          className="lg:col-span-5 p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30 flex flex-col justify-between"
        >
          <div>
            <p className="text-xs text-neutral-400">Total Portfolio Value</p>
            <p
              data-testid="portfolio-total-value"
              className="text-3xl sm:text-4xl font-extrabold font-mono text-white tabular-nums mt-1.5"
            >
              {formatCurrency(summary.currentValue, maskBalances)}
            </p>
            <div className="flex items-center gap-2 mt-2 text-xs font-mono tabular-nums">
              <span className={isPositive ? 'text-[#FFD600]' : 'text-red-400'}>
                {isPositive ? '+' : ''}
                {formatCompactCurrency(summary.totalPnL, maskBalances)} (
                {summary.returnPct.toFixed(2)}%)
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-neutral-400">All-time P&amp;L</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 mt-6 border-t border-neutral-800">
            <div>
              <p className="text-[11px] text-neutral-400">Invested Capital</p>
              <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                {formatCompactCurrency(summary.totalInvested, maskBalances)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-400">Today&rsquo;s P&amp;L</p>
              <p className="text-sm font-bold font-mono text-[#FFD600] tabular-nums mt-0.5">
                +{formatCompactCurrency(summary.dayChange, maskBalances)} (
                {summary.dayChangePct.toFixed(2)}%)
              </p>
            </div>
          </div>
        </section>

        <div className="lg:col-span-7">
          <PortfolioChart
            data={chartSeries}
            liveInvested={summary.totalInvested}
            liveValue={summary.currentValue}
          />
        </div>
      </div>

      {/* Portfolio Wealth & Referral Booster Banner */}
      <PromoShowcaseBanner
        testId="portfolio-screen-banner"
        eyebrow="Wealth & Rewards Booster"
        highlightBadge="24K Gold + Referrals"
        title="Grow holdings & redeem referral bonus points"
        subtitle="Compound across insured 24K digital gold and direct equity baskets, or invite friends to unlock ₹125+ per sign-up."
        ctaLabel="Claim Referral Bonus"
        onAction={onOpenReferrals}
        secondaryLabel="Explore Plans"
        onSecondaryAction={onExplorePlans}
        imageSrc="/src/assets/images/banner_gold_bullion_1795453637958.jpg"
        imageAlt="Stacked 24K gold bullion bars"
      />

      {/* Active Investments List */}
      <section aria-label="Active Investments" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Active Holdings ({holdings.length})
          </h2>
          <span className="text-xs text-neutral-400">
            Redeem proceeds go straight to BroPay Wallet
          </span>
        </div>

        {holdings.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#141414] border border-neutral-800 text-center">
            <TrendingUp className="w-8 h-8 text-[#FFD600] mx-auto mb-3" />
            <p className="text-base font-bold text-white">No active investments</p>
            <p className="text-xs text-neutral-400 mt-1 max-w-md mx-auto">
              Start with as little as ₹500 in 24K Digital Gold or Fixed Yield plans.
            </p>
            <button
              type="button"
              onClick={onExplorePlans}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
            >
              Browse Investment Plans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {holdings.map((holding) => {
              const pnl = holding.currentValue - holding.investedAmount;
              const pnlPct =
                holding.investedAmount > 0
                  ? (pnl / holding.investedAmount) * 100
                  : 0;
              return (
                <article
                  key={holding.id}
                  className="p-5 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 mb-1.5">
                      <span className="text-[#FFD600] font-semibold">
                        {holding.category}
                      </span>
                      <span>
                        {holding.risk} Risk · ROI {holding.roiPct.toFixed(1)}%
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white">
                      {holding.planName}
                    </h3>

                    <div className="grid grid-cols-3 gap-2 py-3.5 my-4 border-y border-neutral-800">
                      <div>
                        <p className="text-[11px] text-neutral-400">Invested</p>
                        <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                          {formatCompactCurrency(holding.investedAmount, maskBalances)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">Current</p>
                        <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                          {formatCompactCurrency(holding.currentValue, maskBalances)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">Total P&amp;L</p>
                        <p className="text-sm font-bold font-mono text-[#FFD600] tabular-nums mt-0.5 flex items-center gap-0.5">
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {maskBalances ? '••••' : `+${pnlPct.toFixed(1)}%`}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-neutral-400">
                      Started {holding.startDate} · Matures {holding.maturityDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRedeemHolding(holding)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] hover:bg-[#1D1D1D] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 text-[#FFD600]" />
                      <span>Redeem</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
