import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeftRight,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Coins,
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
import {
  OrderBuyCheckoutModal,
  type CaughtOrderCompletionPayload,
} from '../components/OrderBuyCheckoutModal';
import { PriceAlertModal } from '../components/PriceAlertModal';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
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
import type { UserAccountStatus } from '../utils/admin';
import {
  computeOrderRewardAndQuota,
  filterAndSortInrOrders,
  type OrderSizeTier,
  type OrderSortDirection,
} from '../utils/bropaySections';
import {
  calculateReturns,
  formatCompactCurrency,
  formatCurrency,
  validateTransactionAmount,
} from '../utils/finance';
import {
  ORDER_WINDOW_SIZE,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  calculateOrderFeeBreakdown,
  calculateUsdtBuyQuote,
  createInitialLiveOrders,
  type LiveOrder,
} from '../utils/orders';
import type { PoolUpiAccount } from '../utils/upiCheckout';

interface OrderScreenProps {
  plans: InvestmentPlan[];
  activeInvestments: ActiveInvestment[];
  priceAlerts: PriceAlert[];
  walletBalance: number;
  usdtBalance: number;
  firstBuyClaimed?: boolean;
  upiPool?: PoolUpiAccount[];
  accountStatus?: UserAccountStatus;
  walletFrozen?: boolean;
  initialPlanId?: string | null;
  onClearInitialPlan?: () => void;
  onConfirmInvestment: (
    plan: InvestmentPlan,
    baseAmount: number,
    totalPayableInr: number,
    simulateFailure: boolean
  ) => void;
  onConfirmUsdtBuy: (input: {
    usdtQty: number;
    marketRateInr: number;
    buyRateInr: number;
    subtotalInr: number;
    platformFeeInr: number;
    totalPayableInr: number;
    simulateFailure: boolean;
  }) => void;
  onCompleteCaughtOrder: (payload: CaughtOrderCompletionPayload) => void;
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

type OrderWorkspaceTab = 'inr' | 'usdt' | 'plans' | 'alerts';

const CATEGORIES: PlanCategory[] = [
  'All',
  'Fixed Yield',
  'Digital Gold',
  'Mutual Funds',
  'Equity',
];

const SIZE_TIERS: { id: OrderSizeTier; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

export const OrderScreen: React.FC<OrderScreenProps> = ({
  plans,
  activeInvestments,
  priceAlerts,
  walletBalance,
  usdtBalance,
  firstBuyClaimed = false,
  upiPool,
  accountStatus = 'active',
  walletFrozen = false,
  initialPlanId,
  onClearInitialPlan,
  onConfirmInvestment,
  onConfirmUsdtBuy,
  onCompleteCaughtOrder,
  onCreateAlert,
  onToggleAlertStatus,
  onDeleteAlert,
  onSimulateMarketMove,
  onNavigatePortfolio,
}) => {
  const [workspaceTab, setWorkspaceTab] = useState<OrderWorkspaceTab>('inr');
  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>(() =>
    createInitialLiveOrders(plans, ORDER_WINDOW_SIZE)
  );
  const [sortDirection, setSortDirection] = useState<OrderSortDirection>('low-to-high');
  const [sizeTier, setSizeTier] = useState<OrderSizeTier>('all');

  // Freeze stream row replacement while hovering/touching/pausing or inside checkout so Buy Now is 100% clickable
  const [streamPaused, setStreamPaused] = useState(false);
  const [isPointerInsideFeed, setIsPointerInsideFeed] = useState(false);
  const pendingOrdersRef = useRef<LiveOrder[] | null>(null);
  const freezeRef = useRef(false);

  const [selectedCategory, setSelectedCategory] = useState<PlanCategory>('All');
  const [activePlan, setActivePlan] = useState<InvestmentPlan | null>(() =>
    initialPlanId ? plans.find((p) => p.id === initialPlanId) ?? null : null
  );
  const [alertModalPlanId, setAlertModalPlanId] = useState<string | null>(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [investAmountStr, setInvestAmountStr] = useState('5000');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [investError, setInvestError] = useState('');

  // USDT Instant Buy calculator state (Screenshot 8)
  const [usdtQtyStr, setUsdtQtyStr] = useState('50');
  const [usdtSimulateFailure, setUsdtSimulateFailure] = useState(false);
  const [usdtError, setUsdtError] = useState('');

  // Caught live order UPI QR checkout state
  const [caughtOrder, setCaughtOrder] = useState<LiveOrder | null>(null);

  const isFeedFrozen = streamPaused || isPointerInsideFeed || Boolean(caughtOrder);
  freezeRef.current = isFeedFrozen;

  useEffect(() => {
    if (!isFeedFrozen && pendingOrdersRef.current) {
      setLiveOrders(pendingOrdersRef.current);
      pendingOrdersRef.current = null;
    }
  }, [isFeedFrozen]);

  // Subscribe to backend-driven 1-second order stream via SSE
  useEffect(() => {
    let active = true;
    fetch('/api/orders/live')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.orders)) {
          setLiveOrders(data.orders);
        }
      })
      .catch(() => {
        // Ignore transient network errors
      });

    if (typeof window === 'undefined' || typeof window.EventSource !== 'function') {
      return () => {
        active = false;
      };
    }

    const source = new window.EventSource('/api/orders/stream');
    source.onmessage = (event) => {
      if (!active) return;
      try {
        const parsed = JSON.parse(event.data);
        if (Array.isArray(parsed?.orders)) {
          if (freezeRef.current) {
            pendingOrdersRef.current = parsed.orders;
          } else {
            setLiveOrders(parsed.orders);
          }
        }
      } catch {
        // Ignore malformed frame
      }
    };

    return () => {
      active = false;
      source.close();
    };
  }, []);

  const inrOrders = useMemo(() => {
    const onlyInr = liveOrders.filter((o) => o.orderType === 'INR');
    const source = onlyInr.length > 0 ? onlyInr : liveOrders;
    return filterAndSortInrOrders(source, sortDirection, sizeTier);
  }, [liveOrders, sortDirection, sizeTier]);

  const usdtLiveOrders = useMemo(() => {
    const onlyUsdt = liveOrders.filter((o) => o.orderType === 'USDT');
    return onlyUsdt;
  }, [liveOrders]);

  const filteredPlans = useMemo(() => {
    if (selectedCategory === 'All') return plans;
    return plans.filter((p) => p.category === selectedCategory);
  }, [plans, selectedCategory]);

  const isTradingRestricted = accountStatus !== 'active' || walletFrozen;
  const [restrictionNotice, setRestrictionNotice] = useState('');

  const handleCatchOrder = (order: LiveOrder) => {
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Order checkout is disabled while your account or wallet is restricted by Admin.'
      );
      return;
    }
    setRestrictionNotice('');
    setCaughtOrder(order);
  };

  const openOrderModal = (plan: InvestmentPlan, suggestedAmount?: number) => {
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Your account or wallet is currently restricted by Admin. Contact compliance to resume trading.'
      );
      return;
    }
    setRestrictionNotice('');
    setActivePlan(plan);
    setInvestAmountStr(String(Math.max(plan.minAmount, suggestedAmount ?? 5000)));
    setInvestError('');
    setSimulateFailure(false);
  };

  const closePlan = () => {
    setActivePlan(null);
    onClearInitialPlan?.();
  };

  const inrFeeBreakdown = useMemo(
    () => calculateOrderFeeBreakdown(Number(investAmountStr) || 0, PLATFORM_FEE_PCT),
    [investAmountStr]
  );

  const usdtQuote = useMemo(
    () =>
      calculateUsdtBuyQuote({
        usdtQty: Number(usdtQtyStr) || 0,
        marketRateInr: USDT_MARKET_PRICE_INR,
        discountInr: USDT_DISCOUNT_INR,
        feePct: PLATFORM_FEE_PCT,
      }),
    [usdtQtyStr]
  );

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
    const baseCheck = validateTransactionAmount({
      amount: numericAmount,
      minAmount: activePlan.minAmount,
      maxAmount: 500000,
      availableBalance: walletBalance,
      requireBalanceCheck: false,
    });
    if (!baseCheck.valid) {
      setInvestError(baseCheck.error ?? 'Invalid order amount.');
      return;
    }

    const breakdown = calculateOrderFeeBreakdown(numericAmount, PLATFORM_FEE_PCT);
    if (breakdown.totalPayableInr > walletBalance) {
      setInvestError(
        `Insufficient INR balance. Total payable incl. ${PLATFORM_FEE_PCT}% platform fee is ${formatCurrency(
          breakdown.totalPayableInr
        )}.`
      );
      return;
    }

    setInvestError('');
    const planToInvest = activePlan;
    closePlan();
    if (!simulateFailure) {
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'INR',
          planId: planToInvest.id,
          amount: breakdown.baseAmountInr,
          side: 'BUY',
        }),
      }).catch(() => {
        // Non-blocking
      });
    }
    onConfirmInvestment(
      planToInvest,
      breakdown.baseAmountInr,
      breakdown.totalPayableInr,
      simulateFailure
    );
  };

  const handleUsdtUpiCheckout = () => {
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Order checkout is disabled while your account or wallet is restricted by Admin.'
      );
      return;
    }
    const numericQty = Number(usdtQtyStr);
    if (!Number.isFinite(numericQty) || numericQty < 1) {
      setUsdtError('Enter a valid quantity of at least 1 USDT.');
      return;
    }
    if (numericQty > 10000) {
      setUsdtError('Maximum single order limit is 10,000 USDT.');
      return;
    }
    setUsdtError('');

    const instantUsdtOrder: LiveOrder = {
      id: `usdt-instant-${Date.now()}`,
      orderCode: `USDT-${Math.floor(1000 + Math.random() * 9000)}`,
      orderType: 'USDT',
      planId: 'plan-usdt-buy',
      planName: `${usdtQuote.usdtQty} USDT Instant Buy`,
      shortName: `${usdtQuote.usdtQty} USDT`,
      category: 'USDT',
      side: 'BUY',
      amount: usdtQuote.subtotalInr,
      platformFeeInr: usdtQuote.platformFeeInr,
      totalPayableInr: usdtQuote.totalPayableInr,
      usdtQty: usdtQuote.usdtQty,
      usdtMarketRateInr: usdtQuote.marketRateInr,
      usdtBuyRateInr: usdtQuote.discountedBuyRateInr,
      roiPct: 3.57,
      traderHandle: '@bropay.otc',
      ageSeconds: 0,
    };

    handleCatchOrder(instantUsdtOrder);
  };

  const handleUsdtWalletSubmit = () => {
    const numericQty = Number(usdtQtyStr);
    if (!Number.isFinite(numericQty) || numericQty < 1) {
      setUsdtError('Enter a valid quantity of at least 1 USDT.');
      return;
    }
    if (numericQty > 10000) {
      setUsdtError('Maximum single order limit is 10,000 USDT.');
      return;
    }

    const quote = calculateUsdtBuyQuote({
      usdtQty: numericQty,
      marketRateInr: USDT_MARKET_PRICE_INR,
      discountInr: USDT_DISCOUNT_INR,
      feePct: PLATFORM_FEE_PCT,
    });

    if (quote.totalPayableInr > walletBalance) {
      setUsdtError(
        `Insufficient INR balance. Total payable incl. ${PLATFORM_FEE_PCT}% platform fee is ${formatCurrency(
          quote.totalPayableInr
        )}.`
      );
      return;
    }

    setUsdtError('');
    if (!usdtSimulateFailure) {
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType: 'USDT',
          usdtQty: quote.usdtQty,
          side: 'BUY',
        }),
      }).catch(() => {
        // Non-blocking
      });
    }

    onConfirmUsdtBuy({
      usdtQty: quote.usdtQty,
      marketRateInr: quote.marketRateInr,
      buyRateInr: quote.discountedBuyRateInr,
      subtotalInr: quote.subtotalInr,
      platformFeeInr: quote.platformFeeInr,
      totalPayableInr: quote.totalPayableInr,
      simulateFailure: usdtSimulateFailure,
    });
  };

  return (
    <div className="space-y-5 max-w-full overflow-x-hidden">
      {/* BroPay Gold Top Tab Header matching Screenshots 3 & 8 */}
      <section
        aria-label="Order Mode Header"
        className="rounded-2xl overflow-hidden border border-[#FFD600]/30 bg-[#141414]"
      >
        <div className="bg-[#FFD600] px-4 sm:px-6 pt-3 flex items-end justify-between gap-4">
          <div className="flex items-center gap-6" role="tablist" aria-label="Buy currency tabs">
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === 'inr'}
              onClick={() => setWorkspaceTab('inr')}
              data-testid="order-tab-inr"
              className={`pb-3 text-base font-extrabold tracking-tight border-b-[3px] transition-colors ${
                workspaceTab === 'inr'
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-transparent text-[#0A0A0A]/55 hover:text-[#0A0A0A]'
              }`}
            >
              INR
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === 'usdt'}
              onClick={() => setWorkspaceTab('usdt')}
              data-testid="order-tab-usdt"
              className={`pb-3 text-base font-extrabold tracking-tight border-b-[3px] transition-colors ${
                workspaceTab === 'usdt'
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-transparent text-[#0A0A0A]/55 hover:text-[#0A0A0A]'
              }`}
            >
              USDT
            </button>
          </div>

          <div className="pb-2.5 text-right text-xs text-[#0A0A0A]">
            <span className="font-semibold opacity-75">USDT Balance: </span>
            <span className="font-mono font-extrabold tabular-nums" data-testid="usdt-balance-text">
              {usdtBalance.toFixed(2)} USDT
            </span>
          </div>
        </div>

        {/* Sub-workspace navigation & controls */}
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWorkspaceTab('plans')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                workspaceTab === 'plans'
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : 'bg-[#0A0A0A] text-neutral-300 border border-neutral-800 hover:text-white'
              }`}
            >
              Plans &amp; Calculator
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('alerts')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                workspaceTab === 'alerts'
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : 'bg-[#0A0A0A] text-neutral-300 border border-neutral-800 hover:text-white'
              }`}
            >
              Price Alerts ({priceAlerts.length})
            </button>
            <button
              type="button"
              onClick={() => openOrderModal(plans[0])}
              className="min-h-[34px] px-3 rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/45 text-xs font-semibold text-white inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-[#FFD600]" />
              <span>Place INR Order</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNavigatePortfolio}
            className="text-xs font-semibold text-[#FFD600] hover:underline inline-flex items-center gap-1 min-h-[32px]"
          >
            <span>Portfolio ({activeInvestments.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {(isTradingRestricted || restrictionNotice) && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/40 text-xs text-red-300"
        >
          {restrictionNotice ||
            'Trading and UPI order checkouts are paused because your wallet or account is restricted by Admin.'}
        </div>
      )}

      {/* VIEW 1: INR ORDER BOOK (Screenshot 3 + Live 1-Second Book + Buy Now Fix) */}
      {workspaceTab === 'inr' && (
        <div className="space-y-4">
          {/* Controls bar matching Screenshot 3: From Low To High + All | Small | Medium | Large + Pause/Live */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSortDirection((prev) =>
                    prev === 'low-to-high' ? 'high-to-low' : 'low-to-high'
                  )
                }
                data-testid="inr-sort-toggle"
                className="min-h-[36px] px-3 rounded-xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <ArrowDownUp className="w-3.5 h-3.5 text-[#FFD600]" />
                <span>
                  {sortDirection === 'low-to-high' ? 'From Low To High' : 'From High To Low'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStreamPaused((p) => !p)}
                data-testid="order-stream-pause-toggle"
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  streamPaused
                    ? 'bg-[#FFD600]/15 border-[#FFD600]/45 text-[#FFD600]'
                    : 'bg-[#141414] border-neutral-800 text-neutral-300 hover:text-white'
                }`}
              >
                {streamPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{streamPaused ? 'Resume Feed' : 'Live Feed'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Order size tiers">
              {SIZE_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSizeTier(tier.id)}
                  data-testid={`tier-btn-${tier.id}`}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors ${
                    sizeTier === tier.id
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-[#141414] text-neutral-400 border border-neutral-800 hover:text-white'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stable Interactive Order Cards (auto-pauses SSE shifts while pointer is inside so Buy Now never detaches!) */}
          <section
            aria-label="Live INR Order Book"
            data-testid="live-order-feed"
            onMouseEnter={() => setIsPointerInsideFeed(true)}
            onMouseLeave={() => setIsPointerInsideFeed(false)}
            onTouchStart={() => setIsPointerInsideFeed(true)}
            className="space-y-2.5"
          >
            {inrOrders.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#141414] border border-neutral-800 text-center space-y-3">
                <p className="text-sm font-semibold text-white">No orders in this tier right now</p>
                <button
                  type="button"
                  onClick={() => setSizeTier('all')}
                  className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
                >
                  Show All Orders
                </button>
              </div>
            ) : (
              inrOrders.map((order) => {
                const rewardCalc = computeOrderRewardAndQuota(
                  order.amount,
                  !firstBuyClaimed
                );

                return (
                  <article
                    key={order.id}
                    data-testid="live-order-row"
                    data-order-id={order.id}
                    data-order-type={order.orderType}
                    className="p-4 rounded-2xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/45 transition-colors space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center shrink-0">
                          ₹
                        </div>
                        <p className="text-lg font-extrabold font-mono text-white tabular-nums">
                          {order.amount.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{' '}
                          <span className="text-xs font-bold text-neutral-400">INR</span>
                        </p>
                        <span className="text-[11px] font-semibold text-emerald-400">
                          • Bank / UPI
                        </span>
                      </div>

                      <span className="text-[11px] font-mono text-neutral-400 shrink-0">
                        {order.orderCode} · {order.ageSeconds === 0 ? 'Live' : `${order.ageSeconds}s`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="grid grid-cols-2 gap-6 min-w-0">
                        <div>
                          <p className="text-[11px] text-neutral-400">Reward</p>
                          <p className="text-sm font-extrabold font-mono text-white tabular-nums mt-0.5">
                            ₹{rewardCalc.rewardInr.toFixed(2)}{' '}
                            <span className="text-xs font-normal text-neutral-400">
                              ({PLATFORM_FEE_PCT}%{!firstBuyClaimed ? '+₹50' : ''})
                            </span>
                          </p>
                          {!firstBuyClaimed && (
                            <p className="text-[11px] font-semibold text-orange-400 mt-0.5">
                              First buy reward ₹50
                            </p>
                          )}
                        </div>

                        <div>
                          <p className="text-[11px] text-neutral-400">Quota</p>
                          <p className="text-sm font-extrabold font-mono text-[#FFD600] tabular-nums mt-0.5">
                            +₹{rewardCalc.quotaTotalInr.toFixed(2)}
                          </p>
                          <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                            {order.planName}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid="buy-now-btn"
                        onPointerDown={() => setIsPointerInsideFeed(true)}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCatchOrder(order);
                        }}
                        aria-label={`Buy Now ${order.orderCode}`}
                        className="relative z-10 min-h-[42px] min-w-[104px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] active:scale-[0.98] text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap transition-transform cursor-pointer"
                      >
                        Buy Now
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          <PromoShowcaseBanner
            testId="order-screen-banner"
            eyebrow={`INR & USDT Order Desk · ${PLATFORM_FEE_PCT}% Platform Fee`}
            highlightBadge="Exact Pre-Filled QR"
            title={`Earn ${PLATFORM_FEE_PCT}% on every buy order + ₹50 first buy bonus`}
            subtitle="Tap Buy Now on any INR or USDT order to pick your UPI app, pay via pool QR, and submit your 12-digit UTR & receipt."
            ctaLabel="Switch to USDT (₹3 Off)"
            onAction={() => setWorkspaceTab('usdt')}
            secondaryLabel="Place INR Order"
            onSecondaryAction={() => openOrderModal(plans[0])}
            imageSrc="/src/assets/images/banner_order_velocity_1795453638167.jpg"
            imageAlt="Ascending obsidian and gold institutional trading bars"
          />
        </div>
      )}

      {/* VIEW 2: USDT ORDER WORKSPACE (Screenshot 8 + Instant UPI QR + Live USDT Feed) */}
      {workspaceTab === 'usdt' && (
        <div className="space-y-5">
          <section
            aria-label="BroPay USDT Buy Desk"
            data-testid="usdt-workspace-card"
            className="p-5 sm:p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30 space-y-5"
          >
            {/* 2-Column Price Comparison matching Screenshot 8 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#0A0A0A] border border-neutral-800 text-center">
                <p className="text-xs text-neutral-400">Binance / Market Price</p>
                <p className="text-xl font-extrabold font-mono text-white tabular-nums mt-1">
                  {usdtQuote.marketRateInr.toFixed(2)}{' '}
                  <span className="text-xs font-bold text-neutral-400">INR</span>
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#FFD600]/45 text-center">
                <p className="text-xs text-[#FFD600]">Platform Price (₹{USDT_DISCOUNT_INR} Off)</p>
                <p className="text-xl font-extrabold font-mono text-[#FFD600] tabular-nums mt-1">
                  {usdtQuote.discountedBuyRateInr.toFixed(2)}{' '}
                  <span className="text-xs font-bold text-neutral-400">INR</span>
                </p>
              </div>
            </div>

            {/* Ratio Row matching Screenshot 8 */}
            <div className="flex items-center gap-2.5 text-sm">
              <span className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 font-extrabold text-xs flex items-center justify-center">
                ₮
              </span>
              <span className="text-neutral-300 font-semibold">Ratio:</span>
              <span className="font-mono font-extrabold text-white">
                1 USDT = {usdtQuote.discountedBuyRateInr.toFixed(1)} INR
              </span>
              <span className="font-mono text-xs text-red-400 line-through">
                {usdtQuote.marketRateInr.toFixed(2)} INR
              </span>
            </div>

            {/* Transfer (USDT) Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="usdt-qty-input" className="font-semibold text-white">
                  Transfer (USDT)
                </label>
                <span className="text-neutral-400">
                  Save ₹{USDT_DISCOUNT_INR}/USDT · Pay in INR
                </span>
              </div>
              <div className="relative">
                <input
                  id="usdt-qty-input"
                  type="number"
                  min={1}
                  step="any"
                  value={usdtQtyStr}
                  onChange={(e) => setUsdtQtyStr(e.target.value)}
                  placeholder="Enter USDT amount"
                  className="w-full min-h-[48px] pl-4 pr-16 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-base font-bold font-mono text-white tabular-nums outline-none"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#FFD600]">
                  USDT
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[10, 25, 50, 100].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setUsdtQtyStr(String(qty))}
                    className="min-h-[36px] rounded-lg bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600] text-xs font-mono text-neutral-200 tabular-nums"
                  >
                    {qty} USDT
                  </button>
                ))}
              </div>
            </div>

            {/* Reward / Fee & Pay in INR Readouts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800">
                <p className="text-xs text-neutral-400">
                  Platform Fee ({PLATFORM_FEE_PCT}%) · Discount Saved
                </p>
                <p className="text-sm font-bold font-mono text-white tabular-nums mt-1">
                  {formatCurrency(usdtQuote.platformFeeInr)}{' '}
                  <span className="text-emerald-400">
                    (Save {formatCurrency(usdtQuote.savingsInr)})
                  </span>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800">
                <p className="text-xs text-neutral-400">Amount to Pay (INR)</p>
                <p
                  className="text-base font-extrabold font-mono text-[#FFD600] tabular-nums mt-0.5"
                  data-testid="usdt-total-payable-inr"
                >
                  {formatCurrency(usdtQuote.totalPayableInr)}
                </p>
              </div>
            </div>

            {usdtError && (
              <p className="text-xs text-red-400" role="alert">
                {usdtError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleUsdtUpiCheckout}
                data-testid="usdt-confirm-upi-btn"
                className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm transition-colors"
              >
                Confirm &amp; Pay via UPI QR
              </button>
              <button
                type="button"
                onClick={handleUsdtWalletSubmit}
                data-testid="usdt-confirm-wallet-btn"
                className="w-full min-h-[48px] rounded-xl bg-[#0A0A0A] hover:bg-[#1A1A1A] border border-neutral-800 hover:border-[#FFD600]/50 text-white font-bold text-xs transition-colors"
              >
                Pay from INR Wallet ({formatCurrency(walletBalance)})
              </button>
            </div>
          </section>

          {/* Live USDT Orders from Stream */}
          {usdtLiveOrders.length > 0 && (
            <section aria-label="Live USDT OTC Orders" className="space-y-2.5">
              <h2 className="text-sm font-bold text-white">Live USDT Market Orders</h2>
              {usdtLiveOrders.map((order) => (
                <article
                  key={order.id}
                  data-testid="live-order-row"
                  data-order-id={order.id}
                  data-order-type={order.orderType}
                  className="p-4 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4 text-[#FFD600]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {order.usdtQty ?? 0} USDT Instant Buy · {order.orderCode}
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        ₹{(order.usdtBuyRateInr ?? 84).toFixed(2)}/USDT (₹{USDT_DISCOUNT_INR} below
                        market) · Total {formatCurrency(order.totalPayableInr)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="buy-now-btn"
                    onClick={() => handleCatchOrder(order)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap"
                  >
                    Buy Now
                  </button>
                </article>
              ))}
            </section>
          )}
        </div>
      )}

      {/* VIEW 3: INVESTMENT PLANS & CALCULATOR */}
      {workspaceTab === 'plans' && (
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

                    <h2 className="text-lg font-bold text-white leading-snug">{plan.name}</h2>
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
                        <p className="text-sm font-bold text-white mt-0.5">{plan.durationLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-neutral-400">
                      Min {formatCompactCurrency(plan.minAmount)} · {PLATFORM_FEE_PCT}% fee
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

      {/* VIEW 4: PRICE & ROI ALERTS */}
      {workspaceTab === 'alerts' && (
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
                          <span className="font-mono text-white tabular-nums">{liveValue}</span>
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

      {/* INR Order Execution Modal (Place Custom Plan Order from Wallet Balance) */}
      {activePlan && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          data-testid="inr-order-modal"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6 max-h-[90vh] overflow-y-auto">
            <div className="w-10 h-1 bg-neutral-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs font-semibold text-[#FFD600]">
                  INR Order · {activePlan.category} · {activePlan.risk} Risk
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
                <p className="text-sm font-bold text-white">{activePlan.durationLabel}</p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-400">Platform Fee</p>
                <p className="text-sm font-bold font-mono text-white tabular-nums">
                  {PLATFORM_FEE_PCT}%
                </p>
              </div>
            </div>

            <ul className="space-y-2 mb-5">
              {activePlan.highlights.slice(0, 2).map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-[#FFD600] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <form onSubmit={handleOrderSubmit} className="space-y-4 pt-4 border-t border-neutral-800">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="order-amount-input" className="font-semibold text-white">
                  INR Order Amount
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

              <div
                className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 space-y-2 text-xs"
                data-testid="inr-fee-breakdown"
              >
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Base Order Amount</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatCurrency(inrFeeBreakdown.baseAmountInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Platform Fee ({PLATFORM_FEE_PCT}%)</span>
                  <span className="font-mono tabular-nums text-[#FFD600]">
                    {formatCurrency(inrFeeBreakdown.platformFeeInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-neutral-800 font-bold text-white">
                  <span>Total Payable (INR)</span>
                  <span className="font-mono tabular-nums text-sm text-[#FFD600]">
                    {formatCurrency(inrFeeBreakdown.totalPayableInr)}
                  </span>
                </div>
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
                Confirm &amp; Pay {formatCurrency(inrFeeBreakdown.totalPayableInr)}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Caught Order UPI App Selection -> Instrument Details -> Pool QR -> 12-Digit UTR Checkout */}
      {caughtOrder && (
        <OrderBuyCheckoutModal
          order={caughtOrder}
          upiPool={upiPool}
          onClose={() => setCaughtOrder(null)}
          onCompleteOrder={(payload) => {
            setCaughtOrder(null);
            fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderType: payload.order.orderType,
                planId: payload.order.planId,
                amount: payload.order.amount,
                usdtQty: payload.order.usdtQty,
                side: payload.order.side,
                utr: payload.utr,
                upiApp: payload.upiAppName,
                poolUpiId: payload.poolUpiVpa,
              }),
            }).catch(() => {
              // Non-blocking order broadcast
            });
            onCompleteCaughtOrder(payload);
          }}
        />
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
