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
  burgundyDark: "#3F0915",
  ivory: "#FAF1DF",
  ivorySoft: "#FDF9F0",
  gold: "#C89D4C",
  goldBorder: "#DFC388",
  ink: "#2A181B",
  muted: "#6B5549",
  line: "#EAD8B8",
};

function asStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function formatInr(value: string | number): string {
  const num = Number(value ?? 0);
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
    const width = right - left;
    const pageBottomLimit = pdf.page.height - 54;

    const biz = data.business ?? {};
    const bizName = asStr(biz.name) || "Royal Treats";
    const bizSlogan = asStr(biz.slogan) || "Treats for Every Celebration";
    const bizProprietor = asStr(biz.proprietorName) || "S. Ganesan";
    const bizPhones = asStr(biz.phone) || "9486384911, 9080220839, 7904100277";
    const bizEmail = asStr(biz.email) || "royaltreats.booking@gmail.com";
    const bizWebsite = asStr(biz.website) || "https://royaltreats.in.net/";
    const bizAddress = asStr(biz.address) || "Kanuvai, Coimbatore - 641108";

    // Top Royal Treats accent bars
    pdf.rect(left, 28, width, 6).fill(PALETTE.burgundy);
    pdf.rect(left, 34, width, 2).fill(PALETTE.gold);

    // Header Hero Card
    const headerTop = 36;
    const headerHeight = 96;
    pdf.rect(left, headerTop, width, headerHeight).fill(PALETTE.ivory);
    pdf.rect(left, headerTop, width, headerHeight).strokeColor(PALETTE.goldBorder).lineWidth(0.9).stroke();

    const panelW = 190;
    pdf.rect(right - panelW, headerTop, panelW, headerHeight).fill(PALETTE.burgundy);
    pdf.rect(right - panelW, headerTop, 2.5, headerHeight).fill(PALETTE.gold);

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

    // Right Burgundy Panel: Price List Title, Rate Tier, Proprietor
    pdf
      .fillColor(PALETTE.gold)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(data.rateType === "caterer" ? "CATERER PRICE LIST" : "CLIENT PRICE LIST", right - panelW + 12, headerTop + 12, {
        width: panelW - 24,
        align: "right",
        characterSpacing: 1.4,
      });
    pdf
      .fillColor("#FFFFFF")
      .font("Times-Bold")
      .fontSize(12.5)
      .text(titleText, right - panelW + 12, headerTop + 26, {
        width: panelW - 24,
        align: "right",
        height: 36,
      });
    pdf
      .fillColor("#F2D492")
      .font("Times-Bold")
      .fontSize(8.5)
      .text(`Proprietor: ${bizProprietor}`, right - panelW + 12, headerTop + 72, {
        width: panelW - 24,
        align: "right",
      });

    let y = headerTop + headerHeight + 14;

    // Subtitle / Client / Event / Date Strip (if any)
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
        pdf.font("Times-Bold").fontSize(12);
        metaH += pdf.heightOfString(subtitleStr, { width: width - 24 }) + 4;
      }
      if (clientLine) {
        pdf.font("Helvetica").fontSize(8.8);
        metaH += pdf.heightOfString(clientLine, { width: width - 24 }) + 2;
      }
      pdf.rect(left, y, width, metaH).fill(PALETTE.ivorySoft);
      pdf.rect(left, y, width, metaH).strokeColor(PALETTE.goldBorder).lineWidth(0.7).stroke();
      let my = y + 8;
      if (subtitleStr) {
        pdf.fillColor(PALETTE.burgundy).font("Times-Bold").fontSize(12).text(subtitleStr, left + 12, my, { width: width - 24 });
        my += pdf.heightOfString(subtitleStr, { width: width - 24 }) + 4;
      }
      if (clientLine) {
        pdf.fillColor(PALETTE.ink).font("Helvetica").fontSize(8.8).text(clientLine, left + 12, my, { width: width - 24 });
      }
      y += metaH + 12;
    }

    // Optional Introductory Message
    const introStr = asStr(data.introMessage);
    if (introStr) {
      pdf.font("Helvetica").fontSize(9.2);
      const introH = pdf.heightOfString(introStr, { width });
      pdf.fillColor(PALETTE.muted).text(introStr, left, y, { width });
      y += introH + 14;
    }

    // Column geometry
    const itemColW = 195;
    const descColW = 175;
    const unitColW = 72;
    const rateColW = width - itemColW - descColW - unitColW;
    const itemX = left + 8;
    const descX = left + itemColW + 6;
    const unitX = left + itemColW + descColW + 4;
    const rateX = left + itemColW + descColW + unitColW;

    const drawCategoryBanner = (catName: string, catDesc: string | null | undefined, continued = false) => {
      const label = continued ? `${catName} (Continued)` : catName;
      pdf.rect(left, y, width, 24).fill(PALETTE.burgundy);
      pdf.rect(left, y + 24, width, 1.5).fill(PALETTE.gold);
      pdf
        .fillColor(PALETTE.ivory)
        .font("Times-Bold")
        .fontSize(11.5)
        .text(label, left + 10, y + 6, { width: width - 20 });
      y += 26;

      if (!continued && catDesc) {
        pdf.font("Helvetica-Oblique").fontSize(8);
        const cdH = pdf.heightOfString(catDesc, { width: width - 16 });
        pdf.fillColor(PALETTE.muted).text(catDesc, left + 8, y + 4, { width: width - 16 });
        y += cdH + 6;
      }
    };

    const drawTableHeader = () => {
      pdf.rect(left, y, width, 20).fill(PALETTE.ivory);
      pdf.rect(left, y, width, 20).strokeColor(PALETTE.goldBorder).lineWidth(0.6).stroke();
      pdf
        .fillColor(PALETTE.burgundy)
        .font("Helvetica-Bold")
        .fontSize(7.6)
        .text("ITEM / COUNTER", itemX, y + 6, { width: itemColW - 10, characterSpacing: 0.6 })
        .text("DESCRIPTION / FLAVOURS", descX, y + 6, { width: descColW - 10, characterSpacing: 0.6 })
        .text("UNIT", unitX, y + 6, { width: unitColW - 8, align: "center", characterSpacing: 0.6 })
        .text("PRICE", rateX, y + 6, { width: rateColW - 10, align: "right", characterSpacing: 0.6 });
      y += 20;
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
      const detailText = detailParts.join("\n");

      pdf.font("Helvetica-Bold").fontSize(9.2);
      const nameH = pdf.heightOfString(item.name, { width: itemColW - 12 });
      pdf.font("Helvetica").fontSize(8);
      const detailH = detailText ? pdf.heightOfString(detailText, { width: descColW - 12 }) : 10;
      const rowH = Math.max(24, Math.max(nameH, detailH) + 12);
      return { detailText, rowH };
    };

    for (const cat of data.categories) {
      if (!cat.items.length) continue;

      const firstMeasured = measureRow(cat.items[0]);
      const catDescH = cat.description ? pdf.font("Helvetica-Oblique").fontSize(8).heightOfString(cat.description, { width: width - 16 }) + 6 : 0;
      const minBlockH = 26 + catDescH + 20 + firstMeasured.rowH;

      // Keep category header + table header + first row together
      if (y + minBlockH > pageBottomLimit) {
        pdf.addPage();
        y = 38;
      }

      drawCategoryBanner(cat.name, cat.description, false);
      drawTableHeader();

      cat.items.forEach((item, idx) => {
        const { detailText, rowH } = measureRow(item);

        if (y + rowH > pageBottomLimit) {
          pdf.addPage();
          y = 38;
          drawCategoryBanner(cat.name, null, true);
          drawTableHeader();
        }

        if (idx % 2 === 1) {
          pdf.rect(left, y, width, rowH).fill(PALETTE.ivorySoft);
        }

        pdf
          .fillColor(PALETTE.ink)
          .font("Helvetica-Bold")
          .fontSize(9.2)
          .text(item.name, itemX, y + 6, { width: itemColW - 12 });

        if (detailText) {
          pdf
            .fillColor(PALETTE.muted)
            .font("Helvetica")
            .fontSize(8)
            .text(detailText, descX, y + 6, { width: descColW - 12 });
        }

        pdf
          .fillColor(PALETTE.muted)
          .font("Helvetica")
          .fontSize(8.2)
          .text(item.unitLabel || "serving", unitX, y + 6, { width: unitColW - 8, align: "center" });

        pdf
          .fillColor(PALETTE.burgundy)
          .font("Helvetica-Bold")
          .fontSize(9.2)
          .text(formatInr(item.rate), rateX, y + 6, { width: rateColW - 10, align: "right" });

        pdf
          .strokeColor(PALETTE.line)
          .lineWidth(0.5)
          .moveTo(left, y + rowH)
          .lineTo(right, y + rowH)
          .stroke();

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
          // Close current box border cleanly before page break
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
        .text(`${bizName} · ${bizSlogan} · ${bizWebsite} · Ph: ${bizPhones}`, left, fy, {
          width: width - 64,
        })
        .text(`Page ${i + 1} of ${pageRange.count}`, right - 60, fy, { width: 60, align: "right" });
    }

    pdf.end();
  });
}
