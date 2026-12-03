import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";
import { seedOfficialPriceList } from "@/lib/seed-price-list";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to sync price list" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;

  const summary = await seedOfficialPriceList();
  return NextResponse.json({ ok: true, ...summary });
}
