import { notFound, redirect } from "next/navigation";
import { AdminSection } from "@/components/admin-section";
import { getCurrentUser } from "@/lib/auth";

const sections = ["dashboard", "quotations", "customers", "events", "catalog", "price-list", "invoices", "payments", "reports", "team", "settings"] as const;
type Section = (typeof sections)[number];
type PageProps = { params: Promise<{ section: string }> };

export default async function WorkspaceSectionPage({ params }: PageProps) {
  const { section } = await params;
  if (!sections.includes(section as Section)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <AdminSection section={section as Section} role={user.role} />;
}
