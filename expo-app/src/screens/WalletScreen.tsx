import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBanner } from '../components/ScreenBanner';
import { TransactionRow } from '../components/TransactionRow';
import { YellowButton } from '../components/YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

export const WalletScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { walletBalance, transactions, addMoney, withdrawMoney } = useWallet();
  const [amountStr, setAmountStr] = useState('2000');

  const handleDeposit = () => {
    const amt = Number(amountStr);
    if (!amt || amt < 100) return;
    const txn = addMoney(amt, 'Google Pay UPI');
    navigation.navigate('StatusResult', {
      success: true,
      title: 'Money Added',
      subtitle: 'Credited to BroPay Wallet',
      amount: amt,
      referenceId: txn.referenceId,
      paymentMethod: txn.paymentMethod,
    });
  };

  const handleWithdraw = () => {
    const amt = Number(amountStr);
    const txn = withdrawMoney(amt, 'HDFC Bank •••• 4821');
    navigation.navigate('StatusResult', {
      success: Boolean(txn),
      title: txn ? 'Withdrawal Initiated' : 'Withdrawal Failed',
      subtitle: txn ? 'Settling via IMPS' : 'Insufficient wallet balance',
      amount: amt || 0,
      referenceId: txn?.referenceId ?? 'BP-ERR',
      paymentMethod: 'HDFC Bank •••• 4821',
      errorReason: txn ? undefined : 'Entered amount exceeds available wallet balance.',
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Wallet</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Available Cash</Text>
          <Text style={styles.balance}>
            ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>

          <Text style={[styles.label, { marginTop: 14 }]}>Quick Amount (₹)</Text>
          <TextInput
            keyboardType="numeric"
            value={amountStr}
            onChangeText={setAmountStr}
            style={styles.input}
          />

          <View style={styles.btnRow}>
            <YellowButton title="Add Money" onPress={handleDeposit} style={{ flex: 1 }} />
            <YellowButton
              title="Withdraw"
              variant="secondary"
              onPress={handleWithdraw}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <View style={styles.methodCard}>
          <Text style={styles.sectionTitle}>Payment Methods</Text>
          <Text style={styles.methodLine}>Google Pay UPI · aarav.mehta@okhdfcbank</Text>
          <Text style={styles.methodLine}>HDFC Savings · A/C •••• 4821 (Primary)</Text>
        </View>

        <ScreenBanner
          eyebrow="ZERO-FEE UPI & REWARDS"
          title="Redeem referral points to wallet cash"
          subtitle="Zero gateway fee on UPI top-ups. Convert 100 bonus pts into ₹50 wallet balance."
          ctaLabel="Open Refer & Earn"
          onPress={() => navigation.navigate('Profile')}
          icon="shield"
        />

        <Text style={styles.sectionTitle}>Transaction History</Text>
        <View style={styles.listCard}>
          {transactions.map((txn) => (
            <TouchableOpacity key={txn.id}>
              <TransactionRow
                item={txn}
                onPress={() => navigation.navigate('TransactionDetail', { transaction: txn })}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 14 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 18,
    marginBottom: 16,
  },
  label: { fontSize: 12, color: COLORS.textSecondary },
  balance: { fontSize: 30, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  input: {
    height: 46,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  methodCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 18,
  },
  methodLine: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  listCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
});
