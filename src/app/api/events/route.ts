import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, events, invoices, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
const allowedStatuses = ["inquiry", "quoted", "confirmed", "completed", "cancelled"] as const;

const asText = (value: unknown, max = 500) => {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
};

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view events" }, { status: 401 });

  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status")?.trim();
  const customerId = url.searchParams.get("customerId")?.trim();
  const city = url.searchParams.get("city")?.trim();

  const filters = [
    ...(query ? [or(
      ilike(events.title, `%${query}%`),
      ilike(events.eventType, `%${query}%`),
      ilike(events.venueName, `%${query}%`),
      ilike(events.city, `%${query}%`),
      ilike(customers.name, `%${query}%`),
    )] : []),
    ...(status && allowedStatuses.includes(status as (typeof allowedStatuses)[number]) ? [eq(events.status, status)] : []),
    ...(customerId ? [eq(events.customerId, customerId)] : []),
    ...(city ? [ilike(events.city, `%${city}%`)] : []),
  ];

  const rows = await db.select({
    id: events.id,
    customerId: events.customerId,
    customerName: customers.name,
    customerMobile: customers.mobile,
    title: events.title,
    eventType: events.eventType,
    eventDate: events.eventDate,
    startTime: events.startTime,
    endTime: events.endTime,
    venueName: events.venueName,
    venueAddress: events.venueAddress,
    city: events.city,
    district: events.district,
    state: events.state,
    pinCode: events.pinCode,
    guestCount: events.guestCount,
    contactName: events.contactName,
    contactPhone: events.contactPhone,
    requirements: events.requirements,
    notes: events.notes,
    status: events.status,
    createdAt: events.createdAt,
  }).from(events)
    .innerJoin(customers, eq(events.customerId, customers.id))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(events.eventDate), desc(events.createdAt))
    .limit(200);

  const ids = rows.map((row) => row.id);
  const [quoteCounts, invoiceCounts] = ids.length ? await Promise.all([
    db.select({ eventId: quotations.eventId, value: count() }).from(quotations).where(inArray(quotations.eventId, ids)).groupBy(quotations.eventId),
    db.select({ eventId: invoices.eventId, value: count() }).from(invoices).where(inArray(invoices.eventId, ids)).groupBy(invoices.eventId),
  ]) : [[], []];

  const quoteByEvent = new Map(quoteCounts.filter((r) => r.eventId).map((r) => [r.eventId as string, Number(r.value)]));
  const invoiceByEvent = new Map(invoiceCounts.filter((r) => r.eventId).map((r) => [r.eventId as string, Number(r.value)]));

  return NextResponse.json({
    events: rows.map((row) => ({
      ...row,
      quotationCount: quoteByEvent.get(row.id) ?? 0,
      invoiceCount: invoiceByEvent.get(row.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to create events" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const customerId = asText(body.customerId, 64);
  if (!customerId) return NextResponse.json({ error: "Choose a customer" }, { status: 400 });
  const [customer] = await db.select().from(customers).where(and(eq(customers.id, customerId), eq(customers.isArchived, false))).limit(1);
  if (!customer) return NextResponse.json({ error: "Choose an active customer" }, { status: 404 });

  const eventType = asText(body.eventType, 120);
  if (eventType.length < 2) return NextResponse.json({ error: "Enter the event type (e.g. Marriage, Birthday)" }, { status: 400 });
  const titleInput = asText(body.title, 180);
  const venueName = asText(body.venueName, 240) || null;
  const city = asText(body.city, 120) || null;
  const district = asText(body.district, 120) || null;
  const state = asText(body.state, 120) || "Tamil Nadu";
  const pinCode = asText(body.pinCode, 16) || null;
  const title = titleInput || `${eventType}${venueName ? ` · ${venueName}` : city ? ` · ${city}` : ""}`;

  const eventDateRaw = asText(body.eventDate, 32);
  const eventDate = eventDateRaw || null;
  if (eventDate && Number.isNaN(new Date(`${eventDate}T00:00:00Z`).getTime())) {
    return NextResponse.json({ error: "Enter a valid event date" }, { status: 400 });
  }

  let guestCount: number | null = null;
  if (body.guestCount !== undefined && body.guestCount !== null && String(body.guestCount).trim() !== "") {
    const parsed = Number(body.guestCount);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1_000_000) {
      return NextResponse.json({ error: "Guest count must be a positive whole number" }, { status: 400 });
    }
    guestCount = parsed;
  }

  const statusRaw = asText(body.status, 32);
  const status = allowedStatuses.includes(statusRaw as (typeof allowedStatuses)[number]) ? statusRaw : "inquiry";

  const [created] = await db.insert(events).values({
    customerId,
    title,
    eventType,
    eventDate,
    startTime: asText(body.startTime, 16) || null,
    endTime: asText(body.endTime, 16) || null,
    venueName,
    venueAddress: asText(body.venueAddress, 2000) || null,
    city,
    district,
    state,
    pinCode,
    guestCount,
    contactName: asText(body.contactName, 160) || null,
    contactPhone: asText(body.contactPhone, 32) || null,
    requirements: asText(body.requirements, 4000) || null,
    notes: asText(body.notes, 4000) || null,
    status,
  }).returning();

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: "event.created",
    entityType: "event",
    entityId: created.id,
    details: { title: created.title, customerName: customer.name, eventType: created.eventType, city: created.city },
  });

  return NextResponse.json({ event: created }, { status: 201 });
}
