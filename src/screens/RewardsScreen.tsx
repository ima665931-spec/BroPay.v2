import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flame,
  Gift,
  Sparkles,
} from 'lucide-react';
import {
  FirstBuyRewardIcon,
  RealClaimedBadgeIcon,
  RewardCrownIcon,
} from '../components/BroPayStatusIcons';
import type { MainTab, Transaction, UserProfile } from '../types/bropay';
import {
  computeTodayOrderCounts,
  type RewardHistoryEntry,
} from '../utils/bropaySections';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
} from '../utils/referrals';
import {
  ORDER_COMMISSION_PCT,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_BOOST_EXTRA_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_ORDER_COMMISSION_PCT,
} from '../utils/orders';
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

interface RewardsScreenProps {
  user: UserProfile;
  firstBuyClaimed: boolean;
  recentTransactions: Transaction[];
  rewardHistory: RewardHistoryEntry[];
  onBack: () => void;
  onClaimDailyCheckIn: () => void;
  onClaimOrderMilestone: (targetCount: number) => void;
  onOpenSellRewards: () => void;
  onNavigateTab: (tab: MainTab) => void;
}

export const RewardsScreen: React.FC<RewardsScreenProps> = ({
  user,
  firstBuyClaimed,
  recentTransactions,
  rewardHistory,
  onBack,
  onClaimDailyCheckIn,
  onClaimOrderMilestone,
  onOpenSellRewards,
  onNavigateTab,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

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

  const totalEarnedInr = useMemo(
    () =>
      Math.round(
        rewardHistory.reduce((sum, item) => sum + Number(item.amountInr || 0), 0) * 100
      ) / 100,
    [rewardHistory]
  );

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="rewards-screen">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            data-testid="rewards-back-btn"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 text-neutral-800 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              BroPay Rewards Hub
            </h1>
            <p className="text-xs text-neutral-500 truncate">
              Daily Check-In, Order Streak Bonuses &amp; Active Commission Boosts
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[11px] text-neutral-500 whitespace-nowrap">Total Earned</p>
          <p className="text-base font-extrabold font-mono text-emerald-600 tabular-nums whitespace-nowrap">
            +₹{totalEarnedInr.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* 48-Hour Welcome Boost Card */}
      {welcomeOffer.active && (
        <section
          aria-label="48 Hour Welcome Commission Boost"
          data-testid="rewards-welcome-boost-card"
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#141416] via-[#1C1A10] to-[#0A0A0A] text-white border border-amber-400/50 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FFD600] uppercase tracking-wide">
              <Flame className="w-4 h-4 shrink-0" />
              <span>Limited Time Welcome Boost Active</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/40 font-mono text-xs font-extrabold text-[#FFD600] tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatCountdownHms(welcomeOffer.remainingMs)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-bold text-[#FFD600]">INR Orders (₹{NEW_USER_BOOST_MIN_ORDER_INR.toLocaleString('en-IN')}+)</p>
              <p className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% Commission
              </p>
              <p className="text-xs text-neutral-300 mt-0.5">
                {ORDER_COMMISSION_PCT}% base + {NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% welcome boost
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-emerald-400/30">
              <p className="text-xs font-bold text-emerald-400">USDT Orders (All Sizes)</p>
              <p className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                {USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% + ₹{USDT_CASH_BONUS_PER_STEP_INR}/₹{USDT_CASH_BONUS_STEP_INR} Cash
              </p>
              <p className="text-xs text-neutral-300 mt-0.5">
                {USDT_ORDER_COMMISSION_PCT.toFixed(1)}% base + {USDT_BOOST_EXTRA_PCT.toFixed(1)}% boost + instant bonus
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('order')}
            className="w-full sm:w-auto min-h-[42px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Live Orders Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Daily Check-In + Daily Order Streak */}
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
                  <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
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
            <div className="flex items-center gap-2.5 min-w-0">
              <RewardCrownIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-700 truncate">
                  Daily Order Streak · {todayCounts.buySuccess} Completed Today
                </p>
                <h2 className="text-base font-extrabold text-neutral-950 mt-0.5 truncate">
                  Complete Orders, Unlock Cash Bonuses
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('order')}
              className="text-xs font-bold text-amber-700 hover:underline shrink-0 whitespace-nowrap"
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
                  <p className="text-sm font-extrabold font-mono text-amber-700 mt-0.5 tabular-nums">
                    +₹{tier.bonusInr}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!tier.unlocked || tier.claimed}
                  onClick={() => onClaimOrderMilestone(tier.targetCount)}
                  data-testid={`claim-milestone-${tier.targetCount}`}
                  className={`min-h-[34px] w-full rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    tier.claimed
                      ? 'bg-emerald-100 text-emerald-700'
                      : tier.unlocked
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-neutral-200/70 text-neutral-500'
                  }`}
                >
                  {tier.claimed ? (
                    <>
                      <RealClaimedBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Claimed</span>
                    </>
                  ) : tier.unlocked ? (
                    <span>Claim</span>
                  ) : (
                    <span>{Math.min(todayCounts.buySuccess, tier.targetCount)}/{tier.targetCount}</span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* First Buy Bonus + Sell Rewards + Team Referral Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <FirstBuyRewardIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-neutral-950 truncate">First Buy Reward</p>
              <p className="text-xs text-neutral-500 truncate">Auto-credited on 1st settled order</p>
            </div>
          </div>
          {firstBuyClaimed ? (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
              <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
              <span>Claimed</span>
            </span>
          ) : (
            <span className="text-xs font-mono font-extrabold text-amber-700 shrink-0 whitespace-nowrap">
              +₹{NEWBIE_FIRST_ORDER_BONUS_INR}
            </span>
          )}
        </section>

        <section className="p-4 rounded-2xl bg-white border border-amber-300 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-neutral-950 truncate">Sell Rewards (UPI Tiers)</p>
            <p className="text-xs text-neutral-600 truncate">Up to 0.4% bonus on GPay &amp; Paytm</p>
          </div>
          <button
            type="button"
            onClick={onOpenSellRewards}
            className="min-h-[36px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0"
          >
            Go
          </button>
        </section>

        <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-neutral-950 truncate">Team Referral Bonus</p>
            <p className="text-xs text-neutral-600 truncate">
              ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% per friend order
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('team')}
            className="min-h-[36px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-bold text-neutral-950 shrink-0"
          >
            Invite
          </button>
        </section>
      </div>

      {/* Reward History Ledger */}
      <section aria-label="Reward History" className="space-y-2">
        <h2 className="text-sm font-bold text-neutral-950">Recent Reward Credits</h2>
        <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs divide-y divide-neutral-100 overflow-hidden">
          {rewardHistory.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Claim today&apos;s Daily Check-In or complete an order to start earning cash rewards.
            </div>
          ) : (
            rewardHistory.slice(0, 20).map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-neutral-950 truncate">{entry.title}</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 mt-0.5">
                    <span>{entry.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{entry.timestamp}</span>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                  +₹{entry.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
