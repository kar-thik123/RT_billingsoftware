import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, events, invoices, payments, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view customer history" }, { status: 401 });
  const { id } = await params;
  const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const [eventHistory, quotationHistory, invoiceHistory, paymentHistory] = await Promise.all([
    db.select().from(events).where(eq(events.customerId, customer.id)).orderBy(desc(events.eventDate), desc(events.createdAt)),
    db.select({
      id: quotations.id,
      quotationNumber: quotations.quotationNumber,
      eventId: quotations.eventId,
      eventTitle: quotations.eventTitle,
      status: quotations.status,
      eventType: quotations.eventType,
      eventDate: quotations.eventDate,
      eventCity: quotations.eventCity,
      totalAmount: quotations.totalAmount,
      createdAt: quotations.createdAt,
    }).from(quotations).where(eq(quotations.customerId, customer.id)).orderBy(desc(quotations.createdAt)),
    db.select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      eventId: invoices.eventId,
      eventTitle: invoices.eventTitle,
      status: invoices.status,
      eventType: invoices.eventType,
      eventDate: invoices.eventDate,
      eventCity: invoices.eventCity,
      totalAmount: invoices.totalAmount,
      amountPaid: invoices.amountPaid,
      balanceAmount: invoices.balanceAmount,
      createdAt: invoices.createdAt,
    }).from(invoices).where(eq(invoices.customerId, customer.id)).orderBy(desc(invoices.createdAt)),
    db.select({
      id: payments.id,
      invoiceId: payments.invoiceId,
      invoiceNumber: invoices.invoiceNumber,
      type: payments.type,
      amount: payments.amount,
      method: payments.method,
      paymentDate: payments.paymentDate,
      transactionReference: payments.transactionReference,
      createdAt: payments.createdAt,
    }).from(payments)
      .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
      .where(eq(invoices.customerId, customer.id))
      .orderBy(desc(payments.paymentDate), desc(payments.createdAt)),
  ]);

  return NextResponse.json({ customer, eventHistory, quotationHistory, invoiceHistory, paymentHistory });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update customers" }, { status: 401 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const values: Partial<typeof customers.$inferInsert> = { updatedAt: new Date() };

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (name.length < 2 || name.length > 180) return NextResponse.json({ error: "Customer name must be at least 2 characters" }, { status: 400 });
    values.name = name;
  }
  if (typeof body?.email === "string") {
    const email = body.email.trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    values.email = email || null;
  }
  for (const key of ["mobile", "alternateMobile", "whatsapp", "billingAddress", "city", "notes"] as const) {
    if (typeof body?.[key] === "string") values[key] = body[key].trim() || null;
  }
  if (typeof body?.gstin === "string") {
    values.gstin = body.gstin.trim().slice(0, 32).toUpperCase() || null;
  }

  // Note: updating customer master intentionally does NOT alter historical quotation/invoice snapshots.
  const [customer] = await db.update(customers).set(values).where(and(eq(customers.id, id), eq(customers.isArchived, false))).returning();
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "customer.updated", entityType: "customer", entityId: customer.id, details: { name: customer.name } });
  return NextResponse.json({ customer });
}
