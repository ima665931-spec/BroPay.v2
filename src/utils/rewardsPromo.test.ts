import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  DAILY_CHECKIN_REWARDS_INR,
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  NEW_USER_BOOST_MIN_ORDER_INR,
  computeBoostedOrderCommission,
  evaluateDailyCheckIn,
  evaluateOrderMilestones,
  formatCountdownHms,
  getWelcomeBoostRemainingMs,
  isWelcomeBoostActive,
  validateDeleteAccountConfirmation,
} from './rewardsPromo';

test('48h welcome boost gives +1.3% (5.0% total) only on orders >= ₹4,600 while timer active', () => {
  const now = 1_700_000_000_000;
  const expiresAt = now + 24 * 3600 * 1000;

  assert.equal(isWelcomeBoostActive(expiresAt, now), true);
  assert.equal(isWelcomeBoostActive(expiresAt, expiresAt + 1), false);
  assert.equal(getWelcomeBoostRemainingMs(expiresAt, now), 24 * 3600 * 1000);
  assert.equal(formatCountdownHms(3661_000), '01:01:01');

  const belowMin = computeBoostedOrderCommission({
    amountInr: NEW_USER_BOOST_MIN_ORDER_INR - 1,
    welcomeOfferExpiresAt: expiresAt,
    nowMs: now,
  });
  assert.equal(belowMin.boostApplied, false);
  assert.equal(belowMin.totalPct, 3.7);
  assert.equal(belowMin.extraCommissionInr, 0);

  const eligible = computeBoostedOrderCommission({
    amountInr: 5000,
    welcomeOfferExpiresAt: expiresAt,
    nowMs: now,
  });
  assert.equal(eligible.boostApplied, true);
  assert.equal(eligible.totalPct, BOOSTED_ORDER_COMMISSION_PCT);
  assert.equal(eligible.baseCommissionInr, 185);
  assert.equal(eligible.extraCommissionInr, 65);
  assert.equal(eligible.totalCommissionInr, 250);

  const expired = computeBoostedOrderCommission({
    amountInr: 10000,
    welcomeOfferExpiresAt: now - 1000,
    nowMs: now,
  });
  assert.equal(expired.boostApplied, false);
  assert.equal(expired.totalPct, 3.7);
  assert.equal(expired.totalCommissionInr, 370);
});

test('evaluateDailyCheckIn starts at ₹2 and progresses streaks cleanly across days', () => {
  const day1 = new Date(2026, 11, 1, 10, 0, 0);
  const res1 = evaluateDailyCheckIn({ now: day1 });
  assert.equal(res1.canClaimToday, true);
  assert.equal(res1.nextStreak, 1);
  assert.equal(res1.rewardInr, 2);
  assert.equal(DAILY_CHECKIN_REWARDS_INR[0], 2);

  // Same day already claimed
  const resSameDay = evaluateDailyCheckIn({
    lastCheckInDate: res1.todayKey,
    currentStreak: 1,
    now: day1,
  });
  assert.equal(resSameDay.canClaimToday, false);
  assert.equal(resSameDay.effectiveStreak, 1);

  // Consecutive day (streak 2 -> Day 3 = ₹3, Day 7 = ₹10)
  const day2 = new Date(2026, 11, 2, 10, 0, 0);
  const res2 = evaluateDailyCheckIn({
    lastCheckInDate: res1.todayKey,
    currentStreak: 2,
    now: day2,
  });
  assert.equal(res2.canClaimToday, true);
  assert.equal(res2.nextStreak, 3);
  assert.equal(res2.rewardInr, 3);

  // Missed a day resets streak back to Day 1 = ₹2
  const day4 = new Date(2026, 11, 4, 10, 0, 0);
  const resMissed = evaluateDailyCheckIn({
    lastCheckInDate: res1.todayKey,
    currentStreak: 5,
    now: day4,
  });
  assert.equal(resMissed.canClaimToday, true);
  assert.equal(resMissed.nextStreak, 1);
  assert.equal(resMissed.rewardInr, 2);
});

test('evaluateOrderMilestones unlocks 3, 5, and 10 order bonuses once per day', () => {
  const now = new Date(2026, 11, 1, 12, 0, 0);
  const none = evaluateOrderMilestones({ todayCompletedOrders: 2, now });
  assert.equal(none.claimableMilestones.length, 0);
  assert.equal(none.nextMilestone?.count, 3);

  const unlockedFive = evaluateOrderMilestones({
    todayCompletedOrders: 5,
    claimedDate: none.todayKey,
    claimedCount: 3,
    now,
  });
  assert.deepEqual(
    unlockedFive.claimableMilestones.map((m) => m.count),
    [5]
  );
  assert.equal(unlockedFive.totalClaimableInr, 60);
  assert.equal(unlockedFive.nextMilestone?.count, 10);
});

test('USDT orders earn 4.7% base + 2.3% boost (7.0%) plus ₹5 per ₹500 cash bonus', () => {
  const now = 1_700_000_000_000;
  const activeExpiry = now + 3600_000;

  const boostedUsdt = computeBoostedOrderCommission({
    amountInr: 1000,
    welcomeOfferExpiresAt: activeExpiry,
    nowMs: now,
    orderType: 'USDT',
  });
  assert.equal(boostedUsdt.basePct, 4.7);
  assert.equal(boostedUsdt.extraPct, 2.3);
  assert.equal(boostedUsdt.totalPct, 7.0);
  assert.equal(boostedUsdt.totalCommissionInr, 70);
  assert.equal(boostedUsdt.cashBonusInr, 10);
  assert.equal(boostedUsdt.totalRewardWithBonusInr, 80);

  const regularUsdt = computeBoostedOrderCommission({
    amountInr: 500,
    welcomeOfferExpiresAt: now - 100,
    nowMs: now,
    orderType: 'USDT',
  });
  assert.equal(regularUsdt.boostApplied, false);
  assert.equal(regularUsdt.totalPct, 4.7);
  assert.equal(regularUsdt.totalCommissionInr, 23.5);
  assert.equal(regularUsdt.cashBonusInr, 5);
  assert.equal(regularUsdt.totalRewardWithBonusInr, 28.5);
});

test('validateDeleteAccountConfirmation enforces agreement and exact phrase', () => {
  assert.equal(validateDeleteAccountConfirmation(false, DELETE_ACCOUNT_CONFIRM_PHRASE).ok, false);
  assert.equal(validateDeleteAccountConfirmation(true, 'delete my account').ok, false);
  assert.equal(validateDeleteAccountConfirmation(true, 'Delete My BroPay account Permanently ').ok, false);
  assert.equal(validateDeleteAccountConfirmation(true, DELETE_ACCOUNT_CONFIRM_PHRASE).ok, true);
});

