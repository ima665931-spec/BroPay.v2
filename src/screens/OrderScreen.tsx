import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { PriceAlertModal } from '../components/PriceAlertModal';
import { ReturnsCalculator } from '../components/ReturnsCalculator';
import type {
  ActiveInvestment,
  AlertDirection,
  AlertMetric,
  InvestmentPlan,
  PlanCategory,
  PriceAlert,
} from '../types/bropay';
import { formatAlertCondition } from '../utils/alerts';
import {
  calculateReturns,
  formatCompactCurrency,
  formatCurrency,
  validateTransactionAmount,
} from '../utils/finance';
import {
  ORDER_WINDOW_SIZE,
  computeLiveOrderStats,
  createInitialLiveOrders,
  filterLiveOrders,
  tickLiveOrderFeed,
  type LiveOrder,
  type LiveOrderFilter,
} from '../utils/orders';

interface OrderScreenProps {
  plans: InvestmentPlan[];
  activeInvestments: ActiveInvestment[];
  priceAlerts: PriceAlert[];
  walletBalance: number;
  initialPlanId?: string | null;
  onClearInitialPlan?: () => void;
  onConfirmInvestment: (
    plan: InvestmentPlan,
    amount: number,
    simulateFailure: boolean
  ) => void;
  onCreateAlert: (input: {
    plan: InvestmentPlan;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
  }) => void;
  onToggleAlertStatus: (alertId: string) => void;
  onDeleteAlert: (alertId: string) => void;
  onSimulateMarketMove: (bias: 'up' | 'down') => void;
  onNavigatePortfolio: () => void;
}

type OrderSubView = 'live' | 'plans' | 'alerts';

const CATEGORIES: PlanCategory[] = [
  'All',
  'Fixed Yield',
  'Digital Gold',
  'Mutual Funds',
  'Equity',
];

const SIDE_FILTERS: { id: LiveOrderFilter; label: string }[] = [
  { id: 'ALL', label: 'All Orders' },
  { id: 'BUY', label: 'Buy' },
  { id: 'SELL', label: 'Sell' },
  { id: 'SIP', label: 'SIP' },
];

export const OrderScreen: React.FC<OrderScreenProps> = ({
  plans,
  activeInvestments,
  priceAlerts,
  walletBalance,
  initialPlanId,
  onClearInitialPlan,
  onConfirmInvestment,
  onCreateAlert,
  onToggleAlertStatus,
  onDeleteAlert,
  onSimulateMarketMove,
  onNavigatePortfolio,
}) => {
  const [subView, setSubView] = useState<OrderSubView>('live');
  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>(() =>
    createInitialLiveOrders(plans, ORDER_WINDOW_SIZE)
  );
  const seqRef = useRef<number>(ORDER_WINDOW_SIZE + 1);
  const [isStreaming, setIsStreaming] = useState(true);
  const [sideFilter, setSideFilter] = useState<LiveOrderFilter>('ALL');
  const [lastTurnover, setLastTurnover] = useState<{
    vanished: number;
    added: number;
    tickCount: number;
  }>({ vanished: 0, added: 0, tickCount: 0 });

  const [selectedCategory, setSelectedCategory] = useState<PlanCategory>('All');
  const [activePlan, setActivePlan] = useState<InvestmentPlan | null>(() =>
    initialPlanId ? plans.find((p) => p.id === initialPlanId) ?? null : null
  );
  const [alertModalPlanId, setAlertModalPlanId] = useState<string | null>(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [investAmountStr, setInvestAmountStr] = useState('5000');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [investError, setInvestError] = useState('');

  // Every 1 second: vanish some existing orders and slide in new orders with varied amounts
  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(() => {
      setLiveOrders((prev) => {
        const result = tickLiveOrderFeed({
          currentOrders: prev,
          plans,
          nextSeq: seqRef.current,
          targetCount: ORDER_WINDOW_SIZE,
        });
        seqRef.current = result.nextSeq;
        setLastTurnover((t) => ({
          vanished: result.vanishedIds.length,
          added: result.addedOrders.length,
          tickCount: t.tickCount + 1,
        }));
        return result.orders;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isStreaming, plans]);

  const filteredLiveOrders = useMemo(
    () => filterLiveOrders(liveOrders, sideFilter),
    [liveOrders, sideFilter]
  );

  const liveStats = useMemo(
    () => computeLiveOrderStats(liveOrders),
    [liveOrders]
  );

  const filteredPlans = useMemo(() => {
    if (selectedCategory === 'All') return plans;
    return plans.filter((p) => p.category === selectedCategory);
  }, [plans, selectedCategory]);

  const openOrderModal = (plan: InvestmentPlan, suggestedAmount?: number) => {
    setActivePlan(plan);
    setInvestAmountStr(
      String(Math.max(plan.minAmount, suggestedAmount ?? 5000))
    );
    setInvestError('');
    setSimulateFailure(false);
  };

  const closePlan = () => {
    setActivePlan(null);
    onClearInitialPlan?.();
  };

  const projectedPlanOutcome = useMemo(() => {
    if (!activePlan) return null;
    const numeric = Number(investAmountStr) || 0;
    return calculateReturns({
      amount: numeric,
      annualRatePct: activePlan.roiPct,
      months: activePlan.durationMonths,
      mode: 'lumpsum',
    });
  }, [activePlan, investAmountStr]);

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;
    const numericAmount = Number(investAmountStr);
    const check = validateTransactionAmount({
      amount: numericAmount,
      minAmount: activePlan.minAmount,
      maxAmount: 500000,
      availableBalance: walletBalance,
      requireBalanceCheck: true,
    });
    if (!check.valid) {
      setInvestError(check.error ?? 'Invalid order amount.');
      return;
    }
    setInvestError('');
    const planToInvest = activePlan;
    closePlan();
    onConfirmInvestment(planToInvest, numericAmount, simulateFailure);
  };

  return (
    <div className="space-y-6 max-w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Orders
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Live 1-second order stream with instant slide transitions &amp; execution
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsStreaming((s) => !s)}
            aria-pressed={isStreaming}
            data-testid="toggle-order-stream"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
          >
            {isStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#FFD600]" />
                <span>Pause Feed</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#FFD600]" />
                <span>Resume Feed</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => openOrderModal(plans[0])}
            className="min-h-[40px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Place Order</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs inside Order Section */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3"
        role="tablist"
        aria-label="Order workspace views"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'live' as const, label: 'Live Order Feed' },
            { id: 'plans' as const, label: 'Plans & Calculator' },
            { id: 'alerts' as const, label: `Price Alerts (${priceAlerts.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={subView === tab.id}
              onClick={() => setSubView(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                subView === tab.id
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : 'bg-[#141414] text-neutral-400 border border-neutral-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onNavigatePortfolio}
          className="text-xs font-semibold text-[#FFD600] hover:underline inline-flex items-center gap-1 min-h-[36px]"
        >
          <span>My Portfolio ({activeInvestments.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* VIEW 1: LIVE 1-SECOND ORDER STREAM */}
      {subView === 'live' && (
        <div className="space-y-4">
          {/* Live Order Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-[#141414] border border-[#FFD600]/30">
              <p className="text-xs text-neutral-400">Active Orders On Screen</p>
              <p
                data-testid="live-order-count"
                className="text-2xl font-extrabold font-mono text-white tabular-nums mt-1"
              >
                {liveStats.visibleCount}
              </p>
              <p className="text-[11px] text-[#FFD600] mt-1 font-mono tabular-nums">
                {lastTurnover.tickCount > 0
                  ? `-${lastTurnover.vanished} vanished · +${lastTurnover.added} new / 1s`
                  : '1.0s auto-rotation active'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#141414] border border-neutral-800">
              <p className="text-xs text-neutral-400">Visible Order Volume</p>
              <p className="text-2xl font-extrabold font-mono text-[#FFD600] tabular-nums mt-1">
                {formatCurrency(liveStats.totalVolume)}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                BUY {liveStats.buyCount} · SELL {liveStats.sellCount} · SIP {liveStats.sipCount}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-col justify-between">
              <p className="text-xs text-neutral-400">Stream Status</p>
              <p
                data-testid="stream-status-text"
                className="text-lg font-bold text-white mt-1"
              >
                {isStreaming ? 'Live · Refreshing every 1s' : 'Paused'}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                Tap any order below to match &amp; execute
              </p>
            </div>
          </div>

          {/* Side Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {SIDE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSideFilter(f.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sideFilter === f.id
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'bg-[#141414] text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Animated 10-Order Feed */}
          <section
            aria-label="Live 1-Second Order Book"
            data-testid="live-order-feed"
            className="rounded-2xl bg-[#141414] border border-neutral-800 p-3 sm:p-4 overflow-hidden"
          >
            {filteredLiveOrders.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-white">No orders match filter</p>
                <p className="text-xs text-neutral-400 mt-1">
                  Switch back to All Orders to see the 1-second live stream.
                </p>
              </div>
            ) : (
              <div>
                <AnimatePresence initial={false}>
                  {filteredLiveOrders.map((order) => {
                    const matchedPlan =
                      plans.find((p) => p.id === order.planId) ?? plans[0];
                    const sideColor =
                      order.side === 'BUY'
                        ? 'text-[#FFD600]'
                        : order.side === 'SELL'
                        ? 'text-red-400'
                        : 'text-emerald-400';

                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 8 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={{
                          duration: 0.34,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden last:mb-0"
                      >
                        <motion.article
                          initial={{ x: -36 }}
                          animate={{ x: 0 }}
                          exit={{ x: 48 }}
                          transition={{
                            duration: 0.34,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          data-testid="live-order-row"
                          data-order-id={order.id}
                          className="p-3 sm:px-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/45 transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-[#141414] border border-neutral-800 flex items-center justify-center shrink-0">
                              <ArrowLeftRight className="w-4 h-4 text-[#FFD600]" />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className={`font-extrabold tracking-wide ${sideColor}`}>
                                  {order.side}
                                </span>
                                <span className="text-neutral-600">·</span>
                                <span className="font-mono text-neutral-400">
                                  {order.orderCode}
                                </span>
                                <span className="text-neutral-600">·</span>
                                <span className="text-neutral-400 truncate">
                                  {order.traderHandle}
                                </span>
                              </div>

                              <p className="text-sm font-bold text-white truncate mt-0.5">
                                {order.planName}
                              </p>
                              <p className="text-[11px] text-neutral-400 mt-0.5">
                                {order.category} · {order.roiPct.toFixed(1)}% ROI ·{' '}
                                {order.ageSeconds === 0 ? 'Just now' : `${order.ageSeconds}s ago`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-800">
                            <div className="text-left sm:text-right">
                              <p className="text-base font-extrabold font-mono text-white tabular-nums">
                                {formatCurrency(order.amount)}
                              </p>
                              <p className="text-[11px] text-neutral-400">
                                Instant Wallet Order
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => openOrderModal(matchedPlan, order.amount)}
                              className="min-h-[38px] px-3.5 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold whitespace-nowrap transition-colors"
                            >
                              Match Order
                            </button>
                          </div>
                        </motion.article>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 2: INVESTMENT PLANS & CALCULATOR */}
      {subView === 'plans' && (
        <div className="space-y-6">
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            role="tablist"
            aria-label="Order plan categories"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'bg-[#141414] text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlans.map((plan) => {
              const planActiveAlerts = priceAlerts.filter(
                (a) => a.planId === plan.id && a.status === 'active'
              ).length;

              return (
                <article
                  key={plan.id}
                  className="p-5 rounded-2xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 mb-2">
                      <span className="text-[#FFD600] font-semibold">{plan.category}</span>
                      <span>
                        {plan.risk} Risk · {plan.rating}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-white leading-snug">
                      {plan.name}
                    </h2>
                    <p className="text-xs text-neutral-400 mt-1.5 line-clamp-2">
                      {plan.description}
                    </p>

                    <div className="grid grid-cols-3 gap-2 py-3.5 my-4 border-y border-neutral-800">
                      <div>
                        <p className="text-[11px] text-neutral-400">Target ROI</p>
                        <p className="text-base font-extrabold font-mono text-[#FFD600] tabular-nums mt-0.5">
                          {plan.roiPct.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">{plan.unitLabel}</p>
                        <p className="text-sm font-bold font-mono text-white tabular-nums mt-0.5">
                          {formatCurrency(plan.unitPrice)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-400">Duration</p>
                        <p className="text-sm font-bold text-white mt-0.5">
                          {plan.durationLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-neutral-400">
                      Min {formatCompactCurrency(plan.minAmount)} · {plan.investorsCount}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Set price alert for ${plan.name}`}
                        onClick={() => {
                          setAlertModalPlanId(plan.id);
                          setAlertModalOpen(true);
                        }}
                        className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl border inline-flex items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                          planActiveAlerts > 0
                            ? 'bg-[#FFD600]/15 border-[#FFD600]/40 text-[#FFD600]'
                            : 'bg-[#0A0A0A] border-neutral-800 hover:border-[#FFD600]/40 text-neutral-300 hover:text-[#FFD600]'
                        }`}
                      >
                        <Bell className="w-4 h-4" />
                        {planActiveAlerts > 0 && (
                          <span className="font-mono tabular-nums">{planActiveAlerts}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrderModal(plan)}
                        className="min-h-[44px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span>Order Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <ReturnsCalculator />
        </div>
      )}

      {/* VIEW 3: PRICE & ROI ALERTS */}
      {subView === 'alerts' && (
        <section
          aria-label="Price and ROI Alerts"
          className="p-5 sm:p-6 rounded-2xl bg-[#141414] border border-neutral-800 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/30 flex items-center justify-center">
                <BellRing className="w-4 h-4 text-[#FFD600]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Price &amp; ROI Alerts</h2>
                <p className="text-xs text-neutral-400">
                  Notify me automatically when plans cross my target thresholds
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSimulateMarketMove('up')}
                className="min-h-[40px] px-3 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <TrendingUp className="w-3.5 h-3.5 text-[#FFD600]" />
                <span>Market Tick +</span>
              </button>
              <button
                type="button"
                onClick={() => onSimulateMarketMove('down')}
                className="min-h-[40px] px-3 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <TrendingDown className="w-3.5 h-3.5 text-neutral-400" />
                <span>Market Tick -</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlertModalPlanId(plans[0]?.id ?? null);
                  setAlertModalOpen(true);
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Alert</span>
              </button>
            </div>
          </div>

          {priceAlerts.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#0A0A0A] border border-neutral-800 text-center">
              <p className="text-sm font-semibold text-white">No price alerts set</p>
              <p className="text-xs text-neutral-400 mt-1">
                Tap New Alert to track target ROI or NAV thresholds.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-800 rounded-xl bg-[#0A0A0A] border border-neutral-800 overflow-hidden">
              {priceAlerts.map((alert) => {
                const livePlan = plans.find((p) => p.id === alert.planId);
                const liveValue = livePlan
                  ? alert.metric === 'roi'
                    ? `${livePlan.roiPct.toFixed(1)}%`
                    : formatCurrency(livePlan.unitPrice)
                  : '—';

                return (
                  <div
                    key={alert.id}
                    data-testid={`alert-row-${alert.id}`}
                    className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`font-bold ${
                            alert.status === 'triggered'
                              ? 'text-[#FFD600]'
                              : alert.status === 'paused'
                              ? 'text-neutral-500'
                              : 'text-emerald-400'
                          }`}
                        >
                          {alert.status === 'triggered'
                            ? `Triggered (${alert.triggeredAt ?? 'Just now'})`
                            : alert.status === 'paused'
                            ? 'Paused'
                            : 'Watching'}
                        </span>
                        <span className="text-neutral-600">·</span>
                        <span className="text-neutral-400">
                          Live:{' '}
                          <span className="font-mono text-white tabular-nums">
                            {liveValue}
                          </span>
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white mt-0.5 truncate">
                        {alert.planName}
                      </p>
                      <p className="text-xs font-mono text-[#FFD600] tabular-nums mt-0.5">
                        {formatAlertCondition(alert.metric, alert.direction, alert.threshold)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleAlertStatus(alert.id)}
                        className="min-h-[40px] px-3 rounded-lg bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5"
                      >
                        {alert.status === 'triggered' ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5 text-[#FFD600]" />
                            <span>Re-arm</span>
                          </>
                        ) : alert.status === 'paused' ? (
                          <>
                            <Play className="w-3.5 h-3.5 text-[#FFD600]" />
                            <span>Resume</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3.5 h-3.5 text-neutral-400" />
                            <span>Pause</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAlert(alert.id)}
                        aria-label={`Delete alert for ${alert.planName}`}
                        className="min-h-[40px] min-w-[40px] rounded-lg bg-[#141414] border border-neutral-800 hover:border-red-500/40 text-neutral-400 hover:text-red-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Order Execution Modal */}
      {activePlan && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 max-h-[90vh] overflow-y-auto">
            <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs font-semibold text-[#FFD600]">
                  {activePlan.category} · {activePlan.risk} Risk
                </p>
                <h2 id="order-detail-title" className="text-xl font-bold text-white mt-0.5">
                  {activePlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePlan}
                aria-label="Close order dialog"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label htmlFor="order-plan-select" className="block text-xs text-neutral-400 mb-1.5">
                Select Instrument
              </label>
              <select
                id="order-plan-select"
                value={activePlan.id}
                onChange={(e) => {
                  const found = plans.find((p) => p.id === e.target.value);
                  if (found) setActivePlan(found);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm font-semibold text-white outline-none"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.roiPct.toFixed(1)}% ROI)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 mb-4">
              <div>
                <p className="text-[11px] text-neutral-400">Expected ROI</p>
                <p className="text-base font-extrabold font-mono text-[#FFD600] tabular-nums">
                  {activePlan.roiPct.toFixed(1)}% p.a.
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-400">Duration</p>
                <p className="text-sm font-bold text-white">
                  {activePlan.durationLabel}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-400">Payout</p>
                <p className="text-xs font-semibold text-neutral-200 mt-0.5">
                  {activePlan.payoutFrequency}
                </p>
              </div>
            </div>

            <ul className="space-y-2 mb-5">
              {activePlan.highlights.slice(0, 2).map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs text-neutral-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FFD600] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <form onSubmit={handleOrderSubmit} className="space-y-4 pt-4 border-t border-neutral-800">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="order-amount-input" className="font-semibold text-white">
                  Order Amount (from Wallet)
                </label>
                <span className="text-neutral-400 tabular-nums">
                  Available: {formatCurrency(walletBalance)}
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#FFD600]">
                  ₹
                </span>
                <input
                  id="order-amount-input"
                  type="number"
                  min={activePlan.minAmount}
                  step="any"
                  value={investAmountStr}
                  onChange={(e) => setInvestAmountStr(e.target.value)}
                  className="w-full min-h-[50px] pl-9 pr-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-lg font-bold font-mono text-white tabular-nums outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[1000, 2500, 5000, 10000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setInvestAmountStr(String(amt))}
                    className="min-h-[38px] rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600] text-xs font-mono text-neutral-200 tabular-nums"
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              {projectedPlanOutcome && projectedPlanOutcome.totalValue > 0 && (
                <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#FFD600]" />
                    <span className="text-xs text-neutral-300">
                      Est. Value in {activePlan.durationLabel}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold font-mono text-[#FFD600] tabular-nums">
                    {formatCompactCurrency(projectedPlanOutcome.totalValue)}
                  </span>
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs text-neutral-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="accent-[#FFD600] w-4 h-4 rounded"
                />
                <span>Test order execution failure screen</span>
              </label>

              {investError && (
                <p className="text-xs text-red-400" role="alert">
                  {investError}
                </p>
              )}

              <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                <ShieldCheck className="w-4 h-4 text-[#FFD600] shrink-0" />
                <span>{activePlan.lockInLabel}</span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
              >
                Confirm &amp; Execute Order
              </button>
            </form>
          </div>
        </div>
      )}

      {alertModalOpen && (
        <PriceAlertModal
          plans={plans}
          initialPlanId={alertModalPlanId ?? undefined}
          onClose={() => setAlertModalOpen(false)}
          onSaveAlert={onCreateAlert}
        />
      )}
    </div>
  );
};
