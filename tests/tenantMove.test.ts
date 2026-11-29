import assert from "node:assert/strict";
import test from "node:test";
import { depositAfterMove, oldHouseRentAfterMove, targetPaidThisMonth, validateMoveOptions } from "../src/services/tenantMove.js";

const base = {
  targetHouseNumber: "38", rentOwed: "stay", utilitiesOwed: "stay", deposit: "keep_new",
  newRentKsh: 3_500, newDueDay: 1, firstRent: "this_month", oldHouseAfter: "keep_billing"
} as const;

test("move options are checked", () => {
  assert.equal(validateMoveOptions({ ...base }, "37"), null);
  assert.match(String(validateMoveOptions({ ...base, targetHouseNumber: "37" }, "37")), /different/);
  assert.match(String(validateMoveOptions({ ...base, deposit: "carry" }, "37")), /deposit/);
  assert.match(String(validateMoveOptions({ ...base, oldHouseAfter: "vacant" }, "37")), /keeps being billed/);
  assert.match(String(validateMoveOptions({ ...base, newDueDay: 31 }, "37")), /1 to 28/);
});

test("old house keeps billing and its rent: nothing changes there (house 37)", () => {
  assert.deepEqual(oldHouseRentAfterMove({ balanceKsh: 3_500, owedNowKsh: 3_500, rentOwed: "stay", oldHouseAfter: "keep_billing" }),
    { newBalanceKsh: 3_500, movedKsh: 0, writtenOffKsh: 0, droppedNotYetDueKsh: 0 });
});

test("rent owed moves; old house goes vacant and drops next month's early charge", () => {
  assert.deepEqual(oldHouseRentAfterMove({ balanceKsh: 7_000, owedNowKsh: 2_000, rentOwed: "move", oldHouseAfter: "vacant" }),
    { newBalanceKsh: 0, movedKsh: 2_000, writtenOffKsh: 0, droppedNotYetDueKsh: 5_000 });
  assert.deepEqual(oldHouseRentAfterMove({ balanceKsh: 7_000, owedNowKsh: 2_000, rentOwed: "write_off", oldHouseAfter: "keep_billing" }),
    { newBalanceKsh: 5_000, movedKsh: 0, writtenOffKsh: 2_000, droppedNotYetDueKsh: 0 });
});

test("deposit choices", () => {
  assert.deepEqual(depositAfterMove({ choice: "carry", depositKsh: 3_500, depositPaidKsh: 3_500, newDepositKsh: 5_000 }).depositPaidKsh, 3_500);
  assert.equal(depositAfterMove({ choice: "carry", depositKsh: 3_500, depositPaidKsh: 3_500, newDepositKsh: 5_000 }).depositKsh, 5_000);
  assert.deepEqual(depositAfterMove({ choice: "refund_new", depositKsh: 3_500, depositPaidKsh: 3_500, newDepositKsh: 5_000 }).depositPaidKsh, 0);
  assert.deepEqual(depositAfterMove({ choice: "same", depositKsh: 3_500, depositPaidKsh: 1_500 }).depositPaidKsh, 1_500);
  assert.equal(depositAfterMove({ choice: "keep_new", depositKsh: 3_500, depositPaidKsh: 1_500 }).depositKsh, null);
  assert.equal(depositAfterMove({ choice: "keep_new", depositKsh: 3_500, depositPaidKsh: 1_500, newDepositKsh: 4_000 }).depositKsh, 4_000);
});

test("new house first month", () => {
  assert.equal(targetPaidThisMonth({ firstRent: "next_month", newRentKsh: 3_500, keepTargetBalance: false, targetPaidThisMonthKsh: 0 }), 3_500);
  assert.equal(targetPaidThisMonth({ firstRent: "this_month", newRentKsh: 3_500, keepTargetBalance: true, targetPaidThisMonthKsh: 3_500 }), 3_500);
  assert.equal(targetPaidThisMonth({ firstRent: "this_month", newRentKsh: 5_000, keepTargetBalance: false, targetPaidThisMonthKsh: 3_500 }), 0);
});
