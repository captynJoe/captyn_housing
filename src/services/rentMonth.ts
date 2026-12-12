// One house's rent figures for a calendar month, worked out once on the server
// so every dashboard card adds up the same numbers.
//
// The ledger keeps a single running balance. Payments clear the oldest money
// first, so whatever is still owed is the newest charges: anything already
// charged for later months (the ledger rolls into next month's rent a week
// before it is due), then this month's late penalty, then this month's rent,
// then older arrears.

import {
  DEFAULT_RENT_SCHEDULE_POLICY,
  rentStage,
  shiftDueDate,
  type RentSchedulePolicy,
  type RentStage
} from "./rentSchedule.js";

export interface RentMonthInput {
  month: string;
  monthlyRentKsh: number;
  balanceKsh: number;
  // Billing month of the ledger's current cycle. Can already be next month.
  cycleMonth: string;
  // Due date of the ledger's current cycle; gives this month's due day.
  cycleDueDate?: string;
  now?: Date;
  schedulePolicy?: Partial<RentSchedulePolicy>;
  isBilled: (month: string) => boolean;
  latePenaltyCharges?: Array<{ billingMonth: string; amountKsh: number }>;
  payments?: Array<{ paidAt: string; amountKsh: number; rentAmountKsh?: number }>;
}

export interface RentMonthFigures {
  month: string;
  // Rent charged for the month; 0 when the house is not billed.
  rentKsh: number;
  // How much of that rent is paid, and how much is still owed.
  paidKsh: number;
  dueKsh: number;
  penaltyDueKsh: number;
  // Owed from months before this one.
  earlierDueKsh: number;
  // Rent money received during the month, whichever month it settled.
  receivedKsh: number;
  // This month's due date and where the house is against it (see
  // rentSchedule.ts). "paid" once nothing is owed; older debt is "late".
  dueDate?: string;
  stage: RentStage | "paid";
}

function monthsBetween(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

const money = (value: unknown) => Math.max(0, Math.round(Number(value) || 0));

export function shiftMonth(month: string, delta: number): string {
  const [year, monthIndex] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthIndex - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthOf(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function rentMonthFigures(input: RentMonthInput): RentMonthFigures {
  const { month } = input;
  const monthlyRentKsh = money(input.monthlyRentKsh);
  const penalties = input.latePenaltyCharges ?? [];
  const penaltyFor = (target: (billingMonth: string) => boolean) =>
    penalties
      .filter((charge) => target(charge.billingMonth))
      .reduce((sum, charge) => sum + money(charge.amountKsh), 0);

  // The month is only charged once the ledger cycle has reached it.
  const charged = input.cycleMonth >= month;
  const rentKsh = charged && input.isBilled(month) ? monthlyRentKsh : 0;

  let laterChargesKsh = penaltyFor((billingMonth) => billingMonth > month);
  for (let later = shiftMonth(month, 1); later <= input.cycleMonth; later = shiftMonth(later, 1)) {
    if (input.isBilled(later)) laterChargesKsh += monthlyRentKsh;
  }

  let remaining = Math.max(0, money(input.balanceKsh) - laterChargesKsh);
  const penaltyDueKsh = Math.min(remaining, penaltyFor((billingMonth) => billingMonth === month));
  remaining -= penaltyDueKsh;
  const dueKsh = Math.min(remaining, rentKsh);
  remaining -= dueKsh;

  const receivedKsh = (input.payments ?? [])
    .filter((payment) => monthOf(payment.paidAt) === month)
    .reduce((sum, payment) => sum + money(payment.rentAmountKsh ?? payment.amountKsh), 0);

  const dueDate =
    input.cycleDueDate && rentKsh > 0
      ? shiftDueDate(input.cycleDueDate, monthsBetween(input.cycleMonth, month))
      : undefined;
  const stage: RentMonthFigures["stage"] =
    remaining > 0
      ? "late"
      : dueKsh + penaltyDueKsh <= 0
        ? "paid"
        : dueDate
          ? rentStage(dueDate, input.now, input.schedulePolicy ?? DEFAULT_RENT_SCHEDULE_POLICY)
          : "due";

  return {
    month,
    rentKsh,
    paidKsh: rentKsh - dueKsh,
    dueKsh,
    penaltyDueKsh,
    earlierDueKsh: remaining,
    receivedKsh,
    dueDate,
    stage
  };
}

export interface OwedRentMonth {
  month: string;
  // Rent plus any late fee still owed for the month.
  dueKsh: number;
  dueDate?: string;
  overdue: boolean;
}

// Which months the running balance is made of, oldest first. Payments clear the
// oldest money first, so the owed months are the newest charged ones. Anything
// older than `maxMonths` comes back as `olderKsh`.
export function owedRentMonths(
  input: Omit<RentMonthInput, "month" | "payments">,
  maxMonths = 24
): { months: OwedRentMonth[]; olderKsh: number } {
  const now = input.now ?? new Date();
  const currentMonth = monthOf(now.toISOString());
  const months: OwedRentMonth[] = [];
  let month = input.cycleMonth;
  let olderKsh = 0;
  for (let step = 0; step < maxMonths; step += 1) {
    const figures = rentMonthFigures({ ...input, month });
    const dueKsh = figures.dueKsh + figures.penaltyDueKsh;
    if (dueKsh > 0) {
      const overdue = figures.dueDate
        ? ["overdue", "late"].includes(
            rentStage(figures.dueDate, now, input.schedulePolicy ?? DEFAULT_RENT_SCHEDULE_POLICY)
          )
        : month < currentMonth;
      months.unshift({ month, dueKsh, dueDate: figures.dueDate, overdue });
    }
    olderKsh = figures.earlierDueKsh;
    if (olderKsh <= 0) break;
    month = shiftMonth(month, -1);
  }
  return { months, olderKsh: Math.max(0, olderKsh) };
}

// The ledger balance that makes a month read as `paidKsh` of its rent paid
// with `earlierDueKsh` owed from before: the opposite of rentMonthFigures.
// Rent the ledger already charged for later months stays on top.
export function balanceForRentMonth(input: {
  month: string;
  monthlyRentKsh: number;
  cycleMonth: string;
  isBilled: (month: string) => boolean;
  paidKsh: number;
  earlierDueKsh: number;
  penaltyDueKsh?: number;
}): number {
  const monthlyRentKsh = money(input.monthlyRentKsh);
  const rentKsh = input.cycleMonth >= input.month && input.isBilled(input.month) ? monthlyRentKsh : 0;
  let laterChargesKsh = 0;
  for (let later = shiftMonth(input.month, 1); later <= input.cycleMonth; later = shiftMonth(later, 1)) {
    if (input.isBilled(later)) laterChargesKsh += monthlyRentKsh;
  }
  return (
    money(input.earlierDueKsh) +
    Math.max(0, rentKsh - money(input.paidKsh)) +
    money(input.penaltyDueKsh) +
    laterChargesKsh
  );
}

// A balance the ledger set outright (a correction, a tenant sheet, a write-off)
// instead of moving it by a charge or a payment. Kept so a past month can be
// worked back to past it.
export interface RentBalanceSet {
  at: string;
  previousNetKsh: number;
  previousDueDate: string;
}

export interface RentMonthAtCloseInput {
  month: string;
  monthlyRentKsh: number;
  balanceKsh: number;
  creditKsh?: number;
  // Due date of the ledger's current cycle.
  cycleDueDate: string;
  schedulePolicy?: Partial<RentSchedulePolicy>;
  isBilled: (month: string) => boolean;
  latePenaltyCharges?: Array<{ billingMonth: string; amountKsh: number; appliedAt: string }>;
  payments?: Array<{ paidAt: string; amountKsh: number; rentAmountKsh?: number }>;
  balanceSets?: RentBalanceSet[];
}

// A past month's rent figures as they stood when the month ended. Starts from
// the balance today (or from just before the first balance set after the
// month) and takes back every payment, late fee and rent charge after the
// month, then splits that balance like rentMonthFigures. Rent rolls into the
// next cycle a week before it is due, so the next month's rent can already
// be on the balance at the month's end.
export function rentMonthAtClose(input: RentMonthAtCloseInput): RentMonthFigures {
  const [year, monthIndex] = input.month.split("-").map(Number);
  const closeAt = Date.UTC(year, monthIndex, 1);
  const time = (value: string) => {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
  };

  const firstSet = (input.balanceSets ?? [])
    .filter((item) => time(item.at) >= closeAt)
    .sort((a, b) => time(a.at) - time(b.at))[0];
  const untilAt = firstSet ? time(firstSet.at) : Number.POSITIVE_INFINITY;
  let netKsh = firstSet
    ? Math.round(Number(firstSet.previousNetKsh) || 0)
    : money(input.balanceKsh) - money(input.creditKsh);
  let dueDate = firstSet ? firstSet.previousDueDate : input.cycleDueDate;
  const afterClose = (value: string) => {
    const at = time(value);
    return at >= closeAt && at < untilAt;
  };

  for (const payment of input.payments ?? []) {
    if (afterClose(payment.paidAt)) netKsh += money(payment.rentAmountKsh ?? payment.amountKsh);
  }
  const penalties = input.latePenaltyCharges ?? [];
  for (const charge of penalties) {
    if (afterClose(charge.appliedAt)) netKsh -= money(charge.amountKsh);
  }
  const rollsAt = (due: string) => time(due) - 7 * 24 * 60 * 60 * 1000;
  for (let guard = 0; guard < 120 && rollsAt(dueDate) >= closeAt; guard += 1) {
    if (input.isBilled(dueDate.slice(0, 7))) netKsh -= money(input.monthlyRentKsh);
    dueDate = shiftDueDate(dueDate, -1);
  }

  return rentMonthFigures({
    month: input.month,
    monthlyRentKsh: input.monthlyRentKsh,
    balanceKsh: Math.max(0, netKsh),
    cycleMonth: dueDate.slice(0, 7),
    cycleDueDate: dueDate,
    now: new Date(closeAt - 1),
    schedulePolicy: input.schedulePolicy,
    isBilled: input.isBilled,
    latePenaltyCharges: penalties.filter((charge) => time(charge.appliedAt) < closeAt),
    payments: input.payments
  });
}
