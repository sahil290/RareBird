import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Colors, Typography } from '../constants/theme';
import { Home, Camera, Mail, User, Sparkles, Layers } from 'lucide-react-native';

export const TabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.container}>
      <BlurView intensity={Platform.OS === 'ios' ? 80 : 60} tint="dark" style={styles.blur}>
        <View style={styles.backgroundOverlay} />
        <View style={styles.content}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const IconComponent = () => {
              const iconProps = {
                size: 20,
                strokeWidth: isFocused ? 2.5 : 2,
                color: isFocused ? '#fff' : 'rgba(255,255,255,0.4)'
              };
              
              switch (route.name) {
                case 'index': return <Home {...iconProps} />;
                case 'social': return <Sparkles {...iconProps} />;
                case 'portfolio': return <Layers {...iconProps} />;
                case 'sell': return <Camera {...iconProps} />;
                case 'inbox': return <Mail {...iconProps} />;
                case 'profile': return <User {...iconProps} />;
                default: return <Home {...iconProps} />;
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={styles.tabItem}
              >
                <View style={[styles.iconWrapper, isFocused && styles.activeIconWrapper]}>
                  <IconComponent />
                </View>
                {isFocused && <View style={styles.indicator} />}
              </Pressable>
            );
          })}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 95 : 75,
    backgroundColor: 'transparent',
  },
  blur: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)', // Increased contrast
  },
  content: {
    flexDirection: 'row',
    height: 75,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 25 : 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconWrapper: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  activeIconWrapper: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  indicator: {
    position: 'absolute',
    bottom: -10,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  label: {
    display: 'none', // Remove labels for a cleaner, modern look
  }
});
