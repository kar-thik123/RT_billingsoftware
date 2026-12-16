import PDFDocument from "pdfkit";

export type PriceListPdfFlavour = {
  name: string;
  isAvailable?: boolean;
};

export type PriceListPdfProduct = {
  name: string;
  description?: string | null;
  unitLabel: string;
  rate: string | number;
  pricingMode?: string | null;
  flavours?: PriceListPdfFlavour[];
};

export type PriceListPdfCategory = {
  name: string;
  description?: string | null;
  items: PriceListPdfProduct[];
};

export type PriceListPdfData = {
  title: string;
  subtitle?: string | null;
  rateType: "client" | "caterer";
  clientName?: string | null;
  eventName?: string | null;
  documentDate?: string | null;
  introMessage?: string | null;
  closingMessage?: string | null;
  terms: string[];
  categories: PriceListPdfCategory[];
  business?: Record<string, unknown>;
};

const PALETTE = {
  burgundy: "#550F1E",
  ivory: "#FAF1DF",
  ivorySoft: "#FDF9F0",
  gold: "#C89D4C",
  goldBorder: "#DFC388",
  ink: "#2A181B",
  muted: "#6B5549",
  line: "#E5D3B3",
};

function asStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function numericRateSortValue(rate: string | number, pricingMode?: string | null): number | null {
  if (typeof rate === "string") {
    const raw = rate.trim();
    if (!raw || !/^-?\d+(?:\.\d+)?$/.test(raw)) return null;
  }
  const num = Number(rate);
  if (!Number.isFinite(num)) return null;
  if (pricingMode === "custom" && num === 0) return null;
  return num;
}

export function sortPriceListItemsAscending<T extends { rate: string | number; pricingMode?: string | null; name?: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const aNum = numericRateSortValue(a.rate, a.pricingMode);
    const bNum = numericRateSortValue(b.rate, b.pricingMode);
    if (aNum === null && bNum === null) return (a.name ?? "").localeCompare(b.name ?? "");
    if (aNum === null) return 1;
    if (bNum === null) return -1;
    if (aNum !== bNum) return aNum - bNum;
    return (a.name ?? "").localeCompare(b.name ?? "");
  });
}

function formatInr(value: string | number, pricingMode?: string | null): string {
  if (typeof value === "string") {
    const raw = value.trim();
    if (raw && !/^-?\d+(?:\.\d+)?$/.test(raw)) {
      return raw;
    }
  }
  const num = Number(value ?? 0);
  if (pricingMode === "custom" && (!Number.isFinite(num) || num === 0)) {
    return "Custom Quote";
  }
  if (!Number.isFinite(num)) return "Rs. 0";
  const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
  return `Rs. ${num.toLocaleString("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

function drawRoyalEmblem(pdf: PDFKit.PDFDocument, x: number, y: number) {
  pdf.save();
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
  pdf.rect(x + 6, y + 18, 18, 3).fill(PALETTE.gold);
  pdf.restore();
}

export function renderPriceListPdf(data: PriceListPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const titleText = asStr(data.title) || "Royal Treats — Event Price List";
    const pdf = new PDFDocument({
      size: "A4",
      margin: 36,
      bufferPages: true,
      info: {
        Title: titleText,
        Author: "Royal Treats",
        Subject: data.subtitle ? String(data.subtitle) : "Royal Treats Price List",
      },
    });
    const chunks: Buffer[] = [];
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);

    const left = 36;
    const right = pdf.page.width - 36;
    const width = right - left; // 523.28pt on A4
    const pageBottomLimit = pdf.page.height - 54;

    const biz = data.business ?? {};
    const bizName = asStr(biz.name) || "Royal Treats";
    const bizSlogan = asStr(biz.slogan) || "Treats for Every Celebration";
    const bizProprietor = asStr(biz.proprietorName) || "S. Ganesan";
    const bizPhones = asStr(biz.phone) || "9486384911, 9080220839, 7904100277";
    const bizEmail = asStr(biz.email) || "royaltreats.booking@gmail.com";
    const bizWebsite = asStr(biz.website) || "https://royaltreats.in.net/";
    const bizAddress = asStr(biz.address) || "Kanuvai, Coimbatore - 641108";

    // Top accent bar
    pdf.rect(left, 26, width, 5).fill(PALETTE.burgundy);
    pdf.rect(left, 31, width, 2).fill(PALETTE.gold);

    // Header Hero Card
    const headerTop = 33;
    const headerHeight = 84;
    pdf.rect(left, headerTop, width, headerHeight).fill(PALETTE.ivory);
    pdf.rect(left, headerTop, width, headerHeight).strokeColor(PALETTE.goldBorder).lineWidth(0.9).stroke();

    const panelW = 192;
    pdf.rect(right - panelW, headerTop, panelW, headerHeight).fill(PALETTE.burgundy);
    pdf.rect(right - panelW, headerTop, 2.5, headerHeight).fill(PALETTE.gold);

    drawRoyalEmblem(pdf, left + 14, headerTop + 14);
    pdf
      .fillColor(PALETTE.burgundy)
      .font("Times-Bold")
      .fontSize(24)
      .text(bizName, left + 54, headerTop + 12, { width: width - panelW - 68 });
    pdf
      .fillColor(PALETTE.muted)
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text("PARTY & EVENT TREATS", left + 55, headerTop + 40, { characterSpacing: 1.8 });
    pdf
      .fillColor(PALETTE.ink)
      .font("Times-Italic")
      .fontSize(10.5)
      .text(bizSlogan, left + 14, headerTop + 56);

    pdf
      .fillColor(PALETTE.gold)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("PRICE LIST", right - panelW + 12, headerTop + 11, {
        width: panelW - 24,
        align: "right",
        characterSpacing: 1.3,
      });
    pdf
      .fillColor("#FFFFFF")
      .font("Times-Bold")
      .fontSize(12)
      .text(titleText, right - panelW + 12, headerTop + 25, {
        width: panelW - 24,
        align: "right",
        height: 34,
      });
    pdf
      .fillColor("#F2D492")
      .font("Times-Bold")
      .fontSize(8.5)
      .text(`Proprietor: ${bizProprietor}`, right - panelW + 12, headerTop + 64, {
        width: panelW - 24,
        align: "right",
      });

    // Centered contact strip matching reference PDF
    let y = headerTop + headerHeight + 8;
    pdf
      .fillColor(PALETTE.muted)
      .font("Helvetica")
      .fontSize(7.8)
      .text(`Proprietor: ${bizProprietor}  |  Phone: ${bizPhones}`, left, y, { width, align: "center" })
      .text(`Email: ${bizEmail}  |  Website: ${bizWebsite}  |  Address: ${bizAddress}`, left, y + 11, {
        width,
        align: "center",
      });
    y += 28;

    // Optional Subtitle / Client / Event / Date Strip
    const clientLine = [
      asStr(data.clientName) ? `Prepared for: ${asStr(data.clientName)}` : "",
      asStr(data.eventName) ? `Occasion: ${asStr(data.eventName)}` : "",
      asStr(data.documentDate) ? `Date: ${asStr(data.documentDate)}` : "",
    ]
      .filter(Boolean)
      .join("   |   ");
    const subtitleStr = asStr(data.subtitle);

    if (subtitleStr || clientLine) {
      let metaH = 14;
      if (subtitleStr) {
        pdf.font("Times-Bold").fontSize(11.5);
        metaH += pdf.heightOfString(subtitleStr, { width: width - 24 }) + 4;
      }
      if (clientLine) {
        pdf.font("Helvetica").fontSize(8.6);
        metaH += pdf.heightOfString(clientLine, { width: width - 24 }) + 2;
      }
      pdf.rect(left, y, width, metaH).fill(PALETTE.ivorySoft);
      pdf.rect(left, y, width, metaH).strokeColor(PALETTE.goldBorder).lineWidth(0.7).stroke();
      let my = y + 7;
      if (subtitleStr) {
        pdf.fillColor(PALETTE.burgundy).font("Times-Bold").fontSize(11.5).text(subtitleStr, left + 12, my, { width: width - 24 });
        my += pdf.heightOfString(subtitleStr, { width: width - 24 }) + 4;
      }
      if (clientLine) {
        pdf.fillColor(PALETTE.ink).font("Helvetica").fontSize(8.6).text(clientLine, left + 12, my, { width: width - 24 });
      }
      y += metaH + 10;
    }

    // Optional Introductory Message
    const introStr = asStr(data.introMessage);
    if (introStr) {
      pdf.font("Helvetica").fontSize(9);
      const introH = pdf.heightOfString(introStr, { width });
      pdf.fillColor(PALETTE.muted).text(introStr, left, y, { width });
      y += introH + 12;
    }

    // Strict 4-column geometry summing exactly to `width` (523.28pt)
    const col1W = 152; // ITEM / PACKAGE
    const col2W = 196; // DESCRIPTION / FLAVOURS
    const col3W = 86;  // UNIT / RATE TYPE
    const col4W = width - col1W - col2W - col3W; // PRICE (~89pt)

    const col1X = left;
    const col2X = left + col1W;
    const col3X = col2X + col2W;
    const col4X = col3X + col3W;
    const cellPadX = 8;
    const cellPadY = 7;

    const drawCategoryBanner = (catName: string, catDesc: string | null | undefined, continued = false) => {
      const label = continued ? `${catName} (Continued)` : catName;
      pdf.rect(left, y, width, 23).fill(PALETTE.burgundy);
      pdf
        .fillColor(PALETTE.ivory)
        .font("Times-Bold")
        .fontSize(11.5)
        .text(label, left + 10, y + 5.5, { width: width - 20 });
      y += 23;

      if (!continued && catDesc) {
        pdf.font("Helvetica-Oblique").fontSize(8.2);
        const cdH = pdf.heightOfString(catDesc, { width: width - 8 });
        pdf.fillColor(PALETTE.burgundy).text(catDesc, left + 2, y + 4, { width: width - 8 });
        y += cdH + 7;
      } else {
        y += 4;
      }
    };

    const drawTableHeader = () => {
      const hdrH = 22;
      pdf.rect(left, y, width, hdrH).fill(PALETTE.ivory);
      pdf.rect(left, y, width, hdrH).strokeColor(PALETTE.goldBorder).lineWidth(0.7).stroke();
      // Vertical column dividers
      pdf.strokeColor(PALETTE.goldBorder).lineWidth(0.5);
      pdf.moveTo(col2X, y).lineTo(col2X, y + hdrH).stroke();
      pdf.moveTo(col3X, y).lineTo(col3X, y + hdrH).stroke();
      pdf.moveTo(col4X, y).lineTo(col4X, y + hdrH).stroke();

      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(7.4)
        .text("ITEM / PACKAGE", col1X + cellPadX, y + 7, { width: col1W - cellPadX * 2 })
        .text("DESCRIPTION / FLAVOURS", col2X + cellPadX, y + 7, { width: col2W - cellPadX * 2 })
        .text("UNIT / RATE TYPE", col3X + cellPadX, y + 7, { width: col3W - cellPadX * 2 })
        .text("PRICE", col4X + cellPadX, y + 7, { width: col4W - cellPadX * 2, align: "right" });
      y += hdrH;
    };

    const measureRow = (item: PriceListPdfProduct) => {
      const activeFlavours = (item.flavours ?? [])
        .filter((f) => f.isAvailable !== false && asStr(f.name))
        .map((f) => asStr(f.name));
      const detailParts: string[] = [];
      if (asStr(item.description)) detailParts.push(asStr(item.description));
      if (activeFlavours.length > 0) {
        const joined = activeFlavours.join(", ");
        if (!asStr(item.description).toLowerCase().includes(joined.toLowerCase())) {
          detailParts.push(`Flavours: ${joined}`);
        }
      }
      const detailText = detailParts.join("\n") || "—";
      const unitText = item.unitLabel || "serving";
      const priceText = formatInr(item.rate, item.pricingMode);

      pdf.font("Helvetica-Bold").fontSize(8.8);
      const h1 = pdf.heightOfString(item.name, { width: col1W - cellPadX * 2 });
      pdf.font("Helvetica").fontSize(8.2);
      const h2 = pdf.heightOfString(detailText, { width: col2W - cellPadX * 2 });
      pdf.font("Helvetica").fontSize(8.2);
      const h3 = pdf.heightOfString(unitText, { width: col3W - cellPadX * 2 });
      pdf.font("Helvetica-Bold").fontSize(8.8);
      const h4 = pdf.heightOfString(priceText, { width: col4W - cellPadX * 2 });

      const rowH = Math.max(24, Math.max(h1, h2, h3, h4) + cellPadY * 2);
      return { detailText, unitText, priceText, rowH };
    };

    for (let cIdx = 0; cIdx < data.categories.length; cIdx += 1) {
      const cat = data.categories[cIdx];
      if (!cat.items.length) continue;

      const sortedItems = sortPriceListItemsAscending(cat.items);
      const numberedName = /^\d+[A-Za-z]?\./.test(cat.name) ? cat.name : `${cIdx + 1}. ${cat.name}`;
      const firstMeasured = measureRow(sortedItems[0]);
      const catDescH = cat.description
        ? pdf.font("Helvetica-Oblique").fontSize(8.2).heightOfString(cat.description, { width: width - 8 }) + 7
        : 4;
      const minBlockH = 23 + catDescH + 22 + firstMeasured.rowH;

      if (y + minBlockH > pageBottomLimit) {
        pdf.addPage();
        y = 38;
      }

      drawCategoryBanner(numberedName, cat.description, false);
      drawTableHeader();

      sortedItems.forEach((item, idx) => {
        const { detailText, unitText, priceText, rowH } = measureRow(item);

        if (y + rowH > pageBottomLimit) {
          pdf.addPage();
          y = 38;
          drawCategoryBanner(numberedName, null, true);
          drawTableHeader();
        }

        pdf.rect(left, y, width, rowH).fill(idx % 2 === 1 ? PALETTE.ivorySoft : "#FFFFFF");
        pdf.rect(left, y, width, rowH).strokeColor(PALETTE.line).lineWidth(0.55).stroke();

        // Crisp vertical column lines matching the reference table
        pdf.strokeColor(PALETTE.line).lineWidth(0.5);
        pdf.moveTo(col2X, y).lineTo(col2X, y + rowH).stroke();
        pdf.moveTo(col3X, y).lineTo(col3X, y + rowH).stroke();
        pdf.moveTo(col4X, y).lineTo(col4X, y + rowH).stroke();

        pdf
          .fillColor(PALETTE.ink)
          .font("Helvetica-Bold")
          .fontSize(8.8)
          .text(item.name, col1X + cellPadX, y + cellPadY, { width: col1W - cellPadX * 2 });

        pdf
          .fillColor(PALETTE.muted)
          .font("Helvetica")
          .fontSize(8.2)
          .text(detailText, col2X + cellPadX, y + cellPadY, { width: col2W - cellPadX * 2 });

        pdf
          .fillColor(PALETTE.muted)
          .font("Helvetica")
          .fontSize(8.2)
          .text(unitText, col3X + cellPadX, y + cellPadY, { width: col3W - cellPadX * 2 });

        pdf
          .fillColor(PALETTE.burgundy)
          .font("Helvetica-Bold")
          .fontSize(8.8)
          .text(priceText, col4X + cellPadX, y + cellPadY, {
            width: col4W - cellPadX * 2,
            align: "right",
          });

        y += rowH;
      });

      y += 14;
    }

    // Custom Terms & Conditions Section
    const cleanTerms = data.terms.map((t) => t.trim()).filter(Boolean);
    if (cleanTerms.length > 0) {
      pdf.font("Helvetica").fontSize(8.6);
      const termHeights = cleanTerms.map((t) => pdf.heightOfString(`• ${t}`, { width: width - 28 }) + 4);
      const headerNeeded = 42;
      if (y + headerNeeded + (termHeights[0] ?? 18) > pageBottomLimit) {
        pdf.addPage();
        y = 38;
      }

      let boxTop = y;
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text("TERMS & CONDITIONS", left + 12, y + 10, { characterSpacing: 1 });
      y += 26;

      cleanTerms.forEach((term, tIdx) => {
        const th = termHeights[tIdx];
        if (y + th > pageBottomLimit) {
          pdf.rect(left, boxTop, width, y - boxTop + 6).strokeColor(PALETTE.goldBorder).lineWidth(0.8).stroke();
          pdf.addPage();
          y = 38;
          boxTop = y;
          pdf
            .fillColor(PALETTE.burgundy)
            .font("Helvetica-Bold")
            .fontSize(9)
            .text("TERMS & CONDITIONS (CONTINUED)", left + 12, y + 8, { characterSpacing: 1 });
          y += 24;
        }
        pdf
          .fillColor(PALETTE.ink)
          .font("Helvetica")
          .fontSize(8.6)
          .text(`• ${term}`, left + 14, y, { width: width - 28 });
        y += th;
      });

      pdf.rect(left, boxTop, width, Math.max(24, y - boxTop + 6)).strokeColor(PALETTE.goldBorder).lineWidth(0.8).stroke();
      y += 16;
    }

    // Optional Closing Message
    const closingStr = asStr(data.closingMessage);
    if (closingStr) {
      pdf.font("Times-Italic").fontSize(10);
      const closeH = pdf.heightOfString(closingStr, { width });
      if (y + closeH + 10 > pageBottomLimit) {
        pdf.addPage();
        y = 38;
      }
      pdf.fillColor(PALETTE.burgundy).text(closingStr, left, y, { width, align: "center" });
    }

    // Branded footer + Page numbers across all pages
    const pageRange = pdf.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i += 1) {
      pdf.switchToPage(i);
      const fy = pdf.page.height - 30;
      pdf.strokeColor(PALETTE.goldBorder).lineWidth(0.6).moveTo(left, fy - 4).lineTo(right, fy - 4).stroke();
      pdf
        .fillColor(PALETTE.muted)
        .font("Helvetica")
        .fontSize(7.5)
        .text(`${bizName} · ${bizSlogan} · ${bizWebsite}`, left, fy, {
          width: width - 64,
        })
        .text(`PAGE ${i + 1} OF ${pageRange.count}`, right - 60, fy, { width: 60, align: "right" });
    }

    pdf.end();
  });
}
