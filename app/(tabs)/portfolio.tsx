import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { TrendingUp, TrendingDown, Package, Plus, Trash2 } from 'lucide-react-native';
import { Colors, Typography, Radius } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { SimpleLineChart } from '../../components/SimpleChart';
import { RareLogo } from '../../components/RareLogo';

export default function PortfolioScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { items, loading, totalValue, dayChange, fetchPortfolio, removeFromPortfolio } = usePortfolioStore();

  useEffect(() => {
    fetchPortfolio();
  }, [fetchPortfolio]);

  const generateGrowthTrend = () => {
    if (!items || items.length === 0) return [0, 0, 0, 0, 0, 0, 0];
    
    // Create 7 data points for a smooth 90-day growth trend
    const points = 7;
    const history = [...Array(points)].map((_, i) => {
      const d = new Date();
      // Calculate date for each point (90 days ago to today)
      d.setDate(d.getDate() - Math.floor((90 / (points - 1)) * (points - 1 - i)));
      d.setHours(23, 59, 59, 999);
      
      return items
        .filter(item => new Date(item.created_at) <= d)
        .reduce((sum, item) => sum + (Number(item.current_price || 0) * (item.quantity || 1)), 0);
    });
    
    // Ensure we don't return all zeros if there's value but all was added today
    if (history.every(v => v === 0) && totalValue > 0) {
      return [0, 0, 0, 0, 0, 0, totalValue];
    }
    
    return history;
  };

  const growthTrend = generateGrowthTrend();
  const isPositive = dayChange >= 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerTitleRow}>
          <RareLogo size={32} />
          <View>
            <Text style={styles.welcomeText}>COLLECTION</Text>
            <Text style={styles.brandLogo}>RAREBIRD</Text>
          </View>
        </View>
        <Pressable onPress={() => router.push('/listing/create')} style={styles.iconButton}>
          <Plus color="#fff" size={24} />
        </Pressable>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchPortfolio} tintColor="#fff" />
        }
      >
        {/* Value Dashboard */}
        <GlassCard layer={1} borderRadius={Radius.hero} style={styles.valueCard}>
          <Text style={[styles.label, Typography.metadata]}>TOTAL COLLECTION VALUE</Text>
          <Text style={[styles.value, Typography.heroPrice]}>${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
          
          <View style={styles.changeRow}>
            {isPositive ? <TrendingUp color="#4ade80" size={16} /> : <TrendingDown color="#f87171" size={16} />}
            <Text style={[styles.changeText, { color: isPositive ? '#4ade80' : '#f87171' }]}>
              {isPositive ? '+' : ''}${Math.abs(dayChange).toFixed(2)}
            </Text>
            <Text style={[styles.label, Typography.metadata, { marginLeft: 8 }]}>TOTAL GAIN/LOSS</Text>
          </View>

          <View style={styles.chartWrapper}>
            <SimpleLineChart 
              data={growthTrend} 
              height={80} 
              color="#4488ff" 
            />
            <Text style={styles.chartLabel}>90-DAY GROWTH</Text>
          </View>
        </GlassCard>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Package color={Colors.accent} size={20} />
            <Text style={[styles.statValue, Typography.gridPrice]}>{items.length}</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>CARDS</Text>
          </GlassCard>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <TrendingUp color="#4ade80" size={20} />
            <Text style={[styles.statValue, Typography.gridPrice]}>
              ${(totalValue / (items.length || 1)).toFixed(2)}
            </Text>
            <Text style={[styles.statLabel, Typography.metadata]}>AVG VALUE</Text>
          </GlassCard>
        </View>

        {/* Item List */}
        <Text style={[styles.sectionTitle, Typography.sectionLabel]}>MY CARDS</Text>
        
        {items.map((item) => (
          <GlassCard key={item.id} layer={2} borderRadius={Radius.list} style={styles.itemCard}>
            <Image 
              source={{ uri: item.image_url }} 
              style={styles.itemThumb}
              contentFit="cover"
            />
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={1}>{item.card_name}</Text>
              <Text style={styles.itemSet}>{item.card_set} • {item.condition}</Text>
            </View>
            <View style={styles.itemMeta}>
              <Text style={styles.itemPrice}>${item.current_price?.toFixed(2)}</Text>
              <Pressable onPress={() => removeFromPortfolio(item.id)} style={styles.deleteButton}>
                <Trash2 color="rgba(255,255,255,0.2)" size={16} />
              </Pressable>
            </View>
          </GlassCard>
        ))}

        {items.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Your collection is empty.</Text>
            <Pressable style={styles.createButton} onPress={() => router.push('/')}>
              <Text style={styles.createButtonText}>Browse Marketplace</Text>
            </Pressable>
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
    paddingBottom: 100,
  },
  valueCard: {
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  label: {
    color: Colors.muted,
    marginBottom: 8,
  },
  chartWrapper: {
    width: '100%',
    marginTop: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  chartLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: 1,
  },
  value: {
    color: '#fff',
    fontSize: 32,
    marginBottom: 12,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  changeText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  statBox: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    color: '#fff',
    marginTop: 8,
    marginBottom: 2,
  },
  statLabel: {
    color: Colors.muted,
  },
  sectionTitle: {
    color: Colors.sectionLabel,
    marginBottom: 16,
  },
  itemCard: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  itemThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 16,
  },
  itemName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemSet: {
    color: Colors.muted,
    fontSize: 12,
  },
  itemMeta: {
    alignItems: 'flex-end',
  },
  itemPrice: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  deleteButton: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyText: {
    color: Colors.muted,
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  createButtonText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
});
