-- Phase 2C: Admin Quotation Revision, Diff Metadata & Post-Acceptance Addenda
-- Additive migration only. Preserves all existing data and Phase 1/2A/2B constraints.

ALTER TABLE quotations
  ADD COLUMN IF NOT EXISTS parent_quotation_id uuid REFERENCES quotations(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS quotations_parent_idx ON quotations (parent_quotation_id)
  WHERE parent_quotation_id IS NOT NULL;

ALTER TABLE quotation_revisions
  ADD COLUMN IF NOT EXISTS revision_reason text;
