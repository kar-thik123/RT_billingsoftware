import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  activityLogs,
  businessSettings,
  counterCategories,
  customers,
  documentCounters,
  events,
  invoices,
  productBrands,
  productFlavours,
  productIngredients,
  productOptionGroups,
  productOptions,
  productPricingRules,
  products,
  productVariants,
  quotationItems,
  quotationRevisions,
  quotations,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { objectValue } from "@/lib/http";
import {
  buildPricingSnapshot,
  calculateQuotationTotalsPaise,
  priceLineFromConfiguration,
} from "@/lib/pricing";
import { sanitizeCustomerProductName, sanitizeItemDescriptionForFlavour } from "@/lib/quotation-display";
import { normalizeTransportPayload } from "@/lib/transport";
import { resolveDualCalendarInput } from "@/lib/tamil-calendar/parser";
import {
  formatPaiseToDecimal,
  formatQuantityHundredths,
  formatTaxRateMilliPercent,
  parsePaise,
  parseTaxRateMilliPercent,
} from "@/lib/money";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

type QuoteItemInput = {
  productId?: unknown;
  quantity?: unknown;
  pricingMode?: unknown;
  overrideUnitPrice?: unknown;
  priceOverrideReason?: unknown;
  packageIncludedQty?: unknown;
  overageUnitPrice?: unknown;
  isComplimentary?: unknown;
  complimentaryReason?: unknown;
  selectedOptionIds?: unknown;
  variantId?: unknown;
  brandId?: unknown;
  flavourId?: unknown;
  ingredientIds?: unknown;
};

const allowedQuotePricingModes = [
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
] as const;

const asText = (value: unknown) => typeof value === "string" ? value.trim() : "";

async function allocateDocumentNumber(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], key: string, prefix: string) {
  await tx.insert(documentCounters).values({ key, lastValue: 0 }).onConflictDoNothing();
  const [counter] = await tx.update(documentCounters)
    .set({ lastValue: sql`${documentCounters.lastValue} + 1`, updatedAt: new Date() })
    .where(eq(documentCounters.key, key))
    .returning({ value: documentCounters.lastValue });
  return `${prefix}-${new Date().getFullYear()}-${String(counter.value).padStart(4, "0")}`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view quotations" }, { status: 401 });
  const status = new URL(request.url).searchParams.get("status");
  const allowedStatuses = ["draft", "sent", "approved", "rejected", "expired", "converted"] as const;
  const statusFilter = allowedStatuses.includes(status as (typeof allowedStatuses)[number]) ? eq(quotations.status, status as (typeof allowedStatuses)[number]) : undefined;
  const rows = await db.select({
    id: quotations.id,
    quotationNumber: quotations.quotationNumber,
    customerId: quotations.customerId,
    eventId: quotations.eventId,
    parentQuotationId: quotations.parentQuotationId,
    revisionNumber: quotations.revisionNumber,
    customerName: quotations.customerName,
    customerEmail: quotations.customerEmail,
    customerWhatsapp: customers.whatsapp,
    status: quotations.status,
    orderPricingTier: quotations.orderPricingTier,
    eventTitle: quotations.eventTitle,
    eventType: quotations.eventType,
    eventDate: quotations.eventDate,
    eventVenue: quotations.eventVenue,
    eventCity: quotations.eventCity,
    eventDistrict: quotations.eventDistrict,
    eventState: quotations.eventState,
    transportCategory: quotations.transportCategory,
    transportIncluded: quotations.transportIncluded,
    transportCharge: quotations.transportCharge,
    isGstApplied: quotations.isGstApplied,
    guestCount: quotations.guestCount,
    subtotal: quotations.subtotal,
    additionalCharges: quotations.additionalCharges,
    discount: quotations.discount,
    taxAmount: quotations.taxAmount,
    totalAmount: quotations.totalAmount,
    allowCustomerEdits: quotations.allowCustomerEdits,
    customerRequirements: quotations.customerRequirements,
    linkActive: sql<boolean>`${quotations.publicTokenHash} is not null and ${quotations.revokedAt} is null and (${quotations.tokenExpiresAt} is null or ${quotations.tokenExpiresAt} > now())`,
    createdAt: quotations.createdAt,
    invoiceNumber: invoices.invoiceNumber,
  }).from(quotations).innerJoin(customers, eq(quotations.customerId, customers.id))
    .leftJoin(invoices, eq(invoices.quotationId, quotations.id))
    .where(statusFilter).orderBy(desc(quotations.createdAt)).limit(200);
  return NextResponse.json({ quotations: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to create a quotation" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  const customerId = asText(body.customerId);
  const rawItems = Array.isArray(body.items) ? body.items as QuoteItemInput[] : [];
  if (!customerId) return NextResponse.json({ error: "Choose a customer" }, { status: 400 });
  if (rawItems.length < 1 || rawItems.length > 60) return NextResponse.json({ error: "Add between 1 and 60 quotation items" }, { status: 400 });

  const [customer] = await db.select().from(customers).where(and(eq(customers.id, customerId), eq(customers.isArchived, false))).limit(1);
  if (!customer) return NextResponse.json({ error: "Choose an active customer" }, { status: 404 });

  const parentQuotationId = asText(body.parentQuotationId) || null;
  let parentQuotation: typeof quotations.$inferSelect | null = null;
  if (parentQuotationId) {
    const [foundParent] = await db.select().from(quotations).where(and(eq(quotations.id, parentQuotationId), eq(quotations.customerId, customerId))).limit(1);
    if (!foundParent) return NextResponse.json({ error: "Parent quotation not found for this customer" }, { status: 404 });
    if (foundParent.status !== "approved" && foundParent.status !== "converted") {
      return NextResponse.json({ error: "Change-order quotations can only be created from approved or invoiced quotations" }, { status: 409 });
    }
    parentQuotation = foundParent;
  }

  const eventId = asText(body.eventId) || parentQuotation?.eventId || null;
  let linkedEvent: typeof events.$inferSelect | null = null;
  if (eventId) {
    const [foundEvent] = await db.select().from(events).where(and(eq(events.id, eventId), eq(events.customerId, customerId))).limit(1);
    if (!foundEvent) return NextResponse.json({ error: "Selected event does not belong to this customer" }, { status: 400 });
    linkedEvent = foundEvent;
  }

  const orderPricingTier = body.orderPricingTier === "caterer" ? "caterer" : "client";
  const settingRows = await db.select().from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1);
  const profile = objectValue(settingRows[0]?.value);
  const gstRegistered = Boolean(profile.gstRegistered);
  const requestedGstApplied = typeof body.isGstApplied === "boolean" ? body.isGstApplied : gstRegistered;
  const eventCityVal = asText(body.eventCity) || linkedEvent?.city || null;
  const eventDistrictVal = asText(body.eventDistrict) || linkedEvent?.district || null;
  const eventStateVal = asText(body.eventState) || linkedEvent?.state || "Tamil Nadu";
  const eventPinCodeVal = asText(body.eventPinCode) || linkedEvent?.pinCode || null;
  let additionalChargesPaise: bigint;
  let discountPaise: bigint;
  let taxRateMilliPercent: bigint;
  let transport: ReturnType<typeof normalizeTransportPayload>;
  try {
    additionalChargesPaise = parsePaise(body.additionalCharges ?? 0, "Additional charges", { minPaise: 0n, maxPaise: 1_000_000_000n });
    discountPaise = parsePaise(body.discount ?? 0, "Discount", { minPaise: 0n, maxPaise: 1_000_000_000n });
    const defaultTaxRate = requestedGstApplied ? (profile.taxRate ?? 0) : 0;
    taxRateMilliPercent = parseTaxRateMilliPercent(body.taxRate ?? defaultTaxRate, "Tax rate");
    transport = normalizeTransportPayload(body, {
      eventCity: eventCityVal,
      eventDistrict: eventDistrictVal,
      eventState: eventStateVal,
      operatingCity: typeof profile.operatingCity === "string" ? profile.operatingCity : "Coimbatore",
      operatingState: typeof profile.operatingState === "string" ? profile.operatingState : "Tamil Nadu",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid quotation totals" }, { status: 400 });
  }
  const effectiveGstApplied = requestedGstApplied || taxRateMilliPercent > 0n;
  const businessGstin =
    effectiveGstApplied && typeof profile.gstin === "string" && profile.gstin.trim()
      ? profile.gstin.trim().slice(0, 32)
      : null;
  const requestedDate = asText(body.eventDate) || linkedEvent?.eventDate || null;
  if (requestedDate && Number.isNaN(new Date(requestedDate).getTime())) return NextResponse.json({ error: "Enter a valid event date" }, { status: 400 });

  let guestCount: number | null = linkedEvent?.guestCount ?? null;
  if (body.guestCount !== undefined && body.guestCount !== null && String(body.guestCount).trim() !== "") {
    const parsedGuests = Number(body.guestCount);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 1_000_000) {
      return NextResponse.json({ error: "Guest count must be a positive whole number" }, { status: 400 });
    }
    guestCount = parsedGuests;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const lineSnapshots: Array<{
        productId: string;
        categoryName: string;
        productName: string;
        productDescription: string | null;
        configuration: Record<string, unknown>;
        pricingMode: string;
        quantityHundredths: bigint;
        unitPricePaise: bigint;
        lineTotalPaise: bigint;
        isComplimentary: boolean;
        complimentaryReason: string | null;
        notionalValuePaise: bigint;
        priceOverrideReason: string | null;
        packageIncludedQty: string | null;
        overageUnitPrice: string | null;
        allowCustomerCustomize: boolean;
      }> = [];

      for (let index = 0; index < rawItems.length; index += 1) {
        const input = rawItems[index];
        const productId = asText(input.productId);
        if (!productId) throw new Error(`Quotation line ${index + 1} needs a product`);
        const [productRow] = await tx.select({
          product: products,
          categoryName: counterCategories.name,
          categoryActive: counterCategories.isActive,
        }).from(products).innerJoin(counterCategories, eq(products.categoryId, counterCategories.id))
          .where(and(eq(products.id, productId), eq(products.isAvailable, true), isNull(products.deletedAt), isNull(counterCategories.deletedAt), eq(counterCategories.isActive, true))).limit(1);
        if (!productRow) throw new Error(`A selected product is no longer available (line ${index + 1})`);
        const product = productRow.product;

        const effectivePricingMode = typeof input.pricingMode === "string" && allowedQuotePricingModes.includes(input.pricingMode as (typeof allowedQuotePricingModes)[number])
          ? input.pricingMode
          : product.pricingMode;

        const isComplimentary = input.isComplimentary === true;
        if (isComplimentary && !product.allowComplimentary) {
          throw new Error(`${product.name} cannot be marked complimentary`);
        }

        // Build the pricingSnapshot from the live catalog + any quotation-level overrides.
        let tiers: Array<{ minQuantity?: unknown; unitPrice?: unknown }> = [];
        if (effectivePricingMode === "quantity" || effectivePricingMode === "tier_quantity") {
          const rules = await tx.select().from(productPricingRules)
            .where(and(eq(productPricingRules.productId, product.id), eq(productPricingRules.isActive, true)))
            .orderBy(desc(productPricingRules.updatedAt));
          const ruleConfiguration = objectValue(rules[0]?.configuration);
          tiers = Array.isArray(ruleConfiguration.tiers)
            ? ruleConfiguration.tiers.filter((t): t is Record<string, unknown> => t !== null && typeof t === "object")
            : [];
        }

        const overrideUnitPrice = input.overrideUnitPrice !== undefined && input.overrideUnitPrice !== null && String(input.overrideUnitPrice).trim() !== ""
          ? input.overrideUnitPrice
          : undefined;
        const packageIncludedQtyInput = input.packageIncludedQty !== undefined && input.packageIncludedQty !== null && String(input.packageIncludedQty).trim() !== ""
          ? input.packageIncludedQty
          : product.defaultPackageQty;
        const overageUnitPriceInput = input.overageUnitPrice !== undefined && input.overageUnitPrice !== null && String(input.overageUnitPrice).trim() !== ""
          ? input.overageUnitPrice
          : product.overageUnitPrice;

        const tierBasePrice =
          orderPricingTier === "caterer" && product.catererPrice !== null
            ? product.catererPrice
            : product.basePrice;
        const pricingSnapshot = buildPricingSnapshot({
          basePrice: tierBasePrice,
          minQuantity: product.minQuantity,
          maxQuantity: product.maxQuantity,
          tiers,
          packageIncludedQty: packageIncludedQtyInput,
          overageUnitPrice: overageUnitPriceInput,
          overrideUnitPrice,
        });

        const configuration: Record<string, unknown> = {
          pricingMode: effectivePricingMode,
          unitLabel: product.unitLabel,
          pricingSnapshot,
        };

        // Validate and attach generic option groups (e.g. Fruit Bowl 4-Fruit / 7-Fruit, toppings)
        const groups = await tx.select().from(productOptionGroups)
          .where(eq(productOptionGroups.productId, product.id))
          .orderBy(asc(productOptionGroups.displayOrder));
        if (groups.length > 0) {
          const groupOptions = await tx.select().from(productOptions)
            .where(and(inArray(productOptions.groupId, groups.map((g) => g.id)), eq(productOptions.isAvailable, true)));
          const optionById = new Map(groupOptions.map((o) => [o.id, o]));
          const rawSelected = Array.isArray(input.selectedOptionIds)
            ? [...new Set(input.selectedOptionIds.filter((id): id is string => typeof id === "string"))]
            : [];
          const selectedForLine: Array<{ id: string; groupId: string; groupName: string; name: string; priceDelta: string }> = [];

          for (const g of groups) {
            const chosenInGroup = rawSelected.filter((id) => optionById.get(id)?.groupId === g.id);
            const minReq = Math.max(g.isRequired ? 1 : 0, g.minSelections);
            if (chosenInGroup.length < minReq) {
              throw new Error(`Select at least ${minReq} option(s) for ${g.name} on ${product.name}`);
            }
            if (g.selectionType === "single" && chosenInGroup.length > 1) {
              throw new Error(`Select only 1 option for ${g.name} on ${product.name}`);
            }
            if (g.maxSelections !== null && chosenInGroup.length > g.maxSelections) {
              throw new Error(`Select at most ${g.maxSelections} option(s) for ${g.name} on ${product.name}`);
            }
            for (const optId of chosenInGroup) {
              const opt = optionById.get(optId)!;
              selectedForLine.push({ id: opt.id, groupId: g.id, groupName: g.name, name: opt.name, priceDelta: opt.priceDelta });
            }
          }
          if (selectedForLine.length) configuration.selectedOptions = selectedForLine;
        }

        const variantId = asText(input.variantId);
        if (variantId) {
          const [variant] = await tx.select().from(productVariants).where(and(eq(productVariants.id, variantId), eq(productVariants.productId, product.id), eq(productVariants.isAvailable, true))).limit(1);
          if (!variant) throw new Error(`The selected variant for ${product.name} is unavailable`);
          configuration.variant = { id: variant.id, name: variant.name, priceModifier: variant.priceModifier };
        }
        const brandId = asText(input.brandId);
        if (brandId) {
          const [brand] = await tx.select().from(productBrands).where(and(eq(productBrands.id, brandId), eq(productBrands.productId, product.id), eq(productBrands.isAvailable, true))).limit(1);
          if (!brand) throw new Error(`The selected brand for ${product.name} is unavailable`);
          configuration.brand = { id: brand.id, name: brand.name, priceModifier: brand.priceModifier };
        }
        const flavourId = asText(input.flavourId);
        let selectedFlavourName: string | null = null;
        let allProductFlavourNames: string[] = [];
        if (flavourId) {
          const productFlavourRows = await tx.select({
            id: productFlavours.id,
            name: productFlavours.name,
            priceModifier: productFlavours.priceModifier,
            isAvailable: productFlavours.isAvailable,
          }).from(productFlavours).where(eq(productFlavours.productId, product.id));
          allProductFlavourNames = productFlavourRows.map((f) => f.name);
          const flavour = productFlavourRows.find((f) => f.id === flavourId && f.isAvailable);
          if (!flavour) throw new Error(`The selected flavour for ${product.name} is unavailable`);
          selectedFlavourName = flavour.name;
          configuration.flavour = { id: flavour.id, name: flavour.name, priceModifier: flavour.priceModifier };
        }
        const ingredientIds = Array.isArray(input.ingredientIds) ? input.ingredientIds.filter((id): id is string => typeof id === "string") : [];
        if (ingredientIds.length) {
          const uniqueIngredientIds = [...new Set(ingredientIds)];
          const selectedIngredients = await tx.select().from(productIngredients)
            .where(and(inArray(productIngredients.id, uniqueIngredientIds), eq(productIngredients.productId, product.id), eq(productIngredients.isAvailable, true)));
          if (selectedIngredients.length !== uniqueIngredientIds.length) throw new Error(`An ingredient for ${product.name} is unavailable`);
          configuration.ingredients = selectedIngredients.map((ingredient) => ({ id: ingredient.id, name: ingredient.name, price: ingredient.price }));
        }

        // All pricing calculated server-side using BigInt via priceLineFromConfiguration.
        const { quantityHundredths, unitPricePaise, lineTotalPaise, notionalValuePaise, updatedConfiguration } = priceLineFromConfiguration({
          productName: product.name,
          quantityInput: input.quantity ?? product.minQuantity ?? "1",
          configuration,
          isComplimentary,
        });

        const priceOverrideReason = overrideUnitPrice !== undefined ? asText(input.priceOverrideReason) || null : null;
        const cleanProductName = sanitizeCustomerProductName(product.name, updatedConfiguration, priceOverrideReason);
        const cleanDescription = sanitizeItemDescriptionForFlavour({
          description: product.description,
          selectedFlavourName,
          allProductFlavourNames,
        });

        lineSnapshots.push({
          productId: product.id,
          categoryName: productRow.categoryName,
          productName: cleanProductName,
          productDescription: cleanDescription,
          configuration: updatedConfiguration,
          pricingMode: effectivePricingMode,
          quantityHundredths,
          unitPricePaise,
          lineTotalPaise,
          isComplimentary,
          complimentaryReason: isComplimentary ? asText(input.complimentaryReason) || null : null,
          notionalValuePaise,
          priceOverrideReason,
          packageIncludedQty: pricingSnapshot.packageIncludedQty ?? null,
          overageUnitPrice: pricingSnapshot.overageUnitPrice ?? null,
          allowCustomerCustomize: product.allowCustomerCustomize,
        });
      }

      const { subtotalPaise, taxAmountPaise, totalAmountPaise } = calculateQuotationTotalsPaise({
        lineTotalsPaise: lineSnapshots.map((l) => l.lineTotalPaise),
        transportChargePaise: transport.transportChargePaise,
        additionalChargesPaise,
        discountPaise,
        taxRateMilliPercent,
      });

      const formattedTaxRate = formatTaxRateMilliPercent(taxRateMilliPercent);
      const quotationNumber = await allocateDocumentNumber(tx, "quotation", "RTQ");
      const publicToken = createPublicToken();
      const validityDays = Math.min(90, Math.max(1, Number(profile.quotationValidityDays ?? 14)));
      const tokenExpiresAt = new Date(Date.now() + validityDays * 86_400_000);
      const [quotation] = await tx.insert(quotations).values({
        quotationNumber,
        customerId,
        eventId: linkedEvent?.id ?? null,
        parentQuotationId: parentQuotation?.id ?? null,
        createdById: user.id,
        status: "sent",
        orderPricingTier,
        customerName: customer.name,
        customerMobile: customer.mobile,
        customerEmail: customer.email,
        customerBillingAddress: customer.billingAddress,
        eventTitle: asText(body.eventTitle) || linkedEvent?.title || null,
        eventType: asText(body.eventType) || linkedEvent?.eventType || null,
        eventDate: requestedDate,
        ...(() => {
          const resolvedCal = requestedDate
            ? resolveDualCalendarInput({
                gregorianInput: requestedDate,
                tamilInput: asText(body.tamilDateDisplay) || null,
              })
            : null;
          return {
            tamilYearName: asText(body.tamilYearName) || resolvedCal?.tamilDate?.tamilYearEn || linkedEvent?.tamilYearName || null,
            tamilMonth: asText(body.tamilMonth) || resolvedCal?.tamilDate?.monthEn || linkedEvent?.tamilMonth || null,
            tamilDay: typeof body.tamilDay === "number" ? body.tamilDay : resolvedCal?.tamilDate?.day ?? linkedEvent?.tamilDay ?? null,
            tamilDateDisplay: asText(body.tamilDateDisplay) || resolvedCal?.tamilDate?.formattedEn || linkedEvent?.tamilDateDisplay || null,
            dateInputMode: asText(body.dateInputMode) || resolvedCal?.dateInputMode || linkedEvent?.dateInputMode || null,
            rawDateInput: asText(body.rawDateInput) || linkedEvent?.rawDateInput || null,
            calendarConvention: "thirukanitha",
          };
        })(),
        eventStartTime: asText(body.eventStartTime) || linkedEvent?.startTime || null,
        eventEndTime: asText(body.eventEndTime) || linkedEvent?.endTime || null,
        eventVenue: asText(body.eventVenue) || linkedEvent?.venueName || null,
        eventVenueAddress: asText(body.eventVenueAddress) || linkedEvent?.venueAddress || null,
        eventCity: eventCityVal,
        eventDistrict: eventDistrictVal,
        eventState: eventStateVal,
        eventPinCode: eventPinCodeVal,
        guestCount,
        eventContactName: asText(body.eventContactName) || linkedEvent?.contactName || null,
        eventContactPhone: asText(body.eventContactPhone) || linkedEvent?.contactPhone || null,
        transportCategory: transport.transportCategory,
        transportIncluded: transport.transportIncluded,
        transportCharge: transport.transportCharge,
        transportInternalCost: transport.transportInternalCost,
        transportDistanceKm: transport.transportDistanceKm,
        transportDescription: transport.transportDescription,
        transportExpenses: transport.transportExpenses,
        isGstApplied: effectiveGstApplied,
        businessGstin,
        subtotal: formatPaiseToDecimal(subtotalPaise),
        additionalCharges: formatPaiseToDecimal(additionalChargesPaise),
        discount: formatPaiseToDecimal(discountPaise),
        taxRate: formattedTaxRate,
        taxAmount: formatPaiseToDecimal(taxAmountPaise),
        totalAmount: formatPaiseToDecimal(totalAmountPaise),
        notes: asText(body.notes) || null,
        terms: asText(body.terms) || (typeof profile.defaultTerms === "string" ? profile.defaultTerms : null),
        publicTokenHash: hashToken(publicToken),
        tokenExpiresAt,
        allowCustomerEdits: body.allowCustomerEdits === true,
        revisionNumber: 1,
      }).returning();

      if (linkedEvent && linkedEvent.status === "inquiry") {
        await tx.update(events).set({ status: "quoted", updatedAt: new Date() }).where(eq(events.id, linkedEvent.id));
      }

      const insertedItems = await tx.insert(quotationItems).values(lineSnapshots.map((item, displayOrder) => ({
        quotationId: quotation.id,
        productId: item.productId,
        categoryName: item.categoryName,
        productName: item.productName,
        productDescription: item.productDescription,
        configuration: item.configuration,
        pricingMode: item.pricingMode,
        quantity: formatQuantityHundredths(item.quantityHundredths),
        unitPrice: formatPaiseToDecimal(item.unitPricePaise),
        lineTotal: formatPaiseToDecimal(item.lineTotalPaise),
        isComplimentary: item.isComplimentary,
        complimentaryReason: item.complimentaryReason,
        notionalValue: formatPaiseToDecimal(item.notionalValuePaise),
        priceOverrideReason: item.priceOverrideReason,
        packageIncludedQty: item.packageIncludedQty,
        overageUnitPrice: item.overageUnitPrice,
        allowCustomerCustomize: item.allowCustomerCustomize,
        displayOrder,
      }))).returning();
      await tx.insert(quotationRevisions).values({
        quotationId: quotation.id,
        revisionNumber: 1,
        changedById: user.id,
        changeSummary: "Quotation created and shared",
        snapshot: { quotationNumber, status: "sent", subtotal: formatPaiseToDecimal(subtotalPaise), additionalCharges: formatPaiseToDecimal(additionalChargesPaise), discount: formatPaiseToDecimal(discountPaise), taxRate: formattedTaxRate, taxAmount: formatPaiseToDecimal(taxAmountPaise), totalAmount: formatPaiseToDecimal(totalAmountPaise), items: insertedItems },
      });
      await tx.insert(activityLogs).values({ actorId: user.id, action: "quotation.created", entityType: "quotation", entityId: quotation.id, details: { quotationNumber, customerName: customer.name, totalAmount: formatPaiseToDecimal(totalAmountPaise) } });
      return { quotation, publicToken };
    });
    const publicUrl = buildPublicDocumentUrl("quotation", result.publicToken, request);
    return NextResponse.json({ quotation: result.quotation, publicUrl }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create quotation" }, { status: 400 });
  }
}
