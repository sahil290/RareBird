import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Package, Truck, CheckCircle, ShieldCheck } from 'lucide-react-native';
import { Image } from 'expo-image';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { supabase } from '../../lib/supabase';
import { useOrderStore } from '../../store/useOrderStore';
import { useAuthStore } from '../../store/useAuthStore';

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { markOrderShipped, markOrderDelivered, openDispute } = useOrderStore();
  
  const [order, setOrder] = useState<any>(null);
  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [trackingNo, setTrackingNo] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeInput, setShowDisputeInput] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    fetchOrder();
  }, [id]);

  useEffect(() => {
    if (order?.status === 'delivered' && order?.escrow_release_at) {
      const timer = setInterval(() => {
        const now = new Date().getTime();
        const releaseAt = new Date(order.escrow_release_at).getTime();
        const diff = releaseAt - now;

        if (diff <= 0) {
          setTimeLeft('Expired');
          clearInterval(timer);
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          setTimeLeft(`${hours}h ${minutes}m`);
        }
      }, 1000 * 60);
      return () => clearInterval(timer);
    }
  }, [order]);

  const fetchOrder = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('*, listings(*)')
      .eq('id', id)
      .single();

    if (!error && data) {
      setOrder(data);
      setListing(data.listings);
      setTrackingNo(data.tracking_number || '');
    }
    setLoading(false);
  };

  const handleShip = async () => {
    if (!trackingNo) return Alert.alert('Error', 'Please enter tracking number');
    setLoading(true);
    await markOrderShipped(order.id, trackingNo);
    await fetchOrder();
    setLoading(false);
  };

  const handleDeliver = async () => {
    setLoading(true);
    await markOrderDelivered(order.id);
    await fetchOrder();
    setLoading(false);
  };

  const handleOpenDispute = async () => {
    if (!disputeReason) return Alert.alert('Error', 'Please provide a reason');
    setLoading(true);
    await openDispute(order.id, disputeReason);
    await fetchOrder();
    setLoading(false);
    setShowDisputeInput(false);
  };

  if (loading || !order) return <View style={styles.container} />;

  const isSeller = user?.id === order.seller_id;
  const statusSteps = ['paid', 'shipped', 'delivered', 'completed'];
  const currentStepIndex = statusSteps.indexOf(order.status);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Order Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Progress Tracker */}
        <View style={styles.tracker}>
          {statusSteps.map((step, idx) => (
            <React.Fragment key={step}>
              <View style={styles.trackerStep}>
                <View style={[
                  styles.dot, 
                  idx <= currentStepIndex && styles.activeDot,
                  order.status === 'disputed' && idx === 2 && { backgroundColor: '#ff4444' }
                ]}>
                  {idx < currentStepIndex && <CheckCircle color="#0c0c0c" size={14} />}
                </View>
                <Text style={[
                  styles.stepLabel, 
                  Typography.tabLabel,
                  { opacity: idx <= currentStepIndex ? 1 : 0.3 }
                ]}>
                  {step}
                </Text>
              </View>
              {idx < statusSteps.length - 1 && (
                <View style={[
                  styles.line,
                  idx < currentStepIndex && styles.activeLine
                ]} />
              )}
            </React.Fragment>
          ))}
        </View>

        <GlassCard layer={2} borderRadius={Radius.grid} style={styles.card}>
          <Text style={[styles.sectionTitle, Typography.sectionLabel]}>Item</Text>
          <View style={styles.itemRow}>
            {listing?.images?.[0] && (
              <Image source={{ uri: listing.images[0] }} style={styles.itemThumb} contentFit="contain" />
            )}
            {!listing?.images?.[0] && <View style={styles.itemThumb} />}
            <View style={styles.itemInfo}>
              <Text style={[styles.itemName, Typography.gridName]}>{listing?.card_name}</Text>
              <Text style={[styles.itemPrice, Typography.metadata]}>Total Paid: ${order.final_price.toFixed(2)}</Text>
            </View>
          </View>
        </GlassCard>

        {isSeller && order.status === 'paid' && (
          <GlassCard layer={1} borderRadius={Radius.grid} style={styles.actionCard}>
            <Text style={[styles.actionTitle, Typography.heroName]}>Ship the Card</Text>
            <Text style={[styles.actionDesc, Typography.metadata]}>
              Please ship within 3 days. Enter the tracking number below to release funds.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Enter Tracking Number"
              placeholderTextColor={Colors.muted}
              value={trackingNo}
              onChangeText={setTrackingNo}
            />
            <Pressable onPress={handleShip} style={styles.button}>
              <Text style={styles.buttonText}>Mark as Shipped</Text>
            </Pressable>
          </GlassCard>
        )}

        {order.status === 'shipped' && (
          <GlassCard layer={1} borderRadius={Radius.grid} style={styles.actionCard}>
            <Text style={[styles.actionTitle, Typography.heroName]}>In Transit</Text>
            <Text style={[styles.actionDesc, Typography.metadata]}>
              Tracking Number: {order.tracking_number}
            </Text>
            {!isSeller && (
              <Pressable onPress={handleDeliver} style={styles.button}>
                <Text style={styles.buttonText}>Confirm Delivery</Text>
              </Pressable>
            )}
          </GlassCard>
        )}

        {order.status === 'delivered' && (
          <View>
            <GlassCard layer={1} borderRadius={Radius.grid} style={styles.actionCard}>
              <View style={styles.escrowHeader}>
                <ShieldCheck color="#44ff44" size={20} />
                <Text style={[styles.actionTitle, Typography.heroName, { marginBottom: 0 }]}>Escrow Period</Text>
              </View>
              <Text style={[styles.actionDesc, Typography.metadata, { marginTop: 12 }]}>
                {isSeller 
                  ? "Funds will be released automatically once the 48-hour dispute window closes."
                  : "You have 48 hours to inspect the item. If there's an issue, you can open a dispute."}
              </Text>
              
              <View style={styles.timerContainer}>
                <Text style={styles.timerLabel}>Time to Release:</Text>
                <Text style={styles.timerValue}>{timeLeft}</Text>
              </View>

              {!isSeller && !showDisputeInput && (
                <Pressable onPress={() => setShowDisputeInput(true)} style={[styles.button, { backgroundColor: 'rgba(255,255,255,0.05)', marginTop: 20 }]}>
                  <Text style={[styles.buttonText, { color: '#ff4444' }]}>I have an issue (Dispute)</Text>
                </Pressable>
              )}
            </GlassCard>

            {!isSeller && showDisputeInput && (
              <GlassCard layer={2} borderRadius={Radius.grid} style={styles.actionCard}>
                <Text style={[styles.actionTitle, Typography.heroName]}>Open Dispute</Text>
                <TextInput
                  style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: 12 }]}
                  multiline
                  placeholder="Reason for dispute (items missing, damaged, etc.)"
                  placeholderTextColor={Colors.muted}
                  value={disputeReason}
                  onChangeText={setDisputeReason}
                />
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Pressable onPress={() => setShowDisputeInput(false)} style={[styles.button, { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }]}>
                    <Text style={[styles.buttonText, { color: '#fff' }]}>Cancel</Text>
                  </Pressable>
                  <Pressable onPress={handleOpenDispute} style={[styles.button, { flex: 1, backgroundColor: '#ff4444' }]}>
                    <Text style={styles.buttonText}>Submit Dispute</Text>
                  </Pressable>
                </View>
              </GlassCard>
            )}
          </View>
        )}

        {order.status === 'disputed' && (
          <GlassCard layer={1} borderRadius={Radius.grid} style={[styles.actionCard, { borderColor: '#ff4444', borderWidth: 1 }]}>
            <Text style={[styles.actionTitle, Typography.heroName, { color: '#ff4444' }]}>Dispute Active</Text>
            <Text style={[styles.actionDesc, Typography.metadata]}>
              Platform admin is reviewing this case. Funds are locked.
            </Text>
            <View style={styles.disputeInfo}>
              <Text style={styles.disputeReasonLabel}>Reason:</Text>
              <Text style={styles.disputeReasonValue}>{order.dispute_reason}</Text>
            </View>
          </GlassCard>
        )}

        {order.status === 'completed' && (
          <GlassCard layer={1} borderRadius={Radius.grid} style={styles.actionCard}>
            <Text style={[styles.actionTitle, Typography.heroName]}>Transaction Complete</Text>
            <Text style={[styles.actionDesc, Typography.metadata]}>
              Funds have been released to the seller. Thank you for using RareBird!
            </Text>
          </GlassCard>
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
  tracker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    paddingVertical: 20,
  },
  trackerStep: {
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    backgroundColor: '#fff',
  },
  line: {
    width: 40,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 8,
    marginBottom: 20,
  },
  activeLine: {
    backgroundColor: '#fff',
  },
  stepLabel: {
    color: '#fff',
  },
  card: {
    padding: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemThumb: {
    width: 48,
    height: 66,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  itemInfo: {
    marginLeft: 16,
  },
  itemName: {
    color: '#fff',
    marginBottom: 4,
  },
  itemPrice: {
    color: Colors.muted,
  },
  actionCard: {
    padding: 24,
    marginBottom: 20,
  },
  actionTitle: {
    color: '#fff',
    marginBottom: 8,
  },
  actionDesc: {
    color: Colors.secondaryText,
    marginBottom: 20,
  },
  input: {
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#fff',
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  button: {
    backgroundColor: '#fff',
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#0c0c0c',
    fontSize: 15,
    fontWeight: '500',
  },
  protection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    marginTop: 20,
  },
  protectionText: {
    color: 'rgba(68,255,68,0.6)',
    fontSize: 11,
  },
  escrowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  timerLabel: {
    color: Colors.muted,
    fontSize: 12,
  },
  timerValue: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 8,
  },
  disputeInfo: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  disputeReasonLabel: {
    color: Colors.muted,
    fontSize: 10,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  disputeReasonValue: {
    color: '#fff',
    fontSize: 13,
  }
});
