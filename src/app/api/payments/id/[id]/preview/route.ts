import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getReceiptForPreviewOrPdfByPaymentId } from "@/lib/document-data";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to preview payment receipts" }, { status: 401 });
  const { id } = await params;
  const data = await getReceiptForPreviewOrPdfByPaymentId(id);
  if (!data) return NextResponse.json({ error: "Payment receipt not found" }, { status: 404 });
  return NextResponse.json(data);
}
