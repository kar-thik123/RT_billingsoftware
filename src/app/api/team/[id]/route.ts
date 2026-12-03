import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update team members" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const { id } = await params;
  if (id === user.id) return NextResponse.json({ error: "You cannot deactivate your own account" }, { status: 400 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body?.isActive !== "boolean") return NextResponse.json({ error: "Provide an active status" }, { status: 400 });
  const [updated] = await db.update(users).set({ isActive: body.isActive, updatedAt: new Date() }).where(and(eq(users.id, id), ne(users.id, user.id))).returning({ id: users.id, name: users.name, email: users.email, isActive: users.isActive });
  if (!updated) return NextResponse.json({ error: "Team member not found" }, { status: 404 });
  await db.insert(activityLogs).values({ actorId: user.id, action: body.isActive ? "team.member_activated" : "team.member_deactivated", entityType: "user", entityId: updated.id, details: {} });
  return NextResponse.json({ user: updated });
}
