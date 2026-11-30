import type { ReferralInvite } from '../types/bropay';

export const INVITE_BONUS_POINTS = 50;
export const JOIN_COMPLETION_BONUS_POINTS = 200;
export const FULL_REFERRAL_POINTS = INVITE_BONUS_POINTS + JOIN_COMPLETION_BONUS_POINTS;
export const MIN_REDEEM_POINTS = 100;
export const INR_PER_BONUS_POINT = 0.5;

export const NEWBIE_FIRST_ORDER_BONUS_INR = 30;
export const REFERRAL_FIRST_ORDER_FLAT_INR = 17;
export const REFERRAL_BUY_COMMISSION_RATE = 0.007;

export function normalizeReferralCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function computeReferralOrderCommission(params: {
  orderAmountInr: number;
  isFirstCompletedOrder: boolean;
}): {
  flatBonusInr: number;
  percentCommissionInr: number;
  totalCommissionInr: number;
} {
  const safeAmount =
    Number.isFinite(params.orderAmountInr) && params.orderAmountInr > 0
      ? params.orderAmountInr
      : 0;
  const flatBonusInr = params.isFirstCompletedOrder
    ? REFERRAL_FIRST_ORDER_FLAT_INR
    : 0;
  const percentCommissionInr =
    Math.round(safeAmount * REFERRAL_BUY_COMMISSION_RATE * 100) / 100;
  const totalCommissionInr =
    Math.round((flatBonusInr + percentCommissionInr) * 100) / 100;
  return {
    flatBonusInr,
    percentCommissionInr,
    totalCommissionInr,
  };
}

export function generateReferralCode(fullName: string, suffix = '25'): string {
  const firstToken =
    fullName
      .trim()
      .split(/\s+/)[0]
      ?.replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase() || 'USER';
  const trimmed = firstToken.slice(0, 6);
  return `BRO-${trimmed}${suffix}`;
}

export function validateFriendInviteInput(input: {
  friendName: string;
  friendEmail: string;
  existingEmails: string[];
}): { valid: boolean; error?: string } {
  const name = input.friendName.trim();
  const email = input.friendEmail.trim().toLowerCase();

  if (name.length < 2) {
    return { valid: false, error: 'Enter your friend’s full name (min 2 characters).' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Enter a valid email address for your friend.' };
  }

  const alreadyInvited = input.existingEmails.some(
    (e) => e.trim().toLowerCase() === email
  );
  if (alreadyInvited) {
    return { valid: false, error: 'This friend has already been invited.' };
  }

  return { valid: true };
}

export interface ReferralSummary {
  totalEarnedPoints: number;
  availablePoints: number;
  redeemedPoints: number;
  joinedCount: number;
  invitedCount: number;
  redeemableInr: number;
}

export function computeReferralSummary(
  referrals: ReferralInvite[],
  redeemedPoints: number
): ReferralSummary {
  const totalEarnedPoints = referrals.reduce((sum, r) => sum + r.pointsAwarded, 0);
  const safeRedeemed = Math.max(0, Math.min(redeemedPoints, totalEarnedPoints));
  const availablePoints = totalEarnedPoints - safeRedeemed;
  const joinedCount = referrals.filter((r) => r.status === 'joined').length;
  const invitedCount = referrals.filter((r) => r.status === 'invited').length;
  const redeemableInr = Math.floor(availablePoints * INR_PER_BONUS_POINT);

  return {
    totalEarnedPoints,
    availablePoints,
    redeemedPoints: safeRedeemed,
    joinedCount,
    invitedCount,
    redeemableInr,
  };
}

export function buildReferralShareText(code: string, userName: string): string {
  return `Join me on BroPay! Use my referral code ${code} to unlock your ₹${NEWBIE_FIRST_ORDER_BONUS_INR} Newbie Bonus on your first order while I earn ₹${REFERRAL_FIRST_ORDER_FLAT_INR} + 0.7% on every buy order (${userName}).`;
}
