import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortfolioChartSeries,
  calculateReturns,
  computePortfolioSummary,
  filterTransactions,
  formatCurrency,
  validateTransactionAmount,
} from './finance';
import type { ActiveInvestment, Transaction } from '../types/bropay';

test('calculateReturns computes lumpsum compound growth accurately', () => {
  const res = calculateReturns({
    amount: 10000,
    annualRatePct: 12,
    months: 12,
    mode: 'lumpsum',
  });
  assert.equal(res.invested, 10000);
  assert.equal(res.totalValue, 11200);
  assert.equal(res.estimatedReturns, 1200);
  assert.equal(res.absoluteReturnPct, 12);
});

test('calculateReturns computes monthly SIP future value and handles zero cases', () => {
  const sipRes = calculateReturns({
    amount: 2000,
    annualRatePct: 12,
    months: 12,
    mode: 'sip',
  });
  assert.equal(sipRes.invested, 24000);
  assert.ok(sipRes.totalValue > 25500 && sipRes.totalValue < 25700);
  assert.ok(sipRes.estimatedReturns > 1500);

  const zeroRes = calculateReturns({
    amount: 0,
    annualRatePct: 12,
    months: 12,
    mode: 'lumpsum',
  });
  assert.equal(zeroRes.totalValue, 0);
  assert.equal(zeroRes.invested, 0);
});

test('validateTransactionAmount enforces min, max, and balance constraints', () => {
  assert.equal(
    validateTransactionAmount({
      amount: 50,
      minAmount: 100,
      maxAmount: 100000,
    }).valid,
    false
  );

  assert.equal(
    validateTransactionAmount({
      amount: 150000,
      minAmount: 100,
      maxAmount: 100000,
    }).valid,
    false
  );

  const insufficient = validateTransactionAmount({
    amount: 5000,
    minAmount: 100,
    maxAmount: 100000,
    availableBalance: 2500,
    requireBalanceCheck: true,
  });
  assert.equal(insufficient.valid, false);
  assert.match(insufficient.error ?? '', /Insufficient wallet balance/);

  const validCheck = validateTransactionAmount({
    amount: 2500,
    minAmount: 100,
    maxAmount: 100000,
    availableBalance: 2500,
    requireBalanceCheck: true,
  });
  assert.equal(validCheck.valid, true);
});

test('computePortfolioSummary aggregates holdings and P&L properly', () => {
  const holdings: ActiveInvestment[] = [
    {
      id: 'h1',
      planId: 'p1',
      planName: 'Gold Vault',
      category: 'Digital Gold',
      investedAmount: 10000,
      currentValue: 11200,
      roiPct: 12,
      startDate: '2026-01-01',
      maturityDate: '2027-01-01',
      dayChangeAmount: 150,
      risk: 'Low',
    },
    {
      id: 'h2',
      planId: 'p2',
      planName: 'Nifty Alpha',
      category: 'Equity',
      investedAmount: 20000,
      currentValue: 22400,
      roiPct: 16.5,
      startDate: '2026-02-01',
      maturityDate: '2029-02-01',
      dayChangeAmount: 250,
      risk: 'High',
    },
  ];

  const summary = computePortfolioSummary(holdings);
  assert.equal(summary.totalInvested, 30000);
  assert.equal(summary.currentValue, 33600);
  assert.equal(summary.totalPnL, 3600);
  assert.equal(summary.returnPct, 12);
  assert.equal(summary.dayChange, 400);

  const emptySummary = computePortfolioSummary([]);
  assert.equal(emptySummary.currentValue, 0);
});

test('filterTransactions filters by category and search text', () => {
  const txns: Transaction[] = [
    {
      id: 't1',
      referenceId: 'BP10001',
      title: 'Added via UPI',
      subtitle: 'HDFC Bank',
      type: 'deposit',
      amount: 5000,
      status: 'completed',
      timestamp: 'Today, 10:15 AM',
      dateLabel: 'Today',
      paymentMethod: 'Google Pay UPI',
    },
    {
      id: 't2',
      referenceId: 'BP10002',
      title: 'Gold Sovereign Vault',
      subtitle: 'Investment Plan',
      type: 'invest',
      amount: -3000,
      status: 'completed',
      timestamp: 'Yesterday, 4:00 PM',
      dateLabel: 'Yesterday',
      paymentMethod: 'BroPay Wallet',
    },
  ];

  assert.equal(filterTransactions(txns, 'all', '').length, 2);
  assert.equal(filterTransactions(txns, 'deposit', '').length, 1);
  assert.equal(filterTransactions(txns, 'all', 'gold').length, 1);
  assert.equal(filterTransactions(txns, 'invest', 'BP10001').length, 0);
});

test('formatCurrency masks sensitive numbers when masked is true', () => {
  assert.equal(formatCurrency(24850, true), '₹ ••••••');
  assert.match(formatCurrency(24850, false), /24,850\.00/);
});

test('buildPortfolioChartSeries builds chart points dynamically from active holdings', () => {
  assert.deepEqual(buildPortfolioChartSeries([]), []);

  const single = buildPortfolioChartSeries([
    {
      id: 'h1',
      planId: 'p1',
      planName: 'Gold Vault',
      category: 'Digital Gold',
      investedAmount: 5000,
      currentValue: 5400,
      roiPct: 12,
      startDate: '23 Nov 2026',
      maturityDate: '24M Term',
      dayChangeAmount: 400,
      risk: 'Low',
    },
  ]);
  assert.equal(single.length, 2);
  assert.equal(single[0].label, 'Start');
  assert.equal(single[1].invested, 5000);
  assert.equal(single[1].value, 5400);
});
