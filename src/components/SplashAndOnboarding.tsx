import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  Download,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ONBOARDING_SLIDES } from '../data/catalog';
import type { AuthStage } from '../types/bropay';
import { PUBLIC_APK_DOWNLOAD_URL } from '../utils/appUpdate';
import { BroPayLogo } from './BroPayLogo';

interface SplashAndOnboardingProps {
  stage: Exclude<AuthStage, 'app'>;
  onStageChange: (stage: AuthStage) => void;
  onGoogleLogin: () => Promise<void>;
  authNotice?: string | null;
  onDismissNotice?: () => void;
}

const SLIDE_ICONS = [Wallet, TrendingUp, Sparkles, ShieldCheck];

export const SplashAndOnboarding: React.FC<SplashAndOnboardingProps> = ({
  stage,
  onStageChange,
  onGoogleLogin,
  authNotice,
  onDismissNotice,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    if (stage !== 'splash') {
      return;
    }
    const timer = window.setTimeout(() => {
      onStageChange('onboarding');
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [stage, onStageChange]);

  const handleTriggerGoogleAuth = async () => {
    if (isAuthenticating) return;
    setAuthError('');
    setIsAuthenticating(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed. Please try again.';
      setAuthError(msg);
    } finally {
      setIsAuthenticating(false);
    }
  };

  if (stage === 'splash') {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 text-center">
        <div className="flex flex-col items-center gap-5">
          <div className="p-3 rounded-3xl bg-neutral-50 border border-neutral-200/80 shadow-sm">
            <BroPayLogo size="lg" showWordmark={false} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950">
              Bro<span className="text-amber-600">Pay</span>
            </h1>
            <p className="mt-1.5 text-xs font-medium text-neutral-500">
              Instant UPI Settlement · Multi-Network USDT
            </p>
          </div>
          <div className="w-36 h-1 bg-neutral-100 rounded-full overflow-hidden mt-2">
            <div className="h-full w-2/3 bg-gradient-to-r from-[#FFD600] to-amber-500 rounded-full transition-all duration-700" />
          </div>
          <button
            type="button"
            onClick={() => onStageChange('onboarding')}
            className="mt-2 text-xs font-medium text-neutral-400 hover:text-amber-600 transition-colors min-h-[44px] px-4"
          >
            Tap to continue
          </button>
        </div>
      </div>
    );
  }

  const isWebBrowser = !Capacitor.isNativePlatform();

  if (stage === 'onboarding') {
    const currentSlide = ONBOARDING_SLIDES[slideIndex];
    const SlideIcon = SLIDE_ICONS[slideIndex] ?? Wallet;
    const isLast = slideIndex === ONBOARDING_SLIDES.length - 1;

    return (
      <div className="min-h-screen bg-[#F7F8FA] text-neutral-950">
        <div className="min-h-screen flex flex-col justify-between px-6 py-8 max-w-2xl mx-auto">
          <header className="flex items-center justify-between gap-3">
            <BroPayLogo size="sm" />
            <div className="flex items-center gap-2">
              {isWebBrowser && (
                <a
                  href={PUBLIC_APK_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="onboarding-download-apk-link"
                  className="min-h-[38px] px-3 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-xs font-bold text-amber-800 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Get APK</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onStageChange('auth')}
                className="text-sm font-medium text-neutral-500 hover:text-amber-700 transition-colors min-h-[44px] px-3 whitespace-nowrap"
              >
                Skip
              </button>
            </div>
          </header>

          <main className="my-auto py-8 flex flex-col items-start">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-8">
              <SlideIcon className="w-8 h-8 text-amber-600" />
            </div>

            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-3">
              {currentSlide.eyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 leading-tight mb-4">
              {currentSlide.title}
            </h1>
            <p className="text-base text-neutral-600 leading-relaxed max-w-lg mb-8">
              {currentSlide.description}
            </p>

            <div className="w-full p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between">
              <span className="text-xs text-neutral-500">Platform Highlight</span>
              <span className="text-sm font-semibold text-amber-700 tabular-nums">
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
                      : 'w-2 bg-neutral-300 hover:bg-neutral-400'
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
                  className="min-h-[48px] px-4 rounded-xl bg-white border border-neutral-200 text-neutral-700 hover:border-amber-400 flex items-center justify-center transition-colors"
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
      </div>
    );
  }

  // stage === 'auth'
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-neutral-950">
      <div className="min-h-screen flex flex-col justify-between px-6 py-8 max-w-xl mx-auto">
        <header className="flex items-center justify-between">
          <BroPayLogo size="md" />
          <button
            type="button"
            onClick={() => onStageChange('onboarding')}
            className="text-xs text-neutral-500 hover:text-neutral-950 min-h-[44px] px-2 font-medium"
          >
            View Tour
          </button>
        </header>

        <main className="my-auto py-8">
          <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl w-fit mb-8 shadow-xs">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                authMode === 'login'
                  ? 'bg-[#FFD600] text-[#0A0A0A]'
                  : 'text-neutral-500 hover:text-neutral-950'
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
                  : 'text-neutral-500 hover:text-neutral-950'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950 mb-3">
            {authMode === 'login'
              ? 'Welcome back to BroPay.'
              : 'Open your BroPay vault.'}
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed mb-8">
            {authMode === 'login'
              ? 'Sign in with your Google account to access your instant UPI wallet and live investment portfolio.'
              : 'Register in one tap with Google Auth. Instant UPI payouts and real-time portfolio tracking included.'}
          </p>

          {authNotice && (
            <div
              role="alert"
              data-testid="auth-banned-notice"
              className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-red-900">Account Suspended</p>
                  <p className="text-xs text-red-700 leading-relaxed">{authNotice}</p>
                  <a
                    href="mailto:support@bropay.app?subject=BroPay%20Account%20Review"
                    className="inline-block text-[11px] font-bold text-red-800 underline hover:text-red-950"
                  >
                    Contact Support (support@bropay.app)
                  </a>
                </div>
              </div>
              {onDismissNotice && (
                <button
                  type="button"
                  onClick={onDismissNotice}
                  className="text-[11px] font-semibold text-red-600 hover:text-red-900 shrink-0"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          <div className="p-6 rounded-2xl bg-white border border-neutral-200 shadow-sm space-y-4">
            <button
              type="button"
              onClick={handleTriggerGoogleAuth}
              disabled={isAuthenticating}
              data-testid="google-signin-btn"
              className="w-full min-h-[52px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-65 text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-3 transition-colors"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#0A0A0A"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                />
              </svg>
              <span>
                {isAuthenticating
                  ? 'Connecting to Google...'
                  : authMode === 'login'
                  ? 'Continue with Google'
                  : 'Register with Google'}
              </span>
            </button>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <div className="pt-2 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
              <span>Google Verified Sign-In</span>
              <span className="text-amber-700 font-semibold">256-Bit Encrypted</span>
            </div>
          </div>

          {isWebBrowser && (
            <div
              data-testid="auth-apk-download-card"
              className="mt-4 p-4 rounded-2xl bg-white border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-950">
                    Prefer the BroPay Android App?
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5 leading-relaxed">
                    Direct APK download · Supports Google Sign-In &amp; in-place future updates.
                  </p>
                </div>
              </div>

              <a
                href={PUBLIC_APK_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="auth-download-apk-btn"
                className="min-h-[42px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-[#FFD600] text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download APK</span>
              </a>
            </div>
          )}
        </main>

        <footer className="text-xs text-neutral-500">
          By continuing, you agree to BroPay’s Terms of Service and wallet security guidelines.
        </footer>
      </div>
    </div>
  );
};
