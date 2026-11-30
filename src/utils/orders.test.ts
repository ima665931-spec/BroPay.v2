import assert from 'node:assert/strict';
import test from 'node:test';
import { INVESTMENT_PLANS } from '../data/catalog';
import {
  ORDER_COMMISSION_PCT,
  ORDER_WINDOW_SIZE,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  calculateOrderFeeBreakdown,
  calculateUsdtBuyQuote,
  computeLiveOrderStats,
  computePointSystemDiscount,
  createInitialLiveOrders,
  filterLiveOrders,
  tickLiveOrderFeed,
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

test('calculateUsdtBuyQuote prices USDT ₹3 below market price with 0% fee and 3.7% commission', () => {
  assert.equal(USDT_MARKET_PRICE_INR, 87);
  assert.equal(USDT_DISCOUNT_INR, 3);

  const quote = calculateUsdtBuyQuote({ usdtQty: 50 });
  assert.equal(quote.marketRateInr, 87);
  assert.equal(quote.discountedBuyRateInr, 84);
  assert.equal(quote.subtotalInr, 4200);
  assert.equal(quote.savingsInr, 150);
  assert.equal(quote.platformFeeInr, 0);
  assert.equal(quote.commissionInr, 155.4);
  assert.equal(quote.totalPayableInr, 4200);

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
  const cfg = {
    visibleOrderCount: 10,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
    pointDiscountEnabled: false,
  };
  const inrInitial = createInitialLiveOrders(INVESTMENT_PLANS, 10, cfg, 'INR');
  assert.equal(inrInitial.length, 10);
  assert.ok(inrInitial.every((o) => o.orderType === 'INR'));

  const inrTicked = tickLiveOrderFeed({
    currentOrders: inrInitial,
    plans: INVESTMENT_PLANS,
    nextSeq: 50,
    targetCount: 10,
    config: cfg,
    forceOrderType: 'INR',
  });
  assert.equal(inrTicked.orders.length, 10);
  assert.ok(inrTicked.orders.every((o) => o.orderType === 'INR'));

  const usdtInitial = createInitialLiveOrders(INVESTMENT_PLANS, 6, cfg, 'USDT');
  assert.equal(usdtInitial.length, 6);
  assert.ok(usdtInitial.every((o) => o.orderType === 'USDT'));

  const usdtTicked = tickLiveOrderFeed({
    currentOrders: usdtInitial,
    plans: INVESTMENT_PLANS,
    nextSeq: 80,
    targetCount: 6,
    config: cfg,
    forceOrderType: 'USDT',
  });
  assert.equal(usdtTicked.orders.length, 6);
  assert.ok(usdtTicked.orders.every((o) => o.orderType === 'USDT'));
});
