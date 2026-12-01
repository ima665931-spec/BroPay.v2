import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  QrCode,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { formatCurrency } from '../utils/finance';
import type { LiveOrder } from '../utils/orders';
import { ORDER_COMMISSION_PCT } from '../utils/orders';
import { computeBoostedOrderCommission } from '../utils/rewardsPromo';
import {
  UPI_APPS,
  UPI_POOL,
  buildAndroidUpiIntentUri,
  buildInstrumentDetails,
  buildUpiPaymentUri,
  pickPoolUpi,
  validateCheckoutSubmission,
  type PoolUpiAccount,
  type UpiAppOption,
} from '../utils/upiCheckout';
import { UpiAppIcon } from './UpiAppIcons';

export type CheckoutStep = 'select-upi' | 'details' | 'preparing' | 'qr-pay';

export interface CaughtOrderCompletionPayload {
  order: LiveOrder;
  upiAppName: string;
  poolUpiVpa: string;
  poolBankName: string;
  utr: string;
  receiptFileName: string;
  receiptDataUrl?: string;
}

interface OrderBuyCheckoutModalProps {
  order: LiveOrder;
  upiPool?: PoolUpiAccount[];
  pointDiscountEnabled?: boolean;
  welcomeOfferExpiresAt?: number;
  onClose: () => void;
  onCompleteOrder: (payload: CaughtOrderCompletionPayload) => void;
}

export const OrderBuyCheckoutModal: React.FC<OrderBuyCheckoutModalProps> = ({
  order,
  upiPool,
  pointDiscountEnabled,
  welcomeOfferExpiresAt,
  onClose,
  onCompleteOrder,
}) => {
  const [step, setStep] = useState<CheckoutStep>('select-upi');
  const [selectedUpi, setSelectedUpi] = useState<UpiAppOption>(UPI_APPS[0]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const [utrInput, setUtrInput] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState('');
  const [receiptSizeLabel, setReceiptSizeLabel] = useState('');
  const [utrError, setUtrError] = useState('');
  const [receiptError, setReceiptError] = useState('');

  const poolAccount = useMemo(
    () => pickPoolUpi(order.orderCode, undefined, upiPool ?? UPI_POOL),
    [order.orderCode, upiPool]
  );

  const boostQuote = useMemo(
    () =>
      computeBoostedOrderCommission({
        amountInr: order.amount,
        welcomeOfferExpiresAt,
      }),
    [order.amount, welcomeOfferExpiresAt]
  );

  const effectiveCommissionPct = boostQuote.commissionPct;

  const instrumentDetails = useMemo(
    () =>
      buildInstrumentDetails(
        order,
        selectedUpi.name,
        pointDiscountEnabled,
        effectiveCommissionPct
      ),
    [order, selectedUpi.name, pointDiscountEnabled, effectiveCommissionPct]
  );

  const effectivePayableInr = instrumentDetails.totalPayableInr;

  const effectiveOrder = useMemo<LiveOrder>(
    () => ({
      ...order,
      platformFeeInr: 0,
      pointDiscountInr: instrumentDetails.pointDiscountInr,
      commissionInr: instrumentDetails.commissionInr,
      totalPayableInr: effectivePayableInr,
    }),
    [order, instrumentDetails.pointDiscountInr, instrumentDetails.commissionInr, effectivePayableInr]
  );

  const upiUri = useMemo(
    () =>
      buildUpiPaymentUri({
        vpa: poolAccount.vpa,
        payeeName: poolAccount.payeeName,
        amountInr: effectivePayableInr,
        orderCode: order.orderCode,
      }),
    [poolAccount.vpa, poolAccount.payeeName, effectivePayableInr, order.orderCode]
  );

  // Generate real scannable QR code data URL via qrcode library
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0A0A0A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Fallback handled gracefully if generation fails
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  // 2-second preparing order & generating QR code transition
  useEffect(() => {
    if (step !== 'preparing') return;
    const timer = window.setTimeout(() => {
      setStep('qr-pay');
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [step]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFileName(file.name);
    const kb = Math.max(1, Math.round(file.size / 1024));
    setReceiptSizeLabel(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setReceiptPreviewUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setReceiptPreviewUrl('');
    }
    setReceiptError('');
  };

  const handleClearReceipt = () => {
    setReceiptFileName('');
    setReceiptPreviewUrl('');
    setReceiptSizeLabel('');
  };

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCheckoutSubmission({
      utr: utrInput,
      receiptFileName,
    });
    setUtrError(check.utrError ?? '');
    setReceiptError(check.receiptError ?? '');
    if (!check.valid) return;

    onCompleteOrder({
      order: effectiveOrder,
      upiAppName: selectedUpi.name,
      poolUpiVpa: poolAccount.vpa,
      poolBankName: poolAccount.bankName,
      utr: check.normalizedUtr,
      receiptFileName,
      receiptDataUrl: receiptPreviewUrl || undefined,
    });
  };

  const stepLabel =
    step === 'select-upi'
      ? 'Step 1 of 3 · Choose Payment UPI App'
      : step === 'details'
      ? 'Step 2 of 3 · Instrument & Settlement Specs'
      : step === 'preparing'
      ? 'Allocating UPI Pool & Generating QR'
      : 'Step 3 of 3 · Scan QR, Enter 12-Digit UTR & Receipt';

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="caught-order-checkout-title"
      data-testid="caught-order-checkout-modal"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-700">{stepLabel}</p>
            <h2
              id="caught-order-checkout-title"
              className="text-lg sm:text-xl font-bold text-neutral-950 truncate mt-0.5"
            >
              {order.orderType === 'USDT'
                ? `${order.usdtQty ?? 0} USDT Instant Buy`
                : order.planName}
            </h2>
            <p className="text-xs text-neutral-500 font-mono mt-0.5">
              Order {order.orderCode} · Exact Payable:{' '}
              <span className="text-neutral-950 font-bold" data-testid="checkout-header-payable">
                {formatCurrency(effectivePayableInr)}
              </span>
              {instrumentDetails.pointDiscountInr > 0 && (
                <span className="text-emerald-600 font-semibold ml-1.5">
                  (Point System -₹{instrumentDetails.pointDiscountInr.toFixed(2)})
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order checkout"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: SELECT PAYMENT UPI APP WITH REAL APP ICONS */}
        {step === 'select-upi' && (
          <div className="space-y-4" data-testid="checkout-step-select-upi">
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3 overflow-hidden">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-500">
                  Order Locked · +{effectiveCommissionPct.toFixed(1)}% Commission ({formatCurrency(instrumentDetails.commissionInr)})
                  {boostQuote.isBoosted && (
                    <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                      +1.3% 48h Boost
                    </span>
                  )}
                </p>
                <p className="text-sm font-bold text-neutral-950 mt-0.5 truncate">
                  {order.orderType} · {order.orderCode} ({order.traderHandle})
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-neutral-500 whitespace-nowrap">
                  {instrumentDetails.pointDiscountInr > 0
                    ? `Payable (Point -₹${instrumentDetails.pointDiscountInr.toFixed(2)})`
                    : 'Amount Due (0% Fee)'}
                </p>
                <p
                  data-testid="checkout-step1-payable"
                  className="text-base font-extrabold font-mono text-amber-700 tabular-nums whitespace-nowrap"
                >
                  {formatCurrency(effectivePayableInr)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-2.5">
                Select which UPI app you want to pay with:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {UPI_APPS.map((app) => {
                  const isSelected = selectedUpi.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedUpi(app)}
                      aria-pressed={isSelected}
                      data-testid={`upi-option-${app.id}`}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 min-h-[60px] transition-colors ${
                        isSelected
                          ? 'bg-amber-50 border-amber-500 text-neutral-950 shadow-xs'
                          : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300 text-neutral-800'
                      }`}
                    >
                      <UpiAppIcon id={app.id} className="w-9 h-9 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-neutral-950 truncate">
                          {app.name}
                        </p>
                        <p className="text-[10px] text-neutral-500 truncate">
                          {app.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep('details')}
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Continue with {selectedUpi.name}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: INSTRUMENT & EXECUTION DETAILS */}
        {step === 'details' && (
          <div className="space-y-4" data-testid="checkout-step-details">
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UpiAppIcon id={selectedUpi.id} className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-neutral-500">Selected Payment Rail</p>
                  <p className="text-sm font-bold text-neutral-950 truncate">
                    {selectedUpi.name} · {selectedUpi.tagline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('select-upi')}
                className="text-xs font-semibold text-amber-700 hover:underline shrink-0 min-h-[36px] px-2"
              >
                Change
              </button>
            </div>

            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2.5 text-xs">
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                Instrument &amp; Settlement Dossier
              </p>
              <dl className="space-y-2">
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-200 min-w-0">
                  <dt className="text-neutral-500 shrink-0">Instrument Code</dt>
                  <dd className="font-mono font-semibold text-neutral-950 text-right min-w-0 truncate">
                    {instrumentDetails.instrumentCode}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-200 min-w-0">
                  <dt className="text-neutral-500 shrink-0">ISIN / Escrow Ref</dt>
                  <dd className="font-mono text-neutral-800 text-right min-w-0 truncate">
                    {instrumentDetails.isinOrEscrowRef}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-200 min-w-0">
                  <dt className="text-neutral-500 shrink-0">Execution Desk</dt>
                  <dd className="text-neutral-800 text-right min-w-0 truncate">
                    {instrumentDetails.counterpartyDesk}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-200 min-w-0">
                  <dt className="text-neutral-500 shrink-0">Clearing Rail</dt>
                  <dd className="text-neutral-800 text-right min-w-0 truncate">
                    {instrumentDetails.clearingRail}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-200 min-w-0">
                  <dt className="text-neutral-500 shrink-0">Settlement Window</dt>
                  <dd className="text-emerald-600 font-semibold text-right min-w-0 truncate">
                    {instrumentDetails.settlementWindow}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 min-w-0">
                  <dt className="text-neutral-500 shrink-0">Merchant Category</dt>
                  <dd className="font-mono text-neutral-700 text-right min-w-0 truncate">
                    {instrumentDetails.merchantCategory}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 text-neutral-700 min-w-0">
                <span className="truncate">Order Amount ({instrumentDetails.orderSideLabel})</span>
                <span className="font-mono text-neutral-950 tabular-nums shrink-0">
                  {formatCurrency(instrumentDetails.baseAmountInr)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-neutral-700">
                <span>Platform Fee</span>
                <span className="font-mono text-emerald-600 font-semibold tabular-nums">
                  ₹0.00 (0% Fee)
                </span>
              </div>
              {instrumentDetails.pointDiscountInr > 0 && (
                <div className="flex items-center justify-between gap-2 text-emerald-700">
                  <span>Point System Reward</span>
                  <span className="font-mono font-bold tabular-nums">
                    -{formatCurrency(instrumentDetails.pointDiscountInr)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-emerald-700">
                <span>
                  {effectiveCommissionPct.toFixed(1)}% Order Commission (Wallet Credit)
                  {boostQuote.isBoosted ? ' · Boosted' : ''}
                </span>
                <span className="font-mono font-bold tabular-nums">
                  +{formatCurrency(instrumentDetails.commissionInr)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-neutral-200 font-bold text-neutral-950 text-sm">
                <span>Exact UPI Payment Amount</span>
                <span className="font-mono text-amber-700 tabular-nums">
                  {formatCurrency(effectivePayableInr)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-neutral-600">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Escrow lock active. Pay exact INR via QR to unlock +{formatCurrency(instrumentDetails.commissionInr)} ({effectiveCommissionPct.toFixed(1)}% commission) straight into your wallet.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('select-upi')}
                className="min-h-[48px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-neutral-300 text-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep('preparing')}
                className="flex-1 min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Pay {formatCurrency(effectivePayableInr)} Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: 2-SECOND ANIMATION — PREPARING ORDER / GENERATING QR CODE */}
        {step === 'preparing' && (
          <div
            className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-5"
            data-testid="checkout-step-preparing"
          >
            <div className="relative w-20 h-20 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl border-2 border-amber-400/50 animate-ping" />
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-400 flex items-center justify-center">
                <QrCode className="w-8 h-8 text-amber-600 animate-pulse" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-neutral-950">
                Preparing order for you...
              </h3>
              <p className="text-xs font-semibold text-amber-700">
                Generating QR code · Allocating verified pool UPI
              </p>
              <p className="text-[11px] text-neutral-500">
                Pre-filling exact amount {formatCurrency(effectivePayableInr)} for {selectedUpi.name}
              </p>
            </div>

            <div className="w-full max-w-xs h-1.5 rounded-full bg-neutral-200 overflow-hidden">
              <motion.div
                initial={{ width: '8%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.9, ease: 'easeInOut' }}
                className="h-full bg-[#FFD600] rounded-full"
              />
            </div>
          </div>
        )}

        {/* STEP 4: POOL UPI QR CODE WITH EXACT PRE-FILLED AMOUNT + 12-DIGIT UTR + RECEIPT */}
        {step === 'qr-pay' && (
          <form
            onSubmit={handleSubmitVerification}
            className="space-y-4"
            data-testid="checkout-step-qr-pay"
          >
            <div className="p-4 rounded-2xl bg-neutral-50 border border-amber-300 flex flex-col sm:flex-row items-center gap-4">
              {/* Real Scannable QR Code Card */}
              <div className="p-3 rounded-xl bg-white border border-neutral-200 shrink-0 shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR code for ${formatCurrency(effectivePayableInr)}`}
                    data-testid="pool-upi-qr-image"
                    className="w-40 h-40 block"
                  />
                ) : (
                  <div className="w-40 h-40 flex items-center justify-center text-xs text-neutral-800 font-semibold">
                    Generating QR…
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <UpiAppIcon id={selectedUpi.id} className="w-6 h-6 shrink-0" />
                  <span className="text-xs font-bold text-neutral-950">
                    Scan via {selectedUpi.name}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] text-neutral-500">
                    Amount to Pay
                    {instrumentDetails.pointDiscountInr > 0 && (
                      <span className="text-emerald-600 font-semibold ml-1">
                        (Point -₹{instrumentDetails.pointDiscountInr.toFixed(2)})
                      </span>
                    )}
                  </p>
                  <p
                    className="text-2xl font-extrabold font-mono text-amber-700 tabular-nums"
                    data-testid="qr-prefilled-amount"
                  >
                    {formatCurrency(effectivePayableInr)}
                  </p>
                  <p className="text-xs text-emerald-600 font-semibold mt-0.5">
                    +{formatCurrency(instrumentDetails.commissionInr)} ({effectiveCommissionPct.toFixed(1)}% Commission) to Wallet
                  </p>
                </div>

                <div
                  className="p-2.5 rounded-xl bg-white border border-neutral-200 min-w-0 overflow-hidden"
                  data-testid="allocated-pool-node"
                >
                  <p className="text-[10px] text-neutral-500 truncate">
                    Allocated Treasury Node ({poolAccount.poolCode})
                  </p>
                  <p className="text-xs font-bold text-neutral-950 mt-0.5 truncate">
                    {poolAccount.bankName}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-medium mt-0.5 truncate">
                    Encrypted Escrow Routing · Pay via QR
                  </p>
                </div>

                <a
                  href={
                    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
                      ? buildAndroidUpiIntentUri({
                          vpa: poolAccount.vpa,
                          payeeName: poolAccount.payeeName,
                          amountInr: effectivePayableInr,
                          orderCode: order.orderCode,
                          androidPackage: selectedUpi.androidPackage,
                        })
                      : upiUri
                  }
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Open {selectedUpi.name} UPI Intent</span>
                </a>
              </div>
            </div>

            {/* 12-Digit UTR Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="utr-input" className="font-semibold text-neutral-950">
                  12-Digit UTR / UPI Reference Number
                </label>
                <span className="font-mono text-neutral-500 tabular-nums">
                  {utrInput.trim().length}/12 digits
                </span>
              </div>
              <input
                id="utr-input"
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={utrInput}
                onChange={(e) => {
                  const next = e.target.value.replace(/\s+/g, '');
                  setUtrInput(next);
                  if (utrError) setUtrError('');
                }}
                placeholder="Enter exact 12-digit UTR (e.g. 432819045128)"
                className="w-full min-h-[48px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono font-bold text-neutral-950 tracking-wider outline-none"
              />
              {utrError && (
                <p className="text-xs text-red-600" role="alert">
                  {utrError}
                </p>
              )}
            </div>

            {/* Transaction Receipt Upload */}
            <div className="space-y-1.5">
              <label htmlFor="receipt-upload" className="block text-xs font-semibold text-neutral-950">
                Transaction Receipt Screenshot / PDF
              </label>

              {receiptFileName ? (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-300 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {receiptPreviewUrl ? (
                      <img
                        src={receiptPreviewUrl}
                        alt="Uploaded payment receipt preview"
                        className="w-11 h-11 rounded-lg object-cover border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-white border border-neutral-200 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-amber-600" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        {receiptFileName}
                      </p>
                      <p className="text-[11px] text-emerald-600 font-medium">
                        Receipt attached {receiptSizeLabel ? `· ${receiptSizeLabel}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearReceipt}
                    aria-label="Remove uploaded receipt"
                    className="min-h-[36px] px-2.5 rounded-lg bg-white border border-neutral-200 text-xs text-neutral-700 hover:text-neutral-950"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="receipt-upload"
                  className="flex items-center justify-center gap-2.5 p-4 rounded-xl bg-neutral-50 border border-dashed border-neutral-300 hover:border-amber-500 cursor-pointer text-xs text-neutral-700 transition-colors"
                >
                  <Upload className="w-4 h-4 text-amber-600" />
                  <span>Upload UPI Payment Receipt (PNG, JPG, PDF)</span>
                </label>
              )}

              <input
                id="receipt-upload"
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="sr-only"
              />

              {receiptError && (
                <p className="text-xs text-red-600" role="alert">
                  {receiptError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Verify 12-Digit UTR &amp; Complete Order</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
