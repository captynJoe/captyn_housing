import assert from "node:assert/strict";
import test from "node:test";
import { buildReportHouses } from "../src/services/performanceReport.js";

const base = { hasActiveResident: true, rentEnabled: true, rentBilled: true, monthlyRentKsh: 4_000 };

test("current month: paid, part paid, not due yet, empty and not charged", () => {
  const houses = buildReportHouses({
    month: "2026-11",
    isCurrentMonth: true,
    payments: [],
    houses: [
      { ...base, houseNumber: "4", residentName: "A", currentRentDueKsh: 0, depositRequiredKsh: 8_000, depositPaidKsh: 4_000 },
      { ...base, houseNumber: "12", currentRentDueKsh: 1_000 },
      { ...base, houseNumber: "37", currentRentDueKsh: 4_000, rentDueDate: "2026-11-26T00:00:00Z", rentStage: "upcoming" },
      { ...base, houseNumber: "2", currentRentDueKsh: 4_000, rentDueDate: "2026-11-01T00:00:00Z", rentStage: "late" },
      { houseNumber: "9", hasActiveResident: false },
      { ...base, houseNumber: "1", rentBilled: false }
    ]
  });
  const byHouse = Object.fromEntries(houses.map((house) => [house.houseNumber, house]));
  assert.deepEqual(houses.map((house) => house.houseNumber), ["1", "2", "4", "9", "12", "37"]);
  assert.equal(byHouse["4"].status, "paid");
  assert.equal(byHouse["4"].owesDepositTodayKsh, 4_000);
  assert.equal(byHouse["12"].status, "part_paid");
  assert.equal(byHouse["12"].rentPaidKsh, 3_000);
  assert.equal(byHouse["37"].status, "not_yet_due");
  assert.equal(byHouse["2"].status, "not_paid");
  assert.equal(byHouse["2"].stage, "late");
  assert.equal(byHouse["4"].stage, undefined);
  assert.equal(byHouse["9"].status, "empty");
  assert.equal(byHouse["1"].status, "not_charged");
  assert.equal(byHouse["1"].rentKsh, 0);
});

test("past month: rent received that month decides who paid", () => {
  const houses = buildReportHouses({
    month: "2026-10",
    isCurrentMonth: false,
    payments: [
      { houseNumber: "4", type: "Rent", amountKsh: 4_000 },
      { houseNumber: "4", type: "Rent deposit", amountKsh: 4_000 },
      { houseNumber: "5", type: "Rent", amountKsh: 2_500 },
      { houseNumber: "5", type: "Water", amountKsh: 300 }
    ],
    houses: [
      { ...base, houseNumber: "4" },
      { ...base, houseNumber: "5" },
      { ...base, houseNumber: "6" }
    ]
  });
  const [four, five, six] = houses;
  assert.equal(four.status, "paid");
  assert.equal(four.depositReceivedKsh, 4_000);
  assert.equal(five.status, "part_paid");
  assert.equal(five.rentShortKsh, 1_500);
  assert.equal(five.utilitiesReceivedKsh, 300);
  assert.equal(six.status, "not_paid");
});

test("rent record rows carry arrears, deposit, not-billed reason and total received", () => {
  const [tenant, ownerHouse] = buildReportHouses({
    month: "2026-11",
    isCurrentMonth: true,
    payments: [
      { houseNumber: "12", type: "Rent", amountKsh: 2_500 },
      { houseNumber: "12", type: "Rent deposit", amountKsh: 1_000 },
      { houseNumber: "12", type: "Water", amountKsh: 500 }
    ],
    houses: [
      { ...base, houseNumber: "14", rentBilled: false, notBilledReason: "Owner's house" },
      { ...base, houseNumber: "12", monthlyRentKsh: 5_500, currentRentDueKsh: 3_000, rentEarlierDueKsh: 1_000, depositRequiredKsh: 5_500, depositPaidKsh: 2_500 }
    ]
  });
  assert.equal(ownerHouse.notBilledReason, "Owner's house");
  assert.equal(tenant.rentPaidKsh, 2_500);
  assert.equal(tenant.rentShortKsh, 3_000);
  assert.equal(tenant.earlierDueKsh, 1_000);
  assert.equal(tenant.depositNeededKsh, 5_500);
  assert.equal(tenant.depositPaidKsh, 2_500);
  assert.equal(tenant.totalReceivedKsh, 4_000);
});

test("agent check: houses paid to the agent but missing from its report", async () => {
  const { agentCheckShortfalls } = await import("../src/services/performanceReport.js");
  const result = agentCheckShortfalls({
    buildingId: "B", month: "2026-11", agentName: "JUKIWA",
    houses: {
      "3": { paidToAgentKsh: 4_100, reportedByAgentKsh: 0 },
      "4": { paidToAgentKsh: 5_000, reportedByAgentKsh: 5_000 },
      "48": { paidToAgentKsh: 3_985, reportedByAgentKsh: 2_250 }
    }
  });
  assert.deepEqual(result.notReported.map((item) => [item.houseNumber, item.notReportedKsh]), [["3", 4_100], ["48", 1_735]]);
  assert.equal(result.paidToAgentKsh, 13_085);
  assert.equal(result.notReportedKsh, 5_835);
  assert.equal(agentCheckShortfalls(null).houses.length, 0);
});

test("past month: the month-end ledger decides who paid, and shows arrears", () => {
  const houses = buildReportHouses({
    month: "2026-11",
    isCurrentMonth: false,
    payments: [
      { houseNumber: "1", type: "Rent", amountKsh: 4_000 },
      { houseNumber: "2", type: "Rent", amountKsh: 4_000 }
    ],
    houses: [
      { ...base, houseNumber: "1", monthAtClose: { rentKsh: 4_000, dueKsh: 4_000, penaltyDueKsh: 0, earlierDueKsh: 2_000 } },
      { ...base, houseNumber: "2" }
    ]
  });
  const [one, two] = houses;
  assert.equal(one.status, "not_paid");
  assert.equal(one.rentShortKsh, 4_000);
  assert.equal(one.earlierDueKsh, 2_000);
  assert.equal(one.rentReceivedKsh, 4_000);
  assert.equal(one.closeUnknown, undefined);
  assert.equal(two.status, "paid");
  assert.equal(two.closeUnknown, true);
});
