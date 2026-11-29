import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_HOLDINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRICE_ALERTS,
  INITIAL_REFERRALS,
  INITIAL_TRANSACTIONS,
  INVESTMENT_PLANS,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  type ActiveInvestment,
  type InvestmentPlan,
  type NotificationItem,
  type PriceAlert,
  type ReferralInvite,
  type TransactionItem,
} from '../constants/mockData';
import {
  getBiometricCapabilities,
  promptBiometricUnlock,
} from './biometricAuth';

export interface BroPayUser {
  name: string;
  email: string;
  initials: string;
  upiId: string;
  kycStatus: 'Verified' | 'Pending';
}

interface WalletContextValue {
  user: BroPayUser | null;
  walletBalance: number;
  usdtBalance: number;
  holdings: ActiveInvestment[];
  transactions: TransactionItem[];
  notifications: NotificationItem[];
  plans: InvestmentPlan[];
  priceAlerts: PriceAlert[];
  biometricEnabled: boolean;
  isVaultUnlocked: boolean;
  biometricLabel: string;
  biometricMethodKind: 'face' | 'fingerprint' | 'biometrics';
  biometricAvailable: boolean;
  loginWithGoogleMock: (name?: string, email?: string) => void;
  logout: () => void;
  toggleBiometricLock: (next: boolean) => Promise<{ ok: boolean; error?: string }>;
  lockVault: () => void;
  unlockVaultWithBiometrics: () => Promise<{ success: boolean; error?: string }>;
  addMoney: (amount: number, method: string) => TransactionItem;
  withdrawMoney: (amount: number, method: string) => TransactionItem | null;
  transferMoney: (amount: number, recipient: string) => TransactionItem | null;
  investInPlan: (plan: InvestmentPlan, amount: number) => TransactionItem | null;
  buyUsdtWithInr: (usdtQty: number) => {
    txn: TransactionItem | null;
    totalPayableInr: number;
    buyRateInr: number;
  };
  completeCaughtUpiOrder: (input: {
    orderCode: string;
    orderType: 'INR' | 'USDT';
    planId: string;
    planName: string;
    baseAmountInr: number;
    totalPayableInr: number;
    usdtQty?: number;
    upiAppName: string;
    poolUpiVpa: string;
    utr: string;
    receiptName: string;
  }) => TransactionItem;
  createPriceAlert: (input: {
    plan: InvestmentPlan;
    metric: 'roi' | 'price';
    direction: 'above' | 'below';
    threshold: number;
  }) => void;
  deletePriceAlert: (id: string) => void;
  simulateMarketTick: (direction: 'up' | 'down') => void;
  markNotificationsRead: () => void;
  referralCode: string;
  referrals: ReferralInvite[];
  redeemedPoints: number;
  availableBonusPoints: number;
  totalEarnedPoints: number;
  sendReferralInvite: (
    friendName: string,
    friendEmail: string
  ) => { ok: boolean; error?: string };
  completeReferralJoin: (referralId: string) => void;
  redeemBonusPoints: () => { ok: boolean; cashCredited: number; pointsRedeemed: number };
  portfolioTotals: {
    invested: number;
    current: number;
    pnl: number;
    returnPct: number;
  };
}

const WalletContext = createContext<WalletContextValue | null>(null);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<BroPayUser | null>(null);
  const [walletBalance, setWalletBalance] = useState(24850);
  const [usdtBalance, setUsdtBalance] = useState(0);
  const [holdings, setHoldings] = useState<ActiveInvestment[]>(INITIAL_HOLDINGS);
  const [transactions, setTransactions] = useState<TransactionItem[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [plans, setPlans] = useState<InvestmentPlan[]>(INVESTMENT_PLANS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(INITIAL_PRICE_ALERTS);
  const [referrals, setReferrals] = useState<ReferralInvite[]>(INITIAL_REFERRALS);
  const [redeemedPoints, setRedeemedPoints] = useState(50);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Face ID / Fingerprint');
  const [biometricMethodKind, setBiometricMethodKind] = useState<
    'face' | 'fingerprint' | 'biometrics'
  >('biometrics');
  const [biometricAvailable, setBiometricAvailable] = useState(true);

  useEffect(() => {
    void getBiometricCapabilities().then((cap) => {
      setBiometricLabel(cap.label);
      setBiometricMethodKind(cap.methodKind);
      setBiometricAvailable(cap.hasHardware && cap.isEnrolled);
    });
  }, []);

  const loginWithGoogleMock = (name = 'Aarav Mehta', email = 'aarav.mehta@gmail.com') => {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('');
    setUser({
      name,
      email,
      initials: initials || 'BP',
      upiId: `${email.split('@')[0]}@bropay`,
      kycStatus: 'Verified',
    });
    setIsVaultUnlocked(!biometricEnabled);
  };

  const logout = () => {
    setUser(null);
    setIsVaultUnlocked(false);
  };

  const unlockVaultWithBiometrics = async () => {
    const res = await promptBiometricUnlock('Unlock your BroPay Wallet Home');
    if (res.success) {
      setIsVaultUnlocked(true);
    }
    return res;
  };

  const lockVault = () => {
    if (biometricEnabled) {
      setIsVaultUnlocked(false);
    }
  };

  const toggleBiometricLock = async (next: boolean) => {
    const cap = await getBiometricCapabilities();
    setBiometricLabel(cap.label);
    setBiometricMethodKind(cap.methodKind);
    setBiometricAvailable(cap.hasHardware && cap.isEnrolled);

    if (next && (!cap.hasHardware || !cap.isEnrolled)) {
      return {
        ok: false,
        error: 'Set up Face ID or Fingerprint in your device settings first.',
      };
    }

    const auth = await promptBiometricUnlock(
      next ? 'Enable Biometric Lock for BroPay' : 'Disable Biometric Lock for BroPay'
    );
    if (!auth.success) {
      return { ok: false, error: auth.error };
    }

    setBiometricEnabled(next);
    setIsVaultUnlocked(true);
    return { ok: true };
  };

  const makeRef = () => `BP${Math.floor(10000000 + Math.random() * 90000000)}`;

  const addMoney = (amount: number, method: string): TransactionItem => {
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: 'Added to BroPay Wallet',
      subtitle: 'Wallet Top-up',
      type: 'deposit',
      amount,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: method,
    };
    setWalletBalance((b) => b + amount);
    setTransactions((prev) => [txn, ...prev]);
    return txn;
  };

  const withdrawMoney = (amount: number, method: string): TransactionItem | null => {
    if (amount > walletBalance) return null;
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: 'Bank Withdrawal',
      subtitle: 'IMPS Instant Transfer',
      type: 'withdraw',
      amount: -amount,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: method,
    };
    setWalletBalance((b) => b - amount);
    setTransactions((prev) => [txn, ...prev]);
    return txn;
  };

  const transferMoney = (amount: number, recipient: string): TransactionItem | null => {
    if (amount > walletBalance) return null;
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: `Transfer to ${recipient}`,
      subtitle: 'Instant P2P Transfer',
      type: 'transfer',
      amount: -amount,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: 'BroPay Wallet',
    };
    setWalletBalance((b) => b - amount);
    setTransactions((prev) => [txn, ...prev]);
    return txn;
  };

  const investInPlan = (plan: InvestmentPlan, amount: number): TransactionItem | null => {
    if (!Number.isFinite(amount) || amount < plan.minAmount) return null;
    const feeInr = Math.round(amount * (PLATFORM_FEE_PCT / 100) * 100) / 100;
    const totalPayableInr = Math.round((amount + feeInr) * 100) / 100;
    if (totalPayableInr > walletBalance) return null;

    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: plan.name,
      subtitle: `INR Order (incl. ${PLATFORM_FEE_PCT}% fee)`,
      type: 'invest',
      amount: -totalPayableInr,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: 'BroPay Wallet (INR)',
    };
    setWalletBalance((b) => Math.round((b - totalPayableInr) * 100) / 100);
    setHoldings((prev) => [
      {
        id: `h-${Date.now()}`,
        planId: plan.id,
        planName: plan.name,
        category: plan.category,
        investedAmount: amount,
        currentValue: amount,
        roiPct: plan.roiPct,
        startDate: 'Today',
        maturityDate: `${plan.durationMonths}M Term`,
        dayChange: 0,
      },
      ...prev,
    ]);
    setTransactions((prev) => [txn, ...prev]);
    return txn;
  };

  const buyUsdtWithInr = (usdtQty: number) => {
    const buyRateInr = USDT_MARKET_PRICE_INR - USDT_DISCOUNT_INR;
    const subtotalInr = Math.round(usdtQty * buyRateInr * 100) / 100;
    const feeInr = Math.round(subtotalInr * (PLATFORM_FEE_PCT / 100) * 100) / 100;
    const totalPayableInr = Math.round((subtotalInr + feeInr) * 100) / 100;
    if (!Number.isFinite(usdtQty) || usdtQty < 1 || totalPayableInr > walletBalance) {
      return { txn: null, totalPayableInr, buyRateInr };
    }

    const marketValueInr = Math.round(usdtQty * USDT_MARKET_PRICE_INR * 100) / 100;
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: `Bought ${usdtQty} USDT @ ₹${buyRateInr}/USDT`,
      subtitle: `USDT Buy (₹${USDT_DISCOUNT_INR} Off · ${PLATFORM_FEE_PCT}% fee)`,
      type: 'invest',
      amount: -totalPayableInr,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: 'BroPay Wallet (INR)',
    };
    setWalletBalance((b) => Math.round((b - totalPayableInr) * 100) / 100);
    setUsdtBalance((u) => Math.round((u + usdtQty) * 100) / 100);
    setHoldings((prev) => [
      {
        id: `h-usdt-${Date.now()}`,
        planId: 'plan-usdt-buy',
        planName: `USDT Vault (${usdtQty} USDT · ₹${USDT_DISCOUNT_INR} Off)`,
        category: 'USDT',
        investedAmount: subtotalInr,
        currentValue: marketValueInr,
        roiPct: 3.57,
        startDate: 'Today',
        maturityDate: 'Instant Liquidity',
        dayChange: Math.round((marketValueInr - subtotalInr) * 100) / 100,
      },
      ...prev,
    ]);
    setTransactions((prev) => [txn, ...prev]);
    return { txn, totalPayableInr, buyRateInr };
  };

  const completeCaughtUpiOrder = (input: {
    orderCode: string;
    orderType: 'INR' | 'USDT';
    planId: string;
    planName: string;
    baseAmountInr: number;
    totalPayableInr: number;
    usdtQty?: number;
    upiAppName: string;
    poolUpiVpa: string;
    utr: string;
    receiptName: string;
  }): TransactionItem => {
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: input.orderType === 'USDT' ? `Bought ${input.usdtQty ?? 0} USDT` : input.planName,
      subtitle: `${input.upiAppName} UPI · UTR ${input.utr}`,
      type: 'invest',
      amount: -input.totalPayableInr,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: `${input.upiAppName} (${input.poolUpiVpa})`,
    };
    if (input.orderType === 'USDT' && (input.usdtQty ?? 0) > 0) {
      const qty = input.usdtQty ?? 0;
      setUsdtBalance((u) => Math.round((u + qty) * 100) / 100);
      setHoldings((prev) => [
        {
          id: `h-usdt-${Date.now()}`,
          planId: 'plan-usdt-buy',
          planName: `USDT Vault (${qty} USDT · ₹${USDT_DISCOUNT_INR} Off)`,
          category: 'USDT',
          investedAmount: input.baseAmountInr,
          currentValue: Math.round(qty * USDT_MARKET_PRICE_INR * 100) / 100,
          roiPct: 3.57,
          startDate: 'Today',
          maturityDate: 'Instant Liquidity',
          dayChange: Math.round(qty * USDT_DISCOUNT_INR * 100) / 100,
        },
        ...prev,
      ]);
    } else {
      const plan = plans.find((p) => p.id === input.planId) ?? plans[0];
      setHoldings((prev) => [
        {
          id: `h-${Date.now()}`,
          planId: plan.id,
          planName: plan.name,
          category: plan.category,
          investedAmount: input.baseAmountInr,
          currentValue: input.baseAmountInr,
          roiPct: plan.roiPct,
          startDate: 'Today',
          maturityDate: `${plan.durationMonths}M Term`,
          dayChange: 0,
        },
        ...prev,
      ]);
    }
    setTransactions((prev) => [txn, ...prev]);
    return txn;
  };

  const markNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const evaluateAlertsAgainstPlans = (
    candidateAlerts: PriceAlert[],
    candidatePlans: InvestmentPlan[]
  ): PriceAlert[] => {
    return candidateAlerts.map((alert) => {
      if (alert.status !== 'active') return alert;
      const plan = candidatePlans.find((p) => p.id === alert.planId);
      if (!plan) return alert;
      const liveVal = alert.metric === 'roi' ? plan.roiPct : plan.unitPrice;
      const matched =
        alert.direction === 'above' ? liveVal >= alert.threshold : liveVal <= alert.threshold;
      if (matched) {
        setNotifications((prev) => [
          {
            id: `n-${Date.now()}-${Math.random()}`,
            title: `Price Alert: ${alert.planName}`,
            message: `${alert.metric === 'roi' ? 'ROI' : 'Price'} ${
              alert.direction === 'above' ? '>=' : '<='
            } ${alert.threshold} reached (Live: ${liveVal}).`,
            timeAgo: 'Just now',
            read: false,
          },
          ...prev,
        ]);
        return { ...alert, status: 'triggered' };
      }
      return alert;
    });
  };

  const createPriceAlert = (input: {
    plan: InvestmentPlan;
    metric: 'roi' | 'price';
    direction: 'above' | 'below';
    threshold: number;
  }) => {
    const newAlert: PriceAlert = {
      id: `a-${Date.now()}`,
      planId: input.plan.id,
      planName: input.plan.name,
      metric: input.metric,
      direction: input.direction,
      threshold: input.threshold,
      status: 'active',
      createdAt: 'Just now',
    };
    setPriceAlerts((prev) => evaluateAlertsAgainstPlans([newAlert, ...prev], plans));
  };

  const deletePriceAlert = (id: string) => {
    setPriceAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const simulateMarketTick = (direction: 'up' | 'down') => {
    const factor = direction === 'up' ? 1.02 : 0.98;
    const roiShift = direction === 'up' ? 0.4 : -0.4;
    const nextPlans = plans.map((p) => ({
      ...p,
      unitPrice: Math.round(p.unitPrice * factor * 100) / 100,
      roiPct: Math.max(1, Math.round((p.roiPct + roiShift) * 10) / 10),
    }));
    setPlans(nextPlans);
    setPriceAlerts((prev) => evaluateAlertsAgainstPlans(prev, nextPlans));
  };

  const referralCode = useMemo(() => {
    const first =
      (user?.name ?? 'Aarav')
        .trim()
        .split(/\s+/)[0]
        ?.replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase() || 'USER';
    return `BRO-${first.slice(0, 6)}25`;
  }, [user?.name]);

  const totalEarnedPoints = useMemo(
    () => referrals.reduce((sum, r) => sum + r.pointsAwarded, 0),
    [referrals]
  );

  const availableBonusPoints = Math.max(0, totalEarnedPoints - redeemedPoints);

  const sendReferralInvite = (
    friendName: string,
    friendEmail: string
  ): { ok: boolean; error?: string } => {
    const name = friendName.trim();
    const email = friendEmail.trim().toLowerCase();
    if (name.length < 2) {
      return { ok: false, error: 'Enter your friend’s full name (min 2 characters).' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Enter a valid email address for your friend.' };
    }
    if (referrals.some((r) => r.friendEmail.trim().toLowerCase() === email)) {
      return { ok: false, error: 'This friend has already been invited.' };
    }

    const invite: ReferralInvite = {
      id: `ref-${Date.now()}`,
      friendName: name,
      friendEmail: email,
      status: 'invited',
      pointsAwarded: 50,
      createdAt: 'Just now',
    };
    setReferrals((prev) => [invite, ...prev]);
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: `Referral invite sent to ${name}`,
        message: '+50 bonus points credited. Earn +200 more when they join BroPay!',
        timeAgo: 'Just now',
        read: false,
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const completeReferralJoin = (referralId: string) => {
    let joinedFriend = '';
    setReferrals((prev) =>
      prev.map((r) => {
        if (r.id !== referralId || r.status === 'joined') return r;
        joinedFriend = r.friendName;
        return {
          ...r,
          status: 'joined',
          pointsAwarded: r.pointsAwarded + 200,
        };
      })
    );
    if (joinedFriend) {
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `${joinedFriend} joined BroPay!`,
          message: '+200 referral completion bonus points added.',
          timeAgo: 'Just now',
          read: false,
        },
        ...prev,
      ]);
    }
  };

  const redeemBonusPoints = () => {
    if (availableBonusPoints < 100) {
      return { ok: false, cashCredited: 0, pointsRedeemed: 0 };
    }
    const pts = availableBonusPoints;
    const cash = Math.floor(pts * 0.5);
    const ref = makeRef();

    setRedeemedPoints((prev) => prev + pts);
    setWalletBalance((b) => b + cash);
    setTransactions((prev) => [
      {
        id: `t-${Date.now()}`,
        referenceId: ref,
        title: 'Referral Bonus Redeemed',
        subtitle: `${pts} Bonus Points Converted`,
        type: 'returns',
        amount: cash,
        status: 'completed',
        timestamp: 'Just now',
        paymentMethod: 'BroPay Rewards',
      },
      ...prev,
    ]);
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: `₹${cash} Referral Cash Credited`,
        message: `Converted ${pts} bonus points (${ref}) to your wallet.`,
        timeAgo: 'Just now',
        read: false,
      },
      ...prev,
    ]);
    return { ok: true, cashCredited: cash, pointsRedeemed: pts };
  };

  const portfolioTotals = useMemo(() => {
    const invested = holdings.reduce((s, h) => s + h.investedAmount, 0);
    const current = holdings.reduce((s, h) => s + h.currentValue, 0);
    const pnl = current - invested;
    const returnPct = invested > 0 ? (pnl / invested) * 100 : 0;
    return { invested, current, pnl, returnPct };
  }, [holdings]);

  return (
    <WalletContext.Provider
      value={{
        user,
        walletBalance,
        usdtBalance,
        holdings,
        transactions,
        notifications,
        plans,
        priceAlerts,
        biometricEnabled,
        isVaultUnlocked,
        biometricLabel,
        biometricMethodKind,
        biometricAvailable,
        loginWithGoogleMock,
        logout,
        toggleBiometricLock,
        lockVault,
        unlockVaultWithBiometrics,
        addMoney,
        withdrawMoney,
        transferMoney,
        investInPlan,
        buyUsdtWithInr,
        completeCaughtUpiOrder,
        createPriceAlert,
        deletePriceAlert,
        simulateMarketTick,
        markNotificationsRead,
        referralCode,
        referrals,
        redeemedPoints,
        availableBonusPoints,
        totalEarnedPoints,
        sendReferralInvite,
        completeReferralJoin,
        redeemBonusPoints,
        portfolioTotals,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used inside WalletProvider');
  }
  return ctx;
}
