import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface SocialState {
  vaultItems: any[];
  followingIds: string[];
  loading: boolean;
  fetchVault: (followingOnly?: boolean) => Promise<void>;
  likeItem: (itemId: string) => Promise<void>;
  toggleFollow: (targetUserId: string) => Promise<void>;
  addToVault: (cardName: string, images: string[], description: string) => Promise<void>;
}

export const useSocialStore = create<SocialState>((set, get) => ({
  vaultItems: [],
  followingIds: [],
  loading: false,

  fetchVault: async (followingOnly = false) => {
    set({ loading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      let query = supabase
        .from('vault_items')
        .select('*, profiles(username, full_name, avatar_url)');

      if (followingOnly && user) {
        // Fetch following list first
        const { data: following } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', user.id);
        
        const ids = (following || []).map(f => f.following_id);
        query = query.in('user_id', ids);
        set({ followingIds: ids });
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (!error) {
        const enrichedItems = (data || []).map(item => ({
          ...item,
          current_price: 10 + (Math.random() * 400), // Simulated price intelligence $10-$410
        }));
        set({ vaultItems: enrichedItems });
      }
    } catch (err) {
      console.error('Fetch Vault error:', err);
    }
    set({ loading: false });
  },

  toggleFollow: async (targetUserId) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id === targetUserId) return;

    const isFollowing = get().followingIds.includes(targetUserId);

    if (isFollowing) {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);
      
      if (!error) {
        set(state => ({
          followingIds: state.followingIds.filter(id => id !== targetUserId)
        }));
      }
    } else {
      const { error } = await supabase
        .from('follows')
        .insert({ follower_id: user.id, following_id: targetUserId });
      
      if (!error) {
        set(state => ({
          followingIds: [...state.followingIds, targetUserId]
        }));
      }
    }
  },

  likeItem: async (itemId) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('vault_likes')
      .insert({ user_id: user.id, vault_item_id: itemId });

    if (!error) {
      // Optimistic update
      set(state => ({
        vaultItems: state.vaultItems.map(item => 
          item.id === itemId ? { ...item, likes_count: (item.likes_count || 0) + 1 } : item
        )
      }));
    }
  },

  addToVault: async (cardName, images, description) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('vault_items')
      .insert({
        user_id: user.id,
        card_name: cardName,
        card_images: images,
        description
      });

    if (!error) get().fetchVault();
  }
}));
