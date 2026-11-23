import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BroPayLogo } from '../components/BroPayLogo';
import { YellowButton } from '../components/YellowButton';
import { COLORS, RADIUS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useBroPayGoogleAuth } from '../services/firebaseAuth';
import { useWallet } from '../services/walletStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen: React.FC<Props> = ({ navigation }) => {
  const { loginWithGoogleMock } = useWallet();
  const { request, response, promptAsync, signInWithGoogleToken } = useBroPayGoogleAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    if (response?.type === 'success') {
      const { id_token } = response.params;
      if (id_token) {
        signInWithGoogleToken(id_token)
          .then((cred) => {
            loginWithGoogleMock(
              cred.user.displayName ?? 'BroPay Investor',
              cred.user.email ?? 'user@gmail.com'
            );
            navigation.replace('MainTabs');
          })
          .catch(() => {
            loginWithGoogleMock();
            navigation.replace('MainTabs');
          });
      }
    }
  }, [response, signInWithGoogleToken, loginWithGoogleMock, navigation]);

  const handleGooglePress = async () => {
    if (request) {
      await promptAsync();
    } else {
      loginWithGoogleMock();
      navigation.replace('MainTabs');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <BroPayLogo size={38} />

      <View style={styles.content}>
        <View style={styles.segment}>
          <TouchableOpacity
            onPress={() => setMode('login')}
            style={[styles.segBtn, mode === 'login' && styles.segActive]}
          >
            <Text style={[styles.segText, mode === 'login' && styles.segTextActive]}>
              Sign In
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('register')}
            style={[styles.segBtn, mode === 'register' && styles.segActive]}
          >
            <Text style={[styles.segText, mode === 'register' && styles.segTextActive]}>
              Register
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>
          {mode === 'login' ? 'Welcome back to BroPay.' : 'Open your BroPay vault.'}
        </Text>
        <Text style={styles.subtitle}>
          Authenticate with Google to access your instant UPI wallet and live investment
          portfolio.
        </Text>

        <View style={styles.card}>
          <YellowButton
            title={mode === 'login' ? 'Continue with Google' : 'Register with Google'}
            onPress={handleGooglePress}
          />
          <YellowButton
            title="Quick Preview Sign-In"
            variant="secondary"
            onPress={() => {
              loginWithGoogleMock();
              navigation.replace('MainTabs');
            }}
            style={{ marginTop: 12 }}
          />
        </View>
      </View>

      <Text style={styles.footer}>
        Firebase Auth + Expo AuthSession · 256-Bit Encrypted Vault
      </Text>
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
  content: {
    gap: 14,
  },
  segment: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: 8,
  },
  segBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  segActive: {
    backgroundColor: COLORS.primary,
  },
  segText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.black,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
  card: {
    marginTop: 12,
    padding: 18,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderYellow,
  },
  footer: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
