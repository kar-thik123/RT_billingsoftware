import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, quotations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPublicToken, hashToken } from "@/lib/security";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to share quotations" }, { status: 401 });
  const { token: id } = await params;
  const token = createPublicToken();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const expiryDays = Math.min(90, Math.max(1, Number(body.expiryDays ?? 14)));
  const tokenExpiresAt = new Date(Date.now() + expiryDays * 86_400_000);
  const [quotation] = await db.update(quotations).set({ publicTokenHash: hashToken(token), tokenExpiresAt, revokedAt: null, updatedAt: new Date() })
    .where(and(eq(quotations.id, id), inArray(quotations.status, ["sent", "approved", "rejected", "converted"])))
    .returning({ id: quotations.id, quotationNumber: quotations.quotationNumber });
  if (!quotation) return NextResponse.json({ error: "This quotation cannot be shared" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "quotation.link_regenerated", entityType: "quotation", entityId: quotation.id, details: { quotationNumber: quotation.quotationNumber, expiryDays } });
  const origin = process.env.APP_URL || new URL(request.url).origin;
  return NextResponse.json({ publicUrl: `${origin}/quotation/${token}`, expiresAt: tokenExpiresAt });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to revoke quotation links" }, { status: 401 });
  const { token: id } = await params;
  const [quotation] = await db.update(quotations).set({ revokedAt: new Date(), updatedAt: new Date() }).where(eq(quotations.id, id))
    .returning({ id: quotations.id, quotationNumber: quotations.quotationNumber });
  if (!quotation) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "quotation.link_revoked", entityType: "quotation", entityId: quotation.id, details: { quotationNumber: quotation.quotationNumber } });
  return NextResponse.json({ ok: true });
}
