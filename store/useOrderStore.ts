import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useReputationStore } from './useReputationStore';

interface OrderState {
  orders: any[];
  loading: boolean;
  createOrder: (listingId: string, finalPrice: number, offerId?: string) => Promise<any>;
  reserveListing: (listingId: string) => Promise<void>;
  cancelReservation: (listingId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: string, trackingNumber?: string) => Promise<void>;
  markOrderShipped: (orderId: string, trackingNumber: string) => Promise<void>;
  markOrderDelivered: (orderId: string) => Promise<void>;
  completeOrder: (orderId: string) => Promise<void>;
  openDispute: (orderId: string, reason: string) => Promise<void>;
  resolveDispute: (orderId: string, resolution: 'refund_buyer' | 'release_to_seller') => Promise<void>;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  loading: false,

  createOrder: async (listingId, finalPrice, offerId) => {
    set({ loading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Fetch listing and seller stripe status
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('*, profiles(stripe_account_id, is_pro)')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) throw new Error('Listing not found');
      
      const sellerStripeId = (listing.profiles as any)?.stripe_account_id;
      if (!sellerStripeId && listing.seller_id !== 'dummy') {
        throw new Error('Seller has not connected their payment account yet.');
      }

      const isSellerPro = (listing.profiles as any)?.is_pro || false;
      const commissionRate = isSellerPro ? 0.05 : 0.08;
      const commission = finalPrice * commissionRate;

      const { data, error } = await supabase.from('orders').insert({
        listing_id: listingId,
        buyer_id: user.id,
        seller_id: listing.seller_id,
        offer_id: offerId,
        final_price: finalPrice,
        commission_amount: commission,
        status: 'paid', // Moves to paid immediately after successful checkout
        created_at: new Date().toISOString(),
      }).select().single();

      if (error) throw error;
      
      // Mark listing as sold
      await supabase.from('listings').update({ 
        status: 'sold', 
        sold_at: new Date().toISOString() 
      }).eq('id', listingId);

      return data;
    } catch (error: any) {
      console.error('Order creation error:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  reserveListing: async (listingId) => {
    set({ loading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const reservedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins

      const { error } = await supabase
        .from('listings')
        .update({
          status: 'reserved',
          reserved_by: user.id,
          reserved_until: reservedUntil
        })
        .eq('id', listingId)
        .eq('status', 'active');

      if (error) throw error;
    } finally {
      set({ loading: false });
    }
  },

  cancelReservation: async (listingId) => {
    set({ loading: true });
    try {
      const { error } = await supabase
        .from('listings')
        .update({
          status: 'active',
          reserved_by: null,
          reserved_until: null
        })
        .eq('id', listingId)
        .eq('status', 'reserved');

      if (error) throw error;
    } finally {
      set({ loading: false });
    }
  },

  updateOrderStatus: async (orderId, status, trackingNumber) => {
    set({ loading: true });
    const updates: any = { status };
    if (trackingNumber) {
      updates.tracking_number = trackingNumber;
      updates.shipped_at = new Date().toISOString();
    }
    const { error } = await supabase.from('orders').update(updates).eq('id', orderId);
    if (error) console.error(error);
    set({ loading: false });
  },

  markOrderShipped: async (orderId, trackingNumber) => {
    set({ loading: true });
    const { error } = await supabase.from('orders').update({
      status: 'shipped',
      tracking_number: trackingNumber,
      shipped_at: new Date().toISOString(),
    }).eq('id', orderId);
    if (error) console.error(error);
    set({ loading: false });
  },

  markOrderDelivered: async (orderId) => {
    set({ loading: true });
    const deliveredAt = new Date();
    const escrowReleaseAt = new Date(deliveredAt.getTime() + 48 * 60 * 60 * 1000); // 48h window

    const { error } = await supabase.from('orders').update({
      status: 'delivered',
      delivered_at: deliveredAt.toISOString(),
      escrow_release_at: escrowReleaseAt.toISOString(),
    }).eq('id', orderId);

    if (error) console.error(error);
    set({ loading: false });
  },

  completeOrder: async (orderId) => {
    set({ loading: true });
    const { error } = await supabase
      .from('orders')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (!error) {
      const { data: order } = await supabase.from('orders').select('seller_id').eq('id', orderId).single();
      if (order) {
        useReputationStore.getState().incrementSuccessfulSales(order.seller_id);
      }
    } else {
      console.error(error);
    }
    set({ loading: false });
  },

  openDispute: async (orderId, reason) => {
    set({ loading: true });
    const { error } = await supabase.from('orders').update({
      status: 'disputed',
      dispute_status: 'open',
      dispute_reason: reason,
    }).eq('id', orderId);
    if (error) console.error(error);
    set({ loading: false });
  },

  resolveDispute: async (orderId, resolution) => {
    set({ loading: true });
    const status = resolution === 'refund_buyer' ? 'refunded' : 'completed';
    const disputeStatus = resolution === 'refund_buyer' ? 'resolved_buyer' : 'resolved_seller';

    const { error } = await supabase.from('orders').update({
      status,
      dispute_status: disputeStatus,
    }).eq('id', orderId);

    if (!error) {
      if (resolution === 'release_to_seller') {
        const { data: order } = await supabase.from('orders').select('seller_id').eq('id', orderId).single();
        if (order) {
          useReputationStore.getState().incrementSuccessfulSales(order.seller_id);
        }
      }
    } else {
      console.error(error);
    }
    set({ loading: false });
  },
}));
