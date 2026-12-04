import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  businessSettings,
  invoiceItems,
  invoices,
  paymentReceipts,
  payments,
  quotationItems,
  quotations,
} from "@/db/schema";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/constants";
import { sanitizePdfFilename } from "@/lib/share";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getBusinessProfileForDocument() {
  const [row] = await db
    .select({ value: businessSettings.value })
    .from(businessSettings)
    .where(eq(businessSettings.key, "business.profile"))
    .limit(1);
  const stored = row?.value && typeof row.value === "object" ? (row.value as Record<string, unknown>) : {};
  return { ...DEFAULT_BUSINESS_SETTINGS, ...stored };
}

export async function getQuotationForPreviewOrPdfById(id: string) {
  if (!UUID_RE.test(id)) return null;
  const [quotation] = await db
    .select({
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
      allowCustomerEdits: quotations.allowCustomerEdits,
      customerName: quotations.customerName,
      customerEmail: quotations.customerEmail,
      customerMobile: quotations.customerMobile,
      customerBillingAddress: quotations.customerBillingAddress,
    })
    .from(quotations)
    .where(eq(quotations.id, id))
    .limit(1);

  if (!quotation) return null;

  const [items, business] = await Promise.all([
    db
      .select({
        id: quotationItems.id,
        categoryName: quotationItems.categoryName,
        productName: quotationItems.productName,
        productDescription: quotationItems.productDescription,
        configuration: quotationItems.configuration,
        quantity: quotationItems.quantity,
        unitPrice: quotationItems.unitPrice,
        lineTotal: quotationItems.lineTotal,
        isComplimentary: quotationItems.isComplimentary,
        allowCustomerCustomize: quotationItems.allowCustomerCustomize,
      })
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, quotation.id))
      .orderBy(asc(quotationItems.displayOrder)),
    getBusinessProfileForDocument(),
  ]);

  return { quotation, items, business };
}

export async function getInvoiceForPreviewOrPdfById(id: string) {
  if (!UUID_RE.test(id)) return null;
  const [invoice] = await db
    .select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      status: invoices.status,
      createdAt: invoices.createdAt,
      eventTitle: invoices.eventTitle,
      eventType: invoices.eventType,
      eventDate: invoices.eventDate,
      tamilDateDisplay: invoices.tamilDateDisplay,
      eventStartTime: invoices.eventStartTime,
      eventEndTime: invoices.eventEndTime,
      eventVenue: invoices.eventVenue,
      eventVenueAddress: invoices.eventVenueAddress,
      eventCity: invoices.eventCity,
      eventDistrict: invoices.eventDistrict,
      eventState: invoices.eventState,
      eventPinCode: invoices.eventPinCode,
      guestCount: invoices.guestCount,
      eventContactName: invoices.eventContactName,
      eventContactPhone: invoices.eventContactPhone,
      transportCategory: invoices.transportCategory,
      transportIncluded: invoices.transportIncluded,
      transportCharge: invoices.transportCharge,
      transportDistanceKm: invoices.transportDistanceKm,
      transportDescription: invoices.transportDescription,
      transportExpenses: invoices.transportExpenses,
      isGstApplied: invoices.isGstApplied,
      businessGstin: invoices.businessGstin,
      subtotal: invoices.subtotal,
      additionalCharges: invoices.additionalCharges,
      discount: invoices.discount,
      taxRate: invoices.taxRate,
      taxAmount: invoices.taxAmount,
      totalAmount: invoices.totalAmount,
      amountPaid: invoices.amountPaid,
      balanceAmount: invoices.balanceAmount,
      notes: invoices.notes,
      terms: invoices.terms,
      customerName: invoices.customerName,
      customerEmail: invoices.customerEmail,
      customerMobile: invoices.customerMobile,
      customerBillingAddress: invoices.customerBillingAddress,
    })
    .from(invoices)
    .where(eq(invoices.id, id))
    .limit(1);

  if (!invoice) return null;

  const [items, paymentRows, business] = await Promise.all([
    db
      .select({
        id: invoiceItems.id,
        categoryName: invoiceItems.categoryName,
        productName: invoiceItems.productName,
        productDescription: invoiceItems.productDescription,
        configuration: invoiceItems.configuration,
        quantity: invoiceItems.quantity,
        unitPrice: invoiceItems.unitPrice,
        lineTotal: invoiceItems.lineTotal,
        isComplimentary: invoiceItems.isComplimentary,
      })
      .from(invoiceItems)
      .where(eq(invoiceItems.invoiceId, invoice.id))
      .orderBy(asc(invoiceItems.displayOrder)),
    db
      .select({
        id: payments.id,
        type: payments.type,
        amount: payments.amount,
        method: payments.method,
        paymentDate: payments.paymentDate,
        transactionReference: payments.transactionReference,
      })
      .from(payments)
      .where(eq(payments.invoiceId, invoice.id))
      .orderBy(desc(payments.paymentDate)),
    getBusinessProfileForDocument(),
  ]);

  return { invoice, items, payments: paymentRows, business };
}

export async function getReceiptForPreviewOrPdfByPaymentId(paymentId: string) {
  if (!UUID_RE.test(paymentId)) return null;
  const [receipt] = await db
    .select({
      receiptId: paymentReceipts.id,
      receiptNumber: paymentReceipts.receiptNumber,
      createdAt: paymentReceipts.createdAt,
      amount: payments.amount,
      type: payments.type,
      method: payments.method,
      paymentDate: payments.paymentDate,
      transactionReference: payments.transactionReference,
      notes: payments.notes,
      invoiceNumber: invoices.invoiceNumber,
      customerName: invoices.customerName,
      balanceAmount: invoices.balanceAmount,
    })
    .from(paymentReceipts)
    .innerJoin(payments, eq(paymentReceipts.paymentId, payments.id))
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .where(eq(payments.id, paymentId))
    .limit(1);

  if (!receipt) return null;
  const business = await getBusinessProfileForDocument();
  return { receipt, business };
}

export function buildPdfResponse(buffer: Buffer, filename: string, download: boolean) {
  const safeName = sanitizePdfFilename(filename);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
