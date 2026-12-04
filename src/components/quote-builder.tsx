"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CounterProductPicker, type PickerProduct } from "@/components/counter-product-picker";
import { DualDatePicker, type DualDateValue } from "@/components/dual-date-picker";
import { Icon } from "@/components/icons";
import { formatCurrency } from "@/lib/format";
import { formatInrFromPaise, parsePaise, parseTaxRateMilliPercent } from "@/lib/money";
import { buildPricingSnapshot, calculateQuotationTotalsPaise, priceLineFromConfiguration } from "@/lib/pricing";
import {
  suggestTransportCategory,
  TRANSPORT_CATEGORY_LABELS,
  TRANSPORT_EXPENSE_FIELDS,
  type TransportCategory,
} from "@/lib/transport";

export type QuoteCustomer = {
  id: string;
  name: string;
  mobile: string | null;
  city?: string | null;
};

export type QuoteEvent = {
  id: string;
  customerId: string;
  title: string;
  eventType: string;
  eventDate: string | null;
  startTime?: string | null;
  endTime?: string | null;
  venueName: string | null;
  venueAddress?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  pinCode?: string | null;
  guestCount?: number | null;
  contactName?: string | null;
  contactPhone?: string | null;
};

type Option = { id: string; name: string; priceModifier?: string; price?: string; isAvailable?: boolean };
export type QuoteOptionGroup = {
  id: string;
  name: string;
  selectionType: "single" | "multi" | string;
  minSelections: number;
  maxSelections: number | null;
  isRequired: boolean;
  options: Array<{ id: string; name: string; priceDelta: string; isDefault?: boolean; isAvailable?: boolean }>;
};

export type QuoteProduct = {
  id: string;
  name: string;
  description?: string | null;
  categoryName: string;
  pricingMode: string;
  basePrice: string;
  catererPrice?: string | null;
  unitLabel: string;
  minQuantity: string | null;
  maxQuantity?: string | null;
  defaultPackageQty?: string | null;
  overageUnitPrice?: string | null;
  allowComplimentary?: boolean;
  isAvailable: boolean;
  variants: Option[];
  brands: Option[];
  flavours: Option[];
  ingredients: Option[];
  optionGroups?: QuoteOptionGroup[];
  pricingRules?: Array<{ ruleType: string; configuration: Record<string, unknown>; isActive: boolean }>;
};

type DraftLine = {
  key: number;
  productId: string;
  pricingMode: string;
  quantity: string;
  overrideUnitPrice: string;
  priceOverrideReason: string;
  packageIncludedQty: string;
  overageUnitPrice: string;
  isComplimentary: boolean;
  complimentaryReason: string;
  selectedOptionIds: string[];
  variantId: string;
  brandId: string;
  flavourId: string;
  ingredientIds: string[];
};

const PRICING_MODE_LABELS: Array<{ value: string; label: string }> = [
  { value: "per_serving", label: "Per serving / per person" },
  { value: "fixed_counter", label: "Fixed counter fee" },
  { value: "bulk_package", label: "Bulk package + overage" },
  { value: "tier_quantity", label: "Tiered quantity" },
  { value: "composition", label: "Composition / options" },
  { value: "custom", label: "Custom negotiated" },
  { value: "fixed", label: "Fixed" },
  { value: "quantity", label: "Quantity based" },
];

function initialLine(key = Date.now()): DraftLine {
  return {
    key,
    productId: "",
    pricingMode: "",
    quantity: "1",
    overrideUnitPrice: "",
    priceOverrideReason: "",
    packageIncludedQty: "",
    overageUnitPrice: "",
    isComplimentary: false,
    complimentaryReason: "",
    selectedOptionIds: [],
    variantId: "",
    brandId: "",
    flavourId: "",
    ingredientIds: [],
  };
}

function previewLine(
  product: QuoteProduct,
  item: DraftLine,
  orderPricingTier: "client" | "caterer" = "client",
): { unitText: string; totalPaise: bigint; label: string } {
  const effectiveMode = item.pricingMode || product.pricingMode;
  if (item.isComplimentary) {
    return { unitText: "₹0", totalPaise: 0n, label: "Complimentary" };
  }
  try {
    const rule = product.pricingRules?.find((entry) => entry.isActive);
    const tiers = Array.isArray(rule?.configuration.tiers)
      ? rule.configuration.tiers.filter((t): t is Record<string, unknown> => t !== null && typeof t === "object")
      : [];
    const tierBasePrice =
      orderPricingTier === "caterer" && product.catererPrice != null
        ? product.catererPrice
        : product.basePrice;
    const snapshot = buildPricingSnapshot({
      basePrice: tierBasePrice,
      minQuantity: product.minQuantity,
      maxQuantity: product.maxQuantity,
      tiers: tiers.map((t) => ({ minQuantity: t.minQuantity, unitPrice: t.unitPrice })),
      packageIncludedQty: item.packageIncludedQty || product.defaultPackageQty || undefined,
      overageUnitPrice: item.overageUnitPrice || product.overageUnitPrice || undefined,
      overrideUnitPrice: item.overrideUnitPrice || undefined,
    });
    const config: Record<string, unknown> = {
      pricingMode: effectiveMode,
      pricingSnapshot: snapshot,
    };
    const v = product.variants.find((o) => o.id === item.variantId);
    if (v) config.variant = { priceModifier: v.priceModifier };
    const b = product.brands.find((o) => o.id === item.brandId);
    if (b) config.brand = { priceModifier: b.priceModifier };
    const f = product.flavours.find((o) => o.id === item.flavourId);
    if (f) config.flavour = { priceModifier: f.priceModifier };
    if (item.ingredientIds.length) {
      config.ingredients = product.ingredients
        .filter((o) => item.ingredientIds.includes(o.id))
        .map((o) => ({ price: o.price }));
    }
    if (item.selectedOptionIds.length && product.optionGroups?.length) {
      const opts = product.optionGroups.flatMap((g) => g.options);
      config.selectedOptions = opts
        .filter((o) => item.selectedOptionIds.includes(o.id))
        .map((o) => ({ priceDelta: o.priceDelta }));
    }
    const res = priceLineFromConfiguration({
      productName: product.name,
      quantityInput: item.quantity || "1",
      configuration: config,
    });
    return {
      unitText: formatInrFromPaise(res.unitPricePaise),
      totalPaise: res.lineTotalPaise,
      label: effectiveMode === "bulk_package" ? "package" : product.unitLabel,
    };
  } catch {
    return { unitText: formatCurrency(product.basePrice), totalPaise: 0n, label: product.unitLabel };
  }
}

export type QuoteInitialDraft = {
  quotationId?: string;
  quotationNumber?: string;
  revisionNumber?: number;
  parentQuotationId?: string;
  orderPricingTier?: "client" | "caterer";
  customerId: string;
  eventId?: string | null;
  eventTitle?: string | null;
  eventType?: string | null;
  eventDate?: string | null;
  eventVenue?: string | null;
  eventVenueAddress?: string | null;
  eventCity?: string | null;
  eventDistrict?: string | null;
  eventState?: string | null;
  eventPinCode?: string | null;
  guestCount?: number | null;
  tamilYearName?: string | null;
  tamilMonth?: string | null;
  tamilDay?: number | null;
  tamilDateDisplay?: string | null;
  dateInputMode?: "gregorian" | "tamil" | "both" | null;
  rawDateInput?: string | null;
  transportCategory?: string | null;
  transportIncluded?: boolean;
  transportCharge?: string | null;
  transportInternalCost?: string | null;
  transportDistanceKm?: number | null;
  transportDescription?: string | null;
  transportExpenses?: Record<string, unknown> | null;
  isGstApplied?: boolean;
  additionalCharges?: string;
  discount?: string;
  taxRate?: string;
  notes?: string | null;
  terms?: string | null;
  allowCustomerEdits?: boolean;
  items?: Array<{
    productId: string | null;
    pricingMode?: string | null;
    quantity: string;
    unitPrice: string;
    isComplimentary?: boolean;
    complimentaryReason?: string | null;
    priceOverrideReason?: string | null;
    packageIncludedQty?: string | null;
    overageUnitPrice?: string | null;
    configuration?: Record<string, unknown>;
  }>;
};

export function QuoteBuilder({
  customers,
  events = [],
  initialCustomerId = "",
  initialEventId = "",
  initialDraft,
  products,
  taxDefault,
  gstRegistered = false,
  operatingCity = "Coimbatore",
  operatingState = "Tamil Nadu",
  onSubmit,
  saving,
}: {
  customers: QuoteCustomer[];
  events?: QuoteEvent[];
  initialCustomerId?: string;
  initialEventId?: string;
  initialDraft?: QuoteInitialDraft | null;
  products: QuoteProduct[];
  taxDefault: number;
  gstRegistered?: boolean;
  operatingCity?: string;
  operatingState?: string;
  onSubmit: (payload: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const isRevise = Boolean(initialDraft?.quotationId);
  const initialEvent = events.find((e) => e.id === (initialDraft?.eventId ?? initialEventId));
  const [orderPricingTier, setOrderPricingTier] = useState<"client" | "caterer">(initialDraft?.orderPricingTier ?? "client");
  const [customerId, setCustomerId] = useState(initialDraft?.customerId ?? initialEvent?.customerId ?? initialCustomerId);
  const [eventId, setEventId] = useState(initialDraft?.eventId ?? initialEventId);
  const [eventTitle, setEventTitle] = useState(initialDraft?.eventTitle ?? initialEvent?.title ?? "");
  const [eventType, setEventType] = useState(initialDraft?.eventType ?? initialEvent?.eventType ?? "");
  const [eventDate, setEventDate] = useState(initialDraft?.eventDate ?? initialEvent?.eventDate ?? "");
  const [tamilYearName, setTamilYearName] = useState(initialDraft?.tamilYearName ?? "");
  const [tamilMonth, setTamilMonth] = useState(initialDraft?.tamilMonth ?? "");
  const [tamilDay, setTamilDay] = useState<number | null>(initialDraft?.tamilDay ?? null);
  const [tamilDateDisplay, setTamilDateDisplay] = useState(initialDraft?.tamilDateDisplay ?? "");
  const [dateInputMode, setDateInputMode] = useState<"gregorian" | "tamil" | "both">(initialDraft?.dateInputMode ?? "gregorian");
  const [rawDateInput, setRawDateInput] = useState(initialDraft?.rawDateInput ?? "");
  const [eventVenue, setEventVenue] = useState(initialDraft?.eventVenue ?? initialEvent?.venueName ?? "");
  const [eventVenueAddress, setEventVenueAddress] = useState(
    initialDraft?.eventVenueAddress ?? initialEvent?.venueAddress ?? "",
  );
  const [eventCity, setEventCity] = useState(initialDraft?.eventCity ?? initialEvent?.city ?? "");
  const [eventDistrict, setEventDistrict] = useState(initialDraft?.eventDistrict ?? initialEvent?.district ?? "");
  const [eventState, setEventState] = useState(initialDraft?.eventState ?? initialEvent?.state ?? "Tamil Nadu");
  const [eventPinCode, setEventPinCode] = useState(initialDraft?.eventPinCode ?? initialEvent?.pinCode ?? "");
  const [guestCount, setGuestCount] = useState(
    initialDraft?.guestCount ? String(initialDraft.guestCount) : initialEvent?.guestCount ? String(initialEvent.guestCount) : ""
  );
  const initialSuggestedCat = suggestTransportCategory({
    eventCity: initialDraft?.eventCity ?? initialEvent?.city,
    eventDistrict: initialDraft?.eventDistrict ?? initialEvent?.district,
    eventState: initialDraft?.eventState ?? initialEvent?.state,
    operatingCity,
    operatingState,
  });
  const [transportCategory, setTransportCategory] = useState<TransportCategory>(
    (initialDraft?.transportCategory as TransportCategory) || initialSuggestedCat,
  );
  const [transportCategoryTouched, setTransportCategoryTouched] = useState(Boolean(initialDraft?.transportCategory));
  const [transportIncluded, setTransportIncluded] = useState(
    initialDraft?.transportIncluded ?? initialSuggestedCat !== "local",
  );
  const [transportCharge, setTransportCharge] = useState(initialDraft?.transportCharge ?? "0");
  const [transportInternalCost, setTransportInternalCost] = useState(initialDraft?.transportInternalCost ?? "");
  const [transportDistanceKm, setTransportDistanceKm] = useState(
    initialDraft?.transportDistanceKm != null ? String(initialDraft.transportDistanceKm) : "",
  );
  const [transportDescription, setTransportDescription] = useState(initialDraft?.transportDescription ?? "");
  const [transportExpenses, setTransportExpenses] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    if (initialDraft?.transportExpenses && typeof initialDraft.transportExpenses === "object") {
      for (const [k, v] of Object.entries(initialDraft.transportExpenses)) {
        if (v != null && String(v).trim() !== "") out[k] = String(v);
      }
    }
    return out;
  });
  const [showGstOverride, setShowGstOverride] = useState(
    Boolean(gstRegistered || initialDraft?.isGstApplied || Number(initialDraft?.taxRate ?? taxDefault ?? 0) > 0),
  );

  const [items, setItems] = useState<DraftLine[]>(() => {
    if (initialDraft?.items?.length) {
      return initialDraft.items.map((it, idx) => {
        const cfg = it.configuration ?? {};
        const snap = (cfg.pricingSnapshot ?? {}) as Record<string, unknown>;
        const selectedOpts = Array.isArray(cfg.selectedOptions)
          ? (cfg.selectedOptions as Array<{ id?: string }>).flatMap((o) => (o.id ? [o.id] : []))
          : [];
        const ingIds = Array.isArray(cfg.ingredients)
          ? (cfg.ingredients as Array<{ id?: string }>).flatMap((o) => (o.id ? [o.id] : []))
          : [];
        return {
          key: Date.now() + idx,
          productId: it.productId ?? "",
          pricingMode: it.pricingMode ?? String(cfg.pricingMode ?? ""),
          quantity: it.quantity ?? "1",
          overrideUnitPrice: snap.overrideUnitPrice != null ? String(snap.overrideUnitPrice) : "",
          priceOverrideReason: it.priceOverrideReason ?? "",
          packageIncludedQty: it.packageIncludedQty ?? "",
          overageUnitPrice: it.overageUnitPrice ?? "",
          isComplimentary: Boolean(it.isComplimentary),
          complimentaryReason: it.complimentaryReason ?? "",
          selectedOptionIds: selectedOpts,
          variantId: String((cfg.variant as { id?: string } | undefined)?.id ?? ""),
          brandId: String((cfg.brand as { id?: string } | undefined)?.id ?? ""),
          flavourId: String((cfg.flavour as { id?: string } | undefined)?.id ?? ""),
          ingredientIds: ingIds,
        };
      });
    }
    return [initialLine()];
  });
  const [charges, setCharges] = useState(initialDraft?.additionalCharges ?? "0");
  const [discount, setDiscount] = useState(initialDraft?.discount ?? "0");
  const [taxRate, setTaxRate] = useState(initialDraft?.taxRate ?? String(taxDefault));
  const [revisionReason, setRevisionReason] = useState("");

  const customerEvents = useMemo(
    () => events.filter((e) => e.customerId === customerId),
    [events, customerId],
  );

  function selectCustomer(nextCustomerId: string) {
    setCustomerId(nextCustomerId);
    setEventId("");
    setEventTitle("");
    setEventType("");
    setEventDate("");
    setEventVenue("");
    setEventVenueAddress("");
    setEventCity("");
    setEventDistrict("");
    setEventState("Tamil Nadu");
    setEventPinCode("");
    setGuestCount("");
  }

  function applyLocationSuggestion(nextCity: string, nextDistrict: string, nextState: string) {
    if (transportCategoryTouched) return;
    const suggested = suggestTransportCategory({
      eventCity: nextCity,
      eventDistrict: nextDistrict,
      eventState: nextState,
      operatingCity,
      operatingState,
    });
    setTransportCategory(suggested);
    setTransportIncluded(suggested !== "local");
    if (suggested === "local" && !transportCharge) {
      setTransportCharge("0");
    }
  }

  function selectEvent(nextEventId: string) {
    setEventId(nextEventId);
    const chosen = customerEvents.find((e) => e.id === nextEventId);
    if (chosen) {
      setEventTitle(chosen.title);
      setEventType(chosen.eventType);
      setEventDate(chosen.eventDate ?? "");
      setEventVenue(chosen.venueName ?? "");
      setEventVenueAddress(chosen.venueAddress ?? "");
      setEventCity(chosen.city ?? "");
      setEventDistrict(chosen.district ?? "");
      setEventState(chosen.state ?? "Tamil Nadu");
      setEventPinCode(chosen.pinCode ?? "");
      setGuestCount(chosen.guestCount ? String(chosen.guestCount) : "");
      applyLocationSuggestion(chosen.city ?? "", chosen.district ?? "", chosen.state ?? "Tamil Nadu");
    }
  }

  const totalText = useMemo(() => {
    try {
      const lineTotalsPaise = items.map((item) => {
        const product = products.find((row) => row.id === item.productId);
        if (!product) return 0n;
        return previewLine(product, item, orderPricingTier).totalPaise;
      });
      const totals = calculateQuotationTotalsPaise({
        lineTotalsPaise,
        transportChargePaise: parsePaise(transportCharge || "0", "Transport charge"),
        additionalChargesPaise: parsePaise(charges || "0", "Charges"),
        discountPaise: parsePaise(discount || "0", "Discount"),
        taxRateMilliPercent: parseTaxRateMilliPercent(showGstOverride ? taxRate || "0" : "0", "Tax rate"),
      });
      return formatInrFromPaise(totals.totalAmountPaise);
    } catch {
      return "—";
    }
  }, [items, products, orderPricingTier, transportCharge, charges, discount, taxRate, showGstOverride]);

  function updateItem(key: number, patch: Partial<DraftLine>) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      ...(isRevise ? { expectedRevisionNumber: initialDraft?.revisionNumber, revisionReason } : {}),
      ...(initialDraft?.parentQuotationId ? { parentQuotationId: initialDraft.parentQuotationId } : {}),
      orderPricingTier,
      customerId,
      eventId: eventId || undefined,
      eventTitle,
      eventType,
      eventDate,
      tamilYearName: tamilYearName || undefined,
      tamilMonth: tamilMonth || undefined,
      tamilDay: tamilDay ?? undefined,
      tamilDateDisplay: tamilDateDisplay || undefined,
      dateInputMode,
      rawDateInput: rawDateInput || undefined,
      eventVenue,
      eventVenueAddress,
      eventCity,
      eventDistrict,
      eventState,
      eventPinCode,
      guestCount: guestCount ? Number(guestCount) : undefined,
      transportCategory,
      transportIncluded: transportIncluded || Number(transportCharge || 0) > 0,
      transportCharge: transportCharge || "0",
      transportInternalCost: transportInternalCost || undefined,
      transportDistanceKm: transportDistanceKm ? Number(transportDistanceKm) : undefined,
      transportDescription: transportDescription || undefined,
      transportExpenses,
      isGstApplied: showGstOverride,
      additionalCharges: charges,
      discount,
      taxRate: showGstOverride ? taxRate : "0",
      notes: String(form.get("notes") ?? ""),
      terms: String(form.get("terms") ?? ""),
      allowCustomerEdits: form.get("allowCustomerEdits") === "on",
      items: items.filter((item) => item.productId).map((item) => ({
        productId: item.productId,
        pricingMode: item.pricingMode || undefined,
        quantity: item.quantity,
        overrideUnitPrice: item.overrideUnitPrice || undefined,
        priceOverrideReason: item.priceOverrideReason || undefined,
        packageIncludedQty: item.packageIncludedQty || undefined,
        overageUnitPrice: item.overageUnitPrice || undefined,
        isComplimentary: item.isComplimentary,
        complimentaryReason: item.isComplimentary ? item.complimentaryReason || undefined : undefined,
        selectedOptionIds: item.selectedOptionIds.length ? item.selectedOptionIds : undefined,
        variantId: item.variantId || undefined,
        brandId: item.brandId || undefined,
        flavourId: item.flavourId || undefined,
        ingredientIds: item.ingredientIds,
      })),
    });
  }

  const dualDateValue: DualDateValue = {
    eventDate,
    tamilYearName,
    tamilMonth,
    tamilDay,
    tamilDateDisplay,
    dateInputMode,
    rawDateInput,
  };

  function handleDualDateChange(next: DualDateValue) {
    setEventDate(next.eventDate);
    setTamilYearName(next.tamilYearName);
    setTamilMonth(next.tamilMonth);
    setTamilDay(next.tamilDay);
    setTamilDateDisplay(next.tamilDateDisplay);
    setDateInputMode(next.dateInputMode);
    setRawDateInput(next.rawDateInput);
  }

  return (
    <form onSubmit={submit}>
      <div className="modal-body">
        <div className="form-grid">
          <label className="form-field span-2">
            <span className="field-label">Order Type / Pricing Tier <span style={{ color: "#a65351" }}>*</span></span>
            <select
              className="select-field"
              value={orderPricingTier}
              onChange={(e) => setOrderPricingTier(e.target.value === "caterer" ? "caterer" : "client")}
            >
              <option value="client">Client / Party Order (Standard Client Rate)</option>
              <option value="caterer">Caterers Order (Caterers Wholesale Rate)</option>
            </select>
            <span className="field-help">Automatically applies Client or Caterers rates from the Royal Treats price list (Ice Cream bulk packs remain fixed rate).</span>
          </label>
          <label className="form-field">
            <span className="field-label">Customer <span style={{ color: "#a65351" }}>*</span></span>
            <select className="select-field" value={customerId} onChange={(event) => selectCustomer(event.target.value)} required>
              <option value="">Choose a customer…</option>
              {customers.map((row) => <option key={row.id} value={row.id}>{row.name}{row.city ? ` · ${row.city}` : ""}{row.mobile ? ` · ${row.mobile}` : ""}</option>)}
            </select>
            {customers.length === 0 ? <p className="field-help">Add a customer before creating a quotation.</p> : null}
          </label>
          <label className="form-field">
            <span className="field-label">Event (optional)</span>
            <select className="select-field" value={eventId} onChange={(event) => selectEvent(event.target.value)} disabled={!customerId}>
              <option value="">{customerId ? (customerEvents.length ? "Select an event or enter details below…" : "No saved events yet — enter below") : "Choose customer first…"}</option>
              {customerEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}{ev.eventDate ? ` · ${ev.eventDate}` : ""}{ev.city ? ` · ${ev.city}` : ""}</option>)}
            </select>
          </label>
          <label className="form-field"><span className="field-label">Event title</span><input className="field" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="e.g. Aarav 1st Birthday" /></label>
          <label className="form-field"><span className="field-label">Event type</span><input className="field" value={eventType} onChange={(e) => setEventType(e.target.value)} placeholder="Birthday, wedding, corporate…" /></label>
          <DualDatePicker value={dualDateValue} onChange={handleDualDateChange} />
          <label className="form-field"><span className="field-label">Guest count</span><input className="field" type="number" min="1" step="1" value={guestCount} onChange={(e) => setGuestCount(e.target.value)} placeholder="Optional" /></label>
          <label className="form-field"><span className="field-label">Event venue</span><input className="field" value={eventVenue} onChange={(e) => setEventVenue(e.target.value)} placeholder="Hall or venue name" /></label>
          <label className="form-field"><span className="field-label">City</span><input className="field" value={eventCity} onChange={(e) => { setEventCity(e.target.value); applyLocationSuggestion(e.target.value, eventDistrict, eventState); }} placeholder="Coimbatore, Karaikudi, Chennai…" /></label>
          <label className="form-field"><span className="field-label">District</span><input className="field" value={eventDistrict} onChange={(e) => { setEventDistrict(e.target.value); applyLocationSuggestion(eventCity, e.target.value, eventState); }} placeholder="e.g. Coimbatore, Sivaganga" /></label>
          <label className="form-field"><span className="field-label">State</span><input className="field" value={eventState} onChange={(e) => { setEventState(e.target.value); applyLocationSuggestion(eventCity, eventDistrict, e.target.value); }} placeholder="Tamil Nadu" /></label>
          <label className="form-field"><span className="field-label">PIN code</span><input className="field" value={eventPinCode} onChange={(e) => setEventPinCode(e.target.value)} placeholder="641108" /></label>
          <label className="form-field"><span className="field-label">Venue address</span><input className="field" value={eventVenueAddress} onChange={(e) => setEventVenueAddress(e.target.value)} placeholder="Street, landmark, area" /></label>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "23px 0 10px" }}>
          <div><div className="field-label" style={{ margin: 0 }}>Treats &amp; counters</div><div className="field-help">Customize pricing mode, event rate, package qty, options or complimentary status per line.</div></div>
          <button className="button button-secondary button-small" type="button" onClick={() => setItems((current) => [...current, initialLine(Date.now() + current.length)])}><Icon name="plus" size={13} /> Add item</button>
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {items.map((item, index) => {
            const product = products.find((row) => row.id === item.productId);
            const effectiveMode = item.pricingMode || product?.pricingMode || "fixed";
            const preview = product ? previewLine(product, item, orderPricingTier) : { unitText: "₹0", totalPaise: 0n, label: "serving" };
            const tierRateForDisplay = (row: QuoteProduct) =>
              orderPricingTier === "caterer" && row.catererPrice != null ? row.catererPrice : row.basePrice;

            return (
              <div key={item.key} style={{ padding: 13, border: "1px solid #eee8de", borderRadius: 8, background: item.isComplimentary ? "#faf8f1" : "#fffefa" }}>
                <div className="rt-item-row-top">
                  <div className="rt-item-row-picker">
                    <span className="field-label">Counter &amp; product {index + 1}</span>
                    <CounterProductPicker
                      products={products as PickerProduct[]}
                      selectedId={item.productId}
                      orderPricingTier={orderPricingTier}
                      onSelect={(selected) => {
                        const fullProd = products.find((row) => row.id === selected.id);
                        const defaultOptIds = fullProd?.optionGroups?.flatMap((g) => g.options.filter((o) => o.isDefault && o.isAvailable !== false).map((o) => o.id)) ?? [];
                        updateItem(item.key, {
                          productId: selected.id,
                          pricingMode: fullProd?.pricingMode ?? "fixed",
                          quantity: fullProd?.minQuantity ?? (fullProd?.pricingMode === "per_serving" && guestCount ? guestCount : "1"),
                          overrideUnitPrice: "",
                          priceOverrideReason: "",
                          packageIncludedQty: fullProd?.defaultPackageQty ?? "",
                          overageUnitPrice: fullProd?.overageUnitPrice ?? "",
                          isComplimentary: false,
                          complimentaryReason: "",
                          selectedOptionIds: defaultOptIds,
                          variantId: "",
                          brandId: "",
                          flavourId: "",
                          ingredientIds: [],
                        });
                      }}
                    />
                  </div>
                  <label><span className="field-label">Quantity</span><input className="field" type="number" min={product?.minQuantity ?? "0.01"} max={product?.maxQuantity ?? undefined} step="0.01" value={item.quantity} onChange={(event) => updateItem(item.key, { quantity: event.target.value })} required /></label>
                  <button className="icon-button" type="button" aria-label="Remove item" title="Remove item" onClick={() => setItems((current) => current.length > 1 ? current.filter((row) => row.key !== item.key) : [initialLine()])}><Icon name="close" size={14} /></button>
                </div>

                {product ? (
                  <>
                    <div className="form-grid" style={{ marginTop: 10 }}>
                      <label className="form-field">
                        <span className="field-label">Pricing method</span>
                        <select className="select-field" value={effectiveMode} onChange={(e) => updateItem(item.key, { pricingMode: e.target.value })}>
                          {PRICING_MODE_LABELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        <span className="field-label">
                          Applied rate (INR){" "}
                          <span style={{ color: "#8c7758", fontWeight: 400 }}>
                            · Ref: {formatCurrency(tierRateForDisplay(product))}/{product.unitLabel}
                          </span>
                        </span>
                        <input
                          className="field"
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.overrideUnitPrice}
                          placeholder={`Default ${tierRateForDisplay(product)}`}
                          onChange={(e) => updateItem(item.key, { overrideUnitPrice: e.target.value })}
                          style={{ fontWeight: item.overrideUnitPrice ? 700 : 400 }}
                        />
                      </label>
                    </div>
                    {effectiveMode === "bulk_package" ? (
                      <div style={{ marginTop: 9 }}>
                        <div className="form-grid">
                          <label className="form-field"><span className="field-label">Included quantity in package</span><input className="field" type="number" min="0.01" step="0.01" value={item.packageIncludedQty} placeholder="e.g. 500" onChange={(e) => updateItem(item.key, { packageIncludedQty: e.target.value })} /></label>
                          <label className="form-field"><span className="field-label">Extra unit rate (INR)</span><input className="field" type="number" min="0" step="0.01" value={item.overageUnitPrice} placeholder="e.g. 18" onChange={(e) => updateItem(item.key, { overageUnitPrice: e.target.value })} /></label>
                        </div>
                        <p className="field-help" style={{ marginTop: 6 }}>Bulk package charges a flat package fee up to Included Qty. For rate × quantity (e.g. 700 × 20), choose &ldquo;Quantity based&rdquo;.</p>
                      </div>
                    ) : null}

                    {product.optionGroups?.length ? (
                      <div style={{ display: "grid", gap: 9, marginTop: 10 }}>
                        {product.optionGroups.map((group) => {
                          const availOpts = group.options.filter((o) => o.isAvailable !== false);
                          if (group.selectionType === "single") {
                            const selectedSingle = availOpts.find((o) => item.selectedOptionIds.includes(o.id))?.id ?? "";
                            return (
                              <label key={group.id} className="form-field">
                                <span className="field-label">{group.name}{group.isRequired ? " *" : ""}</span>
                                <select className="select-field" required={group.isRequired} value={selectedSingle} onChange={(e) => {
                                  const groupOptIds = new Set(availOpts.map((o) => o.id));
                                  const next = item.selectedOptionIds.filter((id) => !groupOptIds.has(id));
                                  if (e.target.value) next.push(e.target.value);
                                  updateItem(item.key, { selectedOptionIds: next });
                                }}>
                                  <option value="">Choose {group.name}…</option>
                                  {availOpts.map((opt) => <option key={opt.id} value={opt.id}>{opt.name}{Number(opt.priceDelta) ? ` (${Number(opt.priceDelta) > 0 ? "+" : ""}${formatCurrency(opt.priceDelta)})` : ""}</option>)}
                                </select>
                              </label>
                            );
                          }
                          return (
                            <div key={group.id}>
                              <span className="field-label">{group.name}{group.maxSelections ? ` (select ${group.minSelections}–${group.maxSelections})` : ""}</span>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                                {availOpts.map((opt) => (
                                  <label key={opt.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", border: "1px solid #eee8de", borderRadius: 20, color: "#5b5049", background: "#fbf9f4", fontSize: 12 }}>
                                    <input type="checkbox" checked={item.selectedOptionIds.includes(opt.id)} onChange={(e) => {
                                      const next = e.target.checked
                                        ? [...item.selectedOptionIds, opt.id]
                                        : item.selectedOptionIds.filter((id) => id !== opt.id);
                                      updateItem(item.key, { selectedOptionIds: next });
                                    }} />
                                    {opt.name}{Number(opt.priceDelta) ? ` · ${formatCurrency(opt.priceDelta)}` : ""}
                                  </label>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    {(product.variants.length || product.brands.length || product.flavours.length) ? <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8, marginTop: 9 }}>
                      {product.variants.length ? <label><span className="field-label">Variant</span><select className="select-field" value={item.variantId} onChange={(event) => updateItem(item.key, { variantId: event.target.value })}><option value="">Standard</option>{product.variants.filter((option) => option.isAvailable !== false).map((option) => <option key={option.id} value={option.id}>{option.name}{Number(option.priceModifier) ? ` (+${formatCurrency(option.priceModifier)})` : ""}</option>)}</select></label> : null}
                      {product.brands.length ? <label><span className="field-label">Brand</span><select className="select-field" value={item.brandId} onChange={(event) => updateItem(item.key, { brandId: event.target.value })}><option value="">Choose brand…</option>{product.brands.filter((option) => option.isAvailable !== false).map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label> : null}
                      {product.flavours.length ? <label><span className="field-label">Flavour</span><select className="select-field" value={item.flavourId} onChange={(event) => updateItem(item.key, { flavourId: event.target.value })}><option value="">Choose flavour…</option>{product.flavours.filter((option) => option.isAvailable !== false).map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label> : null}
                    </div> : null}

                    {product.ingredients.length ? <details style={{ marginTop: 9 }}>
                      <summary style={{ color: "#77685d", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Customize ingredients <span style={{ color: "#8c7758", fontWeight: 400 }}>({item.ingredientIds.length} selected)</span></summary>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 7, paddingTop: 9 }}>
                        {product.ingredients.filter((option) => option.isAvailable !== false).map((option) => <label key={option.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", border: "1px solid #eee8de", borderRadius: 20, color: "#5b5049", background: "#fbf9f4", fontSize: 12 }}>
                          <input type="checkbox" checked={item.ingredientIds.includes(option.id)} onChange={(event) => updateItem(item.key, { ingredientIds: event.target.checked ? [...item.ingredientIds, option.id] : item.ingredientIds.filter((id) => id !== option.id) })} />
                          {option.name}{Number(option.price) ? ` · ${formatCurrency(option.price)}` : ""}
                        </label>)}
                      </div>
                    </details> : null}

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 10, paddingTop: 8, borderTop: "1px dashed #eee8de" }}>
                      {product.allowComplimentary !== false ? (
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#5b5049", fontSize: 12 }}>
                          <input type="checkbox" checked={item.isComplimentary} onChange={(e) => updateItem(item.key, { isComplimentary: e.target.checked })} />
                          Complimentary counter (₹0)
                        </label>
                      ) : <span />}
                      <div style={{ color: "#7b7068", fontSize: 12 }}>
                        <span>{preview.unitText} / {preview.label}</span>
                        {" · "}
                        <strong style={{ color: item.isComplimentary ? "#4e6f52" : "#423633" }}>
                          {item.isComplimentary ? "COMPLIMENTARY (₹0)" : formatInrFromPaise(preview.totalPaise)}
                        </strong>
                      </div>
                    </div>
                    {item.isComplimentary ? (
                      <input className="field" style={{ marginTop: 8 }} value={item.complimentaryReason} onChange={(e) => updateItem(item.key, { complimentaryReason: e.target.value })} placeholder="Complimentary reason (optional, e.g. Wedding package goodwill)" />
                    ) : null}
                  </>
                ) : null}
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 18, padding: 14, border: "1px solid #e8d9bc", borderRadius: 8, background: "#faf1df" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
            <div>
              <div className="field-label" style={{ margin: 0, color: "#550F1E" }}>Transport &amp; Logistics</div>
              <div className="field-help">Auto-suggested from event location vs {operatingCity}. You can override any field manually.</div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#2a181b" }}>
              <input
                type="checkbox"
                checked={transportIncluded}
                onChange={(e) => {
                  setTransportIncluded(e.target.checked);
                  if (!e.target.checked && transportCategory === "local") setTransportCharge("0");
                }}
              />
              Show transport on quote
            </label>
          </div>
          <div className="form-grid">
            <label className="form-field">
              <span className="field-label">Transport category</span>
              <select
                className="select-field"
                value={transportCategory}
                onChange={(e) => {
                  const nextCat = e.target.value as TransportCategory;
                  setTransportCategoryTouched(true);
                  setTransportCategory(nextCat);
                  if (nextCat === "local") {
                    setTransportIncluded(false);
                    setTransportCharge("0");
                  } else {
                    setTransportIncluded(true);
                  }
                }}
              >
                {(Object.keys(TRANSPORT_CATEGORY_LABELS) as TransportCategory[]).map((key) => (
                  <option key={key} value={key}>{TRANSPORT_CATEGORY_LABELS[key]}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span className="field-label">Customer transport charge (INR)</span>
              <input
                className="field"
                type="number"
                min="0"
                step="0.01"
                value={transportCharge}
                onChange={(e) => {
                  setTransportCharge(e.target.value);
                  if (Number(e.target.value || 0) > 0) setTransportIncluded(true);
                }}
              />
            </label>
            <label className="form-field">
              <span className="field-label">Distance (km, optional)</span>
              <input
                className="field"
                type="number"
                min="0"
                step="1"
                value={transportDistanceKm}
                onChange={(e) => setTransportDistanceKm(e.target.value)}
                placeholder="e.g. 180"
              />
            </label>
            <label className="form-field">
              <span className="field-label">Internal estimated cost (admin only)</span>
              <input
                className="field"
                type="number"
                min="0"
                step="0.01"
                value={transportInternalCost}
                onChange={(e) => setTransportInternalCost(e.target.value)}
                placeholder="Optional internal cost"
              />
            </label>
            <label className="form-field span-2">
              <span className="field-label">Transport notes / description</span>
              <input
                className="field"
                value={transportDescription}
                onChange={(e) => setTransportDescription(e.target.value)}
                placeholder="e.g. Tempo traveller + ice box logistics to Karaikudi"
              />
            </label>
          </div>
          {transportCategory === "outstation" ? (
            <div style={{ marginTop: 10 }}>
              <div className="field-label" style={{ marginBottom: 6 }}>Optional outstation expense breakdown (INR)</div>
              <div className="form-grid">
                {TRANSPORT_EXPENSE_FIELDS.map((field) => (
                  <label key={field.key} className="form-field">
                    <span className="field-help">{field.label}</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      step="0.01"
                      value={transportExpenses[field.key] ?? ""}
                      onChange={(e) =>
                        setTransportExpenses((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder="0.00"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="form-grid" style={{ marginTop: 17 }}>
          <label className="form-field"><span className="field-label">Additional charges (INR)</span><input className="field" type="number" min="0" step="0.01" value={charges} onChange={(event) => setCharges(event.target.value)} /></label>
          <label className="form-field"><span className="field-label">Discount (INR)</span><input className="field" type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} /></label>
          {showGstOverride ? (
            <label className="form-field">
              <span className="field-label">GST / Tax rate (%)</span>
              <input className="field" type="number" min="0" max="100" step="0.001" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} />
            </label>
          ) : (
            <div className="form-field" style={{ display: "flex", alignItems: "end", paddingBottom: 4 }}>
              <button
                type="button"
                className="button button-quiet button-small"
                onClick={() => setShowGstOverride(true)}
              >
                Non-GST billing (Add GST manually)
              </button>
            </div>
          )}
          <div className="form-field" style={{ display: "flex", alignItems: "end", paddingBottom: 4 }}><label style={{ display: "flex", alignItems: "center", gap: 7, color: "#5b5049", fontSize: 12 }}><input name="allowCustomerEdits" type="checkbox" defaultChecked={initialDraft?.allowCustomerEdits} /> Allow quantity changes through customer link</label></div>
          {isRevise ? (
            <label className="form-field span-2"><span className="field-label">Reason for revision *</span><input className="field" value={revisionReason} onChange={(e) => setRevisionReason(e.target.value)} required minLength={3} placeholder="e.g. Revised total from ₹50,000 to ₹40,000 after removing extra counter" /></label>
          ) : null}
          <label className="form-field span-2"><span className="field-label">Notes for the customer</span><textarea className="textarea-field" name="notes" defaultValue={initialDraft?.notes ?? ""} placeholder="A warm note or service detail…" /></label>
          <label className="form-field span-2"><span className="field-label">Terms &amp; conditions</span><textarea className="textarea-field" name="terms" defaultValue={initialDraft?.terms ?? ""} placeholder="Payment and booking terms" /></label>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "13px 22px", borderTop: "1px solid #f0ece5", background: "#fbf9f4" }}>
        <div><span style={{ color: "#6b5549", fontSize: 12 }}>Live estimate · server recalculates on save</span><div style={{ color: "#550F1E", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{totalText}</div></div>
        <button className="button button-primary" type="submit" disabled={saving || !customerId || items.some((item) => !item.productId) || (isRevise && revisionReason.trim().length < 3)}>{saving ? "Saving…" : isRevise ? `Save Revision ${(initialDraft?.revisionNumber ?? 1) + 1}` : "Create quotation"}<Icon name="arrow" size={14} /></button>
      </div>
    </form>
  );
}
