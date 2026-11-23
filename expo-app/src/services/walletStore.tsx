import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_HOLDINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRICE_ALERTS,
  INITIAL_TRANSACTIONS,
  INVESTMENT_PLANS,
  type ActiveInvestment,
  type InvestmentPlan,
  type NotificationItem,
  type PriceAlert,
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
  createPriceAlert: (input: {
    plan: InvestmentPlan;
    metric: 'roi' | 'price';
    direction: 'above' | 'below';
    threshold: number;
  }) => void;
  deletePriceAlert: (id: string) => void;
  simulateMarketTick: (direction: 'up' | 'down') => void;
  markNotificationsRead: () => void;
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
  const [holdings, setHoldings] = useState<ActiveInvestment[]>(INITIAL_HOLDINGS);
  const [transactions, setTransactions] = useState<TransactionItem[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [plans, setPlans] = useState<InvestmentPlan[]>(INVESTMENT_PLANS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(INITIAL_PRICE_ALERTS);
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
    if (amount > walletBalance || amount < plan.minAmount) return null;
    const txn: TransactionItem = {
      id: `t-${Date.now()}`,
      referenceId: makeRef(),
      title: plan.name,
      subtitle: 'Investment Purchase',
      type: 'invest',
      amount: -amount,
      status: 'completed',
      timestamp: 'Just now',
      paymentMethod: 'BroPay Wallet',
    };
    setWalletBalance((b) => b - amount);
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
        createPriceAlert,
        deletePriceAlert,
        simulateMarketTick,
        markNotificationsRead,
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
