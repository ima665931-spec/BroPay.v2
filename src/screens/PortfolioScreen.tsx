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
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 tracking-tight">Portfolio</h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Live valuation, profit &amp; loss, and active holdings
          </p>
        </div>

        <button
          type="button"
          onClick={onExplorePlans}
          className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs transition-colors whitespace-nowrap"
        >
          + Add Investment
        </button>
      </div>

      {/* Total Portfolio Value + Profit/Loss Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <section
          aria-label="Portfolio Value Summary"
          className="lg:col-span-5 min-w-0 p-4 rounded-2xl bg-white border border-amber-300/80 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-500">Total Portfolio Value</p>
            <p
              data-testid="portfolio-total-value"
              className="text-2xl sm:text-3xl font-extrabold font-mono text-neutral-950 tabular-nums mt-1 truncate"
            >
              {formatCurrency(summary.currentValue, maskBalances)}
            </p>
            <div className="flex items-center gap-1.5 mt-1 text-xs font-mono tabular-nums min-w-0">
              <span className={`truncate min-w-0 ${isPositive ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}`}>
                {isPositive ? '+' : ''}
                {formatCompactCurrency(summary.totalPnL, maskBalances)} (
                {summary.returnPct.toFixed(2)}%)
              </span>
              <span className="text-neutral-300 shrink-0">·</span>
              <span className="text-neutral-500 shrink-0 whitespace-nowrap">All-time P&amp;L</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 mt-3.5 border-t border-neutral-200">
            <div className="min-w-0">
              <p className="text-[11px] text-neutral-500 truncate">Invested Capital</p>
              <p className="text-xs sm:text-sm font-bold font-mono text-neutral-950 tabular-nums mt-0.5 truncate">
                {formatCompactCurrency(summary.totalInvested, maskBalances)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-neutral-500 truncate">Today&rsquo;s P&amp;L</p>
              <p className="text-xs sm:text-sm font-bold font-mono text-emerald-600 tabular-nums mt-0.5 truncate">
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
          <h2 className="text-base font-bold text-neutral-950">
            Active Holdings ({holdings.length})
          </h2>
          <span className="text-xs text-neutral-500">
            Redeem proceeds go straight to BroPay Wallet
          </span>
        </div>

        {holdings.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs text-center">
            <TrendingUp className="w-7 h-7 text-amber-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-neutral-950">No active investments</p>
            <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
              Start with as little as ₹500 in 24K Digital Gold or Fixed Yield plans.
            </p>
            <button
              type="button"
              onClick={onExplorePlans}
              className="mt-3 min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
            >
              Browse Investment Plans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {holdings.map((holding) => {
              const pnl = holding.currentValue - holding.investedAmount;
              const pnlPct =
                holding.investedAmount > 0
                  ? (pnl / holding.investedAmount) * 100
                  : 0;
              return (
                <article
                  key={holding.id}
                  className="p-3.5 sm:p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col justify-between min-w-0 overflow-hidden"
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 mb-1 min-w-0">
                      <span className="text-amber-700 font-semibold truncate min-w-0">
                        {holding.category}
                      </span>
                      <span className="whitespace-nowrap shrink-0 tabular-nums">
                        {holding.risk} Risk · ROI {holding.roiPct.toFixed(1)}%
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-neutral-950 truncate">
                      {holding.planName}
                    </h3>

                    <div className="grid grid-cols-3 gap-2 py-2.5 my-2.5 border-y border-neutral-200">
                      <div className="min-w-0">
                        <p className="text-[10px] text-neutral-500 truncate">Invested</p>
                        <p className="text-xs sm:text-sm font-bold font-mono text-neutral-950 tabular-nums mt-0.5 truncate">
                          {formatCompactCurrency(holding.investedAmount, maskBalances)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-neutral-500 truncate">Current</p>
                        <p className="text-xs sm:text-sm font-bold font-mono text-neutral-950 tabular-nums mt-0.5 truncate">
                          {formatCompactCurrency(holding.currentValue, maskBalances)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-neutral-500 truncate">Total P&amp;L</p>
                        <p className="text-xs sm:text-sm font-bold font-mono text-emerald-600 tabular-nums mt-0.5 flex items-center gap-0.5 truncate">
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {maskBalances ? '••••' : `+${pnlPct.toFixed(1)}%`}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-[11px] text-neutral-500 truncate min-w-0 tabular-nums">
                      {holding.startDate} · {holding.maturityDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRedeemHolding(holding)}
                      className="min-h-[34px] px-3 rounded-lg bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-950 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 text-amber-600" />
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
