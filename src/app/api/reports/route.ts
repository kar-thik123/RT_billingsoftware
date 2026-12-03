import { and, count, desc, eq, gte, inArray, lte, sql, sum } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { customers, invoiceItems, invoices, payments, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { MAX_NUMERIC_12_2_PAISE, formatPaiseToDecimal, parsePaise, toSafeRupeeNumber } from "@/lib/money";
import { renderReportsPdf } from "@/lib/report-pdf";

export const dynamic = "force-dynamic";

function safeCsvCell(value: unknown): string {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
function parseDate(value: string | null): string | null {
  if (!value) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) ? value : null;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view reports" }, { status: 401 });
  const url = new URL(request.url);
  const from = parseDate(url.searchParams.get("from"));
  const to = parseDate(url.searchParams.get("to"));
  const format = url.searchParams.get("format");
  const quoteRange = [
    ...(from ? [gte(quotations.createdAt, new Date(`${from}T00:00:00Z`))] : []),
    ...(to ? [lte(quotations.createdAt, new Date(`${to}T23:59:59.999Z`))] : []),
  ];
  const invoiceRange = [
    ...(from ? [gte(invoices.createdAt, new Date(`${from}T00:00:00Z`))] : []),
    ...(to ? [lte(invoices.createdAt, new Date(`${to}T23:59:59.999Z`))] : []),
  ];
  const paymentRange = [
    ...(from ? [gte(payments.paymentDate, from)] : []),
    ...(to ? [lte(payments.paymentDate, to)] : []),
  ];
  const monthKey = sql<string>`to_char(date_trunc('month', ${payments.paymentDate}::date), 'YYYY-MM')`;
  const [quoteCount, approvedCount, rejectedCount, bookingCount, invoiceCount, outstanding, revenue, productSales, counterSales, monthlyRows, customerSales] = await Promise.all([
    db.select({ value: count() }).from(quotations).where(quoteRange.length ? and(...quoteRange) : undefined),
    db.select({ value: count() }).from(quotations).where(and(...quoteRange, inArray(quotations.status, ["approved", "converted"]))),
    db.select({ value: count() }).from(quotations).where(and(...quoteRange, eq(quotations.status, "rejected"))),
    db.select({ value: count() }).from(quotations).where(and(...quoteRange, inArray(quotations.status, ["approved", "converted"]))),
    db.select({ value: count() }).from(invoices).where(invoiceRange.length ? and(...invoiceRange) : undefined),
    db.select({ value: sum(invoices.balanceAmount) }).from(invoices).where(and(...invoiceRange, inArray(invoices.status, ["issued", "paid"]))),
    db.select({ value: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)` }).from(payments).where(paymentRange.length ? and(...paymentRange) : undefined),
    db.select({ productName: invoiceItems.productName, quantity: sql<string>`coalesce(sum(${invoiceItems.quantity}), 0)`, revenue: sql<string>`coalesce(sum(${invoiceItems.lineTotal}), 0)` })
      .from(invoiceItems).innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .where(and(...invoiceRange, inArray(invoices.status, ["issued", "paid"]))).groupBy(invoiceItems.productName).orderBy(desc(sql`sum(${invoiceItems.lineTotal})`)).limit(30),
    db.select({ categoryName: invoiceItems.categoryName, revenue: sql<string>`coalesce(sum(${invoiceItems.lineTotal}), 0)` })
      .from(invoiceItems).innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .where(and(...invoiceRange, inArray(invoices.status, ["issued", "paid"]))).groupBy(invoiceItems.categoryName).orderBy(desc(sql`sum(${invoiceItems.lineTotal})`)).limit(30),
    db.select({ month: monthKey, revenue: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)` })
      .from(payments).where(paymentRange.length ? and(...paymentRange) : undefined).groupBy(monthKey).orderBy(monthKey).limit(24),
    db.select({ customerName: invoices.customerName, transactions: count(invoices.id), revenue: sql<string>`coalesce(sum(${invoices.totalAmount}), 0)` })
      .from(invoices)
      .where(invoiceRange.length ? and(...invoiceRange, inArray(invoices.status, ["issued", "paid"])) : inArray(invoices.status, ["issued", "paid"]))
      .groupBy(invoices.customerId, invoices.customerName).orderBy(desc(sql`sum(${invoices.totalAmount})`)).limit(20),
  ]);

  const result = {
    range: { from, to },
    summary: {
      quotations: Number(quoteCount[0]?.value ?? 0), approved: Number(approvedCount[0]?.value ?? 0),
      rejected: Number(rejectedCount[0]?.value ?? 0), bookings: Number(bookingCount[0]?.value ?? 0),
      invoices: Number(invoiceCount[0]?.value ?? 0),
      outstanding: toSafeRupeeNumber(parsePaise(outstanding[0]?.value ?? "0", "Outstanding", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
      revenue: toSafeRupeeNumber(parsePaise(revenue[0]?.value ?? "0", "Revenue", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
    },
    productSales: productSales.map((row) => ({ ...row, quantity: String(row.quantity), revenue: String(row.revenue) })),
    counterSales: counterSales.map((row) => ({ ...row, revenue: String(row.revenue) })),
    monthlyRevenue: monthlyRows.map((row) => ({ month: row.month, revenue: String(row.revenue) })),
    customerSales: customerSales.map((row) => ({ ...row, transactions: Number(row.transactions), revenue: String(row.revenue) })),
  };

  if (format === "csv") {
    const report = url.searchParams.get("report") === "counters" ? "counters" : "products";
    const formatCsvMoney = (val: string) => formatPaiseToDecimal(parsePaise(val, "Revenue", { minPaise: -MAX_NUMERIC_12_2_PAISE }));
    const rows = report === "counters"
      ? result.counterSales.map((row) => [row.categoryName, formatCsvMoney(row.revenue)])
      : result.productSales.map((row) => [row.productName, row.quantity, formatCsvMoney(row.revenue)]);
    const headers = report === "counters" ? ["Counter", "Revenue (INR)"] : ["Product", "Quantity", "Revenue (INR)"];
    const content = [headers, ...rows].map((row) => row.map(safeCsvCell).join(",")).join("\r\n");
    return new Response(content, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="royal-treats-${report}-report.csv"`, "Cache-Control": "private, no-store" } });
  }
  if (format === "pdf") {
    const buffer = await renderReportsPdf({ ...result, from, to });
    return new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=\"royal-treats-report.pdf\"", "Cache-Control": "private, no-store" } });
  }
  return NextResponse.json(result);
}
