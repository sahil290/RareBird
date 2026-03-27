import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Shield, ShieldCheck, Bird, CheckCircle } from 'lucide-react-native';
import { Colors, Typography } from '../constants/theme';

interface TrustBadgeProps {
  sales: number;
  rating: number;
  verified?: boolean;
  size?: number;
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({ sales, rating, verified, size = 14 }) => {
  if (verified) {
    return (
      <View style={styles.container}>
        <CheckCircle color="#fff" size={size} />
        <Text style={[styles.text, { color: '#fff' }]}>Verified</Text>
      </View>
    );
  }

  if (sales >= 25 && rating >= 4.5) {
    return (
      <View style={styles.container}>
        <Bird color="#ffd700" size={size} />
        <Text style={[styles.text, { color: '#ffd700' }]}>Top Seller</Text>
      </View>
    );
  }

  if (sales >= 5 && rating >= 4.0) {
    return (
      <View style={styles.container}>
        <Bird color="#c0c0c0" size={size} />
        <Text style={[styles.text, { color: '#c0c0c0' }]}>Trusted</Text>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  text: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
  }
});
