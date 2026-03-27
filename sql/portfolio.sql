-- 5. PORTFOLIO ITEMS
CREATE TABLE IF NOT EXISTS portfolio_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  card_id TEXT NOT NULL,
  card_name TEXT NOT NULL,
  card_set TEXT NOT NULL,
  image_url TEXT,
  purchase_price DECIMAL(10,2) NOT NULL,
  quantity INTEGER DEFAULT 1,
  condition TEXT DEFAULT 'NM',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- RLS POLICIES for Portfolio
ALTER TABLE portfolio_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own portfolio" 
ON portfolio_items FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert into their own portfolio" 
ON portfolio_items FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own portfolio" 
ON portfolio_items FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete from their own portfolio" 
ON portfolio_items FOR DELETE 
USING (auth.uid() = user_id);
