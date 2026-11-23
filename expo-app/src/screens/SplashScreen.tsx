import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { BroPayLogo } from '../components/BroPayLogo';
import { COLORS } from '../constants/theme';
import type { RootStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 1500);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Animated.View entering={ZoomIn.duration(500)} style={styles.center}>
        <BroPayLogo size={72} showWordmark={false} />
        <Text style={styles.brand}>
          Bro<Text style={styles.accent}>Pay</Text>
        </Text>
        <Animated.Text entering={FadeIn.delay(250)} style={styles.tagline}>
          Smart Wallet · Curated Wealth
        </Animated.Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  brand: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 16,
  },
  accent: {
    color: COLORS.primary,
  },
  tagline: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
});
