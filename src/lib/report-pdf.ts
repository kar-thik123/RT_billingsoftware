import PDFDocument from "pdfkit";
import { MAX_NUMERIC_12_2_PAISE, formatInrFromPaise, parsePaise } from "@/lib/money";

export type ReportPdfData = {
  from: string | null;
  to: string | null;
  summary: Record<string, number>;
  productSales: Array<{ productName: string; quantity: string; revenue: string }>;
  counterSales: Array<{ categoryName: string; revenue: string }>;
  monthlyRevenue: Array<{ month: string; revenue: string }>;
};

function money(value: number | string) {
  try {
    const paise = parsePaise(value, "Amount", { minPaise: -MAX_NUMERIC_12_2_PAISE });
    return formatInrFromPaise(paise, { prefix: "INR" });
  } catch {
    return "INR 0";
  }
}

export function renderReportsPdf(data: ReportPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: "Royal Treats business report", Author: "Royal Treats" } });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    const right = doc.page.width - 48;
    doc.moveTo(48, 40).lineTo(right, 40).lineWidth(2).strokeColor("#c6a76b").stroke();
    doc.circle(68, 76, 17).lineWidth(1).strokeColor("#c6a76b").stroke();
    doc.fillColor("#55222e").font("Times-Bold").fontSize(10).text("RT", 58, 71, { width: 20, align: "center" });
    doc.fillColor("#55222e").font("Times-Bold").fontSize(20).text("ROYAL TREATS", 97, 60);
    doc.fillColor("#8d7c68").font("Times-Italic").fontSize(9).text("Treats for Every Celebration", 98, 84);
    doc.fillColor("#9a784a").font("Helvetica-Bold").fontSize(8).text("BUSINESS REPORT", 353, 63, { width: right - 353, align: "right", characterSpacing: 1.2 });
    doc.fillColor("#81766c").font("Helvetica").fontSize(8).text(`${data.from || "All time"} — ${data.to || "Today"}`, 353, 81, { width: right - 353, align: "right" });
    doc.moveTo(48, 111).lineTo(right, 111).lineWidth(.6).strokeColor("#e9e2d7").stroke();

    const cards = [
      ["QUOTATIONS", data.summary.quotations ?? 0], ["APPROVED", data.summary.approved ?? 0],
      ["INVOICES", data.summary.invoices ?? 0], ["REVENUE", money(data.summary.revenue ?? 0)],
    ];
    const gap = 10;
    const cardWidth = (right - 48 - gap * 3) / 4;
    cards.forEach(([label, value], index) => {
      const x = 48 + index * (cardWidth + gap);
      doc.roundedRect(x, 130, cardWidth, 61, 6).fill("#fbf8f1");
      doc.fillColor("#9a8f84").font("Helvetica-Bold").fontSize(6.5).text(String(label), x + 10, 142, { characterSpacing: .6 });
      doc.fillColor("#4b302f").font("Times-Roman").fontSize(index === 3 ? 13 : 18).text(String(value), x + 10, 158, { width: cardWidth - 18 });
    });

    let y = 222;
    const section = (title: string) => {
      doc.fillColor("#4c3732").font("Times-Roman").fontSize(14).text(title, 48, y);
      y += 23;
    };
    section("Monthly revenue");
    doc.roundedRect(48, y, right - 48, 18, 3).fill("#55222e");
    doc.fillColor("#fff9f0").font("Helvetica-Bold").fontSize(7).text("MONTH", 58, y + 6, { width: 200 });
    doc.text("REVENUE", right - 125, y + 6, { width: 110, align: "right" });
    y += 20;
    for (const row of data.monthlyRevenue.slice(-7)) {
      doc.fillColor("#5b5048").font("Helvetica").fontSize(8).text(row.month, 58, y + 6, { width: 200 });
      doc.text(money(row.revenue), right - 125, y + 6, { width: 110, align: "right" });
      doc.moveTo(48, y + 20).lineTo(right, y + 20).lineWidth(.35).strokeColor("#eee9e1").stroke();
      y += 22;
    }
    y += 20;
    section("Product sales");
    doc.roundedRect(48, y, right - 48, 18, 3).fill("#55222e");
    doc.fillColor("#fff9f0").font("Helvetica-Bold").fontSize(7).text("PRODUCT", 58, y + 6, { width: 270 });
    doc.text("QTY", right - 185, y + 6, { width: 60, align: "right" });
    doc.text("REVENUE", right - 115, y + 6, { width: 105, align: "right" });
    y += 20;
    for (const row of data.productSales.slice(0, 10)) {
      if (y > doc.page.height - 125) { doc.addPage(); y = 48; }
      doc.fillColor("#5b5048").font("Helvetica").fontSize(8).text(row.productName, 58, y + 6, { width: 270, ellipsis: true });
      doc.text(Number(row.quantity).toLocaleString("en-IN"), right - 185, y + 6, { width: 60, align: "right" });
      doc.text(money(row.revenue), right - 115, y + 6, { width: 105, align: "right" });
      doc.moveTo(48, y + 20).lineTo(right, y + 20).lineWidth(.35).strokeColor("#eee9e1").stroke();
      y += 22;
    }
    y += 14;
    if (y < doc.page.height - 105) {
      section("Counter performance");
      for (const row of data.counterSales.slice(0, 7)) {
        doc.fillColor("#5b5048").font("Helvetica").fontSize(8).text(row.categoryName, 52, y, { width: 300 });
        doc.text(money(row.revenue), right - 130, y, { width: 120, align: "right" });
        y += 17;
      }
    }
    doc.moveTo(48, doc.page.height - 42).lineTo(right, doc.page.height - 42).lineWidth(.5).strokeColor("#e9e2d7").stroke();
    doc.fillColor("#9b8e81").font("Times-Italic").fontSize(9).text("Made with care, for every celebration.", 48, doc.page.height - 32, { width: right - 48, align: "center" });
    doc.end();
  });
}
