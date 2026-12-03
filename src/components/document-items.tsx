"use client";

import { formatCurrency } from "@/lib/format";

export type DocumentItemRow = {
  id?: string;
  categoryName: string;
  productName: string;
  productDescription?: string | null;
  configuration: Record<string, unknown>;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  isComplimentary?: boolean;
  complimentaryReason?: string | null;
  allowCustomerCustomize?: boolean;
};

function optionSummary(config: Record<string, unknown>) {
  const parts: string[] = [];
  for (const key of ["variant", "brand", "flavour"]) {
    const val = config[key];
    if (val && typeof val === "object" && "name" in val && typeof val.name === "string") {
      parts.push(`${key}: ${val.name}`);
    }
  }
  if (Array.isArray(config.selectedOptions) && config.selectedOptions.length) {
    parts.push(
      config.selectedOptions
        .map((i) => (i && typeof i === "object" && "name" in i ? String(i.name) : ""))
        .filter(Boolean)
        .join(", "),
    );
  }
  if (Array.isArray(config.ingredients) && config.ingredients.length) {
    parts.push(
      `Toppings: ${config.ingredients
        .map((i) => (i && typeof i === "object" && "name" in i ? String(i.name) : ""))
        .filter(Boolean)
        .join(", ")}`,
    );
  }
  return parts.join(" · ");
}

export function DocumentItems({
  items,
  editable,
  quantities,
  onQuantityChange,
  formatLineAmount,
}: {
  items: DocumentItemRow[];
  editable: boolean;
  quantities: Record<string, string>;
  onQuantityChange: (itemId: string, nextValue: string) => void;
  formatLineAmount: (item: DocumentItemRow) => string;
}) {
  return (
    <>
      {/* Desktop table layout */}
      <div className="table-wrap rt-desktop-table">
        <table className="data-table">
          <thead>
            <tr>
              <th>Counter / Treat</th>
              <th>Options</th>
              <th style={{ textAlign: "right" }}>Quantity</th>
              <th style={{ textAlign: "right" }}>Rate</th>
              <th style={{ textAlign: "right" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((line, index) => {
              const canEditQty = editable && line.allowCustomerCustomize && !line.isComplimentary && Boolean(line.id);
              return (
                <tr key={line.id ?? index}>
                  <td>
                    <span className="primary-cell">{line.productName}</span>
                    {line.isComplimentary ? (
                      <span className="status-pill status-approved" style={{ marginLeft: 6 }}>
                        Complimentary
                      </span>
                    ) : null}
                    <br />
                    <span className="muted-cell">
                      {line.categoryName}
                      {line.productDescription ? ` · ${line.productDescription}` : ""}
                      {line.isComplimentary && line.complimentaryReason ? ` · ${line.complimentaryReason}` : ""}
                    </span>
                  </td>
                  <td className="muted-cell">{optionSummary(line.configuration) || "—"}</td>
                  <td style={{ textAlign: "right" }}>
                    {canEditQty ? (
                      <input
                        aria-label={`Quantity for ${line.productName}`}
                        className="field"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={quantities[line.id ?? ""] ?? line.quantity}
                        onChange={(event) => onQuantityChange(line.id ?? "", event.target.value)}
                        style={{ width: 84, minHeight: 34, marginLeft: "auto" }}
                      />
                    ) : (
                      line.quantity
                    )}
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {line.isComplimentary ? "₹0" : formatCurrency(line.unitPrice)}
                  </td>
                  <td className="primary-cell" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {line.isComplimentary ? "Included" : formatLineAmount(line)}
                  </td>
                </tr>
              );
            })}
            {items.length === 0 ? (
              <tr>
                <td colSpan={5}>No line items were included.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Mobile compact service cards */}
      <div className="rt-mobile-cards" aria-label="Service items">
        {items.map((line, index) => {
          const opts = optionSummary(line.configuration);
          const descParts = [line.categoryName, line.productDescription, opts].filter(Boolean).join(" · ");
          const canEditQty = editable && line.allowCustomerCustomize && !line.isComplimentary && Boolean(line.id);
          return (
            <div key={line.id ?? index} className="rt-item-card">
              <div className="rt-item-card__head">
                <strong className="rt-item-card__title">{line.productName}</strong>
                {line.isComplimentary ? <span className="status-pill status-approved">Complimentary</span> : null}
              </div>
              {descParts ? <p className="rt-item-card__desc">{descParts}</p> : null}
              {line.isComplimentary && line.complimentaryReason ? (
                <p className="rt-item-card__desc">{line.complimentaryReason}</p>
              ) : null}
              <div className="rt-item-card__metrics">
                <div>
                  <span className="rt-item-card__label">Quantity</span>
                  {canEditQty ? (
                    <input
                      aria-label={`Quantity for ${line.productName}`}
                      className="field"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={quantities[line.id ?? ""] ?? line.quantity}
                      onChange={(event) => onQuantityChange(line.id ?? "", event.target.value)}
                      style={{ width: 84, minHeight: 34, marginTop: 2 }}
                    />
                  ) : (
                    <span className="rt-item-card__val">{line.quantity}</span>
                  )}
                </div>
                <div>
                  <span className="rt-item-card__label">Rate</span>
                  <span className="rt-item-card__val">
                    {line.isComplimentary ? "₹0" : formatCurrency(line.unitPrice)}
                  </span>
                </div>
                <div>
                  <span className="rt-item-card__label">Amount</span>
                  <strong className="rt-item-card__amount">
                    {line.isComplimentary ? "Included" : formatLineAmount(line)}
                  </strong>
                </div>
              </div>
            </div>
          );
        })}
        {items.length === 0 ? <p className="muted-cell">No line items were included.</p> : null}
      </div>
    </>
  );
}
