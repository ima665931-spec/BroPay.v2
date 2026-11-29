import assert from 'node:assert/strict';
import test from 'node:test';
import { INVESTMENT_PLANS } from '../data/catalog';
import {
  ORDER_WINDOW_SIZE,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  calculateOrderFeeBreakdown,
  calculateUsdtBuyQuote,
  computeLiveOrderStats,
  createInitialLiveOrders,
  filterLiveOrders,
  tickLiveOrderFeed,
} from './orders';

test('calculateOrderFeeBreakdown applies 3.7% platform fee accurately', () => {
  assert.equal(PLATFORM_FEE_PCT, 3.7);
  const quote = calculateOrderFeeBreakdown(1000);
  assert.equal(quote.baseAmountInr, 1000);
  assert.equal(quote.platformFeePct, 3.7);
  assert.equal(quote.platformFeeInr, 37);
  assert.equal(quote.totalPayableInr, 1037);

  const oddQuote = calculateOrderFeeBreakdown(2450);
  assert.equal(oddQuote.platformFeeInr, 90.65);
  assert.equal(oddQuote.totalPayableInr, 2540.65);
});

test('calculateUsdtBuyQuote prices USDT ₹3 below market price with INR payment and 3.7% fee', () => {
  assert.equal(USDT_MARKET_PRICE_INR, 87);
  assert.equal(USDT_DISCOUNT_INR, 3);

  const quote = calculateUsdtBuyQuote({ usdtQty: 50 });
  assert.equal(quote.marketRateInr, 87);
  assert.equal(quote.discountedBuyRateInr, 84);
  assert.equal(quote.subtotalInr, 4200);
  assert.equal(quote.savingsInr, 150);
  assert.equal(quote.platformFeeInr, 155.4);
  assert.equal(quote.totalPayableInr, 4355.4);
});

test('createInitialLiveOrders generates 10 mixed INR and USDT orders with 3.7% fee metadata', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS);
  assert.equal(initial.length, ORDER_WINDOW_SIZE);

  const uniqueIds = new Set(initial.map((o) => o.id));
  assert.equal(uniqueIds.size, ORDER_WINDOW_SIZE);

  const stats = computeLiveOrderStats(initial);
  assert.ok(stats.inrCount > 0, 'Expected INR orders in initial feed');
  assert.ok(stats.usdtCount > 0, 'Expected USDT orders in initial feed');
  assert.equal(stats.inrCount + stats.usdtCount, ORDER_WINDOW_SIZE);

  for (const order of initial) {
    const expected = calculateOrderFeeBreakdown(order.amount);
    assert.equal(order.platformFeeInr, expected.platformFeeInr);
    assert.equal(order.totalPayableInr, expected.totalPayableInr);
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

test('tickLiveOrderFeed vanishes some orders and slides in new orders while maintaining window', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS, 10);
  const tick1 = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INVESTMENT_PLANS,
    nextSeq: 11,
    targetCount: 10,
    seedFloat: 0.72,
  });

  assert.equal(tick1.orders.length, 10);
  assert.ok(tick1.vanishedIds.length >= 2 && tick1.vanishedIds.length <= 3);
  assert.equal(tick1.addedOrders.length, tick1.vanishedIds.length);

  const nextIds = new Set(tick1.orders.map((o) => o.id));
  for (const vanishedId of tick1.vanishedIds) {
    assert.equal(nextIds.has(vanishedId), false);
  }
  for (const added of tick1.addedOrders) {
    assert.equal(nextIds.has(added.id), true);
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
