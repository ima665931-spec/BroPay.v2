import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { PaymentMethod } from '../types/bropay';
import { formatCurrency, validateTransactionAmount } from '../utils/finance';

export type WalletActionKind = 'deposit' | 'withdraw' | 'transfer' | 'add-method';

interface WalletActionModalProps {
  kind: WalletActionKind;
  walletBalance: number;
  paymentMethods: PaymentMethod[];
  onClose: () => void;
  onSubmitDeposit: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitWithdraw: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitTransfer: (
    amount: number,
    recipient: string,
    note: string,
    simulateFailure: boolean
  ) => void;
  onAddPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => void;
}

const PRESET_AMOUNTS = [500, 2000, 5000, 10000];

export const WalletActionModal: React.FC<WalletActionModalProps> = ({
  kind,
  walletBalance,
  paymentMethods,
  onClose,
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

  // Add payment method state
  const [pmKind, setPmKind] = useState<'upi' | 'bank' | 'card'>('upi');
  const [pmLabel, setPmLabel] = useState('');
  const [pmIdentifier, setPmIdentifier] = useState('');
  const [pmProvider, setPmProvider] = useState('ICICI Bank');

  const selectedMethod =
    paymentMethods.find((m) => m.id === selectedMethodId) ?? paymentMethods[0];

  const handleWalletSubmit = (e: React.FormEvent) => {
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
      if (!recipient.trim() || recipient.trim().length < 4) {
        setErrorMsg('Enter a valid @bropay ID, UPI handle, or phone number.');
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
      onSubmitTransfer(numericAmount, recipient.trim(), note.trim(), false);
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
      isPrimary: false,
    });
    onClose();
  };

  const titleMap: Record<WalletActionKind, string> = {
    deposit: 'Add Money to Wallet',
    withdraw: 'Withdraw to Bank',
    transfer: 'Send Money',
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
          <form onSubmit={handleWalletSubmit} className="space-y-4">
            {kind === 'transfer' && (
              <div>
                <label
                  htmlFor="transfer-recipient"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Recipient (@bropay / UPI ID / Mobile)
                </label>
                <input
                  id="transfer-recipient"
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  placeholder="recipient@upi or user@bropay"
                />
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
                  onChange={(e) => setAmountStr(e.target.value)}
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
                  placeholder="Rent split, coffee, invoice..."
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
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
            >
              {kind === 'deposit'
                ? 'Proceed to Add Money'
                : kind === 'withdraw'
                ? 'Confirm Bank Withdrawal'
                : 'Send Instantly'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
