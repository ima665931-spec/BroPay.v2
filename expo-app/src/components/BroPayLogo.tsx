import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { COLORS } from '../constants/theme';

interface BroPayLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export const BroPayLogo: React.FC<BroPayLogoProps> = ({
  size = 42,
  showWordmark = true,
}) => {
  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Rect width={64} height={64} rx={16} fill={COLORS.primary} />
        <Path
          d="M19 16H35.5C41.8513 16 46 19.866 46 25.2C46 28.45 44.15 31.1 41.2 32.35C44.9 33.65 47 36.8 47 40.7C47 46.5 42.3 50 35.4 50H19V16Z"
          fill={COLORS.black}
        />
        <Path
          d="M26.5 22.5V29.5H34.2C36.8 29.5 38.4 28.15 38.4 26C38.4 23.85 36.8 22.5 34.2 22.5H26.5Z"
          fill={COLORS.primary}
        />
        <Path
          d="M26.5 35.5V43.5H34.8C37.75 43.5 39.4 41.95 39.4 39.5C39.4 37.05 37.75 35.5 34.8 35.5H26.5Z"
          fill={COLORS.primary}
        />
        <Path d="M47 16L52 16L47 21V16Z" fill={COLORS.black} />
      </Svg>
      {showWordmark && (
        <Text style={styles.wordmark}>
          Bro<Text style={styles.wordmarkAccent}>Pay</Text>
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  wordmarkAccent: {
    color: COLORS.primary,
  },
});
