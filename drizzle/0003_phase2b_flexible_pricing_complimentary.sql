-- Phase 2B: Flexible Product & Counter Pricing + Complimentary Counters
-- Additive migration only. Preserves all existing data and Phase 1/2A constraints.

-- 1. Extend pricing_mode and pricing_rule_type enums (autocommit-safe)
ALTER TYPE pricing_mode ADD VALUE IF NOT EXISTS 'fixed_counter';
ALTER TYPE pricing_mode ADD VALUE IF NOT EXISTS 'bulk_package';
ALTER TYPE pricing_mode ADD VALUE IF NOT EXISTS 'tier_quantity';
ALTER TYPE pricing_mode ADD VALUE IF NOT EXISTS 'composition';

ALTER TYPE pricing_rule_type ADD VALUE IF NOT EXISTS 'fixed_counter';
ALTER TYPE pricing_rule_type ADD VALUE IF NOT EXISTS 'bulk_package';
ALTER TYPE pricing_rule_type ADD VALUE IF NOT EXISTS 'tier_quantity';
ALTER TYPE pricing_rule_type ADD VALUE IF NOT EXISTS 'composition';

-- 2. Make products.min_quantity optional and add bulk package / complimentary defaults
ALTER TABLE products
  ALTER COLUMN min_quantity DROP NOT NULL,
  ALTER COLUMN min_quantity DROP DEFAULT,
  ADD COLUMN IF NOT EXISTS default_package_qty numeric(10,2),
  ADD COLUMN IF NOT EXISTS overage_unit_price numeric(12,2),
  ADD COLUMN IF NOT EXISTS allow_complimentary boolean NOT NULL DEFAULT true;

-- 3. Create generic configurable option groups and options (e.g. Fruit Bowl 4-Fruit / 7-Fruit, Serving Styles)
CREATE TABLE IF NOT EXISTS product_option_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  selection_type varchar(16) NOT NULL DEFAULT 'single',
  min_selections integer NOT NULL DEFAULT 0,
  max_selections integer,
  is_required boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_option_groups_type_chk CHECK (selection_type IN ('single', 'multi')),
  CONSTRAINT product_option_groups_min_chk CHECK (min_selections >= 0),
  CONSTRAINT product_option_groups_max_chk CHECK (max_selections IS NULL OR max_selections >= min_selections)
);

CREATE INDEX IF NOT EXISTS product_option_groups_product_idx ON product_option_groups (product_id);

CREATE TABLE IF NOT EXISTS product_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES product_option_groups(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  price_delta numeric(12,2) NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS product_options_group_idx ON product_options (group_id);

-- 4. Extend quotation_items and invoice_items for line-level pricing overrides, bulk packages & complimentary counters
ALTER TABLE quotation_items
  ADD COLUMN IF NOT EXISTS pricing_mode varchar(32),
  ADD COLUMN IF NOT EXISTS is_complimentary boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS complimentary_reason text,
  ADD COLUMN IF NOT EXISTS notional_value numeric(12,2),
  ADD COLUMN IF NOT EXISTS price_override_reason text,
  ADD COLUMN IF NOT EXISTS package_included_qty numeric(10,2),
  ADD COLUMN IF NOT EXISTS overage_unit_price numeric(12,2);

ALTER TABLE invoice_items
  ADD COLUMN IF NOT EXISTS pricing_mode varchar(32),
  ADD COLUMN IF NOT EXISTS is_complimentary boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS complimentary_reason text,
  ADD COLUMN IF NOT EXISTS notional_value numeric(12,2),
  ADD COLUMN IF NOT EXISTS price_override_reason text,
  ADD COLUMN IF NOT EXISTS package_included_qty numeric(10,2),
  ADD COLUMN IF NOT EXISTS overage_unit_price numeric(12,2);
