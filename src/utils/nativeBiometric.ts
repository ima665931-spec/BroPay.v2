import { Capacitor, registerPlugin } from '@capacitor/core';

interface BiometricAuthPluginInterface {
  isAvailable(): Promise<{
    isAvailable: boolean;
    hasBiometrics: boolean;
    statusCode: number;
  }>;
  authenticate(options: {
    title?: string;
    subtitle?: string;
    negativeButtonText?: string;
  }): Promise<{
    verified: boolean;
    authenticationType?: number;
  }>;
}

const BiometricAuth = registerPlugin<BiometricAuthPluginInterface>('BiometricAuth');

const WEBAUTHN_CRED_KEY = 'bropay_webauthn_cred_id';

function randomChallengeBytes(length = 32): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

function toBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function isPlatformBiometricSupported(): Promise<{
  supported: boolean;
  isNative: boolean;
  hasWebAuthnPasskey: boolean;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await BiometricAuth.isAvailable();
      return {
        supported: Boolean(res?.isAvailable),
        isNative: true,
        hasWebAuthnPasskey: false,
      };
    } catch {
      return { supported: false, isNative: true, hasWebAuthnPasskey: false };
    }
  }

  let supported = false;
  try {
    if (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      supported = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {
    supported = false;
  }

  const hasWebAuthnPasskey =
    typeof window !== 'undefined' && Boolean(window.localStorage.getItem(WEBAUTHN_CRED_KEY));

  return {
    supported,
    isNative: false,
    hasWebAuthnPasskey,
  };
}

export async function enrollWebAuthnPasskey(userId: string, userName: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    // Native Android uses device-enrolled Face Unlock / Fingerprint automatically via BiometricPrompt.
    return authenticateBiometricUnlock('Register Face / Fingerprint', 'Confirm your device sensor for BroPay');
  }

  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials ||
    typeof navigator.credentials.create !== 'function'
  ) {
    return {
      ok: false,
      error: 'WebAuthn biometric passkeys are not supported in this browser. Use your 4-digit Vault PIN instead.',
    };
  }

  try {
    const encoder = new TextEncoder();
    const challenge = randomChallengeBytes(32);
    const cred = (await navigator.credentials.create({
      publicKey: {
        rp: {
          name: 'BroPay Wallet',
        },
        user: {
          id: encoder.encode(userId.slice(0, 64)),
          name: userName || 'BroPay User',
          displayName: userName || 'BroPay User',
        },
        challenge: challenge as BufferSource,
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) {
      return { ok: false, error: 'Biometric setup was cancelled.' };
    }

    window.localStorage.setItem(WEBAUTHN_CRED_KEY, toBase64Url(cred.rawId));
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to register device biometrics.';
    return { ok: false, error: msg };
  }
}

export async function authenticateBiometricUnlock(
  title = 'Unlock BroPay Vault',
  subtitle = 'Verify with Face Unlock or Fingerprint'
): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await BiometricAuth.authenticate({
        title,
        subtitle,
        negativeButtonText: 'Use Vault PIN',
      });
      if (res?.verified) {
        return { ok: true };
      }
      return { ok: false, error: 'Biometric verification was not completed.' };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Biometric prompt failed or cancelled. Tap Use 4-Digit Backup PIN if needed.';
      return { ok: false, error: msg };
    }
  }

  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials ||
    typeof navigator.credentials.get !== 'function'
  ) {
    return {
      ok: false,
      error: 'Device biometrics are unavailable in this browser. Unlock using your 4-digit Backup PIN.',
    };
  }

  try {
    const storedId = window.localStorage.getItem(WEBAUTHN_CRED_KEY);
    if (!storedId) {
      const enrolled = await enrollWebAuthnPasskey('bropay-vault', 'BroPay Wallet User');
      return enrolled;
    }

    const challenge = randomChallengeBytes(32);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: challenge as BufferSource,
        allowCredentials: [
          {
            id: fromBase64Url(storedId) as BufferSource,
            type: 'public-key',
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return { ok: false, error: 'Biometric verification cancelled.' };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Biometric authentication failed.';
    return {
      ok: false,
      error: `${msg} You can unlock anytime using your 4-digit Backup PIN.`,
    };
  }
}
