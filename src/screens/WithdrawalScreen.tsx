import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { BankOrUpiIcon } from '../components/BankIcons';
import type { PaymentMethod } from '../types/bropay';
import type { AdminWithdrawalRequest, UserAccountStatus } from '../utils/admin';
import { formatCurrency } from '../utils/finance';
import {
  FailedCrossIcon,
  PendingHourglassIcon,
  SuccessTickIcon,
} from '../components/BroPayStatusIcons';
import {
  checkWithdrawalEligibility,
  hasCustomWithdrawalConstraints,
} from '../utils/withdrawal';

interface WithdrawalScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  accountStatus: UserAccountStatus;
  walletFrozen: boolean;
  paymentMethods: PaymentMethod[];
  withdrawalRequests: AdminWithdrawalRequest[];
  dailyCountLimit?: number;
  todayCountUsed?: number;
  dailyAmountLimit?: number;
  todayAmountUsed?: number;
  withdrawalRuleNote?: string;
  onBack: () => void;
  onAddPaymentMethod: () => void;
  onSetPrimaryMethod: (methodId: string) => void;
  onSubmitWithdrawalRequest: (
    amount: number,
    primaryMethod: PaymentMethod
  ) => Promise<void>;
  onMethodIssuePopup?: (primaryMethod: PaymentMethod) => void;
}

export const WithdrawalScreen: React.FC<WithdrawalScreenProps> = ({
  walletBalance,
  maskBalances,
  accountStatus,
  walletFrozen,
  paymentMethods,
  withdrawalRequests,
  dailyCountLimit,
  todayCountUsed = 0,
  dailyAmountLimit,
  todayAmountUsed = 0,
  withdrawalRuleNote,
  onBack,
  onAddPaymentMethod,
  onSetPrimaryMethod,
  onSubmitWithdrawalRequest,
  onMethodIssuePopup,
}) => {
  const [bounceOn, setBounceOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [eligibilityError, setEligibilityError] = useState('');
  const bounceTimerRef = useRef<number | null>(null);

  const activePending = useMemo(
    () => withdrawalRequests.find((w) => w.status === 'pending') ?? null,
    [withdrawalRequests]
  );

  const primaryMethod = useMemo(() => {
    if (activePending) {
      return (
        paymentMethods.find((pm) => pm.id === activePending.paymentMethodId) ??
        paymentMethods.find((pm) => pm.isPrimary) ??
        paymentMethods[0] ??
        null
      );
    }
    return paymentMethods.find((pm) => pm.isPrimary) ?? paymentMethods[0] ?? null;
  }, [activePending, paymentMethods]);

  const eligibility = useMemo(
    () =>
      checkWithdrawalEligibility({
        walletBalance,
        accountStatus,
        walletFrozen,
        hasPrimaryMethod: Boolean(primaryMethod),
        primaryMethodKind: primaryMethod?.kind,
        hasPendingWithdrawal: Boolean(activePending),
        dailyCountLimit,
        todayCountUsed,
        dailyAmountLimit,
        todayAmountUsed,
      }),
    [
      walletBalance,
      accountStatus,
      walletFrozen,
      primaryMethod,
      activePending,
      dailyCountLimit,
      todayCountUsed,
      dailyAmountLimit,
      todayAmountUsed,
    ]
  );

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
    };
  }, []);

  // Clear bounce error when balance or method changes and becomes eligible
  useEffect(() => {
    if (eligibility.eligible && eligibilityError) {
      setEligibilityError('');
    }
  }, [eligibility.eligible, eligibilityError]);

  const renderMethodIcon = (pm: Partial<PaymentMethod>) => (
    <BankOrUpiIcon
      kind={pm.kind}
      label={pm.label}
      provider={pm.provider}
      identifier={pm.identifier}
      size="sm"
    />
  );

  const handleToggleSwitch = async () => {
    if (!primaryMethod || submitting || activePending) return;

    if (primaryMethod.kind !== 'bank') {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      setBounceOn(true);
      setEligibilityError(
        'We are facing issues with UPI & Cards right now. Please try with a Bank Account.'
      );
      bounceTimerRef.current = window.setTimeout(() => {
        setBounceOn(false);
        onMethodIssuePopup?.(primaryMethod);
      }, 320);
      return;
    }

    if (!eligibility.eligible) {
      // Animate toggle ON briefly, then snap back OFF with the clear reason
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      setBounceOn(true);
      setEligibilityError(
        eligibility.reason ?? 'Account is not currently eligible for withdrawal.'
      );
      bounceTimerRef.current = window.setTimeout(() => {
        setBounceOn(false);
      }, 450);
      return;
    }

    setEligibilityError('');
    setSubmitting(true);
    try {
      await onSubmitWithdrawalRequest(eligibility.withdrawAmount, primaryMethod);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="withdrawal-screen">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from withdrawal screen"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-800 shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-neutral-950 leading-tight truncate">
              Withdraw &amp; Sell Payout
            </h1>
            <p className="text-[11px] text-neutral-500 leading-tight truncate">
              Select Primary Bank Account &amp; turn ON toggle to auto-settle ×10 amount
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddPaymentMethod}
          className="min-h-[36px] px-3 rounded-xl bg-amber-50 border border-amber-300 hover:border-amber-500 text-xs font-semibold text-amber-700 inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Method</span>
        </button>
      </div>

      {/* Wallet & Multiple-of-10 Payout Breakdown Card */}
      <section className="p-4 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-500">Available Wallet Balance</p>
            <p
              data-testid="withdraw-available-balance"
              className="text-2xl font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5 truncate"
            >
              {formatCurrency(walletBalance, maskBalances)}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl shrink-0 whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {hasCustomWithdrawalConstraints({
                dailyCountLimit,
                dailyAmountLimit,
                withdrawalRuleNote,
              })
                ? [
                    dailyCountLimit && dailyCountLimit > 0
                      ? `${todayCountUsed}/${dailyCountLimit} today`
                      : null,
                    dailyAmountLimit && dailyAmountLimit > 0
                      ? `₹${todayAmountUsed.toLocaleString('en-IN')}/₹${dailyAmountLimit.toLocaleString('en-IN')}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Custom Payout Rules'
                : 'Unlimited · Zero Fee'}
            </span>
          </div>
        </div>

        {hasCustomWithdrawalConstraints({
          dailyCountLimit,
          dailyAmountLimit,
          withdrawalRuleNote,
        }) && (
          <div
            data-testid="withdrawal-admin-rules-banner"
            className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1"
          >
            <p className="font-bold">Admin Withdrawal Rules Active</p>
            <p className="leading-relaxed">
              {[
                dailyCountLimit && dailyCountLimit > 0
                  ? `Daily Payout Limit: ${todayCountUsed}/${dailyCountLimit} used today`
                  : null,
                dailyAmountLimit && dailyAmountLimit > 0
                  ? `Daily Volume Limit: ₹${todayAmountUsed.toLocaleString('en-IN')} / ₹${dailyAmountLimit.toLocaleString('en-IN')}`
                  : null,
                withdrawalRuleNote?.trim() || null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2.5 border-t border-neutral-200 text-xs">
          <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 min-w-0">
            <p className="text-[10px] text-neutral-500 uppercase tracking-wide font-semibold truncate">
              Withdrawable (×10)
            </p>
            <p
              data-testid="withdraw-multiple-ten-amount"
              className="text-sm sm:text-base font-extrabold font-mono text-amber-700 tabular-nums mt-0.5 truncate"
            >
              {activePending
                ? formatCurrency(activePending.amount, maskBalances)
                : formatCurrency(eligibility.withdrawAmount, maskBalances)}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 min-w-0">
            <p className="text-[10px] text-neutral-500 uppercase tracking-wide font-semibold truncate">
              {activePending ? 'Left in Wallet' : 'Balance After Toggle'}
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5 truncate">
              {activePending
                ? formatCurrency(walletBalance, maskBalances)
                : formatCurrency(eligibility.remainingBalance, maskBalances)}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 min-w-0">
            <p className="text-[10px] text-neutral-500 uppercase tracking-wide font-semibold truncate">
              Payout Status
            </p>
            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
              {activePending ? (
                <>
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span className="text-xs font-bold text-emerald-700 truncate">
                    Working · Auto-Settling
                  </span>
                </>
              ) : (
                <span className="text-xs font-semibold text-neutral-700 truncate">
                  {eligibility.eligible
                    ? 'Ready to Toggle ON'
                    : primaryMethod && primaryMethod.kind !== 'bank'
                    ? 'Bank Account Only'
                    : 'Min ₹100 (×10)'}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CASE A: NO PAYMENT METHOD ADDED -> PROMPT TO ADD PAYMENT METHOD */}
      {paymentMethods.length === 0 ? (
        <section
          data-testid="withdraw-no-method-prompt"
          className="p-6 sm:p-8 rounded-2xl bg-white border border-amber-300 shadow-xs text-center space-y-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
            <Building2 className="w-7 h-7" />
          </div>
          <div className="max-w-sm mx-auto space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-neutral-950">
              Add Payment Method First
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Add your Bank Account and set it as Primary. Then turn ON the toggle key to automatically settle your eligible multiple-of-₹10 payout.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddPaymentMethod}
            data-testid="withdraw-add-method-cta"
            className="min-h-[46px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment Method</span>
          </button>
        </section>
      ) : (
        <section
          aria-label="Primary payout method selection"
          className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Select Primary Tool &amp; Toggle Key
              </h2>
              <p className="text-[11px] text-neutral-500">
                {activePending
                  ? 'Green light stays ON while your Primary Bank payout is auto-processing.'
                  : 'Tap Set Primary on a Bank Account, then turn ON the toggle for automated settlement.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {paymentMethods.map((pm) => {
              const isPrimary = primaryMethod?.id === pm.id;
              const isLiveWorking = Boolean(
                activePending && activePending.paymentMethodId === pm.id
              );
              const isToggleVisuallyOn = isPrimary && (isLiveWorking || submitting || bounceOn);

              return (
                <div
                  key={pm.id}
                  data-testid={`withdraw-method-card-${pm.id}`}
                  className={`p-3.5 rounded-xl border transition-all min-w-0 overflow-hidden ${
                    isLiveWorking
                      ? 'bg-emerald-50/75 border-emerald-400 shadow-sm ring-1 ring-emerald-300/60'
                      : isPrimary
                      ? 'bg-amber-50/75 border-amber-400 shadow-xs'
                      : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  {/* Top Row: Icon + Status + Toggle Switch on Primary */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-neutral-200/75">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {renderMethodIcon(pm)}
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isLiveWorking && (
                          <span
                            data-testid="primary-working-green-light"
                            className="relative flex h-2.5 w-2.5 shrink-0"
                            title="Working · Automated Settlement Active"
                          >
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wide truncate ${
                            isLiveWorking
                              ? 'text-emerald-700'
                              : isPrimary
                              ? 'text-amber-700'
                              : 'text-neutral-500'
                          }`}
                        >
                          {isLiveWorking
                            ? 'Primary · Working'
                            : isPrimary
                            ? 'Primary Tool'
                            : 'Saved Tool'}
                        </span>
                      </div>
                    </div>

                    {isPrimary ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-bold ${
                            isLiveWorking
                              ? 'text-emerald-700'
                              : bounceOn
                              ? 'text-amber-700'
                              : 'text-neutral-700'
                          }`}
                        >
                          {submitting
                            ? 'Sending...'
                            : isLiveWorking
                            ? 'Working ON'
                            : bounceOn
                            ? 'Checking...'
                            : 'Withdraw OFF'}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isToggleVisuallyOn}
                          aria-label={`Toggle withdrawal request for primary method ${pm.label}`}
                          data-testid="primary-withdraw-toggle"
                          disabled={submitting || Boolean(activePending)}
                          onClick={() => {
                            void handleToggleSwitch();
                          }}
                          className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            isToggleVisuallyOn
                              ? 'bg-emerald-500 border-emerald-600 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                              : 'bg-neutral-300 border-neutral-400 hover:bg-amber-300 hover:border-amber-500 cursor-pointer'
                          } ${activePending ? 'cursor-not-allowed' : ''}`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                              isToggleVisuallyOn ? 'translate-x-7' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(activePending)}
                        onClick={() => {
                          setEligibilityError('');
                          onSetPrimaryMethod(pm.id);
                        }}
                        className={`text-[11px] font-semibold py-1 ${
                          activePending
                            ? 'text-neutral-400 cursor-not-allowed'
                            : 'text-amber-700 hover:underline'
                        }`}
                      >
                        {activePending ? 'Locked' : 'Set Primary'}
                      </button>
                    )}
                  </div>

                  <p className="text-sm font-bold text-neutral-950 truncate">{pm.label}</p>
                  <p className="text-xs font-mono text-neutral-600 truncate mt-0.5">
                    {pm.identifier}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                    {pm.provider} · {pm.kind.toUpperCase()}
                  </p>

                  {/* Live Green Working Strip while awaiting Admin */}
                  {isLiveWorking && activePending && (
                    <div
                      data-testid="withdraw-live-working-banner"
                      className="mt-3 p-2.5 rounded-lg bg-emerald-100/80 border border-emerald-300 flex items-center justify-between gap-2 text-[11px] min-w-0"
                    >
                      <span className="font-bold text-emerald-800 truncate min-w-0 font-mono tabular-nums">
                        Active Payout: {formatCurrency(activePending.amount, maskBalances)}
                      </span>
                      <span className="font-mono text-emerald-700 shrink-0 whitespace-nowrap">
                        {activePending.referenceId}
                      </span>
                    </div>
                  )}

                  {/* Eligibility Failure Reason when toggle bounces back OFF */}
                  {isPrimary && !isLiveWorking && eligibilityError && (
                    <div
                      role="alert"
                      data-testid="withdraw-eligibility-error"
                      className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-[11px] text-red-700"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                      <span className="font-medium leading-relaxed">{eligibilityError}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Withdrawal Requests Feed */}
      {withdrawalRequests.length > 0 && (
        <section
          aria-label="Submitted withdrawal requests"
          className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2.5"
        >
          <h2 className="text-sm font-bold text-neutral-950">Withdrawal Requests</h2>
          <div className="space-y-2">
            {withdrawalRequests.slice(0, 6).map((req) => (
              <div
                key={req.id}
                data-testid={`user-withdrawal-row-${req.referenceId}`}
                className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3 overflow-hidden"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <BankOrUpiIcon
                    kind={req.methodKind}
                    label={req.methodLabel}
                    provider={req.methodProvider}
                    identifier={req.methodIdentifier}
                    size="sm"
                  />
                  {req.status === 'pending' ? (
                    <PendingHourglassIcon className="w-6 h-6 shrink-0" />
                  ) : req.status === 'accepted' ? (
                    <SuccessTickIcon className="w-6 h-6 shrink-0" />
                  ) : (
                    <FailedCrossIcon className="w-6 h-6 shrink-0" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0 text-xs">
                      <span className="font-bold text-neutral-950 truncate min-w-0">
                        {req.methodLabel}
                      </span>
                      <span aria-hidden="true" className="text-neutral-300 shrink-0">
                        ·
                      </span>
                      <span
                        className={`font-bold uppercase text-[10px] whitespace-nowrap shrink-0 ${
                          req.status === 'accepted'
                            ? 'text-emerald-600'
                            : req.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {req.status === 'accepted'
                          ? 'Success'
                          : req.status === 'rejected'
                          ? 'Failed'
                          : 'Processing'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0 mt-0.5 text-[11px] font-mono text-neutral-500">
                      <span className="truncate min-w-0">
                        {req.methodIdentifier} · {req.methodProvider}
                      </span>
                      <span aria-hidden="true" className="text-neutral-300 shrink-0">
                        ·
                      </span>
                      <span className="whitespace-nowrap shrink-0">{req.referenceId}</span>
                    </div>
                    {req.status === 'rejected' && req.rejectionReason && (
                      <p className="text-[11px] text-red-600 mt-0.5 truncate">
                        {req.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-neutral-950 tabular-nums whitespace-nowrap">
                    {formatCurrency(req.amount, maskBalances)}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-neutral-500 tabular-nums whitespace-nowrap mt-0.5">
                    {req.submittedAt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
