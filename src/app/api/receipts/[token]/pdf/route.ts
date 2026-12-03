import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, paymentReceipts, payments } from "@/db/schema";
import { renderReceiptPdf } from "@/lib/receipt-pdf";
import { hashToken } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const [receipt] = await db.select({
    receiptNumber: paymentReceipts.receiptNumber, createdAt: paymentReceipts.createdAt,
    amount: payments.amount, type: payments.type, method: payments.method, paymentDate: payments.paymentDate,
    transactionReference: payments.transactionReference, notes: payments.notes,
    invoiceNumber: invoices.invoiceNumber, customerName: invoices.customerName,
  }).from(paymentReceipts).innerJoin(payments, eq(paymentReceipts.paymentId, payments.id))
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .where(eq(paymentReceipts.publicTokenHash, hashToken(token))).limit(1);
  if (!receipt) return NextResponse.json({ error: "This receipt link is no longer available" }, { status: 404 });
  try {
    const buffer = await renderReceiptPdf(receipt);
    return new Response(new Uint8Array(buffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${receipt.receiptNumber}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to render receipt PDF" }, { status: 500 });
  }
}
