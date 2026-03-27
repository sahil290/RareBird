import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface PortfolioItem {
  id: string;
  user_id: string;
  card_id: string;
  card_name: string;
  card_set: string;
  image_url: string;
  purchase_price: number;
  quantity: number;
  condition: string;
  created_at: string;
  current_price?: number; // Fetched from Price Intelligence
}

interface PortfolioState {
  items: PortfolioItem[];
  loading: boolean;
  totalValue: number;
  dayChange: number;
  fetchPortfolio: () => Promise<void>;
  addToPortfolio: (item: Partial<PortfolioItem>) => Promise<void>;
  removeFromPortfolio: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  items: [],
  loading: false,
  totalValue: 0,
  dayChange: 0,

  fetchPortfolio: async () => {
    set({ loading: true });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      set({ loading: false });
      return;
    }

    const { data, error } = await supabase
      .from('portfolio_items')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      // For now, simulate current price being 5% higher than purchase price on average
      const itemsWithPrice = data.map((item: any) => ({
        ...item,
        current_price: (item.purchase_price || 0) * (1 + (Math.random() * 0.1 - 0.02)), // -2% to +8%
      }));

      const totalValue = itemsWithPrice.reduce((sum, item) => sum + (item.current_price * item.quantity), 0);
      const dayChange = totalValue * 0.024; // Mock 2.4% change

      set({ items: itemsWithPrice, totalValue, dayChange, loading: false });
    } else {
      set({ loading: false });
    }
  },

  addToPortfolio: async (item) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('portfolio_items')
      .insert({
        ...item,
        user_id: user.id,
      });

    if (!error) {
      get().fetchPortfolio();
    }
  },

  removeFromPortfolio: async (id) => {
    const { error } = await supabase
      .from('portfolio_items')
      .delete()
      .eq('id', id);

    if (!error) {
      get().fetchPortfolio();
    }
  },

  updateQuantity: async (id, quantity) => {
    if (quantity < 1) return;
    const { error } = await supabase
      .from('portfolio_items')
      .update({ quantity })
      .eq('id', id);

    if (!error) {
      get().fetchPortfolio();
    }
  },
}));
