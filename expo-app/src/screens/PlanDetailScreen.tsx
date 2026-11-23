import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { YellowButton } from '../components/YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useWallet } from '../services/walletStore';

type Props = NativeStackScreenProps<RootStackParamList, 'PlanDetail'>;

export const PlanDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { plan } = route.params;
  const { walletBalance, investInPlan } = useWallet();
  const [amountStr, setAmountStr] = useState(String(Math.max(plan.minAmount, 5000)));

  const handleInvest = () => {
    const amount = Number(amountStr);
    const txn = investInPlan(plan, amount);
    navigation.replace('StatusResult', {
      success: Boolean(txn),
      title: txn ? 'Investment Confirmed' : 'Order Failed',
      subtitle: plan.name,
      amount: amount || 0,
      referenceId: txn?.referenceId ?? 'BP-ERR',
      paymentMethod: 'BroPay Wallet',
      errorReason: txn
        ? undefined
        : `Ensure amount >= ₹${plan.minAmount} and <= available balance (₹${walletBalance}).`,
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
          <Text style={styles.mLabel}>Minimum</Text>
          <Text style={styles.mVal}>₹{plan.minAmount.toLocaleString('en-IN')}</Text>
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
          Invest Amount (Wallet: ₹{walletBalance.toLocaleString('en-IN')})
        </Text>
        <TextInput
          keyboardType="numeric"
          value={amountStr}
          onChangeText={setAmountStr}
          style={styles.input}
        />
        <YellowButton title="Confirm & Invest Now" onPress={handleInvest} />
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
});
