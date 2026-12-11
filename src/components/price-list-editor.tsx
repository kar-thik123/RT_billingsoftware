"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { formatCurrency } from "@/lib/format";
import { sharePdfFile, triggerBlobDownload } from "@/lib/share";

type RateType = "client" | "caterer";

type ApiFlavour = {
  id: string;
  name: string;
  priceModifier?: string;
  isAvailable?: boolean;
};

type ApiCategory = {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
};

type ApiProduct = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string | null;
  basePrice: string;
  catererPrice: string | null;
  unitLabel: string;
  isAvailable: boolean;
  flavours: ApiFlavour[];
};

type EditableFlavour = {
  key: string;
  name: string;
  priceModifier: string;
  isAvailable: boolean;
};

type EditableCategory = {
  key: string;
  id?: string;
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
};

type EditableProduct = {
  key: string;
  id?: string;
  categoryKey: string;
  name: string;
  description: string;
  unitLabel: string;
  basePrice: string;
  catererPrice: string;
  isAvailable: boolean;
  flavours: EditableFlavour[];
};

const SUGGESTED_TERM_PRESETS: Array<{ group: string; label: string; text: string }> = [
  { group: "Transport", label: "Transport Included", text: "Transport is included for this event location." },
  { group: "Transport", label: "Transport Extra", text: "Transport and logistics charges are extra as applicable." },
  { group: "Transport", label: "Transport – Custom Based", text: "Transport charges will be finalized based on venue distance and setup requirements." },
  { group: "Stall & Counter", label: "New Stall Required", text: "A dedicated new stall setup is required at the venue." },
  { group: "Stall & Counter", label: "New Counter Required", text: "A dedicated new live counter setup is required at the venue." },
  { group: "Stall & Counter", label: "Existing Stall / Counter", text: "Service will be arranged using the existing stall/counter space at the venue." },
  { group: "Service", label: "Booking Confirmation", text: "Booking is confirmed upon receipt of advance payment." },
  { group: "Service", label: "Service Duration", text: "Standard live counter service duration applies as agreed for the event." },
  { group: "Service", label: "Additional Setup / Power", text: "Client/venue to provide required electrical power point and table space for live counters." },
];

function makeKey(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PriceListEditor({ role }: { role: "administrator" | "staff" }) {
  const isAdmin = role === "administrator";

  const [rateType, setRateType] = useState<RateType>("client");
  const [title, setTitle] = useState("Royal Treats — Event Price List");
  const [subtitle, setSubtitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [eventName, setEventName] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [introMessage, setIntroMessage] = useState("");
  const [closingMessage, setClosingMessage] = useState("");
  const [terms, setTerms] = useState<string[]>([]);
  const [newTermInput, setNewTermInput] = useState("");

  const [categories, setCategories] = useState<EditableCategory[]>([]);
  const [products, setProducts] = useState<EditableProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [expandedFlavoursKey, setExpandedFlavoursKey] = useState<string | null>(null);
  const [newFlavourInputs, setNewFlavourInputs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/catalog/products", { credentials: "same-origin" });
      const json = (await res.json().catch(() => ({}))) as {
        categories?: ApiCategory[];
        products?: ApiProduct[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Unable to load catalogue");

      const catKeyById = new Map<string, string>();
      const nextCats: EditableCategory[] = (json.categories ?? []).map((c, idx) => {
        const key = c.id;
        catKeyById.set(c.id, key);
        return {
          key,
          id: c.id,
          name: c.name,
          description: c.description ?? "",
          displayOrder: c.displayOrder ?? idx + 1,
          isActive: c.isActive,
        };
      });

      const nextProds: EditableProduct[] = (json.products ?? []).map((p) => ({
        key: p.id,
        id: p.id,
        categoryKey: catKeyById.get(p.categoryId) ?? p.categoryId,
        name: p.name,
        description: p.description ?? "",
        unitLabel: p.unitLabel || "serving",
        basePrice: p.basePrice ?? "0.00",
        catererPrice: p.catererPrice ?? p.basePrice ?? "0.00",
        isAvailable: p.isAvailable,
        flavours: (p.flavours ?? []).map((f) => ({
          key: f.id,
          name: f.name,
          priceModifier: f.priceModifier ?? "0.00",
          isAvailable: f.isAvailable !== false,
        })),
      }));

      setCategories(nextCats);
      setProducts(nextProds);
      setDirty(false);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Unable to load catalogue", error: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadCatalog();
    });
    return () => {
      active = false;
    };
  }, [loadCatalog]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!dirty) return;
    function handleBeforeUnload(ev: BeforeUnloadEvent) {
      ev.preventDefault();
      ev.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    return () => {
      if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
    };
  }, [previewPdfUrl]);

  function getSelectedRate(p: EditableProduct): string {
    return rateType === "caterer" ? p.catererPrice : p.basePrice;
  }

  function updateProductRate(prodKey: string, nextRate: string) {
    setDirty(true);
    setProducts((prev) =>
      prev.map((p) =>
        p.key === prodKey
          ? rateType === "caterer"
            ? { ...p, catererPrice: nextRate }
            : { ...p, basePrice: nextRate }
          : p,
      ),
    );
  }

  function updateProductField(prodKey: string, patch: Partial<EditableProduct>) {
    setDirty(true);
    setProducts((prev) => prev.map((p) => (p.key === prodKey ? { ...p, ...patch } : p)));
  }

  function addCategory() {
    setDirty(true);
    const nextOrder = categories.length + 1;
    setCategories((prev) => [
      ...prev,
      {
        key: makeKey("cat"),
        name: `New Category ${nextOrder}`,
        description: "",
        displayOrder: nextOrder,
        isActive: true,
      },
    ]);
  }

  function moveCategory(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    setDirty(true);
    setCategories((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((c, idx) => ({ ...c, displayOrder: idx + 1 }));
    });
  }

  function addProduct(categoryKey: string) {
    setDirty(true);
    setProducts((prev) => [
      ...prev,
      {
        key: makeKey("prod"),
        categoryKey,
        name: "New Product",
        description: "",
        unitLabel: "serving",
        basePrice: "0.00",
        catererPrice: "0.00",
        isAvailable: true,
        flavours: [],
      },
    ]);
  }

  function moveProductInCategory(catKey: string, prodKey: string, delta: -1 | 1) {
    setDirty(true);
    setProducts((prev) => {
      const inCatIndices = prev
        .map((p, idx) => (p.categoryKey === catKey ? idx : -1))
        .filter((idx) => idx !== -1);
      const pos = inCatIndices.findIndex((idx) => prev[idx].key === prodKey);
      const targetPos = pos + delta;
      if (pos === -1 || targetPos < 0 || targetPos >= inCatIndices.length) return prev;
      const fromIdx = inCatIndices[pos];
      const toIdx = inCatIndices[targetPos];
      const next = [...prev];
      const temp = next[fromIdx];
      next[fromIdx] = next[toIdx];
      next[toIdx] = temp;
      return next;
    });
  }

  function resetDocumentFields() {
    setTitle("Royal Treats — Event Price List");
    setSubtitle("");
    setClientName("");
    setEventName("");
    setDocumentDate("");
    setIntroMessage("");
    setClosingMessage("");
    setTerms([]);
    setNewTermInput("");
    setToast({ message: "Cleared custom document details and terms for a fresh client price list" });
  }

  async function saveCatalogueChanges() {
    if (!isAdmin) {
      setToast({ message: "Only administrators can save catalogue changes", error: true });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        rateType,
        categories: categories.map((c, idx) => ({
          id: c.id,
          clientKey: c.key,
          name: c.name,
          description: c.description,
          displayOrder: idx + 1,
          isActive: c.isActive,
        })),
        products: products.map((p) => ({
          id: p.id,
          categoryId: categories.find((c) => c.key === p.categoryKey)?.id,
          categoryClientKey: p.categoryKey,
          name: p.name,
          description: p.description,
          unitLabel: p.unitLabel,
          rate: getSelectedRate(p),
          isAvailable: p.isAvailable,
          flavours: p.flavours.map((f) => ({
            name: f.name,
            priceModifier: f.priceModifier,
            isAvailable: f.isAvailable,
          })),
        })),
      };

      const res = await fetch("/api/price-list/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        categoriesCreated?: number;
        categoriesUpdated?: number;
        productsCreated?: number;
        productsUpdated?: number;
      };
      if (!res.ok) throw new Error(json.error || "Unable to save catalogue changes");

      setConfirmSaveOpen(false);
      await loadCatalog();
      setToast({
        message: `Saved ${rateType === "client" ? "Client" : "Caterer"} catalogue (${json.productsUpdated ?? 0} updated, ${json.productsCreated ?? 0} added).`,
      });
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Unable to save catalogue", error: true });
    } finally {
      setSaving(false);
    }
  }

  function buildPdfPayload() {
    const activeCats = categories.filter((c) => c.isActive);
    return {
      title: title.trim() || "Royal Treats — Event Price List",
      subtitle: subtitle.trim() || null,
      rateType,
      clientName: clientName.trim() || null,
      eventName: eventName.trim() || null,
      documentDate: documentDate.trim() || null,
      introMessage: introMessage.trim() || null,
      closingMessage: closingMessage.trim() || null,
      terms: terms.map((t) => t.trim()).filter(Boolean),
      categories: activeCats
        .map((cat) => ({
          name: cat.name,
          description: cat.description || null,
          items: products
            .filter((p) => p.categoryKey === cat.key && p.isAvailable)
            .map((p) => ({
              name: p.name,
              description: p.description || null,
              unitLabel: p.unitLabel || "serving",
              rate: getSelectedRate(p),
              flavours: p.flavours.filter((f) => f.isAvailable).map((f) => ({ name: f.name, isAvailable: true })),
            })),
        }))
        .filter((c) => c.items.length > 0),
    };
  }

  async function fetchPdfBlob(download = false): Promise<{ blob: Blob; filename: string } | null> {
    setPdfBusy(true);
    try {
      const payload = buildPdfPayload();
      const res = await fetch(`/api/price-list/pdf${download ? "?download=1" : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Unable to generate PDF");
      }
      const blob = await res.blob();
      const slug = payload.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "price-list";
      return { blob, filename: `Royal-Treats-${slug}.pdf` };
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Unable to generate PDF", error: true });
      return null;
    } finally {
      setPdfBusy(false);
    }
  }

  async function handlePreviewPdf() {
    const res = await fetchPdfBlob(false);
    if (!res) return;
    if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
    setPreviewPdfUrl(URL.createObjectURL(res.blob));
  }

  async function handleDownloadPdf() {
    const res = await fetchPdfBlob(true);
    if (!res) return;
    triggerBlobDownload(res.blob, res.filename);
    setToast({ message: "Price list PDF downloaded" });
  }

  async function handleSharePdf() {
    const res = await fetchPdfBlob(true);
    if (!res) return;
    const file = new File([res.blob], res.filename, { type: "application/pdf" });
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: title.trim() || "Royal Treats Price List",
          text: `${title.trim() || "Royal Treats Price List"} (${rateType === "caterer" ? "Caterer" : "Client"} rates)`,
          files: [file],
        });
        setToast({ message: "Price list PDF shared" });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    triggerBlobDownload(res.blob, res.filename);
    setToast({ message: "PDF downloaded — share the file from your device" });
  }

  function handlePrintPdf() {
    if (previewPdfUrl) {
      const w = window.open(previewPdfUrl, "_blank", "noopener,noreferrer");
      w?.print();
      return;
    }
    void handlePreviewPdf();
  }

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((c) => {
      if (!showInactive && !c.isActive) return false;
      if (!q) return true;
      if (c.name.toLowerCase().includes(q)) return true;
      return products.some(
        (p) =>
          p.categoryKey === c.key &&
          (showInactive || p.isAvailable) &&
          (p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.flavours.some((f) => f.name.toLowerCase().includes(q))),
      );
    });
  }, [categories, products, searchQuery, showInactive]);

  const inactiveCount = useMemo(
    () => categories.filter((c) => !c.isActive).length + products.filter((p) => !p.isAvailable).length,
    [categories, products],
  );

  if (loading) {
    return (
      <section className="panel">
        <div className="empty-inline">Loading Royal Treats catalogue for Price List Editor…</div>
      </section>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Top Action Bar */}
      <div className="page-header">
        <div>
          <p className="eyebrow">Catalogue &amp; Brochure Studio</p>
          <h1 className="page-title">Price List Editor</h1>
          <p className="page-subtitle">
            Edit original Client or Caterer rates, organize categories &amp; flavours, customize terms, and export a branded Royal Treats PDF.
          </p>
        </div>
        <div className="header-actions" style={{ flexWrap: "wrap" }}>
          <button type="button" className="button button-quiet button-small" onClick={resetDocumentFields}>
            Clear client terms
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handlePreviewPdf()}>
            Preview PDF
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleDownloadPdf()}>
            <Icon name="download" size={13} /> Download PDF
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={handlePrintPdf}>
            <Icon name="printer" size={13} /> Print
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleSharePdf()}>
            <Icon name="send" size={13} /> Share PDF
          </button>
          {isAdmin ? (
            <button
              type="button"
              className="button button-primary"
              disabled={saving}
              onClick={() => setConfirmSaveOpen(true)}
            >
              <Icon name="check" size={14} /> {saving ? "Saving…" : dirty ? "Save Catalogue *" : "Save Catalogue"}
            </button>
          ) : null}
        </div>
      </div>

      {/* Document Details & Rate Tier Selector */}
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Document details &amp; rate selection</h2>
            <p className="panel-subtitle">
              Document fields customize this PDF only — they never overwrite shared catalogue items or other clients&apos; documents.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={`button button-small ${rateType === "client" ? "button-primary" : "button-secondary"}`}
              onClick={() => setRateType("client")}
            >
              Client Rate (base_price)
            </button>
            <button
              type="button"
              className={`button button-small ${rateType === "caterer" ? "button-primary" : "button-secondary"}`}
              onClick={() => setRateType("caterer")}
            >
              Caterer Rate (caterer_price)
            </button>
          </div>
        </header>
        <div className="panel-body">
          <div className="form-grid">
            <label className="form-field">
              <span className="field-label">Price List Name *</span>
              <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Royal Treats — Wedding Menu 2026" />
            </label>
            <label className="form-field">
              <span className="field-label">Subtitle (optional)</span>
              <input className="field" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. Live Counters, Fruit Bowls & Bulk Ice Creams" />
            </label>
            <label className="form-field">
              <span className="field-label">Client Name (optional)</span>
              <input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. Aarav &amp; Meera / Caterer Name" />
            </label>
            <label className="form-field">
              <span className="field-label">Event Name / Occasion (optional)</span>
              <input className="field" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="e.g. Wedding Reception" />
            </label>
            <label className="form-field">
              <span className="field-label">Date (optional)</span>
              <input className="field" type="date" value={documentDate} onChange={(e) => setDocumentDate(e.target.value)} />
            </label>
            <label className="form-field">
              <span className="field-label">Introductory Message (optional)</span>
              <input className="field" value={introMessage} onChange={(e) => setIntroMessage(e.target.value)} placeholder="Warm greeting or overview shown before categories" />
            </label>
            <label className="form-field span-2">
              <span className="field-label">Closing Message (optional)</span>
              <input className="field" value={closingMessage} onChange={(e) => setClosingMessage(e.target.value)} placeholder="e.g. Thank you for choosing Royal Treats for your celebration!" />
            </label>
          </div>
        </div>
      </section>

      {/* Shared Catalogue Notice */}
      <div
        role="note"
        style={{
          padding: "10px 14px",
          border: "1px solid #dfC388",
          borderRadius: 8,
          background: "#faf1df",
          color: "#550f1e",
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        <strong>Shared catalogue notice:</strong> Product names, descriptions, categories, units, and flavours are shared catalogue details — changes to them reflect in both Client and Caterer price lists. Editing prices below updates{" "}
        <strong>{rateType === "client" ? "Client Rate (base_price) only" : "Caterer Rate (caterer_price) only"}</strong>.
      </div>

      {/* Catalogue Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-box">
            <Icon name="search" size={14} className="search-icon" />
            <input
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter categories, products, or flavours…"
            />
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Show inactive / unavailable ({inactiveCount})
          </label>
        </div>
        <div className="toolbar-right">
          <button type="button" className="button button-primary button-small" onClick={addCategory}>
            <Icon name="plus" size={13} /> Add category
          </button>
        </div>
      </div>

      {/* Category-Wise Editable Sections */}
      {visibleCategories.map((cat) => {
        const catIndex = categories.findIndex((c) => c.key === cat.key);
        const catProducts = products.filter((p) => {
          if (p.categoryKey !== cat.key) return false;
          if (!showInactive && !p.isAvailable) return false;
          const q = searchQuery.trim().toLowerCase();
          if (!q || cat.name.toLowerCase().includes(q)) return true;
          return (
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.flavours.some((f) => f.name.toLowerCase().includes(q))
          );
        });

        return (
          <section
            key={cat.key}
            className="panel"
            style={{ opacity: cat.isActive ? 1 : 0.72, borderColor: cat.isActive ? undefined : "#d8c7b8" }}
          >
            <header className="panel-header" style={{ flexWrap: "wrap", gap: 10 }}>
              <div style={{ flex: "1 1 320px", display: "grid", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    className="field"
                    value={cat.name}
                    onChange={(e) => {
                      setDirty(true);
                      setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, name: e.target.value } : c)));
                    }}
                    style={{ fontWeight: 700, fontSize: 15 }}
                    aria-label="Category name"
                  />
                  {!cat.isActive ? <span className="status-pill status-draft">Inactive</span> : null}
                </div>
                <input
                  className="field"
                  value={cat.description}
                  onChange={(e) => {
                    setDirty(true);
                    setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, description: e.target.value } : c)));
                  }}
                  placeholder="Category description (optional)"
                  style={{ fontSize: 12 }}
                  aria-label="Category description"
                />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                <button
                  type="button"
                  className="button button-quiet button-small"
                  disabled={catIndex === 0}
                  onClick={() => moveCategory(catIndex, -1)}
                  title="Move category up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button button-quiet button-small"
                  disabled={catIndex === categories.length - 1}
                  onClick={() => moveCategory(catIndex, 1)}
                  title="Move category down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => addProduct(cat.key)}
                >
                  <Icon name="plus" size={12} /> Add product
                </button>
                <button
                  type="button"
                  className={`button button-small ${cat.isActive ? "button-quiet" : "button-secondary"}`}
                  onClick={() => {
                    if (cat.isActive && !window.confirm(`Mark "${cat.name}" inactive? It will be hidden from future quotations and PDFs until restored.`)) {
                      return;
                    }
                    setDirty(true);
                    setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, isActive: !c.isActive } : c)));
                  }}
                >
                  {cat.isActive ? "Mark inactive" : "Restore"}
                </button>
              </div>
            </header>

            <div className="panel-body" style={{ padding: 0 }}>
              {catProducts.length === 0 ? (
                <div className="empty-inline">
                  No active products in this category.{" "}
                  <button type="button" className="button button-secondary button-small" onClick={() => addProduct(cat.key)}>
                    + Add product
                  </button>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ minWidth: 200 }}>Product Name</th>
                        <th style={{ minWidth: 210 }}>Description</th>
                        <th style={{ width: 110 }}>Unit</th>
                        <th style={{ width: 130 }}>{rateType === "client" ? "Client Rate (₹)" : "Caterer Rate (₹)"}</th>
                        <th style={{ minWidth: 150 }}>Category</th>
                        <th style={{ width: 220 }}>Actions &amp; Flavours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catProducts.map((prod, idx) => {
                        const isFlavoursOpen = expandedFlavoursKey === prod.key;
                        return (
                          <tr key={prod.key} style={{ opacity: prod.isAvailable ? 1 : 0.6 }}>
                            <td>
                              <input
                                className="field"
                                value={prod.name}
                                onChange={(e) => updateProductField(prod.key, { name: e.target.value })}
                                aria-label="Product name"
                              />
                              {!prod.isAvailable ? (
                                <span className="status-pill status-draft" style={{ marginTop: 4, display: "inline-block" }}>
                                  Unavailable
                                </span>
                              ) : null}
                            </td>
                            <td>
                              <input
                                className="field"
                                value={prod.description}
                                onChange={(e) => updateProductField(prod.key, { description: e.target.value })}
                                placeholder="Description"
                                aria-label="Product description"
                              />
                            </td>
                            <td>
                              <input
                                className="field"
                                value={prod.unitLabel}
                                onChange={(e) => updateProductField(prod.key, { unitLabel: e.target.value })}
                                aria-label="Unit"
                              />
                            </td>
                            <td>
                              <input
                                className="field"
                                type="number"
                                min="0"
                                step="0.01"
                                value={getSelectedRate(prod)}
                                onChange={(e) => updateProductRate(prod.key, e.target.value)}
                                style={{ fontWeight: 700, color: "#550F1E" }}
                                aria-label="Rate"
                              />
                              <span className="muted-cell" style={{ fontSize: 11 }}>
                                {rateType === "client"
                                  ? `Caterer: ${formatCurrency(prod.catererPrice)}`
                                  : `Client: ${formatCurrency(prod.basePrice)}`}
                              </span>
                            </td>
                            <td>
                              <select
                                className="select-field"
                                value={prod.categoryKey}
                                onChange={(e) => updateProductField(prod.key, { categoryKey: e.target.value })}
                                aria-label="Move to category"
                              >
                                {categories.map((c) => (
                                  <option key={c.key} value={c.key}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                                <button
                                  type="button"
                                  className="button button-quiet button-small"
                                  disabled={idx === 0}
                                  onClick={() => moveProductInCategory(cat.key, prod.key, -1)}
                                  title="Move up"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  className="button button-quiet button-small"
                                  disabled={idx === catProducts.length - 1}
                                  onClick={() => moveProductInCategory(cat.key, prod.key, 1)}
                                  title="Move down"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  className="button button-secondary button-small"
                                  onClick={() => setExpandedFlavoursKey(isFlavoursOpen ? null : prod.key)}
                                >
                                  Flavours ({prod.flavours.filter((f) => f.isAvailable).length})
                                </button>
                                <button
                                  type="button"
                                  className={`button button-small ${prod.isAvailable ? "button-quiet" : "button-secondary"}`}
                                  onClick={() => {
                                    if (
                                      prod.isAvailable &&
                                      !window.confirm(`Mark "${prod.name}" unavailable? It will be hidden from future quotations and PDFs until restored.`)
                                    ) {
                                      return;
                                    }
                                    updateProductField(prod.key, { isAvailable: !prod.isAvailable });
                                  }}
                                >
                                  {prod.isAvailable ? "Unavailable" : "Restore"}
                                </button>
                              </div>

                              {isFlavoursOpen ? (
                                <div
                                  style={{
                                    marginTop: 8,
                                    padding: 8,
                                    border: "1px solid var(--line)",
                                    borderRadius: 6,
                                    background: "#fffefa",
                                    display: "grid",
                                    gap: 6,
                                  }}
                                >
                                  {prod.flavours.map((flv) => (
                                    <div key={flv.key} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                                      <input
                                        type="checkbox"
                                        checked={flv.isAvailable}
                                        onChange={(e) => {
                                          updateProductField(prod.key, {
                                            flavours: prod.flavours.map((f) =>
                                              f.key === flv.key ? { ...f, isAvailable: e.target.checked } : f,
                                            ),
                                          });
                                        }}
                                        title="Toggle flavour availability"
                                      />
                                      <input
                                        className="field"
                                        value={flv.name}
                                        onChange={(e) => {
                                          updateProductField(prod.key, {
                                            flavours: prod.flavours.map((f) =>
                                              f.key === flv.key ? { ...f, name: e.target.value } : f,
                                            ),
                                          });
                                        }}
                                        style={{ minHeight: 30, fontSize: 12 }}
                                      />
                                      <button
                                        type="button"
                                        className="icon-button"
                                        title="Remove flavour"
                                        onClick={() =>
                                          updateProductField(prod.key, {
                                            flavours: prod.flavours.filter((f) => f.key !== flv.key),
                                          })
                                        }
                                      >
                                        <Icon name="close" size={12} />
                                      </button>
                                    </div>
                                  ))}
                                  <div style={{ display: "flex", gap: 4 }}>
                                    <input
                                      className="field"
                                      value={newFlavourInputs[prod.key] ?? ""}
                                      onChange={(e) =>
                                        setNewFlavourInputs((prev) => ({ ...prev, [prod.key]: e.target.value }))
                                      }
                                      placeholder="Add flavour…"
                                      style={{ minHeight: 30, fontSize: 12 }}
                                    />
                                    <button
                                      type="button"
                                      className="button button-secondary button-small"
                                      onClick={() => {
                                        const val = (newFlavourInputs[prod.key] ?? "").trim();
                                        if (!val) return;
                                        updateProductField(prod.key, {
                                          flavours: [
                                            ...prod.flavours,
                                            { key: makeKey("flv"), name: val, priceModifier: "0.00", isAvailable: true },
                                          ],
                                        });
                                        setNewFlavourInputs((prev) => ({ ...prev, [prod.key]: "" }));
                                      }}
                                    >
                                      Add
                                    </button>
                                  </div>
                                </div>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* Custom Terms & Conditions Section */}
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Custom Terms &amp; Conditions (this PDF only)</h2>
            <p className="panel-subtitle">
              Only the terms added below will appear in this PDF. Click a suggested option to insert it, or write completely custom wording.
            </p>
          </div>
          <span className="status-pill status-quoted">{terms.length} active</span>
        </header>
        <div className="panel-body" style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {SUGGESTED_TERM_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="button button-quiet button-small"
                onClick={() => setTerms((prev) => [...prev, preset.text])}
                title={`Insert: ${preset.text}`}
              >
                + {preset.label}
              </button>
            ))}
          </div>

          {terms.length === 0 ? (
            <p className="muted-cell" style={{ margin: 0 }}>
              No terms added yet. Leave empty to omit Terms &amp; Conditions from the PDF, or add custom terms below.
            </p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {terms.map((term, idx) => (
                <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span className="muted-cell" style={{ width: 22, textAlign: "right", fontSize: 12 }}>
                    {idx + 1}.
                  </span>
                  <input
                    className="field"
                    value={term}
                    onChange={(e) => setTerms((prev) => prev.map((t, i) => (i === idx ? e.target.value : t)))}
                    aria-label={`Term ${idx + 1}`}
                  />
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    disabled={idx === 0}
                    onClick={() =>
                      setTerms((prev) => {
                        const next = [...prev];
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                        return next;
                      })
                    }
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    disabled={idx === terms.length - 1}
                    onClick={() =>
                      setTerms((prev) => {
                        const next = [...prev];
                        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                        return next;
                      })
                    }
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Remove term"
                    onClick={() => setTerms((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Icon name="close" size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="field"
              value={newTermInput}
              onChange={(e) => setNewTermInput(e.target.value)}
              placeholder="Write a custom transport, stall, counter, setup, or payment term…"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const val = newTermInput.trim();
                  if (val) {
                    setTerms((prev) => [...prev, val]);
                    setNewTermInput("");
                  }
                }
              }}
            />
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                const val = newTermInput.trim();
                if (!val) return;
                setTerms((prev) => [...prev, val]);
                setNewTermInput("");
              }}
            >
              Add term
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation Modal for Catalogue Save */}
      {confirmSaveOpen ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm catalogue save"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget && !saving) setConfirmSaveOpen(false);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Save changes to Royal Treats catalogue?</h2>
                <p className="modal-subtitle">
                  {rateType === "client" ? "Client Rate (base_price)" : "Caterer Rate (caterer_price)"} + shared details
                </p>
              </div>
              <button type="button" className="icon-button" disabled={saving} onClick={() => setConfirmSaveOpen(false)}>
                <Icon name="close" size={15} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.6, margin: 0 }}>
                This will save <strong>{categories.length}</strong> categories and <strong>{products.length}</strong> products to the master catalogue.
                Only <strong>{rateType === "client" ? "base_price" : "caterer_price"}</strong> will be updated for rates; existing quotations and invoices are unaffected.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="button button-secondary" disabled={saving} onClick={() => setConfirmSaveOpen(false)}>
                Cancel
              </button>
              <button type="button" className="button button-primary" disabled={saving} onClick={() => void saveCatalogueChanges()}>
                <Icon name="check" size={14} /> {saving ? "Saving…" : "Confirm & Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* PDF Preview Modal */}
      {previewPdfUrl ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Price List PDF Preview"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) {
              URL.revokeObjectURL(previewPdfUrl);
              setPreviewPdfUrl(null);
            }
          }}
        >
          <div className="modal-panel rt-preview-modal">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Price List PDF Preview</h2>
                <p className="modal-subtitle">{title}</p>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Close preview"
                onClick={() => {
                  URL.revokeObjectURL(previewPdfUrl);
                  setPreviewPdfUrl(null);
                }}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="rt-preview-toolbar">
              <button type="button" className="button button-primary button-small" onClick={() => void handleDownloadPdf()}>
                <Icon name="download" size={13} /> Download PDF
              </button>
              <button type="button" className="button button-secondary button-small" onClick={handlePrintPdf}>
                <Icon name="printer" size={13} /> Print
              </button>
              <button type="button" className="button button-secondary button-small" onClick={() => void handleSharePdf()}>
                <Icon name="send" size={13} /> Share PDF
              </button>
            </div>
            <div className="modal-body" style={{ padding: 0, height: "72dvh" }}>
              <iframe title="Price List PDF Preview" src={previewPdfUrl} style={{ width: "100%", height: "100%", border: 0 }} />
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className={`toast ${toast.error ? "error" : "success"}`} role="status">
          <Icon name={toast.error ? "alert" : "check"} size={14} />
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
