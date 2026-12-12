import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(__dirname, "../src/lib/price-list-data.json");

if (!process.env.DATABASE_URL) {
  console.error("ERROR: DATABASE_URL is not set. Check your .env file or environment variables.");
  process.exit(1);
}

const priceList = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();

let categoriesCreated = 0;
let productsCreated = 0;
let productsUpdated = 0;
let flavoursInserted = 0;
const activeCategoryIds = [];
const activeProductIds = [];

try {
  await client.query("BEGIN");

  for (const catDef of priceList) {
    let catRes = await client.query(
      `SELECT id FROM counter_categories WHERE name = $1 AND deleted_at IS NULL LIMIT 1`,
      [catDef.name],
    );

    if (catRes.rows.length === 0) {
      const insertCat = await client.query(
        `INSERT INTO counter_categories (name, description, display_order, is_active)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (name) DO NOTHING
         RETURNING id`,
        [catDef.name, catDef.description, catDef.displayOrder],
      );

      if (insertCat.rows.length > 0) {
        catRes = insertCat;
        categoriesCreated += 1;
      } else {
        catRes = await client.query(
          `SELECT id FROM counter_categories WHERE name = $1 LIMIT 1`,
          [catDef.name],
        );
      }
    } else {
      await client.query(
        `UPDATE counter_categories
         SET description = $1, display_order = $2, is_active = true, updated_at = NOW()
         WHERE id = $3`,
        [catDef.description, catDef.displayOrder, catRes.rows[0].id],
      );
    }

    const categoryId = catRes.rows[0]?.id;
    if (!categoryId) continue;
    activeCategoryIds.push(categoryId);

    for (const item of catDef.items) {
      const existing = await client.query(
        `SELECT id FROM products WHERE category_id = $1 AND name = $2 AND deleted_at IS NULL LIMIT 1`,
        [categoryId, item.name],
      );

      let productId = existing.rows[0]?.id;
      if (!productId) {
        const inserted = await client.query(
          `INSERT INTO products (category_id, name, description, pricing_mode, base_price, caterer_price, unit_label, is_available)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true)
           RETURNING id`,
          [
            categoryId,
            item.name,
            item.description,
            item.pricingMode,
            item.basePrice,
            item.catererPrice,
            item.unitLabel,
          ],
        );
        productId = inserted.rows[0].id;
        productsCreated += 1;
      } else {
        await client.query(
          `UPDATE products
           SET description = $1,
               pricing_mode = $2,
               base_price = $3,
               caterer_price = $4,
               unit_label = $5,
               is_available = true,
               updated_at = NOW()
           WHERE id = $6`,
          [
            item.description,
            item.pricingMode,
            item.basePrice,
            item.catererPrice,
            item.unitLabel,
            productId,
          ],
        );
        productsUpdated += 1;
      }

      if (productId) activeProductIds.push(productId);

      if (productId && Array.isArray(item.flavours) && item.flavours.length > 0) {
        for (const flavourName of item.flavours) {
          const flvRes = await client.query(
            `INSERT INTO product_flavours (product_id, name, price_modifier, is_available)
             VALUES ($1, $2, '0.00', true)
             ON CONFLICT (product_id, name) DO NOTHING`,
            [productId, flavourName],
          );
          flavoursInserted += flvRes.rowCount ?? 0;
        }
      }
    }
  }

  // Safely mark removed items (such as Devin, Jeff, or obsolete duplicates) unavailable without deleting historical references.
  const deactivatedProducts = await client.query(
    `UPDATE products
     SET is_available = false, updated_at = NOW()
     WHERE deleted_at IS NULL AND is_available = true AND NOT (id = ANY($1::uuid[]))`,
    [activeProductIds],
  );
  const deactivatedCategories = await client.query(
    `UPDATE counter_categories
     SET is_active = false, updated_at = NOW()
     WHERE deleted_at IS NULL AND is_active = true AND NOT (id = ANY($1::uuid[]))`,
    [activeCategoryIds],
  );

  await client.query("COMMIT");

  const totalItems = priceList.reduce((acc, c) => acc + c.items.length, 0);
  console.log("Royal Treats price list seed complete:");
  console.log(`- Categories created:     ${categoriesCreated} (active in list: ${priceList.length})`);
  console.log(`- Products created:       ${productsCreated}`);
  console.log(`- Products updated:       ${productsUpdated} (active in list: ${totalItems})`);
  console.log(`- Flavours added:         ${flavoursInserted}`);
  console.log(`- Old products disabled:  ${deactivatedProducts.rowCount ?? 0}`);
  console.log(`- Old categories hidden:  ${deactivatedCategories.rowCount ?? 0}`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Failed to seed Royal Treats price list:", error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
