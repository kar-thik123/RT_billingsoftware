import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, counterCategories, productFlavours, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";
import { MAX_NUMERIC_12_2_PAISE, formatPaiseToDecimal, parsePaise } from "@/lib/money";

export const dynamic = "force-dynamic";

type FlavourInput = {
  name?: unknown;
  priceModifier?: unknown;
  isAvailable?: unknown;
};

type CategoryInput = {
  id?: unknown;
  clientKey?: unknown;
  name?: unknown;
  description?: unknown;
  displayOrder?: unknown;
  isActive?: unknown;
};

type ProductInput = {
  id?: unknown;
  categoryId?: unknown;
  categoryClientKey?: unknown;
  name?: unknown;
  description?: unknown;
  unitLabel?: unknown;
  rate?: unknown;
  isAvailable?: unknown;
  flavours?: unknown;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to save price list changes" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const rateType = body.rateType === "caterer" ? "caterer" : body.rateType === "client" ? "client" : null;
  if (!rateType) {
    return NextResponse.json({ error: "rateType must be 'client' or 'caterer'" }, { status: 400 });
  }

  const rawCategories = Array.isArray(body.categories) ? (body.categories as CategoryInput[]) : [];
  const rawProducts = Array.isArray(body.products) ? (body.products as ProductInput[]) : [];

  try {
    const summary = await db.transaction(async (tx) => {
      const keyToCategoryId = new Map<string, string>();
      let categoriesCreated = 0;
      let categoriesUpdated = 0;
      let productsCreated = 0;
      let productsUpdated = 0;

      for (let i = 0; i < rawCategories.length; i += 1) {
        const cat = rawCategories[i];
        const name = typeof cat.name === "string" ? cat.name.trim() : "";
        if (name.length < 2 || name.length > 120) {
          throw new Error(`Category #${i + 1} name must be between 2 and 120 characters`);
        }
        const description = typeof cat.description === "string" ? cat.description.trim() || null : null;
        const displayOrder = typeof cat.displayOrder === "number" && Number.isInteger(cat.displayOrder)
          ? cat.displayOrder
          : i + 1;
        const isActive = cat.isActive !== false;
        const id = typeof cat.id === "string" && UUID_RE.test(cat.id) ? cat.id : null;
        const clientKey = typeof cat.clientKey === "string" ? cat.clientKey : "";

        if (id) {
          const [updated] = await tx
            .update(counterCategories)
            .set({ name, description, displayOrder, isActive, updatedAt: new Date() })
            .where(and(eq(counterCategories.id, id), isNull(counterCategories.deletedAt)))
            .returning({ id: counterCategories.id });
          if (!updated) throw new Error(`Category "${name}" was not found`);
          if (clientKey) keyToCategoryId.set(clientKey, updated.id);
          keyToCategoryId.set(updated.id, updated.id);
          categoriesUpdated += 1;
        } else {
          const [existingByName] = await tx
            .select({ id: counterCategories.id })
            .from(counterCategories)
            .where(eq(counterCategories.name, name))
            .limit(1);
          if (existingByName) {
            throw new Error(`A category named "${name}" already exists`);
          }
          const [inserted] = await tx
            .insert(counterCategories)
            .values({ name, description, displayOrder, isActive })
            .returning({ id: counterCategories.id });
          if (clientKey) keyToCategoryId.set(clientKey, inserted.id);
          keyToCategoryId.set(inserted.id, inserted.id);
          categoriesCreated += 1;
        }
      }

      for (let i = 0; i < rawProducts.length; i += 1) {
        const prod = rawProducts[i];
        const name = typeof prod.name === "string" ? prod.name.trim() : "";
        if (name.length < 2 || name.length > 180) {
          throw new Error(`Product #${i + 1} name must be between 2 and 180 characters`);
        }
        const description = typeof prod.description === "string" ? prod.description.trim() || null : null;
        const unitLabel = typeof prod.unitLabel === "string" && prod.unitLabel.trim()
          ? prod.unitLabel.trim().slice(0, 48)
          : "serving";
        const isAvailable = prod.isAvailable !== false;

        const resolvedCategoryId =
          (typeof prod.categoryClientKey === "string" ? keyToCategoryId.get(prod.categoryClientKey) : undefined) ??
          (typeof prod.categoryId === "string" && UUID_RE.test(prod.categoryId)
            ? keyToCategoryId.get(prod.categoryId) ?? prod.categoryId
            : undefined);

        if (!resolvedCategoryId) {
          throw new Error(`Product "${name}" is missing a valid category`);
        }

        const rawRateStr = prod.rate !== undefined && prod.rate !== null ? String(prod.rate).trim() : "0";
        const isNumericRate = /^\d+(?:\.\d{1,2})?$/.test(rawRateStr);
        const formattedRate = isNumericRate
          ? formatPaiseToDecimal(parsePaise(rawRateStr, `Rate for ${name}`, { minPaise: 0n }))
          : "0.00";

        const id = typeof prod.id === "string" && UUID_RE.test(prod.id) ? prod.id : null;
        let savedProductId: string;

        if (id) {
          // STRICT OPTION A RULE: update ONLY basePrice for client, ONLY catererPrice for caterer.
          const ratePatch =
            rateType === "client"
              ? { basePrice: formattedRate }
              : { catererPrice: formattedRate };

          const [updated] = await tx
            .update(products)
            .set({
              categoryId: resolvedCategoryId,
              name,
              description,
              unitLabel,
              isAvailable,
              ...ratePatch,
              updatedAt: new Date(),
            })
            .where(and(eq(products.id, id), isNull(products.deletedAt)))
            .returning({ id: products.id });

          if (!updated) throw new Error(`Product "${name}" was not found`);
          savedProductId = updated.id;
          productsUpdated += 1;
        } else {
          // For newly created products, initialize the selected rate; leave the other rate at the same initial value or null if caterer-only?
          // base_price is NOT NULL in schema, so initialize base_price and caterer_price cleanly.
          const [inserted] = await tx
            .insert(products)
            .values({
              categoryId: resolvedCategoryId,
              name,
              description,
              unitLabel,
              pricingMode: "per_serving",
              basePrice: formattedRate,
              catererPrice: rateType === "caterer" ? formattedRate : null,
              isAvailable,
            })
            .returning({ id: products.id });
          savedProductId = inserted.id;
          productsCreated += 1;
        }

        if (Array.isArray(prod.flavours)) {
          const flavourInputs = (prod.flavours as FlavourInput[])
            .map((f) => ({
              name: typeof f?.name === "string" ? f.name.trim().slice(0, 120) : "",
              priceModifier: formatPaiseToDecimal(
                parsePaise(f?.priceModifier ?? 0, `Flavour modifier for ${name}`, {
                  minPaise: -MAX_NUMERIC_12_2_PAISE,
                }),
              ),
              isAvailable: f?.isAvailable !== false,
            }))
            .filter((f) => f.name.length > 0);

          // Deduplicate flavour names (case-insensitive)
          const seen = new Set<string>();
          const uniqueFlavours = flavourInputs.filter((f) => {
            const key = f.name.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });

          await tx.delete(productFlavours).where(eq(productFlavours.productId, savedProductId));
          if (uniqueFlavours.length > 0) {
            await tx.insert(productFlavours).values(
              uniqueFlavours.map((f) => ({
                productId: savedProductId,
                name: f.name,
                priceModifier: f.priceModifier,
                isAvailable: f.isAvailable,
              })),
            );
          }
        }
      }

      await tx.insert(activityLogs).values({
        actorId: user.id,
        action: "catalog.price_list_saved",
        entityType: "catalog",
        details: {
          rateType,
          categoriesCreated,
          categoriesUpdated,
          productsCreated,
          productsUpdated,
        },
      });

      return { categoriesCreated, categoriesUpdated, productsCreated, productsUpdated };
    });

    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save price list changes" },
      { status: 400 },
    );
  }
}
