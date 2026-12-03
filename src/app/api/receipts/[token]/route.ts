import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, paymentReceipts, payments, publicAccessLogs } from "@/db/schema";
import { hashToken } from "@/lib/security";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const tokenHash = hashToken(token);
  const [receipt] = await db.select({
    receiptNumber: paymentReceipts.receiptNumber,
    createdAt: paymentReceipts.createdAt,
    amount: payments.amount,
    type: payments.type,
    method: payments.method,
    paymentDate: payments.paymentDate,
    transactionReference: payments.transactionReference,
    notes: payments.notes,
    invoiceNumber: invoices.invoiceNumber,
    customerName: invoices.customerName,
  }).from(paymentReceipts).innerJoin(payments, eq(paymentReceipts.paymentId, payments.id))
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .where(eq(paymentReceipts.publicTokenHash, tokenHash)).limit(1);
  if (!receipt) return NextResponse.json({ error: "This receipt link is no longer available" }, { status: 404 });
  await db.insert(publicAccessLogs).values({ resourceType: "receipt", tokenHash, action: "view" });
  return NextResponse.json({ receipt });
}
