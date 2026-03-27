import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowUpDown, ChevronLeft, Search, SlidersHorizontal } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCard } from '../../components/GlassCard';
import { ListingCard } from '../../components/ListingCard';
import { Colors, Radius, Typography } from '../../constants/theme';
import { supabase } from '../../lib/supabase';

export default function AllListingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { category } = useLocalSearchParams();
  const [search, setSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(['Charizard', 'Pikachu', 'Evolving Skies', 'Rayquaza']);

  const [filterCondition, setFilterCondition] = useState('All');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedRarity, setSelectedRarity] = useState('All');
  const [selectedGrading, setSelectedGrading] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const conditions = ['All', 'Mint', 'NM', 'LP', 'MP'];
  const rarities = ['All', 'Common', 'Uncommon', 'Rare', 'Holo', 'V', 'VMAX', 'Secret'];
  const gradings = ['All', 'Raw', 'PSA 10', 'PSA 9', 'PSA 8', 'BGS 10', 'BGS 9.5', 'CGC 10'];
  const sortOptions = [
    { label: 'Recently Added', value: 'newest' },
    { label: 'Price: Low to High', value: 'price_asc' },
    { label: 'Price: High to Low', value: 'price_desc' },
  ];

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const searchAnimatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollY.value,
      [0, 80],
      [0, -70],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollY.value,
      [0, 50],
      [1, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }],
      opacity,
      pointerEvents: scrollY.value > 50 ? 'none' : 'auto',
    };
  });

  const stickyHeaderStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [60, 100],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: Colors.canvas,
      zIndex: 10,
      paddingTop: insets.top + 15,
      paddingBottom: 15,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(255,255,255,0.05)',
      pointerEvents: scrollY.value > 80 ? 'auto' : 'none',
    };
  });

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchListings();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [filterCondition, search, minPrice, maxPrice, selectedRarity, selectedGrading, sortBy]);

  const fetchListings = async () => {
    setLoading(true);
    let query = supabase.from('listings').select('*').eq('status', 'active');

    if (category) {
      query = query.eq('category', category);
    }

    if (filterCondition !== 'All') {
      query = query.eq('condition', filterCondition);
    }

    if (search) {
      query = query.ilike('card_name', `%${search}%`);
    }

    if (minPrice) query = query.gte('price', parseFloat(minPrice));
    if (maxPrice) query = query.lte('price', parseFloat(maxPrice));
    // Assuming card_rarity column exists or we filter by card_name for rarity for demo
    if (selectedRarity !== 'All') {
      query = query.ilike('card_name', `%${selectedRarity}%`);
    }

    if (selectedGrading !== 'All') {
      if (selectedGrading === 'Raw') {
        query = query.not('card_name', 'ilike', '%PSA%').not('card_name', 'ilike', '%BGS%').not('card_name', 'ilike', '%CGC%');
      } else {
        query = query.ilike('card_name', `%${selectedGrading}%`);
      }
    }

    // Apply Sorting
    if (sortBy === 'price_asc') {
      query = query.order('price', { ascending: true });
    } else if (sortBy === 'price_desc') {
      query = query.order('price', { ascending: false });
    } else {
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

  const listingsToDisplay = listings;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.title, Typography.sectionLabel, { color: '#fff', fontSize: 16 }]}>
          {category ? `${category} Cards` : 'Marketplace'}
        </Text>
        <Pressable onPress={() => setShowFilterModal(true)} style={styles.iconButton}>
          <SlidersHorizontal color="#fff" size={20} />
        </Pressable>
      </View>

      <Animated.View style={stickyHeaderStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={() => router.back()}>
            <ChevronLeft color="#fff" size={24} />
          </Pressable>
          <View style={{ flex: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 }}>
            <Search color="rgba(255,255,255,0.4)" size={16} />
            <Text style={{ color: 'rgba(255,255,255,0.4)', marginLeft: 8, fontSize: 13 }}>{search || 'Search cards...'}</Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.searchSection, searchAnimatedStyle]}>
        <GlassCard layer={2} borderRadius={12} style={styles.searchBar}>
          <Search color="rgba(255,255,255,0.4)" size={18} />
          <TextInput
            placeholder="Search all listings..."
            placeholderTextColor="rgba(255,255,255,0.3)"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </GlassCard>
      </Animated.View>

      {search === '' && (
        <View style={styles.recentSearches}>
          <Text style={styles.recentTitle}>Recent Searches</Text>
          <View style={styles.recentList}>
            {recentSearches.map((item) => (
              <Pressable key={item} onPress={() => setSearch(item)} style={styles.recentChip}>
                <Text style={styles.recentText}>{item}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <Pressable style={styles.filterIcon} onPress={() => setShowFilterModal(true)}>
            <ArrowUpDown color="#fff" size={16} />
          </Pressable>
          {conditions.map(c => (
            <Pressable
              key={c}
              onPress={() => setFilterCondition(c)}
              style={[styles.filterChip, filterCondition === c && styles.activeChip]}
            >
              <Text style={[styles.filterText, { color: filterCondition === c ? '#000' : 'rgba(255,255,255,0.6)' }]}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
      >
        <View style={styles.grid}>
          {loading ? (
            Array(6).fill(0).map((_, i) => (
              <View key={`skeleton-${i}`} style={styles.skeletonWrapper}>
                <GlassCard layer={1} borderRadius={Radius.grid} style={styles.skeletonCard}>
                  <View />
                </GlassCard>
              </View>
            ))
          ) : (
            listingsToDisplay.map((item, index) => (
              <AnimatedItem key={item.id} index={index} scrollY={scrollY}>
                <ListingCard
                  id={item.id}
                  name={item.card_name}
                  image={item.images[0]}
                  condition={item.condition}
                  price={item.price}
                  marketAvg={item.price * 1.1}
                  set={item.card_set}
                  isLive={item.seller_id !== 'dummy'}
                  fullWidth={true}
                  onPress={() => router.push(`/listing/${item.id}`)}
                />
              </AnimatedItem>
            ))
          )}
        </View>
      </Animated.ScrollView>

      {/* Advanced Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBlur} onPress={() => setShowFilterModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: '#0c0c0c', borderTopLeftRadius: Radius.hero, borderTopRightRadius: Radius.hero, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }]}>
            <View style={styles.modalHeader}>
              <Text style={[Typography.heroName, { color: '#fff' }]}>Filters</Text>
              <Pressable onPress={() => {
                setMinPrice('');
                setMaxPrice('');
                setSelectedRarity('All');
                setFilterCondition('All');
                setSelectedGrading('All');
                setSortBy('newest');
              }}>
                <Text style={{ color: '#4488ff', fontSize: 13, fontWeight: '600' }}>Reset All</Text>
              </Pressable>
            </View>

            <Text style={[styles.modalLabel, Typography.sectionLabel]}>PRICE RANGE</Text>
            <View style={styles.priceRow}>
              <View style={styles.priceInputWrapper}>
                <Text style={styles.currency}>$</Text>
                <TextInput
                  placeholder="Min"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  style={styles.priceInput}
                  keyboardType="numeric"
                  value={minPrice}
                  onChangeText={setMinPrice}
                />
              </View>
              <View style={styles.priceDash} />
              <View style={styles.priceInputWrapper}>
                <Text style={styles.currency}>$</Text>
                <TextInput
                  placeholder="Max"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  style={styles.priceInput}
                  keyboardType="numeric"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                />
              </View>
            </View>

            <Text style={[styles.modalLabel, Typography.sectionLabel]}>GRADING</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rarityScroll}>
              {gradings.map(g => (
                <Pressable
                  key={g}
                  onPress={() => setSelectedGrading(g)}
                  style={[styles.rarityChip, selectedGrading === g && styles.activeChip]}
                >
                  <Text style={[styles.filterText, { color: selectedGrading === g ? '#000' : 'rgba(255,255,255,0.85)' }]}>{g}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[styles.modalLabel, Typography.sectionLabel]}>SORT BY</Text>
            <View style={styles.sortList}>
              {sortOptions.map(opt => (
                <Pressable
                  key={opt.value}
                  onPress={() => setSortBy(opt.value)}
                  style={styles.sortOption}
                >
                  <Text style={[styles.sortOptionText, sortBy === opt.value && styles.activeSortText]}>{opt.label}</Text>
                  {sortBy === opt.value && <View style={styles.activeDot} />}
                </Pressable>
              ))}
            </View>

            <Pressable
              style={styles.applyButton}
              onPress={() => setShowFilterModal(false)}
            >
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const AnimatedItem = ({ children, index, scrollY }: any) => {
  const animatedStyle = useAnimatedStyle(() => {
    const inputRatio = index * 100; // For small grid cards
    const opacity = interpolate(
      scrollY.value,
      [inputRatio - 300, inputRatio],
      [0.6, 1],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      scrollY.value,
      [inputRatio - 300, inputRatio],
      [0.95, 1],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ scale }],
    };
  });

  return <Animated.View style={{ width: '50%' }}>
    <Animated.View style={animatedStyle}>{children}</Animated.View>
  </Animated.View>;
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
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  title: {
    fontWeight: '700',
  },
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: '#fff',
    fontSize: 14,
  },
  filterBar: {
    backgroundColor: '#0c0c0c',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    zIndex: 10,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  filterChip: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeChip: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
  },
  skeletonWrapper: {
    width: '50%',
    padding: 6,
  },
  skeletonCard: {
    height: 180,
    backgroundColor: 'rgba(255,255,255,0.03)',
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
    padding: 24,
    paddingBottom: 40,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalLabel: {
    color: 'rgba(255,255,255,0.7)', // Increased contrast
    marginBottom: 12,
    marginTop: 16,
    letterSpacing: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  priceInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  currency: {
    color: 'rgba(255,255,255,0.3)',
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },
  priceDash: {
    width: 8,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  rarityScroll: {
    marginBottom: 32,
  },
  rarityChip: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButton: {
    backgroundColor: '#fff',
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  recentSearches: {
    paddingHorizontal: 20,
    marginBottom: 20,
    marginTop: 10,
  },
  recentTitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  recentList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  recentChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  recentText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  sortList: {
    marginBottom: 32,
    gap: 12,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
  },
  sortOptionText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    fontWeight: '500',
  },
  activeSortText: {
    color: '#fff',
    fontWeight: '700',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4488ff',
  },
});
