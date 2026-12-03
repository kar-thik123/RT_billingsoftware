-- Additive migration 0007: Caterer vs Client/Party Pricing Tiers
-- Preserves all existing catalog items, quotations, invoices, and payments.

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "caterer_price" numeric(12, 2);

ALTER TABLE "quotations"
  ADD COLUMN IF NOT EXISTS "order_pricing_tier" varchar(24) NOT NULL DEFAULT 'client';

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "order_pricing_tier" varchar(24) NOT NULL DEFAULT 'client';
