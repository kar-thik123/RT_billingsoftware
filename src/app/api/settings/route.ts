import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, businessSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_BUSINESS_SETTINGS } from "@/lib/constants";
import { parseDecimal, requireAdministrator } from "@/lib/http";

export const dynamic = "force-dynamic";
const allowedKeys = [
  "name",
  "slogan",
  "proprietorName",
  "currency",
  "phone",
  "whatsapp",
  "email",
  "website",
  "address",
  "operatingCity",
  "operatingState",
  "operatingCountry",
  "gstRegistered",
  "gstin",
  "upiId",
  "bankDetails",
  "taxRate",
  "quotationValidityDays",
  "defaultTerms",
] as const;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view settings" }, { status: 401 });
  const [profileRow] = await db.select().from(businessSettings).where(eq(businessSettings.key, "business.profile")).limit(1);
  const stored = profileRow?.value && typeof profileRow.value === "object" ? (profileRow.value as Record<string, unknown>) : {};
  return NextResponse.json({ profile: { ...DEFAULT_BUSINESS_SETTINGS, ...stored }, role: user.role });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update settings" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const input = body?.profile;
  if (!input || typeof input !== "object" || Array.isArray(input)) return NextResponse.json({ error: "Provide business profile settings" }, { status: 400 });
  const profile = { ...DEFAULT_BUSINESS_SETTINGS } as Record<string, string | number | boolean>;
  for (const key of allowedKeys) {
    const value = (input as Record<string, unknown>)[key];
    if (value === undefined) continue;
    if (key === "gstRegistered") {
      profile[key] = Boolean(value);
    } else if (key === "taxRate") {
      try { profile[key] = parseDecimal(value, "Tax rate", { min: 0, max: 100 }); }
      catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid tax rate" }, { status: 400 }); }
    } else if (key === "quotationValidityDays") {
      try { profile[key] = Math.round(parseDecimal(value, "Quotation validity", { min: 1, max: 90 })); }
      catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid quotation validity" }, { status: 400 }); }
    } else if (typeof value === "string") {
      profile[key] = value.trim().slice(0, key === "address" || key === "defaultTerms" || key === "bankDetails" ? 2000 : 200);
    }
  }
  if (typeof profile.email === "string" && profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) return NextResponse.json({ error: "Enter a valid business email address" }, { status: 400 });
  const [saved] = await db.insert(businessSettings).values({ key: "business.profile", value: profile }).onConflictDoUpdate({ target: businessSettings.key, set: { value: profile, updatedAt: new Date() } }).returning();
  await db.insert(activityLogs).values({ actorId: user.id, action: "settings.updated", entityType: "business_settings", details: { fields: Object.keys(input) } });
  return NextResponse.json({ profile: saved.value });
}
