-- Phase 1 Financial Integrity Migration
-- Additive only: adds idempotency_key, request_fingerprint, parent_payment_id to payments.
-- Safe to run on a live (empty) DB; uses NOT VALID + VALIDATE CONSTRAINT pattern.
-- DO NOT re-run royal_treats_schema.sql before or after this migration.

-- Step 1: Add nullable columns
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS idempotency_key varchar(64),
  ADD COLUMN IF NOT EXISTS request_fingerprint varchar(64),
  ADD COLUMN IF NOT EXISTS parent_payment_id uuid;

-- Step 2: Add FK for parent_payment_id (refund→payment linkage)
ALTER TABLE payments
  ADD CONSTRAINT payments_parent_fk
  FOREIGN KEY (parent_payment_id) REFERENCES payments(id) ON DELETE RESTRICT
  NOT VALID;

ALTER TABLE payments VALIDATE CONSTRAINT payments_parent_fk;

-- Step 3: Unique index on idempotency_key (partial — only where not null)
CREATE UNIQUE INDEX IF NOT EXISTS payments_idempotency_uidx
  ON payments (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Step 4: Index for parent_payment_id lookups (refund queries)
CREATE INDEX IF NOT EXISTS payments_parent_idx ON payments (parent_payment_id)
  WHERE parent_payment_id IS NOT NULL;

-- Step 5: CHECK constraints (NOT VALID first, then validate)
ALTER TABLE payments
  ADD CONSTRAINT payments_amount_positive_chk CHECK (amount > 0) NOT VALID;
ALTER TABLE payments VALIDATE CONSTRAINT payments_amount_positive_chk;

ALTER TABLE payments
  ADD CONSTRAINT payments_refund_requires_parent_chk
  CHECK (type != 'refund' OR parent_payment_id IS NOT NULL) NOT VALID;
ALTER TABLE payments VALIDATE CONSTRAINT payments_refund_requires_parent_chk;

-- Step 6: CHECK constraints on invoices (NOT VALID first)
ALTER TABLE invoices
  ADD CONSTRAINT invoices_total_nonneg_chk CHECK (total_amount >= 0) NOT VALID;
ALTER TABLE invoices VALIDATE CONSTRAINT invoices_total_nonneg_chk;

ALTER TABLE invoices
  ADD CONSTRAINT invoices_paid_nonneg_chk CHECK (amount_paid >= 0) NOT VALID;
ALTER TABLE invoices VALIDATE CONSTRAINT invoices_paid_nonneg_chk;

ALTER TABLE invoices
  ADD CONSTRAINT invoices_balance_nonneg_chk CHECK (balance_amount >= 0) NOT VALID;
ALTER TABLE invoices VALIDATE CONSTRAINT invoices_balance_nonneg_chk;
