import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { BroPayLogo } from './BroPayLogo';
import { extractIndianMobile10, formatIndianMobile } from '../utils/admin';
import { getPendingReferralCode, normalizeReferralCodeInput } from '../utils/referrals';

interface CompleteProfileModalProps {
  userName: string;
  userEmail: string;
  initialReferralCode?: string;
  onVerifyReferralCode?: (
    code: string
  ) => Promise<{ valid: boolean; referrerName?: string; message: string }>;
  onSubmit: (payload: {
    phone: string;
    referralCode?: string;
  }) => Promise<string | null>;
  onLogout: () => void;
}

export const CompleteProfileModal: React.FC<CompleteProfileModalProps> = ({
  userName,
  userEmail,
  initialReferralCode,
  onVerifyReferralCode,
  onSubmit,
  onLogout,
}) => {
  const [phoneDigits, setPhoneDigits] = useState('');
  const [referralCode, setReferralCode] = useState(() =>
    normalizeReferralCodeInput(initialReferralCode || getPendingReferralCode() || '')
  );
  const [checkingRef, setCheckingRef] = useState(false);
  const [refCheckResult, setRefCheckResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const cleanPhone10 = extractIndianMobile10(phoneDigits);
  const cleanCode = normalizeReferralCodeInput(referralCode);

  useEffect(() => {
    const tracked = normalizeReferralCodeInput(initialReferralCode || getPendingReferralCode() || '');
    if (tracked && !referralCode) {
      setReferralCode(tracked);
    }
    if (!tracked || !onVerifyReferralCode) return;
    let active = true;
    setCheckingRef(true);
    onVerifyReferralCode(tracked)
      .then((res) => {
        if (!active) return;
        setRefCheckResult({ valid: res.valid, message: res.message });
      })
      .catch(() => {
        // ignore automatic prefill check error
      })
      .finally(() => {
        if (active) setCheckingRef(false);
      });
    return () => {
      active = false;
    };
  }, [initialReferralCode]);

  const handleCheckReferral = async () => {
    if (!cleanCode) {
      setRefCheckResult(null);
      return;
    }
    if (!onVerifyReferralCode) return;
    setCheckingRef(true);
    try {
      const res = await onVerifyReferralCode(cleanCode);
      setRefCheckResult({
        valid: res.valid,
        message: res.message,
      });
    } catch {
      setRefCheckResult({
        valid: false,
        message: 'Could not verify referral code right now.',
      });
    } finally {
      setCheckingRef(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const valid10 = extractIndianMobile10(phoneDigits);
    if (!valid10) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    setSubmitting(true);
    try {
      const err = await onSubmit({
        phone: formatIndianMobile(valid10),
        referralCode: cleanCode || undefined,
      });
      if (err) {
        setErrorMsg(err);
      }
    } catch {
      setErrorMsg('Failed to save profile details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-profile-title"
      data-testid="complete-profile-modal"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <BroPayLogo size="sm" />
            <h1
              id="complete-profile-title"
              className="text-lg font-extrabold text-neutral-950 tracking-tight"
            >
              Complete Your Profile
            </h1>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Signed in as <span className="font-semibold text-neutral-900">{userName}</span> ({userEmail}). Add your active mobile number to enable BroPay P2P, payouts &amp; alerts.
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="complete-profile-phone"
              className="text-xs font-bold text-neutral-800 flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-amber-600" />
              <span>Mobile Number (Required)</span>
            </label>
            <div className="flex items-center rounded-xl bg-neutral-50 border border-neutral-300 focus-within:border-[#FFD600] focus-within:bg-white transition-colors overflow-hidden">
              <span className="px-3 py-3 text-xs font-mono font-bold text-neutral-600 border-r border-neutral-200 bg-neutral-100 select-none">
                +91
              </span>
              <input
                id="complete-profile-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoFocus
                required
                value={phoneDigits}
                onChange={(e) => {
                  const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setPhoneDigits(onlyDigits);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="9876543210"
                data-testid="complete-profile-phone-input"
                className="flex-1 min-w-0 px-3 py-3 text-sm font-mono font-bold text-neutral-950 bg-transparent outline-none placeholder:text-neutral-400"
              />
              {cleanPhone10 && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-3 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-neutral-500">
              Used for P2P recipient lookup and account verification.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="complete-profile-referral"
              className="text-xs font-bold text-neutral-800 flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-600" />
                <span>Referral Code (Optional)</span>
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                +₹30 Newbie Bonus on 1st Order
              </span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="complete-profile-referral"
                type="text"
                maxLength={24}
                value={referralCode}
                onChange={(e) => {
                  setReferralCode(e.target.value.toUpperCase());
                  setRefCheckResult(null);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="e.g. BRO-A1B2C3"
                data-testid="complete-profile-referral-input"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-300 focus:border-[#FFD600] focus:bg-white text-xs font-mono font-bold text-neutral-950 outline-none uppercase placeholder:text-neutral-400"
              />
              {onVerifyReferralCode && (
                <button
                  type="button"
                  disabled={!cleanCode || checkingRef}
                  onClick={() => {
                    void handleCheckReferral();
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-xs font-bold text-neutral-800 shrink-0"
                >
                  {checkingRef ? 'Checking...' : 'Apply'}
                </button>
              )}
            </div>
            {refCheckResult && (
              <p
                className={`text-[11px] font-medium ${
                  refCheckResult.valid ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {refCheckResult.message}
              </p>
            )}
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-900 leading-relaxed">
              New members automatically unlock a <span className="font-bold">₹30 Newbie Bonus</span> when completing their very first Buy Order on BroPay.
            </p>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !cleanPhone10}
            data-testid="complete-profile-submit-btn"
            className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-50 text-[#0A0A0A] font-extrabold text-sm transition-colors"
          >
            {submitting ? 'Saving Profile...' : 'Continue to BroPay'}
          </button>
        </form>

        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500">
          <span>Wrong Google account?</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 font-semibold text-neutral-700 hover:text-red-600"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
