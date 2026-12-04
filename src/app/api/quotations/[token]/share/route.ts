import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to share quotations" }, { status: 401 });
  const { token: id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "This quotation cannot be shared" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const rotate = body.rotate === true;
  const expiryDays = Math.min(90, Math.max(1, Number(body.expiryDays ?? 14)));

  const [existing] = await db
    .select({
      id: quotations.id,
      quotationNumber: quotations.quotationNumber,
      status: quotations.status,
      publicTokenHash: quotations.publicTokenHash,
      tokenExpiresAt: quotations.tokenExpiresAt,
      revokedAt: quotations.revokedAt,
    })
    .from(quotations)
    .where(and(eq(quotations.id, id), inArray(quotations.status, ["sent", "approved", "rejected", "converted"])))
    .limit(1);

  if (!existing) return NextResponse.json({ error: "This quotation cannot be shared" }, { status: 404 });

  const hasActiveLink =
    Boolean(existing.publicTokenHash) &&
    !existing.revokedAt &&
    (!existing.tokenExpiresAt || existing.tokenExpiresAt > new Date());

  // Never silently overwrite an active public link unless explicit rotation is requested.
  if (hasActiveLink && !rotate) {
    return NextResponse.json({
      linkActive: true,
      requiresRotate: true,
      expiresAt: existing.tokenExpiresAt,
    });
  }

  const token = createPublicToken();
  const tokenExpiresAt = new Date(Date.now() + expiryDays * 86_400_000);
  const [quotation] = await db
    .update(quotations)
    .set({ publicTokenHash: hashToken(token), tokenExpiresAt, revokedAt: null, updatedAt: new Date() })
    .where(and(eq(quotations.id, id), inArray(quotations.status, ["sent", "approved", "rejected", "converted"])))
    .returning({ id: quotations.id, quotationNumber: quotations.quotationNumber });

  if (!quotation) return NextResponse.json({ error: "This quotation cannot be shared" }, { status: 404 });

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: hasActiveLink ? "quotation.link_rotated" : "quotation.link_generated",
    entityType: "quotation",
    entityId: quotation.id,
    details: { quotationNumber: quotation.quotationNumber, expiryDays },
  });

  const publicUrl = buildPublicDocumentUrl("quotation", token, request);
  return NextResponse.json({ publicUrl, expiresAt: tokenExpiresAt, linkActive: true });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to revoke quotation links" }, { status: 401 });
  const { token: id } = await params;
  const [quotation] = await db
    .update(quotations)
    .set({ revokedAt: new Date(), updatedAt: new Date() })
    .where(eq(quotations.id, id))
    .returning({ id: quotations.id, quotationNumber: quotations.quotationNumber });
  if (!quotation) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  await db.insert(activityLogs).values({
    actorId: user.id,
    action: "quotation.link_revoked",
    entityType: "quotation",
    entityId: quotation.id,
    details: { quotationNumber: quotation.quotationNumber },
  });
  return NextResponse.json({ ok: true });
}
