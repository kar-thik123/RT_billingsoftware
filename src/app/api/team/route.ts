import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { activityLogs, roles, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";
import { hashPassword } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view team members" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const team = await db.select({ id: users.id, name: users.name, email: users.email, role: roles.key, isActive: users.isActive, lastLoginAt: users.lastLoginAt, createdAt: users.createdAt })
    .from(users).innerJoin(roles, eq(users.roleId, roles.id)).orderBy(desc(users.createdAt));
  return NextResponse.json({ team });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to add team members" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const roleKey = body?.role === "administrator" ? "administrator" : "staff";
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a name and valid email address" }, { status: 400 });
  if (password.length < 12) return NextResponse.json({ error: "Use a password with at least 12 characters" }, { status: 400 });
  const [role] = await db.select().from(roles).where(eq(roles.key, roleKey)).limit(1);
  if (!role) return NextResponse.json({ error: "Workspace roles are not configured" }, { status: 500 });
  const [created] = await db.insert(users).values({ name, email, roleId: role.id, passwordHash: hashPassword(password) }).onConflictDoNothing().returning({ id: users.id, name: users.name, email: users.email });
  if (!created) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  await db.insert(activityLogs).values({ actorId: user.id, action: "team.member_created", entityType: "user", entityId: created.id, details: { role: roleKey } });
  return NextResponse.json({ user: { ...created, role: roleKey, isActive: true } }, { status: 201 });
}
