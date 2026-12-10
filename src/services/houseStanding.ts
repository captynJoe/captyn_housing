// Is a house in good standing? Used before issuing resident WiFi codes and
// tenants-only promo access. Housing owns the rule; WiFi gets yes/no, the
// house number and a reason, never amounts.
//
// Good standing = nothing overdue and the deposit paid: no rent arrears from
// an earlier month, the current month's rent not past its due date, no
// utility bill overdue, and no part of the deposit (rent or utility) unpaid.
// This month's dues that aren't late yet are fine. Rent rolls over 7 days
// before the next due date, so last month's unpaid rent shows as arrears
// while the status already says "due soon" -- arrears alone must block.
// A house set to "not billed" has no new charges, so it qualifies unless it
// still owes from before.

export type HouseStandingReason = "good_standing" | "rent_overdue" | "utilities_overdue" | "deposit_due" | "not_a_tenant" | "identity_mismatch";
export type HouseStandingBlocker = Extract<HouseStandingReason, "rent_overdue" | "utilities_overdue" | "deposit_due">;

export interface HouseStanding {
  eligible: boolean;
  reason: HouseStandingReason;
  houseNumber?: string;
  // Opaque id of the tenancy, so WiFi can give a once-per-tenancy reward.
  tenancyId?: string;
}

export interface HouseStandingReport extends HouseStanding {
  blockers: HouseStandingBlocker[];
}

// Kenyan numbers arrive as 07..., 01..., 2547..., +2547...; compare on the
// 9-digit subscriber part.
export function phoneKey(phone: string | null | undefined): string | null {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const match = /^(?:254|0)?([17]\d{8})$/.exec(digits);
  return match ? match[1] : null;
}

export function phoneVariants(phone: string): string[] {
  const key = phoneKey(phone);
  return key ? [`0${key}`, `254${key}`, `+254${key}`, key] : [];
}

export function houseStanding(input: {
  houseNumber: string;
  rent: { status: string; balanceKsh: number; arrearsKsh?: number } | null;
  utilityBills: Array<{ status: string; balanceKsh: number }>;
  // From the tenancy's agreement; null when no deposit was agreed.
  deposit?: { depositKsh: number | null; depositPaidKsh: number | null; utilityDepositKsh: number | null; utilityDepositPaidKsh: number | null } | null;
}): HouseStanding {
  const report = houseStandingReport(input);
  return { eligible: report.eligible, reason: report.reason, houseNumber: report.houseNumber };
}

export function houseStandingReport(input: {
  houseNumber: string;
  rent: { status: string; balanceKsh: number; arrearsKsh?: number } | null;
  utilityBills: Array<{ status: string; balanceKsh: number }>;
  deposit?: { depositKsh: number | null; depositPaidKsh: number | null; utilityDepositKsh: number | null; utilityDepositPaidKsh: number | null } | null;
}): HouseStandingReport {
  const { houseNumber } = input;
  const blockers: HouseStandingBlocker[] = [];
  const rentArrears = Number(input.rent?.arrearsKsh ?? 0) > 0;
  const rentLate = input.rent?.status === "overdue" && Number(input.rent.balanceKsh) > 0;
  if (rentArrears || rentLate) blockers.push("rent_overdue");
  if (input.utilityBills.some((bill) => bill.status === "overdue" && Number(bill.balanceKsh) > 0)) {
    blockers.push("utilities_overdue");
  }
  if (depositOwedKsh(input.deposit) > 0) blockers.push("deposit_due");
  return {
    eligible: blockers.length === 0,
    reason: blockers[0] ?? "good_standing",
    blockers,
    houseNumber
  };
}

export function depositOwedKsh(deposit: {
  depositKsh: number | null; depositPaidKsh: number | null; utilityDepositKsh: number | null; utilityDepositPaidKsh: number | null;
} | null | undefined): number {
  if (!deposit) return 0;
  const owed = (agreed: number | null, paid: number | null) => (agreed == null ? 0 : Math.max(0, Number(agreed) - Number(paid ?? 0)));
  return owed(deposit.depositKsh, deposit.depositPaidKsh) + owed(deposit.utilityDepositKsh, deposit.utilityDepositPaidKsh);
}
