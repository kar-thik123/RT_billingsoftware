# Royal Treats — Architecture & PostgreSQL Model

## Technology and trust boundaries

- **Web:** Next.js App Router and React; responsive admin workspace and token-based customer portals.
- **API:** same-origin REST Route Handlers under `src/app/api`; every write, price calculation, approval, invoice conversion, and payment mutation runs on the server.
- **Database:** PostgreSQL accessed only by the server through `pg` and Drizzle ORM. `DATABASE_URL` is supplied by the deployment environment; it is never exposed to browser code.
- **Authentication:** application-managed, opaque random session cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production). Only a SHA-256 digest of each session/public token is stored. Passwords use salted scrypt hashes. Administrators and staff are stored as database roles.
- **Documents:** document line items contain immutable name/description/configuration/price snapshots; public URLs use unguessable bearer tokens, expiry timestamps, and revocation fields. PDF rendering is server-side.
- **Deployment:** portable Node.js/Next.js process plus PostgreSQL; no vendor-specific auth, database, or storage dependency.

## Relational ER diagram

```mermaid
erDiagram
  ROLES ||--o{ USERS : grants
  ROLES ||--o{ ROLE_PERMISSIONS : has
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : assigned
  USERS ||--o{ USER_SESSIONS : owns
  USERS ||--o{ QUOTATIONS : creates
  USERS ||--o{ INVOICES : creates
  USERS ||--o{ PAYMENTS : records
  USERS ||--o{ QUOTATION_REVISIONS : changes
  USERS ||--o{ ACTIVITY_LOGS : performs
  CUSTOMERS ||--o{ QUOTATIONS : requests
  CUSTOMERS ||--o{ INVOICES : billed
  COUNTER_CATEGORIES ||--o{ PRODUCTS : groups
  PRODUCTS ||--o{ PRODUCT_VARIANTS : offers
  PRODUCTS ||--o{ PRODUCT_BRANDS : offers
  PRODUCTS ||--o{ PRODUCT_FLAVOURS : offers
  PRODUCTS ||--o{ PRODUCT_INGREDIENTS : contains
  PRODUCTS ||--o{ PRODUCT_PRICING_RULES : priced_by
  QUOTATIONS ||--|{ QUOTATION_ITEMS : snapshots
  QUOTATION_ITEMS ||--o{ QUOTATION_ITEM_CUSTOMIZATIONS : configures
  QUOTATIONS ||--o{ QUOTATION_REVISIONS : versions
  QUOTATIONS o|--o| INVOICES : converts_to
  INVOICES ||--|{ INVOICE_ITEMS : snapshots
  INVOICES ||--o{ PAYMENTS : receives
  PAYMENTS ||--o| PAYMENT_RECEIPTS : acknowledged_by
  DOCUMENT_COUNTERS ||--o{ QUOTATIONS : numbers
  DOCUMENT_COUNTERS ||--o{ INVOICES : numbers
  DOCUMENT_TEMPLATES }o--o{ BUSINESS_SETTINGS : configured_by
  USERS o|--o{ ACTIVITY_LOGS : actor
```

`DOCUMENT_COUNTERS` is a key/value row locked inside a database transaction when a quotation, invoice, or receipt number is allocated. Catalog references on line items are nullable so a product may later be archived without altering historical documents. The item snapshot is authoritative for what the customer approved and what was billed.

## Main table groups

- **Identity and audit:** `roles`, `permissions`, `role_permissions`, `users`, `user_sessions`, `activity_logs`.
- **Customer and catalog:** `customers`, `counter_categories`, `products`, `product_variants`, `product_brands`, `product_flavours`, `product_ingredients`, `product_pricing_rules`.
- **Quotation:** `quotations`, `quotation_items`, `quotation_item_customizations`, `quotation_revisions`.
- **Billing:** `invoices`, `invoice_items`, `payments`, `payment_receipts`.
- **Configuration and sharing:** `business_settings`, `document_templates`, `document_counters`, `public_access_logs`.

All primary entities use UUID keys, timestamptz creation/update fields, foreign keys, soft deletion/archive fields where catalog/customer history must remain available, uniqueness constraints for logins and document numbers, and indexes for customer, status, event date, public-token digest, and transaction lookups.

## Application workflow

1. An administrator creates the first workspace account, then invites staff and manages role/permission assignments.
2. Staff create customers and maintain configurable counter categories, products, brands, flavours, variants, ingredients, and pricing rules.
3. A quotation selects the customer and event, then one or more products/options. The server loads live catalog rules, validates quantities/customizations, calculates line totals and charges, snapshots every line, and allocates a unique quotation reference in a transaction.
4. The customer receives a secure, expiring public link. The portal records accesses and can collect requirements and an approval/rejection. Permitted edits create a revision rather than rewriting the original audit trail.
5. Staff convert an approved quotation to one invoice in a transaction. Invoice lines retain their quotation snapshot; a separately allocated invoice reference and secure share link are returned.
6. Staff record advances, partial/final payments, or refunds. Invoice balances and paid status are recalculated under a row lock; each payment receives a sequential receipt.
7. Reports aggregate persisted quotation, invoice, payment, customer, counter, and product data with a date range.

## REST endpoint map

- `POST /api/auth/setup` — one-time first administrator bootstrap; optionally requires `ADMIN_SETUP_SECRET`.
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session` — session lifecycle.
- `GET /api/dashboard` — date-range business summary and activity.
- `GET|POST /api/customers` — search/list and create customers.
- `GET|POST /api/catalog/categories` — list/create counter categories.
- `GET|POST /api/catalog/products` — list/create products and dynamic options.
- `GET|POST /api/quotations` — list and create server-priced quotation snapshots.
- `GET /api/quotations/[token]`, `POST /api/quotations/[token]/decision` — public review and customer response.
- `GET|POST /api/invoices`, `POST /api/invoices/[id]/share` — list, transaction-safe conversion, and link regeneration.
- `GET /api/invoices/[token]`, `GET /api/invoices/[token]/pdf` — public invoice and server-rendered PDF.
- `GET|POST /api/payments` — payment history and transaction-safe payment/refund/receipt creation.
- `GET /api/receipts/[token]`, `GET /api/receipts/[token]/pdf` — public payment receipt and PDF.
- `GET /api/reports` — date-filtered summaries, product/counter/customer sales, CSV, and PDF.
- `GET|PUT /api/settings`, `GET|POST /api/team`, `PATCH /api/team/[id]` — administrator settings and role-aware user management.

Internal UUIDs are not used as public document references. Public routes accept only high-entropy bearer tokens and return only the fields needed for that customer document.

## UI routes and folder structure

- `/login` — sign in or one-time workspace setup.
- `/dashboard`, `/quotations`, `/customers`, `/catalog`, `/invoices`, `/payments`, `/reports`, `/team`, `/settings` — authenticated workspace modules.
- `/quotation/[token]`, `/invoice/[token]` — public customer portals.
- `src/app/api/**` — REST API, `src/db/schema.ts` — relational source of truth, `drizzle/` — generated SQL migrations, `src/lib/` — security, session, pricing, and document services, `src/components/` — reusable shell and forms.

## Migration and local deployment

1. Set `DATABASE_URL` in the server environment.
2. Generate a reviewed SQL migration with `npx drizzle-kit generate`.
3. Apply it to PostgreSQL with `npx drizzle-kit migrate` (or use `npx drizzle-kit push` for a fresh local sandbox).
4. Set `ADMIN_SETUP_SECRET` before exposing first-run setup if desired, then create the administrator once.
5. Build and run with `npm run build` and `npm run start` behind a TLS-terminating reverse proxy.
