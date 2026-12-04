import { and, desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, documentCounters, events, invoiceItems, invoices, payments, quotations, quotationItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { MAX_NUMERIC_12_2_PAISE, formatPaiseToDecimal, parsePaise, toSafeRupeeNumber } from "@/lib/money";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view invoices" }, { status: 401 });
  const rows = await db.select({
    id: invoices.id,
    invoiceNumber: invoices.invoiceNumber,
    quotationId: invoices.quotationId,
    quotationNumber: quotations.quotationNumber,
    customerId: invoices.customerId,
    eventId: invoices.eventId,
    customerName: invoices.customerName,
    customerEmail: invoices.customerEmail,
    customerWhatsapp: customers.whatsapp,
    status: invoices.status,
    eventTitle: invoices.eventTitle,
    eventType: invoices.eventType,
    eventDate: invoices.eventDate,
    eventCity: invoices.eventCity,
    eventDistrict: invoices.eventDistrict,
    eventState: invoices.eventState,
    transportCategory: invoices.transportCategory,
    transportIncluded: invoices.transportIncluded,
    transportCharge: invoices.transportCharge,
    isGstApplied: invoices.isGstApplied,
    totalAmount: invoices.totalAmount,
    amountPaid: invoices.amountPaid,
    balanceAmount: invoices.balanceAmount,
    linkActive: sql<boolean>`${invoices.publicTokenHash} is not null and ${invoices.revokedAt} is null and (${invoices.tokenExpiresAt} is null or ${invoices.tokenExpiresAt} > now())`,
    createdAt: invoices.createdAt,
  }).from(invoices).innerJoin(customers, eq(invoices.customerId, customers.id))
    .leftJoin(quotations, eq(invoices.quotationId, quotations.id))
    .orderBy(desc(invoices.createdAt)).limit(200);
  const paymentCounts = await db.select({ invoiceId: payments.invoiceId, amount: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)` })
    .from(payments).groupBy(payments.invoiceId);
  const paidByInvoice = new Map(paymentCounts.map((row) => [
    row.invoiceId,
    toSafeRupeeNumber(parsePaise(row.amount, "Amount paid", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
  ]));
  return NextResponse.json({
    invoices: rows.map((row) => ({
      ...row,
      amountPaid: paidByInvoice.get(row.id) ?? toSafeRupeeNumber(parsePaise(row.amountPaid, "Amount paid", { minPaise: -MAX_NUMERIC_12_2_PAISE })),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to generate invoices" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const quotationId = typeof body?.quotationId === "string" ? body.quotationId : "";
  if (!quotationId) return NextResponse.json({ error: "Choose an approved quotation" }, { status: 400 });

  try {
    const result = await db.transaction(async (tx) => {
      const [quotation] = await tx.select().from(quotations).where(eq(quotations.id, quotationId)).for("update").limit(1);
      if (!quotation) throw new Error("Quotation not found");
      if (quotation.status !== "approved") throw new Error("Only approved quotations can become invoices");
      const [existing] = await tx.select({ id: invoices.id }).from(invoices).where(eq(invoices.quotationId, quotation.id)).limit(1);
      if (existing) throw new Error("This quotation already has an invoice");
      const sourceItems = await tx.select().from(quotationItems).where(eq(quotationItems.quotationId, quotation.id)).orderBy(quotationItems.displayOrder);
      if (!sourceItems.length) throw new Error("This quotation has no billable items");

      await tx.insert(documentCounters).values({ key: "invoice", lastValue: 0 }).onConflictDoNothing();
      const [counter] = await tx.update(documentCounters)
        .set({ lastValue: sql`${documentCounters.lastValue} + 1`, updatedAt: new Date() })
        .where(eq(documentCounters.key, "invoice")).returning({ value: documentCounters.lastValue });
      const invoiceNumber = `RTI-${new Date().getFullYear()}-${String(counter.value).padStart(4, "0")}`;
      const publicToken = createPublicToken();
      const expiresAt = new Date(Date.now() + 365 * 86_400_000);
      const totalPaise = parsePaise(quotation.totalAmount, "Quotation total");
      const [invoice] = await tx.insert(invoices).values({
        invoiceNumber,
        quotationId: quotation.id,
        customerId: quotation.customerId,
        eventId: quotation.eventId,
        createdById: user.id,
        status: "issued",
        orderPricingTier: quotation.orderPricingTier,
        customerName: quotation.customerName,
        customerMobile: quotation.customerMobile,
        customerEmail: quotation.customerEmail,
        customerBillingAddress: quotation.customerBillingAddress,
        eventTitle: quotation.eventTitle,
        eventType: quotation.eventType,
        eventDate: quotation.eventDate,
        tamilYearName: quotation.tamilYearName,
        tamilMonth: quotation.tamilMonth,
        tamilDay: quotation.tamilDay,
        tamilDateDisplay: quotation.tamilDateDisplay,
        dateInputMode: quotation.dateInputMode,
        rawDateInput: quotation.rawDateInput,
        calendarConvention: quotation.calendarConvention,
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
        transportInternalCost: quotation.transportInternalCost,
        transportDistanceKm: quotation.transportDistanceKm,
        transportDescription: quotation.transportDescription,
        transportExpenses: quotation.transportExpenses,
        isGstApplied: quotation.isGstApplied,
        businessGstin: quotation.businessGstin,
        subtotal: quotation.subtotal,
        additionalCharges: quotation.additionalCharges,
        discount: quotation.discount,
        taxRate: quotation.taxRate,
        taxAmount: quotation.taxAmount,
        totalAmount: formatPaiseToDecimal(totalPaise),
        amountPaid: "0.00",
        balanceAmount: formatPaiseToDecimal(totalPaise),
        notes: quotation.notes,
        terms: quotation.terms,
        publicTokenHash: hashToken(publicToken),
        tokenExpiresAt: expiresAt,
      }).returning();
      if (quotation.eventId) {
        await tx.update(events).set({ status: "confirmed", updatedAt: new Date() })
          .where(and(eq(events.id, quotation.eventId), sql`${events.status} in ('inquiry', 'quoted')`));
      }
      await tx.insert(invoiceItems).values(sourceItems.map((item) => ({
        invoiceId: invoice.id,
        productId: item.productId,
        categoryName: item.categoryName,
        productName: item.productName,
        productDescription: item.productDescription,
        configuration: item.configuration,
        pricingMode: item.pricingMode,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        isComplimentary: item.isComplimentary,
        complimentaryReason: item.complimentaryReason,
        notionalValue: item.notionalValue,
        priceOverrideReason: item.priceOverrideReason,
        packageIncludedQty: item.packageIncludedQty,
        overageUnitPrice: item.overageUnitPrice,
        displayOrder: item.displayOrder,
      })));
      await tx.update(quotations).set({ status: "converted", updatedAt: new Date() }).where(eq(quotations.id, quotation.id));
      await tx.insert(activityLogs).values({ actorId: user.id, action: "invoice.created", entityType: "invoice", entityId: invoice.id, details: { invoiceNumber, quotationNumber: quotation.quotationNumber, totalAmount: formatPaiseToDecimal(totalPaise) } });
      return { invoice, publicToken };
    });
    const publicUrl = buildPublicDocumentUrl("invoice", result.publicToken, request);
    return NextResponse.json({ invoice: result.invoice, publicUrl }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create invoice";
    return NextResponse.json({ error: message }, { status: message.includes("already has an invoice") ? 409 : 400 });
  }
}
