import { useRouter } from 'expo-router';
import { Bell, TrendingUp } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, TextInput } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCard } from '../../components/GlassCard';
import { HeroCard } from '../../components/HeroCard';
import { ListingCard } from '../../components/ListingCard';
import { RareLogo } from '../../components/RareLogo';
import { Colors, Radius, Typography } from '../../constants/theme';
import { supabase } from '../../lib/supabase';
import { useNotificationStore } from '../../store/useNotificationStore';
import { usePortfolioStore } from '../../store/usePortfolioStore';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fetchNotifications, unreadCount } = useNotificationStore();
  const { totalValue, dayChange, fetchPortfolio } = usePortfolioStore();
  const [listings, setListings] = useState<any[]>([]);
  const [heroListing, setHeroListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const filters = ['All', 'Near Mint', 'Deals', 'Graded'];

  useEffect(() => {
    fetchNotifications();
    fetchHeroListing();
    fetchPortfolio();
  }, []);

  useEffect(() => {
    fetchListings();
  }, [activeFilter]);

  const fetchHeroListing = async () => {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .order('price', { ascending: false })
      .limit(1)
      .single();

    if (!error && data) setHeroListing(data);
  };

  const fetchListings = async () => {
    setLoading(true);
    let query = supabase.from('listings').select('*').eq('status', 'active');

    if (activeFilter === 'Near Mint') {
      query = query.eq('condition', 'NM');
    } else if (activeFilter === 'Deals') {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;
    if (!error && data) {
      setListings(data);
    } else {
      setListings([]);
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.headerTitleRow}>
          <RareLogo size={42} />
          <View>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.brandLogo}>RAREBIRD</Text>
          </View>
        </View>
        <View style={styles.topIcons}>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.iconWrapper}
          >
            <GlassCard layer={2} borderRadius={12} style={styles.iconButton}>
              <Bell color="#fff" size={18} />
            </GlassCard>
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
          {heroListing ? (
            <HeroCard
              name={heroListing.card_name}
              image={heroListing.images[0]}
              price={heroListing.price}
              marketAvg={heroListing.price * 1.05}
              set={heroListing.card_set}
              onPress={() => router.push(`/listing/${heroListing.id}`)}
            />
          ) : (
            <HeroCard
              name="Charizard VMAX"
              image="https://images.pokemontcg.io/swsh4/74_hires.png"
              price={120.00}
              marketAvg={145.00}
              set="Vivid Voltage"
              onPress={() => router.push('/listing/hero-id')}
            />
          )}
        </View>

        {/* Portfolio Summary Card */}
        <Pressable onPress={() => router.push('/(tabs)/portfolio')} style={styles.portfolioSummaryContainer}>
          <GlassCard layer={2} borderRadius={Radius.card} style={styles.portfolioSummaryCard}>
            <View style={styles.portfolioSummaryLeft}>
              <Text style={styles.portfolioSummaryLabel}>PORTFOLIO VALUE</Text>
              <Text style={styles.portfolioSummaryValue}>${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
            </View>
            <View style={styles.portfolioSummaryRight}>
              <View style={[styles.changeBadge, { backgroundColor: dayChange >= 0 ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)' }]}>
                <TrendingUp color={dayChange >= 0 ? '#4ade80' : '#f87171'} size={12} />
                <Text style={[styles.changeValue, { color: dayChange >= 0 ? '#4ade80' : '#f87171' }]}>
                  {dayChange >= 0 ? '+' : ''}${Math.abs(dayChange).toFixed(2)}
                </Text>
              </View>
              <Text style={styles.viewPortfolioText}>View Details</Text>
            </View>
          </GlassCard>
        </Pressable>

        {/* Filters */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {filters.map((f) => {
              const isActive = activeFilter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setActiveFilter(f)}
                  style={[
                    styles.filterChip,
                    isActive && styles.activeFilterChip
                  ]}
                >
                  <Text style={[
                    styles.filterText,
                    Typography.filterChip,
                    {
                      color: isActive ? '#000' : 'rgba(255,255,255,0.85)',
                      fontWeight: isActive ? '700' : '600'
                    }
                  ]}>
                    {f}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Categories */}
        <View style={styles.sectionHeaderOuter}>
          <Text style={[styles.sectionLabel, Typography.sectionLabel]}>BROWSE BY CATEGORY</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {[
            { name: 'Pokémon', count: 154, color: '#ff4444' },
            { name: 'Yu-Gi-Oh!', count: 82, color: '#ffaa00' },
            { name: 'Magic', count: 65, color: '#4488ff' },
            { name: 'One Piece', count: 43, color: '#ff4488' },
            { name: 'Sports', count: 120, color: '#44ff88' },
          ].map((cat, i) => (
            <Pressable
              key={cat.name}
              onPress={() => router.push({ pathname: '/listing', params: { category: cat.name } })}
            >
              <GlassCard layer={2} borderRadius={16} style={styles.categoryCard}>
                <View style={[styles.categoryIcon, { backgroundColor: cat.color + '22' }]}>
                  <Text style={[styles.categoryIconText, { color: cat.color }]}>{cat.name[0]}</Text>
                </View>
                <Text style={styles.categoryName}>{cat.name}</Text>
                <Text style={styles.categoryCount}>{cat.count} listings</Text>
              </GlassCard>
            </Pressable>
          ))}
        </ScrollView>

        {/* Feed */}
        <View style={styles.feedContent}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, Typography.sectionLabel]}>JUST LISTED</Text>
            <Pressable onPress={() => router.push('/listing')}>
              <Text style={styles.viewAllText}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <View key={`skeleton-${i}`} style={styles.skeletonWrapperFeatured}>
                  <GlassCard layer={1} borderRadius={Radius.grid} style={styles.skeletonCardFeatured}>
                    <View />
                  </GlassCard>
                </View>
              ))
            ) : (
              listings.map((item, index) => (
                <AnimatedCardWrapper key={item.id} index={index} scrollY={scrollY}>
                  <ListingCard
                    id={item.id}
                    name={item.card_name}
                    image={item.images[0]}
                    condition={item.condition}
                    price={item.price}
                    marketAvg={item.price * 1.1}
                    set={item.card_set}
                    variant="featured"
                    onPress={() => router.push(`/listing/${item.id}`)}
                  />
                </AnimatedCardWrapper>
              ))
            )}
          </View>
        </View>
      </Animated.ScrollView>
    </SafeAreaView>

  );
}

const AnimatedCardWrapper = ({ children, index, scrollY }: any) => {
  const animatedStyle = useAnimatedStyle(() => {
    const inputRatio = index * 200; // Expected card height roughly 200
    const opacity = interpolate(
      scrollY.value,
      [inputRatio - 400, inputRatio - 100],
      [0.3, 1],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollY.value,
      [inputRatio - 400, inputRatio - 100],
      [0.9, 1],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ scale }],
    };
  });

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center', // Center logo and icons vertically
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginTop: 20,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.7)', // Increased contrast
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 8,
  },
  brandLogo: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(68,136,255,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  topIcons: {
    flexDirection: 'row',
    gap: 12,
  },
  iconWrapper: {
    position: 'relative',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ff4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.canvas,
    paddingHorizontal: 2,
  },
  badgeText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '900',
  },
  scrollContent: {
    paddingBottom: 120,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 24,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  searchPlaceholder: {
    marginLeft: 12,
    color: '#fff',
  },
  filterSection: {
    marginVertical: 8,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterChip: {
    paddingHorizontal: 18,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFilterChip: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  filterText: {
    fontSize: 11,
  },
  feedContent: {
    paddingTop: 0,
  },
  sectionHeaderOuter: {
    paddingHorizontal: 20,
    marginBottom: 16,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
    marginTop: 20,
  },
  sectionLabel: {
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 1.5,
    fontSize: 10,
    fontWeight: '700',
  },
  viewAllText: {
    color: 'rgba(255,255,255,0.8)', // Increased contrast
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'column',
    paddingHorizontal: 20,
  },
  skeletonWrapperFeatured: {
    width: '100%',
    paddingVertical: 10,
  },
  skeletonCardFeatured: {
    height: 180,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  categoryScroll: {
    paddingLeft: 20,
    paddingRight: 10,
    paddingBottom: 25,
  },
  categoryCard: {
    width: 130,
    padding: 16,
    marginRight: 12,
    alignItems: 'center',
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryIconText: {
    fontSize: 20,
    fontWeight: '800',
  },
  categoryName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryCount: {
    color: 'rgba(255,255,255,0.7)', // Increased contrast
    fontSize: 11,
  },
  portfolioSummaryContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  portfolioSummaryCard: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
  },
  portfolioSummaryLeft: {
    flex: 1,
  },
  portfolioSummaryLabel: {
    color: Colors.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  portfolioSummaryValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  portfolioSummaryRight: {
    alignItems: 'flex-end',
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 4,
  },
  changeValue: {
    fontSize: 10,
    fontWeight: '700',
  },
  viewPortfolioText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '600',
  },
});