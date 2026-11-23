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
        return <ArrowDownLeft className="w-4 h-4 text-[#FFD600]" />;
      case 'withdraw':
        return <ArrowUpRight className="w-4 h-4 text-neutral-300" />;
      case 'invest':
        return <TrendingUp className="w-4 h-4 text-[#FFD600]" />;
      case 'transfer':
        return <Send className="w-4 h-4 text-neutral-300" />;
      case 'returns':
        return <Sparkles className="w-4 h-4 text-[#FFD600]" />;
    }
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      aria-label={`View transaction ${transaction.title} ${formatCurrency(transaction.amount, masked)}`}
      className="w-full min-h-[64px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1C1C1C] transition-colors border-b border-neutral-800/80 last:border-b-0"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-center shrink-0">
          {renderIcon()}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">
            {transaction.title}
          </p>
          <p className="text-xs text-neutral-400 truncate mt-0.5">
            {transaction.subtitle} · {transaction.timestamp}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <p
            className={`text-sm font-bold font-mono tabular-nums ${
              isPositive ? 'text-[#FFD600]' : 'text-white'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatCurrency(transaction.amount, masked)}
          </p>
          <p className="text-[11px] text-neutral-500 capitalize">
            {transaction.status}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-neutral-600" />
      </div>
    </button>
  );
};
