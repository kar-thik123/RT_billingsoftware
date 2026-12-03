"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId],
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("");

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

  useEffect(() => {
    function handleOutside(ev: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function rateOf(p: PickerProduct) {
    return orderPricingTier === "caterer" && p.catererPrice != null ? p.catererPrice : p.basePrice;
  }

  const displayValue = open
    ? query
    : selectedProduct
      ? `${selectedProduct.categoryName} · ${selectedProduct.name} (${formatCurrency(rateOf(selectedProduct))}/${selectedProduct.unitLabel})`
      : "";

  const childItems = categories.find((c) => c.name === effectiveCategory)?.items ?? [];

  return (
    <div ref={containerRef} className="rt-picker">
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

      {open ? (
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
                    onClick={() => {
                      onSelect(p);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <div>
                      <div className="rt-picker__item-name">{p.name}</div>
                      <div className="rt-picker__item-sub">{p.categoryName}{p.description ? ` · ${p.description}` : ""}</div>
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
                    <span>{cat.name}</span>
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
                    onClick={() => {
                      onSelect(p);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <div>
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
    </div>
  );
}
