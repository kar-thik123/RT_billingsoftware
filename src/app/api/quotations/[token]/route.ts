import { and, asc, eq, gt, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { businessSettings, publicAccessLogs, quotationItems, quotations } from "@/db/schema";
import { hashToken } from "@/lib/security";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const tokenHash = hashToken(token);
  const [quotation] = await db.select({
    id: quotations.id,
    quotationNumber: quotations.quotationNumber,
    status: quotations.status,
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
    customerRequirements: quotations.customerRequirements,
    allowCustomerEdits: quotations.allowCustomerEdits,
    tokenExpiresAt: quotations.tokenExpiresAt,
    createdAt: quotations.createdAt,
    customerName: quotations.customerName,
    customerMobile: quotations.customerMobile,
    customerEmail: quotations.customerEmail,
    customerBillingAddress: quotations.customerBillingAddress,
    revisionNumber: quotations.revisionNumber,
  }).from(quotations)
    .where(and(
      eq(quotations.publicTokenHash, tokenHash),
      isNull(quotations.revokedAt),
      or(isNull(quotations.tokenExpiresAt), gt(quotations.tokenExpiresAt, new Date())),
    )).limit(1);
  if (!quotation) return NextResponse.json({ error: "This quotation link is no longer available" }, { status: 404 });

  const [items, settings] = await Promise.all([
    db.select({
      id: quotationItems.id,
      categoryName: quotationItems.categoryName,
      productName: quotationItems.productName,
      productDescription: quotationItems.productDescription,
      configuration: quotationItems.configuration,
      pricingMode: quotationItems.pricingMode,
      quantity: quotationItems.quantity,
      unitPrice: quotationItems.unitPrice,
      lineTotal: quotationItems.lineTotal,
      isComplimentary: quotationItems.isComplimentary,
      complimentaryReason: quotationItems.complimentaryReason,
      packageIncludedQty: quotationItems.packageIncludedQty,
      allowCustomerCustomize: quotationItems.allowCustomerCustomize,
      displayOrder: quotationItems.displayOrder,
    }).from(quotationItems).where(eq(quotationItems.quotationId, quotation.id)).orderBy(asc(quotationItems.displayOrder)),
    db.select({ value: businessSettings.value }).from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1),
  ]);
  await db.insert(publicAccessLogs).values({ resourceType: "quotation", tokenHash, action: "view" });
  return NextResponse.json({ quotation, items, business: settings[0]?.value ?? null });
}
