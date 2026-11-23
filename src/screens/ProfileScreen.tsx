import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Fingerprint,
  HelpCircle,
  Lock,
  LogOut,
  ScanFace,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { HELP_FAQS } from '../data/mockData';
import type { AppSettings, UserProfile } from '../types/bropay';
import type { BiometricMethod } from '../utils/biometric';

interface ProfileScreenProps {
  user: UserProfile;
  settings: AppSettings;
  biometricMethod: BiometricMethod;
  onChangeBiometricMethod: (method: BiometricMethod) => void;
  onLockVaultNow: () => void;
  onUpdateSetting: (key: keyof AppSettings) => void;
  onCompleteKyc: () => void;
  onOpenExpoGuide: () => void;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  settings,
  biometricMethod,
  onChangeBiometricMethod,
  onLockVaultNow,
  onUpdateSetting,
  onCompleteKyc,
  onOpenExpoGuide,
  onLogout,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [panInput, setPanInput] = useState('ABCDE1234F');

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

  const handleKycSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCompleteKyc();
    setKycModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Profile</h1>
        <p className="text-xs text-neutral-400 mt-0.5">
          Google account details, KYC status, app preferences &amp; support
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Google User Info Card */}
        <section
          aria-label="User Information"
          className="lg:col-span-6 p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/30"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FFD600] text-[#0A0A0A] font-extrabold text-xl flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white truncate">{user.name}</h2>
              <p className="text-xs text-neutral-400 truncate">{user.email}</p>
              <p className="text-xs text-[#FFD600] mt-1">
                Signed in via {user.authProvider} · Member since {user.memberSince}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 mt-5 border-t border-neutral-800 text-xs">
            <div>
              <p className="text-neutral-400">BroPay UPI Handle</p>
              <p className="font-mono font-semibold text-white mt-0.5 truncate">
                {user.upiId}
              </p>
            </div>
            <div>
              <p className="text-neutral-400">Registered Phone</p>
              <p className="font-mono font-semibold text-white mt-0.5">
                {user.phone}
              </p>
            </div>
          </div>
        </section>

        {/* KYC Status Card */}
        <section
          aria-label="KYC Status"
          className="lg:col-span-6 p-6 rounded-2xl bg-[#141414] border border-neutral-800 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#FFD600]" />
                <h2 className="text-base font-bold text-white">KYC Verification</h2>
              </div>
              <span className="text-xs font-bold text-[#FFD600]">
                {user.kycStatus}
              </span>
            </div>

            <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
              PAN {user.panMasked} · Aadhaar e-Sign verified. Full ₹2,00,000 daily
              wallet limit and instant mutual fund investing enabled.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 mt-5 border-t border-neutral-800">
            <button
              type="button"
              onClick={() => setKycModalOpen(true)}
              className="text-xs font-semibold text-[#FFD600] hover:underline min-h-[36px]"
            >
              Update KYC Details
            </button>
            <button
              type="button"
              onClick={onOpenExpoGuide}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 hover:border-[#FFD600]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Smartphone className="w-4 h-4 text-[#FFD600]" />
              <span>Expo APK &amp; Logo Guide</span>
            </button>
          </div>
        </section>
      </div>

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
                <div
                  key={row.key}
                  className="py-3.5 first:pt-0 last:pb-0 space-y-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{row.label}</p>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {row.description}
                      </p>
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
                    <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Logout Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onLogout}
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#141414] hover:bg-red-950/40 border border-neutral-800 hover:border-red-500/40 text-red-400 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of BroPay</span>
        </button>
      </div>

      {kycModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kyc-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6">
            <h2 id="kyc-modal-title" className="text-lg font-bold text-white mb-2">
              KYC Verification Record
            </h2>
            <p className="text-xs text-neutral-400 mb-4">
              Re-verify PAN card details for instant SEBI &amp; RBI investment compliance.
            </p>
            <form onSubmit={handleKycSubmit} className="space-y-4">
              <div>
                <label htmlFor="pan-input" className="block text-xs text-neutral-300 mb-1.5">
                  PAN Number
                </label>
                <input
                  id="pan-input"
                  type="text"
                  value={panInput}
                  onChange={(e) => setPanInput(e.target.value.toUpperCase())}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm font-mono text-white outline-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setKycModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0A0A0A] border border-neutral-800 text-xs font-semibold text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#FFD600] text-[#0A0A0A] text-xs font-bold"
                >
                  Verify PAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
