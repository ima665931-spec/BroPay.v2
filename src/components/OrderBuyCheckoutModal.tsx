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
import { PLATFORM_FEE_PCT } from '../utils/orders';
import {
  UPI_APPS,
  UPI_POOL,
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
  onClose: () => void;
  onCompleteOrder: (payload: CaughtOrderCompletionPayload) => void;
}

export const OrderBuyCheckoutModal: React.FC<OrderBuyCheckoutModalProps> = ({
  order,
  upiPool,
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

  const instrumentDetails = useMemo(
    () => buildInstrumentDetails(order, selectedUpi.name),
    [order, selectedUpi.name]
  );

  const upiUri = useMemo(
    () =>
      buildUpiPaymentUri({
        vpa: poolAccount.vpa,
        payeeName: poolAccount.payeeName,
        amountInr: order.totalPayableInr,
        orderCode: order.orderCode,
      }),
    [poolAccount.vpa, poolAccount.payeeName, order.totalPayableInr, order.orderCode]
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
      order,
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
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="caught-order-checkout-title"
      data-testid="caught-order-checkout-modal"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/35 p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FFD600]">{stepLabel}</p>
            <h2
              id="caught-order-checkout-title"
              className="text-lg sm:text-xl font-bold text-white truncate mt-0.5"
            >
              {order.orderType === 'USDT'
                ? `${order.usdtQty ?? 0} USDT Instant Buy`
                : order.planName}
            </h2>
            <p className="text-xs text-neutral-400 font-mono mt-0.5">
              Order {order.orderCode} · Exact Payable:{' '}
              <span className="text-white font-bold">
                {formatCurrency(order.totalPayableInr)}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order checkout"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: SELECT PAYMENT UPI APP WITH REAL SVG BRAND ICONS */}
        {step === 'select-upi' && (
          <div className="space-y-4" data-testid="checkout-step-select-upi">
            <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-neutral-400">Order Locked For You</p>
                <p className="text-sm font-bold text-white mt-0.5">
                  {order.orderType} · {order.orderCode} ({order.traderHandle})
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-neutral-400">Amount Due (incl. {PLATFORM_FEE_PCT}% fee)</p>
                <p className="text-base font-extrabold font-mono text-[#FFD600] tabular-nums">
                  {formatCurrency(order.totalPayableInr)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-neutral-300 mb-2.5">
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
                          ? 'bg-[#FFD600]/10 border-[#FFD600] text-white'
                          : 'bg-[#0A0A0A] border-neutral-800 hover:border-neutral-700 text-neutral-200'
                      }`}
                    >
                      <UpiAppIcon id={app.id} className="w-9 h-9 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {app.name}
                        </p>
                        <p className="text-[10px] text-neutral-400 truncate">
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
            <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UpiAppIcon id={selectedUpi.id} className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-neutral-400">Selected Payment Rail</p>
                  <p className="text-sm font-bold text-white truncate">
                    {selectedUpi.name} · {selectedUpi.tagline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('select-upi')}
                className="text-xs font-semibold text-[#FFD600] hover:underline shrink-0 min-h-[36px] px-2"
              >
                Change
              </button>
            </div>

            <div className="rounded-xl bg-[#0A0A0A] border border-neutral-800 p-4 space-y-2.5 text-xs">
              <p className="text-xs font-bold text-[#FFD600] uppercase tracking-wider">
                Instrument &amp; Settlement Dossier
              </p>
              <dl className="space-y-2">
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/80">
                  <dt className="text-neutral-400">Instrument Code</dt>
                  <dd className="font-mono font-semibold text-white text-right">
                    {instrumentDetails.instrumentCode}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/80">
                  <dt className="text-neutral-400">ISIN / Escrow Ref</dt>
                  <dd className="font-mono text-neutral-200 text-right">
                    {instrumentDetails.isinOrEscrowRef}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/80">
                  <dt className="text-neutral-400">Execution Desk</dt>
                  <dd className="text-neutral-200 text-right">
                    {instrumentDetails.counterpartyDesk}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/80">
                  <dt className="text-neutral-400">Clearing Rail</dt>
                  <dd className="text-neutral-200 text-right">
                    {instrumentDetails.clearingRail}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5 border-b border-neutral-800/80">
                  <dt className="text-neutral-400">Settlement Window</dt>
                  <dd className="text-emerald-400 font-semibold text-right">
                    {instrumentDetails.settlementWindow}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <dt className="text-neutral-400">Merchant Category</dt>
                  <dd className="font-mono text-neutral-300 text-right">
                    {instrumentDetails.merchantCategory}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl bg-[#0A0A0A] border border-neutral-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-neutral-300">
                <span>Order Allocation ({instrumentDetails.orderSideLabel})</span>
                <span className="font-mono text-white tabular-nums">
                  {formatCurrency(instrumentDetails.baseAmountInr)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-300">
                <span>BroPay Platform Fee ({PLATFORM_FEE_PCT}%)</span>
                <span className="font-mono text-[#FFD600] tabular-nums">
                  {formatCurrency(instrumentDetails.platformFeeInr)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-neutral-800 font-bold text-white text-sm">
                <span>Exact UPI Payment Amount</span>
                <span className="font-mono text-[#FFD600] tabular-nums">
                  {formatCurrency(instrumentDetails.totalPayableInr)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-[#FFD600] shrink-0" />
              <span>
                Escrow lock active. Amount is pre-filled in your UPI QR — pay exact INR and submit 12-digit UTR.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('select-upi')}
                className="min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-neutral-700 text-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep('preparing')}
                className="flex-1 min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Pay {formatCurrency(instrumentDetails.totalPayableInr)} Now</span>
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
              <div className="absolute inset-0 rounded-2xl border-2 border-[#FFD600]/30 animate-ping" />
              <div className="w-16 h-16 rounded-2xl bg-[#0A0A0A] border border-[#FFD600] flex items-center justify-center">
                <QrCode className="w-8 h-8 text-[#FFD600] animate-pulse" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">
                Preparing order for you...
              </h3>
              <p className="text-xs font-semibold text-[#FFD600]">
                Generating QR code · Allocating verified pool UPI
              </p>
              <p className="text-[11px] text-neutral-400">
                Pre-filling exact amount {formatCurrency(order.totalPayableInr)} for {selectedUpi.name}
              </p>
            </div>

            <div className="w-full max-w-xs h-1.5 rounded-full bg-neutral-800 overflow-hidden">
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
            <div className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#FFD600]/35 flex flex-col sm:flex-row items-center gap-4">
              {/* Real Scannable QR Code Card */}
              <div className="p-3 rounded-xl bg-white shrink-0 shadow-sm">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR code for ${formatCurrency(order.totalPayableInr)}`}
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
                  <span className="text-xs font-bold text-white">
                    Scan via {selectedUpi.name}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] text-neutral-400">Amount to Pay</p>
                  <p
                    className="text-2xl font-extrabold font-mono text-[#FFD600] tabular-nums"
                    data-testid="qr-prefilled-amount"
                  >
                    {formatCurrency(order.totalPayableInr)}
                  </p>
                </div>

                <div
                  className="p-2.5 rounded-xl bg-[#141414] border border-neutral-800"
                  data-testid="allocated-pool-node"
                >
                  <p className="text-[10px] text-neutral-400">
                    Allocated Treasury Node ({poolAccount.poolCode})
                  </p>
                  <p className="text-xs font-bold text-white mt-0.5">
                    {poolAccount.bankName}
                  </p>
                  <p className="text-[10px] text-emerald-400 mt-0.5">
                    Encrypted Escrow Routing · Pay via QR
                  </p>
                </div>

                <a
                  href={upiUri}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#FFD600] hover:underline"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Open {selectedUpi.name} UPI Intent</span>
                </a>
              </div>
            </div>

            {/* 12-Digit UTR Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="utr-input" className="font-semibold text-white">
                  12-Digit UTR / UPI Reference Number
                </label>
                <span className="font-mono text-neutral-400 tabular-nums">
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
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm font-mono font-bold text-white tracking-wider outline-none"
              />
              {utrError && (
                <p className="text-xs text-red-400" role="alert">
                  {utrError}
                </p>
              )}
            </div>

            {/* Transaction Receipt Upload */}
            <div className="space-y-1.5">
              <label htmlFor="receipt-upload" className="block text-xs font-semibold text-white">
                Transaction Receipt Screenshot / PDF
              </label>

              {receiptFileName ? (
                <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#FFD600]/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {receiptPreviewUrl ? (
                      <img
                        src={receiptPreviewUrl}
                        alt="Uploaded payment receipt preview"
                        className="w-11 h-11 rounded-lg object-cover border border-neutral-700 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[#141414] border border-neutral-800 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[#FFD600]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {receiptFileName}
                      </p>
                      <p className="text-[11px] text-emerald-400">
                        Receipt attached {receiptSizeLabel ? `· ${receiptSizeLabel}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearReceipt}
                    aria-label="Remove uploaded receipt"
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#141414] border border-neutral-800 text-xs text-neutral-300 hover:text-white"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="receipt-upload"
                  className="flex items-center justify-center gap-2.5 p-4 rounded-xl bg-[#0A0A0A] border border-dashed border-neutral-700 hover:border-[#FFD600] cursor-pointer text-xs text-neutral-300 transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#FFD600]" />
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
                <p className="text-xs text-red-400" role="alert">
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
