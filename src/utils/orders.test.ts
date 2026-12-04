import assert from 'node:assert/strict';
import test from 'node:test';
import { INVESTMENT_PLANS } from '../data/catalog';
import {
  ORDER_COMMISSION_PCT,
  ORDER_QR_VALIDITY_SECONDS,
  ORDER_WINDOW_SIZE,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  calculateInternalUsdtSwapQuote,
  calculateOrderFeeBreakdown,
  calculatePrincipalPlusRewardCredit,
  calculateQrExpiryRemaining,
  calculateUsdtBuyQuote,
  calculateUsdtOrderCashBonus,
  calculateUsdtSellQuote,
  computeLiveOrderStats,
  computePointSystemDiscount,
  createInitialLiveOrders,
  filterLiveOrders,
  formatMmSs,
  isDuplicateUtr,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  validateUsdtTransfer,
} from './orders';

test('calculateOrderFeeBreakdown charges 0% fee and computes 3.7% user commission', () => {
  assert.equal(PLATFORM_FEE_PCT, 0);
  assert.equal(ORDER_COMMISSION_PCT, 3.7);

  const quote = calculateOrderFeeBreakdown(1000);
  assert.equal(quote.baseAmountInr, 1000);
  assert.equal(quote.platformFeePct, 0);
  assert.equal(quote.platformFeeInr, 0);
  assert.equal(quote.commissionPct, 3.7);
  assert.equal(quote.commissionInr, 37);
  assert.equal(quote.pointDiscountInr, 0);
  assert.equal(quote.totalPayableInr, 1000);

  const oddQuote = calculateOrderFeeBreakdown(795);
  assert.equal(oddQuote.commissionInr, 29.42);
  assert.equal(oddQuote.totalPayableInr, 795);
});

test('Point System reduces paying amount by ₹0.01–₹0.10 when enabled (e.g. 795 -> 794.90–794.99)', () => {
  assert.equal(computePointSystemDiscount(795, 'ORD-7950', false), 0);

  const discount = computePointSystemDiscount(795, 'ORD-7950', true);
  assert.ok(discount >= 0.01 && discount <= 0.1, `Expected 0.01..0.10, got ${discount}`);

  const breakdown = calculateOrderFeeBreakdown(795, {
    pointDiscountEnabled: true,
    seedKey: 'ORD-7950',
  });
  assert.equal(breakdown.platformFeeInr, 0);
  assert.equal(breakdown.commissionInr, 29.42);
  assert.ok(
    breakdown.totalPayableInr >= 794.9 && breakdown.totalPayableInr <= 794.99,
    `Expected 794.90..794.99, got ${breakdown.totalPayableInr}`
  );
});

test('calculateUsdtBuyQuote prices USDT ₹3 below market with 1.7% commission and ₹5 per ₹500 cash bonus', () => {
  assert.equal(USDT_MARKET_PRICE_INR, 87);
  assert.equal(USDT_DISCOUNT_INR, 3);
  assert.equal(USDT_ORDER_COMMISSION_PCT, 1.7);

  assert.equal(calculateUsdtOrderCashBonus(499), 0);
  assert.equal(calculateUsdtOrderCashBonus(500), 5);
  assert.equal(calculateUsdtOrderCashBonus(1000), 10);
  assert.equal(calculateUsdtOrderCashBonus(4200), 40);

  const quote = calculateUsdtBuyQuote({ usdtQty: 50 });
  assert.equal(quote.marketRateInr, 87);
  assert.equal(quote.discountedBuyRateInr, 84);
  assert.equal(quote.subtotalInr, 4200);
  assert.equal(quote.savingsInr, 150);
  assert.equal(quote.platformFeeInr, 0);
  assert.equal(quote.commissionPct, 1.7);
  assert.equal(quote.commissionInr, 71.4);
  assert.equal(quote.cashBonusInr, 40);
  assert.equal(quote.totalPayableInr, 4200);

  const sellQuote = calculateUsdtSellQuote({ usdtQty: 50 });
  assert.equal(sellQuote.sellRateInr, 87);
  assert.equal(sellQuote.netReceiveInr, 4350);

  const pointQuote = calculateUsdtBuyQuote({
    usdtQty: 50,
    pointDiscountEnabled: true,
    seedKey: 'ORD-4200',
  });
  assert.ok(pointQuote.pointDiscountInr >= 0.01 && pointQuote.pointDiscountInr <= 0.1);
  assert.equal(
    pointQuote.totalPayableInr,
    Math.round((4200 - pointQuote.pointDiscountInr) * 100) / 100
  );
});

test('createInitialLiveOrders generates natural non-multiple-of-10 INR amounts with 0% fee', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS);
  assert.equal(initial.length, ORDER_WINDOW_SIZE);

  const uniqueIds = new Set(initial.map((o) => o.id));
  assert.equal(uniqueIds.size, ORDER_WINDOW_SIZE);

  const stats = computeLiveOrderStats(initial);
  assert.ok(stats.inrCount > 0, 'Expected INR orders in initial feed');
  assert.ok(stats.usdtCount > 0, 'Expected USDT orders in initial feed');
  assert.equal(stats.inrCount + stats.usdtCount, ORDER_WINDOW_SIZE);

  const inrOrders = initial.filter((o) => o.orderType === 'INR');
  assert.ok(
    inrOrders.some((o) => o.amount % 10 !== 0),
    'Expected INR order amounts not forced to multiples of 10'
  );

  for (const order of initial) {
    assert.equal(order.platformFeeInr, 0);
    assert.equal(order.totalPayableInr, order.amount);
    if (order.orderType === 'USDT') {
      assert.equal(order.side, 'BUY');
      assert.equal(
        order.usdtBuyRateInr,
        (order.usdtMarketRateInr ?? USDT_MARKET_PRICE_INR) - USDT_DISCOUNT_INR
      );
      assert.ok((order.usdtQty ?? 0) > 0);
    }
  }
});

test('tickLiveOrderFeed applies Point System discount across surviving and newly added orders', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS, 10);
  const tick1 = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INVESTMENT_PLANS,
    nextSeq: 11,
    targetCount: 10,
    seedFloat: 0.72,
    config: {
      visibleOrderCount: 10,
      minOrderAmountInr: 500,
      maxOrderAmountInr: 125000,
      pointDiscountEnabled: true,
    },
  });

  assert.equal(tick1.orders.length, 10);
  assert.ok(tick1.vanishedIds.length >= 2 && tick1.vanishedIds.length <= 3);
  assert.equal(tick1.addedOrders.length, tick1.vanishedIds.length);

  for (const ord of tick1.orders) {
    assert.equal(ord.platformFeeInr, 0);
    assert.ok((ord.pointDiscountInr ?? 0) >= 0.01 && (ord.pointDiscountInr ?? 0) <= 0.1);
    assert.equal(
      ord.totalPayableInr,
      Math.round((ord.amount - (ord.pointDiscountInr ?? 0)) * 100) / 100
    );
  }
});

test('filterLiveOrders filters by both side and orderType (INR / USDT)', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS, 10);
  const stats = computeLiveOrderStats(initial);

  const inrOnly = filterLiveOrders(initial, 'ALL', 'INR');
  assert.equal(inrOnly.length, stats.inrCount);
  assert.ok(inrOnly.every((o) => o.orderType === 'INR'));

  const usdtOnly = filterLiveOrders(initial, 'ALL', 'USDT');
  assert.equal(usdtOnly.length, stats.usdtCount);
  assert.ok(usdtOnly.every((o) => o.orderType === 'USDT' && o.side === 'BUY'));

  const buys = filterLiveOrders(initial, 'BUY', 'ALL');
  assert.equal(buys.length, stats.buyCount);
  assert.ok(buys.every((o) => o.side === 'BUY'));
});

test('createInitialLiveOrders and tickLiveOrderFeed obey admin count and amount range config', () => {
  const customCfg = {
    visibleOrderCount: 6,
    minOrderAmountInr: 2000,
    maxOrderAmountInr: 5000,
    pointDiscountEnabled: false,
  };
  const initial = createInitialLiveOrders(
    INVESTMENT_PLANS,
    customCfg.visibleOrderCount,
    customCfg
  );
  assert.equal(initial.length, 6);
  for (const ord of initial) {
    assert.ok(
      ord.amount >= customCfg.minOrderAmountInr && ord.amount <= customCfg.maxOrderAmountInr,
      `Order amount ${ord.amount} out of configured range`
    );
  }

  const ticked = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INVESTMENT_PLANS,
    nextSeq: 20,
    targetCount: customCfg.visibleOrderCount,
    config: customCfg,
  });
  assert.equal(ticked.orders.length, 6);
  for (const ord of ticked.orders) {
    assert.ok(
      ord.amount >= customCfg.minOrderAmountInr && ord.amount <= customCfg.maxOrderAmountInr,
      `Ticked order amount ${ord.amount} out of configured range`
    );
  }
});

test('createInitialLiveOrders and tickLiveOrderFeed respect forceOrderType INR and USDT', () => {
  const inrOnly = createInitialLiveOrders(
    INVESTMENT_PLANS,
    10,
    { visibleOrderCount: 10, minOrderAmountInr: 500, maxOrderAmountInr: 125000 },
    'INR'
  );
  assert.equal(inrOnly.length, 10);
  assert.ok(inrOnly.every((o) => o.orderType === 'INR'));

  const usdtOnly = createInitialLiveOrders(
    INVESTMENT_PLANS,
    6,
    { visibleOrderCount: 6, minOrderAmountInr: 500, maxOrderAmountInr: 125000 },
    'USDT'
  );
  assert.equal(usdtOnly.length, 6);
  assert.ok(usdtOnly.every((o) => o.orderType === 'USDT'));

  const tickedInr = tickLiveOrderFeed({
    currentOrders: inrOnly,
    plans: INVESTMENT_PLANS,
    nextSeq: 25,
    targetCount: 10,
    forceOrderType: 'INR',
  });
  assert.equal(tickedInr.orders.length, 10);
  assert.ok(tickedInr.orders.every((o) => o.orderType === 'INR'));
});

test('sanitizeOrderFeedConfig enforces daily USDT pricing bounds and prevents buy > sell arbitrage', () => {
  const clean = sanitizeOrderFeedConfig({
    visibleOrderCount: 12,
    minOrderAmountInr: 1000,
    maxOrderAmountInr: 50000,
    pointDiscountEnabled: true,
    usdtMarketRateInr: 90,
    usdtBuyRateInr: 92, // higher than sell/market -> must clamp down
    usdtSellRateInr: 89,
  });
  assert.equal(clean.usdtMarketRateInr, 90);
  assert.equal(clean.usdtSellRateInr, 89);
  assert.equal(clean.usdtBuyRateInr, 89);
});

test('calculateInternalUsdtSwapQuote prevents INR->USDT->INR infinite arbitrage loop', () => {
  const internalSwap = calculateInternalUsdtSwapQuote({
    usdtQty: 50,
    marketRateInr: 88,
    sellRateInr: 89,
  });
  assert.equal(internalSwap.swapRateInr, 89);
  assert.equal(internalSwap.totalPayableInr, 4450);
  assert.equal(internalSwap.commissionInr, 0);
  assert.equal(internalSwap.cashBonusInr, 0);

  const immediateSell = calculateUsdtSellQuote({
    usdtQty: 50,
    sellRateInr: 89,
  });
  assert.ok(
    immediateSell.netReceiveInr <= internalSwap.totalPayableInr,
    'Selling internally-swapped USDT back to INR must never yield arbitrage profit'
  );
});

test('calculatePrincipalPlusRewardCredit credits full INR order principal + rewards to withdrawable wallet', () => {
  const inrCredit = calculatePrincipalPlusRewardCredit({
    orderType: 'INR',
    orderAmountInr: 1560,
    tradingRewardInr: 57.72,
    firstBuyBonusInr: 30,
  });
  assert.equal(inrCredit.principalCreditInr, 1560);
  assert.equal(inrCredit.rewardCreditInr, 87.72);
  assert.equal(inrCredit.totalWalletCreditInr, 1647.72);

  const usdtCredit = calculatePrincipalPlusRewardCredit({
    orderType: 'USDT',
    orderAmountInr: 4200,
    tradingRewardInr: 111.4,
    firstBuyBonusInr: 0,
  });
  assert.equal(usdtCredit.principalCreditInr, 0);
  assert.equal(usdtCredit.totalWalletCreditInr, 111.4);
});

test('5-minute QR expiry timer, duplicate UTR guard, and USDT network options work as specified', () => {
  assert.equal(ORDER_QR_VALIDITY_SECONDS, 300);
  assert.equal(formatMmSs(300), '05:00');
  assert.equal(formatMmSs(65), '01:05');
  assert.equal(formatMmSs(0), '00:00');

  assert.equal(calculateQrExpiryRemaining(1000 + 300_000, 1000), 300);
  assert.equal(calculateQrExpiryRemaining(1000 + 125_000, 1000), 125);
  assert.equal(calculateQrExpiryRemaining(1000, 2000), 0);

  assert.equal(USDT_NETWORK_OPTIONS.length, 3);
  assert.ok(USDT_NETWORK_OPTIONS.some((n) => n.id === 'TRC20'));

  const existing = [{ utr: '412345678901', status: 'pending' }, { utr: '512345678902', status: 'rejected' }];
  assert.equal(isDuplicateUtr('412345678901', existing), true);
  assert.equal(isDuplicateUtr('512345678902', existing), false);
  assert.equal(isDuplicateUtr('912345678909', existing), false);
});

test('sanitizeOrderFeedConfig & tickLiveOrderFeed manage USDT order types, networks, and live rate updates', () => {
  const customCfg = sanitizeOrderFeedConfig({
    visibleOrderCount: 6,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
    usdtMarketRateInr: 89.25,
    usdtBuyRateInr: 85.45,
    usdtSellRateInr: 88.75,
    usdtOrdersEnabled: true,
    usdtEnabledNetworks: ['TRC20', 'ERC20'],
  });
  assert.equal(customCfg.usdtMarketRateInr, 89.25);
  assert.equal(customCfg.usdtBuyRateInr, 85.45);
  assert.equal(customCfg.usdtSellRateInr, 88.75);
  assert.equal(customCfg.usdtOrdersEnabled, true);
  assert.deepEqual(customCfg.usdtEnabledNetworks, ['TRC20', 'ERC20']);

  const initialUsdt = createInitialLiveOrders(INVESTMENT_PLANS, 6, customCfg, 'USDT');
  assert.equal(initialUsdt.length, 6);
  for (const ord of initialUsdt) {
    assert.equal(ord.usdtBuyRateInr, 85.45);
    assert.equal(ord.usdtMarketRateInr, 89.25);
    assert.ok(ord.network === 'TRC20' || ord.network === 'ERC20');
  }

  // Updating daily USDT buy rate immediately replaces stale-priced orders on tick
  const updatedCfg = sanitizeOrderFeedConfig({
    ...customCfg,
    usdtBuyRateInr: 86.1,
    usdtEnabledNetworks: ['BEP20'],
  });
  const afterRateChange = tickLiveOrderFeed({
    currentOrders: initialUsdt,
    plans: INVESTMENT_PLANS,
    nextSeq: 50,
    targetCount: 6,
    config: updatedCfg,
    forceOrderType: 'USDT',
  });
  assert.equal(afterRateChange.orders.length, 6);
  assert.ok(afterRateChange.orders.every((o) => o.usdtBuyRateInr === 86.1 && o.network === 'BEP20'));

  // Pausing USDT order type removes USDT cards immediately
  const pausedCfg = sanitizeOrderFeedConfig({ ...updatedCfg, usdtOrdersEnabled: false });
  assert.equal(createInitialLiveOrders(INVESTMENT_PLANS, 6, pausedCfg, 'USDT').length, 0);
  const afterPause = tickLiveOrderFeed({
    currentOrders: afterRateChange.orders,
    plans: INVESTMENT_PLANS,
    nextSeq: 80,
    targetCount: 6,
    config: pausedCfg,
    forceOrderType: 'USDT',
  });
  assert.equal(afterPause.orders.length, 0);
});

test('sanitizeOrderFeedConfig enforces minUsdtOrderQty / maxUsdtOrderQty bounds in live USDT orders', () => {
  const cfg = sanitizeOrderFeedConfig({
    visibleOrderCount: 6,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
    minUsdtOrderQty: 25,
    maxUsdtOrderQty: 80,
    usdtOrdersEnabled: true,
  });
  assert.equal(cfg.minUsdtOrderQty, 25);
  assert.equal(cfg.maxUsdtOrderQty, 80);

  const usdtOrders = createInitialLiveOrders(INVESTMENT_PLANS, 6, cfg, 'USDT');
  assert.equal(usdtOrders.length, 6);
  for (const ord of usdtOrders) {
    assert.ok(
      (ord.usdtQty ?? 0) >= 25 && (ord.usdtQty ?? 0) <= 80,
      `Expected usdtQty in 25..80, got ${ord.usdtQty}`
    );
  }

  const swappedBounds = sanitizeOrderFeedConfig({
    minUsdtOrderQty: 200,
    maxUsdtOrderQty: 50,
  });
  assert.equal(swappedBounds.minUsdtOrderQty, 200);
  assert.equal(swappedBounds.maxUsdtOrderQty, 200);
});

test('validateUsdtTransfer validates network address format and available balance', () => {
  const trcBad = validateUsdtTransfer({
    usdtQty: 10,
    availableUsdtBalance: 50,
    network: 'TRC20',
    toAddress: '0x7B90BroPayVaultB5C891e4aF02c3d8E92f41A',
  });
  assert.equal(trcBad.ok, false);

  const trcOk = validateUsdtTransfer({
    usdtQty: 20,
    availableUsdtBalance: 50,
    network: 'TRC20',
    toAddress: 'TBroPayVault9xK4mN2pQ7wR8vT3yL6zM1uC',
  });
  assert.equal(trcOk.ok, true);
  assert.equal(trcOk.cleanQty, 20);

  const evmOk = validateUsdtTransfer({
    usdtQty: 15,
    availableUsdtBalance: 50,
    network: 'BEP20',
    toAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  });
  assert.equal(evmOk.ok, true);

  const overBal = validateUsdtTransfer({
    usdtQty: 75,
    availableUsdtBalance: 50,
    network: 'ERC20',
    toAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  });
  assert.equal(overBal.ok, false);
});

