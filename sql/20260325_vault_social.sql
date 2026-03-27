-- Phase 5: The Vault (Social Showcases)
-- Run this in Supabase SQL Editor

-- 1. VAULT ITEMS TABLE
CREATE TABLE IF NOT EXISTS vault_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  card_name TEXT NOT NULL,
  card_images TEXT[] DEFAULT '{}',
  description TEXT,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. VAULT LIKES TABLE
CREATE TABLE IF NOT EXISTS vault_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  vault_item_id UUID REFERENCES vault_items(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, vault_item_id)
);

-- RLS Security
DO $$ 
BEGIN
  -- Vault Items
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'vault_items' AND policyname = 'Vault items viewable by everyone') THEN
    ALTER TABLE vault_items ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Vault items viewable by everyone" ON vault_items FOR SELECT USING (true);
    CREATE POLICY "Users can insert own vault items" ON vault_items FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can delete own vault items" ON vault_items FOR DELETE USING (auth.uid() = user_id);
  END IF;

  -- Vault Likes
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'vault_likes' AND policyname = 'Likes viewable by everyone') THEN
    ALTER TABLE vault_likes ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Likes viewable by everyone" ON vault_likes FOR SELECT USING (true);
    CREATE POLICY "Users can toggle own likes" ON vault_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can delete own likes" ON vault_likes FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;
