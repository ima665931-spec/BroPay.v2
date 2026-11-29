import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeftRight, Coins } from 'lucide-react-native';
import {
  OrderBuyCheckoutModal,
  type CaughtExpoOrder,
} from '../components/OrderBuyCheckoutModal';
import { PlanCard } from '../components/PlanCard';
import { ReturnsCalculator } from '../components/ReturnsCalculator';
import { ScreenBanner } from '../components/ScreenBanner';
import {
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
} from '../constants/mockData';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

type OrderSide = 'BUY' | 'SELL' | 'SIP';
type OrderCurrencyType = 'INR' | 'USDT';

interface LiveOrderItem {
  id: string;
  code: string;
  orderType: OrderCurrencyType;
  planId: string;
  planName: string;
  side: OrderSide;
  amount: number;
  platformFeeInr: number;
  totalPayableInr: number;
  usdtQty?: number;
  usdtBuyRateInr?: number;
  roiPct: number;
  handle: string;
  ageSeconds: number;
}

const WINDOW_SIZE = 10;
const HANDLES = ['@arjun.upi', '@priya.pay', '@rohan.k', '@neha.in', '@kabir.v', '@ananya.m', '@vikram.d'];
const AMOUNTS = [650, 1250, 2800, 4500, 7400, 12900, 18500, 27400, 42000, 68500, 94200];
const USDT_TIERS = [10, 25, 40, 50, 75, 100, 150, 250, 400];

function buildOrder(
  seq: number,
  plans: { id: string; name: string; roiPct: number }[]
): LiveOrderItem {
  const handle = HANDLES[(seq + Math.floor(Math.random() * 4)) % HANDLES.length];
  const codeNum = 1000 + ((seq * 137 + Math.floor(Math.random() * 900)) % 9000);
  const isUsdt = seq % 5 < 2;

  if (isUsdt) {
    const qty = USDT_TIERS[(seq * 3 + Math.floor(Math.random() * 4)) % USDT_TIERS.length];
    const buyRate = USDT_MARKET_PRICE_INR - USDT_DISCOUNT_INR;
    const subtotalInr = Math.round(qty * buyRate * 100) / 100;
    const platformFeeInr = Math.round(subtotalInr * (PLATFORM_FEE_PCT / 100) * 100) / 100;
    return {
      id: `rn-ord-${seq}-${codeNum}`,
      code: `ORD-${codeNum}`,
      orderType: 'USDT',
      planId: 'plan-usdt-buy',
      planName: `${qty} USDT Instant Buy`,
      side: 'BUY',
      amount: subtotalInr,
      platformFeeInr,
      totalPayableInr: Math.round((subtotalInr + platformFeeInr) * 100) / 100,
      usdtQty: qty,
      usdtBuyRateInr: buyRate,
      roiPct: 0,
      handle,
      ageSeconds: 0,
    };
  }

  const plan = plans[seq % Math.max(1, plans.length)] ?? {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    roiPct: 11.4,
  };
  const roll = (seq * 7) % 10;
  const side: OrderSide = roll < 5 ? 'BUY' : roll < 8 ? 'SELL' : 'SIP';
  const baseAmt = AMOUNTS[(seq * 3 + Math.floor(Math.random() * 5)) % AMOUNTS.length];
  const jitter = Math.round((Math.random() * 750) / 50) * 50;
  const amount = baseAmt + jitter;
  const platformFeeInr = Math.round(amount * (PLATFORM_FEE_PCT / 100) * 100) / 100;

  return {
    id: `rn-ord-${seq}-${codeNum}`,
    code: `ORD-${codeNum}`,
    orderType: 'INR',
    planId: plan.id,
    planName: plan.name,
    side,
    amount,
    platformFeeInr,
    totalPayableInr: Math.round((amount + platformFeeInr) * 100) / 100,
    roiPct: plan.roiPct,
    handle,
    ageSeconds: 0,
  };
}

const AnimatedOrderRow: React.FC<{
  item: LiveOrderItem;
  isExiting: boolean;
  onPress: () => void;
}> = ({ item, isExiting, onPress }) => {
  const slideX = useRef(new Animated.Value(-40)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideX, opacity]);

  useEffect(() => {
    if (!isExiting) return;
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 64,
        duration: 260,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isExiting, slideX, opacity]);

  const sideColor =
    item.side === 'BUY'
      ? COLORS.primary
      : item.side === 'SELL'
      ? COLORS.danger
      : COLORS.success;

  const isUsdt = item.orderType === 'USDT';

  return (
    <Animated.View
      style={[
        styles.orderRow,
        { opacity, transform: [{ translateX: slideX }] },
      ]}
    >
      <View style={styles.orderLeft}>
        <View style={styles.orderIconBox}>
          {isUsdt ? (
            <Coins color={COLORS.primary} size={16} />
          ) : (
            <ArrowLeftRight color={COLORS.primary} size={16} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.orderMeta}>
            <Text style={{ color: sideColor, fontWeight: '800' }}>{item.side}</Text>
            {' · '}
            <Text style={{ color: COLORS.textPrimary, fontWeight: '700' }}>
              {item.orderType}
            </Text>
            {' · '}
            {item.code}
            {' · '}
            {item.handle}
          </Text>
          <Text style={styles.orderPlan} numberOfLines={1}>
            {item.planName}
          </Text>
          <Text style={styles.orderAge}>
            {isUsdt
              ? `₹${item.usdtBuyRateInr}/USDT (₹${USDT_DISCOUNT_INR} off ₹${USDT_MARKET_PRICE_INR} mkt) · Pay in INR`
              : `${item.roiPct.toFixed(1)}% ROI · ${
                  item.ageSeconds === 0 ? 'Just now' : `${item.ageSeconds}s ago`
                }`}
          </Text>
        </View>
      </View>

      <View style={styles.orderRight}>
        <Text style={styles.orderAmount}>
          ₹{item.totalPayableInr.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.orderFeeSub}>incl. {PLATFORM_FEE_PCT}% fee</Text>
        <TouchableOpacity onPress={onPress} style={styles.matchBtn}>
          <Text style={styles.matchBtnText}>Buy Now</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

export const OrderScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const {
    plans,
    priceAlerts,
    walletBalance,
    usdtBalance,
    createPriceAlert,
    deletePriceAlert,
    simulateMarketTick,
    buyUsdtWithInr,
    completeCaughtUpiOrder,
  } = useWallet();

  const [tab, setTab] = useState<'live' | 'usdt' | 'plans'>('live');
  const [caughtOrder, setCaughtOrder] = useState<CaughtExpoOrder | null>(null);
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | OrderCurrencyType>('ALL');
  const [filterSide, setFilterSide] = useState<'ALL' | OrderSide>('ALL');
  const seqRef = useRef(WINDOW_SIZE + 1);
  const [orders, setOrders] = useState<LiveOrderItem[]>(() =>
    Array.from({ length: WINDOW_SIZE }, (_, idx) => buildOrder(idx + 1, plans))
  );
  const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());

  const [usdtQtyStr, setUsdtQtyStr] = useState('50');
  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);
  const [metric, setMetric] = useState<'roi' | 'price'>('roi');
  const [direction, setDirection] = useState<'above' | 'below'>('above');
  const [thresholdStr, setThresholdStr] = useState('12.0');

  useEffect(() => {
    let removeTimeout: ReturnType<typeof setTimeout> | null = null;

    const interval = setInterval(() => {
      setOrders((prev) => {
        if (prev.length === 0) return prev;
        const vanishCandidates = new Set<string>();
        vanishCandidates.add(prev[prev.length - 1].id);
        if (prev.length > 3) {
          const midIdx = Math.floor(Math.random() * (prev.length - 1));
          vanishCandidates.add(prev[midIdx].id);
        }

        setExitingIds(vanishCandidates);

        removeTimeout = setTimeout(() => {
          setOrders((latest) => {
            const surviving = latest
              .filter((item) => !vanishCandidates.has(item.id))
              .map((item) => ({ ...item, ageSeconds: item.ageSeconds + 1 }));
            const needed = Math.max(1, WINDOW_SIZE - surviving.length);
            const incoming: LiveOrderItem[] = [];
            for (let i = 0; i < needed; i++) {
              incoming.push(buildOrder(seqRef.current++, plans));
            }
            setExitingIds(new Set());
            return [...incoming, ...surviving].slice(0, WINDOW_SIZE);
          });
        }, 250);

        return prev;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      if (removeTimeout) clearTimeout(removeTimeout);
    };
  }, [plans]);

  const visibleOrders = useMemo(() => {
    return orders.filter((o) => {
      const sideOk = filterSide === 'ALL' || o.side === filterSide;
      const typeOk = currencyFilter === 'ALL' || o.orderType === currencyFilter;
      return sideOk && typeOk;
    });
  }, [orders, filterSide, currencyFilter]);

  const buyRate = USDT_MARKET_PRICE_INR - USDT_DISCOUNT_INR;
  const numericUsdtQty = Math.max(0, Number(usdtQtyStr) || 0);
  const usdtSubtotal = Math.round(numericUsdtQty * buyRate * 100) / 100;
  const usdtFee = Math.round(usdtSubtotal * (PLATFORM_FEE_PCT / 100) * 100) / 100;
  const usdtTotalInr = Math.round((usdtSubtotal + usdtFee) * 100) / 100;

  const handleBuyUsdt = () => {
    const qty = Number(usdtQtyStr);
    const result = buyUsdtWithInr(qty);
    navigation.navigate('StatusResult', {
      success: Boolean(result.txn),
      title: result.txn ? 'USDT Order Confirmed' : 'USDT Order Failed',
      subtitle: `${qty || 0} USDT @ ₹${result.buyRateInr}/USDT (₹${USDT_DISCOUNT_INR} off market)`,
      amount: result.totalPayableInr,
      referenceId: result.txn?.referenceId ?? 'BP-ERR',
      paymentMethod: 'BroPay Wallet (INR)',
      errorReason: result.txn
        ? undefined
        : `Ensure quantity >= 1 USDT and INR balance >= ₹${result.totalPayableInr.toFixed(2)}.`,
    });
  };

  const selectedPlan = plans[selectedPlanIdx] ?? plans[0];

  const handleSaveAlert = () => {
    const val = Number(thresholdStr);
    if (!selectedPlan || !val || val <= 0) return;
    createPriceAlert({
      plan: selectedPlan,
      metric,
      direction,
      threshold: val,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.heading}>Orders</Text>
            <Text style={styles.subtitle}>
              INR &amp; USDT Orders · {PLATFORM_FEE_PCT}% fee · {usdtBalance.toFixed(2)} USDT
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => setTab('live')}
            style={[styles.toggleBtn, tab === 'live' && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, tab === 'live' && styles.toggleTextActive]}>
              Live Feed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('usdt')}
            style={[styles.toggleBtn, tab === 'usdt' && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, tab === 'usdt' && styles.toggleTextActive]}>
              Buy USDT (₹3 Off)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('plans')}
            style={[styles.toggleBtn, tab === 'plans' && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, tab === 'plans' && styles.toggleTextActive]}>
              Plans &amp; Alerts
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ marginTop: 14 }}>
          <ScreenBanner
            eyebrow={`INR & USDT DESK · ${PLATFORM_FEE_PCT}% FEE`}
            title="Buy USDT ₹3 below market & pay in INR"
            subtitle={`Market ₹${USDT_MARKET_PRICE_INR}/USDT · BroPay ₹${buyRate}/USDT + ${PLATFORM_FEE_PCT}% platform fee.`}
            ctaLabel="Buy USDT Now"
            onPress={() => setTab('usdt')}
            icon="zap"
          />
        </View>

        {tab === 'live' ? (
          <View style={{ marginTop: 14 }}>
            <View style={styles.filterRow}>
              {(['ALL', 'INR', 'USDT'] as const).map((ct) => (
                <TouchableOpacity
                  key={ct}
                  onPress={() => setCurrencyFilter(ct)}
                  style={[styles.filterChip, currencyFilter === ct && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      currencyFilter === ct && styles.chipTextActive,
                    ]}
                  >
                    {ct === 'ALL' ? 'All Orders' : `${ct} Orders`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.filterRow}>
              {(['ALL', 'BUY', 'SELL', 'SIP'] as const).map((side) => (
                <TouchableOpacity
                  key={side}
                  onPress={() => setFilterSide(side)}
                  style={[styles.filterChip, filterSide === side && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filterSide === side && styles.chipTextActive,
                    ]}
                  >
                    {side}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ overflow: 'hidden' }}>
              {visibleOrders.map((item) => (
                <AnimatedOrderRow
                  key={item.id}
                  item={item}
                  isExiting={exitingIds.has(item.id)}
                  onPress={() => setCaughtOrder(item)}
                />
              ))}
            </View>
          </View>
        ) : tab === 'usdt' ? (
          <View style={[styles.alertCard, { marginTop: 14 }]}>
            <Text style={styles.sectionTitle}>Buy USDT (₹{USDT_DISCOUNT_INR} Below Market)</Text>
            <Text style={styles.alertSub}>
              Market ₹{USDT_MARKET_PRICE_INR}/USDT · BroPay ₹{buyRate}/USDT · Payment in INR (Wallet: ₹{walletBalance.toLocaleString('en-IN')})
            </Text>

            <TextInput
              keyboardType="decimal-pad"
              value={usdtQtyStr}
              onChangeText={setUsdtQtyStr}
              style={styles.input}
              placeholder="Enter USDT quantity"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.filterRow}>
              {[10, 25, 50, 100].map((q) => (
                <TouchableOpacity
                  key={q}
                  onPress={() => setUsdtQtyStr(String(q))}
                  style={styles.filterChip}
                >
                  <Text style={styles.chipText}>{q} USDT</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.quoteBox}>
              <View style={styles.quoteRow}>
                <Text style={styles.alertSub}>INR Base ({numericUsdtQty} × ₹{buyRate})</Text>
                <Text style={styles.quoteVal}>₹{usdtSubtotal.toFixed(2)}</Text>
              </View>
              <View style={styles.quoteRow}>
                <Text style={styles.alertSub}>Platform Fee ({PLATFORM_FEE_PCT}%)</Text>
                <Text style={[styles.quoteVal, { color: COLORS.primary }]}>₹{usdtFee.toFixed(2)}</Text>
              </View>
              <View style={[styles.quoteRow, { paddingTop: 6, borderTopWidth: 1, borderTopColor: COLORS.border }]}>
                <Text style={styles.sectionTitle}>Total INR Payable</Text>
                <Text style={[styles.sectionTitle, { color: COLORS.primary }]}>₹{usdtTotalInr.toFixed(2)}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={handleBuyUsdt} style={[styles.saveBtn, { marginTop: 12 }]}>
              <Text style={styles.saveBtnText}>
                Buy {numericUsdtQty} USDT · Pay ₹{usdtTotalInr.toFixed(2)} INR
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ marginTop: 14 }}>
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onPress={() => navigation.navigate('PlanDetail', { plan })}
              />
            ))}

            <View style={styles.alertCard}>
              <Text style={styles.sectionTitle}>Price &amp; ROI Alerts</Text>
              <Text style={styles.alertSub}>
                Receive notifications when plans cross your threshold
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginVertical: 10 }}
              >
                {plans.map((p, idx) => (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      setSelectedPlanIdx(idx);
                      setThresholdStr(
                        metric === 'roi'
                          ? (p.roiPct + 0.5).toFixed(1)
                          : String(Math.round(p.unitPrice * 1.02))
                      );
                    }}
                    style={[styles.chip, idx === selectedPlanIdx && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        idx === selectedPlanIdx && styles.chipTextActive,
                      ]}
                    >
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.row}>
                <TouchableOpacity
                  onPress={() => setMetric('roi')}
                  style={[styles.toggleBtn, metric === 'roi' && styles.toggleActive]}
                >
                  <Text
                    style={[styles.toggleText, metric === 'roi' && styles.toggleTextActive]}
                  >
                    Target ROI (%)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setMetric('price')}
                  style={[styles.toggleBtn, metric === 'price' && styles.toggleActive]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      metric === 'price' && styles.toggleTextActive,
                    ]}
                  >
                    Unit Price (₹)
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.row, { marginTop: 8 }]}>
                <TouchableOpacity
                  onPress={() => setDirection('above')}
                  style={[styles.toggleBtn, direction === 'above' && styles.toggleActive]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      direction === 'above' && styles.toggleTextActive,
                    ]}
                  >
                    Above (&gt;=)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setDirection('below')}
                  style={[styles.toggleBtn, direction === 'below' && styles.toggleActive]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      direction === 'below' && styles.toggleTextActive,
                    ]}
                  >
                    Below (&lt;=)
                  </Text>
                </TouchableOpacity>
              </View>

              <TextInput
                keyboardType="decimal-pad"
                value={thresholdStr}
                onChangeText={setThresholdStr}
                style={styles.input}
                placeholder="Threshold value"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.row}>
                <TouchableOpacity onPress={handleSaveAlert} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>Create Alert</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => simulateMarketTick('up')}
                  style={styles.simBtn}
                >
                  <Text style={styles.simBtnText}>Market Tick +</Text>
                </TouchableOpacity>
              </View>

              {priceAlerts.map((a) => (
                <View key={a.id} style={styles.alertItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertPlan}>{a.planName}</Text>
                    <Text style={styles.alertCond}>
                      {a.metric === 'roi' ? 'ROI' : 'Price'}{' '}
                      {a.direction === 'above' ? '>=' : '<='} {a.threshold} ·{' '}
                      {a.status.toUpperCase()}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => deletePriceAlert(a.id)}>
                    <Text style={styles.deleteText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <ReturnsCalculator />
          </View>
        )}
      </ScrollView>

      <OrderBuyCheckoutModal
        order={caughtOrder}
        onClose={() => setCaughtOrder(null)}
        onComplete={({ upiAppName, poolUpiVpa, utr, receiptName }) => {
          if (!caughtOrder) return;
          const active = caughtOrder;
          setCaughtOrder(null);
          const txn = completeCaughtUpiOrder({
            orderCode: active.code,
            orderType: active.orderType,
            planId: active.planId,
            planName: active.planName,
            baseAmountInr: active.amount,
            totalPayableInr: active.totalPayableInr,
            usdtQty: active.usdtQty,
            upiAppName,
            poolUpiVpa,
            utr,
            receiptName,
          });
          navigation.navigate('StatusResult', {
            success: true,
            title: 'UPI Payment Verified',
            subtitle: `${active.planName} · UTR ${utr}`,
            amount: active.totalPayableInr,
            referenceId: txn.referenceId,
            paymentMethod: `${upiAppName} → ${poolUpiVpa}`,
          });
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heading: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
  },
  orderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, paddingRight: 8 },
  orderIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderMeta: { fontSize: 11, color: COLORS.textSecondary },
  orderPlan: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  orderAge: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  orderRight: { alignItems: 'flex-end', gap: 4 },
  orderAmount: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  orderFeeSub: { fontSize: 10, color: COLORS.textMuted },
  matchBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
  },
  matchBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.black },
  alertCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 16,
    marginTop: 8,
  },
  quoteBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 6,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quoteVal: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  alertSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  chipTextActive: { color: COLORS.black, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  toggleTextActive: { color: COLORS.black, fontWeight: '700' },
  input: {
    height: 44,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    fontWeight: '700',
    marginVertical: 10,
  },
  saveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.black },
  simBtn: {
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  alertPlan: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  alertCond: { fontSize: 12, color: COLORS.primary, marginTop: 2 },
  deleteText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
});
