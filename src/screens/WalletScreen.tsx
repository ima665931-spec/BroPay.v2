import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Inbox,
  Plus,
  Search,
  Send,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
import { TransactionRow } from '../components/TransactionRow';
import type { WalletActionKind } from '../components/WalletModals';
import type {
  PaymentMethod,
  Transaction,
  TransactionFilter,
} from '../types/bropay';
import {
  validateNewUpiAccount,
  type LinkedUpiAccount,
} from '../utils/bropaySections';
import { filterTransactions, formatCurrency } from '../utils/finance';

interface WalletScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  transactions: Transaction[];
  paymentMethods: PaymentMethod[];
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
  onSetPrimaryMethod: (id: string) => void;
}

const FILTERS: { id: TransactionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'deposit', label: 'Added' },
  { id: 'invest', label: 'Invested' },
  { id: 'withdraw', label: 'Withdrawn' },
  { id: 'transfer', label: 'Transfers' },
];

const UPI_PROVIDERS: LinkedUpiAccount['provider'][] = [
  'GPay Business',
  'Paytm Business',
  'PhonePe',
  'BHIM UPI',
];

export const WalletScreen: React.FC<WalletScreenProps> = ({
  walletBalance,
  maskBalances,
  transactions,
  paymentMethods,
  linkedUpiAccounts,
  initialSubTab = 'wallet',
  onAddLinkedUpi,
  onRemoveLinkedUpi,
  onSetDefaultLinkedUpi,
  onOpenWalletAction,
  onOpenReferrals,
  onSelectTransaction,
  onSetPrimaryMethod,
}) => {
  const [subTab, setSubTab] = useState<'wallet' | 'upi'>(initialSubTab);
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add UPI Account modal state (Screenshot 4)
  const [addUpiModalOpen, setAddUpiModalOpen] = useState(false);
  const [upiIdInput, setUpiIdInput] = useState('');
  const [holderNameInput, setHolderNameInput] = useState('');
  const [providerInput, setProviderInput] =
    useState<LinkedUpiAccount['provider']>('GPay Business');
  const [upiFormError, setUpiFormError] = useState('');

  const filteredTxns = useMemo(
    () => filterTransactions(transactions, filter, searchQuery),
    [transactions, filter, searchQuery]
  );

  const renderMethodIcon = (kind: PaymentMethod['kind']) => {
    if (kind === 'upi') return <Smartphone className="w-4 h-4 text-[#FFD600]" />;
    if (kind === 'bank') return <Building2 className="w-4 h-4 text-[#FFD600]" />;
    return <CreditCard className="w-4 h-4 text-[#FFD600]" />;
  };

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {subTab === 'upi' ? 'UPI Accounts' : 'Wallet'}
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            {subTab === 'upi'
              ? 'Link GPay Business & Paytm Business accounts for Sell Rewards'
              : 'Manage cash balance, bank accounts, and ledger history'}
          </p>
        </div>

        {/* Sub-tab switcher: Wallet & Ledger | UPI Accounts */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#141414] border border-neutral-800"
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
                : 'text-neutral-400 hover:text-white'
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
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            UPI ({linkedUpiAccounts.length})
          </button>
        </div>
      </div>

      {/* SECTION A: UPI ACCOUNTS VIEW (Screenshot 4) */}
      {subTab === 'upi' && (
        <section
          aria-label="BroPay UPI Accounts"
          data-testid="upi-accounts-section"
          className="space-y-5"
        >
          {linkedUpiAccounts.length === 0 ? (
            <div className="p-8 sm:p-12 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-20 h-20 rounded-3xl bg-[#FFD600]/15 border border-[#FFD600]/35 text-[#FFD600] flex items-center justify-center">
                <Inbox className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-bold text-white" data-testid="upi-empty-title">
                  No data
                </p>
                <p className="text-xs text-neutral-400">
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
                className="w-full max-w-sm min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm transition-colors"
              >
                Add UPI Account
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {linkedUpiAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    data-testid="linked-upi-card"
                    className={`p-4 rounded-2xl bg-[#141414] border transition-colors space-y-3 ${
                      acc.isDefault ? 'border-[#FFD600]/60' : 'border-neutral-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#FFD600]">{acc.provider}</p>
                        <p className="text-sm font-mono font-bold text-white truncate mt-0.5">
                          {acc.upiId}
                        </p>
                        <p className="text-xs text-neutral-400 truncate mt-0.5">
                          Holder: {acc.holderName} · Added {acc.addedAt}
                        </p>
                      </div>
                      {acc.isDefault && (
                        <CheckCircle2 className="w-5 h-5 text-[#FFD600] shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-800">
                      <button
                        type="button"
                        onClick={() => onSetDefaultLinkedUpi(acc.id)}
                        disabled={acc.isDefault}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-bold ${
                          acc.isDefault
                            ? 'bg-[#FFD600]/15 text-[#FFD600] cursor-default'
                            : 'bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/50 text-neutral-200'
                        }`}
                      >
                        {acc.isDefault ? 'Default Payout UPI' : 'Set as Default'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveLinkedUpi(acc.id)}
                        aria-label={`Remove ${acc.upiId}`}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-red-500/40 text-neutral-400 hover:text-red-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-5 p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30 flex flex-col justify-between">
              <div>
                <p className="text-xs text-neutral-400">Available Cash Balance</p>
                <p
                  data-testid="wallet-balance-value"
                  className="text-3xl sm:text-4xl font-extrabold font-mono text-white tabular-nums mt-1.5"
                >
                  {formatCurrency(walletBalance, maskBalances)}
                </p>
                <p className="text-xs text-neutral-400 mt-1.5">
                  Protected by UPI Auto-Reconcile · 24x7 Withdrawals
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('deposit')}
                  className="min-h-[48px] px-3 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Add Money</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('withdraw')}
                  className="min-h-[48px] px-3 rounded-xl bg-[#0A0A0A] hover:bg-[#1D1D1D] border border-neutral-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ArrowUpRight className="w-4 h-4 text-[#FFD600]" />
                  <span>Withdraw</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('transfer')}
                  className="min-h-[48px] px-3 rounded-xl bg-[#0A0A0A] hover:bg-[#1D1D1D] border border-neutral-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4 text-[#FFD600]" />
                  <span>Transfer</span>
                </button>
              </div>
            </section>

            <section
              aria-label="Linked Payment Methods"
              className="lg:col-span-7 p-5 rounded-2xl bg-[#141414] border border-neutral-800"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-white">Payment Methods</h2>
                  <p className="text-xs text-neutral-400">
                    Tap a method to set as default for deposits &amp; payouts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWalletAction('add-method')}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] border border-[#FFD600]/30 hover:border-[#FFD600] text-xs font-semibold text-[#FFD600] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paymentMethods.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => onSetPrimaryMethod(pm.id)}
                    className={`p-4 rounded-xl text-left transition-colors border ${
                      pm.isPrimary
                        ? 'bg-[#0A0A0A] border-[#FFD600]/60'
                        : 'bg-[#0A0A0A] border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-[#161616] flex items-center justify-center">
                        {renderMethodIcon(pm.kind)}
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          pm.isPrimary ? 'text-[#FFD600]' : 'text-neutral-500'
                        }`}
                      >
                        {pm.isPrimary ? 'Primary' : 'Tap to set primary'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white truncate">{pm.label}</p>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">
                      {pm.identifier} · {pm.provider}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <PromoShowcaseBanner
            testId="wallet-screen-banner"
            eyebrow="Zero-Fee Banking & Cashback"
            highlightBadge="24x7 IMPS Settlement"
            title="Top up with 0% fee & redeem referral cash"
            subtitle="Add funds via UPI in seconds or convert earned Refer & Earn points straight into your spendable wallet balance."
            ctaLabel="Manage UPI Accounts"
            onAction={() => setSubTab('upi')}
            secondaryLabel="Refer & Earn"
            onSecondaryAction={onOpenReferrals}
            imageSrc="/src/assets/images/banner_wallet_shield_1795453638077.jpg"
            imageAlt="BroPay vault shield emblem"
          />

          <section aria-label="Full Transaction History" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-white">Transaction History</h2>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search transactions"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search plan, UPI, Ref ID..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#141414] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                />
              </div>
            </div>

            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
              role="tablist"
              aria-label="Transaction type filters"
            >
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    filter === f.id
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-[#141414] text-neutral-400 border border-neutral-800 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-[#141414] border border-neutral-800 overflow-hidden">
              {filteredTxns.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-bold text-white">No matching transactions</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Try clearing your search filter or switching transaction categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-4 min-h-[40px] px-4 rounded-xl bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredTxns.map((txn) => (
                  <TransactionRow
                    key={txn.id}
                    transaction={txn}
                    masked={maskBalances}
                    onSelect={onSelectTransaction}
                  />
                ))
              )}
            </div>
          </section>
        </>
      )}

      {/* Add UPI Account Modal */}
      {addUpiModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-upi-account-title"
          data-testid="add-upi-modal"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/35 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="add-upi-account-title" className="text-lg font-bold text-white">
                Add UPI Account
              </h2>
              <button
                type="button"
                onClick={() => setAddUpiModalOpen(false)}
                aria-label="Close Add UPI dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpiFormSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs text-neutral-400 mb-1.5">
                  UPI Wallet Provider
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {UPI_PROVIDERS.map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setProviderInput(prov)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        providerInput === prov
                          ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                          : 'bg-[#0A0A0A] border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      {prov}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="new-upi-id" className="block text-xs text-neutral-400 mb-1.5">
                  UPI ID / VPA
                </label>
                <input
                  id="new-upi-id"
                  type="text"
                  value={upiIdInput}
                  onChange={(e) => setUpiIdInput(e.target.value)}
                  placeholder="merchant@okicici"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm font-mono text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-upi-holder" className="block text-xs text-neutral-400 mb-1.5">
                  Account Holder Name
                </label>
                <input
                  id="new-upi-holder"
                  type="text"
                  value={holderNameInput}
                  onChange={(e) => setHolderNameInput(e.target.value)}
                  placeholder="Account holder full name"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                />
              </div>

              {upiFormError && (
                <p className="text-xs text-red-400" role="alert">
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
