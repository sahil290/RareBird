import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Bell, Tag, Package, AlertCircle, MessageSquare, Check } from 'lucide-react-native';
import { Colors, Typography, Radius } from '../constants/theme';
import { GlassCard } from '../components/GlassCard';
import { useNotificationStore } from '../store/useNotificationStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { notifications, loading, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();

  const displayList = notifications;

  useEffect(() => {
    fetchNotifications();
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'offer_new': return <Tag color="#44ff44" size={20} />;
      case 'offer_accepted': return <Check color="#44ff44" size={20} />;
      case 'order_shipped': return <Package color="#4488ff" size={20} />;
      case 'order_delivered': return <Check color="#44ff44" size={20} />;
      case 'dispute_opened': return <AlertCircle color="#ff4444" size={20} />;
      case 'message_new': return <MessageSquare color="#fff" size={20} />;
      default: return <Bell color={Colors.muted} size={20} />;
    }
  };

  const handleNotificationPress = (notification: any) => {
    markAsRead(notification.id);
    if (notification.target_id) {
      if (notification.type.startsWith('order_')) {
        router.push(`/order/${notification.target_id}`);
      } else if (notification.type.startsWith('offer_')) {
        // router.push(`/offers/${notification.target_id}`);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Notifications</Text>
        <Pressable onPress={markAllAsRead} style={styles.markAll}>
          <Text style={styles.markAllText}>Mark all read</Text>
        </Pressable>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchNotifications} tintColor="#fff" />
        }
      >
        {displayList.map((n) => (
          <Pressable key={n.id} onPress={() => handleNotificationPress(n)}>
            <GlassCard 
              layer={n.is_read ? 1 : 2} 
              borderRadius={Radius.grid} 
              style={[styles.notificationCard, !n.is_read && styles.unreadCard]}
            >
              <View style={styles.iconContainer}>
                {getIcon(n.type)}
              </View>
              <View style={styles.content}>
                <Text style={[styles.notifTitle, !n.is_read && { fontWeight: '700' }]}>{n.title}</Text>
                <Text style={styles.notifMessage}>{n.message}</Text>
                <Text style={styles.notifTime}>
                  {new Date(n.created_at).toLocaleDateString()}
                </Text>
              </View>
              {!n.is_read && <View style={styles.unreadDot} />}
            </GlassCard>
          </Pressable>
        ))}

        {displayList.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Bell color="rgba(255,255,255,0.1)" size={64} />
            <Text style={styles.emptyText}>No notifications yet.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    color: '#fff',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  markAll: {
    padding: 8,
  },
  markAllText: {
    color: Colors.muted,
    fontSize: 12,
  },
  scrollContent: {
    padding: 20,
  },
  notificationCard: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  unreadCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  notifTitle: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 4,
  },
  notifMessage: {
    color: Colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  notifTime: {
    color: Colors.muted,
    fontSize: 10,
    marginTop: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4488ff',
    marginLeft: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyText: {
    color: Colors.muted,
    marginTop: 16,
  },
});
