import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { Transaction } from '../types/bropay';
import { formatCurrency } from '../utils/finance';

interface TransactionRowProps {
  transaction: Transaction;
  masked?: boolean;
  onSelect: (txn: Transaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  masked = false,
  onSelect,
}) => {
  const isPositive = transaction.amount > 0;

  const renderIcon = () => {
    switch (transaction.type) {
      case 'deposit':
        return <ArrowDownLeft className="w-4 h-4 text-amber-600" />;
      case 'withdraw':
        return <ArrowUpRight className="w-4 h-4 text-neutral-700" />;
      case 'invest':
        return <TrendingUp className="w-4 h-4 text-amber-600" />;
      case 'transfer':
        return <Send className="w-4 h-4 text-neutral-700" />;
      case 'returns':
        return <Sparkles className="w-4 h-4 text-amber-600" />;
    }
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      aria-label={`View transaction ${transaction.title} ${formatCurrency(transaction.amount, masked)}`}
      className="w-full min-h-[54px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-neutral-50 transition-colors border-b border-neutral-200 last:border-b-0"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-center shrink-0">
          {renderIcon()}
        </div>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-neutral-950 truncate">
            {transaction.title}
          </p>
          <p className="text-[11px] text-neutral-500 truncate mt-0.5">
            {transaction.subtitle} · {transaction.timestamp}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <p
            className={`text-sm font-bold font-mono tabular-nums ${
              isPositive ? 'text-emerald-600' : 'text-neutral-950'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatCurrency(transaction.amount, masked)}
          </p>
          <p className="text-[11px] text-neutral-500 capitalize">
            {transaction.status}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-neutral-400" />
      </div>
    </button>
  );
};
