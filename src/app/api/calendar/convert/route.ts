import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { resolveDualCalendarInput } from "@/lib/tamil-calendar/parser";

export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  gregorianInput: z.string().max(120).optional().nullable(),
  tamilInput: z.string().max(120).optional().nullable(),
  rawInput: z.string().max(240).optional().nullable(),
  referenceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to convert dates" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid date conversion payload" }, { status: 400 });
  }

  try {
    const resolution = resolveDualCalendarInput({
      gregorianInput: parsed.data.gregorianInput,
      tamilInput: parsed.data.tamilInput,
      rawInput: parsed.data.rawInput,
      referenceDate: parsed.data.referenceDate,
    });
    return NextResponse.json({ resolution });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to convert date" },
      { status: 400 },
    );
  }
}
