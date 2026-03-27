import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';

export default function OnboardingScreen() {
  const router = useRouter();
  const { user, fetchProfile } = useAuthStore();
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    if (!user) return;
    setLoading(true);
    
    const { error } = await supabase
      .from('profiles')
      .update({
        username,
        full_name: fullName,
        bio,
      })
      .eq('id', user.id);

    if (!error) {
      await fetchProfile();
      router.replace('/(tabs)');
    } else {
      console.error(error);
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>
      <Text style={[styles.title, Typography.heroName]}>Set Up Your Profile</Text>
      <Text style={[styles.subtitle, Typography.metadata]}>Choose how you'll appear to other collectors.</Text>

      <GlassCard layer={1} borderRadius={Radius.hero} style={styles.card}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Ash Ketchum"
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={fullName}
            onChangeText={setFullName}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            placeholder="collect_king_99"
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={username}
            onChangeText={setUsername}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Bio (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Pokemon master since '99..."
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={4}
          />
        </View>

        <Pressable 
          onPress={handleComplete} 
          disabled={loading || !username || !fullName}
          style={({ pressed }) => [
            styles.button,
            { opacity: pressed || loading || !username || !fullName ? 0.8 : 1 }
          ]}
        >
          <Text style={styles.buttonText}>{loading ? 'Saving...' : 'Get Started'}</Text>
        </Pressable>
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  inner: {
    padding: Spacing.screen,
    paddingTop: 100,
  },
  title: {
    color: Colors.primaryText,
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.secondaryText,
    marginBottom: 32,
  },
  card: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: Colors.secondaryText,
    fontSize: 12,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 16,
    color: Colors.primaryText,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#ffffff',
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#0c0c0c',
    fontSize: 15,
    fontWeight: '500',
  },
});
