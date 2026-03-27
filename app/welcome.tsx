import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { 
  FadeIn, 
  FadeOut, 
  SlideInRight, 
  SlideOutLeft,
  useAnimatedStyle,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';
import { GlassCard } from '../components/GlassCard';
import { ChevronRight, Sparkles, ShieldCheck, Users } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    title: 'Discover Rare Gems',
    description: 'Access the world\'s most exclusive Pokémon card marketplace. Real-time pricing at your fingertips.',
    icon: Sparkles,
    color: '#FFD700',
  },
  {
    title: 'Trade with Confidence',
    description: 'Every transaction is protected. Authenticity guaranteed on every high-value slab.',
    icon: ShieldCheck,
    color: '#44FF44',
  },
  {
    title: 'Local Community',
    description: 'Connect with collectors nearby. Trade, chat, and grow your collection together.',
    icon: Users,
    color: '#4488FF',
  },
];

export default function WelcomeScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      router.push('/login');
    }
  };

  const Slide = SLIDES[currentSlide];
  const Icon = Slide.icon;

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Animated.View 
          key={currentSlide}
          entering={SlideInRight.duration(500)}
          exiting={SlideOutLeft.duration(500)}
          style={styles.slide}
        >
          <View style={[styles.iconContainer, { backgroundColor: `${Slide.color}15` }]}>
            <Icon color={Slide.color} size={64} strokeWidth={1.5} />
          </View>
          
          <Text style={[styles.title, Typography.heroName, { fontSize: 28 }]}>
            {Slide.title}
          </Text>
          <Text style={[styles.description, Typography.metadata, { fontSize: 16, opacity: 0.6 }]}>
            {Slide.description}
          </Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {SLIDES.map((_, i) => (
            <View 
              key={i} 
              style={[
                styles.dot, 
                { backgroundColor: i === currentSlide ? '#fff' : 'rgba(255,255,255,0.2)' },
                i === currentSlide && { width: 24 }
              ]} 
            />
          ))}
        </View>

        <Pressable 
          onPress={handleNext}
          style={({ pressed }) => [
            styles.button,
            { opacity: pressed ? 0.9 : 1 }
          ]}
        >
          <GlassCard layer={1} borderRadius={Radius.pill} style={styles.buttonInner}>
            <Text style={styles.buttonText}>
              {currentSlide === SLIDES.length - 1 ? 'Get Started' : 'Next'}
            </Text>
            <ChevronRight color="#fff" size={20} />
          </GlassCard>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  slide: {
    alignItems: 'center',
    width: width - 80,
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 48,
  },
  title: {
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 34,
  },
  description: {
    color: '#fff',
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingBottom: 60,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 40,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  button: {
    width: '100%',
  },
  buttonInner: {
    flexDirection: 'row',
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
