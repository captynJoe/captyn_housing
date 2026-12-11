const KENYA_COUNTIES = [
    "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay",
    "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii",
    "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
    "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi",
    "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River",
    "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];
const STEP_KEYS = ["building", "houses", "charges", "rent", "utilities", "payments", "lease", "features", "messages", "done"];
const MAX_HOUSES = 1000;
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}
async function api(url, options = {}) {
    const response = await fetch(url, { credentials: "same-origin", ...options });
    if (response.status === 401) {
        window.location.assign("/landlord/login");
        throw new Error("Sign in again.");
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(payload.issues?.[0]?.message ?? payload.error ?? `Request failed (${response.status})`);
    }
    return payload;
}
const sendJson = (url, method, body) => api(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const numberOrNull = (value) => {
    const text = String(value ?? "").trim();
    if (!text)
        return null;
    const parsed = Number(text);
    return Number.isFinite(parsed) ? parsed : null;
};
const formatKsh = (value) => (value == null ? "-" : `KSh ${Number(value).toLocaleString("en-KE")}`);
export function generateHouseNumbers(draft) {
    if (draft.numbering === "custom") {
        return [...new Set(String(draft.custom ?? "").split(/[\s,;]+/).map((item) => item.trim().toUpperCase()).filter(Boolean))]
            .slice(0, MAX_HOUSES);
    }
    if (draft.numbering === "blocks") {
        const blocks = Math.min(26, Math.max(1, Math.round(Number(draft.blocks) || 1)));
        const perBlock = Math.min(200, Math.max(1, Math.round(Number(draft.perBlock) || 1)));
        const houses = [];
        for (let block = 0; block < blocks; block += 1) {
            for (let house = 1; house <= perBlock; house += 1) {
                houses.push(`${String.fromCharCode(65 + block)}${house}`);
            }
        }
        return houses.slice(0, MAX_HOUSES);
    }
    const count = Math.min(MAX_HOUSES, Math.max(1, Math.round(Number(draft.count) || 1)));
    return Array.from({ length: count }, (_, index) => String(index + 1));
}
function initialState(setup) {
    const config = setup?.configuration ?? {};
    const instructions = setup?.paymentInstructions ?? {};
    const rules = setup?.messageRules ?? {};
    const building = setup?.building ?? null;
    const has = (value, fallback) => (value == null ? fallback : value);
    const mode = config.utilityBillingMode && config.utilityBillingMode !== "disabled" ? config.utilityBillingMode : "metered";
    return {
        building,
        smsHeld: Boolean(setup?.smsHeld),
        draft: {
            name: building?.name ?? "",
            address: building?.address ?? "",
            county: building?.county ?? "Nairobi",
            numbering: "numbers",
            count: 10,
            blocks: 2,
            perBlock: 6,
            custom: ""
        },
        charges: {
            rent: has(config.rentEnabled, true),
            water: has(config.waterEnabled, true),
            electricity: has(config.electricityEnabled, false)
        },
        rent: {
            amount: config.defaultMonthlyRentKsh ?? "",
            dueDay: config.defaultRentDueDay ?? 5,
            windowDays: config.rentPaymentWindowDays ?? 5,
            lateFee: Boolean(config.lateRentPenaltyEnabled),
            lateAmount: config.lateRentPenaltyAmountKsh || 500,
            graceDays: config.rentGraceDays ?? 0
        },
        utilities: {
            mode,
            waterRate: config.defaultWaterRatePerUnitKsh ?? "",
            electricityRate: config.defaultElectricityRatePerUnitKsh ?? "",
            waterFixed: config.defaultWaterFixedChargeKsh ?? "",
            electricityFixed: config.defaultElectricityFixedChargeKsh ?? "",
            combined: config.defaultCombinedUtilityChargeKsh ?? "",
            readingDay: config.meterReadingDay ?? 1,
            includedWater: config.includedWaterUnits ?? "",
            visibleDays: config.utilityBalanceVisibleDays ?? 7
        },
        payments: {
            method: ["mpesa", "bank", "cash"].includes(instructions.primaryMethod) ? instructions.primaryMethod : "mpesa",
            business: instructions.mpesaBusinessNumber ?? "",
            accountRef: instructions.mpesaAccountReference ? "custom" : "house",
            accountCustom: instructions.mpesaAccountReference ?? "",
            accountName: instructions.mpesaAccountName ?? "",
            bankName: instructions.bankName ?? "",
            bankAccountName: instructions.bankAccountName ?? "",
            bankAccountNumber: instructions.bankAccountNumber ?? "",
            bankBranch: instructions.bankBranch ?? "",
            cashLocation: instructions.cashLocation ?? ""
        },
        lease: {
            document: setup?.leaseDocument ?? null,
            acknowledge: has(config.tenantAgreementsEnabled, true),
            uploading: false
        },
        features: {
            tenantApplications: has(config.tenantApplicationsEnabled, true),
            maintenance: has(config.maintenanceEnabled, true),
            incidents: has(config.incidentsEnabled, true),
            caretaker: has(config.caretakerEnabled, false),
            expenseTracking: has(config.expenditureTrackingEnabled, true),
            manualPosting: has(config.allowManualRentPosting, true)
        },
        messages: {
            paymentReceipts: has(rules.paymentReceiptsEnabled, true),
            rentReminders: has(rules.rentRemindersEnabled, true),
            utilityReminders: has(rules.utilityRemindersEnabled, true),
            overdueNotices: has(rules.overdueNoticesEnabled, true),
            lateFeeNotices: has(rules.lateFeeNoticesEnabled, false),
            meterReadingReceipts: has(rules.meterReadingReceiptsEnabled, false)
        }
    };
}
function getPath(state, path) {
    return path.split(".").reduce((value, key) => value?.[key], state);
}
function setPath(state, path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    keys.reduce((value, key) => value[key], state)[last] = value;
}
const tile = (state, path, value, title, detail = "") => {
    const pressed = value === undefined ? Boolean(getPath(state, path)) : getPath(state, path) === value;
    const attrs = value === undefined
        ? `data-toggle="${path}"`
        : `data-choose="${path}" data-value="${escapeHtml(value)}"`;
    return `<button type="button" class="bs-tile" ${attrs} aria-pressed="${pressed}">
    <span class="bs-tile-title">${escapeHtml(title)}</span>
    ${detail ? `<span class="bs-tile-detail">${escapeHtml(detail)}</span>` : ""}
  </button>`;
};
const field = (label, path, value, { type = "text", money = false, required = false, placeholder = "", inputmode = "", min = "", max = "" } = {}) => `
  <label class="bs-field">${escapeHtml(label)}
    <span class="${money ? "bs-money" : ""}">
      <input data-bind="${path}" type="${type}" value="${escapeHtml(value)}"
        ${required ? "required" : ""} ${placeholder ? `placeholder="${escapeHtml(placeholder)}"` : ""}
        ${inputmode ? `inputmode="${inputmode}"` : ""} ${min !== "" ? `min="${min}"` : ""} ${max !== "" ? `max="${max}"` : ""} />
    </span>
  </label>`;
const stepper = (path, value, min, max, suffix) => `
  <div class="bs-stepper" data-stepper="${path}" data-min="${min}" data-max="${max}">
    <button type="button" data-step-by="-1" aria-label="Less">−</button>
    <output>${escapeHtml(value)}${suffix ? ` ${escapeHtml(suffix)}` : ""}</output>
    <button type="button" data-step-by="1" aria-label="More">+</button>
  </div>`;
const dayGrid = (path, selected) => `
  <div class="bs-days" role="group">
    ${Array.from({ length: 31 }, (_, index) => index + 1)
    .map((day) => `<button type="button" class="bs-day" data-choose="${path}" data-value="${day}" data-type="number" aria-pressed="${Number(selected) === day}">${day}</button>`)
    .join("")}
  </div>`;
const liveNumber = (label, path, value, max) => `
  <label class="bs-field">${escapeHtml(label)}
    <input data-bind="${path}" data-live type="number" inputmode="numeric" min="1" max="${max}" step="1" value="${escapeHtml(value)}" required />
  </label>`;
function housePreview(houses) {
    const shown = houses.slice(0, 30).map((house) => `<span class="bs-chip">${escapeHtml(house)}</span>`).join("");
    const more = houses.length > 30 ? `<span class="bs-chip is-more">+${houses.length - 30} more</span>` : "";
    return `<div class="bs-chips">${shown}${more}</div>`;
}
const SCREENS = {
    building: (state) => `
    <h1 class="bs-title">What's your building called?</h1>
    <div class="bs-fields">
      ${field("Building name", "draft.name", state.draft.name, { required: true, placeholder: "Sunrise Apartments" })}
      ${field("Street or area", "draft.address", state.draft.address, { required: true, placeholder: "Ngong Road, Kilimani" })}
      <label class="bs-field">County
        <select data-bind="draft.county">
          ${KENYA_COUNTIES.map((county) => `<option ${county === state.draft.county ? "selected" : ""}>${escapeHtml(county)}</option>`).join("")}
        </select>
      </label>
    </div>`,
    houses: (state) => {
        if (state.building) {
            return `<h1 class="bs-title">${escapeHtml(state.building.houseNumbers.length)} houses</h1>
        ${housePreview(state.building.houseNumbers)}`;
        }
        const draft = state.draft;
        const houses = generateHouseNumbers(draft);
        return `
      <h1 class="bs-title">How are your houses numbered?</h1>
      <div class="bs-tiles">
        ${tile(state, "draft.numbering", "numbers", "1, 2, 3…")}
        ${tile(state, "draft.numbering", "blocks", "A1, A2, B1…")}
        ${tile(state, "draft.numbering", "custom", "I'll type them")}
      </div>
      ${draft.numbering === "numbers" ? `<div class="bs-fields" style="margin-top:18px">${liveNumber("How many houses?", "draft.count", draft.count, MAX_HOUSES)}</div>` : ""}
      ${draft.numbering === "blocks" ? `<div class="bs-fields" style="margin-top:18px">
        ${liveNumber("Blocks", "draft.blocks", draft.blocks, 26)}
        ${liveNumber("Houses in each block", "draft.perBlock", draft.perBlock, 200)}</div>` : ""}
      ${draft.numbering === "custom" ? `
        <label class="bs-field" style="margin-top:18px">House numbers
          <textarea data-bind="draft.custom" data-live placeholder="G1, G2, 1A, 1B">${escapeHtml(draft.custom)}</textarea>
        </label>` : ""}
      <div data-preview>${housePreview(houses)}</div>`;
    },
    charges: (state) => `
    <h1 class="bs-title">What do tenants pay you for?</h1>
    <div class="bs-tiles">
      ${tile(state, "charges.rent", undefined, "Rent")}
      ${tile(state, "charges.water", undefined, "Water")}
      ${tile(state, "charges.electricity", undefined, "Electricity")}
    </div>`,
    rent: (state) => `
    <h1 class="bs-title">Rent</h1>
    <div class="bs-fields">
      ${field("Usual monthly rent", "rent.amount", state.rent.amount, { type: "number", money: true, inputmode: "numeric", min: 0, placeholder: "12000" })}
    </div>
    <p class="bs-section-label">Rent is due on day</p>
    ${dayGrid("rent.dueDay", state.rent.dueDay)}
    <p class="bs-section-label">Days to pay</p>
    ${stepper("rent.windowDays", state.rent.windowDays, 1, 31, "days")}
    <p class="bs-section-label">Late fee</p>
    <div class="bs-tiles">
      ${tile(state, "rent.lateFee", false, "No late fee")}
      ${tile(state, "rent.lateFee", true, "Charge a late fee")}
    </div>
    ${state.rent.lateFee ? `
      <div class="bs-fields" style="margin-top:14px">
        ${field("Late fee", "rent.lateAmount", state.rent.lateAmount, { type: "number", money: true, inputmode: "numeric", min: 0 })}
      </div>
      <p class="bs-section-label">Extra days before the fee</p>
      ${stepper("rent.graceDays", state.rent.graceDays, 0, 31, "days")}` : ""}`,
    utilities: (state) => {
        const { utilities, charges } = state;
        const water = charges.water;
        const electricity = charges.electricity;
        return `
      <h1 class="bs-title">How do you charge utilities?</h1>
      <div class="bs-tiles">
        ${tile(state, "utilities.mode", "metered", "By meter reading", "Price per unit")}
        ${tile(state, "utilities.mode", "fixed_charge", "Same amount monthly", water && electricity ? "Each utility" : "")}
        ${water && electricity ? tile(state, "utilities.mode", "combined_charge", "One combined charge", "Water and electricity together") : ""}
      </div>
      <div class="bs-fields" style="margin-top:18px">
        ${utilities.mode === "metered" ? `
          ${water ? field("Water, per unit", "utilities.waterRate", utilities.waterRate, { type: "number", money: true, inputmode: "decimal", min: 0, placeholder: "150" }) : ""}
          ${electricity ? field("Electricity, per unit", "utilities.electricityRate", utilities.electricityRate, { type: "number", money: true, inputmode: "decimal", min: 0 }) : ""}
          ${water ? field("Free water units each month", "utilities.includedWater", utilities.includedWater, { type: "number", inputmode: "decimal", min: 0, placeholder: "0" }) : ""}` : ""}
        ${utilities.mode === "fixed_charge" ? `
          ${water ? field("Water each month", "utilities.waterFixed", utilities.waterFixed, { type: "number", money: true, inputmode: "numeric", min: 0 }) : ""}
          ${electricity ? field("Electricity each month", "utilities.electricityFixed", utilities.electricityFixed, { type: "number", money: true, inputmode: "numeric", min: 0 }) : ""}` : ""}
        ${utilities.mode === "combined_charge" ? field("Utilities each month", "utilities.combined", utilities.combined, { type: "number", money: true, inputmode: "numeric", min: 0 }) : ""}
      </div>
      ${utilities.mode === "metered" ? `<p class="bs-section-label">Meters are read on day</p>${dayGrid("utilities.readingDay", utilities.readingDay)}` : ""}
      <p class="bs-section-label">Show the bill before it's due</p>
      ${stepper("utilities.visibleDays", utilities.visibleDays, 0, 60, "days")}`;
    },
    payments: (state) => {
        const payments = state.payments;
        return `
      <h1 class="bs-title">How do tenants pay you?</h1>
      <div class="bs-tiles">
        ${tile(state, "payments.method", "mpesa", "M-PESA", "Paybill or Till")}
        ${tile(state, "payments.method", "bank", "Bank")}
        ${tile(state, "payments.method", "cash", "Cash")}
      </div>
      <div class="bs-fields" style="margin-top:18px">
        ${payments.method === "mpesa" ? `
          ${field("Paybill or Till number", "payments.business", payments.business, { inputmode: "numeric", required: true })}
          ${field("Name tenants will see", "payments.accountName", payments.accountName)}` : ""}
        ${payments.method === "bank" ? `
          ${field("Bank", "payments.bankName", payments.bankName, { required: true })}
          ${field("Account name", "payments.bankAccountName", payments.bankAccountName)}
          ${field("Account number", "payments.bankAccountNumber", payments.bankAccountNumber, { required: true })}
          ${field("Branch", "payments.bankBranch", payments.bankBranch)}` : ""}
        ${payments.method === "cash" ? field("Where tenants pay", "payments.cashLocation", payments.cashLocation, { required: true, placeholder: "Caretaker's office, ground floor" }) : ""}
      </div>
      ${payments.method === "mpesa" ? `
        <p class="bs-section-label">Account number tenants enter</p>
        <div class="bs-tiles">
          ${tile(state, "payments.accountRef", "house", "Their house number")}
          ${tile(state, "payments.accountRef", "custom", "Something else")}
        </div>
        ${payments.accountRef === "custom" ? `<div class="bs-fields" style="margin-top:14px">${field("Account number", "payments.accountCustom", payments.accountCustom, { required: true })}</div>` : ""}` : ""}`;
    },
    lease: (state) => {
        const documentName = state.lease.document?.documentFileName;
        return `
      <h1 class="bs-title">Your lease</h1>
      <label class="bs-drop" data-drop>
        <input type="file" accept="application/pdf,.pdf" data-lease-file />
        <strong>${state.lease.uploading ? "Uploading…" : documentName ? escapeHtml(documentName) : "Add the lease PDF"}</strong>
        <span class="bs-tile-detail">${documentName ? "Tap to replace" : "Tap or drop a file"}</span>
      </label>
      <p class="bs-section-label">Tenants confirm the lease in the app</p>
      <div class="bs-tiles">
        ${tile(state, "lease.acknowledge", true, "Yes")}
        ${tile(state, "lease.acknowledge", false, "No")}
      </div>`;
    },
    features: (state) => `
    <h1 class="bs-title">What should your building have?</h1>
    <div class="bs-tiles">
      ${tile(state, "features.tenantApplications", undefined, "Tenants sign up themselves")}
      ${tile(state, "features.maintenance", undefined, "Repair requests")}
      ${tile(state, "features.incidents", undefined, "Security reports")}
      ${tile(state, "features.caretaker", undefined, "Caretaker access")}
      ${tile(state, "features.expenseTracking", undefined, "Expense tracking")}
      ${tile(state, "features.manualPosting", undefined, "Record cash payments by hand")}
    </div>`,
    messages: (state) => `
    <h1 class="bs-title">Which texts should tenants get?</h1>
    <div class="bs-tiles">
      ${tile(state, "messages.paymentReceipts", undefined, "Payment receipts")}
      ${state.charges.rent ? tile(state, "messages.rentReminders", undefined, "Rent reminders") : ""}
      ${state.charges.water || state.charges.electricity ? tile(state, "messages.utilityReminders", undefined, "Utility reminders") : ""}
      ${tile(state, "messages.overdueNotices", undefined, "Overdue notices")}
      ${state.charges.rent && state.rent.lateFee ? tile(state, "messages.lateFeeNotices", undefined, "Late fee notices") : ""}
      ${state.utilities.mode === "metered" && (state.charges.water || state.charges.electricity) ? tile(state, "messages.meterReadingReceipts", undefined, "Meter reading receipts") : ""}
    </div>
    ${state.smsHeld ? `<p class="bs-note">Texts start once your account is confirmed.</p>` : ""}`,
    done: (state) => {
        const rows = [
            ["Building", state.building?.name],
            ["Houses", state.building?.houseNumbers?.length],
            ["Tenants pay for", ["Rent", "Water", "Electricity"].filter((_, index) => [state.charges.rent, state.charges.water, state.charges.electricity][index]).join(", ") || "Nothing yet"],
            ...(state.charges.rent ? [["Rent", `${formatKsh(numberOrNull(state.rent.amount))}, due day ${state.rent.dueDay}`]] : []),
            ["Payments", { mpesa: `M-PESA ${state.payments.business}`, bank: state.payments.bankName || "Bank", cash: "Cash" }[state.payments.method]],
            ["Lease", state.lease.document?.documentFileName ?? "Not added"]
        ];
        return `
      <h1 class="bs-title">You're all set</h1>
      <dl class="bs-summary">
        ${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value ?? "-")}</dd></div>`).join("")}
      </dl>`;
    }
};
function saveConfiguration(state, body) {
    return sendJson(`/api/landlord/buildings/${encodeURIComponent(state.building.id)}/configuration`, "PATCH", {
        ...body,
        acknowledgeImpact: true
    });
}
const SAVERS = {
    async building(state) {
        const { name, address, county } = state.draft;
        if (!name.trim() || !address.trim())
            throw new Error("Add the building name and area.");
        if (state.building) {
            const changed = name !== state.building.name || address !== state.building.address || county !== state.building.county;
            if (changed) {
                await sendJson(`/api/landlord/buildings/${encodeURIComponent(state.building.id)}`, "PATCH", { name, address, county });
                Object.assign(state.building, { name, address, county });
            }
        }
    },
    async houses(state) {
        if (state.building)
            return;
        const houseNumbers = generateHouseNumbers(state.draft);
        if (houseNumbers.length === 0)
            throw new Error("Add at least one house.");
        const payload = await sendJson("/api/landlord/setup/buildings", "POST", {
            name: state.draft.name.trim(),
            address: state.draft.address.trim(),
            county: state.draft.county,
            houseNumbers
        });
        state.building = payload.data;
    },
    async charges(state) {
        const { rent, water, electricity } = state.charges;
        await saveConfiguration(state, {
            rentEnabled: rent,
            waterEnabled: water,
            electricityEnabled: electricity,
            ...(!water && !electricity ? { utilityBillingMode: "disabled" } : {})
        });
    },
    async rent(state) {
        const amount = numberOrNull(state.rent.amount);
        await saveConfiguration(state, {
            defaultMonthlyRentKsh: amount == null ? null : Math.round(amount),
            defaultRentDueDay: Number(state.rent.dueDay),
            rentPaymentWindowDays: Number(state.rent.windowDays),
            lateRentPenaltyEnabled: state.rent.lateFee,
            lateRentPenaltyAmountKsh: state.rent.lateFee ? Math.round(numberOrNull(state.rent.lateAmount) ?? 0) : 0,
            rentGraceDays: state.rent.lateFee ? Number(state.rent.graceDays) : 0
        });
    },
    async utilities(state) {
        const u = state.utilities;
        const water = state.charges.water;
        const electricity = state.charges.electricity;
        const mode = u.mode === "combined_charge" && !(water && electricity) ? "fixed_charge" : u.mode;
        await saveConfiguration(state, {
            utilityBillingMode: mode,
            utilityBalanceVisibleDays: Number(u.visibleDays),
            ...(mode === "metered"
                ? {
                    defaultWaterRatePerUnitKsh: water ? numberOrNull(u.waterRate) : null,
                    defaultElectricityRatePerUnitKsh: electricity ? numberOrNull(u.electricityRate) : null,
                    includedWaterUnits: water ? numberOrNull(u.includedWater) : null,
                    meterReadingDay: Number(u.readingDay)
                }
                : {}),
            ...(mode === "fixed_charge"
                ? {
                    defaultWaterFixedChargeKsh: water ? numberOrNull(u.waterFixed) : null,
                    defaultElectricityFixedChargeKsh: electricity ? numberOrNull(u.electricityFixed) : null
                }
                : {}),
            ...(mode === "combined_charge"
                ? { defaultCombinedUtilityChargeKsh: Math.round(numberOrNull(u.combined) ?? 0) }
                : {})
        });
    },
    async payments(state) {
        const p = state.payments;
        if (p.method === "mpesa" && !p.business.trim())
            throw new Error("Add your Paybill or Till number.");
        if (p.method === "mpesa" && p.accountRef === "custom" && !p.accountCustom.trim())
            throw new Error("Add the account number tenants enter.");
        if (p.method === "bank" && (!p.bankName.trim() || !p.bankAccountNumber.trim()))
            throw new Error("Add the bank and account number.");
        if (p.method === "cash" && !p.cashLocation.trim())
            throw new Error("Say where tenants pay.");
        await sendJson(`/api/landlord/payment-instructions/${encodeURIComponent(state.building.id)}`, "PATCH", {
            primaryMethod: p.method,
            mpesaBusinessNumber: p.business.trim(),
            mpesaAccountReference: p.accountRef === "custom" ? p.accountCustom.trim() : "",
            mpesaAccountName: p.accountName.trim(),
            bankName: p.bankName.trim(),
            bankAccountName: p.bankAccountName.trim(),
            bankAccountNumber: p.bankAccountNumber.trim(),
            bankBranch: p.bankBranch.trim(),
            cashLocation: p.cashLocation.trim()
        });
    },
    async lease(state) {
        if (state.lease.uploading)
            throw new Error("Wait for the lease to finish uploading.");
        await saveConfiguration(state, { tenantAgreementsEnabled: state.lease.acknowledge });
    },
    async features(state) {
        const f = state.features;
        await saveConfiguration(state, {
            tenantApplicationsEnabled: f.tenantApplications,
            maintenanceEnabled: f.maintenance,
            incidentsEnabled: f.incidents,
            caretakerEnabled: f.caretaker,
            expenditureTrackingEnabled: f.expenseTracking,
            allowManualRentPosting: f.manualPosting,
            allowManualUtilityPosting: f.manualPosting
        });
    },
    async messages(state) {
        const m = state.messages;
        const rentOn = state.charges.rent;
        const utilitiesOn = state.charges.water || state.charges.electricity;
        const rules = {
            paymentReceiptsEnabled: m.paymentReceipts,
            rentRemindersEnabled: rentOn && m.rentReminders,
            utilityRemindersEnabled: utilitiesOn && m.utilityReminders,
            overdueNoticesEnabled: m.overdueNotices,
            lateFeeNoticesEnabled: rentOn && state.rent.lateFee && m.lateFeeNotices,
            meterReadingReceiptsEnabled: utilitiesOn && state.utilities.mode === "metered" && m.meterReadingReceipts
        };
        await sendJson("/api/landlord/messages/rules", "PATCH", {
            buildingId: state.building.id,
            automaticSmsEnabled: Object.values(rules).some(Boolean),
            ...rules
        });
    }
};
export function startBuildingSetup(setup = null) {
    const state = initialState(setup);
    const isSkipped = (key) => (key === "rent" && !state.charges.rent) ||
        (key === "utilities" && !state.charges.water && !state.charges.electricity);
    const visibleSteps = () => STEP_KEYS.filter((key) => !isSkipped(key));
    let current = setup?.building && STEP_KEYS.includes(setup.step) ? setup.step : "building";
    let error = "";
    let busy = false;
    const root = document.createElement("div");
    root.className = "bs-shell";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Set up your building");
    document.body.append(root);
    document.body.classList.add("bs-active");
    function render({ direction = "" } = {}) {
        if (isSkipped(current))
            current = "charges";
        const steps = visibleSteps();
        const index = steps.indexOf(current);
        const first = index === 0;
        const last = current === "done";
        const nextLabel = last ? "Open my dashboard" : current === "houses" && !state.building ? "Create building" : "Next";
        root.innerHTML = `
      <div class="bs-top">
        <div class="bs-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${index + 1}">
          <div class="bs-progress-fill" style="width:${((index + 1) / steps.length) * 100}%"></div>
        </div>
        <span class="bs-count">${index + 1} of ${steps.length}</span>
      </div>
      <main class="bs-main">
        <form class="bs-step ${direction === "back" ? "is-back" : ""}" ${direction ? "" : 'style="animation:none"'} novalidate>
          ${SCREENS[current](state)}
          ${error ? `<p class="bs-error" role="alert">${escapeHtml(error)}</p>` : ""}
        </form>
      </main>
      <div class="bs-actions">
        ${first ? "" : `<button type="button" class="bs-back" data-nav="back">Back</button>`}
        ${current === "lease" && !state.lease.document ? `<button type="button" class="bs-skip" data-nav="next">Later</button>` : ""}
        <button type="button" class="bs-next" data-nav="next" ${busy ? "disabled" : ""}>${busy ? "Saving…" : nextLabel}</button>
      </div>`;
        if (direction)
            root.scrollTop = 0;
    }
    async function goNext() {
        if (busy)
            return;
        const form = root.querySelector("form");
        if (form && !form.reportValidity())
            return;
        busy = true;
        error = "";
        render();
        try {
            if (current === "done") {
                await sendJson(`/api/landlord/buildings/${encodeURIComponent(state.building.id)}/setup`, "PUT", { complete: true });
                window.location.assign("/landlord");
                return;
            }
            await SAVERS[current]?.(state);
            const steps = visibleSteps();
            const next = steps[steps.indexOf(current) + 1] ?? "done";
            if (state.building) {
                await sendJson(`/api/landlord/buildings/${encodeURIComponent(state.building.id)}/setup`, "PUT", { step: next });
            }
            current = next;
            busy = false;
            render({ direction: "forward" });
        }
        catch (caught) {
            busy = false;
            error = caught instanceof Error ? caught.message : "Something went wrong.";
            render();
        }
    }
    function goBack() {
        const steps = visibleSteps();
        const index = steps.indexOf(current);
        if (index <= 0 || busy)
            return;
        current = steps[index - 1];
        error = "";
        render({ direction: "back" });
    }
    async function uploadLease(file) {
        if (!file || !state.building)
            return;
        if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
            error = "The lease must be a PDF.";
            render();
            return;
        }
        state.lease.uploading = true;
        error = "";
        render();
        try {
            const body = new FormData();
            body.append("file", file);
            const payload = await api(`/api/landlord/buildings/${encodeURIComponent(state.building.id)}/lease-document`, { method: "PUT", body });
            state.lease.document = {
                documentFileName: payload.data?.agreementPolicy?.documentFileName ?? file.name
            };
        }
        catch (caught) {
            error = caught instanceof Error ? caught.message : "Upload failed.";
        }
        finally {
            state.lease.uploading = false;
            render();
        }
    }
    root.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const nav = target?.closest("[data-nav]");
        if (nav) {
            if (nav.dataset.nav === "back")
                goBack();
            else
                void goNext();
            return;
        }
        const toggle = target?.closest("[data-toggle]");
        if (toggle) {
            setPath(state, toggle.dataset.toggle, !getPath(state, toggle.dataset.toggle));
            render();
            return;
        }
        const choose = target?.closest("[data-choose]");
        if (choose) {
            const raw = choose.dataset.value;
            const value = choose.dataset.type === "number" ? Number(raw) : raw === "true" ? true : raw === "false" ? false : raw;
            setPath(state, choose.dataset.choose, value);
            render();
            return;
        }
        const stepButton = target?.closest("[data-step-by]");
        if (stepButton) {
            const wrap = stepButton.closest("[data-stepper]");
            const path = wrap.dataset.stepper;
            const next = Math.min(Number(wrap.dataset.max), Math.max(Number(wrap.dataset.min), Number(getPath(state, path)) + Number(stepButton.dataset.stepBy)));
            setPath(state, path, next);
            render();
        }
    });
    root.addEventListener("input", (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement))
            return;
        if (input.dataset.bind) {
            setPath(state, input.dataset.bind, input.value);
            if (input.hasAttribute("data-live")) {
                const preview = root.querySelector("[data-preview]");
                if (preview)
                    preview.innerHTML = housePreview(generateHouseNumbers(state.draft));
            }
        }
    });
    root.addEventListener("change", (event) => {
        const input = event.target;
        if (input instanceof HTMLInputElement && input.hasAttribute("data-lease-file")) {
            void uploadLease(input.files?.[0]);
        }
    });
    root.addEventListener("dragover", (event) => {
        const drop = event.target instanceof Element ? event.target.closest("[data-drop]") : null;
        if (!drop)
            return;
        event.preventDefault();
        drop.classList.add("is-over");
    });
    root.addEventListener("dragleave", (event) => {
        const drop = event.target instanceof Element ? event.target.closest("[data-drop]") : null;
        drop?.classList.remove("is-over");
    });
    root.addEventListener("drop", (event) => {
        const drop = event.target instanceof Element ? event.target.closest("[data-drop]") : null;
        if (!drop)
            return;
        event.preventDefault();
        void uploadLease(event.dataTransfer?.files?.[0]);
    });
    root.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
            event.preventDefault();
            void goNext();
        }
    });
    render({ direction: "forward" });
}
export async function loadBuildingSetupStatus() {
    try {
        const payload = await api("/api/landlord/setup", { cache: "no-store" });
        return payload.data ?? null;
    }
    catch (_error) {
        return null;
    }
}
