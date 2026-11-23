import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { InvestmentPlan } from '../constants/mockData';
import { COLORS, RADIUS } from '../constants/theme';

interface PlanCardProps {
  plan: InvestmentPlan;
  onPress: () => void;
}

export const PlanCard: React.FC<PlanCardProps> = ({ plan, onPress }) => {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.category}>{plan.category}</Text>
        <Text style={styles.meta}>{plan.risk} Risk</Text>
      </View>

      <Text style={styles.title}>{plan.name}</Text>
      <Text style={styles.desc} numberOfLines={2}>
        {plan.description}
      </Text>

      <View style={styles.metricsRow}>
        <View>
          <Text style={styles.metricLabel}>Target ROI</Text>
          <Text style={styles.roiValue}>{plan.roiPct.toFixed(1)}% p.a.</Text>
        </View>
        <View>
          <Text style={styles.metricLabel}>Duration</Text>
          <Text style={styles.metricValue}>{plan.durationLabel}</Text>
        </View>
        <View>
          <Text style={styles.metricLabel}>Min Amount</Text>
          <Text style={styles.metricValue}>₹{plan.minAmount.toLocaleString('en-IN')}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  category: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  desc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metricLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  roiValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
});
