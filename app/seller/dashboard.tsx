import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, TrendingUp, Package, DollarSign, Star, PieChart, ArrowUpRight, Clock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { SimpleLineChart } from '../../components/SimpleChart';
import { RareLogo } from '../../components/RareLogo';

const { width } = Dimensions.get('window');

export default function SellerDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  
  const [stats, setStats] = useState({
    totalEarnings: 0,
    activeListings: 0,
    pendingShipments: 0,
    completedSales: 0,
    weeklyTrend: [0, 0, 0, 0, 0, 0, 0]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchSellerStats();
  }, [user]);

  const fetchSellerStats = async () => {
    setLoading(true);
    try {
      // 1. Fetch Orders for calculations and trend
      const { data: salesData } = await supabase
        .from('orders')
        .select('final_price, status, created_at')
        .eq('seller_id', user?.id)
        .order('created_at', { ascending: true });

      const fee = profile?.is_pro ? 0.05 : 0.08;
      
      // Calculate total earnings (completed)
      const totalEarnings = (salesData || [])
        .filter(o => o.status === 'delivered' || o.status === 'completed' || o.status === 'paid')
        .reduce((sum, o) => sum + (Number(o.final_price) * (1 - fee)), 0);

      const finished = (salesData || []).filter(o => o.status === 'completed').length;
      const pending = (salesData || []).filter(o => o.status === 'paid' || o.status === 'shipped').length;

      // ... (rest of trend logic remains similar)
      const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        d.setHours(0, 0, 0, 0);
        return d;
      });

      const trendData = last7Days.map(day => {
        const dayEnd = new Date(day);
        dayEnd.setHours(23, 59, 59, 999);
        
        return (salesData || [])
          .filter(o => {
            const orderDate = new Date(o.created_at);
            return orderDate >= day && orderDate <= dayEnd && 
                   (o.status === 'delivered' || o.status === 'completed' || o.status === 'paid');
          })
          .reduce((sum, o) => sum + (Number(o.final_price) * (1 - fee)), 0);
      });

      // 2. Fetch Active Listings count
      const { count: activeCount } = await supabase
        .from('listings')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', user?.id)
        .eq('status', 'active');

      setStats({
        totalEarnings,
        activeListings: activeCount || 0,
        pendingShipments: pending || 0,
        completedSales: finished || 0,
        weeklyTrend: trendData
      });
    } catch (err) {
      console.error('Error fetching seller stats:', err);
    }
    setLoading(false);
  };

  const MetricCard = ({ title, value, icon: Icon, color, trend }: any) => (
    <GlassCard layer={2} borderRadius={Radius.card} style={styles.metricCard}>
      <View style={styles.metricHeader}>
        <View style={[styles.iconBox, { backgroundColor: `${color}15` }]}>
          <Icon color={color} size={20} />
        </View>
        {trend && (
          <View style={styles.trendBox}>
            <ArrowUpRight color="#44ff44" size={12} />
            <Text style={styles.trendText}>{trend}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.metricValue, Typography.heroPrice]}>{value}</Text>
      <Text style={[styles.metricTitle, Typography.metadata]}>{title}</Text>
    </GlassCard>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <View style={styles.headerTitleRow}>
          <RareLogo size={32} />
          <View>
            <Text style={styles.welcomeText}>SELLER HQ</Text>
            <Text style={styles.brandLogo}>RAREBIRD</Text>
          </View>
        </View>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Earnings Overview */}
        <GlassCard layer={3} borderRadius={Radius.hero} style={styles.mainEarnings}>
          <View style={styles.earningsInfo}>
            <Text style={[styles.label, Typography.metadata]}>TOTAL EARNINGS</Text>
            <Text style={[styles.earningsValue, Typography.heroPrice, { fontSize: 36 }]}>
              ${stats.totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </Text>
            <View style={styles.payoutStatus}>
              <Clock color="#4488ff" size={14} />
              <Text style={styles.payoutText}>Next payout in 2 days</Text>
            </View>
          </View>
          <View style={styles.earningsIcon}>
            <TrendingUp color="#44ff44" size={40} />
          </View>
        </GlassCard>

        {/* Stats Grid */}
        <View style={styles.grid}>
          <MetricCard 
            title="Active Listings" 
            value={stats.activeListings} 
            icon={Package} 
            color="#fff" 
            trend="+2 this week"
          />
          <MetricCard 
            title="Pending Ship" 
            value={stats.pendingShipments} 
            icon={Clock} 
            color="#ffaa44" 
          />
          <MetricCard 
            title="Avg Rating" 
            value={(profile?.avg_rating || 5.0).toFixed(1)} 
            icon={Star} 
            color="#ffd700" 
          />
          <MetricCard 
            title="Total Sales" 
            value={profile?.total_sales || 0} 
            icon={DollarSign} 
            color="#44ff88" 
          />
        </View>

        {/* Action Items */}
        <Text style={[styles.sectionTitle, Typography.sectionLabel]}>PENDING ACTIONS</Text>
        
        {stats.pendingShipments > 0 ? (
          <Pressable onPress={() => router.push('/inbox')}>
            <GlassCard layer={1} borderRadius={Radius.card} style={styles.actionItem}>
              <View style={styles.actionIcon}>
                <Package color="#ffaa44" size={20} />
              </View>
              <View style={styles.actionContent}>
                <Text style={[styles.actionText, Typography.gridName]}>
                  {stats.pendingShipments} Orders ready to ship
                </Text>
                <Text style={[styles.actionSubtext, Typography.metadata]}>
                  Ship within 48h to maintain your "Top Seller" status.
                </Text>
              </View>
              <ChevronLeft color="rgba(255,255,255,0.2)" size={20} style={{ transform: [{ rotate: '180deg' }] }} />
            </GlassCard>
          </Pressable>
        ) : (
          <View style={styles.emptyActions}>
            <Text style={styles.emptyText}>All caught up! No pending shipments.</Text>
          </View>
        )}

        {/* Sales Chart */}
        <Text style={[styles.sectionTitle, Typography.sectionLabel, { marginTop: 32 }]}>MONTHLY PERFORMANCE</Text>
        <GlassCard layer={1} borderRadius={Radius.card} style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartValue}>${stats.totalEarnings.toFixed(2)}</Text>
              <Text style={styles.chartSubtitle}>Gross Revenue (7d)</Text>
            </View>
            <View style={styles.trendIndicator}>
              <ArrowUpRight color="#44ff44" size={14} />
              <Text style={styles.trendPercent}>+12.5%</Text>
            </View>
          </View>
          <SimpleLineChart data={stats.weeklyTrend} height={120} color="#44ff88" />
        </GlassCard>

        {/* Pro Savings */}
        <Pressable onPress={() => router.push('/subscription')}>
          <GlassCard layer={3} borderRadius={Radius.card} style={styles.savingsCard}>
            <View style={styles.savingsIcon}>
              <Star color="#ffd700" size={20} fill="#ffd700" />
            </View>
            <View style={styles.savingsContent}>
              <Text style={[styles.savingsTitle, Typography.gridName]}>PRO Member Savings</Text>
              <Text style={[styles.savingsAmount, Typography.heroPrice]}>
                ${(stats.totalEarnings * 0.03).toFixed(2)} saved
              </Text>
              <Text style={styles.savingsDesc}>You're paying 5% instead of 8% fees.</Text>
            </View>
          </GlassCard>
        </Pressable>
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
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    color: '#fff',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    fontWeight: '500',
    marginBottom: 0,
    letterSpacing: 1.5,
  },
  brandLogo: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 60,
  },
  mainEarnings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(68,255,100,0.1)',
  },
  earningsInfo: {
    flex: 1,
  },
  label: {
    letterSpacing: 1.5,
    opacity: 0.5,
    marginBottom: 4,
  },
  earningsValue: {
    color: '#fff',
    marginBottom: 12,
  },
  payoutStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  payoutText: {
    color: '#4488ff',
    fontSize: 12,
    fontWeight: '500',
  },
  earningsIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(68,255,100,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  metricCard: {
    width: (width - 52) / 2, // 20*2 padding + 12 gap
    padding: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(68,255,100,0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  trendText: {
    color: '#44ff44',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 2,
  },
  metricValue: {
    color: '#fff',
    fontSize: 20,
    marginBottom: 2,
  },
  metricTitle: {
    color: Colors.muted,
  },
  sectionTitle: {
    marginBottom: 16,
    marginLeft: 4,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,170,68,0.1)',
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255,170,68,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionText: {
    color: '#fff',
    marginBottom: 2,
  },
  actionSubtext: {
    color: Colors.muted,
    fontSize: 11,
  },
  emptyActions: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: Radius.card,
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 13,
  },
  chartCard: {
    padding: 20,
    marginBottom: 24,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  chartValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  chartSubtitle: {
    color: Colors.muted,
    fontSize: 12,
  },
  trendIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(68,255,100,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  trendPercent: {
    color: '#44ff44',
    fontSize: 12,
    fontWeight: '700',
  },
  savingsCard: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: 'rgba(255,215,0,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
    marginTop: 12,
  },
  savingsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,215,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  savingsContent: {
    flex: 1,
  },
  savingsTitle: {
    color: '#ffd700',
    marginBottom: 4,
  },
  savingsAmount: {
    color: '#fff',
    fontSize: 22,
    marginBottom: 4,
  },
  savingsDesc: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
  },
});
