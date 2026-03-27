import { useRouter } from 'expo-router';
import { ArrowUpRight, ChevronRight, CreditCard, Crown, LogOut, Settings, Shield, TrendingUp } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { ListingCard } from '../../components/ListingCard';
import { Colors, Radius, Typography } from '../../constants/theme';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useReputationStore } from '../../store/useReputationStore';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, profile, signOut, fetchProfile } = useAuthStore();
  const { totalValue: portfolioValue, fetchPortfolio } = usePortfolioStore();
  const { fetchProfileStats, profileStats, getReputationColor } = useReputationStore();
  const [myListings, setMyListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const listingsValue = useMemo(() => {
    return myListings
      .filter(l => l.status === 'active')
      .reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  }, [myListings]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      fetchMyListings(),
      fetchProfile(),
      user?.id ? fetchProfileStats(user.id) : Promise.resolve()
    ]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMyListings(),
      fetchProfile(),
      fetchPortfolio()
    ]);
    setRefreshing(false);
  };

  const fetchMyListings = async () => {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('seller_id', user?.id);

    if (!error) setMyListings(data || []);
    setLoading(false);
  };

  const getTrustTier = (sales: number, rating: number) => {
    if (sales >= 25 && rating >= 4.5) return { name: 'Top Seller', color: '#ffd700', icon: 'gold' };
    if (sales >= 5 && rating >= 4.0) return { name: 'Trusted', color: '#c0c0c0', icon: 'gray' };
    return { name: 'New Collector', color: Colors.muted, icon: 'none' };
  };

  const tier = getTrustTier(profile?.total_sales || 0, profile?.avg_rating || 5.0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, Typography.heroName]}>Profile</Text>
        <View style={styles.headerRight}>
          <Pressable onPress={() => router.push('/settings')} style={styles.iconButton}>
            <Settings color="rgba(255,255,255,0.7)" size={20} />
          </Pressable>
          <Pressable onPress={signOut} style={styles.iconButton}>
            <LogOut color="rgba(255,255,255,0.7)" size={20} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={[Colors.accent]}
          />
        }
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitial}>
                {(profile?.full_name || 'G').charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
          <View style={styles.nameRow}>
            <Text style={[styles.username, Typography.heroPrice]}>{profile?.full_name || 'Guest'}</Text>
            {profile?.is_pro && (
              <View style={styles.proBadge}>
                <Crown color="#FFD700" size={12} fill="#FFD700" />
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
            )}
          </View>
          <View style={styles.tierBadge}>
            <Shield color={getReputationColor(profileStats?.trust_score || 100)} size={14} fill={getReputationColor(profileStats?.trust_score || 100) + '20'} />
            <Text style={[styles.tierText, { color: getReputationColor(profileStats?.trust_score || 100) }]}>
              {profileStats?.rep_level || 'Novice'}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Text style={[styles.statValue, Typography.heroName]}>{profileStats?.trust_score || 100}%</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>Trust</Text>
          </GlassCard>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Text style={[styles.statValue, Typography.heroName]}>{profileStats?.successful_sales || 0}</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>Sales</Text>
          </GlassCard>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Text style={[styles.statValue, Typography.heroName]}>{profile?.avg_rating?.toFixed(1) || '5.0'}</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>Rating</Text>
          </GlassCard>
        </View>

        <View style={styles.portfolioContainer}>
          <Pressable onPress={() => router.push('/portfolio' as any)}>
            <GlassCard layer={3} borderRadius={Radius.grid} style={styles.portfolioCard}>
              <View style={styles.portfolioInfo}>
                <Text style={styles.portfolioLabel}>Collection Value</Text>
                <Text style={[styles.portfolioValue, Typography.heroPrice]}>${(portfolioValue || listingsValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              </View>
              <View style={styles.portfolioIcon}>
                <TrendingUp color="#4488ff" size={32} />
              </View>
            </GlassCard>
          </Pressable>
        </View>

        <View style={styles.onboardingSection}>
          <GlassCard layer={1} borderRadius={Radius.grid} style={styles.onboardingCard}>
            <View style={styles.onboardingHeader}>
              <TrendingUp color="#44ff88" size={18} />
              <Text style={[styles.onboardingTitle, Typography.sectionLabel, { marginLeft: 8 }]}>Seller Hub</Text>
            </View>

            <Pressable
              onPress={() => router.push('/seller/dashboard')}
              style={[styles.connectButton, { backgroundColor: 'rgba(68,255,136,0.1)', borderWidth: 1, borderColor: 'rgba(68,255,136,0.2)' }]}
            >
              <Text style={[styles.connectButtonText, { color: '#44ff88' }]}>Open Seller HQ</Text>
              <ArrowUpRight color="#44ff88" size={16} />
            </Pressable>
          </GlassCard>

          <GlassCard layer={1} borderRadius={Radius.grid} style={[styles.onboardingCard, { marginTop: 12 }]}>
            <View style={styles.onboardingHeader}>
              <Crown color={profile?.is_pro ? "#FFD700" : Colors.muted} size={18} fill={profile?.is_pro ? "#FFD700" : undefined} />
              <Text style={[styles.onboardingTitle, Typography.sectionLabel, { marginLeft: 8 }]}>Pro Subscription</Text>
            </View>

            {profile?.is_pro ? (
              <View style={[styles.onboardedStatus, { backgroundColor: 'rgba(255,215,0,0.1)' }]}>
                <View style={[styles.statusDot, { backgroundColor: '#FFD700' }]} />
                <Text style={[styles.statusText, { color: '#FFD700', fontSize: 13 }]}>RareBird Pro Active</Text>
              </View>
            ) : (
              <Pressable
                onPress={() => router.push('/subscription')}
                style={[styles.connectButton, { backgroundColor: 'rgba(255,215,0,0.1)', borderWidth: 1, borderColor: 'rgba(255,215,0,0.2)' }]}
              >
                <Text style={[styles.connectButtonText, { color: '#FFD700' }]}>Upgrade to Pro (5% Fees)</Text>
                <ChevronRight color="#FFD700" size={16} />
              </Pressable>
            )}
          </GlassCard>

          <GlassCard layer={1} borderRadius={Radius.grid} style={[styles.onboardingCard, { marginTop: 12 }]}>
            <View style={styles.onboardingHeader}>
              <CreditCard color="rgba(255,255,255,0.6)" size={18} />
              <Text style={[styles.onboardingTitle, Typography.sectionLabel, { marginLeft: 8 }]}>Payment Settings</Text>
            </View>

            {profile?.stripe_account_id ? (
              <View style={styles.onboardedStatus}>
                <View style={[styles.statusDot, { backgroundColor: '#44ff44' }]} />
                <Text style={styles.statusText}>Stripe Connected</Text>
              </View>
            ) : (
              <Pressable
                onPress={async () => {
                  setLoading(true);
                  const { error } = await supabase
                    .from('profiles')
                    .update({ stripe_account_id: 'acct_mock_' + Math.random().toString(36).substring(7) })
                    .eq('id', user?.id);
                  if (error) Alert.alert('Error', 'Failed to connect Stripe');
                  // Ideally trigger a profile refresh here
                  setLoading(false);
                }}
                style={styles.connectButton}
              >
                <Text style={styles.connectButtonText}>Connect Stripe to Sell</Text>
                <ChevronRight color="#0c0c0c" size={16} />
              </Pressable>
            )}
          </GlassCard>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, Typography.sectionLabel]}>My Active Listings</Text>
          <Pressable onPress={() => router.push('/listing')}>
            <Text style={styles.viewAll}>View All</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {myListings.filter(l => l.status === 'active').map((item) => (
            <ListingCard
              key={item.id}
              id={item.id}
              name={item.card_name}
              image={item.images[0]}
              condition={item.condition}
              price={item.price}
              marketAvg={item.price}
              set={item.card_set}
              onPress={() => router.push(`/listing/${item.id}`)}
            />
          ))}
          {myListings.length === 0 && (
            <Text style={[styles.emptyText, Typography.metadata]}>You haven't listed any cards yet.</Text>
          )}
        </View>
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
  headerRight: {
    flexDirection: 'row',
    gap: 16,
  },
  iconButton: {
    padding: 8,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    padding: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 16,
  },
  avatarCircle: {
    flex: 1,
    borderRadius: 38,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  avatarInitial: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '600',
  },
  username: {
    color: '#fff',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,215,0,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  proBadgeText: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  tierText: {
    fontSize: 10,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 40,
  },
  statBox: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    color: 'rgba(255,255,255,0.7)', // Increased contrast
  },
  viewAll: {
    color: 'rgba(255,255,255,0.8)', // Increased contrast
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15.5, // 20 - 4.5
  },
  emptyText: {
    color: 'rgba(255,255,255,0.6)',
    marginTop: 20,
    marginLeft: 4.5,
  },
  portfolioContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  portfolioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(68,136,255,0.2)', // Primary accent
  },
  portfolioInfo: {
    gap: 4,
  },
  portfolioLabel: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.8)', // Increased contrast

  },
  portfolioValue: {
    color: '#fff',
  },
  portfolioIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(68,136,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onboardingSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  onboardingCard: {
    padding: 20,
  },
  onboardingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  onboardingTitle: {
    color: 'rgba(255,255,255,0.8)', // Increased contrast
  },
  onboardedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(68,255,68,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  statusText: {
    color: '#44ff44',
    fontSize: 12,
    fontWeight: '600',
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  connectButtonText: {
    color: '#0c0c0c',
    fontSize: 14,
    fontWeight: '600',
  },
});