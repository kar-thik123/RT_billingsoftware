import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildPdfResponse, getQuotationForPreviewOrPdfById } from "@/lib/document-data";
import { renderInvoicePdf } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to download quotation PDF" }, { status: 401 });
  const { id } = await params;
  const download = new URL(request.url).searchParams.get("download") === "1";
  const data = await getQuotationForPreviewOrPdfById(id);
  if (!data) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });

  try {
    const { quotation, items, business } = data;
    const buffer = await renderInvoicePdf({
      invoiceNumber: quotation.quotationNumber,
      customerName: quotation.customerName,
      customerEmail: quotation.customerEmail,
      customerMobile: quotation.customerMobile,
      customerBillingAddress: quotation.customerBillingAddress,
      eventTitle: quotation.eventTitle,
      eventType: quotation.eventType,
      eventDate: quotation.eventDate,
      tamilDateDisplay: quotation.tamilDateDisplay,
      eventStartTime: quotation.eventStartTime,
      eventEndTime: quotation.eventEndTime,
      eventVenue: quotation.eventVenue,
      eventVenueAddress: quotation.eventVenueAddress,
      eventCity: quotation.eventCity,
      eventDistrict: quotation.eventDistrict,
      eventState: quotation.eventState,
      eventPinCode: quotation.eventPinCode,
      guestCount: quotation.guestCount,
      eventContactName: quotation.eventContactName,
      eventContactPhone: quotation.eventContactPhone,
      transportCategory: quotation.transportCategory,
      transportIncluded: quotation.transportIncluded,
      transportCharge: quotation.transportCharge,
      transportDistanceKm: quotation.transportDistanceKm,
      transportDescription: quotation.transportDescription,
      transportExpenses: quotation.transportExpenses as Record<string, unknown> | null,
      isGstApplied: quotation.isGstApplied,
      businessGstin: quotation.businessGstin,
      revisionNumber: quotation.revisionNumber,
      issueDate: quotation.createdAt,
      validUntil: quotation.tokenExpiresAt,
      subtotal: quotation.subtotal,
      additionalCharges: quotation.additionalCharges,
      discount: quotation.discount,
      taxRate: quotation.taxRate,
      taxAmount: quotation.taxAmount,
      totalAmount: quotation.totalAmount,
      amountPaid: "0",
      balanceAmount: quotation.totalAmount,
      status: quotation.status,
      notes: quotation.notes,
      terms: quotation.terms,
      business,
      items,
      isQuotation: true,
    });
    return buildPdfResponse(buffer, `Royal-Treats-Quotation-${quotation.quotationNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render quotation PDF" }, { status: 500 });
  }
}
