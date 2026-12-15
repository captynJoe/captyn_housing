export function splitUtilityPayment(amountKsh, balances) {
    const amount = Math.max(0, Math.round(amountKsh));
    if (amount <= 0) {
        return [];
    }
    const toElectricity = Math.min(Math.max(0, balances.electricity), Math.max(0, amount - Math.max(0, balances.water)));
    const toWater = amount - toElectricity;
    return [
        ...(toWater > 0 ? [{ utilityType: "water", amountKsh: toWater }] : []),
        ...(toElectricity > 0 ? [{ utilityType: "electricity", amountKsh: toElectricity }] : [])
    ];
}
export function needsPayer(payers, amountKsh, owedKsh) {
    return payers.length > 1 && amountKsh < owedKsh;
}
export async function recordHousePayment(requestJson, input) {
    const rentKsh = Math.max(0, Math.round(input.rentKsh));
    const depositKsh = Math.max(0, Math.round(input.depositKsh ?? 0));
    const utilities = input.utilities.filter((part) => part.amountKsh > 0);
    const hasRent = rentKsh + depositKsh > 0;
    const partCount = (hasRent ? 1 : 0) + utilities.length;
    if (partCount === 0) {
        throw new Error("Enter the amount paid.");
    }
    const receipt = partCount === 1;
    const query = `buildingId=${encodeURIComponent(input.buildingId)}`;
    const house = encodeURIComponent(input.houseNumber);
    const post = (url, body) => requestJson(url, {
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
    let rentPaymentId;
    const utilityPaymentIds = [];
    let failure = null;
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
                if (allocation?.event?.id)
                    utilityPaymentIds.push(allocation.event.id);
            }
        }
    }
    catch (error) {
        failure = error;
    }
    if (!receipt && (rentPaymentId || utilityPaymentIds.length > 0)) {
        try {
            await post(`/api/landlord/houses/${house}/payment-receipt?${query}`, {
                buildingId: input.buildingId,
                rentPaymentId,
                utilityPaymentIds
            });
        }
        catch (error) {
            failure ??= error;
        }
    }
    if (failure)
        throw failure;
}
