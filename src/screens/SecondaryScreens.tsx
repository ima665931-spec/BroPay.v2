import React, { useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Receipt,
  X,
} from 'lucide-react';
import {
  FailedCrossIcon,
  PendingHourglassIcon,
  SuccessTickIcon,
} from '../components/BroPayStatusIcons';
import type {
  NotificationItem,
  StatusResult,
  Transaction,
} from '../types/bropay';
import { formatCurrency } from '../utils/finance';

interface NotificationsDrawerProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  notifications,
  onMarkAllRead,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-600" />
            <h2 id="notifications-title" className="text-lg font-bold text-neutral-950">
              Notifications
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-amber-700 hover:underline min-h-[36px] px-2"
            >
              Mark all read
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-neutral-950">All caught up</p>
            <p className="text-xs text-neutral-500 mt-1">
              New wallet credits and portfolio alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-200">
            {notifications.map((n) => (
              <div key={n.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <p className="text-sm font-bold text-neutral-950 truncate min-w-0">
                    {n.title}
                  </p>
                  <span className="text-[11px] text-neutral-500 shrink-0 whitespace-nowrap tabular-nums">
                    {n.timeAgo} {!n.read && '· Unread'}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                  {n.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface TransactionDetailModalProps {
  transaction: Transaction;
  onClose: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const isPositive = transaction.amount > 0;

  const copyRef = () => {
    navigator.clipboard?.writeText(transaction.referenceId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const typeLabel =
    transaction.categoryTag ||
    (transaction.type === 'invest'
      ? 'Buy Order'
      : transaction.type === 'withdraw'
      ? 'Withdrawal'
      : transaction.type === 'deposit'
      ? 'Deposit'
      : transaction.type === 'transfer'
      ? 'P2P Transfer'
      : 'Reward / Bonus');

  const statusBadgeClass =
    transaction.status === 'completed'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
      : transaction.status === 'pending'
      ? 'bg-amber-50 border-amber-200 text-amber-700'
      : 'bg-red-50 border-red-200 text-red-700';

  const statusLabel =
    transaction.status === 'completed'
      ? 'Completed'
      : transaction.status === 'pending'
      ? 'Processing'
      : 'Failed';

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="txn-detail-title"
      data-testid="transaction-receipt-modal"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h2 id="txn-detail-title" className="text-base font-bold text-neutral-950 leading-tight">
                BroPay Digital Receipt
              </h2>
              <p className="text-[11px] text-neutral-500">{typeLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction receipt"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200 text-center mb-5 overflow-hidden relative">
          <div className="flex justify-center mb-2.5">
            {transaction.status === 'completed' ? (
              <SuccessTickIcon className="w-10 h-10" />
            ) : transaction.status === 'pending' ? (
              <PendingHourglassIcon className="w-10 h-10" />
            ) : (
              <FailedCrossIcon className="w-10 h-10" />
            )}
          </div>
          <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider truncate">
            {transaction.subtitle}
          </p>
          <p
            className={`text-3xl font-extrabold font-mono tabular-nums mt-1 truncate ${
              isPositive ? 'text-emerald-600' : 'text-neutral-950'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatCurrency(transaction.amount)}
          </p>
          <div className="mt-2.5 flex items-center justify-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusBadgeClass}`}
            >
              {statusLabel}
            </span>
            <span className="text-[11px] text-neutral-500 tabular-nums">
              {transaction.dateLabel ? `${transaction.dateLabel} · ` : ''}
              {transaction.timestamp}
            </span>
          </div>
        </div>

        <dl className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
            <dt className="text-neutral-500 shrink-0">Transaction</dt>
            <dd className="font-semibold text-neutral-950 min-w-0 text-right truncate">
              {transaction.title}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
            <dt className="text-neutral-500 shrink-0">Category</dt>
            <dd className="font-semibold text-neutral-950 min-w-0 text-right truncate">
              {typeLabel}
            </dd>
          </div>
          {transaction.orderCode && (
            <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
              <dt className="text-neutral-500 shrink-0">Order ID</dt>
              <dd className="font-mono font-bold text-neutral-950 min-w-0 text-right truncate">
                {transaction.orderCode}
              </dd>
            </div>
          )}
          {transaction.utr && (
            <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
              <dt className="text-neutral-500 shrink-0">UTR Number</dt>
              <dd className="font-mono font-bold text-neutral-950 min-w-0 text-right truncate">
                {transaction.utr}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
            <dt className="text-neutral-500 shrink-0">Payment Method</dt>
            <dd className="font-semibold text-neutral-950 min-w-0 text-right truncate">
              {transaction.paymentMethod}
            </dd>
          </div>
          {typeof transaction.feeInr === 'number' && transaction.feeInr > 0 && (
            <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
              <dt className="text-neutral-500 shrink-0">Platform Fee</dt>
              <dd className="font-mono font-semibold text-neutral-950 min-w-0 text-right tabular-nums">
                {formatCurrency(transaction.feeInr)}
              </dd>
            </div>
          )}
          {transaction.counterparty && (
            <div className="flex items-center justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
              <dt className="text-neutral-500 shrink-0">Counterparty</dt>
              <dd className="font-mono text-neutral-950 min-w-0 text-right truncate">
                {transaction.counterparty}
              </dd>
            </div>
          )}
          {transaction.note && (
            <div className="flex items-start justify-between gap-3 py-2 border-b border-neutral-100 min-w-0">
              <dt className="text-neutral-500 shrink-0">Details</dt>
              <dd className="text-neutral-700 min-w-0 text-right break-words max-w-[230px]">
                {transaction.note}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 py-2 min-w-0">
            <dt className="text-neutral-500 shrink-0">Reference ID</dt>
            <dd className="flex items-center justify-end gap-2 font-mono font-semibold text-amber-700 min-w-0">
              <span className="truncate min-w-0">{transaction.referenceId}</span>
              <button
                type="button"
                onClick={copyRef}
                aria-label="Copy reference ID"
                className="text-neutral-500 hover:text-neutral-950 shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface StatusResultModalProps {
  result: StatusResult;
  onDone: () => void;
  onRetry?: () => void;
}

export const StatusResultModal: React.FC<StatusResultModalProps> = ({
  result,
  onDone,
  onRetry,
}) => {
  const visualState: 'success' | 'pending' | 'failed' =
    result.status ?? (result.success ? 'success' : 'failed');

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-result-title"
      data-testid="status-result-modal"
      data-status-state={visualState}
    >
      <div
        className={`w-full max-w-md rounded-2xl bg-white border shadow-2xl p-6 text-center ${
          visualState === 'success'
            ? 'border-emerald-200'
            : visualState === 'pending'
            ? 'border-amber-200'
            : 'border-red-200'
        }`}
      >
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
            visualState === 'success'
              ? 'bg-emerald-50 border border-emerald-200'
              : visualState === 'pending'
              ? 'bg-amber-50 border border-amber-200'
              : 'bg-red-50 border border-red-200'
          }`}
        >
          {visualState === 'success' ? (
            <SuccessTickIcon className="w-11 h-11" />
          ) : visualState === 'pending' ? (
            <PendingHourglassIcon className="w-11 h-11" />
          ) : (
            <FailedCrossIcon className="w-11 h-11" />
          )}
        </div>

        <h2 id="status-result-title" className="text-xl font-bold text-neutral-950">
          {result.title}
        </h2>
        <p className="text-xs text-neutral-500 mt-1">{result.subtitle}</p>

        <p
          className={`text-3xl font-extrabold font-mono tabular-nums mt-4 ${
            visualState === 'success'
              ? 'text-emerald-600'
              : visualState === 'pending'
              ? 'text-amber-600'
              : 'text-red-600'
          }`}
        >
          {result.amountLabel ?? formatCurrency(result.amount)}
        </p>

        {!result.success && result.errorReason && (
          <p className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {result.errorReason}
          </p>
        )}

        <div className="mt-5 p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-left space-y-2 text-xs overflow-hidden">
          <div className="flex justify-between gap-3 min-w-0">
            <span className="text-neutral-500 shrink-0">Reference ID</span>
            <span className="font-mono font-semibold text-neutral-950 text-right truncate min-w-0">
              {result.referenceId}
            </span>
          </div>
          <div className="flex justify-between gap-3 min-w-0">
            <span className="text-neutral-500 shrink-0">Payment Method</span>
            <span className="text-neutral-950 font-medium text-right truncate min-w-0">
              {result.paymentMethod}
            </span>
          </div>
          <div className="flex justify-between gap-3 min-w-0">
            <span className="text-neutral-500 shrink-0">Timestamp</span>
            <span className="text-neutral-950 text-right tabular-nums whitespace-nowrap shrink-0">
              {result.timestamp}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          {!result.success && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex-1 min-h-[48px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-950 font-semibold text-sm hover:border-amber-400"
            >
              Try Again
            </button>
          )}
          <button
            type="button"
            onClick={onDone}
            className="flex-1 min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm"
          >
            {result.success ? 'Back to BroPay' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
