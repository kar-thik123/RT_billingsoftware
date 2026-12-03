import test from "node:test";
import assert from "node:assert/strict";
import { calculateQuotationTotalsPaise } from "../src/lib/pricing";
import { normalizeTransportPayload, suggestTransportCategory } from "../src/lib/transport";

test("suggestTransportCategory classifies Coimbatore as local, other TN cities as outside_coimbatore, other states as outstation", () => {
  assert.equal(
    suggestTransportCategory({ eventCity: "Coimbatore", eventState: "Tamil Nadu", operatingCity: "Coimbatore", operatingState: "Tamil Nadu" }),
    "local",
  );
  assert.equal(
    suggestTransportCategory({ eventCity: "Karaikudi", eventDistrict: "Sivaganga", eventState: "Tamil Nadu", operatingCity: "Coimbatore", operatingState: "Tamil Nadu" }),
    "outside_coimbatore",
  );
  assert.equal(
    suggestTransportCategory({ eventCity: "Bengaluru", eventState: "Karnataka", operatingCity: "Coimbatore", operatingState: "Tamil Nadu" }),
    "outstation",
  );
});

test("normalizeTransportPayload defaults local Coimbatore to zero charge and preserves itemized outstation expenses", () => {
  const local = normalizeTransportPayload({}, { eventCity: "Coimbatore", eventState: "Tamil Nadu" });
  assert.equal(local.transportCategory, "local");
  assert.equal(local.transportIncluded, false);
  assert.equal(local.transportCharge, "0.00");
  assert.equal(local.transportChargePaise, 0n);

  const outstation = normalizeTransportPayload(
    {
      transportCategory: "outstation",
      transportDistanceKm: 320,
      transportDescription: "Tempo + driver stay",
      transportExpenses: { vehicle: "4500", fuel: "2800", toll: "650", driverAllowance: "1200" },
    },
    { eventCity: "Chennai", eventState: "Tamil Nadu" },
  );
  assert.equal(outstation.transportCategory, "outstation");
  assert.equal(outstation.transportIncluded, true);
  assert.equal(outstation.transportCharge, "9150.00");
  assert.equal(outstation.transportChargePaise, 915000n);
  assert.equal(outstation.transportInternalCost, "9150.00");
  assert.equal(outstation.transportDistanceKm, 320);
});

test("calculateQuotationTotalsPaise separates transportChargePaise and sums cleanly in BigInt paise", () => {
  const totals = calculateQuotationTotalsPaise({
    lineTotalsPaise: [1_000_000n, 500_000n],
    transportChargePaise: 350_000n,
    additionalChargesPaise: 50_000n,
    discountPaise: 100_000n,
    taxRateMilliPercent: 0n,
  });
  assert.equal(totals.subtotalPaise, 1_500_000n);
  assert.equal(totals.transportChargePaise, 350_000n);
  assert.equal(totals.taxAmountPaise, 0n);
  assert.equal(totals.totalAmountPaise, 1_800_000n);
});
