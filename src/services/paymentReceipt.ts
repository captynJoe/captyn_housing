// The "what's due now" line shared by rent and utility payment receipts, so a
// tenant always sees rent, utilities and the total after any payment.

const money = (value: number) =>
  Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");

// Pass null for a charge the building doesn't bill.
export function formatDueNowSummary(input: {
  rentDueKsh: number | null;
  utilitiesDueKsh: number | null;
}): string {
  const { rentDueKsh, utilitiesDueKsh } = input;
  if (rentDueKsh != null && utilitiesDueKsh != null) {
    return `Rent due KSh ${money(rentDueKsh)}, utilities KSh ${money(utilitiesDueKsh)}. Total due KSh ${money(Math.max(0, rentDueKsh) + Math.max(0, utilitiesDueKsh))}.`;
  }
  if (rentDueKsh != null) return `Rent due now KSh ${money(rentDueKsh)}.`;
  if (utilitiesDueKsh != null) return `Utilities due now KSh ${money(utilitiesDueKsh)}.`;
  return "";
}

export function formatUtilityPaymentReceipt(input: {
  utilityLabel: string;
  amountKsh: number;
  billingMonths: string[];
  rentDueKsh: number | null;
  utilitiesDueKsh: number | null;
}): string {
  const months = input.billingMonths.length > 0 ? ` for ${input.billingMonths.join(", ")}` : "";
  const due = formatDueNowSummary(input);
  return `${input.utilityLabel} payment of KSh ${money(input.amountKsh)} received${months}.${due ? ` ${due}` : ""}`;
}
