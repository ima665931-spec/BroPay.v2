import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Send, TrendingUp } from 'lucide-react-native';
import type { TransactionItem } from '../constants/mockData';
import { COLORS } from '../constants/theme';

interface TransactionRowProps {
  item: TransactionItem;
  onPress: () => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({ item, onPress }) => {
  const isPositive = item.amount > 0;

  const renderIcon = () => {
    if (item.type === 'deposit' || item.type === 'returns') {
      return <ArrowDownLeft color={COLORS.primary} size={18} />;
    }
    if (item.type === 'invest') {
      return <TrendingUp color={COLORS.primary} size={18} />;
    }
    if (item.type === 'transfer') {
      return <Send color={COLORS.textSecondary} size={18} />;
    }
    return <ArrowUpRight color={COLORS.textSecondary} size={18} />;
  };

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={styles.row}>
      <View style={styles.left}>
        <View style={styles.iconBox}>{renderIcon()}</View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {item.subtitle} · {item.timestamp}
          </Text>
        </View>
      </View>

      <Text style={[styles.amount, isPositive && styles.positive]}>
        {isPositive ? '+' : '-'}₹{Math.abs(item.amount).toLocaleString('en-IN')}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  positive: {
    color: COLORS.primary,
  },
});
