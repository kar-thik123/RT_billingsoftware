export type SharePdfResult =
  | { status: "shared" }
  | { status: "downloaded" }
  | { status: "cancelled" }
  | { status: "error"; message: string };

export type ShareLinkResult =
  | { status: "shared" }
  | { status: "copied" }
  | { status: "cancelled" }
  | { status: "error"; message: string };

export function sanitizePdfFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-");
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = sanitizePdfFilename(filename);
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadPdfFromUrl(pdfUrl: string, filename: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(pdfUrl, { credentials: "same-origin" });
    if (!response.ok) {
      const errJson = (await response.json().catch(() => null)) as { error?: string } | null;
      return { ok: false, error: errJson?.error || "Unable to download PDF" };
    }
    const blob = await response.blob();
    triggerBlobDownload(blob, filename);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unable to download PDF" };
  }
}

export async function sharePdfFile(params: {
  pdfUrl: string;
  filename: string;
  title: string;
  text: string;
}): Promise<SharePdfResult> {
  try {
    const response = await fetch(params.pdfUrl, { credentials: "same-origin" });
    if (!response.ok) {
      const errJson = (await response.json().catch(() => null)) as { error?: string } | null;
      return { status: "error", message: errJson?.error || "Unable to prepare PDF for sharing" };
    }
    const blob = await response.blob();
    const safeName = sanitizePdfFilename(params.filename);
    const file = new File([blob], safeName, { type: "application/pdf" });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: params.title,
          text: params.text,
          files: [file],
        });
        return { status: "shared" };
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return { status: "cancelled" };
        }
        return {
          status: "error",
          message: err instanceof Error ? err.message : "Unable to share PDF",
        };
      }
    }

    // Fallback when native file sharing is unsupported (e.g. desktop browsers)
    triggerBlobDownload(blob, safeName);
    return { status: "downloaded" };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Unable to share PDF",
    };
  }
}

export async function shareDocumentLink(params: {
  url: string;
  title: string;
  text: string;
}): Promise<ShareLinkResult> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: params.url,
      });
      return { status: "shared" };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { status: "cancelled" };
      }
      // Fall through to clipboard fallback on non-abort share failures
    }
  }

  const copied = await copyTextToClipboard(params.url);
  if (copied) return { status: "copied" };
  return { status: "error", message: "Unable to share or copy link" };
}

export function buildWhatsAppShareUrl(phone: string | null | undefined, message: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}
