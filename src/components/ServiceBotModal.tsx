import React, { useMemo, useState } from 'react';
import { Bot, CheckCircle2, Headphones, Search, Send, X } from 'lucide-react';
import type { AdminOrderRequest } from '../utils/admin';
import { formatCurrency } from '../utils/finance';

interface ServiceBotModalProps {
  botBound: boolean;
  channelJoined: boolean;
  onBindBot: () => void;
  onJoinChannel: () => void;
  onContactSupport: (topic: string) => void;
  onClose: () => void;
}

export const ServiceBotModal: React.FC<ServiceBotModalProps> = ({
  botBound,
  channelJoined,
  onBindBot,
  onJoinChannel,
  onContactSupport,
  onClose,
}) => {
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bropay-service-title"
      data-testid="service-bot-modal"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 overflow-hidden shadow-2xl">
        {/* BroPay Gold Header matching reference Service modal */}
        <div className="bg-[#FFD600] text-[#0A0A0A] px-6 pt-5 pb-6 relative text-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service modal"
            className="absolute right-4 top-4 w-9 h-9 rounded-xl bg-[#0A0A0A]/10 hover:bg-[#0A0A0A]/20 flex items-center justify-center text-[#0A0A0A]"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 rounded-2xl bg-[#0A0A0A] text-[#FFD600] mx-auto flex items-center justify-center mb-3 shadow-md">
            <Headphones className="w-8 h-8" />
          </div>
          <h2 id="bropay-service-title" className="text-xl font-extrabold">
            BroPay Service
          </h2>
          <p className="text-xs font-semibold text-[#0A0A0A]/80 mt-0.5">
            Bind Robot for +₹50 · Official Updates · 24×7 Support
          </p>
        </div>

        <div className="p-5 space-y-3">
          {/* Row 1: BroPay Robot */}
          <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-sky-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-950 truncate">BroPay Robot</p>
                <p className="text-xs text-neutral-500 truncate">
                  Bot · {botBound ? '₹50 Reward Claimed' : 'Bind for +₹50 bonus'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBindBot}
              disabled={botBound}
              data-testid="bind-bot-btn"
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold shrink-0 ${
                botBound
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
              }`}
            >
              {botBound ? 'Bound' : 'Bind'}
            </button>
          </div>

          {/* Row 2: BroPay Official Channel */}
          <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5 text-sky-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-950 truncate">BroPay Official</p>
                <p className="text-xs text-neutral-500 truncate">Channel · Live Rates &amp; Alerts</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onJoinChannel}
              disabled={channelJoined}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold shrink-0 ${
                channelJoined
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
              }`}
            >
              {channelJoined ? 'Joined' : 'Join'}
            </button>
          </div>

          {/* Row 3: Customer Service */}
          <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5 text-amber-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-950 truncate">Customer Service</p>
                <p className="text-xs text-neutral-500 truncate">Service · UTR &amp; Settlement Desk</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowContactForm((prev) => !prev)}
              className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold shrink-0"
            >
              Contact
            </button>
          </div>

          {showContactForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!supportMessage.trim()) return;
                onContactSupport(supportMessage.trim());
                setSupportSent(true);
                setSupportMessage('');
              }}
              className="p-3.5 rounded-2xl bg-neutral-50 border border-amber-200 space-y-2.5"
            >
              {supportSent ? (
                <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Ticket sent to BroPay Support Desk. We will update your notifications shortly.</span>
                </div>
              ) : (
                <>
                  <label htmlFor="support-msg" className="block text-xs font-semibold text-neutral-900">
                    Describe your UTR or payout query
                  </label>
                  <input
                    id="support-msg"
                    type="text"
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="e.g. Check status for UTR 432819045128"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[38px] rounded-xl bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
                  >
                    Send to Support Desk
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface OrderCheckModalProps {
  orders: AdminOrderRequest[];
  onClose: () => void;
}

export const OrderCheckModal: React.FC<OrderCheckModalProps> = ({ orders, onClose }) => {
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders.slice(0, 6);
    return orders.filter(
      (o) =>
        o.utr.includes(q) ||
        o.order.orderCode.toLowerCase().includes(q) ||
        o.referenceId.toLowerCase().includes(q)
    );
  }, [orders, query]);

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-check-title"
      data-testid="order-check-modal"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 sm:p-6 max-h-[88vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="order-check-title" className="text-lg font-bold text-neutral-950">
              Order Check &amp; UTR Lookup
            </h2>
            <p className="text-xs text-neutral-500">
              Track real-time verification status by 12-digit UTR or Order Code
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Order Check"
            className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter 12-digit UTR or Order Code (e.g. ORD-7412)..."
            aria-label="Search UTR or Order Code"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
          />
        </div>

        <div className="space-y-2.5">
          {matches.length === 0 ? (
            <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200 text-center text-xs text-neutral-500">
              No matching order found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            matches.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3 text-xs overflow-hidden"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-neutral-950 truncate min-w-0">
                      {item.order.orderCode}
                    </span>
                    <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                    <span
                      className={`font-bold uppercase text-[10px] whitespace-nowrap shrink-0 ${
                        item.status === 'accepted'
                          ? 'text-emerald-600'
                          : item.status === 'rejected'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-neutral-500 mt-0.5 truncate">
                    UTR: {item.utr} · {item.upiAppName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
                    {formatCurrency(item.order.totalPayableInr)}
                  </p>
                  <p className="text-[10px] text-neutral-500 tabular-nums whitespace-nowrap mt-0.5">
                    {item.submittedAt}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
