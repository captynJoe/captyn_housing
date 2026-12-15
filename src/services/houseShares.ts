// What each person in a shared house still owes. A house has one balance; a
// roommate pays part of it. Payments made by one member (matched by the phone
// that paid) move that member's share down and leave the others' unchanged.
// Payments nobody can be matched to are shared, like the balance itself.

export interface ShareMember {
  id: string;
  // Numbers that count as this member paying (their own, and for the tenant
  // their parent's).
  phones: string[];
  // Fraction of the balance this member carries; members add up to 1.
  share: number;
}

export interface SharePayment {
  amountKsh: number;
  phone?: string;
}

const digits = (phone: string) => {
  const value = String(phone ?? "").replace(/\D/g, "");
  return value.length >= 9 ? value.slice(-9) : "";
};

export function payerOf(members: ShareMember[], phone?: string): ShareMember | null {
  const key = digits(phone ?? "");
  if (!key) return null;
  return members.find((member) => member.phones.some((item) => digits(item) === key)) ?? null;
}

// What each member owes of balanceKsh, given the payments made since the
// house was last fully paid. Never below zero or above the house balance.
export function memberDues(input: {
  members: ShareMember[];
  balanceKsh: number;
  payments: SharePayment[];
}): Map<string, number> {
  const balanceKsh = Math.max(0, Math.round(Number(input.balanceKsh) || 0));
  const shift = new Map<string, number>(input.members.map((member) => [member.id, 0]));
  for (const payment of input.payments) {
    const amountKsh = Math.max(0, Number(payment.amountKsh) || 0);
    const payer = payerOf(input.members, payment.phone);
    if (!payer || amountKsh === 0) continue;
    for (const member of input.members) {
      const own = member.id === payer.id ? amountKsh : 0;
      shift.set(member.id, (shift.get(member.id) ?? 0) + member.share * amountKsh - own);
    }
  }
  return new Map(
    input.members.map((member) => {
      const owed = Math.round(member.share * balanceKsh + (shift.get(member.id) ?? 0));
      return [member.id, Math.min(balanceKsh, Math.max(0, owed))];
    })
  );
}

// Rent fractions: each roommate pays their set amount (half by default when
// there is one roommate; equal parts otherwise), the tenant the rest.
export function rentShares(input: {
  monthlyRentKsh: number;
  roommateCount: number;
  roommateRentShareKsh?: number | null;
}): { tenant: number; roommate: number } {
  const count = Math.max(1, Math.round(input.roommateCount));
  const equal = 1 / (count + 1);
  const rent = Math.max(0, Number(input.monthlyRentKsh) || 0);
  if (input.roommateRentShareKsh == null || rent === 0) {
    return { tenant: equal, roommate: equal };
  }
  const roommate = Math.min(1 / count, Math.max(0, input.roommateRentShareKsh) / rent);
  return { tenant: Math.max(0, 1 - count * roommate), roommate };
}
