import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Gift,
  HelpCircle,
  MoreHorizontal,
  Share2,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { ReferralInvite, UserProfile } from '../types/bropay';
import {
  INR_PER_BONUS_POINT,
  MIN_REDEEM_POINTS,
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
  buildReferralLink,
  buildReferralShareText,
  computeReferralSummary,
  validateFriendInviteInput,
} from '../utils/referrals';

interface TeamScreenProps {
  user: UserProfile;
  isAdmin?: boolean;
  referralCode: string;
  referrals: ReferralInvite[];
  redeemedPoints: number;
  onBack: () => void;
  onInviteFriend: (friendName: string, friendEmail: string) => void;
  onCompleteReferralJoin: (referralId: string) => void;
  onRedeemPoints: () => void;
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
    rewardsInr: 2500,
    avatarGradient: 'from-amber-400 to-orange-500',
  },
  {
    id: 'lb-priya',
    name: 'Priya M.',
    initials: 'PM',
    referralsCount: 42,
    rewardsInr: 2100,
    avatarGradient: 'from-orange-500 to-amber-600',
  },
  {
    id: 'lb-arjun',
    name: 'Arjun K.',
    initials: 'AK',
    referralsCount: 9,
    rewardsInr: 450,
    avatarGradient: 'from-yellow-500 to-amber-600',
  },
  {
    id: 'lb-sneha',
    name: 'Sneha T.',
    initials: 'ST',
    referralsCount: 6,
    rewardsInr: 300,
    avatarGradient: 'from-amber-500 to-orange-600',
  },
];

export const TeamScreen: React.FC<TeamScreenProps> = ({
  user,
  isAdmin = false,
  referralCode,
  referrals,
  redeemedPoints,
  onBack,
  onInviteFriend,
  onCompleteReferralJoin,
  onRedeemPoints,
}) => {
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const summary = useMemo(
    () => computeReferralSummary(referrals, redeemedPoints),
    [referrals, redeemedPoints]
  );

  const totalRewardsInr = Math.floor(summary.totalEarnedPoints * INR_PER_BONUS_POINT);
  const referredCount = referrals.length;

  const sortedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const youEntry: LeaderboardEntry = {
      id: 'lb-you',
      name: 'You',
      initials: user.initials || 'YO',
      referralsCount: referredCount,
      rewardsInr: totalRewardsInr,
      avatarGradient: 'from-[#FFD600] to-orange-500',
      photoURL: user.photoURL,
      isCurrentUser: true,
    };
    return [...COMMUNITY_LEADERS, youEntry].sort(
      (a, b) => b.referralsCount - a.referralsCount || b.rewardsInr - a.rewardsInr
    );
  }, [referredCount, totalRewardsInr, user.initials, user.photoURL]);

  const userRank = useMemo(() => {
    const idx = sortedLeaderboard.findIndex((item) => item.isCurrentUser);
    return idx >= 0 ? idx + 1 : 3;
  }, [sortedLeaderboard]);

  const topThreeLeaderboard = useMemo(() => {
    const topTwo = COMMUNITY_LEADERS.slice(0, 2);
    const youEntry = sortedLeaderboard.find((item) => item.isCurrentUser)!;
    if (referredCount >= topTwo[1].referralsCount) {
      return sortedLeaderboard.slice(0, 3);
    }
    return [...topTwo, youEntry];
  }, [referredCount, sortedLeaderboard]);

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
    setFeedbackMsg(`Referral code ${referralCode} copied to clipboard.`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard?.writeText(referralLink);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedLink(true);
    setFeedbackMsg(`Referral invite link copied! Auto-fills code ${referralCode} when friends sign up.`);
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
        setFeedbackMsg('Referral invite link & code shared successfully.');
        return;
      }
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // User dismissed or clipboard fallback
    }
    setFeedbackMsg(`Invite message with link & code ${referralCode} copied to clipboard.`);
  };

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // ignore
    }
    setFeedbackMsg(`Copied link + code ${referralCode}! Paste directly in Instagram DM or Story.`);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFriendInviteInput({
      friendName,
      friendEmail,
      existingEmails: referrals.map((r) => r.friendEmail),
    });

    if (!check.valid) {
      setInviteError(check.error ?? 'Check friend details and try again.');
      return;
    }

    setInviteError(null);
    const trimmedName = friendName.trim();
    const trimmedEmail = friendEmail.trim().toLowerCase();
    onInviteFriend(trimmedName, trimmedEmail);
    setFriendName('');
    setFriendEmail('');
    setFeedbackMsg(`Invite sent to ${trimmedName}. +50 bonus points credited.`);
  };

  const focusInviteForm = () => {
    const el = document.getElementById('ref-friend-name');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus();
  };

  const canRedeem = summary.availablePoints >= MIN_REDEEM_POINTS;

  return (
    <div data-testid="team-referral-screen" className="max-w-3xl mx-auto space-y-3.5">
      {/* Main Mother-Theme (White + Yellow + Orange) Refer & Earn Container */}
      <div className="rounded-3xl bg-white border border-amber-200/90 shadow-xs overflow-hidden pb-4">
        {/* Top Navigation Header: Back Arrow | Refer & Earn | Help (?) */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-2.5 bg-white border-b border-amber-100">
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
            Refer &amp; Earn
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

        {/* Top Full-Width Hero Background Image (Cleanly framed, zero text collision) */}
        <section
          aria-label="Invite Friends Hero Banner"
          className="px-4 sm:px-6 pt-3"
        >
          <div className="relative w-full overflow-hidden rounded-2xl border border-amber-200/80 bg-amber-50/40 shadow-xs">
            {!heroImgFailed ? (
              <img
                src="/assets/aistudio/image_f13afb0d.png"
                alt="Invite Friends, Earn Rewards! Share your referral code and get rewarded when they join."
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full aspect-[368/145] object-cover object-center scale-[1.03] block"
              />
            ) : (
              <div className="w-full py-6 px-5 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-neutral-950 leading-tight">
                    Invite Friends,{' '}
                    <span className="text-orange-600">Earn Rewards!</span>
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1 max-w-xs">
                    Share your referral code and get rewarded when they join.
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6" />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Card 1: Tracked Referral Link + Your Referral Code + Share Now */}
        <section
          aria-label="Your Referral Link and Code"
          className="mx-4 sm:mx-6 mt-3.5 p-4 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-3"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-neutral-950">
                Your Auto-Track Referral Link
              </p>
              <span className="text-xs font-semibold text-emerald-700">
                Auto-fills code on signup
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 min-h-[42px] px-3 rounded-xl border border-neutral-200 bg-neutral-50 flex items-center justify-between gap-2 min-w-0">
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
                  className="min-h-[32px] px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-xs font-bold text-amber-700 inline-flex items-center gap-1 shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-neutral-950">
              Your Referral Code
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex-1 min-h-[44px] px-3.5 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/60 flex items-center justify-between gap-2.5">
                <span
                  data-testid="referral-code-value"
                  className="font-mono text-sm sm:text-base font-extrabold tracking-wider text-neutral-950"
                >
                  {referralCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy referral code"
                  data-testid="copy-referral-code-btn"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-amber-100 text-amber-700 flex items-center justify-center transition-colors"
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
        </section>

        {feedbackMsg && (
          <div
            role="status"
            className="mx-4 sm:mx-6 mt-2.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Card 2: 3-Column Metrics Strip */}
        <section
          aria-label="Referral Summary Metrics"
          className="mx-4 sm:mx-6 mt-2.5 py-3 px-2 sm:px-4 rounded-2xl bg-neutral-50/80 border border-neutral-200 grid grid-cols-3 divide-x divide-neutral-200 overflow-hidden"
        >
          <div className="px-2 text-center min-w-0">
            <div className="flex items-center justify-center gap-1.5 min-w-0">
              <Users className="w-4 h-4 text-orange-500 shrink-0" />
              <span
                data-testid="friends-referred-count"
                className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tabular-nums truncate"
              >
                {referredCount}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
              Friends Referred
            </p>
          </div>

          <div className="px-2 text-center min-w-0">
            <div className="flex items-center justify-center gap-1.5 min-w-0">
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#FFD600] to-orange-500 border border-amber-400 text-[#0A0A0A] font-extrabold text-[10px] flex items-center justify-center shrink-0">
                ★
              </span>
              <span
                data-testid="total-rewards-inr"
                className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 tabular-nums truncate"
              >
                ₹{totalRewardsInr.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
              Total Rewards
            </p>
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
            <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
              Top Referrer
            </p>
          </div>
        </section>

        {/* Card 3: ₹17 + 0.7% Commission & ₹30 Newbie Bonus Banner */}
        <div className="mx-4 sm:mx-6 mt-2.5">
          <button
            type="button"
            onClick={focusInviteForm}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/80 to-yellow-50 hover:from-amber-100/80 hover:to-orange-100/70 border border-amber-300 flex items-center justify-between gap-2.5 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFD600] to-orange-500 text-[#0A0A0A] flex items-center justify-center shrink-0 shadow-xs">
                <Gift className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-neutral-800 leading-snug">
                Earn <span className="font-extrabold text-orange-700">₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> on your friend&apos;s 1st order + <span className="font-extrabold text-orange-700">{(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> on all future buy orders! Friends also get a <span className="font-bold text-emerald-700">₹{NEWBIE_FIRST_ORDER_BONUS_INR} Newbie Bonus</span>.
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-700 shrink-0" />
          </button>
        </div>

        {/* Row 4: Share via Social Channels */}
        <section
          aria-label="Share via social apps"
          className="mx-4 sm:mx-6 mt-3 flex items-center justify-between gap-3"
        >
          <span className="text-sm font-extrabold text-neutral-950 shrink-0">
            Share via
          </span>

          <div className="flex items-start gap-2.5 sm:gap-4">
            {/* WhatsApp */}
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

            {/* Telegram */}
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

            {/* Instagram */}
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

            {/* More */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={handleShareInvite}
                aria-label="More sharing options"
                className="w-10 h-10 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-medium text-neutral-600 mt-0.5">
                More
              </span>
            </div>
          </div>
        </section>

        {/* Card 5: Referral Leaderboard */}
        <section
          aria-label="Referral Leaderboard"
          data-testid="referral-leaderboard"
          className="mx-4 sm:mx-6 mt-3 p-3.5 rounded-2xl bg-neutral-50/70 border border-neutral-200"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-neutral-950">
              Referral Leaderboard
            </h3>
            <button
              type="button"
              onClick={() => setLeaderboardOpen(true)}
              data-testid="leaderboard-see-all-btn"
              className="min-h-[32px] text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1"
            >
              <span>See All</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="grid grid-cols-3 divide-x divide-neutral-200 mt-4 overflow-hidden">
            {topThreeLeaderboard.map((entry, idx) => {
              const rankNum = idx + 1;
              const badgeColor =
                rankNum === 1
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : rankNum === 2
                  ? 'bg-neutral-300 text-neutral-900'
                  : 'bg-orange-500 text-white';

              return (
                <div key={entry.id} className="px-2 sm:px-3 flex flex-col items-center text-center min-w-0">
                  <div className="flex items-center gap-2 min-w-0 max-w-full">
                    <div className="relative shrink-0">
                      {entry.photoURL ? (
                        <img
                          src={entry.photoURL}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border border-amber-300"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br ${entry.avatarGradient} text-white font-bold text-xs flex items-center justify-center shadow-xs`}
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

                    <div className="text-left min-w-0 hidden sm:block">
                      <p className="text-xs font-bold text-neutral-950 truncate">
                        {entry.name}
                      </p>
                      <p className="text-[11px] text-neutral-500 whitespace-nowrap tabular-nums">
                        {entry.referralsCount} Referrals
                      </p>
                    </div>
                  </div>

                  <div className="sm:hidden mt-1.5 w-full min-w-0">
                    <p className="text-xs font-bold text-neutral-950 truncate">
                      {entry.name}
                    </p>
                    <p className="text-[10px] text-neutral-500 whitespace-nowrap tabular-nums">
                      {entry.referralsCount} Referrals
                    </p>
                  </div>

                  <div className="mt-2.5 px-2.5 sm:px-4 py-1 rounded-full bg-amber-100/80 border border-amber-200 text-amber-900 font-mono font-bold text-xs tabular-nums truncate max-w-full">
                    ₹{entry.rewardsInr.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Team Rewards Redemption + Invite a Friend + History Workspace */}
      <section
        aria-label="Team Invites and Rewards Redemption"
        data-testid="refer-and-earn-section"
        className="p-4 rounded-3xl bg-white border border-neutral-200 shadow-xs space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200">
          <div className="flex items-center gap-5">
            <div>
              <p className="text-[11px] text-neutral-500">Available Points</p>
              <p
                data-testid="available-bonus-points"
                className="text-xl font-extrabold font-mono text-amber-700 tabular-nums mt-0.5"
              >
                {summary.availablePoints} pts
              </p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-500">Friends Joined</p>
              <p className="text-lg font-bold font-mono text-neutral-950 tabular-nums mt-0.5">
                {summary.joinedCount}{' '}
                <span className="text-xs font-normal text-neutral-500">
                  · {summary.invitedCount} pending
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onRedeemPoints();
              setFeedbackMsg(
                `Redeemed ${summary.availablePoints} pts for ₹${summary.redeemableInr} wallet balance.`
              );
            }}
            disabled={!canRedeem}
            data-testid="redeem-points-btn"
            className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-100 disabled:text-neutral-400 text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Wallet className="w-4 h-4" />
            <span>
              {canRedeem
                ? `Redeem ₹${summary.redeemableInr} to Wallet`
                : `Min ${MIN_REDEEM_POINTS} pts to Redeem`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form onSubmit={handleInviteSubmit} className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-orange-600" />
              <h3 className="text-sm font-bold text-neutral-950">Invite a Friend</h3>
            </div>

            <div>
              <label htmlFor="ref-friend-name" className="block text-xs text-neutral-700 mb-1">
                Friend Name
              </label>
              <input
                id="ref-friend-name"
                type="text"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                placeholder="e.g. Riya Sharma"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              />
            </div>

            <div>
              <label htmlFor="ref-friend-email" className="block text-xs text-neutral-700 mb-1">
                Friend Email
              </label>
              <input
                id="ref-friend-email"
                type="email"
                value={friendEmail}
                onChange={(e) => setFriendEmail(e.target.value)}
                placeholder="riya.sharma@gmail.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              />
            </div>

            {inviteError && (
              <p role="alert" className="text-xs text-red-600">
                {inviteError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#FFD600] to-orange-400 hover:from-[#FFC107] hover:to-orange-500 text-[#0A0A0A] text-xs font-extrabold transition-colors"
            >
              Send Invite (+50 pts)
            </button>
          </form>

          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-neutral-950">
                Your Team &amp; Referral History ({referrals.length})
              </h3>
              <span className="text-xs text-neutral-500 font-mono tabular-nums">
                Redeemed: {summary.redeemedPoints} pts
              </span>
            </div>

            {referrals.length === 0 ? (
              <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-200 text-center">
                <p className="text-xs font-semibold text-neutral-800">
                  No friends invited yet
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Send an invite or share your code {referralCode} to earn your first bonus points.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 rounded-2xl bg-neutral-50 border border-neutral-200 overflow-hidden">
                {referrals.map((ref) => (
                  <div
                    key={ref.id}
                    data-testid="referral-row"
                    className="px-4 py-3 flex items-center justify-between gap-3 overflow-hidden"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-neutral-950 truncate">
                        {ref.friendName}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-0.5 min-w-0">
                        <span className="truncate min-w-0">{ref.friendEmail}</span>
                        <span className="shrink-0 text-neutral-300" aria-hidden="true">·</span>
                        <span className="tabular-nums whitespace-nowrap shrink-0">
                          {ref.createdAt}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-xs font-bold whitespace-nowrap ${
                            ref.status === 'joined' ? 'text-amber-700' : 'text-emerald-600'
                          }`}
                        >
                          {ref.status === 'joined' ? 'Joined' : 'Invited'}
                        </p>
                        <p className="text-xs font-mono font-semibold text-neutral-950 tabular-nums whitespace-nowrap">
                          +{ref.pointsAwarded} pts
                        </p>
                      </div>

                      {isAdmin && ref.status === 'invited' && (
                        <button
                          type="button"
                          onClick={() => {
                            onCompleteReferralJoin(ref.id);
                            setFeedbackMsg(
                              `${ref.friendName} joined BroPay! +200 bonus points credited.`
                            );
                          }}
                          className="min-h-[36px] px-3 rounded-lg bg-white border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0"
                        >
                          Mark Joined (+200)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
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
              <h2 className="text-lg font-extrabold text-neutral-950">How Refer &amp; Earn Works</h2>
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
                <p className="font-bold text-neutral-950">1. Share Code {referralCode}</p>
                <p className="mt-0.5">Send your unique invite link via WhatsApp, Telegram, or email. You earn +50 pts immediately per invite.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="font-bold text-neutral-950">2. Friend Completes First Buy Order</p>
                <p className="mt-0.5">
                  You earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% of their order amount, plus {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on every buy order after that! Your friend receives a ₹{NEWBIE_FIRST_ORDER_BONUS_INR} Newbie Bonus on their 1st order.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="font-bold text-neutral-950">3. Instant Wallet Redemption</p>
                <p className="mt-0.5">Convert points anytime at 100 pts = ₹50 directly into your spendable BroPay Wallet balance.</p>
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
                        {entry.referralsCount} Referrals
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-amber-900 font-mono font-bold text-xs tabular-nums whitespace-nowrap shrink-0">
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
