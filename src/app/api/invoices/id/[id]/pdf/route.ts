import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildPdfResponse, getInvoiceForPreviewOrPdfById } from "@/lib/document-data";
import { renderInvoicePdf } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to download invoice PDF" }, { status: 401 });
  const { id } = await params;
  const download = new URL(request.url).searchParams.get("download") === "1";
  const data = await getInvoiceForPreviewOrPdfById(id);
  if (!data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

  try {
    const { invoice, items, business } = data;
    const buffer = await renderInvoicePdf({
      ...invoice,
      transportExpenses: invoice.transportExpenses as Record<string, unknown> | null,
      issueDate: invoice.createdAt,
      business,
      items,
    });
    return buildPdfResponse(buffer, `Royal-Treats-Invoice-${invoice.invoiceNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render invoice PDF" }, { status: 500 });
  }
}
