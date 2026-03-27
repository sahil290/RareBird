import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { GlassCard } from './GlassCard';
import { Colors, Typography, Radius } from '../constants/theme';

interface HeroCardProps {
  name: string;
  image: string;
  price: number;
  marketAvg: number;
  set: string;
  onPress?: () => void;
  isLive?: boolean;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  name,
  image,
  price,
  marketAvg,
  set,
  isLive,
  onPress,
}) => {
  const isBelowMarket = price < marketAvg * 0.9;

  return (
    <Pressable onPress={onPress} style={styles.container}>
      <GlassCard layer={1} borderRadius={Radius.hero} style={styles.glass}>
        <View style={styles.backgroundGlow} />
        <View style={styles.content}>
          <View style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.thumbnail} contentFit="contain" />
            <View style={styles.imageShadow} />
          </View>
          
          <View style={styles.info}>
            <View style={styles.headerRow}>
              <Text style={[styles.featuredLabel, Typography.sectionLabel]}>Featured Spotlight</Text>
              {isLive && (
                <View style={[styles.liveBadge, { marginLeft: 8 }]}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              )}
            </View>
            
            <Text style={[styles.name, Typography.heroName, { fontSize: 18 }]}>{name}</Text>
            <Text style={[styles.set, Typography.metadata]}>{set}</Text>
            
            <View style={styles.priceSection}>
              <View>
                <Text style={[styles.price, Typography.heroPrice]}>${price.toFixed(2)}</Text>
                <Text style={[styles.avg, Typography.marketAvg]}>Market Avg: ${marketAvg.toFixed(2)}</Text>
              </View>
              
              {isBelowMarket && (
                <View style={styles.dealBadge}>
                  <Text style={styles.dealBadgeText}>-{Math.round((1 - price/marketAvg) * 100)}%</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </GlassCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
    marginTop: 10,
  },
  glass: {
    padding: 20,
    overflow: 'hidden',
  },
  backgroundGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.03)',
    // We can't do complex gradients here without extra libs, so we keep it simple but effective
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageContainer: {
    position: 'relative',
    width: 80,
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    zIndex: 2,
  },
  imageShadow: {
    position: 'absolute',
    bottom: -5,
    width: '70%',
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    transform: [{ scaleX: 1.2 }],
    // Blur would be nice but we'll use opacity for now
  },
  info: {
    flex: 1,
    marginLeft: 20,
    justifyContent: 'center',
  },
  headerRow: {
    marginBottom: 6,
  },
  featuredLabel: {
    color: '#fff',
    letterSpacing: 2,
    fontSize: 9,
    opacity: 0.5,
  },
  name: {
    color: '#fff',
    fontWeight: '700',
    marginBottom: 2,
  },
  set: {
    color: Colors.muted,
    marginBottom: 12,
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  price: {
    color: '#fff',
    lineHeight: 28,
  },
  avg: {
    color: Colors.muted,
    fontSize: 10,
    marginTop: 2,
  },
  dealBadge: {
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dealBadgeText: {
    color: '#000',
    fontSize: 12,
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
});
