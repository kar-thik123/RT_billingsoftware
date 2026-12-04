import PDFDocument from "pdfkit";
import { formatDate } from "@/lib/format";
import { MAX_NUMERIC_12_2_PAISE, formatInrFromPaise, parsePaise } from "@/lib/money";

function formatReceiptMoney(value: number | string): string {
  try {
    const paise = parsePaise(value, "Amount", { minPaise: -MAX_NUMERIC_12_2_PAISE });
    return formatInrFromPaise(paise, { prefix: "INR" });
  } catch {
    return "INR 0";
  }
}

function asStr(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export type ReceiptPdfData = {
  receiptNumber: string;
  createdAt: Date | string;
  amount: string;
  type: string;
  method: string;
  paymentDate: string;
  transactionReference?: string | null;
  notes?: string | null;
  invoiceNumber: string;
  quotationNumber?: string | null;
  customerName: string;
  balanceAmount?: string | number | null;
  business?: Record<string, unknown>;
};

export function renderReceiptPdf(data: ReceiptPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A5",
      margin: 35,
      info: { Title: `Royal Treats receipt ${data.receiptNumber}`, Author: "Royal Treats" },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    const biz = data.business ?? {};
    const bizName = (asStr(biz.name) || "Royal Treats").toUpperCase();
    const bizSlogan = asStr(biz.slogan) || "Treats for Every Celebration";
    const bizPhones = asStr(biz.phone) || "9486384911, 9080220839, 7904100277";
    const bizWebsite = asStr(biz.website) || "https://royaltreats.in.net/";
    const bizAddress = asStr(biz.address) || "Kanuvai, Coimbatore - 641108";

    const right = doc.page.width - 35;
    doc.moveTo(35, 28).lineTo(right, 28).lineWidth(2).strokeColor("#c6a76b").stroke();
    doc.circle(57, 62, 17).lineWidth(1).strokeColor("#c6a76b").stroke();
    doc.fillColor("#55222e").font("Times-Bold").fontSize(10).text("RT", 47, 57, { width: 20, align: "center" });
    doc.fillColor("#55222e").font("Times-Bold").fontSize(16).text(bizName, 84, 44);
    doc.fillColor("#8d7c68").font("Times-Italic").fontSize(8).text(bizSlogan, 84, 63);
    doc.fillColor("#8d7c68").font("Helvetica").fontSize(7.2).text(`${bizAddress} · Ph: ${bizPhones}`, 84, 75, { width: right - 84 });

    doc.moveTo(35, 98).lineTo(right, 98).lineWidth(0.6).strokeColor("#e9e2d7").stroke();
    doc.fillColor("#9a784a").font("Helvetica-Bold").fontSize(7).text("PAYMENT RECEIPT", 35, 112, { characterSpacing: 1.3 });
    doc.fillColor("#382a29").font("Times-Roman").fontSize(19).text(data.receiptNumber, 35, 126);
    doc
      .fillColor(data.type === "refund" ? "#a65351" : "#5e7757")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(data.type === "refund" ? "REFUND RECORDED" : "PAYMENT RECEIVED", 35, 152);

    const lines: Array<[string, string]> = [
      ["Received from", data.customerName],
      ["Invoice", data.quotationNumber ? `${data.invoiceNumber} (Ref: ${data.quotationNumber})` : data.invoiceNumber],
      ["Payment date", formatDate(data.paymentDate)],
      ["Method", data.method.replaceAll("_", " ")],
      ["Reference", data.transactionReference || "—"],
      ["Recorded", formatDate(data.createdAt instanceof Date ? data.createdAt : new Date(data.createdAt))],
    ];
    if (data.balanceAmount !== undefined && data.balanceAmount !== null) {
      lines.push(["Remaining balance", formatReceiptMoney(data.balanceAmount)]);
    }

    let y = 180;
    for (const [label, value] of lines) {
      doc.fillColor("#9a8e84").font("Helvetica").fontSize(8).text(label, 35, y, { width: 135 });
      doc.fillColor("#51443f").font("Helvetica-Bold").fontSize(8).text(value, 174, y, { width: right - 174 });
      doc.moveTo(35, y + 16).lineTo(right, y + 16).lineWidth(0.35).strokeColor("#eee9e1").stroke();
      y += 23;
    }

    y += 6;
    doc.roundedRect(35, y, right - 35, 45, 5).fill("#f7f2e9");
    doc
      .fillColor("#7a6b5c")
      .font("Helvetica-Bold")
      .fontSize(7)
      .text(data.type === "refund" ? "REFUNDED AMOUNT" : "AMOUNT RECEIVED", 48, y + 9, { characterSpacing: 0.8 });
    doc.fillColor("#55222e").font("Times-Roman").fontSize(19).text(formatReceiptMoney(data.amount), 48, y + 21);

    if (data.notes) {
      doc.fillColor("#80756c").font("Helvetica").fontSize(7.8).text(data.notes, 35, y + 54, { width: right - 35 });
    }

    doc
      .fillColor("#9b8e81")
      .font("Times-Italic")
      .fontSize(8.5)
      .text(`Thank you for celebrating with Royal Treats · ${bizWebsite}`, 35, doc.page.height - 38, {
        width: right - 35,
        align: "center",
      });
    doc.end();
  });
}
