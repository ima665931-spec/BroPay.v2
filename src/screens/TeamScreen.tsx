import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  HelpCircle,
  MoreHorizontal,
  Share2,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  ReferralInvite,
  ReferralPayoutEntry,
  UserProfile,
} from '../types/bropay';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
  buildReferralLink,
  buildReferralShareText,
} from '../utils/referrals';

interface TeamScreenProps {
  user: UserProfile;
  isAdmin?: boolean;
  referralCode: string;
  referrals: ReferralInvite[];
  referralPayouts?: ReferralPayoutEntry[];
  redeemedPoints?: number;
  onBack: () => void;
  onInviteFriend?: (friendName: string, friendEmail: string) => void;
  onCompleteReferralJoin?: (referralId: string) => void;
  onRedeemPoints?: () => void;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  initials: string;
  referralsCount: number;
  rewardsInr: number;
  avatarGradient: string;
  photoURL?: string;
  isCurrentUser?: boolean;
}

const COMMUNITY_LEADERS: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
  {
    id: 'lb-rahul',
    name: 'Rahul S.',
    initials: 'RS',
    referralsCount: 50,
    rewardsInr: 4250,
    avatarGradient: 'from-amber-400 to-orange-500',
  },
  {
    id: 'lb-priya',
    name: 'Priya M.',
    initials: 'PM',
    referralsCount: 42,
    rewardsInr: 3680,
    avatarGradient: 'from-orange-500 to-amber-600',
  },
  {
    id: 'lb-arjun',
    name: 'Arjun K.',
    initials: 'AK',
    referralsCount: 9,
    rewardsInr: 890,
    avatarGradient: 'from-yellow-500 to-amber-600',
  },
  {
    id: 'lb-sneha',
    name: 'Sneha T.',
    initials: 'ST',
    referralsCount: 6,
    rewardsInr: 540,
    avatarGradient: 'from-amber-500 to-orange-600',
  },
];

export const TeamScreen: React.FC<TeamScreenProps> = ({
  user,
  referralCode,
  referrals,
  referralPayouts = [],
  onBack,
}) => {
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const verifiedJoinedReferrals = useMemo(
    () => referrals.filter((r) => r.status === 'joined'),
    [referrals]
  );

  const uniqueActiveBuyersCount = useMemo(() => {
    const buyerIds = new Set<string>();
    referralPayouts.forEach((p) => {
      if (p.buyerId) buyerIds.add(p.buyerId);
    });
    verifiedJoinedReferrals.forEach((r) => {
      if (r.friendEmail) buyerIds.add(r.friendEmail.toLowerCase());
    });
    return Math.max(verifiedJoinedReferrals.length, buyerIds.size);
  }, [referralPayouts, verifiedJoinedReferrals]);

  const totalCommissionCashInr = useMemo(
    () =>
      Math.round(
        referralPayouts.reduce((sum, p) => sum + (p.totalCommissionInr || 0), 0) * 100
      ) / 100,
    [referralPayouts]
  );

  const sortedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const youEntry: LeaderboardEntry = {
      id: 'lb-you',
      name: 'You',
      initials: user.initials || 'YO',
      referralsCount: uniqueActiveBuyersCount,
      rewardsInr: Math.round(totalCommissionCashInr),
      avatarGradient: 'from-[#FFD600] to-orange-500',
      photoURL: user.photoURL,
      isCurrentUser: true,
    };
    return [...COMMUNITY_LEADERS, youEntry].sort(
      (a, b) => b.rewardsInr - a.rewardsInr || b.referralsCount - a.referralsCount
    );
  }, [uniqueActiveBuyersCount, totalCommissionCashInr, user.initials, user.photoURL]);

  const userRank = useMemo(() => {
    const idx = sortedLeaderboard.findIndex((item) => item.isCurrentUser);
    return idx >= 0 ? idx + 1 : 5;
  }, [sortedLeaderboard]);

  const topThreeLeaderboard = useMemo(() => {
    const topTwo = COMMUNITY_LEADERS.slice(0, 2);
    const youEntry = sortedLeaderboard.find((item) => item.isCurrentUser)!;
    if (totalCommissionCashInr >= topTwo[1].rewardsInr) {
      return sortedLeaderboard.slice(0, 3);
    }
    return [...topTwo, youEntry];
  }, [totalCommissionCashInr, sortedLeaderboard]);

  const referralLink = useMemo(
    () => buildReferralLink(referralCode),
    [referralCode]
  );

  const shareText = useMemo(
    () => buildReferralShareText(referralCode, user.name),
    [referralCode, user.name]
  );

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareText)}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(referralCode);
    } catch {
      // Clipboard fallback ignored
    }
    setCopied(true);
    setFeedbackMsg(`Referral code ${referralCode} copied.`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard?.writeText(referralLink);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedLink(true);
    setFeedbackMsg(`Link copied! Auto-applies code ${referralCode} on signup.`);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShareInvite = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join BroPay & Earn Rewards',
          text: shareText,
          url: referralLink,
        });
        setFeedbackMsg('Referral link & code shared successfully.');
        return;
      }
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // User dismissed or clipboard fallback
    }
    setFeedbackMsg(`Invite message with link & code ${referralCode} copied.`);
  };

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // ignore
    }
    setFeedbackMsg(`Copied link + code ${referralCode}! Paste in Instagram DM or Story.`);
  };

  return (
    <div data-testid="team-referral-screen" className="w-full space-y-3.5">
      {/* Top Edge-to-Edge Mother-Theme Container */}
      <div className="rounded-2xl bg-white border border-amber-200/90 shadow-xs overflow-hidden">
        <header className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-amber-100">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            data-testid="team-back-btn"
            className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-amber-50 flex items-center justify-center text-neutral-950 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1 className="text-base sm:text-lg font-extrabold text-neutral-950 tracking-tight">
            Team &amp; Referrals
          </h1>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="How Refer and Earn works"
            data-testid="team-help-btn"
            className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-amber-50 flex items-center justify-center text-amber-700 transition-colors"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </header>

        {/* Clean Hero Banner */}
        <div className="p-3.5 space-y-3">
          <div className="relative w-full overflow-hidden rounded-xl border border-amber-200/80 bg-amber-50/40">
            {!heroImgFailed ? (
              <img
                src="/assets/aistudio/image_f13afb0d.png"
                alt="Invite Friends, Earn Rewards! Share your referral code and earn commission on every order."
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full aspect-[368/145] object-cover object-center block"
              />
            ) : (
              <div className="w-full py-5 px-4 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-neutral-950 leading-tight">
                    Build Your Team, <span className="text-orange-600">Earn Real Cash</span>
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1">
                    ₹{REFERRAL_FIRST_ORDER_FLAT_INR} on friend&apos;s 1st order + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on every buy order.
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
              </div>
            )}
          </div>

          {/* Tracked Link + Code */}
          <div className="p-3.5 rounded-xl bg-neutral-50 border border-amber-200 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-neutral-950">Auto-Track Invite Link</span>
                <span className="font-semibold text-emerald-700">Auto-fills on signup</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex-1 min-h-[42px] px-3 rounded-xl border border-neutral-200 bg-white flex items-center justify-between gap-2 min-w-0">
                  <span
                    data-testid="referral-link-value"
                    className="font-mono text-xs font-semibold text-neutral-800 truncate min-w-0"
                  >
                    {referralLink}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    aria-label="Copy referral link"
                    data-testid="copy-referral-link-btn"
                    className="min-h-[32px] px-2.5 rounded-lg bg-amber-50 border border-amber-200 hover:border-amber-400 text-xs font-bold text-amber-800 inline-flex items-center gap-1 shrink-0"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 min-h-[44px] px-3.5 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/70 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-800 block leading-none">
                    Referral Code
                  </span>
                  <span
                    data-testid="referral-code-value"
                    className="font-mono text-sm font-extrabold tracking-wider text-neutral-950 mt-0.5 block"
                  >
                    {referralCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy referral code"
                  data-testid="copy-referral-code-btn"
                  className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-amber-100 text-amber-700 flex items-center justify-center transition-colors shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleShareInvite}
                data-testid="share-now-btn"
                className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#FFD600] via-[#FFC107] to-orange-400 hover:from-[#FFC107] hover:to-orange-500 text-[#0A0A0A] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xs transition-all whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Link &amp; Code</span>
              </button>
            </div>
          </div>

          {feedbackMsg && (
            <div
              role="status"
              className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* 3-Column Metrics Strip */}
          <div className="py-3 px-2 rounded-xl bg-neutral-50 border border-neutral-200 grid grid-cols-3 divide-x divide-neutral-200 overflow-hidden">
            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <Users className="w-4 h-4 text-orange-500 shrink-0" />
                <span
                  data-testid="friends-referred-count"
                  className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tabular-nums truncate"
                >
                  {uniqueActiveBuyersCount}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">Team Members</p>
            </div>

            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                <span
                  data-testid="total-rewards-inr"
                  className="text-base sm:text-lg font-extrabold font-mono text-emerald-700 tabular-nums truncate"
                >
                  ₹{totalCommissionCashInr.toLocaleString('en-IN')}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">Cash Earned</p>
            </div>

            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                <span
                  data-testid="top-referrer-rank"
                  className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tabular-nums truncate"
                >
                  #{userRank}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5 truncate">Team Rank</p>
            </div>
          </div>

          {/* Commission Rule Info Card */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50/70 to-yellow-50 border border-amber-300 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-neutral-800 leading-snug">
              Earn <span className="font-extrabold text-orange-700">₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> when your friend completes their 1st approved buy order, plus <span className="font-extrabold text-orange-700">{(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> auto-credited to your withdrawable wallet on all future buy orders!
            </p>
          </div>

          {/* Social Quick Share Strip */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-extrabold text-neutral-950 uppercase tracking-wide shrink-0">
              Share via
            </span>
            <div className="flex items-center gap-2.5 sm:gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share referral code on WhatsApp"
                onClick={() => setFeedbackMsg('Opening WhatsApp with your BroPay referral invite.')}
                className="w-10 h-10 rounded-full bg-[#25D366] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                  <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 4.99L2 22l5.15-1.35a9.94 9.94 0 0 0 4.88 1.25h.01c5.52 0 9.99-4.47 9.99-9.99C22.03 6.47 17.55 2 12.03 2zm5.82 14.2c-.25.7-1.44 1.34-2 1.42-.51.08-1.16.11-1.87-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.31-5.09-4.51-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.36 2.46 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.57.36.08.13.08.76-.17 1.46z" />
                </svg>
              </a>

              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share referral code on Telegram"
                onClick={() => setFeedbackMsg('Opening Telegram with your BroPay referral invite.')}
                className="w-10 h-10 rounded-full bg-[#229ED9] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current -ml-0.5" aria-hidden="true">
                  <path d="M21.9 4.3c.2-.8-.6-1.4-1.3-1.1L2.6 10.2c-.8.3-.8 1.5.1 1.8l4.5 1.4 1.7 5.4c.2.7 1.1.9 1.6.4l2.5-2.5 4.8 3.5c.6.5 1.5.1 1.7-.7L21.9 4.3zm-4.1 3.3-7.6 6.8-.3 3.1-1.3-4.1 9.2-5.8z" />
                </svg>
              </a>

              <button
                type="button"
                onClick={handleInstagramShare}
                aria-label="Share referral code on Instagram"
                className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleShareInvite}
                aria-label="More sharing options"
                className="w-10 h-10 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Top Leaderboard Preview */}
          <section
            aria-label="Referral Leaderboard"
            data-testid="referral-leaderboard"
            className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-neutral-950">Referral Leaderboard</h2>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                data-testid="leaderboard-see-all-btn"
                className="min-h-[30px] text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1"
              >
                <span>See All</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-neutral-200 mt-3 overflow-hidden">
              {topThreeLeaderboard.map((entry, idx) => {
                const rankNum = idx + 1;
                const badgeColor =
                  rankNum === 1
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : rankNum === 2
                    ? 'bg-neutral-300 text-neutral-900'
                    : 'bg-orange-500 text-white';

                return (
                  <div key={entry.id} className="px-2 flex flex-col items-center text-center min-w-0">
                    <div className="relative">
                      {entry.photoURL ? (
                        <img
                          src={entry.photoURL}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-amber-300"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-full bg-gradient-to-br ${entry.avatarGradient} text-white font-bold text-xs flex items-center justify-center shadow-xs`}
                        >
                          {entry.initials}
                        </div>
                      )}
                      <span
                        className={`absolute -top-1 -left-1 w-5 h-5 rounded-full ${badgeColor} text-[10px] font-extrabold flex items-center justify-center shadow-xs ring-2 ring-white`}
                      >
                        {rankNum}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-neutral-950 truncate mt-1.5 w-full">
                      {entry.name}
                    </p>
                    <p className="text-[10px] text-neutral-500 tabular-nums">
                      {entry.referralsCount} Referrals
                    </p>
                    <span className="mt-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-200 text-amber-900 font-mono font-bold text-xs tabular-nums">
                      ₹{entry.rewardsInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Verified Team Commission Payouts */}
      <section
        aria-label="Team Commission Payouts"
        data-testid="refer-and-earn-section"
        className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-neutral-950">
              Verified Team Commission Payouts ({referralPayouts.length})
            </h2>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Auto-credited directly to your withdrawable cash balance on every friend&apos;s settled buy order
            </p>
          </div>
          <span className="text-xs font-mono font-extrabold text-emerald-700 tabular-nums shrink-0">
            +₹{totalCommissionCashInr.toFixed(2)}
          </span>
        </div>

        {referralPayouts.length === 0 && verifiedJoinedReferrals.length === 0 ? (
          <div className="p-6 rounded-xl bg-neutral-50 border border-neutral-200 text-center space-y-1.5">
            <p className="text-xs font-bold text-neutral-900">No verified team commissions yet</p>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Share your auto-track link above. As soon as friends sign up via your link and complete an approved buy order, your ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% payout appears here!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 rounded-xl bg-neutral-50 border border-neutral-200 overflow-hidden">
            {referralPayouts.map((payout) => (
              <div
                key={payout.id}
                data-testid="referral-payout-row"
                className="px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-neutral-950 truncate">
                    {payout.buyerName} · {payout.orderCode}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                    Order ₹{payout.orderAmountInr.toLocaleString('en-IN')} ·{' '}
                    {payout.isFirstOrder ? '1st Order ₹17 + 0.7%' : '0.7% Commission'}
                  </p>
                </div>
                <span className="text-xs sm:text-sm font-mono font-extrabold text-emerald-700 tabular-nums shrink-0 whitespace-nowrap">
                  +₹{payout.totalCommissionInr.toFixed(2)}
                </span>
              </div>
            ))}

            {verifiedJoinedReferrals.map((ref) => (
              <div
                key={ref.id}
                data-testid="referral-row"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-neutral-950 truncate">
                    {ref.friendName}
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">{ref.friendEmail}</p>
                </div>
                <span className="text-xs font-bold text-emerald-700 shrink-0">Joined</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Help Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-neutral-950">How Team Rewards Work</h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-neutral-600 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="font-bold text-neutral-950">1. Share Link &amp; Code {referralCode}</p>
                <p className="mt-0.5">Send your auto-track link via WhatsApp, Telegram, or Instagram. Your referral code auto-fills when friends sign up.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="font-bold text-neutral-950">2. Verified Real-Order Commission</p>
                <p className="mt-0.5">
                  You earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on your friend&apos;s 1st approved buy order, and {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on every buy order after that! Friends also get a ₹{NEWBIE_FIRST_ORDER_BONUS_INR} Newbie Bonus.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Full Leaderboard Modal */}
      {leaderboardOpen && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-neutral-950">Top Referrers</h2>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(false)}
                aria-label="Close leaderboard"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-neutral-200">
              {sortedLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`py-3 px-2 flex items-center justify-between gap-3 rounded-xl overflow-hidden ${
                    entry.isCurrentUser ? 'bg-amber-50/80' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-6 text-center font-mono text-xs font-extrabold text-amber-700 shrink-0 tabular-nums">
                      #{idx + 1}
                    </span>
                    {entry.photoURL ? (
                      <img
                        src={entry.photoURL}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-amber-300 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-full bg-gradient-to-br ${entry.avatarGradient} text-white font-bold text-xs flex items-center justify-center shrink-0`}
                      >
                        {entry.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-neutral-950 truncate">
                        {entry.isCurrentUser ? `${user.name} (You)` : entry.name}
                      </p>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {entry.referralsCount} Team Members
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-amber-100 border border-amber-200 text-amber-900 font-mono font-bold text-xs tabular-nums whitespace-nowrap shrink-0">
                    ₹{entry.rewardsInr.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
