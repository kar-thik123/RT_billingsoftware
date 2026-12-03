import { and, asc, eq, inArray, isNull } from "drizzle-orm";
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

type OptionInput = string | { name?: unknown; priceModifier?: unknown; price?: unknown };
type OptionGroupInput = {
  name?: unknown;
  selectionType?: unknown;
  minSelections?: unknown;
  maxSelections?: unknown;
  isRequired?: unknown;
  options?: unknown;
};

function optionRows(value: unknown): OptionInput[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is OptionInput => typeof entry === "string" || (entry !== null && typeof entry === "object"));
}
function optionName(option: OptionInput): string {
  return (typeof option === "string" ? option : typeof option.name === "string" ? option.name : "").trim();
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view the catalog" }, { status: 401 });
  const [categoryRows, productRows] = await Promise.all([
    db.select().from(counterCategories).where(isNull(counterCategories.deletedAt)).orderBy(asc(counterCategories.displayOrder)),
    db.select({
      id: products.id,
      categoryId: products.categoryId,
      categoryName: counterCategories.name,
      name: products.name,
      description: products.description,
      pricingMode: products.pricingMode,
      basePrice: products.basePrice,
      catererPrice: products.catererPrice,
      unitLabel: products.unitLabel,
      minQuantity: products.minQuantity,
      maxQuantity: products.maxQuantity,
      defaultPackageQty: products.defaultPackageQty,
      overageUnitPrice: products.overageUnitPrice,
      allowComplimentary: products.allowComplimentary,
      imageUrl: products.imageUrl,
      allowCustomerCustomize: products.allowCustomerCustomize,
      isAvailable: products.isAvailable,
      createdAt: products.createdAt,
    }).from(products).innerJoin(counterCategories, eq(products.categoryId, counterCategories.id))
      .where(isNull(products.deletedAt)).orderBy(asc(counterCategories.displayOrder), asc(products.name)),
  ]);

  const ids = productRows.map((product) => product.id);
  const [allVariants, allBrands, allFlavours, allIngredients, allPricingRules, allOptionGroups] = ids.length ? await Promise.all([
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)),
    db.select().from(productBrands).where(inArray(productBrands.productId, ids)),
    db.select().from(productFlavours).where(inArray(productFlavours.productId, ids)),
    db.select().from(productIngredients).where(inArray(productIngredients.productId, ids)),
    db.select().from(productPricingRules).where(inArray(productPricingRules.productId, ids)),
    db.select().from(productOptionGroups).where(inArray(productOptionGroups.productId, ids)).orderBy(asc(productOptionGroups.displayOrder)),
  ]) : [[], [], [], [], [], []];

  const groupIds = allOptionGroups.map((g) => g.id);
  const allGroupOptions = groupIds.length
    ? await db.select().from(productOptions).where(inArray(productOptions.groupId, groupIds)).orderBy(asc(productOptions.displayOrder))
    : [];

  return NextResponse.json({
    categories: categoryRows,
    products: productRows.map((product) => ({
      ...product,
      variants: allVariants.filter((option) => option.productId === product.id),
      brands: allBrands.filter((option) => option.productId === product.id),
      flavours: allFlavours.filter((option) => option.productId === product.id),
      ingredients: allIngredients.filter((option) => option.productId === product.id),
      pricingRules: allPricingRules.filter((rule) => rule.productId === product.id),
      optionGroups: allOptionGroups
        .filter((group) => group.productId === product.id)
        .map((group) => ({
          ...group,
          options: allGroupOptions.filter((opt) => opt.groupId === group.id),
        })),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage the catalog" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const categoryId = typeof body.categoryId === "string" ? body.categoryId : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const pricingMode = typeof body.pricingMode === "string" && pricingModes.includes(body.pricingMode as (typeof pricingModes)[number])
    ? body.pricingMode as (typeof pricingModes)[number]
    : "fixed";
  if (!categoryId || name.length < 2) return NextResponse.json({ error: "Choose a category and enter a product name" }, { status: 400 });

  let basePriceStr: string;
  let catererPriceStr: string | null = null;
  let minQuantityStr: string | null = null;
  let maxQuantityStr: string | null = null;
  let defaultPackageQtyStr: string | null = null;
  let overageUnitPriceStr: string | null = null;
  try {
    basePriceStr = formatPaiseToDecimal(parsePaise(body.basePrice ?? 0, "Base price"));
    if (body.catererPrice !== undefined && body.catererPrice !== null && String(body.catererPrice).trim() !== "") {
      catererPriceStr = formatPaiseToDecimal(parsePaise(body.catererPrice, "Caterer price"));
    }
    if (body.minQuantity !== undefined && body.minQuantity !== null && String(body.minQuantity).trim() !== "") {
      minQuantityStr = formatQuantityHundredths(parseQuantityHundredths(body.minQuantity, "Minimum quantity"));
    }
    if (body.maxQuantity !== undefined && body.maxQuantity !== null && String(body.maxQuantity).trim() !== "") {
      const minBound = minQuantityStr ? parseQuantityHundredths(minQuantityStr, "Minimum quantity") : 1n;
      maxQuantityStr = formatQuantityHundredths(parseQuantityHundredths(body.maxQuantity, "Maximum quantity", { minHundredths: minBound }));
    }
    if (body.defaultPackageQty !== undefined && body.defaultPackageQty !== null && String(body.defaultPackageQty).trim() !== "") {
      defaultPackageQtyStr = formatQuantityHundredths(parseQuantityHundredths(body.defaultPackageQty, "Package included quantity"));
    }
    if (body.overageUnitPrice !== undefined && body.overageUnitPrice !== null && String(body.overageUnitPrice).trim() !== "") {
      overageUnitPriceStr = formatPaiseToDecimal(parsePaise(body.overageUnitPrice, "Overage unit price"));
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid product pricing" }, { status: 400 });
  }

  const [category] = await db.select({ id: counterCategories.id }).from(counterCategories)
    .where(and(eq(counterCategories.id, categoryId), eq(counterCategories.isActive, true), isNull(counterCategories.deletedAt))).limit(1);
  if (!category) return NextResponse.json({ error: "Choose an active counter category" }, { status: 400 });

  const variantsInput = optionRows(body.variants);
  const brandsInput = optionRows(body.brands);
  const flavoursInput = optionRows(body.flavours);
  const ingredientsInput = optionRows(body.ingredients);
  const optionGroupsInput = Array.isArray(body.optionGroups) ? (body.optionGroups as OptionGroupInput[]) : [];

  let quantityTiers: Array<{ minQuantity: number; unitPrice: number }> = [];
  try {
    if (Array.isArray(body.quantityTiers)) {
      quantityTiers = body.quantityTiers.flatMap((tier) => {
        if (!tier || typeof tier !== "object" || Array.isArray(tier)) return [];
        const entry = tier as Record<string, unknown>;
        return [{ minQuantity: parseDecimal(entry.minQuantity, "Tier minimum quantity", { min: 0.01, max: 100_000 }), unitPrice: parseDecimal(entry.unitPrice, "Tier unit price", { min: 0, max: 10_000_000 }) }];
      }).sort((a, b) => a.minQuantity - b.minQuantity);
      if (new Set(quantityTiers.map((tier) => tier.minQuantity)).size !== quantityTiers.length) throw new Error("Quantity tiers must use unique minimum quantities");
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid quantity pricing tiers" }, { status: 400 });
  }

  try {
    const product = await db.transaction(async (tx) => {
      const [created] = await tx.insert(products).values({
        categoryId,
        name,
        description: typeof body.description === "string" ? body.description.trim() || null : null,
        pricingMode,
        basePrice: basePriceStr,
        catererPrice: catererPriceStr,
        unitLabel: typeof body.unitLabel === "string" && body.unitLabel.trim() ? body.unitLabel.trim().slice(0, 48) : "serving",
        minQuantity: minQuantityStr,
        maxQuantity: maxQuantityStr,
        defaultPackageQty: defaultPackageQtyStr,
        overageUnitPrice: overageUnitPriceStr,
        allowComplimentary: body.allowComplimentary !== false,
        imageUrl: typeof body.imageUrl === "string" ? body.imageUrl.trim() || null : null,
        allowCustomerCustomize: body.allowCustomerCustomize === true,
      }).returning();

      const variantsToInsert = variantsInput.map((option) => ({ productId: created.id, name: optionName(option), priceModifier: typeof option === "string" ? "0" : formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Variant price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
      const brandsToInsert = brandsInput.map((option) => ({ productId: created.id, name: optionName(option), priceModifier: typeof option === "string" ? "0" : formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Brand price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
      const flavoursToInsert = flavoursInput.map((option) => ({ productId: created.id, name: optionName(option), priceModifier: typeof option === "string" ? "0" : formatPaiseToDecimal(parsePaise(option.priceModifier ?? 0, "Flavour price", { minPaise: -MAX_NUMERIC_12_2_PAISE })) })).filter((row) => row.name);
      const ingredientsToInsert = ingredientsInput.map((option) => ({ productId: created.id, name: optionName(option), price: typeof option === "string" ? "0" : formatPaiseToDecimal(parsePaise(option.price ?? 0, "Ingredient price")) })).filter((row) => row.name);

      if (variantsToInsert.length) await tx.insert(productVariants).values(variantsToInsert);
      if (brandsToInsert.length) await tx.insert(productBrands).values(brandsToInsert);
      if (flavoursToInsert.length) await tx.insert(productFlavours).values(flavoursToInsert);
      if (ingredientsToInsert.length) await tx.insert(productIngredients).values(ingredientsToInsert);

      for (let gIdx = 0; gIdx < optionGroupsInput.length; gIdx += 1) {
        const g = optionGroupsInput[gIdx];
        const gName = typeof g?.name === "string" ? g.name.trim().slice(0, 120) : "";
        if (!gName) continue;
        const selectionType = g.selectionType === "multi" ? "multi" : "single";
        const minSelections = Math.max(0, Number.isInteger(Number(g.minSelections)) ? Number(g.minSelections) : 0);
        const maxSelections = g.maxSelections != null && String(g.maxSelections).trim() !== ""
          ? Math.max(minSelections, Number(g.maxSelections))
          : selectionType === "single" ? 1 : null;
        const [group] = await tx.insert(productOptionGroups).values({
          productId: created.id,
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
          const priceDelta = formatPaiseToDecimal(parsePaise(o.priceDelta ?? 0, `Option price for ${oName}`, { minPaise: -MAX_NUMERIC_12_2_PAISE }));
          return [{
            groupId: group.id,
            name: oName,
            priceDelta,
            isDefault: o.isDefault === true,
            isAvailable: o.isAvailable !== false,
            displayOrder: oIdx,
          }];
        });
        if (optRows.length) await tx.insert(productOptions).values(optRows);
      }

      await tx.insert(productPricingRules).values({ productId: created.id, name: `${pricingMode} pricing`, ruleType: pricingMode, configuration: { tiers: quantityTiers } });
      await tx.insert(activityLogs).values({ actorId: user.id, action: "catalog.product_created", entityType: "product", entityId: created.id, details: { name: created.name, pricingMode } });
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create product" }, { status: 400 });
  }
}
