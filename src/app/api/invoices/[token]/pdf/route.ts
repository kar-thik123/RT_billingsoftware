import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { businessSettings, customers, invoiceItems, invoices } from "@/db/schema";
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
  const [invoice] = await db.select({
    invoiceNumber: invoices.invoiceNumber, status: invoices.status,
    createdAt: invoices.createdAt,
    eventTitle: invoices.eventTitle, eventType: invoices.eventType,
    eventDate: invoices.eventDate, tamilDateDisplay: invoices.tamilDateDisplay, eventStartTime: invoices.eventStartTime, eventEndTime: invoices.eventEndTime,
    eventVenue: invoices.eventVenue, eventVenueAddress: invoices.eventVenueAddress, eventCity: invoices.eventCity,
    eventDistrict: invoices.eventDistrict, eventState: invoices.eventState, eventPinCode: invoices.eventPinCode,
    guestCount: invoices.guestCount, eventContactName: invoices.eventContactName, eventContactPhone: invoices.eventContactPhone,
    transportCategory: invoices.transportCategory, transportIncluded: invoices.transportIncluded,
    transportCharge: invoices.transportCharge, transportDistanceKm: invoices.transportDistanceKm,
    transportDescription: invoices.transportDescription, transportExpenses: invoices.transportExpenses,
    isGstApplied: invoices.isGstApplied, businessGstin: invoices.businessGstin,
    subtotal: invoices.subtotal,
    additionalCharges: invoices.additionalCharges, discount: invoices.discount, taxRate: invoices.taxRate,
    taxAmount: invoices.taxAmount, totalAmount: invoices.totalAmount, amountPaid: invoices.amountPaid,
    balanceAmount: invoices.balanceAmount, notes: invoices.notes, terms: invoices.terms,
    customerName: invoices.customerName, customerEmail: invoices.customerEmail, customerMobile: invoices.customerMobile,
    customerBillingAddress: invoices.customerBillingAddress,
  }).from(invoices)
    .where(and(eq(invoices.publicTokenHash, tokenHash), isNull(invoices.revokedAt), or(isNull(invoices.tokenExpiresAt), gt(invoices.tokenExpiresAt, new Date())), inArray(invoices.status, ["issued", "paid"]))).limit(1);
  if (!invoice) return NextResponse.json({ error: "This invoice link is no longer available" }, { status: 404 });
  const [items, settings] = await Promise.all([
    db.select({
      categoryName: invoiceItems.categoryName,
      productName: invoiceItems.productName,
      productDescription: invoiceItems.productDescription,
      configuration: invoiceItems.configuration,
      quantity: invoiceItems.quantity,
      unitPrice: invoiceItems.unitPrice,
      lineTotal: invoiceItems.lineTotal,
      isComplimentary: invoiceItems.isComplimentary,
    }).from(invoiceItems).innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id)).where(eq(invoices.publicTokenHash, tokenHash)).orderBy(asc(invoiceItems.displayOrder)),
    db.select({ value: businessSettings.value }).from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1),
  ]);
  try {
    const business = settings[0]?.value && typeof settings[0].value === "object" ? settings[0].value as Record<string, unknown> : undefined;
    const buffer = await renderInvoicePdf({ ...invoice, issueDate: invoice.createdAt, business, items });
    return buildPdfResponse(buffer, `Royal-Treats-Invoice-${invoice.invoiceNumber}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render invoice PDF" }, { status: 500 });
  }
}
