-- Phase 2A: Customer & Event Management Foundation + Historical Snapshots
-- Additive migration only. Preserves all existing data and Phase 1 constraints.

-- 1. Extend customers with reusable contact/business fields (keep legacy event_* columns intact)
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS alternate_mobile varchar(32),
  ADD COLUMN IF NOT EXISTS city varchar(120),
  ADD COLUMN IF NOT EXISTS gstin varchar(32);

-- 2. Create events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  title varchar(180) NOT NULL,
  event_type varchar(120) NOT NULL,
  event_date date,
  start_time varchar(16),
  end_time varchar(16),
  venue_name varchar(240),
  venue_address text,
  city varchar(120),
  guest_count integer,
  contact_name varchar(160),
  contact_phone varchar(32),
  requirements text,
  notes text,
  status varchar(32) NOT NULL DEFAULT 'inquiry',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_title_nonempty_chk CHECK (btrim(title) <> ''),
  CONSTRAINT events_type_nonempty_chk CHECK (btrim(event_type) <> ''),
  CONSTRAINT events_guest_count_pos_chk CHECK (guest_count IS NULL OR guest_count > 0)
);

CREATE INDEX IF NOT EXISTS events_customer_idx ON events (customer_id);
CREATE INDEX IF NOT EXISTS events_date_idx ON events (event_date);
CREATE INDEX IF NOT EXISTS events_city_idx ON events (city);
CREATE INDEX IF NOT EXISTS events_status_idx ON events (status);

-- 3. Add event_id and customer/event snapshot columns to quotations
ALTER TABLE quotations
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES events(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS customer_name varchar(180),
  ADD COLUMN IF NOT EXISTS customer_mobile varchar(32),
  ADD COLUMN IF NOT EXISTS customer_email varchar(254),
  ADD COLUMN IF NOT EXISTS customer_billing_address text,
  ADD COLUMN IF NOT EXISTS event_title varchar(180),
  ADD COLUMN IF NOT EXISTS event_start_time varchar(16),
  ADD COLUMN IF NOT EXISTS event_end_time varchar(16),
  ADD COLUMN IF NOT EXISTS event_venue_address text,
  ADD COLUMN IF NOT EXISTS event_city varchar(120),
  ADD COLUMN IF NOT EXISTS guest_count integer,
  ADD COLUMN IF NOT EXISTS event_contact_name varchar(160),
  ADD COLUMN IF NOT EXISTS event_contact_phone varchar(32);

CREATE INDEX IF NOT EXISTS quotations_event_idx ON quotations (event_id);

-- 4. Add event_id and customer/event snapshot columns to invoices
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES events(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS customer_name varchar(180),
  ADD COLUMN IF NOT EXISTS customer_mobile varchar(32),
  ADD COLUMN IF NOT EXISTS customer_email varchar(254),
  ADD COLUMN IF NOT EXISTS customer_billing_address text,
  ADD COLUMN IF NOT EXISTS event_title varchar(180),
  ADD COLUMN IF NOT EXISTS event_start_time varchar(16),
  ADD COLUMN IF NOT EXISTS event_end_time varchar(16),
  ADD COLUMN IF NOT EXISTS event_venue_address text,
  ADD COLUMN IF NOT EXISTS event_city varchar(120),
  ADD COLUMN IF NOT EXISTS guest_count integer,
  ADD COLUMN IF NOT EXISTS event_contact_name varchar(160),
  ADD COLUMN IF NOT EXISTS event_contact_phone varchar(32);

CREATE INDEX IF NOT EXISTS invoices_event_idx ON invoices (event_id);

-- 5. Backfill customer snapshots on existing quotations and invoices from customers master (migration-time snapshot)
UPDATE quotations q
SET
  customer_name = COALESCE(NULLIF(btrim(q.customer_name), ''), c.name),
  customer_mobile = COALESCE(q.customer_mobile, c.mobile),
  customer_email = COALESCE(q.customer_email, c.email),
  customer_billing_address = COALESCE(q.customer_billing_address, c.billing_address)
FROM customers c
WHERE q.customer_id = c.id
  AND (q.customer_name IS NULL OR btrim(q.customer_name) = '');

UPDATE invoices i
SET
  customer_name = COALESCE(
    NULLIF(btrim(i.customer_name), ''),
    (SELECT q.customer_name FROM quotations q WHERE q.id = i.quotation_id),
    c.name
  ),
  customer_mobile = COALESCE(
    i.customer_mobile,
    (SELECT q.customer_mobile FROM quotations q WHERE q.id = i.quotation_id),
    c.mobile
  ),
  customer_email = COALESCE(
    i.customer_email,
    (SELECT q.customer_email FROM quotations q WHERE q.id = i.quotation_id),
    c.email
  ),
  customer_billing_address = COALESCE(
    i.customer_billing_address,
    (SELECT q.customer_billing_address FROM quotations q WHERE q.id = i.quotation_id),
    c.billing_address
  )
FROM customers c
WHERE i.customer_id = c.id
  AND (i.customer_name IS NULL OR btrim(i.customer_name) = '');

-- 6. Safely backfill events ONLY for quotations that have reliable event_type and event_date
INSERT INTO events (customer_id, title, event_type, event_date, venue_name, status)
SELECT DISTINCT
  q.customer_id,
  initcap(btrim(q.event_type)) || ' - ' || COALESCE(NULLIF(btrim(q.event_venue), ''), 'Celebration'),
  btrim(q.event_type),
  q.event_date,
  NULLIF(btrim(q.event_venue), ''),
  CASE WHEN EXISTS (SELECT 1 FROM invoices inv WHERE inv.quotation_id = q.id) THEN 'confirmed' ELSE 'quoted' END
FROM quotations q
WHERE q.event_id IS NULL
  AND q.event_type IS NOT NULL AND btrim(q.event_type) <> ''
  AND q.event_date IS NOT NULL
ON CONFLICT DO NOTHING;

-- Link quotations to matching backfilled events (exact match on customer_id, event_type, event_date, venue)
UPDATE quotations q
SET
  event_id = e.id,
  event_title = COALESCE(q.event_title, e.title)
FROM events e
WHERE q.event_id IS NULL
  AND q.customer_id = e.customer_id
  AND lower(btrim(q.event_type)) = lower(btrim(e.event_type))
  AND q.event_date = e.event_date
  AND COALESCE(btrim(q.event_venue), '') = COALESCE(btrim(e.venue_name), '');

-- Link invoices to their quotation's event_id and event_title
UPDATE invoices i
SET
  event_id = q.event_id,
  event_title = COALESCE(i.event_title, q.event_title)
FROM quotations q
WHERE i.quotation_id = q.id
  AND i.event_id IS NULL
  AND q.event_id IS NOT NULL;

-- 7. Enforce non-null, non-empty customer_name snapshot constraints on quotations and invoices
ALTER TABLE quotations
  ADD CONSTRAINT quotations_customer_name_nonempty_chk CHECK (btrim(customer_name) <> '') NOT VALID;
ALTER TABLE quotations VALIDATE CONSTRAINT quotations_customer_name_nonempty_chk;
ALTER TABLE quotations ALTER COLUMN customer_name SET NOT NULL;

ALTER TABLE invoices
  ADD CONSTRAINT invoices_customer_name_nonempty_chk CHECK (btrim(customer_name) <> '') NOT VALID;
ALTER TABLE invoices VALIDATE CONSTRAINT invoices_customer_name_nonempty_chk;
ALTER TABLE invoices ALTER COLUMN customer_name SET NOT NULL;
