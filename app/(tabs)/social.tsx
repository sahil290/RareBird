import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Heart, Plus, Share2, Tag, TrendingUp } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCard } from '../../components/GlassCard';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { Colors, Radius, Typography } from '../../constants/theme';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useSocialStore } from '../../store/useSocialStore';

export default function SocialFeedScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { vaultItems, fetchVault, likeItem, toggleFollow, followingIds, loading } = useSocialStore();
  const { addToPortfolio } = usePortfolioStore();
  const [activeTab, setActiveTab] = React.useState<'Global' | 'Following'>('Global');
  const [showShareModal, setShowShareModal] = React.useState(false);

  useEffect(() => {
    fetchVault(activeTab === 'Following');
  }, [activeTab]);

  const renderVaultItem = ({ item }: { item: any }) => (
    <GlassCard layer={1} borderRadius={Radius.card} style={styles.postCard}>
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{item.profiles?.username?.[0]?.toUpperCase()}</Text>
          </View>
          <Text style={[styles.username, Typography.gridName]}>{item.profiles?.username}</Text>
        </View>
        <Pressable
          onPress={() => toggleFollow(item.user_id)}
          style={[styles.followButton, followingIds.includes(item.user_id) && styles.followingButton]}
        >
          <Text style={[styles.followText, followingIds.includes(item.user_id) && styles.followingText]}>
            {followingIds.includes(item.user_id) ? 'Following' : 'Follow'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.card_images?.[0] }}
          style={styles.postImage}
          contentFit="cover"
        />
        <View style={styles.priceIntelligence}>
          <TrendingUp color="#44ff88" size={14} />
          <Text style={styles.priceIntelText}>${item.current_price?.toFixed(2)} Est. Value</Text>
        </View>
      </View>

      <View style={styles.postContent}>
        <Text style={[styles.cardTitle, Typography.heroName]}>{item.card_name}</Text>
        <Text style={styles.description}>{item.description}</Text>

        <View style={styles.actions}>
          <Pressable style={styles.actionButton} onPress={() => likeItem(item.id)}>
            <Heart color={Colors.accent} size={20} fill={item.likes_count > 0 ? Colors.accent : 'transparent'} />
            <Text style={styles.actionText}>{item.likes_count || 0}</Text>
          </Pressable>
          <Pressable
            style={styles.actionButton}
            onPress={() => router.push({ pathname: '/listing', params: { search: item.card_name } })}
          >
            <Tag color="#fff" size={20} />
            <Text style={styles.actionText}>Find Listings</Text>
          </Pressable>
          <Pressable
            style={styles.actionButton}
            onPress={() => addToPortfolio({
              card_name: item.card_name,
              card_set: 'Vault Pick',
              image_url: item.card_images?.[0],
              purchase_price: item.current_price,
              quantity: 1,
              condition: 'NM'
            })}
          >
            <Plus color="#fff" size={20} />
            <Text style={styles.actionText}>Own it</Text>
          </Pressable>
          <Pressable style={styles.actionButton}>
            <Share2 color="#fff" size={20} />
          </Pressable>
        </View>
      </View>
    </GlassCard>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, Typography.heroName]}>The Vault</Text>
          <View style={styles.tabContainer}>
            <Pressable onPress={() => setActiveTab('Global')} style={[styles.tab, activeTab === 'Global' && styles.activeTab]}>
              <Text style={[styles.tabText, activeTab === 'Global' && styles.activeTabText]}>Global</Text>
            </Pressable>
            <Pressable onPress={() => setActiveTab('Following')} style={[styles.tab, activeTab === 'Following' && styles.activeTab]}>
              <Text style={[styles.tabText, activeTab === 'Following' && styles.activeTabText]}>Following</Text>
            </Pressable>
          </View>
        </View>
        <Pressable style={styles.addButton} onPress={() => setShowShareModal(true)}>
          <Plus color="#fff" size={24} />
        </Pressable>
      </View>

      <FlatList
        data={loading ? [1, 2, 3] : vaultItems}
        keyExtractor={(item, index) => loading ? `skel-${index}` : item.id}
        renderItem={({ item, index }) => loading ? (
          <GlassCard layer={1} borderRadius={Radius.card} style={[styles.postCard, { height: 400 }]}>
            <View style={styles.postHeader}>
              <SkeletonLoader width={32} height={32} borderRadius={16} />
              <SkeletonLoader width="40%" height={16} borderRadius={4} style={{ marginLeft: 10 }} />
            </View>
            <SkeletonLoader width="100%" height={250} borderRadius={0} />
            <View style={{ padding: 16 }}>
              <SkeletonLoader width="70%" height={20} borderRadius={4} style={{ marginBottom: 8 }} />
              <SkeletonLoader width="90%" height={14} borderRadius={4} />
            </View>
          </GlassCard>
        ) : renderVaultItem({ item })}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No showcase items yet. Be the first to add your grail!</Text>
            </View>
          ) : null
        }
      />

      {/* Share to Vault Modal */}
      <Modal
        visible={showShareModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBlur} onPress={() => setShowShareModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: '#0c0c0c', borderTopLeftRadius: Radius.hero, borderTopRightRadius: Radius.hero, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }]}>
            <View style={styles.modalHeroIcon}>
              <Plus color="#fff" size={32} />
            </View>
            <Text style={[styles.modalTitle, Typography.heroName]}>Share to Vault</Text>
            <Text style={styles.modalMessage}>
              Want to showcase your grails? You can now share items directly from your portfolio or when you list a new card for sale.
            </Text>
            
            <View style={styles.modalActions}>
              <Pressable 
                style={[styles.modalAction, { backgroundColor: '#fff' }]} 
                onPress={() => {
                  setShowShareModal(false);
                  router.push('/(tabs)/portfolio');
                }}
              >
                <Text style={[styles.modalActionText, { color: '#000' }]}>From Portfolio</Text>
              </Pressable>
              <Pressable 
                style={[styles.modalAction, { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }]} 
                onPress={() => {
                  setShowShareModal(false);
                  router.push('/sell');
                }}
              >
                <Text style={styles.modalActionText}>New Listing</Text>
              </Pressable>
            </View>

            <Pressable 
              style={styles.closeButton} 
              onPress={() => setShowShareModal(false)}
            >
              <Text style={styles.closeButtonText}>Maybe Later</Text>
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
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    marginBottom: 0,
  },
  headerLeft: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 12,
  },
  tab: {
    paddingBottom: 4,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
  },
  tabText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#fff',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -8, // Nudge up to align with hero title
  },
  listContent: {
    padding: 20,
  },
  postCard: {
    marginBottom: 20,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  followButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  followText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  followingText: {
    color: 'rgba(255,255,255,0.4)',
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  username: {
    color: '#fff',
  },
  postImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  postContent: {
    padding: 16,
  },
  cardTitle: {
    color: '#fff',
    marginBottom: 4,
  },
  imageContainer: {
    position: 'relative',
  },
  priceIntelligence: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceIntelText: {
    color: '#44ff88',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  description: {
    color: Colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    color: '#fff',
    fontSize: 12,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.muted,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBlur: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContent: {
    padding: 32,
    paddingBottom: 50,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    alignItems: 'center',
  },
  modalHeroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 22,
    marginBottom: 12,
  },
  modalMessage: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 32,
  },
  modalActions: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  modalAction: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  closeButton: {
    padding: 12,
  },
  closeButtonText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '600',
  },
});
