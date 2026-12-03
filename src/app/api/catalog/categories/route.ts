import { asc, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, counterCategories, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view the catalog" }, { status: 401 });
  const rows = await db.select().from(counterCategories).where(isNull(counterCategories.deletedAt)).orderBy(asc(counterCategories.displayOrder), asc(counterCategories.name));
  const counts = await db.select({ categoryId: products.categoryId, id: products.id }).from(products).where(isNull(products.deletedAt));
  const countByCategory = new Map<string, number>();
  for (const product of counts) countByCategory.set(product.categoryId, (countByCategory.get(product.categoryId) ?? 0) + 1);
  return NextResponse.json({ categories: rows.map((row) => ({ ...row, productCount: countByCategory.get(row.id) ?? 0 })) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to manage the catalog" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 120) return NextResponse.json({ error: "Category name must be at least 2 characters" }, { status: 400 });
  const [category] = await db.insert(counterCategories).values({
    name,
    description: typeof body?.description === "string" ? body.description.trim() || null : null,
    displayOrder: Number.isInteger(body?.displayOrder) ? Number(body?.displayOrder) : 0,
  }).onConflictDoNothing().returning();
  if (!category) return NextResponse.json({ error: "A category with this name already exists" }, { status: 409 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "catalog.category_created", entityType: "category", entityId: category.id, details: { name } });
  return NextResponse.json({ category }, { status: 201 });
}
