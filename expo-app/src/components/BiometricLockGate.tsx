import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Fingerprint, Lock, ScanFace } from 'lucide-react-native';
import { BroPayLogo } from './BroPayLogo';
import { YellowButton } from './YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

interface BiometricLockGateProps {
  onSignOut: () => void;
}

export const BiometricLockGate: React.FC<BiometricLockGateProps> = ({ onSignOut }) => {
  const {
    user,
    biometricEnabled,
    biometricLabel,
    biometricMethodKind,
    unlockVaultWithBiometrics,
    lockVault,
  } = useWallet();

  const [authenticating, setAuthenticating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const promptedOnceRef = useRef(false);

  const handleUnlock = useCallback(async () => {
    if (authenticating) return;
    setAuthenticating(true);
    setErrorMsg(null);
    const result = await unlockVaultWithBiometrics();
    setAuthenticating(false);
    if (!result.success && result.error) {
      setErrorMsg(result.error);
    }
  }, [authenticating, unlockVaultWithBiometrics]);

  useEffect(() => {
    if (!promptedOnceRef.current) {
      promptedOnceRef.current = true;
      void handleUnlock();
    }
  }, [handleUnlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        biometricEnabled &&
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        promptedOnceRef.current = false;
        lockVault();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [biometricEnabled, lockVault]);

  const Icon = biometricMethodKind === 'face' ? ScanFace : Fingerprint;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BroPayLogo size={36} />
        <View style={styles.lockRow}>
          <Lock color={COLORS.primary} size={14} />
          <Text style={styles.lockLabel}>Vault Locked</Text>
        </View>
      </View>

      <View style={styles.center}>
        <View style={styles.iconTile}>
          <Icon color={COLORS.primary} size={44} />
        </View>

        <Text style={styles.title}>Unlock BroPay Wallet</Text>
        <Text style={styles.subtitle}>
          Verify with {biometricLabel} to access {user?.name ? `${user.name}'s` : 'your'} wallet
          balance and active investments.
        </Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <YellowButton
          title={authenticating ? 'Verifying...' : `Unlock with ${biometricLabel}`}
          onPress={handleUnlock}
          disabled={authenticating}
        />
        <TouchableOpacity onPress={onSignOut} style={styles.signOutBtn}>
          <Text style={styles.signOutText}>Sign Out &amp; Switch Account</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  iconTile: {
    width: 92,
    height: 92,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },
  errorBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    width: '100%',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    textAlign: 'center',
  },
  actions: {
    gap: 12,
  },
  signOutBtn: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
