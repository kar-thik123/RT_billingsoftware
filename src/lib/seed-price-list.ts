import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { counterCategories, productFlavours, products } from "@/db/schema";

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

export const ROYAL_TREATS_PRICE_LIST: SeedCategoryDef[] = [
  {
    name: "Signature Fruit Bowl Live Counter",
    description: "Freshly prepared live fruit bowls for weddings, birthdays, and celebrations.",
    displayOrder: 1,
    items: [
      { name: "Classic 5", description: "5 Local Fruits", pricingMode: "per_serving", basePrice: "25.00", catererPrice: "20.00", unitLabel: "bowl" },
      { name: "Dragon Delight Plus", description: "4 Local Fruits + 1 Dragon Fruit", pricingMode: "per_serving", basePrice: "30.00", catererPrice: "25.00", unitLabel: "bowl" },
      { name: "Exotic Duo", description: "3 Local Fruits + 2 Foreign Fruits", pricingMode: "per_serving", basePrice: "30.00", catererPrice: "25.00", unitLabel: "bowl" },
      { name: "Deluxe Harvest", description: "5 Local Fruits + 2 Foreign Fruits", pricingMode: "per_serving", basePrice: "40.00", catererPrice: "35.00", unitLabel: "bowl" },
      { name: "Premium Harvest", description: "5 Local Fruits + 3 Foreign Fruits", pricingMode: "per_serving", basePrice: "50.00", catererPrice: "45.00", unitLabel: "bowl" },
      { name: "Royal Exotic", description: "4 Local Fruits + 4 Foreign Fruits", pricingMode: "per_serving", basePrice: "60.00", catererPrice: "55.00", unitLabel: "bowl" },
      { name: "Custom Fruit Bowl", description: "Tailored selection of seasonal & favorite fruits (Custom Quote)", pricingMode: "custom", basePrice: "0.00", catererPrice: "0.00", unitLabel: "bowl" },
    ],
  },
  {
    name: "Welcome Drinks Counter",
    description: "Fresh fruit juices and refreshing mocktail mojitos served chilled.",
    displayOrder: 2,
    items: [
      { name: "Classic Cooler Juice", description: "Fresh Fruit Juice — Lemon Mint", pricingMode: "per_serving", basePrice: "20.00", catererPrice: "15.00", unitLabel: "cup", flavours: ["Lemon Mint"] },
      { name: "Garden Refreshers Juice", description: "Fresh Fruit Juice — Watermelon, Pineapple, Muskmelon, Grapes", pricingMode: "per_serving", basePrice: "25.00", catererPrice: "20.00", unitLabel: "cup", flavours: ["Watermelon", "Pineapple", "Muskmelon", "Grapes"] },
      { name: "Pulpy & Seasonal Favorites Juice", description: "Fresh Fruit Juice — Mango (Seasonal only), Pulpy Grapes", pricingMode: "per_serving", basePrice: "30.00", catererPrice: "25.00", unitLabel: "cup", flavours: ["Mango (Seasonal)", "Pulpy Grapes"] },
      { name: "Orchard Specialties Juice", description: "Fresh Fruit Juice — Orange, Sathukudi (Sweet Lime), Sapota, Mango Lassi, Papaya", pricingMode: "per_serving", basePrice: "40.00", catererPrice: "35.00", unitLabel: "cup", flavours: ["Orange", "Sathukudi (Sweet Lime)", "Sapota", "Mango Lassi", "Papaya"] },
      { name: "Rich & Exotic Juice", description: "Fresh Fruit Juice — Strawberry (Seasonal only), Butter Fruit (Avocado), Apple", pricingMode: "per_serving", basePrice: "50.00", catererPrice: "45.00", unitLabel: "cup", flavours: ["Strawberry (Seasonal)", "Butter Fruit (Avocado)", "Apple"] },
      { name: "Royal Pomegranate Juice", description: "Fresh Pomegranate Juice", pricingMode: "per_serving", basePrice: "70.00", catererPrice: "65.00", unitLabel: "cup", flavours: ["Fresh Pomegranate"] },
      { name: "Classic Mojitos", description: "Blue Lagoon, Mango Delight, Watermelon Cooler, Green Apple, Kiwi Delight, Pineapple Punch, Orange Blossom", pricingMode: "per_serving", basePrice: "15.00", catererPrice: "15.00", unitLabel: "cup", flavours: ["Blue Lagoon", "Mango Delight", "Watermelon Cooler", "Green Apple", "Kiwi Delight", "Pineapple Punch", "Orange Blossom"] },
      { name: "Premium Mojitos", description: "Strawberry Delight, Litchi Cooler", pricingMode: "per_serving", basePrice: "20.00", catererPrice: "20.00", unitLabel: "cup", flavours: ["Strawberry Delight", "Litchi Cooler"] },
    ],
  },
  {
    name: "Beeda Counter",
    description: "Traditional and fusion sweet betel leaf live counter.",
    displayOrder: 3,
    items: [
      { name: "Normal Beeda", description: "Traditional sweet betel leaf preparation", pricingMode: "per_serving", basePrice: "6.00", catererPrice: "5.00", unitLabel: "piece" },
      { name: "Kolkata Beeda", description: "Authentic Kolkata-style aromatic sweet beeda", pricingMode: "per_serving", basePrice: "12.00", catererPrice: "10.00", unitLabel: "piece" },
      { name: "Ice Beeda", description: "Chilled, refreshing mint-infused sweet beeda", pricingMode: "per_serving", basePrice: "15.00", catererPrice: "15.00", unitLabel: "piece" },
      { name: "Fire Beeda", description: "Signature live-flamed aromatic sweet beeda experience", pricingMode: "per_serving", basePrice: "20.00", catererPrice: "20.00", unitLabel: "piece" },
      { name: "Chocolate Beeda", description: "Rich chocolate-coated sweet beeda fusion", pricingMode: "per_serving", basePrice: "25.00", catererPrice: "25.00", unitLabel: "piece" },
    ],
  },
  {
    name: "Popcorn & Cotton Candy Live Counters",
    description: "Freshly popped butter popcorn and live spun cotton candy stalls.",
    displayOrder: 4,
    items: [
      { name: "Butter Popcorn Live Counter", description: "Freshly popped hot butter popcorn stall", pricingMode: "fixed_counter", basePrice: "8000.00", catererPrice: "6000.00", unitLabel: "counter" },
      { name: "Cotton Candy (Panju mittai) Counter", description: "Live spun fluffy cotton candy stall", pricingMode: "fixed_counter", basePrice: "8000.00", catererPrice: "6000.00", unitLabel: "counter" },
      { name: "Butter Popcorn + Cotton Candy Combo", description: "Combined live counter setup for both treats", pricingMode: "fixed_counter", basePrice: "14000.00", catererPrice: "10000.00", unitLabel: "combo" },
    ],
  },
  {
    name: "Petti Kadai (90s Kids Nostalgic Shop)",
    description: "Nostalgic 90s kids candy jars & classic childhood treats showcase.",
    displayOrder: 5,
    items: [
      { name: "Package 1 — Classic Candy & Treat Stall", description: "Nostalgic 90s candy jars & classic childhood treats", pricingMode: "fixed_counter", basePrice: "14000.00", catererPrice: "10000.00", unitLabel: "package" },
      { name: "Package 2 — Signature Grand Showcase", description: "Expanded 90s kids collections with grand presentation", pricingMode: "fixed_counter", basePrice: "18000.00", catererPrice: "15000.00", unitLabel: "package" },
      { name: "Package 3 — Royal Heritage Edition", description: "Elaborate luxury 90s kids showcase with full expanded collections", pricingMode: "fixed_counter", basePrice: "24000.00", catererPrice: "20000.00", unitLabel: "package" },
    ],
  },
  {
    name: "Chocolate Fountain Live Counter",
    description: "Warm cascading chocolate fountain with fresh dipping accompaniments.",
    displayOrder: 6,
    items: [
      { name: "Classic Duo Chocolate Fountain", description: "Wafer + Cake", pricingMode: "fixed_counter", basePrice: "7000.00", catererPrice: "5000.00", unitLabel: "package" },
      { name: "Deluxe Trio Chocolate Fountain", description: "Wafer + Cake + Pineapple", pricingMode: "fixed_counter", basePrice: "9000.00", catererPrice: "7000.00", unitLabel: "package" },
      { name: "Royal Grand Quartet Chocolate Fountain", description: "Wafer + Cake + Pineapple + Marshmallow", pricingMode: "fixed_counter", basePrice: "12000.00", catererPrice: "9000.00", unitLabel: "package" },
    ],
  },
  {
    name: "Live Chaat & Traditional Snacks Counter",
    description: "Freshly assembled street chaat and Salem-style traditional snacks.",
    displayOrder: 7,
    items: [
      { name: "Pani Puri", description: "Crisp puris served with spiced mint-tamarind water & stuffing", pricingMode: "per_serving", basePrice: "15.00", catererPrice: "12.00", unitLabel: "plate" },
      { name: "Salem Thattu Vadai Set", description: "Authentic Salem-style crispy thattu vadai with tangy chutney & grated veggies", pricingMode: "per_serving", basePrice: "15.00", catererPrice: "12.00", unitLabel: "plate" },
    ],
  },
  {
    name: "Specialty Beverages Counter",
    description: "Rich traditional festive beverages.",
    displayOrder: 8,
    items: [
      { name: "Badam Milk", description: "Rich saffron & almond flavored milk served chilled or warm", pricingMode: "per_serving", basePrice: "30.00", catererPrice: "25.00", unitLabel: "cup" },
    ],
  },
  {
    name: "Kids Zone & Balloon Counter",
    description: "Interactive kids giveaway counter.",
    displayOrder: 9,
    items: [
      { name: "Printed Balloon Counter", description: "Colorful printed party balloons giveaway counter for kids & guests", pricingMode: "fixed_counter", basePrice: "7000.00", catererPrice: "4500.00", unitLabel: "package" },
    ],
  },
  {
    name: "Ice Cream & Kulfi Menu (Bulk Packs)",
    description: "Bulk party packs across leading brands (fixed rate applicable for all bookings).",
    displayOrder: 10,
    items: [
      // Dairy Day
      { name: "Dairy Day — Classic (₹600)", description: "Strawberry, Vanilla", pricingMode: "quantity", basePrice: "600.00", catererPrice: "600.00", unitLabel: "bulk pack", flavours: ["Strawberry", "Vanilla"] },
      { name: "Dairy Day — Duo & Tropics (₹650)", description: "Vanilla & Strawberry, Pineapple, Pista", pricingMode: "quantity", basePrice: "650.00", catererPrice: "650.00", unitLabel: "bulk pack", flavours: ["Vanilla & Strawberry", "Pineapple", "Pista"] },
      { name: "Dairy Day — Popular (₹700)", description: "Butterscotch, Mango, Tutti Frutti, Vanilla Choco Chips", pricingMode: "quantity", basePrice: "700.00", catererPrice: "700.00", unitLabel: "bulk pack", flavours: ["Butterscotch", "Mango", "Tutti Frutti", "Vanilla Choco Chips"] },
      { name: "Dairy Day — Fresh Pineapple (₹750)", description: "Fresh Pineapple", pricingMode: "quantity", basePrice: "750.00", catererPrice: "750.00", unitLabel: "bulk pack", flavours: ["Fresh Pineapple"] },
      { name: "Dairy Day — Signature (₹820)", description: "Black Currant, Choco Chips, Raisin Grapes (Munthiri Thiratchai)", pricingMode: "quantity", basePrice: "820.00", catererPrice: "820.00", unitLabel: "bulk pack", flavours: ["Black Currant", "Choco Chips", "Raisin Grapes (Munthiri Thiratchai)"] },
      { name: "Dairy Day — Premium Classic (₹880)", description: "American Nuts, S.F. Vanilla", pricingMode: "quantity", basePrice: "880.00", catererPrice: "880.00", unitLabel: "bulk pack", flavours: ["American Nuts", "S.F. Vanilla"] },
      { name: "Dairy Day — Gourmet (₹950)", description: "Arabian Fantasy, Belgian Chocolate, Choco Almond Fudge, Choco Walnut, Coffee Brazilia, Cookies & Cream, Fig & Honey, Litchi", pricingMode: "quantity", basePrice: "950.00", catererPrice: "950.00", unitLabel: "bulk pack", flavours: ["Arabian Fantasy", "Belgian Chocolate", "Choco Almond Fudge", "Choco Walnut", "Coffee Brazilia", "Cookies & Cream", "Fig & Honey", "Litchi"] },
      { name: "Dairy Day — Royal Dry Fruit (₹1,040)", description: "Sapota, Special Dry Fruit, Fruit Punch, Kesar Pista, Pista Nut", pricingMode: "quantity", basePrice: "1040.00", catererPrice: "1040.00", unitLabel: "bulk pack", flavours: ["Sapota", "Special Dry Fruit", "Fruit Punch", "Kesar Pista", "Pista Nut"] },
      { name: "Dairy Day — Luxury (₹1,250)", description: "Caramel Nuts, Paan, Rajbhog", pricingMode: "quantity", basePrice: "1250.00", catererPrice: "1250.00", unitLabel: "bulk pack", flavours: ["Caramel Nuts", "Paan", "Rajbhog"] },
      // Amul
      { name: "Amul — Classic (₹850)", description: "Vanilla, Strawberry", pricingMode: "quantity", basePrice: "850.00", catererPrice: "850.00", unitLabel: "bulk pack", flavours: ["Vanilla", "Strawberry"] },
      { name: "Amul — Butterscotch (₹950)", description: "Butterscotch", pricingMode: "quantity", basePrice: "950.00", catererPrice: "950.00", unitLabel: "bulk pack", flavours: ["Butterscotch"] },
      { name: "Amul — Green Pista (₹975)", description: "Green Pista", pricingMode: "quantity", basePrice: "975.00", catererPrice: "975.00", unitLabel: "bulk pack", flavours: ["Green Pista"] },
      { name: "Amul — Rich Favorites (₹1,000)", description: "Mango, Chocolate, Choco Chips", pricingMode: "quantity", basePrice: "1000.00", catererPrice: "1000.00", unitLabel: "bulk pack", flavours: ["Mango", "Chocolate", "Choco Chips"] },
      { name: "Amul — Black Currant (₹1,100)", description: "Black Currant", pricingMode: "quantity", basePrice: "1100.00", catererPrice: "1100.00", unitLabel: "bulk pack", flavours: ["Black Currant"] },
      { name: "Amul — Cookies & Cream (₹1,175)", description: "Cookies & Cream", pricingMode: "quantity", basePrice: "1175.00", catererPrice: "1175.00", unitLabel: "bulk pack", flavours: ["Cookies & Cream"] },
      { name: "Amul — Royal Selection (₹1,300)", description: "Afghan Dry Fruit, Rajbhog, Creamy Almond, Kesar Pista, Pineapple", pricingMode: "quantity", basePrice: "1300.00", catererPrice: "1300.00", unitLabel: "bulk pack", flavours: ["Afghan Dry Fruit", "Rajbhog", "Creamy Almond", "Kesar Pista", "Pineapple"] },
      // Devin
      { name: "Devin — Classic (₹600)", description: "Vanilla, Strawberry", pricingMode: "quantity", basePrice: "600.00", catererPrice: "600.00", unitLabel: "bulk pack", flavours: ["Vanilla", "Strawberry"] },
      { name: "Devin — Popular (₹650)", description: "Butterscotch, Vanilla with Strawberry, Vanilla with Chocolate", pricingMode: "quantity", basePrice: "650.00", catererPrice: "650.00", unitLabel: "bulk pack", flavours: ["Butterscotch", "Vanilla with Strawberry", "Vanilla with Chocolate"] },
      { name: "Devin — Citrus & Choco (₹700)", description: "Orange, Chocolate", pricingMode: "quantity", basePrice: "700.00", catererPrice: "700.00", unitLabel: "bulk pack", flavours: ["Orange", "Chocolate"] },
      { name: "Devin — Gulkand (₹710)", description: "Gulkand", pricingMode: "quantity", basePrice: "710.00", catererPrice: "710.00", unitLabel: "bulk pack", flavours: ["Gulkand"] },
      { name: "Devin — Signature (₹720)", description: "Mango with Jelly, Nuts & Pista, Black Currant", pricingMode: "quantity", basePrice: "720.00", catererPrice: "720.00", unitLabel: "bulk pack", flavours: ["Mango with Jelly", "Nuts & Pista", "Black Currant"] },
      { name: "Devin — Cookies & Cream (₹820)", description: "Cookies & Cream", pricingMode: "quantity", basePrice: "820.00", catererPrice: "820.00", unitLabel: "bulk pack", flavours: ["Cookies & Cream"] },
      { name: "Devin — Matka Kulfi / Spanish Delight (₹830)", description: "Matka Kulfi, Spanish Delight", pricingMode: "quantity", basePrice: "830.00", catererPrice: "830.00", unitLabel: "bulk pack", flavours: ["Matka Kulfi", "Spanish Delight"] },
      { name: "Devin — Sapota (₹1,000)", description: "Sapota", pricingMode: "quantity", basePrice: "1000.00", catererPrice: "1000.00", unitLabel: "bulk pack", flavours: ["Sapota"] },
      { name: "Devin — Exotic & Kulfi (₹1,110)", description: "Fig & Honey, Tender Coconut (Elaneer), Pista Kulfi, Jackfruit (Palapazham)", pricingMode: "quantity", basePrice: "1110.00", catererPrice: "1110.00", unitLabel: "bulk pack", flavours: ["Fig & Honey", "Tender Coconut (Elaneer)", "Pista Kulfi", "Jackfruit (Palapazham)"] },
      // Arun
      { name: "Arun — Chocolate (₹700)", description: "Chocolate", pricingMode: "quantity", basePrice: "700.00", catererPrice: "700.00", unitLabel: "bulk pack", flavours: ["Chocolate"] },
      { name: "Arun — Vanilla / Strawberry (₹1,250)", description: "Vanilla, Strawberry", pricingMode: "quantity", basePrice: "1250.00", catererPrice: "1250.00", unitLabel: "bulk pack", flavours: ["Vanilla", "Strawberry"] },
      { name: "Arun — Butterscotch (₹1,500)", description: "Butterscotch", pricingMode: "quantity", basePrice: "1500.00", catererPrice: "1500.00", unitLabel: "bulk pack", flavours: ["Butterscotch"] },
      // Jeff
      { name: "Jeff — Vanilla (₹550)", description: "Vanilla", pricingMode: "quantity", basePrice: "550.00", catererPrice: "550.00", unitLabel: "bulk pack", flavours: ["Vanilla"] },
      { name: "Jeff — Special Vanilla (₹625)", description: "Special Vanilla", pricingMode: "quantity", basePrice: "625.00", catererPrice: "625.00", unitLabel: "bulk pack", flavours: ["Special Vanilla"] },
      { name: "Jeff — Butterscotch (₹640)", description: "Butterscotch", pricingMode: "quantity", basePrice: "640.00", catererPrice: "640.00", unitLabel: "bulk pack", flavours: ["Butterscotch"] },
      { name: "Jeff — Special Butterscotch (₹690)", description: "Special Butterscotch", pricingMode: "quantity", basePrice: "690.00", catererPrice: "690.00", unitLabel: "bulk pack", flavours: ["Special Butterscotch"] },
      // Special Ice Items
      { name: "Abukotta Cut Ice Cream", description: "Special Ice Item", pricingMode: "quantity", basePrice: "350.00", catererPrice: "350.00", unitLabel: "pack" },
      { name: "Original Fruit Orange (1 Piece)", description: "Special Ice Item", pricingMode: "per_serving", basePrice: "70.00", catererPrice: "70.00", unitLabel: "piece" },
      { name: "Kulfi (On Request)", description: "Special Ice Item — Custom Quote", pricingMode: "custom", basePrice: "0.00", catererPrice: "0.00", unitLabel: "piece" },
    ],
  },
];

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
