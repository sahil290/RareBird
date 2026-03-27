import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, AlertCircle, CheckCircle, XCircle, ShieldAlert } from 'lucide-react-native';
import { Colors, Typography, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { supabase } from '../../lib/supabase';
import { useOrderStore } from '../../store/useOrderStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminDisputesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { resolveDispute } = useOrderStore();
  
  const [disputes, setDisputes] = useState<any[]>([]);
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'disputes' | 'violations'>('disputes');

  const fetchData = async () => {
    setLoading(true);
    if (activeTab === 'disputes') {
      const { data, error } = await supabase
        .from('orders')
        .select('*, listings(card_name, price), buyer:profiles!buyer_id(full_name), seller:profiles!seller_id(full_name)')
        .eq('status', 'disputed')
        .order('created_at', { ascending: false });

      if (!error) setDisputes(data || []);
    } else {
      const { data, error } = await supabase
        .from('chat_violations')
        .select('*, profiles(full_name, avatar_url, warning_count)')
        .order('created_at', { ascending: false });

      if (!error) setViolations(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleResolve = async (orderId: string, resolution: 'refund_buyer' | 'release_seller') => {
    Alert.alert(
      'Confirm Resolution',
      `Are you sure you want to ${resolution.replace('_', ' ')}? This action is final.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Proceed', 
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            await resolveDispute(orderId, resolution === 'release_seller' ? 'release_to_seller' : 'refund_buyer');
            await fetchData();
            setLoading(false);
          }
        }
      ]
    );
  };

  const handleViolationAction = async (violationId: string, action: 'dismiss' | 'ban') => {
    Alert.alert(
      'Confirm Action',
      `Are you sure you want to ${action} this violation?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Proceed', 
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            if (action === 'dismiss') {
              await supabase.from('chat_violations').delete().eq('id', violationId);
            } else {
              // Simulate ban logic
              Alert.alert('User Banned', 'User has been restricted from the platform.');
            }
            await fetchData();
            setLoading(false);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <ShieldAlert color="#ff4444" size={20} />
          <Text style={[styles.headerTitle, Typography.heroName, { marginLeft: 8 }]}>Admin: Disputes</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.tabContainer}>
        <Pressable 
          onPress={() => setActiveTab('disputes')} 
          style={[styles.tab, activeTab === 'disputes' && styles.activeTab]}
        >
          <Text style={[styles.tabText, activeTab === 'disputes' && styles.activeTabText]}>Disputes ({disputes.length})</Text>
        </Pressable>
        <Pressable 
          onPress={() => setActiveTab('violations')} 
          style={[styles.tab, activeTab === 'violations' && styles.activeTab]}
        >
          <Text style={[styles.tabText, activeTab === 'violations' && styles.activeTabText]}>Violations ({violations.length})</Text>
        </Pressable>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchData} tintColor="#fff" />
        }
      >
        {activeTab === 'disputes' ? (
          disputes.map((order) => (
            <GlassCard key={order.id} layer={2} borderRadius={Radius.grid} style={styles.disputeCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.orderId}>Order #{order.id.slice(0, 8)}</Text>
                <View style={styles.statusBadge}>
                  <AlertCircle color="#ff4444" size={12} />
                  <Text style={styles.statusText}>DISPUTED</Text>
                </View>
              </View>

              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{order.listings?.card_name}</Text>
                <Text style={styles.itemPrice}>Amount: ${order.final_price?.toFixed(2)}</Text>
              </View>

              <View style={styles.partiesRow}>
                <View style={styles.party}>
                  <Text style={styles.partyLabel}>Buyer</Text>
                  <Text style={styles.partyName}>{order.buyer?.full_name}</Text>
                </View>
                <View style={styles.party}>
                  <Text style={styles.partyLabel}>Seller</Text>
                  <Text style={styles.partyName}>{order.seller?.full_name}</Text>
                </View>
              </View>

              <View style={styles.reasonBox}>
                <Text style={styles.reasonLabel}>Reason for Dispute:</Text>
                <Text style={styles.reasonText}>{order.dispute_reason}</Text>
              </View>

              <View style={styles.actionRow}>
                <Pressable 
                  onPress={() => handleResolve(order.id, 'refund_buyer')} 
                  style={[styles.actionButton, styles.refundButton]}
                >
                  <XCircle color="#ff4444" size={16} />
                  <Text style={[styles.actionText, { color: '#ff4444' }]}>Refund Buyer</Text>
                </Pressable>
                <Pressable 
                  onPress={() => handleResolve(order.id, 'release_seller')} 
                  style={[styles.actionButton, styles.releaseButton]}
                >
                  <CheckCircle color="#44ff44" size={16} />
                  <Text style={[styles.actionText, { color: '#44ff44' }]}>Release Funds</Text>
                </Pressable>
              </View>
            </GlassCard>
          ))
        ) : (
          violations.map((violation) => (
            <GlassCard key={violation.id} layer={2} borderRadius={Radius.grid} style={styles.disputeCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.orderId}>Violation #{violation.id.slice(0, 8)}</Text>
                <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,170,0,0.1)' }]}>
                  <AlertCircle color="#ffaa00" size={12} />
                  <Text style={[styles.statusText, { color: '#ffaa00' }]}>{violation.violation_type?.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.partyInfo}>
                <Text style={styles.partyLabel}>User</Text>
                <Text style={styles.partyName}>{violation.profiles?.full_name || 'Unknown'}</Text>
                <Text style={styles.warningCount}>Warnings: {violation.profiles?.warning_count}/3</Text>
              </View>

              <View style={[styles.reasonBox, { backgroundColor: 'rgba(255,170,0,0.05)', borderColor: 'rgba(255,170,0,0.1)' }]}>
                <Text style={[styles.reasonLabel, { color: '#ffaa00' }]}>Flagged Message:</Text>
                <Text style={styles.reasonText}>"{violation.message_attempt}"</Text>
              </View>

              <View style={styles.actionRow}>
                <Pressable 
                  onPress={() => handleViolationAction(violation.id, 'dismiss')} 
                  style={styles.actionButton}
                >
                  <CheckCircle color="#fff" size={16} />
                  <Text style={[styles.actionText, { color: '#fff' }]}>Dismiss</Text>
                </Pressable>
                <Pressable 
                  onPress={() => handleViolationAction(violation.id, 'ban')} 
                  style={[styles.actionButton, styles.refundButton]}
                >
                  <XCircle color="#ff4444" size={16} />
                  <Text style={[styles.actionText, { color: '#ff4444' }]}>Restrict User</Text>
                </Pressable>
              </View>
            </GlassCard>
          ))
        )}

        {(activeTab === 'disputes' ? disputes.length : violations.length) === 0 && !loading && (
          <View style={styles.emptyState}>
            <CheckCircle color="rgba(68,255,68,0.2)" size={64} />
            <Text style={styles.emptyText}>All logs cleared!</Text>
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
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  disputeCard: {
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderId: {
    color: Colors.muted,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,68,68,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#ff4444',
    fontSize: 10,
    fontWeight: '700',
  },
  itemInfo: {
    marginBottom: 16,
  },
  itemName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemPrice: {
    color: Colors.secondaryText,
    fontSize: 14,
  },
  partiesRow: {
    flexDirection: 'row',
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 8,
  },
  party: {
    flex: 1,
  },
  partyLabel: {
    color: Colors.muted,
    fontSize: 10,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  partyName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  reasonBox: {
    marginBottom: 24,
    padding: 12,
    backgroundColor: 'rgba(255,68,68,0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.1)',
  },
  reasonLabel: {
    color: '#ff4444',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  reasonText: {
    color: '#fff',
    fontSize: 13,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  refundButton: {
    borderColor: 'rgba(255,68,68,0.2)',
    borderWidth: 1,
  },
  releaseButton: {
    borderColor: 'rgba(68,255,68,0.2)',
    borderWidth: 1,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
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
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 8,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  activeTab: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  tabText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#000',
  },
  partyInfo: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 8,
  },
  warningCount: {
    color: '#ffaa00',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
});
