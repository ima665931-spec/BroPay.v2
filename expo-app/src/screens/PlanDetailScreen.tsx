import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { YellowButton } from '../components/YellowButton';
import { PLATFORM_FEE_PCT } from '../constants/mockData';
import { COLORS, RADIUS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useWallet } from '../services/walletStore';

type Props = NativeStackScreenProps<RootStackParamList, 'PlanDetail'>;

export const PlanDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { plan } = route.params;
  const { walletBalance, investInPlan } = useWallet();
  const [amountStr, setAmountStr] = useState(String(Math.max(plan.minAmount, 5000)));

  const numericAmount = Number(amountStr) || 0;
  const feeInr = Math.round(numericAmount * (PLATFORM_FEE_PCT / 100) * 100) / 100;
  const totalPayableInr = Math.round((numericAmount + feeInr) * 100) / 100;

  const handleInvest = () => {
    const amount = Number(amountStr);
    const txn = investInPlan(plan, amount);
    navigation.replace('StatusResult', {
      success: Boolean(txn),
      title: txn ? 'INR Order Confirmed' : 'Order Failed',
      subtitle: `${plan.name} (incl. ${PLATFORM_FEE_PCT}% fee)`,
      amount: txn ? totalPayableInr : amount || 0,
      referenceId: txn?.referenceId ?? 'BP-ERR',
      paymentMethod: 'BroPay Wallet (INR)',
      errorReason: txn
        ? undefined
        : `Ensure amount >= ₹${plan.minAmount} and total incl. ${PLATFORM_FEE_PCT}% fee <= ₹${walletBalance}.`,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Text style={styles.category}>
        {plan.category} · {plan.risk} Risk
      </Text>
      <Text style={styles.title}>{plan.name}</Text>
      <Text style={styles.desc}>{plan.description}</Text>

      <View style={styles.metrics}>
        <View>
          <Text style={styles.mLabel}>Target ROI</Text>
          <Text style={styles.mRoi}>{plan.roiPct.toFixed(1)}% p.a.</Text>
        </View>
        <View>
          <Text style={styles.mLabel}>Duration</Text>
          <Text style={styles.mVal}>{plan.durationLabel}</Text>
        </View>
        <View>
          <Text style={styles.mLabel}>Platform Fee</Text>
          <Text style={styles.mVal}>{PLATFORM_FEE_PCT}%</Text>
        </View>
      </View>

      <View style={styles.highlightsCard}>
        <Text style={styles.sectionTitle}>Key Highlights</Text>
        {plan.highlights.map((h) => (
          <Text key={h} style={styles.highlightItem}>
            • {h}
          </Text>
        ))}
      </View>

      <View style={styles.orderBox}>
        <Text style={styles.mLabel}>
          Order Amount (Wallet: ₹{walletBalance.toLocaleString('en-IN')})
        </Text>
        <TextInput
          keyboardType="numeric"
          value={amountStr}
          onChangeText={setAmountStr}
          style={styles.input}
        />
        <View style={styles.feeBox}>
          <View style={styles.feeRow}>
            <Text style={styles.mLabel}>Base Amount</Text>
            <Text style={styles.feeVal}>₹{numericAmount.toFixed(2)}</Text>
          </View>
          <View style={styles.feeRow}>
            <Text style={styles.mLabel}>Platform Fee ({PLATFORM_FEE_PCT}%)</Text>
            <Text style={[styles.feeVal, { color: COLORS.primary }]}>₹{feeInr.toFixed(2)}</Text>
          </View>
          <View style={[styles.feeRow, { marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: COLORS.border }]}>
            <Text style={styles.feeTotalLabel}>Total Payable (INR)</Text>
            <Text style={styles.feeTotalVal}>₹{totalPayableInr.toFixed(2)}</Text>
          </View>
        </View>
        <YellowButton title={`Confirm & Pay ₹${totalPayableInr.toFixed(2)}`} onPress={handleInvest} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  category: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  desc: { fontSize: 14, color: COLORS.textSecondary, marginTop: 8, lineHeight: 20 },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 18,
  },
  mLabel: { fontSize: 11, color: COLORS.textSecondary },
  mRoi: { fontSize: 18, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  mVal: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  highlightsCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  highlightItem: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 19 },
  orderBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 16,
    marginTop: 16,
    gap: 12,
  },
  input: {
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '700',
  },
  feeBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 6,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeVal: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  feeTotalLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  feeTotalVal: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
});
