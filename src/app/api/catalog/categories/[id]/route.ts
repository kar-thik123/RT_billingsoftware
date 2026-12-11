import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, counterCategories } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update categories" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const values: { name?: string; description?: string | null; displayOrder?: number; isActive?: boolean; updatedAt: Date } = { updatedAt: new Date() };
  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (name.length < 2 || name.length > 120) return NextResponse.json({ error: "Category name must be at least 2 characters" }, { status: 400 });
    values.name = name;
  }
  if (typeof body?.description === "string") values.description = body.description.trim() || null;
  if (typeof body?.displayOrder === "number" && Number.isInteger(body.displayOrder)) values.displayOrder = body.displayOrder;
  if (typeof body?.isActive === "boolean") values.isActive = body.isActive;
  const [category] = await db.update(counterCategories).set(values).where(and(eq(counterCategories.id, id), isNull(counterCategories.deletedAt))).returning();
  if (!category) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "catalog.category_updated", entityType: "category", entityId: category.id, details: { isActive: category.isActive } });
  return NextResponse.json({ category });
}
