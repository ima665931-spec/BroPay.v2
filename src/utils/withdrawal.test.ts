import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkWithdrawalEligibility,
  computeMultipleOfTenAmount,
} from './withdrawal';

test('computeMultipleOfTenAmount floors wallet balance to nearest multiple of 10', () => {
  assert.equal(computeMultipleOfTenAmount(569), 560);
  assert.equal(computeMultipleOfTenAmount(5050), 5050);
  assert.equal(computeMultipleOfTenAmount(109.99), 100);
  assert.equal(computeMultipleOfTenAmount(9), 0);
  assert.equal(computeMultipleOfTenAmount(150000), 100000);
});

test('checkWithdrawalEligibility passes for eligible balance and computes remaining INR', () => {
  const res = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });

  assert.equal(res.eligible, true);
  assert.equal(res.withdrawAmount, 560);
  assert.equal(res.remainingBalance, 9);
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
