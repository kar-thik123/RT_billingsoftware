"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Icon } from "@/components/icons";
import { formatCurrency } from "@/lib/format";
import { triggerBlobDownload } from "@/lib/share";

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
  pricingMode?: string;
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
  pricingMode: string;
  unitLabel: string;
  basePrice: string;
  catererPrice: string;
  isAvailable: boolean;
  flavours: EditableFlavour[];
};

const SUGGESTED_TERM_PRESETS: Array<{ label: string; text: string }> = [
  { label: "Transport Included", text: "Transport is included for this event location." },
  { label: "Transport Extra", text: "Transport and logistics charges are extra as applicable." },
  { label: "Transport – Custom Based", text: "Transport charges will be finalized based on venue distance and setup requirements." },
  { label: "New Stall Required", text: "A dedicated new stall setup is required at the venue." },
  { label: "New Counter Required", text: "A dedicated new live counter setup is required at the venue." },
  { label: "Existing Stall / Counter", text: "Service will be arranged using the existing stall/counter space at the venue." },
  { label: "Booking Confirmation", text: "Booking is confirmed upon receipt of advance payment." },
  { label: "Service Duration", text: "Standard live counter service duration applies as agreed for the event." },
  { label: "Setup & Power", text: "Client/venue to provide required electrical power point and table space for live counters." },
];

function makeKey(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function numericSortKey(rate: string, pricingMode: string): number | null {
  const raw = rate.trim();
  if (!raw || !/^-?\d+(?:\.\d+)?$/.test(raw)) return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  if (pricingMode === "custom" && num === 0) return null;
  return num;
}

function sortProductsByTierAscending(list: EditableProduct[], tier: RateType): EditableProduct[] {
  return [...list].sort((a, b) => {
    const aRate = tier === "caterer" ? a.catererPrice : a.basePrice;
    const bRate = tier === "caterer" ? b.catererPrice : b.basePrice;
    const aNum = numericSortKey(aRate, a.pricingMode);
    const bNum = numericSortKey(bRate, b.pricingMode);
    if (aNum === null && bNum === null) return a.name.localeCompare(b.name);
    if (aNum === null) return 1;
    if (bNum === null) return -1;
    if (aNum !== bNum) return aNum - bNum;
    return a.name.localeCompare(b.name);
  });
}

export function PriceListEditor({ role }: { role: "administrator" | "staff" }) {
  const isAdmin = role === "administrator";

  const [rateType, setRateType] = useState<RateType>("client");
  const rateTypeRef = useRef<RateType>("client");
  useEffect(() => {
    rateTypeRef.current = rateType;
  }, [rateType]);
  const [title, setTitle] = useState("Royal Treats — Event Price List");
  const [subtitle, setSubtitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [eventName, setEventName] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [introMessage, setIntroMessage] = useState("");
  const [closingMessage, setClosingMessage] = useState("");
  const [showDocOptions, setShowDocOptions] = useState(false);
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

      const nextProds: EditableProduct[] = (json.products ?? []).map((p) => {
        const mode = p.pricingMode || "per_serving";
        const baseVal = mode === "custom" && Number(p.basePrice ?? 0) === 0 ? "Custom Quote" : (p.basePrice ?? "0.00");
        const catVal = mode === "custom" && Number(p.catererPrice ?? p.basePrice ?? 0) === 0 ? "Custom Quote" : (p.catererPrice ?? p.basePrice ?? "0.00");
        return {
          key: p.id,
          id: p.id,
          categoryKey: catKeyById.get(p.categoryId) ?? p.categoryId,
          name: p.name,
          description: p.description ?? "",
          pricingMode: mode,
          unitLabel: p.unitLabel || "serving",
          basePrice: baseVal,
          catererPrice: catVal,
          isAvailable: p.isAvailable,
          flavours: (p.flavours ?? []).map((f) => ({
            key: f.id,
            name: f.name,
            priceModifier: f.priceModifier ?? "0.00",
            isAvailable: f.isAvailable !== false,
          })),
        };
      });

      setCategories(nextCats);
      setProducts(sortProductsByTierAscending(nextProds, rateTypeRef.current));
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
    const newKey = makeKey("cat");
    setCategories((prev) => [
      ...prev,
      {
        key: newKey,
        name: `New Category ${nextOrder}`,
        description: "",
        displayOrder: nextOrder,
        isActive: true,
      },
    ]);
    setProducts((prev) => [
      ...prev,
      {
        key: makeKey("prod"),
        categoryKey: newKey,
        name: "New Item",
        description: "",
        pricingMode: "per_serving",
        unitLabel: "serving",
        basePrice: "0.00",
        catererPrice: "0.00",
        isAvailable: true,
        flavours: [],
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
        name: "New Item",
        description: "",
        pricingMode: "per_serving",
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
              pricingMode: p.pricingMode,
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
        <div className="empty-inline">Loading Royal Treats price list sheet…</div>
      </section>
    );
  }

  return (
    <div className="rt-ple-wrap">
      {/* Top Toolbar */}
      <div className="rt-ple-top-bar">
        <div className="rt-ple-tier-switch" role="group" aria-label="Select rate type">
          <button
            type="button"
            className={`button button-small ${rateType === "client" ? "button-primary" : "button-secondary"}`}
            onClick={() => {
              setRateType("client");
              setProducts((prev) => sortProductsByTierAscending(prev, "client"));
            }}
          >
            Client Rate
          </button>
          <button
            type="button"
            className={`button button-small ${rateType === "caterer" ? "button-primary" : "button-secondary"}`}
            onClick={() => {
              setRateType("caterer");
              setProducts((prev) => sortProductsByTierAscending(prev, "caterer"));
            }}
          >
            Caterer Rate
          </button>
        </div>

        <div className="rt-ple-actions">
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handlePreviewPdf()}>
            Preview
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleDownloadPdf()}>
            <Icon name="download" size={13} /> Download PDF
          </button>
          <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleSharePdf()}>
            <Icon name="send" size={13} /> Share PDF
          </button>
          <button type="button" className="button button-quiet button-small" disabled={pdfBusy} onClick={handlePrintPdf}>
            <Icon name="printer" size={13} /> Print
          </button>
          {isAdmin ? (
            <button type="button" className="button button-primary button-small" disabled={saving} onClick={() => setConfirmSaveOpen(true)}>
              <Icon name="check" size={13} /> {saving ? "Saving…" : dirty ? "Save *" : "Save"}
            </button>
          ) : null}
        </div>
      </div>

      {/* Filter & Quick Add Bar */}
      <div className="toolbar" style={{ marginBottom: 10 }}>
        <div className="toolbar-left">
          <div className="search-box">
            <Icon name="search" size={14} className="search-icon" />
            <input
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, category, or flavour…"
            />
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Show hidden ({inactiveCount})
          </label>
        </div>
        <div className="toolbar-right">
          <button
            type="button"
            className="button button-quiet button-small"
            onClick={() => setProducts((prev) => sortProductsByTierAscending(prev, rateType))}
            title="Sort items inside every category from lowest price to highest (text/symbols last)"
          >
            Sort price ↑
          </button>
          <button type="button" className="button button-quiet button-small" onClick={resetDocumentFields}>
            Clear client details
          </button>
          <button type="button" className="button button-primary button-small" onClick={addCategory}>
            <Icon name="plus" size={13} /> New category
          </button>
        </div>
      </div>

      {/* WYSIWYG Printable Sheet */}
      <article className="rt-ple-sheet">
        {/* Royal Treats PDF-Style Branded Header */}
        <header className="rt-ple-hero">
          <div className="rt-ple-hero-left">
            <BrandMark proprietorName="S. Ganesan" tagline="Treats for Every Celebration" />
          </div>
          <div className="rt-ple-hero-right">
            <span className="rt-ple-tier-badge">PRICE LIST</span>
            <input
              className="rt-ple-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Price List Title"
              placeholder="Price List Title"
            />
            <input
              className="rt-ple-subtitle-input"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              aria-label="Subtitle"
              placeholder="Optional subtitle…"
            />
          </div>
        </header>

        <div className="rt-ple-contact-strip">
          Proprietor: S. Ganesan · Phone: 9486384911, 9080220839, 7904100277 · Email: royaltreats.booking@gmail.com · https://royaltreats.in.net/
        </div>

        {/* Optional Client / Event / Intro Details */}
        <div className="rt-ple-meta-toggle">
          <button
            type="button"
            className="button button-quiet button-small"
            onClick={() => setShowDocOptions((prev) => !prev)}
          >
            {showDocOptions ? "Hide client / event / intro fields" : "+ Add client name, occasion, date or intro note"}
          </button>
          <span className="rt-ple-shared-note">
            Editing rates updates <strong>{rateType === "client" ? "Client (base_price)" : "Caterer (caterer_price)"}</strong> only. Names &amp; categories are shared.
          </span>
        </div>

        {showDocOptions ? (
          <div className="rt-ple-doc-meta">
            <div className="form-grid">
              <label className="form-field">
                <span className="field-label">Client Name (optional)</span>
                <input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. Aarav &amp; Meera" />
              </label>
              <label className="form-field">
                <span className="field-label">Occasion / Event (optional)</span>
                <input className="field" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="e.g. Wedding Reception" />
              </label>
              <label className="form-field">
                <span className="field-label">Date (optional)</span>
                <input className="field" type="date" value={documentDate} onChange={(e) => setDocumentDate(e.target.value)} />
              </label>
              <label className="form-field">
                <span className="field-label">Introductory Message (optional)</span>
                <input className="field" value={introMessage} onChange={(e) => setIntroMessage(e.target.value)} placeholder="Shown above categories in PDF" />
              </label>
              <label className="form-field span-2">
                <span className="field-label">Closing Message (optional)</span>
                <input className="field" value={closingMessage} onChange={(e) => setClosingMessage(e.target.value)} placeholder="Shown below Terms &amp; Conditions in PDF" />
              </label>
            </div>
          </div>
        ) : null}

        {/* Category Sections (matching the PDF design directly!) */}
        <div className="rt-ple-categories">
          {visibleCategories.map((cat, visibleIdx) => {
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
                className="rt-ple-cat-block"
                style={{ opacity: cat.isActive ? 1 : 0.65 }}
              >
                {/* Burgundy Category Header */}
                <div className="rt-ple-cat-bar">
                  <div className="rt-ple-cat-title-wrap">
                    <span className="rt-ple-cat-num">{visibleIdx + 1}.</span>
                    <input
                      className="rt-ple-cat-input"
                      value={cat.name}
                      onChange={(e) => {
                        setDirty(true);
                        setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, name: e.target.value } : c)));
                      }}
                      aria-label="Category name"
                    />
                    {!cat.isActive ? <span className="status-pill status-draft">Hidden</span> : null}
                  </div>
                  <div className="rt-ple-cat-btns">
                    <button
                      type="button"
                      className="rt-ple-bar-btn"
                      disabled={catIndex === 0}
                      onClick={() => moveCategory(catIndex, -1)}
                      title="Move category up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="rt-ple-bar-btn"
                      disabled={catIndex === categories.length - 1}
                      onClick={() => moveCategory(catIndex, 1)}
                      title="Move category down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="rt-ple-bar-btn"
                      onClick={() => addProduct(cat.key)}
                    >
                      + Item
                    </button>
                    <button
                      type="button"
                      className="rt-ple-bar-btn"
                      onClick={() => {
                        if (cat.isActive && !window.confirm(`Hide "${cat.name}" from quotations and PDFs?`)) return;
                        setDirty(true);
                        setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, isActive: !c.isActive } : c)));
                      }}
                    >
                      {cat.isActive ? "Hide" : "Restore"}
                    </button>
                  </div>
                </div>

                {/* Optional Category Note */}
                <input
                  className="rt-ple-cat-desc"
                  value={cat.description}
                  onChange={(e) => {
                    setDirty(true);
                    setCategories((prev) => prev.map((c) => (c.key === cat.key ? { ...c, description: e.target.value } : c)));
                  }}
                  placeholder="Optional category note (e.g. 1,000+ bowls rate; +₹5 below 1,000)…"
                  aria-label="Category description"
                />

                {/* Desktop 4-Column Bordered Table matching PDF */}
                {catProducts.length === 0 ? (
                  <div className="empty-inline">
                    No items here yet.{" "}
                    <button type="button" className="button button-secondary button-small" onClick={() => addProduct(cat.key)}>
                      + Add item
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="rt-ple-desktop-table">
                      <table className="rt-ple-table">
                        <thead>
                          <tr>
                            <th style={{ width: "28%" }}>ITEM / PACKAGE</th>
                            <th style={{ width: "38%" }}>DESCRIPTION / FLAVOURS</th>
                            <th style={{ width: "16%" }}>UNIT / RATE TYPE</th>
                            <th style={{ width: "18%", textAlign: "right" }}>PRICE (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {catProducts.map((prod, idx) => {
                            const isFlavoursOpen = expandedFlavoursKey === prod.key;
                            return (
                              <tr key={prod.key} style={{ opacity: prod.isAvailable ? 1 : 0.58 }}>
                                <td>
                                  <input
                                    className="rt-ple-cell-input is-bold"
                                    value={prod.name}
                                    onChange={(e) => updateProductField(prod.key, { name: e.target.value })}
                                    aria-label="Item name"
                                  />
                                  <div className="rt-ple-row-tools">
                                    <button type="button" disabled={idx === 0} onClick={() => moveProductInCategory(cat.key, prod.key, -1)} title="Move up">↑</button>
                                    <button type="button" disabled={idx === catProducts.length - 1} onClick={() => moveProductInCategory(cat.key, prod.key, 1)} title="Move down">↓</button>
                                    <button type="button" onClick={() => setExpandedFlavoursKey(isFlavoursOpen ? null : prod.key)}>
                                      Flavours ({prod.flavours.filter((f) => f.isAvailable).length})
                                    </button>
                                    <select
                                      value={prod.categoryKey}
                                      onChange={(e) => updateProductField(prod.key, { categoryKey: e.target.value })}
                                      aria-label="Move to category"
                                      className="rt-ple-mini-select"
                                    >
                                      {categories.map((c) => (
                                        <option key={c.key} value={c.key}>{c.name}</option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (prod.isAvailable && !window.confirm(`Hide "${prod.name}" from quotations and PDFs?`)) return;
                                        updateProductField(prod.key, { isAvailable: !prod.isAvailable });
                                      }}
                                    >
                                      {prod.isAvailable ? "Hide" : "Restore"}
                                    </button>
                                  </div>
                                  {isFlavoursOpen ? (
                                    <div className="rt-ple-flavour-pop">
                                      {prod.flavours.map((flv) => (
                                        <div key={flv.key} className="rt-ple-flavour-row">
                                          <input
                                            type="checkbox"
                                            checked={flv.isAvailable}
                                            onChange={(e) =>
                                              updateProductField(prod.key, {
                                                flavours: prod.flavours.map((f) =>
                                                  f.key === flv.key ? { ...f, isAvailable: e.target.checked } : f,
                                                ),
                                              })
                                            }
                                          />
                                          <input
                                            className="field"
                                            value={flv.name}
                                            onChange={(e) =>
                                              updateProductField(prod.key, {
                                                flavours: prod.flavours.map((f) =>
                                                  f.key === flv.key ? { ...f, name: e.target.value } : f,
                                                ),
                                              })
                                            }
                                            style={{ minHeight: 28, fontSize: 12 }}
                                          />
                                          <button
                                            type="button"
                                            className="icon-button"
                                            onClick={() =>
                                              updateProductField(prod.key, {
                                                flavours: prod.flavours.filter((f) => f.key !== flv.key),
                                              })
                                            }
                                          >
                                            <Icon name="close" size={11} />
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
                                          style={{ minHeight: 28, fontSize: 12 }}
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
                                <td>
                                  <textarea
                                    className="rt-ple-cell-textarea"
                                    rows={2}
                                    value={prod.description}
                                    onChange={(e) => updateProductField(prod.key, { description: e.target.value })}
                                    placeholder="Description / flavours…"
                                    aria-label="Description"
                                  />
                                </td>
                                <td>
                                  <input
                                    className="rt-ple-cell-input"
                                    value={prod.unitLabel}
                                    onChange={(e) => updateProductField(prod.key, { unitLabel: e.target.value })}
                                    aria-label="Unit"
                                  />
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <input
                                    className="rt-ple-cell-input is-price"
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="Rate or -"
                                    value={getSelectedRate(prod)}
                                    onChange={(e) => updateProductRate(prod.key, e.target.value)}
                                    aria-label="Price"
                                  />
                                  <div className="rt-ple-other-rate">
                                    {rateType === "client"
                                      ? `Caterer: ${/^\d+(?:\.\d+)?$/.test(prod.catererPrice.trim()) ? formatCurrency(prod.catererPrice) : prod.catererPrice}`
                                      : `Client: ${/^\d+(?:\.\d+)?$/.test(prod.basePrice.trim()) ? formatCurrency(prod.basePrice) : prod.basePrice}`}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Stacked Cards (Touch-Friendly, Zero Overflow) */}
                    <div className="rt-ple-mobile-list">
                      {catProducts.map((prod, idx) => {
                        const isFlavoursOpen = expandedFlavoursKey === prod.key;
                        return (
                          <div key={prod.key} className="rt-ple-mobile-card" style={{ opacity: prod.isAvailable ? 1 : 0.6 }}>
                            <label className="form-field">
                              <span className="field-label">Item / Package</span>
                              <input
                                className="field"
                                value={prod.name}
                                onChange={(e) => updateProductField(prod.key, { name: e.target.value })}
                                style={{ fontWeight: 600 }}
                              />
                            </label>
                            <label className="form-field">
                              <span className="field-label">Description / Flavours</span>
                              <input
                                className="field"
                                value={prod.description}
                                onChange={(e) => updateProductField(prod.key, { description: e.target.value })}
                                placeholder="Description or flavours…"
                              />
                            </label>
                            <div className="rt-ple-mobile-pair">
                              <label className="form-field">
                                <span className="field-label">Unit</span>
                                <input
                                  className="field"
                                  value={prod.unitLabel}
                                  onChange={(e) => updateProductField(prod.key, { unitLabel: e.target.value })}
                                />
                              </label>
                              <label className="form-field">
                                <span className="field-label">
                                  Price (₹ or custom)
                                </span>
                                <input
                                  className="field"
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="Amount, -, or Custom Quote"
                                  value={getSelectedRate(prod)}
                                  onChange={(e) => updateProductRate(prod.key, e.target.value)}
                                  style={{ fontWeight: 700, color: "#550F1E" }}
                                />
                              </label>
                            </div>
                            <div className="rt-ple-mobile-actions">
                              <button type="button" className="button button-quiet button-small" disabled={idx === 0} onClick={() => moveProductInCategory(cat.key, prod.key, -1)}>↑</button>
                              <button type="button" className="button button-quiet button-small" disabled={idx === catProducts.length - 1} onClick={() => moveProductInCategory(cat.key, prod.key, 1)}>↓</button>
                              <button type="button" className="button button-secondary button-small" onClick={() => setExpandedFlavoursKey(isFlavoursOpen ? null : prod.key)}>
                                Flavours ({prod.flavours.filter((f) => f.isAvailable).length})
                              </button>
                              <button
                                type="button"
                                className="button button-quiet button-small"
                                onClick={() => {
                                  if (prod.isAvailable && !window.confirm(`Hide "${prod.name}" from quotations and PDFs?`)) return;
                                  updateProductField(prod.key, { isAvailable: !prod.isAvailable });
                                }}
                              >
                                {prod.isAvailable ? "Hide" : "Restore"}
                              </button>
                            </div>
                            {isFlavoursOpen ? (
                              <div className="rt-ple-flavour-pop">
                                {prod.flavours.map((flv) => (
                                  <div key={flv.key} className="rt-ple-flavour-row">
                                    <input
                                      type="checkbox"
                                      checked={flv.isAvailable}
                                      onChange={(e) =>
                                        updateProductField(prod.key, {
                                          flavours: prod.flavours.map((f) =>
                                            f.key === flv.key ? { ...f, isAvailable: e.target.checked } : f,
                                          ),
                                        })
                                      }
                                    />
                                    <input
                                      className="field"
                                      value={flv.name}
                                      onChange={(e) =>
                                        updateProductField(prod.key, {
                                          flavours: prod.flavours.map((f) =>
                                            f.key === flv.key ? { ...f, name: e.target.value } : f,
                                          ),
                                        })
                                      }
                                      style={{ minHeight: 34, fontSize: 13 }}
                                    />
                                    <button
                                      type="button"
                                      className="icon-button"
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
                                <div style={{ display: "flex", gap: 6 }}>
                                  <input
                                    className="field"
                                    value={newFlavourInputs[prod.key] ?? ""}
                                    onChange={(e) =>
                                      setNewFlavourInputs((prev) => ({ ...prev, [prod.key]: e.target.value }))
                                    }
                                    placeholder="Add flavour…"
                                    style={{ minHeight: 34, fontSize: 13 }}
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
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            );
          })}

          <div style={{ display: "flex", justifyContent: "center", paddingTop: 4 }}>
            <button type="button" className="button button-secondary" onClick={addCategory}>
              <Icon name="plus" size={14} /> Add New Category to Price List
            </button>
          </div>
        </div>

        {/* Custom Terms & Conditions Box */}
        <section className="rt-ple-terms-box">
          <div className="rt-ple-terms-head">
            <strong>TERMS &amp; CONDITIONS (THIS PDF ONLY)</strong>
            <span>{terms.length} added</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {SUGGESTED_TERM_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="button button-quiet button-small"
                onClick={() => setTerms((prev) => [...prev, preset.text])}
              >
                + {preset.label}
              </button>
            ))}
          </div>
          {terms.length > 0 ? (
            <div style={{ display: "grid", gap: 6, marginBottom: 10 }}>
              {terms.map((term, idx) => (
                <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span className="muted-cell" style={{ fontSize: 12 }}>{idx + 1}.</span>
                  <input
                    className="field"
                    value={term}
                    onChange={(e) => setTerms((prev) => prev.map((t, i) => (i === idx ? e.target.value : t)))}
                  />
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
          ) : null}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="field"
              value={newTermInput}
              onChange={(e) => setNewTermInput(e.target.value)}
              placeholder="Write a custom transport, stall, counter, or payment term…"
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
              Add
            </button>
          </div>
        </section>
      </article>

      {/* Sticky Mobile Action Bar */}
      <div className="rt-ple-sticky-bar">
        <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handlePreviewPdf()}>
          Preview
        </button>
        <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleDownloadPdf()}>
          <Icon name="download" size={13} /> PDF
        </button>
        <button type="button" className="button button-secondary button-small" disabled={pdfBusy} onClick={() => void handleSharePdf()}>
          <Icon name="send" size={13} /> Share
        </button>
        {isAdmin ? (
          <button type="button" className="button button-primary button-small" disabled={saving} onClick={() => setConfirmSaveOpen(true)}>
            <Icon name="check" size={13} /> {saving ? "…" : dirty ? "Save *" : "Save"}
          </button>
        ) : null}
      </div>

      {/* Save Confirmation Modal */}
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
          <div className="modal-panel" style={{ maxWidth: 460 }}>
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
                Saves <strong>{categories.length}</strong> categories and <strong>{products.length}</strong> products.
                Only <strong>{rateType === "client" ? "base_price" : "caterer_price"}</strong> is updated for rates; existing quotations and invoices remain untouched.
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
