import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { Colors } from '../constants/theme';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const { setAuth, user, profile, loading, initialized } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuth(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!initialized || loading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';
    const inWelcome = segments[0] === 'welcome';
    const inSubscription = segments[0] === 'subscription';

    if (!user && !inAuthGroup && !inWelcome) {
      router.replace('/welcome');
    } else if (user) {
      const isProfileIncomplete = !profile?.username || !profile?.full_name;
      const needsSubscriptionCheck = profile && !profile.subscription_checked;
      
      if (isProfileIncomplete && !inOnboarding) {
        router.replace('/onboarding');
      } else if (!isProfileIncomplete && needsSubscriptionCheck && !inSubscription) {
        router.replace('/subscription');
      } else if (!isProfileIncomplete && !needsSubscriptionCheck && (inAuthGroup || inOnboarding || inWelcome || inSubscription)) {
        router.replace('/(tabs)');
      }
    }
  }, [user, profile, segments, loading]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
