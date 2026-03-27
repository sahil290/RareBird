import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Colors, Typography, Radius } from '../constants/theme';
import { GlassCard } from './GlassCard';

const CONDITIONS = [
  { id: 'NM', name: 'Near Mint', desc: 'No visible wear, straight from pack' },
  { id: 'LP', name: 'Lightly Played', desc: 'Minor edge wear, surface scratches' },
  { id: 'MP', name: 'Moderately Played', desc: 'Clear edge wear, visible scratches' },
  { id: 'HP', name: 'Heavily Played', desc: 'Significant wear, creases possible' },
  { id: 'DMG', name: 'Damaged', desc: 'Major damage, bent corners, tears' },
];

interface ConditionPickerProps {
  selected: string;
  onSelect: (id: string) => void;
}

export const ConditionPicker: React.FC<ConditionPickerProps> = ({ selected, onSelect }) => {
  return (
    <View style={styles.container}>
      <Text style={[styles.label, Typography.metadata]}>Select Condition</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {CONDITIONS.map((c) => {
          const isSelected = selected === c.id;
          return (
            <Pressable key={c.id} onPress={() => onSelect(c.id)}>
              <GlassCard 
                layer={isSelected ? 1 : 2} 
                borderRadius={Radius.grid} 
                style={[
                  styles.card,
                  isSelected && styles.selectedCard
                ]}
              >
                <Text style={[
                  styles.id, 
                  Typography.gridPrice,
                  { color: isSelected ? Colors.canvas : Colors.primaryText }
                ]}>
                  {c.id}
                </Text>
                <Text style={[
                  styles.name, 
                  Typography.metadata,
                  { color: isSelected ? Colors.canvas : Colors.primaryText }
                ]}>
                  {c.name}
                </Text>
              </GlassCard>
            </Pressable>
          );
        })}
      </ScrollView>
      
      {selected && (
        <Text style={[styles.guide, Typography.metadata]}>
          {CONDITIONS.find(c => c.id === selected)?.desc}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  label: {
    color: Colors.secondaryText,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scroll: {
    gap: 10,
  },
  card: {
    width: 100,
    height: 80,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedCard: {
    backgroundColor: '#fff',
  },
  id: {
    marginBottom: 4,
  },
  name: {
    fontSize: 10,
    textAlign: 'center',
  },
  guide: {
    marginTop: 12,
    color: Colors.muted,
    fontStyle: 'italic',
  }
});
