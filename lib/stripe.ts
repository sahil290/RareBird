import { initStripe } from '@stripe/stripe-react-native';

// Initialize Stripe with your publishable key
export const initializeStripe = async () => {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
  await initStripe({
    publishableKey,
    merchantIdentifier: 'merchant.com.rarebird', // Required for Apple Pay
  });
};

export const stripeHelpers = {
  createPaymentIntent: async (amount: number, sellerStripeAccountId: string) => {
    // This would call your Supabase Edge Function or Backend
    // For MVP, we'll return a mock client secret
    return {
      clientSecret: 'mock_secret_123',
    };
  },

  calculateFees: (price: number, isPro: boolean = false) => {
    const commissionRate = isPro ? 0.05 : 0.08;
    const rarebirdCommission = price * commissionRate;
    const stripeFee = (price * 0.029) + 0.30;
    const sellerReceives = price - rarebirdCommission - stripeFee;
    
    return {
      rarebirdCommission,
      stripeFee,
      sellerReceives
    };
  }
};
