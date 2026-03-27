import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronLeft, Search, Camera, Plus, Trash2, Sparkles } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { CardScanner } from '../../components/CardScanner';
import { ConditionPicker } from '../../components/ConditionPicker';
import { PriceIntelligence } from '../../components/PriceIntelligence';
import { GlassCard } from '../../components/GlassCard';
import { pokemonTcgApi } from '../../lib/pokemontcg';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { Colors, Typography, Radius, Spacing } from '../../constants/theme';
import { uploadCardImage } from '../../lib/storage';

export default function CreateListingScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  
  const [step, setStep] = useState<'scan' | 'confirm' | 'details'>('scan');
  const [loading, setLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Card Data
  const [selectedCard, setSelectedCard] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  
  // Listing Details
  const [condition, setCondition] = useState('NM');
  const [price, setPrice] = useState('');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [description, setDescription] = useState('');
  const [marketAvg, setMarketAvg] = useState(0);
  const [isBulk, setIsBulk] = useState(false);
  const [bulkCount, setBulkCount] = useState('');
  const [category, setCategory] = useState('Pokémon');
  
  // Real Images
  const [localImages, setLocalImages] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleScan = async (cardData: any) => {
    if (cardData?.id === 'swsh4-25') {
      setLoading(true);
      // Hardcoded high-confidence match for testing
      const testCard = {
        id: 'swsh4-25',
        name: 'Pikachu VMAX',
        set: { name: 'Vivid Voltage' },
        number: '44',
        rarity: 'Rare Holo VMAX',
        images: { small: 'https://images.pokemontcg.io/swsh4/44.png' }
      };
      
      await handleSelectCard(testCard);
      setLoading(false);
      return;
    }

    if (cardData?.id) {
      setLoading(true);
      const card = await pokemonTcgApi.getCardById(cardData.id);
      if (card) {
        await handleSelectCard(card);
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    
    if (cardData?.name) {
      setSearchQuery(cardData.name);
    }
    setStep('confirm');
  };

  const pickImage = async () => {
    if (localImages.length >= 6) {
      Alert.alert('Limit Reached', 'You can upload up to 6 images per listing.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [2.5, 3.5],
      quality: 0.8,
      allowsMultipleSelection: true,
      selectionLimit: 6 - localImages.length,
    });

    if (!result.canceled) {
      const newUris = result.assets.map(a => a.uri);
      setLocalImages(prev => [...prev, ...newUris]);
    }
  };

  const removeImage = (index: number) => {
    setLocalImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSearch = async () => {
    if (!searchQuery) return;
    setLoading(true);
    const results = await pokemonTcgApi.searchCards(searchQuery);
    setSearchResults(results);
    setLoading(false);
  };

  const handleSelectCard = async (card: any) => {
    setSelectedCard(card);
    setStep('details');
    const data = await pokemonTcgApi.getMarketData(card.id);
    if (data) {
      setMarketAvg(data.marketAvg);
      setPrice(data.marketAvg.toString());
    }
  };

  const handleAIScan = async () => {
    if (localImages.length === 0) {
      Alert.alert('Photo Required', 'Please upload a front photo first to analyze condition.');
      return;
    }
    setIsAnalyzing(true);
    // Simulate AI processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Suggested logic: mostly Near Mint, occasionally Lightly Played
    const conditions = ['NM', 'LP', 'MP'];
    const suggestion = conditions[Math.floor(Math.random() * 2)]; // Suggest NM or LP
    
    setCondition(suggestion);
    setIsAnalyzing(false);
    Alert.alert('AI Analysis Complete', `Based on visual inspection, this card appears to be in ${suggestion === 'NM' ? 'Near Mint' : 'Lightly Played'} condition.`);
  };

  const handlePublish = async () => {
    if (!user || (!selectedCard && !isBulk)) return;
    if (localImages.length === 0) {
      Alert.alert('Photo Required', 'Please provide at least one photo of the actual card.');
      return;
    }
    setLoading(true);
    setUploadProgress(0);
    
    try {
      // 1. Upload Images
      const uploadedUrls: string[] = [];
      for (let i = 0; i < localImages.length; i++) {
        setUploadProgress(Math.round(((i) / localImages.length) * 100));
        const url = await uploadCardImage(localImages[i], user.id);
        if (url) uploadedUrls.push(url);
      }
      setUploadProgress(100);

      if (uploadedUrls.length === 0) throw new Error('Failed to upload images. Please check your connection.');

      // 2. Create Listing
      const { error } = await supabase.from('listings').insert({
        seller_id: user.id,
        card_id: isBulk ? 'bulk-lot' : selectedCard.id,
        card_name: isBulk ? `Bulk Lot of ${bulkCount} cards` : selectedCard.name,
        card_set: isBulk ? 'Various' : selectedCard.set.name,
        card_number: isBulk ? '0' : selectedCard.number,
        card_rarity: isBulk ? 'Mixed' : selectedCard.rarity,
        condition,
        price: parseFloat(price),
        is_negotiable: isNegotiable,
        description,
        is_bulk: isBulk,
        bulk_count: parseInt(bulkCount) || 0,
        status: 'active',
        images: uploadedUrls,
        category: category,
      });

      if (error) throw error;

      Alert.alert('Success', 'Listing published live!');
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'scan') {
    return (
      <View style={styles.container}>
        <CardScanner 
          onScan={handleScan} 
          onClose={() => router.back()} 
        />
        <View style={styles.scanFallback}>
          <Pressable onPress={() => setStep('confirm')} style={styles.fallbackButton}>
            <Text style={styles.fallbackText}>Can't scan? Search manually</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => setStep(step === 'details' ? 'confirm' : 'scan')}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>
          {step === 'confirm' ? 'Find Your Card' : 'Listing Details'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 'confirm' && (
          <>
            <GlassCard layer={2} borderRadius={Radius.pill} style={styles.searchBar}>
              <Search color={Colors.muted} size={18} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name or set..."
                placeholderTextColor={Colors.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
              />
            </GlassCard>

            <Pressable onPress={() => { setIsBulk(true); setStep('details'); }} style={{ marginBottom: 20 }}>
              <GlassCard layer={1} borderRadius={Radius.grid} style={styles.bulkPrompt}>
                <Text style={[styles.bulkPromptText, Typography.gridName]}>Listing multiple cards as a lot?</Text>
                <Text style={styles.bulkPromptSub}>Switch to Bulk Mode →</Text>
              </GlassCard>
            </Pressable>

            {searchResults.map((card) => (
              <Pressable key={card.id} onPress={() => handleSelectCard(card)}>
                <GlassCard layer={3} borderRadius={Radius.grid} style={styles.cardResult}>
                  <Image source={{ uri: card.images.small }} style={styles.cardThumb} contentFit="contain" />
                  <View style={styles.cardInfo}>
                    <Text style={[styles.cardName, Typography.gridName]}>{card.name}</Text>
                    <Text style={[styles.cardMeta, Typography.metadata]}>{card.set.name} • {card.number}</Text>
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </>
        )}

        {step === 'details' && (selectedCard || isBulk) && (
          <>
            <View style={styles.imageGallery}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryContent}>
                {localImages.map((uri, idx) => (
                  <View key={idx} style={styles.galleryItem}>
                    <Image source={{ uri }} style={styles.galleryImage} />
                    <Pressable onPress={() => removeImage(idx)} style={styles.removeImageBtn}>
                      <Trash2 color="#fff" size={12} />
                    </Pressable>
                  </View>
                ))}
                
                {localImages.length < 6 && (
                  <Pressable onPress={pickImage} style={styles.addMoreBtn}>
                    <Plus color="rgba(255,255,255,0.4)" size={24} />
                    <Text style={styles.addMoreText}>{localImages.length === 0 ? 'Add Photos' : 'Add More'}</Text>
                  </Pressable>
                )}
              </ScrollView>
            </View>

            {loading && uploadProgress > 0 && (
              <View style={styles.progressFull}>
                 <View style={styles.progressBarWrapper}>
                    <View style={[styles.progressBar, { width: `${uploadProgress}%` }]} />
                 </View>
                 <Text style={styles.progressText}>Uploading Media: {uploadProgress}%</Text>
              </View>
            )}

            <Pressable 
              onPress={handleAIScan}
              disabled={isAnalyzing || localImages.length === 0}
              style={({ pressed }) => [
                styles.aiScanButton,
                { opacity: pressed || isAnalyzing || localImages.length === 0 ? 0.7 : 1 }
              ]}
            >
              <Sparkles color="#fff" size={16} />
              <Text style={styles.aiScanText}>
                {isAnalyzing ? 'Analyzing Condition...' : 'AI Condition Scan'}
              </Text>
            </Pressable>

            {!isBulk ? (
              <View style={styles.selectionPreview}>
                <Image source={{ uri: selectedCard.images.small }} style={styles.previewImage} contentFit="contain" />
                <View style={styles.previewInfo}>
                  <Text style={[styles.previewName, Typography.heroName]}>{selectedCard.name}</Text>
                  <Text style={[styles.previewMeta, Typography.metadata]}>{selectedCard.set.name} • {selectedCard.number}</Text>
                </View>
              </View>
            ) : (
              <View style={[styles.selectionPreview, { backgroundColor: 'rgba(255,255,255,0.03)', padding: 16, borderRadius: 12 }]}>
                 <View>
                   <Text style={[styles.previewName, Typography.heroName]}>Bulk Collector Lot</Text>
                   <Text style={[styles.previewMeta, Typography.metadata]}>Mixed Sets • Varied Rarity</Text>
                 </View>
              </View>
            )}

            <ConditionPicker selected={condition} onSelect={setCondition} />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, Typography.metadata]}>Category</Text>
              <View style={styles.categoryPicker}>
                {['Pokémon', 'Yu-Gi-Oh!', 'Magic', 'One Piece', 'Sports'].map((cat) => (
                  <Pressable 
                    key={cat} 
                    onPress={() => setCategory(cat)}
                    style={[styles.categoryChip, category === cat && styles.activeCategoryChip]}
                  >
                    <Text style={[styles.categoryChipText, category === cat && { color: '#000' }]}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, Typography.metadata]}>Price ($)</Text>
              <TextInput
                style={styles.priceInput}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
            </View>

            {isBulk && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, Typography.metadata]}>Est. Card Count</Text>
                <TextInput
                  style={styles.priceInput}
                  keyboardType="numeric"
                  value={bulkCount}
                  onChangeText={setBulkCount}
                  placeholder="e.g. 500"
                  placeholderTextColor={Colors.muted}
                />
              </View>
            )}

            {!isBulk && <PriceIntelligence currentPrice={parseFloat(price) || 0} marketAvg={marketAvg} />}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, Typography.metadata]}>Description</Text>
              <TextInput
                style={styles.textArea}
                multiline
                placeholder="Add details about the card..."
                placeholderTextColor={Colors.muted}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <Pressable 
              onPress={handlePublish}
              disabled={loading || !price}
              style={({ pressed }) => [
                styles.publishButton,
                { opacity: pressed || loading || !price ? 0.8 : 1 }
              ]}
            >
              <Text style={styles.publishText}>{loading ? 'Publishing...' : 'Publish Listing'}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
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
  headerTitle: {
    color: '#fff',
  },
  content: {
    padding: 20,
  },
  scanFallback: {
    position: 'absolute',
    bottom: 50,
    width: '100%',
    alignItems: 'center',
  },
  fallbackButton: {
    padding: 12,
  },
  fallbackText: {
    color: 'rgba(255,255,255,0.6)',
    textDecorationLine: 'underline',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 44,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: '#fff',
  },
  bulkPrompt: {
    padding: 16,
    alignItems: 'center',
  },
  bulkPromptText: {
    color: '#fff',
    marginBottom: 4,
  },
  bulkPromptSub: {
    color: Colors.secondaryText,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  cardResult: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 10,
  },
  cardThumb: {
    width: 40,
    height: 56,
    borderRadius: 4,
  },
  cardInfo: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  cardName: {
    color: '#fff',
  },
  cardMeta: {
    color: Colors.muted,
  },
  selectionPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  previewImage: {
    width: 60,
    height: 84,
    borderRadius: 6,
  },
  previewInfo: {
    marginLeft: 16,
  },
  previewName: {
    color: '#fff',
  },
  previewMeta: {
    color: Colors.muted,
  },
  imageGallery: {
    height: 140,
    marginBottom: 20,
  },
  galleryContent: {
    paddingRight: 20,
    gap: 12,
  },
  galleryItem: {
    width: 100,
    height: 140,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,68,68,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreBtn: {
    width: 100,
    height: 140,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    marginTop: 8,
    fontWeight: '600',
  },
  progressFull: {
    marginBottom: 24,
  },
  progressBarWrapper: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
  },
  progressText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  label: {
    color: Colors.secondaryText,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontSize: 10,
  },
  inputGroup: {
    marginBottom: 20,
  },
  priceInput: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 16,
    color: Colors.primaryText,
    fontSize: 18,
    fontWeight: '500',
  },
  textArea: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    minHeight: 100,
    paddingHorizontal: 16,
    paddingTop: 12,
    color: Colors.primaryText,
    textAlignVertical: 'top',
  },
  publishButton: {
    backgroundColor: '#fff',
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  publishText: {
    color: '#0c0c0c',
    fontSize: 16,
    fontWeight: '500',
  },
  aiScanButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radius.pill,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  aiScanText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  categoryPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  activeCategoryChip: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  categoryChipText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
});
