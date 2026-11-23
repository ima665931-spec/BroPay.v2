import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  Home,
  Lock,
  PieChart,
  Smartphone,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { BiometricLockGate } from './components/BiometricLockGate';
import { BroPayLogo } from './components/BroPayLogo';
import { ExpoBlueprintModal } from './components/ExpoBlueprintModal';
import { SplashAndOnboarding } from './components/SplashAndOnboarding';
import {
  WalletActionModal,
  type WalletActionKind,
} from './components/WalletModals';
import {
  DEFAULT_USER,
  INITIAL_ACTIVE_INVESTMENTS,
  INITIAL_INVESTMENT_PLANS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PRICE_ALERTS,
  INITIAL_TRANSACTIONS,
  PROMO_BANNERS,
} from './data/mockData';
import { HomeScreen } from './screens/HomeScreen';
import { OrderScreen } from './screens/OrderScreen';
import { PortfolioScreen } from './screens/PortfolioScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import {
  NotificationsDrawer,
  StatusResultModal,
  TransactionDetailModal,
} from './screens/SecondaryScreens';
import { WalletScreen } from './screens/WalletScreen';
import type {
  ActiveInvestment,
  AlertDirection,
  AlertMetric,
  AppSettings,
  AuthStage,
  InvestmentPlan,
  MainTab,
  NotificationItem,
  PaymentMethod,
  PriceAlert,
  StatusResult,
  Transaction,
  UserProfile,
} from './types/bropay';
import {
  applySimulatedMarketMove,
  evaluatePriceAlerts,
  formatAlertCondition,
} from './utils/alerts';
import {
  nextLockStateOnToggle,
  shouldEngageBiometricGate,
  type BiometricMethod,
} from './utils/biometric';
import {
  computePortfolioSummary,
  formatCurrency,
  generateTxnRef,
} from './utils/finance';

const TAB_ITEMS: {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'order', label: 'Order', icon: ArrowLeftRight },
  { id: 'portfolio', label: 'Portfolio', icon: PieChart },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const isAutostart = searchParams?.get('autostart') === '1';
  const forceLockParam = searchParams?.get('lock') === '1';

  const readStoredBiometricLock = (): boolean => {
    try {
      const saved = window.localStorage.getItem('bropay_biometric_lock');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  };

  const readStoredBiometricMethod = (): BiometricMethod => {
    try {
      const saved = window.localStorage.getItem('bropay_biometric_method');
      return saved === 'fingerprint' ? 'fingerprint' : 'face';
    } catch {
      return 'face';
    }
  };

  const readReturningSession = (): boolean => {
    try {
      return window.localStorage.getItem('bropay_has_session') === 'true';
    } catch {
      return false;
    }
  };

  const initialBiometricEnabled =
    typeof window !== 'undefined' ? readStoredBiometricLock() : true;

  const [authStage, setAuthStage] = useState<AuthStage>(
    isAutostart ? 'app' : 'splash'
  );
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [biometricMethod, setBiometricMethod] = useState<BiometricMethod>(() =>
    typeof window !== 'undefined' ? readStoredBiometricMethod() : 'face'
  );
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(
    () =>
      !shouldEngageBiometricGate({
        biometricEnabled: initialBiometricEnabled,
        isAutostart,
        forceLockParam,
        isReturningSession:
          typeof window !== 'undefined' ? readReturningSession() : false,
      })
  );

  const [walletBalance, setWalletBalance] = useState<number>(24850);
  const [maskBalances, setMaskBalances] = useState<boolean>(false);
  const [holdings, setHoldings] = useState<ActiveInvestment[]>(
    INITIAL_ACTIVE_INVESTMENTS
  );
  const [transactions, setTransactions] = useState<Transaction[]>(
    INITIAL_TRANSACTIONS
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(
    INITIAL_PAYMENT_METHODS
  );
  const [plans, setPlans] = useState<InvestmentPlan[]>(
    INITIAL_INVESTMENT_PLANS
  );
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(
    INITIAL_PRICE_ALERTS
  );
  const [activeAlertBanner, setActiveAlertBanner] = useState<{
    id: string;
    planName: string;
    detail: string;
  } | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [settings, setSettings] = useState<AppSettings>({
    biometricLock: initialBiometricEnabled,
    pushAlerts: true,
    twoFactorEnabled: true,
    autoReinvestDividends: false,
  });

  // Modals & secondary screens
  const [walletModalKind, setWalletModalKind] =
    useState<WalletActionKind | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [expoGuideOpen, setExpoGuideOpen] = useState(false);
  const [statusResult, setStatusResult] = useState<StatusResult | null>(null);
  const [lastRetryAction, setLastRetryAction] = useState<(() => void) | null>(
    null
  );

  const portfolioSummary = useMemo(
    () => computePortfolioSummary(holdings),
    [holdings]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleGoogleLogin = (customProfile?: Partial<UserProfile>) => {
    if (customProfile) {
      setUser((prev) => ({ ...prev, ...customProfile }));
    }
    try {
      window.localStorage.setItem('bropay_has_session', 'true');
    } catch {
      // ignore storage errors
    }
    setAuthStage('app');
    setActiveTab('home');
    setIsVaultUnlocked(true);
  };

  const handleLockVaultNow = () => {
    if (!settings.biometricLock) return;
    setActiveTab('home');
    setIsVaultUnlocked(false);
  };

  const handleChangeBiometricMethod = (method: BiometricMethod) => {
    setBiometricMethod(method);
    try {
      window.localStorage.setItem('bropay_biometric_method', method);
    } catch {
      // ignore
    }
  };

  const handleToggleSetting = (key: keyof AppSettings) => {
    if (key === 'biometricLock') {
      const next = nextLockStateOnToggle(
        settings.biometricLock,
        isVaultUnlocked
      );
      setSettings((prev) => ({ ...prev, biometricLock: next.biometricLock }));
      setIsVaultUnlocked(next.isVaultUnlocked);
      try {
        window.localStorage.setItem(
          'bropay_biometric_lock',
          String(next.biometricLock)
        );
      } catch {
        // ignore
      }
      return;
    }
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNavigateTab = (tab: MainTab, planId?: string) => {
    setActiveTab(tab);
    if (planId) {
      setSelectedPlanId(planId);
    }
  };

  const addNotification = useCallback(
    (
      title: string,
      message: string,
      category: NotificationItem['category']
    ) => {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          message,
          timeAgo: 'Just now',
          category,
          read: false,
        },
        ...prev,
      ]);
    },
    []
  );

  const runAlertEvaluation = useCallback(
    (candidateAlerts: PriceAlert[], candidatePlans: InvestmentPlan[]) => {
      const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
        candidateAlerts,
        candidatePlans,
        'Just now'
      );

      if (newlyTriggered.length > 0) {
        newlyTriggered.forEach((triggered) => {
          const formattedVal =
            triggered.metric === 'roi'
              ? `${(triggered.triggeredValue ?? 0).toFixed(1)}%`
              : formatCurrency(triggered.triggeredValue ?? 0);
          const conditionText = formatAlertCondition(
            triggered.metric,
            triggered.direction,
            triggered.threshold
          );

          addNotification(
            `Alert Triggered: ${triggered.planName}`,
            `${conditionText} reached (Live: ${formattedVal}).`,
            'investment'
          );

          setActiveAlertBanner({
            id: triggered.id,
            planName: triggered.planName,
            detail: `${conditionText} reached (Live: ${formattedVal})`,
          });
        });
      }

      return updatedAlerts;
    },
    [addNotification]
  );

  const handleSimulateMarketMove = useCallback(
    (bias: 'up' | 'down' | 'mixed') => {
      setPlans((prevPlans) => {
        const nextPlans = applySimulatedMarketMove(prevPlans, bias);
        setPriceAlerts((prevAlerts) => runAlertEvaluation(prevAlerts, nextPlans));
        return nextPlans;
      });
    },
    [runAlertEvaluation]
  );

  useEffect(() => {
    if (authStage !== 'app') return;
    const interval = window.setInterval(() => {
      handleSimulateMarketMove('mixed');
    }, 18000);
    return () => window.clearInterval(interval);
  }, [authStage, handleSimulateMarketMove]);

  const handleCreateAlert = (input: {
    plan: InvestmentPlan;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
  }) => {
    const newAlert: PriceAlert = {
      id: `alert-${Date.now()}`,
      planId: input.plan.id,
      planName: input.plan.name,
      metric: input.metric,
      direction: input.direction,
      threshold: input.threshold,
      status: 'active',
      createdAt: 'Just now',
    };

    setPriceAlerts((prev) => runAlertEvaluation([newAlert, ...prev], plans));
  };

  const handleToggleAlertStatus = (alertId: string) => {
    setPriceAlerts((prev) => {
      const updated = prev.map((a) => {
        if (a.id !== alertId) return a;
        if (a.status === 'triggered' || a.status === 'paused') {
          return {
            ...a,
            status: 'active' as const,
            triggeredAt: undefined,
            triggeredValue: undefined,
          };
        }
        return { ...a, status: 'paused' as const };
      });
      return runAlertEvaluation(updated, plans);
    });
  };

  const handleDeleteAlert = (alertId: string) => {
    setPriceAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleDeposit = (
    amount: number,
    methodLabel: string,
    simulateFailure: boolean
  ) => {
    setWalletModalKind(null);
    const ref = generateTxnRef();
    const timestamp = 'Just now';

    if (simulateFailure) {
      setLastRetryAction(() => () => setWalletModalKind('deposit'));
      setStatusResult({
        success: false,
        actionType: 'deposit',
        title: 'Deposit Failed',
        subtitle: 'UPI Gateway Timeout',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: methodLabel,
        errorReason:
          'Your bank UPI server did not respond in time. No money was deducted.',
      });
      return;
    }

    setWalletBalance((b) => Math.round((b + amount) * 100) / 100);
    setTransactions((prev) => [
      {
        id: `txn-${Date.now()}`,
        referenceId: ref,
        title: 'Added to BroPay Wallet',
        subtitle: 'Wallet Top-up',
        type: 'deposit',
        amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: methodLabel,
      },
      ...prev,
    ]);
    addNotification(
      `₹${amount.toLocaleString('en-IN')} added`,
      `Your wallet top-up (${ref}) via ${methodLabel} succeeded.`,
      'wallet'
    );
    setStatusResult({
      success: true,
      actionType: 'deposit',
      title: 'Money Added Successfully',
      subtitle: 'Credited to your BroPay Wallet',
      amount,
      referenceId: ref,
      timestamp,
      paymentMethod: methodLabel,
    });
  };

  const handleWithdraw = (
    amount: number,
    methodLabel: string,
    simulateFailure: boolean
  ) => {
    setWalletModalKind(null);
    const ref = generateTxnRef();
    const timestamp = 'Just now';

    if (simulateFailure) {
      setLastRetryAction(() => () => setWalletModalKind('withdraw'));
      setStatusResult({
        success: false,
        actionType: 'withdraw',
        title: 'Withdrawal Declined',
        subtitle: 'Beneficiary Bank Maintenance',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: methodLabel,
        errorReason:
          'IMPS rail temporarily unavailable at beneficiary bank. Wallet balance unchanged.',
      });
      return;
    }

    setWalletBalance((b) => Math.round((b - amount) * 100) / 100);
    setTransactions((prev) => [
      {
        id: `txn-${Date.now()}`,
        referenceId: ref,
        title: 'Bank Withdrawal',
        subtitle: 'IMPS Instant Transfer',
        type: 'withdraw',
        amount: -amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: methodLabel,
      },
      ...prev,
    ]);
    addNotification(
      `Withdrawal of ₹${amount.toLocaleString('en-IN')}`,
      `Sent via IMPS (${ref}) to ${methodLabel}.`,
      'wallet'
    );
    setStatusResult({
      success: true,
      actionType: 'withdraw',
      title: 'Withdrawal Initiated',
      subtitle: 'Settling to your linked bank account',
      amount,
      referenceId: ref,
      timestamp,
      paymentMethod: methodLabel,
    });
  };

  const handleTransfer = (
    amount: number,
    recipient: string,
    note: string,
    simulateFailure: boolean
  ) => {
    setWalletModalKind(null);
    const ref = generateTxnRef();
    const timestamp = 'Just now';

    if (simulateFailure) {
      setLastRetryAction(() => () => setWalletModalKind('transfer'));
      setStatusResult({
        success: false,
        actionType: 'transfer',
        title: 'Transfer Failed',
        subtitle: 'Recipient Handle Unreachable',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
        errorReason:
          'Could not verify recipient UPI handle. Please re-check and retry.',
      });
      return;
    }

    setWalletBalance((b) => Math.round((b - amount) * 100) / 100);
    setTransactions((prev) => [
      {
        id: `txn-${Date.now()}`,
        referenceId: ref,
        title: `Transfer to ${recipient}`,
        subtitle: 'Instant P2P Transfer',
        type: 'transfer',
        amount: -amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet',
        counterparty: recipient,
        note: note || undefined,
      },
      ...prev,
    ]);
    setStatusResult({
      success: true,
      actionType: 'transfer',
      title: 'Transfer Complete',
      subtitle: `Sent to ${recipient}`,
      amount,
      referenceId: ref,
      timestamp,
      paymentMethod: 'BroPay Wallet',
    });
  };

  const handleConfirmInvestment = (
    plan: InvestmentPlan,
    amount: number,
    simulateFailure: boolean
  ) => {
    const ref = generateTxnRef();
    const timestamp = 'Just now';

    if (simulateFailure) {
      setLastRetryAction(() => () => {
        setActiveTab('order');
        setSelectedPlanId(plan.id);
      });
      setStatusResult({
        success: false,
        actionType: 'invest',
        title: 'Order Not Executed',
        subtitle: plan.name,
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
        errorReason:
          'Exchange order window closed momentarily. Your wallet balance was not debited.',
      });
      return;
    }

    setWalletBalance((b) => Math.round((b - amount) * 100) / 100);

    setHoldings((prev) => {
      const existing = prev.find((h) => h.planId === plan.id);
      if (existing) {
        return prev.map((h) =>
          h.planId === plan.id
            ? {
                ...h,
                investedAmount: h.investedAmount + amount,
                currentValue: h.currentValue + amount,
              }
            : h
        );
      }
      return [
        {
          id: `hold-${Date.now()}`,
          planId: plan.id,
          planName: plan.name,
          category: plan.category,
          investedAmount: amount,
          currentValue: amount,
          roiPct: plan.roiPct,
          startDate: '23 Nov 2026',
          maturityDate: `${plan.durationMonths}M Term`,
          dayChangeAmount: 0,
          risk: plan.risk,
        },
        ...prev,
      ];
    });

    setTransactions((prev) => [
      {
        id: `txn-${Date.now()}`,
        referenceId: ref,
        title: plan.name,
        subtitle: 'Investment Purchase',
        type: 'invest',
        amount: -amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet',
        note: `${plan.roiPct.toFixed(1)}% Target ROI · ${plan.durationLabel}`,
      },
      ...prev,
    ]);

    addNotification(
      `Invested in ${plan.shortName}`,
      `₹${amount.toLocaleString('en-IN')} allocated at ${plan.roiPct}% target ROI.`,
      'investment'
    );

    setStatusResult({
      success: true,
      actionType: 'invest',
      title: 'Investment Confirmed',
      subtitle: plan.name,
      amount,
      referenceId: ref,
      timestamp,
      paymentMethod: 'BroPay Wallet',
    });
  };

  const handleRedeemHolding = (holding: ActiveInvestment) => {
    const ref = generateTxnRef();
    const redeemValue = holding.currentValue;
    setHoldings((prev) => prev.filter((h) => h.id !== holding.id));
    setWalletBalance((b) => Math.round((b + redeemValue) * 100) / 100);
    setTransactions((prev) => [
      {
        id: `txn-${Date.now()}`,
        referenceId: ref,
        title: `Redeemed ${holding.planName}`,
        subtitle: 'Portfolio Redemption',
        type: 'returns',
        amount: redeemValue,
        status: 'completed',
        timestamp: 'Just now',
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet',
      },
      ...prev,
    ]);
    setStatusResult({
      success: true,
      actionType: 'redeem',
      title: 'Holding Redeemed',
      subtitle: `${holding.planName} credited to wallet`,
      amount: redeemValue,
      referenceId: ref,
      timestamp: 'Just now',
      paymentMethod: 'BroPay Wallet',
    });
  };

  const handleAddPaymentMethod = (method: Omit<PaymentMethod, 'id'>) => {
    setPaymentMethods((prev) => [
      ...prev,
      { ...method, id: `pm-${Date.now()}` },
    ]);
  };

  const handleSetPrimaryMethod = (id: string) => {
    setPaymentMethods((prev) =>
      prev.map((pm) => ({ ...pm, isPrimary: pm.id === id }))
    );
  };

  if (authStage !== 'app') {
    return (
      <SplashAndOnboarding
        stage={authStage}
        onStageChange={setAuthStage}
        onGoogleLogin={handleGoogleLogin}
      />
    );
  }

  if (settings.biometricLock && !isVaultUnlocked) {
    return (
      <BiometricLockGate
        user={user}
        method={biometricMethod}
        onChangeMethod={handleChangeBiometricMethod}
        onUnlock={() => setIsVaultUnlocked(true)}
        onLogout={() => {
          setAuthStage('auth');
          setActiveTab('home');
          setIsVaultUnlocked(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0A0A0A] border-r border-neutral-800/90 p-5 justify-between">
        <div className="space-y-8">
          <BroPayLogo size="md" />

          <nav aria-label="Main navigation" className="space-y-1.5">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'text-neutral-400 hover:text-white hover:bg-[#141414]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setExpoGuideOpen(true)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/40 text-xs font-semibold text-neutral-300 hover:text-[#FFD600] flex items-center gap-2.5 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#FFD600]" />
            <span>Expo Source &amp; APK</span>
          </button>

          <div className="p-3.5 rounded-xl bg-[#141414] border border-neutral-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FFD600] text-[#0A0A0A] font-bold text-xs flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-neutral-400 truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Compact Top Bar (<= 52px on mobile to keep sticky chrome < 15%) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-[#0A0A0A]/90 backdrop-blur-md border-b border-neutral-800/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <BroPayLogo size="sm" />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs text-neutral-400">
              BroPay Command Center · All prices &amp; payouts in INR
            </p>
          </div>

          <div className="flex items-center gap-2">
            {settings.biometricLock && (
              <button
                type="button"
                onClick={handleLockVaultNow}
                aria-label="Lock wallet vault"
                title="Lock wallet vault"
                className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/40 flex items-center justify-center gap-1.5 text-neutral-300 hover:text-[#FFD600] transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-semibold">Lock</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setExpoGuideOpen(true)}
              aria-label="Open Expo source and APK build guide"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl bg-[#141414] border border-neutral-800 flex items-center justify-center text-[#FFD600]"
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Open notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#141414] border border-neutral-800 hover:border-[#FFD600]/40 flex items-center justify-center gap-1.5 text-neutral-200 hover:text-[#FFD600] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="text-[11px] font-mono font-bold text-[#FFD600] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {activeAlertBanner && (
            <div
              role="status"
              data-testid="triggered-alert-banner"
              className="mb-5 p-4 rounded-2xl bg-[#141414] border border-[#FFD600] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#FFD600]">
                    Price Alert Triggered · {activeAlertBanner.planName}
                  </p>
                  <p className="text-xs text-neutral-200 truncate mt-0.5">
                    {activeAlertBanner.detail}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(true);
                    setActiveAlertBanner(null);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
                >
                  View Notification
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAlertBanner(null)}
                  aria-label="Dismiss price alert banner"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-[#0A0A0A] border border-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'home' && (
            <HomeScreen
              user={user}
              walletBalance={walletBalance}
              maskBalances={maskBalances}
              onToggleMask={() => setMaskBalances((m) => !m)}
              portfolioSummary={portfolioSummary}
              banners={PROMO_BANNERS}
              recentTransactions={transactions}
              onNavigateTab={handleNavigateTab}
              onOpenWalletAction={(kind) => setWalletModalKind(kind)}
              onSelectTransaction={(txn) => setSelectedTransaction(txn)}
            />
          )}

          {activeTab === 'order' && (
            <OrderScreen
              plans={plans}
              activeInvestments={holdings}
              priceAlerts={priceAlerts}
              walletBalance={walletBalance}
              initialPlanId={selectedPlanId}
              onClearInitialPlan={() => setSelectedPlanId(null)}
              onConfirmInvestment={handleConfirmInvestment}
              onCreateAlert={handleCreateAlert}
              onToggleAlertStatus={handleToggleAlertStatus}
              onDeleteAlert={handleDeleteAlert}
              onSimulateMarketMove={(bias) => handleSimulateMarketMove(bias)}
              onNavigatePortfolio={() => setActiveTab('portfolio')}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioScreen
              holdings={holdings}
              summary={portfolioSummary}
              maskBalances={maskBalances}
              onExplorePlans={() => setActiveTab('order')}
              onRedeemHolding={handleRedeemHolding}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletScreen
              walletBalance={walletBalance}
              maskBalances={maskBalances}
              transactions={transactions}
              paymentMethods={paymentMethods}
              onOpenWalletAction={(kind) => setWalletModalKind(kind)}
              onSelectTransaction={(txn) => setSelectedTransaction(txn)}
              onSetPrimaryMethod={handleSetPrimaryMethod}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileScreen
              user={user}
              settings={settings}
              biometricMethod={biometricMethod}
              onChangeBiometricMethod={handleChangeBiometricMethod}
              onLockVaultNow={handleLockVaultNow}
              onUpdateSetting={handleToggleSetting}
              onCompleteKyc={() =>
                setUser((prev) => ({ ...prev, kycStatus: 'Verified' }))
              }
              onOpenExpoGuide={() => setExpoGuideOpen(true)}
              onLogout={() => {
                setAuthStage('auth');
                setActiveTab('home');
                setIsVaultUnlocked(true);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (64px height, total sticky <= 116px < 15% of 844px) */}
      <nav
        aria-label="Bottom tab navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0A0A0A]/95 backdrop-blur-md border-t border-neutral-800 grid grid-cols-5 items-center"
      >
        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="h-full flex flex-col items-center justify-center gap-1 transition-colors"
            >
              <Icon
                className={`w-5 h-5 ${
                  isActive ? 'text-[#FFD600]' : 'text-neutral-400'
                }`}
              />
              <span
                className={`text-[10px] font-semibold tracking-tight ${
                  isActive ? 'text-[#FFD600]' : 'text-neutral-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Overlays */}
      {walletModalKind && (
        <WalletActionModal
          kind={walletModalKind}
          walletBalance={walletBalance}
          paymentMethods={paymentMethods}
          onClose={() => setWalletModalKind(null)}
          onSubmitDeposit={handleDeposit}
          onSubmitWithdraw={handleWithdraw}
          onSubmitTransfer={handleTransfer}
          onAddPaymentMethod={handleAddPaymentMethod}
        />
      )}

      {notificationsOpen && (
        <NotificationsDrawer
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClose={() => setNotificationsOpen(false)}
        />
      )}

      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}

      {statusResult && (
        <StatusResultModal
          result={statusResult}
          onDone={() => {
            setStatusResult(null);
            setLastRetryAction(null);
          }}
          onRetry={
            lastRetryAction
              ? () => {
                  const fn = lastRetryAction;
                  setStatusResult(null);
                  setLastRetryAction(null);
                  fn();
                }
              : undefined
          }
        />
      )}

      {expoGuideOpen && (
        <ExpoBlueprintModal onClose={() => setExpoGuideOpen(false)} />
      )}
    </div>
  );
}
