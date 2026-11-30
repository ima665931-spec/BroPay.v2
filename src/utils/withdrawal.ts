export const MIN_WITHDRAWAL_INR = 100;
export const MAX_WITHDRAWAL_INR = 100000;
export const DEFAULT_DAILY_WITHDRAWAL_COUNT_LIMIT = 3;
export const DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT = 100000;

export interface WithdrawalEligibilityInput {
  walletBalance: number;
  accountStatus: 'active' | 'blocked' | 'banned';
  walletFrozen: boolean;
  hasPrimaryMethod: boolean;
  primaryMethodKind?: 'upi' | 'bank' | 'card';
  hasPendingWithdrawal: boolean;
  dailyCountLimit?: number;
  todayCountUsed?: number;
  dailyAmountLimit?: number;
  todayAmountUsed?: number;
}

export interface WithdrawalEligibilityResult {
  eligible: boolean;
  withdrawAmount: number;
  remainingBalance: number;
  reason?: string;
}

/**
 * Computes the maximum withdrawable amount in multiples of ₹10
 * (e.g., ₹569 wallet balance -> ₹560 withdrawal request, ₹9 remaining).
 */
export function computeMultipleOfTenAmount(
  walletBalance: number,
  maxSingleInr: number = MAX_WITHDRAWAL_INR
): number {
  if (!Number.isFinite(walletBalance) || walletBalance <= 0) return 0;
  const safeCap = Math.max(0, Math.min(MAX_WITHDRAWAL_INR, maxSingleInr));
  const floored = Math.floor(walletBalance / 10) * 10;
  return Math.min(safeCap, Math.max(0, floored));
}

export function computeTodayWithdrawalUsage(
  withdrawals: Array<{
    userId: string;
    status: 'pending' | 'accepted' | 'rejected';
    amount: number;
    submittedAt?: string;
  }>,
  userId: string,
  todayDateLabel: string
): { count: number; amountInr: number } {
  const normalizedToday = todayDateLabel.trim().toLowerCase();
  let count = 0;
  let amountInr = 0;

  for (const w of withdrawals) {
    if (w.userId !== userId) continue;
    if (w.status === 'rejected') continue;
    const submitted = (w.submittedAt ?? '').toLowerCase();
    const isToday =
      submitted.startsWith(normalizedToday) || submitted.includes('today');
    if (!isToday) continue;
    count += 1;
    amountInr = Math.round((amountInr + Number(w.amount || 0)) * 100) / 100;
  }

  return { count, amountInr };
}

export function checkWithdrawalEligibility(
  input: WithdrawalEligibilityInput
): WithdrawalEligibilityResult {
  const countLimit = Math.max(
    0,
    Math.floor(input.dailyCountLimit ?? DEFAULT_DAILY_WITHDRAWAL_COUNT_LIMIT)
  );
  const countUsed = Math.max(0, Math.floor(input.todayCountUsed ?? 0));
  const amountLimit = Math.max(
    0,
    input.dailyAmountLimit ?? DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT
  );
  const amountUsed = Math.max(0, input.todayAmountUsed ?? 0);
  const remainingDailyAllowance = Math.max(0, amountLimit - amountUsed);

  const withdrawAmount = computeMultipleOfTenAmount(
    input.walletBalance,
    Math.min(MAX_WITHDRAWAL_INR, remainingDailyAllowance)
  );
  const remainingBalance =
    Math.round(Math.max(0, input.walletBalance - withdrawAmount) * 100) / 100;

  if (input.accountStatus !== 'active' || input.walletFrozen) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'Wallet is currently frozen or restricted. Automated withdrawals are temporarily paused.',
    };
  }

  if (!input.hasPrimaryMethod) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: 'Add a Bank Account and select it as Primary first.',
    };
  }

  if (input.primaryMethodKind && input.primaryMethodKind !== 'bank') {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'We are facing issues with UPI & Cards right now. Please try with a Bank Account.',
    };
  }

  if (input.hasPendingWithdrawal) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'A withdrawal payout is already processing on your Primary Bank Account.',
    };
  }

  if (countUsed >= countLimit) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Daily withdrawal count limit reached (${countUsed}/${countLimit} payouts today). Try again tomorrow.`,
    };
  }

  if (remainingDailyAllowance < MIN_WITHDRAWAL_INR) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Daily withdrawal amount limit reached (₹${amountUsed.toLocaleString('en-IN')} / ₹${amountLimit.toLocaleString('en-IN')} used today).`,
    };
  }

  if (withdrawAmount < MIN_WITHDRAWAL_INR) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Not eligible: minimum ₹${MIN_WITHDRAWAL_INR} required (in multiples of ₹10). Current eligible ×10 amount is ₹${withdrawAmount}.`,
    };
  }

  return {
    eligible: true,
    withdrawAmount,
    remainingBalance,
  };
}
