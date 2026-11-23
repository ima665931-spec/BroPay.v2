import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricCapability {
  hasHardware: boolean;
  isEnrolled: boolean;
  label: string;
  methodKind: 'face' | 'fingerprint' | 'biometrics';
}

export async function getBiometricCapabilities(): Promise<BiometricCapability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
    const types = hasHardware
      ? await LocalAuthentication.supportedAuthenticationTypesAsync()
      : [];

    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return { hasHardware, isEnrolled, label: 'Face ID', methodKind: 'face' };
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return { hasHardware, isEnrolled, label: 'Fingerprint', methodKind: 'fingerprint' };
    }
    return { hasHardware, isEnrolled, label: 'Device Biometrics', methodKind: 'biometrics' };
  } catch {
    return {
      hasHardware: false,
      isEnrolled: false,
      label: 'Device Biometrics',
      methodKind: 'biometrics',
    };
  }
}

export async function promptBiometricUnlock(
  reason = 'Unlock your BroPay Wallet'
): Promise<{ success: boolean; error?: string }> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      return {
        success: false,
        error: 'Biometric hardware is unavailable on this device.',
      };
    }

    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!isEnrolled) {
      return {
        success: false,
        error: 'No Face ID or Fingerprint enrolled in device settings.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Cancel',
      fallbackLabel: 'Use Device Passcode',
      disableDeviceFallback: false,
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error:
        result.error === 'user_cancel'
          ? 'Authentication canceled. Tap Unlock to try again.'
          : 'Biometric verification failed. Please try again.',
    };
  } catch {
    return {
      success: false,
      error: 'Unable to start biometric prompt on this device.',
    };
  }
}
