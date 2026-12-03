import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { roles, userSessions, users } from "@/db/schema";
import { hashToken } from "@/lib/security";

const SESSION_COOKIE = "royal_treats_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "administrator" | "staff";
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const [session] = await db
    .select({ id: users.id, name: users.name, email: users.email, roleKey: roles.key })
    .from(userSessions)
    .innerJoin(users, eq(userSessions.userId, users.id))
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(
      and(
        eq(userSessions.tokenHash, hashToken(rawToken)),
        gt(userSessions.expiresAt, new Date()),
        eq(users.isActive, true),
      ),
    )
    .limit(1);

  if (!session || (session.roleKey !== "administrator" && session.roleKey !== "staff")) return null;
  return { id: session.id, name: session.name, email: session.email, role: session.roleKey };
}

export async function createSession(userId: string): Promise<void> {
  const rawToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await db.insert(userSessions).values({ userId, tokenHash: hashToken(rawToken), expiresAt });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (rawToken) await db.delete(userSessions).where(eq(userSessions.tokenHash, hashToken(rawToken)));
  cookieStore.delete(SESSION_COOKIE);
}
