import { Image } from 'expo-image';
import { ArrowUpRight, Plus, Shield, Tag, TrendingUp } from 'lucide-react-native';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Typography } from '../constants/theme';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { useReputationStore } from '../store/useReputationStore';
import { GlassCard } from './GlassCard';
import { TrustBadge } from './TrustBadge';

interface ListingCardProps {
  id: string;
  name: string;
  image: string;
  condition: string;
  price: number;
  marketAvg: number;
  set: string;
  onPress: () => void;
  variant?: 'grid' | 'list' | 'featured';
  isLive?: boolean;
  fullWidth?: boolean;
}

export const ListingCard: React.FC<ListingCardProps> = ({
  id,
  name,
  image,
  condition,
  price,
  marketAvg,
  set,
  onPress,
  variant = 'grid',
  isLive = false,
  fullWidth = false,
}) => {
  const isBelowMarket = price < marketAvg * 0.9;
  const { addToPortfolio } = usePortfolioStore();
  const { getReputationColor } = useReputationStore();

  const handleAddToPortfolio = async () => {
    try {
      await addToPortfolio({
        card_id: id,
        card_name: name,
        card_set: set,
        image_url: image,
        purchase_price: price,
        condition: condition,
        quantity: 1,
      });
      Alert.alert('Success', 'Added to your portfolio!');
    } catch {
      Alert.alert('Error', 'Failed to add to portfolio');
    }
  };

  if (variant === 'list') {
    return (
      <Pressable onPress={onPress}>
        <GlassCard layer={2} borderRadius={Radius.list} style={styles.listContainer}>
          <Image source={{ uri: image }} style={styles.listImage} contentFit="contain" />
          <View style={styles.listInfo}>
            <Text style={[styles.name, Typography.gridName]}>{name}</Text>
            <Text style={[styles.metadata, Typography.metadata]}>{set} • {condition}</Text>
            <View style={styles.priceRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.price, Typography.heroPrice, { fontSize: 16 }]}>${price.toFixed(2)}</Text>
                {isBelowMarket && <Text style={styles.dealTag}>Deal</Text>}
              </View>
              <Pressable onPress={handleAddToPortfolio} style={styles.listPortfolioButton}>
                <Plus color="#fff" size={16} />
              </Pressable>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    );
  }

  if (variant === 'featured') {
    return (
      <Pressable onPress={onPress} style={styles.featuredWrapper}>
        <GlassCard layer={1} borderRadius={Radius.card} style={styles.featuredRowContainer}>
          <View style={styles.featuredImageSectionRow}>
            <Image source={{ uri: image }} style={styles.featuredImageRow} contentFit="contain" />
            <View style={styles.featuredOverlayRow}>
              {isBelowMarket && (
                <View style={styles.featuredBadgeSmall}>
                  <Tag color="#44ff44" size={10} />
                  <Text style={styles.featuredBadgeTextSmall}>DEAL</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.featuredContentRow}>
            <View style={styles.featuredTopRow}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.featuredNameRow}>{name}</Text>
                <Text numberOfLines={1} style={styles.featuredSetRow}>{set}</Text>
              </View>
            </View>

            <View style={styles.featuredStatsVertical}>
              <View style={styles.statItemRow}>
                <Shield color="#4488ff" size={14} fill="rgba(68,136,255,0.1)" />
                <Text style={styles.statLabelSmall}>{condition}</Text>
              </View>
              <View style={styles.statItemRow}>
                <TrendingUp color="#ffd700" size={14} />
                <Text style={styles.statLabelSmall}>Trending</Text>
              </View>
            </View>

            <View style={styles.featuredFooterRow}>
              <View>
                <Text style={styles.featuredPriceRow}>${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={handleAddToPortfolio} style={styles.featuredPortfolioButton}>
                  <Plus color="#fff" size={18} />
                </Pressable>
                <View style={styles.featuredActionSmall}>
                  <ArrowUpRight color="#0c0c0c" size={16} />
                </View>
              </View>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={[styles.gridWrapper, fullWidth && { width: '100%' }]}>
      <GlassCard layer={3} borderRadius={Radius.grid} style={styles.gridContainer}>
        <View style={styles.imageWrapper}>
          <View style={styles.imageBackground} />
          <Image source={{ uri: image }} style={styles.gridImage} contentFit="contain" />
          <View style={styles.imageOverlay} />
          <View style={styles.cardBadgeContainer}>
            {price > 200 && (
              <View style={[styles.cardBadge, { backgroundColor: 'rgba(255,215,0,0.2)' }]}>
                <Shield color="#ffd700" size={10} />
                <Text style={[styles.cardBadgeText, { color: '#ffd700' }]}>HIGH VALUE</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.gridInfo}>
          <Text numberOfLines={1} style={[styles.name, Typography.gridName]}>{name}</Text>
          <View style={styles.metaRow}>
            {isLive ? (
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            ) : (
              <Text style={[styles.metadata, Typography.metadata]}>{condition}</Text>
            )}
            <TrustBadge sales={10} rating={4.9} size={10} />
          </View>
          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.price, Typography.heroPrice, { fontSize: 15 }]}>${price.toFixed(2)}</Text>
              <Text style={[styles.marketInfo, Typography.marketAvg]}>Avg: ${marketAvg.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isBelowMarket && (
                <View style={styles.miniDealTag}>
                  <Text style={styles.miniDealText}>DEAL</Text>
                </View>
              )}
              <Pressable onPress={handleAddToPortfolio} style={styles.gridPortfolioButton}>
                <Plus color="#fff" size={14} />
              </Pressable>
            </View>
          </View>
        </View>
      </GlassCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  gridWrapper: {
    width: '50%',
    padding: 6, // Increased spacing for more "air"
  },
  gridContainer: {
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.02)', // Subtle fill
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 1,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.03)',
    margin: 10,
    borderRadius: 8,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)', // "Shelf" effect
  },
  gridImage: {
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  gridInfo: {
    padding: 12,
    paddingTop: 8,
  },
  name: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  metadata: {
    color: Colors.muted,
    fontSize: 10,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  price: {
    color: '#fff',
    fontWeight: '700',
  },
  marketInfo: {
    fontSize: 9,
    marginTop: 1,
    opacity: 0.4,
  },
  miniDealTag: {
    backgroundColor: 'rgba(68, 255, 68, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: 'rgba(68, 255, 68, 0.3)',
  },
  miniDealText: {
    color: '#44ff44',
    fontSize: 8,
    fontWeight: '800',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  liveDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ff4444',
  },
  liveText: {
    color: '#ff4444',
    fontSize: 8,
    fontWeight: '800',
  },
  listContainer: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 12,
  },
  listImage: {
    width: 65,
    height: 90,
    borderRadius: 6,
  },
  listInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  dealTag: {
    color: '#44ff44',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginLeft: 8,
  },
  featuredWrapper: {
    width: '100%',
    paddingVertical: 10,
  },
  // Featured Row Variant Styles
  featuredRowContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.02)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  featuredImageSectionRow: {
    width: '38%',
    height: 180,
    backgroundColor: 'rgba(255,255,255,0.01)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.05)',
  },
  featuredImageRow: {
    width: '100%',
    height: '100%',
  },
  featuredOverlayRow: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  featuredBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(68, 255, 68, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(68, 255, 68, 0.2)',
  },
  featuredBadgeTextSmall: {
    color: '#44ff44',
    fontSize: 8,
    fontWeight: '800',
  },
  featuredContentRow: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  featuredTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  featuredNameRow: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  featuredSetRow: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 1,
  },
  featuredStatsVertical: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  statItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statLabelSmall: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '600',
  },
  featuredFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  featuredPriceRow: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  featuredActionSmall: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridPortfolioButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  listPortfolioButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  featuredPortfolioButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cardBadgeContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    gap: 6,
  },
  cardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backdropFilter: 'blur(10px)',
  },
  cardBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});

