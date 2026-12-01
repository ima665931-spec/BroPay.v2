import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  ScanFace,
  ShieldCheck,
} from 'lucide-react';
import { BroPayLogo } from './BroPayLogo';
import type { UserProfile } from '../types/bropay';
import {
  resolveBiometricMethodLabel,
  verifyFallbackPin,
  type BiometricMethod,
} from '../utils/biometric';
import {
  authenticateBiometricUnlock,
  isPlatformBiometricSupported,
} from '../utils/nativeBiometric';
import { getCustomVaultPin } from '../utils/rewardsPromo';

interface BiometricLockGateProps {
  user: UserProfile;
  method: BiometricMethod;
  onChangeMethod: (method: BiometricMethod) => void;
  onUnlock: () => void;
  onLogout: () => void;
}

export const BiometricLockGate: React.FC<BiometricLockGateProps> = ({
  user,
  method,
  onChangeMethod,
  onUnlock,
  onLogout,
}) => {
  const [scanning, setScanning] = useState(false);
  const [showPinForm, setShowPinForm] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState<boolean>(true);
  const [isNative, setIsNative] = useState<boolean>(false);

  const methodLabel = resolveBiometricMethodLabel(method);
  const MethodIcon = method === 'face' ? ScanFace : Fingerprint;

  useEffect(() => {
    let active = true;
    isPlatformBiometricSupported()
      .then((info) => {
        if (!active) return;
        setBiometricAvailable(info.supported);
        setIsNative(info.isNative);
      })
      .catch(() => {
        if (!active) return;
        setBiometricAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBiometricUnlock = async () => {
    if (scanning) return;
    setErrorMsg(null);
    setScanning(true);

    try {
      const result = await authenticateBiometricUnlock(
        'Unlock BroPay Wallet',
        `Verify with ${methodLabel} to continue`
      );
      if (result.ok) {
        setErrorMsg(null);
        onUnlock();
      } else {
        setErrorMsg(
          result.error ??
            `${methodLabel} verification failed. Try again or use your 4-digit Vault PIN.`
        );
      }
    } catch {
      setErrorMsg(
        `Unable to open ${methodLabel} sensor. Tap Use 4-Digit Backup PIN to unlock.`
      );
    } finally {
      setScanning(false);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPin = getCustomVaultPin();
    const check = verifyFallbackPin(pinInput, expectedPin);
    if (!check.valid) {
      setErrorMsg(check.error ?? 'Incorrect 4-digit Vault PIN.');
      return;
    }
    setErrorMsg(null);
    setPinInput('');
    onUnlock();
  };

  return (
    <div
      data-testid="biometric-lock-gate"
      className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col justify-between p-5 sm:p-10"
    >
      <header className="w-full max-w-md mx-auto flex items-center justify-between">
        <BroPayLogo size="sm" />
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <Lock className="w-3.5 h-3.5" />
          <span>Vault Locked</span>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto my-8">
        <section className="rounded-3xl bg-white border border-amber-300/80 shadow-sm p-6 sm:p-8 text-center">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-5">
            <MethodIcon
              className={`w-10 h-10 text-amber-600 ${scanning ? 'animate-pulse' : ''}`}
            />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
            Unlock BroPay Wallet
          </h1>
          <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
            Verify with <span className="text-neutral-950 font-semibold">{methodLabel}</span> to
            reveal balance and portfolio for{' '}
            <span className="text-neutral-900 font-medium">{user.name}</span>.
          </p>

          {/* Hardware sensor preference */}
          <div
            role="group"
            aria-label="Select biometric unlock sensor"
            className="mt-5 grid grid-cols-2 gap-2 p-1 rounded-xl bg-neutral-100 border border-neutral-200"
          >
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                onChangeMethod('face');
              }}
              aria-pressed={method === 'face'}
              className={`min-h-[42px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                method === 'face'
                  ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <ScanFace className="w-4 h-4" />
              <span>Face Unlock</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                onChangeMethod('fingerprint');
              }}
              aria-pressed={method === 'fingerprint'}
              className={`min-h-[42px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                method === 'fingerprint'
                  ? 'bg-[#FFD600] text-[#0A0A0A] shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Fingerprint className="w-4 h-4" />
              <span>Fingerprint</span>
            </button>
          </div>

          {!biometricAvailable && (
            <p className="mt-3 text-xs text-amber-700 font-medium">
              {isNative
                ? 'Enroll Face Unlock or Fingerprint in Android Settings, or unlock using your 4-digit Vault PIN below.'
                : 'No hardware sensor detected in this browser. Register a device passkey in Profile or use your 4-digit Vault PIN.'}
            </p>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 text-left"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!showPinForm ? (
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => {
                  void handleBiometricUnlock();
                }}
                disabled={scanning}
                data-testid="biometric-unlock-btn"
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-70 text-[#0A0A0A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MethodIcon className="w-4 h-4" />
                <span>{scanning ? `Waiting for ${methodLabel}...` : `Unlock with ${methodLabel}`}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setShowPinForm(true);
                }}
                data-testid="show-vault-pin-btn"
                className="w-full min-h-[44px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-semibold text-neutral-700 hover:text-neutral-950 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                <span>Use 4-Digit Backup PIN</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handlePinSubmit} className="mt-6 space-y-3 text-left">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="vault-pin-input" className="text-xs font-semibold text-neutral-700">
                    Enter 4-Digit Vault PIN
                  </label>
                  <span className="text-xs text-neutral-500">Custom PIN supported</span>
                </div>
                <input
                  id="vault-pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  autoFocus
                  data-testid="vault-pin-input"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-base font-mono tracking-[0.4em] text-center text-neutral-950 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setShowPinForm(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-semibold text-neutral-700 hover:text-neutral-950"
                >
                  Use {methodLabel}
                </button>
                <button
                  type="submit"
                  data-testid="verify-vault-pin-btn"
                  className="min-h-[44px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Verify PIN
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <footer className="w-full max-w-md mx-auto flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-neutral-500 hover:text-red-600 inline-flex items-center gap-1.5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out of {user.email}</span>
        </button>
        <p className="text-xs text-neutral-500 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          <span>Protected by Android BiometricPrompt &amp; WebAuthn</span>
        </p>
      </footer>
    </div>
  );
};
