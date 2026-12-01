import React, { useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { AlertCircle, ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { buildNativeAuthReturnUrl } from '../utils/nativeAuth';
import { BroPayLogo } from './BroPayLogo';

const STORAGE_BRIDGE_STATE_KEY = 'bropay_native_auth_bridge_state';

interface NativeAuthBridgeProps {
  initialState?: string;
}

export const NativeAuthBridge: React.FC<NativeAuthBridgeProps> = ({
  initialState,
}) => {
  const [resolvedState] = useState<string>(() => {
    if (initialState && initialState.trim()) {
      try {
        window.sessionStorage.setItem(STORAGE_BRIDGE_STATE_KEY, initialState.trim());
      } catch {
        // ignore storage error
      }
      return initialState.trim();
    }
    try {
      return window.sessionStorage.getItem(STORAGE_BRIDGE_STATE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [status, setStatus] = useState<'ready' | 'loading' | 'success' | 'error'>('ready');
  const [errorMsg, setErrorMsg] = useState('');
  const [returnUrl, setReturnUrl] = useState('');

  const completeWithTokens = (idToken?: string, accessToken?: string) => {
    const deepLink = buildNativeAuthReturnUrl({
      idToken,
      accessToken,
      state: resolvedState || undefined,
    });
    setReturnUrl(deepLink);
    setStatus('success');
    try {
      window.sessionStorage.removeItem(STORAGE_BRIDGE_STATE_KEY);
    } catch {
      // ignore
    }
    window.location.replace(deepLink);
  };

  useEffect(() => {
    let active = true;
    void getRedirectResult(auth)
      .then((cred) => {
        if (!active || !cred) return;
        const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
        if (oauthCred?.idToken || oauthCred?.accessToken) {
          completeWithTokens(oauthCred.idToken, oauthCred.accessToken);
        }
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Google sign-in redirect failed.';
        setErrorMsg(msg);
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

  const handleBridgeGoogleSignIn = async () => {
    setErrorMsg('');
    setStatus('loading');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
      if (!oauthCred?.idToken && !oauthCred?.accessToken) {
        throw new Error('Google credential tokens were not returned. Please try again.');
      }
      completeWithTokens(oauthCred.idToken, oauthCred.accessToken);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        try {
          if (resolvedState) {
            window.sessionStorage.setItem(STORAGE_BRIDGE_STATE_KEY, resolvedState);
          }
        } catch {
          // ignore
        }
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      const msg =
        code === 'auth/popup-closed-by-user'
          ? 'Google sign-in was closed before completing.'
          : err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed.';
      setErrorMsg(msg);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl bg-white border border-neutral-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between">
          <BroPayLogo size="sm" />
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            <ShieldCheck className="w-3.5 h-3.5" />
            Secure Android Auth
          </span>
        </div>

        {status === 'success' && returnUrl ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-950">
                  Google Account Verified
                </p>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Returning to your BroPay Android app automatically. Tap the button below if it does not open right away.
                </p>
              </div>
            </div>

            <a
              href={returnUrl}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open BroPay App</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold tracking-tight text-neutral-950">
                Sign in to BroPay App
              </h1>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Verify your Google account securely in Chrome and return directly to your BroPay Android wallet.
              </p>
            </div>

            <button
              type="button"
              onClick={handleBridgeGoogleSignIn}
              disabled={status === 'loading'}
              className="w-full min-h-[50px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-65 text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-3 transition-colors"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#0A0A0A"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                />
              </svg>
              <span>
                {status === 'loading' ? 'Verifying Google Account...' : 'Continue with Google'}
              </span>
            </button>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <a
              href={buildNativeAuthReturnUrl({
                error: 'cancelled',
                state: resolvedState || undefined,
              })}
              className="block text-center text-xs font-semibold text-neutral-500 hover:text-neutral-900 pt-1"
            >
              Cancel &amp; return to BroPay
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
