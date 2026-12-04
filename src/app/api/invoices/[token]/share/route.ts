import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, invoices } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";
import { buildPublicDocumentUrl } from "@/lib/url";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to share invoices" }, { status: 401 });
  const { token: id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "This invoice cannot be shared" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const rotate = body.rotate === true;
  const expiryDays = Math.min(365, Math.max(1, Number(body.expiryDays ?? 90)));

  const [existing] = await db
    .select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      publicTokenHash: invoices.publicTokenHash,
      tokenExpiresAt: invoices.tokenExpiresAt,
      revokedAt: invoices.revokedAt,
    })
    .from(invoices)
    .where(and(eq(invoices.id, id), inArray(invoices.status, ["issued", "paid"])))
    .limit(1);

  if (!existing) return NextResponse.json({ error: "This invoice cannot be shared" }, { status: 404 });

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
  const [invoice] = await db
    .update(invoices)
    .set({ publicTokenHash: hashToken(token), tokenExpiresAt, revokedAt: null, updatedAt: new Date() })
    .where(and(eq(invoices.id, id), inArray(invoices.status, ["issued", "paid"])))
    .returning({ id: invoices.id, invoiceNumber: invoices.invoiceNumber });

  if (!invoice) return NextResponse.json({ error: "This invoice cannot be shared" }, { status: 404 });

  await db.insert(activityLogs).values({
    actorId: user.id,
    action: hasActiveLink ? "invoice.link_rotated" : "invoice.link_generated",
    entityType: "invoice",
    entityId: invoice.id,
    details: { invoiceNumber: invoice.invoiceNumber, expiryDays },
  });

  const publicUrl = buildPublicDocumentUrl("invoice", token, request);
  return NextResponse.json({ publicUrl, expiresAt: tokenExpiresAt, linkActive: true });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to revoke invoice links" }, { status: 401 });
  const { token: id } = await params;
  const [invoice] = await db
    .update(invoices)
    .set({ revokedAt: new Date(), updatedAt: new Date() })
    .where(eq(invoices.id, id))
    .returning({ id: invoices.id, invoiceNumber: invoices.invoiceNumber });
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  await db.insert(activityLogs).values({
    actorId: user.id,
    action: "invoice.link_revoked",
    entityType: "invoice",
    entityId: invoice.id,
    details: { invoiceNumber: invoice.invoiceNumber },
  });
  return NextResponse.json({ ok: true });
}
