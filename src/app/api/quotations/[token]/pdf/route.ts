import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { businessSettings, publicAccessLogs, quotationItems, quotations } from "@/db/schema";
import { buildPdfResponse } from "@/lib/document-data";
import { renderInvoicePdf } from "@/lib/pdf";
import { hashToken } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const download = new URL(request.url).searchParams.get("download") === "1";
  const { token } = await params;
  const tokenHash = hashToken(token);
  const [quotation] = await db.select({
    id: quotations.id,
    quotationNumber: quotations.quotationNumber,
    status: quotations.status,
    revisionNumber: quotations.revisionNumber,
    createdAt: quotations.createdAt,
    tokenExpiresAt: quotations.tokenExpiresAt,
    eventTitle: quotations.eventTitle,
    eventType: quotations.eventType,
    eventDate: quotations.eventDate,
    tamilDateDisplay: quotations.tamilDateDisplay,
    eventStartTime: quotations.eventStartTime,
    eventEndTime: quotations.eventEndTime,
    eventVenue: quotations.eventVenue,
    eventVenueAddress: quotations.eventVenueAddress,
    eventCity: quotations.eventCity,
    eventDistrict: quotations.eventDistrict,
    eventState: quotations.eventState,
    eventPinCode: quotations.eventPinCode,
    guestCount: quotations.guestCount,
    eventContactName: quotations.eventContactName,
    eventContactPhone: quotations.eventContactPhone,
    transportCategory: quotations.transportCategory,
    transportIncluded: quotations.transportIncluded,
    transportCharge: quotations.transportCharge,
    transportDistanceKm: quotations.transportDistanceKm,
    transportDescription: quotations.transportDescription,
    transportExpenses: quotations.transportExpenses,
    isGstApplied: quotations.isGstApplied,
    businessGstin: quotations.businessGstin,
    subtotal: quotations.subtotal,
    additionalCharges: quotations.additionalCharges,
    discount: quotations.discount,
    taxRate: quotations.taxRate,
    taxAmount: quotations.taxAmount,
    totalAmount: quotations.totalAmount,
    notes: quotations.notes,
    terms: quotations.terms,
    customerName: quotations.customerName,
    customerEmail: quotations.customerEmail,
    customerMobile: quotations.customerMobile,
    customerBillingAddress: quotations.customerBillingAddress,
  }).from(quotations)
    .where(and(eq(quotations.publicTokenHash, tokenHash), isNull(quotations.revokedAt), or(isNull(quotations.tokenExpiresAt), gt(quotations.tokenExpiresAt, new Date())), inArray(quotations.status, ["sent", "approved", "rejected", "converted"]))).limit(1);
  if (!quotation) return NextResponse.json({ error: "This quotation link is no longer available" }, { status: 404 });
  const [items, settings] = await Promise.all([
    db.select({
      categoryName: quotationItems.categoryName,
      productName: quotationItems.productName,
      productDescription: quotationItems.productDescription,
      configuration: quotationItems.configuration,
      quantity: quotationItems.quantity,
      unitPrice: quotationItems.unitPrice,
      lineTotal: quotationItems.lineTotal,
      isComplimentary: quotationItems.isComplimentary,
    }).from(quotationItems).where(eq(quotationItems.quotationId, quotation.id)).orderBy(asc(quotationItems.displayOrder)),
    db.select({ value: businessSettings.value }).from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1),
  ]);
  try {
    const business = settings[0]?.value && typeof settings[0].value === "object" ? settings[0].value as Record<string, unknown> : undefined;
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
      transportExpenses: quotation.transportExpenses,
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
    await db.insert(publicAccessLogs).values({ resourceType: "quotation", tokenHash, action: "pdf" });
    return buildPdfResponse(buffer, `Royal-Treats-Quotation-${quotation.quotationNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render quotation PDF" }, { status: 500 });
  }
}
