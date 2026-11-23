import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { YellowButton } from '../components/YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'StatusResult'>;

export const StatusResultScreen: React.FC<Props> = ({ route, navigation }) => {
  const { success, title, subtitle, amount, referenceId, paymentMethod, errorReason } =
    route.params;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.center}>
        <View style={[styles.iconWrap, success ? styles.iconSuccess : styles.iconFail]}>
          {success ? (
            <CheckCircle2 color={COLORS.black} size={36} />
          ) : (
            <AlertCircle color={COLORS.danger} size={36} />
          )}
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Text style={[styles.amount, !success && { color: COLORS.danger }]}>
          ₹{amount.toLocaleString('en-IN')}
        </Text>

        {!success && errorReason ? (
          <Text style={styles.errorBox}>{errorReason}</Text>
        ) : null}

        <View style={styles.metaCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Reference ID</Text>
            <Text style={styles.val}>{referenceId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Payment Method</Text>
            <Text style={styles.val}>{paymentMethod}</Text>
          </View>
        </View>
      </View>

      <YellowButton title="Back to BroPay" onPress={() => navigation.goBack()} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
    justifyContent: 'space-between',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconSuccess: { backgroundColor: COLORS.primary },
  iconFail: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  amount: { fontSize: 32, fontWeight: '800', color: COLORS.primary, marginTop: 14 },
  errorBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
    color: COLORS.danger,
    fontSize: 12,
    textAlign: 'center',
  },
  metaCard: {
    width: '100%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 24,
    gap: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 12, color: COLORS.textSecondary },
  val: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
});
