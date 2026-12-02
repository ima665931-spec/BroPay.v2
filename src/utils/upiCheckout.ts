import type { LiveOrder } from './orders';
import {
  ORDER_COMMISSION_PCT,
  USDT_DISCOUNT_INR,
  USDT_ORDER_COMMISSION_PCT,
  calculateOrderFeeBreakdown,
  calculateUsdtOrderCashBonus,
} from './orders';

export type UpiAppId =
  | 'phonepe'
  | 'paytm'
  | 'mobikwik'
  | 'freecharge'
  | 'navi'
  | 'airtel'
  | 'slice'
  | 'gpay'
  | 'bhim';

export interface UpiAppOption {
  id: UpiAppId;
  name: string;
  tagline: string;
  brandColor: string;
  androidPackage: string;
}

export interface PoolUpiAccount {
  id: string;
  vpa: string;
  payeeName: string;
  bankName: string;
  poolCode: string;
  active: boolean;
  dailyLimitInr: number;
  collectedInr: number;
  txnCount: number;
}

export interface OrderInstrumentDetails {
  instrumentCode: string;
  isinOrEscrowRef: string;
  clearingRail: string;
  settlementWindow: string;
  counterpartyDesk: string;
  merchantCategory: string;
  selectedUpiApp: string;
  orderSideLabel: string;
  baseAmountInr: number;
  platformFeeInr: number;
  commissionInr: number;
  cashBonusInr: number;
  pointDiscountInr: number;
  totalPayableInr: number;
}

export const UPI_APPS: UpiAppOption[] = [
  { id: 'phonepe', name: 'PhonePe', tagline: 'Instant UPI AutoPay', brandColor: '#5F259F', androidPackage: 'com.phonepe.app' },
  { id: 'paytm', name: 'Paytm', tagline: 'Paytm UPI & Bank', brandColor: '#00BAF2', androidPackage: 'net.one97.paytm' },
  { id: 'mobikwik', name: 'MobiKwik', tagline: 'ZIP & UPI Wallet', brandColor: '#0067FF', androidPackage: 'com.mobikwik_new' },
  { id: 'freecharge', name: 'Freecharge', tagline: 'Axis UPI Handle', brandColor: '#E3714D', androidPackage: 'com.freecharge.android' },
  { id: 'navi', name: 'Navi', tagline: 'Navi UPI Rewards', brandColor: '#2ED16C', androidPackage: 'com.naviapp' },
  { id: 'airtel', name: 'Airtel Payments', tagline: 'Airtel Thanks UPI', brandColor: '#E40000', androidPackage: 'com.myairtelapp' },
  { id: 'slice', name: 'Slice', tagline: 'Slice UPI Scan & Pay', brandColor: '#9333EA', androidPackage: 'indwin.c3.shareapp' },
  { id: 'gpay', name: 'Google Pay', tagline: 'Tez Shield Verified', brandColor: '#4285F4', androidPackage: 'com.google.android.apps.nbu.paisa.user' },
  { id: 'bhim', name: 'BHIM UPI', tagline: 'NPCI Direct Rail', brandColor: '#F97316', androidPackage: 'in.org.npci.upiapp' },
];

export const UPI_POOL: PoolUpiAccount[] = [
  {
    id: 'pool-1',
    vpa: 'saini777777@fam',
    payeeName: 'BroPay Treasury Node 01',
    bankName: 'FamPay Clearing Pool',
    poolCode: 'POOL-FAM-01',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-2',
    vpa: 'sainiking107@oksbi',
    payeeName: 'BroPay Treasury Node 02',
    bankName: 'SBI Clearing Pool',
    poolCode: 'POOL-SBI-02',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-3',
    vpa: 'rajubhai380@naviaxis',
    payeeName: 'BroPay Treasury Node 03',
    bankName: 'Navi Axis Treasury Pool',
    poolCode: 'POOL-AXIS-03',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-4',
    vpa: 'aaryanjangir@fam',
    payeeName: 'BroPay Treasury Node 04',
    bankName: 'FamPay Nodal Pool',
    poolCode: 'POOL-FAM-04',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-5',
    vpa: 'ajay0@fam',
    payeeName: 'BroPay Treasury Node 05',
    bankName: 'FamPay Escrow Pool',
    poolCode: 'POOL-FAM-05',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-6',
    vpa: '0910mahipal@fam',
    payeeName: 'BroPay Treasury Node 06',
    bankName: 'FamPay Settlement Pool',
    poolCode: 'POOL-FAM-06',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
  {
    id: 'pool-7',
    vpa: 'rajeshdhaka7600@okicici',
    payeeName: 'BroPay Treasury Node 07',
    bankName: 'ICICI Bank Escrow Pool',
    poolCode: 'POOL-ICICI-07',
    active: true,
    dailyLimitInr: 500000,
    collectedInr: 0,
    txnCount: 0,
  },
];

export function pickPoolUpi(
  orderCode: string,
  seedIndex?: number,
  poolList: PoolUpiAccount[] = UPI_POOL
): PoolUpiAccount {
  const activePool = poolList.filter((p) => p.active);
  const candidates = activePool.length > 0 ? activePool : poolList.length > 0 ? poolList : UPI_POOL;

  if (typeof seedIndex === 'number' && Number.isFinite(seedIndex) && seedIndex >= 0) {
    return candidates[Math.floor(seedIndex) % candidates.length];
  }
  const digits = orderCode.replace(/\D/g, '');
  const hash = digits
    ? Number.parseInt(digits, 10)
    : Array.from(orderCode).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return candidates[Math.abs(hash) % candidates.length];
}

export function buildUpiPaymentUri(params: {
  vpa: string;
  payeeName: string;
  amountInr: number;
  orderCode: string;
}): string {
  const exactAmount = Math.max(1, Math.round(params.amountInr * 100) / 100).toFixed(2);
  const query = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName,
    am: exactAmount,
    cu: 'INR',
    tn: `BroPay ${params.orderCode}`,
  });
  return `upi://pay?${query.toString()}`;
}

export function buildAndroidUpiIntentUri(params: {
  vpa: string;
  payeeName: string;
  amountInr: number;
  orderCode: string;
  androidPackage: string;
}): string {
  const exactAmount = Math.max(1, Math.round(params.amountInr * 100) / 100).toFixed(2);
  const query = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName,
    am: exactAmount,
    cu: 'INR',
    tn: `BroPay ${params.orderCode}`,
  });
  return `intent://pay?${query.toString()}#Intent;scheme=upi;package=${params.androidPackage};end`;
}

export function validateUtrNumber(rawUtr: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawUtr.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter the exact 12-digit UTR reference number from your UPI app.',
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'UTR must contain digits only (0-9) with no spaces or letters.',
    };
  }
  if (trimmed.length !== 12) {
    return {
      valid: false,
      normalized: trimmed,
      error: `UTR must be exactly 12 digits (currently ${trimmed.length} digits).`,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function validateCheckoutSubmission(params: {
  utr: string;
  receiptFileName?: string | null;
}): {
  valid: boolean;
  utrError?: string;
  receiptError?: string;
  normalizedUtr: string;
} {
  const utrCheck = validateUtrNumber(params.utr);
  const hasReceipt = Boolean(params.receiptFileName && params.receiptFileName.trim().length > 0);
  return {
    valid: utrCheck.valid && hasReceipt,
    utrError: utrCheck.error,
    receiptError: hasReceipt
      ? undefined
      : 'Please upload your transaction receipt screenshot or PDF before submitting.',
    normalizedUtr: utrCheck.normalized,
  };
}

export function buildInstrumentDetails(
  order: LiveOrder,
  selectedUpiApp: string,
  pointDiscountEnabled?: boolean,
  commissionPctOverride?: number
): OrderInstrumentDetails {
  const isUsdt = order.orderType === 'USDT';
  const codeDigits = order.orderCode.replace(/\D/g, '') || '4091';
  const usePointDiscount = pointDiscountEnabled ?? ((order.pointDiscountInr ?? 0) > 0);
  const effectivePct =
    commissionPctOverride ?? (isUsdt ? USDT_ORDER_COMMISSION_PCT : ORDER_COMMISSION_PCT);
  const breakdown = calculateOrderFeeBreakdown(order.amount, {
    pointDiscountEnabled: usePointDiscount,
    seedKey: order.orderCode || order.id,
    commissionPct: effectivePct,
  });
  const commissionInr =
    commissionPctOverride !== undefined
      ? Math.round(order.amount * (effectivePct / 100) * 100) / 100
      : order.commissionInr ?? breakdown.commissionInr;
  const cashBonusInr = isUsdt ? calculateUsdtOrderCashBonus(order.amount) : 0;
  const pointDiscountInr =
    pointDiscountEnabled === undefined
      ? order.pointDiscountInr ?? 0
      : breakdown.pointDiscountInr;
  const totalPayableInr =
    pointDiscountEnabled === undefined && order.platformFeeInr === 0
      ? order.totalPayableInr
      : breakdown.totalPayableInr;

  const usdtDiscount = Math.max(
    0,
    Math.round(((order.usdtMarketRateInr ?? 87) - (order.usdtBuyRateInr ?? 84)) * 100) / 100
  );

  return {
    instrumentCode: isUsdt
      ? `USDT-${order.network ?? 'TRC20'}-${codeDigits}`
      : `BP-${order.planId.toUpperCase().slice(0, 10)}-${codeDigits}`,
    isinOrEscrowRef: isUsdt
      ? `ESCROW-USDT-${order.network ?? 'TRC20'}-${codeDigits} (₹${usdtDiscount.toFixed(0)} Off Spot)`
      : `INE0BP${codeDigits}019 (Direct Treasury)`,
    clearingRail: isUsdt
      ? `NPCI UPI 2.0 · ${order.network ?? 'TRC20'} Vault Bridge`
      : 'NPCI UPI 2.0 · Instant Escrow Pool',
    settlementWindow: 'T+0 Atomic Credit (Post UTR Check)',
    counterpartyDesk: `${order.traderHandle} · BroPay Liquidity Node`,
    merchantCategory: isUsdt ? 'MCC 6051 · Digital Asset Desk' : 'MCC 6211 · Wealth Instrument',
    selectedUpiApp,
    orderSideLabel: isUsdt
      ? `USDT ${order.network ?? 'TRC20'} Buy (${order.usdtQty ?? 0} USDT @ ₹${(order.usdtBuyRateInr ?? 84).toFixed(2)})`
      : `${order.side} · ${order.planName} (${order.roiPct.toFixed(1)}% ROI)`,
    baseAmountInr: order.amount,
    platformFeeInr: 0,
    commissionInr,
    cashBonusInr,
    pointDiscountInr,
    totalPayableInr,
  };
}
