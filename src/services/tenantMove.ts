// Moving a tenant from one house to another in the same building. The
// person (login, phone, WiFi link) and their tenancy move; the choices below
// decide what happens to the money.
//
// - Rent owed now at the old house: moves with them, stays with the old
//   house (its next tenant takes it), or is written off.
// - Utilities and house charges owed at the old house: the same three.
// - Deposit: carried over (topped up to the new deposit), kept as it was,
//   refunded and a new one owed, kept by the old house and a new one owed,
//   or not set yet ("to check").
// - The old house afterwards: vacant (billing paused from next month) or
//   still billed (someone lives there who isn't registered yet).
// - The new house's rent starts this month or next month.

export type MoneyChoice = "move" | "stay" | "write_off";
export type DepositChoice = "carry" | "same" | "refund_new" | "keep_new" | "none";

export interface MoveOptions {
  targetHouseNumber: string;
  rentOwed: MoneyChoice;
  utilitiesOwed: MoneyChoice;
  deposit: DepositChoice;
  newDepositKsh?: number | null;
  newRentKsh: number;
  newDueDay: number;
  firstRent: "this_month" | "next_month";
  oldHouseAfter: "vacant" | "keep_billing";
  // Someone still registered in the new house: confirm they have left.
  endTargetTenancy?: boolean;
  // Money the new house still owes from before: the mover takes it over, or
  // it is written off.
  targetBalance?: "keep" | "write_off";
  tenantName?: string;
}

const money = (value: unknown) => Math.max(0, Math.round(Number(value) || 0));

export function validateMoveOptions(options: MoveOptions, fromHouseNumber: string): string | null {
  if (!options.targetHouseNumber) return "Choose the house they are moving to.";
  if (options.targetHouseNumber === fromHouseNumber) return "Choose a different house.";
  if (!(money(options.newRentKsh) > 0)) return "Enter the rent for the new house.";
  if (!Number.isInteger(options.newDueDay) || options.newDueDay < 1 || options.newDueDay > 28) {
    return "Pay day must be from 1 to 28.";
  }
  if (["carry", "refund_new", "keep_new"].includes(options.deposit) && !(money(options.newDepositKsh) > 0)) {
    return "Enter the deposit for the new house.";
  }
  if (options.oldHouseAfter === "vacant" && options.rentOwed === "stay") {
    return "Rent can only stay with the old house if it keeps being billed.";
  }
  return null;
}

// The old house's rent balance after the move. Rent owed now goes where the
// choice says; next month's rent (already added a week early) stays only if
// the old house keeps being billed.
export function oldHouseRentAfterMove(input: {
  balanceKsh: number;
  owedNowKsh: number;
  rentOwed: MoneyChoice;
  oldHouseAfter: "vacant" | "keep_billing";
}) {
  const balanceKsh = money(input.balanceKsh);
  const owedNowKsh = Math.min(balanceKsh, money(input.owedNowKsh));
  const notYetDueKsh = balanceKsh - owedNowKsh;
  const keepsOwed = input.rentOwed === "stay";
  const newBalanceKsh =
    (keepsOwed ? owedNowKsh : 0) + (input.oldHouseAfter === "keep_billing" ? notYetDueKsh : 0);
  return {
    newBalanceKsh,
    movedKsh: input.rentOwed === "move" ? owedNowKsh : 0,
    writtenOffKsh: input.rentOwed === "write_off" ? owedNowKsh : 0,
    droppedNotYetDueKsh: input.oldHouseAfter === "vacant" ? notYetDueKsh : 0
  };
}

// The tenant's deposit after the move.
export function depositAfterMove(input: {
  choice: DepositChoice;
  depositKsh: number | null;
  depositPaidKsh: number;
  newDepositKsh?: number | null;
}): { depositKsh: number | null; depositPaidKsh: number; summary: string } {
  const paid = money(input.depositPaidKsh);
  const newDeposit = money(input.newDepositKsh);
  const fmt = (value: number) => `KSh ${value.toLocaleString("en-US")}`;
  switch (input.choice) {
    case "carry":
      return {
        depositKsh: newDeposit,
        depositPaidKsh: Math.min(paid, newDeposit),
        summary: `Deposit ${fmt(paid)} carried over; new deposit ${fmt(newDeposit)}, ${fmt(Math.max(0, newDeposit - paid))} still due${paid > newDeposit ? ` (${fmt(paid - newDeposit)} more than needed)` : ""}.`
      };
    case "refund_new":
      return { depositKsh: newDeposit, depositPaidKsh: 0, summary: `Deposit ${fmt(paid)} refunded; new deposit ${fmt(newDeposit)} owed.` };
    case "keep_new":
      return { depositKsh: newDeposit, depositPaidKsh: 0, summary: `Deposit ${fmt(paid)} kept by the old house; new deposit ${fmt(newDeposit)} owed.` };
    case "none":
      return { depositKsh: null, depositPaidKsh: 0, summary: `Deposit not set for the new house yet${paid > 0 ? ` (${fmt(paid)} paid at the old house)` : ""}.` };
    default:
      return {
        depositKsh: input.depositKsh,
        depositPaidKsh: paid,
        summary: `Deposit unchanged (${fmt(paid)} paid of ${fmt(money(input.depositKsh))}).`
      };
  }
}

// How much of this month's rent at the new house counts as already paid:
// all of it when rent starts next month; what that house had already paid
// when its balance is kept; nothing otherwise.
export function targetPaidThisMonth(input: {
  firstRent: "this_month" | "next_month";
  newRentKsh: number;
  keepTargetBalance: boolean;
  targetPaidThisMonthKsh: number;
}): number {
  const rent = money(input.newRentKsh);
  if (input.firstRent === "next_month") return rent;
  return input.keepTargetBalance ? Math.min(rent, money(input.targetPaidThisMonthKsh)) : 0;
}
