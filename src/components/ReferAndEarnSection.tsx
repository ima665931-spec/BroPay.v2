import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Share2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type { ReferralInvite } from '../types/bropay';
import {
  MIN_REDEEM_POINTS,
  buildReferralShareText,
  computeReferralSummary,
  validateFriendInviteInput,
} from '../utils/referrals';

interface ReferAndEarnSectionProps {
  userName: string;
  isAdmin?: boolean;
  referralCode: string;
  referrals: ReferralInvite[];
  redeemedPoints: number;
  onInviteFriend: (friendName: string, friendEmail: string) => void;
  onCompleteReferralJoin: (referralId: string) => void;
  onRedeemPoints: () => void;
}

export const ReferAndEarnSection: React.FC<ReferAndEarnSectionProps> = ({
  userName,
  isAdmin = false,
  referralCode,
  referrals,
  redeemedPoints,
  onInviteFriend,
  onCompleteReferralJoin,
  onRedeemPoints,
}) => {
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const summary = useMemo(
    () => computeReferralSummary(referrals, redeemedPoints),
    [referrals, redeemedPoints]
  );

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(referralCode);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopied(true);
    setFeedbackMsg(`Referral code ${referralCode} copied to clipboard.`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleShareInvite = async () => {
    const shareText = buildReferralShareText(referralCode, userName);
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join BroPay & Earn Rewards',
          text: shareText,
        });
        setFeedbackMsg('Referral invite shared.');
        return;
      }
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // User dismissed or clipboard fallback
    }
    setFeedbackMsg(`Share message with code ${referralCode} copied.`);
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

  const canRedeem = summary.availablePoints >= MIN_REDEEM_POINTS;

  return (
    <section
      aria-label="Refer and Earn"
      data-testid="refer-and-earn-section"
      className="p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-6"
    >
      {/* Header + Code Share Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-neutral-950">Refer &amp; Earn Rewards</h2>
            <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
              Earn ₹17 + 0.7% when a referred friend completes their 1st buy order, plus 0.7% on every future buy order. Friends unlock a ₹30 Newbie Bonus on their 1st order.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap lg:shrink-0 items-center gap-2">
          <div className="min-h-[44px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center gap-3">
            <span className="text-[11px] text-neutral-500">Your Code</span>
            <span
              data-testid="referral-code-value"
              className="text-sm font-extrabold font-mono text-amber-700 tracking-wider"
            >
              {referralCode}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-900 inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-amber-600" />
            ) : (
              <Copy className="w-4 h-4 text-amber-600" />
            )}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareInvite}
            className="min-h-[44px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Invite</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Rewards Metrics & Redeem */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-neutral-200 items-center">
        <div>
          <p className="text-xs text-neutral-500">Available Points</p>
          <p
            data-testid="available-bonus-points"
            className="text-2xl font-extrabold font-mono text-amber-700 tabular-nums mt-0.5"
          >
            {summary.availablePoints} pts
          </p>
        </div>

        <div>
          <p className="text-xs text-neutral-500">Total Earned</p>
          <p className="text-xl font-bold font-mono text-neutral-950 tabular-nums mt-0.5">
            {summary.totalEarnedPoints} pts
          </p>
        </div>

        <div>
          <p className="text-xs text-neutral-500">Friends Joined</p>
          <p className="text-xl font-bold font-mono text-neutral-950 tabular-nums mt-0.5">
            {summary.joinedCount}{' '}
            <span className="text-xs font-normal text-neutral-500">
              · {summary.invitedCount} pending
            </span>
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 flex lg:justify-end">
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
            className="w-full lg:w-auto min-h-[44px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-100 disabled:text-neutral-400 text-[#0A0A0A] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Wallet className="w-4 h-4" />
            <span>
              {canRedeem
                ? `Redeem ₹${summary.redeemableInr} to Wallet`
                : `Min ${MIN_REDEEM_POINTS} pts to Redeem`}
            </span>
          </button>
        </div>
      </div>

      {/* Invite a Friend Form + Invited Friends List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 border-t border-neutral-200">
        <form onSubmit={handleInviteSubmit} className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-amber-600" />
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
            className="w-full min-h-[44px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold transition-colors"
          >
            Send Invite (+50 pts)
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-neutral-950">
              Referral Rewards History ({referrals.length})
            </h3>
            <span className="text-xs text-neutral-500 font-mono tabular-nums">
              Redeemed: {summary.redeemedPoints} pts
            </span>
          </div>

          {referrals.length === 0 ? (
            <p className="text-xs text-neutral-500 py-6">
              No friends invited yet. Send an invite to earn your first bonus points.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 rounded-xl bg-neutral-50 border border-neutral-200 overflow-hidden">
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
  );
};
