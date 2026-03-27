import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface ChatState {
  conversations: any[];
  messages: Record<string, any[]>;
  loading: boolean;
  typingStatus: Record<string, boolean>;
  fetchConversations: () => Promise<void>;
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, content: string) => Promise<void>;
  markAsRead: (conversationId: string) => Promise<void>;
  setTyping: (conversationId: string, isTyping: boolean) => void;
  startConversation: (listingId: string, sellerId: string) => Promise<string>;
  subscribeToMessages: (conversationId: string) => () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  messages: {},
  loading: false,
  typingStatus: {},

  fetchConversations: async () => {
    set({ loading: true });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('conversations')
      .select('*, listings(card_name, images), buyer:profiles!buyer_id(full_name), seller:profiles!seller_id(full_name)')
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (!error) set({ conversations: data || [] });
    set({ loading: false });
  },

  fetchMessages: async (conversationId) => {
    if (conversationId === 'demo-conv-id') {
      set(state => ({
        messages: { 
          ...state.messages, 
          ['demo-conv-id']: [
            { id: 'm1', sender_id: 'other', content: 'Hi! Is this card still available?', created_at: new Date().toISOString() },
            { id: 'm2', sender_id: 'me', content: 'Yes, it is!', created_at: new Date().toISOString() },
          ] 
        }
      }));
      return;
    }
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (!error) {
      set(state => ({
        messages: { ...state.messages, [conversationId]: data || [] }
      }));
    }
  },

  sendMessage: async (conversationId, content) => {
    if (conversationId === 'demo-conv-id') {
      set(state => ({
        messages: {
          ...state.messages,
          ['demo-conv-id']: [
            ...(state.messages['demo-conv-id'] || []),
            { id: Math.random().toString(), sender_id: 'me', content, created_at: new Date().toISOString() }
          ]
        }
      }));
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content
      });

    if (!error) {
      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
    }
  },

  startConversation: async (listingId, sellerId) => {
    // Check if it's a dummy ID (not a UUID)
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(listingId);
    if (!isUuid) {
      return 'demo-conv-id';
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Check if conversation exists
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listingId)
      .eq('buyer_id', user.id)
      .single();

    if (existing) return existing.id;

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        listing_id: listingId,
        buyer_id: user.id,
        seller_id: sellerId
      })
      .select()
      .single();

    if (error) throw error;
    return data.id;
  },

  markAsRead: async (conversationId) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', user.id)
      .eq('is_read', false);
    
    set(state => ({
      messages: {
        ...state.messages,
        [conversationId]: (state.messages[conversationId] || []).map(m => 
          m.sender_id !== user.id ? { ...m, is_read: true } : m
        )
      }
    }));
  },

  setTyping: (conversationId, isTyping) => {
    // This will be handled via broadcast in subscribeToMessages
    const channel = supabase.channel(`typing:${conversationId}`);
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'typing',
          payload: { isTyping }
        });
      }
    });
  },

  subscribeToMessages: (conversationId) => {
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`
      }, (payload) => {
        set(state => ({
          messages: {
            ...state.messages,
            [conversationId]: [...(state.messages[conversationId] || []), payload.new]
          }
        }));
      })
      .on('broadcast', { event: 'typing' }, (payload) => {
        set(state => ({
          typingStatus: {
            ...state.typingStatus,
            [conversationId]: payload.payload.isTyping
          }
        }));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}));
