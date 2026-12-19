import { needsPayer, recordHousePayment, splitUtilityPayment } from "./house-payment.js?v=86954de3f9";
import { composeSmsText, describeSmsCost } from "./sms-parts.js?v=839fd2a626";
const PROVIDERS = [
    ["cash", "Cash"],
    ["mpesa", "M-PESA"],
    ["bank", "Bank"]
];
export function initRoomActions(deps) {
    const { getState, requestJson, reload, setStatus, escapeHtml, formatCurrency } = deps;
    const actionsEl = document.getElementById("room-actions");
    const actionStatusEl = document.getElementById("room-action-status");
    const formsHomeEl = document.getElementById("room-action-forms");
    if (!(actionsEl instanceof HTMLElement))
        return { sync() { } };
    const say = (message) => {
        if (actionStatusEl instanceof HTMLElement)
            actionStatusEl.textContent = message;
        setStatus(message);
    };
    const house = () => {
        const state = getState();
        return {
            buildingId: state.buildingId,
            houseNumber: state.houseNumber,
            role: String(state.role ?? ""),
            room: state.data?.room ?? {},
            config: state.data?.buildingConfiguration ?? {},
            agreement: state.data?.agreementState?.agreement ?? {}
        };
    };
    let openSheetState = null;
    function closeSheet() {
        if (!openSheetState)
            return;
        const { sheet, backdrop, onClose } = openSheetState;
        openSheetState = null;
        onClose?.();
        sheet.remove();
        backdrop.remove();
        document.removeEventListener("keydown", onKeydown);
    }
    function onKeydown(event) {
        if (event.key === "Escape")
            closeSheet();
    }
    function openSheet(title, content, { onClose } = {}) {
        closeSheet();
        const backdrop = document.createElement("div");
        backdrop.className = "room-sheet-backdrop";
        const sheet = document.createElement("section");
        sheet.className = "room-sheet";
        sheet.setAttribute("role", "dialog");
        sheet.setAttribute("aria-modal", "true");
        sheet.setAttribute("aria-label", title);
        sheet.innerHTML = `<div class="room-sheet-head"><h2>${escapeHtml(title)}</h2><button type="button" class="ghost-btn" data-close-sheet>Close</button></div>`;
        if (typeof content === "string")
            sheet.insertAdjacentHTML("beforeend", content);
        else
            sheet.append(content);
        backdrop.addEventListener("click", closeSheet);
        sheet.querySelector("[data-close-sheet]")?.addEventListener("click", closeSheet);
        document.body.append(backdrop, sheet);
        document.addEventListener("keydown", onKeydown);
        openSheetState = { sheet, backdrop, onClose };
        sheet.querySelector("input, select, textarea")?.focus();
        return sheet;
    }
    function openFormSheet(title, formId) {
        const form = document.getElementById(formId);
        if (!(form instanceof HTMLFormElement))
            return;
        const sheet = openSheet(title, form, {
            onClose: () => formsHomeEl?.append(form)
        });
        return { form, sheet };
    }
    const sheetError = (sheet, message) => {
        const el = sheet.querySelector("[data-sheet-error]");
        if (el) {
            el.textContent = message;
            el.classList.toggle("hidden", !message);
        }
    };
    function paymentTargets() {
        const { config, agreement } = house();
        const manualRent = config.allowManualRentPosting !== false;
        const manualUtility = config.allowManualUtilityPosting !== false;
        const rent = manualRent && config.rentEnabled !== false;
        const water = manualUtility && config.waterEnabled !== false;
        const electricity = manualUtility && config.electricityEnabled === true;
        const targets = [];
        if (rent && (water || electricity))
            targets.push(["both", "Rent + utilities"]);
        if (rent)
            targets.push(["rent", "Rent"]);
        if (manualRent && Number(agreement.depositKsh ?? 0) > 0)
            targets.push(["deposit", "Deposit"]);
        if (water)
            targets.push(["water", "Water"]);
        if (electricity)
            targets.push(["electricity", "Electricity"]);
        return targets;
    }
    const wholeKsh = (value) => Math.max(0, Math.round(Number(value) || 0));
    function openRecordPayment() {
        const { room } = house();
        const targets = paymentTargets();
        const payers = Array.isArray(room.payers) ? room.payers : [];
        const rentOwed = wholeKsh(room.rentBalanceKsh);
        const utilityOwed = {
            water: wholeKsh(room.utilityOpenKsh?.water),
            electricity: wholeKsh(room.utilityOpenKsh?.electricity),
            total: wholeKsh(room.utilityOpenKsh?.total ?? room.utilityBalanceKsh)
        };
        const preferred = targets.find(([value]) => value === "both") && rentOwed > 0 && utilityOwed.total > 0 ? "both" : targets.find(([value]) => value !== "both")?.[0];
        const today = new Date().toISOString().slice(0, 10);
        const amountInput = (name, label, value) => `<label>${escapeHtml(label)}<input name="${name}" type="number" min="0" max="500000" step="1" inputmode="numeric"${value > 0 ? ` value="${value}"` : ""} /></label>`;
        const sheet = openSheet("Record payment", `<form class="room-sheet-form" novalidate>
        <div class="room-sheet-choices" role="group" aria-label="Payment for">
          ${targets
            .map(([value, label]) => `<label class="room-sheet-choice"><input type="radio" name="target" value="${value}"${value === preferred ? " checked" : ""} /> ${escapeHtml(label)}</label>`)
            .join("")}
        </div>
        <div data-amount-single>${amountInput("amount", "Amount (KSh)", 0)}</div>
        <div data-amount-both hidden>
          ${amountInput("rentAmount", "Rent (KSh)", rentOwed)}
          ${amountInput("utilityAmount", "Utilities (KSh)", utilityOwed.total)}
        </div>
        <div class="room-sheet-choices" role="group" aria-label="Who paid" data-payer hidden>
          ${payers.map((payer) => `<label class="room-sheet-choice"><input type="radio" name="payer" value="${escapeHtml(payer.phone)}" /> ${escapeHtml(payer.label)} · owes ${escapeHtml(formatCurrency(wholeKsh(payer.rentKsh) + wholeKsh(payer.utilitiesKsh)))}</label>`).join("")}
          <label class="room-sheet-choice"><input type="radio" name="payer" value="both" /> Both</label>
        </div>
        <div class="room-sheet-choices" role="group" aria-label="Method">
          ${PROVIDERS.map(([value, label], index) => `<label class="room-sheet-choice"><input type="radio" name="provider" value="${value}"${index === 0 ? " checked" : ""} /> ${escapeHtml(label)}</label>`).join("")}
        </div>
        <label data-reference hidden>M-PESA or bank code<input name="reference" type="text" maxlength="120" autocomplete="off" /></label>
        <label>Paid on<input name="paidOn" type="date" max="${today}" value="${today}" required /></label>
        <p class="room-sheet-error hidden" data-sheet-error role="alert"></p>
        <div class="action-row"><button type="submit">Record payment</button></div>
      </form>`);
        const form = sheet.querySelector("form");
        const referenceField = sheet.querySelector("[data-reference]");
        const singleField = sheet.querySelector("[data-amount-single]");
        const bothFields = sheet.querySelector("[data-amount-both]");
        const payerField = sheet.querySelector("[data-payer]");
        const read = () => {
            const data = new FormData(form);
            const target = String(data.get("target") ?? "");
            const rentKsh = target === "both" ? wholeKsh(data.get("rentAmount")) : target === "rent" ? wholeKsh(data.get("amount")) : 0;
            const utilityKsh = target === "both" ? wholeKsh(data.get("utilityAmount")) : 0;
            const amount = target === "both" ? rentKsh + utilityKsh : wholeKsh(data.get("amount"));
            const owed = target === "both"
                ? rentOwed + utilityOwed.total
                : target === "rent" ? rentOwed : target === "water" || target === "electricity" ? utilityOwed[target] : 0;
            return { data, target, rentKsh, utilityKsh, amount, owed };
        };
        const sync = () => {
            const { data, target, amount, owed } = read();
            referenceField.hidden = data.get("provider") === "cash";
            singleField.hidden = target === "both";
            bothFields.hidden = target !== "both";
            payerField.hidden = target === "deposit" || amount <= 0 || !needsPayer(payers, amount, owed);
        };
        form.addEventListener("change", sync);
        form.addEventListener("input", sync);
        sync();
        if (targets.length === 0) {
            sheetError(sheet, "Recording payments by hand is off for this building.");
            form.querySelector("button[type=submit]").disabled = true;
        }
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const { data, target, rentKsh, utilityKsh, amount } = read();
            const provider = String(data.get("provider") ?? "cash");
            const reference = String(data.get("reference") ?? "").trim().toUpperCase();
            const paidOn = String(data.get("paidOn") ?? "");
            const payer = String(data.get("payer") ?? "");
            if (!target)
                return sheetError(sheet, "Choose what the payment is for.");
            if (!amount || amount <= 0)
                return sheetError(sheet, "Enter the amount paid.");
            if (!payerField.hidden && !payer)
                return sheetError(sheet, "Choose who paid.");
            if (provider !== "cash" && !reference)
                return sheetError(sheet, "Enter the M-PESA or bank code.");
            const { buildingId, houseNumber } = house();
            const paidAt = paidOn && paidOn !== today ? new Date(`${paidOn}T12:00:00+03:00`).toISOString() : undefined;
            const button = form.querySelector("button[type=submit]");
            button.disabled = true;
            sheetError(sheet, "");
            try {
                await recordHousePayment(requestJson, {
                    buildingId,
                    houseNumber,
                    rentKsh,
                    depositKsh: target === "deposit" ? amount : 0,
                    utilities: target === "both"
                        ? splitUtilityPayment(utilityKsh, utilityOwed)
                        : target === "water" || target === "electricity" ? [{ utilityType: target, amountKsh: amount }] : [],
                    provider,
                    reference: reference || undefined,
                    paidAt,
                    phoneNumber: !payerField.hidden && payer !== "both" ? payer : undefined
                });
                closeSheet();
                say(`Recorded ${formatCurrency(amount)} ${target === "both" ? "rent and utility" : target} payment.`);
                await reload();
            }
            catch (error) {
                button.disabled = false;
                sheetError(sheet, error instanceof Error ? error.message : "Could not record the payment.");
                try {
                    await reload();
                }
                catch {
                }
            }
        });
    }
    function openTextTenant() {
        const { room } = house();
        const sheet = openSheet("Text tenant", `<form class="room-sheet-form" novalidate>
        <p class="status-text">${escapeHtml(room.residentName || "Tenant")}${room.residentPhone ? ` · ${escapeHtml(room.residentPhone)}` : ""}</p>
        <label>Message<textarea name="message" rows="4" maxlength="1000" required></textarea></label>
        <p class="status-text" data-count>0 / 1000</p>
        <p class="room-sheet-error hidden" data-sheet-error role="alert"></p>
        <div class="action-row"><button type="submit">Send</button></div>
      </form>`);
        const form = sheet.querySelector("form");
        const textarea = form.querySelector("textarea");
        const count = form.querySelector("[data-count]");
        let pricePerPartKsh = null;
        const showCount = () => {
            const cost = describeSmsCost(composeSmsText("", textarea.value), pricePerPartKsh);
            count.textContent = `${textarea.value.length} / 1000${cost.label ? ` · ${cost.label}` : ""}`;
            count.classList.toggle("is-multi-sms", cost.parts > 1);
        };
        textarea.addEventListener("input", showCount);
        requestJson("/api/landlord/messages?limit=1")
            .then((payload) => {
            pricePerPartKsh = Number(payload?.data?.sms?.pricePerPartKsh) || null;
            showCount();
        })
            .catch(() => { });
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const message = textarea.value.trim();
            if (!message)
                return sheetError(sheet, "Write the message.");
            const { buildingId, houseNumber } = house();
            const button = form.querySelector("button[type=submit]");
            button.disabled = true;
            sheetError(sheet, "");
            try {
                const payload = await requestJson("/api/landlord/messages/send", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ recipientScope: "room", buildingId, houseNumber, message })
                });
                const sent = Number(payload?.data?.sentCount ?? 0);
                const failed = Number(payload?.data?.failedCount ?? 0);
                closeSheet();
                say(failed > 0 ? `Sent to ${sent}, failed for ${failed}.` : `Sent to ${sent} ${sent === 1 ? "number" : "numbers"}.`);
            }
            catch (error) {
                button.disabled = false;
                sheetError(sheet, error instanceof Error ? error.message : "Could not send the message.");
            }
        });
    }
    function openPromise() {
        const opened = openFormSheet("Payment promise", "room-payment-arrangement-form");
        opened?.form.addEventListener("submit", () => setTimeout(closeSheet, 0), { once: true });
    }
    function openCorrectBalance() {
        openFormSheet("Correct balance", "room-balance-adjustment-form");
    }
    document.getElementById("room-balance-confirm-apply")?.addEventListener("click", () => closeSheet());
    document.getElementById("room-open-rent-history")?.addEventListener("click", () => closeSheet());
    async function openMoveOut() {
        const { buildingId, houseNumber, room, role } = house();
        const userId = String(room.residentUserId ?? "").trim();
        if (!userId) {
            say("No tenant to move out.");
            return;
        }
        const sheet = openSheet("Move out", `<p class="status-text">Checking what's owed…</p>`);
        let summary;
        try {
            const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/users/${encodeURIComponent(userId)}/move-out-settlement`);
            summary = payload?.data ?? {};
        }
        catch (error) {
            sheet.querySelector(".status-text").textContent =
                error instanceof Error ? error.message : "Could not load the move-out balance.";
            return;
        }
        if (!sheet.isConnected)
            return;
        const total = Math.max(0, Math.round(Number(summary.totalOutstandingKsh ?? 0)));
        const lines = [
            ["Rent owed", summary.rentOutstandingKsh],
            ["Utilities owed", summary.utilityOutstandingKsh],
            ["House charges", summary.roomChargesOutstandingKsh],
            ["Deposit used", summary.depositAppliedKsh],
            ["Deposit to refund", summary.depositRefundKsh]
        ].filter(([, value]) => Number(value ?? 0) > 0);
        const canWriteOff = role !== "caretaker";
        sheet.querySelector(".status-text")?.remove();
        sheet.insertAdjacentHTML("beforeend", `<form class="room-sheet-form" novalidate>
        <p class="room-sheet-lead">${escapeHtml(summary.resident?.fullName || room.residentName || "Tenant")} · House ${escapeHtml(houseNumber)}</p>
        <dl class="room-sheet-figures">
          ${lines.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(formatCurrency(value))}</dd></div>`).join("")}
          <div class="is-total"><dt>${total > 0 ? "Still owed" : "Account"}</dt><dd>${total > 0 ? escapeHtml(formatCurrency(total)) : "Clear"}</dd></div>
        </dl>
        ${total > 0 ? `
          <div class="room-sheet-choices" role="group" aria-label="What happens to what's owed">
            <label class="room-sheet-choice"><input type="radio" name="settlement" value="transfer_to_resident_debt" checked /> Keep as their debt</label>
            ${canWriteOff ? `<label class="room-sheet-choice"><input type="radio" name="settlement" value="write_off" /> Write it off</label>` : ""}
          </div>
          <button type="button" class="ghost-btn" data-pay-first>Record a payment first</button>` : ""}
        <label>Note (optional)<input name="note" type="text" maxlength="280" /></label>
        <label class="room-sheet-check"><input type="checkbox" name="goodbye" checked /> Send goodbye text</label>
        <p class="room-sheet-error hidden" data-sheet-error role="alert"></p>
        <div class="action-row"><button type="submit" class="btn-danger">Move out</button></div>
      </form>`);
        const form = sheet.querySelector("form");
        form.querySelector("[data-pay-first]")?.addEventListener("click", openRecordPayment);
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const data = new FormData(form);
            const action = total > 0 ? String(data.get("settlement") ?? "transfer_to_resident_debt") : "collect_before_move_out";
            const note = String(data.get("note") ?? "").trim() || undefined;
            const button = form.querySelector("button[type=submit]");
            button.disabled = true;
            sheetError(sheet, "");
            try {
                const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/users/${encodeURIComponent(userId)}/remove`, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                        confirmUserId: userId,
                        confirmationText: "REMOVE",
                        note,
                        settlementAction: action,
                        settlementReason: note,
                        confirmedOutstandingKsh: total,
                        sendGoodbye: data.get("goodbye") === "on"
                    })
                });
                closeSheet();
                const texted = payload?.data?.goodbyeSms === "sent" ? " Goodbye text sent." : "";
                say(`Moved out of house ${houseNumber}.${texted}`);
                await reload();
            }
            catch (error) {
                button.disabled = false;
                sheetError(sheet, error instanceof Error ? error.message : "Could not move the tenant out.");
            }
        });
    }
    const handlers = {
        "record-payment": openRecordPayment,
        "text-tenant": openTextTenant,
        promise: openPromise,
        "correct-balance": openCorrectBalance,
        "move-out": () => void openMoveOut()
    };
    actionsEl.addEventListener("click", (event) => {
        const button = event.target instanceof Element ? event.target.closest("[data-room-action]") : null;
        if (!button)
            return;
        handlers[button.dataset.roomAction]?.();
    });
    return {
        sync() {
            const { room, role } = house();
            const occupied = Boolean(room.hasActiveResident);
            actionsEl.hidden = false;
            actionsEl.querySelectorAll("[data-needs-resident]").forEach((button) => {
                button.hidden = !occupied;
            });
            const recordButton = actionsEl.querySelector('[data-room-action="record-payment"]');
            if (recordButton)
                recordButton.hidden = paymentTargets().length === 0;
            const ownerOnly = actionsEl.querySelectorAll("[data-owner-only]");
            ownerOnly.forEach((button) => {
                button.hidden = button.hidden || role === "caretaker";
            });
        }
    };
}
