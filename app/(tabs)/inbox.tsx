import { useRouter } from 'expo-router';
import { Bell, ChevronRight, MessageSquare, Package } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { Colors, Radius, Typography } from '../../constants/theme';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import { Image } from 'expo-image';

export default function InboxScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { conversations, fetchConversations } = useChatStore();

  const [offers, setOffers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'offers' | 'orders' | 'messages'>('messages');

  useEffect(() => {
    if (user) fetchInboxData();
  }, [user]);

  const fetchInboxData = async () => {
    setLoading(true);
    const { data: offersData } = await supabase
      .from('offers')
      .select('*, listings(*)')
      .or(`buyer_id.eq.${user?.id},seller_id.eq.${user?.id}`)
      .order('created_at', { ascending: false });

    const { data: ordersData } = await supabase
      .from('orders')
      .select('*, listings(*)')
      .or(`buyer_id.eq.${user?.id},seller_id.eq.${user?.id}`)
      .order('created_at', { ascending: false });

    await fetchConversations();

    setOffers(offersData || []);
    setOrders(ordersData || []);
    setLoading(false);
  };

  const displayOffers = offers;
  const displayOrders = orders;

  const renderOfferItem = ({ item }: { item: any }) => (
    // @ts-ignore
    <Pressable onPress={() => router.push(`/offer/${item.id}`)}>
      <GlassCard layer={3} borderRadius={Radius.list} style={styles.item}>
        <View style={styles.itemIcon}>
          <MessageSquare color={Colors.muted} size={20} />
        </View>
        <View style={styles.itemInfo}>
          <Text style={[styles.itemTitle, Typography.gridName]}>
            {item.listings?.card_name}
          </Text>
          <Text style={[styles.itemSubtitle, Typography.metadata]}>
            Offer: ${item.amount.toFixed(2)} • {item.status}
          </Text>
        </View>
        <ChevronRight color={Colors.muted} size={16} />
      </GlassCard>
    </Pressable>
  );

  const renderChatItem = ({ item }: { item: any }) => {
    const otherUser = user?.id === item.buyer_id ? item.seller : item.buyer;
    return (
      <Pressable onPress={() => router.push(`/chat/${item.id}`)}>
        <GlassCard layer={3} borderRadius={Radius.list} style={styles.item}>
          <Image 
            source={{ uri: item.listings?.images?.[0] }} 
            style={styles.itemThumb}
            contentFit="cover"
          />
          <View style={styles.itemInfo}>
            <Text style={[styles.itemTitle, Typography.gridName]}>
              {otherUser?.full_name || 'Collector'}
            </Text>
            <Text numberOfLines={1} style={[styles.itemSubtitle, Typography.metadata]}>
              Regarding: {item.listings?.card_name}
            </Text>
          </View>
          <Text style={styles.itemTime}>
            {item.updated_at ? new Date(item.updated_at).toLocaleDateString() : ''}
          </Text>
        </GlassCard>
      </Pressable>
    );
  };

  const renderOrderItem = ({ item }: { item: any }) => (
    // @ts-ignore
    <Pressable onPress={() => router.push(`/order/${item.id}`)}>
      <GlassCard layer={3} borderRadius={Radius.list} style={styles.item}>
        <View style={[styles.itemIcon, { backgroundColor: 'rgba(68,255,100,0.1)' }]}>
          <Package color="#44ff64" size={20} />
        </View>
        <View style={styles.itemInfo}>
          <Text style={[styles.itemTitle, Typography.gridName]}>
            {item.listings?.card_name}
          </Text>
          <Text style={[styles.itemSubtitle, Typography.metadata]}>
            Order Status: {item.status}
          </Text>
        </View>
        <ChevronRight color={Colors.muted} size={16} />
      </GlassCard>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, Typography.heroName]}>Inbox</Text>
        <Pressable style={styles.iconButton}>
          <Bell color={Colors.muted} size={20} />
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setTab('messages')}
          style={[styles.tab, tab === 'messages' && styles.activeTab]}
        >
          <Text style={[
            styles.tabText,
            Typography.filterChip,
            { color: tab === 'messages' ? Colors.active.text : Colors.secondaryText }
          ]}>
            Messages
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('offers')}
          style={[styles.tab, tab === 'offers' && styles.activeTab]}
        >
          <Text style={[
            styles.tabText,
            Typography.filterChip,
            { color: tab === 'offers' ? Colors.active.text : Colors.secondaryText }
          ]}>
            Offers
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('orders')}
          style={[styles.tab, tab === 'orders' && styles.activeTab]}
        >
          <Text style={[
            styles.tabText,
            Typography.filterChip,
            { color: tab === 'orders' ? Colors.active.text : Colors.secondaryText }
          ]}>
            Orders
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={tab === 'messages' ? conversations : (tab === 'offers' ? displayOffers : displayOrders)}
        renderItem={tab === 'messages' ? renderChatItem : (tab === 'offers' ? renderOfferItem : renderOrderItem)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, Typography.metadata]}>
              No {tab} found yet.
            </Text>
          </View>
        }
        onRefresh={fetchInboxData}
        refreshing={loading}
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    color: '#fff',
  },
  iconButton: {
    padding: 8,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 20,
  },
  tab: {
    paddingHorizontal: 16,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: '#fff',
  },
  tabText: {
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemTitle: {
    color: '#fff',
    marginBottom: 2,
  },
  itemSubtitle: {
    color: Colors.muted,
  },
  itemThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  itemTime: {
    color: Colors.muted,
    fontSize: 10,
  },
  empty: {
    marginTop: 100,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.muted,
  }
});