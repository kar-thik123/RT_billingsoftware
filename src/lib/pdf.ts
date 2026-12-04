import PDFDocument from "pdfkit";
import { TRANSPORT_CATEGORY_LABELS, TRANSPORT_EXPENSE_FIELDS, type TransportCategory } from "@/lib/transport";

export type InvoicePdfItem = {
  categoryName: string;
  productName: string;
  productDescription?: string | null;
  configuration?: Record<string, unknown> | null;
  quantity: string | number;
  unitPrice: string | number;
  lineTotal: string | number;
  isComplimentary?: boolean;
};

export type InvoicePdfData = {
  invoiceNumber: string;
  customerName: string;
  customerEmail?: string | null;
  customerMobile?: string | null;
  customerBillingAddress?: string | null;
  eventTitle?: string | null;
  eventType?: string | null;
  eventDate?: string | null;
  tamilDateDisplay?: string | null;
  eventStartTime?: string | null;
  eventEndTime?: string | null;
  eventVenue?: string | null;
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
  transportCharge?: string | number | null;
  transportDistanceKm?: number | null;
  transportDescription?: string | null;
  transportExpenses?: Record<string, unknown> | null;
  isGstApplied?: boolean;
  businessGstin?: string | null;
  revisionNumber?: number | null;
  issueDate?: string | Date | null;
  validUntil?: string | Date | null;
  subtotal: string | number;
  additionalCharges: string | number;
  discount: string | number;
  taxRate: string | number;
  taxAmount: string | number;
  totalAmount: string | number;
  amountPaid: string | number;
  balanceAmount: string | number;
  status: string;
  notes?: string | null;
  terms?: string | null;
  business?: Record<string, unknown>;
  items: InvoicePdfItem[];
  isQuotation?: boolean;
};

const PALETTE = {
  burgundy: "#550F1E",
  burgundyDark: "#3F0915",
  ivory: "#FAF1DF",
  ivorySoft: "#FDF9F0",
  gold: "#C89D4C",
  goldBorder: "#DFC388",
  green: "#2E7D32",
  ink: "#2A181B",
  muted: "#6B5549",
  line: "#EAD8B8",
};

function money(value: string | number | null | undefined) {
  const num = Number(value ?? 0);
  return `Rs. ${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function asStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function describeConfig(config: Record<string, unknown> | null | undefined): string {
  if (!config || typeof config !== "object") return "";
  const parts: string[] = [];
  if (config.variant && typeof config.variant === "object" && "name" in config.variant) {
    parts.push(`Variant: ${String(config.variant.name)}`);
  }
  if (config.brand && typeof config.brand === "object" && "name" in config.brand) {
    parts.push(`Brand: ${String(config.brand.name)}`);
  }
  if (config.flavour && typeof config.flavour === "object" && "name" in config.flavour) {
    parts.push(`Flavour: ${String(config.flavour.name)}`);
  }
  if (Array.isArray(config.selectedOptions) && config.selectedOptions.length > 0) {
    const names = config.selectedOptions
      .map((o) => (o && typeof o === "object" && "name" in o ? String(o.name) : ""))
      .filter(Boolean);
    if (names.length > 0) parts.push(names.join(", "));
  }
  if (Array.isArray(config.ingredients) && config.ingredients.length > 0) {
    const names = config.ingredients
      .map((i) => (i && typeof i === "object" && "name" in i ? String(i.name) : ""))
      .filter(Boolean);
    if (names.length > 0) parts.push(`Toppings: ${names.join(", ")}`);
  }
  return parts.join(" · ");
}

function drawRoyalEmblem(pdf: PDFKit.PDFDocument, x: number, y: number) {
  pdf.save();
  // Chef hat silhouette in burgundy + gold band
  pdf.fillColor(PALETTE.ivory).strokeColor(PALETTE.burgundy).lineWidth(1.4);
  pdf
    .moveTo(x + 6, y + 18)
    .lineTo(x + 6, y + 13)
    .bezierCurveTo(x + 1, y + 12, x + 2, y + 5, x + 8, y + 5)
    .bezierCurveTo(x + 10, y + 1, x + 20, y + 1, x + 22, y + 5)
    .bezierCurveTo(x + 28, y + 5, x + 29, y + 12, x + 24, y + 13)
    .lineTo(x + 24, y + 18)
    .closePath()
    .fillAndStroke();

  pdf.rect(x + 6, y + 18, 18, 3.5).fillColor(PALETTE.gold).fill();
  // Twin green leaves + swoosh
  pdf.fillColor(PALETTE.green).circle(x + 28, y + 19, 2.3).fill();
  pdf.fillColor(PALETTE.green).circle(x + 31.5, y + 17.5, 1.8).fill();
  pdf
    .strokeColor(PALETTE.green)
    .lineWidth(1.5)
    .moveTo(x + 2, y + 24)
    .quadraticCurveTo(x + 17, y + 21.5, x + 33, y + 24.5)
    .stroke();
  pdf.restore();
}

export function renderInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: "A4", margin: 36, bufferPages: true });
    const chunks: Buffer[] = [];
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);

    const left = 36;
    const right = pdf.page.width - 36;
    const width = right - left;

    const biz = data.business ?? {};
    const bizName = asStr(biz.name) || "Royal Treats";
    const bizSlogan = asStr(biz.slogan) || "Treats for Every Celebration";
    const bizProprietor = asStr(biz.proprietorName) || "S. Ganesan";
    const bizPhones = asStr(biz.phone) || "9486384911, 9080220839, 7904100277";
    const bizEmail = asStr(biz.email) || "royaltreats.booking@gmail.com";
    const bizWebsite = asStr(biz.website) || "https://royaltreats.in.net/";
    const bizAddress = asStr(biz.address) || "Kanuvai, Coimbatore - 641108";
    const bizUpi = asStr(biz.upiId);
    const bizBank = asStr(biz.bankDetails);
    const isGst = Boolean(data.isGstApplied) || Number(data.taxAmount ?? 0) > 0;
    const docTitle = data.isQuotation ? "QUOTATION" : isGst ? "TAX INVOICE" : "INVOICE";

    // Outer top burgundy bar
    pdf.rect(left, 28, width, 6).fill(PALETTE.burgundy);
    pdf.rect(left, 34, width, 2).fill(PALETTE.gold);

    // Header card
    const headerTop = 36;
    const headerHeight = 96;
    pdf.rect(left, headerTop, width, headerHeight).fill(PALETTE.ivory);
    pdf.rect(left, headerTop, width, headerHeight).strokeColor(PALETTE.goldBorder).lineWidth(0.9).stroke();

    // Right burgundy ribbon panel inside header
    const panelW = 186;
    pdf.rect(right - panelW, headerTop, panelW, headerHeight).fill(PALETTE.burgundy);
    pdf.rect(right - panelW, headerTop, 2.5, headerHeight).fill(PALETTE.gold);

    // Brand emblem + name on left
    drawRoyalEmblem(pdf, left + 14, headerTop + 12);
    pdf
      .fillColor(PALETTE.burgundy)
      .font("Times-Bold")
      .fontSize(24)
      .text(bizName, left + 54, headerTop + 12, { width: width - panelW - 70 });
    pdf
      .fillColor(PALETTE.muted)
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text("PARTY & EVENT TREATS", left + 55, headerTop + 39, { characterSpacing: 1.8 });
    pdf
      .fillColor(PALETTE.ink)
      .font("Times-Italic")
      .fontSize(10.5)
      .text(bizSlogan, left + 14, headerTop + 54);
    pdf
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(8)
      .text(`${bizAddress}  |  ${bizEmail}`, left + 14, headerTop + 70, { width: width - panelW - 26 })
      .text(`Ph: ${bizPhones}  |  ${bizWebsite}`, left + 14, headerTop + 81, { width: width - panelW - 26 });

    // Right panel: Document title + number + proprietor + status
    pdf
      .fillColor(PALETTE.gold)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(docTitle, right - panelW + 12, headerTop + 12, {
        width: panelW - 24,
        align: "right",
        characterSpacing: 1.6,
      });
    pdf
      .fillColor(PALETTE.ivory)
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(data.invoiceNumber, right - panelW + 12, headerTop + 26, {
        width: panelW - 24,
        align: "right",
      });
    const revNote =
      data.isQuotation && data.revisionNumber && data.revisionNumber > 1
        ? `Rev #${data.revisionNumber} · `
        : "";
    const fmtDate = (d: string | Date | null | undefined) => {
      if (!d) return "";
      const parsed = new Date(d);
      return Number.isNaN(parsed.getTime())
        ? ""
        : parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };
    const issueLabel = fmtDate(data.issueDate);
    const validLabel = data.isQuotation ? fmtDate(data.validUntil) : "";
    const metaLine = [
      `${revNote}Status: ${data.status.toUpperCase()}`,
      issueLabel ? `Issued: ${issueLabel}` : "",
      validLabel ? `Valid Until: ${validLabel}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    pdf
      .fillColor("#F2D492")
      .font("Helvetica")
      .fontSize(7.8)
      .text(metaLine, right - panelW + 10, headerTop + 46, {
        width: panelW - 22,
        align: "right",
      });
    pdf
      .fillColor("#F2D492")
      .font("Times-Bold")
      .fontSize(8.8)
      .text(`Proprietor: ${bizProprietor}`, right - panelW + 12, headerTop + 68, {
        width: panelW - 24,
        align: "right",
      });
    if (isGst && data.businessGstin) {
      pdf
        .fillColor(PALETTE.ivory)
        .font("Helvetica")
        .fontSize(7.5)
        .text(`GSTIN: ${data.businessGstin}`, right - panelW + 12, headerTop + 79, {
          width: panelW - 24,
          align: "right",
        });
    }

    // Customer & Event details two-column box
    let y = headerTop + headerHeight + 12;
    const colGap = 12;
    const colW = (width - colGap) / 2;

    const customerLines = [
      data.customerName,
      data.customerMobile ? `Mobile: ${data.customerMobile}` : "",
      data.customerEmail ? `Email: ${data.customerEmail}` : "",
      data.customerBillingAddress ? `Address: ${data.customerBillingAddress}` : "",
    ].filter(Boolean);

    const locationParts = [
      data.eventCity,
      data.eventDistrict && data.eventDistrict !== data.eventCity ? `${data.eventDistrict} Dist.` : "",
      data.eventState,
      data.eventPinCode ? `PIN ${data.eventPinCode}` : "",
    ].filter(Boolean);
    const timeStr =
      data.eventStartTime || data.eventEndTime
        ? ` (${[data.eventStartTime, data.eventEndTime].filter(Boolean).join(" - ")})`
        : "";
    const eventLines = [
      [data.eventTitle, data.eventType].filter(Boolean).join(" · ") || "Celebration Event",
      data.eventDate ? `Date: ${data.eventDate}${timeStr}` : "",
      data.tamilDateDisplay ? `Tamil Date: ${data.tamilDateDisplay}` : "",
      data.eventVenue ? `Venue: ${data.eventVenue}` : "",
      data.eventVenueAddress ? data.eventVenueAddress : "",
      locationParts.length > 0 ? locationParts.join(", ") : "",
      data.guestCount ? `Guests: ${data.guestCount}` : "",
      data.eventContactName
        ? `Coordinator: ${data.eventContactName}${data.eventContactPhone ? ` (${data.eventContactPhone})` : ""}`
        : "",
    ].filter(Boolean);

    pdf.font("Helvetica").fontSize(8.5);
    const leftTextH = customerLines.reduce(
      (acc, line, idx) =>
        acc + pdf.heightOfString(line, { width: colW - 20 }) + (idx === 0 ? 3 : 2),
      0,
    );
    const rightTextH = eventLines.reduce(
      (acc, line, idx) =>
        acc + pdf.heightOfString(line, { width: colW - 20 }) + (idx === 0 ? 3 : 2),
      0,
    );
    const infoBoxH = Math.max(76, Math.max(leftTextH, rightTextH) + 32);

    // Draw both info boxes
    for (const bx of [left, left + colW + colGap]) {
      pdf.rect(bx, y, colW, infoBoxH).fill(PALETTE.ivorySoft);
      pdf.rect(bx, y, colW, infoBoxH).strokeColor(PALETTE.goldBorder).lineWidth(0.75).stroke();
    }

    pdf
      .fillColor(PALETTE.burgundy)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("BILL TO / CUSTOMER", left + 10, y + 8, { characterSpacing: 1 });
    let cy = y + 22;
    customerLines.forEach((line, idx) => {
      pdf
        .fillColor(PALETTE.ink)
        .font(idx === 0 ? "Helvetica-Bold" : "Helvetica")
        .fontSize(idx === 0 ? 10 : 8.5)
        .text(line, left + 10, cy, { width: colW - 20 });
      cy += pdf.heightOfString(line, { width: colW - 20 }) + 2.5;
    });

    const ex = left + colW + colGap;
    pdf
      .fillColor(PALETTE.burgundy)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("EVENT & VENUE DETAILS", ex + 10, y + 8, { characterSpacing: 1 });
    let ey = y + 22;
    eventLines.forEach((line, idx) => {
      pdf
        .fillColor(PALETTE.ink)
        .font(idx === 0 ? "Helvetica-Bold" : "Helvetica")
        .fontSize(idx === 0 ? 9.5 : 8.4)
        .text(line, ex + 10, ey, { width: colW - 20 });
      ey += pdf.heightOfString(line, { width: colW - 20 }) + 2.2;
    });

    y += infoBoxH + 14;

    const ensurePageSpace = (needed: number) => {
      if (y + needed > pdf.page.height - 56) {
        pdf.addPage();
        y = 42;
      }
    };

    // Exact proportional column widths: Description ~54%, Qty ~12%, Rate ~16%, Amount ~18%
    const descColW = Math.round(width * 0.54);
    const qtyColW = Math.round(width * 0.12);
    const rateColW = Math.round(width * 0.16);
    const amtColW = width - descColW - qtyColW - rateColW;
    const descX = left + 8;
    const descTextW = descColW - 14;
    const qtyX = left + descColW;
    const rateX = qtyX + qtyColW;
    const amtX = rateX + rateColW;

    const drawTableHeader = () => {
      pdf.rect(left, y, width, 24).fill(PALETTE.burgundy);
      pdf
        .fillColor(PALETTE.ivory)
        .font("Helvetica-Bold")
        .fontSize(8.2)
        .text("SERVICE / COUNTER DESCRIPTION", descX, y + 8, { width: descTextW, lineBreak: false })
        .text("QTY", qtyX, y + 8, { width: qtyColW - 6, align: "right", lineBreak: false })
        .text("RATE", rateX, y + 8, { width: rateColW - 6, align: "right", lineBreak: false })
        .text("AMOUNT", amtX, y + 8, { width: amtColW - 8, align: "right", lineBreak: false });
      y += 24;
    };

    drawTableHeader();

    data.items.forEach((item, index) => {
      const cfgText = describeConfig(item.configuration);
      const descText = [item.productDescription, cfgText].filter(Boolean).join("\n");
      const titleLabel = item.isComplimentary
        ? `${index + 1}. ${item.productName} (${item.categoryName}) [Complimentary]`
        : `${index + 1}. ${item.productName} (${item.categoryName})`;

      pdf.font("Helvetica-Bold").fontSize(9.2);
      const titleH = pdf.heightOfString(titleLabel, { width: descTextW });
      pdf.font("Helvetica").fontSize(7.9);
      const descH = descText ? pdf.heightOfString(descText, { width: descTextW }) + 3 : 0;
      const rowH = Math.max(28, titleH + descH + 12);

      if (y + rowH > pdf.page.height - 64) {
        pdf.addPage();
        y = 42;
        drawTableHeader();
      }

      if (index % 2 === 1) {
        pdf.rect(left, y, width, rowH).fill("#FCF7EB");
      }

      pdf
        .fillColor(PALETTE.ink)
        .font("Helvetica-Bold")
        .fontSize(9.2)
        .text(titleLabel, descX, y + 6, { width: descTextW });

      if (descText) {
        pdf
          .fillColor(PALETTE.muted)
          .font("Helvetica")
          .fontSize(7.9)
          .text(descText, descX, y + 7 + titleH + 1, { width: descTextW });
      }

      pdf
        .fillColor(PALETTE.ink)
        .font("Helvetica")
        .fontSize(8.6)
        .text(String(item.quantity), qtyX, y + 7, { width: qtyColW - 6, align: "right", lineBreak: false })
        .text(item.isComplimentary ? "Rs. 0.00" : money(item.unitPrice), rateX, y + 7, {
          width: rateColW - 6,
          align: "right",
          lineBreak: false,
        })
        .font("Helvetica-Bold")
        .text(item.isComplimentary ? "Included" : money(item.lineTotal), amtX, y + 7, {
          width: amtColW - 8,
          align: "right",
          lineBreak: false,
        });

      pdf
        .strokeColor(PALETTE.line)
        .lineWidth(0.5)
        .moveTo(left, y + rowH)
        .lineTo(right, y + rowH)
        .stroke();
      y += rowH;
    });

    y += 12;

    // Transport section (if applicable)
    const transportChargeNum = Number(data.transportCharge ?? 0);
    const hasTransportBlock =
      Boolean(data.transportIncluded) || transportChargeNum > 0 || Boolean(data.transportCategory);
    if (hasTransportBlock) {
      const catKey = (data.transportCategory || "local") as TransportCategory;
      const catLabel = TRANSPORT_CATEGORY_LABELS[catKey] || data.transportCategory || "Local";
      const expenseParts: string[] = [];
      if (data.transportExpenses && typeof data.transportExpenses === "object") {
        for (const f of TRANSPORT_EXPENSE_FIELDS) {
          const val = data.transportExpenses[f.key];
          if (val !== undefined && val !== null && Number(val) > 0) {
            expenseParts.push(`${f.label}: ${money(Number(val))}`);
          }
        }
      }
      const transportDetailLines = [
        `Category: ${catLabel}${data.transportDistanceKm ? ` · Distance: ${data.transportDistanceKm} km` : ""}`,
        data.transportDescription || "",
        expenseParts.length > 0 ? `Breakdown: ${expenseParts.join(" | ")}` : "",
      ].filter(Boolean);

      pdf.font("Helvetica").fontSize(8.2);
      const tHeight =
        24 +
        transportDetailLines.reduce(
          (acc, line) => acc + pdf.heightOfString(line, { width: width - 130 }) + 2,
          0,
        );
      ensurePageSpace(tHeight + 10);
      pdf.rect(left, y, width, tHeight).fill(PALETTE.ivorySoft);
      pdf.rect(left, y, width, tHeight).strokeColor(PALETTE.goldBorder).lineWidth(0.7).stroke();
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(8.2)
        .text("TRANSPORT & LOGISTICS", left + 10, y + 7, { characterSpacing: 0.8 });
      pdf
        .fillColor(PALETTE.ink)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(
          transportChargeNum > 0 ? money(transportChargeNum) : "Rs. 0.00 (Included)",
          right - 120,
          y + 7,
          { width: 110, align: "right" },
        );
      let ty = y + 20;
      for (const line of transportDetailLines) {
        pdf
          .fillColor(PALETTE.muted)
          .font("Helvetica")
          .fontSize(8)
          .text(line, left + 10, ty, { width: width - 130 });
        ty += pdf.heightOfString(line, { width: width - 130 }) + 2;
      }
      y += tHeight + 12;
    }

    // Summary Box + Notes/Payment Block side by side
    const summaryRows: Array<{ label: string; value: string; bold?: boolean }> = [
      { label: "Counters & Treats Subtotal", value: money(data.subtotal) },
    ];
    if (transportChargeNum > 0 || data.transportCategory) {
      summaryRows.push({
        label: "Transport Charges",
        value: transportChargeNum > 0 ? money(transportChargeNum) : "Rs. 0.00",
      });
    }
    if (Number(data.additionalCharges ?? 0) > 0) {
      summaryRows.push({ label: "Additional Setup / Charges", value: money(data.additionalCharges) });
    }
    if (Number(data.discount ?? 0) > 0) {
      summaryRows.push({ label: "Discount", value: `- ${money(data.discount)}` });
    }
    if (isGst) {
      summaryRows.push({ label: `GST (${data.taxRate}%)`, value: money(data.taxAmount) });
    }

    const sumW = 228;
    const sumX = right - sumW;
    const notesW = width - sumW - 14;

    let leftColHeight = 0;
    if (bizUpi || bizBank) {
      leftColHeight += 12;
      if (bizUpi) leftColHeight += 12;
      if (bizBank) {
        pdf.font("Helvetica").fontSize(8);
        leftColHeight += pdf.heightOfString(bizBank, { width: notesW }) + 6;
      }
    }
    if (data.notes) {
      pdf.font("Helvetica").fontSize(8);
      leftColHeight += 11 + pdf.heightOfString(data.notes, { width: notesW }) + 8;
    }
    if (data.terms) {
      pdf.font("Helvetica").fontSize(7.8);
      leftColHeight += 11 + pdf.heightOfString(data.terms, { width: notesW }) + 8;
    }

    const totalH =
      summaryRows.length * 16 + 34 + (data.isQuotation ? 0 : 34);
    ensurePageSpace(Math.max(totalH, leftColHeight, 95));

    // Left column: Payment info / Notes / Terms
    let ny = y;
    if (bizUpi || bizBank) {
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("PAYMENT DETAILS", left, ny, { characterSpacing: 0.8 });
      ny += 12;
      if (bizUpi) {
        pdf.fillColor(PALETTE.ink).font("Helvetica").fontSize(8.2).text(`UPI ID: ${bizUpi}`, left, ny, { width: notesW });
        ny += 12;
      }
      if (bizBank) {
        pdf.fillColor(PALETTE.muted).font("Helvetica").fontSize(8).text(bizBank, left, ny, { width: notesW });
        ny += pdf.heightOfString(bizBank, { width: notesW }) + 6;
      }
    }
    if (data.notes) {
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("NOTES", left, ny, { characterSpacing: 0.8 });
      ny += 11;
      pdf.fillColor(PALETTE.muted).font("Helvetica").fontSize(8).text(data.notes, left, ny, { width: notesW });
      ny += pdf.heightOfString(data.notes, { width: notesW }) + 8;
    }
    if (data.terms) {
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("TERMS & CONDITIONS", left, ny, { characterSpacing: 0.8 });
      ny += 11;
      pdf.fillColor(PALETTE.muted).font("Helvetica").fontSize(7.8).text(data.terms, left, ny, { width: notesW });
    }

    // Right column: Financial summary card
    let sy = y;
    pdf.rect(sumX, sy, sumW, totalH).fill(PALETTE.ivory);
    pdf.rect(sumX, sy, sumW, totalH).strokeColor(PALETTE.goldBorder).lineWidth(0.9).stroke();
    sy += 8;
    for (const row of summaryRows) {
      pdf
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(8.5)
        .text(row.label, sumX + 10, sy, { width: 122 });
      pdf
        .fillColor(PALETTE.ink)
        .font("Helvetica-Bold")
        .fontSize(8.8)
        .text(row.value, sumX + 132, sy, { width: sumW - 142, align: "right" });
      sy += 16;
    }

    // Grand total burgundy bar
    sy += 2;
    pdf.rect(sumX, sy, sumW, 24).fill(PALETTE.burgundy);
    pdf
      .fillColor(PALETTE.ivory)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text("GRAND TOTAL", sumX + 10, sy + 7, { width: 96 })
      .fillColor("#F2D492")
      .fontSize(10.5)
      .text(money(data.totalAmount), sumX + 106, sy + 6, { width: sumW - 116, align: "right" });
    sy += 26;

    if (!data.isQuotation) {
      pdf
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(8.4)
        .text("Paid to Date", sumX + 10, sy + 3, { width: 100 })
        .fillColor(PALETTE.green)
        .font("Helvetica-Bold")
        .text(money(data.amountPaid), sumX + 112, sy + 3, { width: sumW - 122, align: "right" });
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("Balance Due", sumX + 10, sy + 18, { width: 100 })
        .text(money(data.balanceAmount), sumX + 112, sy + 18, { width: sumW - 122, align: "right" });
    }

    // Bottom footer across all pages
    const pageRange = pdf.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i += 1) {
      pdf.switchToPage(i);
      const fy = pdf.page.height - 30;
      pdf.strokeColor(PALETTE.goldBorder).lineWidth(0.6).moveTo(left, fy - 4).lineTo(right, fy - 4).stroke();
      pdf
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(7.5)
        .text(
          `${bizName} · ${bizSlogan} · ${bizWebsite} · Ph: ${bizPhones}`,
          left,
          fy,
          { width: width - 60 },
        )
        .text(`Page ${i + 1} of ${pageRange.count}`, right - 58, fy, { width: 58, align: "right" });
    }

    pdf.end();
  });
}
