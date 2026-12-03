import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requireAdministrator } from "@/lib/http";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function imageExtension(buffer: Buffer): "jpg" | "png" | "webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to upload product images" }, { status: 401 });
  const forbidden = requireAdministrator(user);
  if (forbidden) return forbidden;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file" }, { status: 400 });
  if (file.size < 1 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Image files must be smaller than 5 MB" }, { status: 413 });
  const buffer = Buffer.from(await file.arrayBuffer());
  const extension = imageExtension(buffer);
  if (!extension) return NextResponse.json({ error: "Use a valid JPEG, PNG, or WebP image" }, { status: 415 });
  const fileName = `product-${randomUUID()}.${extension}`;
  const directory = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, fileName), buffer, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/products/${fileName}` }, { status: 201 });
}
