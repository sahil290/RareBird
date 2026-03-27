-- Add category column to listings
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS category TEXT;

-- Update existing listings with a default if needed (e.g., 'Pokémon')
UPDATE listings SET category = 'Pokémon' WHERE category IS NULL;
