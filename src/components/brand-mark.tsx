import React from "react";

type BrandMarkProps = {
  compact?: boolean;
  inverted?: boolean;
  proprietorName?: string | null;
  tagline?: string | null;
};

export function BrandMark({
  compact = false,
  inverted = false,
  proprietorName,
  tagline = "Treats for Every Celebration",
}: BrandMarkProps) {
  const titleColor = inverted ? "#FAF1DF" : "#550F1E";
  const subColor = inverted ? "#F2D492" : "#6B4F3B";
  const goldColor = "#C89D4C";
  const greenColor = inverted ? "#68C46D" : "#2E7D32";

  return (
    <div className={`rt-brand-mark ${compact ? "rt-brand-mark--compact" : ""}`}>
      <div className="rt-brand-mark__row">
        <svg
          width={compact ? 34 : 44}
          height={compact ? 30 : 38}
          viewBox="0 0 64 52"
          fill="none"
          aria-hidden="true"
          className="rt-brand-mark__icon"
        >
          {/* Chef hat */}
          <path
            d="M19 31V24C14.5 23 11.5 19.2 12 14.8C12.5 10.6 16.2 7.5 20.5 7.8C22.8 4.4 27 2.5 31.5 2.5C36 2.5 40.2 4.4 42.5 7.8C46.8 7.5 50.5 10.6 51 14.8C51.5 19.2 48.5 23 44 24V31H19Z"
            stroke={titleColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
            fill={inverted ? "rgba(250,241,223,0.08)" : "#FAF1DF"}
          />
          <path
            d="M19 31H44V35.5C44 36.6 43.1 37.5 42 37.5H21C19.9 37.5 19 36.6 19 35.5V31Z"
            stroke={titleColor}
            strokeWidth="2.4"
            fill={goldColor}
            fillOpacity="0.28"
          />
          {/* Twin fresh leaves */}
          <path
            d="M46 40C47.5 34.5 52.5 31.5 58 32C57 37.5 52 41 46 40Z"
            fill={greenColor}
          />
          <path
            d="M44.5 39C42 35.5 42 31.5 45 28.5C47.5 31 48 35.5 44.5 39Z"
            fill={greenColor}
            fillOpacity="0.85"
          />
          {/* Curved green swoosh */}
          <path
            d="M10 45C22 41.5 40 41.5 54 45.5"
            stroke={greenColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>

        <div className="rt-brand-mark__text">
          <div className="rt-brand-mark__title" style={{ color: titleColor }}>
            Royal Treats
          </div>
          <div className="rt-brand-mark__subtitle" style={{ color: subColor }}>
            <span className="rt-brand-mark__rule" style={{ backgroundColor: goldColor }} />
            <span>PARTY &amp; EVENT TREATS</span>
            <span className="rt-brand-mark__rule" style={{ backgroundColor: goldColor }} />
          </div>
        </div>
      </div>

      {!compact && (tagline || proprietorName) ? (
        <div className="rt-brand-mark__meta">
          {tagline ? <span className="rt-brand-mark__tagline">{tagline}</span> : null}
          {proprietorName ? (
            <span className="rt-brand-mark__proprietor">Proprietor: {proprietorName}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
