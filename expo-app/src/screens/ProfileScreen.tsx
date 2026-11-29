import React, { useState } from 'react';
import {
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gift, Lock, Share2 } from 'lucide-react-native';
import { ScreenBanner } from '../components/ScreenBanner';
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
    referralCode,
    referrals,
    availableBonusPoints,
    totalEarnedPoints,
    sendReferralInvite,
    completeReferralJoin,
    redeemBonusPoints,
  } = useWallet();
  const [alerts, setAlerts] = useState(true);
  const [bioError, setBioError] = useState<string | null>(null);
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [refError, setRefError] = useState<string | null>(null);
  const [refFeedback, setRefFeedback] = useState<string | null>(null);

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

  const handleShareReferral = async () => {
    try {
      await Share.share({
        message: `Join me on BroPay! Use referral code ${referralCode} to earn bonus wallet points and start investing.`,
      });
      setRefFeedback(`Shared invite code ${referralCode}.`);
    } catch {
      setRefFeedback(`Ready to share referral code ${referralCode}.`);
    }
  };

  const handleInviteSubmit = () => {
    setRefError(null);
    const res = sendReferralInvite(friendName, friendEmail);
    if (!res.ok) {
      setRefError(res.error ?? 'Check friend details and try again.');
      return;
    }
    setRefFeedback(`Invite sent to ${friendName.trim()}. +50 pts credited.`);
    setFriendName('');
    setFriendEmail('');
  };

  const handleRedeemPoints = () => {
    const res = redeemBonusPoints();
    if (res.ok) {
      setRefFeedback(
        `Redeemed ${res.pointsRedeemed} pts for ₹${res.cashCredited} wallet cash.`
      );
    }
  };

  const redeemableInr = Math.floor(availableBonusPoints * 0.5);
  const joinedCount = referrals.filter((r) => r.status === 'joined').length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Profile</Text>

        <ScreenBanner
          variant="yellow"
          eyebrow={`BROPAY REFERRAL PROGRAM · ${referralCode}`}
          title="Invite friends & earn ₹125+ per sign-up"
          subtitle="Share your code to earn +250 pts per friend and redeem directly into wallet cash."
          ctaLabel="Share Referral Code"
          onPress={handleShareReferral}
          icon="gift"
        />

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

        <View style={[styles.section, { borderColor: COLORS.borderYellow }]}>
          <View style={styles.refHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Gift color={COLORS.primary} size={18} />
              <Text style={styles.sectionTitle}>Refer &amp; Earn Bonus Points</Text>
            </View>
            <Text style={styles.refRate}>100 pts = ₹50</Text>
          </View>

          <View style={styles.codeBox}>
            <View>
              <Text style={styles.settingHint}>Your Referral Code</Text>
              <Text style={styles.codeText}>{referralCode}</Text>
            </View>
            <TouchableOpacity onPress={handleShareReferral} style={styles.shareBtn}>
              <Share2 color={COLORS.black} size={15} />
              <Text style={styles.shareBtnText}>Share Code</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={styles.settingHint}>Available Points</Text>
              <Text style={styles.statHighlight}>{availableBonusPoints} pts</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.settingHint}>Total Earned</Text>
              <Text style={styles.statValue}>{totalEarnedPoints} pts</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.settingHint}>Joined</Text>
              <Text style={styles.statValue}>{joinedCount}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleRedeemPoints}
            disabled={availableBonusPoints < 100}
            style={[
              styles.redeemBtn,
              availableBonusPoints < 100 && styles.redeemBtnDisabled,
            ]}
          >
            <Text
              style={[
                styles.redeemBtnText,
                availableBonusPoints < 100 && { color: COLORS.textSecondary },
              ]}
            >
              {availableBonusPoints >= 100
                ? `Redeem ₹${redeemableInr} to Wallet`
                : 'Min 100 pts to Redeem'}
            </Text>
          </TouchableOpacity>

          <Text style={[styles.settingLabel, { marginTop: 14, marginBottom: 8 }]}>
            Invite a Friend
          </Text>
          <TextInput
            value={friendName}
            onChangeText={setFriendName}
            placeholder="Friend Full Name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <TextInput
            value={friendEmail}
            onChangeText={setFriendEmail}
            placeholder="Friend Email Address"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
          {refError ? <Text style={styles.bioError}>{refError}</Text> : null}
          {refFeedback ? <Text style={styles.refFeedback}>{refFeedback}</Text> : null}

          <TouchableOpacity onPress={handleInviteSubmit} style={styles.inviteBtn}>
            <Text style={styles.inviteBtnText}>Send Invite (+50 pts)</Text>
          </TouchableOpacity>

          <Text style={[styles.settingLabel, { marginTop: 14, marginBottom: 6 }]}>
            Invited Friends ({referrals.length})
          </Text>
          {referrals.map((item) => (
            <View key={item.id} style={styles.refRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>{item.friendName}</Text>
                <Text style={styles.settingHint}>
                  {item.friendEmail} · +{item.pointsAwarded} pts
                </Text>
              </View>
              {item.status === 'invited' ? (
                <TouchableOpacity
                  onPress={() => completeReferralJoin(item.id)}
                  style={styles.simJoinBtn}
                >
                  <Text style={styles.simJoinText}>Simulate Join (+200)</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.joinedText}>Joined</Text>
              )}
            </View>
          ))}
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
  refHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  refRate: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 12,
  },
  codeText: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
    letterSpacing: 1,
  },
  shareBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.black },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  statCol: { flex: 1 },
  statHighlight: { fontSize: 18, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  statValue: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  redeemBtn: {
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redeemBtnDisabled: { backgroundColor: COLORS.border },
  redeemBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.black },
  input: {
    minHeight: 44,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
    fontSize: 13,
    marginBottom: 8,
  },
  inviteBtn: {
    minHeight: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  inviteBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  refFeedback: { fontSize: 12, color: COLORS.primary, marginBottom: 8 },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  simJoinBtn: {
    paddingHorizontal: 10,
    minHeight: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simJoinText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  joinedText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
});
