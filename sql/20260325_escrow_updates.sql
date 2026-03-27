-- Phase 3: Escrow & Dispute System Updates
-- Apply these to your existing database

-- 1. Add Stripe Connect field to Profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS stripe_account_id TEXT;

-- 2. Update Orders table with Escrow and Dispute fields
ALTER TABLE orders ADD COLUMN IF NOT EXISTS escrow_release_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispute_status TEXT DEFAULT 'none' CHECK (dispute_status IN ('none', 'open', 'resolved_buyer', 'resolved_seller'));

-- 3. Update Status Check Constraint for Orders
-- First drop the old constraint (if it exists)
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Add updated constraint with new statuses
ALTER TABLE orders ADD CONSTRAINT orders_status_check 
  CHECK (status IN ('pending', 'paid', 'shipped', 'delivered', 'disputed', 'refunded', 'completed'));
