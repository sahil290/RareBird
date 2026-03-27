import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Send, Check, X, MessageCircle } from 'lucide-react-native';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { supabase } from '../../lib/supabase';
import { useOfferStore } from '../../store/useOfferStore';

export default function OfferThreadScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { updateOfferStatus } = useOfferStore();
  
  const [offer, setOffer] = useState<any>(null);
  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [counterAmount, setCounterAmount] = useState('');

  useEffect(() => {
    fetchOffer();
  }, [id]);

  const fetchOffer = async () => {
    const { data, error } = await supabase
      .from('offers')
      .select('*, listings(*)')
      .eq('id', id)
      .single();

    if (!error && data) {
      setOffer(data);
      setListing(data.listings);
    }
    setLoading(false);
  };

  const handleAction = async (status: string, amount?: number) => {
    setLoading(true);
    await updateOfferStatus(offer.id, status, amount);
    await fetchOffer();
    setLoading(false);
  };

  if (loading || !offer) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Negotiation</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Listing Summary */}
        <GlassCard layer={2} borderRadius={Radius.grid} style={styles.listingSummary}>
          <View style={styles.listingThumb} />
          <View style={styles.listingInfo}>
            <Text style={[styles.listingName, Typography.gridName]}>{listing?.card_name}</Text>
            <Text style={[styles.listingPrice, Typography.metadata]}>Asking Price: ${listing?.price.toFixed(2)}</Text>
          </View>
        </GlassCard>

        {/* Message Bubble System */}
        <View style={styles.thread}>
          <GlassCard layer={1} borderRadius={12} style={styles.bubble}>
             <Text style={[styles.bubbleHeader, Typography.sectionLabel]}>Initial Offer</Text>
             <Text style={[styles.bubblePrice, Typography.heroPrice]}>${offer.amount.toFixed(2)}</Text>
             {offer.message && <Text style={[styles.bubbleMessage, Typography.metadata]}>{offer.message}</Text>}
             <Text style={[styles.bubbleTime, Typography.metadata]}>4 hours ago</Text>
          </GlassCard>

          {offer.status === 'countered' && (
            <GlassCard layer={3} borderRadius={12} style={[styles.bubble, styles.sellerBubble]}>
               <Text style={[styles.bubbleHeader, Typography.sectionLabel]}>Counter Offer</Text>
               <Text style={[styles.bubblePrice, Typography.heroPrice]}>${offer.counter_amount.toFixed(2)}</Text>
               <Text style={[styles.bubbleTime, Typography.metadata]}>Just now</Text>
            </GlassCard>
          )}

          {offer.status === 'accepted' && (
            <View style={styles.statusBadge}>
              <Check color="#44ff44" size={16} />
              <Text style={styles.statusText}>Offer Accepted</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Action Bar */}
      {offer.status === 'pending' && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.actionBar}>
          <View style={styles.counterInputRow}>
            <TextInput
              style={styles.input}
              placeholder="Counter $X"
              placeholderTextColor={Colors.muted}
              keyboardType="numeric"
              value={counterAmount}
              onChangeText={setCounterAmount}
            />
            <Pressable 
              onPress={() => handleAction('countered', parseFloat(counterAmount))}
              style={styles.sendButton}
            >
              <Send color="#0c0c0c" size={18} />
            </Pressable>
          </View>
          <View style={styles.decisionRow}>
            <Pressable onPress={() => handleAction('declined')} style={[styles.button, styles.declineButton]}>
              <X color="#fff" size={18} />
              <Text style={styles.buttonText}>Decline</Text>
            </Pressable>
            <Pressable onPress={() => handleAction('accepted')} style={[styles.button, styles.acceptButton]}>
              <Check color="#0c0c0c" size={18} />
              <Text style={[styles.buttonText, { color: '#0c0c0c' }]}>Accept Offer</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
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
  listingSummary: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 32,
  },
  listingThumb: {
    width: 40,
    height: 56,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  listingInfo: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  listingName: {
    color: '#fff',
  },
  listingPrice: {
    color: Colors.muted,
  },
  thread: {
    gap: 20,
  },
  bubble: {
    padding: 16,
    maxWidth: '85%',
    alignSelf: 'flex-start',
  },
  sellerBubble: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  bubbleHeader: {
    marginBottom: 8,
  },
  bubblePrice: {
    color: '#fff',
    marginBottom: 4,
  },
  bubbleMessage: {
    color: Colors.secondaryText,
    marginBottom: 8,
  },
  bubbleTime: {
    fontSize: 10,
    color: Colors.muted,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  statusText: {
    color: '#44ff44',
    fontSize: 14,
    fontWeight: '500',
  },
  actionBar: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: Colors.canvas,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  counterInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#fff',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sendButton: {
    width: 48,
    height: 48,
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acceptButton: {
    backgroundColor: '#fff',
  },
  declineButton: {
    backgroundColor: 'rgba(255,0,0,0.1)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,0,0,0.2)',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  }
});
