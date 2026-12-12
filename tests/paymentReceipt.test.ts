import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDueNowSummary,
  formatMonthlyStatus,
  formatMoveOutGoodbye,
  formatUtilityPaymentReceipt
} from "../src/services/paymentReceipt.js";

test("utility receipts carry the monthly status line", () => {
  assert.equal(
    formatUtilityPaymentReceipt({ utilityLabel: "Water", amountKsh: 550, statusLine: "Nov water cleared. Nothing due now." }),
    "Water payment of KSh 550 received. Nov water cleared. Nothing due now."
  );
});

test("the monthly status names cleared months and what's still due", () => {
  assert.equal(
    formatMonthlyStatus({
      cleared: [{ month: "2026-11", label: "rent" }],
      due: [
        { month: "2026-12", label: "rent", amountKsh: 3000, overdue: true },
        { month: "2026-12", label: "water", amountKsh: 500, overdue: false, dueDate: "2026-12-20T20:59:00.000Z" }
      ]
    }),
    "Nov rent cleared. Overdue: Dec rent 3,000. Due: Dec water 500 by 20 Dec. Total KSh 3,500."
  );
  assert.equal(
    formatMonthlyStatus({ cleared: [{ month: "2026-12", label: "rent" }], due: [] }),
    "Dec rent cleared. Nothing due now."
  );
  assert.equal(
    formatMonthlyStatus({ cleared: [], due: [{ month: "earlier", label: "rent", amountKsh: 9000, overdue: true }] }),
    "Overdue: Earlier rent 9,000. Total KSh 9,000."
  );
});

test("the due line leaves out charges the building doesn't bill", () => {
  assert.equal(formatDueNowSummary({ rentDueKsh: 2500, utilitiesDueKsh: null }), "Rent due now KSh 2,500.");
  assert.equal(formatDueNowSummary({ rentDueKsh: null, utilitiesDueKsh: 300 }), "Utilities due now KSh 300.");
  assert.equal(formatDueNowSummary({ rentDueKsh: null, utilitiesDueKsh: null }), "");
});

test("the move-out goodbye says clear, or what's still owed, and any refund", () => {
  assert.equal(
    formatMoveOutGoodbye({ houseNumber: "13", owedKsh: 0, depositRefundKsh: 0 }),
    "You've moved out of house 13. Your account is clear. Thank you for staying with us, and all the best."
  );
  assert.equal(
    formatMoveOutGoodbye({ houseNumber: "13", owedKsh: 1500, depositRefundKsh: 0 }),
    "You've moved out of house 13. Balance still owed: KSh 1,500. Thank you for staying with us, and all the best."
  );
  assert.match(
    formatMoveOutGoodbye({ houseNumber: "13", owedKsh: 0, depositRefundKsh: 2000 }),
    /Your account is clear\. Deposit refund due: KSh 2,000\./
  );
});
