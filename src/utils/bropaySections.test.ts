import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyOrderSizeTier,
  computeOrderRewardAndQuota,
  computeSellRewardsSummary,
  computeTodayOrderCounts,
  filterAndSortInrOrders,
  validateNewUpiAccount,
  type LinkedUpiAccount,
} from './bropaySections';
import type { Transaction } from '../types/bropay';
import type { LiveOrder } from './orders';

test('computeTodayOrderCounts separates pending and completed buy/sell orders for Today', () => {
  const txns: Transaction[] = [
    {
      id: '1',
      referenceId: 'BP1',
      title: 'Buy 1',
      subtitle: 'Pending',
      type: 'invest',
      amount: -5000,
      status: 'pending',
      timestamp: 'Just now',
      dateLabel: 'Today',
      paymentMethod: 'UPI',
    },
    {
      id: '2',
      referenceId: 'BP2',
      title: 'Buy 2',
      subtitle: 'Done',
      type: 'invest',
      amount: -2500,
      status: 'completed',
      timestamp: 'Today',
      dateLabel: 'Today',
      paymentMethod: 'UPI',
    },
    {
      id: '3',
      referenceId: 'BP3',
      title: 'Withdraw 1',
      subtitle: 'Bank',
      type: 'withdraw',
      amount: -1000,
      status: 'completed',
      timestamp: 'Today',
      dateLabel: 'Today',
      paymentMethod: 'IMPS',
    },
  ];

  const counts = computeTodayOrderCounts(txns);
  assert.deepEqual(counts, {
    buyInTxn: 1,
    buySuccess: 1,
    sellInTxn: 0,
    sellSuccess: 1,
  });
});

test('computeSellRewardsSummary computes T1 (0.3%) and T2 (0.4%) accurately', () => {
  const summary = computeSellRewardsSummary({
    gpayTodaySoldInr: 400,
    gpayTotalSoldInr: 5000,
    paytmTodaySoldInr: 120000,
    paytmTotalSoldInr: 120000,
  });

  assert.equal(summary.gpay.estTodayReward, 0);
  assert.equal(summary.gpay.needToT1, 600);
  assert.equal(summary.gpay.totalReward, 15);
  assert.equal(summary.paytm.estTodayReward, 480);
  assert.equal(summary.paytm.needToT1, 0);
});

test('filterAndSortInrOrders filters Small/Medium/Large and sorts low-to-high or high-to-low', () => {
  const baseOrders: LiveOrder[] = [
    {
      id: 'a',
      orderCode: 'ORD-1',
      orderType: 'INR',
      planId: 'p1',
      planName: 'Plan A',
      shortName: 'A',
      category: 'Equity',
      side: 'BUY',
      amount: 18000,
      platformFeeInr: 666,
      totalPayableInr: 18666,
      roiPct: 12,
      traderHandle: '@a',
      ageSeconds: 1,
    },
    {
      id: 'b',
      orderCode: 'ORD-2',
      orderType: 'INR',
      planId: 'p1',
      planName: 'Plan B',
      shortName: 'B',
      category: 'Equity',
      side: 'BUY',
      amount: 1200,
      platformFeeInr: 44.4,
      totalPayableInr: 1244.4,
      roiPct: 12,
      traderHandle: '@b',
      ageSeconds: 2,
    },
    {
      id: 'c',
      orderCode: 'ORD-3',
      orderType: 'INR',
      planId: 'p1',
      planName: 'Plan C',
      shortName: 'C',
      category: 'Equity',
      side: 'BUY',
      amount: 5000,
      platformFeeInr: 185,
      totalPayableInr: 5185,
      roiPct: 12,
      traderHandle: '@c',
      ageSeconds: 3,
    },
  ];

  assert.equal(classifyOrderSizeTier(1200), 'small');
  assert.equal(classifyOrderSizeTier(5000), 'medium');
  assert.equal(classifyOrderSizeTier(18000), 'large');

  const sortedLow = filterAndSortInrOrders(baseOrders, 'low-to-high', 'all');
  assert.deepEqual(
    sortedLow.map((o) => o.amount),
    [1200, 5000, 18000]
  );

  const mediumOnly = filterAndSortInrOrders(baseOrders, 'high-to-low', 'medium');
  assert.deepEqual(
    mediumOnly.map((o) => o.amount),
    [5000]
  );
});

test('computeOrderRewardAndQuota computes 3.7% reward + ₹30 newbie first buy bonus', () => {
  const res = computeOrderRewardAndQuota(5000, true);
  assert.equal(res.rewardInr, 185);
  assert.equal(res.firstBuyBonusInr, 30);
  assert.equal(res.quotaTotalInr, 5215);
});

test('validateNewUpiAccount rejects duplicate or malformed VPAs', () => {
  const existing: LinkedUpiAccount[] = [
    {
      id: 'u1',
      upiId: 'member.biz@okhdfcbank',
      holderName: 'Member Account',
      provider: 'GPay Business',
      isDefault: true,
      addedAt: 'Today',
    },
  ];

  assert.equal(validateNewUpiAccount({ upiId: 'bad', holderName: 'Member' }, existing).valid, false);
  assert.equal(
    validateNewUpiAccount({ upiId: 'member.biz@okhdfcbank', holderName: 'Member' }, existing).valid,
    false
  );
  assert.equal(
    validateNewUpiAccount({ upiId: 'member.paytm@paytm', holderName: 'Member Account' }, existing).valid,
    true
  );
});
