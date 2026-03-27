import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, Zap } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';
import { Colors, Radius, Typography } from '../constants/theme';
import { GlassCard } from './GlassCard';

interface CardScannerProps {
  onScan: (cardData: any) => void;
  onClose: () => void;
}

export const CardScanner: React.FC<CardScannerProps> = ({ onScan, onClose }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const scanLinePos = useSharedValue(0);

  useEffect(() => {
    scanLinePos.value = withRepeat(
      withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const lineStyle = useAnimatedStyle(() => ({
    top: interpolate(scanLinePos.value, [0, 1], [0, 350]),
  }));

  const simulateScan = async (id: string, name: string) => {
    setScanning(true);
    // Artificial delay to make it feel like AI is working
    await new Promise(resolve => setTimeout(resolve, 1200));
    onScan({ id, name });
    setScanning(false);
  };

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ color: '#fff' }}>Camera access is required</Text>
        <Pressable onPress={requestPermission} style={styles.button}>
          <Text>Grant Permission</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
      />

      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.iconButton}>
            <X color="#fff" size={24} />
          </Pressable>
          <View style={styles.iconButton}>
            <Zap color="#fff" size={20} />
          </View>
        </View>

        <View style={styles.scanAreaControl}>
          <View style={styles.scanOutline}>
            <Animated.View style={[styles.scanLine, lineStyle]} />
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <Text style={[styles.guideText, Typography.metadata]}>
            Alignment: High Confidence
          </Text>
        </View>

        <View style={styles.bottomBar}>
          <GlassCard layer={1} borderRadius={Radius.hero} style={styles.infoCard}>
            <Text style={[styles.infoTitle, Typography.heroName]}>Scan to List</Text>
            <Text style={[styles.infoDesc, Typography.metadata]}>
              Hold your card steady. We'll automatically match it to the PokeAPI database.
            </Text>

            <View style={styles.scanActions}>
              <Pressable
                onPress={() => simulateScan('swsh4-25', 'Pikachu VMAX')}
                disabled={scanning}
                style={[styles.scanButton, scanning && { opacity: 0.7 }]}
              >
                <Zap color="#000" size={18} fill="#000" />
                <Text style={styles.scanButtonText}>
                  {scanning ? 'Identifying...' : 'Simulate Pikachu'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => simulateScan('base1-4', 'Charizard')}
                disabled={scanning}
                style={[styles.scanButton, { backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: '#fff' }]}
              >
                <Zap color="#fff" size={18} />
                <Text style={[styles.scanButtonText, { color: '#fff' }]}>
                  {scanning ? '...' : 'Simulate Charizard'}
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.canvas,
    gap: 20,
  },
  button: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanAreaControl: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanOutline: {
    width: 250,
    height: 350,
    position: 'relative',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#44ff88',
    shadowColor: '#44ff88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 5,
    zIndex: 10,
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#fff',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 16,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 16,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 16,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 16,
  },
  guideText: {
    color: '#44ff88',
    marginTop: 30,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontSize: 10,
  },
  bottomBar: {
    padding: 20,
    paddingBottom: 40,
  },
  infoCard: {
    padding: 20,
  },
  infoTitle: {
    color: '#fff',
    marginBottom: 4,
  },
  infoDesc: {
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 20,
  },
  scanActions: {
    flexDirection: 'row',
    gap: 12,
  },
  scanButton: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  scanButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  }
});
