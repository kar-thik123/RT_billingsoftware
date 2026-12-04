const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

function parseValidOrigin(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function isLocalhostOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return LOCAL_HOSTNAMES.has(hostname.toLowerCase());
  } catch {
    return true;
  }
}

/**
 * Resolves the canonical public origin for customer-facing links.
 * Priority: APP_URL -> NEXT_PUBLIC_APP_URL -> reverse-proxy headers -> request URL (dev only).
 * Rejects localhost/127.0.0.1 when NODE_ENV === "production".
 */
export function getPublicAppOrigin(request?: Request): string {
  const isProd = process.env.NODE_ENV === "production";

  const envCandidates = [process.env.APP_URL, process.env.NEXT_PUBLIC_APP_URL];
  for (const candidate of envCandidates) {
    if (!candidate) continue;
    const origin = parseValidOrigin(candidate);
    if (!origin) {
      throw new Error(`Invalid configured application URL: ${candidate}`);
    }
    if (isProd && isLocalhostOrigin(origin)) {
      throw new Error("APP_URL cannot point to localhost or 127.0.0.1 in production.");
    }
    return origin;
  }

  if (request) {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host")?.split(",")[0]?.trim();
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();

    if (host) {
      const proto = forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : isProd
          ? "https"
          : "http";
      const headerOrigin = parseValidOrigin(`${proto}://${host}`);
      if (headerOrigin && (!isProd || !isLocalhostOrigin(headerOrigin))) {
        return headerOrigin;
      }
    }

    const reqOrigin = parseValidOrigin(request.url);
    if (reqOrigin && (!isProd || !isLocalhostOrigin(reqOrigin))) {
      return reqOrigin;
    }
  }

  if (isProd) {
    throw new Error(
      "Canonical production APP_URL is not configured. Set APP_URL in the environment (e.g. https://royaltreats.info).",
    );
  }

  return "http://localhost:3000";
}

export function buildPublicDocumentUrl(
  kind: "quotation" | "invoice" | "receipt",
  token: string,
  request?: Request,
): string {
  const origin = getPublicAppOrigin(request);
  return `${origin}/${kind}/${encodeURIComponent(token)}`;
}
