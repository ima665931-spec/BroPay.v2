import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TransactionRow } from '../components/TransactionRow';
import type { Transaction, TransactionFilter } from '../types/bropay';
import { filterTransactions, formatCurrency } from '../utils/finance';

interface HistoryScreenProps {
  transactions: Transaction[];
  maskBalances: boolean;
  initialFilter?: TransactionFilter;
  onBack: () => void;
  onSelectTransaction: (txn: Transaction) => void;
}

const SECTION_TABS: { id: TransactionFilter; label: string; description: string }[] = [
  { id: 'invest', label: 'Buy Orders', description: 'INR & USDT order purchases and UTR filings' },
  { id: 'withdraw', label: 'Withdrawals', description: 'Bank & sell payout settlements' },
  { id: 'returns', label: 'Rewards', description: 'Commissions, check-ins, milestones & referral credits' },
  { id: 'deposit', label: 'Deposits', description: 'Wallet top-ups & treasury credits' },
  { id: 'transfer', label: 'Transfers', description: 'Instant BroPay P2P transfers' },
  { id: 'all', label: 'All Activity', description: 'Complete chronological BroPay ledger' },
];

const STATUS_FILTERS: {
  id: 'all' | 'completed' | 'pending' | 'failed';
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  maskBalances,
  initialFilter = 'invest',
  onBack,
  onSelectTransaction,
}) => {
  const [categoryFilter, setCategoryFilter] =
    useState<TransactionFilter>(initialFilter);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'pending' | 'failed'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const sectionCounts = useMemo(() => {
    const counts: Record<TransactionFilter, number> = {
      all: transactions.length,
      invest: 0,
      withdraw: 0,
      returns: 0,
      deposit: 0,
      transfer: 0,
    };
    for (const txn of transactions) {
      if (txn.type in counts) {
        counts[txn.type] += 1;
      }
    }
    return counts;
  }, [transactions]);

  const activeSectionMeta = useMemo(
    () => SECTION_TABS.find((s) => s.id === categoryFilter) ?? SECTION_TABS[0],
    [categoryFilter]
  );

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, categoryFilter, searchQuery, statusFilter),
    [transactions, categoryFilter, searchQuery, statusFilter]
  );

  const summary = useMemo(() => {
    let totalInflow = 0;
    let totalOutflow = 0;
    let pendingAmount = 0;
    for (const txn of filtered) {
      if (txn.status === 'pending') {
        pendingAmount += txn.amount;
      } else if (txn.status === 'completed') {
        const isCredit =
          txn.type === 'deposit' ||
          txn.type === 'returns' ||
          txn.title.toLowerCase().startsWith('received from');
        if (isCredit) {
          totalInflow += txn.amount;
        } else {
          totalOutflow += txn.amount;
        }
      }
    }
    return { totalInflow, totalOutflow, pendingAmount };
  }, [filtered]);

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="history-screen">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-700 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              Transaction History
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5 truncate">
              Organized by category · Tap any item for digital receipt
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-xs font-mono font-bold text-neutral-800 shrink-0">
          <FileText className="w-3.5 h-3.5 text-amber-600" />
          <span>{filtered.length}</span>
        </span>
      </div>

      {/* Categorized Section Grid (Clean, never clipped horizontally) */}
      <section aria-label="History Sections" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {SECTION_TABS.map((tab) => {
          const active = categoryFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              data-testid={`history-cat-${tab.id}`}
              className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                active
                  ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A] shadow-xs'
                  : 'bg-white border-neutral-200 text-neutral-700 hover:border-amber-300'
              }`}
            >
              <span className="text-xs font-extrabold truncate">{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs font-mono font-bold tabular-nums shrink-0 ${
                  active ? 'bg-[#0A0A0A]/10 text-[#0A0A0A]' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {sectionCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </section>

      {/* Active Section Summary */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="p-3.5 rounded-2xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-xs font-medium text-neutral-500">Inflow</p>
          <p className="text-sm sm:text-base font-extrabold font-mono text-emerald-600 tabular-nums truncate mt-1">
            +{formatCurrency(summary.totalInflow, maskBalances)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-xs font-medium text-neutral-500">Outflow</p>
          <p className="text-sm sm:text-base font-extrabold font-mono text-neutral-950 tabular-nums truncate mt-1">
            {formatCurrency(summary.totalOutflow, maskBalances)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-xs font-medium text-neutral-500">Pending</p>
          <p className="text-sm sm:text-base font-extrabold font-mono text-amber-600 tabular-nums truncate mt-1">
            {formatCurrency(summary.pendingAmount, maskBalances)}
          </p>
        </div>
      </div>

      {/* Search & Status Filter */}
      <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Ref ID, Order Code, UTR, or title..."
            data-testid="history-search-input"
            className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-[#FFD600] focus:bg-white text-xs text-neutral-950 outline-none placeholder:text-neutral-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`min-h-[36px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Section Ledger */}
      <section className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/70 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-neutral-950">{activeSectionMeta.label}</h2>
            <p className="text-xs text-neutral-500 mt-0.5">{activeSectionMeta.description}</p>
          </div>
          <span className="text-xs font-mono font-bold text-neutral-600 shrink-0">
            {filtered.length} items
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-neutral-100 text-neutral-400 mx-auto flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-neutral-800">
              No {activeSectionMeta.label.toLowerCase()} records found
            </p>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto">
              Switch section tabs above or clear active filters.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 px-3 sm:px-4">
            {filtered.map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                masked={maskBalances}
                onSelect={onSelectTransaction}
              />
            ))}
          </div>
        )}

        <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Every settled record generates an instant verified BroPay receipt</span>
        </div>
      </section>
    </div>
  );
};
