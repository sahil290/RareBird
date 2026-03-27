import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, User, Bell, Shield, CircleHelp, Info, LogOut } from 'lucide-react-native';
import { Colors, Typography, Spacing, Radius } from '../constants/theme';
import { GlassCard } from '../components/GlassCard';
import { useAuthStore } from '../store/useAuthStore';

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, user, profile } = useAuthStore();
  const [pushEnabled, setPushEnabled] = React.useState(true);
  const [alertConfig, setAlertConfig] = React.useState<{ title: string; message: string; visible: boolean }>({
    title: '',
    message: '',
    visible: false
  });

  const showModernAlert = (title: string, message: string) => {
    setAlertConfig({ title, message, visible: true });
  };

  const settingsOptions = [
    { 
      icon: User, 
      label: 'Account', 
      description: user?.email || 'Personal information, email',
      onPress: () => showModernAlert(
        'Account Details', 
        `Email: ${user?.email}\nMember Since: ${new Date(user?.created_at || Date.now()).toLocaleDateString()}\nStatus: ${profile?.is_pro ? 'Pro Member' : 'Standard'}`
      )
    },
    { 
      icon: Bell, 
      label: 'Notifications', 
      description: `Push: ${pushEnabled ? 'On' : 'Off'}, Email: On`,
      onPress: () => {
        const newState = !pushEnabled;
        setPushEnabled(newState);
        showModernAlert('Notifications', `Push notifications ${newState ? 'enabled' : 'disabled'}.`);
      }
    },
    { 
      icon: Shield, 
      label: 'Privacy & Security', 
      description: 'Two-factor authentication',
      onPress: () => showModernAlert('Privacy & Security', 'Two-factor authentication and data privacy settings are being finalized for your region.')
    },
    { 
      icon: CircleHelp, 
      label: 'Support', 
      description: 'Help center, contact us',
      onPress: () => showModernAlert('RareBird Support', 'Need help? Contact us at support@rarebird.market or visit our help center at rarebird.market/help')
    },
    { 
      icon: Info, 
      label: 'About', 
      description: 'Version 1.2.4, Terms of Service',
      onPress: () => showModernAlert('About RareBird', 'RareBird Marketplace v1.2.4\n\nBuilt for high-end TCG collectors.\n\n© 2026 RareBird Inc.')
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, Typography.sectionLabel]}>General</Text>
          {settingsOptions.map((option, index) => (
            <GlassCard key={index} layer={2} borderRadius={Radius.grid} style={styles.optionCard}>
              <Pressable 
                onPress={option.onPress}
                style={styles.optionPressable}
                android_ripple={{ color: 'rgba(255,255,255,0.1)' }}
              >
                <View style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                  <option.icon color="rgba(255,255,255,0.7)" size={20} />
                </View>
                <View style={styles.optionText}>
                  <Text style={[styles.optionLabel, Typography.heroName, { fontSize: 16 }]}>{option.label}</Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                </View>
              </Pressable>
            </GlassCard>
          ))}
        </View>

        <View style={styles.section}>
          <Pressable onPress={signOut} style={styles.signOutButton}>
            <LogOut color="#ff4444" size={20} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Modern Alert Modal */}
      <Modal
        visible={alertConfig.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setAlertConfig({ ...alertConfig, visible: false })}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBlur} onPress={() => setAlertConfig({ ...alertConfig, visible: false })} />
          <View style={[styles.modalContent, { backgroundColor: '#0c0c0c', borderRadius: Radius.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }]}>
            <Text style={styles.modalTitle}>{alertConfig.title}</Text>
            <Text style={styles.modalMessage}>{alertConfig.message}</Text>
            <Pressable 
              style={styles.modalButton} 
              onPress={() => setAlertConfig({ ...alertConfig, visible: false })}
            >
              <Text style={styles.modalButtonText}>Dismiss</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    color: '#fff',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    color: 'rgba(255,255,255,0.7)', // Increased contrast
    marginBottom: 16,
    marginLeft: 4,
  },
  optionCard: {
    marginBottom: 12,
    padding: 0,
    overflow: 'hidden',
  },
  optionPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionText: {
    flex: 1,
  },
  optionLabel: {
    color: '#fff',
    marginBottom: 2,
  },
  optionDescription: {
    color: 'rgba(255,255,255,0.6)', // Increased contrast
    fontSize: 13,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
    borderRadius: Radius.grid,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.2)',
  },
  signOutText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBlur: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    width: '100%',
    maxWidth: 320,
    padding: 24,
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButton: {
    width: '100%',
    backgroundColor: '#fff',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '700',
  },
});
