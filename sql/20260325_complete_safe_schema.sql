-- RareBird Complete Schema (Safe to run multiple times)
-- This will create missing tables and skip existing ones

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  bio TEXT,
  stripe_account_id TEXT,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. LISTINGS
CREATE TABLE IF NOT EXISTS listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  card_id TEXT NOT NULL,
  card_name TEXT NOT NULL,
  card_set TEXT NOT NULL,
  card_number TEXT,
  card_rarity TEXT,
  condition TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  is_negotiable BOOLEAN DEFAULT TRUE,
  description TEXT,
  images TEXT[] DEFAULT '{}',
  is_bulk BOOLEAN DEFAULT FALSE,
  bulk_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'pending', 'sold', 'deleted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  sold_at TIMESTAMP WITH TIME ZONE
);

-- 3. OFFERS
CREATE TABLE IF NOT EXISTS offers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE NOT NULL,
  buyer_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  seller_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  counter_amount DECIMAL(10,2),
  message TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'countered', 'accepted', 'declined', 'expired')),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. ORDERS
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES listings(id) NOT NULL,
  buyer_id UUID REFERENCES profiles(id) NOT NULL,
  seller_id UUID REFERENCES profiles(id) NOT NULL,
  offer_id UUID REFERENCES offers(id),
  final_price DECIMAL(10,2) NOT NULL,
  commission_amount DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'shipped', 'delivered', 'disputed', 'refunded', 'completed')),
  tracking_number TEXT,
  shipped_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  escrow_release_at TIMESTAMP WITH TIME ZONE,
  dispute_reason TEXT,
  dispute_status TEXT DEFAULT 'none' CHECK (dispute_status IN ('none', 'open', 'resolved_buyer', 'resolved_seller')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Ensure policies are set (Safe to run)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Public profiles are viewable by everyone') THEN
    ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
    CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'listings' AND policyname = 'Listings are viewable by everyone') THEN
    ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Listings are viewable by everyone" ON listings FOR SELECT USING (status = 'active' OR auth.uid() = seller_id);
    CREATE POLICY "Users can insert own listings" ON listings FOR INSERT WITH CHECK (auth.uid() = seller_id);
    CREATE POLICY "Users can update own listings" ON listings FOR UPDATE USING (auth.uid() = seller_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'offers' AND policyname = 'Offers are viewable by buyer and seller') THEN
    ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Offers are viewable by buyer and seller" ON offers FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
    CREATE POLICY "Buyers can insert offers" ON offers FOR INSERT WITH CHECK (auth.uid() = buyer_id);
    CREATE POLICY "Involved parties can update offers" ON offers FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Orders are viewable by buyer and seller') THEN
    ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Orders are viewable by buyer and seller" ON orders FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
  END IF;
END $$;
