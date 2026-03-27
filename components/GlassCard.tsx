import { View, StyleSheet, ViewStyle, Platform, StyleProp } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  layer?: 1 | 2 | 3 | 'recessed';
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  layer = 2,
  style,
  borderRadius = 14,
}) => {
  const glassStyle = layer === 'recessed' ? Colors.glass.recessed : 
                    layer === 1 ? Colors.glass.layer1 : 
                    layer === 2 ? Colors.glass.layer2 : 
                    Colors.glass.layer3;

  return (
    <View style={[styles.container, { borderRadius }, style]}>
      <BlurView
        intensity={Platform.OS === 'ios' ? 45 : 30}
        tint="dark"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: glassStyle.fill,
            borderColor: glassStyle.border,
            borderWidth: 0.8,
            borderRadius,
          },
        ]}
      />
      <View 
        style={[
          StyleSheet.absoluteFill, 
          { 
            backgroundColor: 'rgba(255,255,255,0.01)', 
            borderRadius,
            borderWidth: 0.5,
            borderColor: 'rgba(255,255,255,0.05)'
          }
        ]} 
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
});
