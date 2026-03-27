-- Anti Off-Platform Transaction Protection Schema Updates

-- 1. Add warning tracking to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS warning_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_violation_at TIMESTAMPTZ;

-- 2. Create chat violations logging table
CREATE TABLE IF NOT EXISTS chat_violations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  message_attempt TEXT NOT NULL,
  violation_type TEXT NOT NULL, -- 'email', 'phone', 'url', 'username', 'keyword'
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Update listings for reservation
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS reserved_by UUID REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS reserved_until TIMESTAMPTZ;

-- Update status check if possible (Supabase handles this differently, but for reference:)
-- ALTER TABLE listings DROP CONSTRAINT listings_status_check;
-- ALTER TABLE listings ADD CONSTRAINT listings_status_check CHECK (status IN ('active', 'pending', 'reserved', 'sold', 'deleted'));
