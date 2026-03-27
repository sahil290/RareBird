import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface ReputationState {
  profileStats: {
    trust_score: number;
    successful_sales: number;
    badges: string[];
    rep_level: string;
  } | null;
  loading: boolean;
  fetchProfileStats: (userId: string) => Promise<void>;
  awardBadge: (userId: string, badge: string) => Promise<void>;
  incrementSuccessfulSales: (userId: string) => Promise<void>;
  calculateRepLevel: (sales: number, trust: number) => string;
  getReputationColor: (score: number) => string;
}

export const useReputationStore = create<ReputationState>((set, get) => ({
  profileStats: null,
  loading: false,

  fetchProfileStats: async (userId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('profiles')
      .select('trust_score, successful_sales, badges, rep_level')
      .eq('id', userId)
      .single();

    if (!error && data) {
      set({ profileStats: data, loading: false });
    } else {
      set({ loading: false });
    }
  },

  updateTrustScore: async (userId: string, delta: number) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('trust_score')
      .eq('id', userId)
      .single();

    if (profile) {
      const newScore = Math.max(0, Math.min(100, (profile.trust_score || 100) + delta));
      const { data: currentStats } = await supabase.from('profiles').select('successful_sales').eq('id', userId).single();
      const newLevel = get().calculateRepLevel(currentStats?.successful_sales || 0, newScore);
      
      await supabase
        .from('profiles')
        .update({ trust_score: newScore, rep_level: newLevel })
        .eq('id', userId);
      
      get().fetchProfileStats(userId);
    }
  },

  awardBadge: async (userId, badge) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('badges')
      .eq('id', userId)
      .single();

    if (profile && !profile.badges.includes(badge)) {
      const newBadges = [...profile.badges, badge];
      await supabase
        .from('profiles')
        .update({ badges: newBadges })
        .eq('id', userId);
      
      get().fetchProfileStats(userId);
    }
  },

  incrementSuccessfulSales: async (userId) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('successful_sales')
      .eq('id', userId)
      .single();

    if (profile) {
      const newCount = (profile.successful_sales || 0) + 1;
      const { data: currentStats } = await supabase.from('profiles').select('trust_score').eq('id', userId).single();
      const newLevel = get().calculateRepLevel(newCount, currentStats?.trust_score || 100);

      await supabase
        .from('profiles')
        .update({ successful_sales: newCount, rep_level: newLevel })
        .eq('id', userId);
      
      // Auto-award badges based on sales
      if (newCount === 1) await get().awardBadge(userId, 'First Sale');
      if (newCount === 10) await get().awardBadge(userId, 'Trusted Seller');
      if (newCount === 50) await get().awardBadge(userId, 'Elite Merchant');

      get().fetchProfileStats(userId);
    }
  },

  calculateRepLevel: (sales, trust) => {
    if (sales >= 100 && trust >= 95) return 'Legendary';
    if (sales >= 50 && trust >= 90) return 'Elite';
    if (sales >= 20 && trust >= 85) return 'Veteran';
    if (sales >= 5 && trust >= 80) return 'Trusted';
    return 'Novice';
  },

  getReputationColor: (score) => {
    if (score >= 90) return '#4ade80'; // Emerald
    if (score >= 75) return '#4488ff'; // Blue
    if (score >= 50) return '#ffaa00'; // Amber
    return '#ff4444'; // Red
  },
}));
