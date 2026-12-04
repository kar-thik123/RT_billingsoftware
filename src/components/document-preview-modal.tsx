"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Icon } from "@/components/icons";
import { formatCurrency, formatDate } from "@/lib/format";
import { formatCustomerItemTitle } from "@/lib/quotation-display";
import { downloadPdfFromUrl, sharePdfFile } from "@/lib/share";
import { TRANSPORT_CATEGORY_LABELS, TRANSPORT_EXPENSE_FIELDS, type TransportCategory } from "@/lib/transport";

export type PreviewTarget = {
  kind: "quotation" | "invoice" | "receipt";
  id: string;
  number: string;
  customerEmail?: string | null;
  customerWhatsapp?: string | null;
};

type PreviewLine = {
  id: string;
  categoryName: string;
  productName: string;
  productDescription?: string | null;
  configuration?: Record<string, unknown> | null;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  isComplimentary?: boolean;
};

type PreviewPayload = {
  quotation?: {
    quotationNumber: string;
    status: string;
    revisionNumber?: number;
    createdAt: string;
    tokenExpiresAt?: string | null;
    customerName: string;
    customerEmail?: string | null;
    customerMobile?: string | null;
    customerBillingAddress?: string | null;
    eventTitle?: string | null;
    eventType?: string | null;
    eventDate?: string | null;
    tamilDateDisplay?: string | null;
    eventVenue?: string | null;
    eventVenueAddress?: string | null;
    eventCity?: string | null;
    eventDistrict?: string | null;
    eventState?: string | null;
    eventPinCode?: string | null;
    guestCount?: number | null;
    transportCategory?: string | null;
    transportIncluded?: boolean;
    transportCharge?: string | null;
    transportDistanceKm?: number | null;
    transportDescription?: string | null;
    transportExpenses?: Record<string, string> | null;
    isGstApplied?: boolean;
    businessGstin?: string | null;
    subtotal: string;
    additionalCharges: string;
    discount: string;
    taxRate: string;
    taxAmount: string;
    totalAmount: string;
    notes?: string | null;
    terms?: string | null;
    customerRequirements?: string | null;
  };
  invoice?: {
    invoiceNumber: string;
    status: string;
    createdAt: string;
    customerName: string;
    customerEmail?: string | null;
    customerMobile?: string | null;
    customerBillingAddress?: string | null;
    eventTitle?: string | null;
    eventType?: string | null;
    eventDate?: string | null;
    tamilDateDisplay?: string | null;
    eventVenue?: string | null;
    eventVenueAddress?: string | null;
    eventCity?: string | null;
    eventDistrict?: string | null;
    eventState?: string | null;
    eventPinCode?: string | null;
    guestCount?: number | null;
    transportCategory?: string | null;
    transportIncluded?: boolean;
    transportCharge?: string | null;
    transportDistanceKm?: number | null;
    transportDescription?: string | null;
    transportExpenses?: Record<string, string> | null;
    isGstApplied?: boolean;
    businessGstin?: string | null;
    subtotal: string;
    additionalCharges: string;
    discount: string;
    taxRate: string;
    taxAmount: string;
    totalAmount: string;
    amountPaid: string;
    balanceAmount: string;
    notes?: string | null;
    terms?: string | null;
    customerRequirements?: string | null;
  };
  receipt?: {
    receiptNumber: string;
    createdAt: string;
    amount: string;
    type: string;
    method: string;
    paymentDate: string;
    transactionReference?: string | null;
    notes?: string | null;
    invoiceNumber: string;
    customerName: string;
    balanceAmount?: string | null;
  };
  items?: PreviewLine[];
  business?: {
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
};

export function DocumentPreviewModal({
  target,
  onClose,
  onShareLink,
  onCopyLink,
  onToast,
}: {
  target: PreviewTarget;
  onClose: () => void;
  onShareLink: () => void;
  onCopyLink: () => void;
  onToast: (message: string, error?: boolean) => void;
}) {
  const [data, setData] = useState<PreviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState(false);

  const apiBase =
    target.kind === "quotation"
      ? `/api/quotations/id/${encodeURIComponent(target.id)}`
      : target.kind === "invoice"
        ? `/api/invoices/id/${encodeURIComponent(target.id)}`
        : `/api/payments/id/${encodeURIComponent(target.id)}`;

  const filename =
    target.kind === "quotation"
      ? `Royal-Treats-Quotation-${target.number}.pdf`
      : target.kind === "invoice"
        ? `Royal-Treats-Invoice-${target.number}.pdf`
        : `Royal-Treats-Receipt-${target.number}.pdf`;

  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/preview`, { credentials: "same-origin" })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as PreviewPayload & { error?: string };
        if (!res.ok) throw new Error(json.error || "Unable to load preview");
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Unable to load preview");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBase]);

  async function handleDownloadPdf() {
    setBusyAction(true);
    const res = await downloadPdfFromUrl(`${apiBase}/pdf?download=1`, filename);
    setBusyAction(false);
    if (!res.ok) onToast(res.error || "Unable to download PDF", true);
    else onToast("PDF downloaded");
  }

  async function handleSharePdf() {
    setBusyAction(true);
    const res = await sharePdfFile({
      pdfUrl: `${apiBase}/pdf?download=1`,
      filename,
      title: `Royal Treats ${target.kind} ${target.number}`,
      text: `Please find attached Royal Treats ${target.kind} ${target.number}.`,
    });
    setBusyAction(false);
    if (res.status === "shared") onToast("PDF shared");
    else if (res.status === "downloaded") onToast("PDF downloaded — share the file from your device");
    else if (res.status === "error") onToast(res.message, true);
  }

  const business = data?.business ?? {};
  const doc = data?.quotation ?? data?.invoice;
  const receipt = data?.receipt;
  const items = data?.items ?? [];
  const isQuote = target.kind === "quotation";
  const isGst = Boolean(doc?.isGstApplied) || Number(doc?.taxAmount ?? 0) > 0;
  const transportChargeNum = Number(doc?.transportCharge ?? 0);
  const expenseItems =
    doc?.transportExpenses && typeof doc.transportExpenses === "object"
      ? TRANSPORT_EXPENSE_FIELDS.filter((f) => Number(doc.transportExpenses?.[f.key] ?? 0) > 0)
      : [];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${target.kind} ${target.number}`}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="modal-panel rt-preview-modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title" style={{ textTransform: "capitalize" }}>
              {target.kind} Preview · {target.number}
            </h2>
            <p className="modal-subtitle">Read-only preview — does not alter or rotate customer share links</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close preview" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="rt-preview-toolbar">
          <button type="button" className="button button-primary button-small" disabled={busyAction} onClick={() => void handleDownloadPdf()}>
            <Icon name="download" size={13} /> Download PDF
          </button>
          <button type="button" className="button button-secondary button-small" disabled={busyAction} onClick={() => void handleSharePdf()}>
            <Icon name="send" size={13} /> Share PDF
          </button>
          <button type="button" className="button button-secondary button-small" onClick={onShareLink}>
            <Icon name="phone" size={13} /> Share Link
          </button>
          <button type="button" className="button button-quiet button-small" onClick={onCopyLink}>
            <Icon name="copy" size={13} /> Copy Link
          </button>
        </div>

        <div className="modal-body rt-preview-body">
          {loading ? (
            <p style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>Loading document preview…</p>
          ) : error ? (
            <div className="login-error" role="alert">{error}</div>
          ) : receipt ? (
            <div className="portal-document rt-preview-sheet">
              <div className="portal-brand" style={{ marginBottom: 14 }}>
                <BrandMark proprietorName={business.proprietorName || "S. Ganesan"} tagline={business.slogan || "Treats for Every Celebration"} />
                <div className="rt-portal-contact">
                  <div>{business.address || "Kanuvai, Coimbatore - 641108"}</div>
                  <div>{business.phone || "9486384911, 9080220839, 7904100277"}</div>
                  <div>{business.website || "https://royaltreats.in.net/"}</div>
                </div>
              </div>
              <div className="rt-public-banner">
                <div>
                  <p className="rt-public-eyebrow">PAYMENT RECEIPT · {receipt.receiptNumber}</p>
                  <h1>{receipt.type === "refund" ? "Refund recorded" : "Payment received"}</h1>
                  <p className="rt-public-sub">From {receipt.customerName} towards {receipt.invoiceNumber}</p>
                </div>
                <span className="status-pill status-approved">{receipt.type === "refund" ? "Refund" : "Received"}</span>
              </div>
              <div className="portal-meta-grid" style={{ marginTop: 18 }}>
                <div>
                  <span className="portal-meta-label">Amount</span>
                  <span className="portal-meta-value" style={{ fontWeight: 700, color: "#550F1E" }}>{formatCurrency(receipt.amount)}</span>
                </div>
                <div>
                  <span className="portal-meta-label">Date &amp; Method</span>
                  <span className="portal-meta-value" style={{ textTransform: "capitalize" }}>
                    {formatDate(receipt.paymentDate)} · {receipt.method.replaceAll("_", " ")}
                  </span>
                </div>
                {receipt.balanceAmount !== undefined && receipt.balanceAmount !== null ? (
                  <div>
                    <span className="portal-meta-label">Remaining balance</span>
                    <span className="portal-meta-value" style={{ fontWeight: 600 }}>{formatCurrency(receipt.balanceAmount)}</span>
                  </div>
                ) : null}
              </div>
              {receipt.transactionReference ? <p className="portal-message">Reference: {receipt.transactionReference}</p> : null}
              {receipt.notes ? <p className="portal-message">{receipt.notes}</p> : null}
            </div>
          ) : doc ? (
            <div className="portal-document rt-preview-sheet">
              <div className="portal-brand" style={{ marginBottom: 14 }}>
                <BrandMark proprietorName={business.proprietorName || "S. Ganesan"} tagline={business.slogan || "Treats for Every Celebration"} />
                <div className="rt-portal-contact">
                  <div>{business.address || "Kanuvai, Coimbatore - 641108"}</div>
                  <div>{business.phone || "9486384911, 9080220839, 7904100277"} · {business.email || "royaltreats.booking@gmail.com"}</div>
                  <div>{business.website || "https://royaltreats.in.net/"}</div>
                </div>
              </div>

              <div className="rt-public-banner">
                <div>
                  <p className="rt-public-eyebrow">
                    {isQuote ? "QUOTATION" : isGst ? "TAX INVOICE" : "INVOICE"} · {target.number}
                    {isQuote && data?.quotation?.revisionNumber && data.quotation.revisionNumber > 1 ? ` · Rev #${data.quotation.revisionNumber}` : ""}
                  </p>
                  <h1>{doc.eventTitle || (isQuote ? "Celebration Proposal" : "Celebration Invoice")}</h1>
                  <p className="rt-public-sub">
                    Prepared for <strong>{doc.customerName}</strong>
                    {doc.customerMobile ? ` · ${doc.customerMobile}` : ""}
                    {isGst && doc.businessGstin ? ` · GSTIN: ${doc.businessGstin}` : ""}
                  </p>
                </div>
                <span className="status-pill status-quoted">{doc.status.replaceAll("_", " ")}</span>
              </div>

              <div className="rt-doc-info-grid">
                <div>
                  <span className="portal-meta-label">Celebration &amp; Date</span>
                  <span className="portal-meta-value">
                    {doc.eventType || "Celebration"} · {formatDate(doc.eventDate)}
                    {doc.tamilDateDisplay ? <><br /><small style={{ color: "#7B1E2E" }}>{doc.tamilDateDisplay}</small></> : null}
                  </span>
                </div>
                <div>
                  <span className="portal-meta-label">Venue &amp; Guests</span>
                  <span className="portal-meta-value">
                    {[doc.eventVenue, doc.eventCity, doc.eventDistrict, doc.eventPinCode ? `PIN ${doc.eventPinCode}` : ""].filter(Boolean).join(", ") || "To be confirmed"}
                    {doc.guestCount ? ` · ${doc.guestCount} guests` : ""}
                  </span>
                </div>
              </div>

              <div className="portal-items" style={{ marginTop: 14 }}>
                {items.map((item) => (
                  <div className="portal-item-row" key={item.id}>
                    <div>
                      <div className="primary-cell">
                        {formatCustomerItemTitle(item.productName, item.configuration)}{" "}
                        {item.isComplimentary ? <span className="status-pill status-approved" style={{ marginLeft: 4 }}>Complimentary</span> : null}
                      </div>
                      <div className="muted-cell">{item.categoryName}{item.productDescription ? ` · ${item.productDescription}` : ""}</div>
                    </div>
                    <div className="portal-item-meta">
                      <span>{item.quantity} × {item.isComplimentary ? "₹0" : formatCurrency(item.unitPrice)}</span>
                      <strong>{item.isComplimentary ? "Included" : formatCurrency(item.lineTotal)}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {Boolean(doc.transportIncluded) || transportChargeNum > 0 || Boolean(doc.transportCategory) ? (
                <div className="rt-transport-summary" style={{ marginTop: 12 }}>
                  <div>
                    <span className="portal-meta-label">Transport &amp; Logistics</span>
                    <div className="primary-cell">
                      {TRANSPORT_CATEGORY_LABELS[(doc.transportCategory || "local") as TransportCategory] || "Local"}
                      {doc.transportDistanceKm ? ` · ${doc.transportDistanceKm} km` : ""}
                    </div>
                    {doc.transportDescription ? <div className="muted-cell">{doc.transportDescription}</div> : null}
                    {expenseItems.length > 0 ? (
                      <div className="muted-cell">
                        {expenseItems.map((f) => `${f.label}: ${formatCurrency(doc.transportExpenses?.[f.key] ?? 0)}`).join(" · ")}
                      </div>
                    ) : null}
                  </div>
                  <strong>{transportChargeNum > 0 ? formatCurrency(transportChargeNum) : "Included"}</strong>
                </div>
              ) : null}

              <div className="portal-totals" style={{ marginTop: 14 }}>
                <div><span>Counters subtotal</span><span>{formatCurrency(doc.subtotal)}</span></div>
                {transportChargeNum > 0 ? <div><span>Transport charges</span><span>{formatCurrency(transportChargeNum)}</span></div> : null}
                {Number(doc.additionalCharges) > 0 ? <div><span>Additional charges</span><span>{formatCurrency(doc.additionalCharges)}</span></div> : null}
                {Number(doc.discount) > 0 ? <div><span>Discount</span><span>− {formatCurrency(doc.discount)}</span></div> : null}
                {isGst ? <div><span>GST ({doc.taxRate}%)</span><span>{formatCurrency(doc.taxAmount)}</span></div> : null}
                <div className="portal-grand-total"><span>Total</span><span>{formatCurrency(doc.totalAmount)}</span></div>
                {data?.invoice ? (
                  <>
                    <div><span>Paid to date</span><span>{formatCurrency(data.invoice.amountPaid)}</span></div>
                    <div className="portal-balance"><span>Balance due</span><span>{formatCurrency(data.invoice.balanceAmount)}</span></div>
                  </>
                ) : null}
              </div>

              {data?.quotation?.customerRequirements ? (
                <p className="portal-message"><strong>Customer note / request:</strong> {data.quotation.customerRequirements}</p>
              ) : null}
              {doc.notes ? <p className="portal-message"><strong>Notes:</strong> {doc.notes}</p> : null}
              {doc.terms ? <p className="portal-message"><strong>Terms:</strong> {doc.terms}</p> : null}
            </div>
          ) : null}
        </div>

        <div className="modal-footer">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
