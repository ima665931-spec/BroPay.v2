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
  const [recipient, setRecipient] = useState('rohan.k@bropay');
  const [note, setNote] = useState('');
  const [simulateFailure, setSimulateFailure] = useState(false);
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
        simulateFailure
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
        simulateFailure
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
      onSubmitTransfer(numericAmount, recipient.trim(), note.trim(), simulateFailure);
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
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 id="wallet-modal-title" className="text-lg font-bold text-white">
              {titleMap[kind]}
            </h2>
            {kind !== 'add-method' && (
              <p className="text-xs text-neutral-400 mt-0.5 tabular-nums">
                Wallet Balance: {formatCurrency(walletBalance)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800"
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
                      : 'bg-[#0A0A0A] text-neutral-400 border border-neutral-800'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="pm-label" className="block text-xs text-neutral-300 mb-1.5">
                Label
              </label>
              <input
                id="pm-label"
                type="text"
                value={pmLabel}
                onChange={(e) => setPmLabel(e.target.value)}
                placeholder={pmKind === 'upi' ? 'PhonePe UPI' : 'ICICI Savings'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
              />
            </div>

            <div>
              <label htmlFor="pm-id" className="block text-xs text-neutral-300 mb-1.5">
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
              />
            </div>

            <div>
              <label htmlFor="pm-provider" className="block text-xs text-neutral-300 mb-1.5">
                Bank / Network
              </label>
              <input
                id="pm-provider"
                type="text"
                value={pmProvider}
                onChange={(e) => setPmProvider(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400" role="alert">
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
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Recipient (@bropay / UPI ID / Mobile)
                </label>
                <input
                  id="transfer-recipient"
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                  placeholder="friend@bropay"
                />
                <div className="flex items-center gap-2 mt-2 overflow-x-auto no-scrollbar">
                  {['rohan.k@bropay', 'ananya.s@okaxis', 'kabir@ybl'].map((handle) => (
                    <button
                      key={handle}
                      type="button"
                      onClick={() => setRecipient(handle)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-[#0A0A0A] border border-neutral-800 text-neutral-300 hover:border-[#FFD600]/40 whitespace-nowrap"
                    >
                      {handle}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="wallet-amount"
                className="block text-xs font-medium text-neutral-300 mb-1.5"
              >
                Amount (INR)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#FFD600]">
                  ₹
                </span>
                <input
                  id="wallet-amount"
                  type="number"
                  min={1}
                  step="any"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full min-h-[52px] pl-9 pr-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-xl font-bold font-mono text-white tabular-nums outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 mt-2.5">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountStr(String(preset))}
                    className="min-h-[38px] rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600] text-xs font-mono text-neutral-200 tabular-nums transition-colors"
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
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  {kind === 'deposit' ? 'Pay Using' : 'Destination Account'}
                </label>
                <select
                  id="payment-method-select"
                  value={selectedMethodId}
                  onChange={(e) => setSelectedMethodId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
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
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Note (Optional)
                </label>
                <input
                  id="transfer-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Rent split, coffee, invoice..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                />
              </div>
            )}

            <label className="flex items-center gap-2.5 text-xs text-neutral-400 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="accent-[#FFD600] w-4 h-4 rounded"
              />
              <span>Test payment gateway failure screen</span>
            </label>

            {errorMsg && (
              <p className="text-xs text-red-400" role="alert">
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
