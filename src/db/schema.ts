import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const quotationStatusEnum = pgEnum("quotation_status", [
  "draft",
  "sent",
  "approved",
  "rejected",
  "expired",
  "converted",
]);
export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "issued", "paid", "void"]);
export const pricingModeEnum = pgEnum("pricing_mode", [
  "fixed",
  "fixed_counter",
  "quantity",
  "tier_quantity",
  "per_serving",
  "bulk_package",
  "variant",
  "ingredient",
  "composition",
  "custom",
]);
export const pricingRuleTypeEnum = pgEnum("pricing_rule_type", [
  "fixed",
  "fixed_counter",
  "quantity",
  "tier_quantity",
  "per_serving",
  "bulk_package",
  "variant",
  "ingredient",
  "composition",
  "custom",
]);
export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "bank_transfer",
  "card",
  "online",
  "cheque",
  "other",
]);
export const paymentTypeEnum = pgEnum("payment_type", ["payment", "refund"]);

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 48 }).notNull().unique(),
  name: varchar("name", { length: 96 }).notNull(),
  description: text("description"),
  createdAt: createdAt(),
});

export const permissions = pgTable("permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 96 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roleId: uuid("role_id").notNull().references(() => roles.id),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("users_email_uidx").on(table.email), index("users_role_idx").on(table.roleId)],
);

export const userSessions = pgTable(
  "user_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("user_sessions_user_idx").on(table.userId), index("user_sessions_expiry_idx").on(table.expiresAt)],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 180 }).notNull(),
    mobile: varchar("mobile", { length: 32 }),
    alternateMobile: varchar("alternate_mobile", { length: 32 }),
    whatsapp: varchar("whatsapp", { length: 32 }),
    email: varchar("email", { length: 254 }),
    eventType: varchar("event_type", { length: 120 }),
    eventDate: date("event_date"),
    eventVenue: text("event_venue"),
    billingAddress: text("billing_address"),
    city: varchar("city", { length: 120 }),
    gstin: varchar("gstin", { length: 32 }),
    notes: text("notes"),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("customers_name_idx").on(table.name),
    index("customers_mobile_idx").on(table.mobile),
    index("customers_created_idx").on(table.createdAt),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 180 }).notNull(),
    eventType: varchar("event_type", { length: 120 }).notNull(),
    eventDate: date("event_date"),
    tamilYearName: varchar("tamil_year_name", { length: 64 }),
    tamilMonth: varchar("tamil_month", { length: 48 }),
    tamilDay: integer("tamil_day"),
    tamilDateDisplay: varchar("tamil_date_display", { length: 120 }),
    dateInputMode: varchar("date_input_mode", { length: 16 }),
    rawDateInput: text("raw_date_input"),
    calendarConvention: varchar("calendar_convention", { length: 32 }).notNull().default("thirukanitha"),
    startTime: varchar("start_time", { length: 16 }),
    endTime: varchar("end_time", { length: 16 }),
    venueName: varchar("venue_name", { length: 240 }),
    venueAddress: text("venue_address"),
    city: varchar("city", { length: 120 }),
    district: varchar("district", { length: 120 }),
    state: varchar("state", { length: 120 }).notNull().default("Tamil Nadu"),
    pinCode: varchar("pin_code", { length: 16 }),
    guestCount: integer("guest_count"),
    contactName: varchar("contact_name", { length: 160 }),
    contactPhone: varchar("contact_phone", { length: 32 }),
    requirements: text("requirements"),
    notes: text("notes"),
    status: varchar("status", { length: 32 }).notNull().default("inquiry"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("events_customer_idx").on(table.customerId),
    index("events_date_idx").on(table.eventDate),
    index("events_city_idx").on(table.city),
    index("events_status_idx").on(table.status),
  ],
);

export const counterCategories = pgTable(
  "counter_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("counter_categories_name_uidx").on(table.name), index("counter_categories_active_idx").on(table.isActive)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id").notNull().references(() => counterCategories.id),
    name: varchar("name", { length: 180 }).notNull(),
    description: text("description"),
    pricingMode: pricingModeEnum("pricing_mode").notNull().default("fixed"),
    basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull().default("0"),
    catererPrice: numeric("caterer_price", { precision: 12, scale: 2 }),
    unitLabel: varchar("unit_label", { length: 48 }).notNull().default("serving"),
    minQuantity: numeric("min_quantity", { precision: 10, scale: 2 }),
    maxQuantity: numeric("max_quantity", { precision: 10, scale: 2 }),
    defaultPackageQty: numeric("default_package_qty", { precision: 10, scale: 2 }),
    overageUnitPrice: numeric("overage_unit_price", { precision: 12, scale: 2 }),
    allowComplimentary: boolean("allow_complimentary").notNull().default(true),
    imageUrl: text("image_url"),
    allowCustomerCustomize: boolean("allow_customer_customize").notNull().default(false),
    isAvailable: boolean("is_available").notNull().default(true),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("products_category_idx").on(table.categoryId), index("products_available_idx").on(table.isAvailable)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    priceModifier: numeric("price_modifier", { precision: 12, scale: 2 }).notNull().default("0"),
    unitLabel: varchar("unit_label", { length: 48 }),
    isAvailable: boolean("is_available").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("product_variants_name_uidx").on(table.productId, table.name)],
);

export const productBrands = pgTable(
  "product_brands",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    priceModifier: numeric("price_modifier", { precision: 12, scale: 2 }).notNull().default("0"),
    isAvailable: boolean("is_available").notNull().default(true),
  },
  (table) => [uniqueIndex("product_brands_name_uidx").on(table.productId, table.name)],
);

export const productFlavours = pgTable(
  "product_flavours",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    priceModifier: numeric("price_modifier", { precision: 12, scale: 2 }).notNull().default("0"),
    isAvailable: boolean("is_available").notNull().default(true),
  },
  (table) => [uniqueIndex("product_flavours_name_uidx").on(table.productId, table.name)],
);

export const productIngredients = pgTable(
  "product_ingredients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    price: numeric("price", { precision: 12, scale: 2 }).notNull().default("0"),
    isOptional: boolean("is_optional").notNull().default(true),
    isAvailable: boolean("is_available").notNull().default(true),
  },
  (table) => [uniqueIndex("product_ingredients_name_uidx").on(table.productId, table.name)],
);

export const productPricingRules = pgTable(
  "product_pricing_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    ruleType: pricingRuleTypeEnum("rule_type").notNull(),
    configuration: jsonb("configuration").$type<Record<string, unknown>>().notNull().default({}),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("product_pricing_rules_product_idx").on(table.productId)],
);

export const productOptionGroups = pgTable(
  "product_option_groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    selectionType: varchar("selection_type", { length: 16 }).notNull().default("single"),
    minSelections: integer("min_selections").notNull().default(0),
    maxSelections: integer("max_selections"),
    isRequired: boolean("is_required").notNull().default(false),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [index("product_option_groups_product_idx").on(table.productId)],
);

export const productOptions = pgTable(
  "product_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id").notNull().references(() => productOptionGroups.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    priceDelta: numeric("price_delta", { precision: 12, scale: 2 }).notNull().default("0"),
    isDefault: boolean("is_default").notNull().default(false),
    isAvailable: boolean("is_available").notNull().default(true),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (table) => [index("product_options_group_idx").on(table.groupId)],
);

export const documentCounters = pgTable("document_counters", {
  key: varchar("key", { length: 32 }).primaryKey(),
  lastValue: integer("last_value").notNull().default(0),
  updatedAt: updatedAt(),
});

export const quotations = pgTable(
  "quotations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quotationNumber: varchar("quotation_number", { length: 40 }).notNull().unique(),
    customerId: uuid("customer_id").notNull().references(() => customers.id),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "restrict" }),
    parentQuotationId: uuid("parent_quotation_id"),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    status: quotationStatusEnum("status").notNull().default("draft"),
    orderPricingTier: varchar("order_pricing_tier", { length: 24 }).notNull().default("client"),
    customerName: varchar("customer_name", { length: 180 }).notNull(),
    customerMobile: varchar("customer_mobile", { length: 32 }),
    customerEmail: varchar("customer_email", { length: 254 }),
    customerBillingAddress: text("customer_billing_address"),
    eventTitle: varchar("event_title", { length: 180 }),
    eventType: varchar("event_type", { length: 120 }),
    eventDate: date("event_date"),
    tamilYearName: varchar("tamil_year_name", { length: 64 }),
    tamilMonth: varchar("tamil_month", { length: 48 }),
    tamilDay: integer("tamil_day"),
    tamilDateDisplay: varchar("tamil_date_display", { length: 120 }),
    dateInputMode: varchar("date_input_mode", { length: 16 }),
    rawDateInput: text("raw_date_input"),
    calendarConvention: varchar("calendar_convention", { length: 32 }).notNull().default("thirukanitha"),
    voiceTranscript: text("voice_transcript"),
    eventStartTime: varchar("event_start_time", { length: 16 }),
    eventEndTime: varchar("event_end_time", { length: 16 }),
    eventVenue: text("event_venue"),
    eventVenueAddress: text("event_venue_address"),
    eventCity: varchar("event_city", { length: 120 }),
    eventDistrict: varchar("event_district", { length: 120 }),
    eventState: varchar("event_state", { length: 120 }),
    eventPinCode: varchar("event_pin_code", { length: 16 }),
    guestCount: integer("guest_count"),
    eventContactName: varchar("event_contact_name", { length: 160 }),
    eventContactPhone: varchar("event_contact_phone", { length: 32 }),
    transportCategory: varchar("transport_category", { length: 32 }),
    transportIncluded: boolean("transport_included").notNull().default(false),
    transportCharge: numeric("transport_charge", { precision: 12, scale: 2 }).notNull().default("0"),
    transportInternalCost: numeric("transport_internal_cost", { precision: 12, scale: 2 }),
    transportDistanceKm: integer("transport_distance_km"),
    transportDescription: text("transport_description"),
    transportExpenses: jsonb("transport_expenses").$type<Record<string, unknown>>().notNull().default({}),
    isGstApplied: boolean("is_gst_applied").notNull().default(false),
    businessGstin: varchar("business_gstin", { length: 32 }),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    additionalCharges: numeric("additional_charges", { precision: 12, scale: 2 }).notNull().default("0"),
    discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
    taxRate: numeric("tax_rate", { precision: 6, scale: 3 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
    terms: text("terms"),
    customerRequirements: text("customer_requirements"),
    publicTokenHash: varchar("public_token_hash", { length: 128 }),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    allowCustomerEdits: boolean("allow_customer_edits").notNull().default(false),
    revisionNumber: integer("revision_number").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("quotations_public_token_uidx").on(table.publicTokenHash),
    index("quotations_customer_idx").on(table.customerId),
    index("quotations_status_idx").on(table.status),
    index("quotations_event_date_idx").on(table.eventDate),
    index("quotations_created_idx").on(table.createdAt),
  ],
);

export const quotationItems = pgTable(
  "quotation_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    categoryName: varchar("category_name", { length: 120 }).notNull(),
    productName: varchar("product_name", { length: 180 }).notNull(),
    productDescription: text("product_description"),
    configuration: jsonb("configuration").$type<Record<string, unknown>>().notNull().default({}),
    pricingMode: varchar("pricing_mode", { length: 32 }),
    quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1"),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
    isComplimentary: boolean("is_complimentary").notNull().default(false),
    complimentaryReason: text("complimentary_reason"),
    notionalValue: numeric("notional_value", { precision: 12, scale: 2 }),
    priceOverrideReason: text("price_override_reason"),
    packageIncludedQty: numeric("package_included_qty", { precision: 10, scale: 2 }),
    overageUnitPrice: numeric("overage_unit_price", { precision: 12, scale: 2 }),
    allowCustomerCustomize: boolean("allow_customer_customize").notNull().default(false),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (table) => [index("quotation_items_quote_idx").on(table.quotationId), index("quotation_items_product_idx").on(table.productId)],
);

export const quotationItemCustomizations = pgTable("quotation_item_customizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  quotationItemId: uuid("quotation_item_id").notNull().references(() => quotationItems.id, { onDelete: "cascade" }),
  customizationKey: varchar("customization_key", { length: 96 }).notNull(),
  label: varchar("label", { length: 120 }).notNull(),
  value: jsonb("value").$type<unknown>(),
  priceAdjustment: numeric("price_adjustment", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const quotationRevisions = pgTable(
  "quotation_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
    revisionNumber: integer("revision_number").notNull(),
    changedById: uuid("changed_by_id").references(() => users.id, { onDelete: "set null" }),
    changeSummary: text("change_summary"),
    revisionReason: text("revision_reason"),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("quotation_revisions_number_uidx").on(table.quotationId, table.revisionNumber)],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceNumber: varchar("invoice_number", { length: 40 }).notNull().unique(),
    quotationId: uuid("quotation_id").references(() => quotations.id),
    customerId: uuid("customer_id").notNull().references(() => customers.id),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "restrict" }),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    status: invoiceStatusEnum("status").notNull().default("issued"),
    orderPricingTier: varchar("order_pricing_tier", { length: 24 }).notNull().default("client"),
    customerName: varchar("customer_name", { length: 180 }).notNull(),
    customerMobile: varchar("customer_mobile", { length: 32 }),
    customerEmail: varchar("customer_email", { length: 254 }),
    customerBillingAddress: text("customer_billing_address"),
    eventTitle: varchar("event_title", { length: 180 }),
    eventType: varchar("event_type", { length: 120 }),
    eventDate: date("event_date"),
    tamilYearName: varchar("tamil_year_name", { length: 64 }),
    tamilMonth: varchar("tamil_month", { length: 48 }),
    tamilDay: integer("tamil_day"),
    tamilDateDisplay: varchar("tamil_date_display", { length: 120 }),
    dateInputMode: varchar("date_input_mode", { length: 16 }),
    rawDateInput: text("raw_date_input"),
    calendarConvention: varchar("calendar_convention", { length: 32 }).notNull().default("thirukanitha"),
    eventStartTime: varchar("event_start_time", { length: 16 }),
    eventEndTime: varchar("event_end_time", { length: 16 }),
    eventVenue: text("event_venue"),
    eventVenueAddress: text("event_venue_address"),
    eventCity: varchar("event_city", { length: 120 }),
    eventDistrict: varchar("event_district", { length: 120 }),
    eventState: varchar("event_state", { length: 120 }),
    eventPinCode: varchar("event_pin_code", { length: 16 }),
    guestCount: integer("guest_count"),
    eventContactName: varchar("event_contact_name", { length: 160 }),
    eventContactPhone: varchar("event_contact_phone", { length: 32 }),
    transportCategory: varchar("transport_category", { length: 32 }),
    transportIncluded: boolean("transport_included").notNull().default(false),
    transportCharge: numeric("transport_charge", { precision: 12, scale: 2 }).notNull().default("0"),
    transportInternalCost: numeric("transport_internal_cost", { precision: 12, scale: 2 }),
    transportDistanceKm: integer("transport_distance_km"),
    transportDescription: text("transport_description"),
    transportExpenses: jsonb("transport_expenses").$type<Record<string, unknown>>().notNull().default({}),
    isGstApplied: boolean("is_gst_applied").notNull().default(false),
    businessGstin: varchar("business_gstin", { length: 32 }),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    additionalCharges: numeric("additional_charges", { precision: 12, scale: 2 }).notNull().default("0"),
    discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
    taxRate: numeric("tax_rate", { precision: 6, scale: 3 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    amountPaid: numeric("amount_paid", { precision: 12, scale: 2 }).notNull().default("0"),
    balanceAmount: numeric("balance_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
    terms: text("terms"),
    publicTokenHash: varchar("public_token_hash", { length: 128 }),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("invoices_quotation_uidx").on(table.quotationId),
    uniqueIndex("invoices_public_token_uidx").on(table.publicTokenHash),
    index("invoices_customer_idx").on(table.customerId),
    index("invoices_status_idx").on(table.status),
    index("invoices_created_idx").on(table.createdAt),
  ],
);

export const invoiceItems = pgTable(
  "invoice_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    categoryName: varchar("category_name", { length: 120 }).notNull(),
    productName: varchar("product_name", { length: 180 }).notNull(),
    productDescription: text("product_description"),
    configuration: jsonb("configuration").$type<Record<string, unknown>>().notNull().default({}),
    pricingMode: varchar("pricing_mode", { length: 32 }),
    quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
    isComplimentary: boolean("is_complimentary").notNull().default(false),
    complimentaryReason: text("complimentary_reason"),
    notionalValue: numeric("notional_value", { precision: 12, scale: 2 }),
    priceOverrideReason: text("price_override_reason"),
    packageIncludedQty: numeric("package_included_qty", { precision: 10, scale: 2 }),
    overageUnitPrice: numeric("overage_unit_price", { precision: 12, scale: 2 }),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (table) => [index("invoice_items_invoice_idx").on(table.invoiceId)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "restrict" }),
    type: paymentTypeEnum("type").notNull().default("payment"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: paymentMethodEnum("method").notNull().default("cash"),
    paymentDate: date("payment_date").notNull(),
    transactionReference: varchar("transaction_reference", { length: 160 }),
    notes: text("notes"),
    recordedById: uuid("recorded_by_id").references(() => users.id, { onDelete: "set null" }),
    idempotencyKey: varchar("idempotency_key", { length: 64 }),
    requestFingerprint: varchar("request_fingerprint", { length: 64 }),
    parentPaymentId: uuid("parent_payment_id"),
    createdAt: createdAt(),
  },
  (table) => [
    index("payments_invoice_idx").on(table.invoiceId),
    index("payments_date_idx").on(table.paymentDate),
    index("payments_parent_idx").on(table.parentPaymentId),
    uniqueIndex("payments_idempotency_uidx").on(table.idempotencyKey),
  ],
);

export const paymentReceipts = pgTable(
  "payment_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "cascade" }),
    receiptNumber: varchar("receipt_number", { length: 40 }).notNull().unique(),
    publicTokenHash: varchar("public_token_hash", { length: 128 }).notNull().unique(),
    createdAt: createdAt(),
  },
  (table) => [index("payment_receipts_payment_idx").on(table.paymentId)],
);

export const businessSettings = pgTable(
  "business_settings",
  {
    key: varchar("key", { length: 96 }).primaryKey(),
    value: jsonb("value").$type<unknown>().notNull(),
    updatedAt: updatedAt(),
  },
);

export const documentTemplates = pgTable(
  "document_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: varchar("kind", { length: 32 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull().default({}),
    isActive: boolean("is_active").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("document_templates_kind_idx").on(table.kind)],
);

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 96 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: uuid("entity_id"),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [index("activity_logs_actor_idx").on(table.actorId), index("activity_logs_entity_idx").on(table.entityType, table.entityId), index("activity_logs_created_idx").on(table.createdAt)],
);

export const publicAccessLogs = pgTable(
  "public_access_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    resourceType: varchar("resource_type", { length: 32 }).notNull(),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    action: varchar("action", { length: 48 }).notNull().default("view"),
    accessedAt: timestamp("accessed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("public_access_logs_token_idx").on(table.tokenHash), index("public_access_logs_accessed_idx").on(table.accessedAt)],
);
