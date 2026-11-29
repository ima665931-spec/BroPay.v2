import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Send,
} from 'lucide-react-native';
import { BroPayLogo } from '../components/BroPayLogo';
import { ScreenBanner } from '../components/ScreenBanner';
import { TransactionRow } from '../components/TransactionRow';
import { PROMO_BANNERS } from '../constants/mockData';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, walletBalance, portfolioTotals, transactions, plans, referralCode } = useWallet();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topBar}>
          <BroPayLogo size={32} />
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.bellBtn}
          >
            <Bell color={COLORS.primary} size={20} />
          </TouchableOpacity>
        </View>

        <Text style={styles.greeting}>Welcome back, {user?.name ?? 'Investor'}</Text>

        {/* Wallet Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.cardLabel}>BroPay Wallet Balance</Text>
          <Text style={styles.balanceValue}>
            ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Wallet')}
              style={[styles.actionBtn, styles.actionPrimary]}
            >
              <ArrowDownLeft color={COLORS.black} size={18} />
              <Text style={styles.actionPrimaryText}>Add</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Order')}
              style={styles.actionBtn}
            >
              <ArrowLeftRight color={COLORS.primary} size={18} />
              <Text style={styles.actionText}>Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Wallet')}
              style={styles.actionBtn}
            >
              <ArrowUpRight color={COLORS.primary} size={18} />
              <Text style={styles.actionText}>Withdraw</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Wallet')}
              style={styles.actionBtn}
            >
              <Send color={COLORS.primary} size={18} />
              <Text style={styles.actionText}>Transfer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Investment Summary */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Portfolio')}
          style={styles.summaryCard}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.cardLabel}>Investment Portfolio</Text>
            <Text style={styles.linkText}>View All →</Text>
          </View>
          <Text style={styles.portfolioValue}>
            ₹{portfolioTotals.current.toLocaleString('en-IN')}
          </Text>
          <Text style={styles.pnlText}>
            +₹{portfolioTotals.pnl.toLocaleString('en-IN')} (
            {portfolioTotals.returnPct.toFixed(2)}%)
          </Text>
        </TouchableOpacity>

        {/* Refer & Earn Spotlight Banner */}
        <ScreenBanner
          eyebrow={`REFER & EARN · ${referralCode}`}
          title="Invite friends & earn ₹125+ per sign-up"
          subtitle="Earn +50 pts on invite and +200 pts when they join. Redeem 100 pts = ₹50 cash."
          ctaLabel="Invite & Earn"
          onPress={() => navigation.navigate('Profile')}
          icon="gift"
        />

        {/* Horizontal Promo Banners */}
        <Text style={styles.sectionTitle}>Featured Offers</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bannerScroll}>
          {PROMO_BANNERS.map((b) => {
            const isYellow = b.variant === 'yellow';
            return (
              <TouchableOpacity
                key={b.id}
                onPress={() => {
                  if (b.targetScreen) {
                    navigation.navigate(b.targetScreen);
                    return;
                  }
                  const plan = plans.find((p) => p.id === b.planId);
                  if (plan) navigation.navigate('PlanDetail', { plan });
                }}
                style={[styles.banner, isYellow ? styles.bannerYellow : styles.bannerDark]}
              >
                <Text style={[styles.bannerEyebrow, isYellow && { color: COLORS.black }]}>
                  {b.eyebrow}
                </Text>
                <Text style={[styles.bannerTitle, isYellow && { color: COLORS.black }]}>
                  {b.title}
                </Text>
                <Text style={[styles.bannerSub, isYellow && { color: '#262626' }]}>
                  {b.subtitle}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Recent Transactions */}
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Wallet')}>
            <Text style={styles.linkText}>See All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.txnCard}>
          {transactions.slice(0, 4).map((txn) => (
            <TransactionRow
              key={txn.id}
              item={txn}
              onPress={() => navigation.navigate('TransactionDetail', { transaction: txn })}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 14 },
  balanceCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 18,
    marginBottom: 14,
  },
  cardLabel: { fontSize: 12, color: COLORS.textSecondary },
  balanceValue: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 18 },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 4,
  },
  actionPrimary: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  actionPrimaryText: { fontSize: 11, fontWeight: '700', color: COLORS.black },
  actionText: { fontSize: 11, fontWeight: '600', color: COLORS.textPrimary },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 20,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  portfolioValue: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginTop: 6 },
  pnlText: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  bannerScroll: { marginBottom: 22 },
  banner: {
    width: 260,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginRight: 12,
  },
  bannerYellow: { backgroundColor: COLORS.primary },
  bannerDark: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
  },
  bannerEyebrow: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  bannerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginTop: 4 },
  bannerSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  txnCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
});
