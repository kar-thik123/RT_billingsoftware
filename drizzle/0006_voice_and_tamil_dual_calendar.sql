-- Additive migration 0006: Tamil & English Dual Calendar + Voice Transcript audit field
-- Does not drop, truncate, or modify existing financial or historical records.

ALTER TABLE "events"
  ADD COLUMN IF NOT EXISTS "tamil_year_name" varchar(64),
  ADD COLUMN IF NOT EXISTS "tamil_month" varchar(48),
  ADD COLUMN IF NOT EXISTS "tamil_day" integer,
  ADD COLUMN IF NOT EXISTS "tamil_date_display" varchar(120),
  ADD COLUMN IF NOT EXISTS "date_input_mode" varchar(16),
  ADD COLUMN IF NOT EXISTS "raw_date_input" text,
  ADD COLUMN IF NOT EXISTS "calendar_convention" varchar(32) NOT NULL DEFAULT 'thirukanitha';

ALTER TABLE "quotations"
  ADD COLUMN IF NOT EXISTS "tamil_year_name" varchar(64),
  ADD COLUMN IF NOT EXISTS "tamil_month" varchar(48),
  ADD COLUMN IF NOT EXISTS "tamil_day" integer,
  ADD COLUMN IF NOT EXISTS "tamil_date_display" varchar(120),
  ADD COLUMN IF NOT EXISTS "date_input_mode" varchar(16),
  ADD COLUMN IF NOT EXISTS "raw_date_input" text,
  ADD COLUMN IF NOT EXISTS "calendar_convention" varchar(32) NOT NULL DEFAULT 'thirukanitha',
  ADD COLUMN IF NOT EXISTS "voice_transcript" text;

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "tamil_year_name" varchar(64),
  ADD COLUMN IF NOT EXISTS "tamil_month" varchar(48),
  ADD COLUMN IF NOT EXISTS "tamil_day" integer,
  ADD COLUMN IF NOT EXISTS "tamil_date_display" varchar(120),
  ADD COLUMN IF NOT EXISTS "date_input_mode" varchar(16),
  ADD COLUMN IF NOT EXISTS "raw_date_input" text,
  ADD COLUMN IF NOT EXISTS "calendar_convention" varchar(32) NOT NULL DEFAULT 'thirukanitha';
