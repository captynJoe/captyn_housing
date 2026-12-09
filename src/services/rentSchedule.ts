// Rent dates are counted in Nairobi days from each house's configured due day.
// The payment window and additional grace period come from the building policy.

export type RentStage = "upcoming" | "due" | "overdue" | "late";

export interface RentSchedulePolicy {
  paymentWindowDays: number;
  graceDays: number;
}

export const DEFAULT_RENT_SCHEDULE_POLICY: RentSchedulePolicy = {
  paymentWindowDays: 5,
  graceDays: 5
};

const DAY_MS = 24 * 60 * 60 * 1000;
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

// Midnight (Nairobi) at the start of the due day.
function startOfDueDay(dueDate: string): number | null {
  const time = Date.parse(dueDate);
  if (!Number.isFinite(time)) return null;
  const local = new Date(time + NAIROBI_OFFSET_MS);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - NAIROBI_OFFSET_MS;
}

// The moment day `day` (due day = day 1) ends.
export function endOfRentDay(dueDate: string, day: number): Date | null {
  const start = startOfDueDay(dueDate);
  return start == null ? null : new Date(start + day * DAY_MS);
}

function normalizedDays(value: number | undefined, fallback: number): number {
  return Number.isFinite(value) ? Math.min(31, Math.max(0, Math.round(value as number))) : fallback;
}

export function rentSchedule(
  dueDate: string,
  policy: Partial<RentSchedulePolicy> = DEFAULT_RENT_SCHEDULE_POLICY
) {
  const paymentWindowDays = Math.max(
    1,
    normalizedDays(policy.paymentWindowDays, DEFAULT_RENT_SCHEDULE_POLICY.paymentWindowDays)
  );
  const graceDays = normalizedDays(policy.graceDays, DEFAULT_RENT_SCHEDULE_POLICY.graceDays);
  return {
    // These are exclusive boundaries: payBy is the first moment rent is
    // overdue, and graceEnds is the first moment a configured late fee can apply.
    payBy: endOfRentDay(dueDate, paymentWindowDays),
    graceEnds: endOfRentDay(dueDate, paymentWindowDays + graceDays)
  };
}

export function rentStage(
  dueDate: string,
  now = new Date(),
  policy: Partial<RentSchedulePolicy> = DEFAULT_RENT_SCHEDULE_POLICY
): RentStage {
  const start = startOfDueDay(dueDate);
  if (start == null) return "due";
  const time = now.getTime();
  if (time < start) return "upcoming";
  const schedule = rentSchedule(dueDate, policy);
  if (schedule.payBy && time < schedule.payBy.getTime()) return "due";
  if (schedule.graceEnds && time < schedule.graceEnds.getTime()) return "overdue";
  return "late";
}

// Same day of the month, `months` later (clamped to the month's last day).
export function shiftDueDate(dueDate: string, months: number): string {
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime()) || months === 0) return dueDate;
  const target = date.getUTCMonth() + months;
  const year = date.getUTCFullYear() + Math.floor(target / 12);
  const month = ((target % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay), date.getUTCHours(), date.getUTCMinutes())
  ).toISOString();
}

// Same billing month, different due day (clamped to the month's last day).
// Moving the day within the month never adds or skips a month's rent.
export function withDueDay(dueDate: string, day: number): string {
  const date = new Date(dueDate);
  if (Number.isNaN(date.getTime()) || !Number.isInteger(day) || day < 1) return dueDate;
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString();
}
