import type { ReferralInvite } from '../types/bropay';

export const INVITE_BONUS_POINTS = 50;
export const JOIN_COMPLETION_BONUS_POINTS = 200;
export const FULL_REFERRAL_POINTS = INVITE_BONUS_POINTS + JOIN_COMPLETION_BONUS_POINTS;
export const MIN_REDEEM_POINTS = 100;
export const INR_PER_BONUS_POINT = 0.5;

export const NEWBIE_FIRST_ORDER_BONUS_INR = 30;
export const REFERRAL_FIRST_ORDER_FLAT_INR = 17;
export const REFERRAL_BUY_COMMISSION_RATE = 0.007;
export const PUBLIC_WEB_APP_URL = 'https://bro-pay-v2-lilac.vercel.app';
export const PENDING_REFERRAL_STORAGE_KEY = 'bropay_pending_referral_code';

export function normalizeReferralCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function buildReferralLink(code: string): string {
  const clean = normalizeReferralCodeInput(code);
  if (!clean) return PUBLIC_WEB_APP_URL;
  return `${PUBLIC_WEB_APP_URL}/?ref=${encodeURIComponent(clean)}`;
}

export function extractReferralCodeFromUrl(rawUrlOrSearch: string): string | null {
  const input = rawUrlOrSearch.trim();
  if (!input) return null;
  try {
    let queryString = '';
    if (input.startsWith('?')) {
      queryString = input;
    } else if (input.includes('://')) {
      const parsed = new URL(input);
      queryString = parsed.search || (parsed.hash.includes('?') ? parsed.hash.slice(parsed.hash.indexOf('?')) : '');
    } else if (input.includes('?')) {
      queryString = input.slice(input.indexOf('?'));
    } else if (input.includes('=')) {
      queryString = `?${input}`;
    }
    if (!queryString) return null;
    const params = new URLSearchParams(queryString);
    const candidate = params.get('ref') || params.get('referral') || params.get('code') || '';
    const norm = normalizeReferralCodeInput(candidate);
    return norm.length >= 3 ? norm : null;
  } catch {
    return null;
  }
}

export function savePendingReferralCode(code: string): string | null {
  const norm = normalizeReferralCodeInput(code);
  if (norm.length < 3) return null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, norm);
    }
  } catch {
    // ignore storage errors
  }
  return norm;
}

export function getPendingReferralCode(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY);
      if (saved) {
        const norm = normalizeReferralCodeInput(saved);
        return norm.length >= 3 ? norm : null;
      }
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function clearPendingReferralCode(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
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
  const joinedReferrals = referrals.filter((r) => r.status === 'joined');
  const totalEarnedPoints = joinedReferrals.reduce((sum, r) => sum + r.pointsAwarded, 0);
  const safeRedeemed = Math.max(0, Math.min(redeemedPoints, totalEarnedPoints));
  const availablePoints = totalEarnedPoints - safeRedeemed;
  const joinedCount = joinedReferrals.length;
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
  const cleanCode = normalizeReferralCodeInput(code) || 'BRO-USER25';
  const link = buildReferralLink(cleanCode);
  return [
    `Join ${userName} on BroPay and unlock +₹${NEWBIE_FIRST_ORDER_BONUS_INR} First Order Bonus + 48h Extra +1.3% Commission (5.0% Total) on orders ₹4,600+!`,
    ``,
    `Referral Code: ${cleanCode}`,
    `Join via Link: ${link}`,
  ].join('\n');
}
