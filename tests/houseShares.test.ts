import assert from "node:assert/strict";
import test from "node:test";
import { memberDues, payerOf, rentShares } from "../src/services/houseShares.js";
import { needsPayer, splitUtilityPayment } from "../src/public/house-payment.js";
import { sharedHouseTargets } from "../src/services/notifications/index.js";
import { formatHousePaymentReceipt } from "../src/services/paymentReceipt.js";

const members = [
  { id: "tenant", phones: ["0712000001", "0722000009"], share: 0.5 },
  { id: "0712000002", phones: ["0712000002"], share: 0.5 }
];

test("a roommate's payment clears only their share", () => {
  const dues = memberDues({
    members,
    balanceKsh: 10_000,
    payments: [{ amountKsh: 10_000, phone: "+254712000002" }]
  });
  assert.equal(dues.get("tenant"), 10_000);
  assert.equal(dues.get("0712000002"), 0);
});

test("unmatched payments are shared like the balance", () => {
  const dues = memberDues({
    members,
    balanceKsh: 12_000,
    payments: [{ amountKsh: 8_000, phone: "0799999999" }]
  });
  assert.equal(dues.get("tenant"), 6_000);
  assert.equal(dues.get("0712000002"), 6_000);
});

test("a parent's number pays for the tenant", () => {
  assert.equal(payerOf(members, "254722000009")?.id, "tenant");
});

test("paying more than your share leaves the other owing at most the house balance", () => {
  const dues = memberDues({
    members,
    balanceKsh: 2_000,
    payments: [{ amountKsh: 18_000, phone: "0712000001" }]
  });
  assert.equal(dues.get("tenant"), 0);
  assert.equal(dues.get("0712000002"), 2_000);
});

test("a set roommate rent sets the split; none means half", () => {
  assert.deepEqual(rentShares({ monthlyRentKsh: 10_000, roommateCount: 1 }), { tenant: 0.5, roommate: 0.5 });
  const set = rentShares({ monthlyRentKsh: 10_000, roommateCount: 1, roommateRentShareKsh: 4_000 });
  assert.equal(set.roommate, 0.4);
  assert.ok(Math.abs(set.tenant - 0.6) < 1e-9);
});

test("who paid is asked only when the amount doesn't clear the house", () => {
  const payers = [
    { phone: "0712000001", label: "Jane", rentKsh: 5_000, utilitiesKsh: 0 },
    { phone: "0712000002", label: "Roommate", rentKsh: 5_000, utilitiesKsh: 0 }
  ];
  assert.equal(needsPayer(payers, 5_000, 10_000), true);
  assert.equal(needsPayer(payers, 10_000, 10_000), false);
  assert.equal(needsPayer(payers.slice(0, 1), 5_000, 10_000), false);
});

test("utilities split water first", () => {
  assert.deepEqual(splitUtilityPayment(700, { water: 500, electricity: 300 }), [
    { utilityType: "water", amountKsh: 500 },
    { utilityType: "electricity", amountKsh: 200 }
  ]);
});

const sharedHouse = {
  tenant: { rentKsh: 0, utilitiesKsh: 400 },
  roommates: [{ phone: "0712000002", rentKsh: 5_000, utilitiesKsh: 400 }]
};

test("rent reminders reach only the person who still owes rent", () => {
  const targets = sharedHouseTargets({
    notification: { source: "rent", dedupeKey: "rent-reminder-d1-x" },
    category: "rent",
    kind: "rent_reminder",
    tenantPhones: ["0712000001", "0722000009"],
    sharedHouse
  });
  assert.deepEqual(targets, [{ phone: "0712000002", note: "Your share: KSh 5,000." }]);
});

test("combined reminders reach everyone who owes, the tenant with their parent", () => {
  const targets = sharedHouseTargets({
    notification: { source: "rent", dedupeKey: "billing-reminder-upcoming-x" },
    category: "billing",
    kind: "rent_reminder",
    tenantPhones: ["0712000001", "0722000009"],
    sharedHouse
  });
  assert.deepEqual(targets?.map((item) => item.phone), ["0712000001", "0722000009", "0712000002"]);
  assert.equal(targets?.[2]?.note, "Your share: KSh 5,400.");
});

test("a receipt goes to whoever paid", () => {
  const targets = sharedHouseTargets({
    notification: { source: "rent", dedupeKey: "house-payment-1", smsTo: ["254712000002"] },
    category: "rent",
    kind: "payment_receipt",
    tenantPhones: ["0712000001", "0722000009"],
    sharedHouse
  });
  assert.deepEqual(targets, [{ phone: "0712000002", note: "Your share left: KSh 5,400." }]);
});

test("without a roommate or a known payer, texts go as usual", () => {
  const base = { category: "rent" as const, tenantPhones: ["0712000001"] };
  assert.equal(sharedHouseTargets({ ...base, notification: { source: "rent", dedupeKey: "rent-reminder-x" }, kind: "rent_reminder" }), null);
  assert.equal(
    sharedHouseTargets({ ...base, notification: { source: "rent", dedupeKey: "rent-payment-x" }, kind: "payment_receipt", sharedHouse }),
    null
  );
});

test("one receipt names each part of a split payment", () => {
  assert.equal(
    formatHousePaymentReceipt({
      provider: "Cash",
      parts: [{ label: "rent", amountKsh: 10_000 }, { label: "water", amountKsh: 600 }, { label: "electricity", amountKsh: 0 }],
      statusLine: "All paid."
    }),
    "Cash received KSh 10,600 (rent KSh 10,000, water KSh 600). All paid."
  );
});

test("in a shared house, an overdue text goes only to the roommate who hasn't paid", async () => {
  const { NotificationDeliveryService } = await import("../src/services/notifications/index.js");
  const { ResidentNotificationPreferenceService } = await import("../src/services/residentNotificationPreferenceService.js");
  const sent: Array<{ to: string; message: string }> = [];
  const preferences = new ResidentNotificationPreferenceService();
  preferences.updateForUser("tenant-1", { smsEnabled: true, rentEnabled: true, utilityEnabled: true });
  const service = new NotificationDeliveryService({
    pushNotificationService: { isEnabled: () => false, notifyResidentScope: async () => undefined },
    smsNotificationService: { isEnabled: () => true, send: async (input) => { sent.push(input); } },
    residentNotificationPreferenceService: preferences,
    resolveRecipient: async () => ({
      userId: "tenant-1",
      phoneNumber: "0712000001",
      phoneNumbers: ["0712000001", "0722000009"],
      roommatePhoneNumbers: ["0712000002"],
      sharedHouse: {
        tenant: { rentKsh: 0, utilitiesKsh: 0 },
        roommates: [{ phone: "0712000002", rentKsh: 10_000, utilitiesKsh: 0 }]
      },
      verificationStatus: "verified"
    })
  });
  await service.deliverResidentNotifications([{
    id: "n-1",
    buildingId: "B1",
    houseNumber: "A1",
    title: "Billing Balance Overdue",
    message: "Overdue billing reminder. Total outstanding KSh 10,000. Rent KSh 10,000.",
    level: "warning",
    source: "rent",
    createdAt: new Date().toISOString(),
    dedupeKey: "billing-reminder-overdue-2026-12-14-B1-A1"
  }]);
  assert.deepEqual(sent.map((item) => item.to), ["0712000002"]);
  assert.match(sent[0]!.message, /Your share: KSh 10,000\. Overdue billing reminder/);
});
