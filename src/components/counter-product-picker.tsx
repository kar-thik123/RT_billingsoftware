"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";
import { formatCurrency } from "@/lib/format";

export type PickerProduct = {
  id: string;
  name: string;
  description?: string | null;
  categoryName: string;
  unitLabel: string;
  basePrice: string;
  catererPrice?: string | null;
  isAvailable: boolean;
  flavours: Array<{ id: string; name: string }>;
};

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const parts: Array<{ text: string; match: boolean }> = [];
  let cursor = 0;
  let idx = lowerText.indexOf(lowerQ, cursor);
  while (idx !== -1) {
    if (idx > cursor) parts.push({ text: text.slice(cursor, idx), match: false });
    parts.push({ text: text.slice(idx, idx + q.length), match: true });
    cursor = idx + q.length;
    idx = lowerText.indexOf(lowerQ, cursor);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return (
    <>
      {parts.map((part, i) =>
        part.match ? (
          <mark key={i} className="rt-picker__mark">
            {part.text}
          </mark>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

function subscribeMobileQuery(callback: () => void) {
  const mq = window.matchMedia("(max-width: 680px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getMobileSnapshot() {
  return window.matchMedia("(max-width: 680px)").matches;
}

function getMobileServerSnapshot() {
  return false;
}

export function CounterProductPicker({
  products,
  selectedId,
  orderPricingTier,
  onSelect,
  placeholder = "Select counter & product (type to search)…",
}: {
  products: PickerProduct[];
  selectedId: string;
  orderPricingTier: "client" | "caterer";
  onSelect: (product: PickerProduct) => void;
  placeholder?: string;
}) {
  const listboxId = useId();
  const mobileSheetTitleId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId],
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [mobileCategory, setMobileCategory] = useState<string>("__all__");
  const isMobile = useSyncExternalStore(subscribeMobileQuery, getMobileSnapshot, getMobileServerSnapshot);

  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable || p.id === selectedId),
    [products, selectedId],
  );

  const categories = useMemo(() => {
    const map = new Map<string, PickerProduct[]>();
    for (const p of availableProducts) {
      const list = map.get(p.categoryName) ?? [];
      list.push(p);
      map.set(p.categoryName, list);
    }
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  }, [availableProducts]);

  const effectiveCategory = activeCategory || selectedProduct?.categoryName || categories[0]?.name || "";

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return availableProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q) ||
        p.flavours.some((f) => f.name.toLowerCase().includes(q)),
    );
  }, [availableProducts, query]);

  const mobileFilteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.items.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.description ?? "").toLowerCase().includes(q) ||
            p.flavours.some((f) => f.name.toLowerCase().includes(q)),
        ),
    );
  }, [categories, query]);

  const mobileProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableProducts.filter((p) => {
      if (mobileCategory !== "__all__" && p.categoryName !== mobileCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q) ||
        p.flavours.some((f) => f.name.toLowerCase().includes(q))
      );
    });
  }, [availableProducts, mobileCategory, query]);

  useEffect(() => {
    if (!open || isMobile) return;
    function handleOutside(ev: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = window.requestAnimationFrame(() => {
      mobileSearchRef.current?.focus();
    });
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, isMobile]);

  function rateOf(p: PickerProduct) {
    return orderPricingTier === "caterer" && p.catererPrice != null ? p.catererPrice : p.basePrice;
  }

  function handleSelectProduct(p: PickerProduct) {
    onSelect(p);
    setOpen(false);
    setQuery("");
  }

  function openMobileSheet() {
    setMobileCategory(selectedProduct?.categoryName ?? "__all__");
    setQuery("");
    setOpen(true);
  }

  const displayValue = open && !isMobile
    ? query
    : selectedProduct
      ? `${selectedProduct.categoryName} · ${selectedProduct.name} (${formatCurrency(rateOf(selectedProduct))}/${selectedProduct.unitLabel})`
      : "";

  const childItems = categories.find((c) => c.name === effectiveCategory)?.items ?? [];

  return (
    <div ref={containerRef} className="rt-picker">
      {isMobile ? (
        <>
          <button
            type="button"
            className={`field rt-picker__mobile-trigger${selectedProduct ? " has-selection" : ""}`}
            onClick={openMobileSheet}
            aria-expanded={open}
            aria-haspopup="dialog"
          >
            {selectedProduct ? (
              <div className="rt-picker__mobile-value">
                <div className="rt-picker__mobile-cat">{selectedProduct.categoryName}</div>
                <div className="rt-picker__mobile-name">
                  {selectedProduct.name}{" "}
                  <span className="rt-picker__mobile-rate">
                    ({formatCurrency(rateOf(selectedProduct))}/{selectedProduct.unitLabel})
                  </span>
                </div>
              </div>
            ) : (
              <span className="rt-picker__mobile-placeholder">Tap to choose counter &amp; product…</span>
            )}
            <Icon name="chevron" size={16} className="rt-picker__mobile-chevron" />
          </button>
          <input
            type="text"
            tabIndex={-1}
            aria-hidden="true"
            value={selectedId}
            onChange={() => {}}
            required={!selectedId}
            className="rt-picker__hidden-required"
          />
        </>
      ) : (
        <div className="rt-picker__input-wrap">
          <input
            type="text"
            className="field rt-picker__input"
            value={displayValue}
            placeholder={selectedProduct ? `${selectedProduct.categoryName} · ${selectedProduct.name}` : placeholder}
            onFocus={() => {
              setOpen(true);
              setQuery("");
              if (selectedProduct) setActiveCategory(selectedProduct.categoryName);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            required={!selectedId}
          />
          <button
            type="button"
            className="rt-picker__toggle"
            aria-label="Toggle counter and product menu"
            onClick={() => {
              setOpen((prev) => !prev);
              setQuery("");
            }}
          >
            <Icon name="chevron" size={14} style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.15s" }} />
          </button>
        </div>
      )}

      {open && !isMobile ? (
        <div id={listboxId} className="rt-picker__dropdown" role="listbox">
          {query.trim() ? (
            <div className="rt-picker__search-list">
              {searchMatches.length === 0 ? (
                <div className="rt-picker__empty">No matching counter items or flavours found.</div>
              ) : (
                searchMatches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`rt-picker__item${p.id === selectedId ? " is-selected" : ""}`}
                    onClick={() => handleSelectProduct(p)}
                  >
                    <div className="rt-picker__item-main">
                      <div className="rt-picker__item-name">
                        <HighlightText text={p.name} query={query} />
                      </div>
                      <div className="rt-picker__item-sub">
                        <HighlightText text={p.categoryName} query={query} />
                        {p.description ? (
                          <>
                            {" · "}
                            <HighlightText text={p.description} query={query} />
                          </>
                        ) : null}
                      </div>
                    </div>
                    <span className="rt-picker__item-rate">{formatCurrency(rateOf(p))}/{p.unitLabel}</span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <div className="rt-picker__cascade">
              <div className="rt-picker__cats">
                <div className="rt-picker__col-title">1. Counter</div>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    className={`rt-picker__cat-btn${cat.name === effectiveCategory ? " is-active" : ""}`}
                    onMouseEnter={() => setActiveCategory(cat.name)}
                    onClick={() => setActiveCategory(cat.name)}
                  >
                    <span className="rt-picker__cat-label">{cat.name}</span>
                    <span className="rt-picker__cat-count">{cat.items.length}</span>
                  </button>
                ))}
              </div>
              <div className="rt-picker__items">
                <div className="rt-picker__col-title">2. Product ({effectiveCategory})</div>
                {childItems.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`rt-picker__item${p.id === selectedId ? " is-selected" : ""}`}
                    onClick={() => handleSelectProduct(p)}
                  >
                    <div className="rt-picker__item-main">
                      <div className="rt-picker__item-name">{p.name}</div>
                      {p.description ? <div className="rt-picker__item-sub">{p.description}</div> : null}
                    </div>
                    <span className="rt-picker__item-rate">{formatCurrency(rateOf(p))}/{p.unitLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {open && isMobile && typeof document !== "undefined"
        ? createPortal(
            <div
              className="rt-sheet-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby={mobileSheetTitleId}
              onClick={(ev) => {
                if (ev.target === ev.currentTarget) {
                  setOpen(false);
                  setQuery("");
                }
              }}
            >
              <div className="rt-sheet">
                <div className="rt-sheet__handle" aria-hidden="true" />
                <div className="rt-sheet__header">
                  <div>
                    <div id={mobileSheetTitleId} className="rt-sheet__title">
                      Select Counter &amp; Product
                    </div>
                    <div className="rt-sheet__subtitle">
                      {orderPricingTier === "caterer" ? "Caterer rates shown" : "Client / Party rates shown"} · {mobileProducts.length} items
                    </div>
                  </div>
                  <button
                    type="button"
                    className="rt-sheet__close"
                    aria-label="Close selector"
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>

                <div className="rt-sheet__search-bar">
                  <Icon name="search" size={15} className="rt-sheet__search-icon" />
                  <input
                    ref={mobileSearchRef}
                    type="search"
                    className="field rt-sheet__search-input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search counter, item, or flavour…"
                    aria-label="Search categories and products"
                  />
                  {query ? (
                    <button
                      type="button"
                      className="rt-sheet__clear"
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery("");
                        mobileSearchRef.current?.focus();
                      }}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  ) : null}
                </div>

                <div className="rt-sheet__cats" role="tablist" aria-label="Counter categories">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobileCategory === "__all__"}
                    className={`rt-sheet__cat-chip${mobileCategory === "__all__" ? " is-active" : ""}`}
                    onClick={() => setMobileCategory("__all__")}
                  >
                    <span>All counters</span>
                    <span className="rt-sheet__cat-count">{availableProducts.length}</span>
                  </button>
                  {mobileFilteredCategories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      role="tab"
                      aria-selected={mobileCategory === cat.name}
                      className={`rt-sheet__cat-chip${mobileCategory === cat.name ? " is-active" : ""}`}
                      onClick={() => setMobileCategory(cat.name)}
                    >
                      <span>
                        <HighlightText text={cat.name} query={query} />
                      </span>
                      <span className="rt-sheet__cat-count">{cat.items.length}</span>
                    </button>
                  ))}
                </div>

                <div className="rt-sheet__list" role="listbox" aria-label="Products">
                  {mobileProducts.length === 0 ? (
                    <div className="rt-picker__empty">
                      No matching counter items or flavours found.
                      {mobileCategory !== "__all__" ? (
                        <div style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="button button-secondary button-small"
                            onClick={() => setMobileCategory("__all__")}
                          >
                            Search all counters
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    mobileProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="option"
                        aria-selected={p.id === selectedId}
                        className={`rt-sheet__item${p.id === selectedId ? " is-selected" : ""}`}
                        onClick={() => handleSelectProduct(p)}
                      >
                        <div className="rt-sheet__item-top">
                          <span className="rt-sheet__item-cat">
                            <HighlightText text={p.categoryName} query={query} />
                          </span>
                          <span className="rt-sheet__item-rate">
                            {formatCurrency(rateOf(p))}/{p.unitLabel}
                          </span>
                        </div>
                        <div className="rt-sheet__item-name">
                          <HighlightText text={p.name} query={query} />
                        </div>
                        {p.description ? (
                          <div className="rt-sheet__item-desc">
                            <HighlightText text={p.description} query={query} />
                          </div>
                        ) : null}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
