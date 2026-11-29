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
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-rewards-title"
      data-testid="sell-rewards-modal"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/35 p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back from Sell Rewards"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#0A0A0A] border border-neutral-800 text-neutral-300 hover:text-white flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 id="sell-rewards-title" className="text-lg font-bold text-white">
                BroPay Sell Rewards
              </h2>
              <p className="text-[11px] text-[#FFD600]">
                GPay Business &amp; Paytm Business Tier Incentives
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sell Rewards"
            className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tier Explanation Card */}
        <div className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#FFD600]/25 space-y-3 text-xs">
          <p className="text-neutral-300 leading-relaxed">
            During the BroPay promotion period, your designated merchant UPI sell volume from the previous day is tallied and additional tier rewards are distributed automatically:
          </p>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between font-mono">
              <span className="text-emerald-400 font-bold">T1: ₹1,000 ~ ₹99,999</span>
              <span className="text-emerald-400 font-extrabold">0.3%</span>
            </div>
            <div className="flex items-center justify-between font-mono">
              <span className="text-[#FFD600] font-bold">T2: Over ₹1,00,000</span>
              <span className="text-[#FFD600] font-extrabold">0.4%</span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 leading-relaxed pt-1 border-t border-neutral-800">
            For example: If your total transaction volume using GPay Business today is ₹1,000, the additional reward distributed tomorrow will be ₹1,000 × 0.3% = ₹3. If today&rsquo;s volume is ₹1,00,000, tomorrow&rsquo;s reward is ₹1,00,000 × 0.4% = ₹400.
          </p>
        </div>

        {/* 2x2 Channel Volume Cards (Gold/Obsidian branded) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2B2405] to-[#141414] border border-[#FFD600]/45 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-200">
              GPay Business · Today
            </p>
            <p className="text-xl font-extrabold font-mono text-[#FFD600] tabular-nums">
              Est ₹{summary.gpay.estTodayReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-300 leading-snug">
              Sold ₹{summary.gpay.todaySold.toLocaleString('en-IN')} ·{' '}
              {summary.gpay.needToT1 > 0
                ? `Need ₹${summary.gpay.needToT1.toLocaleString('en-IN')} more to T1`
                : `${summary.gpay.tierLabel} Active`}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2B2405] to-[#141414] border border-[#FFD600]/45 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-200">
              GPay Business · Total
            </p>
            <p className="text-xl font-extrabold font-mono text-white tabular-nums">
              ₹{summary.gpay.totalReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-300">
              Sold ₹{summary.gpay.totalSold.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2B2405] to-[#141414] border border-[#FFD600]/45 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-200">
              Paytm Business · Today
            </p>
            <p className="text-xl font-extrabold font-mono text-[#FFD600] tabular-nums">
              Est ₹{summary.paytm.estTodayReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-300 leading-snug">
              Sold ₹{summary.paytm.todaySold.toLocaleString('en-IN')} ·{' '}
              {summary.paytm.needToT1 > 0
                ? `Need ₹${summary.paytm.needToT1.toLocaleString('en-IN')} more to T1`
                : `${summary.paytm.tierLabel} Active`}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2B2405] to-[#141414] border border-[#FFD600]/45 space-y-1.5">
            <p className="text-xs font-semibold text-neutral-200">
              Paytm Business · Total
            </p>
            <p className="text-xl font-extrabold font-mono text-white tabular-nums">
              ₹{summary.paytm.totalReward.toFixed(0)}
            </p>
            <p className="text-[11px] text-neutral-300">
              Sold ₹{summary.paytm.totalSold.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Recent Rewards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-[#FFD600]" />
              <h3 className="text-sm font-bold text-white">Recent Rewards</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenUpiTab();
              }}
              className="text-xs font-semibold text-[#FFD600] hover:underline"
            >
              Manage UPI Accounts
            </button>
          </div>

          {sellRewards.length === 0 ? (
            <div className="py-10 rounded-2xl bg-[#0A0A0A] border border-neutral-800 flex flex-col items-center justify-center text-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[#141414] border border-neutral-800 flex items-center justify-center">
                <ClipboardList className="w-6 h-6 text-[#FFD600]/70" />
              </div>
              <p className="text-xs font-semibold text-neutral-400">No Data</p>
              <p className="text-[11px] text-neutral-500">
                Link your GPay or Paytm Business UPI ID to start earning daily sell tier bonuses.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-800 rounded-2xl bg-[#0A0A0A] border border-neutral-800">
              {sellRewards.map((item) => (
                <div key={item.id} className="p-3.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <Gift className="w-4 h-4 text-[#FFD600]" />
                    <div>
                      <p className="font-bold text-white">{item.title}</p>
                      <p className="text-[11px] text-neutral-400">{item.timestamp}</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-[#FFD600]">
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
