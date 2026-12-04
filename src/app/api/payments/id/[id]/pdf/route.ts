import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildPdfResponse, getReceiptForPreviewOrPdfByPaymentId } from "@/lib/document-data";
import { renderReceiptPdf } from "@/lib/receipt-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to download receipt PDF" }, { status: 401 });
  const { id } = await params;
  const download = new URL(request.url).searchParams.get("download") === "1";
  const data = await getReceiptForPreviewOrPdfByPaymentId(id);
  if (!data) return NextResponse.json({ error: "Payment receipt not found" }, { status: 404 });

  try {
    const buffer = await renderReceiptPdf({ ...data.receipt, business: data.business });
    return buildPdfResponse(buffer, `Royal-Treats-Receipt-${data.receipt.receiptNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render receipt PDF" }, { status: 500 });
  }
}
