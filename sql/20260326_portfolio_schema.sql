-- Phase 6: Portfolio Tracker (User Collections)
-- Run this in Supabase SQL Editor

-- 1. PORTFOLIO ITEMS TABLE
CREATE TABLE IF NOT EXISTS portfolio_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  card_id TEXT NOT NULL,
  card_name TEXT NOT NULL,
  card_set TEXT NOT NULL,
  image_url TEXT,
  purchase_price DECIMAL(10,2),
  quantity INTEGER DEFAULT 1,
  condition TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS Security
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'portfolio_items' AND policyname = 'Users can view own portfolio items') THEN
    ALTER TABLE portfolio_items ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Users can view own portfolio items" ON portfolio_items FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY "Users can insert own portfolio items" ON portfolio_items FOR INSERT WITH CHECK (auth.uid() = user_id);
    CREATE POLICY "Users can update own portfolio items" ON portfolio_items FOR UPDATE USING (auth.uid() = user_id);
    CREATE POLICY "Users can delete own portfolio items" ON portfolio_items FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;
