// Records one payment that may cover rent and utilities, and sends the tenant
// one receipt for all of it. A payment for one thing alone keeps that
// route's own receipt.

export type UtilityPart = { utilityType: "water" | "electricity"; amountKsh: number };

export interface HousePayer {
  phone: string;
  label: string;
  rentKsh: number;
  utilitiesKsh: number;
}

// Utility money goes to water first, then electricity.
export function splitUtilityPayment(
  amountKsh: number,
  balances: { water: number; electricity: number }
): UtilityPart[] {
  const amount = Math.max(0, Math.round(amountKsh));
  if (amount <= 0) {
    return [];
  }
  const toElectricity = Math.min(
    Math.max(0, balances.electricity),
    Math.max(0, amount - Math.max(0, balances.water))
  );
  const toWater = amount - toElectricity;
  return [
    ...(toWater > 0 ? [{ utilityType: "water" as const, amountKsh: toWater }] : []),
    ...(toElectricity > 0 ? [{ utilityType: "electricity" as const, amountKsh: toElectricity }] : [])
  ];
}

// In a shared house, ask who paid unless the amount clears what the house owes.
export function needsPayer(payers: HousePayer[], amountKsh: number, owedKsh: number): boolean {
  return payers.length > 1 && amountKsh < owedKsh;
}

type RequestJson = (url: string, init?: RequestInit) => Promise<any>;

export async function recordHousePayment(
  requestJson: RequestJson,
  input: {
    buildingId: string;
    houseNumber: string;
    rentKsh: number;
    depositKsh?: number;
    utilities: UtilityPart[];
    provider: string;
    reference?: string;
    paidAt?: string;
    phoneNumber?: string;
    note?: string;
  }
): Promise<void> {
  const rentKsh = Math.max(0, Math.round(input.rentKsh));
  const depositKsh = Math.max(0, Math.round(input.depositKsh ?? 0));
  const utilities = input.utilities.filter((part) => part.amountKsh > 0);
  const hasRent = rentKsh + depositKsh > 0;
  const partCount = (hasRent ? 1 : 0) + utilities.length;
  if (partCount === 0) {
    throw new Error("Enter the amount paid.");
  }
  // One part: that route sends its own receipt. Several: one receipt at the end.
  const receipt = partCount === 1;
  const query = `buildingId=${encodeURIComponent(input.buildingId)}`;
  const house = encodeURIComponent(input.houseNumber);
  const post = (url: string, body: Record<string, unknown>) =>
    requestJson(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
  const common = {
    buildingId: input.buildingId,
    provider: input.provider,
    paidAt: input.paidAt,
    phoneNumber: input.phoneNumber || undefined,
    ...(receipt ? {} : { receipt: false })
  };

  let rentPaymentId: string | undefined;
  const utilityPaymentIds: string[] = [];
  let failure: unknown = null;
  try {
    if (hasRent) {
      const payload = await post(`/api/landlord/rent/${house}/payments?${query}`, {
        ...common,
        amountKsh: rentKsh + depositKsh,
        ...(depositKsh > 0 ? { depositAmountKsh: depositKsh } : {}),
        providerReference: input.reference || undefined
      });
      rentPaymentId = payload?.data?.id;
    }
    for (const [index, part] of utilities.entries()) {
      // Each ledger needs its own reference; utilities share the rent's code
      // with a suffix when the payment is split.
      const reference = input.reference
        ? partCount > 1 ? `${input.reference}-${index + 1}` : input.reference
        : undefined;
      const payload = await post(`/api/landlord/utilities/${part.utilityType}/${house}/payments?${query}`, {
        ...common,
        amountKsh: part.amountKsh,
        providerReference: reference,
        note: input.note
      });
      for (const allocation of payload?.data?.allocations ?? []) {
        if (allocation?.event?.id) utilityPaymentIds.push(allocation.event.id);
      }
    }
  } catch (error) {
    failure = error;
  }

  if (!receipt && (rentPaymentId || utilityPaymentIds.length > 0)) {
    try {
      await post(`/api/landlord/houses/${house}/payment-receipt?${query}`, {
        buildingId: input.buildingId,
        rentPaymentId,
        utilityPaymentIds
      });
    } catch (error) {
      failure ??= error;
    }
  }
  if (failure) throw failure;
}
