import React from 'react';
import { ArrowLeft, ClipboardList, Gift, X } from 'lucide-react';
import {
  computeSellRewardsSummary,
  type RewardHistoryEntry,
} from '../utils/bropaySections';
import { formatCurrency } from '../utils/finance';

interface SellRewardsModalProps {
  gpayTodaySoldInr: number;
  gpayTotalSoldInr: number;
  paytmTodaySoldInr: number;
  paytmTotalSoldInr: number;
  rewardHistory: RewardHistoryEntry[];
  onOpenUpiTab: () => void;
  onClose: () => void;
}

export const SellRewardsModal: React.FC<SellRewardsModalProps> = ({
  gpayTodaySoldInr,
  gpayTotalSoldInr,
  paytmTodaySoldInr,
  paytmTotalSoldInr,
  rewardHistory,
  onOpenUpiTab,
  onClose,
}) => {
  const summary = computeSellRewardsSummary({
    gpayTodaySoldInr,
    gpayTotalSoldInr,
    paytmTodaySoldInr,
    paytmTotalSoldInr,
  });

  const sellRewards = rewardHistory.filter((r) => r.category === 'Sell Reward');

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-rewards-title"
      data-testid="sell-rewards-modal"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back from Sell Rewards"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-600 hover:text-neutral-950 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 id="sell-rewards-title" className="text-lg font-bold text-neutral-950">
                BroPay Sell Rewards
              </h2>
              <p className="text-[11px] font-medium text-amber-700">
                GPay Business &amp; Paytm Business Tier Incentives
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sell Rewards"
            className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tier Explanation Card */}
        <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3 text-xs">
          <p className="text-neutral-700 leading-relaxed">
            During the BroPay promotion period, your designated merchant UPI sell volume from the previous day is tallied and additional tier rewards are distributed automatically:
          </p>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between font-mono">
              <span className="text-emerald-700 font-bold">T1: ₹1,000 ~ ₹99,999</span>
              <span className="text-emerald-700 font-extrabold">0.3%</span>
            </div>
            <div className="flex items-center justify-between font-mono">
              <span className="text-amber-700 font-bold">T2: Over ₹1,00,000</span>
              <span className="text-amber-700 font-extrabold">0.4%</span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 leading-relaxed pt-1 border-t border-neutral-200">
            For example: If your total sell volume using GPay Business today is ₹1,000, the additional reward distributed tomorrow will be ₹1,000 × 0.3% = ₹3. If today&rsquo;s volume is ₹1,00,000, tomorrow&rsquo;s reward is ₹1,00,000 × 0.4% = ₹400.
          </p>
        </div>

        {/* 2x2 Channel Volume Cards (Crisp Amber/White branded) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 space-y-1.5 min-w-0 overflow-hidden">
            <p className="text-xs font-semibold text-neutral-700 truncate">
              GPay Business · Today
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-amber-700 tabular-nums truncate">
              Est ₹{summary.gpay.estTodayReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-600 leading-snug line-clamp-2">
              Sold ₹{summary.gpay.todaySold.toLocaleString('en-IN')} ·{' '}
              {summary.gpay.needToT1 > 0
                ? `Need ₹${summary.gpay.needToT1.toLocaleString('en-IN')} more to T1`
                : `${summary.gpay.tierLabel} Active`}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 space-y-1.5 min-w-0 overflow-hidden">
            <p className="text-xs font-semibold text-neutral-700 truncate">
              GPay Business · Total
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-neutral-950 tabular-nums truncate">
              ₹{summary.gpay.totalReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-600 truncate tabular-nums">
              Sold ₹{summary.gpay.totalSold.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 space-y-1.5 min-w-0 overflow-hidden">
            <p className="text-xs font-semibold text-neutral-700 truncate">
              Paytm Business · Today
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-amber-700 tabular-nums truncate">
              Est ₹{summary.paytm.estTodayReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-600 leading-snug line-clamp-2">
              Sold ₹{summary.paytm.todaySold.toLocaleString('en-IN')} ·{' '}
              {summary.paytm.needToT1 > 0
                ? `Need ₹${summary.paytm.needToT1.toLocaleString('en-IN')} more to T1`
                : `${summary.paytm.tierLabel} Active`}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 space-y-1.5 min-w-0 overflow-hidden">
            <p className="text-xs font-semibold text-neutral-700 truncate">
              Paytm Business · Total
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-neutral-950 tabular-nums truncate">
              ₹{summary.paytm.totalReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-600 truncate tabular-nums">
              Sold ₹{summary.paytm.totalSold.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Recent Rewards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#FFD600]" />
              <h3 className="text-sm font-bold text-neutral-950">Recent Rewards</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenUpiTab();
              }}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Manage UPI Accounts
            </button>
          </div>

          {sellRewards.length === 0 ? (
            <div className="py-10 px-4 rounded-2xl bg-neutral-50 border border-neutral-200 flex flex-col items-center justify-center text-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 flex items-center justify-center">
                <ClipboardList className="w-6 h-6 text-amber-600" />
              </div>
              <p className="text-xs font-bold text-neutral-900">No Sell Rewards Yet</p>
              <p className="text-[11px] text-neutral-500 max-w-xs leading-relaxed">
                Link your GPay or Paytm Business UPI ID to start earning daily sell tier bonuses.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-2xl bg-neutral-50 border border-neutral-200 overflow-hidden">
              {sellRewards.map((item) => (
                <div key={item.id} className="p-3.5 flex items-center justify-between gap-3 text-xs overflow-hidden">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Gift className="w-4 h-4 text-amber-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-neutral-950 truncate">{item.title}</p>
                      <p className="text-[11px] text-neutral-500 tabular-nums whitespace-nowrap">
                        {item.timestamp}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-extrabold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                    +{formatCurrency(item.amountInr)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
