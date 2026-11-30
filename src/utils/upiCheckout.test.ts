import assert from 'node:assert/strict';
import test from 'node:test';
import {
  UPI_APPS,
  UPI_POOL,
  buildInstrumentDetails,
  buildUpiPaymentUri,
  pickPoolUpi,
  validateCheckoutSubmission,
  validateUtrNumber,
} from './upiCheckout';
import type { LiveOrder } from './orders';

test('UPI_APPS includes all requested Indian UPI providers', () => {
  const ids = new Set(UPI_APPS.map((a) => a.id));
  for (const required of ['mobikwik', 'paytm', 'freecharge', 'navi', 'airtel', 'phonepe', 'slice']) {
    assert.ok(ids.has(required as never), `Missing UPI app: ${required}`);
  }
});

test('UPI_POOL includes all 7 user-specified settlement UPI IDs', () => {
  const vpas = new Set(UPI_POOL.map((p) => p.vpa));
  for (const expected of [
    'saini777777@fam',
    'sainiking107@oksbi',
    'rajubhai380@naviaxis',
    'aaryanjangir@fam',
    'ajay0@fam',
    '0910mahipal@fam',
    'rajeshdhaka7600@okicici',
  ]) {
    assert.ok(vpas.has(expected), `Missing pool UPI ID: ${expected}`);
  }
});

test('pickPoolUpi skips paused pool accounts and encodes exact pre-filled INR amount', () => {
  const customPool = UPI_POOL.map((p, idx) => ({ ...p, active: idx === 0 }));
  const picked = pickPoolUpi('ORD-1298', undefined, customPool);
  assert.equal(picked.vpa, 'saini777777@fam');

  const uri = buildUpiPaymentUri({
    vpa: picked.vpa,
    payeeName: picked.payeeName,
    amountInr: 4355.4,
    orderCode: 'ORD-1298',
  });
  assert.ok(uri.startsWith('upi://pay?'));
  const parsed = new URL(uri.replace('upi://pay', 'https://upi.local'));
  assert.equal(parsed.searchParams.get('pa'), picked.vpa);
  assert.equal(parsed.searchParams.get('am'), '4355.40');
  assert.equal(parsed.searchParams.get('cu'), 'INR');
  assert.equal(parsed.searchParams.get('tn'), 'BroPay ORD-1298');
});

test('validateUtrNumber enforces exact 12-digit numeric UTR', () => {
  assert.equal(validateUtrNumber('').valid, false);
  assert.equal(validateUtrNumber('12345').valid, false);
  assert.equal(validateUtrNumber('1234567890123').valid, false);
  assert.equal(validateUtrNumber('12345678901A').valid, false);

  const ok = validateUtrNumber('432819045128');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, '432819045128');
});

test('validateCheckoutSubmission requires both 12-digit UTR and receipt upload', () => {
  const missingReceipt = validateCheckoutSubmission({
    utr: '432819045128',
    receiptFileName: '',
  });
  assert.equal(missingReceipt.valid, false);
  assert.ok(missingReceipt.receiptError);

  const valid = validateCheckoutSubmission({
    utr: '432819045128',
    receiptFileName: 'phonepe-receipt.png',
  });
  assert.equal(valid.valid, true);
});

test('buildInstrumentDetails returns instrument metadata with 0% fee, 3.7% commission, and optional Point System discount', () => {
  const sampleOrder: LiveOrder = {
    id: 'ord-1-1298',
    orderCode: 'ORD-1298',
    orderType: 'USDT',
    planId: 'plan-usdt-buy',
    planName: 'USDT Buy (50 USDT · ₹3/USDT Off)',
    shortName: '50 USDT',
    category: 'USDT',
    side: 'BUY',
    amount: 4200,
    platformFeeInr: 0,
    commissionInr: 155.4,
    totalPayableInr: 4200,
    usdtQty: 50,
    usdtMarketRateInr: 87,
    usdtBuyRateInr: 84,
    roiPct: 0,
    traderHandle: '@arjun.upi',
    ageSeconds: 1,
  };

  const detailsOff = buildInstrumentDetails(sampleOrder, 'PhonePe', false);
  assert.equal(detailsOff.selectedUpiApp, 'PhonePe');
  assert.equal(detailsOff.platformFeeInr, 0);
  assert.equal(detailsOff.commissionInr, 155.4);
  assert.equal(detailsOff.pointDiscountInr, 0);
  assert.equal(detailsOff.totalPayableInr, 4200);
  assert.ok(detailsOff.instrumentCode.includes('USDT'));
  assert.ok(detailsOff.clearingRail.includes('NPCI'));

  const detailsOn = buildInstrumentDetails(sampleOrder, 'PhonePe', true);
  assert.ok(detailsOn.pointDiscountInr >= 0.01 && detailsOn.pointDiscountInr <= 0.1);
  assert.equal(
    detailsOn.totalPayableInr,
    Math.round((4200 - detailsOn.pointDiscountInr) * 100) / 100
  );
});
