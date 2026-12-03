import { count, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  activityLogs,
  businessSettings,
  counterCategories,
  documentCounters,
  permissions,
  rolePermissions,
  roles,
  users,
} from "@/db/schema";
import { createSession } from "@/lib/auth";
import { DEFAULT_BUSINESS_SETTINGS, DEFAULT_COUNTER_CATEGORIES } from "@/lib/constants";
import { hashPassword } from "@/lib/security";

export const runtime = "nodejs";

const permissionDefinitions = [
  ["dashboard.view", "View dashboard"],
  ["customers.manage", "Manage customers"],
  ["catalog.manage", "Manage catalog and pricing"],
  ["quotations.manage", "Manage quotations"],
  ["invoices.manage", "Manage invoices"],
  ["payments.manage", "Manage payments"],
  ["reports.view", "View reports"],
  ["team.manage", "Manage users and roles"],
  ["settings.manage", "Manage business settings"],
] as const;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });

  const setupSecret = process.env.ADMIN_SETUP_SECRET;
  if (setupSecret && body.setupSecret !== setupSecret) {
    return NextResponse.json({ error: "The setup code is not valid" }, { status: 403 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (name.length < 2 || name.length > 160) return NextResponse.json({ error: "Enter your full name" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (password.length < 12) return NextResponse.json({ error: "Use a password with at least 12 characters" }, { status: 400 });

  try {
    const adminId = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(7811199)`);
      const [{ value: userCount }] = await tx.select({ value: count() }).from(users);
      if (Number(userCount) > 0) throw new Error("Workspace setup has already been completed");

      await tx
        .insert(roles)
        .values([
          { key: "administrator", name: "Administrator", description: "Full workspace access" },
          { key: "staff", name: "Staff", description: "Day-to-day customer and document access" },
        ])
        .onConflictDoNothing();
      await tx.insert(permissions).values(permissionDefinitions.map(([key, permissionName]) => ({ key, name: permissionName }))).onConflictDoNothing();

      const [adminRole] = await tx.select().from(roles).where(eq(roles.key, "administrator")).limit(1);
      const [staffRole] = await tx.select().from(roles).where(eq(roles.key, "staff")).limit(1);
      const allPermissions = await tx.select().from(permissions);
      await tx
        .insert(rolePermissions)
        .values(allPermissions.flatMap((permission) => [
          { roleId: adminRole.id, permissionId: permission.id },
          ...(permission.key === "catalog.manage" || permission.key === "team.manage" || permission.key === "settings.manage"
            ? []
            : [{ roleId: staffRole.id, permissionId: permission.id }]),
        ]))
        .onConflictDoNothing();

      const [admin] = await tx
        .insert(users)
        .values({ roleId: adminRole.id, name, email, passwordHash: hashPassword(password) })
        .returning({ id: users.id });

      await tx
        .insert(counterCategories)
        .values(DEFAULT_COUNTER_CATEGORIES.map((category, displayOrder) => ({ name: category, displayOrder })))
        .onConflictDoNothing();
      await tx
        .insert(documentCounters)
        .values([
          { key: "quotation", lastValue: 0 },
          { key: "invoice", lastValue: 0 },
          { key: "receipt", lastValue: 0 },
        ])
        .onConflictDoNothing();
      await tx
        .insert(businessSettings)
        .values({ key: "business.profile", value: DEFAULT_BUSINESS_SETTINGS })
        .onConflictDoNothing();
      await tx.insert(activityLogs).values({
        actorId: admin.id,
        action: "workspace.created",
        entityType: "user",
        entityId: admin.id,
        details: { email },
      });
      return admin.id;
    });

    await createSession(adminId);
    return NextResponse.json({ ok: true, redirectTo: "/dashboard" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to set up workspace";
    const status = message.includes("already been completed") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
