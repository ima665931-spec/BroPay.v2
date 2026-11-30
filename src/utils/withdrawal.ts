export const MIN_WITHDRAWAL_INR = 100;
export const MAX_WITHDRAWAL_INR = 100000;

export interface WithdrawalEligibilityInput {
  walletBalance: number;
  accountStatus: 'active' | 'blocked' | 'banned';
  walletFrozen: boolean;
  hasPrimaryMethod: boolean;
  primaryMethodKind?: 'upi' | 'bank' | 'card';
  hasPendingWithdrawal: boolean;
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
export function computeMultipleOfTenAmount(walletBalance: number): number {
  if (!Number.isFinite(walletBalance) || walletBalance <= 0) return 0;
  const floored = Math.floor(walletBalance / 10) * 10;
  return Math.min(MAX_WITHDRAWAL_INR, Math.max(0, floored));
}

export function checkWithdrawalEligibility(
  input: WithdrawalEligibilityInput
): WithdrawalEligibilityResult {
  const withdrawAmount = computeMultipleOfTenAmount(input.walletBalance);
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
