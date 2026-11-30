import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeftRight,
  Bell,
  BellRing,
  Home,
  Lock,
  ShieldCheck,
  Smartphone,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BiometricLockGate } from './components/BiometricLockGate';
import { BroPayLogo } from './components/BroPayLogo';
import { ExpoBlueprintModal } from './components/ExpoBlueprintModal';
import type { CaughtOrderCompletionPayload } from './components/OrderBuyCheckoutModal';
import { SellRewardsModal } from './components/SellRewardsModal';
import {
  OrderCheckModal,
  ServiceBotModal,
} from './components/ServiceBotModal';
import { SplashAndOnboarding } from './components/SplashAndOnboarding';
import {
  WalletActionModal,
  type WalletActionKind,
} from './components/WalletModals';
import { INVESTMENT_PLANS } from './data/catalog';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import { AdminPanelScreen } from './screens/AdminPanelScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OrderScreen } from './screens/OrderScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { TeamScreen } from './screens/TeamScreen';
import {
  NotificationsDrawer,
  StatusResultModal,
  TransactionDetailModal,
} from './screens/SecondaryScreens';
import { WalletScreen } from './screens/WalletScreen';
import { WithdrawalScreen } from './screens/WithdrawalScreen';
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
  ReferralInvite,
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
import {
  applyWalletAdjustment,
  type AdminAuditEntry,
  type AdminOrderRequest,
  type AdminUserRecord,
  type AdminWithdrawalRequest,
} from './utils/admin';
import type {
  LinkedUpiAccount,
  RewardHistoryEntry,
} from './utils/bropaySections';
import type { LiveOrder } from './utils/orders';
import {
  INVITE_BONUS_POINTS,
  JOIN_COMPLETION_BONUS_POINTS,
  MIN_REDEEM_POINTS,
  computeReferralSummary,
  generateReferralCode,
} from './utils/referrals';
import {
  buildUserLookupEntries,
  parseRecipientQuery,
  validateP2PRecipientForTransfer,
  type VerifiedBroPayRecipient,
} from './utils/transfer';
import { checkWithdrawalEligibility } from './utils/withdrawal';
import { UPI_POOL, type PoolUpiAccount } from './utils/upiCheckout';

const BOOTSTRAP_ADMIN_EMAIL = 'ima665931@gmail.com';
const MAX_RECEIPT_DATA_URL_CHARS = 440000;

const EMPTY_USER_PROFILE: UserProfile = {
  id: '',
  name: 'BroPay Member',
  email: '',
  initials: 'BP',
  phone: '',
  upiId: '',
  memberSince: '',
  authProvider: 'Google',
};

const TAB_ITEMS: {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'order', label: 'Order', icon: ArrowLeftRight },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
];

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return 0;
}

function formatTodayDateLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMemberSinceLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeNowLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deriveInitials(name: string, email: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 4);
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const cleanEmail = email.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (cleanEmail.slice(0, 2) || 'BP').slice(0, 4);
}

function deriveUpiHandle(email: string, uid: string): string {
  const local = (email.split('@')[0] || '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 40);
  const base = local || `bp${uid.slice(0, 10).toLowerCase()}`;
  return `${base}@bropay`;
}

function detectDeviceInfo(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android Mobile Browser';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Safari Browser';
  if (/Mac/i.test(ua)) return 'macOS Web Browser';
  if (/Windows/i.test(ua)) return 'Windows Web Browser';
  if (/Linux/i.test(ua)) return 'Linux Web Browser';
  return 'Web Browser';
}

function sanitizeOrderForFirestore(order: LiveOrder): Record<string, unknown> {
  return stripUndefined({
    id: order.id,
    orderCode: order.orderCode,
    orderType: order.orderType,
    planId: order.planId,
    planName: order.planName,
    shortName: order.shortName,
    category: order.category,
    side: order.side,
    amount: order.amount,
    platformFeeInr: order.platformFeeInr,
    totalPayableInr: order.totalPayableInr,
    usdtQty: order.usdtQty,
    usdtMarketRateInr: order.usdtMarketRateInr,
    usdtBuyRateInr: order.usdtBuyRateInr,
    roiPct: order.roiPct,
    traderHandle: order.traderHandle,
    ageSeconds: order.ageSeconds,
  });
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by your browser. Please allow popups for BroPay and try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'A sign-in request is already open. Please finish or retry.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Auth. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google Auth. Check your connection and retry.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Google sign-in failed. Please try again.';
}

export default function App() {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const forceLockParam = searchParams?.get('lock') === '1';
  const initialAdminParam = searchParams?.get('admin') === '1';

  const readStoredBiometricLock = (): boolean => {
    try {
      const saved = window.localStorage.getItem('bropay_biometric_lock');
      return saved === null ? false : saved === 'true';
    } catch {
      return false;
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
    typeof window !== 'undefined' ? readStoredBiometricLock() : false;

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [authStage, setAuthStage] = useState<AuthStage>('splash');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [isAdminView, setIsAdminView] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [primaryAdminUser, setPrimaryAdminUser] = useState<AdminUserRecord | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<AdminOrderRequest[]>([]);
  const [directWithdrawals, setDirectWithdrawals] = useState<
    (AdminWithdrawalRequest & { _ms: number })[]
  >([]);
  const [orderBackedWithdrawals, setOrderBackedWithdrawals] = useState<
    (AdminWithdrawalRequest & { _ms: number })[]
  >([]);
  const [upiPool, setUpiPool] = useState<PoolUpiAccount[]>(UPI_POOL);
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>([]);

  const [biometricMethod, setBiometricMethod] = useState<BiometricMethod>(() =>
    typeof window !== 'undefined' ? readStoredBiometricMethod() : 'face'
  );
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(
    () =>
      !shouldEngageBiometricGate({
        biometricEnabled: initialBiometricEnabled,
        isAutostart: false,
        forceLockParam,
        isReturningSession:
          typeof window !== 'undefined' ? readReturningSession() : false,
      })
  );

  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [usdtBalance, setUsdtBalance] = useState<number>(0);
  const [maskBalances, setMaskBalances] = useState<boolean>(false);
  const [holdings, setHoldings] = useState<ActiveInvestment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [plans, setPlans] = useState<InvestmentPlan[]>(INVESTMENT_PLANS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{
    id: string;
    planName: string;
    detail: string;
  } | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [referrals, setReferrals] = useState<ReferralInvite[]>([]);
  const [redeemedPoints, setRedeemedPoints] = useState<number>(0);
  const [settings, setSettings] = useState<AppSettings>({
    biometricLock: initialBiometricEnabled,
    pushAlerts: true,
    twoFactorEnabled: true,
    autoReinvestDividends: false,
  });

  // BroPay sections state (Rewards, Linked UPI, Service Bot)
  const [firstBuyClaimed, setFirstBuyClaimed] = useState<boolean>(false);
  const [botBound, setBotBound] = useState<boolean>(false);
  const [channelJoined, setChannelJoined] = useState<boolean>(false);
  const [linkedUpiAccounts, setLinkedUpiAccounts] = useState<LinkedUpiAccount[]>([]);
  const [rewardHistory, setRewardHistory] = useState<RewardHistoryEntry[]>([]);

  // Modals & secondary screens
  const [walletModalKind, setWalletModalKind] =
    useState<WalletActionKind | null>(null);
  const [walletSubTab, setWalletSubTab] = useState<'wallet' | 'upi'>('wallet');
  const [withdrawalViewOpen, setWithdrawalViewOpen] = useState<boolean>(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [expoGuideOpen, setExpoGuideOpen] = useState(false);
  const [sellRewardsOpen, setSellRewardsOpen] = useState(false);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [orderCheckOpen, setOrderCheckOpen] = useState(false);
  const [statusResult, setStatusResult] = useState<StatusResult | null>(null);
  const [lastRetryAction, setLastRetryAction] = useState<(() => void) | null>(
    null
  );

  const poolSeededRef = useRef(false);
  const orderStatusesRef = useRef<Record<string, string> | null>(null);
  const withdrawalStatusesRef = useRef<Record<string, string> | null>(null);
  const withdrawalRulesReadyRef = useRef<boolean>(true);
  const ordersHydratedRef = useRef<boolean>(false);
  const queuedStatusPopupRef = useRef<StatusResult | null>(null);
  const isAdminViewRef = useRef(false);

  useEffect(() => {
    isAdminViewRef.current = isAdminView;
    if (!isAdminView && queuedStatusPopupRef.current) {
      setStatusResult(queuedStatusPopupRef.current);
      queuedStatusPopupRef.current = null;
    }
  }, [isAdminView]);

  const showOrQueueUserStatusResult = useCallback((result: StatusResult) => {
    if (isAdminViewRef.current) {
      queuedStatusPopupRef.current = result;
    } else {
      setStatusResult(result);
    }
  }, []);

  const referralCode = useMemo(
    () => generateReferralCode(user.name),
    [user.name]
  );

  const portfolioSummary = useMemo(
    () => computePortfolioSummary(holdings),
    [holdings]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const adminWithdrawals = useMemo<AdminWithdrawalRequest[]>(() => {
    const merged = new Map<string, AdminWithdrawalRequest & { _ms: number }>();
    for (const w of orderBackedWithdrawals) {
      merged.set(w.id, w);
    }
    for (const w of directWithdrawals) {
      merged.set(w.id, w);
    }
    return Array.from(merged.values())
      .sort((a, b) => b._ms - a._ms)
      .map(({ _ms: _, ...rest }) => rest);
  }, [directWithdrawals, orderBackedWithdrawals]);

  const pendingAdminOrdersCount = useMemo(
    () => adminOrders.filter((o) => o.status === 'pending').length,
    [adminOrders]
  );

  const pendingAdminWithdrawalsCount = useMemo(
    () => adminWithdrawals.filter((w) => w.status === 'pending').length,
    [adminWithdrawals]
  );

  const totalPendingAdminCount =
    pendingAdminOrdersCount + pendingAdminWithdrawalsCount;

  const resetUserScopedState = useCallback(() => {
    setIsAdmin(false);
    setIsAdminView(false);
    setWithdrawalViewOpen(false);
    setUser(EMPTY_USER_PROFILE);
    setPrimaryAdminUser(null);
    setAdminUsers([]);
    setAdminOrders([]);
    setDirectWithdrawals([]);
    setOrderBackedWithdrawals([]);
    setUpiPool(UPI_POOL);
    setAuditLog([]);
    setWalletBalance(0);
    setUsdtBalance(0);
    setHoldings([]);
    setTransactions([]);
    setPaymentMethods([]);
    setPriceAlerts([]);
    setActiveAlertBanner(null);
    setNotifications([]);
    setReferrals([]);
    setRedeemedPoints(0);
    setFirstBuyClaimed(false);
    setBotBound(false);
    setChannelJoined(false);
    setLinkedUpiAccounts([]);
    setRewardHistory([]);
    setSelectedPlanId(null);
    setSelectedTransaction(null);
    setStatusResult(null);
    poolSeededRef.current = false;
    orderStatusesRef.current = null;
    withdrawalStatusesRef.current = null;
    withdrawalRulesReadyRef.current = true;
    ordersHydratedRef.current = false;
    queuedStatusPopupRef.current = null;
  }, []);

  // Listen to real Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setFirebaseUser(null);
        resetUserScopedState();
        setAuthStage((prev) => (prev === 'app' ? 'auth' : prev));
        setAuthReady(true);
        return;
      }

      if (!nextUser.emailVerified || !nextUser.email) {
        await signOut(auth);
        setFirebaseUser(null);
        resetUserScopedState();
        setAuthStage('auth');
        setAuthReady(true);
        return;
      }

      setFirebaseUser(nextUser);

      // Resolve Admin privilege via bootstrap email or /admins/{uid}
      let nextIsAdmin =
        nextUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
      if (!nextIsAdmin) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          nextIsAdmin = adminDoc.exists();
        } catch {
          nextIsAdmin = false;
        }
      }
      setIsAdmin(nextIsAdmin);
      if (nextIsAdmin && initialAdminParam) {
        setIsAdminView(true);
      }

      // Bootstrap or update /users/{uid} with real network & Google profile info
      let sessionIp = '0.0.0.0';
      let sessionLocation = 'India';
      let sessionIsp = 'Broadband ISP';
      try {
        const ipRes = await fetch('/api/session/ip');
        if (ipRes.ok) {
          const ipJson = await ipRes.json();
          if (ipJson?.ip) sessionIp = String(ipJson.ip).slice(0, 64);
          if (ipJson?.location) sessionLocation = String(ipJson.location).slice(0, 160);
          if (ipJson?.isp) sessionIsp = String(ipJson.isp).slice(0, 120);
        }
      } catch {
        // Non-blocking IP lookup fallback
      }

      const displayName = (nextUser.displayName || nextUser.email.split('@')[0] || 'BroPay Member')
        .trim()
        .slice(0, 120);
      const initials = deriveInitials(displayName, nextUser.email);
      const phone = (nextUser.phoneNumber || '').slice(0, 32);
      const upiId = deriveUpiHandle(nextUser.email, nextUser.uid);
      const photoURL = nextUser.photoURL ? nextUser.photoURL.slice(0, 512) : undefined;
      const deviceInfo = detectDeviceInfo().slice(0, 160);
      const lastActive = `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`;

      const userRef = doc(db, 'users', nextUser.uid);
      try {
        const existingSnap = await getDoc(userRef);
        if (!existingSnap.exists()) {
          const memberSince = formatMemberSinceLabel();
          const joinedDate = formatTodayDateLabel();
          await setDoc(
            userRef,
            stripUndefined({
              id: nextUser.uid,
              name: displayName,
              email: nextUser.email,
              initials,
              phone,
              upiId,
              photoURL,
              memberSince,
              authProvider: 'Google',
              accountStatus: 'active',
              walletFrozen: false,
              walletBalanceInr: 0,
              usdtBalance: 0,
              ipAddress: sessionIp,
              locationLabel: sessionLocation,
              ispName: sessionIsp,
              deviceInfo,
              lastActive,
              joinedDate,
              riskTier: 'Standard',
              firstBuyClaimed: false,
              botBound: false,
              channelJoined: false,
              redeemedPoints: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          const existingData = existingSnap.data();
          if (existingData?.accountStatus === 'active') {
            await updateDoc(
              userRef,
              stripUndefined({
                name: existingData.name || displayName,
                initials: existingData.initials || initials,
                phone: existingData.phone ?? phone,
                upiId: existingData.upiId || upiId,
                photoURL,
                ipAddress: sessionIp,
                locationLabel: sessionLocation,
                ispName: sessionIsp,
                deviceInfo,
                lastActive,
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
      }

      // Register user's @bropay handle / phone in /recipientLookups for P2P security verification
      try {
        const lookupEntries = buildUserLookupEntries({
          upiId,
          phone,
        });
        for (const entry of lookupEntries) {
          const lkRef = doc(db, 'recipientLookups', entry.lookupId);
          try {
            const lkSnap = await getDoc(lkRef);
            if (!lkSnap.exists()) {
              await setDoc(lkRef, {
                id: entry.lookupId,
                userId: nextUser.uid,
                displayName,
                initials,
                handleLabel: entry.handleLabel,
                matchType: entry.matchType,
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else if (lkSnap.data()?.userId === nextUser.uid) {
              await updateDoc(lkRef, {
                displayName,
                initials,
                handleLabel: entry.handleLabel,
                active: true,
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking per-entry lookup sync
          }
        }
      } catch {
        // Non-blocking lookup sync
      }

      try {
        window.localStorage.setItem('bropay_has_session', 'true');
      } catch {
        // ignore storage errors
      }
      setAuthStage('app');
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [initialAdminParam, resetUserScopedState]);

  // Real-time Firestore subscriptions scoped to authenticated user (and admin collections when isAdmin)
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    // 1. Own user document
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          setUser({
            id: d.id,
            name: d.name,
            email: d.email,
            initials: d.initials,
            phone: d.phone ?? '',
            upiId: d.upiId,
            photoURL: d.photoURL,
            memberSince: d.memberSince ?? '',
            authProvider: 'Google',
          });
          setWalletBalance(Number(d.walletBalanceInr ?? 0));
          setUsdtBalance(Number(d.usdtBalance ?? 0));
          setFirstBuyClaimed(Boolean(d.firstBuyClaimed));
          setBotBound(Boolean(d.botBound));
          setChannelJoined(Boolean(d.channelJoined));
          setRedeemedPoints(Number(d.redeemedPoints ?? 0));
          setPrimaryAdminUser({
            id: d.id,
            name: d.name,
            email: d.email,
            initials: d.initials,
            phone: d.phone ?? '',
            upiId: d.upiId,
            photoURL: d.photoURL,
            accountStatus: d.accountStatus ?? 'active',
            statusReason: d.statusReason,
            walletFrozen: Boolean(d.walletFrozen),
            walletBalanceInr: Number(d.walletBalanceInr ?? 0),
            usdtBalance: Number(d.usdtBalance ?? 0),
            ipAddress: d.ipAddress ?? '',
            locationLabel: d.locationLabel ?? '',
            ispName: d.ispName ?? '',
            deviceInfo: d.deviceInfo ?? '',
            lastActive: d.lastActive ?? '',
            joinedDate: d.joinedDate ?? '',
            riskTier: d.riskTier ?? 'Standard',
            isPrimarySessionUser: true,
          });
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      )
    );

    // 2. Transactions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'transactions'), orderBy('createdAt', 'desc')),
        (snap) => {
          setTransactions(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                referenceId: d.referenceId,
                title: d.title,
                subtitle: d.subtitle,
                type: d.type,
                amount: Number(d.amount ?? 0),
                status: d.status,
                timestamp: d.timestamp,
                dateLabel: d.dateLabel,
                paymentMethod: d.paymentMethod,
                counterparty: d.counterparty,
                note: d.note,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
      )
    );

    // 3. Holdings
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'holdings'),
        (snap) => {
          const list: ActiveInvestment[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              planId: d.planId,
              planName: d.planName,
              category: d.category,
              investedAmount: Number(d.investedAmount ?? 0),
              currentValue: Number(d.currentValue ?? 0),
              roiPct: Number(d.roiPct ?? 0),
              startDate: d.startDate,
              maturityDate: d.maturityDate,
              dayChangeAmount: Number(d.dayChangeAmount ?? 0),
              risk: d.risk,
              units: d.units !== undefined ? Number(d.units) : undefined,
            };
          });
          setHoldings(list);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/holdings`)
      )
    );

    // 4. Payment Methods
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'paymentMethods'),
        (snap) => {
          setPaymentMethods(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                kind: d.kind,
                label: d.label,
                identifier: d.identifier,
                isPrimary: Boolean(d.isPrimary),
                provider: d.provider,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/paymentMethods`)
      )
    );

    // 5. Linked UPI Accounts
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'linkedUpiAccounts'),
        (snap) => {
          const list = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              upiId: d.upiId,
              holderName: d.holderName,
              provider: d.provider,
              isDefault: Boolean(d.isDefault),
              addedAt: d.addedAt,
              _ms: toMillis(d.createdAt),
            };
          });
          list.sort((a, b) => b._ms - a._ms);
          setLinkedUpiAccounts(list.map(({ _ms: _, ...rest }) => rest));
        },
        (err) =>
          handleFirestoreError(
            err,
            OperationType.LIST,
            `users/${uid}/linkedUpiAccounts`
          )
      )
    );

    // 6. Price Alerts
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'priceAlerts'),
        (snap) => {
          const list = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              planId: d.planId,
              planName: d.planName,
              metric: d.metric,
              direction: d.direction,
              threshold: Number(d.threshold ?? 0),
              status: d.status,
              createdAt: d.createdAtLabel ?? 'Just now',
              triggeredAt: d.triggeredAt,
              triggeredValue:
                d.triggeredValue !== undefined ? Number(d.triggeredValue) : undefined,
              _ms: toMillis(d.createdAt),
            };
          });
          list.sort((a, b) => b._ms - a._ms);
          setPriceAlerts(list.map(({ _ms: _, ...rest }) => rest));
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/priceAlerts`)
      )
    );

    // 7. Notifications
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc')),
        (snap) => {
          setNotifications(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                title: d.title,
                message: d.message,
                timeAgo: d.timeAgo,
                category: d.category,
                read: Boolean(d.read),
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
      )
    );

    // 8. Referrals
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'referrals'), orderBy('createdAt', 'desc')),
        (snap) => {
          setReferrals(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                friendName: d.friendName,
                friendEmail: d.friendEmail,
                status: d.status,
                pointsAwarded: Number(d.pointsAwarded ?? 0),
                createdAt: d.createdAtLabel ?? 'Just now',
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/referrals`)
      )
    );

    // 9. Rewards History
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'rewards'), orderBy('createdAt', 'desc')),
        (snap) => {
          setRewardHistory(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                title: d.title,
                category: d.category,
                amountInr: Number(d.amountInr ?? 0),
                timestamp: d.timestamp,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/rewards`)
      )
    );

    // 10. Settlement UPI Pool (all verified users can read; admin seeds once if empty)
    unsubs.push(
      onSnapshot(
        collection(db, 'upiPool'),
        async (snap) => {
          if (snap.empty) {
            if (isAdmin && !poolSeededRef.current) {
              poolSeededRef.current = true;
              try {
                const batch = writeBatch(db);
                for (const p of UPI_POOL) {
                  batch.set(doc(db, 'upiPool', p.id), {
                    ...p,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
                await batch.commit();
              } catch (err) {
                handleFirestoreError(err, OperationType.WRITE, 'upiPool');
              }
            }
            setUpiPool(UPI_POOL);
            return;
          }
          const loaded: PoolUpiAccount[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              vpa: d.vpa,
              payeeName: d.payeeName,
              bankName: d.bankName,
              poolCode: d.poolCode,
              active: Boolean(d.active),
              dailyLimitInr: Number(d.dailyLimitInr ?? 500000),
              collectedInr: Number(d.collectedInr ?? 0),
              txnCount: Number(d.txnCount ?? 0),
            };
          });
          setUpiPool(loaded);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'upiPool')
      )
    );

    // 11. Order Requests (Admin reads all; member reads only their own without composite index)
    const ordersQuery = isAdmin
      ? query(collection(db, 'orderRequests'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'orderRequests'), where('userId', '==', uid));

    unsubs.push(
      onSnapshot(
        ordersQuery,
        (snap) => {
          const orderRows: (AdminOrderRequest & { _ms: number })[] = [];
          const wdRows: (AdminWithdrawalRequest & { _ms: number })[] = [];

          for (const docSnap of snap.docs) {
            const d = docSnap.data();
            const ms = toMillis(d.createdAt);
            if (d.order?.category === 'WITHDRAWAL') {
              const rawKind = d.order?.shortName;
              const methodKind: 'upi' | 'bank' | 'card' =
                rawKind === 'upi' || rawKind === 'bank' || rawKind === 'card'
                  ? rawKind
                  : 'bank';
              wdRows.push({
                id: docSnap.id,
                referenceId: d.referenceId,
                transactionId: d.transactionId,
                userId: d.userId,
                userName: d.userName,
                userEmail: d.userEmail,
                userPhone: d.userPhone ?? '',
                userIp: d.userIp ?? '',
                userLocation: d.userLocation ?? '',
                amount: Number(d.order?.amount ?? 0),
                paymentMethodId: String(d.order?.planId ?? ''),
                methodKind,
                methodLabel: String(d.poolBankName || d.order?.planName || 'Primary Method'),
                methodIdentifier: String(d.poolUpiVpa || ''),
                methodProvider: String(d.upiAppName || d.order?.traderHandle || 'Bank'),
                status: d.status,
                submittedAt: d.submittedAt,
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                storageCollection: 'orderRequests',
                _ms: ms,
              });
            } else {
              orderRows.push({
                id: docSnap.id,
                referenceId: d.referenceId,
                transactionId: d.transactionId,
                userId: d.userId,
                userName: d.userName,
                userEmail: d.userEmail,
                userPhone: d.userPhone ?? '',
                userIp: d.userIp ?? '',
                userLocation: d.userLocation ?? '',
                order: d.order as LiveOrder,
                upiAppName: d.upiAppName,
                poolUpiVpa: d.poolUpiVpa,
                poolBankName: d.poolBankName,
                utr: d.utr,
                receiptFileName: d.receiptFileName,
                receiptDataUrl: d.receiptDataUrl,
                status: d.status,
                submittedAt: d.submittedAt,
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                _ms: ms,
              });
            }
          }

          orderRows.sort((a, b) => b._ms - a._ms);
          const cleanRows = orderRows.map(({ _ms: _, ...rest }) => rest);

          // Live transition detection for current user's orders (without showing poolUpiVpa)
          const ownOrders = cleanRows.filter((r) => r.userId === uid);
          const prevMap = orderStatusesRef.current;
          if (prevMap !== null) {
            for (const row of ownOrders) {
              const prevStatus = prevMap[row.id];
              if (prevStatus === 'pending' && row.status === 'accepted') {
                showOrQueueUserStatusResult({
                  success: true,
                  status: 'success',
                  actionType: 'invest',
                  title: 'Order Approved',
                  subtitle: `${row.order.orderCode} · Verified & asset credited`,
                  amount: row.order.totalPayableInr,
                  referenceId: row.referenceId,
                  timestamp: row.reviewedAt || formatTimeNowLabel(),
                  paymentMethod: `${row.upiAppName} UPI · UTR ${row.utr}`,
                });
                break;
              }
              if (prevStatus === 'pending' && row.status === 'rejected') {
                showOrQueueUserStatusResult({
                  success: false,
                  status: 'failed',
                  actionType: 'invest',
                  title: 'Order Failed',
                  subtitle: `${row.order.orderCode} · Verification declined`,
                  amount: row.order.totalPayableInr,
                  referenceId: row.referenceId,
                  timestamp: row.reviewedAt || formatTimeNowLabel(),
                  paymentMethod: `${row.upiAppName} UPI · UTR ${row.utr}`,
                  errorReason:
                    row.rejectionReason || 'Automated UTR verification failed.',
                });
                break;
              }
            }
          }
          const nextOrderMap: Record<string, string> = {};
          for (const row of ownOrders) {
            nextOrderMap[row.id] = row.status;
          }
          orderStatusesRef.current = nextOrderMap;
          ordersHydratedRef.current = true;

          setAdminOrders(cleanRows);
          setOrderBackedWithdrawals(wdRows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'orderRequests')
      )
    );

    // 11b. Withdrawal Requests (Admin reads all; member reads only their own)
    const withdrawalsQuery = isAdmin
      ? query(collection(db, 'withdrawalRequests'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'withdrawalRequests'), where('userId', '==', uid));

    unsubs.push(
      onSnapshot(
        withdrawalsQuery,
        (snap) => {
          withdrawalRulesReadyRef.current = true;
          const rows: (AdminWithdrawalRequest & { _ms: number })[] = snap.docs.map(
            (docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                referenceId: d.referenceId,
                transactionId: d.transactionId,
                userId: d.userId,
                userName: d.userName,
                userEmail: d.userEmail,
                userPhone: d.userPhone ?? '',
                userIp: d.userIp ?? '',
                userLocation: d.userLocation ?? '',
                amount: Number(d.amount ?? 0),
                paymentMethodId: d.paymentMethodId,
                methodKind: d.methodKind,
                methodLabel: d.methodLabel,
                methodIdentifier: d.methodIdentifier,
                methodProvider: d.methodProvider,
                status: d.status,
                submittedAt: d.submittedAt,
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                storageCollection: 'withdrawalRequests',
                _ms: toMillis(d.createdAt),
              };
            }
          );
          rows.sort((a, b) => b._ms - a._ms);
          setDirectWithdrawals(rows);
        },
        (err) => {
          if (isPermissionDeniedError(err)) {
            withdrawalRulesReadyRef.current = false;
            console.warn(
              'withdrawalRequests listener using orderRequests fallback until rules deploy:',
              err
            );
            setDirectWithdrawals([]);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'withdrawalRequests');
        }
      )
    );

    // 12. Admin-only collections: all users + audit logs
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const usersList: AdminUserRecord[] = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                name: d.name,
                email: d.email,
                initials: d.initials,
                phone: d.phone ?? '',
                upiId: d.upiId,
                photoURL: d.photoURL,
                accountStatus: d.accountStatus ?? 'active',
                statusReason: d.statusReason,
                walletFrozen: Boolean(d.walletFrozen),
                walletBalanceInr: Number(d.walletBalanceInr ?? 0),
                usdtBalance: Number(d.usdtBalance ?? 0),
                ipAddress: d.ipAddress ?? '',
                locationLabel: d.locationLabel ?? '',
                ispName: d.ispName ?? '',
                deviceInfo: d.deviceInfo ?? '',
                lastActive: d.lastActive ?? '',
                joinedDate: d.joinedDate ?? '',
                riskTier: d.riskTier ?? 'Standard',
                isPrimarySessionUser: docSnap.id === uid,
              };
            });
            setAdminUsers(usersList);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc')),
          (snap) => {
            setAuditLog(
              snap.docs.map((docSnap) => {
                const d = docSnap.data();
                return {
                  id: docSnap.id,
                  actor: d.actor,
                  action: d.action,
                  target: d.target,
                  timestamp: d.timestamp,
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser, isAdmin]);

  // Live transition detection for current user's withdrawals (covers both direct & orderRequests-backed)
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || !ordersHydratedRef.current) return;

    const ownWithdrawals = adminWithdrawals.filter((r) => r.userId === uid);
    const prevWMap = withdrawalStatusesRef.current;
    if (prevWMap !== null) {
      for (const row of ownWithdrawals) {
        const prevStatus = prevWMap[row.id];
        if (prevStatus === 'pending' && row.status === 'accepted') {
          showOrQueueUserStatusResult({
            success: true,
            status: 'success',
            actionType: 'withdraw',
            title: 'Withdrawal Successful',
            subtitle: 'Settled to your Primary payment method',
            amount: row.amount,
            referenceId: row.referenceId,
            timestamp: row.reviewedAt || formatTimeNowLabel(),
            paymentMethod: `${row.methodLabel} (${row.methodIdentifier}) · ${row.methodProvider}`,
          });
          break;
        }
        if (prevStatus === 'pending' && row.status === 'rejected') {
          showOrQueueUserStatusResult({
            success: false,
            status: 'failed',
            actionType: 'withdraw',
            title: 'Withdrawal Failed',
            subtitle: 'Payout declined · Amount refunded to wallet',
            amount: row.amount,
            referenceId: row.referenceId,
            timestamp: row.reviewedAt || formatTimeNowLabel(),
            paymentMethod: `${row.methodLabel} (${row.methodIdentifier}) · ${row.methodProvider}`,
            errorReason: row.rejectionReason || 'Payout could not be completed automatically.',
          });
          break;
        }
      }
    }
    const nextWMap: Record<string, string> = {};
    for (const row of ownWithdrawals) {
      nextWMap[row.id] = row.status;
    }
    withdrawalStatusesRef.current = nextWMap;
  }, [adminWithdrawals, firebaseUser?.uid, showOrQueueUserStatusResult]);

  const handleGoogleLogin = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        throw new Error('Your Google account email must be verified to sign in.');
      }
      setActiveTab('home');
      setIsVaultUnlocked(true);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      window.localStorage.removeItem('bropay_has_session');
    } catch {
      // ignore storage errors
    }
    resetUserScopedState();
    setAuthStage('auth');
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
    setIsAdminView(false);
    setWithdrawalViewOpen(false);
    setActiveTab(tab);
    if (planId) {
      setSelectedPlanId(planId);
    }
  };

  const handleOpenWalletAction = (kind: WalletActionKind) => {
    if (kind === 'deposit') {
      setIsAdminView(false);
      setWithdrawalViewOpen(false);
      setActiveTab('order');
      return;
    }
    if (kind === 'withdraw') {
      setIsAdminView(false);
      setWithdrawalViewOpen(true);
      return;
    }
    setWalletModalKind(kind);
  };

  const addNotification = useCallback(
    async (
      title: string,
      message: string,
      category: NotificationItem['category'],
      targetUserId?: string
    ) => {
      const uid = targetUserId ?? firebaseUser?.uid;
      if (!uid) return;
      const notifId = makeDocId('notif');
      try {
        await setDoc(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: title.slice(0, 160),
          message: message.slice(0, 500),
          timeAgo: formatTimeNowLabel(),
          category,
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `users/${uid}/notifications/${notifId}`
        );
      }
    },
    [firebaseUser?.uid]
  );

  const persistTriggeredAlerts = useCallback(
    async (
      newlyTriggered: PriceAlert[],
      uid: string
    ) => {
      if (newlyTriggered.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const triggered of newlyTriggered) {
          const formattedVal =
            triggered.metric === 'roi'
              ? `${(triggered.triggeredValue ?? 0).toFixed(1)}%`
              : formatCurrency(triggered.triggeredValue ?? 0);
          const conditionText = formatAlertCondition(
            triggered.metric,
            triggered.direction,
            triggered.threshold
          );

          batch.update(doc(db, 'users', uid, 'priceAlerts', triggered.id), {
            status: 'triggered',
            triggeredAt: triggered.triggeredAt ?? formatTimeNowLabel(),
            triggeredValue: triggered.triggeredValue ?? 0,
            updatedAt: serverTimestamp(),
          });

          const notifId = makeDocId('notif');
          batch.set(doc(db, 'users', uid, 'notifications', notifId), {
            id: notifId,
            userId: uid,
            title: `Alert Triggered: ${triggered.planName}`.slice(0, 160),
            message: `${conditionText} reached (Live: ${formattedVal}).`.slice(0, 500),
            timeAgo: formatTimeNowLabel(),
            category: 'investment',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          setActiveAlertBanner({
            id: triggered.id,
            planName: triggered.planName,
            detail: `${conditionText} reached (Live: ${formattedVal})`,
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${uid}/priceAlerts`
        );
      }
    },
    []
  );

  const handleSimulateMarketMove = useCallback(
    (bias: 'up' | 'down' | 'mixed') => {
      const nextPlans = applySimulatedMarketMove(plans, bias);
      setPlans(nextPlans);
      if (!firebaseUser || primaryAdminUser?.accountStatus !== 'active') return;
      const { newlyTriggered } = evaluatePriceAlerts(
        priceAlerts,
        nextPlans,
        formatTimeNowLabel()
      );
      if (newlyTriggered.length > 0) {
        void persistTriggeredAlerts(newlyTriggered, firebaseUser.uid);
      }
    },
    [firebaseUser, persistTriggeredAlerts, plans, priceAlerts, primaryAdminUser?.accountStatus]
  );

  useEffect(() => {
    if (authStage !== 'app') return;
    const interval = window.setInterval(() => {
      handleSimulateMarketMove('mixed');
    }, 18000);
    return () => window.clearInterval(interval);
  }, [authStage, handleSimulateMarketMove]);

  const handleCreateAlert = async (input: {
    plan: InvestmentPlan;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const alertId = makeDocId('alert');
    const createdAtLabel = `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`;
    const candidate: PriceAlert = {
      id: alertId,
      planId: input.plan.id,
      planName: input.plan.name,
      metric: input.metric,
      direction: input.direction,
      threshold: input.threshold,
      status: 'active',
      createdAt: createdAtLabel,
    };

    const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
      [candidate],
      plans,
      formatTimeNowLabel()
    );
    const resolved = updatedAlerts[0];

    try {
      await setDoc(
        doc(db, 'users', uid, 'priceAlerts', alertId),
        stripUndefined({
          id: alertId,
          userId: uid,
          planId: resolved.planId,
          planName: resolved.planName,
          metric: resolved.metric,
          direction: resolved.direction,
          threshold: resolved.threshold,
          status: resolved.status,
          createdAtLabel,
          triggeredAt: resolved.triggeredAt,
          triggeredValue: resolved.triggeredValue,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      if (newlyTriggered.length > 0) {
        const t = newlyTriggered[0];
        const formattedVal =
          t.metric === 'roi'
            ? `${(t.triggeredValue ?? 0).toFixed(1)}%`
            : formatCurrency(t.triggeredValue ?? 0);
        const conditionText = formatAlertCondition(t.metric, t.direction, t.threshold);
        await addNotification(
          `Alert Triggered: ${t.planName}`,
          `${conditionText} reached (Live: ${formattedVal}).`,
          'investment'
        );
        setActiveAlertBanner({
          id: t.id,
          planName: t.planName,
          detail: `${conditionText} reached (Live: ${formattedVal})`,
        });
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleToggleAlertStatus = async (alertId: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const target = priceAlerts.find((a) => a.id === alertId);
    if (!target) return;

    try {
      if (target.status === 'triggered' || target.status === 'paused') {
        const reactivated: PriceAlert = {
          ...target,
          status: 'active',
          triggeredAt: undefined,
          triggeredValue: undefined,
        };
        const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
          [reactivated],
          plans,
          formatTimeNowLabel()
        );
        const nextAlert = updatedAlerts[0];
        await updateDoc(doc(db, 'users', uid, 'priceAlerts', alertId), {
          status: nextAlert.status,
          triggeredAt:
            nextAlert.triggeredAt !== undefined ? nextAlert.triggeredAt : deleteField(),
          triggeredValue:
            nextAlert.triggeredValue !== undefined
              ? nextAlert.triggeredValue
              : deleteField(),
          updatedAt: serverTimestamp(),
        });
        if (newlyTriggered.length > 0) {
          const t = newlyTriggered[0];
          const formattedVal =
            t.metric === 'roi'
              ? `${(t.triggeredValue ?? 0).toFixed(1)}%`
              : formatCurrency(t.triggeredValue ?? 0);
          const conditionText = formatAlertCondition(t.metric, t.direction, t.threshold);
          await addNotification(
            `Alert Triggered: ${t.planName}`,
            `${conditionText} reached (Live: ${formattedVal}).`,
            'investment'
          );
          setActiveAlertBanner({
            id: t.id,
            planName: t.planName,
            detail: `${conditionText} reached (Live: ${formattedVal})`,
          });
        }
      } else {
        await updateDoc(doc(db, 'users', uid, 'priceAlerts', alertId), {
          status: 'paused',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'priceAlerts', alertId));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleDeposit = async (amount: number, methodLabel: string) => {
    setWalletModalKind(null);
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();

    if (primaryAdminUser?.accountStatus !== 'active' || primaryAdminUser?.walletFrozen) {
      setStatusResult({
        success: false,
        actionType: 'deposit',
        title: 'Wallet Restricted',
        subtitle: 'Admin Restriction Active',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: methodLabel,
        errorReason:
          primaryAdminUser?.statusReason ||
          'Deposits are disabled while your wallet is frozen or blocked by Admin.',
      });
      return;
    }

    const nextBalance = Math.round((walletBalance + amount) * 100) / 100;
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: 'Added to BroPay Wallet',
        subtitle: 'Wallet Top-up',
        type: 'deposit',
        amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: methodLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `₹${amount.toLocaleString('en-IN')} added`,
        message: `Your wallet top-up (${ref}) via ${methodLabel} succeeded.`,
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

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
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleWithdraw = async (amount: number, methodLabel: string) => {
    setWalletModalKind(null);
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();

    if (primaryAdminUser?.accountStatus !== 'active' || primaryAdminUser?.walletFrozen) {
      setStatusResult({
        success: false,
        actionType: 'withdraw',
        title: 'Withdrawal Blocked',
        subtitle: 'Account Restriction Active',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: methodLabel,
        errorReason:
          primaryAdminUser?.statusReason ||
          'Withdrawals are temporarily disabled while your wallet is frozen or restricted.',
      });
      return;
    }

    const nextBalance = Math.max(0, Math.round((walletBalance - amount) * 100) / 100);
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: 'Bank Withdrawal',
        subtitle: 'IMPS Instant Transfer',
        type: 'withdraw',
        amount: -amount,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: methodLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Withdrawal of ₹${amount.toLocaleString('en-IN')}`,
        message: `Sent via IMPS (${ref}) to ${methodLabel}.`,
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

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
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleVerifyBroPayRecipient = useCallback(
    async (rawQuery: string): Promise<VerifiedBroPayRecipient | null> => {
      if (!firebaseUser) return null;
      const parsed = parseRecipientQuery(rawQuery);
      if (parsed.kind === 'invalid' || parsed.lookupIds.length === 0) {
        return null;
      }
      let sawPermissionDenied = false;
      for (const lookupId of parsed.lookupIds) {
        try {
          const snap = await getDoc(doc(db, 'recipientLookups', lookupId));
          if (snap.exists()) {
            const d = snap.data();
            if (d?.active === true && typeof d.userId === 'string') {
              return {
                lookupId: snap.id,
                userId: d.userId,
                displayName: String(d.displayName || 'BroPay Member'),
                initials: String(d.initials || 'BP'),
                handleLabel: String(d.handleLabel || parsed.displayTarget),
                matchType: d.matchType === 'phone' ? 'phone' : 'upi',
              };
            }
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            sawPermissionDenied = true;
          }
        }
      }
      if (sawPermissionDenied) {
        throw new Error(
          'BroPay P2P recipient lookup requires deploying updated firestore.rules on Firebase project named-reactor-clvvl.'
        );
      }
      return null;
    },
    [firebaseUser]
  );

  const handleSubmitWithdrawalRequest = async (
    _requestedAmount: number,
    primaryMethod: PaymentMethod
  ) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const methodSummary = `${primaryMethod.label} (${primaryMethod.identifier}) · ${primaryMethod.provider}`;

    const hasPending = adminWithdrawals.some(
      (w) => w.userId === uid && w.status === 'pending'
    );
    const check = checkWithdrawalEligibility({
      walletBalance,
      accountStatus: primaryAdminUser?.accountStatus ?? 'active',
      walletFrozen: primaryAdminUser?.walletFrozen ?? false,
      hasPrimaryMethod: Boolean(primaryMethod),
      primaryMethodKind: primaryMethod.kind,
      hasPendingWithdrawal: hasPending,
    });

    if (!check.eligible) {
      const isBankOnlyIssue = primaryMethod.kind !== 'bank';
      setStatusResult({
        success: false,
        status: 'failed',
        actionType: 'withdraw',
        title: isBankOnlyIssue
          ? 'UPI & Cards Unavailable'
          : 'Not Eligible for Withdrawal',
        subtitle: isBankOnlyIssue
          ? 'Currently working only with Bank accounts'
          : 'Toggle returned OFF',
        amount: 0,
        referenceId: ref,
        timestamp,
        paymentMethod: methodSummary,
        errorReason: check.reason,
      });
      return;
    }

    const withdrawAmount = check.withdrawAmount;
    const nextBalance = check.remainingBalance;
    const requestId = makeDocId('wd-req');
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');
    const submittedAt = `${formatTodayDateLabel()} · ${timestamp}`;

    const safeUserName = (user.name || 'BroPay Member').slice(0, 120);
    const safeUserEmail = (
      user.email ||
      firebaseUser.email ||
      'member@bropay.app'
    ).slice(0, 160);
    const safeMethodId = (primaryMethod.id || 'primary-method').slice(0, 128);
    const safeMethodLabel = (primaryMethod.label || 'Primary Method').slice(0, 80);
    const safeMethodIdentifier = (
      primaryMethod.identifier || 'verified-account'
    ).slice(0, 120);
    const safeMethodProvider = (primaryMethod.provider || 'Bank').slice(0, 60);

    const commitWithdrawalBatch = async (
      storage: 'withdrawalRequests' | 'orderRequests'
    ) => {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: `Withdraw to ${safeMethodLabel}`.slice(0, 160),
        subtitle: `${safeMethodIdentifier} · Auto-Processing`.slice(0, 200),
        type: 'withdraw',
        amount: -withdrawAmount,
        status: 'pending',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: methodSummary.slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (storage === 'withdrawalRequests') {
        batch.set(
          doc(db, 'withdrawalRequests', requestId),
          stripUndefined({
            id: requestId,
            referenceId: ref,
            transactionId: txnId,
            userId: uid,
            userName: safeUserName,
            userEmail: safeUserEmail,
            userPhone: (user.phone ?? '').slice(0, 32),
            userIp: (primaryAdminUser?.ipAddress ?? '').slice(0, 64),
            userLocation: (primaryAdminUser?.locationLabel ?? '').slice(0, 160),
            amount: withdrawAmount,
            paymentMethodId: safeMethodId,
            methodKind: primaryMethod.kind,
            methodLabel: safeMethodLabel,
            methodIdentifier: safeMethodIdentifier,
            methodProvider: safeMethodProvider,
            status: 'pending',
            submittedAt: submittedAt.slice(0, 64),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        const numericUtr = String(Date.now())
          .replace(/\D/g, '')
          .slice(-12)
          .padStart(12, '9');
        batch.set(
          doc(db, 'orderRequests', requestId),
          stripUndefined({
            id: requestId,
            referenceId: ref,
            transactionId: txnId,
            userId: uid,
            userName: safeUserName,
            userEmail: safeUserEmail,
            userPhone: (user.phone ?? '').slice(0, 32),
            userIp: (primaryAdminUser?.ipAddress ?? '').slice(0, 64),
            userLocation: (primaryAdminUser?.locationLabel ?? '').slice(0, 160),
            order: {
              id: requestId,
              orderCode: ref.slice(0, 40),
              orderType: 'INR',
              planId: safeMethodId,
              planName: safeMethodLabel,
              shortName: primaryMethod.kind,
              category: 'WITHDRAWAL',
              side: 'SELL',
              amount: withdrawAmount,
              platformFeeInr: 0,
              totalPayableInr: withdrawAmount,
              roiPct: 0,
              traderHandle: safeMethodProvider,
              ageSeconds: 0,
            },
            upiAppName: safeMethodProvider,
            poolUpiVpa: safeMethodIdentifier,
            poolBankName: safeMethodLabel,
            utr: numericUtr,
            receiptFileName: 'PRIMARY_WITHDRAWAL',
            status: 'pending',
            submittedAt: submittedAt.slice(0, 64),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Withdrawal Initiated (${ref})`,
        message: `₹${withdrawAmount.toLocaleString('en-IN')} payout to ${methodSummary} is auto-processing.`.slice(
          0,
          500
        ),
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    };

    try {
      if (withdrawalRulesReadyRef.current) {
        try {
          await commitWithdrawalBatch('withdrawalRequests');
          return;
        } catch (primaryErr) {
          if (isPermissionDeniedError(primaryErr)) {
            withdrawalRulesReadyRef.current = false;
            await commitWithdrawalBatch('orderRequests');
            return;
          }
          throw primaryErr;
        }
      } else {
        await commitWithdrawalBatch('orderRequests');
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'withdraw',
          title: 'Firestore Rules Update Needed',
          subtitle: 'Withdrawal rules not yet live on project',
          amount: withdrawAmount,
          referenceId: ref,
          timestamp,
          paymentMethod: methodSummary,
          errorReason:
            'Deploy the updated firestore.rules on Firebase project named-reactor-clvvl from owner account ima665931@gmail.com (firebase deploy --only firestore:rules).',
        });
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `withdrawalRequests/${requestId}`);
    }
  };

  const handleTransfer = async (
    amount: number,
    recipient: VerifiedBroPayRecipient,
    note: string
  ) => {
    setWalletModalKind(null);
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();

    if (primaryAdminUser?.accountStatus !== 'active' || primaryAdminUser?.walletFrozen) {
      setStatusResult({
        success: false,
        status: 'failed',
        actionType: 'transfer',
        title: 'Transfer Blocked',
        subtitle: 'Account Restriction Active',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
        errorReason:
          primaryAdminUser?.statusReason ||
          'Transfers are temporarily disabled while your wallet is frozen or restricted.',
      });
      return;
    }

    const guard = validateP2PRecipientForTransfer({
      currentUserId: uid,
      verifiedRecipient: recipient,
    });
    if (!guard.ok) {
      setStatusResult({
        success: false,
        status: 'failed',
        actionType: 'transfer',
        title: 'Security Check Failed',
        subtitle: 'Invalid BroPay Recipient',
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
        errorReason: guard.error,
      });
      return;
    }

    const nextBalance = Math.max(0, Math.round((walletBalance - amount) * 100) / 100);
    const transferId = makeDocId('p2p');
    const senderTxnId = makeDocId('txn');

    try {
      const batch = writeBatch(db);
      // 1. P2P transfer audit record (shared ID used for recipient credit + txn + notif rules)
      batch.set(
        doc(db, 'p2pTransfers', transferId),
        stripUndefined({
          id: transferId,
          referenceId: ref,
          senderId: uid,
          senderName: user.name.slice(0, 120),
          senderHandle: user.upiId.slice(0, 120),
          recipientId: recipient.userId,
          recipientName: recipient.displayName.slice(0, 120),
          recipientHandle: recipient.handleLabel.slice(0, 120),
          amount,
          note: note ? note.slice(0, 300) : undefined,
          status: 'completed',
          timestamp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // 2. Debit sender wallet & create sender transaction
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(
        doc(db, 'users', uid, 'transactions', senderTxnId),
        stripUndefined({
          id: senderTxnId,
          userId: uid,
          referenceId: ref,
          title: `Transfer to ${recipient.displayName}`.slice(0, 160),
          subtitle: `BroPay P2P · ${recipient.handleLabel}`.slice(0, 200),
          type: 'transfer',
          amount: -amount,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Wallet',
          counterparty: recipient.handleLabel.slice(0, 160),
          note: note ? note.slice(0, 300) : undefined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // 3. Atomically credit verified BroPay recipient wallet, transaction, and notification
      batch.update(doc(db, 'users', recipient.userId), {
        walletBalanceInr: increment(amount),
        lastP2pRef: transferId,
        updatedAt: serverTimestamp(),
      });
      batch.set(
        doc(db, 'users', recipient.userId, 'transactions', transferId),
        stripUndefined({
          id: transferId,
          userId: recipient.userId,
          referenceId: ref,
          title: `Received from ${user.name}`.slice(0, 160),
          subtitle: `Instant BroPay P2P · ${user.upiId}`.slice(0, 200),
          type: 'deposit',
          amount,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Wallet',
          counterparty: user.upiId.slice(0, 160),
          note: note ? note.slice(0, 300) : undefined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      batch.set(doc(db, 'users', recipient.userId, 'notifications', transferId), {
        id: transferId,
        userId: recipient.userId,
        title: `Received ₹${amount.toLocaleString('en-IN')} from ${user.name}`.slice(0, 160),
        message: `Instant P2P transfer (${ref}) credited to your BroPay Wallet.`.slice(0, 500),
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setStatusResult({
        success: true,
        status: 'success',
        actionType: 'transfer',
        title: 'Transfer Complete',
        subtitle: `Sent to ${recipient.displayName} (${recipient.handleLabel})`,
        amount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'transfer',
          title: 'Firestore Rules Update Needed',
          subtitle: 'P2P transfer rules not yet live on project',
          amount,
          referenceId: ref,
          timestamp,
          paymentMethod: 'BroPay Wallet',
          errorReason:
            'Deploy the updated firestore.rules on Firebase project named-reactor-clvvl from owner account ima665931@gmail.com (firebase deploy --only firestore:rules).',
        });
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `p2pTransfers/${transferId}`);
    }
  };

  const handleConfirmInvestment = async (
    plan: InvestmentPlan,
    baseAmount: number,
    totalPayableInr: number
  ) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const feePaid = Math.round((totalPayableInr - baseAmount) * 100) / 100;
    const nextBalance = Math.max(0, Math.round((walletBalance - totalPayableInr) * 100) / 100);
    const existingHolding = holdings.find((h) => h.planId === plan.id);
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });

      if (existingHolding) {
        batch.update(doc(db, 'users', uid, 'holdings', existingHolding.id), {
          investedAmount: Math.round((existingHolding.investedAmount + baseAmount) * 100) / 100,
          currentValue: Math.round((existingHolding.currentValue + baseAmount) * 100) / 100,
          updatedAt: serverTimestamp(),
        });
      } else {
        const holdId = makeDocId('hold');
        batch.set(doc(db, 'users', uid, 'holdings', holdId), {
          id: holdId,
          userId: uid,
          planId: plan.id,
          planName: plan.name,
          category: plan.category,
          investedAmount: baseAmount,
          currentValue: baseAmount,
          roiPct: plan.roiPct,
          startDate: formatTodayDateLabel(),
          maturityDate: `${plan.durationMonths}M Term`,
          dayChangeAmount: 0,
          risk: plan.risk,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: plan.name,
        subtitle: 'INR Order Purchase',
        type: 'invest',
        amount: -totalPayableInr,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet',
        note: `Base ₹${baseAmount.toLocaleString('en-IN')} + 3.7% fee (₹${feePaid.toFixed(2)})`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Invested in ${plan.shortName}`,
        message: `₹${baseAmount.toLocaleString('en-IN')} allocated (+ ₹${feePaid.toFixed(2)} platform fee).`,
        timeAgo: timestamp,
        category: 'investment',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setStatusResult({
        success: true,
        actionType: 'invest',
        title: 'INR Order Confirmed',
        subtitle: `${plan.name} (incl. 3.7% fee)`,
        amount: totalPayableInr,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet (INR)',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleConfirmUsdtBuy = async (input: {
    usdtQty: number;
    marketRateInr: number;
    buyRateInr: number;
    subtotalInr: number;
    platformFeeInr: number;
    totalPayableInr: number;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const marketValueInr = Math.round(input.usdtQty * input.marketRateInr * 100) / 100;
    const nextBalance = Math.max(0, Math.round((walletBalance - input.totalPayableInr) * 100) / 100);
    const nextUsdt = Math.round((usdtBalance + input.usdtQty) * 100) / 100;
    const existingHolding = holdings.find((h) => h.planId === 'plan-usdt-buy');
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        usdtBalance: nextUsdt,
        updatedAt: serverTimestamp(),
      });

      if (existingHolding) {
        batch.update(doc(db, 'users', uid, 'holdings', existingHolding.id), {
          investedAmount: Math.round((existingHolding.investedAmount + input.subtotalInr) * 100) / 100,
          currentValue: Math.round((existingHolding.currentValue + marketValueInr) * 100) / 100,
          units: Math.round(((existingHolding.units ?? 0) + input.usdtQty) * 100) / 100,
          updatedAt: serverTimestamp(),
        });
      } else {
        const holdId = makeDocId('hold-usdt');
        batch.set(doc(db, 'users', uid, 'holdings', holdId), {
          id: holdId,
          userId: uid,
          planId: 'plan-usdt-buy',
          planName: 'USDT Vault (₹3/USDT Off)',
          category: 'USDT',
          investedAmount: input.subtotalInr,
          currentValue: marketValueInr,
          roiPct: 3.57,
          startDate: formatTodayDateLabel(),
          maturityDate: 'Instant Liquidity',
          dayChangeAmount: Math.round((marketValueInr - input.subtotalInr) * 100) / 100,
          risk: 'Low',
          units: input.usdtQty,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: `Bought ${input.usdtQty} USDT @ ₹${input.buyRateInr.toFixed(2)}`,
        subtitle: 'USDT Buy (₹3 Off Market · Paid in INR)',
        type: 'invest',
        amount: -input.totalPayableInr,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet (INR)',
        note: `Market ₹${input.marketRateInr.toFixed(2)} · 3.7% fee ₹${input.platformFeeInr.toFixed(2)}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Bought ${input.usdtQty} USDT`,
        message: `Paid ₹${input.totalPayableInr.toLocaleString('en-IN')} INR (₹${input.buyRateInr.toFixed(2)}/USDT + 3.7% fee).`,
        timeAgo: timestamp,
        category: 'investment',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setStatusResult({
        success: true,
        actionType: 'invest',
        title: 'USDT Order Confirmed',
        subtitle: `${input.usdtQty} USDT @ ₹${input.buyRateInr.toFixed(2)}/USDT (₹3 below market)`,
        amount: input.totalPayableInr,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet (INR)',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleCompleteCaughtOrder = async (payload: CaughtOrderCompletionPayload) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const {
      order,
      upiAppName,
      poolUpiVpa,
      poolBankName,
      utr,
      receiptFileName,
      receiptDataUrl,
    } = payload;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const requestId = makeDocId('adm-ord');
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    const isUsdt = order.orderType === 'USDT';
    const qty = order.usdtQty ?? 0;
    const buyRate = order.usdtBuyRateInr ?? 84;
    const matchedPlan = plans.find((p) => p.id === order.planId) ?? plans[0];

    const safeReceiptUrl =
      receiptDataUrl && receiptDataUrl.length <= MAX_RECEIPT_DATA_URL_CHARS
        ? receiptDataUrl
        : undefined;

    try {
      const batch = writeBatch(db);

      // Must create pending transaction + orderRequest together for existsAfter() security rule
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: isUsdt
          ? `Buy ${qty} USDT @ ₹${buyRate.toFixed(2)}`
          : matchedPlan.name,
        subtitle: `${upiAppName} UPI · UTR ${utr} · Auto-Verifying`,
        type: 'invest',
        amount: -order.totalPayableInr,
        status: 'pending',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: `${upiAppName} (${poolBankName})`,
        note: `UTR: ${utr} · Receipt: ${receiptFileName} · Automated Verification`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(
        doc(db, 'orderRequests', requestId),
        stripUndefined({
          id: requestId,
          referenceId: ref,
          transactionId: txnId,
          userId: uid,
          userName: user.name,
          userEmail: user.email,
          userPhone: user.phone ?? '',
          userIp: primaryAdminUser?.ipAddress ?? '',
          userLocation: primaryAdminUser?.locationLabel ?? '',
          order: sanitizeOrderForFirestore(order),
          upiAppName,
          poolUpiVpa,
          poolBankName,
          utr,
          receiptFileName,
          receiptDataUrl: safeReceiptUrl,
          status: 'pending',
          submittedAt: `${formatTodayDateLabel()} · ${timestamp}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Order Submitted (${order.orderCode})`,
        message: `UTR ${utr} queued for automated verification.`,
        timeAgo: timestamp,
        category: 'investment',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setStatusResult({
        success: true,
        status: 'pending',
        actionType: 'invest',
        title: 'Order Submitted · Auto-Verifying',
        subtitle: `${order.orderCode} · UTR ${utr} queued for instant settlement`,
        amount: order.totalPayableInr,
        referenceId: ref,
        timestamp,
        paymentMethod: `${upiAppName} · ${poolBankName}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orderRequests/${requestId}`);
    }
  };

  const appendAudit = async (action: string, target: string) => {
    if (!isAdmin) return;
    const logId = makeDocId('aud');
    try {
      await setDoc(doc(db, 'auditLogs', logId), {
        id: logId,
        actor: firebaseUser?.email || 'Super Admin',
        action: action.slice(0, 300),
        target: target.slice(0, 160),
        timestamp: `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
    }
  };

  const handleAdminOrderDecision = async (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ) => {
    if (!isAdmin) return;
    const target = adminOrders.find((o) => o.id === requestId);
    if (!target || target.status !== 'pending') return;

    const timestamp = formatTimeNowLabel();
    const reviewedAt = `${formatTodayDateLabel()} · ${timestamp}`;

    try {
      const batch = writeBatch(db);

      // 1. Update orderRequest status
      batch.update(
        doc(db, 'orderRequests', requestId),
        stripUndefined({
          status: decision,
          reviewedAt,
          rejectionReason:
            decision === 'rejected'
              ? (rejectionReason?.trim() || 'Automated verification failed').slice(0, 300)
              : undefined,
          updatedAt: serverTimestamp(),
        })
      );

      // 2. Locate target user's pending transaction
      let txnIdToUpdate = target.transactionId;
      if (!txnIdToUpdate) {
        const txnQuery = await getDocs(
          query(
            collection(db, 'users', target.userId, 'transactions'),
            where('referenceId', '==', target.referenceId)
          )
        );
        txnIdToUpdate = txnQuery.docs[0]?.id;
      }

      if (txnIdToUpdate) {
        batch.update(
          doc(db, 'users', target.userId, 'transactions', txnIdToUpdate),
          stripUndefined({
            status: decision === 'accepted' ? 'completed' : 'failed',
            subtitle:
              decision === 'accepted'
                ? `${target.upiAppName} UPI · UTR ${target.utr} · Approved`
                : `${target.upiAppName} UPI · UTR ${target.utr} · Rejected`,
            note:
              decision === 'rejected'
                ? (rejectionReason?.trim() || 'UTR verification declined').slice(0, 300)
                : undefined,
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (decision === 'accepted') {
        // 3. Update pool UPI stats if present in Firestore
        const poolAccount = upiPool.find((p) => p.vpa === target.poolUpiVpa);
        if (poolAccount) {
          const poolSnap = await getDoc(doc(db, 'upiPool', poolAccount.id));
          if (poolSnap.exists()) {
            batch.update(doc(db, 'upiPool', poolAccount.id), {
              collectedInr:
                Math.round(
                  (poolAccount.collectedInr + target.order.totalPayableInr) * 100
                ) / 100,
              txnCount: poolAccount.txnCount + 1,
              updatedAt: serverTimestamp(),
            });
          }
        }

        // 4. Load target user doc for accurate balances & firstBuyClaimed state
        const targetUserSnap = await getDoc(doc(db, 'users', target.userId));
        const targetUserData = targetUserSnap.exists() ? targetUserSnap.data() : null;
        const currentWallet = Number(targetUserData?.walletBalanceInr ?? 0);
        const currentUsdt = Number(targetUserData?.usdtBalance ?? 0);
        const alreadyClaimedFirstBuy = Boolean(targetUserData?.firstBuyClaimed);

        const tradingReward = Math.round(target.order.amount * 0.037 * 100) / 100;
        const firstBuyBonus = alreadyClaimedFirstBuy ? 0 : 50;
        const totalBonusCredit = Math.round((tradingReward + firstBuyBonus) * 100) / 100;

        let nextUsdt = currentUsdt;
        const targetHoldingsSnap = await getDocs(
          collection(db, 'users', target.userId, 'holdings')
        );

        if (target.order.orderType === 'USDT') {
          const qty = target.order.usdtQty ?? 0;
          const marketRate = target.order.usdtMarketRateInr ?? 87;
          const marketValueInr = Math.round(qty * marketRate * 100) / 100;
          nextUsdt = Math.round((currentUsdt + qty) * 100) / 100;

          const existingUsdtHolding = targetHoldingsSnap.docs.find(
            (d) => d.data().planId === 'plan-usdt-buy'
          );
          if (existingUsdtHolding) {
            const hd = existingUsdtHolding.data();
            batch.update(existingUsdtHolding.ref, {
              investedAmount:
                Math.round((Number(hd.investedAmount ?? 0) + target.order.amount) * 100) /
                100,
              currentValue:
                Math.round((Number(hd.currentValue ?? 0) + marketValueInr) * 100) / 100,
              units: Math.round((Number(hd.units ?? 0) + qty) * 100) / 100,
              updatedAt: serverTimestamp(),
            });
          } else {
            const holdId = makeDocId('hold-usdt');
            batch.set(doc(db, 'users', target.userId, 'holdings', holdId), {
              id: holdId,
              userId: target.userId,
              planId: 'plan-usdt-buy',
              planName: 'USDT Vault (₹3/USDT Off)',
              category: 'USDT',
              investedAmount: target.order.amount,
              currentValue: marketValueInr,
              roiPct: 3.57,
              startDate: formatTodayDateLabel(),
              maturityDate: 'Instant Liquidity',
              dayChangeAmount:
                Math.round((marketValueInr - target.order.amount) * 100) / 100,
              risk: 'Low',
              units: qty,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          const matchedPlan =
            plans.find((p) => p.id === target.order.planId) ?? plans[0];
          const existingPlanHolding = targetHoldingsSnap.docs.find(
            (d) => d.data().planId === matchedPlan.id
          );
          if (existingPlanHolding) {
            const hd = existingPlanHolding.data();
            batch.update(existingPlanHolding.ref, {
              investedAmount:
                Math.round((Number(hd.investedAmount ?? 0) + target.order.amount) * 100) /
                100,
              currentValue:
                Math.round((Number(hd.currentValue ?? 0) + target.order.amount) * 100) /
                100,
              updatedAt: serverTimestamp(),
            });
          } else {
            const holdId = makeDocId('hold');
            batch.set(doc(db, 'users', target.userId, 'holdings', holdId), {
              id: holdId,
              userId: target.userId,
              planId: matchedPlan.id,
              planName: matchedPlan.name,
              category: matchedPlan.category,
              investedAmount: target.order.amount,
              currentValue: target.order.amount,
              roiPct: matchedPlan.roiPct,
              startDate: formatTodayDateLabel(),
              maturityDate: `${matchedPlan.durationMonths}M Term`,
              dayChangeAmount: 0,
              risk: matchedPlan.risk,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }

        if (targetUserSnap.exists()) {
          batch.update(doc(db, 'users', target.userId), {
            walletBalanceInr: Math.round((currentWallet + totalBonusCredit) * 100) / 100,
            usdtBalance: nextUsdt,
            firstBuyClaimed: true,
            updatedAt: serverTimestamp(),
          });
        }

        if (firstBuyBonus > 0) {
          const firstRewId = makeDocId('rew-first');
          batch.set(doc(db, 'users', target.userId, 'rewards', firstRewId), {
            id: firstRewId,
            userId: target.userId,
            title: 'First Buy Reward',
            category: 'First Buy',
            amountInr: 50,
            timestamp: `Today · ${timestamp}`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (tradingReward > 0) {
          const trdRewId = makeDocId('rew-trd');
          batch.set(doc(db, 'users', target.userId, 'rewards', trdRewId), {
            id: trdRewId,
            userId: target.userId,
            title: `3.7% Order Reward (${target.order.orderCode})`,
            category: 'Trading Reward',
            amountInr: tradingReward,
            timestamp: `Today · ${timestamp}`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const notifId = makeDocId('notif');
        batch.set(doc(db, 'users', target.userId, 'notifications', notifId), {
          id: notifId,
          userId: target.userId,
          title: `Order Approved (${target.order.orderCode})`,
          message: `UTR ${target.utr} verified automatically. Asset credited.`,
          timeAgo: timestamp,
          category: 'investment',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const logId = makeDocId('aud');
        batch.set(doc(db, 'auditLogs', logId), {
          id: logId,
          actor: firebaseUser?.email || 'Super Admin',
          action: `Accepted ${target.order.orderCode} (UTR ${target.utr}) via ${target.poolUpiVpa}`.slice(0, 300),
          target: target.userName.slice(0, 160),
          timestamp: reviewedAt,
          createdAt: serverTimestamp(),
        });
      } else {
        const notifId = makeDocId('notif');
        batch.set(doc(db, 'users', target.userId, 'notifications', notifId), {
          id: notifId,
          userId: target.userId,
          title: `Order Rejected (${target.order.orderCode})`,
          message: (rejectionReason || 'Automated UTR verification declined.').slice(0, 500),
          timeAgo: timestamp,
          category: 'security',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const logId = makeDocId('aud');
        batch.set(doc(db, 'auditLogs', logId), {
          id: logId,
          actor: firebaseUser?.email || 'Super Admin',
          action: `Rejected ${target.order.orderCode} (UTR ${target.utr}): ${rejectionReason || 'Declined'}`.slice(0, 300),
          target: target.userName.slice(0, 160),
          timestamp: reviewedAt,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orderRequests/${requestId}`);
    }
  };

  const handleAdminWithdrawalDecision = async (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ) => {
    if (!isAdmin) return;
    const target = adminWithdrawals.find((w) => w.id === requestId);
    if (!target || target.status !== 'pending') return;

    const timestamp = formatTimeNowLabel();
    const reviewedAt = `${formatTodayDateLabel()} · ${timestamp}`;
    const safeReason = (
      rejectionReason?.trim() || 'Payout failed: Primary method verification mismatch'
    ).slice(0, 300);

    const targetCollection =
      target.storageCollection === 'orderRequests'
        ? 'orderRequests'
        : 'withdrawalRequests';

    try {
      const batch = writeBatch(db);

      batch.update(
        doc(db, targetCollection, requestId),
        stripUndefined({
          status: decision,
          reviewedAt,
          rejectionReason: decision === 'rejected' ? safeReason : undefined,
          updatedAt: serverTimestamp(),
        })
      );

      let txnIdToUpdate = target.transactionId;
      if (!txnIdToUpdate) {
        const txnQuery = await getDocs(
          query(
            collection(db, 'users', target.userId, 'transactions'),
            where('referenceId', '==', target.referenceId)
          )
        );
        txnIdToUpdate = txnQuery.docs[0]?.id;
      }

      if (txnIdToUpdate) {
        batch.update(
          doc(db, 'users', target.userId, 'transactions', txnIdToUpdate),
          stripUndefined({
            status: decision === 'accepted' ? 'completed' : 'failed',
            subtitle:
              decision === 'accepted'
                ? `${target.methodIdentifier} · Settled Automatically`.slice(0, 200)
                : `${target.methodIdentifier} · Failed & Refunded`.slice(0, 200),
            note: decision === 'rejected' ? safeReason : undefined,
            updatedAt: serverTimestamp(),
          })
        );
      }

      if (decision === 'rejected') {
        const targetUserSnap = await getDoc(doc(db, 'users', target.userId));
        if (targetUserSnap.exists()) {
          const currentWallet = Number(targetUserSnap.data()?.walletBalanceInr ?? 0);
          batch.update(doc(db, 'users', target.userId), {
            walletBalanceInr: Math.round((currentWallet + target.amount) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const notifId = makeDocId('notif');
      batch.set(doc(db, 'users', target.userId, 'notifications', notifId), {
        id: notifId,
        userId: target.userId,
        title:
          decision === 'accepted'
            ? `Withdrawal Successful (${target.referenceId})`
            : `Withdrawal Failed (${target.referenceId})`,
        message:
          decision === 'accepted'
            ? `₹${target.amount.toLocaleString('en-IN')} settled to ${target.methodLabel} (${target.methodIdentifier}).`.slice(
                0,
                500
              )
            : `${safeReason} · ₹${target.amount.toLocaleString('en-IN')} refunded to wallet.`.slice(
                0,
                500
              ),
        timeAgo: timestamp,
        category: decision === 'accepted' ? 'wallet' : 'security',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const logId = makeDocId('aud');
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actor: firebaseUser?.email || 'Super Admin',
        action:
          decision === 'accepted'
            ? `Approved withdrawal ${target.referenceId} (₹${target.amount}) → ${target.methodIdentifier}`.slice(
                0,
                300
              )
            : `Rejected withdrawal ${target.referenceId} (₹${target.amount}): ${safeReason}`.slice(
                0,
                300
              ),
        target: target.userName.slice(0, 160),
        timestamp: reviewedAt,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'withdraw',
          title: 'Firestore Rules Update Needed',
          subtitle: 'Withdrawal rules not yet live on project',
          amount: target.amount,
          referenceId: target.referenceId,
          timestamp,
          paymentMethod: `${target.methodLabel} (${target.methodIdentifier})`,
          errorReason:
            'Deploy the updated firestore.rules on Firebase project named-reactor-clvvl from owner account ima665931@gmail.com (firebase deploy --only firestore:rules).',
        });
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `withdrawalRequests/${requestId}`);
    }
  };

  const handleAdminUpdateUser = async (
    userId: string,
    updates: Partial<AdminUserRecord>,
    auditAction: string
  ) => {
    if (!isAdmin) return;
    const targetUser = adminUsers.find((u) => u.id === userId);
    const firestoreUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'isPrimarySessionUser') continue;
      if (value === undefined) {
        if (key === 'statusReason') {
          firestoreUpdates[key] = deleteField();
        }
      } else {
        firestoreUpdates[key] = value;
      }
    }

    try {
      await updateDoc(doc(db, 'users', userId), firestoreUpdates);
      await appendAudit(auditAction, updates.name ?? targetUser?.name ?? userId);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleAdminAdjustUserWallet = async (
    userId: string,
    mode: 'credit' | 'debit' | 'set',
    amountInr: number,
    note: string
  ) => {
    if (!isAdmin) return;
    const targetUser = adminUsers.find((u) => u.id === userId);
    if (!targetUser) return;
    const result = applyWalletAdjustment({
      currentBalance: targetUser.walletBalanceInr,
      mode,
      amount: amountInr,
    });
    if (!result.ok) return;

    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');
    const logId = makeDocId('aud');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', userId), {
        walletBalanceInr: result.nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', userId, 'transactions', txnId), {
        id: txnId,
        userId,
        referenceId: ref,
        title:
          result.delta >= 0
            ? 'BroPay Treasury Credit'
            : 'BroPay Balance Adjustment',
        subtitle: (note || `Wallet ${mode}`).slice(0, 200),
        type: result.delta >= 0 ? 'deposit' : 'withdraw',
        amount: result.delta,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Treasury',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', userId, 'notifications', notifId), {
        id: notifId,
        userId,
        title: 'Wallet Balance Updated',
        message: `Balance adjusted to ₹${result.nextBalance.toLocaleString('en-IN')}.`,
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actor: firebaseUser?.email || 'Super Admin',
        action: `Wallet ${mode} ₹${amountInr.toLocaleString('en-IN')} → ₹${result.nextBalance.toLocaleString('en-IN')}`,
        target: targetUser.name,
        timestamp: `${formatTodayDateLabel()} · ${timestamp}`,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
    }
  };

  const handleAdminAdjustUserUsdt = async (userId: string, deltaUsdt: number) => {
    if (!isAdmin) return;
    const targetUser = adminUsers.find((u) => u.id === userId);
    if (!targetUser) return;
    const nextUsdt = Math.max(
      0,
      Math.round((targetUser.usdtBalance + deltaUsdt) * 100) / 100
    );

    try {
      await updateDoc(doc(db, 'users', userId), {
        usdtBalance: nextUsdt,
        updatedAt: serverTimestamp(),
      });
      await appendAudit(
        `Adjusted USDT balance by ${deltaUsdt} → ${nextUsdt} USDT`,
        targetUser.name
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleAddPoolUpi = async (input: {
    vpa: string;
    payeeName: string;
    bankName: string;
    dailyLimitInr: number;
  }) => {
    if (!isAdmin) return;
    const poolId = makeDocId('pool');
    const nextItem: PoolUpiAccount = {
      id: poolId,
      vpa: input.vpa,
      payeeName: input.payeeName,
      bankName: input.bankName,
      poolCode: `POOL-${String(upiPool.length + 1).padStart(2, '0')}`,
      active: true,
      dailyLimitInr: Math.max(1000, input.dailyLimitInr),
      collectedInr: 0,
      txnCount: 0,
    };
    try {
      await setDoc(doc(db, 'upiPool', poolId), {
        ...nextItem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await appendAudit(
        `Added pool UPI ${input.vpa} (${input.bankName})`,
        'UPI Treasury Pool'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `upiPool/${poolId}`);
    }
  };

  const handleTogglePoolUpi = async (poolId: string) => {
    if (!isAdmin) return;
    const found = upiPool.find((p) => p.id === poolId);
    if (!found) return;
    try {
      await updateDoc(doc(db, 'upiPool', poolId), {
        active: !found.active,
        updatedAt: serverTimestamp(),
      });
      await appendAudit(
        `${found.active ? 'Paused' : 'Enabled'} pool UPI ${found.vpa}`,
        'UPI Treasury Pool'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `upiPool/${poolId}`);
    }
  };

  const handleDeletePoolUpi = async (poolId: string) => {
    if (!isAdmin || upiPool.length <= 1) return;
    const found = upiPool.find((p) => p.id === poolId);
    try {
      await deleteDoc(doc(db, 'upiPool', poolId));
      if (found) {
        await appendAudit(`Removed pool UPI ${found.vpa}`, 'UPI Treasury Pool');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `upiPool/${poolId}`);
    }
  };

  const handleRedeemHolding = async (holding: ActiveInvestment) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const redeemValue = holding.currentValue;
    const nextBalance = Math.round((walletBalance + redeemValue) * 100) / 100;
    const timestamp = formatTimeNowLabel();
    const txnId = makeDocId('txn');

    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'holdings', holding.id));
      batch.update(doc(db, 'users', uid), {
        walletBalanceInr: nextBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: `Redeemed ${holding.planName}`,
        subtitle: 'Portfolio Redemption',
        type: 'returns',
        amount: redeemValue,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Wallet',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setStatusResult({
        success: true,
        actionType: 'redeem',
        title: 'Holding Redeemed',
        subtitle: `${holding.planName} credited to wallet`,
        amount: redeemValue,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/holdings/${holding.id}`);
    }
  };

  const handleAddPaymentMethod = async (method: Omit<PaymentMethod, 'id'>) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const pmId = makeDocId('pm');
    try {
      const batch = writeBatch(db);
      if (method.isPrimary) {
        for (const existing of paymentMethods) {
          if (existing.isPrimary) {
            batch.update(doc(db, 'users', uid, 'paymentMethods', existing.id), {
              isPrimary: false,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      batch.set(doc(db, 'users', uid, 'paymentMethods', pmId), {
        id: pmId,
        userId: uid,
        kind: method.kind,
        label: method.label.slice(0, 80),
        identifier: method.identifier.slice(0, 120),
        isPrimary: paymentMethods.length === 0 ? true : method.isPrimary,
        provider: method.provider.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      if (method.kind === 'upi') {
        const lookupEntries = buildUserLookupEntries({
          upiId: user.upiId,
          linkedUpis: [method.identifier],
        });
        for (const entry of lookupEntries) {
          if (!entry.lookupId.startsWith('lk_upi_')) continue;
          try {
            const lkRef = doc(db, 'recipientLookups', entry.lookupId);
            const lkSnap = await getDoc(lkRef);
            if (!lkSnap.exists()) {
              await setDoc(lkRef, {
                id: entry.lookupId,
                userId: uid,
                displayName: user.name,
                initials: user.initials,
                handleLabel: entry.handleLabel,
                matchType: 'upi',
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking lookup registration
          }
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/paymentMethods/${pmId}`);
    }
  };

  const handleSetPrimaryMethod = async (id: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      const batch = writeBatch(db);
      for (const pm of paymentMethods) {
        const shouldBePrimary = pm.id === id;
        if (pm.isPrimary !== shouldBePrimary) {
          batch.update(doc(db, 'users', uid, 'paymentMethods', pm.id), {
            isPrimary: shouldBePrimary,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/paymentMethods`);
    }
  };

  const handleInviteFriend = async (friendName: string, friendEmail: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const refId = makeDocId('ref');
    const notifId = makeDocId('notif');
    const timestamp = formatTimeNowLabel();
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'referrals', refId), {
        id: refId,
        userId: uid,
        friendName: friendName.slice(0, 120),
        friendEmail: friendEmail.slice(0, 160),
        status: 'invited',
        pointsAwarded: INVITE_BONUS_POINTS,
        createdAtLabel: `${formatTodayDateLabel()} · ${timestamp}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `Referral invite sent to ${friendName}`,
        message: `+${INVITE_BONUS_POINTS} bonus points credited. Earn +${JOIN_COMPLETION_BONUS_POINTS} more when they join!`,
        timeAgo: timestamp,
        category: 'promo',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/referrals/${refId}`);
    }
  };

  const handleCompleteReferralJoin = async (referralId: string) => {
    if (!isAdmin || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const found = referrals.find((r) => r.id === referralId);
    if (!found || found.status === 'joined') return;
    try {
      await updateDoc(doc(db, 'users', uid, 'referrals', referralId), {
        status: 'joined',
        pointsAwarded: found.pointsAwarded + JOIN_COMPLETION_BONUS_POINTS,
        updatedAt: serverTimestamp(),
      });
      await addNotification(
        `${found.friendName} joined BroPay!`,
        `+${JOIN_COMPLETION_BONUS_POINTS} referral completion bonus points added to your balance.`,
        'promo'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/referrals/${referralId}`);
    }
  };

  const handleRedeemReferralPoints = async () => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const summary = computeReferralSummary(referrals, redeemedPoints);
    if (summary.availablePoints < MIN_REDEEM_POINTS || summary.redeemableInr <= 0) {
      return;
    }
    const ref = generateTxnRef();
    const cash = summary.redeemableInr;
    const pts = summary.availablePoints;
    const timestamp = formatTimeNowLabel();
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        redeemedPoints: redeemedPoints + pts,
        walletBalanceInr: Math.round((walletBalance + cash) * 100) / 100,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: ref,
        title: 'Referral Bonus Redeemed',
        subtitle: `${pts} Bonus Points Converted`,
        type: 'returns',
        amount: cash,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Rewards',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `₹${cash.toLocaleString('en-IN')} Referral Cash Credited`,
        message: `Converted ${pts} BroPay bonus points (${ref}) to your wallet.`,
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleBindBot = async () => {
    if (!firebaseUser || botBound) return;
    const uid = firebaseUser.uid;
    const timestamp = formatTimeNowLabel();
    const rewId = makeDocId('rew-bot');
    const txnId = makeDocId('txn-bot');
    const notifId = makeDocId('notif');

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        botBound: true,
        walletBalanceInr: Math.round((walletBalance + 50) * 100) / 100,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'rewards', rewId), {
        id: rewId,
        userId: uid,
        title: 'BroPay Robot Binding Reward',
        category: 'Bind Bot',
        amountInr: 50,
        timestamp: `Today · ${timestamp}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'transactions', txnId), {
        id: txnId,
        userId: uid,
        referenceId: generateTxnRef(),
        title: 'BroPay Robot Bound',
        subtitle: 'Bind Bot Platform Reward',
        type: 'returns',
        amount: 50,
        status: 'completed',
        timestamp,
        dateLabel: 'Today',
        paymentMethod: 'BroPay Rewards',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: 'BroPay Robot Bound (+₹50)',
        message: '₹50 Bind Bot Reward credited directly to your BroPay balance.',
        timeAgo: timestamp,
        category: 'promo',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleJoinChannel = async () => {
    if (!firebaseUser || channelJoined) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid), {
        channelJoined: true,
        updatedAt: serverTimestamp(),
      });
      await addNotification(
        'Joined BroPay Official Channel',
        'Live market alerts, USDT rate drops, and payout notices enabled.',
        'promo'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleContactSupport = async (topic: string) => {
    await addNotification(
      'Support Ticket Created',
      `BroPay Support Desk received: "${topic.slice(0, 72)}"`,
      'security'
    );
  };

  const handleAddLinkedUpi = async (input: {
    upiId: string;
    holderName: string;
    provider: LinkedUpiAccount['provider'];
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const upiDocId = makeDocId('upi');
    const notifId = makeDocId('notif');
    const timestamp = formatTimeNowLabel();

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'linkedUpiAccounts', upiDocId), {
        id: upiDocId,
        userId: uid,
        upiId: input.upiId.slice(0, 120),
        holderName: input.holderName.slice(0, 120),
        provider: input.provider,
        isDefault: linkedUpiAccounts.length === 0,
        addedAt: formatTodayDateLabel(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', uid, 'notifications', notifId), {
        id: notifId,
        userId: uid,
        title: `UPI Account Linked (${input.provider})`,
        message: `${input.upiId} is ready for payouts & Sell Rewards.`,
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      try {
        const lookupEntries = buildUserLookupEntries({
          upiId: user.upiId,
          linkedUpis: [input.upiId],
        });
        for (const entry of lookupEntries) {
          if (!entry.lookupId.startsWith('lk_upi_')) continue;
          const lkRef = doc(db, 'recipientLookups', entry.lookupId);
          const lkSnap = await getDoc(lkRef);
          if (!lkSnap.exists()) {
            await setDoc(lkRef, {
              id: entry.lookupId,
              userId: uid,
              displayName: user.name,
              initials: user.initials,
              handleLabel: entry.handleLabel,
              matchType: 'upi',
              active: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch {
        // Non-blocking lookup registration
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `users/${uid}/linkedUpiAccounts/${upiDocId}`
      );
    }
  };

  const handleRemoveLinkedUpi = async (id: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const remaining = linkedUpiAccounts.filter((item) => item.id !== id);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'linkedUpiAccounts', id));
      if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
        batch.update(doc(db, 'users', uid, 'linkedUpiAccounts', remaining[0].id), {
          isDefault: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${uid}/linkedUpiAccounts/${id}`
      );
    }
  };

  const handleSetDefaultLinkedUpi = async (id: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      const batch = writeBatch(db);
      for (const item of linkedUpiAccounts) {
        const nextDefault = item.id === id;
        if (item.isDefault !== nextDefault) {
          batch.update(doc(db, 'users', uid, 'linkedUpiAccounts', item.id), {
            isDefault: nextDefault,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${uid}/linkedUpiAccounts`
      );
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'users', uid, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col items-center justify-center gap-4 px-6">
        <BroPayLogo size="lg" />
        <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        <p className="text-xs text-neutral-500">Connecting to BroPay...</p>
      </div>
    );
  }

  if (authStage !== 'app' || !firebaseUser) {
    return (
      <SplashAndOnboarding
        stage={authStage === 'app' ? 'auth' : authStage}
        onStageChange={(next) => {
          if (next === 'app') return;
          setAuthStage(next);
        }}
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
          void handleLogout();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-neutral-200 p-5 justify-between">
        <div className="space-y-8">
          <BroPayLogo size="md" />

          <nav aria-label="Main navigation" className="space-y-1.5">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !isAdminView && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setIsAdminView(false);
                    setWithdrawalViewOpen(false);
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setWithdrawalViewOpen(false);
                setIsAdminView((prev) => !prev);
              }}
              data-testid="sidebar-admin-panel-btn"
              className={`w-full min-h-[44px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                isAdminView
                  ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                  : 'bg-neutral-50 border-neutral-200 hover:border-amber-400 text-neutral-950'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 ${isAdminView ? 'text-[#0A0A0A]' : 'text-amber-600'}`}
                />
                <span>Admin Panel</span>
              </span>
              {totalPendingAdminCount > 0 && (
                <span
                  className={`font-mono font-extrabold text-[11px] tabular-nums ${
                    isAdminView ? 'text-[#0A0A0A]' : 'text-amber-700'
                  }`}
                >
                  {totalPendingAdminCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpoGuideOpen(true)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-700 hover:text-amber-700 flex items-center gap-2.5 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-amber-600" />
            <span>Expo Source &amp; APK</span>
          </button>

          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center gap-3">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-amber-300"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#FFD600] text-[#0A0A0A] font-bold text-xs flex items-center justify-center shrink-0">
                {user.initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-950 truncate">{user.name}</p>
              <p className="text-[11px] text-neutral-500 truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Compact Top Bar (<= 52px on mobile to keep sticky chrome < 15%) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <BroPayLogo size="sm" />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs text-neutral-500">
              {isAdmin && isAdminView
                ? 'BroPay Super Admin · Order Approvals, Users, Wallets & UPI Pool'
                : 'BroPay Command Center · All prices & payouts in INR'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setWithdrawalViewOpen(false);
                  setIsAdminView((prev) => !prev);
                }}
                aria-label="Toggle Admin Panel"
                data-testid="header-admin-panel-btn"
                className={`lg:hidden min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
                  isAdminView
                    ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                    : 'bg-neutral-50 border-neutral-200 text-amber-700'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
                {totalPendingAdminCount > 0 && (
                  <span className="font-mono">{totalPendingAdminCount}</span>
                )}
              </button>
            )}

            {settings.biometricLock && (
              <button
                type="button"
                onClick={handleLockVaultNow}
                aria-label="Lock wallet vault"
                title="Lock wallet vault"
                className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center gap-1.5 text-neutral-700 hover:text-amber-700 transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-semibold">Lock</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setExpoGuideOpen(true)}
              aria-label="Open Expo source and APK build guide"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-center text-amber-600"
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Open notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center gap-1.5 text-neutral-700 hover:text-amber-700 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 pb-20 lg:pb-8">
          {activeAlertBanner && (
            <div
              role="status"
              data-testid="triggered-alert-banner"
              className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-amber-800">
                    Price Alert Triggered · {activeAlertBanner.planName}
                  </p>
                  <p className="text-xs text-neutral-700 truncate mt-0.5">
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
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  View Notification
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAlertBanner(null)}
                  aria-label="Dismiss price alert banner"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-950 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {isAdmin && isAdminView ? (
            <AdminPanelScreen
              users={adminUsers}
              orders={adminOrders}
              withdrawals={adminWithdrawals}
              pool={upiPool}
              auditLog={auditLog}
              onOrderDecision={handleAdminOrderDecision}
              onWithdrawalDecision={handleAdminWithdrawalDecision}
              onUpdateUser={handleAdminUpdateUser}
              onAdjustUserWallet={handleAdminAdjustUserWallet}
              onAdjustUserUsdt={handleAdminAdjustUserUsdt}
              onAddPoolUpi={handleAddPoolUpi}
              onTogglePoolUpi={handleTogglePoolUpi}
              onDeletePoolUpi={handleDeletePoolUpi}
              onExitAdmin={() => setIsAdminView(false)}
            />
          ) : primaryAdminUser?.accountStatus === 'banned' ? (
            <section
              aria-label="Account suspended notice"
              data-testid="banned-account-screen"
              className="max-w-lg mx-auto mt-10 p-6 rounded-2xl bg-white border border-red-200 shadow-xs text-center space-y-4"
            >
              <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 mx-auto flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <h1 className="text-xl font-bold text-neutral-950">Account Restricted</h1>
              <p className="text-xs text-neutral-600">
                {primaryAdminUser.statusReason ||
                  'Access to BroPay wallet and order execution has been suspended.'}
              </p>
              <p className="text-xs font-mono text-neutral-500">
                Session IP: {primaryAdminUser.ipAddress} · {primaryAdminUser.locationLabel}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminView(true)}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Open Admin Panel to Manage / Unban
                </button>
              )}
            </section>
          ) : withdrawalViewOpen ? (
            <WithdrawalScreen
              walletBalance={walletBalance}
              maskBalances={maskBalances}
              accountStatus={primaryAdminUser?.accountStatus ?? 'active'}
              walletFrozen={primaryAdminUser?.walletFrozen ?? false}
              paymentMethods={paymentMethods}
              withdrawalRequests={adminWithdrawals.filter(
                (w) => w.userId === firebaseUser.uid
              )}
              onBack={() => setWithdrawalViewOpen(false)}
              onAddPaymentMethod={() => setWalletModalKind('add-method')}
              onSetPrimaryMethod={(methodId) => {
                void handleSetPrimaryMethod(methodId);
              }}
              onSubmitWithdrawalRequest={handleSubmitWithdrawalRequest}
              onMethodIssuePopup={(pm) => {
                setStatusResult({
                  success: false,
                  status: 'failed',
                  actionType: 'withdraw',
                  title: 'UPI & Cards Unavailable',
                  subtitle: 'Currently working only with Bank accounts',
                  amount: 0,
                  referenceId: generateTxnRef(),
                  timestamp: formatTimeNowLabel(),
                  paymentMethod: `${pm.label} (${pm.identifier}) · ${pm.provider}`,
                  errorReason:
                    'We are facing issues with UPI & Cards right now. Please try with a Bank Account.',
                });
              }}
            />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeScreen
                  user={user}
                  walletBalance={walletBalance}
                  maskBalances={maskBalances}
                  onToggleMask={() => setMaskBalances((m) => !m)}
                  portfolioSummary={portfolioSummary}
                  recentTransactions={transactions}
                  firstBuyClaimed={firstBuyClaimed}
                  botBound={botBound}
                  onOpenSellRewards={() => setSellRewardsOpen(true)}
                  onOpenServiceModal={() => setServiceModalOpen(true)}
                  onNavigateTab={handleNavigateTab}
                  onOpenWalletAction={handleOpenWalletAction}
                  onSelectTransaction={(txn) => setSelectedTransaction(txn)}
                />
              )}

              {activeTab === 'order' && (
                <OrderScreen
                  plans={plans}
                  activeInvestments={holdings}
                  priceAlerts={priceAlerts}
                  walletBalance={walletBalance}
                  usdtBalance={usdtBalance}
                  firstBuyClaimed={firstBuyClaimed}
                  upiPool={upiPool}
                  accountStatus={primaryAdminUser?.accountStatus ?? 'active'}
                  walletFrozen={primaryAdminUser?.walletFrozen ?? false}
                  initialPlanId={selectedPlanId}
                  onClearInitialPlan={() => setSelectedPlanId(null)}
                  onConfirmInvestment={handleConfirmInvestment}
                  onConfirmUsdtBuy={handleConfirmUsdtBuy}
                  onCompleteCaughtOrder={handleCompleteCaughtOrder}
                  onCreateAlert={handleCreateAlert}
                  onToggleAlertStatus={handleToggleAlertStatus}
                  onDeleteAlert={handleDeleteAlert}
                  onSimulateMarketMove={(bias) => handleSimulateMarketMove(bias)}
                  onNavigateTeam={() => setActiveTab('team')}
                />
              )}

              {activeTab === 'team' && (
                <TeamScreen
                  user={user}
                  isAdmin={isAdmin}
                  referralCode={referralCode}
                  referrals={referrals}
                  redeemedPoints={redeemedPoints}
                  onBack={() => setActiveTab('home')}
                  onInviteFriend={handleInviteFriend}
                  onCompleteReferralJoin={handleCompleteReferralJoin}
                  onRedeemPoints={handleRedeemReferralPoints}
                />
              )}

              {activeTab === 'wallet' && (
                <WalletScreen
                  key={`wallet-${walletSubTab}`}
                  walletBalance={walletBalance}
                  maskBalances={maskBalances}
                  transactions={transactions}
                  paymentMethods={paymentMethods}
                  withdrawalRequests={adminWithdrawals.filter(
                    (w) => w.userId === firebaseUser.uid
                  )}
                  linkedUpiAccounts={linkedUpiAccounts}
                  initialSubTab={walletSubTab}
                  onAddLinkedUpi={handleAddLinkedUpi}
                  onRemoveLinkedUpi={handleRemoveLinkedUpi}
                  onSetDefaultLinkedUpi={handleSetDefaultLinkedUpi}
                  onOpenWalletAction={handleOpenWalletAction}
                  onOpenReferrals={() => setActiveTab('team')}
                  onSelectTransaction={(txn) => setSelectedTransaction(txn)}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileScreen
                  user={user}
                  isAdmin={isAdmin}
                  walletBalance={walletBalance}
                  settings={settings}
                  biometricMethod={biometricMethod}
                  rewardHistory={rewardHistory}
                  transactions={transactions}
                  onChangeBiometricMethod={handleChangeBiometricMethod}
                  onLockVaultNow={handleLockVaultNow}
                  onUpdateSetting={handleToggleSetting}
                  onOpenServiceModal={() => setServiceModalOpen(true)}
                  onOpenOrderCheck={() => setOrderCheckOpen(true)}
                  onOpenAdminPanel={() => {
                    if (isAdmin) setIsAdminView(true);
                  }}
                  onOpenExpoGuide={() => setExpoGuideOpen(true)}
                  onLogout={() => {
                    void handleLogout();
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (64px height, total sticky <= 116px < 15% of 844px) */}
      <nav
        aria-label="Bottom tab navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-neutral-200 grid grid-cols-5 items-center"
      >
        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = !isAdminView && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIsAdminView(false);
                setWithdrawalViewOpen(false);
                setActiveTab(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className="h-full flex flex-col items-center justify-center gap-1 transition-colors"
            >
              <Icon
                className={`w-5 h-5 ${
                  isActive ? 'text-amber-600' : 'text-neutral-500'
                }`}
              />
              <span
                className={`text-[10px] font-semibold tracking-tight ${
                  isActive ? 'text-amber-700' : 'text-neutral-500'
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
          currentUserId={firebaseUser.uid}
          walletBalance={walletBalance}
          paymentMethods={paymentMethods}
          onClose={() => setWalletModalKind(null)}
          onVerifyRecipient={handleVerifyBroPayRecipient}
          onSubmitDeposit={(amt, methodLabel) => {
            void handleDeposit(amt, methodLabel);
          }}
          onSubmitWithdraw={(amt, methodLabel) => {
            void handleWithdraw(amt, methodLabel);
          }}
          onSubmitTransfer={(amt, recipient, note) => {
            void handleTransfer(amt, recipient, note);
          }}
          onAddPaymentMethod={(method) => {
            void handleAddPaymentMethod(method);
          }}
        />
      )}

      {notificationsOpen && (
        <NotificationsDrawer
          notifications={notifications}
          onMarkAllRead={() => {
            void handleMarkAllNotificationsRead();
          }}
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

      {sellRewardsOpen && (
        <SellRewardsModal
          gpayTodaySoldInr={0}
          gpayTotalSoldInr={0}
          paytmTodaySoldInr={0}
          paytmTotalSoldInr={0}
          rewardHistory={rewardHistory}
          onOpenUpiTab={() => {
            setSellRewardsOpen(false);
            setIsAdminView(false);
            setWalletSubTab('upi');
            setActiveTab('wallet');
          }}
          onClose={() => setSellRewardsOpen(false)}
        />
      )}

      {serviceModalOpen && (
        <ServiceBotModal
          botBound={botBound}
          channelJoined={channelJoined}
          onBindBot={() => {
            void handleBindBot();
          }}
          onJoinChannel={() => {
            void handleJoinChannel();
          }}
          onContactSupport={(topic) => {
            void handleContactSupport(topic);
          }}
          onClose={() => setServiceModalOpen(false)}
        />
      )}

      {orderCheckOpen && (
        <OrderCheckModal
          orders={adminOrders}
          onClose={() => setOrderCheckOpen(false)}
        />
      )}
    </div>
  );
}
