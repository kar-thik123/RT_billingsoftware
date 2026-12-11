"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DocumentPreviewModal, type PreviewTarget } from "@/components/document-preview-modal";
import { Icon, type IconName } from "@/components/icons";
import { PriceListEditor } from "@/components/price-list-editor";
import { QuoteBuilder, type QuoteCustomer, type QuoteEvent, type QuoteInitialDraft, type QuoteProduct } from "@/components/quote-builder";
import { formatCurrency, formatDate, initials } from "@/lib/format";
import { MAX_NUMERIC_12_2_PAISE, formatInrFromPaise, parsePaise } from "@/lib/money";
import { buildWhatsAppShareUrl, copyTextToClipboard, downloadPdfFromUrl, shareDocumentLink, sharePdfFile } from "@/lib/share";

export type AdminSectionKey = "dashboard" | "quotations" | "customers" | "events" | "catalog" | "price-list" | "invoices" | "payments" | "reports" | "team" | "settings";
type UserRole = "administrator" | "staff";
type ApiOption = { id: string; name: string; priceModifier?: string; price?: string; isAvailable?: boolean };
type CustomerRow = {
  id: string; name: string; mobile: string | null; alternateMobile?: string | null; whatsapp: string | null; email: string | null;
  billingAddress?: string | null; city?: string | null; gstin?: string | null;
  notes?: string | null; isArchived: boolean; createdAt: string; eventCount?: number; quotationCount: number; invoiceCount: number;
};
type EventRow = {
  id: string; customerId: string; customerName?: string; customerMobile?: string | null;
  title: string; eventType: string; eventDate: string | null; startTime: string | null; endTime: string | null;
  venueName: string | null; venueAddress: string | null; city: string | null;
  district?: string | null; state?: string | null; pinCode?: string | null;
  guestCount: number | null;
  contactName: string | null; contactPhone: string | null; requirements: string | null; notes: string | null;
  status: string; quotationCount?: number; invoiceCount?: number; createdAt: string;
};
type CategoryRow = { id: string; name: string; description: string | null; displayOrder: number; isActive: boolean; productCount?: number };
type ProductRow = QuoteProduct & { categoryId: string; description: string | null; maxQuantity: string | null; imageUrl: string | null; allowCustomerCustomize: boolean; createdAt: string; variants: ApiOption[]; brands: ApiOption[]; flavours: ApiOption[]; ingredients: ApiOption[]; pricingRules?: Array<{ ruleType: string; configuration: Record<string, unknown>; isActive: boolean }> };
type QuoteRow = {
  id: string; quotationNumber: string; customerId: string; eventId?: string | null; parentQuotationId?: string | null; revisionNumber?: number;
  customerName: string; customerEmail: string | null; customerWhatsapp: string | null;
  status: string; eventTitle?: string | null; eventType: string | null; eventDate: string | null; eventVenue: string | null; subtotal: string;
  additionalCharges: string; discount: string; taxAmount: string; totalAmount: string; allowCustomerEdits: boolean;
  customerRequirements?: string | null;
  createdAt: string; invoiceNumber: string | null; linkActive: boolean;
};
type RevisionRecord = {
  id: string;
  revisionNumber: number;
  changeSummary: string | null;
  revisionReason: string | null;
  changedByName: string | null;
  createdAt: string;
  snapshot: Record<string, unknown>;
  diff: {
    totalBefore: string | null;
    totalAfter: string;
    added: Array<{ productName: string; lineTotal: string; isComplimentary: boolean }>;
    removed: Array<{ productName: string; lineTotal: string }>;
    changed: Array<{ productName: string; before: string; after: string; detail: string }>;
  };
};
type InvoiceRow = {
  id: string; invoiceNumber: string; quotationId: string | null; quotationNumber: string | null; customerId: string;
  customerName: string; customerEmail: string | null; customerWhatsapp: string | null; status: string; eventType: string | null;
  eventDate: string | null; totalAmount: string; amountPaid: number | string; balanceAmount: string; createdAt: string; linkActive: boolean;
};
type PaymentRow = { id: string; invoiceId: string; invoiceNumber: string; customerName: string; receiptNumber?: string | null; type: string; amount: string; method: string; paymentDate: string; transactionReference: string | null; notes: string | null; parentPaymentId?: string | null; createdAt: string };
type TeamRow = { id: string; name: string; email: string; role: string; isActive: boolean; lastLoginAt: string | null; createdAt: string };
type ActivityRow = { id: string; action: string; entityType: string; details: Record<string, unknown>; actorName: string | null; createdAt: string };
type DashboardData = {
  summary: { quotations: number; pendingQuotations: number; approvedQuotations: number; bookings: number; invoices: number; outstanding: number; revenue: number; customers: number };
  recentQuotes: QuoteRow[]; upcoming: Array<{ id: string; quotationNumber: string; customerName: string; eventType: string | null; eventDate: string; eventVenue: string | null }>;
  activities: ActivityRow[]; monthlyRevenue?: Array<{ month: string; revenue: string }>;
};
type ReportData = {
  range: { from: string | null; to: string | null };
  summary: { quotations: number; approved: number; rejected: number; bookings: number; invoices: number; outstanding: number; revenue: number };
  productSales: Array<{ productName: string; quantity: string; revenue: string }>;
  counterSales: Array<{ categoryName: string; revenue: string }>;
  monthlyRevenue: Array<{ month: string; revenue: string }>;
  customerSales: Array<{ customerName: string; transactions: number; revenue: string }>;
};
type BusinessProfile = {
  name: string;
  slogan: string;
  proprietorName?: string;
  currency: string;
  phone: string;
  whatsapp: string;
  email: string;
  website?: string;
  address: string;
  operatingCity?: string;
  operatingState?: string;
  operatingCountry?: string;
  gstRegistered?: boolean;
  gstin?: string;
  upiId?: string;
  bankDetails?: string;
  taxRate: number;
  quotationValidityDays: number;
  defaultTerms: string;
};
type ViewData = {
  dashboard?: DashboardData; customers?: CustomerRow[]; events?: EventRow[]; categories?: CategoryRow[]; products?: ProductRow[];
  quotations?: QuoteRow[]; approvedQuotes?: QuoteRow[]; invoices?: InvoiceRow[]; payments?: PaymentRow[];
  reports?: ReportData; team?: TeamRow[]; profile?: BusinessProfile;
};
type ToastMessage = { message: string; error?: boolean };
type CustomerHistory = {
  customer: CustomerRow;
  eventHistory: EventRow[];
  quotationHistory: QuoteRow[];
  invoiceHistory: InvoiceRow[];
  paymentHistory: PaymentRow[];
};
type ModalKey = "customer" | "editCustomer" | "customerHistory" | "event" | "editEvent" | "category" | "editCategory" | "product" | "editProduct" | "quotation" | "reviseQuotation" | "quotationRevisions" | "payment" | "team" | null;

const sectionMeta: Record<AdminSectionKey, { eyebrow: string; title: string; subtitle: string; icon: IconName }> = {
  dashboard: { eyebrow: "YOUR CELEBRATION DESK", title: "An overview of the good things.", subtitle: "A clear view of the moments, bookings and payments you’re looking after.", icon: "sparkle" },
  quotations: { eyebrow: "PROPOSALS & BOOKINGS", title: "Quotations", subtitle: "Build thoughtful proposals and share them in a few clicks.", icon: "quote" },
  customers: { eyebrow: "PEOPLE & CELEBRATIONS", title: "Customers", subtitle: "Manage reusable customer contacts and view all their celebrations.", icon: "users" },
  events: { eyebrow: "CELEBRATIONS & VENUES", title: "Events", subtitle: "Track every birthday, wedding and corporate event independently.", icon: "calendar" },
  catalog: { eyebrow: "YOUR TREATS MENU", title: "Service catalog", subtitle: "Manage counters, products, options and the prices behind them.", icon: "box" },
  "price-list": { eyebrow: "CATALOGUE & BROCHURE STUDIO", title: "Price List Editor", subtitle: "Edit Client or Caterer rates, customize terms, and export branded PDFs.", icon: "receipt" },
  invoices: { eyebrow: "BILLING & DOCUMENTS", title: "Invoices", subtitle: "Turn approved quotations into clear, shareable bills.", icon: "receipt" },
  payments: { eyebrow: "PAYMENTS & RECEIPTS", title: "Payments", subtitle: "Record advances and keep every outstanding balance visible.", icon: "wallet" },
  reports: { eyebrow: "BUSINESS PERFORMANCE", title: "Reports", subtitle: "Explore sales and revenue from the records in your workspace.", icon: "chart" },
  team: { eyebrow: "PEOPLE & PERMISSIONS", title: "Team & access", subtitle: "Create workspace accounts and control who can sign in.", icon: "team" },
  settings: { eyebrow: "YOUR BUSINESS DETAILS", title: "Business settings", subtitle: "Keep your brand, quotation terms and tax defaults up to date.", icon: "settings" },
};

const todayString = () => new Date().toISOString().slice(0, 10);
function dateRangeFor(preset: string) {
  const end = new Date();
  const start = new Date(end);
  if (preset === "month") start.setDate(1);
  else if (preset === "30days") start.setDate(end.getDate() - 29);
  else if (preset === "90days") start.setDate(end.getDate() - 89);
  else if (preset === "year") start.setMonth(0, 1);
  else return { from: "", to: "" };
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}
async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || "Unable to load this information");
  return payload;
}
function getFormValues(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}
function parseOptionLines(value: FormDataEntryValue | undefined, kind: "price" | "priceModifier"): Array<Record<string, string>> {
  if (typeof value !== "string") return [];
  return value.split(/[\n,]+/).map((row) => row.trim()).filter(Boolean).map((row) => {
    const [name, rawPrice = "0"] = row.split("|").map((part) => part.trim());
    return { name, [kind]: rawPrice || "0" };
  });
}
function optionLines(options: ApiOption[], priceKey: "price" | "priceModifier"): string {
  return options.map((option) => `${option.name} | ${option[priceKey] ?? 0}`).join("\n");
}
function quantityTierLines(product: ProductRow): string {
  const rule = product.pricingRules?.find((entry) => entry.ruleType === "quantity");
  const tiers = rule?.configuration.tiers;
  if (!Array.isArray(tiers)) return "";
  return tiers.flatMap((tier) => tier && typeof tier === "object" ? [`${String((tier as Record<string, unknown>).minQuantity ?? "")} | ${String((tier as Record<string, unknown>).unitPrice ?? "")}`] : []).join("\n");
}
function parseOptionGroupsText(value: FormDataEntryValue | undefined) {
  if (typeof value !== "string" || !value.trim()) return [];
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    const [headerPart, optionsPart = ""] = line.split("::");
    const [rawName = "", rawType = "single", rawMin = "0", rawMax = ""] = headerPart.split("|").map((p) => p.trim());
    if (!rawName) return [];
    const options = optionsPart.split(",").map((entry) => entry.trim()).filter(Boolean).map((entry) => {
      const [optName = "", optPrice = "0"] = entry.split("|").map((p) => p.trim());
      return { name: optName, priceDelta: optPrice || "0" };
    }).filter((o) => o.name);
    return [{
      name: rawName,
      selectionType: rawType === "multi" ? "multi" : "single",
      minSelections: Number(rawMin) || 0,
      maxSelections: rawMax ? Number(rawMax) : null,
      isRequired: (Number(rawMin) || 0) > 0,
      options,
    }];
  });
}
function optionGroupsToText(groups?: QuoteProduct["optionGroups"]): string {
  if (!groups?.length) return "";
  return groups.map((g) => {
    const header = `${g.name} | ${g.selectionType} | ${g.minSelections} | ${g.maxSelections ?? ""}`;
    const opts = g.options.map((o) => `${o.name} | ${o.priceDelta}`).join(", ");
    return `${header} :: ${opts}`;
  }).join("\n");
}
function parseTierLines(value: FormDataEntryValue | undefined): Array<{ minQuantity: number; unitPrice: number }> {
  if (typeof value !== "string") return [];
  return value.split(/[\n,]+/).map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    const [minimum, rate] = line.split("|").map((part) => Number(part.trim()));
    return Number.isFinite(minimum) && minimum > 0 && Number.isFinite(rate) && rate >= 0 ? [{ minQuantity: minimum, unitPrice: rate }] : [];
  });
}
function readableAction(action: string) {
  return action.replaceAll(".", " ").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function StatusPill({ status }: { status: string }) {
  const label = status.replaceAll("_", " ").replaceAll("-", " ");
  return <span className={`status-pill status-${status.replaceAll("_", "-").replaceAll(" ", "-")}`}>{label}</span>;
}
function Heading({ eyebrow, title, subtitle, actions }: { eyebrow: string; title: string; subtitle: string; actions?: ReactNode }) {
  return <div className="page-heading-row"><div><p className="eyebrow">{eyebrow}</p><h1 className="page-title">{title}</h1><p className="page-subtitle">{subtitle}</p></div>{actions ? <div className="page-actions">{actions}</div> : null}</div>;
}
function Modal({ title, subtitle, wide, onClose, children }: { title: string; subtitle?: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`modal-panel${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}><header className="modal-header"><div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div><button className="modal-close" type="button" aria-label="Close" onClick={onClose}><Icon name="close" size={15} /></button></header>{children}</section></div>;
}
function EmptyState({ title, copy, icon = "empty", action }: { title: string; copy: string; icon?: IconName; action?: ReactNode }) {
  return <div className="empty-state"><div><div className="empty-state-icon"><Icon name={icon} size={18} /></div><h3>{title}</h3><p>{copy}</p>{action}</div></div>;
}
function SearchBox({ value, onChange, placeholder = "Search by name, reference or event" }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="search-field"><Icon name="search" size={14} /><input className="field" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>;
}
function Metric({ label, value, caption, icon, tone }: { label: string; value: string; caption: string; icon: IconName; tone?: string }) {
  return <article className="metric-card"><div className="metric-heading"><span>{label}</span><span className={`metric-icon ${tone ?? ""}`}><Icon name={icon} size={15} /></span></div><div className="metric-value">{value}</div><div className="metric-caption">{caption}</div></article>;
}

export function AdminSection({ section, role }: { section: AdminSectionKey; role: UserRole }) {
  const router = useRouter();
  const [data, setData] = useState<ViewData>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<ModalKey>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventRow | null>(null);
  const [quotePresetCustomerId, setQuotePresetCustomerId] = useState("");
  const [quotePresetEventId, setQuotePresetEventId] = useState("");
  const [quoteInitialDraft, setQuoteInitialDraft] = useState<QuoteInitialDraft | null>(null);
  const [revisionHistory, setRevisionHistory] = useState<{ quotation: QuoteRow; revisions: RevisionRecord[] } | null>(null);
  const [eventStatusFilter, setEventStatusFilter] = useState("all");
  const [customerHistory, setCustomerHistory] = useState<CustomerHistory | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductRow | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [query, setQuery] = useState("");
  const [rangePreset, setRangePreset] = useState("month");
  const [quoteFilter, setQuoteFilter] = useState("all");
  const [prevSection, setPrevSection] = useState(section);
  if (prevSection !== section) {
    setPrevSection(section);
    setQuery("");
    setQuoteFilter("all");
  }
  const [reportFrom, setReportFrom] = useState(() => dateRangeFor("month").from);
  const [reportTo, setReportTo] = useState(todayString());
  const [loadError, setLoadError] = useState("");
  const [paymentIdempotencyKey, setPaymentIdempotencyKey] = useState("");
  const [paymentInvoiceId, setPaymentInvoiceId] = useState("");
  const [paymentType, setPaymentType] = useState<"payment" | "refund">("payment");
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [rotatePrompt, setRotatePrompt] = useState<{
    kind: "quotation" | "invoice" | "receipt";
    id: string;
    number: string;
    channel: "copy" | "share" | "whatsapp" | "email";
    subject: string;
    customerEmail?: string | null;
    customerWhatsapp?: string | null;
  } | null>(null);
  const [shareUrlCache, setShareUrlCache] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.sessionStorage.getItem("rt_share_urls_v1");
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const isAdmin = role === "administrator";

  function cacheShareUrl(key: string, url: string) {
    setShareUrlCache((prev) => {
      const next = { ...prev, [key]: url };
      try {
        window.sessionStorage.setItem("rt_share_urls_v1", JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }

  function openPaymentModal() {
    setPaymentIdempotencyKey(typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    setPaymentInvoiceId("");
    setPaymentType("payment");
    setModal("payment");
  }

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      let next: ViewData = {};
      if (section === "dashboard") {
        const dates = dateRangeFor(rangePreset);
        const params = new URLSearchParams();
        if (dates.from) params.set("from", dates.from);
        if (dates.to) params.set("to", dates.to);
        next.dashboard = await getJson<DashboardData>(`/api/dashboard${params.size ? `?${params}` : ""}`);
      } else if (section === "customers") {
        next.customers = (await getJson<{ customers: CustomerRow[] }>("/api/customers")).customers;
      } else if (section === "events") {
        const [ev, customers, catalog, settings] = await Promise.all([
          getJson<{ events: EventRow[] }>("/api/events"),
          getJson<{ customers: CustomerRow[] }>("/api/customers"),
          getJson<{ products: ProductRow[] }>("/api/catalog/products"),
          getJson<{ profile: BusinessProfile }>("/api/settings"),
        ]);
        next.events = ev.events;
        next.customers = customers.customers;
        next.products = catalog.products;
        next.profile = settings.profile;
      } else if (section === "catalog") {
        const catalog = await getJson<{ categories: CategoryRow[]; products: ProductRow[] }>("/api/catalog/products");
        next.categories = catalog.categories;
        next.products = catalog.products;
      } else if (section === "quotations") {
        const [quotes, customers, ev, catalog, settings] = await Promise.all([
          getJson<{ quotations: QuoteRow[] }>("/api/quotations"),
          getJson<{ customers: CustomerRow[] }>("/api/customers"),
          getJson<{ events: EventRow[] }>("/api/events"),
          getJson<{ products: ProductRow[] }>("/api/catalog/products"),
          getJson<{ profile: BusinessProfile }>("/api/settings"),
        ]);
        next.quotations = quotes.quotations;
        next.customers = customers.customers;
        next.events = ev.events;
        next.products = catalog.products;
        next.profile = settings.profile;
      } else if (section === "invoices") {
        const [invoices, quotes] = await Promise.all([
          getJson<{ invoices: InvoiceRow[] }>("/api/invoices"),
          getJson<{ quotations: QuoteRow[] }>("/api/quotations?status=approved"),
        ]);
        next.invoices = invoices.invoices;
        next.approvedQuotes = quotes.quotations;
      } else if (section === "payments") {
        const [payments, invoices] = await Promise.all([
          getJson<{ payments: PaymentRow[] }>("/api/payments"),
          getJson<{ invoices: InvoiceRow[] }>("/api/invoices"),
        ]);
        next.payments = payments.payments;
        next.invoices = invoices.invoices;
      } else if (section === "reports") {
        const params = new URLSearchParams();
        if (reportFrom) params.set("from", reportFrom);
        if (reportTo) params.set("to", reportTo);
        next.reports = await getJson<ReportData>(`/api/reports?${params}`);
      } else if (section === "team") {
        next.team = (await getJson<{ team: TeamRow[] }>("/api/team")).team;
      } else if (section === "settings") {
        const settings = await getJson<{ profile: BusinessProfile }>("/api/settings");
        next.profile = settings.profile;
      }
      setData(next);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load this workspace section";
      if (message.toLowerCase().includes("sign in")) router.replace("/login");
      else setLoadError(message);
    } finally { setLoading(false); }
  }, [section, rangePreset, reportFrom, reportTo, router]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void refresh();
    });
    return () => { active = false; };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function mutate<T = Record<string, unknown>>(url: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown, success?: string): Promise<T | null> {
    setBusy(true);
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const result = await response.json().catch(() => ({})) as T & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "The change could not be saved");
      if (success) setToast({ message: success });
      await refresh();
      return result;
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Something went wrong", error: true });
      return null;
    } finally { setBusy(false); }
  }

  async function openCustomerHistory(customer: CustomerRow) {
    setSelectedCustomer(customer);
    setBusy(true);
    try {
      const history = await getJson<CustomerHistory>(`/api/customers/${customer.id}`);
      setCustomerHistory(history);
      setSelectedCustomer(history.customer);
      setModal("customerHistory");
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Unable to load customer history", error: true });
    } finally { setBusy(false); }
  }

  async function deliverShareUrl(url: string, channel: "copy" | "share" | "whatsapp" | "email", subject: string, email?: string | null, whatsapp?: string | null) {
    if (channel === "whatsapp") {
      const message = `${subject}\n${url}`;
      window.open(buildWhatsAppShareUrl(whatsapp, message), "_blank", "noopener,noreferrer");
      return;
    }
    if (channel === "email") {
      window.location.assign(`mailto:${email ?? ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(url)}`);
      return;
    }
    if (channel === "share") {
      const res = await shareDocumentLink({ url, title: subject, text: subject });
      if (res.status === "shared") setToast({ message: "Secure link shared" });
      else if (res.status === "copied") setToast({ message: "Secure link copied to clipboard" });
      else if (res.status === "error") setToast({ message: res.message, error: true });
      return;
    }
    const ok = await copyTextToClipboard(url);
    if (ok) setToast({ message: "Secure link copied to clipboard" });
    else window.prompt("Copy this secure link", url);
  }

  async function resolveAndShareDocument(params: {
    kind: "quotation" | "invoice" | "receipt";
    id: string;
    number: string;
    channel: "copy" | "share" | "whatsapp" | "email";
    subject: string;
    customerEmail?: string | null;
    customerWhatsapp?: string | null;
    rotate?: boolean;
  }) {
    const cacheKey = `${params.kind}:${params.id}`;
    const cachedUrl = !params.rotate ? shareUrlCache[cacheKey] : undefined;
    if (cachedUrl) {
      await deliverShareUrl(cachedUrl, params.channel, params.subject, params.customerEmail, params.customerWhatsapp);
      return;
    }

    const endpoint =
      params.kind === "quotation"
        ? `/api/quotations/${params.id}/share`
        : params.kind === "invoice"
          ? `/api/invoices/${params.id}/share`
          : `/api/payments/id/${params.id}/share`;
    const bodyPayload =
      params.kind === "quotation"
        ? { expiryDays: 14, rotate: Boolean(params.rotate) }
        : params.kind === "invoice"
          ? { expiryDays: 90, rotate: Boolean(params.rotate) }
          : { rotate: Boolean(params.rotate) };

    const result = await mutate<{ publicUrl?: string; requiresRotate?: boolean }>(endpoint, "POST", bodyPayload);
    if (!result) return;

    if (result.requiresRotate && !result.publicUrl) {
      setRotatePrompt({
        kind: params.kind,
        id: params.id,
        number: params.number,
        channel: params.channel,
        subject: params.subject,
        customerEmail: params.customerEmail,
        customerWhatsapp: params.customerWhatsapp,
      });
      return;
    }

    if (result.publicUrl) {
      cacheShareUrl(cacheKey, result.publicUrl);
      await deliverShareUrl(result.publicUrl, params.channel, params.subject, params.customerEmail, params.customerWhatsapp);
    }
  }

  async function downloadDocumentPdf(kind: "quotation" | "invoice" | "receipt", id: string, number: string) {
    const url =
      kind === "quotation"
        ? `/api/quotations/id/${encodeURIComponent(id)}/pdf?download=1`
        : kind === "invoice"
          ? `/api/invoices/id/${encodeURIComponent(id)}/pdf?download=1`
          : `/api/payments/id/${encodeURIComponent(id)}/pdf?download=1`;
    const filename =
      kind === "quotation"
        ? `Royal-Treats-Quotation-${number}.pdf`
        : kind === "invoice"
          ? `Royal-Treats-Invoice-${number}.pdf`
          : `Royal-Treats-Receipt-${number}.pdf`;
    const res = await downloadPdfFromUrl(url, filename);
    if (!res.ok) setToast({ message: res.error || "Unable to download PDF", error: true });
    else setToast({ message: "PDF downloaded" });
  }

  async function shareDocumentPdf(kind: "quotation" | "invoice" | "receipt", id: string, number: string) {
    const url =
      kind === "quotation"
        ? `/api/quotations/id/${encodeURIComponent(id)}/pdf?download=1`
        : kind === "invoice"
          ? `/api/invoices/id/${encodeURIComponent(id)}/pdf?download=1`
          : `/api/payments/id/${encodeURIComponent(id)}/pdf?download=1`;
    const filename =
      kind === "quotation"
        ? `Royal-Treats-Quotation-${number}.pdf`
        : kind === "invoice"
          ? `Royal-Treats-Invoice-${number}.pdf`
          : `Royal-Treats-Receipt-${number}.pdf`;
    const res = await sharePdfFile({
      pdfUrl: url,
      filename,
      title: `Royal Treats ${kind} ${number}`,
      text: `Please find attached Royal Treats ${kind} ${number}.`,
    });
    if (res.status === "shared") setToast({ message: "PDF shared" });
    else if (res.status === "downloaded") setToast({ message: "PDF downloaded — share the file from your device" });
    else if (res.status === "error") setToast({ message: res.message, error: true });
  }

  async function createQuote(payload: Record<string, unknown>) {
    const result = await mutate<{ publicUrl?: string; quotation?: QuoteRow }>("/api/quotations", "POST", payload, "Quotation created and ready to share");
    if (result?.publicUrl) {
      if (result.quotation?.id) cacheShareUrl(`quotation:${result.quotation.id}`, result.publicUrl);
      setModal(null);
      await deliverShareUrl(result.publicUrl, "copy", "Royal Treats quotation");
    }
  }

  async function shareQuotation(row: QuoteRow, channel: "copy" | "share" | "whatsapp" | "email" = "copy") {
    await resolveAndShareDocument({
      kind: "quotation",
      id: row.id,
      number: row.quotationNumber,
      channel,
      subject: `Royal Treats quotation ${row.quotationNumber}`,
      customerEmail: row.customerEmail,
      customerWhatsapp: row.customerWhatsapp,
    });
  }

  async function createInvoice(quotation: QuoteRow) {
    const result = await mutate<{ publicUrl?: string; invoice?: { id: string } }>("/api/invoices", "POST", { quotationId: quotation.id }, `Invoice created for ${quotation.quotationNumber}`);
    if (result?.publicUrl) {
      if (result.invoice?.id) cacheShareUrl(`invoice:${result.invoice.id}`, result.publicUrl);
      setToast({ message: "Invoice created. Your secure customer link is ready." });
    }
  }

  async function shareInvoice(invoice: InvoiceRow, channel: "copy" | "share" | "whatsapp" | "email" = "copy") {
    await resolveAndShareDocument({
      kind: "invoice",
      id: invoice.id,
      number: invoice.invoiceNumber,
      channel,
      subject: `Royal Treats invoice ${invoice.invoiceNumber}`,
      customerEmail: invoice.customerEmail,
      customerWhatsapp: invoice.customerWhatsapp,
    });
  }

  const meta = sectionMeta[section];
  const customers = data.customers ?? [];
  const eventsList = data.events ?? [];
  const products = data.products ?? [];
  const activeProducts = products.filter((product) => product.isAvailable);
  const filteredCustomers = customers.filter((customer) => `${customer.name} ${customer.email ?? ""} ${customer.mobile ?? ""} ${customer.alternateMobile ?? ""} ${customer.city ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const filteredEvents = eventsList.filter((ev) => (eventStatusFilter === "all" || ev.status === eventStatusFilter) && `${ev.title} ${ev.eventType} ${ev.customerName ?? ""} ${ev.venueName ?? ""} ${ev.city ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const filteredProducts = products.filter((product) => `${product.name} ${product.categoryName} ${product.pricingMode}`.toLowerCase().includes(query.toLowerCase()));
  const filteredQuotes = (data.quotations ?? []).filter((row) => (quoteFilter === "all" || row.status === quoteFilter) && `${row.quotationNumber} ${row.customerName} ${row.eventType ?? ""} ${row.status}`.toLowerCase().includes(query.toLowerCase()));
  const filteredInvoices = (data.invoices ?? []).filter((row) => `${row.invoiceNumber} ${row.customerName} ${row.quotationNumber ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const filteredPayments = (data.payments ?? []).filter((row) => `${row.invoiceNumber} ${row.customerName} ${row.method} ${row.transactionReference ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  function openQuotationModal(customerId = "", eventId = "", draft: QuoteInitialDraft | null = null) {
    setQuotePresetCustomerId(customerId);
    setQuotePresetEventId(eventId);
    setQuoteInitialDraft(draft);
    setModal("quotation");
  }

  async function openReviseQuotation(quote: QuoteRow) {
    setBusy(true);
    try {
      const res = await getJson<{ quotation: QuoteRow & {
        orderPricingTier?: "client" | "caterer";
        taxRate?: string; notes?: string | null; terms?: string | null;
        eventVenueAddress?: string | null; eventCity?: string | null; eventDistrict?: string | null;
        eventState?: string | null; eventPinCode?: string | null; guestCount?: number | null;
        transportCategory?: string | null; transportIncluded?: boolean; transportCharge?: string | null;
        transportInternalCost?: string | null; transportDistanceKm?: number | null;
        transportDescription?: string | null; transportExpenses?: Record<string, unknown> | null;
        isGstApplied?: boolean;
      }; items: QuoteInitialDraft["items"] }>(`/api/quotations/${quote.id}/revisions`);
      setQuoteInitialDraft({
        quotationId: res.quotation.id,
        quotationNumber: res.quotation.quotationNumber,
        revisionNumber: res.quotation.revisionNumber ?? 1,
        orderPricingTier: res.quotation.orderPricingTier ?? "client",
        customerId: res.quotation.customerId,
        eventId: res.quotation.eventId,
        eventTitle: res.quotation.eventTitle,
        eventType: res.quotation.eventType,
        eventDate: res.quotation.eventDate,
        eventVenue: res.quotation.eventVenue,
        eventVenueAddress: res.quotation.eventVenueAddress,
        eventCity: res.quotation.eventCity,
        eventDistrict: res.quotation.eventDistrict,
        eventState: res.quotation.eventState,
        eventPinCode: res.quotation.eventPinCode,
        guestCount: res.quotation.guestCount,
        transportCategory: res.quotation.transportCategory,
        transportIncluded: res.quotation.transportIncluded,
        transportCharge: res.quotation.transportCharge,
        transportInternalCost: res.quotation.transportInternalCost,
        transportDistanceKm: res.quotation.transportDistanceKm,
        transportDescription: res.quotation.transportDescription,
        transportExpenses: res.quotation.transportExpenses,
        isGstApplied: res.quotation.isGstApplied,
        additionalCharges: res.quotation.additionalCharges,
        discount: res.quotation.discount,
        taxRate: res.quotation.taxRate ?? "0",
        notes: res.quotation.notes,
        terms: res.quotation.terms,
        allowCustomerEdits: res.quotation.allowCustomerEdits,
        items: res.items,
      });
      setModal("reviseQuotation");
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Unable to load quotation for revision", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function openRevisionsModal(quote: QuoteRow) {
    setBusy(true);
    try {
      const res = await getJson<{ quotation: QuoteRow; revisions: RevisionRecord[] }>(`/api/quotations/${quote.id}/revisions`);
      setRevisionHistory(res);
      setModal("quotationRevisions");
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Unable to load revision history", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function reopenQuotation(quote: QuoteRow) {
    const reason = window.prompt(`Enter reason to re-open ${quote.quotationNumber} as a new revision:`);
    if (!reason || reason.trim().length < 3) return;
    await mutate(`/api/quotations/${quote.id}/revise`, "POST", {
      action: "reopen",
      revisionReason: reason.trim(),
      expectedRevisionNumber: quote.revisionNumber ?? 1,
    }, `${quote.quotationNumber} re-opened for fresh approval`);
  }

  function titleActions() {
    if (section === "customers") return <button className="button button-primary" onClick={() => setModal("customer")}><Icon name="plus" size={14} /> Add customer</button>;
    if (section === "events") return <button className="button button-primary" onClick={() => { setSelectedCustomer(null); setModal("event"); }}><Icon name="plus" size={14} /> Add event</button>;
    if (section === "catalog" && isAdmin) return <><button className="button button-secondary" onClick={() => setModal("category")}><Icon name="plus" size={13} /> Add counter</button><button className="button button-primary" onClick={() => setModal("product")}><Icon name="plus" size={14} /> Add product</button></>;
    if (section === "quotations") return <button className="button button-primary" onClick={() => openQuotationModal()}><Icon name="plus" size={14} /> Create quotation</button>;
    if (section === "payments") return <button className="button button-primary" onClick={openPaymentModal}><Icon name="plus" size={14} /> Record payment</button>;
    if (section === "team" && isAdmin) return <button className="button button-primary" onClick={() => setModal("team")}><Icon name="plus" size={14} /> Add team member</button>;
    return undefined;
  }

  function renderHeading() {
    if (section === "dashboard") {
      const hour = new Date().getHours();
      const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
      return <Heading eyebrow={meta.eyebrow} title={greeting + ", welcome back."} subtitle="Here’s what’s happening across your celebrations." actions={<button className="button button-primary" onClick={() => router.push("/quotations")}><Icon name="plus" size={14} /> New quotation</button>} />;
    }
    return <Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />;
  }

  function renderDashboard() {
    const dashboard = data.dashboard;
    const summary = dashboard?.summary;
    const months = dashboard?.monthlyRevenue ?? [];
    const maxRevenue = Math.max(1, ...months.map((row) => Number(row.revenue)));
    return <>
      <div className="page-heading-row"><div><p className="eyebrow">{meta.eyebrow}</p><h1 className="page-title">{new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening"}, welcome back.</h1><p className="page-subtitle">Here’s what’s happening across your celebrations.</p></div><div className="page-actions"><button className="button button-primary" onClick={() => router.push("/quotations")}><Icon name="plus" size={14} /> New quotation</button></div></div>
      <div className="toolbar" style={{ justifyContent: "flex-end", marginTop: -14 }}><div className="toolbar-right"><span style={{ color: "#9c9188", fontSize: 9 }}>Show activity for</span><select className="filter-select" value={rangePreset} onChange={(event) => setRangePreset(event.target.value)}><option value="month">This month</option><option value="30days">Last 30 days</option><option value="90days">Last 90 days</option><option value="year">This year</option><option value="all">All time</option></select></div></div>
      <div className="metric-grid">
        <Metric label="Total quotations" value={String(summary?.quotations ?? 0)} caption="Created in the selected period" icon="quote" />
        <Metric label="Awaiting a response" value={String(summary?.pendingQuotations ?? 0)} caption="Drafts and sent proposals" icon="clock" tone="gold" />
        <Metric label="Approved proposals" value={String(summary?.approvedQuotations ?? 0)} caption="Ready to become bookings" icon="check" tone="green" />
        <Metric label="Recorded revenue" value={formatCurrency(summary?.revenue ?? 0)} caption="Payments received in period" icon="money" tone="sand" />
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-stack">
          <section className="panel">
            <header className="panel-header"><div><h2 className="panel-title">Revenue at a glance</h2><p className="panel-subtitle">Payments collected by month</p></div><span className="status-pill status-paid">Live records</span></header>
            <div className="panel-body"><div className="chart-summary"><strong>{formatCurrency(summary?.revenue ?? 0)}</strong><span>within the selected period</span></div>
              <div className="chart-area"><div className="chart-y-labels"><span>{formatCurrency(maxRevenue).replace("₹", "₹")}</span><span>{formatCurrency(maxRevenue / 2)}</span><span>₹0</span></div><div className="chart-grid-lines"><span /><span /><span /></div><div className="chart-bars">{months.length ? months.map((item, index) => <div className="chart-column" key={item.month}><div className={`chart-bar${index === months.length - 1 ? " current" : ""}`} style={{ height: `${Math.max(Number(item.revenue) > 0 ? 4 : 1, Number(item.revenue) / maxRevenue * 100)}%` }} title={`${item.month}: ${formatCurrency(item.revenue)}`} /><span className="chart-label">{item.month.slice(5)}</span></div>) : <div className="empty-inline" style={{ position: "absolute", inset: "35px 0 0 35px" }}>Recorded payments will appear here.</div>}</div></div>
            </div>
          </section>
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Recent quotations</h2><p className="panel-subtitle">The latest proposals in your workspace</p></div><button className="button button-quiet button-small" onClick={() => router.push("/quotations")}>View all <Icon name="arrow" size={12} /></button></header>
            {(dashboard?.recentQuotes?.length ?? 0) ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Reference</th><th>Customer</th><th>Event</th><th>Amount</th><th>Status</th></tr></thead><tbody>{dashboard?.recentQuotes.map((quote) => <tr key={quote.id}><td className="primary-cell">{quote.quotationNumber}</td><td>{quote.customerName}</td><td>{quote.eventType || "Celebration"}<br /><span className="muted-cell">{formatDate(quote.eventDate)}</span></td><td className="primary-cell">{formatCurrency(quote.totalAmount)}</td><td><StatusPill status={quote.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="Your first proposal starts here" copy="Create a customer profile and build a tailored quotation for their celebration." icon="quote" action={<button className="button button-primary button-small" onClick={() => router.push("/quotations")}>Create a quotation</button>} />}
          </section>
        </div>
        <div className="dashboard-stack">
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Business at a glance</h2><p className="panel-subtitle">Across your full workspace</p></div><Icon name="sparkle" size={16} style={{ color: "#b69460" }} /></header><div className="panel-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div><span className="portal-meta-label">Total bookings</span><div style={{ color: "#2a181b", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{summary?.bookings ?? 0}</div></div>
            <div><span className="portal-meta-label">Invoices issued</span><div style={{ color: "#2a181b", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{summary?.invoices ?? 0}</div></div>
            <div><span className="portal-meta-label">Outstanding</span><div style={{ color: "#550F1E", fontSize: 18, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{formatCurrency(summary?.outstanding ?? 0)}</div></div>
            <div><span className="portal-meta-label">Customers</span><div style={{ color: "#2a181b", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{summary?.customers ?? 0}</div></div>
          </div></section>
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Upcoming celebrations</h2><p className="panel-subtitle">Dates on your active proposals</p></div><Icon name="calendar" size={15} style={{ color: "#aa8955" }} /></header><div className="panel-body">{dashboard?.upcoming.length ? dashboard.upcoming.map((event) => <div className="upcoming-card" key={event.id}><span className="upcoming-date">{formatDate(event.eventDate)}</span><span className="upcoming-title">{event.eventType || "Celebration"}</span><span className="upcoming-meta">{event.customerName}{event.eventVenue ? ` · ${event.eventVenue}` : ""}</span></div>) : <div className="empty-inline">Upcoming event dates will appear here.</div>}</div></section>
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Recent activity</h2><p className="panel-subtitle">A little history, as it happens</p></div><Icon name="clock" size={15} style={{ color: "#aa8955" }} /></header><div className="panel-body"><div className="activity-list">{dashboard?.activities.length ? dashboard.activities.map((activity) => <div className="activity-row" key={activity.id}><span className="activity-mark"><Icon name={activity.action.includes("payment") ? "wallet" : activity.action.includes("quotation") ? "quote" : "sparkle"} size={12} /></span><div className="activity-copy"><strong>{activity.actorName || "Customer"}</strong> · {readableAction(activity.action)}<span className="activity-time">{formatDate(activity.createdAt)}{activity.details?.quotationNumber ? ` · ${String(activity.details.quotationNumber)}` : ""}</span></div></div>) : <div className="empty-inline">Workspace activity will appear here.</div>}</div></div></section>
        </div>
      </div>
    </>;
  }

  function renderCustomers() {
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search name, mobile, email or city" /><span style={{ color: "#7e746c", fontSize: 12 }}>{customers.length} customer{customers.length === 1 ? "" : "s"}</span></div></div>
      <section className="panel">{filteredCustomers.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Customer</th><th>Contact</th><th>City</th><th>History</th><th>Added</th><th>Actions</th></tr></thead><tbody>{filteredCustomers.map((customer) => <tr key={customer.id}><td><div style={{ display: "flex", alignItems: "center", gap: 9 }}><span className="user-avatar" style={{ width: 32, height: 32, color: "#6a3440", background: "#f5ece7", borderColor: "#eadcd1" }}>{initials(customer.name)}</span><div><span className="primary-cell">{customer.name}</span>{customer.gstin ? <><br /><span className="muted-cell">GST {customer.gstin}</span></> : null}</div></div></td><td>{customer.mobile || customer.email || "—"}<br /><span className="muted-cell">{[customer.alternateMobile ? `Alt ${customer.alternateMobile}` : "", customer.email && customer.mobile ? customer.email : ""].filter(Boolean).join(" · ") || "—"}</span></td><td>{customer.city || "—"}</td><td><span className="primary-cell">{customer.eventCount ?? 0} {(customer.eventCount ?? 0) === 1 ? "event" : "events"}</span><br /><span className="muted-cell">{customer.quotationCount} {customer.quotationCount === 1 ? "quote" : "quotes"} · {customer.invoiceCount} {customer.invoiceCount === 1 ? "invoice" : "invoices"}</span></td><td className="muted-cell">{formatDate(customer.createdAt)}</td><td><div style={{ display: "flex", gap: 6 }}><button className="button button-secondary button-small" disabled={busy} onClick={() => void openCustomerHistory(customer)}>Profile</button><button className="icon-button" title="Edit customer" aria-label="Edit customer" onClick={() => { setSelectedCustomer(customer); setModal("editCustomer"); }}><Icon name="settings" size={14} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState title={query ? "No customers found" : "A lovely celebration begins with a name"} copy={query ? "Try another name, email, mobile or city." : "Add a reusable customer profile, then schedule one or more events for them."} icon="users" action={!query ? <button className="button button-primary button-small" onClick={() => setModal("customer")}>Add your first customer</button> : undefined} />}</section>
    </>;
  }

  function renderEvents() {
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search event, customer, venue or city" /><span style={{ color: "#7e746c", fontSize: 12 }}>{filteredEvents.length} event{filteredEvents.length === 1 ? "" : "s"}</span></div><div className="toolbar-right"><select className="filter-select" value={eventStatusFilter} onChange={(event) => setEventStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="inquiry">Inquiry</option><option value="quoted">Quoted</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div></div>
      <section className="panel">{filteredEvents.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Event</th><th>Customer</th><th>Date &amp; time</th><th>Venue &amp; city</th><th>Guests</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredEvents.map((ev) => <tr key={ev.id}><td><span className="primary-cell">{ev.title}</span><br /><span className="muted-cell">{ev.eventType}</span></td><td>{ev.customerName || "—"}<br /><span className="muted-cell">{ev.contactPhone || ev.customerMobile || ""}</span></td><td>{formatDate(ev.eventDate)}<br /><span className="muted-cell">{ev.startTime ? `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ""}` : "Time TBD"}</span></td><td>{ev.venueName || "—"}<br /><span className="muted-cell">{ev.city || ""}</span></td><td>{ev.guestCount ? ev.guestCount.toLocaleString("en-IN") : "—"}</td><td><StatusPill status={ev.status} /></td><td><div style={{ display: "flex", gap: 6 }}><button className="button button-primary button-small" onClick={() => openQuotationModal(ev.customerId, ev.id)}>Create quote</button><button className="button button-secondary button-small" onClick={() => { setSelectedEvent(ev); setModal("editEvent"); }}>Edit</button></div></td></tr>)}</tbody></table></div> : <EmptyState title={query || eventStatusFilter !== "all" ? "No events match" : "No events scheduled yet"} copy={query || eventStatusFilter !== "all" ? "Try clearing your search or status filter." : "Create events for your customers across cities and dates, then build quotations directly from an event."} icon="calendar" action={<button className="button button-primary button-small" onClick={() => { setSelectedCustomer(null); setModal("event"); }}>Add an event</button>} />}</section>
    </>;
  }

  function renderCatalog() {
    const categories = data.categories ?? [];
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search products or counter category" /><span style={{ color: "#a0968d", fontSize: 12 }}>{products.length} product{products.length === 1 ? "" : "s"}</span></div><div className="toolbar-right">{isAdmin ? <button className="button button-secondary button-small" type="button" disabled={busy} onClick={() => void mutate("/api/catalog/seed-price-list", "POST", undefined, "Official Royal Treats price list synced")}>Sync Official Price List</button> : null}</div></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(145px,1fr))", gap: 9, marginBottom: 17 }}>{categories.map((category) => <div key={category.id} style={{ minHeight: 72, padding: "12px 13px", border: "1px solid var(--line)", borderRadius: 8, background: "var(--paper)" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="primary-cell" style={{ fontSize: 12 }}>{category.name}</span>{isAdmin ? <div style={{ display: "flex", gap: 2 }}><button className="icon-button" style={{ width: 24, height: 24 }} title="Edit category" onClick={() => { setSelectedCategory(category); setModal("editCategory"); }}><Icon name="settings" size={12} /></button><button className="icon-button" style={{ width: 24, height: 24 }} title={category.isActive ? "Deactivate category" : "Activate category"} onClick={() => void mutate(`/api/catalog/categories/${category.id}`, "PATCH", { isActive: !category.isActive }, category.isActive ? "Counter deactivated" : "Counter activated")}><Icon name={category.isActive ? "check" : "close"} size={12} /></button></div> : null}</div><div style={{ marginTop: 9, color: "#9b9087", fontSize: 12 }}>{category.productCount ?? products.filter((product) => product.categoryId === category.id).length} products · {category.isActive ? "Active" : "Inactive"}</div></div>)}</div>
      <section className="panel">{filteredProducts.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Product</th><th>Counter</th><th>Pricing</th><th>Options</th><th>Client / Caterer Rate</th><th>Availability</th><th /></tr></thead><tbody>{filteredProducts.map((product) => <tr key={product.id}><td><div style={{ display: "flex", alignItems: "center", gap: 8 }}>{product.imageUrl ? <img src={product.imageUrl} alt="" width={34} height={34} style={{ borderRadius: 6, objectFit: "cover", background: "#f4efe7" }} /> : null}<div><span className="primary-cell">{product.name}</span><br /><span className="muted-cell">{product.description || product.unitLabel}</span></div></div></td><td>{product.categoryName}</td><td style={{ textTransform: "capitalize" }}>{product.pricingMode.replaceAll("_", " ")}<br /><span className="muted-cell">per {product.unitLabel}</span></td><td><span className="muted-cell">{[product.variants.length ? `${product.variants.length} variants` : "", product.brands.length ? `${product.brands.length} brands` : "", product.flavours.length ? `${product.flavours.length} flavours` : "", product.ingredients.length ? `${product.ingredients.length} ingredients` : ""].filter(Boolean).join(" · ") || "—"}</span></td><td className="primary-cell">{formatCurrency(product.basePrice)}{product.catererPrice != null && product.catererPrice !== product.basePrice ? <><br /><span className="muted-cell">Caterer: {formatCurrency(product.catererPrice)}</span></> : null}</td><td><StatusPill status={product.isAvailable ? "approved" : "draft"} /></td><td>{isAdmin ? <div style={{ display: "flex", gap: 4 }}><button className="button button-quiet button-small" onClick={() => { setSelectedProduct(product); setModal("editProduct"); }}>Edit</button><button className="button button-secondary button-small" onClick={() => void mutate(`/api/catalog/products/${product.id}`, "PATCH", { isAvailable: !product.isAvailable }, product.isAvailable ? "Product deactivated" : "Product activated")}>{product.isAvailable ? "Deactivate" : "Activate"}</button></div> : null}</td></tr>)}</tbody></table></div> : <EmptyState title={products.length ? "No products match" : "Your treats menu is ready to grow"} copy={products.length ? "Try a different product or counter search." : "Add configurable counters and products. Prices and flavours stay editable from this catalog."} icon="box" action={isAdmin ? <button className="button button-primary button-small" onClick={() => setModal("product")}>Add a product</button> : undefined} />}</section>
    </>;
  }

  function renderQuotations() {
    const quotes = data.quotations ?? [];
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search reference, customer or event" /><span style={{ color: "#a0968d", fontSize: 9 }}>{quotes.length} quotation{quotes.length === 1 ? "" : "s"}</span></div><div className="toolbar-right"><select className="filter-select" value={quoteFilter} onChange={(event) => setQuoteFilter(event.target.value)}><option value="all">All statuses</option><option value="sent">Awaiting response</option><option value="approved">Approved</option><option value="rejected">Declined</option><option value="converted">Invoiced</option></select></div></div>
      <section className="panel">{filteredQuotes.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Quotation</th><th>Customer</th><th>Celebration</th><th>Amount</th><th>Status</th><th>Created</th><th>Actions &amp; share</th></tr></thead><tbody>{filteredQuotes.map((quote) => <tr key={quote.id}><td className="primary-cell">{quote.quotationNumber} <span className="muted-cell">· Rev {quote.revisionNumber ?? 1}</span>{quote.parentQuotationId ? <> <span className="status-pill status-quoted">Addendum</span></> : null}{quote.customerRequirements ? <> <span className="status-pill status-sent" title={quote.customerRequirements}>Customer note</span></> : null}<br /><span className="muted-cell">{quote.customerRequirements ? quote.customerRequirements.slice(0, 64) + (quote.customerRequirements.length > 64 ? "…" : "") : quote.invoiceNumber ? `Invoice ${quote.invoiceNumber}` : quote.allowCustomerEdits ? "Customer edits enabled" : "Fixed selection"}</span></td><td>{quote.customerName}<br /><span className="muted-cell">{quote.customerEmail || quote.customerWhatsapp || ""}</span></td><td>{quote.eventTitle || quote.eventType || "Celebration"}<br /><span className="muted-cell">{formatDate(quote.eventDate)}</span></td><td className="primary-cell">{formatCurrency(quote.totalAmount)}</td><td><StatusPill status={quote.status} /></td><td className="muted-cell">{formatDate(quote.createdAt)}</td><td><div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {(quote.status === "draft" || quote.status === "sent") ? <button className="button button-secondary button-small" disabled={busy} onClick={() => void openReviseQuotation(quote)}>Revise</button> : null}
        {(quote.status === "approved" || quote.status === "rejected") ? <button className="button button-secondary button-small" disabled={busy} onClick={() => void reopenQuotation(quote)}>Re-open</button> : null}
        {quote.status === "converted" ? <button className="button button-secondary button-small" disabled={busy} onClick={() => openQuotationModal(quote.customerId, quote.eventId ?? "", { customerId: quote.customerId, eventId: quote.eventId, parentQuotationId: quote.id })}>+ Addendum</button> : null}
        <button className="button button-quiet button-small" disabled={busy} onClick={() => void openRevisionsModal(quote)}>Revisions</button>
        <button className="button button-secondary button-small" onClick={() => setPreviewTarget({ kind: "quotation", id: quote.id, number: quote.quotationNumber, customerEmail: quote.customerEmail, customerWhatsapp: quote.customerWhatsapp })}>Preview</button>
        <button className="icon-button" title="Download PDF" aria-label="Download PDF" onClick={() => void downloadDocumentPdf("quotation", quote.id, quote.quotationNumber)}><Icon name="download" size={13} /></button>
        <button className="icon-button" title="Share PDF" aria-label="Share PDF" onClick={() => void shareDocumentPdf("quotation", quote.id, quote.quotationNumber)}><Icon name="send" size={13} /></button>
        <button className="icon-button" title="Copy secure link" aria-label="Copy secure link" onClick={() => void shareQuotation(quote, "copy")}><Icon name="copy" size={13} /></button>
        <button className="icon-button" title="Share on WhatsApp" aria-label="Share on WhatsApp" onClick={() => void shareQuotation(quote, "whatsapp")}><Icon name="phone" size={13} /></button>
        {quote.customerEmail ? <button className="icon-button" title="Share by email" aria-label="Share by email" onClick={() => void shareQuotation(quote, "email")}><Icon name="mail" size={13} /></button> : null}
        {quote.linkActive ? <button className="icon-button" title="Revoke public link" aria-label="Revoke public link" onClick={() => void mutate(`/api/quotations/${quote.id}/share`, "DELETE", undefined, "Quotation link revoked")}><Icon name="close" size={13} /></button> : null}</div></td></tr>)}</tbody></table></div> : <EmptyState title={query ? "No quotations match" : "No quotations yet"} copy={query ? "Try a different reference or customer name." : "Build a multi-counter quotation and share a secure customer link."} icon="quote" action={<button className="button button-primary button-small" onClick={() => openQuotationModal()}>Create quotation</button>} />}</section>
    </>;
  }

  function renderInvoices() {
    const invoices = data.invoices ?? [];
    const approved = data.approvedQuotes ?? [];
    const due = invoices.reduce((sum, invoice) => sum + Number(invoice.balanceAmount), 0);
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} />
      <div className="metric-grid" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}><Metric label="Invoices issued" value={String(invoices.length)} caption="All invoice records" icon="receipt" /><Metric label="Outstanding balance" value={formatCurrency(due)} caption="Amount not yet collected" icon="wallet" tone="gold" /><Metric label="Ready to invoice" value={String(approved.length)} caption="Approved quotations" icon="check" tone="green" /></div>
      {approved.length ? <section className="panel" style={{ marginBottom: 16 }}><header className="panel-header"><div><h2 className="panel-title">Approved &amp; ready to bill</h2><p className="panel-subtitle">Create a final invoice from an approved quotation</p></div></header><div className="table-wrap"><table className="data-table"><thead><tr><th>Quotation</th><th>Customer</th><th>Event date</th><th>Total</th><th /></tr></thead><tbody>{approved.map((quote) => <tr key={quote.id}><td className="primary-cell">{quote.quotationNumber}</td><td>{quote.customerName}</td><td>{formatDate(quote.eventDate)}</td><td className="primary-cell">{formatCurrency(quote.totalAmount)}</td><td><button className="button button-primary button-small" disabled={busy} onClick={() => void createInvoice(quote)}>Create invoice <Icon name="arrow" size={12} /></button></td></tr>)}</tbody></table></div></section> : null}
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search invoice or customer" /></div></div>
      <section className="panel">{filteredInvoices.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice</th><th>Customer</th><th>Event</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Documents</th></tr></thead><tbody>{filteredInvoices.map((invoice) => <tr key={invoice.id}><td className="primary-cell">{invoice.invoiceNumber}<br /><span className="muted-cell">{invoice.quotationNumber || "Direct invoice"}</span></td><td>{invoice.customerName}</td><td>{invoice.eventType || "Celebration"}<br /><span className="muted-cell">{formatDate(invoice.eventDate)}</span></td><td>{formatCurrency(invoice.totalAmount)}</td><td>{formatCurrency(invoice.amountPaid)}</td><td className="primary-cell">{formatCurrency(invoice.balanceAmount)}</td><td><StatusPill status={Number(invoice.balanceAmount) <= 0.005 ? "paid" : Number(invoice.amountPaid) > 0 ? "partially-paid" : "unpaid"} /></td><td><div className="rt-doc-actions">
        <button className="button button-secondary button-small" onClick={() => setPreviewTarget({ kind: "invoice", id: invoice.id, number: invoice.invoiceNumber, customerEmail: invoice.customerEmail, customerWhatsapp: invoice.customerWhatsapp })}>Preview</button>
        <button className="icon-button" title="Download PDF" aria-label="Download PDF" onClick={() => void downloadDocumentPdf("invoice", invoice.id, invoice.invoiceNumber)}><Icon name="download" size={13} /></button>
        <button className="icon-button" title="Share PDF" aria-label="Share PDF" onClick={() => void shareDocumentPdf("invoice", invoice.id, invoice.invoiceNumber)}><Icon name="send" size={13} /></button>
        <button className="icon-button" title="Copy secure link" aria-label="Copy secure link" onClick={() => void shareInvoice(invoice, "copy")}><Icon name="copy" size={13} /></button>
        <button className="icon-button" title="Share on WhatsApp" aria-label="Share on WhatsApp" onClick={() => void shareInvoice(invoice, "whatsapp")}><Icon name="phone" size={13} /></button>
        {invoice.customerEmail ? <button className="icon-button" title="Share by email" aria-label="Share by email" onClick={() => void shareInvoice(invoice, "email")}><Icon name="mail" size={13} /></button> : null}
        {invoice.linkActive ? <button className="icon-button" title="Revoke public link" aria-label="Revoke public link" onClick={() => void mutate(`/api/invoices/${invoice.id}/share`, "DELETE", undefined, "Invoice link revoked")}><Icon name="close" size={13} /></button> : null}
      </div></td></tr>)}</tbody></table></div> : <EmptyState title="No invoices to show" copy="Approved quotations will appear above. You can create and share an invoice from there." icon="receipt" />}</section>
    </>;
  }

  function renderPayments() {
    const payments = data.payments ?? [];
    const netReceivedPaise = payments.reduce((sum, payment) => {
      try {
        const amt = parsePaise(payment.amount, "Payment amount", { minPaise: -MAX_NUMERIC_12_2_PAISE });
        return sum + (payment.type === "refund" ? -amt : amt);
      } catch {
        return sum;
      }
    }, 0n);
    const outstandingPaise = (data.invoices ?? []).reduce((sum, invoice) => {
      try {
        return sum + parsePaise(invoice.balanceAmount, "Balance amount", { minPaise: -MAX_NUMERIC_12_2_PAISE });
      } catch {
        return sum;
      }
    }, 0n);
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} />
      <div className="metric-grid" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}><Metric label="Payments recorded" value={String(payments.filter((payment) => payment.type === "payment").length)} caption="Advances, partial and final payments" icon="wallet" /><Metric label="Net received" value={formatInrFromPaise(netReceivedPaise)} caption="Refunds are deducted" icon="money" tone="green" /><Metric label="Still outstanding" value={formatInrFromPaise(outstandingPaise)} caption="Across issued invoices" icon="clock" tone="gold" /></div>
      <div className="toolbar"><div className="toolbar-left"><SearchBox value={query} onChange={setQuery} placeholder="Search invoice, customer or reference" /></div></div>
      <section className="panel">{filteredPayments.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Receipt entry</th><th>Customer</th><th>Invoice</th><th>Date</th><th>Method</th><th>Reference</th><th>Amount</th><th>Type</th><th>Receipt</th></tr></thead><tbody>{filteredPayments.map((payment) => <tr key={payment.id}><td className="primary-cell">{payment.receiptNumber || (payment.type === "refund" ? "Refund" : "Payment")}<br /><span className="muted-cell">{payment.notes || "Recorded"}</span></td><td>{payment.customerName}</td><td className="primary-cell">{payment.invoiceNumber}</td><td>{formatDate(payment.paymentDate)}</td><td style={{ textTransform: "capitalize" }}>{payment.method.replaceAll("_", " ")}</td><td className="muted-cell">{payment.transactionReference || "—"}</td><td className="primary-cell" style={{ color: payment.type === "refund" ? "#a65351" : undefined }}>{payment.type === "refund" ? "− " : ""}{formatCurrency(payment.amount)}</td><td><StatusPill status={payment.type === "refund" ? "refunded" : "paid"} /></td><td>{payment.receiptNumber ? <div className="rt-doc-actions">
        <button className="button button-secondary button-small" onClick={() => setPreviewTarget({ kind: "receipt", id: payment.id, number: payment.receiptNumber! })}>Preview</button>
        <button className="icon-button" title="Download Receipt PDF" aria-label="Download Receipt PDF" onClick={() => void downloadDocumentPdf("receipt", payment.id, payment.receiptNumber!)}><Icon name="download" size={13} /></button>
        <button className="icon-button" title="Share Receipt PDF" aria-label="Share Receipt PDF" onClick={() => void shareDocumentPdf("receipt", payment.id, payment.receiptNumber!)}><Icon name="send" size={13} /></button>
        <button className="icon-button" title="Copy Receipt Link" aria-label="Copy Receipt Link" onClick={() => void resolveAndShareDocument({ kind: "receipt", id: payment.id, number: payment.receiptNumber!, channel: "copy", subject: `Royal Treats receipt ${payment.receiptNumber}` })}><Icon name="copy" size={13} /></button>
      </div> : <span className="muted-cell">—</span>}</td></tr>)}</tbody></table></div> : <EmptyState title="No payments recorded" copy="Record an advance or payment against an invoice. A secure receipt link will be created automatically." icon="wallet" action={<button className="button button-primary button-small" onClick={openPaymentModal}>Record a payment</button>} />}</section>
    </>;
  }

  function renderReports() {
    const reports = data.reports;
    const maxRevenue = Math.max(1, ...(reports?.monthlyRevenue ?? []).map((row) => Number(row.revenue)));
    const exportQuery = new URLSearchParams();
    if (reportFrom) exportQuery.set("from", reportFrom);
    if (reportTo) exportQuery.set("to", reportTo);
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={<><a className="button button-secondary" href={`/api/reports?${exportQuery}&format=csv&report=products`}><Icon name="download" size={13} /> Product CSV</a><a className="button button-primary" href={`/api/reports?${exportQuery}&format=pdf`}><Icon name="download" size={13} /> Export report</a></>} />
      <div className="toolbar"><div className="toolbar-left"><label style={{ color: "#92877e", fontSize: 9 }}>From <input className="filter-select" type="date" value={reportFrom} onChange={(event) => setReportFrom(event.target.value)} /></label><label style={{ color: "#92877e", fontSize: 9 }}>To <input className="filter-select" type="date" value={reportTo} onChange={(event) => setReportTo(event.target.value)} /></label></div><div className="toolbar-right"><a className="button button-quiet button-small" href={`/api/reports?${exportQuery}&format=csv&report=counters`}>Counter CSV <Icon name="download" size={12} /></a></div></div>
      <div className="metric-grid"><Metric label="Quotations" value={String(reports?.summary.quotations ?? 0)} caption={`${reports?.summary.approved ?? 0} approved · ${reports?.summary.rejected ?? 0} declined`} icon="quote" /><Metric label="Bookings" value={String(reports?.summary.bookings ?? 0)} caption="Approved quotations" icon="calendar" tone="green" /><Metric label="Revenue received" value={formatCurrency(reports?.summary.revenue ?? 0)} caption="Net of recorded refunds" icon="money" tone="gold" /><Metric label="Outstanding" value={formatCurrency(reports?.summary.outstanding ?? 0)} caption={`${reports?.summary.invoices ?? 0} invoices in range`} icon="wallet" tone="sand" /></div>
      <div className="dashboard-grid">
        <div className="dashboard-stack"><section className="panel"><header className="panel-header"><div><h2 className="panel-title">Monthly revenue</h2><p className="panel-subtitle">Based on payment dates in your records</p></div></header><div className="panel-body"><div className="chart-area"><div className="chart-y-labels"><span>{formatCurrency(maxRevenue)}</span><span>{formatCurrency(maxRevenue / 2)}</span><span>₹0</span></div><div className="chart-grid-lines"><span /><span /><span /></div><div className="chart-bars">{reports?.monthlyRevenue.length ? reports.monthlyRevenue.slice(-12).map((row, index, rows) => <div className="chart-column" key={row.month}><div className={`chart-bar${index === rows.length - 1 ? " current" : ""}`} style={{ height: `${Math.max(Number(row.revenue) ? 4 : 1, Number(row.revenue) / maxRevenue * 100)}%` }} title={`${row.month}: ${formatCurrency(row.revenue)}`} /><span className="chart-label">{row.month.slice(5)}</span></div>) : <div className="empty-inline" style={{ position: "absolute", inset: "35px 0 0 35px" }}>Revenue appears after payments are recorded.</div>}</div></div></div></section>
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Product sales</h2><p className="panel-subtitle">Historical invoice line items · top 30</p></div></header>{reports?.productSales.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Product</th><th>Quantity</th><th>Revenue</th></tr></thead><tbody>{reports.productSales.map((row) => <tr key={row.productName}><td className="primary-cell">{row.productName}</td><td>{Number(row.quantity).toLocaleString("en-IN")}</td><td>{formatCurrency(row.revenue)}</td></tr>)}</tbody></table></div> : <div className="empty-inline">No product sales in this date range.</div>}</section>
        </div>
        <div className="dashboard-stack"><section className="panel"><header className="panel-header"><div><h2 className="panel-title">Counter performance</h2><p className="panel-subtitle">Sales grouped by counter category</p></div></header><div className="panel-body">{reports?.counterSales.length ? reports.counterSales.map((row, index) => { const total = reports.counterSales.reduce((sum, item) => sum + Number(item.revenue), 0); const percent = total ? Number(row.revenue) / total * 100 : 0; return <div key={row.categoryName} style={{ marginBottom: 15 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 6, color: "#675b53", fontSize: 9 }}><span>{row.categoryName}</span><strong>{formatCurrency(row.revenue)}</strong></div><div style={{ height: 5, overflow: "hidden", borderRadius: 4, background: "#f0ece4" }}><div style={{ width: `${percent}%`, height: "100%", borderRadius: 4, background: index === 0 ? "#55222e" : "#c6a76b" }} /></div></div>; }) : <div className="empty-inline">Counter totals appear after invoicing.</div>}</div></section>
          <section className="panel"><header className="panel-header"><div><h2 className="panel-title">Top customers</h2><p className="panel-subtitle">By invoice value in this range</p></div></header>{reports?.customerSales.length ? <div className="panel-body">{reports.customerSales.slice(0, 6).map((customer, index) => <div key={customer.customerName} style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 0", borderBottom: index === Math.min(reports.customerSales.length, 6) - 1 ? 0 : "1px solid #f3efe9" }}><span className="user-avatar" style={{ width: 27, height: 27, background: "#f4eee3", color: "#8d7048", borderColor: "#eee2cd" }}>{initials(customer.customerName)}</span><span style={{ flex: 1, color: "#5f534b", fontSize: 9 }}>{customer.customerName}<small style={{ display: "block", marginTop: 3, color: "#a79b91" }}>{customer.transactions} invoice{customer.transactions === 1 ? "" : "s"}</small></span><strong style={{ color: "#4f3d38", fontSize: 9 }}>{formatCurrency(customer.revenue)}</strong></div>)}</div> : <div className="empty-inline">Customer sales will appear here.</div>}</section></div>
      </div>
    </>;
  }

  function renderTeam() {
    if (!isAdmin) return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} /><section className="panel"><EmptyState title="Administrator access required" copy="Only administrators can manage workspace accounts and access." icon="lock" /></section></>;
    const team = data.team ?? [];
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} actions={titleActions()} /><section className="panel">{team.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Last sign-in</th><th>Added</th><th /></tr></thead><tbody>{team.map((member) => <tr key={member.id}><td><span className="primary-cell">{member.name}</span><br /><span className="muted-cell">{member.email}</span></td><td style={{ textTransform: "capitalize" }}>{member.role}</td><td><StatusPill status={member.isActive ? "approved" : "draft"} /></td><td className="muted-cell">{member.lastLoginAt ? formatDate(member.lastLoginAt) : "Never"}</td><td className="muted-cell">{formatDate(member.createdAt)}</td><td><button className={`button button-small ${member.isActive ? "button-danger" : "button-secondary"}`} disabled={member.id === "" || busy} onClick={() => void mutate(`/api/team/${member.id}`, "PATCH", { isActive: !member.isActive }, member.isActive ? "Account deactivated" : "Account activated")}>{member.isActive ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table></div> : <EmptyState title="Set up your team" copy="Add staff accounts so your team can prepare quotations and look after customers." icon="team" action={<button className="button button-primary button-small" onClick={() => setModal("team")}>Add team member</button>} />}</section><p className="field-help" style={{ marginTop: 12 }}>New staff accounts receive the permissions assigned to the Staff role. Passwords must be at least 12 characters.</p></>;
  }

  function renderSettings() {
    const profile = data.profile;
    if (!isAdmin) return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} /><section className="panel"><EmptyState title="Administrator access required" copy="Only administrators can change business identity and document defaults." icon="lock" /></section></>;
    return <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} /><form className="panel" onSubmit={async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const formData = new FormData(form);
      const values: Record<string, unknown> = Object.fromEntries(formData.entries());
      values.gstRegistered = formData.get("gstRegistered") === "on";
      if (!values.gstRegistered && !values.taxRate) values.taxRate = 0;
      const result = await mutate("/api/settings", "PUT", { profile: values }, "Business settings saved");
      if (result) setModal(null);
    }}>
      <header className="panel-header"><div><h2 className="panel-title">Business identity &amp; non-GST billing</h2><p className="panel-subtitle">Used across quotations, invoices, receipts and PDFs</p></div><span className="status-pill status-approved">{profile?.gstRegistered ? "GST Registered" : "Non-GST Billing"}</span></header>
      <div className="panel-body"><div className="form-grid">
        <label className="form-field"><span className="field-label">Business name</span><input className="field" name="name" defaultValue={profile?.name ?? "Royal Treats"} required /></label>
        <label className="form-field"><span className="field-label">Proprietor name</span><input className="field" name="proprietorName" defaultValue={profile?.proprietorName ?? "S. Ganesan"} /></label>
        <label className="form-field"><span className="field-label">Slogan / tagline</span><input className="field" name="slogan" defaultValue={profile?.slogan ?? "Treats for Every Celebration"} /></label>
        <label className="form-field"><span className="field-label">Business email (optional)</span><input className="field" type="email" name="email" defaultValue={profile?.email ?? ""} placeholder="royaltreats.booking@gmail.com" /></label>
        <label className="form-field"><span className="field-label">Website</span><input className="field" type="url" name="website" defaultValue={profile?.website ?? "https://royaltreats.in.net/"} placeholder="https://royaltreats.in.net/" /></label>
        <label className="form-field"><span className="field-label">Phone numbers</span><input className="field" name="phone" defaultValue={profile?.phone ?? ""} placeholder="9486384911, 9080220839, 7904100277" /></label>
        <label className="form-field"><span className="field-label">WhatsApp number</span><input className="field" name="whatsapp" defaultValue={profile?.whatsapp ?? ""} placeholder="9486384911" /></label>
        <label className="form-field"><span className="field-label">Operating base city</span><input className="field" name="operatingCity" defaultValue={profile?.operatingCity ?? "Coimbatore"} /></label>
        <label className="form-field"><span className="field-label">Operating state</span><input className="field" name="operatingState" defaultValue={profile?.operatingState ?? "Tamil Nadu"} /></label>
        <label className="form-field"><span className="field-label">Operating country</span><input className="field" name="operatingCountry" defaultValue={profile?.operatingCountry ?? "India"} /></label>
        <label className="form-field"><span className="field-label">Currency</span><input className="field" name="currency" defaultValue="INR" readOnly /></label>
        <label className="form-field span-2" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", border: "1px solid #e8d9bc", borderRadius: 8, background: "#faf1df" }}>
          <input type="checkbox" name="gstRegistered" defaultChecked={Boolean(profile?.gstRegistered)} />
          <span style={{ fontSize: 13, color: "#2a181b" }}><strong>Enable GST Registered Billing</strong> (leave unchecked for Non-GST &ldquo;INVOICE&rdquo; documents with 0% tax)</span>
        </label>
        <label className="form-field"><span className="field-label">GSTIN (optional, only if GST registered)</span><input className="field" name="gstin" defaultValue={profile?.gstin ?? ""} placeholder="Optional 15-digit GSTIN" /></label>
        <label className="form-field"><span className="field-label">Default tax rate (%)</span><input className="field" type="number" name="taxRate" min="0" max="100" step="0.01" defaultValue={profile?.taxRate ?? 0} /></label>
        <label className="form-field"><span className="field-label">Quotation link validity (days)</span><input className="field" type="number" name="quotationValidityDays" min="1" max="90" step="1" defaultValue={profile?.quotationValidityDays ?? 14} /></label>
        <label className="form-field"><span className="field-label">UPI ID (optional, shown on invoices)</span><input className="field" name="upiId" defaultValue={profile?.upiId ?? ""} placeholder="e.g. royaltreats@okicici" /></label>
        <label className="form-field span-2"><span className="field-label">Business address (optional)</span><textarea className="textarea-field" name="address" defaultValue={profile?.address ?? ""} placeholder="Kanuvai, Coimbatore - 641108" /></label>
        <label className="form-field span-2"><span className="field-label">Bank details (optional, shown on invoices)</span><textarea className="textarea-field" name="bankDetails" defaultValue={profile?.bankDetails ?? ""} placeholder="Account name, bank, account number, IFSC" /></label>
        <label className="form-field span-2"><span className="field-label">Default booking terms</span><textarea className="textarea-field" name="defaultTerms" defaultValue={profile?.defaultTerms ?? ""} style={{ minHeight: 110 }} /></label>
      </div><div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save business settings"}<Icon name="check" size={14} /></button></div></div>
    </form><section className="panel" style={{ marginTop: 16 }}><header className="panel-header"><div><h2 className="panel-title">Document security</h2><p className="panel-subtitle">Public links are random bearer tokens and can be regenerated from their records.</p></div><Icon name="lock" size={16} style={{ color: "#aa8955" }} /></header><div className="panel-body" style={{ color: "#6b5549", fontSize: 12, lineHeight: 1.7 }}>Only a digest of each public access token is stored in PostgreSQL. Quotation links expire according to your default validity; invoice links may be regenerated with a new expiry period. Internal customer and document IDs are not used as public URLs.</div></section></>;
  }

  function renderModal() {
    if (modal === "customer") return <Modal title="Add a customer" subtitle="Capture reusable contact and billing details." onClose={() => setModal(null)}>
      <form onSubmit={async (event) => { event.preventDefault(); const result = await mutate("/api/customers", "POST", getFormValues(event.currentTarget), "Customer added to your workspace"); if (result) setModal(null); }}>
        <div className="modal-body"><div className="form-grid">
          <label className="form-field span-2"><span className="field-label">Customer name *</span><input className="field" name="name" required minLength={2} placeholder="Full name or company" /></label>
          <label className="form-field"><span className="field-label">Mobile number</span><input className="field" name="mobile" placeholder="+91…" /></label>
          <label className="form-field"><span className="field-label">Alternate number</span><input className="field" name="alternateMobile" placeholder="Optional" /></label>
          <label className="form-field"><span className="field-label">Email address</span><input className="field" name="email" type="email" placeholder="name@example.com" /></label>
          <label className="form-field"><span className="field-label">City</span><input className="field" name="city" placeholder="Coimbatore, Madurai, Chennai…" /></label>
          <label className="form-field span-2"><span className="field-label">Address</span><textarea className="textarea-field" name="billingAddress" placeholder="Street address and locality" /></label>
          <label className="form-field"><span className="field-label">GST details (optional)</span><input className="field" name="gstin" placeholder="15-digit GSTIN" /></label>
          <label className="form-field"><span className="field-label">Notes</span><input className="field" name="notes" placeholder="Preferences or notes" /></label>
        </div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save customer"}</button></div>
      </form>
    </Modal>;
    if (modal === "editCustomer" && selectedCustomer) return <Modal title="Edit customer" subtitle="Update reusable contact details; existing quotations and invoices remain unchanged." onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate(`/api/customers/${selectedCustomer.id}`, "PATCH", getFormValues(event.currentTarget), "Customer details updated"); if (result) setModal(null); }}><div className="modal-body"><div className="form-grid">
      <label className="form-field span-2"><span className="field-label">Customer name *</span><input className="field" name="name" defaultValue={selectedCustomer.name} required minLength={2} /></label>
      <label className="form-field"><span className="field-label">Mobile number</span><input className="field" name="mobile" defaultValue={selectedCustomer.mobile ?? ""} /></label>
      <label className="form-field"><span className="field-label">Alternate number</span><input className="field" name="alternateMobile" defaultValue={selectedCustomer.alternateMobile ?? ""} /></label>
      <label className="form-field"><span className="field-label">Email address</span><input className="field" name="email" type="email" defaultValue={selectedCustomer.email ?? ""} /></label>
      <label className="form-field"><span className="field-label">City</span><input className="field" name="city" defaultValue={selectedCustomer.city ?? ""} /></label>
      <label className="form-field span-2"><span className="field-label">Address</span><textarea className="textarea-field" name="billingAddress" defaultValue={selectedCustomer.billingAddress ?? ""} /></label>
      <label className="form-field"><span className="field-label">GST details (optional)</span><input className="field" name="gstin" defaultValue={selectedCustomer.gstin ?? ""} /></label>
      <label className="form-field"><span className="field-label">Notes</span><input className="field" name="notes" defaultValue={selectedCustomer.notes ?? ""} /></label>
    </div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></Modal>;
    if (modal === "customerHistory" && customerHistory) return <Modal title={customerHistory.customer.name} subtitle="Customer profile, events, quotations, invoices & payments" wide onClose={() => setModal(null)}><div className="modal-body"><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: 14, border: "1px solid #eee8de", borderRadius: 8, background: "#fbf9f4" }}><div><div style={{ color: "#392b29", fontSize: 13, fontWeight: 600 }}>{[customerHistory.customer.mobile, customerHistory.customer.alternateMobile, customerHistory.customer.email].filter(Boolean).join(" · ") || "No contact info"}</div><div style={{ marginTop: 5, color: "#6e635c", fontSize: 12 }}>{[customerHistory.customer.city, customerHistory.customer.billingAddress, customerHistory.customer.gstin ? `GST: ${customerHistory.customer.gstin}` : ""].filter(Boolean).join(" · ") || "No address recorded"}</div></div><div style={{ display: "flex", gap: 8 }}><button className="button button-primary button-small" onClick={() => { setSelectedCustomer(customerHistory.customer); setModal("event"); }}>+ Add event</button><button className="button button-secondary button-small" onClick={() => { setSelectedCustomer(customerHistory.customer); setModal("editCustomer"); }}>Edit profile</button></div></div>
      <h3 className="panel-title" style={{ margin: "20px 0 9px" }}>Events ({customerHistory.eventHistory.length})</h3>{customerHistory.eventHistory.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Event</th><th>Date</th><th>Venue &amp; city</th><th>Guests</th><th>Status</th></tr></thead><tbody>{customerHistory.eventHistory.map((ev) => <tr key={ev.id}><td className="primary-cell">{ev.title}<br /><span className="muted-cell">{ev.eventType}</span></td><td>{formatDate(ev.eventDate)}</td><td>{[ev.venueName, ev.city].filter(Boolean).join(", ") || "—"}</td><td>{ev.guestCount ?? "—"}</td><td><StatusPill status={ev.status} /></td></tr>)}</tbody></table></div> : <div className="empty-inline">No events recorded for this customer yet.</div>}
      <h3 className="panel-title" style={{ margin: "20px 0 9px" }}>Quotations ({customerHistory.quotationHistory.length})</h3>{customerHistory.quotationHistory.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Reference</th><th>Event</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{customerHistory.quotationHistory.map((quote) => <tr key={quote.id}><td className="primary-cell">{quote.quotationNumber}</td><td>{quote.eventType || "Celebration"}</td><td>{formatDate(quote.eventDate)}</td><td>{formatCurrency(quote.totalAmount)}</td><td><StatusPill status={quote.status} /></td></tr>)}</tbody></table></div> : <div className="empty-inline">No quotations for this customer yet.</div>}
      <h3 className="panel-title" style={{ margin: "21px 0 9px" }}>Invoices ({customerHistory.invoiceHistory.length})</h3>{customerHistory.invoiceHistory.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice</th><th>Event</th><th>Date</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead><tbody>{customerHistory.invoiceHistory.map((invoice) => <tr key={invoice.id}><td className="primary-cell">{invoice.invoiceNumber}</td><td>{invoice.eventType || "Celebration"}</td><td>{formatDate(invoice.eventDate)}</td><td>{formatCurrency(invoice.totalAmount)}</td><td>{formatCurrency(invoice.balanceAmount)}</td><td><StatusPill status={Number(invoice.balanceAmount) <= 0.005 ? "paid" : Number(invoice.amountPaid) > 0 ? "partially-paid" : "unpaid"} /></td></tr>)}</tbody></table></div> : <div className="empty-inline">No invoices for this customer yet.</div>}
      <h3 className="panel-title" style={{ margin: "21px 0 9px" }}>Payment history ({customerHistory.paymentHistory.length})</h3>{customerHistory.paymentHistory.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Invoice</th><th>Type</th><th>Method</th><th>Amount</th></tr></thead><tbody>{customerHistory.paymentHistory.map((pay) => <tr key={pay.id}><td>{formatDate(pay.paymentDate)}</td><td className="primary-cell">{pay.invoiceNumber}</td><td style={{ textTransform: "capitalize" }}>{pay.type}</td><td style={{ textTransform: "capitalize" }}>{pay.method.replaceAll("_", " ")}</td><td className="primary-cell">{pay.type === "refund" ? "− " : ""}{formatCurrency(pay.amount)}</td></tr>)}</tbody></table></div> : <div className="empty-inline">No payments recorded for this customer yet.</div>}</div></Modal>;
    if (modal === "event") return <Modal title="Add an event" subtitle="Create an independent celebration for a customer." wide onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate("/api/events", "POST", getFormValues(event.currentTarget), "Event added"); if (result) setModal(null); }}><div className="modal-body"><div className="form-grid">
      <label className="form-field span-2"><span className="field-label">Customer *</span><select className="select-field" name="customerId" required defaultValue={selectedCustomer?.id ?? ""}><option value="" disabled>Choose a customer…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.city ? ` · ${c.city}` : ""}{c.mobile ? ` · ${c.mobile}` : ""}</option>)}</select></label>
      <label className="form-field"><span className="field-label">Event title *</span><input className="field" name="title" required minLength={2} placeholder="e.g. Karthik & Priya Wedding" /></label>
      <label className="form-field"><span className="field-label">Event type *</span><input className="field" name="eventType" required minLength={2} placeholder="Wedding, Birthday, Corporate…" /></label>
      <label className="form-field"><span className="field-label">Event date</span><input className="field" name="eventDate" type="date" /></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><label className="form-field"><span className="field-label">Start time</span><input className="field" name="startTime" type="time" /></label><label className="form-field"><span className="field-label">End time</span><input className="field" name="endTime" type="time" /></label></div>
      <label className="form-field"><span className="field-label">Venue name</span><input className="field" name="venueName" placeholder="Mahal, hotel or hall" /></label>
      <label className="form-field"><span className="field-label">City</span><input className="field" name="city" placeholder="Coimbatore, Karaikudi, Chennai…" /></label>
      <label className="form-field"><span className="field-label">District</span><input className="field" name="district" placeholder="e.g. Coimbatore, Sivaganga" /></label>
      <label className="form-field"><span className="field-label">State</span><input className="field" name="state" defaultValue="Tamil Nadu" placeholder="Tamil Nadu" /></label>
      <label className="form-field"><span className="field-label">PIN code</span><input className="field" name="pinCode" placeholder="641108" /></label>
      <label className="form-field span-2"><span className="field-label">Full venue address</span><textarea className="textarea-field" name="venueAddress" placeholder="Street, landmark and pin code" /></label>
      <label className="form-field"><span className="field-label">Guest count</span><input className="field" name="guestCount" type="number" min="1" step="1" placeholder="Optional" /></label>
      <label className="form-field"><span className="field-label">Event status</span><select className="select-field" name="status" defaultValue="inquiry"><option value="inquiry">Inquiry</option><option value="quoted">Quoted</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
      <label className="form-field"><span className="field-label">Event contact person</span><input className="field" name="contactName" placeholder="Optional" /></label>
      <label className="form-field"><span className="field-label">Event contact phone</span><input className="field" name="contactPhone" placeholder="Optional" /></label>
      <label className="form-field span-2"><span className="field-label">Requirements</span><textarea className="textarea-field" name="requirements" placeholder="Counter placement, timing or setup requirements" /></label>
      <label className="form-field span-2"><span className="field-label">Notes</span><textarea className="textarea-field" name="notes" placeholder="Internal notes" /></label>
    </div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy || customers.length === 0}>{busy ? "Saving…" : "Save event"}</button></div></form></Modal>;
    if (modal === "editEvent" && selectedEvent) return <Modal title="Edit event" subtitle="Update event details; existing quotation and invoice snapshots remain unchanged." wide onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate(`/api/events/${selectedEvent.id}`, "PATCH", getFormValues(event.currentTarget), "Event updated"); if (result) setModal(null); }}><div className="modal-body"><div className="form-grid">
      <label className="form-field"><span className="field-label">Event title *</span><input className="field" name="title" required minLength={2} defaultValue={selectedEvent.title} /></label>
      <label className="form-field"><span className="field-label">Event type *</span><input className="field" name="eventType" required minLength={2} defaultValue={selectedEvent.eventType} /></label>
      <label className="form-field"><span className="field-label">Event date</span><input className="field" name="eventDate" type="date" defaultValue={selectedEvent.eventDate ?? ""} /></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><label className="form-field"><span className="field-label">Start time</span><input className="field" name="startTime" type="time" defaultValue={selectedEvent.startTime ?? ""} /></label><label className="form-field"><span className="field-label">End time</span><input className="field" name="endTime" type="time" defaultValue={selectedEvent.endTime ?? ""} /></label></div>
      <label className="form-field"><span className="field-label">Venue name</span><input className="field" name="venueName" defaultValue={selectedEvent.venueName ?? ""} /></label>
      <label className="form-field"><span className="field-label">City</span><input className="field" name="city" defaultValue={selectedEvent.city ?? ""} /></label>
      <label className="form-field"><span className="field-label">District</span><input className="field" name="district" defaultValue={selectedEvent.district ?? ""} /></label>
      <label className="form-field"><span className="field-label">State</span><input className="field" name="state" defaultValue={selectedEvent.state ?? "Tamil Nadu"} /></label>
      <label className="form-field"><span className="field-label">PIN code</span><input className="field" name="pinCode" defaultValue={selectedEvent.pinCode ?? ""} /></label>
      <label className="form-field span-2"><span className="field-label">Full venue address</span><textarea className="textarea-field" name="venueAddress" defaultValue={selectedEvent.venueAddress ?? ""} /></label>
      <label className="form-field"><span className="field-label">Guest count</span><input className="field" name="guestCount" type="number" min="1" step="1" defaultValue={selectedEvent.guestCount ?? ""} /></label>
      <label className="form-field"><span className="field-label">Event status</span><select className="select-field" name="status" defaultValue={selectedEvent.status}><option value="inquiry">Inquiry</option><option value="quoted">Quoted</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
      <label className="form-field"><span className="field-label">Event contact person</span><input className="field" name="contactName" defaultValue={selectedEvent.contactName ?? ""} /></label>
      <label className="form-field"><span className="field-label">Event contact phone</span><input className="field" name="contactPhone" defaultValue={selectedEvent.contactPhone ?? ""} /></label>
      <label className="form-field span-2"><span className="field-label">Requirements</span><textarea className="textarea-field" name="requirements" defaultValue={selectedEvent.requirements ?? ""} /></label>
      <label className="form-field span-2"><span className="field-label">Notes</span><textarea className="textarea-field" name="notes" defaultValue={selectedEvent.notes ?? ""} /></label>
    </div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></Modal>;
    if (modal === "category") return <Modal title="Add a counter category" subtitle="Categories remain configurable from your workspace." onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate("/api/catalog/categories", "POST", getFormValues(event.currentTarget), "Counter category created"); if (result) setModal(null); }}><div className="modal-body"><label className="form-field"><span className="field-label">Category name *</span><input className="field" name="name" required minLength={2} placeholder="e.g. Waffle Counter" /></label><label className="form-field" style={{ display: "block", marginTop: 13 }}><span className="field-label">Description</span><textarea className="textarea-field" name="description" placeholder="A short description for your team" /></label></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>Create category</button></div></form></Modal>;
    if (modal === "editCategory" && selectedCategory) return <Modal title="Edit counter category" subtitle="Rename the counter or update its internal description." onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate(`/api/catalog/categories/${selectedCategory.id}`, "PATCH", getFormValues(event.currentTarget), "Counter category updated"); if (result) setModal(null); }}><div className="modal-body"><label className="form-field"><span className="field-label">Category name *</span><input className="field" name="name" defaultValue={selectedCategory.name} required minLength={2} /></label><label className="form-field" style={{ display: "block", marginTop: 13 }}><span className="field-label">Description</span><textarea className="textarea-field" name="description" defaultValue={selectedCategory.description ?? ""} /></label></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save counter"}</button></div></form></Modal>;
    if (modal === "editProduct" && selectedProduct) return <Modal title="Edit catalog product" subtitle="Update product details, pricing structure and option groups." wide onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const values = new FormData(event.currentTarget); const body: Record<string, unknown> = Object.fromEntries(values.entries()); body.allowCustomerCustomize = values.get("allowCustomerCustomize") === "on"; body.allowComplimentary = values.get("allowComplimentary") === "on"; body.isAvailable = values.get("isAvailable") === "on"; body.variants = parseOptionLines(values.get("variants") ?? undefined, "priceModifier"); body.brands = parseOptionLines(values.get("brands") ?? undefined, "priceModifier"); body.flavours = parseOptionLines(values.get("flavours") ?? undefined, "priceModifier"); body.ingredients = parseOptionLines(values.get("ingredients") ?? undefined, "price"); body.quantityTiers = parseTierLines(values.get("quantityTiers") ?? undefined); body.optionGroups = parseOptionGroupsText(values.get("optionGroups") ?? undefined); const result = await mutate(`/api/catalog/products/${selectedProduct.id}`, "PATCH", body, "Product details updated"); if (result) setModal(null); }}><div className="modal-body"><div className="form-grid"><label className="form-field span-2"><span className="field-label">Product name *</span><input className="field" name="name" defaultValue={selectedProduct.name} required minLength={2} /></label><label className="form-field"><span className="field-label">Client / Party rate (INR)</span><input className="field" type="number" name="basePrice" min="0" step="0.01" defaultValue={selectedProduct.basePrice} /></label><label className="form-field"><span className="field-label">Caterer rate (INR, optional)</span><input className="field" type="number" name="catererPrice" min="0" step="0.01" defaultValue={selectedProduct.catererPrice ?? ""} placeholder="Same as Client rate if blank" /></label><label className="form-field"><span className="field-label">Pricing structure</span><select className="select-field" name="pricingMode" defaultValue={selectedProduct.pricingMode}><option value="per_serving">Per serving / per person</option><option value="fixed_counter">Fixed counter fee</option><option value="bulk_package">Bulk package + overage</option><option value="tier_quantity">Tiered quantity</option><option value="composition">Composition / option groups</option><option value="custom">Custom negotiated</option><option value="fixed">Fixed price</option><option value="quantity">Quantity based</option><option value="variant">Variant based</option><option value="ingredient">Ingredient based</option></select></label><label className="form-field"><span className="field-label">Minimum qty (optional)</span><input className="field" type="number" name="minQuantity" min="0.01" step="0.01" defaultValue={selectedProduct.minQuantity ?? ""} placeholder="No forced minimum" /></label><label className="form-field"><span className="field-label">Maximum qty (optional)</span><input className="field" type="number" name="maxQuantity" min="0.01" step="0.01" defaultValue={selectedProduct.maxQuantity ?? ""} placeholder="No limit" /></label><label className="form-field"><span className="field-label">Package included qty</span><input className="field" type="number" name="defaultPackageQty" min="0.01" step="0.01" defaultValue={selectedProduct.defaultPackageQty ?? ""} placeholder="For bulk packages" /></label><label className="form-field"><span className="field-label">Overage unit rate (INR)</span><input className="field" type="number" name="overageUnitPrice" min="0" step="0.01" defaultValue={selectedProduct.overageUnitPrice ?? ""} placeholder="Extra unit rate" /></label><label className="form-field span-2"><span className="field-label">Description</span><textarea className="textarea-field" name="description" defaultValue={selectedProduct.description ?? ""} /></label><label className="form-field span-2"><span className="field-label">Option groups (composition / size / fruit picker)</span><textarea className="textarea-field" name="optionGroups" defaultValue={optionGroupsToText(selectedProduct.optionGroups)} placeholder={"Bowl Size | single | 1 | 1 :: 4-Fruit Bowl | 0, 7-Fruit Bowl | 40\nFruits | multi | 1 | 7 :: Mango | 0, Pomegranate | 0"} /></label><label className="form-field"><span className="field-label">Variants · name | price modifier</span><textarea className="textarea-field" name="variants" defaultValue={optionLines(selectedProduct.variants, "priceModifier")} /></label><label className="form-field"><span className="field-label">Brands · name | price modifier</span><textarea className="textarea-field" name="brands" defaultValue={optionLines(selectedProduct.brands, "priceModifier")} /></label><label className="form-field"><span className="field-label">Flavours · name | price modifier</span><textarea className="textarea-field" name="flavours" defaultValue={optionLines(selectedProduct.flavours, "priceModifier")} /></label><label className="form-field"><span className="field-label">Ingredients · name | price</span><textarea className="textarea-field" name="ingredients" defaultValue={optionLines(selectedProduct.ingredients, "price")} /></label><label className="form-field span-2"><span className="field-label">Quantity tiers · minimum | unit rate</span><textarea className="textarea-field" name="quantityTiers" defaultValue={quantityTierLines(selectedProduct)} placeholder={"1 | 250\n50 | 220"} /></label><label className="form-field span-2"><span className="field-label">Image URL</span><input className="field" type="url" name="imageUrl" defaultValue={selectedProduct.imageUrl ?? ""} /></label><label style={{ display: "flex", alignItems: "center", gap: 7, color: "#5b5049", fontSize: 12 }}><input type="checkbox" name="isAvailable" defaultChecked={selectedProduct.isAvailable} /> Available for quotations</label><label style={{ display: "flex", alignItems: "center", gap: 7, color: "#5b5049", fontSize: 12 }}><input type="checkbox" name="allowCustomerCustomize" defaultChecked={selectedProduct.allowCustomerCustomize} /> Customer quantity changes allowed</label><label className="form-field span-2" style={{ display: "flex", alignItems: "center", gap: 7, color: "#5b5049", fontSize: 12 }}><input type="checkbox" name="allowComplimentary" defaultChecked={selectedProduct.allowComplimentary !== false} /> Allow marking as complimentary (₹0) on quotations</label></div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save product"}</button></div></form></Modal>;
    if (modal === "product") return <Modal title="Add a catalog product" subtitle="Set default pricing structure and configurable option groups." wide onClose={() => setModal(null)}><form onSubmit={async (event) => {
      event.preventDefault(); const form = event.currentTarget; const values = new FormData(form); const body: Record<string, unknown> = Object.fromEntries(values.entries());
      body.allowCustomerCustomize = values.get("allowCustomerCustomize") === "on";
      body.allowComplimentary = values.get("allowComplimentary") === "on";
      const imageFile = values.get("imageFile");
      if (imageFile instanceof File && imageFile.size > 0) {
        try {
          const uploadForm = new FormData(); uploadForm.set("file", imageFile);
          const uploadResponse = await fetch("/api/uploads/product", { method: "POST", body: uploadForm });
          const uploadResult = await uploadResponse.json() as { url?: string; error?: string };
          if (!uploadResponse.ok || !uploadResult.url) throw new Error(uploadResult.error ?? "Image upload failed");
          body.imageUrl = uploadResult.url;
        } catch (error) {
          setToast({ message: error instanceof Error ? error.message : "Image upload failed", error: true });
          return;
        }
      }
      body.variants = parseOptionLines(values.get("variants") ?? undefined, "priceModifier");
      body.brands = parseOptionLines(values.get("brands") ?? undefined, "priceModifier");
      body.flavours = parseOptionLines(values.get("flavours") ?? undefined, "priceModifier");
      body.ingredients = parseOptionLines(values.get("ingredients") ?? undefined, "price");
      body.quantityTiers = parseTierLines(values.get("quantityTiers") ?? undefined);
      body.optionGroups = parseOptionGroupsText(values.get("optionGroups") ?? undefined);
      const result = await mutate("/api/catalog/products", "POST", body, "Product added to your catalog"); if (result) setModal(null);
    }}><div className="modal-body"><div className="form-grid">
      <label className="form-field"><span className="field-label">Product name *</span><input className="field" name="name" required minLength={2} placeholder="e.g. Fresh fruit bowl" /></label>
      <label className="form-field"><span className="field-label">Counter category *</span><select className="select-field" name="categoryId" required defaultValue=""><option value="" disabled>Choose category…</option>{(data.categories ?? []).filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="form-field"><span className="field-label">Base rate (INR) *</span><input className="field" type="number" name="basePrice" min="0" step="0.01" required defaultValue="0" /></label>
      <label className="form-field"><span className="field-label">Pricing structure</span><select className="select-field" name="pricingMode" defaultValue="per_serving"><option value="per_serving">Per serving / per person</option><option value="fixed_counter">Fixed counter fee</option><option value="bulk_package">Bulk package + overage</option><option value="tier_quantity">Tiered quantity</option><option value="composition">Composition / option groups</option><option value="custom">Custom negotiated</option><option value="fixed">Fixed price</option><option value="quantity">Quantity based</option><option value="variant">Variant based</option><option value="ingredient">Ingredient based</option></select></label>
      <label className="form-field"><span className="field-label">Unit label</span><input className="field" name="unitLabel" defaultValue="serving" placeholder="serving, cup, counter, bowl…" /></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><label className="form-field"><span className="field-label">Minimum qty (optional)</span><input className="field" type="number" name="minQuantity" min="0.01" step="0.01" placeholder="No minimum" /></label><label className="form-field"><span className="field-label">Maximum qty (optional)</span><input className="field" type="number" name="maxQuantity" min="0.01" step="0.01" placeholder="No limit" /></label></div>
      <label className="form-field"><span className="field-label">Package included qty (for bulk package)</span><input className="field" type="number" name="defaultPackageQty" min="0.01" step="0.01" placeholder="e.g. 500" /></label>
      <label className="form-field"><span className="field-label">Overage unit rate (INR)</span><input className="field" type="number" name="overageUnitPrice" min="0" step="0.01" placeholder="Extra unit rate" /></label>
      <label className="form-field span-2"><span className="field-label">Option groups (composition / size / fruit picker)</span><textarea className="textarea-field" name="optionGroups" placeholder={"Bowl Size | single | 1 | 1 :: 4-Fruit Bowl | 0, 7-Fruit Bowl | 40\nFruits | multi | 1 | 7 :: Mango | 0, Pomegranate | 0"} /><span className="field-help">Format: Group | single/multi | min | max :: Option | priceDelta, Option 2 | priceDelta</span></label>
      <label className="form-field span-2"><span className="field-label">Quantity price tiers <span className="field-help" style={{ display: "inline" }}> · optional, applies to tiered quantity pricing</span></span><textarea className="textarea-field" name="quantityTiers" placeholder={"1 | 250\n50 | 220\n100 | 195"} /><span className="field-help">One threshold per line: minimum quantity | unit rate (INR).</span></label>
      <label className="form-field span-2"><span className="field-label">Product description</span><textarea className="textarea-field" name="description" placeholder="What’s included?" /></label>
      <label className="form-field"><span className="field-label">Variants · one per line</span><textarea className="textarea-field" name="variants" placeholder={"Small | 0\nLarge | 75"} /></label>
      <label className="form-field"><span className="field-label">Brands · one per line</span><textarea className="textarea-field" name="brands" placeholder={"Brand name | 0"} /></label>
      <label className="form-field"><span className="field-label">Flavours · one per line</span><textarea className="textarea-field" name="flavours" placeholder={"Vanilla | 0\nChocolate | 25"} /></label>
      <label className="form-field"><span className="field-label">Ingredients · one per line</span><textarea className="textarea-field" name="ingredients" placeholder={"Mango | 35\nPomegranate | 25"} /></label>
      <label className="form-field"><span className="field-label">Upload product image</span><input className="field" name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" /><span className="field-help">JPEG, PNG or WebP · up to 5 MB</span></label>
      <label className="form-field"><span className="field-label">Or use an image URL</span><input className="field" name="imageUrl" type="url" placeholder="https://…" /></label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#5b5049", fontSize: 12 }}><input type="checkbox" name="allowCustomerCustomize" /> Allow customer quantity changes</label>
      <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#5b5049", fontSize: 12 }}><input type="checkbox" name="allowComplimentary" defaultChecked /> Allow complimentary (₹0) on quotations</label>
    </div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy || !(data.categories ?? []).some((category) => category.isActive)}>{busy ? "Saving…" : "Save product"}</button></div></form></Modal>;
    if (modal === "quotation") return <Modal title={quoteInitialDraft?.parentQuotationId ? "Create supplementary change-order quotation" : "Create a quotation"} subtitle="Select the customer, event and treats to prepare a live-priced proposal." wide onClose={() => setModal(null)}><QuoteBuilder customers={customers as QuoteCustomer[]} events={eventsList as QuoteEvent[]} initialCustomerId={quotePresetCustomerId} initialEventId={quotePresetEventId} initialDraft={quoteInitialDraft} products={products as QuoteProduct[]} taxDefault={Number(data.profile?.taxRate ?? 0)} gstRegistered={Boolean(data.profile?.gstRegistered)} operatingCity={data.profile?.operatingCity ?? "Coimbatore"} operatingState={data.profile?.operatingState ?? "Tamil Nadu"} onSubmit={(payload) => void createQuote(payload)} saving={busy} /></Modal>;
    if (modal === "reviseQuotation" && quoteInitialDraft?.quotationId) return <Modal title={`Revise ${quoteInitialDraft.quotationNumber} (Current: Rev ${quoteInitialDraft.revisionNumber ?? 1})`} subtitle="Add/remove counters, adjust rates, or mark complimentary items. Previous revisions are preserved." wide onClose={() => setModal(null)}><QuoteBuilder customers={customers as QuoteCustomer[]} events={eventsList as QuoteEvent[]} initialDraft={quoteInitialDraft} products={products as QuoteProduct[]} taxDefault={Number(data.profile?.taxRate ?? 0)} gstRegistered={Boolean(data.profile?.gstRegistered)} operatingCity={data.profile?.operatingCity ?? "Coimbatore"} operatingState={data.profile?.operatingState ?? "Tamil Nadu"} onSubmit={async (payload) => { const result = await mutate(`/api/quotations/${quoteInitialDraft.quotationId}/revise`, "POST", payload, `Saved Revision ${(quoteInitialDraft.revisionNumber ?? 1) + 1}`); if (result) setModal(null); }} saving={busy} /></Modal>;
    if (modal === "quotationRevisions" && revisionHistory) return <Modal title={`Revision history · ${revisionHistory.quotation.quotationNumber}`} subtitle="Audit trail and line-by-line comparison across revisions." wide onClose={() => setModal(null)}><div className="modal-body" style={{ display: "grid", gap: 14 }}>{revisionHistory.revisions.map((rev) => <div key={rev.id} style={{ padding: 14, border: "1px solid #eee8de", borderRadius: 8, background: "#fffefa" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><div><strong style={{ color: "#392b29", fontSize: 14 }}>Revision {rev.revisionNumber}</strong> <span className="muted-cell" style={{ marginLeft: 6 }}>{rev.changedByName || "Customer / System"} · {formatDate(rev.createdAt)}</span></div><strong style={{ color: "#55222e", fontSize: 14 }}>{rev.diff.totalBefore ? `${formatCurrency(rev.diff.totalBefore)} → ` : ""}{formatCurrency(rev.diff.totalAfter)}</strong></div>{rev.revisionReason ? <p style={{ margin: "6px 0 0", color: "#5b5049", fontSize: 13 }}><strong>Reason:</strong> {rev.revisionReason}</p> : rev.changeSummary ? <p style={{ margin: "6px 0 0", color: "#7b7068", fontSize: 12 }}>{rev.changeSummary}</p> : null}<div style={{ marginTop: 8, display: "grid", gap: 4, fontSize: 12 }}>{rev.diff.added.map((a, i) => <div key={`a-${i}`} style={{ color: "#4e6f52" }}>+ Added: {a.productName} ({a.isComplimentary ? "Complimentary · ₹0" : formatCurrency(a.lineTotal)})</div>)}{rev.diff.removed.map((r, i) => <div key={`r-${i}`} style={{ color: "#a35452" }}>− Removed: {r.productName} ({formatCurrency(r.lineTotal)})</div>)}{rev.diff.changed.map((c, i) => <div key={`c-${i}`} style={{ color: "#8d6735" }}>~ Updated: {c.productName} ({c.before} → {c.after})</div>)}</div></div>)}</div></Modal>;
    if (modal === "payment") {
      const refundablePayments = (data.payments ?? []).filter((payment) => payment.invoiceId === paymentInvoiceId && payment.type === "payment");
      return <Modal title="Record a payment" subtitle="A shareable receipt will be created once the transaction is saved." onClose={() => setModal(null)}><form onSubmit={async (event) => {
        event.preventDefault();
        const payload = { ...getFormValues(event.currentTarget), idempotencyKey: paymentIdempotencyKey };
        const result = await mutate<{ receiptUrl?: string; payment?: { id: string } }>("/api/payments", "POST", payload, "Payment recorded and receipt generated");
        if (result) {
          if (result.receiptUrl && result.payment?.id) cacheShareUrl(`receipt:${result.payment.id}`, result.receiptUrl);
          setModal(null);
          if (result.receiptUrl) window.open(result.receiptUrl, "_blank", "noopener,noreferrer");
        }
      }}><div className="modal-body"><div className="form-grid">
        <label className="form-field span-2"><span className="field-label">Invoice *</span><select className="select-field" name="invoiceId" required value={paymentInvoiceId} onChange={(event) => setPaymentInvoiceId(event.target.value)}><option value="" disabled>Choose an invoice…</option>{(data.invoices ?? []).filter((invoice) => invoice.status !== "void").map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · {invoice.customerName} · balance {formatCurrency(invoice.balanceAmount)}</option>)}</select></label>
        <label className="form-field"><span className="field-label">Transaction type</span><select className="select-field" name="type" value={paymentType} onChange={(event) => setPaymentType(event.target.value === "refund" ? "refund" : "payment")}><option value="payment">Payment received</option><option value="refund">Refund issued</option></select></label>
        <label className="form-field"><span className="field-label">Amount (INR) *</span><input className="field" type="number" name="amount" min="0.01" step="0.01" required /></label>
        {paymentType === "refund" ? <label className="form-field span-2"><span className="field-label">Original payment to refund *</span><select className="select-field" name="parentPaymentId" required defaultValue=""><option value="" disabled>{paymentInvoiceId ? (refundablePayments.length ? "Choose original payment…" : "No payments recorded for this invoice") : "Select an invoice first…"}</option>{refundablePayments.map((payment) => <option key={payment.id} value={payment.id}>{formatDate(payment.paymentDate)} · {payment.method.replaceAll("_", " ")} · {formatCurrency(payment.amount)}{payment.transactionReference ? ` (${payment.transactionReference})` : ""}</option>)}</select></label> : null}
        <label className="form-field"><span className="field-label">Payment date *</span><input className="field" type="date" name="paymentDate" defaultValue={todayString()} required /></label>
        <label className="form-field"><span className="field-label">Method</span><select className="select-field" name="method" defaultValue="cash"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="online">Online</option><option value="cheque">Cheque</option><option value="other">Other</option></select></label>
        <label className="form-field span-2"><span className="field-label">Transaction reference</span><input className="field" name="transactionReference" placeholder="UPI / bank reference (optional)" /></label>
        <label className="form-field span-2"><span className="field-label">Payment notes</span><textarea className="textarea-field" name="notes" placeholder="Advance, final payment, refund reason…" /></label>
      </div>{(data.invoices ?? []).length === 0 ? <p className="field-help" style={{ marginTop: 12 }}>Create an invoice before recording a payment.</p> : null}</div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy || !(data.invoices ?? []).length || (paymentType === "refund" && refundablePayments.length === 0)}>{busy ? "Recording…" : "Save payment"}</button></div></form></Modal>;
    }
    if (modal === "team") return <Modal title="Add a team member" subtitle="Create a role-based account for your workspace." onClose={() => setModal(null)}><form onSubmit={async (event) => { event.preventDefault(); const result = await mutate("/api/team", "POST", getFormValues(event.currentTarget), "Team member added"); if (result) setModal(null); }}><div className="modal-body"><div className="form-grid"><label className="form-field span-2"><span className="field-label">Full name *</span><input className="field" name="name" required minLength={2} /></label><label className="form-field span-2"><span className="field-label">Email address *</span><input className="field" name="email" type="email" required /></label><label className="form-field span-2"><span className="field-label">Temporary password *</span><input className="field" name="password" type="password" minLength={12} required placeholder="At least 12 characters" /><span className="field-help">Share this securely with the team member.</span></label><label className="form-field span-2"><span className="field-label">Role</span><select className="select-field" name="role" defaultValue="staff"><option value="staff">Staff · customers, quotations, billing</option><option value="administrator">Administrator · full access</option></select></label></div></div><div className="modal-footer"><button className="button button-secondary" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Creating…" : "Create account"}</button></div></form></Modal>;
    return null;
  }

  let content: ReactNode;
  switch (section) {
    case "dashboard": content = renderDashboard(); break;
    case "customers": content = renderCustomers(); break;
    case "events": content = renderEvents(); break;
    case "catalog": content = renderCatalog(); break;
    case "price-list": return <PriceListEditor role={role} />;
    case "quotations": content = renderQuotations(); break;
    case "invoices": content = renderInvoices(); break;
    case "payments": content = renderPayments(); break;
    case "reports": content = renderReports(); break;
    case "team": content = renderTeam(); break;
    case "settings": content = renderSettings(); break;
  }

  return <>
    {loading && !Object.keys(data).length ? <><Heading eyebrow={meta.eyebrow} title={meta.title} subtitle="Loading your Royal Treats workspace…" /><section className="panel"><div className="empty-inline">Connecting to your records…</div></section></> : content}
    {loadError ? <div className="toast error" role="alert"><Icon name="alert" size={15} />{loadError}<button className="icon-button" onClick={() => void refresh()} aria-label="Retry"><Icon name="refresh" size={13} /></button></div> : null}
    {modal ? renderModal() : null}
    {previewTarget ? (
      <DocumentPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onShareLink={() =>
          void resolveAndShareDocument({
            kind: previewTarget.kind,
            id: previewTarget.id,
            number: previewTarget.number,
            channel: "share",
            subject: `Royal Treats ${previewTarget.kind} ${previewTarget.number}`,
            customerEmail: previewTarget.customerEmail,
            customerWhatsapp: previewTarget.customerWhatsapp,
          })
        }
        onCopyLink={() =>
          void resolveAndShareDocument({
            kind: previewTarget.kind,
            id: previewTarget.id,
            number: previewTarget.number,
            channel: "copy",
            subject: `Royal Treats ${previewTarget.kind} ${previewTarget.number}`,
            customerEmail: previewTarget.customerEmail,
            customerWhatsapp: previewTarget.customerWhatsapp,
          })
        }
        onToast={(message, isErr) => setToast({ message, error: isErr })}
      />
    ) : null}
    {rotatePrompt ? (
      <Modal
        title="Active customer link already exists"
        subtitle={`A secure link for ${rotatePrompt.number} is already active. Only its SHA-256 hash is stored, so the previous URL cannot be recovered from the server.`}
        onClose={() => setRotatePrompt(null)}
      >
        <div className="modal-body">
          <p style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.6, margin: 0 }}>
            To protect your customer&apos;s existing link, it was <strong>not</strong> replaced automatically. You can share the PDF file directly without changing the link, or explicitly generate a new link (which will invalidate the previous link).
          </p>
        </div>
        <div className="modal-footer">
          <button className="button button-secondary" type="button" onClick={() => setRotatePrompt(null)}>
            Cancel
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              const target = rotatePrompt;
              setRotatePrompt(null);
              void shareDocumentPdf(target.kind, target.id, target.number);
            }}
          >
            <Icon name="send" size={13} /> Share PDF instead
          </button>
          <button
            className="button button-primary"
            type="button"
            onClick={() => {
              const target = rotatePrompt;
              setRotatePrompt(null);
              void resolveAndShareDocument({ ...target, rotate: true });
            }}
          >
            Generate new link
          </button>
        </div>
      </Modal>
    ) : null}
    {toast ? <div className={`toast ${toast.error ? "error" : "success"}`} role="status"><Icon name={toast.error ? "alert" : "check"} size={14} />{toast.message}</div> : null}
  </>;
}
