import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Receipt,
  X,
} from 'lucide-react';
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#FFD600]" />
            <h2 id="notifications-title" className="text-lg font-bold text-white">
              Notifications
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-[#FFD600] hover:underline min-h-[36px] px-2"
            >
              Mark all read
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-white">All caught up</p>
            <p className="text-xs text-neutral-400 mt-1">
              New wallet credits and portfolio alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-800">
            {notifications.map((n) => (
              <div key={n.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-white">
                    {n.title}
                  </p>
                  <span className="text-[11px] text-neutral-500 shrink-0">
                    {n.timeAgo} {!n.read && '· Unread'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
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

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="txn-detail-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#FFD600]" />
            <h2 id="txn-detail-title" className="text-base font-bold text-white">
              Transaction Receipt
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction receipt"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 rounded-xl bg-[#0A0A0A] border border-neutral-800 text-center mb-5">
          <p className="text-xs text-neutral-400 uppercase tracking-wider">
            {transaction.subtitle}
          </p>
          <p
            className={`text-3xl font-extrabold font-mono tabular-nums mt-1 ${
              isPositive ? 'text-[#FFD600]' : 'text-white'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatCurrency(transaction.amount)}
          </p>
          <p className="text-xs text-neutral-300 mt-1.5 capitalize">
            Status: {transaction.status} · {transaction.timestamp}
          </p>
        </div>

        <dl className="space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-neutral-800">
            <dt className="text-neutral-400">Description</dt>
            <dd className="font-semibold text-white">{transaction.title}</dd>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-neutral-800">
            <dt className="text-neutral-400">Payment Method</dt>
            <dd className="font-semibold text-white">{transaction.paymentMethod}</dd>
          </div>
          {transaction.counterparty && (
            <div className="flex items-center justify-between py-2 border-b border-neutral-800">
              <dt className="text-neutral-400">Recipient</dt>
              <dd className="font-mono text-white">{transaction.counterparty}</dd>
            </div>
          )}
          {transaction.note && (
            <div className="flex items-center justify-between py-2 border-b border-neutral-800">
              <dt className="text-neutral-400">Note</dt>
              <dd className="text-neutral-200">{transaction.note}</dd>
            </div>
          )}
          <div className="flex items-center justify-between py-2">
            <dt className="text-neutral-400">Reference ID</dt>
            <dd className="flex items-center gap-2 font-mono text-[#FFD600]">
              <span>{transaction.referenceId}</span>
              <button
                type="button"
                onClick={copyRef}
                aria-label="Copy reference ID"
                className="text-neutral-400 hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#FFD600]" /> : <Copy className="w-3.5 h-3.5" />}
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
  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-result-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 text-center">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
            result.success
              ? 'bg-[#FFD600] text-[#0A0A0A]'
              : 'bg-red-500/15 border border-red-500/40 text-red-400'
          }`}
        >
          {result.success ? (
            <CheckCircle2 className="w-8 h-8" />
          ) : (
            <AlertCircle className="w-8 h-8" />
          )}
        </div>

        <h2 id="status-result-title" className="text-xl font-bold text-white">
          {result.title}
        </h2>
        <p className="text-xs text-neutral-400 mt-1">{result.subtitle}</p>

        <p
          className={`text-3xl font-extrabold font-mono tabular-nums mt-4 ${
            result.success ? 'text-[#FFD600]' : 'text-red-400'
          }`}
        >
          {formatCurrency(result.amount)}
        </p>

        {!result.success && result.errorReason && (
          <p className="mt-3 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300">
            {result.errorReason}
          </p>
        )}

        <div className="mt-5 p-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 text-left space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-neutral-400">Reference ID</span>
            <span className="font-mono text-white">{result.referenceId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">Payment Method</span>
            <span className="text-white">{result.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-400">Timestamp</span>
            <span className="text-white">{result.timestamp}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          {!result.success && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex-1 min-h-[48px] rounded-xl bg-[#0A0A0A] border border-neutral-800 text-white font-semibold text-sm hover:border-[#FFD600]/40"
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
