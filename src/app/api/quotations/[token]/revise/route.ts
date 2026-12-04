import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  activityLogs,
  counterCategories,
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
import {
  formatPaiseToDecimal,
  formatQuantityHundredths,
  formatTaxRateMilliPercent,
  parsePaise,
  parseTaxRateMilliPercent,
} from "@/lib/money";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

const allowedPricingModes = [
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

type ReviseItemInput = {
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

const asText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to revise quotations" }, { status: 401 });
  const { token: quotationId } = await params;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const action = body.action === "reopen" ? "reopen" : "revise";
  const revisionReason = asText(body.revisionReason).slice(0, 1000);
  if (revisionReason.length < 3) {
    return NextResponse.json({ error: "Enter a revision reason (at least 3 characters)" }, { status: 400 });
  }

  const expectedRevisionNumber =
    typeof body.expectedRevisionNumber === "number" && Number.isInteger(body.expectedRevisionNumber)
      ? body.expectedRevisionNumber
      : null;

  try {
    const result = await db.transaction(async (tx) => {
      const [quotation] = await tx.select().from(quotations).where(eq(quotations.id, quotationId)).for("update").limit(1);
      if (!quotation) return { statusCode: 404, error: "Quotation not found" } as const;

      if (expectedRevisionNumber !== null && quotation.revisionNumber !== expectedRevisionNumber) {
        return { statusCode: 409, error: "Quotation was modified concurrently. Refresh and try again." } as const;
      }

      if (quotation.status === "converted") {
        return {
          statusCode: 409,
          error: "This quotation has already been converted to an invoice. Create a supplementary change-order quotation instead.",
        } as const;
      }

      // Re-open flow for approved (non-invoiced) quotations
      if (action === "reopen") {
        if (quotation.status !== "approved" && quotation.status !== "rejected") {
          return { statusCode: 409, error: "Only approved or declined quotations can be re-opened" } as const;
        }
        const currentItems = await tx.select().from(quotationItems)
          .where(eq(quotationItems.quotationId, quotation.id))
          .orderBy(asc(quotationItems.displayOrder));
        const nextRev = quotation.revisionNumber + 1;

        const [updated] = await tx.update(quotations).set({
          status: "sent",
          revisionNumber: nextRev,
          updatedAt: new Date(),
        }).where(eq(quotations.id, quotation.id)).returning();

        await tx.insert(quotationRevisions).values({
          quotationId: quotation.id,
          revisionNumber: nextRev,
          changedById: user.id,
          changeSummary: "Quotation re-opened for fresh approval",
          revisionReason,
          snapshot: {
            quotationNumber: quotation.quotationNumber,
            status: "sent",
            subtotal: quotation.subtotal,
            additionalCharges: quotation.additionalCharges,
            discount: quotation.discount,
            taxRate: quotation.taxRate,
            taxAmount: quotation.taxAmount,
            totalAmount: quotation.totalAmount,
            items: currentItems,
          },
        });
        await tx.insert(activityLogs).values({
          actorId: user.id,
          action: "quotation.reopened",
          entityType: "quotation",
          entityId: quotation.id,
          details: { quotationNumber: quotation.quotationNumber, revisionNumber: nextRev, revisionReason },
        });
        return { statusCode: 200, quotation: updated, items: currentItems } as const;
      }

      // Standard admin revision: only draft or sent quotations
      if (quotation.status !== "draft" && quotation.status !== "sent") {
        return {
          statusCode: 409,
          error: "Approved or declined quotations must be re-opened before editing.",
        } as const;
      }

      const rawItems = Array.isArray(body.items) ? (body.items as ReviseItemInput[]) : [];
      if (rawItems.length < 1 || rawItems.length > 60) {
        return { statusCode: 400, error: "Include between 1 and 60 quotation items" } as const;
      }

      const additionalChargesPaise = parsePaise(body.additionalCharges ?? quotation.additionalCharges, "Additional charges", { minPaise: 0n, maxPaise: 1_000_000_000n });
      const discountPaise = parsePaise(body.discount ?? quotation.discount, "Discount", { minPaise: 0n, maxPaise: 1_000_000_000n });
      const taxRateMilliPercent = parseTaxRateMilliPercent(body.taxRate ?? quotation.taxRate, "Tax rate");
      const orderPricingTier =
        body.orderPricingTier === "caterer" || body.orderPricingTier === "client"
          ? body.orderPricingTier
          : quotation.orderPricingTier === "caterer"
            ? "caterer"
            : "client";
      const hasTransportUpdate =
        body.transportCategory !== undefined ||
        body.transportIncluded !== undefined ||
        body.transportCharge !== undefined ||
        body.transportInternalCost !== undefined ||
        body.transportDistanceKm !== undefined ||
        body.transportDescription !== undefined ||
        body.transportExpenses !== undefined;
      const transport = normalizeTransportPayload(
        hasTransportUpdate
          ? body
          : {
              transportCategory: quotation.transportCategory,
              transportIncluded: quotation.transportIncluded,
              transportCharge: quotation.transportCharge,
              transportInternalCost: quotation.transportInternalCost,
              transportDistanceKm: quotation.transportDistanceKm,
              transportDescription: quotation.transportDescription,
              transportExpenses: quotation.transportExpenses,
            },
        {
          eventCity: quotation.eventCity,
          eventDistrict: quotation.eventDistrict,
          eventState: quotation.eventState,
        },
      );
      const isGstApplied =
        typeof body.isGstApplied === "boolean"
          ? body.isGstApplied
          : taxRateMilliPercent > 0n
            ? true
            : quotation.isGstApplied;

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
        }).from(products).innerJoin(counterCategories, eq(products.categoryId, counterCategories.id))
          .where(and(eq(products.id, productId), isNull(products.deletedAt), isNull(counterCategories.deletedAt))).limit(1);
        if (!productRow) throw new Error(`Product not found on line ${index + 1}`);
        const product = productRow.product;

        const effectivePricingMode = typeof input.pricingMode === "string" && allowedPricingModes.includes(input.pricingMode as (typeof allowedPricingModes)[number])
          ? input.pricingMode
          : product.pricingMode;

        const isComplimentary = input.isComplimentary === true;
        if (isComplimentary && !product.allowComplimentary) {
          throw new Error(`${product.name} cannot be marked complimentary`);
        }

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
            if (chosenInGroup.length < minReq) throw new Error(`Select at least ${minReq} option(s) for ${g.name} on ${product.name}`);
            if (g.selectionType === "single" && chosenInGroup.length > 1) throw new Error(`Select only 1 option for ${g.name} on ${product.name}`);
            if (g.maxSelections !== null && chosenInGroup.length > g.maxSelections) throw new Error(`Select at most ${g.maxSelections} option(s) for ${g.name} on ${product.name}`);
            for (const optId of chosenInGroup) {
              const opt = optionById.get(optId)!;
              selectedForLine.push({ id: opt.id, groupId: g.id, groupName: g.name, name: opt.name, priceDelta: opt.priceDelta });
            }
          }
          if (selectedForLine.length) configuration.selectedOptions = selectedForLine;
        }

        const variantId = asText(input.variantId);
        if (variantId) {
          const [variant] = await tx.select().from(productVariants).where(and(eq(productVariants.id, variantId), eq(productVariants.productId, product.id))).limit(1);
          if (variant) configuration.variant = { id: variant.id, name: variant.name, priceModifier: variant.priceModifier };
        }
        const brandId = asText(input.brandId);
        if (brandId) {
          const [brand] = await tx.select().from(productBrands).where(and(eq(productBrands.id, brandId), eq(productBrands.productId, product.id))).limit(1);
          if (brand) configuration.brand = { id: brand.id, name: brand.name, priceModifier: brand.priceModifier };
        }
        const flavourId = asText(input.flavourId);
        let selectedFlavourName: string | null = null;
        let allProductFlavourNames: string[] = [];
        if (flavourId) {
          const productFlavourRows = await tx.select({
            id: productFlavours.id,
            name: productFlavours.name,
            priceModifier: productFlavours.priceModifier,
          }).from(productFlavours).where(eq(productFlavours.productId, product.id));
          allProductFlavourNames = productFlavourRows.map((f) => f.name);
          const flavour = productFlavourRows.find((f) => f.id === flavourId);
          if (flavour) {
            selectedFlavourName = flavour.name;
            configuration.flavour = { id: flavour.id, name: flavour.name, priceModifier: flavour.priceModifier };
          }
        }
        const ingredientIds = Array.isArray(input.ingredientIds) ? input.ingredientIds.filter((id): id is string => typeof id === "string") : [];
        if (ingredientIds.length) {
          const selectedIngredients = await tx.select().from(productIngredients).where(and(inArray(productIngredients.id, [...new Set(ingredientIds)]), eq(productIngredients.productId, product.id)));
          if (selectedIngredients.length) configuration.ingredients = selectedIngredients.map((i) => ({ id: i.id, name: i.name, price: i.price }));
        }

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
      const nextRevisionNumber = quotation.revisionNumber + 1;

      await tx.delete(quotationItems).where(eq(quotationItems.quotationId, quotation.id));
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

      const [updated] = await tx.update(quotations).set({
        status: "sent",
        orderPricingTier,
        transportCategory: transport.transportCategory,
        transportIncluded: transport.transportIncluded,
        transportCharge: transport.transportCharge,
        transportInternalCost: transport.transportInternalCost,
        transportDistanceKm: transport.transportDistanceKm,
        transportDescription: transport.transportDescription,
        transportExpenses: transport.transportExpenses,
        isGstApplied,
        subtotal: formatPaiseToDecimal(subtotalPaise),
        additionalCharges: formatPaiseToDecimal(additionalChargesPaise),
        discount: formatPaiseToDecimal(discountPaise),
        taxRate: formattedTaxRate,
        taxAmount: formatPaiseToDecimal(taxAmountPaise),
        totalAmount: formatPaiseToDecimal(totalAmountPaise),
        notes: typeof body.notes === "string" ? body.notes.trim() || null : quotation.notes,
        terms: typeof body.terms === "string" ? body.terms.trim() || null : quotation.terms,
        allowCustomerEdits: typeof body.allowCustomerEdits === "boolean" ? body.allowCustomerEdits : quotation.allowCustomerEdits,
        revisionNumber: nextRevisionNumber,
        updatedAt: new Date(),
      }).where(eq(quotations.id, quotation.id)).returning();

      await tx.insert(quotationRevisions).values({
        quotationId: quotation.id,
        revisionNumber: nextRevisionNumber,
        changedById: user.id,
        changeSummary: `Revision ${nextRevisionNumber} saved (${formatPaiseToDecimal(totalAmountPaise)})`,
        revisionReason,
        snapshot: {
          quotationNumber: quotation.quotationNumber,
          status: "sent",
          transportCategory: transport.transportCategory,
          transportCharge: transport.transportCharge,
          isGstApplied,
          subtotal: formatPaiseToDecimal(subtotalPaise),
          additionalCharges: formatPaiseToDecimal(additionalChargesPaise),
          discount: formatPaiseToDecimal(discountPaise),
          taxRate: formattedTaxRate,
          taxAmount: formatPaiseToDecimal(taxAmountPaise),
          totalAmount: formatPaiseToDecimal(totalAmountPaise),
          items: insertedItems,
        },
      });

      await tx.insert(activityLogs).values({
        actorId: user.id,
        action: "quotation.revised",
        entityType: "quotation",
        entityId: quotation.id,
        details: {
          quotationNumber: quotation.quotationNumber,
          revisionNumber: nextRevisionNumber,
          revisionReason,
          previousTotal: quotation.totalAmount,
          totalAmount: formatPaiseToDecimal(totalAmountPaise),
        },
      });

      return { statusCode: 200, quotation: updated, items: insertedItems } as const;
    });

    if (result.statusCode !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }
    return NextResponse.json({ quotation: result.quotation, items: result.items }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to revise quotation" }, { status: 400 });
  }
}
