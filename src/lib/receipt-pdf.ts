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

type ReceiptPdfData = {
  receiptNumber: string;
  createdAt: Date | string;
  amount: string;
  type: string;
  method: string;
  paymentDate: string;
  transactionReference?: string | null;
  notes?: string | null;
  invoiceNumber: string;
  customerName: string;
};

export function renderReceiptPdf(data: ReceiptPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A5", margin: 35, info: { Title: `Royal Treats receipt ${data.receiptNumber}`, Author: "Royal Treats" } });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    const right = doc.page.width - 35;
    doc.moveTo(35, 31).lineTo(right, 31).lineWidth(2).strokeColor("#c6a76b").stroke();
    doc.circle(57, 66, 17).lineWidth(1).strokeColor("#c6a76b").stroke();
    doc.fillColor("#55222e").font("Times-Bold").fontSize(10).text("RT", 47, 61, { width: 20, align: "center" });
    doc.fillColor("#55222e").font("Times-Bold").fontSize(17).text("ROYAL TREATS", 84, 52);
    doc.fillColor("#8d7c68").font("Times-Italic").fontSize(8).text("Treats for Every Celebration", 85, 72);
    doc.moveTo(35, 101).lineTo(right, 101).lineWidth(.6).strokeColor("#e9e2d7").stroke();
    doc.fillColor("#9a784a").font("Helvetica-Bold").fontSize(7).text("PAYMENT RECEIPT", 35, 119, { characterSpacing: 1.3 });
    doc.fillColor("#382a29").font("Times-Roman").fontSize(20).text(data.receiptNumber, 35, 135);
    doc.fillColor("#5e7757").font("Helvetica-Bold").fontSize(8).text(data.type === "refund" ? "REFUND RECORDED" : "PAYMENT RECEIVED", 35, 165);
    const lines: Array<[string, string]> = [
      ["Received from", data.customerName],
      ["Invoice", data.invoiceNumber],
      ["Payment date", formatDate(data.paymentDate)],
      ["Method", data.method.replaceAll("_", " ")],
      ["Reference", data.transactionReference || "—"],
      ["Recorded", formatDate(data.createdAt instanceof Date ? data.createdAt : new Date(data.createdAt))],
    ];
    let y = 199;
    for (const [label, value] of lines) {
      doc.fillColor("#9a8e84").font("Helvetica").fontSize(8).text(label, 35, y, { width: 145 });
      doc.fillColor("#51443f").font("Helvetica-Bold").fontSize(8).text(value, 182, y, { width: right - 182 });
      doc.moveTo(35, y + 18).lineTo(right, y + 18).lineWidth(.35).strokeColor("#eee9e1").stroke();
      y += 27;
    }
    y += 8;
    doc.roundedRect(35, y, right - 35, 47, 5).fill("#f7f2e9");
    doc.fillColor("#7a6b5c").font("Helvetica-Bold").fontSize(7).text(data.type === "refund" ? "REFUNDED AMOUNT" : "AMOUNT RECEIVED", 48, y + 10, { characterSpacing: .8 });
    doc.fillColor("#55222e").font("Times-Roman").fontSize(20).text(formatReceiptMoney(data.amount), 48, y + 22);
    if (data.notes) doc.fillColor("#80756c").font("Helvetica").fontSize(8).text(data.notes, 35, y + 59, { width: right - 35 });
    doc.fillColor("#9b8e81").font("Times-Italic").fontSize(9).text("Thank you for celebrating with Royal Treats · https://royaltreats.in.net/", 35, doc.page.height - 45, { width: right - 35, align: "center" });
    doc.end();
  });
}
