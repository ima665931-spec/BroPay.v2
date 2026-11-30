import assert from 'node:assert/strict';
import test from 'node:test';
import type { ReferralInvite } from '../types/bropay';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  buildReferralShareText,
  computeReferralOrderCommission,
  computeReferralSummary,
  generateReferralCode,
  validateFriendInviteInput,
} from './referrals';

test('generateReferralCode builds clean uppercase code from user name', () => {
  assert.equal(generateReferralCode('Alex Morgan'), 'BRO-ALEX25');
  assert.equal(generateReferralCode('  '), 'BRO-USER25');
});

test('validateFriendInviteInput validates name, email, and duplicate invites', () => {
  const badName = validateFriendInviteInput({
    friendName: 'A',
    friendEmail: 'a@b.com',
    existingEmails: [],
  });
  assert.equal(badName.valid, false);

  const badEmail = validateFriendInviteInput({
    friendName: 'Friend One',
    friendEmail: 'not-an-email',
    existingEmails: [],
  });
  assert.equal(badEmail.valid, false);

  const duplicate = validateFriendInviteInput({
    friendName: 'Member Two',
    friendEmail: 'MEMBER.TWO@example.com',
    existingEmails: ['member.two@example.com'],
  });
  assert.equal(duplicate.valid, false);
  assert.ok(duplicate.error?.includes('already been invited'));

  const ok = validateFriendInviteInput({
    friendName: 'Friend One',
    friendEmail: 'friend.one@example.com',
    existingEmails: ['member.two@example.com'],
  });
  assert.equal(ok.valid, true);
});

test('computeReferralSummary computes totals and redeemable wallet cash accurately', () => {
  const sample: ReferralInvite[] = [
    {
      id: 'ref-1',
      friendName: 'Member Two',
      friendEmail: 'member.two@example.com',
      status: 'joined',
      pointsAwarded: 250,
      createdAt: '5d ago',
    },
    {
      id: 'ref-2',
      friendName: 'Member Three',
      friendEmail: 'member.three@example.com',
      status: 'joined',
      pointsAwarded: 250,
      createdAt: '2d ago',
    },
    {
      id: 'ref-3',
      friendName: 'Member Four',
      friendEmail: 'member.four@example.com',
      status: 'invited',
      pointsAwarded: 50,
      createdAt: 'Yesterday',
    },
  ];

  const summary = computeReferralSummary(sample, 100);
  assert.equal(summary.totalEarnedPoints, 550);
  assert.equal(summary.availablePoints, 450);
  assert.equal(summary.joinedCount, 2);
  assert.equal(summary.invitedCount, 1);
  assert.equal(summary.redeemableInr, 225);
});

test('buildReferralShareText embeds code, sender name, ₹30 newbie bonus, and ₹17 + 0.7% rate', () => {
  const text = buildReferralShareText('BRO-ALEX25', 'Alex Morgan');
  assert.ok(text.includes('BRO-ALEX25'));
  assert.ok(text.includes('Alex Morgan'));
  assert.equal(NEWBIE_FIRST_ORDER_BONUS_INR, 30);
  assert.ok(text.includes('₹30'));
  assert.ok(text.includes('₹17'));
});

test('computeReferralOrderCommission pays ₹17 + 0.7% on 1st order and 0.7% on subsequent orders', () => {
  const firstOrder = computeReferralOrderCommission({
    orderAmountInr: 10000,
    isFirstCompletedOrder: true,
  });
  assert.equal(firstOrder.flatBonusInr, 17);
  assert.equal(firstOrder.percentCommissionInr, 70);
  assert.equal(firstOrder.totalCommissionInr, 87);

  const repeatOrder = computeReferralOrderCommission({
    orderAmountInr: 10000,
    isFirstCompletedOrder: false,
  });
  assert.equal(repeatOrder.flatBonusInr, 0);
  assert.equal(repeatOrder.percentCommissionInr, 70);
  assert.equal(repeatOrder.totalCommissionInr, 70);
});
