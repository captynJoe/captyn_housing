import assert from "node:assert/strict";
import test from "node:test";
import {
  RENT_LEGACY_BUILDING_ID,
  RentLedgerService,
  formatRentPaymentReceipt
} from "../src/services/rentLedgerService.js";

const BUILDING_A = "CAPTYN001";
const BUILDING_B = "CAPTYN002";

test("formats concise rent and deposit receipts without hiding the payment split", () => {
  const message = formatRentPaymentReceipt({
    provider: "Cash",
    amountKsh: 1000,
    rentAmountKsh: 0,
    depositAmountKsh: 1000,
    rentDueNowKsh: 0,
    depositBalanceKsh: 3000
  });

  assert.equal(
    message,
    "Cash received KSh 1,000 (rent KSh 0, deposit KSh 1,000). Rent due now KSh 0. Deposit balance KSh 3,000."
  );
  assert.ok(`Village Inn ${message} https://housing.captyn.shop`.length <= 160);
});

test("rent receipts show rent, utilities and the total due", () => {
  const message = formatRentPaymentReceipt({
    provider: "Cash",
    amountKsh: 1000,
    rentAmountKsh: 1000,
    rentDueNowKsh: 1000,
    utilitiesDueKsh: 500
  });
  assert.equal(
    message,
    "Cash received KSh 1,000 for rent. Rent due KSh 1,000, utilities KSh 500. Total due KSh 1,500."
  );
  assert.ok(`Village Inn ${message} https://housing.captyn.shop`.length <= 160);
});

test("returns null for unconfigured building and house number", () => {
  const service = new RentLedgerService();
  assert.equal(service.getRentDue(BUILDING_A, "A-1"), null);
});

test("upserts rent profile and normalizes building plus house scope", () => {
  const service = new RentLedgerService();

  const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const saved = service.upsertRentDue(BUILDING_A.toLowerCase(), "a-1", {
    monthlyRentKsh: 12000,
    balanceKsh: 4500,
    dueDate,
    note: "Partial payment pending"
  });

  assert.equal(saved.buildingId, BUILDING_A);
  assert.equal(saved.houseNumber, "A-1");
  assert.equal(saved.status, "due_soon");

  const fetched = service.getRentDue(BUILDING_A, "A-1");
  assert.ok(fetched);
  assert.equal(fetched.balanceKsh, 4500);
});

test("keeps duplicate house numbers isolated per building", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "B-2", {
    monthlyRentKsh: 10000,
    balanceKsh: 4000,
    dueDate
  });
  service.upsertRentDue(BUILDING_B, "B-2", {
    monthlyRentKsh: 14000,
    balanceKsh: 9000,
    dueDate
  });

  const outcome = service.recordMpesaPayment({
    buildingId: BUILDING_A,
    houseNumber: "b-2",
    amountKsh: 1500,
    providerReference: "QWE123",
    phoneNumber: "0712345678"
  });

  assert.equal(outcome.applied, true);
  assert.ok(outcome.snapshot);
  assert.equal(outcome.snapshot.buildingId, BUILDING_A);
  assert.equal(outcome.snapshot.balanceKsh, 2500);

  const otherBuilding = service.getRentDue(BUILDING_B, "B-2");
  assert.ok(otherBuilding);
  assert.equal(otherBuilding.balanceKsh, 9000);
});

test("keeps unmatched callback as pending until building-scoped rent profile exists", () => {
  const service = new RentLedgerService();

  const pending = service.recordMpesaPayment({
    buildingId: BUILDING_A,
    houseNumber: "C-4",
    amountKsh: 1000,
    providerReference: "PEND123"
  });

  assert.equal(pending.applied, false);

  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const snapshot = service.upsertRentDue(BUILDING_A, "c-4", {
    monthlyRentKsh: 9000,
    balanceKsh: 4000,
    dueDate
  });

  assert.equal(snapshot.balanceKsh, 3000);
  assert.equal(snapshot.payments.length, 1);
  assert.equal(snapshot.payments[0].buildingId, BUILDING_A);
});

test("records admin rent payments with provider metadata against an existing profile", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "M-2", {
    monthlyRentKsh: 12000,
    balanceKsh: 6000,
    dueDate
  });

  const outcome = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "m-2",
    amountKsh: 1500,
    provider: "cash",
    providerReference: "cash-001",
    paidAt: dueDate
  });

  assert.equal(outcome.applied, true);
  assert.ok(outcome.snapshot);
  assert.equal(outcome.snapshot.balanceKsh, 4500);
  assert.equal(outcome.event.provider, "cash");
  assert.equal(outcome.event.providerReference, "CASH-001");
  assert.equal(outcome.snapshot.currentMonthPaidKsh, 7500);
  assert.equal(outcome.snapshot.currentMonthOutstandingKsh, 4500);
  assert.equal(outcome.snapshot.arrearsKsh, 0);
  assert.equal(service.listPayments({ buildingId: BUILDING_A, houseNumber: "M-2" })[0].provider, "cash");
  assert.equal(service.listCollectionStatus(10, BUILDING_A)[0]?.totalPaidKsh, 1500);
});

test("allows multiple admin rent payments for the same billing month", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
  const billingMonth = dueDate.slice(0, 7);

  service.upsertRentDue(BUILDING_A, "ADV-1", {
    monthlyRentKsh: 10000,
    balanceKsh: 10000,
    dueDate
  });

  const first = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "ADV-1",
    billingMonth,
    amountKsh: 3000,
    provider: "cash",
    providerReference: "rent-multi-001"
  });
  const second = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "ADV-1",
    billingMonth,
    amountKsh: 2500,
    provider: "bank",
    providerReference: "rent-multi-002"
  });

  assert.equal(first.applied, true);
  assert.equal(second.applied, true);
  assert.equal(second.snapshot?.balanceKsh, 4500);
  assert.equal(second.snapshot?.payments.length, 2);
  assert.deepEqual(
    service
      .listPayments({ buildingId: BUILDING_A, houseNumber: "ADV-1" })
      .map((item) => item.providerReference)
      .sort(),
    ["RENT-MULTI-001", "RENT-MULTI-002"]
  );
});

test("keeps advance rent payments pending until that billing month is active", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();
  const nextDueDate = new Date(dueDate);
  nextDueDate.setUTCMonth(nextDueDate.getUTCMonth() + 1);
  const nextBillingMonth = nextDueDate.toISOString().slice(0, 7);

  service.upsertRentDue(BUILDING_A, "ADV-2", {
    monthlyRentKsh: 10000,
    balanceKsh: 10000,
    dueDate
  });

  const pending = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "ADV-2",
    billingMonth: nextBillingMonth,
    amountKsh: 10000,
    provider: "cash",
    providerReference: "rent-advance-001",
    paidAt: dueDate
  });

  assert.equal(pending.applied, false);
  assert.equal(service.getRentDue(BUILDING_A, "ADV-2")?.balanceKsh, 10000);
  assert.equal(service.listPayments({ buildingId: BUILDING_A, houseNumber: "ADV-2" }).length, 1);

  const rolledForward = service.upsertRentDue(BUILDING_A, "ADV-2", {
    monthlyRentKsh: 10000,
    balanceKsh: 20000,
    dueDate: nextDueDate.toISOString()
  });

  assert.equal(rolledForward.currentBillingMonth, nextBillingMonth);
  assert.equal(rolledForward.balanceKsh, 10000);
  assert.equal(rolledForward.payments.length, 1);
  assert.equal(rolledForward.payments[0].billingMonth, nextBillingMonth);
  assert.equal(rolledForward.payments[0].providerReference, "RENT-ADVANCE-001");
});

test("unrecords cash rent payments and restores the room balance", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "M-3", {
    monthlyRentKsh: 12000,
    balanceKsh: 6000,
    dueDate
  });

  const payment = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-3",
    amountKsh: 1500,
    provider: "cash",
    providerReference: "cash-undo-001",
    paidAt: dueDate
  });

  assert.equal(payment.snapshot?.balanceKsh, 4500);

  const unrecorded = service.unrecordCashPayment({
    buildingId: BUILDING_A,
    houseNumber: "m-3",
    paymentId: payment.event.id
  });

  assert.ok(unrecorded);
  assert.equal(unrecorded.applied, true);
  assert.equal(unrecorded.event.providerReference, "CASH-UNDO-001");
  assert.equal(unrecorded.snapshot?.balanceKsh, 6000);
  assert.equal(service.listPayments({ buildingId: BUILDING_A, houseNumber: "M-3" }).length, 0);
  assert.equal(service.listCollectionStatus(10, BUILDING_A)[0]?.totalPaidKsh, 0);
});

test("does not unrecord non-cash rent payments", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "M-4", {
    monthlyRentKsh: 12000,
    balanceKsh: 6000,
    dueDate
  });

  const payment = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-4",
    amountKsh: 1500,
    provider: "mpesa",
    providerReference: "mpesa-undo-denied",
    paidAt: dueDate
  });

  assert.throws(
    () =>
      service.unrecordCashPayment({
        buildingId: BUILDING_A,
        houseNumber: "M-4",
        paymentId: payment.event.id
      }),
    /Only manually recorded non-M-PESA rent payments/
  );
  assert.equal(service.getRentDue(BUILDING_A, "M-4")?.balanceKsh, 4500);
});

test("does not unrecord manually entered M-PESA rent receipts", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "M-5", {
    monthlyRentKsh: 12000,
    balanceKsh: 6000,
    dueDate
  });

  const payment = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-5",
    amountKsh: 1500,
    provider: "mpesa",
    providerReference: "manual-mpesa-rent-1",
    paidAt: dueDate,
    source: "manual"
  });

  assert.throws(
    () =>
      service.unrecordCashPayment({
        buildingId: BUILDING_A,
        houseNumber: "M-5",
        paymentId: payment.event.id
      }),
    /Only manually recorded non-M-PESA rent payments/
  );
  assert.equal(service.getRentDue(BUILDING_A, "M-5")?.balanceKsh, 4500);
});

test("edits manual non-M-PESA rent payments and refreshes current-cycle status", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "M-6", {
    monthlyRentKsh: 12000,
    balanceKsh: 12000,
    dueDate
  });

  const payment = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-6",
    amountKsh: 12000,
    provider: "cash",
    providerReference: "cash-edit-001",
    paidAt: dueDate,
    source: "manual"
  });

  assert.equal(payment.snapshot?.paymentStatus, "paid");

  const edited = service.replaceManualPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-6",
    paymentId: payment.event.id,
    amountKsh: 6000,
    provider: "bank",
    providerReference: "bank-edit-001",
    paidAt: dueDate
  });

  assert.ok(edited);
  assert.equal(edited.event.provider, "bank");
  assert.equal(edited.event.providerReference, "BANK-EDIT-001");
  assert.equal(edited.snapshot?.balanceKsh, 6000);
  assert.equal(edited.snapshot?.paymentStatus, "partial");

  const unrecorded = service.unrecordCashPayment({
    buildingId: BUILDING_A,
    houseNumber: "M-6",
    paymentId: edited.event.id
  });

  assert.ok(unrecorded);
  assert.equal(unrecorded.snapshot?.balanceKsh, 12000);
  assert.equal(unrecorded.snapshot?.paymentStatus, "not_paid");
  assert.equal(service.listCollectionStatus(10, BUILDING_A)[0]?.paymentStatus, "not_paid");
});

test("exposes current-month paid, current-month outstanding, and arrears separately", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "AR-1", {
    monthlyRentKsh: 10000,
    balanceKsh: 18000,
    dueDate
  });

  const snapshot = service.getRentDue(BUILDING_A, "AR-1");
  assert.ok(snapshot);
  assert.equal(snapshot.currentBillingMonth, dueDate.slice(0, 7));
  assert.equal(snapshot.currentMonthPaidKsh, 0);
  assert.equal(snapshot.currentMonthOutstandingKsh, 10000);
  assert.equal(snapshot.arrearsKsh, 8000);
  assert.equal(snapshot.totalPaidKsh, 0);
});

test("keeps unmatched admin payment pending until rent profile exists", () => {
  const service = new RentLedgerService();

  const pending = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "P-7",
    amountKsh: 2000,
    provider: "bank",
    providerReference: "bank-777"
  });

  assert.equal(pending.applied, false);
  assert.equal(pending.event.provider, "bank");

  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
  const snapshot = service.upsertRentDue(BUILDING_A, "P-7", {
    monthlyRentKsh: 9000,
    balanceKsh: 9000,
    dueDate
  });

  assert.equal(snapshot.balanceKsh, 7000);
  assert.equal(snapshot.payments.length, 1);
  assert.equal(snapshot.payments[0].provider, "bank");
  assert.equal(snapshot.payments[0].providerReference, "BANK-777");
});

test("purges room-scoped rent state when a room is removed", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "Z-9", {
    monthlyRentKsh: 9000,
    balanceKsh: 9000,
    dueDate
  });
  service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "Z-9",
    amountKsh: 1200,
    provider: "cash",
    providerReference: "z9-cash-001"
  });

  assert.equal(service.purgeHouse(BUILDING_A, "z-9"), true);
  assert.equal(service.getRentDue(BUILDING_A, "Z-9"), null);
  assert.equal(service.listPayments({ buildingId: BUILDING_A, houseNumber: "Z-9" }).length, 0);
});

test("purges building-scoped rent state when a building is removed", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "Z-9", {
    monthlyRentKsh: 9000,
    balanceKsh: 9000,
    dueDate
  });
  service.upsertRentDue(BUILDING_A, "Z-10", {
    monthlyRentKsh: 8000,
    balanceKsh: 4000,
    dueDate
  });
  service.upsertRentDue(BUILDING_B, "Z-9", {
    monthlyRentKsh: 7000,
    balanceKsh: 2000,
    dueDate
  });
  service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "Z-9",
    amountKsh: 1200,
    provider: "cash",
    providerReference: "z9-building-purge-cash"
  });

  assert.equal(service.purgeBuilding(BUILDING_A), true);
  assert.equal(service.purgeBuilding(BUILDING_A), false);
  assert.equal(service.getRentDue(BUILDING_A, "Z-9"), null);
  assert.equal(service.getRentDue(BUILDING_A, "Z-10"), null);
  assert.ok(service.getRentDue(BUILDING_B, "Z-9"));
  assert.deepEqual(
    service.exportState().records.map((item) => item.buildingId),
    [BUILDING_B]
  );
});

test("does not add next month rent before the rollover window opens", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "R-1", {
    monthlyRentKsh: 350,
    balanceKsh: 350,
    dueDate
  });

  const snapshot = service.getRentDue(BUILDING_A, "R-1");
  assert.ok(snapshot);
  assert.equal(snapshot.balanceKsh, 350);
  assert.equal(snapshot.dueDate, dueDate);
});

test("a month paid in full stays paid after next month's rent is added early", () => {
  const service = new RentLedgerService();
  // Next due date is a few days out, so the ledger has already charged it.
  const dueDate = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "R-2", {
    monthlyRentKsh: 10_000,
    balanceKsh: 0,
    dueDate
  });

  const [row] = service.listCollectionStatus(10, BUILDING_A, new Date(dueDate));
  assert.ok(row);
  assert.equal(row.balanceKsh, 10_000);
  assert.equal(row.currentMonthOutstandingKsh, 10_000);
  assert.equal(row.rentMonth.rentKsh, 10_000);
  assert.equal(row.rentMonth.paidKsh, 10_000);
  assert.equal(row.rentMonth.dueKsh, 0);
});

test("moving part of a payment to the deposit does not create rent owed", () => {
  // House 4: rent 4,000 due, tenant paid 8,000 (rent + deposit) as one payment.
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  service.upsertRentDue(BUILDING_A, "4", { monthlyRentKsh: 4_000, balanceKsh: 4_000, dueDate });

  const outcome = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "4",
    amountKsh: 8_000,
    provider: "cash",
    providerReference: "cash-house-4"
  });
  assert.equal(outcome.snapshot?.balanceKsh, 0);
  assert.equal(outcome.snapshot?.creditKsh, 4_000);

  const split = service.updateDepositAllocation({
    buildingId: BUILDING_A,
    houseNumber: "4",
    paymentId: outcome.event.id,
    depositAmountKsh: 4_000
  });
  assert.equal(split?.snapshot?.balanceKsh, 0);
  assert.equal(split?.snapshot?.creditKsh, 0);

  // Moving it back to rent restores the credit, not a lower balance.
  const back = service.updateDepositAllocation({
    buildingId: BUILDING_A,
    houseNumber: "4",
    paymentId: outcome.event.id,
    depositAmountKsh: 0
  });
  assert.equal(back?.snapshot?.balanceKsh, 0);
  assert.equal(back?.snapshot?.creditKsh, 4_000);
});

test("rent credit is used by the next month's charge", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
  service.upsertRentDue(BUILDING_A, "C-1", {
    monthlyRentKsh: 4_000,
    balanceKsh: 4_000,
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  });
  service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "C-1",
    amountKsh: 6_000,
    provider: "cash",
    providerReference: "cash-c-1"
  });
  // Re-saving the house with a due date whose next cycle is already open.
  service.upsertRentDue(BUILDING_A, "C-1", { monthlyRentKsh: 4_000, balanceKsh: 0, dueDate });

  const snapshot = service.getRentDue(BUILDING_A, "C-1");
  assert.equal(snapshot?.balanceKsh, 2_000);
  assert.equal(snapshot?.creditKsh, 0);
});

test("unrecording a payment gives back only what it really paid", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  service.upsertRentDue(BUILDING_A, "U-1", { monthlyRentKsh: 4_000, balanceKsh: 4_000, dueDate });
  const outcome = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "U-1",
    amountKsh: 5_000,
    provider: "cash",
    providerReference: "cash-u-1"
  });
  assert.equal(outcome.snapshot?.creditKsh, 1_000);

  service.unrecordCashPayment({ buildingId: BUILDING_A, houseNumber: "U-1", paymentId: outcome.event.id });
  const snapshot = service.getRentDue(BUILDING_A, "U-1");
  assert.equal(snapshot?.balanceKsh, 4_000);
  assert.equal(snapshot?.creditKsh, 0);
});

test("applies fixed late rent penalty once after the grace period", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  service.setLatePenaltyPolicyResolver((buildingId) =>
    buildingId === BUILDING_A
      ? {
          enabled: true,
          amountKsh: 250,
          paymentWindowDays: 1,
          graceDays: 1
        }
      : null
  );
  service.upsertRentDue(BUILDING_A, "LP-1", {
    monthlyRentKsh: 1000,
    balanceKsh: 1000,
    dueDate
  });

  const first = service.getRentDue(BUILDING_A, "LP-1");
  assert.ok(first);
  assert.equal(first.balanceKsh, 1250);
  assert.equal(first.currentMonthLatePenaltyKsh, 250);
  assert.equal(first.totalLatePenaltyKsh, 250);
  assert.equal(first.latePenaltyCharges.length, 1);
  assert.equal(first.currentMonthOutstandingKsh, 1250);

  const second = service.getRentDue(BUILDING_A, "LP-1");
  assert.ok(second);
  assert.equal(second.balanceKsh, 1250);
  assert.equal(second.latePenaltyCharges.length, 1);
});

test("does not apply fixed late rent penalty after the room is cleared", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  service.setLatePenaltyPolicyResolver(() => ({
    enabled: true,
    amountKsh: 250,
    graceDays: 1
  }));
  service.upsertRentDue(BUILDING_A, "LP-2", {
    monthlyRentKsh: 1000,
    balanceKsh: 1000,
    dueDate
  });
  service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "LP-2",
    amountKsh: 1000,
    provider: "cash",
    providerReference: "lp-clear-1",
    paidAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString()
  });

  const snapshot = service.getRentDue(BUILDING_A, "LP-2");
  assert.ok(snapshot);
  assert.equal(snapshot.balanceKsh, 0);
  assert.equal(snapshot.latePenaltyCharges.length, 0);
});

test("rolls a cleared room into the next month with one month rent, not two", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "R-2", {
    monthlyRentKsh: 350,
    balanceKsh: 0,
    dueDate
  });

  const snapshot = service.getRentDue(BUILDING_A, "R-2");
  assert.ok(snapshot);
  assert.equal(snapshot.balanceKsh, 350);
  assert.notEqual(snapshot.dueDate, dueDate);
});

test("skips automatic rent balance increases while a billing hold matches", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString();

  service.setBillingHoldPredicate((input) => input.houseNumber === "R-3");
  service.upsertRentDue(BUILDING_A, "R-3", {
    monthlyRentKsh: 350,
    balanceKsh: 0,
    dueDate
  });

  const snapshot = service.getRentDue(BUILDING_A, "R-3");
  assert.ok(snapshot);
  assert.equal(snapshot.balanceKsh, 0);
  assert.notEqual(snapshot.dueDate, dueDate);
});

test("writes off room rent balance without deleting payment history", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

  service.upsertRentDue(BUILDING_A, "W-1", {
    monthlyRentKsh: 1000,
    balanceKsh: 700,
    dueDate
  });
  service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "W-1",
    amountKsh: 300,
    provider: "cash",
    providerReference: "writeoff-history-1"
  });

  const result = service.writeOffHouseBalance(BUILDING_A, "W-1");
  assert.ok(result);
  assert.equal(result.previousBalanceKsh, 400);
  assert.equal(result.snapshot.balanceKsh, 0);
  assert.equal(result.snapshot.payments.length, 1);
});

test("generates D-3 reminder once per due cycle per building and house", () => {
  const service = new RentLedgerService();

  const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  service.upsertRentDue(BUILDING_A, "D-8", {
    monthlyRentKsh: 10000,
    balanceKsh: 10000,
    dueDate
  });

  const first = service.collectAutoReminders(BUILDING_A, "d-8");
  const second = service.collectAutoReminders(BUILDING_A, "D-8");

  assert.equal(first.length, 1);
  assert.equal(first[0].buildingId, BUILDING_A);
  assert.equal(first[0].title, "Rent Reminder (D-3)");
  assert.equal(second.length, 0);
});

test("overdue reminder after early cycle rollover shows only rent due now and its posted fee", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-27T10:00:00.000Z") });
  const service = new RentLedgerService();
  service.setLatePenaltyPolicyResolver(() => ({
    enabled: true,
    amountKsh: 350,
    paymentWindowDays: 5,
    graceDays: 5
  }));
  service.importState({
    records: [
      {
        buildingId: BUILDING_A,
        houseNumber: "ROLLOVER-1",
        monthlyRentKsh: 5000,
        balanceKsh: 10350,
        dueDate: "2027-01-01T09:00:00.000Z",
        updatedAt: "2026-12-27T10:00:00.000Z",
        payments: [],
        latePenaltyCharges: [
          {
            id: "dec-fee-1",
            billingMonth: "2026-12",
            amountKsh: 350,
            dueDate: "2026-12-01T09:00:00.000Z",
            appliedAt: "2026-12-11T00:00:00.000Z"
          }
        ],
        reminderState: {}
      }
    ],
    pendingPayments: []
  });

  const breakdown = service.getDueNowBreakdown(BUILDING_A, "ROLLOVER-1");
  assert.equal(breakdown.currentMonthRentDueKsh, 5000);
  assert.equal(breakdown.lateFeeDueKsh, 350);
  assert.equal(breakdown.amountDueNowKsh, 5350);
  assert.equal(breakdown.notYetDueKsh, 5000);
  assert.equal(breakdown.isOverdue, true);

  const reminders = service.collectAutoReminders(BUILDING_A, "ROLLOVER-1");
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].title, "Rent Overdue");
  assert.match(reminders[0].message, /KSh 5,000 in unpaid rent/);
  assert.match(reminders[0].message, /A late fee of KSh 350 has already been posted/);
  assert.match(reminders[0].message, /grace period runs through 10 January 2027/);
  assert.doesNotMatch(reminders[0].message, /KSh 10,350|may apply/);
});

test("keeps legacy house-only rent records visible after building scoping", () => {
  const service = new RentLedgerService();
  const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  service.importState({
    records: [
      {
        buildingId: RENT_LEGACY_BUILDING_ID,
        houseNumber: "L-1",
        monthlyRentKsh: 8000,
        balanceKsh: 3000,
        dueDate,
        updatedAt: dueDate,
        payments: [],
        reminderState: {}
      }
    ],
    pendingPayments: []
  });

  const fetched = service.getRentDue(BUILDING_A, "L-1");
  assert.ok(fetched);
  assert.equal(fetched.buildingId, RENT_LEGACY_BUILDING_ID);
  assert.equal(fetched.balanceKsh, 3000);
});

test("a payment made just after the month turns clears last month's overdue rent", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-10-01T08:00:00.000Z") });
  const service = new RentLedgerService();
  service.upsertRentDue(BUILDING_A, "MT-1", {
    monthlyRentKsh: 5000,
    balanceKsh: 5000,
    dueDate: "2026-09-30T09:00:00.000Z"
  });

  const result = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "MT-1",
    amountKsh: 5000,
    provider: "cash",
    providerReference: "mt-clear-1",
    paidAt: "2026-10-01T08:00:00.000Z"
  });

  assert.equal(result.applied, true);
  assert.equal(result.snapshot?.balanceKsh, 0);
});

test("a payment labelled with its own month pays what is owed first, and is held once nothing is owed", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-10-01T08:00:00.000Z") });
  const service = new RentLedgerService();
  service.upsertRentDue(BUILDING_A, "MT-2", {
    monthlyRentKsh: 5000,
    balanceKsh: 5000,
    dueDate: "2026-09-30T09:00:00.000Z"
  });

  const owed = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "MT-2",
    amountKsh: 5000,
    provider: "cash",
    providerReference: "mt-prepay-1",
    billingMonth: "2026-10",
    paidAt: "2026-10-01T08:00:00.000Z"
  });
  assert.equal(owed.applied, true);
  assert.equal(owed.snapshot?.balanceKsh, 0);

  const prepaid = service.recordPayment({
    buildingId: BUILDING_A,
    houseNumber: "MT-2",
    amountKsh: 5000,
    provider: "cash",
    providerReference: "mt-prepay-2",
    billingMonth: "2026-10",
    paidAt: "2026-10-01T09:00:00.000Z"
  });
  assert.equal(prepaid.applied, false);
  assert.equal(service.getRentDue(BUILDING_A, "MT-2")?.balanceKsh, 0);
});

test("a balance set outright keeps what it replaced, through save and load", () => {
  const service = new RentLedgerService();
  service.upsertRentDue(BUILDING_A, "1", {
    monthlyRentKsh: 4_000,
    balanceKsh: 8_000,
    dueDate: "2099-12-01T00:00:00.000Z"
  });
  assert.equal(service.getRentDue(BUILDING_A, "1")?.balanceSets, undefined);
  service.upsertRentDue(BUILDING_A, "1", {
    monthlyRentKsh: 4_000,
    balanceKsh: 2_000,
    dueDate: "2099-12-01T00:00:00.000Z"
  });
  service.writeOffHouseBalance(BUILDING_A, "1");
  const sets = service.getRentDue(BUILDING_A, "1")?.balanceSets ?? [];
  assert.deepEqual(sets.map((item) => item.previousNetKsh), [8_000, 2_000]);

  const saved = service.exportState();
  assert.ok(saved.balanceSetsSince);
  const reloaded = new RentLedgerService();
  reloaded.importState(JSON.parse(JSON.stringify(saved)));
  assert.equal(reloaded.getBalanceSetsSince(), saved.balanceSetsSince);
  assert.deepEqual(reloaded.getRentDue(BUILDING_A, "1")?.balanceSets, sets);
});
