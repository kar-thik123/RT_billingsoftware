import { asc, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { quotationItems, quotationRevisions, quotations, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ token: string }> };

type SnapshotItem = {
  productId?: string | null;
  productName?: string;
  pricingMode?: string | null;
  quantity?: string;
  unitPrice?: string;
  lineTotal?: string;
  isComplimentary?: boolean;
};

function computeRevisionDiff(prevSnapshot: Record<string, unknown> | null, currSnapshot: Record<string, unknown>) {
  if (!prevSnapshot) {
    const currItems = Array.isArray(currSnapshot.items) ? (currSnapshot.items as SnapshotItem[]) : [];
    return {
      totalBefore: null,
      totalAfter: String(currSnapshot.totalAmount ?? "0.00"),
      added: currItems.map((i) => ({ productName: i.productName ?? "Item", lineTotal: String(i.lineTotal ?? "0.00"), isComplimentary: Boolean(i.isComplimentary) })),
      removed: [] as Array<{ productName: string; lineTotal: string }>,
      changed: [] as Array<{ productName: string; before: string; after: string; detail: string }>,
    };
  }

  const prevItems = Array.isArray(prevSnapshot.items) ? (prevSnapshot.items as SnapshotItem[]) : [];
  const currItems = Array.isArray(currSnapshot.items) ? (currSnapshot.items as SnapshotItem[]) : [];

  const prevByKey = new Map<string, SnapshotItem>();
  prevItems.forEach((item, idx) => prevByKey.set(`${item.productId ?? item.productName ?? idx}:${idx}`, item));

  const currByKey = new Map<string, SnapshotItem>();
  currItems.forEach((item, idx) => currByKey.set(`${item.productId ?? item.productName ?? idx}:${idx}`, item));

  const added: Array<{ productName: string; lineTotal: string; isComplimentary: boolean }> = [];
  const removed: Array<{ productName: string; lineTotal: string }> = [];
  const changed: Array<{ productName: string; before: string; after: string; detail: string }> = [];

  for (const [k, item] of currByKey.entries()) {
    const prev = prevByKey.get(k);
    if (!prev) {
      added.push({
        productName: item.productName ?? "Item",
        lineTotal: String(item.lineTotal ?? "0.00"),
        isComplimentary: Boolean(item.isComplimentary),
      });
    } else if (
      String(prev.quantity ?? "") !== String(item.quantity ?? "") ||
      String(prev.lineTotal ?? "") !== String(item.lineTotal ?? "") ||
      Boolean(prev.isComplimentary) !== Boolean(item.isComplimentary)
    ) {
      changed.push({
        productName: item.productName ?? "Item",
        before: prev.isComplimentary ? "Complimentary (₹0)" : `Qty ${prev.quantity} · ₹${prev.lineTotal}`,
        after: item.isComplimentary ? "Complimentary (₹0)" : `Qty ${item.quantity} · ₹${item.lineTotal}`,
        detail: `${prev.pricingMode ?? ""} → ${item.pricingMode ?? ""}`.trim(),
      });
    }
  }

  for (const [k, prev] of prevByKey.entries()) {
    if (!currByKey.has(k)) {
      removed.push({ productName: prev.productName ?? "Item", lineTotal: String(prev.lineTotal ?? "0.00") });
    }
  }

  return {
    totalBefore: String(prevSnapshot.totalAmount ?? "0.00"),
    totalAfter: String(currSnapshot.totalAmount ?? "0.00"),
    added,
    removed,
    changed,
  };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view quotation revisions" }, { status: 401 });
  const { token: quotationId } = await params;

  const [quotation] = await db.select().from(quotations).where(eq(quotations.id, quotationId)).limit(1);
  if (!quotation) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });

  const [items, rawRevisions] = await Promise.all([
    db.select().from(quotationItems).where(eq(quotationItems.quotationId, quotation.id)).orderBy(asc(quotationItems.displayOrder)),
    db.select({
      id: quotationRevisions.id,
      revisionNumber: quotationRevisions.revisionNumber,
      changeSummary: quotationRevisions.changeSummary,
      revisionReason: quotationRevisions.revisionReason,
      snapshot: quotationRevisions.snapshot,
      createdAt: quotationRevisions.createdAt,
      changedByName: users.name,
    }).from(quotationRevisions)
      .leftJoin(users, eq(quotationRevisions.changedById, users.id))
      .where(eq(quotationRevisions.quotationId, quotation.id))
      .orderBy(asc(quotationRevisions.revisionNumber)),
  ]);

  const revisionsWithDiff = rawRevisions.map((rev, idx) => ({
    ...rev,
    diff: computeRevisionDiff(idx > 0 ? rawRevisions[idx - 1].snapshot : null, rev.snapshot),
  })).reverse();

  return NextResponse.json({ quotation, items, revisions: revisionsWithDiff });
}
