import {
  ORDER_COMMISSION_PCT,
  USDT_BOOST_EXTRA_PCT,
  USDT_ORDER_COMMISSION_PCT,
  calculateUsdtOrderCashBonus,
  type OrderCurrencyType,
} from './orders';

export const NEW_USER_BOOST_DURATION_MS = 48 * 60 * 60 * 1000;
export const NEW_USER_BOOST_WINDOW_MS = NEW_USER_BOOST_DURATION_MS;
export const NEW_USER_BOOST_EXTRA_PCT = 1.3;
export const NEW_USER_BOOST_MIN_ORDER_INR = 4600;
export const BOOSTED_ORDER_COMMISSION_PCT =
  Math.round((ORDER_COMMISSION_PCT + NEW_USER_BOOST_EXTRA_PCT) * 100) / 100;
export const DELETE_ACCOUNT_CONFIRM_PHRASE = 'Delete My BroPay account Permanently';

export function validateDeleteAccountConfirmation(
  agreed: boolean,
  phrase: string
): { ok: boolean; error?: string } {
  if (!agreed) {
    return {
      ok: false,
      error: 'Please accept the permanent account deletion agreement checkbox first.',
    };
  }
  if (phrase !== DELETE_ACCOUNT_CONFIRM_PHRASE) {
    return {
      ok: false,
      error: `Type exact confirmation phrase: ${DELETE_ACCOUNT_CONFIRM_PHRASE}`,
    };
  }
  return { ok: true };
}

export const DAILY_CHECKIN_REWARDS_INR = [2, 2, 3, 3, 5, 5, 10] as const;

export interface OrderMilestone {
  count: number;
  bonusInr: number;
  label: string;
}

export const ORDER_MILESTONES: readonly OrderMilestone[] = [
  { count: 3, bonusInr: 25, label: '3 Orders Sprint' },
  { count: 5, bonusInr: 60, label: '5 Orders Pro' },
  { count: 10, bonusInr: 150, label: '10 Orders Legend' },
] as const;

export const VAULT_PIN_STORAGE_KEY = 'bropay_vault_pin';
export const DEFAULT_VAULT_PIN_FALLBACK = '1234';

export function getCustomVaultPin(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_VAULT_PIN_FALLBACK;
    }
    const saved = window.localStorage.getItem(VAULT_PIN_STORAGE_KEY);
    if (saved && /^\d{4}$/.test(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_VAULT_PIN_FALLBACK;
}

export function setCustomVaultPin(nextPin: string): { ok: boolean; error?: string } {
  const trimmed = nextPin.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return { ok: false, error: 'PIN must be exactly 4 numeric digits.' };
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(VAULT_PIN_STORAGE_KEY, trimmed);
    }
  } catch {
    return { ok: false, error: 'Unable to save PIN on this device.' };
  }
  return { ok: true };
}

export function isWelcomeBoostActive(
  welcomeOfferExpiresAt?: number,
  nowMs: number = Date.now()
): boolean {
  if (
    typeof welcomeOfferExpiresAt !== 'number' ||
    !Number.isFinite(welcomeOfferExpiresAt)
  ) {
    return false;
  }
  return welcomeOfferExpiresAt > nowMs;
}

export function getWelcomeBoostRemainingMs(
  welcomeOfferExpiresAt?: number,
  nowMs: number = Date.now()
): number {
  if (
    typeof welcomeOfferExpiresAt !== 'number' ||
    !Number.isFinite(welcomeOfferExpiresAt)
  ) {
    return 0;
  }
  return Math.max(0, welcomeOfferExpiresAt - nowMs);
}

export function getWelcomeOfferRemaining(
  welcomeOfferExpiresAt?: number,
  nowMs: number = Date.now()
): { active: boolean; remainingMs: number } {
  const remainingMs = getWelcomeBoostRemainingMs(welcomeOfferExpiresAt, nowMs);
  return {
    active: remainingMs > 0,
    remainingMs,
  };
}

export function formatCountdownHms(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(
    2,
    '0'
  )}:${String(secs).padStart(2, '0')}`;
}

export function computeBoostedOrderCommission(params: {
  amountInr: number;
  welcomeOfferExpiresAt?: number;
  nowMs?: number;
  orderType?: OrderCurrencyType;
}): {
  basePct: number;
  extraPct: number;
  totalPct: number;
  commissionPct: number;
  boostApplied: boolean;
  isBoosted: boolean;
  baseCommissionInr: number;
  extraCommissionInr: number;
  totalCommissionInr: number;
  cashBonusInr: number;
  totalRewardWithBonusInr: number;
} {
  const safeAmount =
    Number.isFinite(params.amountInr) && params.amountInr > 0
      ? params.amountInr
      : 0;
  const isUsdt = params.orderType === 'USDT';
  const boostActive = isWelcomeBoostActive(
    params.welcomeOfferExpiresAt,
    params.nowMs ?? Date.now()
  );
  const boostApplied = isUsdt
    ? boostActive && safeAmount > 0
    : boostActive && safeAmount >= NEW_USER_BOOST_MIN_ORDER_INR;
  const basePct = isUsdt ? USDT_ORDER_COMMISSION_PCT : ORDER_COMMISSION_PCT;
  const extraPct = boostApplied
    ? isUsdt
      ? USDT_BOOST_EXTRA_PCT
      : NEW_USER_BOOST_EXTRA_PCT
    : 0;
  const totalPct = Math.round((basePct + extraPct) * 100) / 100;
  const baseCommissionInr = Math.round(safeAmount * (basePct / 100) * 100) / 100;
  const extraCommissionInr =
    Math.round(safeAmount * (extraPct / 100) * 100) / 100;
  const totalCommissionInr =
    Math.round((baseCommissionInr + extraCommissionInr) * 100) / 100;
  const cashBonusInr = isUsdt ? calculateUsdtOrderCashBonus(safeAmount) : 0;
  const totalRewardWithBonusInr =
    Math.round((totalCommissionInr + cashBonusInr) * 100) / 100;

  return {
    basePct,
    extraPct,
    totalPct,
    commissionPct: totalPct,
    boostApplied,
    isBoosted: boostApplied,
    baseCommissionInr,
    extraCommissionInr,
    totalCommissionInr,
    cashBonusInr,
    totalRewardWithBonusInr,
  };
}

export function getTodayIsoDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const getTodayDateKey = getTodayIsoDateKey;

export function getYesterdayIsoDateKey(now: Date = new Date()): string {
  const prev = new Date(now.getTime());
  prev.setDate(prev.getDate() - 1);
  return getTodayIsoDateKey(prev);
}

export function evaluateDailyCheckIn(params: {
  lastCheckInDate?: string;
  currentStreak?: number;
  now?: Date;
}): {
  canClaimToday: boolean;
  todayKey: string;
  effectiveStreak: number;
  nextStreak: number;
  rewardInr: number;
} {
  const now = params.now ?? new Date();
  const todayKey = getTodayIsoDateKey(now);
  const yesterdayKey = getYesterdayIsoDateKey(now);
  const rawLast = (params.lastCheckInDate ?? '').trim();
  const safeStreak = Math.max(0, Math.floor(params.currentStreak ?? 0));

  if (rawLast === todayKey) {
    const activeDay = Math.max(1, safeStreak);
    const rewardInr =
      DAILY_CHECKIN_REWARDS_INR[(activeDay - 1) % DAILY_CHECKIN_REWARDS_INR.length];
    return {
      canClaimToday: false,
      todayKey,
      effectiveStreak: activeDay,
      nextStreak: activeDay,
      rewardInr,
    };
  }

  const effectiveStreak = rawLast === yesterdayKey ? safeStreak : 0;
  const nextStreak = effectiveStreak + 1;
  const rewardInr =
    DAILY_CHECKIN_REWARDS_INR[(nextStreak - 1) % DAILY_CHECKIN_REWARDS_INR.length];

  return {
    canClaimToday: true,
    todayKey,
    effectiveStreak,
    nextStreak,
    rewardInr,
  };
}

export function evaluateOrderMilestones(params: {
  todayCompletedOrders: number;
  claimedDate?: string;
  claimedCount?: number;
  now?: Date;
}): {
  todayKey: string;
  effectiveClaimedCount: number;
  claimableMilestones: OrderMilestone[];
  nextMilestone: OrderMilestone | null;
  totalClaimableInr: number;
} {
  const todayKey = getTodayIsoDateKey(params.now ?? new Date());
  const effectiveClaimedCount =
    params.claimedDate === todayKey
      ? Math.max(0, Math.floor(params.claimedCount ?? 0))
      : 0;
  const completed = Math.max(0, Math.floor(params.todayCompletedOrders));

  const claimableMilestones = ORDER_MILESTONES.filter(
    (m) => completed >= m.count && effectiveClaimedCount < m.count
  );
  const nextMilestone =
    ORDER_MILESTONES.find((m) => m.count > Math.max(completed, effectiveClaimedCount)) ??
    ORDER_MILESTONES.find((m) => m.count > effectiveClaimedCount) ??
    null;
  const totalClaimableInr = claimableMilestones.reduce(
    (sum, m) => sum + m.bonusInr,
    0
  );

  return {
    todayKey,
    effectiveClaimedCount,
    claimableMilestones,
    nextMilestone,
    totalClaimableInr,
  };
}
