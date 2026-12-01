import type { Transaction } from '../types/bropay';
import type { LiveOrder } from './orders';
import { ORDER_COMMISSION_PCT } from './orders';
import { NEWBIE_FIRST_ORDER_BONUS_INR } from './referrals';

export type OrderSortDirection = 'low-to-high' | 'high-to-low';
export type OrderSizeTier = 'all' | 'small' | 'medium' | 'large';

export interface LinkedUpiAccount {
  id: string;
  upiId: string;
  holderName: string;
  provider: 'GPay Business' | 'Paytm Business' | 'PhonePe' | 'BHIM UPI';
  isDefault: boolean;
  addedAt: string;
}

export interface RewardHistoryEntry {
  id: string;
  title: string;
  category:
    | 'First Buy'
    | 'Daily Check-In'
    | 'Order Milestone'
    | 'Bind Bot'
    | 'Trading Reward'
    | 'Sell Reward'
    | 'Team Reward'
    | 'Referral Bonus';
  amountInr: number;
  timestamp: string;
}

export function computeTodayOrderCounts(transactions: Transaction[]) {
  let buyInTxn = 0;
  let buySuccess = 0;
  let sellInTxn = 0;
  let sellSuccess = 0;

  for (const txn of transactions) {
    const isToday = txn.dateLabel.toLowerCase() === 'today';
    if (!isToday) continue;

    if (txn.type === 'invest') {
      if (txn.status === 'pending') buyInTxn += 1;
      else if (txn.status === 'completed') buySuccess += 1;
    } else if (txn.type === 'withdraw' || txn.type === 'transfer') {
      if (txn.status === 'pending') sellInTxn += 1;
      else if (txn.status === 'completed') sellSuccess += 1;
    }
  }

  return { buyInTxn, buySuccess, sellInTxn, sellSuccess };
}

export function computeSellRewardsSummary(params: {
  gpayTodaySoldInr: number;
  gpayTotalSoldInr: number;
  paytmTodaySoldInr: number;
  paytmTotalSoldInr: number;
}) {
  const calcChannel = (todaySold: number, totalSold: number) => {
    const rate = todaySold >= 100000 ? 0.004 : todaySold >= 1000 ? 0.003 : 0;
    const estTodayReward = Math.round(todaySold * rate * 100) / 100;
    const totalRate = totalSold >= 100000 ? 0.004 : totalSold >= 1000 ? 0.003 : 0;
    const totalReward = Math.round(totalSold * totalRate * 100) / 100;
    const needToT1 = Math.max(0, Math.round((1000 - todaySold) * 100) / 100);
    return {
      todaySold,
      totalSold,
      estTodayReward,
      totalReward,
      needToT1,
      tierLabel: todaySold >= 100000 ? 'T2 (0.4%)' : todaySold >= 1000 ? 'T1 (0.3%)' : 'Below T1',
    };
  };

  return {
    gpay: calcChannel(params.gpayTodaySoldInr, params.gpayTotalSoldInr),
    paytm: calcChannel(params.paytmTodaySoldInr, params.paytmTotalSoldInr),
  };
}

export function classifyOrderSizeTier(amountInr: number): Exclude<OrderSizeTier, 'all'> {
  if (amountInr <= 2500) return 'small';
  if (amountInr <= 15000) return 'medium';
  return 'large';
}

export function filterAndSortInrOrders(
  orders: LiveOrder[],
  sortDirection: OrderSortDirection,
  tier: OrderSizeTier
): LiveOrder[] {
  const filtered = orders.filter((ord) => {
    if (tier === 'all') return true;
    return classifyOrderSizeTier(ord.amount) === tier;
  });

  return [...filtered].sort((a, b) =>
    sortDirection === 'low-to-high' ? a.amount - b.amount : b.amount - a.amount
  );
}

export function computeOrderRewardAndQuota(
  amountInr: number,
  firstBuyEligible = true,
  commissionPct = ORDER_COMMISSION_PCT
): {
  rewardInr: number;
  firstBuyBonusInr: number;
  quotaTotalInr: number;
} {
  const rewardInr = Math.round(amountInr * (commissionPct / 100) * 100) / 100;
  const firstBuyBonusInr = firstBuyEligible ? NEWBIE_FIRST_ORDER_BONUS_INR : 0;
  const quotaTotalInr = Math.round((amountInr + rewardInr + firstBuyBonusInr) * 100) / 100;
  return { rewardInr, firstBuyBonusInr, quotaTotalInr };
}

export function validateNewUpiAccount(
  input: {
    upiId: string;
    holderName: string;
  },
  existing: LinkedUpiAccount[]
): { valid: boolean; error?: string } {
  const cleanUpi = input.upiId.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,}@[a-z0-9]{2,}$/i.test(cleanUpi)) {
    return { valid: false, error: 'Enter a valid UPI ID (e.g. merchant@okaxis).' };
  }
  if (existing.some((u) => u.upiId.toLowerCase() === cleanUpi)) {
    return { valid: false, error: 'This UPI account is already added.' };
  }
  if (input.holderName.trim().length < 2) {
    return { valid: false, error: 'Enter the registered account holder name.' };
  }
  return { valid: true };
}
