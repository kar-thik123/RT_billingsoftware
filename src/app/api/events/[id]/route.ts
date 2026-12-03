import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, events, invoices, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
const allowedStatuses = ["inquiry", "quoted", "confirmed", "completed", "cancelled"] as const;

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view event details" }, { status: 401 });
  const { id } = await params;

  const [row] = await db.select({
    event: events,
    customerName: customers.name,
    customerMobile: customers.mobile,
    customerEmail: customers.email,
  }).from(events)
    .innerJoin(customers, eq(events.customerId, customers.id))
    .where(eq(events.id, id))
    .limit(1);

  if (!row) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  const [eventQuotes, eventInvoices] = await Promise.all([
    db.select({
      id: quotations.id,
      quotationNumber: quotations.quotationNumber,
      status: quotations.status,
      totalAmount: quotations.totalAmount,
      createdAt: quotations.createdAt,
    }).from(quotations).where(eq(quotations.eventId, id)).orderBy(desc(quotations.createdAt)),
    db.select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      status: invoices.status,
      totalAmount: invoices.totalAmount,
      balanceAmount: invoices.balanceAmount,
      createdAt: invoices.createdAt,
    }).from(invoices).where(eq(invoices.eventId, id)).orderBy(desc(invoices.createdAt)),
  ]);

  return NextResponse.json({
    event: { ...row.event, customerName: row.customerName, customerMobile: row.customerMobile, customerEmail: row.customerEmail },
    quotations: eventQuotes,
    invoices: eventInvoices,
  });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update events" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const values: Partial<typeof events.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.title === "string") {
    const title = body.title.trim().slice(0, 180);
    if (title.length < 2) return NextResponse.json({ error: "Event title must be at least 2 characters" }, { status: 400 });
    values.title = title;
  }
  if (typeof body.eventType === "string") {
    const eventType = body.eventType.trim().slice(0, 120);
    if (eventType.length < 2) return NextResponse.json({ error: "Event type must be at least 2 characters" }, { status: 400 });
    values.eventType = eventType;
  }
  if (typeof body.eventDate === "string") {
    const eventDate = body.eventDate.trim();
    if (eventDate && Number.isNaN(new Date(`${eventDate}T00:00:00Z`).getTime())) {
      return NextResponse.json({ error: "Enter a valid event date" }, { status: 400 });
    }
    values.eventDate = eventDate || null;
  }
  if (body.guestCount !== undefined) {
    if (body.guestCount === null || String(body.guestCount).trim() === "") {
      values.guestCount = null;
    } else {
      const parsed = Number(body.guestCount);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1_000_000) {
        return NextResponse.json({ error: "Guest count must be a positive whole number" }, { status: 400 });
      }
      values.guestCount = parsed;
    }
  }
  for (const key of ["startTime", "endTime", "venueName", "venueAddress", "city", "district", "pinCode", "contactName", "contactPhone", "requirements", "notes"] as const) {
    if (typeof body[key] === "string") {
      values[key] = body[key].trim() || null;
    }
  }
  if (typeof body.state === "string") {
    values.state = body.state.trim() || "Tamil Nadu";
  }
  if (typeof body.status === "string" && allowedStatuses.includes(body.status as (typeof allowedStatuses)[number])) {
    values.status = body.status;
  }

  // Note: updating event master intentionally does NOT alter historical quotation/invoice snapshots.
  const [updated] = await db.update(events).set(values).where(eq(events.id, id)).returning();
  if (!updated) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: "event.updated",
    entityType: "event",
    entityId: updated.id,
    details: { title: updated.title, status: updated.status },
  });

  return NextResponse.json({ event: updated });
}
