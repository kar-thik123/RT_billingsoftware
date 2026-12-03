import { NextResponse } from "next/server";
import type { SessionUser } from "@/lib/auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function requireAdministrator(user: SessionUser) {
  if (user.role !== "administrator") return jsonError("Administrator access is required", 403);
  return null;
}

export function parseDecimal(value: unknown, label: string, options: { min?: number; max?: number } = {}): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) throw new Error(`${label} must be a valid number`);
  if (options.min !== undefined && number < options.min) throw new Error(`${label} must be at least ${options.min}`);
  if (options.max !== undefined && number > options.max) throw new Error(`${label} cannot exceed ${options.max}`);
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

export function objectValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
