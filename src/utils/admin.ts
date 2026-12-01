import type { LiveOrder } from './orders';
import type { PoolUpiAccount } from './upiCheckout';

export type UserAccountStatus = 'active' | 'blocked' | 'banned';
export type AdminOrderDecisionStatus = 'pending' | 'accepted' | 'rejected';

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  initials: string;
  phone: string;
  upiId: string;
  photoURL?: string;
  accountStatus: UserAccountStatus;
  statusReason?: string;
  walletFrozen: boolean;
  walletBalanceInr: number;
  usdtBalance: number;
  ipAddress: string;
  locationLabel: string;
  ispName: string;
  deviceInfo: string;
  lastActive: string;
  joinedDate: string;
  riskTier: 'Standard' | 'VIP' | 'Watchlist';
  dailyWithdrawalCountLimit?: number;
  dailyWithdrawalAmountLimit?: number;
  withdrawalRuleNote?: string;
  referredByUserId?: string;
  referredByCode?: string;
  referralFirstOrderRewarded?: boolean;
  isPrimarySessionUser?: boolean;
}

export const BANNED_ACCOUNT_MESSAGE =
  'Account banned due to suspicious activity. Please contact support.';
export const RESTRICTED_ACCOUNT_MESSAGE =
  'Temporarily restricted due to suspicious activity. Contact support.';

export interface AdminOrderRequest {
  id: string;
  referenceId: string;
  transactionId?: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userIp: string;
  userLocation: string;
  order: LiveOrder;
  upiAppName: string;
  poolUpiVpa: string;
  poolBankName: string;
  utr: string;
  receiptFileName: string;
  receiptDataUrl?: string;
  status: AdminOrderDecisionStatus;
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface AdminWithdrawalRequest {
  id: string;
  referenceId: string;
  transactionId?: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userIp: string;
  userLocation: string;
  amount: number;
  paymentMethodId: string;
  methodKind: 'upi' | 'bank' | 'card';
  methodLabel: string;
  methodIdentifier: string;
  methodProvider: string;
  status: AdminOrderDecisionStatus;
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
  storageCollection?: 'withdrawalRequests' | 'orderRequests';
}

export interface AdminAuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export function resolveLocationFromIp(ip: string): {
  city: string;
  region: string;
  country: string;
  isp: string;
  formatted: string;
} {
  const normalized = ip.trim();
  if (!normalized || normalized === '127.0.0.1' || normalized === '::1') {
    return {
      city: 'Jaipur',
      region: 'Rajasthan',
      country: 'India',
      isp: 'JioFiber Broadband',
      formatted: 'Jaipur, Rajasthan, India',
    };
  }
  const octets = normalized.split('.').map((n) => Number.parseInt(n, 10));
  const seed = octets.reduce((sum, v) => sum + (Number.isFinite(v) ? v : 17), 0);
  const GEO_TABLE = [
    { city: 'Jaipur', region: 'Rajasthan', country: 'India', isp: 'Airtel Xstream Fiber' },
    { city: 'Mumbai', region: 'Maharashtra', country: 'India', isp: 'JioFiber Broadband' },
    { city: 'Bengaluru', region: 'Karnataka', country: 'India', isp: 'ACT Fibernet' },
    { city: 'New Delhi', region: 'Delhi NCR', country: 'India', isp: 'Tata Play Fiber' },
    { city: 'Pune', region: 'Maharashtra', country: 'India', isp: 'Hathway Broadband' },
    { city: 'Ahmedabad', region: 'Gujarat', country: 'India', isp: 'GTPL Broadband' },
  ];
  const entry = GEO_TABLE[Math.abs(seed) % GEO_TABLE.length];
  return {
    ...entry,
    formatted: `${entry.city}, ${entry.region}, ${entry.country}`,
  };
}

export function applyWalletAdjustment(params: {
  currentBalance: number;
  mode: 'credit' | 'debit' | 'set';
  amount: number;
}): { ok: boolean; nextBalance: number; delta: number; error?: string } {
  const amt = Math.round(params.amount * 100) / 100;
  if (!Number.isFinite(amt) || amt < 0 || (params.mode !== 'set' && amt <= 0)) {
    return {
      ok: false,
      nextBalance: params.currentBalance,
      delta: 0,
      error: 'Enter a valid positive INR amount.',
    };
  }

  if (params.mode === 'credit') {
    const next = Math.round((params.currentBalance + amt) * 100) / 100;
    return { ok: true, nextBalance: next, delta: amt };
  }

  if (params.mode === 'debit') {
    if (amt > params.currentBalance) {
      return {
        ok: false,
        nextBalance: params.currentBalance,
        delta: 0,
        error: 'Debit exceeds user wallet balance.',
      };
    }
    const next = Math.round((params.currentBalance - amt) * 100) / 100;
    return { ok: true, nextBalance: next, delta: -amt };
  }

  return {
    ok: true,
    nextBalance: amt,
    delta: Math.round((amt - params.currentBalance) * 100) / 100,
  };
}

export function validateNewPoolUpi(params: {
  vpa: string;
  payeeName: string;
  bankName: string;
  existingPool: PoolUpiAccount[];
}): { valid: boolean; error?: string } {
  const vpa = params.vpa.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,}@[a-z0-9]{2,}$/i.test(vpa)) {
    return { valid: false, error: 'Enter a valid UPI ID (e.g. handle@fam or name@okicici).' };
  }
  if (params.existingPool.some((p) => p.vpa.toLowerCase() === vpa)) {
    return { valid: false, error: 'This UPI ID is already in the pool.' };
  }
  if (params.payeeName.trim().length < 2) {
    return { valid: false, error: 'Payee/Node label must be at least 2 characters.' };
  }
  if (params.bankName.trim().length < 2) {
    return { valid: false, error: 'Bank/Pool name is required.' };
  }
  return { valid: true };
}

export function computeAdminStats(params: {
  users: AdminUserRecord[];
  orders: AdminOrderRequest[];
  withdrawals?: AdminWithdrawalRequest[];
  pool: PoolUpiAccount[];
}) {
  const pendingOrders = params.orders.filter((o) => o.status === 'pending').length;
  const acceptedOrders = params.orders.filter((o) => o.status === 'accepted').length;
  const pendingWithdrawals = (params.withdrawals ?? []).filter((w) => w.status === 'pending').length;
  const acceptedWithdrawals = (params.withdrawals ?? []).filter((w) => w.status === 'accepted').length;
  const acceptedOrdersList = params.orders.filter((o) => o.status === 'accepted');
  const acceptedVolumeInr = acceptedOrdersList.reduce(
    (sum, o) => sum + o.order.totalPayableInr,
    0
  );
  const feeRevenueInr = acceptedOrdersList.reduce(
    (sum, o) => sum + (o.order.platformFeeInr ?? 0),
    0
  );
  const commissionPaidInr = acceptedOrdersList.reduce(
    (sum, o) => sum + (o.order.commissionInr ?? Math.round(o.order.amount * 0.037 * 100) / 100),
    0
  );
  const activeUsers = params.users.filter((u) => u.accountStatus === 'active').length;
  const restrictedUsers = params.users.filter((u) => u.accountStatus !== 'active').length;
  const activePoolUpis = params.pool.filter((p) => p.active).length;

  return {
    pendingOrders,
    acceptedOrders,
    pendingWithdrawals,
    acceptedWithdrawals,
    acceptedVolumeInr: Math.round(acceptedVolumeInr * 100) / 100,
    feeRevenueInr: Math.round(feeRevenueInr * 100) / 100,
    commissionPaidInr: Math.round(commissionPaidInr * 100) / 100,
    activeUsers,
    restrictedUsers,
    activePoolUpis,
    totalPoolUpis: params.pool.length,
  };
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function extractIndianMobile10(rawPhone: string): string | null {
  const digits = normalizePhoneDigits(rawPhone);
  const candidate = digits.length === 12 && digits.startsWith('91')
    ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0')
    ? digits.slice(1)
    : digits;
  if (/^[6-9]\d{9}$/.test(candidate)) {
    return candidate;
  }
  return null;
}

export function formatIndianMobile(digits10: string): string {
  const clean = extractIndianMobile10(digits10);
  if (!clean) return digits10.trim();
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function filterAdminUsers(
  users: AdminUserRecord[],
  searchQuery: string,
  statusFilter: 'all' | UserAccountStatus = 'all'
): AdminUserRecord[] {
  const q = searchQuery.trim().toLowerCase();
  const qDigits = normalizePhoneDigits(q);

  return users.filter((u) => {
    if (statusFilter !== 'all' && u.accountStatus !== statusFilter) {
      return false;
    }
    if (!q) return true;

    const phoneDigits = normalizePhoneDigits(u.phone);
    const phoneMatched =
      u.phone.toLowerCase().includes(q) ||
      (qDigits.length >= 2 && phoneDigits.includes(qDigits));

    return (
      u.email.toLowerCase().includes(q) ||
      phoneMatched ||
      u.name.toLowerCase().includes(q) ||
      u.upiId.toLowerCase().includes(q) ||
      u.ipAddress.toLowerCase().includes(q) ||
      u.locationLabel.toLowerCase().includes(q)
    );
  });
}

export function buildBlockToggleUpdate(user: Pick<AdminUserRecord, 'accountStatus'>): {
  nextBlocked: boolean;
  updates: Partial<AdminUserRecord>;
  auditAction: string;
} {
  if (user.accountStatus === 'blocked') {
    return {
      nextBlocked: false,
      updates: {
        accountStatus: 'active',
        walletFrozen: false,
        statusReason: undefined,
      },
      auditAction: 'Unblocked user account & restored wallet access',
    };
  }

  return {
    nextBlocked: true,
    updates: {
      accountStatus: 'blocked',
      walletFrozen: true,
      statusReason: RESTRICTED_ACCOUNT_MESSAGE,
    },
    auditAction: 'Blocked user account & froze wallet',
  };
}
