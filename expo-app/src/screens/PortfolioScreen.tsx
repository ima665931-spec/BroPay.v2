import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBanner } from '../components/ScreenBanner';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

export const PortfolioScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { holdings, portfolioTotals } = useWallet();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Portfolio</Text>

        <View style={styles.summaryCard}>
          <Text style={styles.label}>Total Portfolio Value</Text>
          <Text style={styles.value}>
            ₹{portfolioTotals.current.toLocaleString('en-IN')}
          </Text>
          <Text style={styles.pnl}>
            +₹{portfolioTotals.pnl.toLocaleString('en-IN')} (
            {portfolioTotals.returnPct.toFixed(2)}% all-time P&amp;L)
          </Text>

          <View style={styles.row}>
            <View>
              <Text style={styles.label}>Invested</Text>
              <Text style={styles.subVal}>
                ₹{portfolioTotals.invested.toLocaleString('en-IN')}
              </Text>
            </View>
            <View>
              <Text style={styles.label}>Active Plans</Text>
              <Text style={styles.subVal}>{holdings.length}</Text>
            </View>
          </View>
        </View>

        <ScreenBanner
          eyebrow="24K GOLD & REFERRALS"
          title="Boost returns with referral cash"
          subtitle="Invite friends to earn +250 pts each and invest directly in 24K Gold or Fixed Yield plans."
          ctaLabel="Claim Referral Bonus"
          onPress={() => navigation.navigate('Profile')}
          icon="trend"
        />

        <Text style={styles.sectionTitle}>Active Investments</Text>
        {holdings.map((h) => {
          const gain = h.currentValue - h.investedAmount;
          return (
            <View key={h.id} style={styles.holdingCard}>
              <Text style={styles.category}>
                {h.category} · {h.roiPct.toFixed(1)}% ROI
              </Text>
              <Text style={styles.planName}>{h.planName}</Text>

              <View style={styles.row}>
                <View>
                  <Text style={styles.label}>Invested</Text>
                  <Text style={styles.subVal}>₹{h.investedAmount.toLocaleString('en-IN')}</Text>
                </View>
                <View>
                  <Text style={styles.label}>Current</Text>
                  <Text style={styles.subVal}>₹{h.currentValue.toLocaleString('en-IN')}</Text>
                </View>
                <View>
                  <Text style={styles.label}>P&amp;L</Text>
                  <Text style={styles.gain}>+₹{gain.toLocaleString('en-IN')}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 14 },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 18,
    marginBottom: 20,
  },
  label: { fontSize: 12, color: COLORS.textSecondary },
  value: { fontSize: 30, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  pnl: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  subVal: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  gain: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  holdingCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  category: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  planName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
});
