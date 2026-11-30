import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { PaymentMethod } from '../types/bropay';
import { formatCurrency, validateTransactionAmount } from '../utils/finance';
import {
  validateP2PRecipientForTransfer,
  type VerifiedBroPayRecipient,
} from '../utils/transfer';

export type WalletActionKind = 'deposit' | 'withdraw' | 'transfer' | 'add-method';

interface WalletActionModalProps {
  kind: WalletActionKind;
  currentUserId: string;
  walletBalance: number;
  paymentMethods: PaymentMethod[];
  onClose: () => void;
  onVerifyRecipient: (query: string) => Promise<VerifiedBroPayRecipient | null>;
  onSubmitDeposit: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitWithdraw: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitTransfer: (
    amount: number,
    recipient: VerifiedBroPayRecipient,
    note: string
  ) => void;
  onAddPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => void;
}

const PRESET_AMOUNTS = [500, 2000, 5000, 10000];

export const WalletActionModal: React.FC<WalletActionModalProps> = ({
  kind,
  currentUserId,
  walletBalance,
  paymentMethods,
  onClose,
  onVerifyRecipient,
  onSubmitDeposit,
  onSubmitWithdraw,
  onSubmitTransfer,
  onAddPaymentMethod,
}) => {
  const [amountStr, setAmountStr] = useState(kind === 'deposit' ? '5000' : '1500');
  const [selectedMethodId, setSelectedMethodId] = useState(
    paymentMethods[0]?.id ?? ''
  );
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Security verification state for P2P transfer
  const [checkingRecipient, setCheckingRecipient] = useState(false);
  const [verifiedRecipient, setVerifiedRecipient] =
    useState<VerifiedBroPayRecipient | null>(null);
  const [recipientCheckMsg, setRecipientCheckMsg] = useState('');
  const [recipientCheckFailed, setRecipientCheckFailed] = useState(false);

  // Add payment method state
  const [pmKind, setPmKind] = useState<'upi' | 'bank' | 'card'>('upi');
  const [pmLabel, setPmLabel] = useState('');
  const [pmIdentifier, setPmIdentifier] = useState('');
  const [pmProvider, setPmProvider] = useState('ICICI Bank');

  const selectedMethod =
    paymentMethods.find((m) => m.id === selectedMethodId) ?? paymentMethods[0];

  // Auto-run security recipient check after short typing pause
  useEffect(() => {
    if (kind !== 'transfer') return;
    const q = recipient.trim();
    if (!q || q.length < 3) {
      setVerifiedRecipient(null);
      setRecipientCheckMsg('');
      setRecipientCheckFailed(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setCheckingRecipient(true);
      setRecipientCheckMsg('');
      setRecipientCheckFailed(false);
      try {
        const match = await onVerifyRecipient(q);
        if (!active) return;
        const guard = validateP2PRecipientForTransfer({
          currentUserId,
          verifiedRecipient: match,
        });
        if (!guard.ok) {
          setVerifiedRecipient(null);
          setRecipientCheckFailed(true);
          setRecipientCheckMsg(guard.error ?? 'Recipient not found on BroPay.');
        } else {
          setVerifiedRecipient(match);
          setRecipientCheckFailed(false);
          setRecipientCheckMsg(
            `Verified BroPay Account · ${match?.displayName} (${match?.handleLabel})`
          );
        }
      } catch (err) {
        if (!active) return;
        setVerifiedRecipient(null);
        setRecipientCheckFailed(true);
        setRecipientCheckMsg(
          err instanceof Error && err.message
            ? err.message
            : 'Security check failed: Unable to verify BroPay recipient.'
        );
      } finally {
        if (active) setCheckingRecipient(false);
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [recipient, kind, currentUserId, onVerifyRecipient]);

  const handleManualVerify = async () => {
    const q = recipient.trim();
    if (!q || q.length < 3) {
      setRecipientCheckFailed(true);
      setRecipientCheckMsg('Enter a @bropay handle, UPI ID, or 10-digit mobile number.');
      return;
    }
    setCheckingRecipient(true);
    setRecipientCheckMsg('');
    setRecipientCheckFailed(false);
    try {
      const match = await onVerifyRecipient(q);
      const guard = validateP2PRecipientForTransfer({
        currentUserId,
        verifiedRecipient: match,
      });
      if (!guard.ok) {
        setVerifiedRecipient(null);
        setRecipientCheckFailed(true);
        setRecipientCheckMsg(guard.error ?? 'Recipient not found on BroPay.');
      } else {
        setVerifiedRecipient(match);
        setRecipientCheckFailed(false);
        setRecipientCheckMsg(
          `Verified BroPay Account · ${match?.displayName} (${match?.handleLabel})`
        );
      }
    } catch (err) {
      setVerifiedRecipient(null);
      setRecipientCheckFailed(true);
      setRecipientCheckMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Security check error while verifying recipient.'
      );
    } finally {
      setCheckingRecipient(false);
    }
  };

  const handleWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountStr);

    if (kind === 'deposit') {
      const check = validateTransactionAmount({
        amount: numericAmount,
        minAmount: 100,
        maxAmount: 200000,
      });
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Invalid deposit amount.');
        return;
      }
      setErrorMsg('');
      onSubmitDeposit(
        numericAmount,
        selectedMethod ? `${selectedMethod.label} (${selectedMethod.identifier})` : 'UPI',
        false
      );
      return;
    }

    if (kind === 'withdraw') {
      const check = validateTransactionAmount({
        amount: numericAmount,
        minAmount: 100,
        maxAmount: 100000,
        availableBalance: walletBalance,
        requireBalanceCheck: true,
      });
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Invalid withdrawal amount.');
        return;
      }
      setErrorMsg('');
      onSubmitWithdraw(
        numericAmount,
        selectedMethod ? `${selectedMethod.label} (${selectedMethod.identifier})` : 'Primary Bank',
        false
      );
      return;
    }

    if (kind === 'transfer') {
      let target = verifiedRecipient;
      if (!target && recipient.trim().length >= 3) {
        setCheckingRecipient(true);
        try {
          target = await onVerifyRecipient(recipient.trim());
        } finally {
          setCheckingRecipient(false);
        }
      }

      const guard = validateP2PRecipientForTransfer({
        currentUserId,
        verifiedRecipient: target,
      });
      if (!guard.ok || !target) {
        setErrorMsg(guard.error ?? 'Verify a valid BroPay recipient first.');
        setRecipientCheckFailed(true);
        return;
      }

      const check = validateTransactionAmount({
        amount: numericAmount,
        minAmount: 10,
        maxAmount: 100000,
        availableBalance: walletBalance,
        requireBalanceCheck: true,
      });
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Invalid transfer amount.');
        return;
      }

      setErrorMsg('');
      onSubmitTransfer(numericAmount, target, note.trim());
    }
  };

  const handleNewMethodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pmLabel.trim() || !pmIdentifier.trim()) {
      setErrorMsg('Provide both a method nickname and account/UPI identifier.');
      return;
    }
    setErrorMsg('');
    onAddPaymentMethod({
      kind: pmKind,
      label: pmLabel.trim(),
      identifier: pmIdentifier.trim(),
      provider: pmProvider.trim() || 'Bank',
      isPrimary: paymentMethods.length === 0,
    });
    onClose();
  };

  const titleMap: Record<WalletActionKind, string> = {
    deposit: 'Add Money to Wallet',
    withdraw: 'Withdraw to Bank',
    transfer: 'Send Money on BroPay',
    'add-method': 'Link Payment Method',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 id="wallet-modal-title" className="text-lg font-bold text-neutral-950">
              {titleMap[kind]}
            </h2>
            {kind !== 'add-method' && (
              <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                Wallet Balance: {formatCurrency(walletBalance)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {kind === 'add-method' ? (
          <form onSubmit={handleNewMethodSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(['upi', 'bank', 'card'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPmKind(k)}
                  className={`min-h-[44px] rounded-xl text-xs font-bold uppercase transition-colors ${
                    pmKind === k
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:text-neutral-950'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="pm-label" className="block text-xs font-medium text-neutral-700 mb-1.5">
                Label
              </label>
              <input
                id="pm-label"
                type="text"
                value={pmLabel}
                onChange={(e) => setPmLabel(e.target.value)}
                placeholder={pmKind === 'upi' ? 'PhonePe UPI' : 'ICICI Savings'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              />
            </div>

            <div>
              <label htmlFor="pm-id" className="block text-xs font-medium text-neutral-700 mb-1.5">
                {pmKind === 'upi'
                  ? 'UPI Handle'
                  : pmKind === 'bank'
                  ? 'Account Number & IFSC'
                  : 'Last 4 Digits'}
              </label>
              <input
                id="pm-id"
                type="text"
                value={pmIdentifier}
                onChange={(e) => setPmIdentifier(e.target.value)}
                placeholder={
                  pmKind === 'upi'
                    ? 'name@ybl'
                    : pmKind === 'bank'
                    ? 'A/C •••• 7731 · ICIC000012'
                    : '•••• •••• •••• 4412'
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              />
            </div>

            <div>
              <label htmlFor="pm-provider" className="block text-xs font-medium text-neutral-700 mb-1.5">
                Bank / Network
              </label>
              <input
                id="pm-provider"
                type="text"
                value={pmProvider}
                onChange={(e) => setPmProvider(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
            >
              Save Payment Method
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleWalletSubmit(e)} className="space-y-4">
            {kind === 'transfer' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="transfer-recipient"
                    className="block text-xs font-medium text-neutral-700"
                  >
                    Recipient (@bropay / UPI ID / Mobile)
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleManualVerify()}
                    disabled={checkingRecipient || recipient.trim().length < 3}
                    data-testid="verify-recipient-btn"
                    className="text-[11px] font-bold text-amber-700 hover:underline disabled:opacity-40"
                  >
                    {checkingRecipient ? 'Checking...' : 'Run Security Check'}
                  </button>
                </div>

                <input
                  id="transfer-recipient"
                  type="text"
                  value={recipient}
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  placeholder="user@bropay, upi@okicici, or 9876543210"
                />

                {/* Live Security Verification Status Pill Box */}
                {checkingRecipient && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Verifying recipient on BroPay directory...</span>
                  </div>
                )}

                {!checkingRecipient && verifiedRecipient && (
                  <div
                    data-testid="verified-recipient-badge"
                    className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold truncate">{recipientCheckMsg}</span>
                  </div>
                )}

                {!checkingRecipient && recipientCheckFailed && recipientCheckMsg && (
                  <div
                    data-testid="failed-recipient-badge"
                    className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{recipientCheckMsg}</span>
                  </div>
                )}

                {!checkingRecipient && !verifiedRecipient && !recipientCheckFailed && (
                  <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Security check confirms the recipient exists on BroPay before transfer.</span>
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="wallet-amount"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Amount (INR)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-amber-600">
                  ₹
                </span>
                <input
                  id="wallet-amount"
                  type="number"
                  min={1}
                  step="any"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full min-h-[52px] pl-9 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xl font-bold font-mono text-neutral-950 tabular-nums outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 mt-2.5">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountStr(String(preset))}
                    className="min-h-[38px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-mono text-neutral-700 tabular-nums transition-colors"
                  >
                    +₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            {kind !== 'transfer' && (
              <div>
                <label
                  htmlFor="payment-method-select"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {kind === 'deposit' ? 'Pay Using' : 'Destination Account'}
                </label>
                <select
                  id="payment-method-select"
                  value={selectedMethodId}
                  onChange={(e) => setSelectedMethodId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                >
                  {paymentMethods.map((pm) => (
                    <option key={pm.id} value={pm.id}>
                      {pm.label} — {pm.identifier}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {kind === 'transfer' && (
              <div>
                <label
                  htmlFor="transfer-note"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Note (Optional)
                </label>
                <input
                  id="transfer-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Rent split, settlement, invoice..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                />
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-600" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={kind === 'transfer' && (!verifiedRecipient || checkingRecipient)}
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-bold text-sm transition-colors"
            >
              {kind === 'deposit'
                ? 'Proceed to Add Money'
                : kind === 'withdraw'
                ? 'Confirm Bank Withdrawal'
                : verifiedRecipient
                ? `Send to ${verifiedRecipient.displayName}`
                : 'Verify Recipient to Send'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
