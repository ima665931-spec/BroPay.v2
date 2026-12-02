import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Inbox,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { BankOrUpiIcon } from '../components/BankIcons';
import { InrCoinIcon } from '../components/BroPayStatusIcons';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
import { TransactionRow } from '../components/TransactionRow';
import { UpiAppIcon } from '../components/UpiAppIcons';
import type { WalletActionKind } from '../components/WalletModals';
import type { AdminWithdrawalRequest } from '../utils/admin';
import type { UpiAppId } from '../utils/upiCheckout';
import type {
  PaymentMethod,
  Transaction,
} from '../types/bropay';
import {
  validateNewUpiAccount,
  type LinkedUpiAccount,
} from '../utils/bropaySections';
import { formatCurrency } from '../utils/finance';
import { computeMultipleOfTenAmount } from '../utils/withdrawal';

interface WalletScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  transactions: Transaction[];
  paymentMethods: PaymentMethod[];
  withdrawalRequests: AdminWithdrawalRequest[];
  linkedUpiAccounts: LinkedUpiAccount[];
  initialSubTab?: 'wallet' | 'upi';
  onAddLinkedUpi: (input: {
    upiId: string;
    holderName: string;
    provider: LinkedUpiAccount['provider'];
  }) => void;
  onRemoveLinkedUpi: (id: string) => void;
  onSetDefaultLinkedUpi: (id: string) => void;
  onOpenWalletAction: (kind: WalletActionKind) => void;
  onOpenReferrals: () => void;
  onSelectTransaction: (txn: Transaction) => void;
  onOpenHistory?: () => void;
}

const UPI_PROVIDERS: LinkedUpiAccount['provider'][] = [
  'GPay Business',
  'Paytm Business',
  'PhonePe',
  'BHIM UPI',
];

const providerToUpiIconId = (provider: LinkedUpiAccount['provider']): UpiAppId => {
  if (provider === 'GPay Business') return 'gpay';
  if (provider === 'Paytm Business') return 'paytm';
  if (provider === 'PhonePe') return 'phonepe';
  return 'bhim';
};

export const WalletScreen: React.FC<WalletScreenProps> = ({
  walletBalance,
  maskBalances,
  transactions,
  paymentMethods,
  withdrawalRequests,
  linkedUpiAccounts,
  initialSubTab = 'wallet',
  onAddLinkedUpi,
  onRemoveLinkedUpi,
  onSetDefaultLinkedUpi,
  onOpenWalletAction,
  onOpenReferrals,
  onSelectTransaction,
  onOpenHistory,
}) => {
  const [subTab, setSubTab] = useState<'wallet' | 'upi'>(initialSubTab);

  // Add UPI Account modal state
  const [addUpiModalOpen, setAddUpiModalOpen] = useState(false);
  const [upiIdInput, setUpiIdInput] = useState('');
  const [holderNameInput, setHolderNameInput] = useState('');
  const [providerInput, setProviderInput] =
    useState<LinkedUpiAccount['provider']>('GPay Business');
  const [upiFormError, setUpiFormError] = useState('');

  const recentPreviewTxns = useMemo(() => transactions.slice(0, 3), [transactions]);

  const primaryMethod = useMemo(
    () => paymentMethods.find((pm) => pm.isPrimary) ?? paymentMethods[0] ?? null,
    [paymentMethods]
  );

  const activePendingWithdrawal = useMemo(
    () => withdrawalRequests.find((w) => w.status === 'pending') ?? null,
    [withdrawalRequests]
  );

  const withdrawableMultipleTen = useMemo(
    () => computeMultipleOfTenAmount(walletBalance),
    [walletBalance]
  );

  const renderMethodIcon = (pm: Partial<PaymentMethod>) => (
    <BankOrUpiIcon
      kind={pm.kind}
      label={pm.label}
      provider={pm.provider}
      identifier={pm.identifier}
      size="sm"
    />
  );

  const handleUpiFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateNewUpiAccount(
      { upiId: upiIdInput, holderName: holderNameInput },
      linkedUpiAccounts
    );
    if (!check.valid) {
      setUpiFormError(check.error ?? 'Invalid UPI details.');
      return;
    }
    setUpiFormError('');
    onAddLinkedUpi({
      upiId: upiIdInput.trim().toLowerCase(),
      holderName: holderNameInput.trim(),
      provider: providerInput,
    });
    setUpiIdInput('');
    setHolderNameInput('');
    setAddUpiModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 tracking-tight">
            {subTab === 'upi' ? 'UPI Accounts' : 'Wallet'}
          </h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            {subTab === 'upi'
              ? 'Link GPay Business & Paytm Business accounts for Sell Rewards'
              : 'Manage cash balance, bank accounts, and ledger history'}
          </p>
        </div>

        {/* Sub-tab switcher: Wallet & Ledger | UPI Accounts */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-white border border-neutral-200 shadow-xs"
          role="tablist"
          aria-label="Wallet workspace sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'wallet'}
            onClick={() => setSubTab('wallet')}
            data-testid="wallet-subtab-ledger"
            className={`min-h-[36px] px-4 rounded-lg text-xs font-bold transition-colors ${
              subTab === 'wallet'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Wallet &amp; Ledger
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'upi'}
            onClick={() => setSubTab('upi')}
            data-testid="wallet-subtab-upi"
            className={`min-h-[36px] px-4 rounded-lg text-xs font-bold transition-colors ${
              subTab === 'upi'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            UPI ({linkedUpiAccounts.length})
          </button>
        </div>
      </div>

      {/* SECTION A: UPI ACCOUNTS VIEW */}
      {subTab === 'upi' && (
        <section
          aria-label="BroPay UPI Accounts"
          data-testid="upi-accounts-section"
          className="space-y-5"
        >
          {linkedUpiAccounts.length === 0 ? (
            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                <Inbox className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-neutral-950" data-testid="upi-empty-title">
                  No data
                </p>
                <p className="text-xs text-neutral-500">
                  Please Add UPI Account to receive payouts &amp; unlock GPay / Paytm Business Sell
                  Rewards (0.3% – 0.4%).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUpiFormError('');
                  setAddUpiModalOpen(true);
                }}
                data-testid="open-add-upi-modal-btn"
                className="w-full max-w-sm min-h-[42px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm transition-colors"
              >
                Add UPI Account
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {linkedUpiAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    data-testid="linked-upi-card"
                    className={`p-3 rounded-xl bg-white border shadow-xs transition-colors space-y-2 min-w-0 overflow-hidden ${
                      acc.isDefault ? 'border-amber-400' : 'border-neutral-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <UpiAppIcon
                          id={providerToUpiIconId(acc.provider)}
                          className="w-8 h-8 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-amber-700 truncate">
                            {acc.provider}
                          </p>
                          <p className="text-xs sm:text-sm font-mono font-bold text-neutral-950 truncate">
                            {acc.upiId}
                          </p>
                          <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-neutral-500 mt-0.5">
                            <span className="truncate min-w-0">{acc.holderName}</span>
                            <span aria-hidden="true" className="text-neutral-300 shrink-0">
                              ·
                            </span>
                            <span className="whitespace-nowrap shrink-0 tabular-nums">
                              Added {acc.addedAt}
                            </span>
                          </div>
                        </div>
                      </div>
                      {acc.isDefault && (
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200">
                      <button
                        type="button"
                        onClick={() => onSetDefaultLinkedUpi(acc.id)}
                        disabled={acc.isDefault}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold ${
                          acc.isDefault
                            ? 'bg-amber-50 border border-amber-200 text-amber-700 cursor-default'
                            : 'bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-neutral-700'
                        }`}
                      >
                        {acc.isDefault ? 'Default Payout UPI' : 'Set as Default'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveLinkedUpi(acc.id)}
                        aria-label={`Remove ${acc.upiId}`}
                        className="min-h-[30px] min-w-[30px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-red-300 text-neutral-500 hover:text-red-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setUpiFormError('');
                  setAddUpiModalOpen(true);
                }}
                data-testid="open-add-upi-modal-btn"
                className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Another UPI Account</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* SECTION B: WALLET & LEDGER */}
      {subTab === 'wallet' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <section className="lg:col-span-5 min-w-0 p-4 rounded-2xl bg-gradient-to-br from-[#141416] via-[#1B1A12] to-[#0A0A0A] text-white border border-amber-400/45 shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                    <Wallet className="w-3.5 h-3.5 shrink-0" />
                    <span>BroPay Cash Balance</span>
                  </div>
                  <p
                    data-testid="wallet-balance-value"
                    className="text-2xl sm:text-3xl font-extrabold font-mono text-white tabular-nums mt-1.5 truncate"
                  >
                    {formatCurrency(walletBalance, maskBalances)}
                  </p>
                  <p className="text-[11px] text-neutral-300 mt-1 truncate inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Principal + Commissions · 100% Withdrawable</span>
                  </p>
                </div>
                <InrCoinIcon className="w-10 h-10 shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('deposit')}
                  data-testid="wallet-add-money-btn"
                  className="min-h-[42px] px-2.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-xs flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Buy Orders</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('withdraw')}
                  className="min-h-[42px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#FFD600]" />
                  <span>Withdraw</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('transfer')}
                  className="min-h-[42px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Transfer</span>
                </button>
              </div>
            </section>

            <section
              aria-label="Withdrawal & Payout Overview"
              className="lg:col-span-7 min-w-0 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col justify-between space-y-3 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-neutral-950 truncate">
                    Payout Tool &amp; Withdrawal Flow
                  </h2>
                  <p className="text-[11px] text-neutral-500 truncate">
                    Manage payout methods &amp; toggle instant sell requests from Withdrawal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('add-method')}
                  className="min-h-[34px] px-3 rounded-xl bg-amber-50 border border-amber-300 hover:border-amber-500 text-xs font-semibold text-amber-700 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Method</span>
                </button>
              </div>

              {activePendingWithdrawal ? (
                <div
                  data-testid="wallet-active-payout-indicator"
                  className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-300 flex items-center justify-between gap-3 min-w-0 overflow-hidden"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0 text-xs font-bold text-emerald-800">
                        <span className="shrink-0 whitespace-nowrap">Working ON</span>
                        <span aria-hidden="true" className="text-emerald-400 shrink-0">
                          ·
                        </span>
                        <span className="truncate min-w-0">
                          {activePendingWithdrawal.methodLabel} ({activePendingWithdrawal.methodIdentifier})
                        </span>
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-emerald-700 truncate">
                        {formatCurrency(activePendingWithdrawal.amount, maskBalances)} payout auto-processing
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 shrink-0 whitespace-nowrap">
                    {activePendingWithdrawal.referenceId}
                  </span>
                </div>
              ) : primaryMethod ? (
                <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-300/80 flex items-center justify-between gap-3 min-w-0 overflow-hidden">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {renderMethodIcon(primaryMethod)}
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700 truncate">
                        Active Primary Tool ({paymentMethods.length} saved)
                      </p>
                      <div className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm font-bold text-neutral-950">
                        <span className="truncate min-w-0">{primaryMethod.label}</span>
                        <span aria-hidden="true" className="text-neutral-300 shrink-0">
                          ·
                        </span>
                        <span className="font-mono font-semibold text-neutral-700 truncate min-w-0">
                          {primaryMethod.identifier}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-neutral-500 whitespace-nowrap">Eligible (×10)</p>
                    <p className="text-xs font-extrabold font-mono text-amber-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(withdrawableMultipleTen, maskBalances)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-neutral-50 border border-dashed border-neutral-300 flex items-center justify-between gap-3">
                  <p className="text-xs text-neutral-600">
                    No bank or UPI payout method saved yet. Add one to enable withdrawals.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 min-w-0">
                  <span className="font-bold text-amber-700 block truncate">1. Primary</span>
                  <p className="text-neutral-500 mt-0.5 leading-tight">
                    Select Bank account
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 min-w-0">
                  <span className="font-bold text-amber-700 block truncate">2. Toggle ON</span>
                  <p className="text-neutral-500 mt-0.5 leading-tight">
                    Auto-sends ×10 ₹ amount
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 min-w-0">
                  <span className="font-bold text-amber-700 block truncate">3. Settled</span>
                  <p className="text-neutral-500 mt-0.5 leading-tight">
                    Green light until settled
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenWalletAction('withdraw')}
                data-testid="wallet-open-withdrawal-btn"
                className="w-full min-h-[42px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <span>Open Withdrawal &amp; Toggle Payout</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FFD600]" />
              </button>
            </section>
          </div>

          {/* Saved Banks & Linked UPIs Directory with Real Brand Icons */}
          {(paymentMethods.length > 0 || linkedUpiAccounts.length > 0) && (
            <section
              aria-label="Connected Banks and UPIs"
              className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-neutral-950">Connected Banks &amp; UPIs</h2>
                  <p className="text-[11px] text-neutral-500">
                    Verified payout destinations for instant bank settlement
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('add-method')}
                  className="text-xs font-bold text-amber-700 hover:underline whitespace-nowrap"
                >
                  + Add New
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 min-w-0 ${
                      pm.isPrimary
                        ? 'bg-amber-50/60 border-amber-300'
                        : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {renderMethodIcon(pm)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-xs font-bold text-neutral-950 truncate">{pm.label}</p>
                          {pm.isPrimary && (
                            <span className="text-[10px] font-bold text-amber-700 shrink-0">
                              · Primary
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-neutral-600 truncate">
                          {pm.identifier}
                        </p>
                        <p className="text-[10px] text-neutral-500 truncate">
                          {pm.provider} · {pm.kind.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {linkedUpiAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-2.5 min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <BankOrUpiIcon
                        kind="upi"
                        label={acc.provider}
                        provider={acc.provider}
                        identifier={acc.upiId}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-neutral-950 truncate">
                          {acc.provider}
                        </p>
                        <p className="text-[11px] font-mono text-neutral-600 truncate">
                          {acc.upiId}
                        </p>
                      </div>
                    </div>
                    {acc.isDefault && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <PromoShowcaseBanner
            testId="wallet-screen-banner"
            eyebrow="Zero-Fee Banking & Instant Payouts"
            highlightBadge="24x7 IMPS Settlement"
            title="Full Principal + Commission settled directly to wallet"
            subtitle="Every approved INR order credits full principal plus rewards straight into your withdrawable balance."
            ctaLabel="Manage UPI Accounts"
            onAction={() => setSubTab('upi')}
            secondaryLabel="Team Rewards"
            onSecondaryAction={onOpenReferrals}
            imageSrc="/src/assets/images/banner_wallet_shield_1795453638077.jpg"
            imageAlt="BroPay vault shield emblem"
          />

          {/* Compact 3-Row Recent Activity Card (Full History moved cleanly to HistoryScreen) */}
          <section
            aria-label="Recent Wallet Activity"
            className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-neutral-950">Recent Activity</h2>
              {onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  data-testid="wallet-open-full-history-btn"
                  className="text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Full History ({transactions.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {recentPreviewTxns.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-500">
                No wallet transactions recorded yet.
              </div>
            ) : (
              <div>
                {recentPreviewTxns.map((txn) => (
                  <TransactionRow
                    key={txn.id}
                    transaction={txn}
                    masked={maskBalances}
                    onSelect={onSelectTransaction}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Add UPI Account Modal */}
      {addUpiModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-upi-account-title"
          data-testid="add-upi-modal"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="add-upi-account-title" className="text-lg font-bold text-neutral-950">
                Add UPI Account
              </h2>
              <button
                type="button"
                onClick={() => setAddUpiModalOpen(false)}
                aria-label="Close Add UPI dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpiFormSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1.5">
                  UPI Wallet Provider
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {UPI_PROVIDERS.map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setProviderInput(prov)}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-2 ${
                        providerInput === prov
                          ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      <UpiAppIcon id={providerToUpiIconId(prov)} className="w-5 h-5 shrink-0" />
                      <span className="truncate">{prov}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="new-upi-id" className="block text-xs font-medium text-neutral-600 mb-1.5">
                  UPI ID / VPA
                </label>
                <input
                  id="new-upi-id"
                  type="text"
                  value={upiIdInput}
                  onChange={(e) => setUpiIdInput(e.target.value)}
                  placeholder="merchant@okicici"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono text-neutral-950 outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-upi-holder" className="block text-xs font-medium text-neutral-600 mb-1.5">
                  Account Holder Name
                </label>
                <input
                  id="new-upi-holder"
                  type="text"
                  value={holderNameInput}
                  onChange={(e) => setHolderNameInput(e.target.value)}
                  placeholder="Account holder full name"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                />
              </div>

              {upiFormError && (
                <p className="text-xs text-red-600" role="alert">
                  {upiFormError}
                </p>
              )}

              <button
                type="submit"
                data-testid="submit-new-upi-btn"
                className="w-full min-h-[46px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm transition-colors"
              >
                Save UPI Account
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
