import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ONBOARDING_SLIDES } from '../data/mockData';
import type { AuthStage, UserProfile } from '../types/bropay';
import { BroPayLogo } from './BroPayLogo';

interface SplashAndOnboardingProps {
  stage: Exclude<AuthStage, 'app'>;
  onStageChange: (stage: AuthStage) => void;
  onGoogleLogin: (customProfile?: Partial<UserProfile>) => void;
}

const SLIDE_ICONS = [Wallet, TrendingUp, Sparkles, ShieldCheck];

export const SplashAndOnboarding: React.FC<SplashAndOnboardingProps> = ({
  stage,
  onStageChange,
  onGoogleLogin,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customName, setCustomName] = useState('Aarav Mehta');
  const [customEmail, setCustomEmail] = useState('aarav.mehta@gmail.com');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    if (stage !== 'splash') {
      return;
    }
    const timer = window.setTimeout(() => {
      onStageChange('onboarding');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [stage, onStageChange]);

  const handleGoogleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const trimmedEmail = customEmail.trim();
    if (!trimmedName || !trimmedEmail || !trimmedEmail.includes('@')) {
      setAuthError('Enter a valid full name and Google email address.');
      return;
    }
    setAuthError('');
    setIsAuthenticating(true);
    const initials = trimmedName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    window.setTimeout(() => {
      setIsAuthenticating(false);
      setShowGoogleModal(false);
      onGoogleLogin({
        name: trimmedName,
        email: trimmedEmail,
        initials: initials || 'BP',
        upiId: `${trimmedEmail.split('@')[0]}@bropay`,
      });
    }, 350);
  };

  if (stage === 'splash') {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center px-6 text-center">
        <div className="flex flex-col items-center gap-5">
          <BroPayLogo size="lg" showWordmark={false} />
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">
              Bro<span className="text-[#FFD600]">Pay</span>
            </h1>
            <p className="mt-2 text-sm text-neutral-400">
              Smart Wallet · Curated Wealth
            </p>
          </div>
          <div className="w-40 h-1 bg-neutral-800 rounded-full overflow-hidden mt-4">
            <div className="h-full w-2/3 bg-[#FFD600] rounded-full transition-all duration-700" />
          </div>
          <button
            type="button"
            onClick={() => onStageChange('onboarding')}
            className="mt-4 text-xs text-neutral-500 hover:text-[#FFD600] transition-colors min-h-[44px] px-4"
          >
            Tap to continue
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'onboarding') {
    const currentSlide = ONBOARDING_SLIDES[slideIndex];
    const SlideIcon = SLIDE_ICONS[slideIndex] ?? Wallet;
    const isLast = slideIndex === ONBOARDING_SLIDES.length - 1;

    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col justify-between px-6 py-8 max-w-2xl mx-auto">
        <header className="flex items-center justify-between gap-4">
          <BroPayLogo size="sm" />
          <button
            type="button"
            onClick={() => onStageChange('auth')}
            className="text-sm font-medium text-neutral-400 hover:text-[#FFD600] transition-colors min-h-[44px] px-3 whitespace-nowrap"
          >
            Skip
          </button>
        </header>

        <main className="my-auto py-8 flex flex-col items-start">
          <div className="w-16 h-16 rounded-2xl bg-[#161616] border border-[#FFD600]/30 flex items-center justify-center mb-8">
            <SlideIcon className="w-8 h-8 text-[#FFD600]" />
          </div>

          <p className="text-xs font-medium text-[#FFD600] tracking-wide mb-3">
            {currentSlide.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight mb-4">
            {currentSlide.title}
          </h1>
          <p className="text-base text-neutral-300 leading-relaxed max-w-lg mb-8">
            {currentSlide.description}
          </p>

          <div className="w-full p-4 rounded-2xl bg-[#141414] border border-neutral-800 flex items-center justify-between">
            <span className="text-xs text-neutral-400">Platform Highlight</span>
            <span className="text-sm font-semibold text-[#FFD600] tabular-nums">
              {currentSlide.highlightMetric}
            </span>
          </div>
        </main>

        <footer className="flex flex-col gap-5">
          <div className="flex items-center gap-2" role="tablist" aria-label="Onboarding progress">
            {ONBOARDING_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                aria-selected={idx === slideIndex}
                onClick={() => setSlideIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === slideIndex
                    ? 'w-8 bg-[#FFD600]'
                    : 'w-2 bg-neutral-700 hover:bg-neutral-500'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            {slideIndex > 0 && (
              <button
                type="button"
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                aria-label="Previous onboarding slide"
                className="min-h-[48px] px-4 rounded-xl bg-[#161616] border border-neutral-800 text-neutral-200 hover:border-[#FFD600]/40 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onStageChange('auth');
                } else {
                  setSlideIndex((i) => i + 1);
                }
              }}
              className="flex-1 min-h-[48px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>{isLast ? 'Get Started' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // stage === 'auth'
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col justify-between px-6 py-8 max-w-xl mx-auto">
      <header className="flex items-center justify-between">
        <BroPayLogo size="md" />
        <button
          type="button"
          onClick={() => onStageChange('onboarding')}
          className="text-xs text-neutral-400 hover:text-white min-h-[44px] px-2"
        >
          View Tour
        </button>
      </header>

      <main className="my-auto py-8">
        <div className="flex items-center gap-1 p-1 bg-[#141414] border border-neutral-800 rounded-xl w-fit mb-8">
          <button
            type="button"
            onClick={() => setAuthMode('login')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              authMode === 'login'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('register')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              authMode === 'register'
                ? 'bg-[#FFD600] text-[#0A0A0A]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
          {authMode === 'login'
            ? 'Welcome back to BroPay.'
            : 'Open your BroPay vault.'}
        </h1>
        <p className="text-sm text-neutral-400 leading-relaxed mb-8">
          {authMode === 'login'
            ? 'Sign in with your Google account to access your instant UPI wallet and live investment portfolio.'
            : 'Register in one tap with Google Auth. Instant KYC readiness and zero-fee UPI deposits included.'}
        </p>

        <div className="p-6 rounded-2xl bg-[#141414] border border-[#FFD600]/25 space-y-4">
          <button
            type="button"
            onClick={() => setShowGoogleModal(true)}
            className="w-full min-h-[52px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-3 transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#0A0A0A"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
              />
            </svg>
            <span>
              {authMode === 'login'
                ? 'Continue with Google'
                : 'Register with Google'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onGoogleLogin()}
            className="w-full min-h-[48px] px-5 rounded-xl bg-[#1D1D1D] hover:bg-[#252525] border border-neutral-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Quick Demo Access (Aarav Mehta)</span>
            <ArrowRight className="w-4 h-4 text-[#FFD600]" />
          </button>

          <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
            <span>Firebase + Expo AuthSession Ready</span>
            <span className="text-[#FFD600]">256-Bit Encrypted</span>
          </div>
        </div>
      </main>

      <footer className="text-xs text-neutral-500">
        By continuing, you agree to BroPay’s Terms of Service and RBI-compliant
        wallet security guidelines.
      </footer>

      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-auth-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#141414] border border-[#FFD600]/30 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 id="google-auth-title" className="text-lg font-bold text-white">
                {authMode === 'login'
                  ? 'Choose a Google Account'
                  : 'Register Google Profile'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="text-xs text-neutral-400 hover:text-white min-h-[40px] px-2"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleGoogleConfirm} className="space-y-4">
              <div>
                <label
                  htmlFor="google-name-input"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="google-name-input"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label
                  htmlFor="google-email-input"
                  className="block text-xs font-medium text-neutral-300 mb-1.5"
                >
                  Google Email
                </label>
                <input
                  id="google-email-input"
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0A0A0A] border border-neutral-800 focus:border-[#FFD600] text-sm text-white outline-none"
                  placeholder="name@gmail.com"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-400" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-60 text-[#0A0A0A] font-bold text-sm transition-colors"
              >
                {isAuthenticating ? 'Verifying Google Token...' : 'Verify & Enter BroPay'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
