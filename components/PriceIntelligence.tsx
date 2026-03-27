import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, Radius } from '../constants/theme';
import { GlassCard } from './GlassCard';
import { TrendingDown, TrendingUp, Info } from 'lucide-react-native';

interface PriceIntelligenceProps {
  currentPrice: number;
  marketAvg: number;
  recentSales?: number[];
}

export const PriceIntelligence: React.FC<PriceIntelligenceProps> = ({ 
  currentPrice, 
  marketAvg,
  recentSales = []
}) => {
  const diff = currentPrice - marketAvg;
  const percentDiff = marketAvg > 0 ? (diff / marketAvg) * 100 : 0;
  const isCompetitive = percentDiff <= 5;

  return (
    <GlassCard layer={2} borderRadius={Radius.grid} style={styles.container}>
      <View style={styles.header}>
        <Info color={Colors.muted} size={14} />
        <Text style={[styles.title, Typography.metadata]}>Price Intelligence</Text>
      </View>

      <View style={styles.row}>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, Typography.metadata]}>Market Average</Text>
          <Text style={[styles.statValue, Typography.gridPrice]}>${marketAvg.toFixed(2)}</Text>
        </View>

        <View style={styles.stat}>
          <Text style={[styles.statLabel, Typography.metadata]}>Price Analysis</Text>
          <View style={styles.analysisRow}>
            {percentDiff > 0 ? (
              <TrendingUp color="#ff4444" size={14} />
            ) : (
              <TrendingDown color="#44ff44" size={14} />
            )}
            <Text style={[
              styles.analysisText, 
              { color: percentDiff > 0 ? '#ff4444' : '#44ff44' }
            ]}>
              {Math.abs(percentDiff).toFixed(1)}% {percentDiff > 0 ? 'above' : 'below'}
            </Text>
          </View>
        </View>
      </View>

      {isCompetitive && (
        <View style={styles.tip}>
          <Text style={styles.tipText}>
            This price is highly competitive! Item is 3x more likely to sell within 24 hours.
          </Text>
        </View>
      )}
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    marginVertical: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  title: {
    color: Colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    gap: 4,
  },
  statLabel: {
    color: Colors.muted,
  },
  statValue: {
    color: Colors.primaryText,
  },
  analysisRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  analysisText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tip: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  tipText: {
    color: Colors.secondaryText,
    fontSize: 11,
    lineHeight: 16,
  }
});
