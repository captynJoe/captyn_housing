import { applyDocumentBranding, getLandlordPortalTitle, getLandlordShellBrand } from "./portal-branding.js?v=45c0f73cd0";
import { notifyError, notifyStatus } from "./notifications.js?v=62acc56b74";
import { askHouseBalanceDecision } from "./choice-dialog.js?v=51d74556a7";
import { initRoomActions } from "./room-actions.js?v=9837dd443c";
import { createUploadedImageGallery, renderSelectedImagePreviews, uploadImageFiles, validateImageFiles } from "./media-upload.js?v=549f6d7675";
const roomAccountTagEl = document.getElementById("room-account-tag");
const roomAccountTitleEl = document.getElementById("room-account-title");
const roomAccountSubtitleEl = document.getElementById("room-account-subtitle");
const roomAccountStatusEl = document.getElementById("room-account-status");
const roomAccountErrorEl = document.getElementById("room-account-error");
const roomAccountRefreshBtnEl = document.getElementById("room-account-refresh-btn");
const roomAccountLogoutBtnEl = document.getElementById("room-account-logout-btn");
const metricOccupancyEl = document.getElementById("room-metric-occupancy");
const metricBillingModeEl = document.getElementById("room-metric-billing-mode");
const metricOutstandingEl = document.getElementById("room-metric-outstanding");
const metricProjectedEl = document.getElementById("room-metric-projected");
const metricCurrentUtilityEl = document.getElementById("room-metric-current-utility");
const metricChargesEl = document.getElementById("room-metric-charges");
const metricPaidEl = document.getElementById("room-metric-paid");
const metricNextDueEl = document.getElementById("room-metric-next-due");
const roomChargeSourceEl = document.getElementById("room-charge-source");
const roomVisibleThroughEl = document.getElementById("room-visible-through");
const roomChargeCustomEl = document.getElementById("room-charge-custom");
const roomChargeMonthEl = document.getElementById("room-charge-month");
const roomChargeBuildingDefaultEl = document.getElementById("room-charge-building-default");
const roomChargeFixedEl = document.getElementById("room-charge-fixed");
const roomChargeNoteEl = document.getElementById("room-charge-note");
const roomProfileGridEl = document.getElementById("room-profile-grid");
const roomAnomaliesEl = document.getElementById("room-anomalies");
const roomBillsBodyEl = document.getElementById("room-bills-body");
const roomRentPaymentsBodyEl = document.getElementById("room-rent-payments-body");
const roomPaymentsBodyEl = document.getElementById("room-payments-body");
const roomChargesBodyEl = document.getElementById("room-charges-body");
const roomIssuesEl = document.getElementById("room-issues");
const roomAuditEventsEl = document.getElementById("room-audit-events");
const roomBillingHoldFormEl = document.getElementById("room-billing-hold-form");
const roomBillingHoldScopeEl = document.getElementById("room-billing-hold-scope");
const roomBillingHoldUtilityWrapEl = document.getElementById("room-billing-hold-utility-wrap");
const roomBillingHoldUtilityEl = document.getElementById("room-billing-hold-utility");
const roomBillingHoldStartEl = document.getElementById("room-billing-hold-start");
const roomBillingHoldEndEl = document.getElementById("room-billing-hold-end");
const roomBillingHoldReasonEl = document.getElementById("room-billing-hold-reason");
const roomBillingHoldUntilResumedEl = document.getElementById("room-billing-hold-until-resumed");
const OPEN_ENDED_BILLING_MONTH = "2099-12";
const roomBillingHoldSubmitEl = document.getElementById("room-billing-hold-submit");
const roomBillingHoldsEl = document.getElementById("room-billing-holds");
const roomManagementStatusEl = document.getElementById("room-management-status");
const roomResidentPhoneFormEl = document.getElementById("room-resident-phone-form");
const roomResidentPhoneStatusEl = document.getElementById("room-resident-phone-status");
const roomResidentPhoneSubmitEl = document.getElementById("room-resident-phone-submit");
const roomMoveOutNoticeFormEl = document.getElementById("room-move-out-notice-form");
const roomMoveOutNoticeStatusEl = document.getElementById("room-move-out-notice-status");
const roomMoveOutNoticeSubmitEl = document.getElementById("room-move-out-notice-submit");
const roomMoveOutNoticesListEl = document.getElementById("room-move-out-notices-list");
const roomPaymentDayFormEl = document.getElementById("room-payment-day-form");
const roomPaymentDayStatusEl = document.getElementById("room-payment-day-status");
const roomPaymentDaySubmitEl = document.getElementById("room-payment-day-submit");
const roomAgreementFormEl = document.getElementById("room-agreement-form");
const roomAgreementStateEl = document.getElementById("room-agreement-state");
const roomAgreementSubmitEl = document.getElementById("room-agreement-submit");
const roomRentSetupFormEl = document.getElementById("room-rent-setup-form");
const roomRentSetupStateEl = document.getElementById("room-rent-setup-state");
const roomRentSetupSubmitEl = document.getElementById("room-rent-setup-submit");
const roomPaymentArrangementFormEl = document.getElementById("room-payment-arrangement-form");
const roomBalanceAdjustmentFormEl = document.getElementById("room-balance-adjustment-form");
const roomBalanceAdjustmentSubmitEl = document.getElementById("room-balance-adjustment-submit");
const roomOpenRentHistoryBtnEl = document.getElementById("room-open-rent-history");
const roomBillingHistoryDetailsEl = document.getElementById("room-billing-history");
const roomRentSetupCorrectionLinkEl = document.getElementById("room-rent-setup-correction-link");
const roomRentPaymentsSectionEl = document.getElementById("room-rent-payments-section");
const roomPaymentArrangementStateEl = document.getElementById("room-payment-arrangement-state");
const roomPaymentArrangementSummaryEl = document.getElementById("room-payment-arrangement-summary");
const roomPaymentArrangementSubmitEl = document.getElementById("room-payment-arrangement-submit");
const roomRentDueDayDefaultActionEl = document.getElementById("room-rent-due-day-default-action");
const roomIdentityDocumentEl = document.getElementById("room-identity-document");
const roomIdentityDocumentPreviewEl = document.getElementById("room-identity-document-preview");
const roomBalanceConfirmBackdropEl = document.getElementById("room-balance-confirm-backdrop");
const roomBalanceConfirmModalEl = document.getElementById("room-balance-confirm-modal");
const roomBalanceConfirmMessageEl = document.getElementById("room-balance-confirm-message");
const roomBalanceConfirmValuesEl = document.getElementById("room-balance-confirm-values");
const roomBalanceConfirmCancelEl = document.getElementById("room-balance-confirm-cancel");
const roomBalanceConfirmApplyEl = document.getElementById("room-balance-confirm-apply");
const state = {
    buildingId: "",
    houseNumber: "",
    role: "-",
    loading: false,
    formSaving: false,
    data: null,
    moveOutNotices: [],
    balanceConfirmResolve: null,
    balanceConfirmPreviousFocus: null
};
const roomActions = initRoomActions({
    getState: () => state,
    requestJson,
    reload: () => loadRoomAccount(),
    setStatus: (message) => setStatus(message),
    escapeHtml,
    formatCurrency
});
function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
function requestJson(url, options = {}) {
    return fetch(url, {
        ...options,
        credentials: "same-origin"
    }).then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
            const issueMessage = payload.issues?.[0]?.message;
            const error = new Error(issueMessage ?? payload.error ?? `Request failed (${response.status})`);
            error.status = response.status;
            error.payload = payload;
            throw error;
        }
        return payload;
    });
}
function isGenericRouteNotFound(error) {
    return (error?.status === 404 &&
        /request failed \(404\)|api route not found|cannot (post|delete)/i.test(String(error?.message ?? "")));
}
function redirectToLogin() {
    window.location.href = "/landlord/login";
}
function normalizeHouse(value) {
    return String(value ?? "").trim().toUpperCase();
}
function formatRoleLabel(value) {
    const normalized = String(value ?? "").trim();
    if (!normalized) {
        return "landlord";
    }
    return normalized.replaceAll("_", " ");
}
function formatCurrency(value) {
    return `KSh ${Number(value ?? 0).toLocaleString("en-US")}`;
}
function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "-";
    }
    return new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}
function formatDateOnly(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "-";
    }
    const date = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
        return "-";
    }
    return new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium"
    }).format(date);
}
function toDateInputValue(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return raw;
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
        return "";
    }
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
function dateInputToIso(value) {
    const normalized = toDateInputValue(value);
    return normalized ? `${normalized}T00:00:00.000Z` : "";
}
function numberToInputString(value) {
    const number = Number(value);
    return Number.isFinite(number) ? String(Math.max(0, Math.round(number))) : "";
}
function optionalNumberToInputString(value) {
    if (value == null || value === "") {
        return "";
    }
    return numberToInputString(value);
}
function toOptionalNumber(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return undefined;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : undefined;
}
function setFormFieldPlaceholder(form, name, value) {
    const field = form?.elements?.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.placeholder = String(value ?? "");
    }
}
function closeBalanceConfirmModal(result) {
    roomBalanceConfirmBackdropEl?.classList.add("hidden");
    roomBalanceConfirmModalEl?.classList.add("hidden");
    document.body.classList.remove("room-confirm-open");
    const resolver = state.balanceConfirmResolve;
    state.balanceConfirmResolve = null;
    if (typeof resolver === "function") {
        resolver(Boolean(result));
    }
    const previousFocus = state.balanceConfirmPreviousFocus;
    state.balanceConfirmPreviousFocus = null;
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
    }
}
function mountBalanceConfirmModal() {
    if (!document.body) {
        return;
    }
    if (roomBalanceConfirmBackdropEl instanceof HTMLElement) {
        document.body.append(roomBalanceConfirmBackdropEl);
    }
    if (roomBalanceConfirmModalEl instanceof HTMLElement) {
        roomBalanceConfirmModalEl.setAttribute("tabindex", "-1");
        document.body.append(roomBalanceConfirmModalEl);
    }
}
function confirmBalanceAdjustment({ currentBalanceKsh, nextBalanceKsh, targetLabel }) {
    const fallbackMessage = `Update current balance for ${targetLabel} from ${formatCurrency(currentBalanceKsh)} to ${formatCurrency(nextBalanceKsh)}? This will immediately update the rent ledger.`;
    if (!(roomBalanceConfirmModalEl instanceof HTMLElement) ||
        !(roomBalanceConfirmBackdropEl instanceof HTMLElement) ||
        !(roomBalanceConfirmApplyEl instanceof HTMLButtonElement)) {
        return Promise.resolve(window.confirm(fallbackMessage));
    }
    if (state.balanceConfirmResolve) {
        closeBalanceConfirmModal(false);
    }
    return new Promise((resolve) => {
        mountBalanceConfirmModal();
        state.balanceConfirmResolve = resolve;
        state.balanceConfirmPreviousFocus =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (roomBalanceConfirmMessageEl instanceof HTMLElement) {
            roomBalanceConfirmMessageEl.textContent =
                `You are about to modify the current tenant balance for ${targetLabel}. ` +
                    "This updates the rent ledger immediately and changes the balance visible to the resident.";
        }
        if (roomBalanceConfirmValuesEl instanceof HTMLElement) {
            roomBalanceConfirmValuesEl.replaceChildren();
            [
                ["Current balance", formatCurrency(currentBalanceKsh)],
                ["New balance", formatCurrency(nextBalanceKsh)]
            ].forEach(([label, value]) => {
                const item = document.createElement("div");
                const labelEl = document.createElement("span");
                const valueEl = document.createElement("strong");
                labelEl.textContent = label;
                valueEl.textContent = value;
                item.append(labelEl, valueEl);
                roomBalanceConfirmValuesEl.append(item);
            });
        }
        document.body.classList.add("room-confirm-open");
        roomBalanceConfirmBackdropEl.classList.remove("hidden");
        roomBalanceConfirmModalEl.classList.remove("hidden");
        requestAnimationFrame(() => {
            roomBalanceConfirmApplyEl.focus({ preventScroll: true });
        });
    });
}
function formatDueDayLabel(value) {
    const day = toOptionalNumber(value);
    return day == null ? "" : `Day ${day}`;
}
function formatGraceDaysLabel(value) {
    const days = toOptionalNumber(value);
    if (days == null) {
        return "";
    }
    return `${days} day${days === 1 ? "" : "s"}`;
}
function formatRoomDefaultPlaceholder(value, formatter) {
    if (value == null || value === "") {
        return "Set";
    }
    return `Default: ${formatter(value)}`;
}
function getBuildingRentSetupUrl() {
    const params = new URLSearchParams({
        rentSetup: "1",
        buildingId: state.buildingId
    });
    return `/landlord?${params.toString()}`;
}
function syncRentDueDayDefaultAction(room) {
    if (!(roomRentDueDayDefaultActionEl instanceof HTMLButtonElement)) {
        return;
    }
    const buildingDefaultDay = toOptionalNumber(room?.buildingDefaultRentDueDay);
    const roomDefaultDay = toOptionalNumber(room?.roomDefaultRentDueDay ?? room?.roomDefaultDueDay);
    const hasDefaultLink = Boolean(state.buildingId);
    const canOpenDefault = hasDefaultLink && canEditRentSetup();
    roomRentDueDayDefaultActionEl.classList.toggle("hidden", !hasDefaultLink);
    roomRentDueDayDefaultActionEl.disabled = !canOpenDefault || state.formSaving;
    if (buildingDefaultDay != null) {
        roomRentDueDayDefaultActionEl.textContent = `Building default: ${formatDueDayLabel(buildingDefaultDay)}`;
        roomRentDueDayDefaultActionEl.title =
            roomDefaultDay == null
                ? "This house is using the building default. Click to edit the building rent setup."
                : "Click to edit the building rent setup.";
        return;
    }
    roomRentDueDayDefaultActionEl.textContent = "Set building default";
    roomRentDueDayDefaultActionEl.title =
        "Open the rent setup sheet to set the default due day for this building.";
}
function setManagementStatus(message) {
    if (roomManagementStatusEl instanceof HTMLElement) {
        roomManagementStatusEl.textContent = message;
    }
}
function setPillText(element, message) {
    if (element instanceof HTMLElement) {
        element.textContent = message;
    }
}
function setFormControlsEnabled(form, enabled) {
    if (!(form instanceof HTMLFormElement)) {
        return;
    }
    form
        .querySelectorAll("input, select, textarea, button")
        .forEach((element) => {
        if (element instanceof HTMLInputElement ||
            element instanceof HTMLSelectElement ||
            element instanceof HTMLTextAreaElement ||
            element instanceof HTMLButtonElement) {
            element.disabled = !enabled;
        }
    });
}
function setFormFieldValue(form, name, value) {
    const field = form?.elements?.namedItem(name);
    if (field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement) {
        field.value = String(value ?? "");
    }
}
function getFormFieldValue(form, name) {
    const field = form?.elements?.namedItem(name);
    if (field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement) {
        return String(field.value ?? "").trim();
    }
    return "";
}
function toBillingMonth(value) {
    const raw = String(value ?? "").trim();
    if (/^\d{4}-\d{2}$/.test(raw)) {
        return raw;
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return "";
    }
    return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}`;
}
function formatBillingMonth(value) {
    const normalized = toBillingMonth(value);
    if (!normalized) {
        return "-";
    }
    const date = new Date(`${normalized}-01T00:00:00`);
    if (Number.isNaN(date.getTime())) {
        return normalized;
    }
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "numeric"
    }).format(date);
}
function utilityTypeLabel(value) {
    const normalized = String(value ?? "").trim().toLowerCase();
    if (normalized === "water") {
        return "Water";
    }
    if (normalized === "electricity") {
        return "Electricity";
    }
    return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : "Utility";
}
function formatPaymentProvider(value) {
    const normalized = String(value ?? "").trim().toLowerCase();
    if (!normalized) {
        return "Unknown";
    }
    if (normalized === "mpesa") {
        return "M-PESA";
    }
    if (normalized === "deposit_credit") {
        return "Deposit credit";
    }
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}
function formatAuditActionLabel(value) {
    switch (String(value ?? "").trim()) {
        case "rent.payment.recorded":
            return "Rent payment recorded";
        case "rent.payment.edited":
            return "Rent payment edited";
        case "rent.payment.unrecorded":
            return "Rent payment unrecorded";
        case "utility.payment.recorded":
            return "Utility payment recorded";
        case "utility.payment.edited":
            return "Utility payment edited";
        case "utility.payment.unrecorded":
            return "Utility payment unrecorded";
        case "resident.removed":
            return "Resident removed";
        case "resident.balance.writeoff":
            return "Balance written off";
        case "deposit.settlement.recorded":
            return "Deposit settlement recorded";
        case "deposit.refund.recorded":
            return "Deposit refund recorded";
        case "rent.current_month_paid.updated":
            return "Paid this month updated";
        case "resident.debt.transferred":
            return "Debt transferred";
        case "room.removed":
            return "House removed";
        case "billing.hold.created":
            return "Billing hold added";
        case "billing.hold.canceled":
            return "Billing hold resumed";
        default:
            return String(value ?? "").replaceAll(".", " ") || "Account activity";
    }
}
function formatAuditActor(actor) {
    const name = String(actor?.name ?? "").trim();
    const role = String(actor?.role ?? "").trim();
    if (name && role) {
        return `${name} • ${formatRoleLabel(role)}`;
    }
    return name || formatRoleLabel(role) || "System";
}
function formatExpenditureCategory(value) {
    switch (String(value ?? "").trim()) {
        case "maintenance":
            return "Maintenance";
        case "utilities":
            return "Utilities";
        case "cleaning":
            return "Cleaning";
        case "security":
            return "Security";
        case "supplies":
            return "Supplies";
        case "staff":
            return "Staff";
        default:
            return "Other";
    }
}
function currentBillingMonth() {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}
function shiftBillingMonth(value, offset) {
    const normalized = toBillingMonth(value);
    if (!normalized) {
        return "";
    }
    const [yearRaw, monthRaw] = normalized.split("-");
    const shifted = new Date(Date.UTC(Number(yearRaw), Number(monthRaw) - 1 + offset, 1));
    if (Number.isNaN(shifted.getTime())) {
        return "";
    }
    return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}
function monthKeyFromValue(value) {
    const raw = String(value ?? "").trim();
    if (/^\d{4}-\d{2}$/.test(raw)) {
        return raw;
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return "";
    }
    return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}`;
}
function formatUtilityPaymentCoverage(payment) {
    const coveredMonths = Array.isArray(payment?.allocations)
        ? [...new Set(payment.allocations
                .map((item) => String(item?.bill?.billingMonth ?? item?.event?.billingMonth ?? "").trim())
                .filter(Boolean))]
        : [];
    if (coveredMonths.length > 0) {
        return coveredMonths.map((item) => formatBillingMonth(item)).join(", ");
    }
    const fallback = String(payment?.billingMonth ?? "").trim();
    return fallback ? formatBillingMonth(fallback) : "-";
}
function canUnrecordPayments() {
    return String(state.role ?? "").trim() !== "caretaker";
}
function canEditPayment(payment) {
    if (!canUnrecordPayments()) {
        return false;
    }
    const paymentId = String(payment?.id ?? "").trim();
    const provider = String(payment?.provider ?? "").trim().toLowerCase();
    const source = String(payment?.source ?? "").trim().toLowerCase();
    return Boolean(paymentId && source === "manual" && provider && provider !== "mpesa");
}
function renderPaymentActionButtons(actionPrefix, payment, extraAttributes = {}) {
    const paymentId = String(payment?.id ?? "").trim();
    const provider = String(payment?.provider ?? "").trim().toLowerCase();
    const source = String(payment?.source ?? "").trim().toLowerCase();
    const editable = canEditPayment(payment);
    const deletable = canUnrecordPayments() && paymentId && (provider === "cash" || source === "manual");
    if (!editable && !deletable) {
        return "-";
    }
    const extra = Object.entries(extraAttributes)
        .map(([key, value]) => `data-${key}="${escapeHtml(value)}"`)
        .join(" ");
    const buttons = [];
    if (editable) {
        buttons.push(`
      <button
        type="button"
        class="payment-edit-btn"
        data-action="edit-${escapeHtml(actionPrefix)}-payment"
        data-payment-id="${escapeHtml(paymentId)}"
        data-amount-ksh="${escapeHtml(String(Number(payment?.amountKsh ?? 0)))}"
        data-provider="${escapeHtml(String(payment?.provider ?? ""))}"
        data-provider-reference="${escapeHtml(String(payment?.providerReference ?? ""))}"
        data-billing-month="${escapeHtml(String(payment?.billingMonth ?? ""))}"
        data-paid-at="${escapeHtml(String(payment?.paidAt ?? payment?.createdAt ?? ""))}"
        data-note="${escapeHtml(String(payment?.note ?? ""))}"
        ${extra}
      >
        Edit
      </button>
    `);
    }
    if (deletable) {
        buttons.push(`
      <button
        type="button"
        class="btn-danger payment-unrecord-btn"
        data-action="unrecord-${escapeHtml(actionPrefix)}-payment"
        data-payment-id="${escapeHtml(paymentId)}"
        data-amount="${escapeHtml(formatCurrency(payment?.amountKsh ?? 0))}"
        ${extra}
      >
        Delete
      </button>
    `);
    }
    return `<div class="resident-row-actions payment-row-actions">${buttons.join("")}</div>`;
}
function formatPromptDateTime(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return raw;
    }
    return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
}
function parsePromptDateTime(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    const normalized = raw.includes(" ") && !raw.includes("T") ? raw.replace(" ", "T") : raw;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    return parsed.toISOString();
}
function promptForPaymentEdit(button) {
    const action = String(button?.dataset?.action ?? "").trim();
    const currentAmount = Number(button?.dataset?.amountKsh ?? 0);
    const currentProvider = String(button?.dataset?.provider ?? "cash").trim().toLowerCase();
    const currentReference = String(button?.dataset?.providerReference ?? "").trim();
    const currentBillingMonth = String(button?.dataset?.billingMonth ?? "").trim();
    const currentPaidAt = String(button?.dataset?.paidAt ?? "").trim();
    const currentNote = String(button?.dataset?.note ?? "").trim();
    const amountRaw = window.prompt("Amount in KSh", String(currentAmount || ""));
    if (amountRaw === null) {
        return null;
    }
    const amountKsh = Math.round(Number(amountRaw.trim()));
    if (!Number.isFinite(amountKsh) || amountKsh <= 0) {
        throw new Error("Provide a valid payment amount greater than zero.");
    }
    const providerRaw = window.prompt("Provider (cash, bank, or card)", currentProvider || "cash");
    if (providerRaw === null) {
        return null;
    }
    const provider = providerRaw.trim().toLowerCase();
    if (!["cash", "bank", "card"].includes(provider)) {
        throw new Error("Provider must be cash, bank, or card.");
    }
    const referenceRaw = window.prompt("Reference (optional for cash, required for bank/card)", currentReference);
    if (referenceRaw === null) {
        return null;
    }
    const providerReference = referenceRaw.trim();
    if ((provider === "bank" || provider === "card") && !providerReference) {
        throw new Error("Reference is required for bank or card payments.");
    }
    const paidAtRaw = window.prompt("Paid at (YYYY-MM-DDTHH:MM or full ISO time)", formatPromptDateTime(currentPaidAt));
    if (paidAtRaw === null) {
        return null;
    }
    const paidAt = parsePromptDateTime(paidAtRaw);
    if (paidAtRaw.trim() && !paidAt) {
        throw new Error("Paid at must be a valid date and time.");
    }
    const billingMonthRaw = window.prompt("Billing month (YYYY-MM). Leave blank to keep current coverage month.", currentBillingMonth);
    if (billingMonthRaw === null) {
        return null;
    }
    const billingMonth = billingMonthRaw.trim();
    if (billingMonth && !/^\d{4}-\d{2}$/.test(billingMonth)) {
        throw new Error("Billing month must use YYYY-MM format.");
    }
    const payload = {
        buildingId: state.buildingId,
        amountKsh,
        provider,
        providerReference: providerReference || undefined,
        billingMonth: billingMonth || undefined,
        paidAt: paidAt || undefined
    };
    if (action === "edit-utility-payment") {
        const noteRaw = window.prompt("Note (optional)", currentNote);
        if (noteRaw === null) {
            return null;
        }
        payload.note = noteRaw.trim() || undefined;
    }
    return payload;
}
function setStatus(message) {
    if (roomAccountStatusEl instanceof HTMLElement) {
        roomAccountStatusEl.textContent = message;
    }
    notifyStatus(message);
}
function showError(message) {
    if (!(roomAccountErrorEl instanceof HTMLElement)) {
        return;
    }
    if (!message) {
        roomAccountErrorEl.textContent = "";
        roomAccountErrorEl.classList.add("hidden");
        return;
    }
    roomAccountErrorEl.textContent = message;
    roomAccountErrorEl.classList.remove("hidden");
    notifyError(message);
}
function setLoading(loading) {
    state.loading = loading;
    if (roomAccountRefreshBtnEl instanceof HTMLButtonElement) {
        roomAccountRefreshBtnEl.disabled = loading;
    }
    if (roomAccountLogoutBtnEl instanceof HTMLButtonElement) {
        roomAccountLogoutBtnEl.disabled = loading;
    }
}
function parseRoomRoute() {
    const segments = window.location.pathname.split("/").filter(Boolean);
    if (segments.length < 4 || segments[0] !== "landlord" || segments[1] !== "rooms") {
        throw new Error("Invalid house account route.");
    }
    return {
        buildingId: decodeURIComponent(segments[2] ?? "").trim(),
        houseNumber: normalizeHouse(decodeURIComponent(segments[3] ?? ""))
    };
}
function describeChargeSource(source, utilityBillingMode) {
    switch (String(source ?? "").trim()) {
        case "disabled":
            return {
                label: "Utility billing disabled",
                detail: "This building is not posting recurring utility charges right now."
            };
        case "metered":
            return {
                label: "Metered house",
                detail: "Both meters are present, so combined-charge defaults do not apply here."
            };
        case "room_custom_combined":
            return {
                label: "House default",
                detail: "This house has its own normal combined utility charge."
            };
        case "monthly_override_combined":
            return {
                label: "Monthly adjustment",
                detail: "This house is following this month's building adjustment because no house default is set."
            };
        case "building_default_combined":
            return {
                label: "Building default",
                detail: "This house is following the building default combined charge."
            };
        case "fixed_charge":
            return {
                label: "Fixed-charge fallback",
                detail: "This house is using fixed water and electricity charges instead of a combined amount."
            };
        default:
            return {
                label: String(utilityBillingMode ?? "").trim() === "combined_charge"
                    ? "Needs combined-charge setup"
                    : "Needs charge setup",
                detail: "Add meters, fixed charges, or a house default amount before relying on recurring billing."
            };
    }
}
function getOccupancyLabel(room) {
    const hasResident = Boolean(room?.hasActiveResident || room?.residentUserId || room?.residentName);
    if (!hasResident) {
        return "Vacant";
    }
    if (String(room?.verificationStatus ?? "").trim() === "pending_review") {
        return "Pending review";
    }
    return "Occupied";
}
function getBillingModeLabel(room, payload) {
    const activeHolds = Array.isArray(payload?.billingHolds)
        ? payload.billingHolds.filter((item) => item?.active)
        : [];
    if (activeHolds.some((item) => item?.scope === "all")) {
        return "Billing paused";
    }
    if (activeHolds.some((item) => item?.scope === "utilities")) {
        return "Utilities paused";
    }
    if (activeHolds.some((item) => item?.scope === "rent")) {
        return "Rent paused";
    }
    const hasRent = Number(room?.monthlyRentKsh ?? 0) > 0 ||
        Number(payload?.summary?.currentMonthRentPaidKsh ?? 0) > 0 ||
        Number(payload?.summary?.currentMonthRentOutstandingKsh ?? 0) > 0 ||
        Number(payload?.summary?.totalRentPaidKsh ?? 0) > 0;
    const utilityMode = String(payload?.utilityBillingMode ?? "").trim() || "metered";
    if (!hasRent) {
        return utilityMode === "disabled" ? "Utilities disabled" : "Utilities only";
    }
    return utilityMode === "disabled" ? "Rent only" : "Rent + utilities";
}
function getNextDueLabel(payload) {
    const utilityDates = Array.isArray(payload?.utilityBills)
        ? payload.utilityBills
            .filter((item) => Number(item?.balanceKsh ?? 0) > 0 && item?.dueDate)
            .map((item) => new Date(item.dueDate))
            .filter((item) => !Number.isNaN(item.getTime()))
        : [];
    const rentDueDate = payload?.room?.rentDueDate ? new Date(payload.room.rentDueDate) : null;
    const includeRentDue = rentDueDate &&
        !Number.isNaN(rentDueDate.getTime()) &&
        Number(payload?.summary?.currentMonthRentOutstandingKsh ?? 0) > 0;
    const dueCandidates = includeRentDue ? [...utilityDates, rentDueDate] : utilityDates;
    if (dueCandidates.length === 0) {
        return "-";
    }
    dueCandidates.sort((left, right) => left.getTime() - right.getTime());
    return formatDateTime(dueCandidates[0]);
}
function getThisMonthCollectedKsh(payload) {
    const currentMonthKey = currentBillingMonth();
    const utilityCollected = Array.isArray(payload?.utilityPayments)
        ? payload.utilityPayments
            .filter((item) => monthKeyFromValue(item?.paidAt || item?.billingMonth) === currentMonthKey)
            .reduce((sum, item) => sum + Math.max(0, Number(item?.amountKsh ?? 0)), 0)
        : 0;
    return Math.max(0, Number(payload?.summary?.currentMonthRentPaidKsh ?? 0)) + utilityCollected;
}
function renderMetrics(payload) {
    const room = payload?.room ?? {};
    const summary = payload?.summary ?? {};
    if (metricOccupancyEl instanceof HTMLElement) {
        metricOccupancyEl.textContent = getOccupancyLabel(room);
    }
    if (metricBillingModeEl instanceof HTMLElement) {
        metricBillingModeEl.textContent = getBillingModeLabel(room, payload);
    }
    if (metricOutstandingEl instanceof HTMLElement) {
        metricOutstandingEl.textContent = formatCurrency(summary.displayedOutstandingKsh ?? 0);
    }
    if (metricProjectedEl instanceof HTMLElement) {
        metricProjectedEl.textContent = formatCurrency(summary.rentOutstandingKsh ?? 0);
    }
    if (metricCurrentUtilityEl instanceof HTMLElement) {
        metricCurrentUtilityEl.textContent = formatCurrency(summary.utilityOutstandingKsh ?? 0);
    }
    if (metricChargesEl instanceof HTMLElement) {
        metricChargesEl.textContent = formatCurrency(summary.expenseChargesKsh ?? 0);
    }
    if (metricPaidEl instanceof HTMLElement) {
        metricPaidEl.textContent = formatCurrency(getThisMonthCollectedKsh(payload));
    }
    if (metricNextDueEl instanceof HTMLElement) {
        metricNextDueEl.textContent = getNextDueLabel(payload);
    }
}
function renderChargeSetup(payload) {
    const setup = payload?.chargeSetup ?? {};
    const anomalies = payload?.anomalies ?? {};
    const description = describeChargeSource(setup.source, payload?.utilityBillingMode);
    const missingMonths = Array.isArray(anomalies.possibleMissingBillingMonths)
        ? anomalies.possibleMissingBillingMonths
        : [];
    const heldMonths = Array.isArray(anomalies.heldRecurringBillingMonths)
        ? anomalies.heldRecurringBillingMonths
        : [];
    const fixedParts = [];
    if (Number(setup.resolvedWaterFixedChargeKsh ?? 0) > 0) {
        fixedParts.push(`Water ${formatCurrency(setup.resolvedWaterFixedChargeKsh)}`);
    }
    if (Number(setup.resolvedElectricityFixedChargeKsh ?? 0) > 0) {
        fixedParts.push(`Electric ${formatCurrency(setup.resolvedElectricityFixedChargeKsh)}`);
    }
    if (roomChargeSourceEl instanceof HTMLElement) {
        roomChargeSourceEl.textContent = description.label;
    }
    if (roomVisibleThroughEl instanceof HTMLElement) {
        roomVisibleThroughEl.textContent = formatBillingMonth(anomalies.visibleThroughBillingMonth);
    }
    if (roomChargeCustomEl instanceof HTMLElement) {
        roomChargeCustomEl.textContent =
            Number(setup.roomCombinedChargeKsh ?? 0) > 0
                ? formatCurrency(setup.roomCombinedChargeKsh)
                : "-";
    }
    if (roomChargeMonthEl instanceof HTMLElement) {
        roomChargeMonthEl.textContent =
            Number(setup.monthlyCombinedChargeKsh ?? 0) > 0
                ? formatCurrency(setup.monthlyCombinedChargeKsh)
                : "-";
    }
    if (roomChargeBuildingDefaultEl instanceof HTMLElement) {
        roomChargeBuildingDefaultEl.textContent =
            Number(setup.buildingDefaultCombinedChargeKsh ?? 0) > 0
                ? formatCurrency(setup.buildingDefaultCombinedChargeKsh)
                : "-";
    }
    if (roomChargeFixedEl instanceof HTMLElement) {
        roomChargeFixedEl.textContent = fixedParts.length > 0 ? fixedParts.join(" • ") : "-";
    }
    if (roomChargeNoteEl instanceof HTMLElement) {
        roomChargeNoteEl.textContent =
            missingMonths.length > 0
                ? `${description.detail} Missing recurring month${missingMonths.length === 1 ? "" : "s"}: ${missingMonths
                    .map((item) => formatBillingMonth(item))
                    .join(", ")}.`
                : heldMonths.length > 0
                    ? `${description.detail} Held month${heldMonths.length === 1 ? "" : "s"}: ${heldMonths
                        .map((item) => formatBillingMonth(item))
                        .join(", ")}.`
                    : description.detail;
    }
}
function canManageBillingHolds() {
    return String(state.role ?? "").trim() !== "caretaker";
}
function formatBillingHoldScope(value, utilityType) {
    const scope = String(value ?? "").trim();
    const utility = String(utilityType ?? "").trim();
    if (scope === "rent") {
        return "Rent";
    }
    if (scope === "all") {
        return "Rent + Utilities";
    }
    if (utility) {
        return utilityTypeLabel(utility);
    }
    return "Utilities";
}
function formatBillingHoldRange(hold) {
    const start = formatBillingMonth(hold?.startMonth);
    if (toBillingMonth(hold?.endMonth) >= OPEN_ENDED_BILLING_MONTH) {
        return `From ${start} · until resumed`;
    }
    const end = formatBillingMonth(hold?.endMonth);
    return start === end ? start : `${start} to ${end}`;
}
const houseBillingFormEl = document.getElementById("house-billing-form");
const houseBillingSummaryEl = document.getElementById("house-billing-summary");
const houseBillingRentEl = document.getElementById("house-billing-rent");
const houseBillingUtilitiesEl = document.getElementById("house-billing-utilities");
const houseBillingUntilEl = document.getElementById("house-billing-until");
const houseBillingReasonEl = document.getElementById("house-billing-reason");
function describeCharge(label, charge) {
    if (!charge || charge.billed !== false)
        return `${label} billed`;
    const what = charge.utilityType ? `${utilityTypeLabel(charge.utilityType)} not billed` : `${label} not billed`;
    const until = charge.untilMonth ? ` until ${formatBillingMonth(charge.untilMonth)}` : "";
    return `${what}${until}`;
}
function renderHouseBilling(payload) {
    const billing = payload?.billing;
    if (!billing)
        return;
    document.getElementById("house-billing-panel")?.classList.remove("hidden");
    document.querySelector(".room-billing-hold-until")?.classList.remove("hidden");
    const reasons = [billing.rent, billing.utilities].filter((c) => c?.billed === false && c.reason).map((c) => c.reason);
    if (houseBillingSummaryEl instanceof HTMLElement) {
        houseBillingSummaryEl.textContent = `${describeCharge("Rent", billing.rent)} · ${describeCharge("Utilities", billing.utilities)}${reasons.length ? ` — ${[...new Set(reasons)].join(" / ")}` : ""}`;
    }
    if (houseBillingRentEl instanceof HTMLSelectElement)
        houseBillingRentEl.value = billing.rent?.billed === false ? "off" : "billed";
    if (houseBillingUtilitiesEl instanceof HTMLSelectElement) {
        houseBillingUtilitiesEl.value = billing.utilities?.billed === false ? (billing.utilities.utilityType || "off") : "billed";
    }
    const off = [billing.rent, billing.utilities].find((c) => c?.billed === false);
    if (houseBillingUntilEl instanceof HTMLInputElement)
        houseBillingUntilEl.value = off?.untilMonth || "";
    if (houseBillingReasonEl instanceof HTMLInputElement)
        houseBillingReasonEl.value = off?.reason || "";
    if (houseBillingFormEl instanceof HTMLElement)
        houseBillingFormEl.classList.toggle("hidden", !canManageBillingHolds());
}
async function saveHouseBilling(event) {
    event.preventDefault();
    if (state.loading || !canManageBillingHolds())
        return;
    const rentOff = houseBillingRentEl instanceof HTMLSelectElement && houseBillingRentEl.value === "off";
    const utilitiesValue = houseBillingUtilitiesEl instanceof HTMLSelectElement ? houseBillingUtilitiesEl.value : "billed";
    const utilitiesOff = utilitiesValue !== "billed";
    const reason = String(houseBillingReasonEl?.value ?? "").trim();
    const untilMonth = toBillingMonth(houseBillingUntilEl?.value) || undefined;
    if ((rentOff || utilitiesOff) && reason.length < 3) {
        showError("Add a reason for not billing this house.");
        return;
    }
    const off = { billed: false, reason, untilMonth };
    setLoading(true);
    showError("");
    setStatus("Saving billing...");
    try {
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rooms/${encodeURIComponent(state.houseNumber)}/billing`, {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                rent: rentOff ? off : { billed: true },
                utilities: utilitiesOff
                    ? { ...off, utilityType: utilitiesValue === "water" || utilitiesValue === "electricity" ? utilitiesValue : undefined }
                    : { billed: true }
            })
        });
        await loadRoomAccount();
        setStatus("Billing saved.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        showError(error instanceof Error ? error.message : "Unable to save billing.");
        setStatus("Billing save failed.");
    }
    finally {
        setLoading(false);
    }
}
houseBillingFormEl?.addEventListener("submit", saveHouseBilling);
function renderBillingHolds(payload) {
    if (!(roomBillingHoldsEl instanceof HTMLElement)) {
        return;
    }
    const holds = Array.isArray(payload?.billingHolds) ? payload.billingHolds : [];
    const sorted = [...holds].sort((left, right) => {
        if (Boolean(left?.active) !== Boolean(right?.active)) {
            return left?.active ? -1 : 1;
        }
        return String(right?.createdAt ?? "").localeCompare(String(left?.createdAt ?? ""));
    });
    if (roomBillingHoldFormEl instanceof HTMLElement) {
        roomBillingHoldFormEl.classList.toggle("hidden", !canManageBillingHolds());
    }
    if (sorted.length === 0) {
        roomBillingHoldsEl.innerHTML =
            '<p class="status-text">No billing holds recorded for this house.</p>';
        return;
    }
    roomBillingHoldsEl.innerHTML = sorted
        .map((hold) => {
        const active = Boolean(hold?.active);
        const scopeLabel = formatBillingHoldScope(hold?.scope, hold?.utilityType);
        return `
        <article class="package-card room-billing-hold-card ${active ? "is-active" : "is-canceled"}">
          <div>
            <p class="status-text">${escapeHtml(active ? "Active" : "Ended")} • ${escapeHtml(formatBillingHoldRange(hold))}</p>
            <h4>${escapeHtml(scopeLabel)}</h4>
            <p class="status-text">${escapeHtml(hold?.reason || hold?.cancelReason || "No reason recorded.")}</p>
          </div>
          ${active && canManageBillingHolds()
            ? `<button type="button" class="ghost-btn" data-action="cancel-billing-hold" data-hold-id="${escapeHtml(hold?.id)}" data-hold-label="${escapeHtml(scopeLabel)}">Resume</button>`
            : ""}
        </article>
      `;
    })
        .join("");
}
function renderProfile(payload) {
    const moveButton = document.getElementById("room-move-btn");
    if (moveButton) {
        moveButton.hidden = !(payload?.room?.hasActiveResident && String(state.role ?? "").trim() !== "caretaker");
    }
    if (!(roomProfileGridEl instanceof HTMLElement)) {
        return;
    }
    const room = payload?.room ?? {};
    const building = payload?.building ?? {};
    const profileRows = [
        ["Resident status", String(room?.verificationStatus ?? "").trim() === "pending_review" ? "Pending review" : room.residentName ? "Verified / active" : "Vacant"],
        ["Lease", [formatDateOnly(getAgreement(payload)?.leaseStartDate), formatDateOnly(getAgreement(payload)?.leaseEndDate)].filter((value) => value !== "-").join(" to ") || "Not recorded"],
        ["Water meter", room.waterMeterNumber || "Not set"],
        ["Electricity meter", room.electricityMeterNumber || "Not set"],
        ["House registered", building.houseRegistered ? "Yes" : "No"]
    ];
    roomProfileGridEl.innerHTML = profileRows
        .map(([label, value]) => `
        <div>
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
        </div>
      `)
        .join("");
}
async function openMoveDialog() {
    let options;
    try {
        const response = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/move-options`);
        options = response.data;
    }
    catch (error) {
        notifyError(error instanceof Error ? error.message : "Could not load the move options.");
        return;
    }
    const money = (value) => formatCurrency(Math.round(Number(value) || 0));
    const houses = Array.isArray(options.houses) ? options.houses : [];
    const radios = (name, choices, checked) => choices
        .map(([value, label]) => `<label class="move-choice"><input type="radio" name="${name}" value="${value}"${value === checked ? " checked" : ""} /> ${escapeHtml(label)}</label>`)
        .join("");
    const dialog = document.createElement("dialog");
    dialog.className = "choice-dialog move-dialog";
    dialog.innerHTML = `
    <form method="dialog" class="move-form">
      <h3>Move ${escapeHtml(options.tenantName)} from house ${escapeHtml(options.houseNumber)}</h3>
      <label>Move to house
        <select name="targetHouseNumber" required>
          <option value="">Choose…</option>
          ${houses.map((house) => `<option value="${escapeHtml(house.houseNumber)}">${escapeHtml(house.houseNumber)}${house.occupiedBy ? ` — ${escapeHtml(house.occupiedBy)} registered` : " — vacant"}${house.openBalanceKsh > 0 ? ` · owes ${escapeHtml(money(house.openBalanceKsh))}` : ""}${house.notBilled ? ` · ${escapeHtml(house.notBilled)}` : ""}</option>`).join("")}
        </select>
      </label>
      <div data-move-target-occupied hidden>
        <label class="move-choice"><input type="checkbox" name="endTargetTenancy" /> <span data-move-occupied-text></span></label>
      </div>
      <fieldset data-move-target-balance hidden>
        <legend data-move-target-balance-text></legend>
        ${radios("targetBalance", [["keep", "Keep it — the tenant moving in takes it over"], ["write_off", "Write it off"]], "keep")}
      </fieldset>
      <label>Tenant's name<input name="tenantName" type="text" maxlength="120" value="${escapeHtml(options.tenantName)}" /></label>

      <fieldset>
        <legend>Rent owed here now: ${escapeHtml(money(options.rentOwedNowKsh))}</legend>
        ${radios("rentOwed", [["move", "Moves with them"], ["stay", `Stays with house ${options.houseNumber}`], ["write_off", "Write it off"]], options.rentOwedNowKsh > 0 ? "move" : "stay")}
      </fieldset>
      <fieldset>
        <legend>Water and charges owed here: ${escapeHtml(money(Number(options.utilitiesOwedKsh) + Number(options.chargesOwedKsh)))}</legend>
        ${radios("utilitiesOwed", [["move", "Move with them"], ["stay", `Stay with house ${options.houseNumber}`], ["write_off", "Write them off"]], Number(options.utilitiesOwedKsh) + Number(options.chargesOwedKsh) > 0 ? "move" : "stay")}
      </fieldset>
      <fieldset>
        <legend>Deposit: ${escapeHtml(money(options.depositPaidKsh))} paid${options.depositKsh ? ` of ${escapeHtml(money(options.depositKsh))}` : ""}</legend>
        ${radios("deposit", [
        ["carry", "Carry it over; top up to the new deposit"],
        ["same", "Keep the same deposit"],
        ["refund_new", "Refund it"],
        ["keep_new", `Leave it with house ${options.houseNumber} (for its next tenant if it keeps billing)`]
    ], Number(options.depositPaidKsh) > 0 ? "carry" : "keep_new")}
        <label>Deposit at the new house (KSh)<input name="newDepositKsh" type="number" inputmode="numeric" min="0" step="1" placeholder="Blank = to check" /></label>
      </fieldset>
      <fieldset>
        <legend>At the new house</legend>
        <label>Rent (KSh)<input name="newRentKsh" type="number" inputmode="numeric" min="1" step="1" required /></label>
        <label>Pays on day<input name="newDueDay" type="number" inputmode="numeric" min="1" max="28" step="1" required /></label>
        ${radios("firstRent", [["this_month", "Rent starts this month"], ["next_month", "Rent starts next month"]], "this_month")}
      </fieldset>
      <fieldset>
        <legend>House ${escapeHtml(options.houseNumber)} afterwards</legend>
        ${radios("oldHouseAfter", [["vacant", "Vacant — stop billing from next month"], ["keep_billing", "Keep billing — someone still lives there"]], "vacant")}
      </fieldset>
      <p class="move-summary" data-move-summary></p>
      <div class="choice-dialog-actions">
        <button type="submit" value="move">Move tenant</button>
        <button type="submit" value="" class="ghost-btn" formnovalidate>Cancel</button>
      </div>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    const field = (name) => form.elements.namedItem(name);
    const radioValue = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
    const refresh = () => {
        const target = houses.find((house) => house.houseNumber === field("targetHouseNumber").value);
        const occupied = form.querySelector("[data-move-target-occupied]");
        occupied.hidden = !target?.occupiedBy;
        form.querySelector("[data-move-occupied-text]").textContent = target?.occupiedBy
            ? `${target.occupiedBy} no longer lives in house ${target.houseNumber} — end their record (nothing is written off)`
            : "";
        const balance = form.querySelector("[data-move-target-balance]");
        balance.hidden = !(target?.openBalanceKsh > 0);
        form.querySelector("[data-move-target-balance-text]").textContent = target?.openBalanceKsh > 0
            ? `House ${target.houseNumber} still owes ${money(target.openBalanceKsh)}`
            : "";
        const stay = form.querySelector('input[name="rentOwed"][value="stay"]');
        if (radioValue("oldHouseAfter") === "vacant") {
            stay.disabled = true;
            if (stay.checked)
                form.querySelector('input[name="rentOwed"][value="move"]').checked = true;
        }
        else {
            stay.disabled = false;
        }
        field("newDepositKsh").required = radioValue("deposit") === "carry";
        field("newDepositKsh").disabled = radioValue("deposit") === "same";
        const rent = Number(field("newRentKsh").value) || 0;
        const newDeposit = Number(field("newDepositKsh").value) || 0;
        const depositNote = radioValue("deposit") === "carry"
            ? `deposit due ${money(Math.max(0, newDeposit - Number(options.depositPaidKsh || 0)))}`
            : ["refund_new", "keep_new"].includes(radioValue("deposit")) ? (newDeposit > 0 ? `new deposit ${money(newDeposit)} owed` : "new deposit to check") : "";
        form.querySelector("[data-move-summary]").textContent = target
            ? `House ${target.houseNumber}: rent ${money(rent)}, ${radioValue("firstRent") === "this_month" ? "starting this month" : "starting next month"}${radioValue("rentOwed") === "move" && options.rentOwedNowKsh > 0 ? `, plus ${money(options.rentOwedNowKsh)} moved from house ${options.houseNumber}` : ""}${depositNote ? `; ${depositNote}` : ""}.`
            : "";
    };
    field("targetHouseNumber").addEventListener("change", () => {
        const target = houses.find((house) => house.houseNumber === field("targetHouseNumber").value);
        if (target) {
            field("newRentKsh").value = target.monthlyRentKsh || options.monthlyRentKsh || "";
            field("newDueDay").value = target.paymentDueDay || options.paymentDueDay || 1;
            if (!field("newDepositKsh").value && radioValue("deposit") === "carry")
                field("newDepositKsh").value = target.monthlyRentKsh || "";
        }
        refresh();
    });
    form.addEventListener("change", refresh);
    form.addEventListener("input", refresh);
    refresh();
    form.addEventListener("submit", async (event) => {
        if (event.submitter?.value !== "move")
            return;
        event.preventDefault();
        const target = houses.find((house) => house.houseNumber === field("targetHouseNumber").value);
        if (target?.occupiedBy && !field("endTargetTenancy").checked) {
            notifyError(`Confirm that ${target.occupiedBy} no longer lives in house ${target.houseNumber}.`);
            return;
        }
        if (!form.reportValidity())
            return;
        const button = event.submitter;
        button.disabled = true;
        try {
            const result = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/move`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    targetHouseNumber: field("targetHouseNumber").value,
                    tenantName: field("tenantName").value.trim(),
                    endTargetTenancy: Boolean(field("endTargetTenancy").checked),
                    targetBalance: target?.openBalanceKsh > 0 ? radioValue("targetBalance") : undefined,
                    rentOwed: radioValue("rentOwed"),
                    utilitiesOwed: radioValue("utilitiesOwed"),
                    deposit: radioValue("deposit"),
                    newDepositKsh: field("newDepositKsh").disabled ? null : Number(field("newDepositKsh").value) || null,
                    newRentKsh: Number(field("newRentKsh").value),
                    newDueDay: Number(field("newDueDay").value),
                    firstRent: radioValue("firstRent"),
                    oldHouseAfter: radioValue("oldHouseAfter")
                })
            });
            notifyStatus(result.message ?? "Tenant moved.");
            dialog.close();
            window.location.href = `/landlord/rooms/${encodeURIComponent(state.buildingId)}/${encodeURIComponent(result.data?.to ?? state.houseNumber)}`;
        }
        catch (error) {
            notifyError(error instanceof Error ? error.message : "Could not move the tenant.");
            button.disabled = false;
        }
    });
    dialog.addEventListener("close", () => dialog.remove());
    dialog.showModal();
}
document.getElementById("room-move-btn")?.addEventListener("click", () => {
    void openMoveDialog();
});
function getAgreementState(payload = state.data) {
    return payload?.agreementState && typeof payload.agreementState === "object"
        ? payload.agreementState
        : {};
}
function getAgreement(payload = state.data) {
    return getAgreementState(payload).agreement ?? null;
}
function getExistingIdentityDocumentUrls(payload = state.data) {
    const urls = getAgreement(payload)?.identityDocumentUrls;
    return Array.isArray(urls)
        ? urls.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, 4)
        : [];
}
function canEditTenantDetails(payload = state.data) {
    return (String(state.role ?? "").trim() !== "caretaker" &&
        Boolean(getAgreementState(payload).hasActiveResident || payload?.room?.hasActiveResident || getAgreementState(payload).isDraft));
}
function canEditRentSetup() {
    return String(state.role ?? "").trim() !== "caretaker";
}
function renderIdentityDocumentPreview() {
    if (!(roomIdentityDocumentPreviewEl instanceof HTMLElement)) {
        return;
    }
    roomIdentityDocumentPreviewEl.replaceChildren();
    const existingUrls = getExistingIdentityDocumentUrls();
    const existingGallery = createUploadedImageGallery(existingUrls, {
        linkLabel: "Open ID photo"
    });
    if (existingGallery) {
        roomIdentityDocumentPreviewEl.append(existingGallery);
    }
    const selectedPreview = document.createElement("div");
    roomIdentityDocumentPreviewEl.append(selectedPreview);
    renderSelectedImagePreviews(selectedPreview, roomIdentityDocumentEl?.files, {
        emptyText: existingUrls.length > 0
            ? "No new ID photos selected."
            : "No ID photo saved yet."
    });
}
function renderManagementForms(payload) {
    const room = payload?.room ?? {};
    const agreementState = getAgreementState(payload);
    const agreement = agreementState.agreement ?? {};
    const buildingConfiguration = payload?.buildingConfiguration ?? {};
    const hasActiveResident = Boolean(agreementState.hasActiveResident || room.hasActiveResident);
    const isDraft = Boolean(agreementState.isDraft) && !hasActiveResident;
    const canEditAgreement = canEditTenantDetails(payload);
    const canEditRent = canEditRentSetup();
    if (roomResidentPhoneFormEl instanceof HTMLFormElement) {
        setFormFieldValue(roomResidentPhoneFormEl, "phoneNumber", room.residentPhone ?? "");
        const additionalPhones = Array.isArray(room.messageRecipientPhones)
            ? room.messageRecipientPhones.map((phone) => String(phone ?? "")).slice(0, 2)
            : [];
        roomResidentPhoneFormEl.querySelectorAll('input[name="additionalPhoneNumber"]').forEach((input, index) => {
            if (input instanceof HTMLInputElement)
                input.value = additionalPhones[index] ?? "";
        });
        const roommatePhones = Array.isArray(room.roommatePhones)
            ? room.roommatePhones.map((phone) => String(phone ?? "")).slice(0, 2)
            : [];
        roomResidentPhoneFormEl.querySelectorAll('input[name="roommatePhoneNumber"]').forEach((input, index) => {
            if (input instanceof HTMLInputElement)
                input.value = roommatePhones[index] ?? "";
        });
        setFormFieldValue(roomResidentPhoneFormEl, "roommateRentShareKsh", room.roommateRentShareKsh == null ? "" : String(room.roommateRentShareKsh));
        syncRoommateShareField();
        setFormControlsEnabled(roomResidentPhoneFormEl, canEditAgreement);
        if (roomResidentPhoneSubmitEl instanceof HTMLButtonElement) {
            roomResidentPhoneSubmitEl.disabled = !canEditAgreement || state.formSaving;
        }
        if (roomResidentPhoneStatusEl instanceof HTMLElement) {
            roomResidentPhoneStatusEl.textContent = canEditAgreement
                ? "Changing this number signs the resident out and clears pending verification codes."
                : "An active resident is required to edit this number.";
        }
    }
    if (roomMoveOutNoticeFormEl instanceof HTMLFormElement) {
        const canIssueNotice = Boolean(room.hasActiveResident) && String(state.role ?? "") !== "caretaker";
        setFormControlsEnabled(roomMoveOutNoticeFormEl, canIssueNotice);
        if (roomMoveOutNoticeSubmitEl instanceof HTMLButtonElement) {
            roomMoveOutNoticeSubmitEl.disabled = !canIssueNotice || state.formSaving;
        }
        if (!canIssueNotice && roomMoveOutNoticeStatusEl instanceof HTMLElement) {
            roomMoveOutNoticeStatusEl.textContent = "An active resident and landlord access are required to issue a notice.";
        }
    }
    if (roomPaymentDayFormEl instanceof HTMLFormElement) {
        setFormFieldValue(roomPaymentDayFormEl, "paymentDueDay", optionalNumberToInputString(room.configuredPaymentDueDay ?? room.paymentDueDay ?? room.buildingDefaultRentDueDay));
        setFormControlsEnabled(roomPaymentDayFormEl, canEditRentSetup());
        if (roomPaymentDaySubmitEl instanceof HTMLButtonElement) {
            roomPaymentDaySubmitEl.disabled = !canEditRentSetup() || state.formSaving;
        }
        if (roomPaymentDayStatusEl instanceof HTMLElement) {
            roomPaymentDayStatusEl.textContent = room.hasActiveResident
                ? "Changing this day updates the rent due date and sends the tenant an SMS. Scheduled reminders continue before rent is due."
                : "No active tenant will be messaged. After adding a tenant, change the due day to send the notice.";
        }
    }
    setManagementStatus(hasActiveResident
        ? "Edit the resident profile and rent setup from this house account."
        : isDraft
            ? "Complete this saved tenant intake here. The resident account is created after required ID and lease details are complete."
            : "This house has no active resident. Rent setup can be prepared, but tenant details unlock after a tenant intake is started.");
    setPillText(roomAgreementStateEl, hasActiveResident ? (canEditAgreement ? "Editable" : "Read only") : isDraft ? "Draft" : "Vacant");
    setPillText(roomRentSetupStateEl, canEditRent ? "Editable" : "Read only");
    if (roomAgreementFormEl instanceof HTMLFormElement) {
        setFormFieldValue(roomAgreementFormEl, "identityType", agreement.identityType ?? "");
        setFormFieldValue(roomAgreementFormEl, "identityNumber", agreement.identityNumber ?? "");
        setFormFieldValue(roomAgreementFormEl, "occupationStatus", agreement.occupationStatus ?? "");
        setFormFieldValue(roomAgreementFormEl, "occupationLabel", agreement.occupationLabel ?? "");
        setFormFieldValue(roomAgreementFormEl, "organizationName", agreement.organizationName ?? "");
        setFormFieldValue(roomAgreementFormEl, "organizationLocation", agreement.organizationLocation ?? "");
        setFormFieldValue(roomAgreementFormEl, "studentRegistrationNumber", agreement.studentRegistrationNumber ?? "");
        setFormFieldValue(roomAgreementFormEl, "sponsorName", agreement.sponsorName ?? "");
        setFormFieldValue(roomAgreementFormEl, "sponsorPhone", agreement.sponsorPhone ?? "");
        setFormFieldValue(roomAgreementFormEl, "emergencyContactName", agreement.emergencyContactName ?? "");
        setFormFieldValue(roomAgreementFormEl, "emergencyContactPhone", agreement.emergencyContactPhone ?? "");
        setFormFieldValue(roomAgreementFormEl, "leaseStartDate", toDateInputValue(agreement.leaseStartDate));
        setFormFieldValue(roomAgreementFormEl, "leaseEndDate", toDateInputValue(agreement.leaseEndDate));
        setFormFieldValue(roomAgreementFormEl, "specialTerms", agreement.specialTerms ?? "");
        if (roomIdentityDocumentEl instanceof HTMLInputElement) {
            roomIdentityDocumentEl.value = "";
        }
        setFormControlsEnabled(roomAgreementFormEl, canEditAgreement);
        if (roomAgreementSubmitEl instanceof HTMLButtonElement) {
            roomAgreementSubmitEl.disabled = !canEditAgreement || state.formSaving;
        }
    }
    if (roomRentSetupFormEl instanceof HTMLFormElement) {
        setFormFieldValue(roomRentSetupFormEl, "monthlyRentKsh", optionalNumberToInputString(room.roomDefaultMonthlyRentKsh));
        setFormFieldPlaceholder(roomRentSetupFormEl, "monthlyRentKsh", formatRoomDefaultPlaceholder(room.buildingDefaultMonthlyRentKsh, formatCurrency));
        setFormFieldValue(roomRentSetupFormEl, "dueDate", toDateInputValue(room.rentDueDate));
        setFormFieldValue(roomRentSetupFormEl, "paymentDueDay", optionalNumberToInputString(room.roomDefaultRentDueDay ?? room.roomDefaultDueDay));
        setFormFieldPlaceholder(roomRentSetupFormEl, "paymentDueDay", formatRoomDefaultPlaceholder(room.buildingDefaultRentDueDay, formatDueDayLabel));
        setFormFieldValue(roomRentSetupFormEl, "rentGraceDays", optionalNumberToInputString(room.roomDefaultGraceDays));
        setFormFieldPlaceholder(roomRentSetupFormEl, "rentGraceDays", formatRoomDefaultPlaceholder(room.buildingDefaultRentGraceDays ?? buildingConfiguration.rentGraceDays, formatGraceDaysLabel));
        setFormFieldValue(roomRentSetupFormEl, "depositKsh", numberToInputString(agreement.depositKsh ?? room.depositKsh));
        setFormFieldValue(roomRentSetupFormEl, "depositPaidKsh", numberToInputString(agreement.depositPaidKsh));
        setFormFieldValue(roomRentSetupFormEl, "note", "");
        setFormControlsEnabled(roomRentSetupFormEl, canEditRent);
        if (roomRentSetupSubmitEl instanceof HTMLButtonElement) {
            roomRentSetupSubmitEl.disabled = !canEditRent || state.formSaving;
        }
        syncRentDueDayDefaultAction(room);
    }
    if (roomBalanceAdjustmentFormEl instanceof HTMLFormElement) {
        setFormFieldValue(roomBalanceAdjustmentFormEl, "rentBalanceKsh", numberToInputString(room.rentBalanceKsh));
        setFormFieldValue(roomBalanceAdjustmentFormEl, "reason", "");
        setFormControlsEnabled(roomBalanceAdjustmentFormEl, canEditRent);
        if (roomBalanceAdjustmentSubmitEl instanceof HTMLButtonElement)
            roomBalanceAdjustmentSubmitEl.disabled = !canEditRent || state.formSaving;
    }
    if (roomPaymentArrangementFormEl instanceof HTMLFormElement) {
        const arrangement = payload?.rentPaymentArrangement ?? null;
        setFormFieldValue(roomPaymentArrangementFormEl, "promisedDate", arrangement?.promisedDate ?? "");
        setFormFieldValue(roomPaymentArrangementFormEl, "note", arrangement?.note ?? "");
        setFormControlsEnabled(roomPaymentArrangementFormEl, canEditRent && Boolean(room.hasActiveResident));
        if (roomPaymentArrangementSubmitEl instanceof HTMLButtonElement) {
            roomPaymentArrangementSubmitEl.disabled = !canEditRent || !room.hasActiveResident || Number(room.rentBalanceKsh ?? 0) <= 0 || state.formSaving;
        }
        setPillText(roomPaymentArrangementStateEl, arrangement?.status === "missed" ? "Missed" : arrangement?.status === "fulfilled" ? "Cleared" : arrangement ? "Active" : "No arrangement");
        if (roomPaymentArrangementSummaryEl instanceof HTMLElement) {
            roomPaymentArrangementSummaryEl.textContent = arrangement
                ? `${formatCurrency(arrangement.balanceAtPromiseKsh)} was outstanding when promised for ${formatDateOnly(arrangement.promisedDate)}.${arrangement.note ? ` Note: ${arrangement.note}` : ""}`
                : room.hasActiveResident
                    ? `Current rent balance: ${formatCurrency(room.rentBalanceKsh)}. This records the date the resident agreed to clear this balance.`
                    : "An active resident is required to record a payment arrangement.";
        }
    }
    renderIdentityDocumentPreview();
}
function renderAnomalies(payload) {
    if (!(roomAnomaliesEl instanceof HTMLElement)) {
        return;
    }
    const anomalies = [];
    const room = payload?.room ?? {};
    const summary = payload?.summary ?? {};
    const chargeSetup = payload?.chargeSetup ?? {};
    const anomalyData = payload?.anomalies ?? {};
    const missingMonths = Array.isArray(anomalyData?.possibleMissingBillingMonths)
        ? anomalyData.possibleMissingBillingMonths
        : [];
    const overappliedBills = Array.isArray(anomalyData?.overappliedBills)
        ? anomalyData.overappliedBills
        : [];
    if (missingMonths.length > 0) {
        anomalies.push(`Recurring billing looks incomplete through ${formatBillingMonth(anomalyData.visibleThroughBillingMonth)}. Missing ${missingMonths.map((item) => formatBillingMonth(item)).join(", ")}. Estimated backfill ${formatCurrency(anomalyData.estimatedRecurringBackfillKsh ?? 0)}.`);
    }
    overappliedBills.forEach((item) => {
        anomalies.push(`${utilityTypeLabel(item.utilityType)} ${formatBillingMonth(item.billingMonth)} has ${formatCurrency(item.paidKsh)} paid against ${formatCurrency(item.amountKsh)}. Review duplicate or misallocated payments.`);
    });
    if (payload?.building?.houseRegistered === false || anomalyData?.overstatedOrphanedRoom) {
        anomalies.push("This house has utility or charge activity but is not in the building house list. Confirm whether it should be archived or registered.");
    }
    if (payload?.building?.visibleToLandlord === false) {
        anomalies.push("This house is not normally visible to the current landlord scope. Access is limited to direct route review.");
    }
    if (String(room?.verificationStatus ?? "").trim() === "pending_review") {
        anomalies.push("Resident verification is still pending review. Resident-facing billing may stay hidden until approval is complete.");
    }
    if (String(chargeSetup?.source ?? "").trim() === "unconfigured") {
        anomalies.push("This house still needs a reliable utility charge rule. Add meters, a house default amount, or a building default before future months post.");
    }
    if (Number(summary.expenseChargesKsh ?? 0) > 0 &&
        Number(summary.displayedOutstandingKsh ?? 0) < Number(summary.projectedOutstandingKsh ?? 0)) {
        anomalies.push(`House charges are already part of the visible outstanding. Projected outstanding also includes missing recurring utility months.`);
    }
    roomAnomaliesEl.innerHTML =
        anomalies.length > 0
            ? anomalies
                .map((message) => `<p class="status-text resident-ledger-flag">${escapeHtml(message)}</p>`)
                .join("")
            : '<p class="status-text resident-ledger-flag">No house anomalies detected right now.</p>';
}
function renderUtilityBills(payload) {
    if (!(roomBillsBodyEl instanceof HTMLElement)) {
        return;
    }
    const rows = Array.isArray(payload?.utilityBills) ? payload.utilityBills : [];
    roomBillsBodyEl.replaceChildren();
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="8">No utility bills recorded for this house.</td>';
        roomBillsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const paidKsh = Array.isArray(item?.payments)
            ? item.payments.reduce((sum, payment) => sum + Number(payment?.amountKsh ?? 0), 0)
            : 0;
        const noteParts = [];
        if (item?.note) {
            noteParts.push(String(item.note).trim());
        }
        if (paidKsh > 0) {
            noteParts.push(`Paid ${formatCurrency(paidKsh)}`);
        }
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(utilityTypeLabel(item?.utilityType))}</td>
      <td>${escapeHtml(formatBillingMonth(item?.billingMonth))}</td>
      <td>${escapeHtml(formatDateTime(item?.createdAt))}</td>
      <td>${escapeHtml(formatCurrency(item?.amountKsh ?? 0))}</td>
      <td>${escapeHtml(formatCurrency(item?.balanceKsh ?? 0))}</td>
      <td>${escapeHtml(formatDateTime(item?.dueDate))}</td>
      <td>${escapeHtml(String(item?.status ?? "open").trim() || "open")}</td>
      <td>${escapeHtml(noteParts.join(" • ") || "-")}</td>
    `;
        roomBillsBodyEl.append(row);
    });
}
function renderRentPayments(payload) {
    if (!(roomRentPaymentsBodyEl instanceof HTMLElement)) {
        return;
    }
    const rows = Array.isArray(payload?.rentPayments) ? payload.rentPayments : [];
    roomRentPaymentsBodyEl.replaceChildren();
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="7">No rent payments recorded for this house.</td>';
        roomRentPaymentsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(formatBillingMonth(item?.billingMonth))}</td>
      <td>${escapeHtml(formatDateTime(item?.createdAt || item?.paidAt))}</td>
      <td>${escapeHtml(formatPaymentProvider(item?.provider))}</td>
      <td>${escapeHtml(item?.providerReference || "-")}</td>
      <td>${escapeHtml(formatCurrency(item?.amountKsh ?? 0))}</td>
      <td>${escapeHtml(formatDateTime(item?.paidAt || item?.createdAt))}</td>
      <td>${renderPaymentActionButtons("rent", item)}</td>
    `;
        roomRentPaymentsBodyEl.append(row);
    });
}
function renderUtilityPayments(payload) {
    if (!(roomPaymentsBodyEl instanceof HTMLElement)) {
        return;
    }
    const rows = Array.isArray(payload?.utilityPayments) ? payload.utilityPayments : [];
    roomPaymentsBodyEl.replaceChildren();
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="8">No utility payments recorded for this house.</td>';
        roomPaymentsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(utilityTypeLabel(item?.utilityType))}</td>
      <td>${escapeHtml(formatUtilityPaymentCoverage(item))}</td>
      <td>${escapeHtml(formatDateTime(item?.createdAt || item?.paidAt))}</td>
      <td>${escapeHtml(formatPaymentProvider(item?.provider))}</td>
      <td>${escapeHtml(item?.providerReference || item?.note || "-")}</td>
      <td>${escapeHtml(formatCurrency(item?.amountKsh ?? 0))}</td>
      <td>${escapeHtml(formatDateTime(item?.paidAt || item?.createdAt))}</td>
      <td>${renderPaymentActionButtons("utility", item, {
            "utility-type": String(item?.utilityType ?? "")
        })}</td>
    `;
        roomPaymentsBodyEl.append(row);
    });
}
function renderRoomCharges(payload) {
    if (!(roomChargesBodyEl instanceof HTMLElement)) {
        return;
    }
    const rows = Array.isArray(payload?.expenditures) ? payload.expenditures : [];
    roomChargesBodyEl.replaceChildren();
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="6">No room-specific charges posted yet.</td>';
        roomChargesBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(formatDateTime(item?.createdAt))}</td>
      <td>${escapeHtml(formatExpenditureCategory(item?.category))}</td>
      <td>${escapeHtml(item?.title || "House charge")}</td>
      <td>${escapeHtml(formatCurrency(item?.amountKsh ?? 0))}</td>
      <td>${escapeHtml(item?.chargeableToResident ? "Yes" : "No")}</td>
      <td>${escapeHtml(item?.note || "-")}</td>
    `;
        roomChargesBodyEl.append(row);
    });
}
function renderRoomAuditEvents(payload) {
    if (!(roomAuditEventsEl instanceof HTMLElement)) {
        return;
    }
    const events = Array.isArray(payload?.auditEvents) ? payload.auditEvents : [];
    if (events.length === 0) {
        roomAuditEventsEl.innerHTML =
            '<p class="status-text">No account audit events recorded for this house.</p>';
        return;
    }
    roomAuditEventsEl.innerHTML = events
        .map((event) => `
        <article class="package-card room-account-audit-card">
          <p class="status-text">${escapeHtml(formatDateTime(event.createdAt))} • ${escapeHtml(formatAuditActor(event.actor))}</p>
          <h4>${escapeHtml(formatAuditActionLabel(event.action))}</h4>
          <p class="status-text">${escapeHtml(event.summary || "Account activity recorded.")}</p>
        </article>
      `)
        .join("");
}
function renderRoomIssues(payload) {
    if (!(roomIssuesEl instanceof HTMLElement)) {
        return;
    }
    const tickets = Array.isArray(payload?.tickets) ? payload.tickets : [];
    if (tickets.length === 0) {
        roomIssuesEl.innerHTML = '<p class="status-text">No house issues recorded for this house.</p>';
        return;
    }
    roomIssuesEl.innerHTML = tickets
        .map((ticket) => `
        <article class="package-card room-account-issue-card">
          <p class="status-text">${escapeHtml(ticket.queue || "support")} • ${escapeHtml(ticket.status || "open")} • ${escapeHtml(formatDateTime(ticket.createdAt))}</p>
          <h4>${escapeHtml(ticket.title || "House issue")}</h4>
          <p class="status-text">${escapeHtml(ticket.details || "No extra details recorded.")}</p>
        </article>
      `)
        .join("");
}
function renderRoomAccount(payload) {
    const building = payload?.building ?? {};
    const room = payload?.room ?? {};
    const buildingName = building.name || "Selected building";
    const shellBrand = getLandlordShellBrand(buildingName);
    const portalTitle = getLandlordPortalTitle(buildingName);
    const residentName = room.residentName || "Vacant house";
    const subtitleParts = [
        `${buildingName} • House ${normalizeHouse(room.houseNumber || state.houseNumber)}`
    ];
    if (room.residentPhone) {
        subtitleParts.push(room.residentPhone);
    }
    if (building.county || building.address) {
        subtitleParts.push([building.county, building.address].filter(Boolean).join(" • "));
    }
    applyDocumentBranding(`${portalTitle} • House ${normalizeHouse(room.houseNumber || state.houseNumber)}`, shellBrand);
    if (roomAccountTagEl instanceof HTMLElement) {
        roomAccountTagEl.textContent = shellBrand;
    }
    if (roomAccountTitleEl instanceof HTMLElement) {
        roomAccountTitleEl.textContent = `${buildingName} • House ${normalizeHouse(room.houseNumber || state.houseNumber)}`;
    }
    if (roomAccountSubtitleEl instanceof HTMLElement) {
        roomAccountSubtitleEl.textContent = `${residentName} • ${subtitleParts.join(" • ")}`;
    }
    renderMetrics(payload);
    renderManagementForms(payload);
    renderChargeSetup(payload);
    renderProfile(payload);
    renderHouseBilling(payload);
    renderBillingHolds(payload);
    renderAnomalies(payload);
    renderUtilityBills(payload);
    renderRentPayments(payload);
    renderUtilityPayments(payload);
    renderRoomCharges(payload);
    renderRoomAuditEvents(payload);
    renderRoomIssues(payload);
}
function syncBillingHoldUtilityVisibility() {
    const scope = String(roomBillingHoldScopeEl?.value ?? "utilities");
    const isUtilities = scope === "utilities";
    if (roomBillingHoldUtilityWrapEl instanceof HTMLElement) {
        roomBillingHoldUtilityWrapEl.classList.toggle("hidden", !isUtilities);
    }
    if (!isUtilities && roomBillingHoldUtilityEl instanceof HTMLSelectElement) {
        roomBillingHoldUtilityEl.value = "";
    }
}
function setDefaultBillingHoldMonths() {
    const current = currentBillingMonth();
    if (roomBillingHoldStartEl instanceof HTMLInputElement && !roomBillingHoldStartEl.value) {
        roomBillingHoldStartEl.value = current;
    }
    if (roomBillingHoldEndEl instanceof HTMLInputElement && !roomBillingHoldEndEl.value) {
        roomBillingHoldEndEl.value = current;
    }
}
function setBillingHoldFormEnabled(enabled) {
    [
        roomBillingHoldScopeEl,
        roomBillingHoldUtilityEl,
        roomBillingHoldStartEl,
        roomBillingHoldEndEl,
        roomBillingHoldReasonEl,
        roomBillingHoldSubmitEl
    ].forEach((element) => {
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLButtonElement) {
            element.disabled = !enabled;
        }
    });
}
function syncBillingHoldUntilResumed() {
    if (roomBillingHoldEndEl instanceof HTMLInputElement && roomBillingHoldUntilResumedEl instanceof HTMLInputElement) {
        roomBillingHoldEndEl.disabled = roomBillingHoldUntilResumedEl.checked;
    }
}
roomBillingHoldUntilResumedEl?.addEventListener("change", syncBillingHoldUntilResumed);
async function createBillingHold(event) {
    event.preventDefault();
    if (state.loading || !canManageBillingHolds()) {
        return;
    }
    const scope = String(roomBillingHoldScopeEl?.value ?? "utilities");
    const utilityType = String(roomBillingHoldUtilityEl?.value ?? "").trim();
    const startMonth = toBillingMonth(roomBillingHoldStartEl?.value) || currentBillingMonth();
    const untilResumed = roomBillingHoldUntilResumedEl instanceof HTMLInputElement && roomBillingHoldUntilResumedEl.checked;
    const endMonth = untilResumed ? OPEN_ENDED_BILLING_MONTH : toBillingMonth(roomBillingHoldEndEl?.value) || startMonth;
    const reason = String(roomBillingHoldReasonEl?.value ?? "").trim();
    if (reason.length < 3) {
        showError("Add a reason for pausing billing.");
        return;
    }
    if (endMonth < startMonth) {
        showError("Billing hold end month must be the same as or after the start month.");
        return;
    }
    setLoading(true);
    setBillingHoldFormEnabled(false);
    showError("");
    setStatus("Saving billing hold...");
    try {
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rooms/${encodeURIComponent(state.houseNumber)}/billing-holds`, {
            method: "POST",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                scope,
                utilityType: scope === "utilities" && utilityType ? utilityType : undefined,
                startMonth,
                endMonth: untilResumed ? undefined : endMonth,
                reason
            })
        });
        if (roomBillingHoldReasonEl instanceof HTMLInputElement) {
            roomBillingHoldReasonEl.value = "";
        }
        await loadRoomAccount();
        setStatus("Billing hold saved.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to save billing hold.";
        showError(message);
        setStatus("Billing hold save failed.");
    }
    finally {
        setBillingHoldFormEnabled(true);
        syncBillingHoldUtilityVisibility();
        setLoading(false);
    }
}
async function cancelBillingHold(button) {
    const holdId = String(button?.dataset?.holdId ?? "").trim();
    if (!holdId || state.loading || !canManageBillingHolds()) {
        return;
    }
    const label = String(button?.dataset?.holdLabel ?? "").trim() || "this billing hold";
    if (!window.confirm(`Resume billing for ${label}? Future automatic charges can post again.`)) {
        return;
    }
    const url = `/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rooms/${encodeURIComponent(state.houseNumber)}/billing-holds/${encodeURIComponent(holdId)}/cancel`;
    setLoading(true);
    showError("");
    button.disabled = true;
    setStatus("Resuming billing...");
    try {
        await requestJson(url, {
            method: "POST",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({})
        });
        await loadRoomAccount();
        setStatus("Billing resumed.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to resume billing.";
        showError(message);
        setStatus("Billing resume failed.");
    }
    finally {
        button.disabled = false;
        setLoading(false);
    }
}
function normalizeOptionalString(value) {
    const normalized = String(value ?? "").trim();
    return normalized || undefined;
}
function buildAgreementPayloadFromRecord(overrides = {}) {
    const agreement = getAgreement() ?? {};
    return {
        identityType: agreement.identityType || undefined,
        identityNumber: agreement.identityNumber || undefined,
        identityDocumentUrls: getExistingIdentityDocumentUrls(),
        occupationStatus: agreement.occupationStatus || undefined,
        occupationLabel: agreement.occupationLabel || undefined,
        organizationName: agreement.organizationName || undefined,
        organizationLocation: agreement.organizationLocation || undefined,
        studentRegistrationNumber: agreement.studentRegistrationNumber || undefined,
        sponsorName: agreement.sponsorName || undefined,
        sponsorPhone: agreement.sponsorPhone || undefined,
        emergencyContactName: agreement.emergencyContactName || undefined,
        emergencyContactPhone: agreement.emergencyContactPhone || undefined,
        leaseStartDate: toDateInputValue(agreement.leaseStartDate) || undefined,
        leaseEndDate: toDateInputValue(agreement.leaseEndDate) || undefined,
        monthlyRentKsh: toOptionalNumber(agreement.monthlyRentKsh),
        depositKsh: toOptionalNumber(agreement.depositKsh),
        depositPaidKsh: toOptionalNumber(agreement.depositPaidKsh),
        paymentDueDay: toOptionalNumber(agreement.paymentDueDay),
        specialTerms: agreement.specialTerms || undefined,
        ...overrides
    };
}
function createLandlordIdentityUploadRequest() {
    return {
        url: "/api/media/upload",
        method: "POST",
        fields: {
            category: "resident_identity",
            buildingId: state.buildingId,
            houseNumber: state.houseNumber
        }
    };
}
function validateRoomIdentityFiles() {
    if (!(roomIdentityDocumentEl instanceof HTMLInputElement)) {
        return [];
    }
    return validateImageFiles(roomIdentityDocumentEl.files, {
        maxFiles: 4,
        maxSizeMb: 10
    });
}
async function buildAgreementPayloadFromForm(form) {
    const identityType = normalizeOptionalString(getFormFieldValue(form, "identityType"));
    const identityNumber = normalizeOptionalString(getFormFieldValue(form, "identityNumber"));
    const existingDocumentUrls = getExistingIdentityDocumentUrls();
    const selectedFiles = validateRoomIdentityFiles();
    const willHaveIdentityPhotos = existingDocumentUrls.length + selectedFiles.length > 0;
    if ((identityType || identityNumber || willHaveIdentityPhotos) && (!identityType || !identityNumber)) {
        throw new Error("Add both the ID type and ID number before saving ID photos.");
    }
    const uploadedDocumentUrls = await uploadImageFiles(selectedFiles, {
        createUploadRequest: createLandlordIdentityUploadRequest
    });
    const identityDocumentUrls = [
        ...existingDocumentUrls,
        ...uploadedDocumentUrls
    ].slice(0, 4);
    return buildAgreementPayloadFromRecord({
        identityType,
        identityNumber,
        identityDocumentUrls,
        occupationStatus: normalizeOptionalString(getFormFieldValue(form, "occupationStatus")),
        occupationLabel: normalizeOptionalString(getFormFieldValue(form, "occupationLabel")),
        organizationName: normalizeOptionalString(getFormFieldValue(form, "organizationName")),
        organizationLocation: normalizeOptionalString(getFormFieldValue(form, "organizationLocation")),
        studentRegistrationNumber: normalizeOptionalString(getFormFieldValue(form, "studentRegistrationNumber")),
        sponsorName: normalizeOptionalString(getFormFieldValue(form, "sponsorName")),
        sponsorPhone: normalizeOptionalString(getFormFieldValue(form, "sponsorPhone")),
        emergencyContactName: normalizeOptionalString(getFormFieldValue(form, "emergencyContactName")),
        emergencyContactPhone: normalizeOptionalString(getFormFieldValue(form, "emergencyContactPhone")),
        leaseStartDate: normalizeOptionalString(getFormFieldValue(form, "leaseStartDate")),
        leaseEndDate: normalizeOptionalString(getFormFieldValue(form, "leaseEndDate")),
        specialTerms: normalizeOptionalString(getFormFieldValue(form, "specialTerms"))
    });
}
function setRoomFormsSaving(saving) {
    state.formSaving = saving;
    const tenantEnabled = !saving && canEditTenantDetails();
    const rentEnabled = !saving && canEditRentSetup();
    setFormControlsEnabled(roomAgreementFormEl, tenantEnabled);
    setFormControlsEnabled(roomRentSetupFormEl, rentEnabled);
    setFormControlsEnabled(roomPaymentDayFormEl, rentEnabled);
    setFormControlsEnabled(roomPaymentArrangementFormEl, rentEnabled && Boolean(state.data?.room?.hasActiveResident) && Number(state.data?.room?.rentBalanceKsh ?? 0) > 0);
    setFormControlsEnabled(roomBalanceAdjustmentFormEl, rentEnabled);
    if (roomAgreementSubmitEl instanceof HTMLButtonElement) {
        roomAgreementSubmitEl.disabled = !tenantEnabled;
    }
    if (roomRentSetupSubmitEl instanceof HTMLButtonElement) {
        roomRentSetupSubmitEl.disabled = !rentEnabled;
    }
    if (roomPaymentDaySubmitEl instanceof HTMLButtonElement) {
        roomPaymentDaySubmitEl.disabled = !rentEnabled;
    }
    if (roomPaymentArrangementSubmitEl instanceof HTMLButtonElement) {
        roomPaymentArrangementSubmitEl.disabled = !rentEnabled || !state.data?.room?.hasActiveResident || Number(state.data?.room?.rentBalanceKsh ?? 0) <= 0;
    }
    if (roomBalanceAdjustmentSubmitEl instanceof HTMLButtonElement)
        roomBalanceAdjustmentSubmitEl.disabled = !rentEnabled;
}
function describeMissingFinalizeFields(payload) {
    const missing = [];
    if (!payload.identityType || !payload.identityNumber)
        missing.push("ID type and number");
    if (!payload.identityDocumentUrls?.length)
        missing.push("an ID photo");
    if (!payload.leaseStartDate)
        missing.push("lease start date");
    if (!payload.leaseEndDate)
        missing.push("lease end date");
    return missing;
}
function syncRoommateShareField() {
    if (!(roomResidentPhoneFormEl instanceof HTMLFormElement))
        return;
    const field = roomResidentPhoneFormEl.querySelector("[data-roommate-share]");
    const hasRoommate = [...roomResidentPhoneFormEl.querySelectorAll('input[name="roommatePhoneNumber"]')]
        .some((input) => input instanceof HTMLInputElement && input.value.trim() !== "");
    if (field instanceof HTMLElement)
        field.hidden = !hasRoommate;
}
async function saveResidentPhone(event) {
    event.preventDefault();
    if (!(roomResidentPhoneFormEl instanceof HTMLFormElement) || state.formSaving || !canEditTenantDetails())
        return;
    const formData = new FormData(roomResidentPhoneFormEl);
    const phoneNumber = String(formData.get("phoneNumber") ?? "").trim();
    const additionalPhoneNumbers = formData.getAll("additionalPhoneNumber")
        .map((value) => String(value ?? "").trim())
        .filter(Boolean)
        .slice(0, 2);
    const roommatePhoneNumbers = formData.getAll("roommatePhoneNumber")
        .map((value) => String(value ?? "").trim())
        .filter(Boolean)
        .slice(0, 2);
    const shareValue = String(formData.get("roommateRentShareKsh") ?? "").trim();
    const roommateRentShareKsh = roommatePhoneNumbers.length > 0 && shareValue !== "" ? Math.round(Number(shareValue)) : null;
    if (!phoneNumber)
        return;
    setRoomFormsSaving(true);
    if (roomResidentPhoneStatusEl instanceof HTMLElement)
        roomResidentPhoneStatusEl.textContent = "Updating resident phone number…";
    try {
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/resident-phone`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber, additionalPhoneNumbers, roommatePhoneNumbers, roommateRentShareKsh })
        });
        if (roomResidentPhoneStatusEl instanceof HTMLElement)
            roomResidentPhoneStatusEl.textContent = "Phone recipients updated. If the main number changed, the resident must sign in again using the new number.";
        await loadRoomAccount();
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to update resident phone number.";
        if (roomResidentPhoneStatusEl instanceof HTMLElement)
            roomResidentPhoneStatusEl.textContent = message;
        showError(message);
    }
    finally {
        setRoomFormsSaving(false);
    }
}
function renderMoveOutNotices() {
    if (!(roomMoveOutNoticesListEl instanceof HTMLElement))
        return;
    roomMoveOutNoticesListEl.replaceChildren();
    if (!state.moveOutNotices.length) {
        const empty = document.createElement("p");
        empty.className = "status-text";
        empty.textContent = "No formal move-out notices have been issued for this house.";
        roomMoveOutNoticesListEl.append(empty);
        return;
    }
    for (const notice of state.moveOutNotices) {
        const card = document.createElement("article");
        card.className = "stack-item";
        const heading = document.createElement("strong");
        heading.textContent = notice.title || "Move-out notice";
        const status = document.createElement("p");
        status.className = "item-details";
        status.textContent = notice.status === "acknowledged"
            ? `Receipt acknowledged ${formatDateTime(notice.acknowledgedAt)}.`
            : "Waiting for the resident to acknowledge receipt.";
        const issued = document.createElement("p");
        issued.className = "item-details";
        issued.textContent = `Issued by ${notice.issuedByName || "Management"} · ${formatDateTime(notice.issuedAt)}${notice.moveOutDate ? ` · Move-out date ${formatDateOnly(notice.moveOutDate)}` : ""}`;
        const body = document.createElement("p");
        body.className = "item-details";
        body.textContent = notice.body || "";
        card.append(heading, status, issued, body);
        if (Number(notice.smsFailedCount ?? 0) > 0) {
            const delivery = document.createElement("p");
            delivery.className = "item-details";
            delivery.textContent = `SMS delivery failed for ${notice.smsFailedCount} recipient${notice.smsFailedCount === 1 ? "" : "s"}.`;
            card.append(delivery);
        }
        if (notice.acknowledgmentNote) {
            const note = document.createElement("p");
            note.className = "item-details";
            note.textContent = `Resident note: ${notice.acknowledgmentNote}`;
            card.append(note);
        }
        roomMoveOutNoticesListEl.append(card);
    }
}
async function loadMoveOutNotices() {
    if (!state.buildingId || !state.houseNumber)
        return;
    try {
        const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/move-out-notices`);
        state.moveOutNotices = Array.isArray(payload?.data) ? payload.data : [];
    }
    catch (error) {
        state.moveOutNotices = [];
        if (roomMoveOutNoticeStatusEl instanceof HTMLElement) {
            roomMoveOutNoticeStatusEl.textContent = error instanceof Error ? error.message : "Unable to load move-out notices.";
        }
    }
    renderMoveOutNotices();
}
async function saveMoveOutNotice(event) {
    event.preventDefault();
    if (!(roomMoveOutNoticeFormEl instanceof HTMLFormElement) || state.formSaving || !canEditTenantDetails())
        return;
    const formData = new FormData(roomMoveOutNoticeFormEl);
    const title = String(formData.get("title") ?? "").trim();
    const body = String(formData.get("body") ?? "").trim();
    const moveOutDate = String(formData.get("moveOutDate") ?? "").trim() || undefined;
    if (!title || !body)
        return;
    setRoomFormsSaving(true);
    if (roomMoveOutNoticeStatusEl instanceof HTMLElement)
        roomMoveOutNoticeStatusEl.textContent = "Issuing the notice and sending SMS…";
    try {
        const result = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/move-out-notices`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, body, moveOutDate })
        });
        roomMoveOutNoticeFormEl.reset();
        if (roomMoveOutNoticeStatusEl instanceof HTMLElement)
            roomMoveOutNoticeStatusEl.textContent = result.message || "Notice issued.";
        await loadMoveOutNotices();
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to issue the notice.";
        if (roomMoveOutNoticeStatusEl instanceof HTMLElement)
            roomMoveOutNoticeStatusEl.textContent = message;
        showError(message);
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function savePaymentDay(event) {
    event.preventDefault();
    if (!(roomPaymentDayFormEl instanceof HTMLFormElement) || state.formSaving || !canEditRentSetup())
        return;
    const paymentDueDay = toOptionalNumber(getFormFieldValue(roomPaymentDayFormEl, "paymentDueDay"));
    if (paymentDueDay == null || paymentDueDay < 1 || paymentDueDay > 31) {
        if (roomPaymentDayStatusEl instanceof HTMLElement)
            roomPaymentDayStatusEl.textContent = "Choose a day from 1 to 31.";
        return;
    }
    setRoomFormsSaving(true);
    if (roomPaymentDayStatusEl instanceof HTMLElement)
        roomPaymentDayStatusEl.textContent = "Saving the rent due day…";
    try {
        const result = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/payment-day`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentDueDay })
        });
        await loadRoomAccount();
        const smsStatus = result?.data?.smsStatus;
        const statusText = smsStatus === "sent"
            ? "Rent due day saved. The tenant was sent an SMS with the date."
            : smsStatus === "failed"
                ? "Rent due day saved, but the SMS could not be sent. Check Messages for the failed delivery."
                : smsStatus === "not_configured"
                    ? "Rent due day saved, but SMS is not configured on the server."
                    : smsStatus === "no_resident"
                        ? "Rent due day saved. No active tenant is in this house to notify."
                        : "Rent due day saved. It was unchanged, so no duplicate SMS was sent.";
        if (roomPaymentDayStatusEl instanceof HTMLElement)
            roomPaymentDayStatusEl.textContent = statusText;
        setManagementStatus(statusText);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to save the rent due day.";
        if (roomPaymentDayStatusEl instanceof HTMLElement)
            roomPaymentDayStatusEl.textContent = message;
        showError(message);
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function saveRoomAgreement(event) {
    event.preventDefault();
    if (state.loading || state.formSaving || !canEditTenantDetails()) {
        return;
    }
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) {
        return;
    }
    const agreementState = getAgreementState();
    const isDraft = Boolean(agreementState.isDraft) && !agreementState.hasActiveResident;
    setRoomFormsSaving(true);
    showError("");
    setManagementStatus(isDraft ? "Saving tenant intake..." : "Saving tenant details...");
    try {
        const payload = await buildAgreementPayloadFromForm(form);
        if (isDraft) {
            const draft = agreementState.agreement ?? {};
            const draftFields = {
                buildingId: state.buildingId,
                houseNumber: state.houseNumber,
                fullName: draft.fullName,
                phoneNumber: draft.phoneNumber,
                acceptanceMethod: draft.acceptanceMethod,
                staffWitnessConfirmed: draft.staffWitnessConfirmed,
                acceptanceNote: draft.acceptanceNote,
                note: draft.note
            };
            const missingFields = describeMissingFinalizeFields(payload);
            if (missingFields.length === 0) {
                const addTenant = (existingHouseBalance) => requestJson("/api/landlord/residents/direct", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                        ...payload,
                        ...draftFields,
                        billingStartDate: payload.leaseStartDate,
                        existingHouseBalance
                    })
                });
                let finalized;
                try {
                    finalized = await addTenant(undefined);
                }
                catch (error) {
                    if (error?.status !== 409 || error?.payload?.code !== "HOUSE_HAS_BALANCE")
                        throw error;
                    const decision = await askHouseBalanceDecision(error, state.houseNumber);
                    if (!decision) {
                        setManagementStatus("Not added. The house's balance was left as it is.");
                        return;
                    }
                    finalized = await addTenant(decision);
                }
                await loadRoomAccount();
                const smsText = finalized.data?.sms?.status === "sent"
                    ? " An onboarding message was sent."
                    : " Share the resident sign-in details manually.";
                const message = `Tenant account created. The resident must review the lease details after signing in.${smsText}`;
                setManagementStatus(message);
                notifyStatus("Tenant account created.");
            }
            else {
                await requestJson("/api/landlord/tenant-agreement-drafts", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ ...payload, ...draftFields })
                });
                await loadRoomAccount();
                setManagementStatus(`Draft saved. Still needed to create the tenant: ${missingFields.join(", ")}.`);
                notifyStatus("Draft saved.");
            }
            return;
        }
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/agreement`, {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
        });
        await loadRoomAccount();
        setManagementStatus("Tenant details saved.");
        notifyStatus("Tenant details saved.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to save tenant details.";
        showError(message);
        setManagementStatus(isDraft ? "Draft save failed." : "Tenant details save failed.");
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function saveRoomRentSetup(event) {
    event.preventDefault();
    if (state.loading || state.formSaving || !canEditRentSetup()) {
        return;
    }
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) {
        return;
    }
    const room = getRoom();
    const roomDefaultMonthlyRentKsh = toOptionalNumber(getFormFieldValue(form, "monthlyRentKsh"));
    const fallbackMonthlyRentKsh = roomDefaultMonthlyRentKsh ??
        toOptionalNumber(room.configuredMonthlyRentKsh ?? room.monthlyRentKsh) ??
        0;
    const currentBalanceKsh = toOptionalNumber(room.rentBalanceKsh) ?? 0;
    const dueDate = dateInputToIso(getFormFieldValue(form, "dueDate"));
    const roomDefaultPaymentDueDay = toOptionalNumber(getFormFieldValue(form, "paymentDueDay"));
    const paymentDueDay = roomDefaultPaymentDueDay ??
        toOptionalNumber(room.configuredPaymentDueDay ?? room.paymentDueDay);
    const roomDefaultGraceDays = toOptionalNumber(getFormFieldValue(form, "rentGraceDays"));
    const depositKsh = toOptionalNumber(getFormFieldValue(form, "depositKsh"));
    const depositPaidKsh = toOptionalNumber(getFormFieldValue(form, "depositPaidKsh"));
    const note = normalizeOptionalString(getFormFieldValue(form, "note"));
    if (!dueDate) {
        showError("Choose the rent due date.");
        return;
    }
    if (depositPaidKsh != null && depositKsh == null) {
        showError("Set the agreed deposit before recording how much has been paid.");
        return;
    }
    if (depositPaidKsh != null && depositKsh != null && depositPaidKsh > depositKsh) {
        showError("Deposit paid cannot be more than the agreed deposit amount.");
        return;
    }
    setRoomFormsSaving(true);
    showError("");
    setManagementStatus("Saving rent setup...");
    try {
        const rentSetupResponse = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rent-setup-sheet`, {
            method: "PUT",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                note,
                rows: [
                    {
                        houseNumber: state.houseNumber,
                        monthlyRentKsh: roomDefaultMonthlyRentKsh == null
                            ? null
                            : Math.round(roomDefaultMonthlyRentKsh),
                        paymentDueDay: roomDefaultPaymentDueDay == null ? null : Math.round(roomDefaultPaymentDueDay),
                        graceDays: roomDefaultGraceDays == null ? null : Math.round(roomDefaultGraceDays),
                        active: true,
                        note
                    }
                ]
            })
        });
        const savedSetupRow = Array.isArray(rentSetupResponse?.data?.rows)
            ? rentSetupResponse.data.rows.find((item) => normalizeHouse(item.houseNumber) === normalizeHouse(state.houseNumber))
            : null;
        const monthlyRentKsh = toOptionalNumber(savedSetupRow?.resolvedMonthlyRentKsh) ?? fallbackMonthlyRentKsh;
        const resolvedPaymentDueDay = toOptionalNumber(savedSetupRow?.resolvedDueDay) ?? paymentDueDay;
        const balanceKsh = currentBalanceKsh ?? monthlyRentKsh;
        await requestJson(`/api/landlord/rent-due/${encodeURIComponent(state.houseNumber)}`, {
            method: "PUT",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                buildingId: state.buildingId,
                monthlyRentKsh,
                balanceKsh,
                dueDate,
                note: note || "House rent setup updated from house account."
            })
        });
        if (getAgreementState().hasActiveResident) {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/agreement`, {
                method: "PUT",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify(buildAgreementPayloadFromRecord({
                    monthlyRentKsh,
                    depositKsh,
                    depositPaidKsh,
                    paymentDueDay: resolvedPaymentDueDay
                }))
            });
        }
        await loadRoomAccount();
        setManagementStatus("Rent setup saved.");
        notifyStatus("Rent setup saved.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to save rent setup.";
        showError(message);
        setManagementStatus("Rent setup save failed.");
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function saveRentBalanceAdjustment(event) {
    event.preventDefault();
    if (state.loading || state.formSaving || !canEditRentSetup())
        return;
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    const room = getRoom();
    const nextBalance = toOptionalNumber(getFormFieldValue(form, "rentBalanceKsh"));
    const reason = String(getFormFieldValue(form, "reason") ?? "").trim();
    const currentBalanceKsh = Math.max(0, Math.round(Number(room.rentBalanceKsh ?? 0)));
    if (nextBalance == null || reason.length < 3) {
        showError("Enter the correct balance and a reason of at least 3 characters.");
        return;
    }
    const nextBalanceKsh = Math.round(nextBalance);
    const confirmed = await confirmBalanceAdjustment({
        currentBalanceKsh,
        nextBalanceKsh,
        targetLabel: `${room.residentName || "Resident"} • House ${normalizeHouse(room.houseNumber || state.houseNumber)}`
    });
    if (!confirmed)
        return;
    setRoomFormsSaving(true);
    showError("");
    setManagementStatus("Updating rent balance...");
    try {
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/houses/${encodeURIComponent(state.houseNumber)}/balance-adjustments`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ rentBalanceKsh: nextBalanceKsh, reason, markChecked: true })
        });
        await loadRoomAccount();
        setFormFieldValue(form, "rentBalanceKsh", String(nextBalanceKsh));
        setFormFieldValue(form, "reason", "");
        setManagementStatus("Rent balance updated. The before/after amounts and reason are in the account audit.");
        notifyStatus("Rent balance updated and audited.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        showError(error instanceof Error ? error.message : "Unable to update rent balance.");
        setManagementStatus("Rent balance was not changed.");
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function savePaymentArrangement(event) {
    event.preventDefault();
    if (state.loading || state.formSaving || !canEditRentSetup())
        return;
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    const promisedDate = String(getFormFieldValue(form, "promisedDate") ?? "").trim();
    const note = normalizeOptionalString(getFormFieldValue(form, "note"));
    if (!promisedDate) {
        showError("Choose the date the resident promised to pay.");
        return;
    }
    setRoomFormsSaving(true);
    showError("");
    setManagementStatus("Recording payment arrangement...");
    try {
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rooms/${encodeURIComponent(state.houseNumber)}/payment-arrangement`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ promisedDate, note })
        });
        await loadRoomAccount();
        setManagementStatus("Payment arrangement recorded and visible to the resident.");
        notifyStatus("Payment arrangement recorded.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        showError(error instanceof Error ? error.message : "Unable to record payment arrangement.");
        setManagementStatus("Payment arrangement could not be saved.");
    }
    finally {
        setRoomFormsSaving(false);
    }
}
async function loadRoomAccount() {
    setLoading(true);
    showError("");
    try {
        const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(state.buildingId)}/rooms/${encodeURIComponent(state.houseNumber)}/ledger`);
        state.role = payload?.role || state.role;
        state.data = payload?.data ?? null;
        renderRoomAccount(state.data);
        roomActions.sync();
        void loadMoveOutNotices();
        setStatus(`Signed in as ${formatRoleLabel(state.role)}. Room account refreshed ${formatDateTime(new Date().toISOString())}.`);
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to load the house account.";
        showError(message);
        setStatus("House account load failed.");
    }
    finally {
        setLoading(false);
    }
}
async function unrecordPayment(button) {
    const action = button?.dataset?.action;
    const paymentId = String(button?.dataset?.paymentId ?? "").trim();
    const amount = String(button?.dataset?.amount ?? "").trim() || "this payment";
    if (!paymentId || (action !== "unrecord-rent-payment" && action !== "unrecord-utility-payment")) {
        return;
    }
    const paymentLabel = action === "unrecord-rent-payment" ? "rent" : "utility";
    const confirmed = window.confirm(`Unrecord ${amount} ${paymentLabel} payment? The house balance will reopen by that amount.`);
    if (!confirmed) {
        return;
    }
    const utilityType = String(button?.dataset?.utilityType ?? "").trim();
    if (action === "unrecord-utility-payment" && !utilityType) {
        showError("Utility type is missing for this payment.");
        return;
    }
    const roomPath = encodeURIComponent(state.houseNumber);
    const paymentPath = encodeURIComponent(paymentId);
    const buildingQuery = `buildingId=${encodeURIComponent(state.buildingId)}`;
    const postUrl = action === "unrecord-rent-payment"
        ? `/api/landlord/rent/${roomPath}/payments/${paymentPath}/unrecord`
        : `/api/landlord/utilities/${encodeURIComponent(utilityType)}/${roomPath}/payments/${paymentPath}/unrecord`;
    const deleteUrl = action === "unrecord-rent-payment"
        ? `/api/landlord/rent/${roomPath}/payments/${paymentPath}?${buildingQuery}`
        : `/api/landlord/utilities/${encodeURIComponent(utilityType)}/${roomPath}/payments/${paymentPath}?${buildingQuery}`;
    setLoading(true);
    showError("");
    button.disabled = true;
    setStatus(`Unrecording ${paymentLabel} payment...`);
    try {
        try {
            await requestJson(postUrl, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    buildingId: state.buildingId
                })
            });
        }
        catch (error) {
            if (!isGenericRouteNotFound(error)) {
                throw error;
            }
            await requestJson(deleteUrl, {
                method: "DELETE"
            });
        }
        await loadRoomAccount();
        setStatus(`${paymentLabel.charAt(0).toUpperCase() + paymentLabel.slice(1)} payment unrecorded.`);
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to unrecord this payment.";
        showError(message);
        setStatus("Payment unrecord failed.");
    }
    finally {
        button.disabled = false;
        setLoading(false);
    }
}
async function editPayment(button) {
    const action = String(button?.dataset?.action ?? "").trim();
    const paymentId = String(button?.dataset?.paymentId ?? "").trim();
    if (!paymentId || (action !== "edit-rent-payment" && action !== "edit-utility-payment")) {
        return;
    }
    let payload;
    try {
        payload = promptForPaymentEdit(button);
    }
    catch (error) {
        showError(error instanceof Error ? error.message : "Unable to open payment editor.");
        return;
    }
    if (!payload) {
        return;
    }
    const utilityType = String(button?.dataset?.utilityType ?? "").trim();
    if (action === "edit-utility-payment" && !utilityType) {
        showError("Utility type is missing for this payment.");
        return;
    }
    const roomPath = encodeURIComponent(state.houseNumber);
    const paymentPath = encodeURIComponent(paymentId);
    const url = action === "edit-rent-payment"
        ? `/api/landlord/rent/${roomPath}/payments/${paymentPath}`
        : `/api/landlord/utilities/${encodeURIComponent(utilityType)}/${roomPath}/payments/${paymentPath}`;
    setLoading(true);
    showError("");
    button.disabled = true;
    setStatus("Saving payment changes...");
    try {
        await requestJson(url, {
            method: "PATCH",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify(payload)
        });
        await loadRoomAccount();
        setStatus("Payment changes saved.");
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to edit this payment.";
        showError(message);
        setStatus("Payment edit failed.");
    }
    finally {
        button.disabled = false;
        setLoading(false);
    }
}
function handlePaymentActionClick(event) {
    if (state.loading || !(event.target instanceof Element)) {
        return;
    }
    const button = event.target.closest("button[data-action]");
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    if (button.dataset.action?.startsWith("edit-")) {
        void editPayment(button);
        return;
    }
    if (button.dataset.action?.startsWith("unrecord-")) {
        void unrecordPayment(button);
    }
}
function handleBillingHoldClick(event) {
    if (state.loading || !(event.target instanceof Element)) {
        return;
    }
    const button = event.target.closest("button[data-action='cancel-billing-hold']");
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    void cancelBillingHold(button);
}
async function signOut() {
    setLoading(true);
    try {
        await requestJson("/api/auth/logout", {
            method: "POST"
        });
    }
    catch (_error) {
    }
    redirectToLogin();
}
async function init() {
    try {
        const route = parseRoomRoute();
        state.buildingId = route.buildingId;
        state.houseNumber = route.houseNumber;
        if (roomRentSetupCorrectionLinkEl instanceof HTMLAnchorElement) {
            const params = new URLSearchParams({
                rentSetup: "1",
                buildingId: state.buildingId,
                houseNumber: state.houseNumber
            });
            roomRentSetupCorrectionLinkEl.href = `/landlord?${params.toString()}`;
        }
        setStatus("Loading house account...");
        await loadRoomAccount();
    }
    catch (error) {
        if (error?.status === 401) {
            redirectToLogin();
            return;
        }
        const message = error instanceof Error ? error.message : "Unable to open this house account.";
        showError(message);
        setStatus("House account unavailable.");
    }
}
roomAccountRefreshBtnEl?.addEventListener("click", () => {
    if (state.loading) {
        return;
    }
    void loadRoomAccount();
});
roomAccountLogoutBtnEl?.addEventListener("click", () => {
    if (state.loading) {
        return;
    }
    void signOut();
});
roomRentPaymentsBodyEl?.addEventListener("click", handlePaymentActionClick);
roomPaymentsBodyEl?.addEventListener("click", handlePaymentActionClick);
roomBillingHoldScopeEl?.addEventListener("change", syncBillingHoldUtilityVisibility);
roomBillingHoldFormEl?.addEventListener("submit", createBillingHold);
roomBillingHoldsEl?.addEventListener("click", handleBillingHoldClick);
roomResidentPhoneFormEl?.addEventListener("submit", saveResidentPhone);
roomResidentPhoneFormEl?.addEventListener("input", syncRoommateShareField);
roomMoveOutNoticeFormEl?.addEventListener("submit", saveMoveOutNotice);
roomPaymentDayFormEl?.addEventListener("submit", savePaymentDay);
roomAgreementFormEl?.addEventListener("submit", saveRoomAgreement);
roomRentSetupFormEl?.addEventListener("submit", saveRoomRentSetup);
roomPaymentArrangementFormEl?.addEventListener("submit", savePaymentArrangement);
roomBalanceAdjustmentFormEl?.addEventListener("submit", saveRentBalanceAdjustment);
roomOpenRentHistoryBtnEl?.addEventListener("click", () => {
    if (roomBillingHistoryDetailsEl instanceof HTMLDetailsElement) {
        roomBillingHistoryDetailsEl.open = true;
    }
    window.requestAnimationFrame(() => {
        roomRentPaymentsSectionEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});
roomRentDueDayDefaultActionEl?.addEventListener("click", (event) => {
    event.preventDefault();
    if (!state.buildingId) {
        return;
    }
    window.location.href = getBuildingRentSetupUrl();
});
roomBalanceConfirmCancelEl?.addEventListener("click", () => {
    closeBalanceConfirmModal(false);
});
roomBalanceConfirmBackdropEl?.addEventListener("click", () => {
    closeBalanceConfirmModal(false);
});
roomBalanceConfirmApplyEl?.addEventListener("click", () => {
    closeBalanceConfirmModal(true);
});
document.addEventListener("click", (event) => {
    if (!(roomBalanceConfirmModalEl instanceof HTMLElement) ||
        roomBalanceConfirmModalEl.classList.contains("hidden")) {
        return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (!target) {
        return;
    }
    if (target.closest("#room-balance-confirm-apply") instanceof HTMLElement) {
        event.preventDefault();
        event.stopPropagation();
        closeBalanceConfirmModal(true);
        return;
    }
    if (target.closest("#room-balance-confirm-cancel") instanceof HTMLElement ||
        target.id === "room-balance-confirm-backdrop") {
        event.preventDefault();
        event.stopPropagation();
        closeBalanceConfirmModal(false);
    }
}, true);
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" &&
        roomBalanceConfirmModalEl instanceof HTMLElement &&
        !roomBalanceConfirmModalEl.classList.contains("hidden")) {
        event.preventDefault();
        closeBalanceConfirmModal(false);
    }
});
roomIdentityDocumentEl?.addEventListener("change", () => {
    try {
        validateRoomIdentityFiles();
        renderIdentityDocumentPreview();
    }
    catch (error) {
        if (roomIdentityDocumentEl instanceof HTMLInputElement) {
            roomIdentityDocumentEl.value = "";
        }
        renderIdentityDocumentPreview();
        showError(error instanceof Error ? error.message : "Invalid ID photo.");
    }
});
setDefaultBillingHoldMonths();
syncBillingHoldUtilityVisibility();
void init();
