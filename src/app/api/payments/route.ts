import { and, desc, eq, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, customers, documentCounters, invoices, paymentReceipts, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";
import { parsePaise, formatPaiseToDecimal } from "@/lib/money";

export const dynamic = "force-dynamic";
const methods = ["cash", "bank_transfer", "card", "online", "cheque", "other"] as const;
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Canonical SHA-256 fingerprint of immutable request fields (hex, 64 chars). */
function computeFingerprint(fields: {
  invoiceId: string;
  type: string;
  amountPaise: string;
  method: string;
  paymentDate: string;
  parentPaymentId: string | null;
  transactionReference: string | null;
  notes: string | null;
}): string {
  const canonical = JSON.stringify([
    fields.invoiceId,
    fields.type,
    fields.amountPaise,
    fields.method,
    fields.paymentDate,
    fields.parentPaymentId ?? "",
    fields.transactionReference ?? "",
    fields.notes ?? "",
  ]);
  return createHash("sha256").update(canonical).digest("hex");
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view payments" }, { status: 401 });
  const rows = await db.select({
    id: payments.id,
    invoiceId: payments.invoiceId,
    invoiceNumber: invoices.invoiceNumber,
    customerName: invoices.customerName,
    receiptNumber: paymentReceipts.receiptNumber,
    type: payments.type,
    amount: payments.amount,
    method: payments.method,
    paymentDate: payments.paymentDate,
    transactionReference: payments.transactionReference,
    notes: payments.notes,
    parentPaymentId: payments.parentPaymentId,
    createdAt: payments.createdAt,
  }).from(payments)
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .leftJoin(paymentReceipts, eq(paymentReceipts.paymentId, payments.id))
    .orderBy(desc(payments.paymentDate), desc(payments.createdAt)).limit(300);
  return NextResponse.json({ payments: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to record payments" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  // --- Idempotency key: required for all payment submissions (header takes precedence over body) ---
  const headerKey = request.headers.get("idempotency-key");
  const rawKey = headerKey !== null ? headerKey : body.idempotencyKey;
  if (typeof rawKey !== "string") {
    return NextResponse.json({ error: "A valid UUID v4 Idempotency-Key is required" }, { status: 400 });
  }
  const trimmedKey = rawKey.trim();
  if (trimmedKey.length > 64 || !UUID_V4_RE.test(trimmedKey)) {
    return NextResponse.json({ error: "Idempotency-Key must be a valid UUID v4" }, { status: 400 });
  }
  const idempotencyKey = trimmedKey.toLowerCase();

  const invoiceId = typeof body.invoiceId === "string" ? body.invoiceId : "";
  if (!invoiceId) return NextResponse.json({ error: "Choose an invoice" }, { status: 400 });

  const type = body.type === "refund" ? "refund" : "payment";
  const method = typeof body.method === "string" && methods.includes(body.method as (typeof methods)[number])
    ? body.method as (typeof methods)[number]
    : "cash";
  const paymentDate = typeof body.paymentDate === "string" && body.paymentDate
    ? body.paymentDate
    : new Date().toISOString().slice(0, 10);
  if (Number.isNaN(new Date(`${paymentDate}T00:00:00.000Z`).getTime())) {
    return NextResponse.json({ error: "Enter a valid payment date" }, { status: 400 });
  }

  const transactionReference = typeof body.transactionReference === "string"
    ? body.transactionReference.trim().slice(0, 160) || null
    : null;
  const notes = typeof body.notes === "string" ? body.notes.trim() || null : null;

  // For refunds: parentPaymentId is required
  const parentPaymentId = typeof body.parentPaymentId === "string" ? body.parentPaymentId.trim() : null;
  if (type === "refund" && !parentPaymentId) {
    return NextResponse.json({ error: "parentPaymentId is required for refunds" }, { status: 400 });
  }

  // Parse and validate amount with BigInt
  let amountPaise: bigint;
  try {
    amountPaise = parsePaise(body.amount, "Payment amount", { minPaise: 1n });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Enter a valid payment amount" }, { status: 400 });
  }

  // Compute request fingerprint for exact-replay detection
  const requestFingerprint = computeFingerprint({
    invoiceId,
    type,
    amountPaise: amountPaise.toString(),
    method,
    paymentDate,
    parentPaymentId,
    transactionReference,
    notes,
  });

  try {
    const result = await db.transaction(async (tx) => {
      // Serialize concurrent requests carrying the same idempotencyKey before checking/inserting.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${idempotencyKey}, 0))`);

      // --- Idempotency check: look up existing payment with this key ---
      const [existingPayment] = await tx.select().from(payments)
        .where(eq(payments.idempotencyKey, idempotencyKey)).limit(1);

      if (existingPayment) {
        // Key already used — verify it's an exact replay
        if (existingPayment.requestFingerprint !== requestFingerprint) {
          return { conflict: true } as const;
        }
        // Exact replay: return original result
        const [existingReceipt] = await tx.select().from(paymentReceipts)
          .where(eq(paymentReceipts.paymentId, existingPayment.id)).limit(1);
        return {
          deduplicated: true,
          payment: existingPayment,
          receiptNumber: existingReceipt?.receiptNumber ?? null,
          publicToken: null, // cannot reconstruct original token from hash
          balanceAmount: null,
          invoiceNumber: null,
        } as const;
      }

      // --- Lock invoice row ---
      const [invoice] = await tx.select().from(invoices)
        .where(eq(invoices.id, invoiceId)).for("update").limit(1);
      if (!invoice || invoice.status === "void") throw new Error("Choose an active invoice");

      // --- For refunds: lock and validate parent payment ---
      let parentPayment: typeof payments.$inferSelect | undefined;
      if (type === "refund" && parentPaymentId) {
        const [pp] = await tx.select().from(payments)
          .where(eq(payments.id, parentPaymentId)).for("update").limit(1);
        if (!pp) throw new Error("The original payment was not found");
        if (pp.invoiceId !== invoice.id) throw new Error("The original payment does not belong to this invoice");
        if (pp.type !== "payment") throw new Error("Can only refund a payment, not another refund");
        parentPayment = pp;
      }

      // --- Compute net paid using BigInt ---
      const [totalsRow] = await tx.select({
        value: sql<string>`coalesce(sum(case when ${payments.type} = 'refund' then -${payments.amount} else ${payments.amount} end), 0)`,
      }).from(payments).where(eq(payments.invoiceId, invoice.id));
      const netPaidPaise = parsePaise(totalsRow?.value ?? "0", "Net paid");
      const totalPaise = parsePaise(invoice.totalAmount, "Invoice total");

      if (type === "payment") {
        const outstandingPaise = totalPaise - netPaidPaise;
        if (amountPaise > outstandingPaise) {
          throw new Error(`Payment of ${formatPaiseToDecimal(amountPaise)} exceeds the outstanding balance of ${formatPaiseToDecimal(outstandingPaise)}`);
        }
      }

      if (type === "refund" && parentPayment) {
        // Compute already-refunded amount for this parent payment
        const [refundedRow] = await tx.select({
          value: sql<string>`coalesce(sum(${payments.amount}), 0)`,
        }).from(payments).where(and(
          eq(payments.parentPaymentId, parentPayment.id),
          eq(payments.type, "refund"),
        ));
        const alreadyRefundedPaise = parsePaise(refundedRow?.value ?? "0", "Already refunded");
        const parentAmountPaise = parsePaise(parentPayment.amount, "Original payment amount");
        const refundablePaise = parentAmountPaise - alreadyRefundedPaise;

        if (amountPaise > refundablePaise) {
          throw new Error(`Refund of ${formatPaiseToDecimal(amountPaise)} exceeds the refundable balance of ${formatPaiseToDecimal(refundablePaise)} on this payment`);
        }
        if (amountPaise > netPaidPaise) {
          throw new Error(`Refund cannot exceed the net amount received (${formatPaiseToDecimal(netPaidPaise)})`);
        }
      }

      // --- Allocate receipt number ---
      await tx.insert(documentCounters).values({ key: "receipt", lastValue: 0 }).onConflictDoNothing();
      const [counter] = await tx.update(documentCounters)
        .set({ lastValue: sql`${documentCounters.lastValue} + 1`, updatedAt: new Date() })
        .where(eq(documentCounters.key, "receipt"))
        .returning({ value: documentCounters.lastValue });
      const receiptNumber = `RTR-${new Date().getFullYear()}-${String(counter.value).padStart(4, "0")}`;

      // --- Insert payment ---
      const [payment] = await tx.insert(payments).values({
        invoiceId: invoice.id,
        type,
        amount: formatPaiseToDecimal(amountPaise),
        method,
        paymentDate,
        transactionReference,
        notes,
        recordedById: user.id,
        idempotencyKey,
        requestFingerprint,
        parentPaymentId: type === "refund" ? parentPaymentId : null,
      }).returning();

      const publicToken = createPublicToken();
      await tx.insert(paymentReceipts).values({
        paymentId: payment.id,
        receiptNumber,
        publicTokenHash: hashToken(publicToken),
      });

      // --- Update invoice balance with BigInt ---
      const signedAmountPaise = type === "refund" ? -amountPaise : amountPaise;
      const nextPaidPaise = netPaidPaise + signedAmountPaise;
      const balancePaise = totalPaise - nextPaidPaise > 0n ? totalPaise - nextPaidPaise : 0n;
      // "paid" iff balance is exactly zero
      const nextStatus = balancePaise === 0n ? "paid" : "issued";

      await tx.update(invoices).set({
        amountPaid: formatPaiseToDecimal(nextPaidPaise > 0n ? nextPaidPaise : 0n),
        balanceAmount: formatPaiseToDecimal(balancePaise),
        status: nextStatus,
        updatedAt: new Date(),
      }).where(eq(invoices.id, invoice.id));

      await tx.insert(activityLogs).values({
        actorId: user.id,
        action: type === "refund" ? "payment.refunded" : "payment.recorded",
        entityType: "payment",
        entityId: payment.id,
        details: {
          invoiceNumber: invoice.invoiceNumber,
          amount: formatPaiseToDecimal(amountPaise),
          receiptNumber,
          idempotencyKey,
        },
      });

      return {
        deduplicated: false,
        conflict: false,
        payment,
        receiptNumber,
        publicToken,
        balanceAmount: formatPaiseToDecimal(balancePaise),
        invoiceNumber: invoice.invoiceNumber,
      } as const;
    });

    if ("conflict" in result && result.conflict) {
      return NextResponse.json({
        error: "This idempotency key has already been used for a different payment request. Use a new key for a new payment.",
      }, { status: 409 });
    }

    if (result.deduplicated) {
      return NextResponse.json({
        deduplicated: true,
        payment: result.payment,
        receiptNumber: result.receiptNumber,
      }, { status: 200 });
    }

    const receiptUrl = result.publicToken ? buildPublicDocumentUrl("receipt", result.publicToken, request) : null;
    return NextResponse.json({
      payment: result.payment,
      receiptNumber: result.receiptNumber,
      receiptUrl,
      balanceAmount: result.balanceAmount,
      invoiceNumber: result.invoiceNumber,
    }, { status: 201 });

  } catch (error) {
    const pgCode = typeof error === "object" && error !== null && "code" in error ? (error as { code?: unknown }).code : undefined;
    if (pgCode === "23505") {
      return NextResponse.json({ error: "A payment with this idempotency key is already recorded or conflicted." }, { status: 409 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to record payment" }, { status: 400 });
  }
}
