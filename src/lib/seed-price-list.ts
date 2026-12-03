import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { counterCategories, productFlavours, products } from "@/db/schema";
import priceListData from "./price-list-data.json";

export type SeedProductDef = {
  name: string;
  description: string;
  pricingMode: "per_serving" | "fixed_counter" | "quantity" | "custom";
  basePrice: string;
  catererPrice: string;
  unitLabel: string;
  flavours?: string[];
};

export type SeedCategoryDef = {
  name: string;
  description: string;
  displayOrder: number;
  items: SeedProductDef[];
};

export const ROYAL_TREATS_PRICE_LIST: SeedCategoryDef[] = priceListData as SeedCategoryDef[];

export async function seedOfficialPriceList() {
  let categoriesCreated = 0;
  let productsCreated = 0;
  let productsUpdated = 0;

  for (const catDef of ROYAL_TREATS_PRICE_LIST) {
    let [cat] = await db
      .select()
      .from(counterCategories)
      .where(and(eq(counterCategories.name, catDef.name), isNull(counterCategories.deletedAt)))
      .limit(1);

    if (!cat) {
      [cat] = await db
        .insert(counterCategories)
        .values({
          name: catDef.name,
          description: catDef.description,
          displayOrder: catDef.displayOrder,
          isActive: true,
        })
        .onConflictDoNothing()
        .returning();

      if (!cat) {
        [cat] = await db
          .select()
          .from(counterCategories)
          .where(eq(counterCategories.name, catDef.name))
          .limit(1);
      } else {
        categoriesCreated += 1;
      }
    }

    if (!cat) continue;

    for (const item of catDef.items) {
      const [existing] = await db
        .select()
        .from(products)
        .where(and(eq(products.categoryId, cat.id), eq(products.name, item.name), isNull(products.deletedAt)))
        .limit(1);

      let productId = existing?.id;
      if (!existing) {
        const [inserted] = await db
          .insert(products)
          .values({
            categoryId: cat.id,
            name: item.name,
            description: item.description,
            pricingMode: item.pricingMode,
            basePrice: item.basePrice,
            catererPrice: item.catererPrice,
            unitLabel: item.unitLabel,
            isAvailable: true,
          })
          .returning();
        productId = inserted.id;
        productsCreated += 1;
      } else {
        await db
          .update(products)
          .set({
            description: item.description,
            pricingMode: item.pricingMode,
            basePrice: item.basePrice,
            catererPrice: item.catererPrice,
            unitLabel: item.unitLabel,
            updatedAt: new Date(),
          })
          .where(eq(products.id, existing.id));
        productsUpdated += 1;
      }

      if (productId && item.flavours?.length) {
        for (const flavourName of item.flavours) {
          await db
            .insert(productFlavours)
            .values({
              productId,
              name: flavourName,
              priceModifier: "0.00",
              isAvailable: true,
            })
            .onConflictDoNothing();
        }
      }
    }
  }

  return {
    categoriesCreated,
    productsCreated,
    productsUpdated,
    totalCategories: ROYAL_TREATS_PRICE_LIST.length,
    totalItems: ROYAL_TREATS_PRICE_LIST.reduce((acc, c) => acc + c.items.length, 0),
  };
}
