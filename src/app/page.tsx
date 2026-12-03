import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  redirect(Number(userCount) === 0 ? "/login?setup=1" : "/login");
}
