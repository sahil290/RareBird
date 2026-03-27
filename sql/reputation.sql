-- 6. REPUTATION & TRUST
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS trust_score INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS successful_sales INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS badges TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS rep_level TEXT DEFAULT 'Novice';

-- Update handle_new_user to ensure defaults (though handled by table defaults too)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (
    id, 
    username, 
    full_name, 
    avatar_url, 
    bio,
    trust_score,
    successful_sales,
    badges,
    rep_level
  )
  VALUES (
    new.id, 
    new.raw_user_meta_data->>'username', 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url', 
    new.raw_user_meta_data->>'bio',
    100,
    0,
    '{}',
    'Novice'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
