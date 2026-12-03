-- Phase 2A (Expanded): Event Location (District/State/PIN), Transport Management, Non-GST Billing Snapshots
-- Additive migration only. Does not drop, truncate, or modify existing financial records.

ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "district" varchar(120),
  ADD COLUMN IF NOT EXISTS "state" varchar(120) NOT NULL DEFAULT 'Tamil Nadu',
  ADD COLUMN IF NOT EXISTS "pin_code" varchar(16);

ALTER TABLE "quotations"
  ADD COLUMN IF NOT EXISTS "event_district" varchar(120),
  ADD COLUMN IF NOT EXISTS "event_state" varchar(120),
  ADD COLUMN IF NOT EXISTS "event_pin_code" varchar(16),
  ADD COLUMN IF NOT EXISTS "transport_category" varchar(32),
  ADD COLUMN IF NOT EXISTS "transport_included" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "transport_charge" numeric(12, 2) NOT NULL DEFAULT '0',
  ADD COLUMN IF NOT EXISTS "transport_internal_cost" numeric(12, 2),
  ADD COLUMN IF NOT EXISTS "transport_distance_km" integer,
  ADD COLUMN IF NOT EXISTS "transport_description" text,
  ADD COLUMN IF NOT EXISTS "transport_expenses" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "is_gst_applied" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "business_gstin" varchar(32);

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "event_district" varchar(120),
  ADD COLUMN IF NOT EXISTS "event_state" varchar(120),
  ADD COLUMN IF NOT EXISTS "event_pin_code" varchar(16),
  ADD COLUMN IF NOT EXISTS "transport_category" varchar(32),
  ADD COLUMN IF NOT EXISTS "transport_included" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "transport_charge" numeric(12, 2) NOT NULL DEFAULT '0',
  ADD COLUMN IF NOT EXISTS "transport_internal_cost" numeric(12, 2),
  ADD COLUMN IF NOT EXISTS "transport_distance_km" integer,
  ADD COLUMN IF NOT EXISTS "transport_description" text,
  ADD COLUMN IF NOT EXISTS "transport_expenses" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "is_gst_applied" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "business_gstin" varchar(32);
