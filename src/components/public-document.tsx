"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { DocumentItems, type DocumentItemRow } from "@/components/document-items";
import { Icon } from "@/components/icons";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  calculateLineTotalPaise,
  formatInrFromPaise,
  parsePaise,
  parseQuantityHundredths,
  parseTaxRateMilliPercent,
} from "@/lib/money";
import { calculateQuotationTotalsPaise } from "@/lib/pricing";
import { copyTextToClipboard, downloadPdfFromUrl, shareDocumentLink, sharePdfFile } from "@/lib/share";
import { TRANSPORT_CATEGORY_LABELS, TRANSPORT_EXPENSE_FIELDS, type TransportCategory } from "@/lib/transport";

type PublicLine = {
  id?: string;
  categoryName: string;
  productName: string;
  productDescription?: string | null;
  configuration: Record<string, unknown>;
  pricingMode?: string | null;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  isComplimentary?: boolean;
  complimentaryReason?: string | null;
  packageIncludedQty?: string | null;
  allowCustomerCustomize?: boolean;
};

type PublicDoc = {
  quotationNumber?: string;
  invoiceNumber?: string;
  status: string;
  revisionNumber?: number;
  customerName: string;
  customerMobile?: string | null;
  customerEmail?: string | null;
  customerBillingAddress?: string | null;
  eventTitle?: string | null;
  eventType: string | null;
  eventDate: string | null;
  tamilDateDisplay?: string | null;
  eventStartTime?: string | null;
  eventEndTime?: string | null;
  eventVenue: string | null;
  eventVenueAddress?: string | null;
  eventCity?: string | null;
  eventDistrict?: string | null;
  eventState?: string | null;
  eventPinCode?: string | null;
  guestCount?: number | null;
  eventContactName?: string | null;
  eventContactPhone?: string | null;
  transportCategory?: string | null;
  transportIncluded?: boolean;
  transportCharge?: string | null;
  transportDistanceKm?: number | null;
  transportDescription?: string | null;
  transportExpenses?: Record<string, unknown> | null;
  isGstApplied?: boolean;
  businessGstin?: string | null;
  subtotal: string;
  additionalCharges: string;
  discount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
  amountPaid?: string;
  balanceAmount?: string;
  notes: string | null;
  terms: string | null;
  createdAt?: string | null;
  tokenExpiresAt?: string | null;
  customerRequirements?: string | null;
  allowCustomerEdits?: boolean;
};

type PublicPayment = { paymentDate: string; amount: string; method: string; type: string };
type PublicReceipt = {
  receiptNumber: string;
  amount: string;
  method: string;
  paymentDate: string;
  transactionReference: string | null;
  invoiceNumber: string;
  customerName: string;
  balanceAmount: string;
};
type BusinessProfile = {
  name?: string;
  slogan?: string;
  proprietorName?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  upiId?: string;
  bankDetails?: string;
};
type Payload = {
  quotation?: PublicDoc;
  invoice?: PublicDoc;
  items?: PublicLine[];
  payments?: PublicPayment[];
  receipt?: PublicReceipt;
  business?: BusinessProfile | null;
};

function optionSummary(config: Record<string, unknown>) {
  const parts: string[] = [];
  for (const key of ["variant", "brand", "flavour"]) {
    const val = config[key];
    if (val && typeof val === "object" && "name" in val && typeof val.name === "string") {
      parts.push(`${key}: ${val.name}`);
    }
  }
  if (Array.isArray(config.selectedOptions) && config.selectedOptions.length) {
    parts.push(
      config.selectedOptions
        .map((i) => (i && typeof i === "object" && "name" in i ? String(i.name) : ""))
        .filter(Boolean)
        .join(", "),
    );
  }
  if (Array.isArray(config.ingredients) && config.ingredients.length) {
    parts.push(
      `Toppings: ${config.ingredients
        .map((i) => (i && typeof i === "object" && "name" in i ? String(i.name) : ""))
        .filter(Boolean)
        .join(", ")}`,
    );
  }
  return parts.join(" · ");
}

function statusClass(status: string) {
  if (status === "approved" || status === "paid") return "status-pill status-approved";
  if (status === "rejected" || status === "void" || status === "expired") return "status-pill status-rejected";
  if (status === "converted") return "status-pill status-converted";
  return "status-pill status-sent";
}

export function PublicDocument({ kind, token }: { kind: "quotation" | "invoice" | "receipt"; token: string }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [initialQuantities, setInitialQuantities] = useState<Record<string, string>>({});
  const [requirements, setRequirements] = useState("");
  const [decisionModal, setDecisionModal] = useState<"approve" | "reject" | "discuss" | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [staleRevision, setStaleRevision] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/${kind}s/${token}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Document not found");
        return json as Payload;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        setRequirements(json.quotation?.customerRequirements ?? "");
        const nextQty: Record<string, string> = {};
        for (const item of json.items ?? []) {
          if (item.id) nextQty[item.id] = String(item.quantity);
        }
        setQuantities(nextQty);
        setInitialQuantities(nextQty);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : "Unable to load document"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [kind, token]);

  const quote = data?.quotation;
  const invoice = data?.invoice;
  const doc = quote ?? invoice;
  const lines = useMemo(() => data?.items ?? [], [data?.items]);
  const isQuote = kind === "quotation";
  const business = data?.business ?? {};

  const previewTotals = useMemo(() => {
    if (!quote) return null;
    if (!quote.allowCustomerEdits) {
      return {
        subtotalText: formatCurrency(quote.subtotal),
        totalText: formatCurrency(quote.totalAmount),
      };
    }
    try {
      const lineTotalsPaise = lines.map((line) => {
        const qtyInput = quantities[line.id ?? ""] ?? line.quantity;
        const qtyHundredths = parseQuantityHundredths(qtyInput, `Quantity for ${line.productName}`);
        const unitPricePaise = parsePaise(line.unitPrice, `Unit price for ${line.productName}`);
        return calculateLineTotalPaise(qtyHundredths, unitPricePaise);
      });
      const totals = calculateQuotationTotalsPaise({
        lineTotalsPaise,
        transportChargePaise: parsePaise(quote.transportCharge ?? "0", "Transport charge"),
        additionalChargesPaise: parsePaise(quote.additionalCharges, "Additional charges"),
        discountPaise: parsePaise(quote.discount, "Discount"),
        taxRateMilliPercent: parseTaxRateMilliPercent(quote.taxRate, "Tax rate"),
      });
      return {
        subtotalText: formatInrFromPaise(totals.subtotalPaise),
        totalText: formatInrFromPaise(totals.totalAmountPaise),
      };
    } catch {
      return {
        subtotalText: formatCurrency(quote.subtotal),
        totalText: formatCurrency(quote.totalAmount),
      };
    }
  }, [quote, lines, quantities]);

  function formatLinePreview(line: PublicLine): string {
    if (!quote?.allowCustomerEdits || !line.allowCustomerCustomize || quote.status !== "sent") {
      return formatCurrency(line.lineTotal);
    }
    try {
      const qtyHundredths = parseQuantityHundredths(
        quantities[line.id ?? ""] ?? line.quantity,
        `Quantity for ${line.productName}`,
      );
      const unitPricePaise = parsePaise(line.unitPrice, `Unit price for ${line.productName}`);
      return formatInrFromPaise(calculateLineTotalPaise(qtyHundredths, unitPricePaise));
    } catch {
      return formatCurrency(line.lineTotal);
    }
  }

  async function decide(decision: "approve" | "reject" | "customize", messageOverride?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    setStaleRevision(false);
    try {
      const changedItems =
        decision === "customize" && quote?.allowCustomerEdits
          ? Object.entries(quantities)
              .filter(([id, qty]) => initialQuantities[id] !== qty)
              .map(([id, quantity]) => ({ id, quantity }))
          : [];

      const payload: Record<string, unknown> = {
        decision,
        expectedRevisionNumber: quote?.revisionNumber,
      };
      if (decision === "reject") {
        const reasonText = (messageOverride ?? "").trim();
        if (reasonText) payload.requirements = reasonText;
      } else if (decision === "customize") {
        payload.requirements = (messageOverride ?? requirements).trim();
        if (changedItems.length > 0) payload.items = changedItems;
      }

      const response = await fetch(`/api/${kind}s/${token}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        code?: string;
        status?: string;
        subtotal?: string;
        taxAmount?: string;
        totalAmount?: string;
        revisionNumber?: number;
        customerRequirements?: string | null;
        items?: PublicLine[];
        message?: string;
      };
      if (!response.ok) {
        if (json.code === "STALE_REVISION") setStaleRevision(true);
        throw new Error(json.error || "Unable to update quotation");
      }

      setData((current) => {
        if (!current) return current;
        const nextQuote = current.quotation
          ? {
              ...current.quotation,
              status: json.status ?? current.quotation.status,
              subtotal: json.subtotal ?? current.quotation.subtotal,
              taxAmount: json.taxAmount ?? current.quotation.taxAmount,
              totalAmount: json.totalAmount ?? current.quotation.totalAmount,
              revisionNumber: json.revisionNumber ?? current.quotation.revisionNumber,
              customerRequirements:
                json.customerRequirements !== undefined
                  ? json.customerRequirements
                  : current.quotation.customerRequirements,
            }
          : current.quotation;
        return {
          ...current,
          quotation: nextQuote,
          items: json.items ?? current.items,
        };
      });

      if (json.items) {
        const syncedQty: Record<string, string> = {};
        for (const item of json.items) {
          if (item.id) syncedQty[item.id] = String(item.quantity);
        }
        setQuantities(syncedQty);
        setInitialQuantities(syncedQty);
      }

      setDecisionModal(null);
      setNotice(
        json.message ||
          (decision === "approve"
            ? "Thank you. Your quotation is approved."
            : decision === "reject"
              ? "Your response has been recorded."
              : "Your change request / message has been sent to Royal Treats."),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update quotation");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="portal-page">
        <div className="portal-state">
          <p>Preparing your document…</p>
        </div>
      </main>
    );
  }
  if (error && !data) {
    return (
      <main className="portal-page">
        <div className="portal-brand">
          <BrandMark compact />
        </div>
        <div className="portal-state">
          <div className="empty-state-icon">
            <Icon name="alert" />
          </div>
          <h1>Link unavailable</h1>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  if (kind === "receipt" && data?.receipt) {
    const receipt = data.receipt;
    return (
      <main className="portal-page">
        <div className="portal-brand">
          <BrandMark compact />
        </div>
        <article className="portal-document" style={{ maxWidth: 640 }}>
          <div className="rt-public-banner">
            <div>
              <p className="rt-public-eyebrow">PAYMENT RECEIPT · {receipt.receiptNumber}</p>
              <h1>Thank you for your payment</h1>
              <p className="rt-public-sub">
                Received from {receipt.customerName} towards {receipt.invoiceNumber}
              </p>
            </div>
            <span className="status-pill status-approved">Received</span>
          </div>
          <div className="portal-meta-grid" style={{ marginTop: 22 }}>
            <div>
              <span className="portal-meta-label">Amount received</span>
              <span className="portal-meta-value" style={{ fontSize: 18, fontWeight: 700, color: "#550F1E" }}>
                {formatCurrency(receipt.amount)}
              </span>
            </div>
            <div>
              <span className="portal-meta-label">Date &amp; Method</span>
              <span className="portal-meta-value" style={{ textTransform: "capitalize" }}>
                {formatDate(receipt.paymentDate)} · {receipt.method.replaceAll("_", " ")}
              </span>
            </div>
            <div>
              <span className="portal-meta-label">Remaining balance</span>
              <span className="portal-meta-value" style={{ fontWeight: 600 }}>
                {formatCurrency(receipt.balanceAmount)}
              </span>
            </div>
          </div>
          {receipt.transactionReference ? (
            <p className="portal-message">Reference: {receipt.transactionReference}</p>
          ) : null}
          <div className="portal-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const res = await downloadPdfFromUrl(
                  `/api/receipts/${token}/pdf?download=1`,
                  `Royal-Treats-Receipt-${receipt.receiptNumber}.pdf`,
                );
                setBusy(false);
                if (!res.ok) setError(res.error || "Unable to download PDF");
              }}
            >
              <Icon name="download" size={14} /> Download PDF
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const res = await sharePdfFile({
                  pdfUrl: `/api/receipts/${token}/pdf?download=1`,
                  filename: `Royal-Treats-Receipt-${receipt.receiptNumber}.pdf`,
                  title: `Royal Treats Receipt ${receipt.receiptNumber}`,
                  text: `Payment receipt ${receipt.receiptNumber} for ${receipt.invoiceNumber}.`,
                });
                setBusy(false);
                if (res.status === "shared") setNotice("Receipt PDF shared.");
                else if (res.status === "downloaded") setNotice("Receipt PDF downloaded.");
                else if (res.status === "error") setError(res.message);
              }}
            >
              <Icon name="send" size={14} /> Share PDF
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={async () => {
                const res = await shareDocumentLink({
                  url: window.location.href,
                  title: `Royal Treats Receipt ${receipt.receiptNumber}`,
                  text: `View your Royal Treats payment receipt ${receipt.receiptNumber}:`,
                });
                if (res.status === "shared") setNotice("Receipt link shared.");
                else if (res.status === "copied") setNotice("Receipt link copied to clipboard.");
                else if (res.status === "error") setError(res.message);
              }}
            >
              <Icon name="copy" size={14} /> Share / Copy Link
            </button>
            <button type="button" className="button button-quiet" onClick={() => window.print()}>
              <Icon name="printer" size={14} /> Print
            </button>
          </div>
          {notice ? (
            <div className="portal-notice" role="status" style={{ marginTop: 12 }}>
              {notice}
            </div>
          ) : null}
          {error ? (
            <div className="login-error" role="alert" style={{ marginTop: 12 }}>
              {error}
            </div>
          ) : null}
        </article>
        <p className="rt-portal-footer">
          Royal Treats · Treats for Every Celebration ·{" "}
          <a href="https://royaltreats.in.net/" target="_blank" rel="noreferrer">
            https://royaltreats.in.net/
          </a>
        </p>
      </main>
    );
  }

  if (!doc) return null;
  const documentNumber = quote?.quotationNumber ?? invoice?.invoiceNumber ?? "";
  const pdfUrl = isQuote ? `/api/quotations/${token}/pdf` : `/api/invoices/${token}/pdf`;
  const canRespond = quote?.status === "sent";
  const payable = invoice?.status === "issued";
  const isGst = Boolean(doc.isGstApplied) || Number(doc.taxAmount ?? 0) > 0;
  const transportChargeNum = Number(doc.transportCharge ?? 0);
  const hasTransport = Boolean(doc.transportIncluded) || transportChargeNum > 0 || Boolean(doc.transportCategory);
  const catKey = (doc.transportCategory || "local") as TransportCategory;
  const catLabel = TRANSPORT_CATEGORY_LABELS[catKey] || doc.transportCategory || "Local";
  const locationParts = [
    doc.eventCity,
    doc.eventDistrict && doc.eventDistrict !== doc.eventCity ? `${doc.eventDistrict} Dist.` : "",
    doc.eventState,
    doc.eventPinCode ? `PIN ${doc.eventPinCode}` : "",
  ].filter(Boolean);
  const expenseItems =
    doc.transportExpenses && typeof doc.transportExpenses === "object"
      ? TRANSPORT_EXPENSE_FIELDS.filter(
          (f) => doc.transportExpenses?.[f.key] !== undefined && Number(doc.transportExpenses[f.key]) > 0,
        )
      : [];

  return (
    <main className="portal-page">
      <div className="portal-brand">
        <BrandMark
          proprietorName={business.proprietorName || "S. Ganesan"}
          tagline={business.slogan || "Treats for Every Celebration"}
        />
        <div className="rt-portal-contact">
          <div>{business.address || "Kanuvai, Coimbatore - 641108"}</div>
          <div>
            {business.phone || "9486384911, 9080220839, 7904100277"} ·{" "}
            {business.email || "royaltreats.booking@gmail.com"}
          </div>
          <div>
            <a href={business.website || "https://royaltreats.in.net/"} target="_blank" rel="noreferrer">
              {business.website || "https://royaltreats.in.net/"}
            </a>
          </div>
        </div>
      </div>

      <article className="portal-document">
        <div className="rt-public-banner">
          <div>
            <p className="rt-public-eyebrow">
              {isQuote ? "QUOTATION" : isGst ? "TAX INVOICE" : "INVOICE"} · {documentNumber}
              {isQuote && quote?.revisionNumber && quote.revisionNumber > 1 ? ` · Rev #${quote.revisionNumber}` : ""}
            </p>
            <h1>{doc.eventTitle || (isQuote ? "Celebration Proposal" : "Celebration Invoice")}</h1>
            <p className="rt-public-sub">
              Prepared for <strong>{doc.customerName}</strong>
              {doc.customerMobile ? ` · ${doc.customerMobile}` : ""}
              {isGst && doc.businessGstin ? ` · GSTIN: ${doc.businessGstin}` : ""}
            </p>
            {(doc.createdAt || (isQuote && doc.tokenExpiresAt)) ? (
              <p className="rt-public-sub" style={{ marginTop: 4, fontSize: 12, opacity: 0.9 }}>
                {doc.createdAt ? `Issued: ${formatDate(doc.createdAt)}` : ""}
                {doc.createdAt && isQuote && doc.tokenExpiresAt ? " · " : ""}
                {isQuote && doc.tokenExpiresAt ? `Valid until: ${formatDate(doc.tokenExpiresAt)}` : ""}
              </p>
            ) : null}
          </div>
          <span className={statusClass(doc.status)}>{doc.status.replaceAll("_", " ")}</span>
        </div>

        <div className="rt-doc-info-grid">
          <div className="rt-doc-info-card">
            <span className="portal-meta-label">Customer Details</span>
            <p className="rt-doc-info-title">{doc.customerName}</p>
            {doc.customerMobile ? <p className="portal-meta-value">Mobile: {doc.customerMobile}</p> : null}
            {doc.customerEmail ? <p className="portal-meta-value">Email: {doc.customerEmail}</p> : null}
            {doc.customerBillingAddress ? (
              <p className="portal-meta-value">{doc.customerBillingAddress}</p>
            ) : null}
          </div>
          <div className="rt-doc-info-card">
            <span className="portal-meta-label">Event &amp; Venue</span>
            <p className="rt-doc-info-title">
              {doc.eventType || "Celebration"}
              {doc.guestCount ? ` · ${doc.guestCount} guests` : ""}
            </p>
            <p className="portal-meta-value">
              Date: {formatDate(doc.eventDate)}
              {doc.eventStartTime || doc.eventEndTime
                ? ` (${[doc.eventStartTime, doc.eventEndTime].filter(Boolean).join(" – ")})`
                : ""}
            </p>
            {doc.tamilDateDisplay ? (
              <p className="portal-meta-value">Tamil Date: {doc.tamilDateDisplay}</p>
            ) : null}
            {doc.eventVenue ? <p className="portal-meta-value">Venue: {doc.eventVenue}</p> : null}
            {doc.eventVenueAddress ? <p className="portal-meta-value">{doc.eventVenueAddress}</p> : null}
            {locationParts.length > 0 ? <p className="portal-meta-value">{locationParts.join(", ")}</p> : null}
            {doc.eventContactName ? (
              <p className="portal-meta-value">
                Event Contact: {doc.eventContactName}
                {doc.eventContactPhone ? ` (${doc.eventContactPhone})` : ""}
              </p>
            ) : null}
          </div>
        </div>

        <DocumentItems
          items={lines as DocumentItemRow[]}
          editable={Boolean(quote?.allowCustomerEdits && canRespond)}
          quantities={quantities}
          onQuantityChange={(itemId, nextValue) =>
            setQuantities((current) => ({ ...current, [itemId]: nextValue }))
          }
          formatLineAmount={formatLinePreview}
        />

        {hasTransport ? (
          <div className="rt-transport-card">
            <div>
              <span className="portal-meta-label">Transport &amp; Logistics</span>
              <p className="rt-doc-info-title">
                {catLabel}
                {doc.transportDistanceKm ? ` · ${doc.transportDistanceKm} km` : ""}
              </p>
              {doc.transportDescription ? <p className="portal-meta-value">{doc.transportDescription}</p> : null}
              {expenseItems.length > 0 ? (
                <div className="rt-expense-chips">
                  {expenseItems.map((f) => (
                    <span key={f.key} className="rt-expense-chip">
                      {f.label}: {formatCurrency(String(doc.transportExpenses?.[f.key] ?? 0))}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <strong className="rt-transport-amount">
              {transportChargeNum > 0 ? formatCurrency(transportChargeNum) : "₹0.00 (Included)"}
            </strong>
          </div>
        ) : null}

        <div className="portal-total">
          <div className="rt-summary-box">
            <div className="rt-summary-row">
              <span>Counters &amp; Treats Subtotal</span>
              <span>
                {isQuote && quote?.allowCustomerEdits && canRespond && previewTotals
                  ? previewTotals.subtotalText
                  : formatCurrency(doc.subtotal)}
              </span>
            </div>
            {hasTransport ? (
              <div className="rt-summary-row">
                <span>Transport Charges</span>
                <span>{transportChargeNum > 0 ? formatCurrency(transportChargeNum) : "₹0.00"}</span>
              </div>
            ) : null}
            {Number(doc.additionalCharges) > 0 ? (
              <div className="rt-summary-row">
                <span>Additional Setup / Charges</span>
                <span>{formatCurrency(doc.additionalCharges)}</span>
              </div>
            ) : null}
            {Number(doc.discount) > 0 ? (
              <div className="rt-summary-row">
                <span>Discount</span>
                <span>− {formatCurrency(doc.discount)}</span>
              </div>
            ) : null}
            {isGst ? (
              <div className="rt-summary-row">
                <span>GST ({Number(doc.taxRate)}%)</span>
                <span>{formatCurrency(doc.taxAmount)}</span>
              </div>
            ) : null}
            <div className="rt-summary-total">
              <span>{isQuote ? "Quotation Total" : "Invoice Total"}</span>
              <strong>
                {isQuote && quote?.allowCustomerEdits && canRespond && previewTotals
                  ? previewTotals.totalText
                  : formatCurrency(doc.totalAmount)}
              </strong>
            </div>
            {invoice ? (
              <>
                <div className="rt-summary-row" style={{ marginTop: 10 }}>
                  <span>Payments Received</span>
                  <span style={{ color: "#2E7D32", fontWeight: 600 }}>{formatCurrency(invoice.amountPaid)}</span>
                </div>
                <div className="rt-summary-row" style={{ marginTop: 4, paddingTop: 8, borderTop: "1px dashed #e8d9bc" }}>
                  <span style={{ color: "#2A181B", fontWeight: 600 }}>Balance Due</span>
                  <strong style={{ fontSize: 15, fontWeight: 700, color: Number(invoice.balanceAmount) > 0 ? "#550F1E" : "#2E7D32" }}>
                    {formatCurrency(invoice.balanceAmount)}
                  </strong>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {invoice && data?.payments?.length ? (
          <section style={{ marginTop: 18 }}>
            <p className="portal-meta-label">Payments Received</p>
            <div className="table-wrap rt-desktop-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Method</th>
                    <th>Type</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((payment, index) => (
                    <tr key={`${payment.paymentDate}-${index}`}>
                      <td>{formatDate(payment.paymentDate)}</td>
                      <td style={{ textTransform: "capitalize" }}>{payment.method.replaceAll("_", " ")}</td>
                      <td style={{ textTransform: "capitalize" }}>{payment.type}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>{formatCurrency(payment.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="rt-mobile-cards">
              {data.payments.map((payment, index) => (
                <div key={`m-${payment.paymentDate}-${index}`} className="rt-item-card">
                  <div className="rt-item-card__head">
                    <strong className="rt-item-card__title" style={{ textTransform: "capitalize" }}>
                      {payment.method.replaceAll("_", " ")} ({payment.type})
                    </strong>
                    <strong className="rt-item-card__amount">{formatCurrency(payment.amount)}</strong>
                  </div>
                  <p className="rt-item-card__desc">{formatDate(payment.paymentDate)}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {(business.upiId || business.bankDetails) ? (
          <section className="portal-message">
            <span className="portal-meta-label">Payment Instructions</span>
            {business.upiId ? <div style={{ marginTop: 4 }}>UPI ID: <strong>{business.upiId}</strong></div> : null}
            {business.bankDetails ? <div style={{ marginTop: 4, whiteSpace: "pre-wrap" }}>{business.bankDetails}</div> : null}
          </section>
        ) : null}

        {doc.notes ? <p className="portal-message">{doc.notes}</p> : null}
        {doc.terms ? (
          <section style={{ marginTop: 18 }}>
            <span className="portal-meta-label">Terms &amp; Conditions</span>
            <p className="page-subtitle" style={{ marginTop: 5, whiteSpace: "pre-wrap" }}>
              {doc.terms}
            </p>
          </section>
        ) : null}

        {quote?.customerRequirements ? (
          <p className="portal-message">
            <strong>Customer note / request:</strong> {quote.customerRequirements}
          </p>
        ) : null}

        {notice ? (
          <div className="portal-message" role="status">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div className="login-error" role="alert" style={{ marginTop: 12 }}>
            <div>{error}</div>
            {staleRevision ? (
              <button
                type="button"
                className="button button-secondary button-small"
                style={{ marginTop: 8 }}
                onClick={() => window.location.reload()}
              >
                Refresh quotation
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="portal-actions">
          {canRespond ? (
            <button type="button" className="button button-primary" onClick={() => setDecisionModal("approve")} disabled={busy}>
              <Icon name="check" size={14} /> Approve quotation
            </button>
          ) : null}
          {canRespond ? (
            <button type="button" className="button button-secondary" onClick={() => setDecisionModal("discuss")} disabled={busy}>
              <Icon name="mail" size={14} /> Request a Change / Discuss
            </button>
          ) : null}
          {isQuote && quote?.allowCustomerEdits && canRespond && Object.entries(quantities).some(([id, qty]) => initialQuantities[id] !== qty) ? (
            <button type="button" className="button button-secondary" onClick={() => void decide("customize")} disabled={busy}>
              {busy ? "Sending…" : "Save quantity updates"}
            </button>
          ) : null}
          {canRespond ? (
            <button type="button" className="button button-secondary" onClick={() => setDecisionModal("reject")} disabled={busy}>
              Decline
            </button>
          ) : null}
          {payable ? (
            <a
              className="button button-primary"
              href={`mailto:${encodeURIComponent(business.email || "royaltreats.booking@gmail.com")}?subject=${encodeURIComponent(
                `Payment for ${invoice?.invoiceNumber}`,
              )}`}
            >
              <Icon name="mail" size={14} /> Contact for payment
            </a>
          ) : null}
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={async () => {
              const filename = isQuote
                ? `Royal-Treats-Quotation-${documentNumber}.pdf`
                : `Royal-Treats-Invoice-${documentNumber}.pdf`;
              setBusy(true);
              const res = await downloadPdfFromUrl(`${pdfUrl}?download=1`, filename);
              setBusy(false);
              if (!res.ok) setError(res.error || "Unable to download PDF");
            }}
          >
            <Icon name="download" size={14} /> Download PDF
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={async () => {
              const filename = isQuote
                ? `Royal-Treats-Quotation-${documentNumber}.pdf`
                : `Royal-Treats-Invoice-${documentNumber}.pdf`;
              setBusy(true);
              const res = await sharePdfFile({
                pdfUrl: `${pdfUrl}?download=1`,
                filename,
                title: `Royal Treats ${isQuote ? "Quotation" : "Invoice"} ${documentNumber}`,
                text: `Please find attached Royal Treats ${isQuote ? "Quotation" : "Invoice"} ${documentNumber}.`,
              });
              setBusy(false);
              if (res.status === "shared") setNotice("PDF shared.");
              else if (res.status === "downloaded") setNotice("PDF downloaded.");
              else if (res.status === "error") setError(res.message);
            }}
          >
            <Icon name="send" size={14} /> Share PDF
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={async () => {
              const res = await shareDocumentLink({
                url: window.location.href,
                title: `Royal Treats ${isQuote ? "Quotation" : "Invoice"} ${documentNumber}`,
                text: `View Royal Treats ${isQuote ? "Quotation" : "Invoice"} ${documentNumber}:`,
              });
              if (res.status === "shared") setNotice("Link shared.");
              else if (res.status === "copied") setNotice("Link copied to clipboard.");
              else if (res.status === "error") setError(res.message);
            }}
          >
            <Icon name="copy" size={14} /> Share Link
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={async () => {
              const ok = await copyTextToClipboard(window.location.href);
              if (ok) setNotice("Link copied to clipboard.");
              else setError("Unable to copy link.");
            }}
          >
            <Icon name="copy" size={14} /> Copy Link
          </button>
          <button className="button button-quiet" onClick={() => window.print()}>
            <Icon name="printer" size={14} /> Print
          </button>
        </div>
      </article>
      <p className="rt-portal-footer">
        {business.name || "Royal Treats"} · {business.slogan || "Treats for Every Celebration"} ·{" "}
        {business.address || "Kanuvai, Coimbatore - 641108"} ·{" "}
        <a href={business.website || "https://royaltreats.in.net/"} target="_blank" rel="noreferrer">
          {business.website || "https://royaltreats.in.net/"}
        </a>
      </p>

      {decisionModal === "approve" && quote ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm quotation approval" onClick={(ev) => { if (ev.target === ev.currentTarget && !busy) setDecisionModal(null); }}>
          <div className="modal-panel" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Approve Quotation {quote.quotationNumber}?</h2>
                <p className="modal-subtitle">Confirm approval of Revision #{quote.revisionNumber ?? 1}</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={() => setDecisionModal(null)}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.6, margin: 0 }}>
                You are approving quotation <strong>{quote.quotationNumber}</strong> for a total of{" "}
                <strong>{formatCurrency(quote.totalAmount)}</strong> as presented. Royal Treats will proceed with confirming your booking.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => setDecisionModal(null)}>
                Cancel
              </button>
              <button type="button" className="button button-primary" disabled={busy} onClick={() => void decide("approve")}>
                <Icon name="check" size={14} /> {busy ? "Approving…" : "Confirm approval"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {decisionModal === "discuss" && quote ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Request a change or discuss quotation" onClick={(ev) => { if (ev.target === ev.currentTarget && !busy) setDecisionModal(null); }}>
          <div className="modal-panel" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Request a Change / Discuss</h2>
                <p className="modal-subtitle">Send a note to Royal Treats about {quote.quotationNumber}</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={() => setDecisionModal(null)}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div className="modal-body">
              <label className="form-field">
                <span className="field-label">Your message or requested change *</span>
                <textarea
                  className="textarea-field"
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Mention a counter, flavour, guest count adjustment, or question…"
                  style={{ minHeight: 100 }}
                />
              </label>
              <p className="field-help" style={{ marginTop: 6 }}>
                This sends your message to Royal Treats without changing the current quotation prices. Our team can revise and resend if needed.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => setDecisionModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                disabled={busy || !requirements.trim()}
                onClick={() => void decide("customize", requirements)}
              >
                {busy ? "Sending…" : "Send message"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {decisionModal === "reject" && quote ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Decline quotation" onClick={(ev) => { if (ev.target === ev.currentTarget && !busy) setDecisionModal(null); }}>
          <div className="modal-panel" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Decline Quotation {quote.quotationNumber}?</h2>
                <p className="modal-subtitle">Let us know if you&apos;d like to share a reason (optional)</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={() => setDecisionModal(null)}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div className="modal-body">
              <label className="form-field">
                <span className="field-label">Reason (optional)</span>
                <textarea
                  className="textarea-field"
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Optional feedback for Royal Treats…"
                />
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => setDecisionModal(null)}>
                Cancel
              </button>
              <button type="button" className="button button-danger" disabled={busy} onClick={() => void decide("reject", declineReason)}>
                {busy ? "Submitting…" : "Confirm decline"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
