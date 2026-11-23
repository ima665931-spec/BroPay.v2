import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySimulatedMarketMove,
  evaluatePriceAlerts,
  formatAlertCondition,
  isAlertConditionMet,
  validatePriceAlertInput,
} from './alerts';
import type { InvestmentPlan, PriceAlert } from '../types/bropay';

const SAMPLE_PLANS: InvestmentPlan[] = [
  {
    id: 'plan-gold',
    name: '24K Digital Gold Vault',
    shortName: '24K Gold Vault',
    category: 'Digital Gold',
    roiPct: 13.2,
    unitPrice: 7420,
    unitLabel: '₹/g',
    durationMonths: 24,
    durationLabel: '24 Months',
    risk: 'Low',
    minAmount: 500,
    lockInLabel: 'Zero lock-in',
    rating: '99.9% Pure',
    investorsCount: '68K',
    description: 'Gold vault',
    highlights: [],
    payoutFrequency: 'Market Linked',
  },
  {
    id: 'plan-nifty',
    name: 'Nifty 50 Momentum Index',
    shortName: 'Nifty Alpha',
    category: 'Equity',
    roiPct: 16.8,
    unitPrice: 248.6,
    unitLabel: 'NAV',
    durationMonths: 36,
    durationLabel: '36 Months',
    risk: 'High',
    minAmount: 1500,
    lockInLabel: 'Flexible',
    rating: '5-Star',
    investorsCount: '31K',
    description: 'Equity index',
    highlights: [],
    payoutFrequency: 'Compounded',
  },
];

test('validatePriceAlertInput rejects non-positive and excessive ROI values', () => {
  assert.equal(validatePriceAlertInput({ metric: 'price', threshold: 0 }).valid, false);
  assert.equal(validatePriceAlertInput({ metric: 'roi', threshold: -5 }).valid, false);
  assert.equal(validatePriceAlertInput({ metric: 'roi', threshold: 120 }).valid, false);
  assert.equal(validatePriceAlertInput({ metric: 'roi', threshold: 14.5 }).valid, true);
  assert.equal(validatePriceAlertInput({ metric: 'price', threshold: 7500 }).valid, true);
});

test('isAlertConditionMet handles above and below thresholds accurately', () => {
  assert.equal(isAlertConditionMet(7500, 'above', 7500), true);
  assert.equal(isAlertConditionMet(7499, 'above', 7500), false);
  assert.equal(isAlertConditionMet(240, 'below', 245), true);
  assert.equal(isAlertConditionMet(246, 'below', 245), false);
});

test('evaluatePriceAlerts triggers matching active alerts and skips paused/already triggered ones', () => {
  const alerts: PriceAlert[] = [
    {
      id: 'a1',
      planId: 'plan-gold',
      planName: '24K Digital Gold Vault',
      metric: 'price',
      direction: 'above',
      threshold: 7400,
      status: 'active',
      createdAt: 'Today',
    },
    {
      id: 'a2',
      planId: 'plan-nifty',
      planName: 'Nifty 50 Momentum Index',
      metric: 'roi',
      direction: 'above',
      threshold: 18.0,
      status: 'active',
      createdAt: 'Today',
    },
    {
      id: 'a3',
      planId: 'plan-gold',
      planName: '24K Digital Gold Vault',
      metric: 'price',
      direction: 'above',
      threshold: 7000,
      status: 'paused',
      createdAt: 'Yesterday',
    },
  ];

  const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
    alerts,
    SAMPLE_PLANS,
    '10:30 AM'
  );

  assert.equal(newlyTriggered.length, 1);
  assert.equal(newlyTriggered[0].id, 'a1');
  assert.equal(newlyTriggered[0].status, 'triggered');
  assert.equal(newlyTriggered[0].triggeredValue, 7420);
  assert.equal(newlyTriggered[0].triggeredAt, '10:30 AM');

  assert.equal(updatedAlerts[1].status, 'active');
  assert.equal(updatedAlerts[2].status, 'paused');
});

test('formatAlertCondition formats ROI and currency thresholds cleanly', () => {
  assert.equal(formatAlertCondition('roi', 'above', 14.5), 'ROI >= 14.5%');
  assert.match(formatAlertCondition('price', 'below', 7200), /Price <= ₹7,200\.00/);
});

test('applySimulatedMarketMove shifts prices and ROI according to bias', () => {
  const up = applySimulatedMarketMove(SAMPLE_PLANS, 'up');
  assert.ok(up[0].unitPrice > SAMPLE_PLANS[0].unitPrice);
  assert.ok(up[0].roiPct > SAMPLE_PLANS[0].roiPct);

  const down = applySimulatedMarketMove(SAMPLE_PLANS, 'down');
  assert.ok(down[1].unitPrice < SAMPLE_PLANS[1].unitPrice);
  assert.ok(down[1].roiPct < SAMPLE_PLANS[1].roiPct);
});
