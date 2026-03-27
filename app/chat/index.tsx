import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, MessageCircle } from 'lucide-react-native';
import { Colors, Typography, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

export default function ChatListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { conversations, loading, fetchConversations } = useChatStore();

  useEffect(() => {
    fetchConversations();
  }, []);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Messages</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchConversations} tintColor="#fff" />
        }
      >
        {conversations.map((conv) => {
          const otherUser = user?.id === conv.buyer_id ? conv.seller : conv.buyer;
          return (
            <Pressable key={conv.id} onPress={() => {
              // @ts-ignore
              router.push(`/chat/${conv.id}`);
            }}>
              <GlassCard layer={2} borderRadius={Radius.grid} style={styles.chatCard}>
                <Image 
                  source={{ uri: conv.listings?.images?.[0] }} 
                  style={styles.listingThumb}
                  contentFit="cover"
                />
                <View style={styles.chatInfo}>
                  <Text style={styles.otherUserName}>{otherUser?.full_name}</Text>
                  <Text style={styles.listingName} numberOfLines={1}>{conv.listings?.card_name}</Text>
                </View>
                <View style={styles.meta}>
                  <Text style={styles.time}>{new Date(conv.updated_at).toLocaleDateString()}</Text>
                </View>
              </GlassCard>
            </Pressable>
          );
        })}

        {conversations.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <MessageCircle color="rgba(255,255,255,0.1)" size={64} />
            <Text style={styles.emptyText}>No messages yet.</Text>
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
  scrollContent: {
    padding: 20,
  },
  chatCard: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  listingThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  chatInfo: {
    flex: 1,
    marginLeft: 12,
  },
  otherUserName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  listingName: {
    color: Colors.secondaryText,
    fontSize: 12,
  },
  meta: {
    alignItems: 'flex-end',
  },
  time: {
    color: Colors.muted,
    fontSize: 10,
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
