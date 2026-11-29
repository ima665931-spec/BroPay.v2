import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Fingerprint,
  Headphones,
  HelpCircle,
  IndianRupee,
  Lock,
  LogOut,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
import { ReferAndEarnSection } from '../components/ReferAndEarnSection';
import { HELP_FAQS } from '../data/catalog';
import type {
  AppSettings,
  ReferralInvite,
  Transaction,
  UserProfile,
} from '../types/bropay';
import type { BiometricMethod } from '../utils/biometric';
import type { RewardHistoryEntry } from '../utils/bropaySections';
import { formatCurrency } from '../utils/finance';

type MyOrdersSheetKind = 'balance' | 'earn' | 'buy' | 'sell' | null;

interface ProfileScreenProps {
  user: UserProfile;
  isAdmin: boolean;
  walletBalance: number;
  settings: AppSettings;
  biometricMethod: BiometricMethod;
  referralCode: string;
  referrals: ReferralInvite[];
  redeemedPoints: number;
  rewardHistory: RewardHistoryEntry[];
  transactions: Transaction[];
  onInviteFriend: (friendName: string, friendEmail: string) => void;
  onCompleteReferralJoin: (referralId: string) => void;
  onRedeemPoints: () => void;
  onChangeBiometricMethod: (method: BiometricMethod) => void;
  onLockVaultNow: () => void;
  onUpdateSetting: (key: keyof AppSettings) => void;
  onOpenServiceModal: () => void;
  onOpenOrderCheck: () => void;
  onOpenAdminPanel: () => void;
  onOpenExpoGuide: () => void;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  isAdmin,
  walletBalance,
  settings,
  biometricMethod,
  referralCode,
  referrals,
  redeemedPoints,
  rewardHistory,
  transactions,
  onInviteFriend,
  onCompleteReferralJoin,
  onRedeemPoints,
  onChangeBiometricMethod,
  onLockVaultNow,
  onUpdateSetting,
  onOpenServiceModal,
  onOpenOrderCheck,
  onOpenAdminPanel,
  onOpenExpoGuide,
  onLogout,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [recordsSheet, setRecordsSheet] = useState<MyOrdersSheetKind>(null);

  const memberUid = useMemo(() => {
    const clean = user.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return clean.slice(0, 8) || 'USER';
  }, [user.id]);

  const { todayEarnInr, totalEarnInr } = useMemo(() => {
    let today = 0;
    let total = 0;
    for (const r of rewardHistory) {
      total += r.amountInr;
      if (
        r.timestamp.toLowerCase().includes('just now') ||
        r.timestamp.toLowerCase().includes('today')
      ) {
        today += r.amountInr;
      }
    }
    return {
      todayEarnInr: Math.round(today * 100) / 100,
      totalEarnInr: Math.round(total * 100) / 100,
    };
  }, [rewardHistory]);

  const buyOrders = useMemo(
    () => transactions.filter((t) => t.type === 'invest'),
    [transactions]
  );

  const sellOrders = useMemo(
    () => transactions.filter((t) => t.type === 'withdraw' || t.type === 'transfer'),
    [transactions]
  );

  const settingRows: {
    key: keyof AppSettings;
    label: string;
    description: string;
  }[] = [
    {
      key: 'biometricLock',
      label: 'Biometric App Lock',
      description: 'Require Face ID or Fingerprint before opening BroPay',
    },
    {
      key: 'pushAlerts',
      label: 'Transaction & ROI Alerts',
      description: 'Instant push notifications for deposits, payouts & market moves',
    },
    {
      key: 'twoFactorEnabled',
      label: '2-Step Withdrawal Guard',
      description: 'Extra OTP confirmation on bank withdrawals above ₹10,000',
    },
    {
      key: 'autoReinvestDividends',
      label: 'Auto-Reinvest Yield Payouts',
      description: 'Compound monthly fixed yield payouts automatically',
    },
  ];

  return (
    <div className="space-y-6">
      {/* My BroPay Member Header + Gold Earnings Card matching Screenshot 5 */}
      <section
        aria-label="Member Earnings Overview"
        data-testid="my-profile-header"
        className="space-y-4"
      >
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-[#FFD600]/60 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-xl flex items-center justify-center shrink-0">
              {user.initials}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">{user.email}</h1>
            <p className="text-xs font-mono text-neutral-400 mt-0.5">
              UID: {memberUid} · {user.name}
            </p>
          </div>
        </div>

        {/* Yellow Earnings Summary Card (Today's Earn | Total's Earn) */}
        <div className="p-5 rounded-2xl bg-[#FFD600] text-[#0A0A0A] grid grid-cols-2 divide-x divide-[#0A0A0A]/20">
          <div className="text-center pr-3">
            <p className="text-xs font-semibold text-[#0A0A0A]/80">Today&apos;s Earn</p>
            <p
              className="text-2xl font-extrabold font-mono tabular-nums mt-1"
              data-testid="profile-today-earn"
            >
              ₹{todayEarnInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="text-center pl-3">
            <p className="text-xs font-semibold text-[#0A0A0A]/80">Total&apos;s Earn</p>
            <p
              className="text-2xl font-extrabold font-mono tabular-nums mt-1"
              data-testid="profile-total-earn"
            >
              ₹{totalEarnInr.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* My Orders 4-Icon Quick Grid matching Screenshot 5 */}
        <div className="p-5 rounded-2xl bg-[#141414] border border-neutral-800 space-y-4">
          <h2 className="text-base font-bold text-white">My Orders</h2>
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setRecordsSheet('balance')}
              data-testid="my-orders-balance-btn"
              className="flex flex-col items-center gap-2 p-2.5 rounded-xl hover:bg-[#0A0A0A] transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-[#FFD600] flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-neutral-200">Balance</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('earn')}
              data-testid="my-orders-earn-btn"
              className="flex flex-col items-center gap-2 p-2.5 rounded-xl hover:bg-[#0A0A0A] transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <IndianRupee className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-neutral-200">Earn Record</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('buy')}
              data-testid="my-orders-buy-btn"
              className="flex flex-col items-center gap-2 p-2.5 rounded-xl hover:bg-[#0A0A0A] transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                <ArrowDownLeft className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-neutral-200">Buy Order</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('sell')}
              data-testid="my-orders-sell-btn"
              className="flex flex-col items-center gap-2 p-2.5 rounded-xl hover:bg-[#0A0A0A] transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-neutral-200">Sell Order</span>
            </button>
          </div>
        </div>

        {/* Service, Order Check, Admin Panel Rows matching Screenshot 5 */}
        <div className="rounded-2xl bg-[#141414] border border-neutral-800 divide-y divide-neutral-800 overflow-hidden">
          <button
            type="button"
            onClick={onOpenServiceModal}
            data-testid="profile-service-row"
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#191919] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Headphones className="w-5 h-5 text-[#FFD600]" />
              <span className="text-sm font-semibold text-white">Service</span>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          </button>

          <button
            type="button"
            onClick={onOpenOrderCheck}
            data-testid="profile-order-check-row"
            className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#191919] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <ClipboardCheck className="w-5 h-5 text-[#FFD600]" />
              <span className="text-sm font-semibold text-white">Order Check</span>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              data-testid="profile-admin-panel-row"
              className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#191919] transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#FFD600]" />
                <span className="text-sm font-semibold text-white">Admin Panel</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-500" />
            </button>
          )}
        </div>
      </section>

      <PromoShowcaseBanner
        testId="profile-referral-banner"
        eyebrow="BroPay Referral Program"
        highlightBadge={`Code: ${referralCode}`}
        title="Invite friends & unlock +250 bonus points each"
        subtitle="Earn +50 points as soon as you invite a friend and +200 more when they join. Redeem 100 pts = ₹50 cash."
        ctaLabel="Invite a Friend"
        onAction={() => {
          document
            .getElementById('ref-friend-name')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          document.getElementById('ref-friend-name')?.focus();
        }}
        imageSrc="/src/assets/images/banner_referral_gold_1795453637773.jpg"
        imageAlt="BroPay Referral Program gold coin banner"
      />

      {/* Account Details Card */}
      <section
        aria-label="User Information"
        className="p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#0A0A0A] font-extrabold text-lg flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">{user.name}</h2>
              <p className="text-xs text-[#FFD600] mt-0.5">
                Signed in via {user.authProvider} · Member since {user.memberSince}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenExpoGuide}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Smartphone className="w-4 h-4 text-[#FFD600]" />
            <span>Expo APK &amp; Logo Guide</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 mt-4 border-t border-neutral-800 text-xs">
          <div>
            <p className="text-neutral-400">BroPay UPI Handle</p>
            <p className="font-mono font-semibold text-white mt-0.5 truncate">
              {user.upiId}
            </p>
          </div>
          <div>
            <p className="text-neutral-400">Registered Phone</p>
            <p className="font-mono font-semibold text-white mt-0.5">
              {user.phone || 'Not linked'}
            </p>
          </div>
          <div>
            <p className="text-neutral-400">Daily Wallet Limit</p>
            <p className="font-mono font-semibold text-[#FFD600] mt-0.5">
              ₹2,00,000
            </p>
          </div>
        </div>
      </section>

      {/* Refer & Earn */}
      <ReferAndEarnSection
        userName={user.name}
        isAdmin={isAdmin}
        referralCode={referralCode}
        referrals={referrals}
        redeemedPoints={redeemedPoints}
        onInviteFriend={onInviteFriend}
        onCompleteReferralJoin={onCompleteReferralJoin}
        onRedeemPoints={onRedeemPoints}
      />

      {/* Settings + Help & Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section
          aria-label="Account Settings"
          className="lg:col-span-6 p-5 rounded-2xl bg-[#141414] border border-neutral-800"
        >
          <h2 className="text-base font-bold text-white mb-4">Security &amp; Settings</h2>
          <div className="divide-y divide-neutral-800">
            {settingRows.map((row) => {
              const enabled = settings[row.key];
              return (
                <div key={row.key} className="py-3.5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{row.label}</p>
                      <p className="text-xs text-neutral-400 mt-0.5">{row.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={row.label}
                      onClick={() => onUpdateSetting(row.key)}
                      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                        enabled ? 'bg-[#FFD600]' : 'bg-neutral-800'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full transition-transform ${
                          enabled
                            ? 'translate-x-5 bg-[#0A0A0A]'
                            : 'translate-x-0 bg-neutral-400'
                        }`}
                      />
                    </button>
                  </div>

                  {row.key === 'biometricLock' && enabled && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0A0A0A] border border-neutral-800">
                        <button
                          type="button"
                          onClick={() => onChangeBiometricMethod('face')}
                          aria-pressed={biometricMethod === 'face'}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            biometricMethod === 'face'
                              ? 'bg-[#FFD600] text-[#0A0A0A]'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <ScanFace className="w-3.5 h-3.5" />
                          <span>Face ID</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeBiometricMethod('fingerprint')}
                          aria-pressed={biometricMethod === 'fingerprint'}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            biometricMethod === 'fingerprint'
                              ? 'bg-[#FFD600] text-[#0A0A0A]'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          <Fingerprint className="w-3.5 h-3.5" />
                          <span>Fingerprint</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={onLockVaultNow}
                        data-testid="lock-vault-btn"
                        className="min-h-[36px] px-3 rounded-xl bg-[#0A0A0A] border border-[#FFD600]/40 hover:bg-[#FFD600]/10 text-xs font-bold text-[#FFD600] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Lock Vault Now</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Help & Support */}
        <section
          aria-label="Help and Support"
          className="lg:col-span-6 p-5 rounded-2xl bg-[#141414] border border-neutral-800"
        >
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle className="w-4 h-4 text-[#FFD600]" />
            <h2 className="text-base font-bold text-white">Help &amp; Support</h2>
          </div>

          <div className="divide-y divide-neutral-800">
            {HELP_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full min-h-[40px] flex items-center justify-between gap-3 text-left text-sm font-semibold text-white hover:text-[#FFD600] transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#FFD600] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="text-xs text-neutral-400 mt-2 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* LogOut Button matching Screenshot 5 */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[48px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>LogOut</span>
        </button>
      </div>

      {/* My Orders Interactive Records Sheet (Balance / Earn Record / Buy Order / Sell Order) */}
      {recordsSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          data-testid="my-orders-sheet"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#141414] border border-[#FFD600]/35 p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {recordsSheet === 'balance'
                  ? 'BroPay Balance Summary'
                  : recordsSheet === 'earn'
                  ? 'Earn Record'
                  : recordsSheet === 'buy'
                  ? 'Buy Order History'
                  : 'Sell Order History'}
              </h2>
              <button
                type="button"
                onClick={() => setRecordsSheet(null)}
                aria-label="Close records sheet"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {recordsSheet === 'balance' && (
              <div className="p-5 rounded-2xl bg-[#0A0A0A] border border-neutral-800 space-y-2">
                <p className="text-xs text-neutral-400">Available INR Balance</p>
                <p className="text-3xl font-extrabold font-mono text-[#FFD600] tabular-nums">
                  {formatCurrency(walletBalance)}
                </p>
                <p className="text-xs text-neutral-400">
                  Total Rewards Earned: ₹{totalEarnInr.toLocaleString('en-IN')}
                </p>
              </div>
            )}

            {recordsSheet === 'earn' && (
              <div className="space-y-2.5">
                {rewardHistory.length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-8">No earnings yet.</p>
                ) : (
                  rewardHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{item.title}</p>
                        <p className="text-neutral-400">
                          {item.category} · {item.timestamp}
                        </p>
                      </div>
                      <span className="font-mono font-extrabold text-[#FFD600]">
                        +₹{item.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {(recordsSheet === 'buy' || recordsSheet === 'sell') && (
              <div className="space-y-2.5">
                {(recordsSheet === 'buy' ? buyOrders : sellOrders).length === 0 ? (
                  <p className="text-xs text-neutral-400 text-center py-8">
                    No {recordsSheet} orders recorded yet.
                  </p>
                ) : (
                  (recordsSheet === 'buy' ? buyOrders : sellOrders).map((txn) => (
                    <div
                      key={txn.id}
                      className="p-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{txn.title}</p>
                        <p className="text-neutral-400 truncate">
                          {txn.subtitle} · {txn.status.toUpperCase()}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#FFD600] shrink-0">
                        {formatCurrency(Math.abs(txn.amount))}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
