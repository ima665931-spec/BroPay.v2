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

const CATEGORY_TABS: { id: TransactionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'invest', label: 'Buy Orders' },
  { id: 'withdraw', label: 'Withdrawals' },
  { id: 'deposit', label: 'Deposits' },
  { id: 'transfer', label: 'Transfers' },
  { id: 'returns', label: 'Rewards' },
];

const STATUS_FILTERS: {
  id: 'all' | 'completed' | 'pending' | 'failed';
  label: string;
}[] = [
  { id: 'all', label: 'All Status' },
  { id: 'completed', label: 'Completed' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  maskBalances,
  initialFilter = 'all',
  onBack,
  onSelectTransaction,
}) => {
  const [categoryFilter, setCategoryFilter] =
    useState<TransactionFilter>(initialFilter);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'pending' | 'failed'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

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
    <div className="space-y-4" data-testid="history-screen">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-700 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              Transaction History
            </h1>
            <p className="text-[11px] text-neutral-500 truncate">
              Tap any record to view its verified digital receipt
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-neutral-200 text-[11px] font-mono font-bold text-neutral-700 shrink-0">
          <FileText className="w-3.5 h-3.5 text-amber-600" />
          <span>{filtered.length}</span>
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-[10px] font-medium text-neutral-500 truncate">
            Completed Inflow
          </p>
          <p className="text-xs sm:text-sm font-extrabold font-mono text-emerald-600 tabular-nums truncate mt-1">
            +{formatCurrency(summary.totalInflow, maskBalances)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-[10px] font-medium text-neutral-500 truncate">
            Completed Outflow
          </p>
          <p className="text-xs sm:text-sm font-extrabold font-mono text-neutral-950 tabular-nums truncate mt-1">
            {formatCurrency(summary.totalOutflow, maskBalances)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs min-w-0">
          <p className="text-[10px] font-medium text-neutral-500 truncate">
            In Processing
          </p>
          <p className="text-xs sm:text-sm font-extrabold font-mono text-amber-600 tabular-nums truncate mt-1">
            {formatCurrency(summary.pendingAmount, maskBalances)}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <section className="p-3.5 sm:p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Ref ID, Order Code, UTR, method, or title..."
            data-testid="history-search-input"
            className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-[#FFD600] focus:bg-white text-xs text-neutral-950 outline-none placeholder:text-neutral-400"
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

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                data-testid={`history-cat-${tab.id}`}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'bg-neutral-50 border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Transaction List */}
      <section className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-neutral-100 text-neutral-400 mx-auto flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-neutral-800">
              No matching transactions
            </p>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto">
              Try clearing your search or switching category and status filters.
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

        <div className="px-4 py-2.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>All verified activity includes an instant digital BroPay receipt</span>
        </div>
      </section>
    </div>
  );
};
