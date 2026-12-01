export type BiometricMethod = 'face' | 'fingerprint';

export const DEFAULT_VAULT_PIN = '1234';

export function resolveBiometricMethodLabel(method: BiometricMethod): string {
  return method === 'face' ? 'Face ID' : 'Fingerprint';
}

export function shouldEngageBiometricGate(params: {
  biometricEnabled: boolean;
  isAutostart: boolean;
  forceLockParam: boolean;
  isReturningSession: boolean;
}): boolean {
  if (!params.biometricEnabled) return false;
  if (params.forceLockParam) return true;
  if (params.isAutostart) return false;
  return params.isReturningSession;
}

export function verifyFallbackPin(
  pin: string,
  expectedPin: string = DEFAULT_VAULT_PIN
): { valid: boolean; error?: string } {
  const trimmed = pin.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Enter a valid 4-digit numeric PIN.',
    };
  }
  if (trimmed !== expectedPin) {
    return {
      valid: false,
      error: 'Incorrect backup PIN. Please try again or verify with biometrics.',
    };
  }
  return { valid: true };
}

export function nextLockStateOnToggle(
  currentlyEnabled: boolean,
  currentlyUnlocked: boolean
): { biometricLock: boolean; isVaultUnlocked: boolean } {
  const nextEnabled = !currentlyEnabled;
  return {
    biometricLock: nextEnabled,
    isVaultUnlocked: nextEnabled ? currentlyUnlocked : true,
  };
}
