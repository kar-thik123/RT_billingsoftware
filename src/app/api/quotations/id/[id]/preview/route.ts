import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getQuotationForPreviewOrPdfById } from "@/lib/document-data";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to preview quotations" }, { status: 401 });
  const { id } = await params;
  const data = await getQuotationForPreviewOrPdfById(id);
  if (!data) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  return NextResponse.json(data);
}
