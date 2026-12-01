export const MIN_WITHDRAWAL_INR = 100;
export const MAX_WITHDRAWAL_INR = 10000000;
export const DEFAULT_DAILY_WITHDRAWAL_COUNT_LIMIT = 0;
export const DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT = 0;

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

export function hasCustomWithdrawalConstraints(params: {
  dailyCountLimit?: number;
  dailyAmountLimit?: number;
  withdrawalRuleNote?: string;
}): boolean {
  const hasCount =
    typeof params.dailyCountLimit === 'number' &&
    Number.isFinite(params.dailyCountLimit) &&
    params.dailyCountLimit > 0;
  const hasAmount =
    typeof params.dailyAmountLimit === 'number' &&
    Number.isFinite(params.dailyAmountLimit) &&
    params.dailyAmountLimit > 0;
  const hasNote =
    typeof params.withdrawalRuleNote === 'string' &&
    params.withdrawalRuleNote.trim().length > 0;
  return hasCount || hasAmount || hasNote;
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
  const hasCountLimit =
    typeof input.dailyCountLimit === 'number' &&
    Number.isFinite(input.dailyCountLimit) &&
    input.dailyCountLimit > 0;
  const countLimit = hasCountLimit ? Math.floor(input.dailyCountLimit as number) : Infinity;
  const countUsed = Math.max(0, Math.floor(input.todayCountUsed ?? 0));

  const hasAmountLimit =
    typeof input.dailyAmountLimit === 'number' &&
    Number.isFinite(input.dailyAmountLimit) &&
    input.dailyAmountLimit > 0;
  const amountLimit = hasAmountLimit ? (input.dailyAmountLimit as number) : Infinity;
  const amountUsed = Math.max(0, input.todayAmountUsed ?? 0);
  const remainingDailyAllowance = hasAmountLimit
    ? Math.max(0, amountLimit - amountUsed)
    : MAX_WITHDRAWAL_INR;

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

  if (hasCountLimit && countUsed >= countLimit) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Daily withdrawal count limit reached (${countUsed}/${countLimit} payouts today). Try again tomorrow.`,
    };
  }

  if (hasAmountLimit && remainingDailyAllowance < MIN_WITHDRAWAL_INR) {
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
