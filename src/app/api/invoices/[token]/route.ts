import { and, asc, desc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { businessSettings, customers, invoiceItems, invoices, payments, publicAccessLogs } from "@/db/schema";
import { hashToken } from "@/lib/security";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const tokenHash = hashToken(token);
  const [invoice] = await db.select({
    invoiceNumber: invoices.invoiceNumber, status: invoices.status, eventTitle: invoices.eventTitle, eventType: invoices.eventType,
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
    tokenExpiresAt: invoices.tokenExpiresAt,
    createdAt: invoices.createdAt,
    customerName: invoices.customerName,
    customerMobile: invoices.customerMobile, customerEmail: invoices.customerEmail,
    customerBillingAddress: invoices.customerBillingAddress,
  }).from(invoices)
    .where(and(eq(invoices.publicTokenHash, tokenHash), isNull(invoices.revokedAt), or(isNull(invoices.tokenExpiresAt), gt(invoices.tokenExpiresAt, new Date())), inArray(invoices.status, ["issued", "paid"]))).limit(1);
  if (!invoice) return NextResponse.json({ error: "This invoice link is no longer available" }, { status: 404 });
  const [items, paymentRows, settings] = await Promise.all([
    db.select({
      categoryName: invoiceItems.categoryName,
      productName: invoiceItems.productName,
      productDescription: invoiceItems.productDescription,
      configuration: invoiceItems.configuration,
      pricingMode: invoiceItems.pricingMode,
      quantity: invoiceItems.quantity,
      unitPrice: invoiceItems.unitPrice,
      lineTotal: invoiceItems.lineTotal,
      isComplimentary: invoiceItems.isComplimentary,
      complimentaryReason: invoiceItems.complimentaryReason,
      packageIncludedQty: invoiceItems.packageIncludedQty,
    }).from(invoiceItems).innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id)).where(eq(invoices.publicTokenHash, tokenHash)).orderBy(asc(invoiceItems.displayOrder)),
    db.select({ paymentDate: payments.paymentDate, amount: payments.amount, method: payments.method, type: payments.type })
      .from(payments).innerJoin(invoices, eq(payments.invoiceId, invoices.id)).where(eq(invoices.publicTokenHash, tokenHash)).orderBy(desc(payments.paymentDate)),
    db.select({ value: businessSettings.value }).from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1),
  ]);
  await db.insert(publicAccessLogs).values({ resourceType: "invoice", tokenHash, action: "view" });
  return NextResponse.json({ invoice, items, payments: paymentRows, business: settings[0]?.value ?? null });
}
