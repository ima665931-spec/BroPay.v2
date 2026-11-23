import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';

export const ReturnsCalculator: React.FC = () => {
  const [amountStr, setAmountStr] = useState('25000');
  const [rateStr, setRateStr] = useState('12.5');
  const [monthsStr, setMonthsStr] = useState('24');

  const result = useMemo(() => {
    const P = Math.max(0, Number(amountStr) || 0);
    const r = Math.max(0, Number(rateStr) || 0);
    const months = Math.max(0, Number(monthsStr) || 0);
    const total = P * Math.pow(1 + r / 100, months / 12);
    const gain = Math.max(0, total - P);
    return {
      invested: Math.round(P),
      returns: Math.round(gain),
      total: Math.round(total),
    };
  }, [amountStr, rateStr, monthsStr]);

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Returns Calculator</Text>
      <Text style={styles.subheading}>Estimate maturity value before investing</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Investment Amount (₹)</Text>
        <TextInput
          keyboardType="numeric"
          value={amountStr}
          onChangeText={setAmountStr}
          style={styles.input}
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.label}>ROI (% p.a.)</Text>
          <TextInput
            keyboardType="decimal-pad"
            value={rateStr}
            onChangeText={setRateStr}
            style={styles.input}
          />
        </View>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.label}>Duration (Months)</Text>
          <TextInput
            keyboardType="numeric"
            value={monthsStr}
            onChangeText={setMonthsStr}
            style={styles.input}
          />
        </View>
      </View>

      <View style={styles.presets}>
        {[10000, 25000, 50000].map((val) => (
          <TouchableOpacity
            key={val}
            onPress={() => setAmountStr(String(val))}
            style={styles.presetBtn}
          >
            <Text style={styles.presetText}>₹{val.toLocaleString('en-IN')}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.resultBox}>
        <View>
          <Text style={styles.resultLabel}>Projected Maturity</Text>
          <Text style={styles.resultTotal}>₹{result.total.toLocaleString('en-IN')}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.resultLabel}>Est. Gain</Text>
          <Text style={styles.resultGain}>+₹{result.returns.toLocaleString('en-IN')}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 12,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subheading: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  input: {
    height: 44,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    fontWeight: '700',
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  resultBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  resultTotal: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  resultGain: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
});
