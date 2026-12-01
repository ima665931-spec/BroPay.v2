import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkWithdrawalEligibility,
  computeMultipleOfTenAmount,
  computeTodayWithdrawalUsage,
  hasCustomWithdrawalConstraints,
} from './withdrawal';

test('computeMultipleOfTenAmount floors wallet balance to nearest multiple of 10 without artificial 1L cap', () => {
  assert.equal(computeMultipleOfTenAmount(569), 560);
  assert.equal(computeMultipleOfTenAmount(5050), 5050);
  assert.equal(computeMultipleOfTenAmount(109.99), 100);
  assert.equal(computeMultipleOfTenAmount(9), 0);
  assert.equal(computeMultipleOfTenAmount(150000), 150000);
});

test('checkWithdrawalEligibility allows unlimited counts and amounts when no admin limit is configured', () => {
  const res = checkWithdrawalEligibility({
    walletBalance: 250569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
    todayCountUsed: 12,
    todayAmountUsed: 500000,
  });

  assert.equal(res.eligible, true);
  assert.equal(res.withdrawAmount, 250560);
  assert.equal(res.remainingBalance, 9);
  assert.equal(hasCustomWithdrawalConstraints({}), false);
  assert.equal(hasCustomWithdrawalConstraints({ dailyCountLimit: 3 }), true);
  assert.equal(
    hasCustomWithdrawalConstraints({ withdrawalRuleNote: 'Min 24h hold on first payout' }),
    true
  );
});

test('checkWithdrawalEligibility rejects insufficient, frozen, or active pending requests with clear reasons', () => {
  const low = checkWithdrawalEligibility({
    walletBalance: 89,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });
  assert.equal(low.eligible, false);
  assert.match(low.reason ?? '', /minimum ₹100/i);

  const frozen = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: true,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });
  assert.equal(frozen.eligible, false);
  assert.match(frozen.reason ?? '', /frozen/i);

  const pending = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: true,
  });
  assert.equal(pending.eligible, false);
  assert.match(pending.reason ?? '', /already processing/i);

  const upiRejected = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'upi',
    hasPendingWithdrawal: false,
  });
  assert.equal(upiRejected.eligible, false);
  assert.match(upiRejected.reason ?? '', /facing issues with upi & cards/i);

  const cardRejected = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'card',
    hasPendingWithdrawal: false,
  });
  assert.equal(cardRejected.eligible, false);
  assert.match(cardRejected.reason ?? '', /bank account/i);
});

test('checkWithdrawalEligibility enforces admin daily count and amount limits', () => {
  const countLimited = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 2,
    todayCountUsed: 2,
    dailyAmountLimit: 50000,
    todayAmountUsed: 12000,
  });
  assert.equal(countLimited.eligible, false);
  assert.match(countLimited.reason ?? '', /count limit/i);

  const amountLimited = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 5,
    todayCountUsed: 1,
    dailyAmountLimit: 10000,
    todayAmountUsed: 9950,
  });
  assert.equal(amountLimited.eligible, false);
  assert.match(amountLimited.reason ?? '', /amount limit/i);

  const cappedPartial = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 5,
    todayCountUsed: 1,
    dailyAmountLimit: 10000,
    todayAmountUsed: 8400,
  });
  assert.equal(cappedPartial.eligible, true);
  assert.equal(cappedPartial.withdrawAmount, 1600);
  assert.equal(cappedPartial.remainingBalance, 3400);
});

test('computeTodayWithdrawalUsage ignores rejected and prior-day withdrawals', () => {
  const usage = computeTodayWithdrawalUsage(
    [
      { userId: 'u1', status: 'accepted', amount: 1200, submittedAt: '30 Nov · 10:15 AM' },
      { userId: 'u1', status: 'rejected', amount: 5000, submittedAt: '30 Nov · 11:00 AM' },
      { userId: 'u1', status: 'pending', amount: 800, submittedAt: '30 Nov · 12:30 PM' },
      { userId: 'u1', status: 'accepted', amount: 3000, submittedAt: '29 Nov · 09:00 AM' },
      { userId: 'u2', status: 'accepted', amount: 2500, submittedAt: '30 Nov · 12:00 PM' },
    ],
    'u1',
    '30 Nov'
  );
  assert.equal(usage.count, 2);
  assert.equal(usage.amountInr, 2000);
});
