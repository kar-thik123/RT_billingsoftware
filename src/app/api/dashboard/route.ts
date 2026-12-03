import { and, count, desc, gte, inArray, lte, sql, sum } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, invoices, payments, quotations, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { MAX_NUMERIC_12_2_PAISE, parsePaise, toSafeRupeeNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

function dateOrNull(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view the dashboard" }, { status: 401 });

  const url = new URL(request.url);
  const from = dateOrNull(url.searchParams.get("from"));
  const to = dateOrNull(url.searchParams.get("to"));
  const quoteFilters = [
    ...(from ? [gte(quotations.createdAt, from)] : []),
    ...(to ? [lte(quotations.createdAt, new Date(to.getTime() + 86_399_999))] : []),
  ];
  const invoiceFilters = [
    ...(from ? [gte(invoices.createdAt, from)] : []),
    ...(to ? [lte(invoices.createdAt, new Date(to.getTime() + 86_399_999))] : []),
  ];
  const paymentFilters = [
    ...(from ? [gte(payments.paymentDate, from.toISOString().slice(0, 10))] : []),
    ...(to ? [lte(payments.paymentDate, to.toISOString().slice(0, 10))] : []),
  ];
  const monthlyStart = new Date();
  monthlyStart.setMonth(monthlyStart.getMonth() - 5, 1);
  const monthKey = sql<string>`to_char(date_trunc('month', ${payments.paymentDate}::date), 'YYYY-MM')`;

  const [quoteCount, pendingCount, approvedCount, bookingCount, invoiceCount, outstanding, revenue, customerCount, recentQuotes, upcoming, activities, monthlyRevenue] = await Promise.all([
    db.select({ value: count() }).from(quotations).where(quoteFilters.length ? and(...quoteFilters) : undefined),
    db.select({ value: count() }).from(quotations).where(and(...quoteFilters, inArray(quotations.status, ["draft", "sent"]))),
    db.select({ value: count() }).from(quotations).where(and(...quoteFilters, inArray(quotations.status, ["approved", "converted"]))),
    db.select({ value: count() }).from(quotations).where(and(...quoteFilters, inArray(quotations.status, ["approved", "converted"]))),
    db.select({ value: count() }).from(invoices).where(invoiceFilters.length ? and(...invoiceFilters) : undefined),
    db.select({ value: sum(invoices.balanceAmount) }).from(invoices).where(and(...invoiceFilters, inArray(invoices.status, ["issued", "paid"]))),
    db.select({ value: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)` }).from(payments).where(paymentFilters.length ? and(...paymentFilters) : undefined),
    db.select({ value: count() }).from(customers),
    db.select({
      id: quotations.id,
      quotationNumber: quotations.quotationNumber,
      customerName: quotations.customerName,
      eventType: quotations.eventType,
      eventDate: quotations.eventDate,
      totalAmount: quotations.totalAmount,
      status: quotations.status,
      createdAt: quotations.createdAt,
    }).from(quotations).orderBy(desc(quotations.createdAt)).limit(6),
    db.select({
      id: quotations.id,
      quotationNumber: quotations.quotationNumber,
      customerName: quotations.customerName,
      eventType: quotations.eventType,
      eventDate: quotations.eventDate,
      eventVenue: quotations.eventVenue,
    }).from(quotations)
      .where(and(gte(quotations.eventDate, new Date().toISOString().slice(0, 10)), inArray(quotations.status, ["sent", "approved", "converted"])))
      .orderBy(quotations.eventDate).limit(5),
    db.select({
      id: activityLogs.id,
      action: activityLogs.action,
      entityType: activityLogs.entityType,
      details: activityLogs.details,
      createdAt: activityLogs.createdAt,
      actorName: users.name,
    }).from(activityLogs).leftJoin(users, sql`${activityLogs.actorId} = ${users.id}`).orderBy(desc(activityLogs.createdAt)).limit(6),
    db.select({ month: monthKey, revenue: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)` })
      .from(payments).where(gte(payments.paymentDate, monthlyStart.toISOString().slice(0, 10))).groupBy(monthKey).orderBy(monthKey).limit(6),
  ]);

  return NextResponse.json({
    summary: {
      quotations: Number(quoteCount[0]?.value ?? 0),
      pendingQuotations: Number(pendingCount[0]?.value ?? 0),
      approvedQuotations: Number(approvedCount[0]?.value ?? 0),
      bookings: Number(bookingCount[0]?.value ?? 0),
      invoices: Number(invoiceCount[0]?.value ?? 0),
      outstanding: toSafeRupeeNumber(parsePaise(outstanding[0]?.value ?? "0", "Outstanding", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
      revenue: toSafeRupeeNumber(parsePaise(revenue[0]?.value ?? "0", "Revenue", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
      customers: Number(customerCount[0]?.value ?? 0),
    },
    recentQuotes,
    upcoming,
    activities,
    monthlyRevenue: monthlyRevenue.map((row) => ({ month: row.month, revenue: String(row.revenue) })),
    range: { from: url.searchParams.get("from"), to: url.searchParams.get("to") },
  });
}
