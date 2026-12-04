import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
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
import { InrCoinIcon, UsdtCoinIcon } from '../components/BroPayStatusIcons';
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
  DEFAULT_ORDER_FEED_CONFIG,
  ORDER_COMMISSION_PCT,
  ORDER_WINDOW_SIZE,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_BOOST_EXTRA_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  applyPointSystemToOrder,
  calculateOrderFeeBreakdown,
  calculateUsdtBuyQuote,
  calculateUsdtOrderCashBonus,
  createInitialLiveOrders,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  type LiveOrder,
  type OrderFeedConfig,
  type UsdtNetwork,
} from '../utils/orders';
import { NEWBIE_FIRST_ORDER_BONUS_INR } from '../utils/referrals';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  NEW_USER_BOOST_EXTRA_PCT,
  NEW_USER_BOOST_MIN_ORDER_INR,
  computeBoostedOrderCommission,
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';
import type { PoolUpiAccount } from '../utils/upiCheckout';

interface OrderScreenProps {
  plans: InvestmentPlan[];
  activeInvestments: ActiveInvestment[];
  priceAlerts: PriceAlert[];
  walletBalance: number;
  usdtBalance: number;
  firstBuyClaimed?: boolean;
  welcomeOfferExpiresAt?: number;
  todayCompletedOrders?: number;
  upiPool?: PoolUpiAccount[];
  orderFeedConfig?: OrderFeedConfig;
  existingUtrs?: string[];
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
  onNavigateTeam: () => void;
  onOpenUsdtWallet?: () => void;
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
  welcomeOfferExpiresAt,
  todayCompletedOrders = 0,
  upiPool,
  orderFeedConfig,
  existingUtrs = [],
  accountStatus = 'active',
  walletFrozen = false,
  initialPlanId,
  onClearInitialPlan,
  onConfirmInvestment,
  onCompleteCaughtOrder,
  onCreateAlert,
  onToggleAlertStatus,
  onDeleteAlert,
  onSimulateMarketMove,
  onNavigateTeam,
  onOpenUsdtWallet,
}) => {
  const safeFeedConfig = useMemo(
    () => sanitizeOrderFeedConfig(orderFeedConfig ?? DEFAULT_ORDER_FEED_CONFIG),
    [orderFeedConfig]
  );
  const usdtMarketRate = safeFeedConfig.usdtMarketRateInr;
  const usdtBuyRate = safeFeedConfig.usdtBuyRateInr;
  const usdtOrdersEnabled = safeFeedConfig.usdtOrdersEnabled;
  const enabledUsdtNetworkOptions = useMemo(() => {
    const filtered = USDT_NETWORK_OPTIONS.filter((n) =>
      safeFeedConfig.usdtEnabledNetworks.includes(n.id)
    );
    return filtered.length > 0 ? filtered : USDT_NETWORK_OPTIONS;
  }, [safeFeedConfig.usdtEnabledNetworks]);
  const usdtDiscountPerCoin = Math.max(
    0,
    Math.round((usdtMarketRate - usdtBuyRate) * 100) / 100
  );
  const [workspaceTab, setWorkspaceTab] = useState<OrderWorkspaceTab>('inr');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!welcomeOfferExpiresAt || welcomeOfferExpiresAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [welcomeOfferExpiresAt]);

  const welcomeOffer = useMemo(
    () => getWelcomeOfferRemaining(welcomeOfferExpiresAt, nowMs),
    [welcomeOfferExpiresAt, nowMs]
  );
  const buildCombinedOrders = (cfg: OrderFeedConfig): LiveOrder[] => [
    ...createInitialLiveOrders(
      plans,
      cfg.visibleOrderCount || ORDER_WINDOW_SIZE,
      cfg,
      'INR'
    ),
    ...createInitialLiveOrders(
      plans,
      Math.max(4, Math.min(cfg.visibleOrderCount || ORDER_WINDOW_SIZE, 10)),
      cfg,
      'USDT'
    ),
  ];

  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>(() =>
    buildCombinedOrders(safeFeedConfig)
  );
  const [sortDirection, setSortDirection] = useState<OrderSortDirection>('low-to-high');
  const [sizeTier, setSizeTier] = useState<OrderSizeTier>('all');

  // Freeze stream replacement ONLY while a desktop pointer hovers a Buy Now button or checkout modal is open
  // (never freeze on mobile touch or hovering over the feed container, which caused the feed to stall)
  const [isBuyBtnHovered, setIsBuyBtnHovered] = useState(false);
  const pendingOrdersRef = useRef<LiveOrder[] | null>(null);
  const freezeRef = useRef(false);
  const nextSeqRef = useRef(ORDER_WINDOW_SIZE + 25);
  const feedConfigRef = useRef(safeFeedConfig);
  feedConfigRef.current = safeFeedConfig;
  const plansRef = useRef(plans);
  plansRef.current = plans;
  const [streamMode, setStreamMode] = useState<'probing' | 'sse' | 'local'>('probing');

  const [selectedCategory, setSelectedCategory] = useState<PlanCategory>('All');
  const [activePlan, setActivePlan] = useState<InvestmentPlan | null>(() =>
    initialPlanId ? plans.find((p) => p.id === initialPlanId) ?? null : null
  );
  const [alertModalPlanId, setAlertModalPlanId] = useState<string | null>(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [investAmountStr, setInvestAmountStr] = useState('5000');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [investError, setInvestError] = useState('');

  // USDT Instant Buy calculator & institutional rail state
  const [usdtBuyStep, setUsdtBuyStep] = useState<1 | 2 | 3>(1);
  const [usdtQtyStr, setUsdtQtyStr] = useState(() =>
    String(
      Math.min(
        safeFeedConfig.maxUsdtOrderQty,
        Math.max(safeFeedConfig.minUsdtOrderQty, 50)
      )
    )
  );
  const [usdtNetwork, setUsdtNetwork] = useState<UsdtNetwork>(
    () => enabledUsdtNetworkOptions[0].id
  );
  const [usdtError, setUsdtError] = useState('');

  useEffect(() => {
    if (!enabledUsdtNetworkOptions.some((n) => n.id === usdtNetwork)) {
      setUsdtNetwork(enabledUsdtNetworkOptions[0].id);
    }
  }, [enabledUsdtNetworkOptions, usdtNetwork]);

  // Caught live order UPI QR checkout state
  const [caughtOrder, setCaughtOrder] = useState<LiveOrder | null>(null);

  const isFeedFrozen = isBuyBtnHovered || Boolean(caughtOrder);
  freezeRef.current = isFeedFrozen;

  useEffect(() => {
    if (!isFeedFrozen && pendingOrdersRef.current) {
      setLiveOrders(pendingOrdersRef.current);
      pendingOrdersRef.current = null;
    }
  }, [isFeedFrozen]);

  // Immediately re-sync feed count/bounds/point-discount/USDT rates & networks whenever Admin updates orderFeedConfig
  useEffect(() => {
    pendingOrdersRef.current = null;
    setLiveOrders((prev) => {
      const targetInr = safeFeedConfig.visibleOrderCount || ORDER_WINDOW_SIZE;
      const targetUsdt = safeFeedConfig.usdtOrdersEnabled
        ? Math.max(4, Math.min(targetInr, 10))
        : 0;
      const validInr = prev
        .filter(
          (o) =>
            o.orderType === 'INR' &&
            o.amount >= safeFeedConfig.minOrderAmountInr &&
            o.amount <= safeFeedConfig.maxOrderAmountInr
        )
        .map((o) => applyPointSystemToOrder(o, safeFeedConfig.pointDiscountEnabled));
      const validUsdt = prev
        .filter(
          (o) =>
            o.orderType === 'USDT' &&
            safeFeedConfig.usdtOrdersEnabled &&
            o.usdtBuyRateInr === safeFeedConfig.usdtBuyRateInr &&
            o.usdtMarketRateInr === safeFeedConfig.usdtMarketRateInr &&
            (!o.network || safeFeedConfig.usdtEnabledNetworks.includes(o.network)) &&
            o.amount >= safeFeedConfig.minOrderAmountInr &&
            o.amount <= safeFeedConfig.maxOrderAmountInr &&
            (o.usdtQty ?? 0) >= safeFeedConfig.minUsdtOrderQty &&
            (o.usdtQty ?? 0) <= safeFeedConfig.maxUsdtOrderQty
        )
        .map((o) => applyPointSystemToOrder(o, safeFeedConfig.pointDiscountEnabled));

      if (validInr.length >= targetInr && validUsdt.length >= targetUsdt) {
        return [...validInr.slice(0, targetInr), ...validUsdt.slice(0, targetUsdt)];
      }
      return [
        ...createInitialLiveOrders(plansRef.current, targetInr, safeFeedConfig, 'INR'),
        ...(targetUsdt > 0
          ? createInitialLiveOrders(plansRef.current, targetUsdt, safeFeedConfig, 'USDT')
          : []),
      ];
    });
  }, [
    safeFeedConfig.visibleOrderCount,
    safeFeedConfig.minOrderAmountInr,
    safeFeedConfig.maxOrderAmountInr,
    safeFeedConfig.minUsdtOrderQty,
    safeFeedConfig.maxUsdtOrderQty,
    safeFeedConfig.pointDiscountEnabled,
    safeFeedConfig.usdtMarketRateInr,
    safeFeedConfig.usdtBuyRateInr,
    safeFeedConfig.usdtOrdersEnabled,
    safeFeedConfig.usdtEnabledNetworks,
  ]);

  // Probe backend JSON SSE availability once; static builds (Vercel / Android APK) immediately use local 1s tick engine
  useEffect(() => {
    let active = true;
    const probeBackend = async () => {
      try {
        const res = await fetch('/api/orders/live', { cache: 'no-store' });
        const contentType = res.headers.get('content-type') || '';
        if (!active) return;
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (active && Array.isArray(data?.orders)) {
            setLiveOrders(data.orders);
          }
          setStreamMode('sse');
          return;
        }
      } catch {
        // Static deploy / offline / Capacitor APK — fall through to local 1s engine
      }
      if (active) {
        setStreamMode('local');
      }
    };
    void probeBackend();
    return () => {
      active = false;
    };
  }, []);

  // Dual-mode 1-second live order engine: SSE with watchdog fallback when backend exists, or pure client 1s tick on Vercel/APK
  useEffect(() => {
    if (streamMode === 'probing') return;

    const runLocalTick = () => {
      const cfg = feedConfigRef.current;
      const activePlans = plansRef.current;
      const targetInr = cfg.visibleOrderCount || ORDER_WINDOW_SIZE;
      const targetUsdt = Math.max(4, Math.min(targetInr, 10));

      const sourceList = pendingOrdersRef.current ?? null;
      const applyTick = (baseList: LiveOrder[]) => {
        const currentInr = baseList.filter((o) => o.orderType === 'INR');
        const currentUsdt = baseList.filter((o) => o.orderType === 'USDT');
        const inrTick = tickLiveOrderFeed({
          currentOrders: currentInr,
          plans: activePlans,
          nextSeq: nextSeqRef.current,
          targetCount: targetInr,
          config: cfg,
          forceOrderType: 'INR',
        });
        const usdtTick = tickLiveOrderFeed({
          currentOrders: currentUsdt,
          plans: activePlans,
          nextSeq: inrTick.nextSeq,
          targetCount: targetUsdt,
          config: cfg,
          forceOrderType: 'USDT',
        });
        nextSeqRef.current = usdtTick.nextSeq;
        return [...inrTick.orders, ...usdtTick.orders];
      };

      if (freezeRef.current) {
        setLiveOrders((prev) => {
          pendingOrdersRef.current = applyTick(sourceList ?? prev);
          return prev;
        });
      } else {
        setLiveOrders((prev) => applyTick(sourceList ?? prev));
        pendingOrdersRef.current = null;
      }
    };

    if (streamMode === 'local' || typeof window === 'undefined' || typeof window.EventSource !== 'function') {
      const localTimer = window.setInterval(runLocalTick, 1000);
      return () => window.clearInterval(localTimer);
    }

    let active = true;
    let lastSseMessageAt = Date.now();
    const source = new window.EventSource('/api/orders/stream');

    source.onmessage = (event) => {
      if (!active) return;
      lastSseMessageAt = Date.now();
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

    source.onerror = () => {
      if (!active) return;
      source.close();
      setStreamMode('local');
    };

    // Watchdog: if SSE pauses or drops for > 2.2s, seamlessly fall back to local 1s tick
    const watchdog = window.setInterval(() => {
      if (!active) return;
      if (Date.now() - lastSseMessageAt > 2200) {
        runLocalTick();
      }
    }, 1000);

    return () => {
      active = false;
      window.clearInterval(watchdog);
      source.close();
    };
  }, [streamMode]);

  const inrOrders = useMemo(() => {
    const onlyInr = liveOrders
      .filter(
        (o) =>
          o.orderType === 'INR' &&
          o.amount >= safeFeedConfig.minOrderAmountInr &&
          o.amount <= safeFeedConfig.maxOrderAmountInr
      )
      .map((o) => applyPointSystemToOrder(o, safeFeedConfig.pointDiscountEnabled));
    const bounded =
      onlyInr.length > 0
        ? onlyInr.slice(0, safeFeedConfig.visibleOrderCount)
        : createInitialLiveOrders(
            plans,
            safeFeedConfig.visibleOrderCount,
            safeFeedConfig,
            'INR'
          );
    return filterAndSortInrOrders(bounded, sortDirection, sizeTier);
  }, [liveOrders, sortDirection, sizeTier, safeFeedConfig, plans]);

  const usdtLiveOrders = useMemo(() => {
    if (!safeFeedConfig.usdtOrdersEnabled) return [];
    const onlyUsdt = liveOrders
      .filter(
        (o) =>
          o.orderType === 'USDT' &&
          o.usdtBuyRateInr === safeFeedConfig.usdtBuyRateInr &&
          o.usdtMarketRateInr === safeFeedConfig.usdtMarketRateInr &&
          (!o.network || safeFeedConfig.usdtEnabledNetworks.includes(o.network)) &&
          o.amount >= safeFeedConfig.minOrderAmountInr &&
          o.amount <= safeFeedConfig.maxOrderAmountInr &&
          (o.usdtQty ?? 0) >= safeFeedConfig.minUsdtOrderQty &&
          (o.usdtQty ?? 0) <= safeFeedConfig.maxUsdtOrderQty
      )
      .map((o) => applyPointSystemToOrder(o, safeFeedConfig.pointDiscountEnabled));
    return onlyUsdt.slice(0, safeFeedConfig.visibleOrderCount);
  }, [liveOrders, safeFeedConfig]);

  const filteredPlans = useMemo(() => {
    if (selectedCategory === 'All') return plans;
    return plans.filter((p) => p.category === selectedCategory);
  }, [plans, selectedCategory]);

  const isTradingRestricted = accountStatus !== 'active' || walletFrozen;
  const [restrictionNotice, setRestrictionNotice] = useState('');

  const handleCatchOrder = (order: LiveOrder) => {
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Order checkout is temporarily paused while automated compliance review is active on your wallet.'
      );
      return;
    }
    setRestrictionNotice('');
    setCaughtOrder(order);
  };

  const openOrderModal = (plan: InvestmentPlan, suggestedAmount?: number) => {
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Your account or wallet is currently under automated restriction. Contact support to resume trading.'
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
    () =>
      calculateOrderFeeBreakdown(Number(investAmountStr) || 0, {
        pointDiscountEnabled: safeFeedConfig.pointDiscountEnabled,
        seedKey: activePlan?.id ?? 'custom-inr',
      }),
    [investAmountStr, safeFeedConfig.pointDiscountEnabled, activePlan?.id]
  );

  const usdtQuote = useMemo(
    () =>
      calculateUsdtBuyQuote({
        usdtQty: Number(usdtQtyStr) || 0,
        marketRateInr: usdtMarketRate,
        buyRateInr: usdtBuyRate,
        pointDiscountEnabled: safeFeedConfig.pointDiscountEnabled,
        seedKey: `usdt-${usdtQtyStr}`,
      }),
    [usdtQtyStr, safeFeedConfig.pointDiscountEnabled, usdtMarketRate, usdtBuyRate]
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

    const breakdown = calculateOrderFeeBreakdown(numericAmount, {
      pointDiscountEnabled: safeFeedConfig.pointDiscountEnabled,
      seedKey: activePlan.id,
    });
    if (breakdown.totalPayableInr > walletBalance) {
      setInvestError(
        `Insufficient INR balance. Total payable is ${formatCurrency(
          breakdown.totalPayableInr
        )} (0% fee).`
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
    if (!usdtOrdersEnabled) {
      setUsdtError('USDT OTC buy orders are currently paused by Admin.');
      return;
    }
    if (isTradingRestricted) {
      setRestrictionNotice(
        'Order checkout is temporarily paused while automated compliance review is active on your wallet.'
      );
      return;
    }
    const numericQty = Number(usdtQtyStr);
    if (!Number.isFinite(numericQty) || numericQty < safeFeedConfig.minUsdtOrderQty) {
      setUsdtError(`Minimum USDT order is ${safeFeedConfig.minUsdtOrderQty} USDT.`);
      return;
    }
    if (numericQty > safeFeedConfig.maxUsdtOrderQty) {
      setUsdtError(`Maximum USDT order is ${safeFeedConfig.maxUsdtOrderQty} USDT.`);
      return;
    }
    setUsdtError('');

    const instantUsdtOrder: LiveOrder = {
      id: `usdt-instant-${Date.now()}`,
      orderCode: `USDT-${Math.floor(1000 + Math.random() * 9000)}`,
      orderType: 'USDT',
      planId: 'plan-usdt-buy',
      planName: `${usdtQuote.usdtQty} USDT (${usdtNetwork}) OTC Buy`,
      shortName: `${usdtQuote.usdtQty} USDT`,
      category: 'USDT',
      side: 'BUY',
      amount: usdtQuote.subtotalInr,
      platformFeeInr: 0,
      pointDiscountInr: usdtQuote.pointDiscountInr,
      commissionInr: usdtQuote.commissionInr,
      totalPayableInr: usdtQuote.totalPayableInr,
      usdtQty: usdtQuote.usdtQty,
      usdtMarketRateInr: usdtQuote.marketRateInr,
      usdtBuyRateInr: usdtQuote.discountedBuyRateInr,
      network: usdtNetwork,
      roiPct: USDT_ORDER_COMMISSION_PCT,
      traderHandle: '@bropay.otc',
      ageSeconds: 0,
    };

    handleCatchOrder(instantUsdtOrder);
  };

  return (
    <div className="space-y-2.5 sm:space-y-3 max-w-full overflow-x-hidden">
      {/* BroPay Gold Top Tab Header */}
      <section
        aria-label="Order Mode Header"
        className="rounded-xl sm:rounded-2xl overflow-hidden border border-neutral-200 bg-white shadow-xs"
      >
        <div className="bg-[#FFD600] px-3.5 sm:px-5 pt-2 flex items-end justify-between gap-3">
          <div className="flex items-center gap-5" role="tablist" aria-label="Buy currency tabs">
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === 'inr'}
              onClick={() => setWorkspaceTab('inr')}
              data-testid="order-tab-inr"
              className={`pb-1.5 text-sm sm:text-base font-extrabold tracking-tight border-b-[3px] transition-colors ${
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
              className={`pb-1.5 text-sm sm:text-base font-extrabold tracking-tight border-b-[3px] transition-colors ${
                workspaceTab === 'usdt'
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-transparent text-[#0A0A0A]/55 hover:text-[#0A0A0A]'
              }`}
            >
              USDT
            </button>
          </div>

          <div className="pb-1.5 text-right text-[11px] text-[#0A0A0A] whitespace-nowrap">
            <span className="font-semibold opacity-75">USDT Balance: </span>
            <span className="font-mono font-extrabold tabular-nums" data-testid="usdt-balance-text">
              {usdtBalance.toFixed(2)} USDT
            </span>
          </div>
        </div>

        {/* Sub-workspace navigation & live wallet/reward summary */}
        <div className="px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar border-t border-neutral-200 bg-white">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setWorkspaceTab('inr')}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                workspaceTab === 'inr' || workspaceTab === 'usdt'
                  ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                  : 'bg-neutral-50 text-neutral-700 border border-neutral-200 hover:text-neutral-950'
              }`}
            >
              Order Book
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('alerts')}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                workspaceTab === 'alerts'
                  ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                  : 'bg-neutral-50 text-neutral-700 border border-neutral-200 hover:text-neutral-950'
              }`}
            >
              Alerts ({priceAlerts.length})
            </button>
            <div className="min-h-[30px] px-2.5 rounded-lg bg-neutral-50 border border-neutral-200 text-[11px] font-semibold text-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <span className="text-neutral-500">Wallet:</span>
              <span className="font-mono font-bold text-neutral-950 tabular-nums">
                {formatCurrency(walletBalance)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateTeam}
            className="text-[11px] font-semibold text-amber-700 hover:underline inline-flex items-center gap-1 min-h-[30px] whitespace-nowrap shrink-0"
          >
            <span>Team</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {(isTradingRestricted || restrictionNotice) && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
        >
          {restrictionNotice ||
            'Trading and UPI order checkouts are temporarily paused due to an active automated wallet restriction.'}
        </div>
      )}

      {welcomeOffer.active && (workspaceTab === 'inr' || workspaceTab === 'usdt') && (
        <section
          aria-label="Active 48-Hour Conversion Boost"
          data-testid="order-boost-banner"
          className="px-4 py-3 rounded-2xl bg-gradient-to-r from-[#161618] via-[#1F1C10] to-[#0A0A0A] text-white border border-amber-400/50 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFD600]">
              <Flame className="w-4 h-4 shrink-0" />
              <span>
                48h Boost: {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% Commission (+{NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% Extra)
              </span>
            </div>
            <p className="text-xs text-neutral-300">
              Tap any order ₹{NEW_USER_BOOST_MIN_ORDER_INR.toLocaleString('en-IN')}+ below to lock in boosted returns · {todayCompletedOrders} completed today
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/40 font-mono text-xs font-extrabold text-[#FFD600] tabular-nums inline-flex items-center gap-1.5 shrink-0">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatCountdownHms(welcomeOffer.remainingMs)}</span>
          </div>
        </section>
      )}

      {/* VIEW 1: INR ORDER BOOK */}
      {workspaceTab === 'inr' && (
        <div className="space-y-3">
          {/* Controls bar: From Low To High + All | Small | Medium | Large */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSortDirection((prev) =>
                    prev === 'low-to-high' ? 'high-to-low' : 'low-to-high'
                  )
                }
                data-testid="inr-sort-toggle"
                className="min-h-[34px] px-3 rounded-xl bg-white border border-neutral-200 hover:border-amber-400 shadow-xs text-xs font-semibold text-neutral-950 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ArrowDownUp className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {sortDirection === 'low-to-high' ? 'From Low To High' : 'From High To Low'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Order size tiers">
              {SIZE_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSizeTier(tier.id)}
                  data-testid={`tier-btn-${tier.id}`}
                  className={`min-h-[32px] px-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                    sizeTier === tier.id
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-white text-neutral-600 border border-neutral-200 hover:text-neutral-950'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stable Interactive Order Cards */}
          <section
            aria-label="Live INR Order Book"
            data-testid="live-order-feed"
            className="space-y-2.5"
          >
            {inrOrders.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs text-center space-y-2.5">
                <p className="text-sm font-semibold text-neutral-950">No orders in this tier right now</p>
                <button
                  type="button"
                  onClick={() => setSizeTier('all')}
                  className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Show All Orders
                </button>
              </div>
            ) : (
              inrOrders.map((order) => {
                const boostQuote = computeBoostedOrderCommission({
                  amountInr: order.amount,
                  welcomeOfferExpiresAt,
                  nowMs,
                });
                const rewardCalc = computeOrderRewardAndQuota(
                  order.amount,
                  !firstBuyClaimed,
                  boostQuote.commissionPct
                );

                return (
                  <article
                    key={order.id}
                    data-testid="live-order-row"
                    data-order-id={order.id}
                    data-order-type={order.orderType}
                    data-boosted={boostQuote.boostApplied ? 'true' : 'false'}
                    className={`px-4 py-3.5 rounded-2xl border shadow-xs transition-colors overflow-hidden ${
                      boostQuote.boostApplied
                        ? 'bg-amber-50/30 border-amber-400 hover:border-amber-500'
                        : 'bg-white border-neutral-200 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <InrCoinIcon className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none whitespace-nowrap">
                            {order.amount.toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            <span className="text-xs font-bold text-neutral-500">INR</span>
                          </p>
                          <div className="flex items-center gap-1.5 mt-1 text-xs leading-none whitespace-nowrap">
                            <span className="font-semibold text-emerald-700">UPI Verified</span>
                            {boostQuote.boostApplied && (
                              <>
                                <span aria-hidden="true" className="text-neutral-300">·</span>
                                <span className="font-bold text-amber-700">
                                  +{NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% Boost
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="text-xs font-mono text-neutral-500 tabular-nums leading-none whitespace-nowrap shrink-0 pt-0.5">
                        {order.orderCode} · {order.ageSeconds === 0 ? 'Live' : `${order.ageSeconds}s`}
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-3 pt-2.5 mt-2.5 border-t border-neutral-100">
                      <div className="min-w-0">
                        <p className="text-xs text-neutral-500 leading-tight truncate">
                          Reward · {boostQuote.commissionPct.toFixed(1)}%
                          {!firstBuyClaimed && (
                            <span className="font-semibold text-orange-600">
                              {' '}+₹{NEWBIE_FIRST_ORDER_BONUS_INR}
                            </span>
                          )}
                        </p>
                        <p className="text-sm font-bold font-mono text-neutral-950 tabular-nums leading-tight mt-0.5 truncate">
                          ₹{rewardCalc.rewardInr.toFixed(2)}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-neutral-500 leading-tight truncate">
                          Quota · {order.shortName || order.planName}
                        </p>
                        <p className="text-sm font-bold font-mono text-amber-700 tabular-nums leading-tight mt-0.5 truncate">
                          +₹{rewardCalc.quotaTotalInr.toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid="buy-now-btn"
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') setIsBuyBtnHovered(true);
                        }}
                        onPointerLeave={() => setIsBuyBtnHovered(false)}
                        onPointerCancel={() => setIsBuyBtnHovered(false)}
                        onBlur={() => setIsBuyBtnHovered(false)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsBuyBtnHovered(false);
                          handleCatchOrder(order);
                        }}
                        aria-label={`Buy Now ${order.orderCode}`}
                        className="relative z-10 min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] active:scale-[0.98] text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap transition-transform cursor-pointer shrink-0"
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
            eyebrow={`INR & USDT Order Desk · 0% Fee · ${ORDER_COMMISSION_PCT}% Commission`}
            highlightBadge="Exact Pre-Filled QR"
            title={`Earn ${ORDER_COMMISSION_PCT}% commission on every order + ₹${NEWBIE_FIRST_ORDER_BONUS_INR} newbie bonus`}
            subtitle="Tap Buy Now on any INR or USDT order to pick your UPI app, pay via QR, and submit your 12-digit UTR & receipt for auto-credit."
            ctaLabel={`Switch to USDT (₹${usdtDiscountPerCoin.toFixed(0)} Off)`}
            onAction={() => setWorkspaceTab('usdt')}
            secondaryLabel="Price Alerts"
            onSecondaryAction={() => setWorkspaceTab('alerts')}
            imageSrc="/src/assets/images/banner_order_velocity_1795453638167.jpg"
            imageAlt="Ascending obsidian and gold institutional trading bars"
          />
        </div>
      )}

      {/* VIEW 2: USDT ORDER WORKSPACE */}
      {workspaceTab === 'usdt' && (
        <div className="space-y-3">
          {onOpenUsdtWallet && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#0F2A24] to-[#091815] text-white border border-emerald-500/35 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <UsdtCoinIcon className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-300 truncate">
                    {welcomeOffer.active
                      ? `${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% Boosted (${USDT_ORDER_COMMISSION_PCT}% + ${USDT_BOOST_EXTRA_PCT}% Boost)`
                      : `${USDT_ORDER_COMMISSION_PCT}% Base Commission`} + ₹{USDT_CASH_BONUS_PER_STEP_INR}/₹{USDT_CASH_BONUS_STEP_INR} Bonus
                  </p>
                  <p className="text-xs text-neutral-200 truncate">
                    OTC Buy @ ₹{usdtBuyRate} · Transfer USDT via TRC20/BEP20/ERC20
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenUsdtWallet}
                data-testid="open-full-usdt-wallet-btn"
                className="min-h-[36px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap shrink-0"
              >
                USDT Wallet →
              </button>
            </div>
          )}

          <section
            aria-label="BroPay USDT Buy Desk"
            data-testid="usdt-workspace-card"
            className="p-4 rounded-2xl bg-white border border-emerald-300/80 shadow-xs space-y-3.5"
          >
            {/* 2-Column Price Comparison */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
                <p className="text-[11px] text-neutral-500 leading-none">Market Price</p>
                <p className="text-base font-extrabold font-mono text-neutral-950 tabular-nums leading-tight mt-1">
                  {usdtQuote.marketRateInr.toFixed(2)}{' '}
                  <span className="text-[11px] font-bold text-neutral-500">INR</span>
                </p>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-300 text-center">
                <p className="text-[11px] font-semibold text-emerald-800 leading-none">
                  Platform (₹{usdtDiscountPerCoin.toFixed(0)} Off)
                </p>
                <p className="text-base font-extrabold font-mono text-emerald-700 tabular-nums leading-tight mt-1">
                  {usdtQuote.discountedBuyRateInr.toFixed(2)}{' '}
                  <span className="text-[11px] font-bold text-neutral-600">INR</span>
                </p>
              </div>
            </div>

            {/* Ratio Row with real UsdtCoinIcon */}
            <div className="flex flex-wrap items-center gap-2 text-xs leading-tight">
              <UsdtCoinIcon className="w-6 h-6 shrink-0" />
              <span className="text-neutral-600 font-semibold">OTC Rate:</span>
              <span className="font-mono font-extrabold text-neutral-950 tabular-nums">
                1 USDT = {usdtQuote.discountedBuyRateInr.toFixed(2)} INR
              </span>
              <span className="font-mono text-xs text-red-600 line-through tabular-nums">
                {usdtQuote.marketRateInr.toFixed(2)} INR
              </span>
            </div>

            {!usdtOrdersEnabled && (
              <div
                role="status"
                className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900"
              >
                USDT OTC buy orders are currently paused by Admin.
              </div>
            )}

            {/* Systematic 3-Step Indicator */}
            <div
              role="list"
              aria-label="Order USDT Buy Steps"
              className="grid grid-cols-3 gap-2 p-1.5 rounded-xl bg-neutral-100 border border-neutral-200"
            >
              {[
                { step: 1 as const, label: '1. Network' },
                { step: 2 as const, label: '2. Quantity' },
                { step: 3 as const, label: '3. UPI QR' },
              ].map((item) => {
                const active = usdtBuyStep === item.step;
                const completed = usdtBuyStep > item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    role="listitem"
                    disabled={item.step > usdtBuyStep}
                    onClick={() => {
                      if (item.step < usdtBuyStep) {
                        setUsdtError('');
                        setUsdtBuyStep(item.step);
                      }
                    }}
                    data-testid={`order-usdt-step-tab-${item.step}`}
                    className={`min-h-[34px] px-2 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-neutral-950 text-[#FFD600]'
                        : completed
                        ? 'bg-emerald-600 text-white'
                        : 'text-neutral-500 disabled:opacity-65'
                    }`}
                  >
                    {completed ? `✓ ${item.label.slice(3)}` : item.label}
                  </button>
                );
              })}
            </div>

            {/* STEP 1: Settlement Network & Custody */}
            {usdtBuyStep === 1 && (
              <div className="space-y-3" data-testid="order-usdt-step-1">
                <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-900">Step 1 · Select Settlement Network</span>
                    <span className="font-semibold text-emerald-700">₹0 Gas Covered</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {enabledUsdtNetworkOptions.map((net) => {
                      const active = usdtNetwork === net.id;
                      return (
                        <button
                          key={net.id}
                          type="button"
                          onClick={() => setUsdtNetwork(net.id)}
                          data-testid={`order-usdt-net-${net.id}`}
                          className={`p-2 rounded-xl border text-left transition-colors ${
                            active
                              ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                              : 'bg-white border-neutral-200 text-neutral-800 hover:border-emerald-400'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{net.label}</p>
                          <p
                            className={`text-[10px] truncate ${
                              active ? 'text-neutral-300' : 'text-neutral-500'
                            }`}
                          >
                            {net.etaLabel}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-emerald-800 bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-2 font-medium">
                    Purchased USDT is credited directly to your BroPay USDT Wallet. You can transfer it to another wallet anytime.
                  </p>
                </div>

                {usdtError && (
                  <p className="text-xs text-red-600" role="alert">
                    {usdtError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!usdtOrdersEnabled}
                  onClick={() => {
                    setUsdtError('');
                    setUsdtBuyStep(2);
                  }}
                  data-testid="order-usdt-step1-next-btn"
                  className="w-full min-h-[44px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-extrabold text-xs sm:text-sm transition-colors"
                >
                  {usdtOrdersEnabled ? `Continue (${usdtNetwork}) →` : 'USDT OTC Paused'}
                </button>
              </div>
            )}

            {/* STEP 2: Quantity & Live Quote */}
            {usdtBuyStep === 2 && (
              <div className="space-y-3" data-testid="order-usdt-step-2">
                <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-900 truncate">
                    {usdtNetwork} · BroPay USDT Wallet
                  </span>
                  <button
                    type="button"
                    onClick={() => setUsdtBuyStep(1)}
                    className="font-bold text-emerald-700 hover:underline shrink-0"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs leading-none">
                    <label htmlFor="usdt-qty-input" className="font-semibold text-neutral-950">
                      Step 2 · Buy Amount (USDT)
                    </label>
                    <span className="text-neutral-500 font-mono tabular-nums">
                      Limit: {safeFeedConfig.minUsdtOrderQty}–{safeFeedConfig.maxUsdtOrderQty} USDT
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="usdt-qty-input"
                      type="number"
                      min={safeFeedConfig.minUsdtOrderQty}
                      max={safeFeedConfig.maxUsdtOrderQty}
                      step="any"
                      value={usdtQtyStr}
                      onChange={(e) => {
                        setUsdtQtyStr(e.target.value);
                        if (usdtError) setUsdtError('');
                      }}
                      placeholder={`Enter ${safeFeedConfig.minUsdtOrderQty}–${safeFeedConfig.maxUsdtOrderQty} USDT`}
                      className="w-full min-h-[42px] pl-3.5 pr-16 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-emerald-500 text-sm font-bold font-mono text-neutral-950 tabular-nums outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                      USDT
                    </span>
                  </div>

                  {(() => {
                    const presets = [10, 25, 50, 100, 250, 500].filter(
                      (q) => q >= safeFeedConfig.minUsdtOrderQty && q <= safeFeedConfig.maxUsdtOrderQty
                    ).slice(0, 4);
                    const chips =
                      presets.length > 0
                        ? presets
                        : [safeFeedConfig.minUsdtOrderQty, safeFeedConfig.maxUsdtOrderQty];
                    return (
                      <div className={`grid gap-2 ${chips.length === 2 ? 'grid-cols-2' : 'grid-cols-4'}`}>
                        {chips.map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => {
                              setUsdtQtyStr(String(qty));
                              if (usdtError) setUsdtError('');
                            }}
                            className="min-h-[32px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-emerald-500 text-xs font-mono font-semibold text-neutral-800 tabular-nums"
                          >
                            {qty} USDT
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {(() => {
                  const boostCalc = computeBoostedOrderCommission({
                    amountInr: usdtQuote.subtotalInr,
                    welcomeOfferExpiresAt,
                    nowMs,
                    orderType: 'USDT',
                  });
                  return (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 min-w-0">
                        <p className="text-[11px] text-neutral-500 leading-none truncate">
                          INR Reward ({boostCalc.commissionPct.toFixed(1)}% + ₹{USDT_CASH_BONUS_PER_STEP_INR}/₹{USDT_CASH_BONUS_STEP_INR})
                        </p>
                        <p className="text-xs font-bold font-mono text-emerald-700 tabular-nums leading-tight mt-1 truncate">
                          +{formatCurrency(boostCalc.totalRewardWithBonusInr)}{' '}
                          <span className="text-neutral-500 font-normal">
                            ({boostCalc.cashBonusInr > 0 ? `incl ₹${boostCalc.cashBonusInr}` : 'to INR wallet'})
                          </span>
                        </p>
                      </div>
                      <div className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 min-w-0">
                        <p className="text-[11px] text-neutral-500 leading-none truncate">
                          {usdtQuote.pointDiscountInr > 0
                            ? `QR Payable (Point -₹${usdtQuote.pointDiscountInr.toFixed(2)})`
                            : 'QR Payable (INR · 0% Fee)'}
                        </p>
                        <p
                          className="text-sm font-extrabold font-mono text-amber-700 tabular-nums leading-tight mt-1 whitespace-nowrap"
                          data-testid="usdt-total-payable-inr"
                        >
                          {formatCurrency(usdtQuote.totalPayableInr)}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {usdtError && (
                  <p className="text-xs text-red-600" role="alert">
                    {usdtError}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUsdtError('');
                      setUsdtBuyStep(1);
                    }}
                    className="min-h-[42px] rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const numericQty = Number(usdtQtyStr);
                      if (!Number.isFinite(numericQty) || numericQty < safeFeedConfig.minUsdtOrderQty) {
                        setUsdtError(`Minimum USDT order is ${safeFeedConfig.minUsdtOrderQty} USDT.`);
                        return;
                      }
                      if (numericQty > safeFeedConfig.maxUsdtOrderQty) {
                        setUsdtError(`Maximum USDT order is ${safeFeedConfig.maxUsdtOrderQty} USDT.`);
                        return;
                      }
                      setUsdtError('');
                      setUsdtBuyStep(3);
                    }}
                    data-testid="order-usdt-step2-next-btn"
                    className="col-span-2 min-h-[42px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-xs sm:text-sm transition-colors"
                  >
                    Review UPI QR Checkout →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: UPI QR OTC Checkout Summary */}
            {usdtBuyStep === 3 && (() => {
              const boostCalc = computeBoostedOrderCommission({
                amountInr: usdtQuote.subtotalInr,
                welcomeOfferExpiresAt,
                nowMs,
                orderType: 'USDT',
              });
              return (
                <div className="space-y-3" data-testid="order-usdt-step-3">
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-extrabold text-neutral-950">
                        {usdtQuote.usdtQty} USDT · {usdtNetwork}
                      </p>
                      <p className="text-neutral-500 mt-0.5">
                        Credited to BroPay USDT Wallet · Rewards to INR Wallet
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUsdtBuyStep(2)}
                      className="font-bold text-amber-700 hover:underline shrink-0"
                    >
                      Edit Qty
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-400 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-neutral-950">
                        UPI QR OTC Checkout
                      </span>
                      <span className="text-xs font-mono font-extrabold text-amber-800 tabular-nums">
                        {formatCurrency(usdtQuote.totalPayableInr)}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      Credited after verification: {usdtQuote.usdtQty} USDT + {formatCurrency(boostCalc.totalRewardWithBonusInr)} ({boostCalc.commissionPct.toFixed(1)}% + bonus) in INR Wallet
                    </p>
                  </div>

                  {usdtError && (
                    <p className="text-xs text-red-600" role="alert">
                      {usdtError}
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setUsdtError('');
                        setUsdtBuyStep(2);
                      }}
                      className="min-h-[42px] rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={handleUsdtUpiCheckout}
                      disabled={!usdtOrdersEnabled}
                      data-testid="usdt-confirm-upi-btn"
                      className="col-span-2 w-full min-h-[42px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-extrabold text-xs sm:text-sm transition-colors"
                    >
                      {usdtOrdersEnabled ? `Pay via UPI QR (${usdtNetwork})` : 'USDT OTC Paused'}
                    </button>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Well-Designed Live USDT Orders */}
          {usdtLiveOrders.length > 0 && (
            <section aria-label="Live USDT OTC Orders" className="space-y-2.5">
              <h2 className="text-xs font-bold text-neutral-700">Live USDT Market Orders</h2>
              {usdtLiveOrders.map((order) => {
                const boostCalc = computeBoostedOrderCommission({
                  amountInr: order.amount,
                  welcomeOfferExpiresAt,
                  nowMs,
                  orderType: 'USDT',
                });
                const cashBonus = calculateUsdtOrderCashBonus(order.amount);

                return (
                  <article
                    key={order.id}
                    data-testid="live-order-row"
                    data-order-id={order.id}
                    data-order-type={order.orderType}
                    className="p-4 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-400 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UsdtCoinIcon className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none whitespace-nowrap">
                            {order.usdtQty ?? 0} USDT{' '}
                            <span className="text-xs font-bold text-emerald-700">
                              ({order.network ?? 'TRC20'})
                            </span>
                          </p>
                          <div className="flex items-center gap-1.5 mt-1 text-xs leading-none whitespace-nowrap">
                            <span className="font-mono font-semibold text-emerald-700">
                              ₹{(order.usdtBuyRateInr ?? usdtBuyRate).toFixed(2)}/USDT
                            </span>
                            <span aria-hidden="true" className="text-neutral-300">·</span>
                            <span className="text-neutral-500">
                              {boostCalc.commissionPct.toFixed(1)}%
                              {boostCalc.boostApplied ? ' Boost' : ''}
                              {cashBonus > 0 ? ` + ₹${cashBonus}` : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="text-xs font-mono text-neutral-500 tabular-nums leading-none whitespace-nowrap shrink-0 pt-0.5">
                        {order.orderCode} · {order.ageSeconds === 0 ? 'Live' : `${order.ageSeconds}s`}
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-3 pt-2.5 border-t border-neutral-100">
                      <div className="min-w-0">
                        <p className="text-xs text-neutral-500 leading-tight">Payable INR</p>
                        <p className="text-sm font-extrabold font-mono text-neutral-950 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                          {formatCurrency(order.totalPayableInr)}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs text-neutral-500 leading-tight">Reward + Bonus</p>
                        <p className="text-sm font-extrabold font-mono text-emerald-700 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                          +₹{(boostCalc.totalCommissionInr + cashBonus).toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid="buy-now-btn"
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') setIsBuyBtnHovered(true);
                        }}
                        onPointerLeave={() => setIsBuyBtnHovered(false)}
                        onPointerCancel={() => setIsBuyBtnHovered(false)}
                        onBlur={() => setIsBuyBtnHovered(false)}
                        onClick={() => {
                          setIsBuyBtnHovered(false);
                          handleCatchOrder(order);
                        }}
                        className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap shrink-0"
                      >
                        Buy Now
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      )}

      {/* VIEW 3: INVESTMENT PLANS & CALCULATOR */}
      {workspaceTab === 'plans' && (
        <div className="space-y-3">
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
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
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : 'bg-white text-neutral-600 border border-neutral-200 hover:text-neutral-950'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredPlans.map((plan) => {
              const planActiveAlerts = priceAlerts.filter(
                (a) => a.planId === plan.id && a.status === 'active'
              ).length;

              return (
                <article
                  key={plan.id}
                  className="p-3 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 hover:border-amber-400 shadow-xs transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] leading-none text-neutral-500 mb-1">
                      <span className="text-amber-700 font-semibold">{plan.category}</span>
                      <span>
                        {plan.risk} Risk · {plan.rating}
                      </span>
                    </div>

                    <h2 className="text-sm font-bold text-neutral-950 leading-tight">{plan.name}</h2>
                    <p className="text-[11px] text-neutral-500 leading-snug mt-0.5 line-clamp-1">
                      {plan.description}
                    </p>

                    <div className="grid grid-cols-3 gap-2 py-2 my-2 border-y border-neutral-100">
                      <div>
                        <p className="text-[10px] text-neutral-500 leading-none">Target ROI</p>
                        <p className="text-xs sm:text-sm font-extrabold font-mono text-amber-700 tabular-nums leading-tight mt-0.5">
                          {plan.roiPct.toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-neutral-500 leading-none truncate">{plan.unitLabel}</p>
                        <p className="text-xs font-bold font-mono text-neutral-950 tabular-nums leading-tight mt-0.5">
                          {formatCurrency(plan.unitPrice)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-neutral-500 leading-none">Duration</p>
                        <p className="text-xs font-bold text-neutral-950 leading-tight mt-0.5">{plan.durationLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-neutral-500 truncate">
                      Min {formatCompactCurrency(plan.minAmount)} · +{ORDER_COMMISSION_PCT}% commission
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Set price alert for ${plan.name}`}
                        onClick={() => {
                          setAlertModalPlanId(plan.id);
                          setAlertModalOpen(true);
                        }}
                        className={`min-h-[32px] min-w-[32px] px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                          planActiveAlerts > 0
                            ? 'bg-amber-50 border-amber-300 text-amber-700'
                            : 'bg-neutral-50 border-neutral-200 hover:border-amber-400 text-neutral-600 hover:text-amber-700'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        {planActiveAlerts > 0 && (
                          <span className="font-mono tabular-nums">{planActiveAlerts}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrderModal(plan)}
                        className="min-h-[32px] px-3 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-xs inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <span>Order Now</span>
                        <ArrowRight className="w-3 h-3" />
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
          className="p-3.5 rounded-xl sm:rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                <BellRing className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-neutral-950 leading-tight">Price &amp; ROI Alerts</h2>
                <p className="text-[11px] text-neutral-500 leading-tight">
                  Automatic notifications when targets cross thresholds
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSimulateMarketMove('up')}
                className="min-h-[34px] px-2.5 rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-[11px] font-semibold text-neutral-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <TrendingUp className="w-3 h-3 text-emerald-600" />
                <span>Market +</span>
              </button>
              <button
                type="button"
                onClick={() => onSimulateMarketMove('down')}
                className="min-h-[34px] px-2.5 rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-[11px] font-semibold text-neutral-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <TrendingDown className="w-3 h-3 text-neutral-500" />
                <span>Market -</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlertModalPlanId(plans[0]?.id ?? null);
                  setAlertModalOpen(true);
                }}
                className="min-h-[34px] px-3 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3 h-3" />
                <span>New Alert</span>
              </button>
            </div>
          </div>

          {priceAlerts.length === 0 ? (
            <div className="p-6 rounded-xl bg-neutral-50 border border-neutral-200 text-center">
              <p className="text-xs sm:text-sm font-semibold text-neutral-950">No price alerts set</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Tap New Alert to track target ROI or NAV thresholds.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-xl bg-neutral-50 border border-neutral-200 overflow-hidden">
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
                    className="px-3 py-2.5 flex items-center justify-between gap-2.5 overflow-hidden"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] leading-none min-w-0">
                        <span
                          className={`font-bold whitespace-nowrap shrink-0 ${
                            alert.status === 'triggered'
                              ? 'text-amber-700'
                              : alert.status === 'paused'
                              ? 'text-neutral-500'
                              : 'text-emerald-600'
                          }`}
                        >
                          {alert.status === 'triggered'
                            ? `Triggered (${alert.triggeredAt ?? 'Just now'})`
                            : alert.status === 'paused'
                            ? 'Paused'
                            : 'Watching'}
                        </span>
                        <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                        <span className="text-neutral-500 truncate min-w-0">
                          Live:{' '}
                          <span className="font-mono font-semibold text-neutral-950 tabular-nums">{liveValue}</span>
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-neutral-950 leading-tight mt-0.5 truncate">
                        {alert.planName}
                      </p>
                      <p className="text-[11px] font-mono font-semibold text-amber-700 tabular-nums leading-tight mt-0.5 truncate">
                        {formatAlertCondition(alert.metric, alert.direction, alert.threshold)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleAlertStatus(alert.id)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-[11px] font-semibold text-neutral-800 inline-flex items-center gap-1"
                      >
                        {alert.status === 'triggered' ? (
                          <>
                            <RotateCcw className="w-3 h-3 text-amber-600" />
                            <span>Re-arm</span>
                          </>
                        ) : alert.status === 'paused' ? (
                          <>
                            <Play className="w-3 h-3 text-amber-600" />
                            <span>Resume</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-3 h-3 text-neutral-500" />
                            <span>Pause</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAlert(alert.id)}
                        aria-label={`Delete alert for ${alert.planName}`}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-white border border-neutral-200 hover:border-red-300 text-neutral-500 hover:text-red-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          data-testid="inr-order-modal"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs font-semibold text-amber-700">
                  INR Order · {activePlan.category} · {activePlan.risk} Risk
                </p>
                <h2 id="order-detail-title" className="text-xl font-bold text-neutral-950 mt-0.5">
                  {activePlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePlan}
                aria-label="Close order dialog"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label htmlFor="order-plan-select" className="block text-xs font-medium text-neutral-600 mb-1.5">
                Select Instrument
              </label>
              <select
                id="order-plan-select"
                value={activePlan.id}
                onChange={(e) => {
                  const found = plans.find((p) => p.id === e.target.value);
                  if (found) setActivePlan(found);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-semibold text-neutral-950 outline-none"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.roiPct.toFixed(1)}% ROI)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 mb-4">
              <div>
                <p className="text-[11px] text-neutral-500">Expected ROI</p>
                <p className="text-base font-extrabold font-mono text-amber-700 tabular-nums">
                  {activePlan.roiPct.toFixed(1)}% p.a.
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500">Duration</p>
                <p className="text-sm font-bold text-neutral-950">{activePlan.durationLabel}</p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500">Order Commission</p>
                <p className="text-sm font-bold font-mono text-emerald-600 tabular-nums">
                  +{ORDER_COMMISSION_PCT}%
                </p>
              </div>
            </div>

            <ul className="space-y-2 mb-5">
              {activePlan.highlights.slice(0, 2).map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-neutral-600">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <form onSubmit={handleOrderSubmit} className="space-y-4 pt-4 border-t border-neutral-200">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="order-amount-input" className="font-semibold text-neutral-950">
                  INR Order Amount
                </label>
                <span className="text-neutral-500 tabular-nums">
                  Available: {formatCurrency(walletBalance)}
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-amber-700">
                  ₹
                </span>
                <input
                  id="order-amount-input"
                  type="number"
                  min={activePlan.minAmount}
                  step="any"
                  value={investAmountStr}
                  onChange={(e) => setInvestAmountStr(e.target.value)}
                  className="w-full min-h-[50px] pl-9 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-lg font-bold font-mono text-neutral-950 tabular-nums outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[1000, 2500, 5000, 10000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setInvestAmountStr(String(amt))}
                    className="min-h-[38px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-mono text-neutral-800 tabular-nums"
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div
                className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs"
                data-testid="inr-fee-breakdown"
              >
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Base Order Amount</span>
                  <span className="font-mono tabular-nums text-neutral-950">
                    {formatCurrency(inrFeeBreakdown.baseAmountInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Platform Fee</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-600">
                    ₹0.00 (0% Fee)
                  </span>
                </div>
                {inrFeeBreakdown.pointDiscountInr > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Point System Reward</span>
                    <span className="font-mono tabular-nums font-semibold">
                      -{formatCurrency(inrFeeBreakdown.pointDiscountInr)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Portfolio Allocation Mode</span>
                  <span className="font-mono tabular-nums font-semibold text-neutral-800">
                    Fixed-Term ROI Only
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-neutral-200 font-bold text-neutral-950">
                  <span>Total Allocation (INR Wallet)</span>
                  <span className="font-mono tabular-nums text-sm text-amber-700">
                    {formatCurrency(inrFeeBreakdown.baseAmountInr)}
                  </span>
                </div>
              </div>

              {projectedPlanOutcome && projectedPlanOutcome.totalValue > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                    <span className="text-xs text-neutral-700">
                      Est. Value in {activePlan.durationLabel}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold font-mono text-amber-700 tabular-nums">
                    {formatCompactCurrency(projectedPlanOutcome.totalValue)}
                  </span>
                </div>
              )}

              {investError && (
                <p className="text-xs text-red-600" role="alert">
                  {investError}
                </p>
              )}

              <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{activePlan.lockInLabel}</span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
              >
                Allocate {formatCurrency(inrFeeBreakdown.baseAmountInr)} to Plan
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
          pointDiscountEnabled={safeFeedConfig.pointDiscountEnabled}
          welcomeOfferExpiresAt={welcomeOfferExpiresAt}
          existingUtrs={existingUtrs}
          enabledUsdtNetworks={safeFeedConfig.usdtEnabledNetworks}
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
