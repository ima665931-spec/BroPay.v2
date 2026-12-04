import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  History,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  BANNED_ACCOUNT_MESSAGE,
  RESTRICTED_ACCOUNT_MESSAGE,
  applyWalletAdjustment,
  buildBlockToggleUpdate,
  computeAdminStats,
  filterAdminUsers,
  validateNewPoolUpi,
  type AdminAuditEntry,
  type AdminOrderDecisionStatus,
  type AdminOrderRequest,
  type AdminUserRecord,
  type AdminWithdrawalRequest,
  type UserAccountStatus,
} from '../utils/admin';
import {
  GITHUB_RELEASES_PAGE_URL,
  PUBLIC_APK_DOWNLOAD_URL,
  PUBLIC_WEB_APP_URL,
  buildShareInviteMessage,
  formatApkSizeMb,
  getCurrentWebVersion,
  type AppUpdateCheckResult,
} from '../utils/appUpdate';
import { formatCurrency } from '../utils/finance';
import {
  ALL_USDT_NETWORKS,
  DEFAULT_ORDER_FEED_CONFIG,
  DEFAULT_USDT_BUY_RATE_INR,
  DEFAULT_USDT_MARKET_PRICE_INR,
  DEFAULT_USDT_SELL_RATE_INR,
  ORDER_COMMISSION_PCT,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  sanitizeOrderFeedConfig,
  type OrderFeedConfig,
  type UsdtNetwork,
} from '../utils/orders';
import type { PoolUpiAccount } from '../utils/upiCheckout';

type AdminTab =
  | 'orders'
  | 'withdrawals'
  | 'users'
  | 'notifications'
  | 'orderFeed'
  | 'pool'
  | 'appDistribution'
  | 'audit';

interface AdminPanelScreenProps {
  users: AdminUserRecord[];
  orders: AdminOrderRequest[];
  withdrawals: AdminWithdrawalRequest[];
  pool: PoolUpiAccount[];
  auditLog: AdminAuditEntry[];
  orderFeedConfig?: OrderFeedConfig;
  onOrderDecision: (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ) => void;
  onWithdrawalDecision: (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ) => void;
  onUpdateUser: (
    userId: string,
    updates: Partial<AdminUserRecord>,
    auditAction: string
  ) => void;
  onAdjustUserWallet: (
    userId: string,
    mode: 'credit' | 'debit' | 'set',
    amountInr: number,
    note: string
  ) => void;
  onAdjustUserUsdt: (userId: string, deltaUsdt: number) => void;
  onAddPoolUpi: (input: {
    vpa: string;
    payeeName: string;
    bankName: string;
    dailyLimitInr: number;
  }) => void;
  onTogglePoolUpi: (poolId: string) => void;
  onDeletePoolUpi: (poolId: string) => void;
  onSendNotification?: (input: {
    targetMode: 'all' | 'user';
    targetUserId?: string;
    category: 'wallet' | 'investment' | 'security' | 'promo';
    title: string;
    message: string;
  }) => Promise<void> | void;
  onSaveOrderFeedConfig?: (config: OrderFeedConfig) => Promise<void> | void;
  appUpdateInfo?: AppUpdateCheckResult | null;
  checkingAppUpdate?: boolean;
  onRefreshAppUpdate?: () => Promise<void> | void;
  onExitAdmin: () => void;
}

export const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({
  users,
  orders,
  withdrawals,
  pool,
  auditLog,
  orderFeedConfig,
  onOrderDecision,
  onWithdrawalDecision,
  onUpdateUser,
  onAdjustUserWallet,
  onAdjustUserUsdt,
  onAddPoolUpi,
  onTogglePoolUpi,
  onDeletePoolUpi,
  onSendNotification,
  onSaveOrderFeedConfig,
  appUpdateInfo,
  checkingAppUpdate = false,
  onRefreshAppUpdate,
  onExitAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };
  const [orderFilter, setOrderFilter] = useState<'all' | AdminOrderDecisionStatus>('all');
  const [orderCurrencyFilter, setOrderCurrencyFilter] = useState<'all' | 'INR' | 'USDT'>('all');
  const [withdrawFilter, setWithdrawFilter] = useState<'all' | AdminOrderDecisionStatus>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | UserAccountStatus>('all');

  // Modals
  const [rejectTarget, setRejectTarget] = useState<AdminOrderRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('UTR not matched in bank statement');
  const [withdrawRejectTarget, setWithdrawRejectTarget] =
    useState<AdminWithdrawalRequest | null>(null);
  const [withdrawRejectReason, setWithdrawRejectReason] = useState(
    'Payout failed: Primary bank / UPI verification mismatch'
  );
  const [receiptModalOrder, setReceiptModalOrder] = useState<AdminOrderRequest | null>(null);

  const [managedUserId, setManagedUserId] = useState<string | null>(null);
  const managedUser = useMemo(
    () => users.find((u) => u.id === managedUserId) ?? null,
    [users, managedUserId]
  );

  // User edit drawer local fields
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editUpiId, setEditUpiId] = useState('');
  const [editRisk, setEditRisk] = useState<AdminUserRecord['riskTier']>('Standard');
  const [editDailyCountLimit, setEditDailyCountLimit] = useState('');
  const [editDailyAmountLimit, setEditDailyAmountLimit] = useState('');
  const [editWithdrawalRuleNote, setEditWithdrawalRuleNote] = useState('');
  const [moderationReason, setModerationReason] = useState('');

  // Wallet adjustment form state
  const [walletMode, setWalletMode] = useState<'credit' | 'debit' | 'set'>('credit');
  const [walletAmountStr, setWalletAmountStr] = useState('5000');
  const [walletNote, setWalletNote] = useState('Admin treasury adjustment');
  const [walletAdjustError, setWalletAdjustError] = useState('');
  const [usdtDeltaStr, setUsdtDeltaStr] = useState('50');

  // Pool UPI form state
  const [newVpa, setNewVpa] = useState('');
  const [newPayeeName, setNewPayeeName] = useState('');
  const [newBankName, setNewBankName] = useState('');
  const [newDailyLimit, setNewDailyLimit] = useState('500000');
  const [poolFormError, setPoolFormError] = useState('');

  // Notifications composer state
  const [notifTargetMode, setNotifTargetMode] = useState<'all' | 'user'>('all');
  const [notifTargetUserId, setNotifTargetUserId] = useState('');
  const [notifCategory, setNotifCategory] = useState<
    'wallet' | 'investment' | 'security' | 'promo'
  >('promo');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifSending, setNotifSending] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState('');

  // Order Feed & Daily USDT Pricing settings state
  const effectiveFeedConfig = useMemo(
    () => sanitizeOrderFeedConfig(orderFeedConfig ?? DEFAULT_ORDER_FEED_CONFIG),
    [orderFeedConfig]
  );
  const [feedCountStr, setFeedCountStr] = useState(() =>
    String(effectiveFeedConfig.visibleOrderCount)
  );
  const [feedMinStr, setFeedMinStr] = useState(() =>
    String(effectiveFeedConfig.minOrderAmountInr)
  );
  const [feedMaxStr, setFeedMaxStr] = useState(() =>
    String(effectiveFeedConfig.maxOrderAmountInr)
  );
  const [feedPointDiscountEnabled, setFeedPointDiscountEnabled] = useState<boolean>(
    Boolean(effectiveFeedConfig.pointDiscountEnabled)
  );
  const [feedUsdtMarketStr, setFeedUsdtMarketStr] = useState(() =>
    String(effectiveFeedConfig.usdtMarketRateInr)
  );
  const [feedUsdtBuyStr, setFeedUsdtBuyStr] = useState(() =>
    String(effectiveFeedConfig.usdtBuyRateInr)
  );
  const [feedUsdtSellStr, setFeedUsdtSellStr] = useState(() =>
    String(effectiveFeedConfig.usdtSellRateInr)
  );
  const [feedUsdtOrdersEnabled, setFeedUsdtOrdersEnabled] = useState<boolean>(
    effectiveFeedConfig.usdtOrdersEnabled
  );
  const [feedMinUsdtStr, setFeedMinUsdtStr] = useState(() =>
    String(effectiveFeedConfig.minUsdtOrderQty)
  );
  const [feedMaxUsdtStr, setFeedMaxUsdtStr] = useState(() =>
    String(effectiveFeedConfig.maxUsdtOrderQty)
  );
  const [feedUsdtEnabledNetworks, setFeedUsdtEnabledNetworks] = useState<UsdtNetwork[]>(
    effectiveFeedConfig.usdtEnabledNetworks
  );
  const [feedSaving, setFeedSaving] = useState(false);
  const [feedFeedback, setFeedFeedback] = useState('');

  useEffect(() => {
    setFeedCountStr(String(effectiveFeedConfig.visibleOrderCount));
    setFeedMinStr(String(effectiveFeedConfig.minOrderAmountInr));
    setFeedMaxStr(String(effectiveFeedConfig.maxOrderAmountInr));
    setFeedPointDiscountEnabled(Boolean(effectiveFeedConfig.pointDiscountEnabled));
    setFeedUsdtMarketStr(String(effectiveFeedConfig.usdtMarketRateInr));
    setFeedUsdtBuyStr(String(effectiveFeedConfig.usdtBuyRateInr));
    setFeedUsdtSellStr(String(effectiveFeedConfig.usdtSellRateInr));
    setFeedUsdtOrdersEnabled(effectiveFeedConfig.usdtOrdersEnabled);
    setFeedMinUsdtStr(String(effectiveFeedConfig.minUsdtOrderQty));
    setFeedMaxUsdtStr(String(effectiveFeedConfig.maxUsdtOrderQty));
    setFeedUsdtEnabledNetworks(effectiveFeedConfig.usdtEnabledNetworks);
  }, [effectiveFeedConfig]);

  const stats = useMemo(
    () => computeAdminStats({ users, orders, withdrawals, pool }),
    [users, orders, withdrawals, pool]
  );

  const utrFrequency = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'rejected') continue;
      const key = o.utr.trim();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (orderCurrencyFilter !== 'all' && o.order.orderType !== orderCurrencyFilter) {
        return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderCurrencyFilter]);

  const filteredWithdrawals = useMemo(() => {
    if (withdrawFilter === 'all') return withdrawals;
    return withdrawals.filter((w) => w.status === withdrawFilter);
  }, [withdrawals, withdrawFilter]);

  const filteredUsers = useMemo(
    () => filterAdminUsers(users, userSearch, userStatusFilter),
    [users, userSearch, userStatusFilter]
  );

  const handleToggleBlockUser = (u: AdminUserRecord) => {
    const { updates, auditAction } = buildBlockToggleUpdate(u);
    onUpdateUser(u.id, updates, auditAction);
  };

  const openManageUser = (u: AdminUserRecord) => {
    setManagedUserId(u.id);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditPhone(u.phone);
    setEditUpiId(u.upiId);
    setEditRisk(u.riskTier);
    setEditDailyCountLimit(
      u.dailyWithdrawalCountLimit && u.dailyWithdrawalCountLimit > 0
        ? String(u.dailyWithdrawalCountLimit)
        : ''
    );
    setEditDailyAmountLimit(
      u.dailyWithdrawalAmountLimit && u.dailyWithdrawalAmountLimit > 0
        ? String(u.dailyWithdrawalAmountLimit)
        : ''
    );
    setEditWithdrawalRuleNote(u.withdrawalRuleNote ?? '');
    setModerationReason(u.statusReason ?? '');
    setWalletAmountStr('5000');
    setWalletAdjustError('');
  };

  const handleSaveUserProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    const initials = editName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
    const rawCount = Number(editDailyCountLimit);
    const parsedCount =
      editDailyCountLimit.trim() && Number.isFinite(rawCount) && rawCount > 0
        ? Math.min(100, Math.max(1, Math.round(rawCount)))
        : undefined;
    const rawAmt = Number(editDailyAmountLimit);
    const parsedAmt =
      editDailyAmountLimit.trim() && Number.isFinite(rawAmt) && rawAmt > 0
        ? Math.min(10000000, Math.max(100, Math.round(rawAmt)))
        : undefined;
    const cleanRuleNote = editWithdrawalRuleNote.trim() || undefined;
    onUpdateUser(
      managedUser.id,
      {
        name: editName.trim() || managedUser.name,
        email: editEmail.trim() || managedUser.email,
        initials: initials || managedUser.initials,
        phone: editPhone.trim() || managedUser.phone,
        upiId: editUpiId.trim() || managedUser.upiId,
        riskTier: editRisk,
        dailyWithdrawalCountLimit: parsedCount,
        dailyWithdrawalAmountLimit: parsedAmt,
        withdrawalRuleNote: cleanRuleNote,
      },
      parsedCount || parsedAmt || cleanRuleNote
        ? `Updated profile & withdrawal constraints (${parsedCount ? `${parsedCount}/day` : 'Unlimited count'}, ${parsedAmt ? `₹${parsedAmt.toLocaleString('en-IN')}` : 'Unlimited volume'})`
        : 'Updated profile (Unlimited withdrawals active)'
    );
  };

  const handleWalletSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    const amountNum = Number(walletAmountStr);
    const check = applyWalletAdjustment({
      currentBalance: managedUser.walletBalanceInr,
      mode: walletMode,
      amount: amountNum,
    });
    if (!check.ok) {
      setWalletAdjustError(check.error ?? 'Invalid amount');
      return;
    }
    setWalletAdjustError('');
    onAdjustUserWallet(managedUser.id, walletMode, amountNum, walletNote.trim());
  };

  const handleAddPoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewPoolUpi({
      vpa: newVpa,
      payeeName: newPayeeName,
      bankName: newBankName,
      existingPool: pool,
    });
    if (!validation.valid) {
      setPoolFormError(validation.error ?? 'Invalid UPI details.');
      return;
    }
    const limitNum = Math.max(50000, Number(newDailyLimit) || 500000);
    setPoolFormError('');
    onAddPoolUpi({
      vpa: newVpa.trim().toLowerCase(),
      payeeName: newPayeeName.trim(),
      bankName: newBankName.trim(),
      dailyLimitInr: limitNum,
    });
    setNewVpa('');
    setNewPayeeName('');
    setNewBankName('');
    setNewDailyLimit('500000');
  };

  const handleNotificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendNotification) return;
    const cleanTitle = notifTitle.trim();
    const cleanMessage = notifMessage.trim();
    if (!cleanTitle || !cleanMessage) {
      setNotifFeedback('Please provide both a notification title and message.');
      return;
    }
    const chosenUserId = notifTargetUserId || users[0]?.id;
    if (notifTargetMode === 'user' && !chosenUserId) {
      setNotifFeedback('Please select a target user.');
      return;
    }
    setNotifSending(true);
    setNotifFeedback('');
    try {
      await onSendNotification({
        targetMode: notifTargetMode,
        targetUserId: notifTargetMode === 'user' ? chosenUserId : undefined,
        category: notifCategory,
        title: cleanTitle,
        message: cleanMessage,
      });
      setNotifTitle('');
      setNotifMessage('');
      setNotifFeedback(
        notifTargetMode === 'all'
          ? `Broadcast notification sent to ${users.length} users.`
          : 'Targeted notification sent to user.'
      );
    } catch {
      setNotifFeedback('Failed to deliver notification. Please retry.');
    } finally {
      setNotifSending(false);
    }
  };

  const saveFeedSettings = async (overrides?: {
    pointDiscountEnabled?: boolean;
    usdtOrdersEnabled?: boolean;
    usdtEnabledNetworks?: UsdtNetwork[];
    successMessage?: string;
  }) => {
    if (!onSaveOrderFeedConfig) return;
    const countVal = Number(feedCountStr);
    const minVal = Number(feedMinStr);
    const maxVal = Number(feedMaxStr);
    const marketRateVal = Number(feedUsdtMarketStr);
    const buyRateVal = Number(feedUsdtBuyStr);
    const sellRateVal = Number(feedUsdtSellStr);
    const minUsdtVal = Number(feedMinUsdtStr);
    const maxUsdtVal = Number(feedMaxUsdtStr);
    if (
      !Number.isFinite(countVal) ||
      !Number.isFinite(minVal) ||
      !Number.isFinite(maxVal) ||
      countVal < 1 ||
      minVal < 100 ||
      maxVal < minVal
    ) {
      setFeedFeedback('Check values: min order must be >= ₹100 and <= max order.');
      return;
    }
    if (
      !Number.isFinite(marketRateVal) ||
      !Number.isFinite(buyRateVal) ||
      !Number.isFinite(sellRateVal) ||
      marketRateVal < 50 ||
      buyRateVal < 50 ||
      sellRateVal < 50 ||
      buyRateVal > marketRateVal ||
      buyRateVal > sellRateVal
    ) {
      setFeedFeedback(
        'Check USDT rates: Buy rate must be <= Market & Sell rate and >= ₹50/USDT.'
      );
      return;
    }
    if (
      !Number.isFinite(minUsdtVal) ||
      !Number.isFinite(maxUsdtVal) ||
      minUsdtVal < 1 ||
      maxUsdtVal < minUsdtVal ||
      maxUsdtVal > 100000
    ) {
      setFeedFeedback(
        'Check USDT order limits: Min USDT must be >= 1, Max USDT <= 100,000, and Min <= Max.'
      );
      return;
    }
    const nextPoint = overrides?.pointDiscountEnabled ?? feedPointDiscountEnabled;
    const nextUsdtEnabled = overrides?.usdtOrdersEnabled ?? feedUsdtOrdersEnabled;
    const nextUsdtNets = overrides?.usdtEnabledNetworks ?? feedUsdtEnabledNetworks;
    if (nextUsdtNets.length === 0) {
      setFeedFeedback('Select at least one USDT settlement network (TRC20, BEP20, or ERC20).');
      return;
    }
    const sanitized = sanitizeOrderFeedConfig({
      visibleOrderCount: countVal,
      minOrderAmountInr: minVal,
      maxOrderAmountInr: maxVal,
      pointDiscountEnabled: nextPoint,
      usdtMarketRateInr: marketRateVal,
      usdtBuyRateInr: buyRateVal,
      usdtSellRateInr: sellRateVal,
      usdtOrdersEnabled: nextUsdtEnabled,
      minUsdtOrderQty: minUsdtVal,
      maxUsdtOrderQty: maxUsdtVal,
      usdtEnabledNetworks: nextUsdtNets,
    });
    setFeedSaving(true);
    setFeedFeedback('');
    try {
      await onSaveOrderFeedConfig(sanitized);
      setFeedFeedback(
        overrides?.successMessage ??
          `Saved: ${sanitized.visibleOrderCount} orders · USDT ${sanitized.minUsdtOrderQty}–${sanitized.maxUsdtOrderQty} USDT · Buy ₹${sanitized.usdtBuyRateInr.toFixed(2)} / Sell ₹${sanitized.usdtSellRateInr.toFixed(2)} (${sanitized.usdtOrdersEnabled ? `ON · ${sanitized.usdtEnabledNetworks.join('/')}` : 'PAUSED'}) · Point System ${sanitized.pointDiscountEnabled ? 'ON' : 'OFF'}.`
      );
    } catch {
      setFeedFeedback('Could not update live order & USDT rate settings.');
    } finally {
      setFeedSaving(false);
    }
  };

  const handleOrderFeedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveFeedSettings();
  };

  const handleTogglePointSystem = async () => {
    if (!onSaveOrderFeedConfig || feedSaving) return;
    const nextEnabled = !feedPointDiscountEnabled;
    setFeedPointDiscountEnabled(nextEnabled);
    await saveFeedSettings({
      pointDiscountEnabled: nextEnabled,
      successMessage: nextEnabled
        ? 'Point System turned ON: ₹0.01–₹0.10 reward applied on paying screens app-wide.'
        : 'Point System turned OFF: exact order amount shown on paying screens.',
    });
  };

  const handleToggleUsdtOrdersEnabled = async () => {
    if (!onSaveOrderFeedConfig || feedSaving) return;
    const nextEnabled = !feedUsdtOrdersEnabled;
    setFeedUsdtOrdersEnabled(nextEnabled);
    await saveFeedSettings({
      usdtOrdersEnabled: nextEnabled,
      successMessage: nextEnabled
        ? 'USDT OTC Orders enabled across Order Desk & USDT Wallet.'
        : 'USDT OTC Orders paused by Admin (existing USDT holders can still transfer USDT externally).',
    });
  };

  const handleToggleUsdtNetwork = (net: UsdtNetwork) => {
    setFeedUsdtEnabledNetworks((prev) => {
      if (prev.includes(net)) {
        if (prev.length <= 1) {
          setFeedFeedback('At least 1 USDT network must remain active.');
          return prev;
        }
        return prev.filter((item) => item !== net);
      }
      return ALL_USDT_NETWORKS.filter((item) => item === net || prev.includes(item));
    });
  };

  const statusColorClass = (status: UserAccountStatus) => {
    if (status === 'active') return 'text-emerald-600';
    if (status === 'blocked') return 'text-amber-700';
    return 'text-red-600';
  };

  return (
    <div className="space-y-4 max-w-full overflow-x-hidden" data-testid="admin-panel-screen">
      {/* Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>BroPay Super Admin Command Center</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 tracking-tight mt-0.5">
            Admin Control Panel
          </h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Approve UTR orders, manage user wallets &amp; profiles, inspect IPs/locations, and control UPI pool VPAs
          </p>
        </div>

        <button
          type="button"
          onClick={onExitAdmin}
          className="min-h-[36px] px-3.5 rounded-xl bg-white border border-neutral-200 hover:border-amber-400 shadow-xs text-xs font-semibold text-neutral-950 whitespace-nowrap"
        >
          Back to User App
        </button>
      </div>

      {/* KPI Metrics Row */}
      <section aria-label="Admin platform metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white border border-amber-300/80 shadow-xs">
          <p className="text-[11px] text-neutral-500">Pending Order Approvals</p>
          <p
            className="text-lg sm:text-xl font-extrabold font-mono text-amber-700 tabular-nums mt-0.5"
            data-testid="admin-pending-count"
          >
            {stats.pendingOrders}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            {stats.acceptedOrders} accepted orders
          </p>
        </div>

        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs">
          <p className="text-[11px] text-neutral-500">Settled Volume &amp; {ORDER_COMMISSION_PCT}% Commission</p>
          <p className="text-lg sm:text-xl font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5">
            {formatCurrency(stats.acceptedVolumeInr)}
          </p>
          <p className="text-[11px] text-emerald-600 font-mono font-semibold tabular-nums mt-0.5">
            +{formatCurrency(stats.commissionPaidInr)} user commission
          </p>
        </div>

        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs">
          <p className="text-[11px] text-neutral-500">Registered Users</p>
          <p className="text-lg sm:text-xl font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5">
            {users.length}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            {stats.activeUsers} active · {stats.restrictedUsers} blocked/banned
          </p>
        </div>

        <div className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs">
          <p className="text-[11px] text-neutral-500">UPI Treasury Pool</p>
          <p className="text-lg sm:text-xl font-extrabold font-mono text-amber-700 tabular-nums mt-0.5">
            {stats.activePoolUpis}/{stats.totalPoolUpis}
          </p>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Active clearing UPI nodes
          </p>
        </div>
      </section>

      {/* Admin Workspace Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3"
      >
        {[
          { id: 'orders' as const, label: `Order Requests (${stats.pendingOrders} Pending)`, icon: CheckCircle2 },
          { id: 'withdrawals' as const, label: `Withdrawals (${stats.pendingWithdrawals} Pending)`, icon: Wallet },
          { id: 'users' as const, label: `Users & Wallets (${users.length})`, icon: Users },
          { id: 'notifications' as const, label: 'Notifications', icon: Bell },
          { id: 'orderFeed' as const, label: 'Order Feed', icon: TrendingUp },
          { id: 'pool' as const, label: `UPI Pool (${pool.length})`, icon: Server },
          { id: 'appDistribution' as const, label: 'App & APK', icon: Smartphone },
          { id: 'audit' as const, label: `Audit Log (${auditLog.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap ${
                active
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950 shadow-xs'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDER APPROVAL QUEUE */}
      {activeTab === 'orders' && (
        <section aria-label="Order approval requests" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'pending', 'accepted', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold capitalize ${
                      orderFilter === status
                        ? 'bg-[#FFD600] text-[#0A0A0A]'
                        : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 border border-neutral-200">
                {(['all', 'INR', 'USDT'] as const).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setOrderCurrencyFilter(cur)}
                    data-testid={`admin-order-currency-${cur}`}
                    className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-bold ${
                      orderCurrencyFilter === cur
                        ? 'bg-neutral-950 text-[#FFD600]'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {cur === 'all' ? 'All Assets' : cur}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              Review UTR, receipt, network, &amp; pool UPI before settling
            </p>
          </div>

          {orderCurrencyFilter === 'USDT' && (
            <form
              onSubmit={handleOrderFeedSubmit}
              data-testid="admin-orders-usdt-quick-panel"
              className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-emerald-950">
                    USDT Order Types &amp; Daily Buy / Sell Pricing
                  </h3>
                  <p className="text-[11px] text-emerald-800">
                    Updates Firestore platformConfig immediately across user USDT Wallet &amp; Order screens.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={feedUsdtOrdersEnabled}
                  data-testid="admin-quick-usdt-orders-toggle"
                  disabled={feedSaving}
                  onClick={handleToggleUsdtOrdersEnabled}
                  className={`min-h-[34px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                    feedUsdtOrdersEnabled
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-neutral-300 text-neutral-700'
                  }`}
                >
                  {feedUsdtOrdersEnabled ? 'USDT Orders: Active' : 'USDT Orders: Paused'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
                <div className="space-y-1">
                  <label htmlFor="quick-usdt-market" className="block text-[11px] font-semibold text-neutral-700">
                    Market Price (₹/USDT)
                  </label>
                  <input
                    id="quick-usdt-market"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtMarketStr}
                    onChange={(e) => setFeedUsdtMarketStr(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="quick-usdt-buy" className="block text-[11px] font-semibold text-neutral-700">
                    Daily Buy Rate (₹/USDT)
                  </label>
                  <input
                    id="quick-usdt-buy"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtBuyStr}
                    onChange={(e) => setFeedUsdtBuyStr(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono font-bold text-emerald-700 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="quick-usdt-sell" className="block text-[11px] font-semibold text-neutral-700">
                    Daily Sell Rate (₹/USDT)
                  </label>
                  <input
                    id="quick-usdt-sell"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtSellStr}
                    onChange={(e) => setFeedUsdtSellStr(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="quick-usdt-min-qty" className="block text-[11px] font-semibold text-neutral-700">
                    Min USDT Qty
                  </label>
                  <input
                    id="quick-usdt-min-qty"
                    type="number"
                    min={1}
                    max={100000}
                    step="1"
                    value={feedMinUsdtStr}
                    onChange={(e) => setFeedMinUsdtStr(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="quick-usdt-max-qty" className="block text-[11px] font-semibold text-neutral-700">
                    Max USDT Qty
                  </label>
                  <input
                    id="quick-usdt-max-qty"
                    type="number"
                    min={1}
                    max={100000}
                    step="1"
                    value={feedMaxUsdtStr}
                    onChange={(e) => setFeedMaxUsdtStr(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-emerald-200 text-xs font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={feedSaving}
                  className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-50 text-[#0A0A0A] text-xs font-extrabold whitespace-nowrap"
                >
                  {feedSaving ? 'Saving...' : 'Publish USDT Config'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-[11px] font-semibold text-neutral-700">Enabled Networks:</span>
                {USDT_NETWORK_OPTIONS.map((net) => {
                  const enabled = feedUsdtEnabledNetworks.includes(net.id);
                  return (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => handleToggleUsdtNetwork(net.id)}
                      className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold ${
                        enabled
                          ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                          : 'bg-white border-neutral-200 text-neutral-500'
                      }`}
                    >
                      {net.label}
                    </button>
                  );
                })}
              </div>

              {feedFeedback && (
                <p role="status" className="text-xs font-semibold text-amber-900">
                  {feedFeedback}
                </p>
              )}
            </form>
          )}

          {filteredOrders.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white border border-neutral-200 shadow-xs text-center">
              <p className="text-sm font-bold text-neutral-950">No order requests in this queue</p>
              <p className="text-xs text-neutral-500 mt-1">
                New 12-digit UTR submissions from the Order desk will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((req) => {
                const isPending = req.status === 'pending';
                const isDuplicate = (utrFrequency.get(req.utr.trim()) ?? 0) > 1;
                const statusColor =
                  req.status === 'pending'
                    ? 'text-amber-700'
                    : req.status === 'accepted'
                    ? 'text-emerald-600'
                    : 'text-red-600';

                return (
                  <article
                    key={req.id}
                    data-testid={`admin-order-card-${req.utr}`}
                    className={`p-3.5 rounded-2xl bg-white border shadow-xs space-y-2.5 overflow-hidden ${
                      isDuplicate ? 'border-red-300' : 'border-neutral-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className={`font-extrabold uppercase whitespace-nowrap ${statusColor}`}>
                            {req.status}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="font-mono font-bold text-neutral-950 whitespace-nowrap">
                            {req.order.orderCode}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="font-mono text-neutral-500 whitespace-nowrap">
                            Ref {req.referenceId}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="text-neutral-500 tabular-nums whitespace-nowrap">
                            {req.submittedAt}
                          </span>
                          {isDuplicate && (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold text-[10px] whitespace-nowrap">
                              Duplicate UTR Alert
                            </span>
                          )}
                        </div>
                        <h2 className="text-sm sm:text-base font-bold text-neutral-950 truncate">
                          {req.order.orderType === 'USDT'
                            ? `USDT Buy · ${req.order.usdtQty ?? 0} USDT (${req.order.network ?? 'TRC20'} @ ₹${(req.order.usdtBuyRateInr ?? effectiveFeedConfig.usdtBuyRateInr ?? DEFAULT_USDT_BUY_RATE_INR).toFixed(2)})`
                            : `INR Order · ${req.order.planName}`}
                        </h2>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-lg font-extrabold font-mono text-amber-700 tabular-nums whitespace-nowrap">
                          {formatCurrency(req.order.totalPayableInr)}
                        </p>
                        <p className="text-[11px] text-neutral-500 font-mono tabular-nums whitespace-nowrap">
                          {req.order.orderType === 'USDT'
                            ? `${req.order.usdtQty ?? 0} USDT · +${(req.order.commissionInr && req.order.commissionInr > 0 ? ((req.order.commissionInr / Math.max(1, req.order.amount)) * 100) : USDT_ORDER_COMMISSION_PCT).toFixed(1)}% reward`
                            : `Order ${formatCurrency(req.order.amount)} · Principal + ${ORDER_COMMISSION_PCT}% reward`}
                        </p>
                      </div>
                    </div>

                    {/* Comprehensive User + Payment + IP Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs overflow-hidden">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] text-neutral-500 uppercase tracking-wider">
                          Buyer &amp; Network Info
                        </p>
                        <p className="font-bold text-neutral-950 truncate">
                          {req.userName} ({req.userPhone})
                        </p>
                        <p className="text-neutral-500 truncate">{req.userEmail}</p>
                        <p className="font-mono text-neutral-700 flex items-center gap-1.5 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="truncate">{req.userIp}</span>
                        </p>
                        <p className="text-emerald-600 flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{req.userLocation}</span>
                        </p>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] text-neutral-500 uppercase tracking-wider">
                          UPI &amp; Pool Routing
                        </p>
                        <p className="font-semibold text-neutral-950 truncate">
                          Paid via: <span className="text-amber-700">{req.upiAppName}</span>
                        </p>
                        <p className="font-mono font-bold text-neutral-950 truncate">
                          Pool UPI: {req.poolUpiVpa}
                        </p>
                        <p className="text-neutral-500 truncate">{req.poolBankName}</p>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <p className="text-[11px] text-neutral-500 uppercase tracking-wider">
                          12-Digit UTR &amp; Receipt
                        </p>
                        <p className={`font-mono text-sm font-extrabold tracking-wider truncate tabular-nums ${isDuplicate ? 'text-red-600' : 'text-amber-700'}`}>
                          UTR: {req.utr}
                        </p>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-neutral-700 truncate flex-1 min-w-0">{req.receiptFileName}</span>
                          <button
                            type="button"
                            onClick={() => setReceiptModalOrder(req)}
                            className="min-h-[30px] px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-amber-700 font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Receipt</span>
                          </button>
                        </div>
                        {req.rejectionReason && (
                          <p className="text-red-600 truncate">Reason: {req.rejectionReason}</p>
                        )}
                      </div>
                    </div>

                    {/* Admin Decision Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const found = users.find((u) => u.id === req.userId);
                          if (found) openManageUser(found);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                        <span>Manage Buyer Profile</span>
                      </button>

                      {isPending ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(req);
                              setRejectReason('UTR mismatch or funds not reflected in pool');
                            }}
                            aria-label={`Reject order ${req.order.orderCode}`}
                            className="min-h-[40px] px-4 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject Order</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOrderDecision(req.id, 'accepted')}
                            aria-label={`Accept order ${req.order.orderCode}`}
                            className="min-h-[40px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Accept Order</span>
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-neutral-500">
                          Reviewed {req.reviewedAt ?? 'Just now'}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 1B: WITHDRAWAL APPROVAL QUEUE */}
      {activeTab === 'withdrawals' && (
        <section aria-label="Withdrawal payout requests" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'accepted', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setWithdrawFilter(status)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold capitalize ${
                    withdrawFilter === status
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <p className="text-xs text-neutral-500">
              Verify user primary payout details before marking Success or Failed
            </p>
          </div>

          {filteredWithdrawals.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white border border-neutral-200 shadow-xs text-center">
              <p className="text-sm font-bold text-neutral-950">No withdrawal requests in this queue</p>
              <p className="text-xs text-neutral-500 mt-1">
                Requests triggered from the Withdrawal Primary toggle will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWithdrawals.map((req) => {
                const isPending = req.status === 'pending';
                const statusColor =
                  req.status === 'pending'
                    ? 'text-amber-700'
                    : req.status === 'accepted'
                    ? 'text-emerald-600'
                    : 'text-red-600';

                return (
                  <article
                    key={req.id}
                    data-testid={`admin-withdraw-card-${req.referenceId}`}
                    className="p-3.5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2.5 overflow-hidden"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className={`font-extrabold uppercase whitespace-nowrap ${statusColor}`}>
                            {req.status === 'accepted'
                              ? 'success'
                              : req.status === 'rejected'
                              ? 'failed'
                              : 'pending'}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="font-mono font-bold text-neutral-950 whitespace-nowrap">
                            Ref {req.referenceId}
                          </span>
                          <span className="text-neutral-300">·</span>
                          <span className="text-neutral-500 tabular-nums whitespace-nowrap">
                            {req.submittedAt}
                          </span>
                        </div>
                        <h2 className="text-sm sm:text-base font-bold text-neutral-950 truncate">
                          Withdrawal Payout · {req.methodLabel}
                        </h2>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-lg font-extrabold font-mono text-amber-700 tabular-nums whitespace-nowrap">
                          {formatCurrency(req.amount)}
                        </p>
                        <p className="text-[11px] text-neutral-500 uppercase font-semibold whitespace-nowrap">
                          Primary {req.methodKind}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs overflow-hidden">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] text-neutral-500 uppercase tracking-wider">
                          Member &amp; Network Info
                        </p>
                        <p className="font-bold text-neutral-950 truncate">
                          {req.userName} ({req.userPhone || 'No phone'})
                        </p>
                        <p className="text-neutral-500 truncate">{req.userEmail}</p>
                        <p className="font-mono text-neutral-700 flex items-center gap-1.5 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="truncate">{req.userIp}</span>
                          <span className="text-neutral-400 shrink-0">·</span>
                          <span className="text-emerald-600 truncate">{req.userLocation}</span>
                        </p>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] text-neutral-500 uppercase tracking-wider">
                          Selected Primary Method Details
                        </p>
                        <p className="font-bold text-neutral-950 truncate">
                          {req.methodLabel} ({req.methodProvider})
                        </p>
                        <p className="font-mono font-bold text-amber-700 truncate">
                          {req.methodIdentifier}
                        </p>
                        {req.rejectionReason && (
                          <p className="text-red-600 truncate">Reason: {req.rejectionReason}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const found = users.find((u) => u.id === req.userId);
                          if (found) openManageUser(found);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-800 inline-flex items-center gap-1.5"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                        <span>Manage Member Profile</span>
                      </button>

                      {isPending ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setWithdrawRejectTarget(req);
                              setWithdrawRejectReason('Payout failed: Bank / UPI verification declined');
                            }}
                            aria-label={`Fail withdrawal ${req.referenceId}`}
                            className="min-h-[40px] px-4 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Mark Failed</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onWithdrawalDecision(req.id, 'accepted')}
                            aria-label={`Approve withdrawal ${req.referenceId}`}
                            className="min-h-[40px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Mark Success</span>
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-neutral-500">
                          Reviewed {req.reviewedAt ?? 'Just now'}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: USERS, WALLETS, IP & LOCATION, BLOCK/UNBLOCK & BAN */}
      {activeTab === 'users' && (
        <section aria-label="Users and wallets directory" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by email or phone number (or name, IP)..."
                aria-label="Search users by email or phone number"
                data-testid="admin-user-search-input"
                className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none shadow-xs"
              />
              {userSearch.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setUserSearch('')}
                  aria-label="Clear user search"
                  data-testid="admin-user-search-clear"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-neutral-400 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'active', 'blocked', 'banned'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setUserStatusFilter(st)}
                  data-testid={`admin-user-filter-${st}`}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap ${
                    userStatusFilter === st
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span data-testid="admin-user-count-summary">
              Showing {filteredUsers.length} of {users.length} users
            </span>
            <span>Individual Block/Unblock freezes or restores account &amp; wallet access</span>
          </div>

          <div
            className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden"
            data-testid="admin-users-table"
          >
            {/* Desktop Table Column Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-3 bg-neutral-50 border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              <div className="lg:col-span-3">User · Email · Phone</div>
              <div className="lg:col-span-3">IP &amp; Location</div>
              <div className="lg:col-span-2">Wallet Balance</div>
              <div className="lg:col-span-1">Status</div>
              <div className="lg:col-span-3 text-right">Actions</div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="p-10 text-center space-y-2.5" data-testid="admin-users-empty">
                <p className="text-sm font-bold text-neutral-950">
                  No users found for &ldquo;{userSearch || userStatusFilter}&rdquo;
                </p>
                <p className="text-xs text-neutral-500">
                  Try another email address, phone number, or clear active status filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setUserSearch('');
                    setUserStatusFilter('all');
                  }}
                  className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Reset Search &amp; Filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200">
                {filteredUsers.map((u) => {
                  const isBlocked = u.accountStatus === 'blocked';
                  return (
                    <article
                      key={u.id}
                      data-testid={`admin-user-row-${u.id}`}
                      className="p-3 grid grid-cols-1 lg:grid-cols-12 lg:items-center gap-2.5 hover:bg-neutral-50 transition-colors"
                    >
                      {/* Col 1: User, Email, Phone */}
                      <div className="lg:col-span-3 flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#FFD600] text-[#0A0A0A] font-extrabold text-xs flex items-center justify-center shrink-0">
                          {u.initials}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-neutral-950 truncate">
                              {u.name}
                            </span>
                            {u.isPrimarySessionUser && (
                              <span className="text-[11px] font-bold text-amber-700">
                                · Live
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600 truncate">{u.email}</p>
                          <p className="text-xs font-mono text-neutral-500 truncate">{u.phone}</p>
                        </div>
                      </div>

                      {/* Col 2: IP, Location, UPI */}
                      <div className="lg:col-span-3 min-w-0 space-y-0.5 text-xs">
                        <p className="font-mono text-neutral-800 flex items-center gap-1 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="truncate">{u.ipAddress}</span>
                        </p>
                        <p className="text-emerald-600 flex items-center gap-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{u.locationLabel}</span>
                        </p>
                        <p className="text-[11px] font-mono text-neutral-500 truncate">
                          UPI: {u.upiId}
                        </p>
                        {u.statusReason && (
                          <p className="text-[11px] text-amber-700 truncate">
                            Note: {u.statusReason}
                          </p>
                        )}
                      </div>

                      {/* Col 3: Wallet Balances & Daily Payout Limit */}
                      <div className="lg:col-span-2 min-w-0">
                        <p className="text-sm font-extrabold font-mono text-neutral-950 tabular-nums truncate">
                          {formatCurrency(u.walletBalanceInr)}
                        </p>
                        <p className="text-[11px] font-mono font-semibold text-amber-700 tabular-nums truncate">
                          {u.usdtBalance.toFixed(2)} USDT · {u.riskTier}
                        </p>
                        <p className="text-[11px] font-mono text-neutral-500 tabular-nums truncate">
                          Payout:{' '}
                          {u.dailyWithdrawalCountLimit || u.dailyWithdrawalAmountLimit || u.withdrawalRuleNote
                            ? [
                                u.dailyWithdrawalCountLimit ? `${u.dailyWithdrawalCountLimit}/day` : null,
                                u.dailyWithdrawalAmountLimit ? `₹${u.dailyWithdrawalAmountLimit.toLocaleString('en-IN')}` : null,
                                u.withdrawalRuleNote ? 'Rule' : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            : 'Unlimited'}
                        </p>
                      </div>

                      {/* Col 4: Status */}
                      <div className="lg:col-span-1 space-y-0.5 min-w-0">
                        <p
                          data-testid={`admin-user-status-${u.id}`}
                          className={`text-xs font-extrabold uppercase whitespace-nowrap ${statusColorClass(u.accountStatus)}`}
                        >
                          {u.accountStatus}
                        </p>
                        {u.walletFrozen && (
                          <p className="text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                            Frozen
                          </p>
                        )}
                      </div>

                      {/* Col 5: Actions (Individual Block/Unblock toggle + Manage + Ban/Activate) */}
                      <div className="lg:col-span-3 flex flex-wrap lg:flex-nowrap items-center lg:justify-end gap-1.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-200">
                        <button
                          type="button"
                          onClick={() => handleToggleBlockUser(u)}
                          aria-pressed={isBlocked}
                          aria-label={isBlocked ? `Unblock ${u.name}` : `Block ${u.name}`}
                          data-testid={`admin-block-toggle-${u.id}`}
                          className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                            isBlocked
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {isBlocked ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Unblock</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Block</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openManageUser(u)}
                          aria-label={`Manage ${u.name}`}
                          className="min-h-[38px] px-2.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>

                        {u.accountStatus !== 'banned' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateUser(
                                u.id,
                                {
                                  accountStatus: 'banned',
                                  walletFrozen: true,
                                  statusReason: BANNED_ACCOUNT_MESSAGE,
                                },
                                'Banned account & froze wallet'
                              )
                            }
                            aria-label={`Ban ${u.name}`}
                            className="min-h-[38px] px-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Ban</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateUser(
                                u.id,
                                {
                                  accountStatus: 'active',
                                  walletFrozen: false,
                                  statusReason: undefined,
                                },
                                'Restored banned account to Active'
                              )
                            }
                            aria-label={`Activate ${u.name}`}
                            className="min-h-[38px] px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: BROADCAST & TARGETED NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <section
          aria-label="Send user notifications"
          data-testid="admin-notifications-tab"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <form
            onSubmit={handleNotificationSubmit}
            className="lg:col-span-7 p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-bold text-neutral-950">
                Push Notification Center
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNotifTargetMode('all')}
                data-testid="notif-target-all-btn"
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                  notifTargetMode === 'all'
                    ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-700'
                }`}
              >
                All Users ({users.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifTargetMode('user');
                  if (!notifTargetUserId && users[0]) {
                    setNotifTargetUserId(users[0].id);
                  }
                }}
                data-testid="notif-target-user-btn"
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                  notifTargetMode === 'user'
                    ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-700'
                }`}
              >
                Specific User
              </button>
            </div>

            {notifTargetMode === 'user' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-notif-user"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Select Recipient
                </label>
                <select
                  id="admin-notif-user"
                  value={notifTargetUserId || users[0]?.id || ''}
                  onChange={(e) => setNotifTargetUserId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} · {u.email} ({u.phone || 'No Phone'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-notif-category"
                className="block text-xs font-semibold text-neutral-700"
              >
                Category
              </label>
              <select
                id="admin-notif-category"
                value={notifCategory}
                onChange={(e) =>
                  setNotifCategory(
                    e.target.value as 'wallet' | 'investment' | 'security' | 'promo'
                  )
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
              >
                <option value="promo">Promo &amp; Platform Announcement</option>
                <option value="wallet">Wallet &amp; Payout Update</option>
                <option value="investment">Order &amp; Market Alert</option>
                <option value="security">Security Notice</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-notif-title"
                className="block text-xs font-semibold text-neutral-700"
              >
                Notification Title
              </label>
              <input
                id="admin-notif-title"
                type="text"
                maxLength={160}
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="e.g. Weekend 0% Fee Payout Window Live"
                data-testid="admin-notif-title-input"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-notif-message"
                className="block text-xs font-semibold text-neutral-700"
              >
                Message Body
              </label>
              <textarea
                id="admin-notif-message"
                rows={3}
                maxLength={500}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Write a clear message that will appear in user notifications..."
                data-testid="admin-notif-message-input"
                className="w-full p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none resize-none"
              />
            </div>

            {notifFeedback && (
              <p
                role="status"
                className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900"
              >
                {notifFeedback}
              </p>
            )}

            <button
              type="submit"
              disabled={notifSending}
              data-testid="admin-send-notif-btn"
              className="w-full min-h-[46px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-50 text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>
                {notifSending
                  ? 'Delivering...'
                  : notifTargetMode === 'all'
                  ? `Broadcast to All ${users.length} Users`
                  : 'Send Notification to User'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3 h-fit">
            <h3 className="text-sm font-bold text-neutral-950">Delivery Scope</h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Notifications are written immediately to each recipient&apos;s live Firestore inbox and trigger their unread bell badge in real time.
            </p>
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1.5">
              <p className="font-bold text-neutral-900">Quick Tips</p>
              <p className="text-neutral-600">· Keep titles under 60 characters for mobile lock-screen readability.</p>
              <p className="text-neutral-600">· Every broadcast and targeted alert is recorded in the Audit Log.</p>
            </div>
          </div>
        </section>
      )}

      {/* TAB: LIVE ORDER FEED CONTROLS */}
      {activeTab === 'orderFeed' && (
        <section
          aria-label="Live order feed controls"
          data-testid="admin-order-feed-tab"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <form
            onSubmit={handleOrderFeedSubmit}
            className="lg:col-span-7 p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-bold text-neutral-950">
                Live Order Desk Controls
              </h2>
            </div>

            <p className="text-xs text-neutral-600">
              Control how many live orders appear on the user Order screen and the INR amount bounds generated by the live stream.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-feed-count"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Visible Orders Count (1–30)
                </label>
                <input
                  id="admin-feed-count"
                  type="number"
                  min={1}
                  max={30}
                  value={feedCountStr}
                  onChange={(e) => setFeedCountStr(e.target.value)}
                  data-testid="admin-feed-count-input"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-feed-min"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Min Order Amount (INR)
                </label>
                <input
                  id="admin-feed-min"
                  type="number"
                  min={100}
                  max={1000000}
                  step={50}
                  value={feedMinStr}
                  onChange={(e) => setFeedMinStr(e.target.value)}
                  data-testid="admin-feed-min-input"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-feed-max"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Max Order Amount (INR)
                </label>
                <input
                  id="admin-feed-max"
                  type="number"
                  min={100}
                  max={1000000}
                  step={50}
                  value={feedMaxStr}
                  onChange={(e) => setFeedMaxStr(e.target.value)}
                  data-testid="admin-feed-max-input"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                />
              </div>
            </div>

            {/* Global Point System Toggle */}
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      feedPointDiscountEnabled ? 'bg-emerald-500' : 'bg-neutral-400'
                    }`}
                  />
                  <p className="text-xs font-bold text-neutral-950">
                    Point System (₹0.01–₹0.10 Off on Paying Screen)
                  </p>
                </div>
                <p className="text-[11px] text-neutral-600 leading-snug">
                  When ON, every order&apos;s paying screen reduces ₹0.01–₹0.10 app-wide (e.g. ₹795 → ₹794.90–₹794.99).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={feedPointDiscountEnabled}
                aria-label="Toggle global Point System ₹0.01 to ₹0.10 discount"
                data-testid="admin-point-system-toggle"
                disabled={feedSaving}
                onClick={handleTogglePointSystem}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  feedPointDiscountEnabled
                    ? 'bg-emerald-600 border-emerald-600'
                    : 'bg-neutral-200 border-neutral-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    feedPointDiscountEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Daily USDT OTC & Order Type Management */}
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    Daily USDT Pricing &amp; Order Type Controls (Live Across USDT Wallet &amp; Order Desk)
                  </p>
                  <p className="text-[11px] text-emerald-800/80 mt-0.5">
                    Update today&apos;s USDT buy/sell prices in Firestore platformConfig and manage enabled USDT order settlement rails.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={feedUsdtOrdersEnabled}
                  aria-label="Toggle USDT OTC Orders availability"
                  data-testid="admin-usdt-orders-toggle"
                  disabled={feedSaving}
                  onClick={handleToggleUsdtOrdersEnabled}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    feedUsdtOrdersEnabled
                      ? 'bg-emerald-600 border-emerald-600'
                      : 'bg-neutral-200 border-neutral-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      feedUsdtOrdersEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="admin-usdt-market"
                    className="block text-[11px] font-semibold text-neutral-700"
                  >
                    Market Price (₹/USDT)
                  </label>
                  <input
                    id="admin-usdt-market"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtMarketStr}
                    onChange={(e) => setFeedUsdtMarketStr(e.target.value)}
                    data-testid="admin-usdt-market-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="admin-usdt-buy"
                    className="block text-[11px] font-semibold text-neutral-700"
                  >
                    Daily Buy Rate (₹/USDT)
                  </label>
                  <input
                    id="admin-usdt-buy"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtBuyStr}
                    onChange={(e) => setFeedUsdtBuyStr(e.target.value)}
                    data-testid="admin-usdt-buy-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-500 text-sm font-mono font-bold text-emerald-700 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="admin-usdt-sell"
                    className="block text-[11px] font-semibold text-neutral-700"
                  >
                    Daily Sell Rate (₹/USDT)
                  </label>
                  <input
                    id="admin-usdt-sell"
                    type="number"
                    min={50}
                    max={250}
                    step="0.01"
                    value={feedUsdtSellStr}
                    onChange={(e) => setFeedUsdtSellStr(e.target.value)}
                    data-testid="admin-usdt-sell-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="admin-usdt-min-qty"
                    className="block text-[11px] font-semibold text-neutral-700"
                  >
                    Min USDT Order Qty
                  </label>
                  <input
                    id="admin-usdt-min-qty"
                    type="number"
                    min={1}
                    max={100000}
                    step="1"
                    value={feedMinUsdtStr}
                    onChange={(e) => setFeedMinUsdtStr(e.target.value)}
                    data-testid="admin-usdt-min-qty-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="admin-usdt-max-qty"
                    className="block text-[11px] font-semibold text-neutral-700"
                  >
                    Max USDT Order Qty
                  </label>
                  <input
                    id="admin-usdt-max-qty"
                    type="number"
                    min={1}
                    max={100000}
                    step="1"
                    value={feedMaxUsdtStr}
                    onChange={(e) => setFeedMaxUsdtStr(e.target.value)}
                    data-testid="admin-usdt-max-qty-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-emerald-200 focus:border-emerald-500 text-sm font-mono font-bold text-neutral-950 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-neutral-800">
                    Active USDT Order Types (Settlement Networks)
                  </span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    Buyer Discount: ₹{Math.max(0, (Number(feedUsdtMarketStr) || 0) - (Number(feedUsdtBuyStr) || 0)).toFixed(2)}/USDT
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {USDT_NETWORK_OPTIONS.map((net) => {
                    const enabled = feedUsdtEnabledNetworks.includes(net.id);
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => handleToggleUsdtNetwork(net.id)}
                        aria-pressed={enabled}
                        data-testid={`admin-usdt-net-${net.id}`}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          enabled
                            ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                            : 'bg-white border-emerald-200 text-neutral-500 hover:border-emerald-400'
                        }`}
                      >
                        <p className="text-xs font-extrabold">{net.label}</p>
                        <p className={`text-[10px] truncate ${enabled ? 'text-neutral-300' : 'text-neutral-400'}`}>
                          {enabled ? net.chainName : 'Disabled'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {feedFeedback && (
              <p
                role="status"
                className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900"
              >
                {feedFeedback}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={feedSaving}
                data-testid="admin-feed-save-btn"
                className="min-h-[44px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-50 text-[#0A0A0A] text-xs font-extrabold"
              >
                {feedSaving ? 'Saving...' : 'Save Live Order Settings'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedCountStr(String(DEFAULT_ORDER_FEED_CONFIG.visibleOrderCount));
                  setFeedMinStr(String(DEFAULT_ORDER_FEED_CONFIG.minOrderAmountInr));
                  setFeedMaxStr(String(DEFAULT_ORDER_FEED_CONFIG.maxOrderAmountInr));
                  setFeedPointDiscountEnabled(
                    Boolean(DEFAULT_ORDER_FEED_CONFIG.pointDiscountEnabled)
                  );
                  setFeedUsdtMarketStr(String(DEFAULT_USDT_MARKET_PRICE_INR));
                  setFeedUsdtBuyStr(String(DEFAULT_USDT_BUY_RATE_INR));
                  setFeedUsdtSellStr(String(DEFAULT_USDT_SELL_RATE_INR));
                  setFeedUsdtOrdersEnabled(DEFAULT_ORDER_FEED_CONFIG.usdtOrdersEnabled);
                  setFeedMinUsdtStr(String(DEFAULT_ORDER_FEED_CONFIG.minUsdtOrderQty));
                  setFeedMaxUsdtStr(String(DEFAULT_ORDER_FEED_CONFIG.maxUsdtOrderQty));
                  setFeedUsdtEnabledNetworks([...ALL_USDT_NETWORKS]);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-700"
              >
                Reset to Defaults
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3 h-fit">
            <h3 className="text-sm font-bold text-neutral-950">Current Active Config</h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">Visible Order Count</dt>
                <dd className="font-mono font-bold text-neutral-950">
                  {effectiveFeedConfig.visibleOrderCount} orders
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">Minimum INR Amount</dt>
                <dd className="font-mono font-bold text-neutral-950">
                  ₹{effectiveFeedConfig.minOrderAmountInr.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">Maximum INR Amount</dt>
                <dd className="font-mono font-bold text-amber-700">
                  ₹{effectiveFeedConfig.maxOrderAmountInr.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">USDT Market / Buy / Sell</dt>
                <dd className="font-mono font-bold text-emerald-700 tabular-nums">
                  ₹{effectiveFeedConfig.usdtMarketRateInr.toFixed(2)} / ₹{effectiveFeedConfig.usdtBuyRateInr.toFixed(2)} / ₹{effectiveFeedConfig.usdtSellRateInr.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">USDT Order Qty Limit</dt>
                <dd className="font-mono font-bold text-neutral-950 tabular-nums">
                  {effectiveFeedConfig.minUsdtOrderQty}–{effectiveFeedConfig.maxUsdtOrderQty} USDT
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">USDT Order Desk</dt>
                <dd
                  className={`font-mono font-bold ${
                    effectiveFeedConfig.usdtOrdersEnabled
                      ? 'text-emerald-600'
                      : 'text-red-600'
                  }`}
                >
                  {effectiveFeedConfig.usdtOrdersEnabled ? 'Active' : 'Paused'}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-neutral-100">
                <dt className="text-neutral-500">USDT Order Networks</dt>
                <dd className="font-mono font-bold text-neutral-950">
                  {effectiveFeedConfig.usdtEnabledNetworks.join(' · ')}
                </dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-neutral-500">Point System (₹0.01–₹0.10 Off)</dt>
                <dd
                  className={`font-mono font-bold ${
                    effectiveFeedConfig.pointDiscountEnabled
                      ? 'text-emerald-600'
                      : 'text-neutral-500'
                  }`}
                >
                  {effectiveFeedConfig.pointDiscountEnabled ? 'ON (Active)' : 'OFF'}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      {/* TAB 3: UPI POOL MANAGER */}
      {activeTab === 'pool' && (
        <section aria-label="UPI pool management" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-950">
                Active Clearing Pool ({pool.length} VPAs)
              </h2>
              <p className="text-xs text-neutral-500">
                User QR codes rotate strictly from Active pool VPAs
              </p>
            </div>

            {pool.map((p) => (
              <div
                key={p.id}
                data-testid={`pool-upi-row-${p.vpa}`}
                className="p-3 rounded-xl bg-white border border-neutral-200 shadow-xs flex flex-wrap items-center justify-between gap-2.5 overflow-hidden"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs min-w-0">
                    <span className={`font-bold shrink-0 ${p.active ? 'text-emerald-600' : 'text-neutral-500'}`}>
                      {p.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                    <span className="text-neutral-300 shrink-0">·</span>
                    <span className="font-mono font-semibold text-amber-700 shrink-0">{p.poolCode}</span>
                    <span className="text-neutral-300 shrink-0">·</span>
                    <span className="text-neutral-500 truncate min-w-0">{p.bankName}</span>
                  </div>
                  <p className="text-sm font-mono font-extrabold text-neutral-950 truncate">
                    {p.vpa}
                  </p>
                  <p className="text-xs text-neutral-500 truncate tabular-nums">
                    {p.payeeName} · Collected {formatCurrency(p.collectedInr)} ({p.txnCount} txns) · Limit {formatCurrency(p.dailyLimitInr)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePoolUpi(p.id)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold ${
                      p.active
                        ? 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:border-amber-400'
                        : 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                    }`}
                  >
                    {p.active ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePoolUpi(p.id)}
                    aria-label={`Delete pool UPI ${p.vpa}`}
                    disabled={pool.length <= 1}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-neutral-50 border border-neutral-200 hover:border-red-300 text-neutral-500 hover:text-red-600 disabled:opacity-40 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddPoolSubmit}
            className="lg:col-span-5 p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-bold text-neutral-950">Add Pool UPI ID</h2>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pool-vpa-input" className="block text-xs font-semibold text-neutral-700">
                UPI VPA Address
              </label>
              <input
                id="pool-vpa-input"
                type="text"
                value={newVpa}
                onChange={(e) => setNewVpa(e.target.value)}
                placeholder="e.g. desk08@okicici"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pool-payee-input" className="block text-xs font-semibold text-neutral-700">
                Treasury Node / Payee Label
              </label>
              <input
                id="pool-payee-input"
                type="text"
                value={newPayeeName}
                onChange={(e) => setNewPayeeName(e.target.value)}
                placeholder="e.g. BroPay Treasury Node 08"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pool-bank-input" className="block text-xs font-semibold text-neutral-700">
                Bank / Pool Name
              </label>
              <input
                id="pool-bank-input"
                type="text"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
                placeholder="e.g. ICICI Clearing Pool"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pool-limit-input" className="block text-xs font-semibold text-neutral-700">
                Daily Collection Limit (INR)
              </label>
              <input
                id="pool-limit-input"
                type="number"
                min={50000}
                step={50000}
                value={newDailyLimit}
                onChange={(e) => setNewDailyLimit(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
              />
            </div>

            {poolFormError && (
              <p className="text-xs text-red-600" role="alert">
                {poolFormError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add UPI ID to Pool</span>
            </button>
          </form>
        </section>
      )}

      {/* TAB 7: APP & APK DISTRIBUTION */}
      {activeTab === 'appDistribution' && (
        <section
          aria-label="App and APK distribution"
          data-testid="admin-app-distribution-section"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-neutral-950">
                  Public User Links (Web &amp; Direct Android APK)
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Share the Web link or direct APK download link with users — no GitHub login needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyText('shareMsg', buildShareInviteMessage())}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedKey === 'shareMsg' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Invite Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Copy Share Invite</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-950">
                    1. Web App Link (Shows &ldquo;Download APK&rdquo; button automatically)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText('webUrl', PUBLIC_WEB_APP_URL)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-[11px] font-bold text-neutral-800 inline-flex items-center gap-1"
                  >
                    {copiedKey === 'webUrl' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-xs text-amber-800 break-all">
                  {PUBLIC_WEB_APP_URL}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-neutral-950">
                    2. Direct Public APK Download URL (Always points to latest release)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyText('apkUrl', PUBLIC_APK_DOWNLOAD_URL)}
                      className="min-h-[32px] px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-[11px] font-bold text-neutral-800 inline-flex items-center gap-1"
                    >
                      {copiedKey === 'apkUrl' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy APK Link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={PUBLIC_APK_DOWNLOAD_URL}
                      download="BroPay-Android.apk"
                      className="min-h-[32px] px-2.5 rounded-lg bg-neutral-950 text-[#FFD600] text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
                <p className="font-mono text-xs text-neutral-800 break-all">
                  {PUBLIC_APK_DOWNLOAD_URL}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-xs text-neutral-600">
              <p className="font-bold text-neutral-950">
                How Future Updates Work Automatically
              </p>
              <p>
                • <strong>Web App</strong>: Pushing to <span className="font-mono">main</span> redeploys Vercel with a new <span className="font-mono">/version.json</span>. Open browser tabs show an instant &ldquo;Update Now&rdquo; refresh bar.
              </p>
              <p>
                • <strong>Android APK</strong>: GitHub Actions auto-increments <span className="font-mono">versionCode</span>, signs every APK with the same fixed keystore (<span className="font-mono">bropay-debug.p12</span>), and updates the public <span className="font-mono">latest</span> Release. Old APKs detect the higher build and install updates right on top without losing login or balance.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-4 h-fit">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-neutral-950">
                  Live Release Status
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Checks Vercel manifest &amp; GitHub public release
                </p>
              </div>
              {onRefreshAppUpdate && (
                <button
                  type="button"
                  onClick={() => {
                    void onRefreshAppUpdate();
                  }}
                  disabled={checkingAppUpdate}
                  className="min-h-[36px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-bold text-neutral-950 inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-amber-600 ${checkingAppUpdate ? 'animate-spin' : ''}`}
                  />
                  <span>{checkingAppUpdate ? 'Checking' : 'Refresh'}</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-neutral-500">Current Web Version</span>
                <span className="font-mono font-bold text-neutral-950">
                  v{getCurrentWebVersion()}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-neutral-500">Live GitHub APK Build</span>
                <span className="font-mono font-bold text-amber-700">
                  {appUpdateInfo?.githubRelease?.buildNumber
                    ? `v${appUpdateInfo.githubRelease.version} (Build #${appUpdateInfo.githubRelease.buildNumber})`
                    : 'Awaiting first Release run'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-neutral-500">APK Size</span>
                <span className="font-mono font-semibold text-neutral-950">
                  {formatApkSizeMb(appUpdateInfo?.githubRelease?.sizeBytes) ?? '—'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-neutral-500">In-Place Upgrade Key</span>
                <span className="font-mono font-semibold text-emerald-700">
                  bropay-debug.p12
                </span>
              </div>
            </div>

            <a
              href={GITHUB_RELEASES_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-[#FFD600] text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <span>View GitHub Public Release Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      )}

      {/* TAB 8: AUDIT LOG */}
      {activeTab === 'audit' && (
        <section aria-label="Admin audit log" className="rounded-2xl bg-white border border-neutral-200 shadow-xs divide-y divide-neutral-200">
          {auditLog.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-bold text-neutral-950">No admin audit entries yet</p>
              <p className="text-xs text-neutral-500 mt-1">
                Order approvals, wallet updates, and UPI pool actions will be logged here.
              </p>
            </div>
          ) : (
            auditLog.map((entry) => (
              <div key={entry.id} className="p-4 flex items-center justify-between gap-3 text-xs overflow-hidden">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-neutral-950 truncate">{entry.action}</p>
                  <p className="text-neutral-500 mt-0.5 truncate">
                    Target: <span className="font-semibold text-amber-700">{entry.target}</span> · By {entry.actor}
                  </p>
                </div>
                <span className="font-mono text-neutral-500 tabular-nums whitespace-nowrap shrink-0">
                  {entry.timestamp}
                </span>
              </div>
            ))
          )}
        </section>
      )}

      {/* MODAL: MANAGE USER PROFILE, WALLET & MODERATION */}
      {managedUser && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-user-title"
          data-testid="admin-manage-user-modal"
        >
          <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-700">
                  User Control Console · {managedUser.id}
                </p>
                <h2 id="manage-user-title" className="text-xl font-bold text-neutral-950 mt-0.5">
                  {managedUser.name}
                </h2>
                <p className="text-xs text-neutral-500 font-mono mt-0.5">
                  IP {managedUser.ipAddress} · {managedUser.locationLabel} ({managedUser.ispName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagedUserId(null)}
                aria-label="Close manage user modal"
                className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Section A: Account Status & Wallet Freeze */}
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-950 inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  Account Moderation &amp; Wallet Lock
                </span>
                <span className={`text-xs font-bold uppercase ${statusColorClass(managedUser.accountStatus)}`}>
                  Current: {managedUser.accountStatus} {managedUser.walletFrozen ? '· Frozen' : ''}
                </span>
              </div>

              <input
                type="text"
                value={moderationReason}
                onChange={(e) => setModerationReason(e.target.value)}
                placeholder="Reason / admin remark (optional)"
                aria-label="Moderation reason"
                className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateUser(
                      managedUser.id,
                      { accountStatus: 'active', walletFrozen: false, statusReason: undefined },
                      'Activated user & unfroze wallet'
                    )
                  }
                  className="min-h-[40px] rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                >
                  Activate
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateUser(
                      managedUser.id,
                      {
                        accountStatus: 'blocked',
                        statusReason: moderationReason.trim() || RESTRICTED_ACCOUNT_MESSAGE,
                      },
                      'Blocked user account'
                    )
                  }
                  className="min-h-[40px] rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-800 text-xs font-bold"
                >
                  Block User
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateUser(
                      managedUser.id,
                      {
                        accountStatus: 'banned',
                        walletFrozen: true,
                        statusReason: moderationReason.trim() || BANNED_ACCOUNT_MESSAGE,
                      },
                      'Banned user account & froze wallet'
                    )
                  }
                  className="min-h-[40px] rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 text-xs font-bold"
                >
                  Ban User
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateUser(
                      managedUser.id,
                      { walletFrozen: !managedUser.walletFrozen },
                      managedUser.walletFrozen ? 'Unfroze user wallet' : 'Froze user wallet'
                    )
                  }
                  className="min-h-[40px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 text-neutral-950 text-xs font-bold inline-flex items-center justify-center gap-1"
                >
                  {managedUser.walletFrozen ? (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Unfreeze</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Freeze Wallet</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Section B: Wallet INR & USDT Adjustment */}
            <form
              onSubmit={handleWalletSubmit}
              className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-950 inline-flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-amber-600" />
                  Manage Wallet Balance
                </span>
                <span className="text-xs font-mono text-amber-700 font-bold">
                  INR: {formatCurrency(managedUser.walletBalanceInr)} · USDT: {managedUser.usdtBalance.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['credit', 'debit', 'set'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWalletMode(m)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold capitalize ${
                      walletMode === m
                        ? 'bg-[#FFD600] text-[#0A0A0A]'
                        : 'bg-white border border-neutral-200 text-neutral-700'
                    }`}
                  >
                    {m === 'set' ? 'Set Exact' : `${m} INR`}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={walletAmountStr}
                  onChange={(e) => setWalletAmountStr(e.target.value)}
                  aria-label="Wallet INR adjustment amount"
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs font-mono font-bold text-neutral-950 outline-none"
                />
                <input
                  type="text"
                  value={walletNote}
                  onChange={(e) => setWalletNote(e.target.value)}
                  aria-label="Wallet adjustment note"
                  placeholder="Ledger note"
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
                />
              </div>

              {walletAdjustError && (
                <p className="text-xs text-red-600" role="alert">
                  {walletAdjustError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Apply INR Balance Change
                </button>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="any"
                    value={usdtDeltaStr}
                    onChange={(e) => setUsdtDeltaStr(e.target.value)}
                    aria-label="USDT delta"
                    className="w-20 min-h-[40px] px-2.5 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const d = Number(usdtDeltaStr);
                      if (Number.isFinite(d) && d !== 0) {
                        onAdjustUserUsdt(managedUser.id, d);
                      }
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-xs font-bold text-amber-800 inline-flex items-center gap-1"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>+USDT</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Section C: Edit Full Profile Details */}
            <form
              onSubmit={handleSaveUserProfile}
              className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
            >
              <p className="text-xs font-bold text-neutral-950">Edit User Profile</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="admin-edit-name" className="block text-neutral-600 mb-1">Full Name</label>
                  <input
                    id="admin-edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-neutral-950 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-edit-email" className="block text-neutral-600 mb-1">Email</label>
                  <input
                    id="admin-edit-email"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-neutral-950 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-edit-phone" className="block text-neutral-600 mb-1">Phone</label>
                  <input
                    id="admin-edit-phone"
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-neutral-950 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-edit-upi" className="block text-neutral-600 mb-1">Linked UPI ID</label>
                  <input
                    id="admin-edit-upi"
                    type="text"
                    value={editUpiId}
                    onChange={(e) => setEditUpiId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 font-mono text-neutral-950 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-edit-count-limit" className="block text-neutral-600 mb-1">
                    Daily Withdrawal Count Limit (Blank = Unlimited)
                  </label>
                  <input
                    id="admin-edit-count-limit"
                    type="number"
                    min={1}
                    max={100}
                    placeholder="Unlimited"
                    value={editDailyCountLimit}
                    onChange={(e) => setEditDailyCountLimit(e.target.value)}
                    data-testid="admin-edit-daily-count-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 font-mono text-neutral-950 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-edit-amount-limit" className="block text-neutral-600 mb-1">
                    Daily Withdrawal Limit INR (Blank = Unlimited)
                  </label>
                  <input
                    id="admin-edit-amount-limit"
                    type="number"
                    min={100}
                    max={10000000}
                    step={500}
                    placeholder="Unlimited"
                    value={editDailyAmountLimit}
                    onChange={(e) => setEditDailyAmountLimit(e.target.value)}
                    data-testid="admin-edit-daily-amount-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 font-mono text-neutral-950 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="admin-edit-rule-note" className="block text-neutral-600 mb-1">
                    Withdrawal Rule Note (Shown only in user&rsquo;s Withdrawal window)
                  </label>
                  <input
                    id="admin-edit-rule-note"
                    type="text"
                    maxLength={240}
                    placeholder="Optional payout rule or notice (leave blank for none)"
                    value={editWithdrawalRuleNote}
                    onChange={(e) => setEditWithdrawalRuleNote(e.target.value)}
                    data-testid="admin-edit-withdrawal-rule-input"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-neutral-950 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="admin-edit-risk" className="block text-neutral-600 mb-1">Risk Tier</label>
                  <select
                    id="admin-edit-risk"
                    value={editRisk}
                    onChange={(e) => setEditRisk(e.target.value as AdminUserRecord['riskTier'])}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-neutral-950 outline-none"
                  >
                    <option value="VIP">VIP</option>
                    <option value="Standard">Standard</option>
                    <option value="Watchlist">Watchlist</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Save Profile &amp; Limits
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditDailyCountLimit('');
                    setEditDailyAmountLimit('');
                    setEditWithdrawalRuleNote('');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-700"
                >
                  Reset to Unlimited
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REJECT ORDER REASON */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-order-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-red-200 shadow-2xl p-5 space-y-4">
            <h2 id="reject-order-title" className="text-lg font-bold text-neutral-950">
              Reject Order {rejectTarget.order.orderCode}
            </h2>
            <p className="text-xs text-neutral-500">
              UTR: <span className="font-mono font-semibold text-neutral-950">{rejectTarget.utr}</span> · Amount:{' '}
              {formatCurrency(rejectTarget.order.totalPayableInr)}
            </p>
            <div>
              <label htmlFor="reject-reason-input" className="block text-xs font-semibold text-neutral-700 mb-1">
                Rejection Reason
              </label>
              <input
                id="reject-reason-input"
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-red-400 text-xs text-neutral-950 outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="min-h-[42px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  onOrderDecision(target.id, 'rejected', rejectReason.trim() || 'Rejected by Admin');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REJECT WITHDRAWAL REASON */}
      {withdrawRejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-withdraw-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-red-200 shadow-2xl p-5 space-y-4">
            <h2 id="reject-withdraw-title" className="text-lg font-bold text-neutral-950">
              Fail Withdrawal {withdrawRejectTarget.referenceId}
            </h2>
            <p className="text-xs text-neutral-500">
              Method: <span className="font-semibold text-neutral-950">{withdrawRejectTarget.methodLabel}</span> ({withdrawRejectTarget.methodIdentifier}) · Amount:{' '}
              {formatCurrency(withdrawRejectTarget.amount)}
            </p>
            <div>
              <label htmlFor="reject-withdraw-reason-input" className="block text-xs font-semibold text-neutral-700 mb-1">
                Failure Reason (Shown to User)
              </label>
              <input
                id="reject-withdraw-reason-input"
                type="text"
                value={withdrawRejectReason}
                onChange={(e) => setWithdrawRejectReason(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-red-400 text-xs text-neutral-950 outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setWithdrawRejectTarget(null)}
                className="min-h-[42px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = withdrawRejectTarget;
                  setWithdrawRejectTarget(null);
                  onWithdrawalDecision(
                    target.id,
                    'rejected',
                    withdrawRejectReason.trim() || 'Payout failed by Admin'
                  );
                }}
                className="min-h-[42px] px-4 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold"
              >
                Confirm Failure &amp; Refund
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RECEIPT PREVIEW */}
      {receiptModalOrder && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-preview-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="receipt-preview-title" className="text-base font-bold text-neutral-950">
                Payment Receipt · {receiptModalOrder.order.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setReceiptModalOrder(null)}
                aria-label="Close receipt preview"
                className="min-h-[36px] min-w-[36px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {receiptModalOrder.receiptDataUrl ? (
              <img
                src={receiptModalOrder.receiptDataUrl}
                alt={`Uploaded receipt for UTR ${receiptModalOrder.utr}`}
                className="w-full max-h-72 object-contain rounded-xl bg-neutral-50 border border-neutral-200"
              />
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 border border-neutral-200 text-center space-y-2">
                <p className="text-xs font-mono font-semibold text-amber-700">
                  {receiptModalOrder.receiptFileName}
                </p>
                <p className="text-xs text-neutral-500">
                  UTR {receiptModalOrder.utr} · {receiptModalOrder.upiAppName} → {receiptModalOrder.poolUpiVpa}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
