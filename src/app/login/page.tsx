import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  return <LoginForm setup={Number(userCount) === 0} requiresSetupCode={Boolean(process.env.ADMIN_SETUP_SECRET)} />;
}
