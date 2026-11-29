import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight, Gift, ShieldCheck, TrendingUp, Zap } from 'lucide-react-native';
import { COLORS, RADIUS } from '../constants/theme';

interface ScreenBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  onPress: () => void;
  variant?: 'dark' | 'yellow';
  icon?: 'gift' | 'zap' | 'trend' | 'shield';
}

export const ScreenBanner: React.FC<ScreenBannerProps> = ({
  eyebrow,
  title,
  subtitle,
  ctaLabel,
  onPress,
  variant = 'dark',
  icon = 'gift',
}) => {
  const isYellow = variant === 'yellow';
  const iconColor = isYellow ? COLORS.black : COLORS.primary;

  const renderIcon = () => {
    if (icon === 'zap') return <Zap color={iconColor} size={18} />;
    if (icon === 'trend') return <TrendingUp color={iconColor} size={18} />;
    if (icon === 'shield') return <ShieldCheck color={iconColor} size={18} />;
    return <Gift color={iconColor} size={18} />;
  };

  return (
    <View
      style={[
        styles.banner,
        isYellow ? styles.bannerYellow : styles.bannerDark,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconBox, isYellow && styles.iconBoxYellow]}>
          {renderIcon()}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, isYellow && { color: COLORS.black }]}>
            {eyebrow}
          </Text>
          <Text style={[styles.title, isYellow && { color: COLORS.black }]}>
            {title}
          </Text>
        </View>
      </View>

      <Text style={[styles.subtitle, isYellow && { color: '#1F1F1F' }]}>
        {subtitle}
      </Text>

      <TouchableOpacity
        onPress={onPress}
        style={[styles.cta, isYellow ? styles.ctaDark : styles.ctaYellow]}
      >
        <Text style={[styles.ctaText, isYellow && { color: COLORS.primary }]}>
          {ctaLabel}
        </Text>
        <ArrowRight
          color={isYellow ? COLORS.primary : COLORS.black}
          size={14}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  bannerDark: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.borderYellow,
  },
  bannerYellow: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 214, 0, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxYellow: {
    backgroundColor: 'rgba(10, 10, 10, 0.12)',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 8,
  },
  cta: {
    marginTop: 12,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ctaYellow: {
    backgroundColor: COLORS.primary,
  },
  ctaDark: {
    backgroundColor: COLORS.black,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.black,
  },
});
