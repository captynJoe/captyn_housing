import assert from "node:assert/strict";
import test from "node:test";
import { formatDueNowSummary, formatUtilityPaymentReceipt } from "../src/services/paymentReceipt.js";

test("utility receipts show rent, utilities and the total due", () => {
  assert.equal(
    formatUtilityPaymentReceipt({
      utilityLabel: "Water",
      amountKsh: 400,
      billingMonths: ["2026-11"],
      rentDueKsh: 1000,
      utilitiesDueKsh: 0
    }),
    "Water payment of KSh 400 received for 2026-11. Rent due KSh 1,000, utilities KSh 0. Total due KSh 1,000."
  );
});

test("the due line leaves out charges the building doesn't bill", () => {
  assert.equal(formatDueNowSummary({ rentDueKsh: 2500, utilitiesDueKsh: null }), "Rent due now KSh 2,500.");
  assert.equal(formatDueNowSummary({ rentDueKsh: null, utilitiesDueKsh: 300 }), "Utilities due now KSh 300.");
  assert.equal(formatDueNowSummary({ rentDueKsh: null, utilitiesDueKsh: null }), "");
});
