import type { InvestmentPlan } from '../types/bropay';

export type LiveOrderSide = 'BUY' | 'SELL' | 'SIP';
export type LiveOrderFilter = 'ALL' | LiveOrderSide;
export type OrderCurrencyType = 'INR' | 'USDT';
export type OrderCurrencyFilter = 'ALL' | OrderCurrencyType;

export const ORDER_COMMISSION_PCT = 3.7;
export const USDT_ORDER_COMMISSION_PCT = 1.7;
export const USDT_BOOST_EXTRA_PCT = 1.3;
export const USDT_BOOSTED_COMMISSION_PCT = 3.0;
export const USDT_CASH_BONUS_STEP_INR = 500;
export const USDT_CASH_BONUS_PER_STEP_INR = 5;
export const PLATFORM_FEE_PCT = 0;
export const USDT_MARKET_PRICE_INR = 87;
export const USDT_DISCOUNT_INR = 3;
export const DEFAULT_USDT_MARKET_PRICE_INR = USDT_MARKET_PRICE_INR;
export const DEFAULT_USDT_BUY_RATE_INR = USDT_MARKET_PRICE_INR - USDT_DISCOUNT_INR;
export const DEFAULT_USDT_SELL_RATE_INR = USDT_MARKET_PRICE_INR;
export const DEFAULT_MIN_USDT_ORDER_QTY = 5;
export const DEFAULT_MAX_USDT_ORDER_QTY = 1000;

export type UsdtNetwork = 'TRC20' | 'BEP20' | 'ERC20';
export const ALL_USDT_NETWORKS: UsdtNetwork[] = ['TRC20', 'BEP20', 'ERC20'];

export interface UsdtNetworkOption {
  id: UsdtNetwork;
  label: string;
  name: string;
  chainLabel: string;
  chainName: string;
  feeInr: number;
  confirmations: string;
  etaLabel: string;
  treasuryAddress: string;
}

export const USDT_NETWORK_OPTIONS: UsdtNetworkOption[] = [
  {
    id: 'TRC20',
    label: 'TRC20',
    name: 'TRC20 (Tron)',
    chainLabel: 'TRON Mainnet',
    chainName: 'TRON Mainnet',
    feeInr: 0,
    confirmations: '1 block (~3 sec)',
    etaLabel: 'Instant · ₹0 Gas Covered',
    treasuryAddress: 'TBroPayVault9xK4mN2pQ7wR8vT3yL6zM1uC',
  },
  {
    id: 'BEP20',
    label: 'BEP20',
    name: 'BEP20 (BSC)',
    chainLabel: 'BNB Smart Chain',
    chainName: 'BNB Smart Chain',
    feeInr: 0,
    confirmations: '3 blocks (~9 sec)',
    etaLabel: 'Fast · ₹0 Gas Covered',
    treasuryAddress: '0x7B90BroPayVaultB5C891e4aF02c3d8E92f41A',
  },
  {
    id: 'ERC20',
    label: 'ERC20',
    name: 'ERC20',
    chainLabel: 'Ethereum Mainnet',
    chainName: 'Ethereum Mainnet',
    feeInr: 0,
    confirmations: '12 blocks (~2 min)',
    etaLabel: 'Institutional · ₹0 Gas Covered',
    treasuryAddress: '0x9E42BroPayVaultE72C19d8F4b5a6E30c84D',
  },
];

export const ORDER_QR_VALIDITY_SECONDS = 300;

export interface OrderFeeBreakdown {
  baseAmountInr: number;
  platformFeePct: number;
  platformFeeInr: number;
  commissionPct: number;
  commissionInr: number;
  pointDiscountInr: number;
  totalPayableInr: number;
}

export interface UsdtBuyQuote {
  usdtQty: number;
  marketRateInr: number;
  discountInr: number;
  discountedBuyRateInr: number;
  subtotalInr: number;
  savingsInr: number;
  platformFeePct: number;
  platformFeeInr: number;
  commissionPct: number;
  commissionInr: number;
  cashBonusInr: number;
  pointDiscountInr: number;
  totalPayableInr: number;
}

export interface UsdtInternalSwapQuote {
  usdtQty: number;
  swapRateInr: number;
  sellRateInr: number;
  totalPayableInr: number;
  commissionInr: number;
  cashBonusInr: number;
  pointDiscountInr: number;
}

export interface UsdtSellQuote {
  usdtQty: number;
  sellRateInr: number;
  grossInr: number;
  feeInr: number;
  netReceiveInr: number;
}

export interface LiveOrder {
  id: string;
  orderCode: string;
  orderType: OrderCurrencyType;
  planId: string;
  planName: string;
  shortName: string;
  category: string;
  side: LiveOrderSide;
  amount: number;
  platformFeeInr: number;
  pointDiscountInr?: number;
  commissionPct?: number;
  commissionInr?: number;
  cashBonusInr?: number;
  totalPayableInr: number;
  usdtQty?: number;
  usdtMarketRateInr?: number;
  usdtBuyRateInr?: number;
  network?: UsdtNetwork;
  custodyAddress?: string;
  roiPct: number;
  traderHandle: string;
  ageSeconds: number;
}

export const ORDER_WINDOW_SIZE = 10;

export interface OrderFeedConfig {
  visibleOrderCount: number;
  minOrderAmountInr: number;
  maxOrderAmountInr: number;
  pointDiscountEnabled?: boolean;
  usdtMarketRateInr?: number;
  usdtBuyRateInr?: number;
  usdtSellRateInr?: number;
  minUsdtOrderQty?: number;
  maxUsdtOrderQty?: number;
  usdtOrdersEnabled?: boolean;
  usdtEnabledNetworks?: UsdtNetwork[];
}

export interface SanitizedOrderFeedConfig extends OrderFeedConfig {
  visibleOrderCount: number;
  minOrderAmountInr: number;
  maxOrderAmountInr: number;
  pointDiscountEnabled: boolean;
  usdtMarketRateInr: number;
  usdtBuyRateInr: number;
  usdtSellRateInr: number;
  minUsdtOrderQty: number;
  maxUsdtOrderQty: number;
  usdtOrdersEnabled: boolean;
  usdtEnabledNetworks: UsdtNetwork[];
}

export const DEFAULT_ORDER_FEED_CONFIG: SanitizedOrderFeedConfig = {
  visibleOrderCount: ORDER_WINDOW_SIZE,
  minOrderAmountInr: 500,
  maxOrderAmountInr: 125000,
  pointDiscountEnabled: false,
  usdtMarketRateInr: USDT_MARKET_PRICE_INR,
  usdtBuyRateInr: USDT_MARKET_PRICE_INR - USDT_DISCOUNT_INR,
  usdtSellRateInr: USDT_MARKET_PRICE_INR,
  minUsdtOrderQty: DEFAULT_MIN_USDT_ORDER_QTY,
  maxUsdtOrderQty: DEFAULT_MAX_USDT_ORDER_QTY,
  usdtOrdersEnabled: true,
  usdtEnabledNetworks: [...ALL_USDT_NETWORKS],
};

export function sanitizeOrderFeedConfig(
  input?: Partial<OrderFeedConfig> | null
): SanitizedOrderFeedConfig {
  const rawCount = Number(input?.visibleOrderCount);
  const visibleOrderCount = Number.isFinite(rawCount)
    ? Math.max(1, Math.min(30, Math.round(rawCount)))
    : DEFAULT_ORDER_FEED_CONFIG.visibleOrderCount;

  const rawMin = Number(input?.minOrderAmountInr);
  const minOrderAmountInr = Number.isFinite(rawMin)
    ? Math.max(100, Math.min(500000, Math.round(rawMin)))
    : DEFAULT_ORDER_FEED_CONFIG.minOrderAmountInr;

  const rawMax = Number(input?.maxOrderAmountInr);
  const maxCandidate = Number.isFinite(rawMax)
    ? Math.max(100, Math.min(1000000, Math.round(rawMax)))
    : DEFAULT_ORDER_FEED_CONFIG.maxOrderAmountInr;
  const maxOrderAmountInr = Math.max(minOrderAmountInr, maxCandidate);

  const pointDiscountEnabled = Boolean(input?.pointDiscountEnabled);

  const rawMarket = Number(input?.usdtMarketRateInr);
  const usdtMarketRateInr =
    Number.isFinite(rawMarket) && rawMarket >= 1
      ? Math.round(Math.min(10000, rawMarket) * 100) / 100
      : USDT_MARKET_PRICE_INR;

  const rawSell = Number(input?.usdtSellRateInr);
  const usdtSellRateInr =
    Number.isFinite(rawSell) && rawSell >= 1
      ? Math.round(Math.min(10000, rawSell) * 100) / 100
      : usdtMarketRateInr;

  const defaultBuyRate = Math.max(1, usdtMarketRateInr - USDT_DISCOUNT_INR);
  const rawBuy = Number(input?.usdtBuyRateInr);
  const buyCandidate =
    Number.isFinite(rawBuy) && rawBuy >= 1
      ? Math.round(Math.min(10000, rawBuy) * 100) / 100
      : defaultBuyRate;
  const usdtBuyRateInr = Math.min(buyCandidate, usdtSellRateInr, usdtMarketRateInr);

  const rawMinUsdt = Number(input?.minUsdtOrderQty);
  const minUsdtOrderQty = Number.isFinite(rawMinUsdt)
    ? Math.max(1, Math.min(100000, Math.round(rawMinUsdt)))
    : DEFAULT_MIN_USDT_ORDER_QTY;

  const rawMaxUsdt = Number(input?.maxUsdtOrderQty);
  const maxUsdtCandidate = Number.isFinite(rawMaxUsdt)
    ? Math.max(1, Math.min(100000, Math.round(rawMaxUsdt)))
    : DEFAULT_MAX_USDT_ORDER_QTY;
  const maxUsdtOrderQty = Math.max(minUsdtOrderQty, maxUsdtCandidate);

  const usdtOrdersEnabled =
    input?.usdtOrdersEnabled !== undefined ? Boolean(input.usdtOrdersEnabled) : true;

  const rawNets = Array.isArray(input?.usdtEnabledNetworks)
    ? Array.from(
        new Set(
          input.usdtEnabledNetworks.filter((n): n is UsdtNetwork =>
            ALL_USDT_NETWORKS.includes(n as UsdtNetwork)
          )
        )
      )
    : [];
  const usdtEnabledNetworks =
    rawNets.length > 0 ? rawNets : [...ALL_USDT_NETWORKS];

  return {
    visibleOrderCount,
    minOrderAmountInr,
    maxOrderAmountInr,
    pointDiscountEnabled,
    usdtMarketRateInr,
    usdtBuyRateInr,
    usdtSellRateInr,
    minUsdtOrderQty,
    maxUsdtOrderQty,
    usdtOrdersEnabled,
    usdtEnabledNetworks,
  };
}

const TRADER_HANDLES = [
  '@desk.alpha',
  '@node.west',
  '@pool.south',
  '@desk.prime',
  '@node.east',
  '@pool.north',
  '@desk.vault',
  '@node.central',
  '@pool.express',
  '@desk.liquid',
  '@node.apex',
  '@pool.core',
];

const AMOUNT_TIERS = [
  547, 795, 1183, 1846, 2379, 3412, 4895, 6738, 9145, 12863, 17492, 24318, 36847, 54219, 78634, 112495,
];

const USDT_QTY_TIERS = [10, 25, 40, 50, 75, 100, 150, 250, 400, 500, 750];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateUsdtOrderCashBonus(amountInr: number): number {
  if (!Number.isFinite(amountInr) || amountInr < USDT_CASH_BONUS_STEP_INR) {
    return 0;
  }
  return Math.floor(amountInr / USDT_CASH_BONUS_STEP_INR) * USDT_CASH_BONUS_PER_STEP_INR;
}

export function computePointSystemDiscount(
  amountInr: number,
  seedKey: string,
  enabled: boolean
): number {
  if (!enabled || !Number.isFinite(amountInr) || amountInr <= 1) {
    return 0;
  }
  let hash = Math.round(amountInr * 100);
  for (let i = 0; i < seedKey.length; i += 1) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) | 0;
  }
  // Produces ₹0.01 to ₹0.10 discount (so e.g. ₹795 becomes ₹794.90–₹794.99)
  const paise = (Math.abs(hash) % 10) + 1;
  return paise / 100;
}

export function calculateOrderFeeBreakdown(
  baseInr: number,
  options?: { pointDiscountEnabled?: boolean; seedKey?: string; commissionPct?: number } | number
): OrderFeeBreakdown {
  const safeBase = Number.isFinite(baseInr) && baseInr > 0 ? round2(baseInr) : 0;
  const resolvedOpts =
    typeof options === 'object' && options !== null ? options : {};
  const pointDiscountInr = computePointSystemDiscount(
    safeBase,
    resolvedOpts.seedKey ?? String(safeBase),
    Boolean(resolvedOpts.pointDiscountEnabled)
  );
  const commissionPct = resolvedOpts.commissionPct ?? ORDER_COMMISSION_PCT;
  const commissionInr = round2(safeBase * (commissionPct / 100));
  const totalPayableInr =
    safeBase > 0 ? round2(Math.max(1, safeBase - pointDiscountInr)) : 0;
  return {
    baseAmountInr: safeBase,
    platformFeePct: 0,
    platformFeeInr: 0,
    commissionPct,
    commissionInr,
    pointDiscountInr,
    totalPayableInr,
  };
}

export function calculateUsdtBuyQuote(params: {
  usdtQty: number;
  marketRateInr?: number;
  buyRateInr?: number;
  discountInr?: number;
  pointDiscountEnabled?: boolean;
  seedKey?: string;
}): UsdtBuyQuote {
  const marketRateInr = params.marketRateInr ?? USDT_MARKET_PRICE_INR;
  const computedBuy =
    params.buyRateInr !== undefined && Number.isFinite(params.buyRateInr) && params.buyRateInr >= 1
      ? round2(Math.min(params.buyRateInr, marketRateInr))
      : round2(Math.max(1, marketRateInr - (params.discountInr ?? USDT_DISCOUNT_INR)));
  const discountInr = round2(Math.max(0, marketRateInr - computedBuy));
  const safeQty =
    Number.isFinite(params.usdtQty) && params.usdtQty > 0
      ? round2(params.usdtQty)
      : 0;
  const discountedBuyRateInr = computedBuy;
  const subtotalInr = round2(safeQty * discountedBuyRateInr);
  const savingsInr = round2(safeQty * discountInr);
  const breakdown = calculateOrderFeeBreakdown(subtotalInr, {
    pointDiscountEnabled: params.pointDiscountEnabled,
    seedKey: params.seedKey ?? `usdt-${safeQty}`,
    commissionPct: USDT_ORDER_COMMISSION_PCT,
  });
  const cashBonusInr = calculateUsdtOrderCashBonus(subtotalInr);

  return {
    usdtQty: safeQty,
    marketRateInr,
    discountInr,
    discountedBuyRateInr,
    subtotalInr,
    savingsInr,
    platformFeePct: 0,
    platformFeeInr: 0,
    commissionPct: breakdown.commissionPct,
    commissionInr: breakdown.commissionInr,
    cashBonusInr,
    pointDiscountInr: breakdown.pointDiscountInr,
    totalPayableInr: breakdown.totalPayableInr,
  };
}

/**
 * Zero-arbitrage internal wallet swap (INR Wallet -> USDT Wallet).
 * Ensures INR -> USDT -> INR round-trip can NEVER mint free money.
 */
export function calculateInternalUsdtSwapQuote(params: {
  usdtQty: number;
  marketRateInr?: number;
  sellRateInr?: number;
}): UsdtInternalSwapQuote {
  const safeQty =
    Number.isFinite(params.usdtQty) && params.usdtQty > 0
      ? round2(params.usdtQty)
      : 0;
  const market =
    params.marketRateInr !== undefined && Number.isFinite(params.marketRateInr) && params.marketRateInr >= 1
      ? round2(params.marketRateInr)
      : USDT_MARKET_PRICE_INR;
  const sell =
    params.sellRateInr !== undefined && Number.isFinite(params.sellRateInr) && params.sellRateInr >= 1
      ? round2(params.sellRateInr)
      : market;
  const swapRateInr = Math.max(market, sell);
  const totalPayableInr = round2(safeQty * swapRateInr);

  return {
    usdtQty: safeQty,
    swapRateInr,
    sellRateInr: sell,
    totalPayableInr,
    commissionInr: 0,
    cashBonusInr: 0,
    pointDiscountInr: 0,
  };
}

export function calculateUsdtSellQuote(params: {
  usdtQty: number;
  sellRateInr?: number;
}): UsdtSellQuote {
  const sellRateInr = params.sellRateInr ?? USDT_MARKET_PRICE_INR;
  const safeQty =
    Number.isFinite(params.usdtQty) && params.usdtQty > 0
      ? round2(params.usdtQty)
      : 0;
  const grossInr = round2(safeQty * sellRateInr);
  return {
    usdtQty: safeQty,
    sellRateInr,
    grossInr,
    feeInr: 0,
    netReceiveInr: grossInr,
  };
}

export function validateUsdtTransfer(params: {
  usdtQty: number;
  availableUsdtBalance: number;
  network: UsdtNetwork;
  toAddress: string;
}): {
  ok: boolean;
  cleanAddress: string;
  cleanQty: number;
  error?: string;
} {
  const cleanQty =
    Number.isFinite(params.usdtQty) && params.usdtQty > 0 ? round2(params.usdtQty) : 0;
  const cleanAddress = params.toAddress.trim();

  if (cleanQty <= 0) {
    return {
      ok: false,
      cleanAddress,
      cleanQty,
      error: 'Enter a valid USDT amount greater than 0.',
    };
  }
  if (cleanQty > round2(Math.max(0, params.availableUsdtBalance))) {
    return {
      ok: false,
      cleanAddress,
      cleanQty,
      error: `Insufficient BroPay USDT balance (${params.availableUsdtBalance.toFixed(2)} USDT available).`,
    };
  }
  if (params.network === 'TRC20') {
    if (!/^T[a-zA-Z0-9]{25,40}$/.test(cleanAddress)) {
      return {
        ok: false,
        cleanAddress,
        cleanQty,
        error: 'Enter a valid TRC20 wallet address starting with T (34 characters).',
      };
    }
  } else if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddress)) {
    return {
      ok: false,
      cleanAddress,
      cleanQty,
      error: `Enter a valid ${params.network} address starting with 0x (42 characters).`,
    };
  }

  return {
    ok: true,
    cleanAddress,
    cleanQty,
  };
}

export function calculateQrExpiryRemaining(
  expiresAtMs: number,
  nowMs: number = Date.now()
): number {
  if (!Number.isFinite(expiresAtMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
}

export function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function isDuplicateUtr(
  utr: string,
  existingOrders: Array<{ utr?: string; status?: string }>,
  existingTransactions: Array<{ utr?: string; status?: string }> = []
): boolean {
  const clean = utr.trim();
  if (!clean) return false;
  const orderConflict = existingOrders.some(
    (o) => (o.utr ?? '').trim() === clean && o.status !== 'rejected'
  );
  if (orderConflict) return true;
  return existingTransactions.some(
    (t) => (t.utr ?? '').trim() === clean && t.status !== 'failed'
  );
}

export function calculatePrincipalPlusRewardCredit(params: {
  orderType: OrderCurrencyType;
  orderAmountInr: number;
  tradingRewardInr: number;
  firstBuyBonusInr: number;
}): {
  principalCreditInr: number;
  rewardCreditInr: number;
  totalWalletCreditInr: number;
} {
  const rewardCreditInr = round2(Math.max(0, params.tradingRewardInr) + Math.max(0, params.firstBuyBonusInr));
  const principalCreditInr =
    params.orderType === 'INR' && Number.isFinite(params.orderAmountInr) && params.orderAmountInr > 0
      ? round2(params.orderAmountInr)
      : 0;
  return {
    principalCreditInr,
    rewardCreditInr,
    totalWalletCreditInr: round2(principalCreditInr + rewardCreditInr),
  };
}

export function applyPointSystemToOrder(
  order: LiveOrder,
  pointDiscountEnabled: boolean = false
): LiveOrder {
  const isUsdt = order.orderType === 'USDT';
  const breakdown = calculateOrderFeeBreakdown(order.amount, {
    pointDiscountEnabled,
    seedKey: order.orderCode || order.id,
    commissionPct: isUsdt ? USDT_ORDER_COMMISSION_PCT : ORDER_COMMISSION_PCT,
  });
  return {
    ...order,
    platformFeeInr: 0,
    pointDiscountInr: breakdown.pointDiscountInr,
    commissionPct: breakdown.commissionPct,
    commissionInr: breakdown.commissionInr,
    cashBonusInr: isUsdt ? calculateUsdtOrderCashBonus(order.amount) : 0,
    totalPayableInr: breakdown.totalPayableInr,
  };
}

export function generateLiveOrder(
  seq: number,
  plans: InvestmentPlan[],
  seedFloat: number = Math.random(),
  config?: Partial<OrderFeedConfig>,
  forceOrderType?: OrderCurrencyType
): LiveOrder {
  const cfg = sanitizeOrderFeedConfig(config);
  const safePlans = plans.length > 0 ? plans : [];
  const handle =
    TRADER_HANDLES[(seq * 3 + Math.floor(seedFloat * 17)) % TRADER_HANDLES.length];
  const codeNum = 1000 + ((seq * 137 + Math.floor(seedFloat * 8999)) % 9000);
  const orderCode = `ORD-${codeNum}`;

  const isUsdtOrder =
    forceOrderType === 'USDT'
      ? true
      : forceOrderType === 'INR' || !cfg.usdtOrdersEnabled
      ? false
      : (seq * 5 + Math.floor(seedFloat * 13)) % 5 < 2;

  if (isUsdtOrder) {
    const marketRate = cfg.usdtMarketRateInr ?? USDT_MARKET_PRICE_INR;
    const buyRate = cfg.usdtBuyRateInr ?? Math.max(1, marketRate - USDT_DISCOUNT_INR);
    const matchingTiers = USDT_QTY_TIERS.filter((qty) => {
      if (qty < cfg.minUsdtOrderQty || qty > cfg.maxUsdtOrderQty) return false;
      const sub = qty * buyRate;
      return sub >= cfg.minOrderAmountInr && sub <= cfg.maxOrderAmountInr;
    });

    let usdtQty: number;
    if (matchingTiers.length > 0) {
      usdtQty =
        matchingTiers[(seq * 3 + Math.floor(seedFloat * 23)) % matchingTiers.length];
    } else {
      const inrMinQty = Math.ceil(cfg.minOrderAmountInr / buyRate);
      const inrMaxQty = Math.floor(cfg.maxOrderAmountInr / buyRate);
      const minQty = Math.max(cfg.minUsdtOrderQty, inrMinQty <= cfg.maxUsdtOrderQty ? inrMinQty : cfg.minUsdtOrderQty);
      const maxQty = Math.min(cfg.maxUsdtOrderQty, Math.max(minQty, inrMaxQty));
      const boundedMax = Math.max(minQty, maxQty);
      const span = Math.max(0, boundedMax - minQty);
      usdtQty = minQty + Math.floor(seedFloat * (span + 0.99));
    }

    const quote = calculateUsdtBuyQuote({
      usdtQty,
      marketRateInr: marketRate,
      buyRateInr: buyRate,
      pointDiscountEnabled: cfg.pointDiscountEnabled,
      seedKey: orderCode,
    });
    const enabledNetOptions = USDT_NETWORK_OPTIONS.filter((n) =>
      cfg.usdtEnabledNetworks.includes(n.id)
    );
    const netPool = enabledNetOptions.length > 0 ? enabledNetOptions : USDT_NETWORK_OPTIONS;
    const networkChoice = netPool[seq % netPool.length];
    const discountLabel = quote.discountInr.toFixed(2).replace(/\.00$/, '');
    return {
      id: `ord-${seq}-${codeNum}`,
      orderCode,
      orderType: 'USDT',
      planId: 'plan-usdt-buy',
      planName: `USDT Buy (${usdtQty} USDT · ₹${discountLabel}/USDT Off)`,
      shortName: `${usdtQty} USDT`,
      category: 'USDT',
      side: 'BUY',
      amount: quote.subtotalInr,
      platformFeeInr: 0,
      pointDiscountInr: quote.pointDiscountInr,
      commissionPct: quote.commissionPct,
      commissionInr: quote.commissionInr,
      cashBonusInr: quote.cashBonusInr,
      totalPayableInr: quote.totalPayableInr,
      usdtQty: quote.usdtQty,
      usdtMarketRateInr: quote.marketRateInr,
      usdtBuyRateInr: quote.discountedBuyRateInr,
      network: networkChoice.id,
      roiPct: 0,
      traderHandle: handle,
      ageSeconds: 0,
    };
  }

  const planIdx = Math.floor(seedFloat * 997 + seq) % Math.max(1, safePlans.length);
  const plan = safePlans[planIdx] ?? {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    shortName: 'Prime Yield',
    category: 'Fixed Yield',
    roiPct: 11.4,
    minAmount: 1000,
  };

  const sideRoll = (seq * 7 + Math.floor(seedFloat * 100)) % 20;
  const side: LiveOrderSide = sideRoll < 11 ? 'BUY' : sideRoll < 16 ? 'SELL' : 'SIP';

  const matchingInrTiers = AMOUNT_TIERS.filter(
    (amt) => amt >= cfg.minOrderAmountInr && amt <= cfg.maxOrderAmountInr
  );

  // Random integer offset (not forced to multiples of 10) so amounts look natural (e.g. 795, 1243, 2867)
  const fineJitter = ((Math.floor(seedFloat * 997) + seq * 37) % 489) + 1;

  let rawAmount: number;
  if (
    !config &&
    cfg.minOrderAmountInr === DEFAULT_ORDER_FEED_CONFIG.minOrderAmountInr &&
    cfg.maxOrderAmountInr === DEFAULT_ORDER_FEED_CONFIG.maxOrderAmountInr
  ) {
    const baseTier =
      AMOUNT_TIERS[(seq * 5 + Math.floor(seedFloat * 31)) % AMOUNT_TIERS.length];
    rawAmount = Math.max(plan.minAmount ?? 500, baseTier + fineJitter);
  } else if (matchingInrTiers.length > 0) {
    const baseTier =
      matchingInrTiers[(seq * 5 + Math.floor(seedFloat * 31)) % matchingInrTiers.length];
    const maxStep = Math.max(0, cfg.maxOrderAmountInr - baseTier);
    const variance = Math.min(maxStep, fineJitter);
    rawAmount = Math.max(
      cfg.minOrderAmountInr,
      Math.min(cfg.maxOrderAmountInr, baseTier + variance)
    );
  } else {
    const span = Math.max(0, cfg.maxOrderAmountInr - cfg.minOrderAmountInr);
    const offset = Math.round(seedFloat * span);
    rawAmount = Math.max(
      cfg.minOrderAmountInr,
      Math.min(cfg.maxOrderAmountInr, cfg.minOrderAmountInr + offset)
    );
  }

  const amount = Math.round(
    Math.max(cfg.minOrderAmountInr, Math.min(cfg.maxOrderAmountInr, rawAmount))
  );
  const breakdown = calculateOrderFeeBreakdown(amount, {
    pointDiscountEnabled: cfg.pointDiscountEnabled,
    seedKey: orderCode,
  });

  return {
    id: `ord-${seq}-${codeNum}`,
    orderCode,
    orderType: 'INR',
    planId: plan.id,
    planName: plan.name,
    shortName: plan.shortName,
    category: plan.category,
    side,
    amount: breakdown.baseAmountInr,
    platformFeeInr: 0,
    pointDiscountInr: breakdown.pointDiscountInr,
    commissionInr: breakdown.commissionInr,
    totalPayableInr: breakdown.totalPayableInr,
    roiPct: plan.roiPct,
    traderHandle: handle,
    ageSeconds: 0,
  };
}

export function createInitialLiveOrders(
  plans: InvestmentPlan[],
  count: number = ORDER_WINDOW_SIZE,
  config?: Partial<OrderFeedConfig>,
  forceOrderType?: OrderCurrencyType
): LiveOrder[] {
  const cfg = sanitizeOrderFeedConfig({ ...config, visibleOrderCount: count });
  if (forceOrderType === 'USDT' && !cfg.usdtOrdersEnabled) {
    return [];
  }
  const list: LiveOrder[] = [];
  for (let i = 0; i < cfg.visibleOrderCount; i++) {
    const seed = ((i * 37 + 13) % 97) / 97;
    const order = generateLiveOrder(i + 1, plans, seed, cfg, forceOrderType);
    list.push({ ...order, ageSeconds: i });
  }
  return list;
}

export function tickLiveOrderFeed(params: {
  currentOrders: LiveOrder[];
  plans: InvestmentPlan[];
  nextSeq: number;
  targetCount?: number;
  seedFloat?: number;
  config?: Partial<OrderFeedConfig>;
  forceOrderType?: OrderCurrencyType;
}): {
  orders: LiveOrder[];
  vanishedIds: string[];
  addedOrders: LiveOrder[];
  nextSeq: number;
} {
  const cfg = sanitizeOrderFeedConfig({
    ...params.config,
    visibleOrderCount:
      params.targetCount ?? params.config?.visibleOrderCount ?? ORDER_WINDOW_SIZE,
  });
  if (params.forceOrderType === 'USDT' && !cfg.usdtOrdersEnabled) {
    return {
      orders: [],
      vanishedIds: params.currentOrders.map((o) => o.id),
      addedOrders: [],
      nextSeq: params.nextSeq,
    };
  }
  const targetCount = cfg.visibleOrderCount;
  const seed = params.seedFloat ?? Math.random();
  const inBoundsExisting = params.currentOrders
    .filter((o) => {
      if (params.forceOrderType && o.orderType !== params.forceOrderType) return false;
      if (o.orderType === 'USDT') {
        if (!cfg.usdtOrdersEnabled) return false;
        const qty = o.usdtQty ?? 0;
        if (qty < cfg.minUsdtOrderQty || qty > cfg.maxUsdtOrderQty) {
          return false;
        }
        if (o.usdtBuyRateInr !== cfg.usdtBuyRateInr || o.usdtMarketRateInr !== cfg.usdtMarketRateInr) {
          return false;
        }
        if (o.network && !cfg.usdtEnabledNetworks.includes(o.network)) {
          return false;
        }
        return true;
      }
      if (o.amount < cfg.minOrderAmountInr || o.amount > cfg.maxOrderAmountInr) return false;
      return true;
    })
    .map((o) => ({
      ...applyPointSystemToOrder(o, cfg.pointDiscountEnabled),
      ageSeconds: o.ageSeconds + 1,
    }));

  // Each second: vanish 1-3 existing orders depending on window size
  const maxVanish =
    inBoundsExisting.length <= 1
      ? inBoundsExisting.length
      : inBoundsExisting.length <= 3
      ? 1
      : seed > 0.45
      ? 3
      : 2;
  const vanishIndices = new Set<number>();

  if (inBoundsExisting.length > 0 && maxVanish > 0) {
    vanishIndices.add(inBoundsExisting.length - 1);
    let cursor = 0;
    while (vanishIndices.size < maxVanish && cursor < inBoundsExisting.length) {
      const candidateIdx =
        inBoundsExisting.length > 3
          ? Math.max(
              1,
              Math.floor(
                (seed * 100 + cursor * 31 + params.nextSeq) %
                  (inBoundsExisting.length - 1)
              )
            )
          : cursor;
      vanishIndices.add(candidateIdx);
      cursor++;
    }
  }

  const vanishedIds: string[] = [];
  const surviving: LiveOrder[] = [];
  inBoundsExisting.forEach((order, idx) => {
    if (vanishIndices.has(idx)) {
      vanishedIds.push(order.id);
    } else {
      surviving.push(order);
    }
  });

  const needed = Math.max(0, targetCount - surviving.length);
  const addedOrders: LiveOrder[] = [];
  let seqCursor = params.nextSeq;

  for (let i = 0; i < needed; i++) {
    const itemSeed = ((seed * 1000 + i * 29 + seqCursor * 13) % 991) / 991;
    addedOrders.push(
      generateLiveOrder(seqCursor, params.plans, itemSeed, cfg, params.forceOrderType)
    );
    seqCursor++;
  }

  return {
    orders: [...addedOrders, ...surviving].slice(0, targetCount),
    vanishedIds,
    addedOrders,
    nextSeq: seqCursor,
  };
}

export function filterLiveOrders(
  orders: LiveOrder[],
  filter: LiveOrderFilter,
  currencyFilter: OrderCurrencyFilter = 'ALL'
): LiveOrder[] {
  return orders.filter((o) => {
    const sideMatch = filter === 'ALL' || o.side === filter;
    const currencyMatch = currencyFilter === 'ALL' || o.orderType === currencyFilter;
    return sideMatch && currencyMatch;
  });
}

export function computeLiveOrderStats(orders: LiveOrder[]): {
  visibleCount: number;
  totalVolume: number;
  buyCount: number;
  sellCount: number;
  sipCount: number;
  inrCount: number;
  usdtCount: number;
} {
  return orders.reduce(
    (acc, o) => {
      acc.visibleCount += 1;
      acc.totalVolume += o.amount;
      if (o.side === 'BUY') acc.buyCount += 1;
      else if (o.side === 'SELL') acc.sellCount += 1;
      else acc.sipCount += 1;
      if (o.orderType === 'USDT') acc.usdtCount += 1;
      else acc.inrCount += 1;
      return acc;
    },
    {
      visibleCount: 0,
      totalVolume: 0,
      buyCount: 0,
      sellCount: 0,
      sipCount: 0,
      inrCount: 0,
      usdtCount: 0,
    }
  );
}
