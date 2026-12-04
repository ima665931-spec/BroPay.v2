import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  InrCoinIcon,
  UsdtCoinIcon,
} from '../components/BroPayStatusIcons';
import type { CaughtOrderCompletionPayload } from '../components/OrderBuyCheckoutModal';
import { OrderBuyCheckoutModal } from '../components/OrderBuyCheckoutModal';
import type { InvestmentPlan } from '../types/bropay';
import type { UserAccountStatus } from '../utils/admin';
import { formatCurrency } from '../utils/finance';
import {
  DEFAULT_ORDER_FEED_CONFIG,
  ORDER_WINDOW_SIZE,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_BOOST_EXTRA_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  applyPointSystemToOrder,
  calculateUsdtBuyQuote,
  calculateUsdtOrderCashBonus,
  createInitialLiveOrders,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  validateUsdtTransfer,
  type LiveOrder,
  type OrderFeedConfig,
  type UsdtNetwork,
} from '../utils/orders';
import {
  computeBoostedOrderCommission,
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';
import type { PoolUpiAccount } from '../utils/upiCheckout';

interface UsdtWalletScreenProps {
  walletBalance: number;
  usdtBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  plans: InvestmentPlan[];
  upiPool?: PoolUpiAccount[];
  orderFeedConfig?: OrderFeedConfig;
  welcomeOfferExpiresAt?: number;
  existingUtrs?: string[];
  accountStatus?: UserAccountStatus;
  walletFrozen?: boolean;
  onBack: () => void;
  onTransferUsdtToWallet: (input: {
    usdtQty: number;
    network: UsdtNetwork;
    toAddress: string;
  }) => Promise<void>;
  onCompleteCaughtOrder: (payload: CaughtOrderCompletionPayload) => void;
}

export const UsdtWalletScreen: React.FC<UsdtWalletScreenProps> = ({
  walletBalance,
  usdtBalance,
  maskBalances,
  onToggleMask,
  plans,
  upiPool,
  orderFeedConfig,
  welcomeOfferExpiresAt,
  existingUtrs = [],
  accountStatus = 'active',
  walletFrozen = false,
  onBack,
  onTransferUsdtToWallet,
  onCompleteCaughtOrder,
}) => {
  const safeFeedConfig = useMemo(
    () => sanitizeOrderFeedConfig(orderFeedConfig ?? DEFAULT_ORDER_FEED_CONFIG),
    [orderFeedConfig]
  );
  const usdtMarketRate = safeFeedConfig.usdtMarketRateInr;
  const usdtBuyRate = safeFeedConfig.usdtBuyRateInr;
  const usdtSellRate = safeFeedConfig.usdtSellRateInr;
  const usdtOrdersEnabled = safeFeedConfig.usdtOrdersEnabled;
  const minUsdtOrderQty = safeFeedConfig.minUsdtOrderQty;
  const maxUsdtOrderQty = safeFeedConfig.maxUsdtOrderQty;
  const enabledNetworkOptions = useMemo(() => {
    const filtered = USDT_NETWORK_OPTIONS.filter((n) =>
      safeFeedConfig.usdtEnabledNetworks.includes(n.id)
    );
    return filtered.length > 0 ? filtered : USDT_NETWORK_OPTIONS;
  }, [safeFeedConfig.usdtEnabledNetworks]);
  const usdtDiscountPerCoin = Math.max(
    0,
    Math.round((usdtMarketRate - usdtBuyRate) * 100) / 100
  );

  const [mode, setMode] = useState<'buy' | 'transfer'>('buy');
  const [buyStep, setBuyStep] = useState<1 | 2 | 3>(1);
  const [buyQtyStr, setBuyQtyStr] = useState(() => {
    const def = Math.min(maxUsdtOrderQty, Math.max(minUsdtOrderQty, 50));
    return String(def);
  });
  const [selectedNetwork, setSelectedNetwork] = useState<UsdtNetwork>(
    () => enabledNetworkOptions[0].id
  );
  const [transferNetwork, setTransferNetwork] = useState<UsdtNetwork>(
    () => enabledNetworkOptions[0].id
  );
  const [transferAddress, setTransferAddress] = useState('');
  const [transferQtyStr, setTransferQtyStr] = useState(() =>
    usdtBalance > 0 ? String(Math.round(usdtBalance * 100) / 100) : '10'
  );
  const [buyError, setBuyError] = useState('');
  const [transferError, setTransferError] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [caughtOrder, setCaughtOrder] = useState<LiveOrder | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [usdtOrders, setUsdtOrders] = useState<LiveOrder[]>(() =>
    createInitialLiveOrders(
      plans,
      Math.max(5, Math.min(safeFeedConfig.visibleOrderCount || ORDER_WINDOW_SIZE, 10)),
      safeFeedConfig,
      'USDT'
    )
  );

  useEffect(() => {
    if (!enabledNetworkOptions.some((n) => n.id === selectedNetwork)) {
      setSelectedNetwork(enabledNetworkOptions[0].id);
    }
    if (!enabledNetworkOptions.some((n) => n.id === transferNetwork)) {
      setTransferNetwork(enabledNetworkOptions[0].id);
    }
  }, [enabledNetworkOptions, selectedNetwork, transferNetwork]);

  useEffect(() => {
    setUsdtOrders(
      createInitialLiveOrders(
        plans,
        Math.max(5, Math.min(safeFeedConfig.visibleOrderCount || ORDER_WINDOW_SIZE, 10)),
        safeFeedConfig,
        'USDT'
      )
    );
  }, [plans, safeFeedConfig]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!usdtOrdersEnabled) return;
    let seq = 200;
    const timer = window.setInterval(() => {
      if (caughtOrder) return;
      setUsdtOrders((prev) => {
        const next = tickLiveOrderFeed({
          currentOrders: prev,
          plans,
          nextSeq: seq,
          targetCount: Math.max(5, Math.min(safeFeedConfig.visibleOrderCount || ORDER_WINDOW_SIZE, 10)),
          config: safeFeedConfig,
          forceOrderType: 'USDT',
        });
        seq = next.nextSeq;
        return next.orders;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [plans, safeFeedConfig, caughtOrder, usdtOrdersEnabled]);

  const welcomeOffer = useMemo(
    () => getWelcomeOfferRemaining(welcomeOfferExpiresAt, nowMs),
    [welcomeOfferExpiresAt, nowMs]
  );

  const buyQuote = useMemo(
    () =>
      calculateUsdtBuyQuote({
        usdtQty: Number(buyQtyStr) || 0,
        marketRateInr: usdtMarketRate,
        buyRateInr: usdtBuyRate,
        pointDiscountEnabled: safeFeedConfig.pointDiscountEnabled,
        seedKey: `usdt-hub-${buyQtyStr}`,
      }),
    [buyQtyStr, safeFeedConfig.pointDiscountEnabled, usdtMarketRate, usdtBuyRate]
  );

  const buyCommission = useMemo(
    () =>
      computeBoostedOrderCommission({
        amountInr: buyQuote.subtotalInr,
        welcomeOfferExpiresAt,
        nowMs,
        orderType: 'USDT',
      }),
    [buyQuote.subtotalInr, welcomeOfferExpiresAt, nowMs]
  );

  const inrEquivalent = Math.round(usdtBalance * usdtSellRate * 100) / 100;
  const isRestricted = accountStatus !== 'active' || walletFrozen;

  const validateBuyQuantity = (rawQty: string): number | null => {
    const numericQty = Number(rawQty);
    if (!Number.isFinite(numericQty) || numericQty < minUsdtOrderQty) {
      setBuyError(`Minimum USDT order is ${minUsdtOrderQty} USDT.`);
      return null;
    }
    if (numericQty > maxUsdtOrderQty) {
      setBuyError(`Maximum USDT order is ${maxUsdtOrderQty} USDT.`);
      return null;
    }
    return numericQty;
  };

  const handleBuyViaQr = () => {
    if (!usdtOrdersEnabled) {
      setBuyError('USDT OTC buy orders are currently paused by Admin.');
      return;
    }
    if (isRestricted) {
      setBuyError('Order checkout is paused while wallet restrictions are active.');
      return;
    }
    if (validateBuyQuantity(buyQtyStr) === null) return;
    setBuyError('');
    setCaughtOrder({
      id: `usdt-hub-${Date.now()}`,
      orderCode: `USDT-${Math.floor(1000 + Math.random() * 9000)}`,
      orderType: 'USDT',
      planId: 'plan-usdt-buy',
      planName: `${buyQuote.usdtQty} USDT (${selectedNetwork}) OTC Buy`,
      shortName: `${buyQuote.usdtQty} USDT`,
      category: 'USDT',
      side: 'BUY',
      amount: buyQuote.subtotalInr,
      platformFeeInr: 0,
      pointDiscountInr: buyQuote.pointDiscountInr,
      commissionPct: buyCommission.commissionPct,
      commissionInr: buyCommission.totalCommissionInr,
      cashBonusInr: buyCommission.cashBonusInr,
      totalPayableInr: buyQuote.totalPayableInr,
      usdtQty: buyQuote.usdtQty,
      usdtMarketRateInr: buyQuote.marketRateInr,
      usdtBuyRateInr: buyQuote.discountedBuyRateInr,
      network: selectedNetwork,
      roiPct: USDT_ORDER_COMMISSION_PCT,
      traderHandle: '@bropay.otc',
      ageSeconds: 0,
    });
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRestricted) {
      setTransferError('USDT transfers are paused while wallet restrictions are active.');
      return;
    }
    const validation = validateUsdtTransfer({
      usdtQty: Number(transferQtyStr),
      availableUsdtBalance: usdtBalance,
      network: transferNetwork,
      toAddress: transferAddress,
    });
    if (!validation.ok) {
      setTransferError(validation.error ?? 'Check transfer quantity and destination address.');
      return;
    }
    setTransferError('');
    setTransferring(true);
    try {
      await onTransferUsdtToWallet({
        usdtQty: validation.cleanQty,
        network: transferNetwork,
        toAddress: validation.cleanAddress,
      });
      setTransferAddress('');
    } finally {
      setTransferring(false);
    }
  };

  const quickQtyChoices = useMemo(() => {
    const presets = [10, 25, 50, 100, 250, 500].filter(
      (q) => q >= minUsdtOrderQty && q <= maxUsdtOrderQty
    );
    if (presets.length >= 2) return presets.slice(0, 4);
    const mid = Math.round(((minUsdtOrderQty + maxUsdtOrderQty) / 2) * 100) / 100;
    return Array.from(new Set([minUsdtOrderQty, mid, maxUsdtOrderQty])).slice(0, 4);
  }, [minUsdtOrderQty, maxUsdtOrderQty]);

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="usdt-wallet-screen">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from USDT Wallet"
            data-testid="usdt-wallet-back-btn"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-emerald-400 text-neutral-800 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              USDT Wallet &amp; OTC Desk
            </h1>
            <p className="text-xs text-neutral-500 truncate">
              OTC Buy @ ₹{usdtBuyRate.toFixed(2)}/USDT · Transfer via TRC20 / BEP20 / ERC20
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-700 shrink-0 whitespace-nowrap">
          <InrCoinIcon className="w-5 h-5 shrink-0" />
          <span className="font-bold tabular-nums">{formatCurrency(walletBalance, maskBalances)}</span>
        </div>
      </div>

      {/* Live Admin USDT Daily Pricing Strip */}
      <section
        aria-label="Today's Live USDT Desk Rates"
        data-testid="usdt-live-rates-strip"
        className="grid grid-cols-3 gap-2"
      >
        <div className="p-2.5 rounded-xl bg-white border border-neutral-200 shadow-xs">
          <p className="text-[11px] text-neutral-500 leading-tight">Market Rate</p>
          <p
            data-testid="usdt-market-rate-value"
            className="text-sm font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5"
          >
            ₹{usdtMarketRate.toFixed(2)}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-300 shadow-xs">
          <p className="text-[11px] text-emerald-800 font-semibold leading-tight">Today&apos;s Buy</p>
          <p
            data-testid="usdt-buy-rate-value"
            className="text-sm font-extrabold font-mono text-emerald-700 tabular-nums mt-0.5"
          >
            ₹{usdtBuyRate.toFixed(2)}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-300 shadow-xs">
          <p className="text-[11px] text-amber-800 font-semibold leading-tight">Today&apos;s Sell</p>
          <p
            data-testid="usdt-sell-rate-value"
            className="text-sm font-extrabold font-mono text-amber-700 tabular-nums mt-0.5"
          >
            ₹{usdtSellRate.toFixed(2)}
          </p>
        </div>
      </section>

      {/* Hero USDT Wallet Balance Card */}
      <section
        aria-label="USDT Balance Overview"
        className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0F2A24] via-[#0B1F1B] to-[#091513] text-white border border-emerald-500/35 shadow-xs space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UsdtCoinIcon className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-200/80">
                Available Tether ({selectedNetwork} · {enabledNetworkOptions.map((n) => n.label).join(' / ')})
              </p>
              <p
                data-testid="usdt-wallet-balance"
                className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight tabular-nums mt-0.5 truncate"
              >
                {maskBalances ? '••••• USDT' : `${usdtBalance.toFixed(2)} USDT`}
              </p>
              <p className="text-xs font-mono text-emerald-300 mt-1 tabular-nums">
                Market Value: {formatCurrency(inrEquivalent, maskBalances)} (@ ₹{usdtSellRate.toFixed(2)}/USDT)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMask}
            aria-label={maskBalances ? 'Show USDT balance' : 'Hide USDT balance'}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/10 border border-white/15 hover:border-emerald-400 flex items-center justify-center text-white shrink-0"
          >
            {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>

        {/* Reward Structure Callout */}
        <div className="p-3 rounded-xl bg-white/5 border border-emerald-400/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-emerald-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>
                {welcomeOffer.active
                  ? `${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% Boosted Commission (${USDT_ORDER_COMMISSION_PCT}% + ${USDT_BOOST_EXTRA_PCT}% Boost)`
                  : `${USDT_ORDER_COMMISSION_PCT.toFixed(1)}% Per-Order USDT Commission`}
              </span>
            </p>
            <p className="text-neutral-200">
              Plus +₹{USDT_CASH_BONUS_PER_STEP_INR} Cash Bonus per ₹{USDT_CASH_BONUS_STEP_INR} order (+₹10 on ₹1,000+)
            </p>
          </div>
          {welcomeOffer.active && (
            <span className="font-mono text-xs font-extrabold text-[#FFD600] tabular-nums inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              {formatCountdownHms(welcomeOffer.remainingMs)}
            </span>
          )}
        </div>

        {/* Buy / Transfer Segmented Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/35 border border-white/10">
          <button
            type="button"
            onClick={() => setMode('buy')}
            data-testid="usdt-hub-buy-tab"
            className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors tabular-nums ${
              mode === 'buy'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Buy USDT (₹{usdtBuyRate.toFixed(2)})
          </button>
          <button
            type="button"
            onClick={() => setMode('transfer')}
            data-testid="usdt-hub-transfer-tab"
            className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors tabular-nums ${
              mode === 'transfer'
                ? 'bg-emerald-500 text-[#0A0A0A]'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Transfer USDT
          </button>
        </div>
      </section>

      {/* Buy or Transfer Form Card */}
      {mode === 'buy' ? (
        <section
          aria-label="Buy USDT Calculator"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-4"
        >
          {!usdtOrdersEnabled && (
            <div
              role="status"
              data-testid="usdt-orders-paused-banner"
              className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900"
            >
              USDT OTC buy orders are currently paused by Admin. You can still transfer existing USDT to any external wallet anytime.
            </div>
          )}

          {/* Header & Live Rate */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <UsdtCoinIcon className="w-6 h-6 shrink-0" />
              <span className="text-sm font-extrabold text-neutral-950 truncate">
                1 USDT = ₹{buyQuote.discountedBuyRateInr.toFixed(2)}
              </span>
              <span className="text-xs font-mono text-neutral-400 line-through shrink-0">
                ₹{buyQuote.marketRateInr.toFixed(2)}
              </span>
            </div>
            <span className="text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0">
              Save ₹{usdtDiscountPerCoin.toFixed(2)}/USDT
            </span>
          </div>

          {/* Systematic 3-Step Indicator */}
          <div
            role="list"
            aria-label="USDT Buy Steps"
            className="grid grid-cols-3 gap-2 p-1.5 rounded-xl bg-neutral-100 border border-neutral-200"
          >
            {[
              { step: 1 as const, label: '1. Network' },
              { step: 2 as const, label: '2. Quantity' },
              { step: 3 as const, label: '3. UPI QR' },
            ].map((item) => {
              const active = buyStep === item.step;
              const completed = buyStep > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  role="listitem"
                  disabled={item.step > buyStep}
                  onClick={() => {
                    if (item.step < buyStep) {
                      setBuyError('');
                      setBuyStep(item.step);
                    }
                  }}
                  data-testid={`usdt-hub-step-tab-${item.step}`}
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

          {/* STEP 1: Settlement Network (Always credited to BroPay USDT Wallet) */}
          {buyStep === 1 && (
            <div className="space-y-3" data-testid="usdt-hub-step-1">
              <div className="space-y-2 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-neutral-900">Step 1 · Settlement Network</span>
                  <span className="font-semibold text-emerald-700">₹0 Gas Covered</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {enabledNetworkOptions.map((net) => {
                    const active = selectedNetwork === net.id;
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => setSelectedNetwork(net.id)}
                        data-testid={`usdt-hub-net-${net.id}`}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                            : 'bg-white border-neutral-200 text-neutral-800 hover:border-emerald-400'
                        }`}
                      >
                        <p className="text-xs font-extrabold">{net.label}</p>
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            active ? 'text-neutral-300' : 'text-neutral-500'
                          }`}
                        >
                          {net.etaLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                USDT settled strictly into your BroPay USDT Wallet (+{USDT_ORDER_COMMISSION_PCT.toFixed(1)}% reward to INR Wallet). Transfer to any external wallet anytime from Transfer USDT.
              </div>

              {buyError && (
                <p className="text-xs text-red-600 font-medium" role="alert">
                  {buyError}
                </p>
              )}

              <button
                type="button"
                disabled={!usdtOrdersEnabled}
                onClick={() => {
                  setBuyError('');
                  setBuyStep(2);
                }}
                data-testid="usdt-hub-step1-next-btn"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] text-xs font-extrabold transition-colors"
              >
                {usdtOrdersEnabled
                  ? `Continue with ${selectedNetwork} →`
                  : 'USDT OTC Orders Paused'}
              </button>
            </div>
          )}

          {/* STEP 2: Quantity & Live Rate Quote */}
          {buyStep === 2 && (
            <div className="space-y-3" data-testid="usdt-hub-step-2">
              <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-900 truncate">
                  {selectedNetwork} · BroPay USDT Wallet
                </span>
                <button
                  type="button"
                  onClick={() => setBuyStep(1)}
                  className="font-bold text-emerald-700 hover:underline shrink-0"
                >
                  Change
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="usdt-hub-buy-qty" className="font-bold text-neutral-800">
                    Step 2 · Enter Quantity (USDT)
                  </label>
                  <span
                    data-testid="usdt-hub-qty-limit"
                    className="font-mono text-[11px] font-semibold text-neutral-500 tabular-nums"
                  >
                    Limit: {minUsdtOrderQty}–{maxUsdtOrderQty} USDT
                  </span>
                </div>
                <input
                  id="usdt-hub-buy-qty"
                  type="number"
                  min={minUsdtOrderQty}
                  max={maxUsdtOrderQty}
                  step="any"
                  value={buyQtyStr}
                  onChange={(e) => {
                    setBuyQtyStr(e.target.value);
                    if (buyError) setBuyError('');
                  }}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-emerald-500 text-base font-extrabold font-mono text-neutral-950 tabular-nums outline-none"
                />
                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${quickQtyChoices.length}, minmax(0, 1fr))` }}
                >
                  {quickQtyChoices.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => {
                        setBuyQtyStr(String(qty));
                        if (buyError) setBuyError('');
                      }}
                      className="min-h-[34px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-emerald-500 text-xs font-mono font-bold text-neutral-800"
                    >
                      {qty} USDT
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">UPI QR OTC Payable (₹{usdtBuyRate.toFixed(2)}/USDT)</span>
                  <span className="font-mono font-extrabold text-neutral-950 tabular-nums">
                    {formatCurrency(buyQuote.totalPayableInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-emerald-700">
                  <span>INR Wallet Commission ({buyCommission.commissionPct.toFixed(1)}%)</span>
                  <span className="font-mono font-bold tabular-nums">
                    +{formatCurrency(buyCommission.totalCommissionInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-amber-700">
                  <span>Cash Bonus (₹{USDT_CASH_BONUS_PER_STEP_INR} / ₹{USDT_CASH_BONUS_STEP_INR})</span>
                  <span className="font-mono font-bold tabular-nums">
                    +{formatCurrency(buyCommission.cashBonusInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-neutral-200 font-extrabold text-emerald-700">
                  <span>Total INR Reward Credited</span>
                  <span className="font-mono tabular-nums">
                    +{formatCurrency(buyCommission.totalRewardWithBonusInr)}
                  </span>
                </div>
              </div>

              {buyError && (
                <p className="text-xs text-red-600 font-medium" role="alert">
                  {buyError}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setBuyError('');
                    setBuyStep(1);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (validateBuyQuantity(buyQtyStr) === null) return;
                    setBuyError('');
                    setBuyStep(3);
                  }}
                  data-testid="usdt-hub-step2-next-btn"
                  className="col-span-2 min-h-[44px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold transition-colors"
                >
                  Review UPI QR Checkout →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: UPI QR OTC Checkout (Strict BroPay USDT Wallet settlement) */}
          {buyStep === 3 && (
            <div className="space-y-3" data-testid="usdt-hub-step-3">
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between text-xs">
                <div>
                  <p className="font-extrabold text-neutral-950">
                    {buyQuote.usdtQty} USDT · {selectedNetwork}
                  </p>
                  <p className="text-neutral-500 mt-0.5">
                    Credited to BroPay USDT Wallet · Rewards to INR Wallet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBuyStep(2)}
                  className="font-bold text-amber-700 hover:underline shrink-0"
                >
                  Edit Qty
                </button>
              </div>

              <div className="p-3.5 rounded-xl border bg-amber-50/70 border-amber-400 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-neutral-950">
                    UPI QR OTC Checkout
                  </span>
                  <span className="text-xs font-mono font-extrabold text-amber-800 tabular-nums">
                    {formatCurrency(buyQuote.totalPayableInr)}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Credits {buyQuote.usdtQty} USDT + {formatCurrency(buyCommission.totalRewardWithBonusInr)} INR reward ({buyCommission.commissionPct.toFixed(1)}% + cash bonus)
                </p>
              </div>

              {buyError && (
                <p className="text-xs text-red-600 font-medium" role="alert">
                  {buyError}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setBuyError('');
                    setBuyStep(2);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleBuyViaQr}
                  disabled={!usdtOrdersEnabled}
                  data-testid="usdt-hub-buy-qr-btn"
                  className="col-span-2 min-h-[44px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] text-xs font-extrabold transition-colors"
                >
                  {usdtOrdersEnabled
                    ? `Proceed to UPI QR (${formatCurrency(buyQuote.totalPayableInr)})`
                    : 'USDT OTC Paused'}
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <form
          onSubmit={(e) => void handleTransferSubmit(e)}
          aria-label="Transfer USDT to External Wallet"
          data-testid="usdt-transfer-form"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-neutral-950">Transfer USDT to External Wallet</span>
            <span className="font-mono text-emerald-700 font-bold tabular-nums">
              Available: {usdtBalance.toFixed(2)} USDT
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
            BroPay USDT cannot be converted to INR. Transfer your USDT holdings directly to any external TRC20, BEP20, or ERC20 wallet.
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-neutral-700">1. Select Transfer Network</p>
            <div className="grid grid-cols-3 gap-2">
              {USDT_NETWORK_OPTIONS.map((net) => {
                const active = transferNetwork === net.id;
                return (
                  <button
                    key={net.id}
                    type="button"
                    onClick={() => {
                      setTransferNetwork(net.id);
                      if (transferError) setTransferError('');
                    }}
                    data-testid={`usdt-transfer-net-${net.id}`}
                    className={`p-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:border-emerald-400'
                    }`}
                  >
                    <p className="text-xs font-extrabold">{net.label}</p>
                    <p className={`text-[10px] truncate ${active ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {net.etaLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="usdt-hub-transfer-address" className="block text-xs font-semibold text-neutral-700">
              2. Recipient {transferNetwork} Wallet Address
            </label>
            <input
              id="usdt-hub-transfer-address"
              type="text"
              value={transferAddress}
              onChange={(e) => {
                setTransferAddress(e.target.value);
                if (transferError) setTransferError('');
              }}
              placeholder={
                transferNetwork === 'TRC20'
                  ? 'Enter TRON address (starts with T...)'
                  : 'Enter 0x BEP20 / ERC20 wallet address'
              }
              data-testid="usdt-hub-transfer-address"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-emerald-500 text-xs font-mono text-neutral-950 outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="usdt-hub-transfer-qty" className="block text-xs font-semibold text-neutral-700">
              3. Transfer Amount (USDT)
            </label>
            <input
              id="usdt-hub-transfer-qty"
              type="number"
              min={0.01}
              step="any"
              value={transferQtyStr}
              onChange={(e) => {
                setTransferQtyStr(e.target.value);
                if (transferError) setTransferError('');
              }}
              data-testid="usdt-hub-transfer-qty"
              className="w-full min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-emerald-500 text-base font-extrabold font-mono text-neutral-950 tabular-nums outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              {[0.25, 0.5, 1].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() =>
                    setTransferQtyStr(
                      String(Math.round(usdtBalance * pct * 100) / 100)
                    )
                  }
                  className="min-h-[34px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-emerald-500 text-xs font-bold text-neutral-800"
                >
                  {pct === 1 ? 'Max' : `${pct * 100}%`}
                </button>
              ))}
            </div>
          </div>

          {transferError && (
            <p className="text-xs text-red-600 font-medium" role="alert">
              {transferError}
            </p>
          )}

          <button
            type="submit"
            disabled={transferring || usdtBalance <= 0}
            data-testid="usdt-hub-transfer-submit-btn"
            className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-200 disabled:text-neutral-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>
              {transferring
                ? 'Broadcasting Transfer...'
                : `Transfer ${Math.max(0, Number(transferQtyStr) || 0).toFixed(2)} USDT (${transferNetwork})`}
            </span>
          </button>

          <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Zero platform gas fee · Verified address format required before broadcast.</span>
          </p>
        </form>
      )}

      {/* Live USDT Order Book Cards */}
      <section aria-label="Live USDT OTC Orders" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-950">Live USDT OTC Orders</h2>
          <span className="text-xs font-semibold text-emerald-700">
            {welcomeOffer.active
              ? `${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% Boost + ₹${USDT_CASH_BONUS_PER_STEP_INR}/₹${USDT_CASH_BONUS_STEP_INR}`
              : `${USDT_ORDER_COMMISSION_PCT}% + ₹${USDT_CASH_BONUS_PER_STEP_INR}/₹${USDT_CASH_BONUS_STEP_INR}`}
          </span>
        </div>

        <div className="space-y-2.5">
          {!usdtOrdersEnabled ? (
            <div className="p-5 rounded-2xl bg-white border border-neutral-200 text-center space-y-1">
              <p className="text-xs font-bold text-neutral-950">USDT OTC Feed Paused</p>
              <p className="text-xs text-neutral-500">
                New USDT order tickets are temporarily paused by Admin. Switch to Transfer USDT above to send existing holdings to any external wallet.
              </p>
            </div>
          ) : (
          usdtOrders.map((rawOrder) => {
            const order = applyPointSystemToOrder(
              rawOrder,
              safeFeedConfig.pointDiscountEnabled
            );
            const boost = computeBoostedOrderCommission({
              amountInr: order.amount,
              welcomeOfferExpiresAt,
              nowMs,
              orderType: 'USDT',
            });
            const cashBonus = calculateUsdtOrderCashBonus(order.amount);

            return (
              <article
                key={order.id}
                data-testid="usdt-hub-order-card"
                className="p-4 rounded-2xl bg-white border border-neutral-200 hover:border-emerald-400 shadow-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UsdtCoinIcon className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-base font-extrabold font-mono text-neutral-950 leading-none tabular-nums whitespace-nowrap">
                        {order.usdtQty ?? 0} USDT{' '}
                        <span className="text-[11px] font-bold text-emerald-700">
                          ({order.network ?? 'TRC20'})
                        </span>
                      </p>
                      <p className="text-xs text-neutral-500 mt-1 whitespace-nowrap">
                        ₹{(order.usdtBuyRateInr ?? usdtBuyRate).toFixed(2)}/USDT{' '}
                        <span className="line-through text-neutral-400">
                          ₹{(order.usdtMarketRateInr ?? usdtMarketRate).toFixed(0)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="text-emerald-700 font-semibold">
                          {boost.commissionPct.toFixed(1)}%
                          {boost.boostApplied ? ' Boost' : ''}
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-neutral-500 tabular-nums whitespace-nowrap shrink-0">
                    {order.orderCode} · {order.ageSeconds === 0 ? 'Live' : `${order.ageSeconds}s`}
                  </span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-3 pt-2.5 border-t border-neutral-100">
                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">Payable INR</p>
                    <p className="text-sm font-extrabold font-mono text-neutral-950 tabular-nums whitespace-nowrap mt-0.5">
                      {formatCurrency(order.totalPayableInr)}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">Commission + Bonus</p>
                    <p className="text-sm font-extrabold font-mono text-emerald-700 tabular-nums whitespace-nowrap mt-0.5">
                      +₹{(boost.totalCommissionInr + cashBonus).toFixed(2)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCaughtOrder(order)}
                    className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap shrink-0"
                  >
                    Buy Now
                  </button>
                </div>
              </article>
            );
          }))}
        </div>
      </section>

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
            onCompleteCaughtOrder(payload);
          }}
        />
      )}
    </div>
  );
};
