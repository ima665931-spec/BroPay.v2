import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CreditCard,
  Plus,
  Search,
  Send,
  Smartphone,
} from 'lucide-react';
import { TransactionRow } from '../components/TransactionRow';
import type { WalletActionKind } from '../components/WalletModals';
import type {
  PaymentMethod,
  Transaction,
  TransactionFilter,
} from '../types/bropay';
import { filterTransactions, formatCurrency } from '../utils/finance';

interface WalletScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  transactions: Transaction[];
  paymentMethods: PaymentMethod[];
  onOpenWalletAction: (kind: WalletActionKind) => void;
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

export const WalletScreen: React.FC<WalletScreenProps> = ({
  walletBalance,
  maskBalances,
  transactions,
  paymentMethods,
  onOpenWalletAction,
  onSelectTransaction,
  onSetPrimaryMethod,
}) => {
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTxns = useMemo(
    () => filterTransactions(transactions, filter, searchQuery),
    [transactions, filter, searchQuery]
  );

  const renderMethodIcon = (kind: PaymentMethod['kind']) => {
    if (kind === 'upi') return <Smartphone className="w-4 h-4 text-[#FFD600]" />;
    if (kind === 'bank') return <Building2 className="w-4 h-4 text-[#FFD600]" />;
    return <CreditCard className="w-4 h-4 text-[#FFD600]" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Wallet</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Manage cash balance, bank accounts, and ledger history
          </p>
        </div>
      </div>

      {/* Balance + Payment Methods Split */}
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

        {/* Payment Methods */}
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

      {/* Full Transaction History */}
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

        {/* Category Filter Tabs */}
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
    </div>
  );
};
