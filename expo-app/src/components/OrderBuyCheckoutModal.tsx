import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, RADIUS } from '../constants/theme';
import { EXPO_UPI_APPS, UpiSvgIcon, type ExpoUpiAppId } from './UpiSvgIcons';

export interface CaughtExpoOrder {
  id: string;
  code: string;
  orderType: 'INR' | 'USDT';
  planId: string;
  planName: string;
  side: 'BUY' | 'SELL' | 'SIP';
  amount: number;
  platformFeeInr: number;
  totalPayableInr: number;
  usdtQty?: number;
  handle: string;
}

const POOL_VPAS = [
  'saini777777@fam',
  'sainiking107@oksbi',
  'rajubhai380@naviaxis',
  'aaryanjangir@fam',
  'ajay0@fam',
  '0910mahipal@fam',
  'rajeshdhaka7600@okicici',
];

const QR_MATRIX_BITS = [
  1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,
  1,0,0,0,0,0,1,0,0,1,1,0,0,0,0,0,1,
  1,0,1,1,1,0,1,0,1,0,1,0,1,1,1,0,1,
  1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1,
  1,0,1,1,1,0,1,0,0,1,1,0,1,1,1,0,1,
  1,0,0,0,0,0,1,0,1,0,1,0,0,0,0,0,1,
  1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,
  0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,
  1,0,1,1,0,1,1,1,0,1,1,0,1,0,1,1,0,
  0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,0,1,
  1,1,1,1,1,1,1,0,1,1,0,1,1,0,1,1,0,
  1,0,0,0,0,0,1,0,0,1,1,0,0,1,0,0,1,
  1,0,1,1,1,0,1,0,1,0,1,1,1,0,1,1,1,
  1,0,1,1,1,0,1,0,1,1,0,1,0,1,1,0,0,
  1,0,1,1,1,0,1,0,0,1,1,0,1,1,0,1,1,
  1,0,0,0,0,0,1,0,1,0,1,1,0,0,1,0,1,
  1,1,1,1,1,1,1,0,1,1,0,1,1,1,0,1,1,
];

interface Props {
  order: CaughtExpoOrder | null;
  onClose: () => void;
  onComplete: (payload: {
    upiAppName: string;
    poolUpiVpa: string;
    utr: string;
    receiptName: string;
  }) => void;
}

export const OrderBuyCheckoutModal: React.FC<Props> = ({ order, onClose, onComplete }) => {
  const [step, setStep] = useState<'select-upi' | 'details' | 'preparing' | 'qr-pay'>(
    'select-upi'
  );
  const [selectedId, setSelectedId] = useState<ExpoUpiAppId>('phonepe');
  const [utr, setUtr] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (order) {
      setStep('select-upi');
      setSelectedId('phonepe');
      setUtr('');
      setReceiptName('');
      setErrorMsg('');
    }
  }, [order]);

  useEffect(() => {
    if (step !== 'preparing') return;
    const t = setTimeout(() => setStep('qr-pay'), 2000);
    return () => clearTimeout(t);
  }, [step]);

  if (!order) return null;

  const selectedApp = EXPO_UPI_APPS.find((a) => a.id === selectedId) ?? EXPO_UPI_APPS[0];
  const poolIndex =
    Math.abs(Number.parseInt(order.code.replace(/\D/g, '') || '1', 10)) % POOL_VPAS.length;
  const poolUpiVpa = POOL_VPAS[poolIndex];

  const handleSubmit = () => {
    const cleanUtr = utr.trim();
    if (!/^\d{12}$/.test(cleanUtr)) {
      setErrorMsg('Enter an exact 12-digit numeric UTR number.');
      return;
    }
    if (!receiptName.trim()) {
      setErrorMsg('Attach your UPI payment receipt before verifying.');
      return;
    }
    setErrorMsg('');
    onComplete({
      upiAppName: selectedApp.name,
      poolUpiVpa,
      utr: cleanUtr,
      receiptName: receiptName.trim(),
    });
  };

  return (
    <Modal visible={Boolean(order)} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>
                {order.code} · ₹{order.totalPayableInr.toFixed(2)}
              </Text>
              <Text style={styles.title} numberOfLines={1}>
                {order.planName}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {step === 'select-upi' && (
              <View style={{ gap: 10 }}>
                <Text style={styles.sub}>Select UPI App to Buy Now:</Text>
                <View style={styles.grid}>
                  {EXPO_UPI_APPS.map((app) => {
                    const active = app.id === selectedId;
                    return (
                      <TouchableOpacity
                        key={app.id}
                        onPress={() => setSelectedId(app.id)}
                        style={[styles.upiTile, active && styles.upiTileActive]}
                      >
                        <UpiSvgIcon id={app.id} size={30} />
                        <Text style={styles.upiName} numberOfLines={1}>
                          {app.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TouchableOpacity onPress={() => setStep('details')} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Continue with {selectedApp.name}</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 'details' && (
              <View style={{ gap: 10 }}>
                <Text style={styles.sub}>Instrument &amp; Settlement Specifications</Text>
                <View style={styles.box}>
                  <Text style={styles.spec}>
                    Instrument: {order.orderType === 'USDT' ? 'USDT-INR-P2P' : order.planId.toUpperCase()}
                  </Text>
                  <Text style={styles.spec}>Clearing Rail: NPCI UPI 2.0 Escrow Pool</Text>
                  <Text style={styles.spec}>Desk: {order.handle} · MCC 6211</Text>
                  <Text style={styles.spec}>Base Amount: ₹{order.amount.toFixed(2)}</Text>
                  <Text style={styles.spec}>Platform Fee (3.7%): ₹{order.platformFeeInr.toFixed(2)}</Text>
                  <Text style={[styles.spec, { color: COLORS.primary, fontWeight: '800' }]}>
                    Exact Payable: ₹{order.totalPayableInr.toFixed(2)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setStep('preparing')} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>
                    Pay ₹{order.totalPayableInr.toFixed(2)} via {selectedApp.name}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 'preparing' && (
              <View style={styles.prepWrap}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.prepTitle}>Preparing order for you...</Text>
                <Text style={styles.prepSub}>Generating QR code · Picking UPI from pool</Text>
              </View>
            )}

            {step === 'qr-pay' && (
              <View style={{ gap: 10 }}>
                <View style={styles.qrCard}>
                  <View style={styles.qrWhiteBox}>
                    <Svg width={136} height={136} viewBox="0 0 17 17">
                      {QR_MATRIX_BITS.map((bit, idx) =>
                        bit ? (
                          <Rect
                            key={idx}
                            x={idx % 17}
                            y={Math.floor(idx / 17)}
                            width={1}
                            height={1}
                            fill="#0A0A0A"
                          />
                        ) : null
                      )}
                    </Svg>
                  </View>
                  <Text style={styles.spec}>Amount to Pay</Text>
                  <Text style={styles.amtBig}>₹{order.totalPayableInr.toFixed(2)}</Text>
                  <Text style={styles.spec}>Scan via {selectedApp.name} · BroPay Encrypted Escrow Pool</Text>
                </View>

                <Text style={styles.sub}>12-Digit UTR Number</Text>
                <TextInput
                  keyboardType="numeric"
                  maxLength={12}
                  value={utr}
                  onChangeText={setUtr}
                  placeholder="Enter exact 12-digit UTR"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={() => setReceiptName(`UPI_Receipt_${order.code}.png`)}
                  style={styles.receiptBtn}
                >
                  <Text style={styles.receiptBtnText}>
                    {receiptName ? `Attached: ${receiptName}` : 'Attach Transaction Receipt'}
                  </Text>
                </TouchableOpacity>

                {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

                <TouchableOpacity onPress={handleSubmit} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Verify 12-Digit UTR &amp; Complete</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 16,
    maxHeight: '88%',
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  eyebrow: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  closeText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  sub: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  upiTile: {
    width: '31%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    alignItems: 'center',
    gap: 6,
  },
  upiTileActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(255,214,0,0.08)' },
  upiName: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  box: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 6,
  },
  spec: { fontSize: 12, color: COLORS.textSecondary },
  prepWrap: { alignItems: 'center', paddingVertical: 36, gap: 10 },
  prepTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  prepSub: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  qrCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  qrWhiteBox: { backgroundColor: '#FFFFFF', padding: 10, borderRadius: 10 },
  amtBig: { fontSize: 22, fontWeight: '800', color: COLORS.primary, marginTop: 4 },
  input: {
    height: 46,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    fontWeight: '700',
  },
  receiptBtn: {
    minHeight: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderYellow,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  receiptBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  errorText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
  primaryBtn: {
    minHeight: 46,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.black },
});
