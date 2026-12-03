import { count, desc, ilike, inArray, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, events, invoices, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const asNullableText = (value: unknown, max = 500) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
};

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view customers" }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q")?.trim();
  const rows = await db.select().from(customers)
    .where(query ? or(
      ilike(customers.name, `%${query}%`),
      ilike(customers.mobile, `%${query}%`),
      ilike(customers.alternateMobile, `%${query}%`),
      ilike(customers.email, `%${query}%`),
      ilike(customers.city, `%${query}%`),
    ) : undefined)
    .orderBy(desc(customers.createdAt)).limit(200);

  const ids = rows.map((row) => row.id);
  const [eventCounts, quoteCounts, invoiceCounts] = ids.length ? await Promise.all([
    db.select({ customerId: events.customerId, value: count() }).from(events).where(inArray(events.customerId, ids)).groupBy(events.customerId),
    db.select({ customerId: quotations.customerId, value: count() }).from(quotations).where(inArray(quotations.customerId, ids)).groupBy(quotations.customerId),
    db.select({ customerId: invoices.customerId, value: count() }).from(invoices).where(inArray(invoices.customerId, ids)).groupBy(invoices.customerId),
  ]) : [[], [], []];

  const eventCountById = new Map(eventCounts.map((row) => [row.customerId, Number(row.value)]));
  const quoteCountById = new Map(quoteCounts.map((row) => [row.customerId, Number(row.value)]));
  const invoiceCountById = new Map(invoiceCounts.map((row) => [row.customerId, Number(row.value)]));

  return NextResponse.json({
    customers: rows.map((row) => ({
      ...row,
      eventCount: eventCountById.get(row.id) ?? 0,
      quotationCount: quoteCountById.get(row.id) ?? 0,
      invoiceCount: invoiceCountById.get(row.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to add customers" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 180) return NextResponse.json({ error: "Customer name must be at least 2 characters" }, { status: 400 });
  const email = typeof body?.email === "string" && body.email.trim() ? body.email.trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });

  const [customer] = await db.insert(customers).values({
    name,
    email,
    mobile: asNullableText(body?.mobile, 32),
    alternateMobile: asNullableText(body?.alternateMobile, 32),
    whatsapp: asNullableText(body?.whatsapp, 32),
    billingAddress: asNullableText(body?.billingAddress, 2000),
    city: asNullableText(body?.city, 120),
    gstin: asNullableText(body?.gstin, 32)?.toUpperCase() ?? null,
    notes: asNullableText(body?.notes, 2000),
  }).returning();

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: "customer.created",
    entityType: "customer",
    entityId: customer.id,
    details: { name: customer.name },
  });
  return NextResponse.json({ customer }, { status: 201 });
}
