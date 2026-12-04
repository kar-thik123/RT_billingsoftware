import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoices, paymentReceipts, payments } from "@/db/schema";
import { buildPdfResponse, getBusinessProfileForDocument } from "@/lib/document-data";
import { renderReceiptPdf } from "@/lib/receipt-pdf";
import { hashToken } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const { token } = await params;
  const download = new URL(request.url).searchParams.get("download") === "1";
  const [receipt] = await db
    .select({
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
      balanceAmount: invoices.balanceAmount,
    })
    .from(paymentReceipts)
    .innerJoin(payments, eq(paymentReceipts.paymentId, payments.id))
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .where(eq(paymentReceipts.publicTokenHash, hashToken(token)))
    .limit(1);

  if (!receipt) return NextResponse.json({ error: "This receipt link is no longer available" }, { status: 404 });
  try {
    const business = await getBusinessProfileForDocument();
    const buffer = await renderReceiptPdf({ ...receipt, business });
    return buildPdfResponse(buffer, `Royal-Treats-Receipt-${receipt.receiptNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render receipt PDF" }, { status: 500 });
  }
}
