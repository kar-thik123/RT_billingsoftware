import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  activityLogs,
  productBrands,
  productFlavours,
  productIngredients,
  productOptionGroups,
  productOptions,
  productPricingRules,
  productVariants,
  products,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { parseDecimal, requireAdministrator } from "@/lib/http";
import {
  MAX_NUMERIC_12_2_PAISE,
  formatPaiseToDecimal,
  formatQuantityHundredths,
  parsePaise,
  parseQuantityHundredths,
} from "@/lib/money";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
type OptionInput = { name?: unknown; priceModifier?: unknown; price?: unknown };
type OptionGroupInput = {
  name?: unknown;
  selectionType?: unknown;
  minSelections?: unknown;
  maxSelections?: unknown;
  isRequired?: unknown;
  options?: unknown;
};

const pricingModes = [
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

function readOptions(value: unknown): OptionInput[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((entry): entry is OptionInput => entry !== null && typeof entry === "object" && !Array.isArray(entry));
}
function nameOf(option: OptionInput) { return typeof option.name === "string" ? option.name.trim().slice(0, 120) : ""; }

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update products" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const values: Partial<typeof products.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.categoryId === "string" && body.categoryId.trim()) values.categoryId = body.categoryId.trim();
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (name.length < 2 || name.length > 180) return NextResponse.json({ error: "Product name must be at least 2 characters" }, { status: 400 });
    values.name = name;
  }
  if (typeof body.description === "string") values.description = body.description.trim() || null;
  if (typeof body.unitLabel === "string" && body.unitLabel.trim()) values.unitLabel = body.unitLabel.trim().slice(0, 48);
  if (typeof body.pricingMode === "string" && pricingModes.includes(body.pricingMode as (typeof pricingModes)[number])) {
    values.pricingMode = body.pricingMode as (typeof pricingModes)[number];
  }
  try {
    if (typeof body.basePrice !== "undefined") {
      values.basePrice = formatPaiseToDecimal(parsePaise(body.basePrice, "Base price"));
    }
    if (body.catererPrice !== undefined) {
      values.catererPrice = body.catererPrice !== null && String(body.catererPrice).trim() !== ""
        ? formatPaiseToDecimal(parsePaise(body.catererPrice, "Caterer price"))
        : null;
    }
    if (body.minQuantity !== undefined) {
      values.minQuantity = body.minQuantity !== null && String(body.minQuantity).trim() !== ""
        ? formatQuantityHundredths(parseQuantityHundredths(body.minQuantity, "Minimum quantity"))
        : null;
    }
    if (body.maxQuantity !== undefined) {
      values.maxQuantity = body.maxQuantity !== null && String(body.maxQuantity).trim() !== ""
        ? formatQuantityHundredths(parseQuantityHundredths(body.maxQuantity, "Maximum quantity"))
        : null;
    }
    if (body.defaultPackageQty !== undefined) {
      values.defaultPackageQty = body.defaultPackageQty !== null && String(body.defaultPackageQty).trim() !== ""
        ? formatQuantityHundredths(parseQuantityHundredths(body.defaultPackageQty, "Package included quantity"))
        : null;
    }
    if (body.overageUnitPrice !== undefined) {
      values.overageUnitPrice = body.overageUnitPrice !== null && String(body.overageUnitPrice).trim() !== ""
        ? formatPaiseToDecimal(parsePaise(body.overageUnitPrice, "Overage unit price"))
        : null;
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid product pricing" }, { status: 400 });
  }

  if (typeof body.isAvailable === "boolean") values.isAvailable = body.isAvailable;
  if (typeof body.allowCustomerCustomize === "boolean") values.allowCustomerCustomize = body.allowCustomerCustomize;
  if (typeof body.allowComplimentary === "boolean") values.allowComplimentary = body.allowComplimentary;
  if (typeof body.imageUrl === "string") values.imageUrl = body.imageUrl.trim() || null;

  const variants = readOptions(body.variants);
  const brands = readOptions(body.brands);
  const flavours = readOptions(body.flavours);
  const ingredients = readOptions(body.ingredients);
  const optionGroups = Array.isArray(body.optionGroups) ? (body.optionGroups as OptionGroupInput[]) : undefined;
  const quantityTiers = Array.isArray(body.quantityTiers) ? body.quantityTiers : undefined;

  try {
    const product = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(products).where(and(eq(products.id, id), isNull(products.deletedAt))).limit(1);
      if (!current) return null;
      const [updated] = await tx.update(products).set(values).where(eq(products.id, id)).returning();

      if (variants) {
        await tx.delete(productVariants).where(eq(productVariants.productId, id));
        const rows = variants.map((option) => ({ productId: id, name: nameOf(option), priceModifier: formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Variant price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
        if (rows.length) await tx.insert(productVariants).values(rows);
      }
      if (brands) {
        await tx.delete(productBrands).where(eq(productBrands.productId, id));
        const rows = brands.map((option) => ({ productId: id, name: nameOf(option), priceModifier: formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Brand price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
        if (rows.length) await tx.insert(productBrands).values(rows);
      }
      if (flavours) {
        await tx.delete(productFlavours).where(eq(productFlavours.productId, id));
        const rows = flavours.map((option) => ({ productId: id, name: nameOf(option), priceModifier: formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Flavour price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
        if (rows.length) await tx.insert(productFlavours).values(rows);
      }
      if (ingredients) {
        await tx.delete(productIngredients).where(eq(productIngredients.productId, id));
        const rows = ingredients.map((option) => ({ productId: id, name: nameOf(option), price: formatPaiseToDecimal(parsePaise(option.price ?? 0, "Ingredient price")) })).filter((row) => row.name);
        if (rows.length) await tx.insert(productIngredients).values(rows);
      }
      if (optionGroups) {
        await tx.delete(productOptionGroups).where(eq(productOptionGroups.productId, id));
        for (let gIdx = 0; gIdx < optionGroups.length; gIdx += 1) {
          const g = optionGroups[gIdx];
          const gName = typeof g?.name === "string" ? g.name.trim().slice(0, 120) : "";
          if (!gName) continue;
          const selectionType = g.selectionType === "multi" ? "multi" : "single";
          const minSelections = Math.max(0, Number.isInteger(Number(g.minSelections)) ? Number(g.minSelections) : 0);
          const maxSelections = g.maxSelections != null && String(g.maxSelections).trim() !== ""
            ? Math.max(minSelections, Number(g.maxSelections))
            : selectionType === "single" ? 1 : null;
          const [group] = await tx.insert(productOptionGroups).values({
            productId: id,
            name: gName,
            selectionType,
            minSelections,
            maxSelections,
            isRequired: g.isRequired === true || minSelections > 0,
            displayOrder: gIdx,
          }).returning();
          const rawOpts = Array.isArray(g.options) ? (g.options as Array<Record<string, unknown>>) : [];
          const optRows = rawOpts.flatMap((o, oIdx) => {
            const oName = typeof o?.name === "string" ? o.name.trim().slice(0, 120) : "";
            if (!oName) return [];
            return [{
              groupId: group.id,
              name: oName,
              priceDelta: formatPaiseToDecimal(parsePaise(o.priceDelta ?? 0, `Option price for ${oName}`, { minPaise: -MAX_NUMERIC_12_2_PAISE })),
              isDefault: o.isDefault === true,
              isAvailable: o.isAvailable !== false,
              displayOrder: oIdx,
            }];
          });
          if (optRows.length) await tx.insert(productOptions).values(optRows);
        }
      }

      const effectiveMode = updated.pricingMode;
      if (quantityTiers && (effectiveMode === "quantity" || effectiveMode === "tier_quantity")) {
        const tiers = quantityTiers.flatMap((tier) => {
          if (!tier || typeof tier !== "object" || Array.isArray(tier)) return [];
          const entry = tier as Record<string, unknown>;
          return [{ minQuantity: parseDecimal(entry.minQuantity, "Tier minimum quantity", { min: 0.01, max: 100_000 }), unitPrice: parseDecimal(entry.unitPrice, "Tier unit price", { min: 0, max: 10_000_000 }) }];
        }).sort((a, b) => a.minQuantity - b.minQuantity);
        if (new Set(tiers.map((tier) => tier.minQuantity)).size !== tiers.length) throw new Error("Quantity tiers must use unique minimum quantities");
        const [rule] = await tx.select().from(productPricingRules).where(eq(productPricingRules.productId, id)).limit(1);
        if (rule) await tx.update(productPricingRules).set({ ruleType: effectiveMode, configuration: { tiers }, updatedAt: new Date() }).where(eq(productPricingRules.id, rule.id));
        else await tx.insert(productPricingRules).values({ productId: id, name: `${effectiveMode} pricing`, ruleType: effectiveMode, configuration: { tiers } });
      }

      await tx.insert(activityLogs).values({ actorId: user.id, action: "catalog.product_updated", entityType: "product", entityId: id, details: { name: updated.name, isAvailable: updated.isAvailable, basePrice: updated.basePrice, pricingMode: updated.pricingMode } });
      return updated;
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update product" }, { status: 400 });
  }
}
