import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { YellowButton } from '../components/YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionDetail'>;

export const TransactionDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { transaction } = route.params;
  const isPositive = transaction.amount > 0;

  return (
    <View style={styles.container}>
      <View style={styles.heroCard}>
        <Text style={styles.subtitle}>{transaction.subtitle}</Text>
        <Text style={[styles.amount, isPositive && { color: COLORS.primary }]}>
          {isPositive ? '+' : '-'}₹{Math.abs(transaction.amount).toLocaleString('en-IN')}
        </Text>
        <Text style={styles.status}>
          {transaction.status.toUpperCase()} · {transaction.timestamp}
        </Text>
      </View>

      <View style={styles.detailsCard}>
        <View style={styles.row}>
          <Text style={styles.label}>Description</Text>
          <Text style={styles.val}>{transaction.title}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Payment Method</Text>
          <Text style={styles.val}>{transaction.paymentMethod}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Reference ID</Text>
          <Text style={[styles.val, { color: COLORS.primary }]}>
            {transaction.referenceId}
          </Text>
        </View>
      </View>

      <YellowButton title="Done" onPress={() => navigation.goBack()} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16, gap: 16 },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 20,
    alignItems: 'center',
  },
  subtitle: { fontSize: 12, color: COLORS.textSecondary },
  amount: { fontSize: 32, fontWeight: '800', color: COLORS.textPrimary, marginTop: 6 },
  status: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
  detailsCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 13, color: COLORS.textSecondary },
  val: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
});
