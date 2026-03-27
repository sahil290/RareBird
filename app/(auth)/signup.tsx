import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
import { GlassCard } from '../../components/GlassCard';

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSignup = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: {
          username: email.split('@')[0], // Temporary username
        }
      }
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setNeedsConfirmation(true);
      setLoading(false);
    }
  };

  if (needsConfirmation) {
    return (
      <View style={styles.container}>
        <View style={styles.inner}>
          <GlassCard layer={1} borderRadius={Radius.hero} style={styles.confirmCard}>
            <View style={styles.successIcon}>
              <Mail color="#fff" size={40} />
            </View>
            <Text style={[styles.title, Typography.heroPrice]}>Check Your Email</Text>
            <Text style={[styles.desc, Typography.metadata]}>
              We've sent a verification link to {email}. Please confirm your email to continue.
            </Text>
            
            <Pressable 
              onPress={() => router.replace('/login')} 
              style={styles.button}
            >
              <ArrowLeft color="#0c0c0c" size={18} />
              <Text style={styles.buttonText}>Back to Login</Text>
            </Pressable>
          </GlassCard>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <View style={styles.inner}>
        <Text style={[styles.logo, Typography.logo]}>RAREBIRD</Text>
        
        <GlassCard layer={1} borderRadius={Radius.hero} style={styles.card}>
          <Text style={[styles.title, Typography.heroName]}>Create Account</Text>
          
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          <Pressable 
            onPress={handleSignup} 
            disabled={loading}
            style={({ pressed }) => [
              styles.button,
              { opacity: pressed || loading ? 0.8 : 1 }
            ]}
          >
            <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Sign Up'}</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/login')} style={styles.link}>
            <Text style={styles.linkText}>Already have an account? Sign in</Text>
          </Pressable>
        </GlassCard>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  inner: {
    flex: 1,
    padding: Spacing.screen,
    justifyContent: 'center',
  },
  logo: {
    color: Colors.primaryText,
    textAlign: 'center',
    marginBottom: 40,
    letterSpacing: 4,
  },
  card: {
    padding: 24,
  },
  confirmCard: {
    padding: 40,
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    color: Colors.primaryText,
    marginBottom: 12,
    textAlign: 'center',
  },
  desc: {
    color: Colors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  inputGroup: {
    gap: 12,
    marginBottom: 20,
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
  button: {
    backgroundColor: '#ffffff',
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
    width: '100%',
  },
  buttonText: {
    color: '#0c0c0c',
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff4444',
    fontSize: 12,
    marginBottom: 10,
    textAlign: 'center',
  },
  link: {
    marginTop: 20,
    alignItems: 'center',
  },
  linkText: {
    color: Colors.secondaryText,
    fontSize: 13,
  }
});
