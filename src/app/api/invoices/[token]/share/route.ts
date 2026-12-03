import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, invoices } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to share invoices" }, { status: 401 });
  const { token: id } = await params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const expiryDays = Math.min(365, Math.max(1, Number(body.expiryDays ?? 90)));
  const token = createPublicToken();
  const tokenExpiresAt = new Date(Date.now() + expiryDays * 86_400_000);
  const [invoice] = await db.update(invoices).set({ publicTokenHash: hashToken(token), tokenExpiresAt, revokedAt: null, updatedAt: new Date() })
    .where(and(eq(invoices.id, id), inArray(invoices.status, ["issued", "paid"])))
    .returning({ id: invoices.id, invoiceNumber: invoices.invoiceNumber });
  if (!invoice) return NextResponse.json({ error: "This invoice cannot be shared" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "invoice.link_regenerated", entityType: "invoice", entityId: invoice.id, details: { invoiceNumber: invoice.invoiceNumber, expiryDays } });
  const origin = process.env.APP_URL || new URL(request.url).origin;
  return NextResponse.json({ publicUrl: `${origin}/invoice/${token}`, expiresAt: tokenExpiresAt });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to revoke invoice links" }, { status: 401 });
  const { token: id } = await params;
  const [invoice] = await db.update(invoices).set({ revokedAt: new Date(), updatedAt: new Date() }).where(eq(invoices.id, id))
    .returning({ id: invoices.id, invoiceNumber: invoices.invoiceNumber });
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "invoice.link_revoked", entityType: "invoice", entityId: invoice.id, details: { invoiceNumber: invoice.invoiceNumber } });
  return NextResponse.json({ ok: true });
}
