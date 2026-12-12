import assert from "node:assert/strict";
import test from "node:test";
import { owedRentMonths, rentMonthAtClose, rentMonthFigures } from "../src/services/rentMonth.js";

const NOV = "2026-11";
const billed = () => true;

test("paid November in full: nothing due", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 0,
    cycleMonth: NOV,
    isBilled: billed,
    payments: [{ paidAt: "2026-11-03T08:00:00Z", amountKsh: 10_000 }]
  });
  assert.deepEqual(figures, {
    month: NOV,
    rentKsh: 10_000,
    paidKsh: 10_000,
    dueKsh: 0,
    penaltyDueKsh: 0,
    earlierDueKsh: 0,
    receivedKsh: 10_000,
    dueDate: undefined,
    stage: "paid"
  });
});

test("after the early roll into December, November still reads as paid", () => {
  // Due on the 1st: on 24 Nov the ledger already charged December's rent.
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 10_000,
    cycleMonth: "2026-12",
    isBilled: billed
  });
  assert.equal(figures.paidKsh, 10_000);
  assert.equal(figures.dueKsh, 0);
  assert.equal(figures.earlierDueKsh, 0);
});

test("December not billed: nothing to take off for it", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 4_000,
    cycleMonth: "2026-12",
    isBilled: (month) => month !== "2026-12"
  });
  assert.equal(figures.dueKsh, 4_000);
  assert.equal(figures.paidKsh, 6_000);
});

test("paying off October first leaves part of November due", () => {
  // Owed 5,000 from October, paid 10,000 in November against 10,000 rent.
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 5_000,
    cycleMonth: NOV,
    isBilled: billed,
    payments: [{ paidAt: "2026-11-05T08:00:00Z", amountKsh: 10_000 }]
  });
  assert.equal(figures.receivedKsh, 10_000);
  assert.equal(figures.paidKsh, 5_000);
  assert.equal(figures.dueKsh, 5_000);
  assert.equal(figures.earlierDueKsh, 0);
});

test("unpaid late penalty is not counted as unpaid rent", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 500,
    cycleMonth: NOV,
    isBilled: billed,
    latePenaltyCharges: [{ billingMonth: NOV, amountKsh: 500 }]
  });
  assert.equal(figures.paidKsh, 10_000);
  assert.equal(figures.dueKsh, 0);
  assert.equal(figures.penaltyDueKsh, 500);
});

test("older arrears sit behind this month's rent", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 23_000,
    cycleMonth: NOV,
    isBilled: billed
  });
  assert.equal(figures.dueKsh, 10_000);
  assert.equal(figures.paidKsh, 0);
  assert.equal(figures.earlierDueKsh, 13_000);
});

test("splits current rent and earlier arrears from rent billed for next month", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 5_000,
    balanceKsh: 12_000,
    cycleMonth: "2026-12",
    isBilled: billed
  });

  const amountDueNowKsh = figures.dueKsh + figures.penaltyDueKsh + figures.earlierDueKsh;
  const rentNotYetDueKsh = 12_000 - amountDueNowKsh;
  assert.equal(figures.dueKsh, 5_000);
  assert.equal(figures.earlierDueKsh, 2_000);
  assert.equal(amountDueNowKsh, 7_000);
  assert.equal(rentNotYetDueKsh, 5_000);
});

test("a house not billed this month has no rent scheduled", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 3_000,
    cycleMonth: NOV,
    isBilled: () => false
  });
  assert.equal(figures.rentKsh, 0);
  assert.equal(figures.dueKsh, 0);
  assert.equal(figures.earlierDueKsh, 3_000);
});

test("money received only counts in the month it came in", () => {
  const figures = rentMonthFigures({
    month: NOV,
    monthlyRentKsh: 10_000,
    balanceKsh: 0,
    cycleMonth: NOV,
    isBilled: billed,
    payments: [
      { paidAt: "2026-10-30T08:00:00Z", amountKsh: 10_000 },
      { paidAt: "2026-11-02T08:00:00Z", amountKsh: 2_500, rentAmountKsh: 2_000 }
    ]
  });
  assert.equal(figures.receivedKsh, 2_000);
  assert.equal(figures.paidKsh, 10_000);
});

test("sheet entry round-trips: paid this month and owed before give back the same figures", async () => {
  const { balanceForRentMonth } = await import("../src/services/rentMonth.js");
  for (const cycleMonth of [NOV, "2026-12"]) {
    const read = (paidKsh: number, earlierDueKsh: number) => {
      const balanceKsh = balanceForRentMonth({ month: NOV, monthlyRentKsh: 5_000, cycleMonth, isBilled: billed, paidKsh, earlierDueKsh });
      return rentMonthFigures({ month: NOV, monthlyRentKsh: 5_000, balanceKsh, cycleMonth, isBilled: billed });
    };
    assert.deepEqual([read(4_100, 0).paidKsh, read(4_100, 0).dueKsh, read(4_100, 0).earlierDueKsh], [4_100, 900, 0]);
    assert.deepEqual([read(0, 2_000).paidKsh, read(0, 2_000).dueKsh, read(0, 2_000).earlierDueKsh], [0, 5_000, 2_000]);
    // One balance, oldest rent cleared first: the total owed is kept, the
    // first 2,000 of the 4,100 counts against the older debt.
    const mixed = read(4_100, 2_000);
    assert.equal(mixed.dueKsh + mixed.earlierDueKsh, 2_900);
    assert.equal(mixed.paidKsh, 2_100);
  }
  // December already added and not billed: nothing extra on top.
  assert.equal(
    balanceForRentMonth({
      month: NOV, monthlyRentKsh: 5_000, cycleMonth: "2026-12",
      isBilled: (month) => month !== "2026-12", paidKsh: 5_000, earlierDueKsh: 0
    }),
    0
  );
});

// KSh 4,000 a month, due on the 1st. October went unpaid; 4,000 paid on
// 10 November cleared October, so November is still owed. December's rent
// rolled on 24 November. Today (3 December) the balance is 8,000.
const lateHouse = {
  monthlyRentKsh: 4_000,
  balanceKsh: 8_000,
  cycleDueDate: "2026-12-01T00:00:00.000Z",
  isBilled: () => true,
  payments: [{ paidAt: "2026-11-10T09:00:00.000Z", amountKsh: 4_000 }]
};

test("month at close: a payment in the month clears older arrears first", () => {
  const nov = rentMonthAtClose({ ...lateHouse, month: NOV });
  assert.equal(nov.rentKsh, 4_000);
  assert.equal(nov.dueKsh, 4_000);
  assert.equal(nov.earlierDueKsh, 0);

  const oct = rentMonthAtClose({ ...lateHouse, month: "2026-10" });
  assert.equal(oct.dueKsh, 4_000);
  assert.equal(oct.earlierDueKsh, 0);
});

test("month at close: payments, late fees and rent after the month are taken back", () => {
  const nov = rentMonthAtClose({
    ...lateHouse,
    month: NOV,
    balanceKsh: 4_500,
    cycleDueDate: "2027-01-01T00:00:00.000Z",
    latePenaltyCharges: [{ billingMonth: "2026-12", amountKsh: 500, appliedAt: "2026-12-12T00:00:00.000Z" }],
    payments: [
      { paidAt: "2026-11-10T09:00:00.000Z", amountKsh: 4_000 },
      { paidAt: "2026-12-20T09:00:00.000Z", amountKsh: 8_000 }
    ]
  });
  // 4,500 + 8,000 paid - 500 fee - 4,000 January rent = 8,000 at 30 Nov.
  assert.equal(nov.dueKsh, 4_000);
  assert.equal(nov.earlierDueKsh, 0);
});

test("month at close: a balance set after the month works back from what it replaced", () => {
  const nov = rentMonthAtClose({
    ...lateHouse,
    month: NOV,
    balanceKsh: 0,
    balanceSets: [{ at: "2026-12-02T08:00:00.000Z", previousNetKsh: 8_000, previousDueDate: "2026-12-01T00:00:00.000Z" }]
  });
  assert.equal(nov.dueKsh, 4_000);
  const earlier = rentMonthAtClose({
    ...lateHouse,
    month: NOV,
    balanceKsh: 12_000,
    balanceSets: [{ at: "2026-11-20T08:00:00.000Z", previousNetKsh: 0, previousDueDate: "2026-11-01T00:00:00.000Z" }]
  });
  assert.equal(earlier.dueKsh, 4_000);
  assert.equal(earlier.earlierDueKsh, 4_000);
});

test("owed months are the newest charged ones; a payment clears the oldest", () => {
  const base = {
    monthlyRentKsh: 3000,
    cycleMonth: "2026-12",
    cycleDueDate: "2026-12-04T21:00:00.000Z",
    now: new Date("2026-12-12T08:00:00.000Z"),
    isBilled: () => true
  };
  const before = owedRentMonths({ ...base, balanceKsh: 6000 });
  assert.deepEqual(before.months.map((item) => [item.month, item.dueKsh, item.overdue]), [
    ["2026-11", 3000, true],
    ["2026-12", 3000, true]
  ]);
  const after = owedRentMonths({ ...base, balanceKsh: 3000 });
  assert.deepEqual(after.months.map((item) => [item.month, item.dueKsh]), [["2026-12", 3000]]);
  assert.equal(after.olderKsh, 0);
  assert.deepEqual(owedRentMonths({ ...base, balanceKsh: 0 }).months, []);
});

test("rent charged ahead of its due date is owed but not overdue", () => {
  const owed = owedRentMonths({
    monthlyRentKsh: 3000,
    balanceKsh: 3000,
    cycleMonth: "2027-01",
    cycleDueDate: "2027-01-04T21:00:00.000Z",
    now: new Date("2026-12-30T08:00:00.000Z"),
    isBilled: () => true
  });
  assert.equal(owed.months.length, 1);
  assert.equal(owed.months[0].month, "2027-01");
  assert.equal(owed.months[0].overdue, false);
});

test("debt older than the look-back comes back as one amount", () => {
  const owed = owedRentMonths(
    {
      monthlyRentKsh: 1000,
      balanceKsh: 5000,
      cycleMonth: "2026-12",
      cycleDueDate: "2026-12-04T21:00:00.000Z",
      now: new Date("2026-12-20T08:00:00.000Z"),
      isBilled: () => true
    },
    3
  );
  assert.deepEqual(owed.months.map((item) => item.month), ["2026-10", "2026-11", "2026-12"]);
  assert.equal(owed.olderKsh, 2000);
});
