import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';
import { useWallet } from '../services/walletStore';

export const NotificationsScreen: React.FC = () => {
  const { notifications, markNotificationsRead } = useWallet();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <TouchableOpacity onPress={markNotificationsRead} style={styles.markRead}>
        <Text style={styles.markReadText}>Mark all as read</Text>
      </TouchableOpacity>

      {notifications.map((n) => (
        <View key={n.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{n.title}</Text>
            <Text style={styles.time}>
              {n.timeAgo} {!n.read ? '· Unread' : ''}
            </Text>
          </View>
          <Text style={styles.msg}>{n.message}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  markRead: { alignSelf: 'flex-end', marginBottom: 12 },
  markReadText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  time: { fontSize: 11, color: COLORS.textSecondary },
  msg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
});
