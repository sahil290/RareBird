import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, Plus, Zap } from 'lucide-react-native';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';

export default function SellTabScreen() {
  const router = useRouter();

  const handleStartListing = () => {
    router.push('/listing/create');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, Typography.heroName]}>Sell Cards</Text>
      </View>

      <View style={styles.content}>
        <GlassCard layer={1} borderRadius={Radius.hero} style={styles.heroCard}>
          <View style={styles.iconCircle}>
            <Camera color="#fff" size={32} />
          </View>
          <Text style={[styles.heroTitle, Typography.heroPrice]}>Scan to List</Text>
          <Text style={[styles.heroDesc, Typography.metadata]}>
            List any card in under 30 seconds. Our AI identifies and prices it for you.
          </Text>
          
          <Pressable onPress={handleStartListing} style={styles.button}>
            <Zap color="#0c0c0c" size={18} fill="#0c0c0c" />
            <Text style={styles.buttonText}>Get Started</Text>
          </Pressable>
        </GlassCard>

        <View style={styles.statsRow}>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Text style={[styles.statValue, Typography.heroName]}>8%</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>Commission</Text>
          </GlassCard>
          <GlassCard layer={2} borderRadius={Radius.grid} style={styles.statBox}>
            <Text style={[styles.statValue, Typography.heroName]}>Free</Text>
            <Text style={[styles.statLabel, Typography.metadata]}>Listing</Text>
          </GlassCard>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    color: '#fff',
  },
  content: {
    padding: 20,
    gap: 16,
  },
  heroCard: {
    padding: 32,
    alignItems: 'center',
    textAlign: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  heroTitle: {
    color: '#fff',
    marginBottom: 8,
  },
  heroDesc: {
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 28,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    height: 52,
    paddingHorizontal: 32,
    borderRadius: 26,
    alignItems: 'center',
    gap: 10,
  },
  buttonText: {
    color: '#0c0c0c',
    fontSize: 16,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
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
    color: Colors.muted,
  }
});
