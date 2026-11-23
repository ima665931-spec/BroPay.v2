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
import { ArrowLeftRight, Pause, Play } from 'lucide-react-native';
import { PlanCard } from '../components/PlanCard';
import { ReturnsCalculator } from '../components/ReturnsCalculator';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

type OrderSide = 'BUY' | 'SELL' | 'SIP';

interface LiveOrderItem {
  id: string;
  code: string;
  planId: string;
  planName: string;
  side: OrderSide;
  amount: number;
  roiPct: number;
  handle: string;
  ageSeconds: number;
}

const WINDOW_SIZE = 10;
const HANDLES = ['@arjun.upi', '@priya.pay', '@rohan.k', '@neha.in', '@kabir.v', '@ananya.m', '@vikram.d'];
const AMOUNTS = [650, 1250, 2800, 4500, 7400, 12900, 18500, 27400, 42000, 68500, 94200];

function buildOrder(
  seq: number,
  plans: { id: string; name: string; roiPct: number }[]
): LiveOrderItem {
  const plan = plans[seq % Math.max(1, plans.length)] ?? {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    roiPct: 11.4,
  };
  const roll = (seq * 7) % 10;
  const side: OrderSide = roll < 5 ? 'BUY' : roll < 8 ? 'SELL' : 'SIP';
  const baseAmt = AMOUNTS[(seq * 3 + Math.floor(Math.random() * 5)) % AMOUNTS.length];
  const jitter = Math.round((Math.random() * 750) / 50) * 50;
  const codeNum = 1000 + ((seq * 137 + Math.floor(Math.random() * 900)) % 9000);

  return {
    id: `rn-ord-${seq}-${codeNum}`,
    code: `ORD-${codeNum}`,
    planId: plan.id,
    planName: plan.name,
    side,
    amount: baseAmt + jitter,
    roiPct: plan.roiPct,
    handle: HANDLES[(seq + Math.floor(Math.random() * 4)) % HANDLES.length],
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

  return (
    <Animated.View
      style={[
        styles.orderRow,
        { opacity, transform: [{ translateX: slideX }] },
      ]}
    >
      <View style={styles.orderLeft}>
        <View style={styles.orderIconBox}>
          <ArrowLeftRight color={COLORS.primary} size={16} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.orderMeta}>
            <Text style={{ color: sideColor, fontWeight: '800' }}>{item.side}</Text>
            {' · '}
            {item.code}
            {' · '}
            {item.handle}
          </Text>
          <Text style={styles.orderPlan} numberOfLines={1}>
            {item.planName}
          </Text>
          <Text style={styles.orderAge}>
            {item.roiPct.toFixed(1)}% ROI · {item.ageSeconds === 0 ? 'Just now' : `${item.ageSeconds}s ago`}
          </Text>
        </View>
      </View>

      <View style={styles.orderRight}>
        <Text style={styles.orderAmount}>₹{item.amount.toLocaleString('en-IN')}</Text>
        <TouchableOpacity onPress={onPress} style={styles.matchBtn}>
          <Text style={styles.matchBtnText}>Match</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

export const OrderScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const {
    plans,
    priceAlerts,
    createPriceAlert,
    deletePriceAlert,
    simulateMarketTick,
  } = useWallet();

  const [tab, setTab] = useState<'live' | 'plans'>('live');
  const [streaming, setStreaming] = useState(true);
  const [filterSide, setFilterSide] = useState<'ALL' | OrderSide>('ALL');
  const seqRef = useRef(WINDOW_SIZE + 1);
  const [orders, setOrders] = useState<LiveOrderItem[]>(() =>
    Array.from({ length: WINDOW_SIZE }, (_, idx) => buildOrder(idx + 1, plans))
  );
  const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());

  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);
  const [metric, setMetric] = useState<'roi' | 'price'>('roi');
  const [direction, setDirection] = useState<'above' | 'below'>('above');
  const [thresholdStr, setThresholdStr] = useState('12.0');

  useEffect(() => {
    if (!streaming) return;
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
  }, [streaming, plans]);

  const visibleOrders = useMemo(() => {
    if (filterSide === 'ALL') return orders;
    return orders.filter((o) => o.side === filterSide);
  }, [orders, filterSide]);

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
            <Text style={styles.subtitle}>Live 1s sliding order feed · {orders.length} active</Text>
          </View>

          <TouchableOpacity
            onPress={() => setStreaming((s) => !s)}
            style={styles.streamBtn}
          >
            {streaming ? (
              <Pause color={COLORS.primary} size={15} />
            ) : (
              <Play color={COLORS.primary} size={15} />
            )}
            <Text style={styles.streamBtnText}>{streaming ? 'Pause' : 'Live'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => setTab('live')}
            style={[styles.toggleBtn, tab === 'live' && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, tab === 'live' && styles.toggleTextActive]}>
              Live Order Feed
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

        {tab === 'live' ? (
          <View style={{ marginTop: 14 }}>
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
              {visibleOrders.map((item) => {
                const plan = plans.find((p) => p.id === item.planId) ?? plans[0];
                return (
                  <AnimatedOrderRow
                    key={item.id}
                    item={item}
                    isExiting={exitingIds.has(item.id)}
                    onPress={() => navigation.navigate('PlanDetail', { plan })}
                  />
                );
              })}
            </View>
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
  streamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
  },
  streamBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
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
  orderRight: { alignItems: 'flex-end', gap: 6 },
  orderAmount: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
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
