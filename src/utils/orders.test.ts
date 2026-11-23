import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_INVESTMENT_PLANS } from '../data/mockData';
import {
  ORDER_WINDOW_SIZE,
  computeLiveOrderStats,
  createInitialLiveOrders,
  filterLiveOrders,
  tickLiveOrderFeed,
} from './orders';

test('createInitialLiveOrders generates 10 orders with distinct IDs and varied amounts', () => {
  const initial = createInitialLiveOrders(INITIAL_INVESTMENT_PLANS);
  assert.equal(initial.length, ORDER_WINDOW_SIZE);

  const uniqueIds = new Set(initial.map((o) => o.id));
  assert.equal(uniqueIds.size, ORDER_WINDOW_SIZE);

  const uniqueAmounts = new Set(initial.map((o) => o.amount));
  assert.ok(uniqueAmounts.size >= 5, 'Expected varied order amounts');
});

test('tickLiveOrderFeed vanishes some orders and slides in new orders while maintaining window', () => {
  const initial = createInitialLiveOrders(INITIAL_INVESTMENT_PLANS, 10);
  const tick1 = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INITIAL_INVESTMENT_PLANS,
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

test('filterLiveOrders and computeLiveOrderStats summarize visible orders accurately', () => {
  const initial = createInitialLiveOrders(INITIAL_INVESTMENT_PLANS, 10);
  const stats = computeLiveOrderStats(initial);
  assert.equal(stats.visibleCount, 10);
  assert.equal(stats.buyCount + stats.sellCount + stats.sipCount, 10);
  assert.ok(stats.totalVolume > 0);

  const buys = filterLiveOrders(initial, 'BUY');
  assert.equal(buys.length, stats.buyCount);
  assert.ok(buys.every((o) => o.side === 'BUY'));
});
