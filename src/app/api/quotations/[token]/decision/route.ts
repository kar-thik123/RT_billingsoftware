import { and, asc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, publicAccessLogs, quotationItems, quotationRevisions, quotations } from "@/db/schema";
import { hashToken } from "@/lib/security";
import {
  calculateQuotationTotalsPaise,
  priceLineFromConfiguration,
} from "@/lib/pricing";
import {
  formatPaiseToDecimal,
  formatQuantityHundredths,
  parsePaise,
  parseTaxRateMilliPercent,
} from "@/lib/money";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { token } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const decision = body?.decision;
  if (decision !== "approve" && decision !== "reject" && decision !== "customize") {
    return NextResponse.json({ error: "Choose approve, reject, or request an update" }, { status: 400 });
  }
  const tokenHash = hashToken(token);
  const rawRequirements = typeof body?.requirements === "string"
    ? body.requirements
    : typeof body?.customerRequirements === "string"
      ? body.customerRequirements
      : "";
  const requirements = rawRequirements.trim().slice(0, 4000);
  const requestedItems = Array.isArray(body?.items) ? body.items as Array<Record<string, unknown>> : [];

  // "approve" cannot be combined with item modifications — customer must submit "customize" first
  if (decision === "approve" && requestedItems.length > 0) {
    return NextResponse.json({
      error: "Please submit your requested item changes first before approving the quotation.",
      code: "CUSTOMIZE_REQUIRED",
    }, { status: 409 });
  }

  if (decision === "customize" && requestedItems.length === 0 && requirements.length === 0) {
    return NextResponse.json({
      error: "Please enter a message or requested change before submitting.",
    }, { status: 400 });
  }

  // For "approve": require expectedRevisionNumber to guard against stale approvals
  let expectedRevisionNumber: number | null = null;
  if (decision === "approve") {
    const raw = body?.expectedRevisionNumber;
    if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) {
      return NextResponse.json({ error: "expectedRevisionNumber is required for approve and must be a positive integer" }, { status: 400 });
    }
    expectedRevisionNumber = raw;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [quotation] = await tx.select().from(quotations)
        .where(and(
          eq(quotations.publicTokenHash, tokenHash),
          isNull(quotations.revokedAt),
          or(isNull(quotations.tokenExpiresAt), gt(quotations.tokenExpiresAt, new Date())),
        )).for("update").limit(1);
      if (!quotation) throw new Error("This quotation link is no longer available");
      if (quotation.status !== "sent") throw new Error("This quotation has already received a response");

      // Stale-approval guard: reject if revision has changed since the customer last loaded the page
      if (decision === "approve" && expectedRevisionNumber !== null && quotation.revisionNumber !== expectedRevisionNumber) {
        return { stale: true, currentRevisionNumber: quotation.revisionNumber };
      }

      let items = await tx.select().from(quotationItems)
        .where(eq(quotationItems.quotationId, quotation.id))
        .orderBy(asc(quotationItems.displayOrder));

      // "customize" decision: customer may adjust quantities on customizable items.
      // Pricing is recalculated server-side from the embedded pricingSnapshot.
      if (decision === "customize" && requestedItems.length > 0) {
        if (!quotation.allowCustomerEdits) throw new Error("Customer changes are not enabled for this quotation");
        const byId = new Map(items.map((item) => [item.id, item]));
        for (const requested of requestedItems) {
          const id = typeof requested.id === "string" ? requested.id : "";
          const item = byId.get(id);
          if (!item || !item.allowCustomerCustomize) throw new Error("One of the selected items cannot be changed");

          // Server-side re-pricing using the stored pricingSnapshot — customer cannot manipulate prices
          const { quantityHundredths, unitPricePaise, lineTotalPaise, updatedConfiguration } = priceLineFromConfiguration({
            productName: item.productName,
            quantityInput: requested.quantity,
            configuration: item.configuration,
            fallbackUnitPrice: item.unitPrice, // for legacy items without pricingSnapshot
          });

          await tx.update(quotationItems).set({
            quantity: formatQuantityHundredths(quantityHundredths),
            unitPrice: formatPaiseToDecimal(unitPricePaise),
            lineTotal: formatPaiseToDecimal(lineTotalPaise),
            configuration: updatedConfiguration,
          }).where(eq(quotationItems.id, id));
        }
        items = await tx.select().from(quotationItems)
          .where(eq(quotationItems.quotationId, quotation.id))
          .orderBy(asc(quotationItems.displayOrder));
      }

      // Recalculate totals with BigInt
      let additionalChargesPaise: bigint;
      let discountPaise: bigint;
      let taxRateMilliPercent: bigint;
      try {
        additionalChargesPaise = parsePaise(quotation.additionalCharges, "Additional charges");
        discountPaise = parsePaise(quotation.discount, "Discount");
        taxRateMilliPercent = parseTaxRateMilliPercent(quotation.taxRate, "Tax rate");
      } catch (err) {
        throw new Error(err instanceof Error ? err.message : "Invalid stored financial values");
      }
      const { subtotalPaise, taxAmountPaise, totalAmountPaise } = calculateQuotationTotalsPaise({
        lineTotalsPaise: items.map((item) => parsePaise(item.lineTotal, "Line total")),
        additionalChargesPaise,
        discountPaise,
        taxRateMilliPercent,
      });

      const hasItemChanges = decision === "customize" && requestedItems.length > 0;
      const nextRevisionNumber = quotation.revisionNumber + 1;
      const nextStatus = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "sent";
      const updatedRevisionNumber = hasItemChanges ? nextRevisionNumber : quotation.revisionNumber;

      const [updated] = await tx.update(quotations).set({
        status: nextStatus,
        subtotal: formatPaiseToDecimal(subtotalPaise),
        taxAmount: formatPaiseToDecimal(taxAmountPaise),
        totalAmount: formatPaiseToDecimal(totalAmountPaise),
        customerRequirements: requirements || quotation.customerRequirements,
        revisionNumber: updatedRevisionNumber,
        updatedAt: new Date(),
      }).where(eq(quotations.id, quotation.id)).returning();

      // Only insert a new quotation_revisions row when item-level customization creates a new revision.
      // Discussion/change-request messages without item edits keep items, prices, totals, and revisionNumber intact.
      if (hasItemChanges) {
        await tx.insert(quotationRevisions).values({
          quotationId: quotation.id,
          revisionNumber: nextRevisionNumber,
          changeSummary: "Customer requested changes",
          snapshot: {
            quotationNumber: quotation.quotationNumber,
            status: nextStatus,
            subtotal: formatPaiseToDecimal(subtotalPaise),
            additionalCharges: formatPaiseToDecimal(additionalChargesPaise),
            discount: formatPaiseToDecimal(discountPaise),
            taxRate: quotation.taxRate,
            taxAmount: formatPaiseToDecimal(taxAmountPaise),
            totalAmount: formatPaiseToDecimal(totalAmountPaise),
            requirements,
            items,
          },
        });
      }
      await tx.insert(publicAccessLogs).values({ resourceType: "quotation", tokenHash, action: `customer_${decision}` });
      await tx.insert(activityLogs).values({
        action: `quotation.customer_${decision}`,
        entityType: "quotation",
        entityId: quotation.id,
        details: {
          quotationNumber: quotation.quotationNumber,
          revisionNumber: updatedRevisionNumber,
          totalAmount: formatPaiseToDecimal(totalAmountPaise),
          ...(requirements ? { requirements } : {}),
        },
      });
      return { updated, items: hasItemChanges ? items : undefined, stale: false };
    });

    if (result.stale) {
      return NextResponse.json({
        error: "The quotation has been revised since you last viewed it. Please refresh and review the updated quotation before approving.",
        code: "STALE_REVISION",
        currentRevisionNumber: result.currentRevisionNumber,
      }, { status: 409 });
    }

    const updated = result.updated!;
    return NextResponse.json({
      ok: true,
      status: updated.status,
      subtotal: updated.subtotal,
      taxAmount: updated.taxAmount,
      totalAmount: updated.totalAmount,
      revisionNumber: updated.revisionNumber,
      customerRequirements: updated.customerRequirements,
      ...(result.items ? { items: result.items } : {}),
      message: decision === "approve"
        ? "Your quotation is approved. Thank you!"
        : decision === "reject"
        ? "Your response has been recorded."
        : "Your change request / message has been sent to Royal Treats.",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to record your response" }, { status: 400 });
  }
}
