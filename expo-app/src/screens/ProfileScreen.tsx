import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

export const ProfileScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const {
    user,
    logout,
    biometricEnabled,
    biometricLabel,
    biometricAvailable,
    toggleBiometricLock,
    lockVault,
  } = useWallet();
  const [alerts, setAlerts] = useState(true);
  const [bioError, setBioError] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    navigation.replace('Auth');
  };

  const handleBiometricToggle = async (next: boolean) => {
    setBioError(null);
    const res = await toggleBiometricLock(next);
    if (!res.ok && res.error) {
      setBioError(res.error);
    }
  };

  const handleLockNow = () => {
    if (!biometricEnabled) {
      setBioError('Enable Biometric App Lock first to lock the wallet vault.');
      return;
    }
    lockVault();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Profile</Text>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.initials ?? 'BP'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name ?? 'Aarav Mehta'}</Text>
            <Text style={styles.email}>{user?.email ?? 'aarav.mehta@gmail.com'}</Text>
            <Text style={styles.kyc}>KYC Status: {user?.kycStatus ?? 'Verified'}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings &amp; Biometric Security</Text>
          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.settingLabel}>Biometric App Lock</Text>
              <Text style={styles.settingHint}>
                {biometricAvailable
                  ? `Protected via ${biometricLabel}`
                  : 'Enroll Face ID or Fingerprint in device settings'}
              </Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.black}
            />
          </View>

          {bioError ? <Text style={styles.bioError}>{bioError}</Text> : null}

          {biometricEnabled ? (
            <TouchableOpacity onPress={handleLockNow} style={styles.lockNowBtn}>
              <Lock color={COLORS.primary} size={15} />
              <Text style={styles.lockNowText}>Lock Vault Now</Text>
            </TouchableOpacity>
          ) : null}

          <View style={[styles.settingRow, { marginTop: 6 }]}>
            <Text style={styles.settingLabel}>ROI &amp; Wallet Alerts</Text>
            <Switch
              value={alerts}
              onValueChange={setAlerts}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.black}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Help &amp; Support</Text>
          <Text style={styles.supportText}>
            24x7 Priority Support · support@bropay.app · Instant IMPS helpdesk
          </Text>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 14 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 16,
    marginBottom: 16,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: COLORS.black },
  name: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  email: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  kyc: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  settingLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  settingHint: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  bioError: { fontSize: 12, color: COLORS.danger, marginTop: 4, marginBottom: 6 },
  lockNowBtn: {
    marginTop: 6,
    marginBottom: 6,
    minHeight: 42,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockNowText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  supportText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  logoutBtn: {
    marginTop: 10,
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { fontSize: 14, fontWeight: '700', color: COLORS.danger },
});
