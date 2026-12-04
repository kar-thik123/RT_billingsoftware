import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, paymentReceipts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to share payment receipts" }, { status: 401 });
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "Payment receipt not found" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const rotate = body.rotate === true;

  const [existing] = await db
    .select({
      id: paymentReceipts.id,
      receiptNumber: paymentReceipts.receiptNumber,
      publicTokenHash: paymentReceipts.publicTokenHash,
    })
    .from(paymentReceipts)
    .where(eq(paymentReceipts.paymentId, id))
    .limit(1);

  if (!existing) return NextResponse.json({ error: "Payment receipt not found" }, { status: 404 });

  if (existing.publicTokenHash && !rotate) {
    return NextResponse.json({
      linkActive: true,
      requiresRotate: true,
    });
  }

  const token = createPublicToken();
  await db
    .update(paymentReceipts)
    .set({ publicTokenHash: hashToken(token) })
    .where(eq(paymentReceipts.id, existing.id));

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: existing.publicTokenHash ? "receipt.link_rotated" : "receipt.link_generated",
    entityType: "payment_receipt",
    entityId: existing.id,
    details: { receiptNumber: existing.receiptNumber },
  });

  const publicUrl = buildPublicDocumentUrl("receipt", token, request);
  return NextResponse.json({ publicUrl, linkActive: true });
}
