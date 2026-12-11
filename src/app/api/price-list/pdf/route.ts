import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildPdfResponse, getBusinessProfileForDocument } from "@/lib/document-data";
import { renderPriceListPdf, type PriceListPdfCategory } from "@/lib/price-list-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to generate price list PDF" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const title = typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 140) : "Royal Treats — Event Price List";
  const rateType = body.rateType === "caterer" ? "caterer" : "client";
  const download = new URL(request.url).searchParams.get("download") === "1";

  const categories = Array.isArray(body.categories) ? (body.categories as PriceListPdfCategory[]) : [];
  const terms = Array.isArray(body.terms) ? body.terms.filter((t): t is string => typeof t === "string") : [];

  try {
    const business = await getBusinessProfileForDocument();
    const buffer = await renderPriceListPdf({
      title,
      subtitle: typeof body.subtitle === "string" ? body.subtitle : null,
      rateType,
      clientName: typeof body.clientName === "string" ? body.clientName : null,
      eventName: typeof body.eventName === "string" ? body.eventName : null,
      documentDate: typeof body.documentDate === "string" ? body.documentDate : null,
      introMessage: typeof body.introMessage === "string" ? body.introMessage : null,
      closingMessage: typeof body.closingMessage === "string" ? body.closingMessage : null,
      terms,
      categories,
      business,
    });
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "price-list";
    return buildPdfResponse(buffer, `Royal-Treats-${slug}.pdf`, download);
  } catch {
    return NextResponse.json({ error: "Unable to render price list PDF" }, { status: 500 });
  }
}
