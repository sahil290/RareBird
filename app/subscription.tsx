import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ScrollView, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';
import { GlassCard } from '../components/GlassCard';
import { Check, Crown, Zap, Shield, ArrowRight } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

export default function SubscriptionScreen() {
  const router = useRouter();
  const { user, fetchProfile } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const handleSubscription = async (isPro: boolean) => {
    if (!user) return;
    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_pro: isPro,
          subscription_checked: true,
        })
        .eq('id', user.id);

      if (!error) {
        await fetchProfile();
        router.replace('/(tabs)');
      } else {
        throw error;
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update subscription');
      setLoading(false);
    }
  };

  const perks = [
    { icon: Zap, text: 'Reduced Selling Fees (8% → 5%)', color: '#FFD700' },
    { icon: Crown, text: 'Verified Collector Badge', color: '#4488FF' },
    { icon: Shield, text: 'Priority Dispute Resolution', color: '#44FF44' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
          <View style={styles.crownContainer}>
            <Crown color="#FFD700" size={32} />
          </View>
          <Text style={[styles.title, Typography.heroName, { fontSize: 28 }]}>RareBird Pro</Text>
          <Text style={[styles.subtitle, Typography.metadata, { fontSize: 14 }]}>
            Elevate your collection. Trade like a professional.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(600)}>
          <GlassCard layer={1} borderRadius={Radius.hero} style={styles.proCard}>
            <View style={styles.priceContainer}>
              <Text style={styles.price}>$9.99</Text>
              <Text style={styles.period}>/mo</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.perksList}>
              {perks.map((perk, index) => (
                <View key={index} style={styles.perkRow}>
                  <View style={[styles.perkIcon, { backgroundColor: `${perk.color}15` }]}>
                    <perk.icon color={perk.color} size={16} />
                  </View>
                  <Text style={styles.perkText} numberOfLines={1} ellipsizeMode="tail">
                    {perk.text}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable 
              style={({ pressed }) => [
                styles.subscribeButton,
                { opacity: pressed || loading ? 0.9 : 1 }
              ]}
              onPress={() => handleSubscription(true)}
              disabled={loading}
            >
              <Text style={styles.subscribeText}>Subscribe Now</Text>
              <ArrowRight color="#000" size={18} />
            </Pressable>
          </GlassCard>
        </Animated.View>
      </ScrollView>

      <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.footer}>
        <Pressable 
          style={styles.skipButton}
          onPress={() => handleSubscription(false)}
          disabled={loading}
        >
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
        <Text style={styles.footerText}>
          You can always upgrade later in your profile settings.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  crownContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },
  proCard: {
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    marginBottom: 24,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 20,
  },
  price: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '700',
  },
  period: {
    color: Colors.secondaryText,
    fontSize: 16,
    marginLeft: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  perksList: {
    gap: 16,
    marginBottom: 32,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  perkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkText: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.9,
    flex: 1,
  },
  subscribeButton: {
    backgroundColor: '#fff',
    height: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  subscribeText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    padding: 24,
    paddingBottom: 48,
    backgroundColor: Colors.canvas,
  },
  skipButton: {
    alignItems: 'center',
    marginBottom: 12,
  },
  skipText: {
    color: Colors.secondaryText,
    fontSize: 15,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  footerText: {
    color: Colors.muted,
    textAlign: 'center',
    fontSize: 12,
  },
});
