// The "what's due" lines shared by rent and utility payment receipts, so a
// tenant always sees which months a payment cleared and what's still owed.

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
  statusLine: string;
}): string {
  return `${input.utilityLabel} payment of KSh ${money(input.amountKsh)} received.${input.statusLine ? ` ${input.statusLine}` : ""}`;
}

// One receipt for a payment split across rent and utilities.
export function formatHousePaymentReceipt(input: {
  provider: string;
  parts: Array<{ label: string; amountKsh: number }>;
  statusLine: string;
}): string {
  const parts = input.parts.filter((part) => Math.round(Number(part.amountKsh) || 0) > 0);
  const totalKsh = parts.reduce((sum, part) => sum + Math.round(Number(part.amountKsh) || 0), 0);
  const split = parts.length > 1
    ? ` (${parts.map((part) => `${part.label} KSh ${money(part.amountKsh)}`).join(", ")})`
    : parts.length === 1 ? ` for ${parts[0]!.label}` : "";
  return `${input.provider} received KSh ${money(totalKsh)}${split}.${input.statusLine ? ` ${input.statusLine}` : ""}`;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortMonth(month: string): string {
  const index = Number(String(month).slice(5, 7)) - 1;
  return MONTH_NAMES[index] ?? month;
}

function shortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  // Dates are shown in Nairobi time.
  const local = new Date(date.getTime() + 3 * 60 * 60 * 1000);
  return `${local.getUTCDate()} ${MONTH_NAMES[local.getUTCMonth()]}`;
}

export interface DueLine {
  month: string;
  // "rent", "water", "electricity" or "utilities".
  label: string;
  amountKsh: number;
  overdue: boolean;
  dueDate?: string;
}

// e.g. "Nov rent cleared. Overdue: Dec rent 3,000. Due: Dec water 500 by 20 Dec. Total KSh 3,500."
export function formatMonthlyStatus(input: { cleared: Array<{ month: string; label: string }>; due: DueLine[] }): string {
  const cleared = input.cleared.length > 0
    ? `${input.cleared.map((item) => `${shortMonth(item.month)} ${item.label}`).join(" and ")} cleared.`
    : "";
  const due = input.due.filter((line) => Math.round(line.amountKsh) > 0);
  if (due.length === 0) return [cleared, "Nothing due now."].filter(Boolean).join(" ");
  const total = due.reduce((sum, line) => sum + Math.max(0, Math.round(line.amountKsh)), 0);
  const item = (line: DueLine, withDate: boolean) => {
    const month = line.month === "earlier" ? "Earlier" : shortMonth(line.month);
    const when = withDate && line.dueDate ? ` by ${shortDate(line.dueDate)}` : "";
    return `${month} ${line.label} ${money(line.amountKsh)}${when}`;
  };
  const overdue = due.filter((line) => line.overdue).map((line) => item(line, false));
  const upcoming = due.filter((line) => !line.overdue).map((line) => item(line, true));
  return [
    cleared,
    overdue.length > 0 ? `Overdue: ${overdue.join(", ")}.` : "",
    upcoming.length > 0 ? `Due: ${upcoming.join(", ")}.` : "",
    `Total KSh ${money(total)}.`
  ].filter(Boolean).join(" ");
}

// The last text a tenant gets when they move out.
export function formatMoveOutGoodbye(input: {
  houseNumber: string;
  owedKsh: number;
  depositRefundKsh: number;
}): string {
  const owed = Math.max(0, Math.round(Number(input.owedKsh) || 0));
  const refund = Math.max(0, Math.round(Number(input.depositRefundKsh) || 0));
  const standing = owed > 0 ? `Balance still owed: KSh ${money(owed)}.` : "Your account is clear.";
  const refundLine = refund > 0 ? ` Deposit refund due: KSh ${money(refund)}.` : "";
  return `You've moved out of house ${input.houseNumber}. ${standing}${refundLine} Thank you for staying with us, and all the best.`;
}
