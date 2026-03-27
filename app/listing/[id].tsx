import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronLeft, Share2, Heart, ShieldCheck, Clock, Star, MessageSquare, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { supabase } from '../../lib/supabase';
import { pokemonTcgApi } from '../../lib/pokemontcg';
import { useOrderStore } from '../../store/useOrderStore';
import { useChatStore } from '../../store/useChatStore';
import { useOfferStore } from '../../store/useOfferStore';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useReputationStore } from '../../store/useReputationStore';
import { Modal, TextInput } from 'react-native';

const { width } = Dimensions.get('window');

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createOrder, reserveListing, cancelReservation } = useOrderStore();
  const { startConversation } = useChatStore();
  
  const { sendOffer, loading: isOfferLoading } = useOfferStore();
  const { addToPortfolio } = usePortfolioStore();
  const { fetchProfileStats, profileStats, getReputationColor } = useReputationStore();
  
  const [listing, setListing] = useState<any>(null);
  const [seller, setSeller] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isBuying, setIsBuying] = useState(false);
  const [isMessaging, setIsMessaging] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [marketAvg, setMarketAvg] = useState(0);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    fetchListing();
    fetchUser();
  }, [id]);

  useEffect(() => {
    if (listing?.seller_id) {
      fetchProfileStats(listing.seller_id);
    }
  }, [listing?.seller_id]);

  useEffect(() => {
    if (listing?.status === 'reserved' && listing?.reserved_until) {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const until = new Date(listing.reserved_until).getTime();
        const diff = until - now;

        if (diff <= 0) {
          setTimeLeft('Expired');
          clearInterval(interval);
        } else {
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeLeft(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [listing]);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const fetchListing = async () => {
    try {
      const { data: listingData, error } = await supabase
        .from('listings')
        .select('*, profiles(*)')
        .eq('id', id)
        .single();

      if (!error && listingData) {
        setListing(listingData);
        setSeller(listingData.profiles);
        setOfferAmount(listingData.price.toString());
        
        const marketData = await pokemonTcgApi.getMarketData(listingData.card_id);
        if (marketData) setMarketAvg(marketData.marketAvg);
      } else {
        // Fallback for demo IDs (legacy support)
        const dummyListings: Record<string, any> = {
          '1': {
            id: '1', card_name: 'Rayquaza VMAX', images: ['https://images.pokemontcg.io/swsh7/218_hires.png'],
            condition: 'NM', price: 250.00, card_set: 'Evolving Skies', seller_id: 'dummy',
            profiles: { username: 'RareCollector', total_sales: 42, avg_rating: 4.9 }
          },
          'hero-id': {
            id: 'hero-id', card_name: 'Charizard VMAX', images: ['https://images.pokemontcg.io/swsh4/74_hires.png'],
            condition: 'Mint', price: 120.00, card_set: 'Vivid Voltage', seller_id: 'dummy',
            profiles: { username: 'ZardHunter', total_sales: 320, avg_rating: 5.0 }
          }
        };

        const dummy = dummyListings[id as string];
        if (dummy) {
          setListing(dummy);
          setSeller(dummy.profiles);
          setMarketAvg(dummy.price * 1.1);
          setOfferAmount(dummy.price.toString());
        }
      }
    } catch (err) {
      console.error('Error fetching listing:', err);
    }
    setLoading(false);
  };

  const handleBuyNow = async () => {
    if (listing.status === 'reserved' && currentUser?.id !== listing.reserved_by) {
      Alert.alert('Reserved', 'This listing is currently reserved by another buyer.');
      return;
    }
    
    setIsBuying(true);
    try {
      if (listing.status === 'active') {
        await reserveListing(listing.id);
        await fetchListing(); // Refresh to show reservation UI
      }
      
      Alert.alert(
        'Complete Purchase',
        `Buy this ${listing.card_name} for $${listing.price.toFixed(2)}? \n\nThis will release funds via escrow once delivered.`,
        [
          { text: 'Cancel', onPress: () => { cancelReservation(listing.id); fetchListing(); setIsBuying(false); }, style: 'cancel' },
          { 
            text: 'Pay Now', 
            onPress: async () => {
              const order = await createOrder(listing.id, listing.price);
              if (order) {
                Alert.alert('Success', 'Order created successfully!');
                router.push(`/order/${order.id}`);
              }
              setIsBuying(false);
            }
          }
        ]
      );
    } catch (err: any) {
      Alert.alert('Checkout Restricted', err.message || 'Failed to create order');
      setIsBuying(false);
    }
  };

  const handleMakeOffer = async () => {
    const amount = parseFloat(offerAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid offer amount.');
      return;
    }

    try {
      await sendOffer(listing.id, listing.seller_id, amount);
      setShowOfferModal(false);
      Alert.alert('Offer Sent', `Your offer of $${amount.toFixed(2)} has been sent to the seller.`);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to send offer.');
    }
  };

  const handleMessage = async () => {
    setIsMessaging(true);
    try {
      const convId = await startConversation(listing.id, listing.seller_id);
      router.push(`/chat/${convId}`);
    } catch (err: any) {
      console.error('Chat error:', err);
      Alert.alert('Error', 'Failed to start conversation');
    }
    setIsMessaging(false);
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 20, paddingHorizontal: 20 }]}>
        <SkeletonLoader width="100%" height={insets.top + 40} borderRadius={Radius.card} style={{ marginBottom: 20 }} />
        <View style={{ alignItems: 'center' }}>
          <SkeletonLoader width={width * 0.7} height={width * 0.9} borderRadius={Radius.hero} style={{ marginBottom: 24 }} />
        </View>
        <SkeletonLoader width="60%" height={32} borderRadius={Radius.card} style={{ marginBottom: 12 }} />
        <SkeletonLoader width="40%" height={24} borderRadius={Radius.card} style={{ marginBottom: 24 }} />
        <SkeletonLoader width="100%" height={120} borderRadius={Radius.card} style={{ marginBottom: 20 }} />
      </View>
    );
  }

  if (!listing) return null;

  const isBelowMarket = listing.price < marketAvg * 0.8;

  return (
    <View style={styles.container}>
      {/* Header - Non-Absolute for perfect safe area support */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <View style={styles.headerRight}>
          <Pressable style={styles.iconButton}>
            <Share2 color="#fff" size={20} />
          </Pressable>
          <Pressable style={styles.iconButton}>
            <Heart color="#fff" size={20} />
          </Pressable>
          <Pressable 
            style={styles.iconButton}
            onPress={async () => {
              await addToPortfolio({
                card_id: listing.id,
                card_name: listing.card_name,
                card_set: listing.card_set,
                image_url: listing.images?.[0],
                purchase_price: listing.price,
                condition: listing.condition,
                quantity: 1,
              });
              Alert.alert('Success', 'Added to your portfolio!');
            }}
          >
            <Plus color="#fff" size={20} />
          </Pressable>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.imageContainer}>
          {listing.images && listing.images.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => {
                  const contentOffset = e.nativeEvent.contentOffset.x;
                  const index = Math.round(contentOffset / width);
                  setActiveImageIndex(index);
                }}
                scrollEventThrottle={16}
              >
                {listing.images.map((img: string, index: number) => (
                  <View key={index} style={styles.slide}>
                    <Image 
                      source={{ uri: img }} 
                      style={styles.mainImage} 
                      contentFit="contain" 
                    />
                  </View>
                ))}
              </ScrollView>
              
              {listing.images.length > 1 && (
                <View style={styles.pagination}>
                  {listing.images.map((_: any, index: number) => (
                    <View 
                      key={index} 
                      style={[
                        styles.dot, 
                        activeImageIndex === index && styles.activeDot
                      ]} 
                    />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={styles.noImagePlaceholder}>
              <Text style={Typography.metadata}>No Image Available</Text>
            </View>
          )}
        </View>

        <View style={styles.infoSection}>
          <Text style={[styles.name, Typography.heroPrice, { fontSize: 24 }]}>{listing.card_name}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, Typography.metadata]}>{listing.card_set} • {listing.condition}</Text>
            {isBelowMarket && (
              <View style={styles.dealBadge}>
                <Text style={styles.dealText}>Below Market</Text>
              </View>
            )}
          </View>

          <View style={styles.priceRow}>
            <Text style={[styles.price, Typography.heroPrice, { fontSize: 28 }]}>${listing.price.toFixed(2)}</Text>
            <View style={styles.marketInfo}>
              <Text style={[styles.marketLabel, Typography.marketAvg]}>Market Average</Text>
              <Text style={[styles.marketValue, Typography.metadata]}>${marketAvg.toFixed(2)}</Text>
            </View>
          </View>

          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.sellerCard}>
            <View style={styles.sellerInfo}>
              <View style={styles.avatarPlaceholder} />
              <View style={styles.sellerDetails}>
                <View style={styles.sellerNameRow}>
                  <Text style={[styles.sellerName, Typography.gridName]}>{seller?.username || 'Seller'}</Text>
                  <ShieldCheck color="#fff" size={14} opacity={0.6} />
                </View>
                <View style={styles.sellerStats}>
                  <Star color="#fff" size={10} opacity={0.4} />
                  <Text style={[styles.sellerRating, Typography.metadata]}>
                    {seller?.avg_rating || '5.0'} • {profileStats?.successful_sales || '0'} verified sales
                  </Text>
                </View>
                {profileStats && (
                  <View style={styles.trustScoreRow}>
                    <View style={[styles.trustDot, { backgroundColor: getReputationColor(profileStats.trust_score) }]} />
                    <Text style={[styles.trustScoreText, { color: getReputationColor(profileStats.trust_score) }]}>
                      Trust Score: {profileStats.trust_score}%
                    </Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.badgeContainer}>
               {profileStats?.badges?.map((badge, idx) => (
                 <View key={idx} style={styles.badgeMini}>
                   <Text style={styles.badgeMiniText}>{badge}</Text>
                 </View>
               ))}
            </View>
            <View style={styles.responseTime}>
              <Clock color={Colors.muted} size={12} />
              <Text style={[styles.responseLabel, Typography.metadata]}>Responds in 1h</Text>
            </View>
          </GlassCard>

          <Text style={[styles.description, Typography.metadata, { color: Colors.secondaryText }]}>
            {listing.description || "No description provided."}
          </Text>

          <View style={styles.protection}>
            <ShieldCheck color="#44ff44" size={16} />
            <Text style={styles.protectionText}>Authenticity guaranteed & Rarebird Buyer Protection</Text>
          </View>
        </View>

        {listing.status === 'reserved' && (
          <View style={styles.reservationBanner}>
            <Clock color="#ffaa44" size={16} />
            <Text style={styles.reservationText}>
              {currentUser?.id === listing.reserved_by 
                ? `RESERVED FOR YOU - Complete payment in ${timeLeft}`
                : "This listing is currently reserved by another buyer."}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <GlassCard layer={2} borderRadius={Radius.grid} style={styles.actionRow}>
          <Pressable 
            onPress={handleMessage} 
            style={styles.messageIconButton}
            disabled={isMessaging}
          >
            <MessageSquare color="#fff" size={20} />
          </Pressable>
          
          {listing.status === 'reserved' ? (
            currentUser?.id === listing.reserved_by ? (
              <Pressable 
                style={[styles.button, styles.primaryButton, { flex: 2 }]}
                onPress={handleBuyNow}
                disabled={isBuying}
              >
                <Text style={[styles.buttonText, { color: '#0c0c0c' }]}>
                  {isBuying ? 'Processing...' : 'Complete Payment'}
                </Text>
              </Pressable>
            ) : (
              <View style={[styles.button, styles.disabledButton, { flex: 2 }]}>
                <Text style={[styles.buttonText, { color: 'rgba(255,255,255,0.3)' }]}>Reserved</Text>
              </View>
            )
          ) : (
            <>
              <Pressable 
                style={[styles.button, styles.secondaryButton]}
                onPress={() => setShowOfferModal(true)}
              >
                <Text style={[styles.buttonText, { color: '#fff' }]}>Make Offer</Text>
              </Pressable>
              <Pressable 
                style={[styles.button, styles.primaryButton]}
                onPress={handleBuyNow}
                disabled={isBuying}
              >
                <Text style={[styles.buttonText, { color: '#0c0c0c' }]}>
                  {isBuying ? 'Processing...' : 'Buy Now'}
                </Text>
              </Pressable>
            </>
          )}
        </GlassCard>
      </View>

      {/* Make Offer Modal */}
      <Modal
        visible={showOfferModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOfferModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBlur} onPress={() => setShowOfferModal(false)} />
          <GlassCard layer={3} borderRadius={Radius.hero} style={styles.modalContent}>
            <Text style={[styles.modalTitle, Typography.heroName]}>Make an Offer</Text>
            <Text style={[styles.modalSubtitle, Typography.metadata]}>
              Suggest a price for this {listing.card_name}
            </Text>
            
            <View style={styles.inputWrapper}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={offerAmount}
                onChangeText={setOfferAmount}
                autoFocus
                placeholder="0.00"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setShowOfferModal(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable 
                style={[styles.modalButton, styles.confirmButton]} 
                onPress={handleMakeOffer}
                disabled={isOfferLoading}
              >
                <Text style={styles.confirmText}>
                  {isOfferLoading ? 'Sending...' : 'Send Offer'}
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        </View>
      </Modal>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: Colors.canvas,
    borderBottomWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.05)',
    zIndex: 10,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 120,
  },
  imageContainer: {
    width: width,
    height: width * 1.2,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  slide: {
    width: width,
    height: width * 1.2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainImage: {
    width: '90%',
    height: '90%',
  },
  pagination: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  activeDot: {
    backgroundColor: '#fff',
    width: 12,
  },
  noImagePlaceholder: {
    width: '90%',
    height: '90%',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoSection: {
    padding: 20,
  },
  name: {
    color: '#fff',
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  meta: {
    color: Colors.secondaryText,
  },
  dealBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  dealText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  price: {
    color: '#fff',
  },
  marketInfo: {
    alignItems: 'flex-end',
  },
  marketLabel: {
    color: Colors.muted,
    marginBottom: 2,
  },
  marketValue: {
    color: '#fff',
    opacity: 0.6,
  },
  sellerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 24,
  },
  sellerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  sellerDetails: {
    marginLeft: 12,
  },
  sellerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  sellerName: {
    color: '#fff',
  },
  sellerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sellerRating: {
    color: Colors.muted,
  },
  responseTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  responseLabel: {
    color: Colors.muted,
  },
  description: {
    lineHeight: 20,
    marginBottom: 32,
  },
  protection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(68,255,68,0.05)',
  },
  protectionText: {
    color: 'rgba(68,255,68,0.8)',
    fontSize: 11,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 40,
    backgroundColor: Colors.canvas,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBlur: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalContent: {
    padding: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  modalTitle: {
    color: '#fff',
    marginBottom: 8,
  },
  modalSubtitle: {
    color: Colors.muted,
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    paddingHorizontal: 20,
    height: 64,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  currencySymbol: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    marginRight: 8,
  },
  modalInput: {
    flex: 1,
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 16,
  },
  modalButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  confirmButton: {
    backgroundColor: '#fff',
  },
  cancelText: {
    color: '#fff',
    fontWeight: '600',
  },
  confirmText: {
    color: '#000',
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    padding: 8,
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#fff',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  messageIconButton: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  reservationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,170,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,170,68,0.2)',
  },
  reservationText: {
    color: '#ffaa44',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  disabledButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  trustScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  trustDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trustScoreText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  badgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  badgeMini: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  badgeMiniText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
