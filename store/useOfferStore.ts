import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface OfferState {
  offers: any[];
  loading: boolean;
  sendOffer: (listingId: string, sellerId: string, amount: number, message?: string) => Promise<void>;
  updateOfferStatus: (offerId: string, status: string, counterAmount?: number) => Promise<void>;
}

export const useOfferStore = create<OfferState>((set) => ({
  offers: [],
  loading: false,

  sendOffer: async (listingId, sellerId, amount, message) => {
    set({ loading: true });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('offers').insert({
      listing_id: listingId,
      buyer_id: user.id,
      seller_id: sellerId,
      amount,
      message,
      status: 'pending',
      expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    });

    if (error) console.error(error);
    set({ loading: false });
  },

  updateOfferStatus: async (offerId, status, counterAmount) => {
    set({ loading: true });
    
    // 1. Update offer status
    const { data: offer, error: offerError } = await supabase
      .from('offers')
      .update({ status, counter_amount: counterAmount })
      .eq('id', offerId)
      .select('listing_id, buyer_id')
      .single();

    if (offerError) {
      console.error(offerError);
      set({ loading: false });
      return;
    }

    // 2. If accepted, reserve the listing
    if (status === 'accepted' && offer) {
      await supabase
        .from('listings')
        .update({ 
          status: 'reserved',
          reserved_by: offer.buyer_id,
          reserved_until: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
        })
        .eq('id', offer.listing_id);
    }

    set({ loading: false });
  },
}));
