import { PublicDocument } from "@/components/public-document";

type PageProps = { params: Promise<{ token: string }> };

export default async function PublicInvoicePage({ params }: PageProps) {
  const { token } = await params;
  return <PublicDocument kind="invoice" token={token} />;
}
