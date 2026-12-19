import { initResponsiveTables } from "./mobile-table.js?v=3e39d752dc";
import { askHouseBalanceDecision } from "./choice-dialog.js?v=51d74556a7";
import { loadBuildingSetupStatus, startBuildingSetup } from "./landlord-setup.js?v=dc44be51f2";
import { notifyError, notifyStatus } from "./notifications.js?v=62acc56b74";
import { composeSmsText, describeSmsCost } from "./sms-parts.js?v=839fd2a626";
import { applyHouseSheetImport, buildXlsx, describeHouseSheetPlan, houseSheetRowsFromRegistry, houseSheetTable, parseHouseSheet, prepareHouseSheetImport, readSpreadsheet } from "./house-sheet.js?v=3b029b9a8a";
import { createMeterReadingsView } from "./meter-readings.js?v=4568140d42";
import { createBalancesView } from "./balances-view.js?v=f570ecbff0";
import { createUploadedImageGallery, renderSelectedImagePreviews, uploadImageFiles, validateImageFiles } from "./media-upload.js?v=549f6d7675";
import { applyDocumentBranding, getLandlordPortalTitle, getLandlordShellBrand } from "./portal-branding.js?v=45c0f73cd0";
const LANDLORD_SW_URL = "/resident-sw.js?v=c3d081b975";
const authStatusEl = document.getElementById("auth-status");
const landlordRoleEl = document.getElementById("landlord-role");
const landlordBrandTagEl = document.getElementById("landlord-brand-tag");
const landlordBrandTitleEl = document.getElementById("landlord-brand-title");
const landlordNotificationsBtnEl = document.getElementById("landlord-notifications-btn");
const landlordNotificationsBadgeEl = document.getElementById("landlord-notifications-badge");
const landlordPushAlertsBtnEl = document.getElementById("landlord-push-alerts-btn");
const landlordNotificationsPanelEl = document.getElementById("landlord-notifications-panel");
const landlordNotificationsSummaryEl = document.getElementById("landlord-notifications-summary");
const landlordNotificationsListEl = document.getElementById("landlord-notifications-list");
const landlordNotificationsReadBtnEl = document.getElementById("landlord-notifications-read-btn");
const landlordNotificationsRefreshBtnEl = document.getElementById("landlord-notifications-refresh-btn");
const messageCenterSummaryEl = document.getElementById("message-center-summary");
const messageRulesFormEl = document.getElementById("message-rules-form");
const messageRulesStatusEl = document.getElementById("message-rules-status");
const messageRulesUpdatedEl = document.getElementById("message-rules-updated");
const messageAutomationGuideEl = document.getElementById("message-automation-guide");
const messageRulesEnabledEl = document.getElementById("message-rules-enabled");
const messageRulePaymentReceiptsEl = document.getElementById("message-rule-payment-receipts");
const messageRuleRentRemindersEl = document.getElementById("message-rule-rent-reminders");
const messageRuleUtilityRemindersEl = document.getElementById("message-rule-utility-reminders");
const messageRuleOverdueNoticesEl = document.getElementById("message-rule-overdue-notices");
const messageRuleLateFeesEl = document.getElementById("message-rule-late-fees");
const messageRuleMeterReadingsEl = document.getElementById("message-rule-meter-readings");
const messageRulesSaveBtnEl = document.getElementById("message-rules-save-btn");
const messageCenterFormEl = document.getElementById("message-center-form");
const messageTemplateSelectEl = document.getElementById("message-template-select");
const messageRecipientSummaryEl = document.getElementById("message-recipient-summary");
const messageRecipientScopeEl = document.getElementById("message-recipient-scope");
const messageBuildingFieldEl = document.getElementById("message-building-field");
const messageBuildingSelectEl = document.getElementById("message-building-select");
const messageHouseFieldEl = document.getElementById("message-house-field");
const messageHouseNumberEl = document.getElementById("message-house-number");
const messagePhoneFieldEl = document.getElementById("message-phone-field");
const messagePhoneNumberEl = document.getElementById("message-phone-number");
const messageTitleEl = document.getElementById("message-title");
const messageBodyEl = document.getElementById("message-body");
const messageCharacterCountEl = document.getElementById("message-character-count");
const messageSendBtnEl = document.getElementById("message-send-btn");
const messageDraftBtnEl = document.getElementById("message-draft-btn");
const messageDraftCancelBtnEl = document.getElementById("message-draft-cancel-btn");
const messagesBodyEl = document.getElementById("messages-body");
const refreshMessagesBtnEl = document.getElementById("refresh-messages");
const refreshAllBtnEl = document.getElementById("refresh-all-btn");
const landlordLogoutBtnEl = document.getElementById("landlord-logout-btn");
const landlordGlobalSearchFormEl = document.getElementById("landlord-global-search-form");
const landlordGlobalSearchInputEl = document.getElementById("landlord-global-search-input");
const landlordGlobalSearchBuildingEl = document.getElementById("landlord-global-search-building");
const roomsWorkspacePathSegments = window.location.pathname.split("/").filter(Boolean);
const roomsWorkspaceBuildingId = roomsWorkspacePathSegments.length === 3 &&
    roomsWorkspacePathSegments[0] === "landlord" &&
    roomsWorkspacePathSegments[1] === "rooms"
    ? decodeURIComponent(roomsWorkspacePathSegments[2] ?? "").trim()
    : "";
document.body.classList.toggle("landlord-rooms-route", Boolean(roomsWorkspaceBuildingId));
const metricMetersEl = document.getElementById("metric-meters");
const metricUsersEl = document.getElementById("metric-users");
const metricBillsEl = document.getElementById("metric-bills");
const metricUnpaidEl = document.getElementById("metric-unpaid");
const metricOverdueEl = document.getElementById("metric-overdue");
const metricPaymentsEl = document.getElementById("metric-payments");
const metricBalanceEl = document.getElementById("metric-balance");
const landlordFocusBuildingSelectEl = document.getElementById("landlord-focus-building-select");
const settingsBuildingSelectEl = document.getElementById("settings-building-select");
const settingsSummaryEl = document.getElementById("settings-summary");
const refreshSettingsViewBtnEl = document.getElementById("refresh-settings-view");
const settingsClearCacheBtnEl = document.getElementById("settings-clear-cache-btn");
const settingsClearDataBtnEl = document.getElementById("settings-clear-data-btn");
const buildingDefaultsFormEl = document.getElementById("building-defaults-form");
const buildingDefaultsCopySourceEl = document.getElementById("building-defaults-copy-source");
const buildingDefaultsCopyBtnEl = document.getElementById("building-defaults-copy-btn");
const buildingDefaultsSummaryEl = document.getElementById("building-defaults-summary");
const buildingDefaultsSaveBtnEl = document.getElementById("building-defaults-save-btn");
const buildingDefaultsUtilityBillingModeEl = document.getElementById("building-defaults-utility-billing-mode");
const buildingDefaultsWaterRateEl = document.getElementById("building-defaults-water-rate");
const buildingDefaultsElectricityRateEl = document.getElementById("building-defaults-electricity-rate");
const buildingDefaultsWaterFixedEl = document.getElementById("building-defaults-water-fixed");
const buildingDefaultsElectricityFixedEl = document.getElementById("building-defaults-electricity-fixed");
const buildingDefaultsIncludedWaterUnitsEl = document.getElementById("building-defaults-included-water-units");
const buildingDefaultsIncludedElectricityUnitsEl = document.getElementById("building-defaults-included-electricity-units");
const buildingDefaultsCombinedChargeEl = document.getElementById("building-defaults-combined-charge");
const buildingDefaultsBalanceVisibleDaysEl = document.getElementById("building-defaults-balance-visible-days");
const buildingDefaultsMonthlyRentEl = document.getElementById("building-defaults-monthly-rent");
const buildingDefaultsRentDueDayEl = document.getElementById("building-defaults-rent-due-day");
const buildingDefaultsMeterReadingDayEl = document.getElementById("building-defaults-meter-reading-day");
const buildingDefaultsRentGraceDaysEl = document.getElementById("building-defaults-rent-grace-days");
const buildingDefaultsRentPaymentWindowDaysEl = document.getElementById("building-defaults-rent-payment-window-days");
const buildingDefaultsLatePenaltyEnabledEl = document.getElementById("building-defaults-late-penalty-enabled");
const buildingDefaultsLatePenaltyAmountEl = document.getElementById("building-defaults-late-penalty-amount");
const buildingDefaultsRentEnabledEl = document.getElementById("building-defaults-rent-enabled");
const buildingDefaultsWaterEnabledEl = document.getElementById("building-defaults-water-enabled");
const buildingDefaultsElectricityEnabledEl = document.getElementById("building-defaults-electricity-enabled");
const buildingDefaultsApplicationsEnabledEl = document.getElementById("building-defaults-applications-enabled");
const buildingDefaultsAgreementsEnabledEl = document.getElementById("building-defaults-agreements-enabled");
const buildingDefaultsMaintenanceEnabledEl = document.getElementById("building-defaults-maintenance-enabled");
const buildingDefaultsIncidentsEnabledEl = document.getElementById("building-defaults-incidents-enabled");
const buildingDefaultsCaretakerEnabledEl = document.getElementById("building-defaults-caretaker-enabled");
const buildingDefaultsExpensesEnabledEl = document.getElementById("building-defaults-expenses-enabled");
const buildingDefaultsWifiEnabledEl = document.getElementById("building-defaults-wifi-enabled");
const buildingDefaultsAllowManualRentEl = document.getElementById("building-defaults-allow-manual-rent");
const buildingDefaultsAllowManualUtilityEl = document.getElementById("building-defaults-allow-manual-utility");
const buildingDefaultsAcknowledgeEl = document.getElementById("building-defaults-acknowledge");
const buildingDefaultsNoteEl = document.getElementById("building-defaults-note");
const landlordFocusUnitsEl = document.getElementById("landlord-focus-units");
const landlordFocusResidentsEl = document.getElementById("landlord-focus-residents");
const landlordFocusOpenBillsEl = document.getElementById("landlord-focus-open-bills");
const landlordFocusOutstandingEl = document.getElementById("landlord-focus-outstanding");
const landlordFocusNoteEl = document.getElementById("landlord-focus-note");
const metricCardButtons = [...document.querySelectorAll("[data-metric-target]")];
const landlordNavButtons = [
    ...document.querySelectorAll("[data-landlord-view]")
];
const meterReadingsRootEl = document.getElementById("utilities-registry-section");
const meterReadingsView = createMeterReadingsView({
    root: meterReadingsRootEl,
    requestJson: (url, options) => requestJson(url, options),
    getBuildingId: () => getFocusedBuildingId() || state.selectedRegistryBuildingId || "",
    formatCurrency: (value) => formatCurrency(value),
    onStatus: (message) => setStatus(message),
    onError: (error, fallback) => handleLandlordError(error, fallback),
    onSaved: () => {
        void Promise.all([loadBills(), loadRegistryRows(), loadMeters()]).catch((error) => {
            handleLandlordError(error, "Unable to refresh utility bills.");
        });
    }
});
const balancesView = createBalancesView({
    root: document.getElementById("balances-section"),
    requestJson: (url, options) => requestJson(url, options),
    getBuildingId: () => getFocusedBuildingId() || state.selectedRegistryBuildingId || "",
    formatCurrency: (value) => formatCurrency(value),
    onStatus: (message) => setStatus(message),
    onError: (error, fallback) => handleLandlordError(error, fallback),
    onSaved: () => {
        void Promise.all([loadBills(), loadPayments(), loadRentStatus()]).catch((error) => {
            handleLandlordError(error, "Unable to refresh balances.");
        });
    }
});
const landlordViewPanels = [
    ...document.querySelectorAll("[data-landlord-view-panel]")
];
const meterWorkspaceButtons = [
    ...document.querySelectorAll("[data-meter-workspace]")
];
let activeMeterWorkspace = "readings";
function setActiveMeterWorkspace(next) {
    activeMeterWorkspace = ["readings", "bills", "payments"].includes(next) ? next : "readings";
    document.querySelectorAll("[data-meter-panel]").forEach((panel) => {
        panel.classList.toggle("hidden", panel.dataset.meterPanel !== activeMeterWorkspace);
    });
    meterWorkspaceButtons.forEach((button) => {
        const selected = button.dataset.meterWorkspace === activeMeterWorkspace;
        button.setAttribute("aria-selected", String(selected));
        button.classList.toggle("active", selected);
    });
}
meterWorkspaceButtons.forEach((button) => {
    button.addEventListener("click", () => setActiveMeterWorkspace(button.dataset.meterWorkspace));
});
setActiveMeterWorkspace(activeMeterWorkspace);
const landlordFocusTargetButtons = [
    ...document.querySelectorAll("[data-landlord-focus-target-view]")
];
const openCreateBuildingDrawerButtons = [
    ...document.querySelectorAll('[data-action="open-create-building-drawer"]')
];
const createBuildingDrawerEl = document.getElementById("create-building-drawer");
const closeCreateBuildingDrawerBtnEl = document.getElementById("close-create-building-drawer-btn");
const closeBuildingDrawerBtnEl = document.getElementById("close-building-drawer-btn");
const buildingDrawerEl = document.getElementById("building-drawer");
const buildingDrawerBackdropEl = document.getElementById("building-drawer-backdrop");
const editBuildingDrawerEl = document.getElementById("edit-building-drawer");
const closeEditBuildingDrawerBtnEl = document.getElementById("close-edit-building-drawer-btn");
const editBuildingFormEl = document.getElementById("edit-building-form");
const editBuildingNameEl = document.getElementById("edit-building-name");
const editBuildingCountyEl = document.getElementById("edit-building-county");
const editBuildingAddressEl = document.getElementById("edit-building-address");
let editBuildingId = "";
const residentDrawerEl = document.getElementById("resident-drawer");
const residentDrawerBackdropEl = document.getElementById("resident-drawer-backdrop");
const residentDrawerBodyEl = document.getElementById("resident-drawer-body");
const closeResidentDrawerBtnEl = document.getElementById("close-resident-drawer-btn");
const openDirectTenantDrawerBtnEl = document.getElementById("open-direct-tenant-drawer-btn");
const directTenantDrawerEl = document.getElementById("direct-tenant-drawer");
const directTenantDrawerBackdropEl = document.getElementById("direct-tenant-drawer-backdrop");
const closeDirectTenantDrawerBtnEl = document.getElementById("close-direct-tenant-drawer-btn");
const directTenantFormEl = document.getElementById("direct-tenant-form");
const directTenantBuildingEl = document.getElementById("direct-tenant-building");
const directTenantHouseEl = document.getElementById("direct-tenant-house");
const directTenantNameEl = document.getElementById("direct-tenant-name");
const directTenantPhoneEl = document.getElementById("direct-tenant-phone");
const directTenantIdTypeEl = document.getElementById("direct-tenant-id-type");
const directTenantIdNumberEl = document.getElementById("direct-tenant-id-number");
const directTenantNoteEl = document.getElementById("direct-tenant-note");
const directTenantRentEl = document.getElementById("direct-tenant-monthly-rent");
const directTenantDepositEl = document.getElementById("direct-tenant-deposit");
const directTenantLeaseStartEl = document.getElementById("direct-tenant-lease-start");
const directTenantLeaseEndEl = document.getElementById("direct-tenant-lease-end");
const directTenantBillingStartEl = document.getElementById("direct-tenant-billing-start");
const directTenantDueDayEl = document.getElementById("direct-tenant-due-day");
const tenantWorkspaceRequestCountEl = document.getElementById("tenant-workspace-request-count");
const directTenantStatusEl = document.getElementById("direct-tenant-status");
const directTenantSubmitBtnEl = document.getElementById("direct-tenant-submit-btn");
const directTenantSaveDraftBtnEl = document.getElementById("direct-tenant-save-draft-btn");
const createBuildingFormEl = document.getElementById("create-building-form");
const createBuildingNameEl = document.getElementById("create-building-name");
const createBuildingCountyEl = document.getElementById("create-building-county");
const createBuildingAddressEl = document.getElementById("create-building-address");
const createBuildingHouseNumbersEl = document.getElementById("create-building-house-numbers");
const createBuildingPhotoEl = document.getElementById("create-building-photo");
const buildingFormEl = document.getElementById("building-form");
const roomTargetBuildingEl = document.getElementById("room-target-building");
const buildingHouseNumbersEl = document.getElementById("building-house-numbers");
const buildingHouseFormatEl = document.getElementById("building-house-format");
const buildingHousePrefixEl = document.getElementById("building-house-prefix");
const buildingHouseSeparatorEl = document.getElementById("building-house-separator");
const buildingHouseStartEl = document.getElementById("building-house-start");
const buildingHouseCountEl = document.getElementById("building-house-count");
const buildingHouseStepEl = document.getElementById("building-house-step");
const buildingHouseOrderEl = document.getElementById("building-house-order");
const generateHouseNumbersBtnEl = document.getElementById("generate-house-numbers-btn");
const buildingHousePreviewEl = document.getElementById("building-house-preview");
const buildingCandidateRoomsEl = document.getElementById("building-candidate-rooms");
const buildingCandidateRoomsCountEl = document.getElementById("building-candidate-rooms-count");
const buildingExistingRoomsEl = document.getElementById("building-existing-rooms");
const buildingExistingRoomsSummaryEl = document.getElementById("building-existing-rooms-summary");
const buildingsBodyEl = document.getElementById("buildings-body");
const refreshBuildingsBtnEl = document.getElementById("refresh-buildings");
const buildingManagementSearchEl = document.getElementById("building-management-search");
const buildingManagementSummaryEl = document.getElementById("building-management-summary");
const buildingPhotoFormEl = document.getElementById("building-photo-form");
const buildingPhotoBuildingSelectEl = document.getElementById("building-photo-building-select");
const buildingPhotoFileEl = document.getElementById("building-photo-file");
const buildingPhotoPreviewEl = document.getElementById("building-photo-preview");
const leaseDocumentCardEl = document.getElementById("lease-document-card");
const leaseDocumentFormEl = document.getElementById("lease-document-form");
const leaseDocumentBuildingSelectEl = document.getElementById("lease-document-building-select");
const leaseDocumentFileEl = document.getElementById("lease-document-file");
const leaseDocumentCurrentEl = document.getElementById("lease-document-current");
const leaseDocumentLinkEl = document.getElementById("lease-document-link");
const leaseDocumentRemoveEl = document.getElementById("lease-document-remove");
let leaseDocumentLoadedFor = "";
const ownerStaffManagementPanelEl = document.getElementById("owner-staff-management-panel");
const ownerStaffSummaryEl = document.getElementById("owner-staff-summary");
const ownerStaffFormEl = document.getElementById("owner-staff-form");
const ownerStaffNameEl = document.getElementById("owner-staff-name");
const ownerStaffEmailEl = document.getElementById("owner-staff-email");
const ownerStaffPhoneEl = document.getElementById("owner-staff-phone");
const ownerStaffPasswordEl = document.getElementById("owner-staff-password");
const ownerStaffBuildingsEl = document.getElementById("owner-staff-buildings");
const ownerStaffNoteEl = document.getElementById("owner-staff-note");
const ownerStaffSubmitBtnEl = document.getElementById("owner-staff-submit-btn");
const ownerStaffBodyEl = document.getElementById("owner-staff-body");
const refreshOwnerStaffBtnEl = document.getElementById("refresh-owner-staff");
const caretakerManagementPanelEl = document.getElementById("caretaker-management-panel");
const caretakerFormEl = document.getElementById("caretaker-form");
const caretakerBuildingSelectEl = document.getElementById("caretaker-building-select");
const caretakerIdentifierEl = document.getElementById("caretaker-identifier");
const caretakerHouseNumberEl = document.getElementById("caretaker-house-number");
const caretakerNoteEl = document.getElementById("caretaker-note");
const caretakerRequestsBodyEl = document.getElementById("caretaker-requests-body");
const caretakersBodyEl = document.getElementById("caretakers-body");
const refreshCaretakersBtnEl = document.getElementById("refresh-caretakers");
const applicationStatusFilterEl = document.getElementById("application-status-filter");
const applicationsBodyEl = document.getElementById("applications-body");
const refreshApplicationsBtnEl = document.getElementById("refresh-applications");
const applicationsSummaryEl = document.getElementById("applications-summary");
const applicationsNavBadgeEl = document.getElementById("applications-nav-badge");
const residentsBuildingSelectEl = document.getElementById("residents-building-select");
const residentsStatusFilterEl = document.getElementById("residents-status-filter");
const residentsSearchInputEl = document.getElementById("residents-search-input");
const residentsOpenMatchBtnEl = document.getElementById("residents-open-match-btn");
const residentsOpenRentSheetBtnEl = document.getElementById("residents-open-rent-sheet-btn");
const residentsOverviewEl = document.getElementById("residents-overview");
const residentsSearchSummaryEl = document.getElementById("residents-search-summary");
const roomLedgerSummaryEl = document.getElementById("room-ledger-summary");
const roomLedgerTableEl = document.querySelector(".room-ledger-table");
const roomLedgerSectionEl = document.getElementById("room-ledger-section");
const utilityRoomStatusSectionEl = document.getElementById("utility-room-status-section");
const roomLedgerBodyEl = document.getElementById("room-ledger-body");
const residentSourceTableEl = document.querySelector(".resident-source-table");
const residentsBodyEl = document.getElementById("residents-body");
const refreshResidentsBtnEl = document.getElementById("refresh-residents");
const houseSheetExportBtnEl = document.getElementById("house-sheet-export-btn");
const houseSheetImportBtnEl = document.getElementById("house-sheet-import-btn");
const houseSheetFileEl = document.getElementById("house-sheet-file");
const landlordTicketFilterStatusEl = document.getElementById("landlord-ticket-filter-status");
const landlordTicketFilterQueueEl = document.getElementById("landlord-ticket-filter-queue");
const landlordTicketBuildingSelectEl = document.getElementById("landlord-ticket-building-select");
const landlordTicketsBodyEl = document.getElementById("landlord-tickets-body");
const refreshLandlordTicketsBtnEl = document.getElementById("refresh-landlord-tickets");
const rentStatusBodyEl = document.getElementById("rent-status-body");
const refreshRentStatusBtnEl = document.getElementById("refresh-rent-status");
const rentMonthExpectedEl = document.getElementById("rent-month-expected");
const rentMonthHouseCountEl = document.getElementById("rent-month-house-count");
const rentMonthCollectedEl = document.getElementById("rent-month-collected");
const rentMonthUnpaidEl = document.getElementById("rent-month-unpaid");
const rentMonthRateEl = document.getElementById("rent-month-rate");
const rentMonthReceivedEl = document.getElementById("rent-month-received");
const rentMonthEarlierEl = document.getElementById("rent-month-earlier");
const residentPaymentReportsListEl = document.getElementById("resident-payment-reports-list");
const residentPaymentReportsEmptyEl = document.getElementById("resident-payment-reports-empty");
const refreshResidentPaymentReportsBtnEl = document.getElementById("refresh-resident-payment-reports");
const rentPaymentCorrectionsBtnEl = document.getElementById("rent-payment-corrections-btn");
const collectionsReportBuildingEl = document.getElementById("collections-report-building");
const collectionsReportFromEl = document.getElementById("collections-report-from");
const collectionsReportToEl = document.getElementById("collections-report-to");
const collectionsReportBodyEl = document.getElementById("collections-report-body");
const collectionsReportSummaryEl = document.getElementById("collections-report-summary");
const refreshCollectionsReportBtnEl = document.getElementById("refresh-collections-report");
const exportCollectionsReportBtnEl = document.getElementById("export-collections-report");
const performanceBuildingEl = document.getElementById("building-performance-building");
const performanceMonthEl = document.getElementById("building-performance-month");
const exportBuildingPerformanceBtnEl = document.getElementById("export-building-performance");
const printBuildingPerformanceBtnEl = document.getElementById("print-building-performance");
const performanceDailyChartEl = document.getElementById("performance-daily-chart");
const performanceTypeChartEl = document.getElementById("performance-type-chart");
const performanceTotalChangeEl = document.getElementById("performance-total-change");
const performanceTotalEl = document.getElementById("performance-total-received");
const performanceExpensesEl = document.getElementById("performance-expenses");
const performanceExpenseCountEl = document.getElementById("performance-expense-count");
const performanceNetEl = document.getElementById("performance-net");
const performanceRemittedEl = document.getElementById("performance-remitted");
const performanceRemittanceCountEl = document.getElementById("performance-remittance-count");
const performanceRemittancesEl = document.getElementById("performance-remittances");
const performanceAgentReconciliationBodyEl = document.getElementById("performance-agent-reconciliation-body");
const performanceAgentDisbursementTotalEl = document.getElementById("performance-agent-disbursement-total");
const performanceAgentDisbursementCountEl = document.getElementById("performance-agent-disbursement-count");
const performanceAgentAdvanceOutstandingEl = document.getElementById("performance-agent-advance-outstanding");
const performanceAgentDisbursementsEl = document.getElementById("performance-agent-disbursements");
const performanceAgentAdvanceSettlementsEl = document.getElementById("performance-agent-advance-settlements");
const agentAdvanceSelectEl = document.getElementById("agent-advance-select");
const agentDisbursementFormEl = document.getElementById("agent-disbursement-form");
const agentDisbursementNameEl = document.getElementById("agent-disbursement-name");
const agentDisbursementAmountEl = document.getElementById("agent-disbursement-amount");
const agentDisbursementKindEl = document.getElementById("agent-disbursement-kind");
const agentDisbursementCategoryEl = document.getElementById("agent-disbursement-category");
const agentDisbursementTitleEl = document.getElementById("agent-disbursement-title");
const agentDisbursementDateEl = document.getElementById("agent-disbursement-date");
const agentDisbursementReferenceEl = document.getElementById("agent-disbursement-reference");
const agentDisbursementNoteEl = document.getElementById("agent-disbursement-note");
const agentAdvanceSettlementFormEl = document.getElementById("agent-advance-settlement-form");
const agentAdvanceSettlementKindEl = document.getElementById("agent-advance-settlement-kind");
const agentAdvanceSettlementAmountEl = document.getElementById("agent-advance-settlement-amount");
const agentAdvanceSettlementCategoryEl = document.getElementById("agent-advance-settlement-category");
const agentAdvanceSettlementTitleEl = document.getElementById("agent-advance-settlement-title");
const agentAdvanceSettlementPayeeEl = document.getElementById("agent-advance-settlement-payee");
const agentAdvanceSettlementDateEl = document.getElementById("agent-advance-settlement-date");
const agentAdvanceSettlementReferenceEl = document.getElementById("agent-advance-settlement-reference");
const agentAdvanceSettlementNoteEl = document.getElementById("agent-advance-settlement-note");
let agentDisbursementSubmitting = false;
let agentDisbursementSubmissionId = "";
let agentDisbursementLastPayload = "";
let agentAdvanceSettlementSubmitting = false;
let agentAdvanceSettlementSubmissionId = "";
let agentAdvanceSettlementLastPayload = "";
const agentRemittanceFormEl = document.getElementById("agent-remittance-form");
const agentRemittanceNameEl = document.getElementById("agent-remittance-name");
const agentRemittanceAmountEl = document.getElementById("agent-remittance-amount");
const agentRemittanceDateEl = document.getElementById("agent-remittance-date");
const agentRemittanceReferenceEl = document.getElementById("agent-remittance-reference");
const agentRemittanceNoteEl = document.getElementById("agent-remittance-note");
let agentRemittanceSubmitting = false;
let agentRemittanceSubmissionId = "";
let agentRemittanceLastPayload = "";
const performancePaymentCountEl = document.getElementById("performance-payment-count");
const performanceCollectorsEl = document.getElementById("performance-collectors");
const performanceBreakdownEl = document.getElementById("performance-expense-breakdown");
const performancePaymentsBodyEl = document.getElementById("performance-payments-body");
const paymentCorrectionBuildingSelectEl = document.getElementById("payment-correction-building-select");
const paymentCorrectionHouseEl = document.getElementById("payment-correction-house");
const paymentCorrectionUtilityTypeEl = document.getElementById("payment-correction-utility-type");
const refreshPaymentCorrectionsBtnEl = document.getElementById("refresh-payment-corrections");
const correctionRentPaymentsBodyEl = document.getElementById("correction-rent-payments-body");
const correctionUtilityPaymentsBodyEl = document.getElementById("correction-utility-payments-body");
const keyedPricesBodyEl = document.getElementById("keyed-prices-body");
const billingHoldCorrectionFormEl = document.getElementById("billing-hold-correction-form");
const billingHoldBuildingSelectEl = document.getElementById("billing-hold-building-select");
const billingHoldHouseEl = document.getElementById("billing-hold-house");
const billingHoldScopeEl = document.getElementById("billing-hold-scope");
const billingHoldUtilityTypeEl = document.getElementById("billing-hold-utility-type");
const billingHoldStartMonthEl = document.getElementById("billing-hold-start-month");
const billingHoldEndMonthEl = document.getElementById("billing-hold-end-month");
const billingHoldReasonEl = document.getElementById("billing-hold-reason");
const billingHoldHelpEl = document.getElementById("billing-hold-help");
const rentPaymentFormEl = document.getElementById("rent-payment-form");
const rentPaymentBuildingSelectEl = document.getElementById("rent-payment-building-select");
const rentPaymentHouseEl = document.getElementById("rent-payment-house");
const rentPaymentMonthEl = document.getElementById("rent-payment-month");
const rentPaymentAmountEl = document.getElementById("rent-payment-amount");
const rentPaymentDepositAmountEl = document.getElementById("rent-payment-deposit-amount");
const rentPaymentAllocationHelpEl = document.getElementById("rent-payment-allocation-help");
const rentPaymentProviderEl = document.getElementById("rent-payment-provider");
const rentPaymentPaidAtEl = document.getElementById("rent-payment-paid-at");
const rentPaymentReferenceEl = document.getElementById("rent-payment-reference");
const rentPaymentCollectedByEl = document.getElementById("rent-payment-collected-by");
const rentPaymentDestinationEl = document.getElementById("rent-payment-destination");
const rentPaymentHelpEl = document.getElementById("rent-payment-help");
const rentPaymentDetailsEl = document.getElementById("rent-payment-details");
const openRentSheetBtnEl = document.getElementById("open-rent-sheet-btn");
const rentSheetBackdropEl = document.getElementById("rent-sheet-backdrop");
const rentSheetModalEl = document.getElementById("rent-sheet-modal");
const closeRentSheetBtnEl = document.getElementById("close-rent-sheet-btn");
const rentSheetFormEl = document.getElementById("rent-sheet-form");
const rentSheetBuildingSelectEl = document.getElementById("rent-sheet-building-select");
const rentSheetDefaultMonthlyRentEl = document.getElementById("rent-sheet-default-monthly-rent");
const rentSheetDefaultDepositEl = document.getElementById("rent-sheet-default-deposit");
const rentSheetDefaultUtilityDepositEl = document.getElementById("rent-sheet-default-utility-deposit");
const rentSheetDefaultDueDayEl = document.getElementById("rent-sheet-default-due-day");
const rentSheetDefaultGraceDaysEl = document.getElementById("rent-sheet-default-grace-days");
const rentSheetChargeStartDateEl = document.getElementById("rent-sheet-charge-start-date");
const rentSheetNoteEl = document.getElementById("rent-sheet-note");
const rentSheetBodyEl = document.getElementById("rent-sheet-body");
const rentSheetSubmitBtnEl = document.getElementById("rent-sheet-submit-btn");
const rentSheetReloadBtnEl = document.getElementById("rent-sheet-reload-btn");
const rentSheetStatusEl = document.getElementById("rent-sheet-status");
const paymentAccessBodyEl = document.getElementById("payment-access-body");
const refreshPaymentAccessBtnEl = document.getElementById("refresh-payment-access");
const paymentProfilesBodyEl = document.getElementById("payment-profiles-body");
const paymentProfilesSummaryEl = document.getElementById("payment-profiles-summary");
const refreshPaymentProfilesBtnEl = document.getElementById("refresh-payment-profiles");
const paymentInstructionsBodyEl = document.getElementById("payment-instructions-body");
const paymentInstructionsSummaryEl = document.getElementById("payment-instructions-summary");
const refreshPaymentInstructionsBtnEl = document.getElementById("refresh-payment-instructions");
const refreshOverviewDashboardBtnEl = document.getElementById("refresh-overview-dashboard");
const overviewCollectionsBodyEl = document.getElementById("overview-collections-body");
const houseActionsModalEl = document.getElementById("house-actions-modal");
const houseActionsBackdropEl = document.getElementById("house-actions-backdrop");
const houseActionsTitleEl = document.getElementById("house-actions-title");
const closeHouseActionsBtnEl = document.getElementById("close-house-actions-btn");
const houseActionsOpenPageBtnEl = document.getElementById("house-actions-open-page-btn");
let houseActionsTarget = { buildingId: "", houseNumber: "" };
const houseActionsView = houseActionsModalEl
    ? createBalancesView({
        root: houseActionsModalEl,
        requestJson: (url, options) => requestJson(url, options),
        getBuildingId: () => houseActionsTarget.buildingId,
        onlyHouse: () => houseActionsTarget.houseNumber,
        formatCurrency: (value) => formatCurrency(value),
        onStatus: (message) => setStatus(message),
        onError: (error, fallback) => handleLandlordError(error, fallback),
        onSaved: () => {
            void Promise.all([loadRentStatus(), loadBills(), loadPayments(), loadResidents()]).catch((error) => {
                handleLandlordError(error, "Unable to refresh balances.");
            });
        }
    })
    : null;
const overviewRoomBuildingSelectEl = document.getElementById("overview-room-building-select");
const overviewRoomSearchInputEl = document.getElementById("overview-room-search-input");
const overviewOpenRoomBtnEl = document.getElementById("overview-open-room-btn");
const overviewDailyHeadingEl = document.getElementById("overview-daily-heading");
const overviewDailyCollectedEl = document.getElementById("overview-daily-collected");
const overviewDailyOutstandingEl = document.getElementById("overview-daily-outstanding");
const overviewDailyUnpaidEl = document.getElementById("overview-daily-unpaid");
const overviewDailyIssuesEl = document.getElementById("overview-daily-issues");
const overviewDailyRequestsEl = document.getElementById("overview-daily-requests");
const overviewDailyVacantEl = document.getElementById("overview-daily-vacant");
const dashboardActionButtons = [...document.querySelectorAll("[data-dashboard-action]")];
const registryBuildingSelectEl = document.getElementById("registry-building-select");
const overviewUtilityPaymentBackdropEl = document.getElementById("overview-utility-payment-backdrop");
const overviewUtilityPaymentModalEl = document.getElementById("overview-utility-payment-modal");
const closeOverviewUtilityPaymentBtnEl = document.getElementById("close-overview-utility-payment-btn");
const overviewUtilityPaymentFormEl = document.getElementById("overview-utility-payment-form");
const overviewUtilityPaymentSummaryEl = document.getElementById("overview-utility-payment-summary");
const overviewUtilityPaymentBuildingEl = document.getElementById("overview-utility-payment-building");
const overviewUtilityPaymentHouseEl = document.getElementById("overview-utility-payment-house");
const overviewUtilityPaymentTypeLabelEl = document.getElementById("overview-utility-payment-type-label");
const overviewUtilityPaymentMonthEl = document.getElementById("overview-utility-payment-month");
const overviewUtilityPaymentAmountEl = document.getElementById("overview-utility-payment-amount");
const overviewUtilityPaymentPaidAtEl = document.getElementById("overview-utility-payment-paid-at");
const overviewUtilityPaymentReferenceEl = document.getElementById("overview-utility-payment-reference");
const overviewUtilityPaymentHelpEl = document.getElementById("overview-utility-payment-help");
const overviewUtilityPaymentSubmitBtnEl = document.getElementById("overview-utility-payment-submit-btn");
const moveOutSettlementBackdropEl = document.getElementById("move-out-settlement-backdrop");
const moveOutSettlementModalEl = document.getElementById("move-out-settlement-modal");
const closeMoveOutSettlementBtnEl = document.getElementById("close-move-out-settlement-btn");
const moveOutSettlementFormEl = document.getElementById("move-out-settlement-form");
const moveOutSettlementSummaryEl = document.getElementById("move-out-settlement-summary");
const moveOutSettlementTotalsEl = document.getElementById("move-out-settlement-totals");
const moveOutSettlementNoteEl = document.getElementById("move-out-settlement-note");
const moveOutSettlementHelpEl = document.getElementById("move-out-settlement-help");
const moveOutSettlementSubmitBtnEl = document.getElementById("move-out-settlement-submit-btn");
const utilityRoomSummaryBodyEls = [
    ...document.querySelectorAll("[data-utility-room-summary-body]")
];
const utilityBillsBodyEl = document.getElementById("utility-bills-body");
const utilityPaymentFormEl = document.getElementById("utility-payment-form");
const utilityPaymentTypeEl = document.getElementById("utility-payment-type");
const utilityPaymentHouseEl = document.getElementById("utility-payment-house");
const utilityPaymentMonthEl = document.getElementById("utility-payment-month");
const utilityPaymentAmountEl = document.getElementById("utility-payment-amount");
const utilityPaymentProviderEl = document.getElementById("utility-payment-provider");
const utilityPaymentPaidAtEl = document.getElementById("utility-payment-paid-at");
const utilityPaymentReferenceEl = document.getElementById("utility-payment-reference");
const utilityPaymentNoteEl = document.getElementById("utility-payment-note");
const utilityPaymentCollectedByEl = document.getElementById("utility-payment-collected-by");
const utilityPaymentDestinationEl = document.getElementById("utility-payment-destination");
function bindCollectionDestination(destinationElement, collectorElement) {
    if (!(destinationElement instanceof HTMLSelectElement) || !(collectorElement instanceof HTMLInputElement))
        return;
    const sync = () => {
        const isAgent = destinationElement.value === "agent";
        collectorElement.required = isAgent;
        collectorElement.placeholder = isAgent ? "Agent name (required)" : "Agent name, if applicable";
    };
    destinationElement.addEventListener("change", sync);
    sync();
}
bindCollectionDestination(rentPaymentDestinationEl, rentPaymentCollectedByEl);
bindCollectionDestination(utilityPaymentDestinationEl, utilityPaymentCollectedByEl);
if (overviewUtilityPaymentFormEl instanceof HTMLFormElement) {
    bindCollectionDestination(overviewUtilityPaymentFormEl.querySelector("[name=collectionDestination]"), overviewUtilityPaymentFormEl.querySelector("[name=collectedByName]"));
}
const utilityPaymentHelpEl = document.getElementById("utility-payment-help");
const utilityPaymentsBodyEl = document.getElementById("utility-payments-body");
const refreshPaymentsBtnEl = document.getElementById("refresh-payments");
const expenditureFormEl = document.getElementById("expenditure-form");
const expenditureMonthEl = document.getElementById("expense-dashboard-month");
const expenditureSummaryEl = document.getElementById("expense-dashboard-summary");
const expenditureMonthTotalEl = document.getElementById("expense-dashboard-month-total");
const expenditureMonthCountEl = document.getElementById("expense-dashboard-month-count");
const expenditureLandlordTotalEl = document.getElementById("expense-dashboard-landlord-total");
const expenditureRecoverableTotalEl = document.getElementById("expense-dashboard-recoverable-total");
const expenditureCommonElectricityEl = document.getElementById("expense-dashboard-common-electricity-total");
const expenditureCommonWaterEl = document.getElementById("expense-dashboard-common-water-total");
const expenditureSharedServicesEl = document.getElementById("expense-dashboard-shared-services-total");
const expenditureBreakdownBodyEl = document.getElementById("expense-dashboard-breakdown-body");
const expenditureHouseNumberEl = document.getElementById("expenditure-house-number");
const expenditureCategoryEl = document.getElementById("expenditure-category");
const expenditureAmountEl = document.getElementById("expenditure-amount");
const expenditureTitleEl = document.getElementById("expenditure-title");
const expenditureNoteEl = document.getElementById("expenditure-note");
const expenditurePaidAtEl = document.getElementById("expenditure-paid-at");
const expenditurePayeeEl = document.getElementById("expenditure-payee");
const expenditureChargeableEl = document.getElementById("expenditure-chargeable");
const expenditureSubmitBtnEl = document.getElementById("expenditure-submit-btn");
const expendituresBodyEl = document.getElementById("expenditures-body");
const refreshExpendituresBtnEl = document.getElementById("refresh-expenditures");
const moveOutSettlementReportSummaryEl = document.getElementById("move-out-settlement-report-summary");
const moveOutSettlementsBodyEl = document.getElementById("move-out-settlements-body");
const refreshMoveOutSettlementsBtnEl = document.getElementById("refresh-move-out-settlements");
const landlordErrorEl = document.getElementById("landlord-error");
const state = {
    role: "-",
    billsLoaded: false,
    paymentsLoaded: false,
    activeLandlordView: "overview",
    buildings: [],
    buildingById: new Map(),
    applications: [],
    pendingApplicationsCount: 0,
    rentStatus: [],
    selectedRentPaymentBuildingId: "",
    selectedRentSheetBuildingId: "",
    rentSheetDefaults: {
        monthlyRentKsh: null,
        depositKsh: null,
        dueDay: null,
        graceDays: 0,
        chargeStartDate: ""
    },
    rentSheetRows: [],
    paymentAccess: [],
    paymentAccessByBuildingId: new Map(),
    paymentProfiles: [],
    buildingPaymentProfiles: [],
    buildingPaymentProfileByBuildingId: new Map(),
    buildingPaymentInstructions: [],
    buildingPaymentInstructionByBuildingId: new Map(),
    selectedRoomBuildingId: "",
    selectedRegistryBuildingId: "",
    selectedCaretakerBuildingId: "",
    selectedTicketBuildingId: "",
    residentUsersCount: 0,
    registryRows: [],
    registryRoomByKey: new Map(),
    utilityRateDefaults: null,
    utilitySheetBuildingConfiguration: null,
    utilitySheetMonthlyCombinedCharge: null,
    ownerStaff: [],
    ownerStaffLimit: 3,
    ownerStaffRemaining: 0,
    ownerNotifications: [],
    ownerNotificationsUnreadCount: 0,
    ownerNotificationsOpen: false,
    messages: [],
    messageDraftId: "",
    messageCenterSms: {
        enabled: false,
        provider: "",
        senderId: "",
        pricePerPartKsh: null
    },
    automaticMessageRules: {
        buildingId: "",
        buildingName: "",
        automaticSmsEnabled: false,
        paymentReceiptsEnabled: false,
        rentRemindersEnabled: false,
        utilityRemindersEnabled: false,
        overdueNoticesEnabled: false,
        lateFeeNoticesEnabled: false,
        meterReadingReceiptsEnabled: false,
        rentPaymentWindowDays: 5,
        rentGraceDays: 5,
        lateRentPenaltyEnabled: false,
        lateRentPenaltyAmountKsh: 0,
        updatedAt: ""
    },
    selectedMessageBuildingId: "",
    landlordPushConfig: null,
    landlordPushSubscriptionEndpoint: "",
    caretakerRequests: [],
    caretakers: [],
    tickets: [],
    residentDirectory: [],
    residentDirectoryByKey: new Map(),
    buildingManagementQuery: "",
    selectedResidentsBuildingId: "",
    selectedOverviewRoomBuildingId: "all",
    residentStatusFilter: "all",
    residentSearchQuery: "",
    selectedResident: null,
    selectedResidentAgreement: null,
    selectedResidentAgreementError: "",
    residentAgreementLoading: false,
    meters: [],
    meterByKey: new Map(),
    bills: [],
    latestUtilityBillByKey: new Map(),
    utilityBillByMonthKey: new Map(),
    registryReadingBills: [],
    registryReadingBillByKey: new Map(),
    utilityRoomSummaryByKey: new Map(),
    payments: [],
    rentPayments: [],
    collectionsReportPayments: [],
    selectedPaymentCorrectionBuildingId: "all",
    expenditures: [],
    expenditureSummary: null,
    expenditureTotalEntries: 0,
    moveOutSettlements: [],
    moveOutSettlement: null
};
const BUILDING_PHOTO_LIMIT = 1;
const APPLICATION_REFRESH_INTERVAL_MS = 30_000;
const UTILITY_BALANCE_VISIBILITY_WINDOW_DAYS = 7;
const buildingLabelCollator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base"
});
let landlordSwRegistrationPromise = null;
let landlordDeferredHydrationPromise = null;
initResponsiveTables();
function normalizeLookupBuildingId(buildingId) {
    return String(buildingId ?? "").trim();
}
function buildingHouseLookupKey(buildingId, houseNumber) {
    const normalizedHouse = normalizeHouse(houseNumber);
    if (!normalizedHouse) {
        return "";
    }
    return `${normalizeLookupBuildingId(buildingId)}::${normalizedHouse}`;
}
function utilityBuildingHouseLookupKey(utilityType, buildingId, houseNumber) {
    const normalizedHouse = normalizeHouse(houseNumber);
    if (!normalizedHouse) {
        return "";
    }
    return `${String(utilityType ?? "").trim().toLowerCase()}::${normalizeLookupBuildingId(buildingId)}::${normalizedHouse}`;
}
function utilityBuildingHouseMonthLookupKey(utilityType, buildingId, houseNumber, billingMonth) {
    const baseKey = utilityBuildingHouseLookupKey(utilityType, buildingId, houseNumber);
    const normalizedMonth = toBillingMonth(billingMonth);
    if (!baseKey || !normalizedMonth) {
        return "";
    }
    return `${baseKey}::${normalizedMonth}`;
}
function buildRoomIndex(rows) {
    const index = new Map();
    (Array.isArray(rows) ? rows : []).forEach((item) => {
        const key = buildingHouseLookupKey(item.buildingId, item.houseNumber);
        if (key) {
            index.set(key, item);
        }
    });
    return index;
}
function buildMeterIndex(rows) {
    const index = new Map();
    (Array.isArray(rows) ? rows : []).forEach((item) => {
        const key = utilityBuildingHouseLookupKey(item.utilityType, item.buildingId, item.houseNumber);
        if (key) {
            index.set(key, item);
        }
    });
    return index;
}
function buildLatestUtilityBillIndex(rows) {
    const index = new Map();
    (Array.isArray(rows) ? rows : []).forEach((item) => {
        const key = utilityBuildingHouseLookupKey(item.utilityType, item.buildingId, item.houseNumber);
        if (!key) {
            return;
        }
        const current = index.get(key);
        if (!current) {
            index.set(key, item);
            return;
        }
        const currentMonth = String(current.billingMonth ?? "");
        const nextMonth = String(item.billingMonth ?? "");
        if (nextMonth > currentMonth) {
            index.set(key, item);
            return;
        }
        if (nextMonth === currentMonth) {
            const currentUpdated = String(current.updatedAt ?? "");
            const nextUpdated = String(item.updatedAt ?? "");
            if (nextUpdated > currentUpdated) {
                index.set(key, item);
            }
        }
    });
    return index;
}
function buildUtilityBillMonthIndex(rows) {
    const index = new Map();
    (Array.isArray(rows) ? rows : []).forEach((item) => {
        const key = utilityBuildingHouseMonthLookupKey(item.utilityType, item.buildingId, item.houseNumber, item.billingMonth);
        if (!key) {
            return;
        }
        const current = index.get(key);
        if (!current) {
            index.set(key, item);
            return;
        }
        const currentUpdated = String(current.updatedAt ?? "");
        const nextUpdated = String(item.updatedAt ?? "");
        if (nextUpdated > currentUpdated) {
            index.set(key, item);
        }
    });
    return index;
}
function setBuildings(rows) {
    state.buildings = Array.isArray(rows) ? rows : [];
    state.buildingById = new Map(state.buildings
        .map((item) => [normalizeLookupBuildingId(item.id), item])
        .filter(([key]) => Boolean(key)));
    renderBuildingRoomDrawerState();
    syncPaymentCorrectionBuildingOptions();
    applyBuildingModulesUi();
}
function buildingHasModule(buildingId, key) {
    return state.buildingById?.get(normalizeLookupBuildingId(buildingId))?.modules?.[key] !== false;
}
function anyBuildingHasModule(key) {
    return state.buildings.length === 0 || state.buildings.some((item) => item?.modules?.[key] !== false);
}
function applyBuildingModulesUi() {
    const expenses = anyBuildingHasModule("expenseTracking");
    document.querySelector('[data-landlord-view="expenses"]')?.classList.toggle("module-off", !expenses);
    document.getElementById("expenditure-form")?.classList.toggle("module-off", !expenses);
    document.getElementById("caretaker-management-panel")?.classList.toggle("module-off", !anyBuildingHasModule("caretaker"));
    document.getElementById("rent-payment-form")?.classList.toggle("module-off", !anyBuildingHasModule("manualRentPosting"));
    document.getElementById("utility-payment-form")?.classList.toggle("module-off", !anyBuildingHasModule("manualUtilityPosting"));
}
function setPaymentAccess(rows) {
    state.paymentAccess = Array.isArray(rows) ? rows : [];
    state.paymentAccessByBuildingId = new Map(state.paymentAccess
        .map((item) => [normalizeLookupBuildingId(item.buildingId), item])
        .filter(([key]) => Boolean(key)));
}
function setPaymentProfiles(payload) {
    const profiles = Array.isArray(payload?.profiles) ? payload.profiles : [];
    const assignments = Array.isArray(payload?.assignments) ? payload.assignments : [];
    state.paymentProfiles = profiles;
    state.buildingPaymentProfiles = assignments;
    state.buildingPaymentProfileByBuildingId = new Map(assignments
        .map((item) => [normalizeLookupBuildingId(item.buildingId), item])
        .filter(([key]) => Boolean(key)));
}
function setPaymentInstructions(rows) {
    const instructions = Array.isArray(rows) ? rows : [];
    state.buildingPaymentInstructions = instructions;
    state.buildingPaymentInstructionByBuildingId = new Map(instructions
        .map((item) => [normalizeLookupBuildingId(item.buildingId), item])
        .filter(([key]) => Boolean(key)));
}
function setRegistryRows(rows) {
    state.registryRows = Array.isArray(rows) ? rows : [];
    state.registryRoomByKey = buildRoomIndex(state.registryRows);
    renderNotBilledHouses();
}
function describeNotBilled(billing) {
    const rentOff = billing?.rent?.billed === false;
    const utilitiesOff = billing?.utilities?.billed === false;
    const utilityType = billing?.utilities?.utilityType;
    const utilityLabel = utilityType === "water" ? "Water" : utilityType === "electricity" ? "Electricity" : "Utilities";
    if (rentOff && utilitiesOff)
        return `Rent and ${utilityLabel.toLowerCase()}`;
    if (rentOff)
        return "Rent";
    if (utilitiesOff)
        return utilityLabel;
    return "";
}
function renderNotBilledHouses() {
    const card = document.getElementById("not-billed-card");
    const body = document.getElementById("not-billed-body");
    const summary = document.getElementById("not-billed-summary");
    if (!(card instanceof HTMLElement) || !(body instanceof HTMLElement) || !(summary instanceof HTMLElement)) {
        return;
    }
    const selected = getSelectedSettingsBuildingId();
    const buildingId = selected && selected !== "all" ? normalizeLookupBuildingId(selected) : "";
    const rows = (Array.isArray(state.registryRows) ? state.registryRows : []).filter((item) => !buildingId || getRecordBuildingId(item) === buildingId);
    card.classList.toggle("hidden", !rows.some((item) => item?.billing));
    const notBilled = rows
        .filter((item) => describeNotBilled(item?.billing))
        .sort(compareStableRoomOrder);
    summary.textContent = notBilled.length
        ? `${notBilled.length} house${notBilled.length === 1 ? "" : "s"}`
        : "Every house is billed.";
    body.innerHTML = notBilled
        .map((item) => {
        const { rent, utilities } = item.billing;
        const reasons = [...new Set([rent?.billed === false ? rent.reason : "", utilities?.billed === false ? utilities.reason : ""].filter(Boolean))];
        const untils = [...new Set([rent, utilities].filter((charge) => charge?.billed === false).map((charge) => charge.untilMonth ? formatBillingMonth(charge.untilMonth) : "Until resumed"))];
        return `<tr>
        <td>${escapeHtml(item.houseNumber)}</td>
        <td>${escapeHtml(describeNotBilled(item.billing))}</td>
        <td>${escapeHtml(reasons.join(" · ") || "-")}</td>
        <td>${escapeHtml(untils.join(" · "))}</td>
        <td><button type="button" data-action="open-room-account" data-building-id="${escapeHtml(getRecordBuildingId(item))}" data-house-number="${escapeHtml(item.houseNumber)}">Open</button></td>
      </tr>`;
    })
        .join("");
}
document.getElementById("not-billed-body")?.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-action='open-room-account']") : null;
    if (!(button instanceof HTMLElement)) {
        return;
    }
    openRoomAccountPage(button.dataset.buildingId, button.dataset.houseNumber);
});
function setResidentDirectory(rows) {
    state.residentDirectory = Array.isArray(rows) ? rows : [];
    state.residentDirectoryByKey = buildRoomIndex(state.residentDirectory);
    renderBuildingRoomDrawerState();
}
function setMeters(rows) {
    state.meters = Array.isArray(rows) ? rows : [];
    state.meterByKey = buildMeterIndex(state.meters);
}
function setBills(rows) {
    state.bills = Array.isArray(rows) ? rows : [];
    state.latestUtilityBillByKey = buildLatestUtilityBillIndex(state.bills);
    state.utilityBillByMonthKey = buildUtilityBillMonthIndex(state.bills);
    state.utilityRoomSummaryByKey = new Map();
}
function setRegistryReadingBills(rows) {
    state.registryReadingBills = Array.isArray(rows) ? rows : [];
    state.registryReadingBillByKey = buildUtilityBillMonthIndex(state.registryReadingBills);
}
function getBuildingRecord(buildingId) {
    const normalizedBuildingId = normalizeLookupBuildingId(buildingId);
    if (!normalizedBuildingId) {
        return null;
    }
    return state.buildingById.get(normalizedBuildingId) ?? null;
}
function getPaymentAccessRecord(buildingId) {
    const normalizedBuildingId = normalizeLookupBuildingId(buildingId);
    if (!normalizedBuildingId) {
        return null;
    }
    return state.paymentAccessByBuildingId.get(normalizedBuildingId) ?? null;
}
function getIndexedRoom(index, buildingId, houseNumber) {
    const exactKey = buildingHouseLookupKey(buildingId, houseNumber);
    if (!exactKey) {
        return null;
    }
    return index.get(exactKey) ?? index.get(buildingHouseLookupKey("", houseNumber)) ?? null;
}
function setStatus(message) {
    const formatted = formatHouseManagementText(message);
    authStatusEl.textContent = formatted;
    notifyStatus(formatted);
}
function showError(message) {
    const formatted = formatHouseManagementText(message);
    landlordErrorEl.textContent = formatted;
    landlordErrorEl.classList.remove("hidden");
    notifyError(formatted);
}
function clearError() {
    landlordErrorEl.textContent = "";
    landlordErrorEl.classList.add("hidden");
}
function formatHouseManagementText(message) {
    return String(message ?? "")
        .replace(/\bcaretakers\b/gi, (match) => match[0] === "C" ? "House managers" : "house managers")
        .replace(/\bcaretaker\b/gi, (match) => match[0] === "C" ? "House manager" : "house manager");
}
function formatRoleLabel(role) {
    return role === "caretaker" ? "house manager" : role;
}
function isCaretakerRole() {
    return state.role === "caretaker";
}
function isStaffRole() {
    return state.role === "staff";
}
function isOwnerAccessRole() {
    return state.role === "landlord" || state.role === "admin" || state.role === "root_admin";
}
function isLandlordViewAvailableForRole(view) {
    const normalizedView = String(view ?? "").trim();
    if (normalizedView === "performance") {
        return isOwnerAccessRole() || isStaffRole();
    }
    if (isCaretakerRole()) {
        return (normalizedView === "overview" ||
            normalizedView === "tenants" ||
            normalizedView === "meters" ||
            normalizedView === "rent" ||
            normalizedView === "balances" ||
            normalizedView === "applications" ||
            normalizedView === "reports" ||
            normalizedView === "followup");
    }
    if (isStaffRole()) {
        return normalizedView !== "settings";
    }
    if (!isOwnerAccessRole() && normalizedView === "settings") {
        return false;
    }
    return true;
}
function getDefaultLandlordViewForRole() {
    return "overview";
}
function syncRoleScopedNavigation() {
    [...landlordNavButtons, ...landlordFocusTargetButtons].forEach((button) => {
        if (!(button instanceof HTMLButtonElement)) {
            return;
        }
        const view = button.dataset.landlordView || button.dataset.landlordFocusTargetView || "";
        button.classList.toggle("hidden", !isLandlordViewAvailableForRole(view));
    });
}
const applicationsNavButtonEl = landlordNavButtons.find((button) => button instanceof HTMLButtonElement && button.dataset.landlordView === "applications");
function updateApplicationsIndicator() {
    const pendingCount = Number(state.pendingApplicationsCount ?? 0);
    const hasPending = pendingCount > 0;
    const summary = hasPending
        ? String(pendingCount) + " resident access request" + (pendingCount === 1 ? "" : "s") + " waiting for review."
        : "No resident access requests are waiting for review.";
    if (applicationsSummaryEl instanceof HTMLElement) {
        applicationsSummaryEl.textContent = summary;
    }
    if (applicationsNavBadgeEl instanceof HTMLElement) {
        applicationsNavBadgeEl.textContent = String(pendingCount);
        applicationsNavBadgeEl.classList.toggle("hidden", !hasPending);
    }
    if (applicationsNavButtonEl instanceof HTMLButtonElement) {
        applicationsNavButtonEl.classList.toggle("has-alert", hasPending);
    }
    if (tenantWorkspaceRequestCountEl instanceof HTMLElement) {
        tenantWorkspaceRequestCountEl.textContent = hasPending ? " · " + pendingCount : "";
    }
}
function isOwnerAlertRole() {
    return isOwnerAccessRole() || isStaffRole() || isCaretakerRole();
}
function updateOwnerNotificationControls() {
    const owner = isOwnerAlertRole();
    const unreadCount = Number(state.ownerNotificationsUnreadCount ?? 0);
    if (landlordNotificationsBtnEl instanceof HTMLButtonElement) {
        landlordNotificationsBtnEl.classList.toggle("hidden", !owner);
        landlordNotificationsBtnEl.setAttribute("aria-expanded", state.ownerNotificationsOpen ? "true" : "false");
        landlordNotificationsBtnEl.classList.toggle("has-alert", owner && unreadCount > 0);
    }
    if (landlordNotificationsBadgeEl instanceof HTMLElement) {
        landlordNotificationsBadgeEl.textContent = String(unreadCount);
        landlordNotificationsBadgeEl.classList.toggle("hidden", !owner || unreadCount <= 0);
    }
    if (landlordNotificationsPanelEl instanceof HTMLElement) {
        landlordNotificationsPanelEl.classList.toggle("hidden", !owner || !state.ownerNotificationsOpen);
    }
    renderLandlordPushControls();
}
function renderOwnerNotifications() {
    updateOwnerNotificationControls();
    if (!(landlordNotificationsListEl instanceof HTMLElement)) {
        return;
    }
    const notifications = Array.isArray(state.ownerNotifications)
        ? state.ownerNotifications
        : [];
    const unreadCount = Number(state.ownerNotificationsUnreadCount ?? 0);
    if (landlordNotificationsSummaryEl instanceof HTMLElement) {
        landlordNotificationsSummaryEl.textContent =
            notifications.length === 0
                ? "No owner alerts yet."
                : `${unreadCount} unread of ${notifications.length} recent alert${notifications.length === 1 ? "" : "s"}.`;
    }
    if (landlordNotificationsReadBtnEl instanceof HTMLButtonElement) {
        landlordNotificationsReadBtnEl.disabled = unreadCount <= 0;
    }
    landlordNotificationsListEl.replaceChildren();
    if (notifications.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "No manager actions have created owner alerts yet.";
        landlordNotificationsListEl.append(empty);
        return;
    }
    notifications.slice(0, 30).forEach((notification) => {
        const item = document.createElement(notification.url ? "a" : "article");
        item.className = `landlord-notification-item ${notification.read ? "is-read" : "is-unread"}`;
        if (notification.url) {
            item.href = notification.url;
        }
        const head = document.createElement("div");
        head.className = "landlord-notification-item-head";
        const title = document.createElement("strong");
        title.textContent = notification.title || "Owner Alert";
        const chip = document.createElement("span");
        chip.className = `landlord-notification-chip chip-${notification.level || "info"}`;
        chip.textContent = notification.level || "info";
        head.append(title, chip);
        const message = document.createElement("p");
        message.textContent = notification.message || "";
        const meta = document.createElement("small");
        const metaParts = [
            notification.buildingName || notification.buildingId,
            notification.houseNumber ? `House ${notification.houseNumber}` : "",
            notification.actorName ? `By ${notification.actorName}` : "",
            formatDateTime(notification.createdAt)
        ].filter(Boolean);
        meta.textContent = metaParts.join(" • ");
        item.append(head, message, meta);
        landlordNotificationsListEl.append(item);
    });
}
function setMessageCenterData(data = {}) {
    state.messageCenterSms = {
        enabled: Boolean(data.sms?.enabled),
        provider: String(data.sms?.provider ?? ""),
        senderId: String(data.sms?.senderId ?? ""),
        pricePerPartKsh: Number(data.sms?.pricePerPartKsh) || null
    };
    state.messages = Array.isArray(data.messages) ? data.messages : [];
    if (data.automaticRules) {
        setAutomaticMessageRules(data.automaticRules);
    }
}
function setAutomaticMessageRules(rules = {}) {
    state.automaticMessageRules = {
        buildingId: String(rules.buildingId ?? state.selectedMessageBuildingId ?? ""),
        buildingName: String(rules.buildingName ?? ""),
        automaticSmsEnabled: rules.automaticSmsEnabled === true,
        paymentReceiptsEnabled: typeof rules.paymentReceiptsEnabled === "boolean"
            ? rules.paymentReceiptsEnabled
            : false,
        rentRemindersEnabled: typeof rules.rentRemindersEnabled === "boolean"
            ? rules.rentRemindersEnabled
            : false,
        utilityRemindersEnabled: typeof rules.utilityRemindersEnabled === "boolean"
            ? rules.utilityRemindersEnabled
            : false,
        overdueNoticesEnabled: typeof rules.overdueNoticesEnabled === "boolean"
            ? rules.overdueNoticesEnabled
            : false,
        lateFeeNoticesEnabled: typeof rules.lateFeeNoticesEnabled === "boolean"
            ? rules.lateFeeNoticesEnabled
            : false,
        meterReadingReceiptsEnabled: typeof rules.meterReadingReceiptsEnabled === "boolean"
            ? rules.meterReadingReceiptsEnabled
            : false,
        rentPaymentWindowDays: Math.max(1, Number(rules.rentPaymentWindowDays ?? 5)),
        rentGraceDays: Math.max(0, Number(rules.rentGraceDays ?? 5)),
        lateRentPenaltyEnabled: rules.lateRentPenaltyEnabled === true,
        lateRentPenaltyAmountKsh: Math.max(0, Number(rules.lateRentPenaltyAmountKsh ?? 0)),
        updatedAt: String(rules.updatedAt ?? "")
    };
}
function renderMessageCenterBuildingOptions() {
    if (!(messageBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    const current = state.selectedMessageBuildingId ||
        messageBuildingSelectEl.value ||
        getFocusedBuildingId();
    messageBuildingSelectEl.replaceChildren();
    if (state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        messageBuildingSelectEl.append(option);
        state.selectedMessageBuildingId = "";
        return;
    }
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building, building.id);
        messageBuildingSelectEl.append(option);
    });
    const nextValue = state.buildings.some((building) => building.id === current)
        ? current
        : state.buildings[0]?.id ?? "";
    messageBuildingSelectEl.value = nextValue;
    state.selectedMessageBuildingId = nextValue;
}
function renderAutomaticMessageRules() {
    const rules = state.automaticMessageRules ?? {};
    const selectedBuildingId = String(state.selectedMessageBuildingId || "").trim();
    const buildingName = rules.buildingName ||
        getBuildingDisplayNameById(selectedBuildingId, selectedBuildingId || "building");
    if (messageRulesStatusEl instanceof HTMLElement) {
        messageRulesStatusEl.textContent = selectedBuildingId
            ? `Rules for ${buildingName}`
            : "Select a building";
    }
    if (messageRulesUpdatedEl instanceof HTMLElement) {
        messageRulesUpdatedEl.textContent = rules.updatedAt
            ? `Updated ${formatDateTime(rules.updatedAt)}`
            : "";
    }
    const disabled = !selectedBuildingId;
    if (messageRulesEnabledEl instanceof HTMLInputElement) {
        messageRulesEnabledEl.checked = rules.automaticSmsEnabled === true;
        messageRulesEnabledEl.disabled = disabled;
    }
    const pairs = [
        [messageRulePaymentReceiptsEl, rules.paymentReceiptsEnabled],
        [messageRuleRentRemindersEl, rules.rentRemindersEnabled],
        [messageRuleUtilityRemindersEl, rules.utilityRemindersEnabled],
        [messageRuleOverdueNoticesEl, rules.overdueNoticesEnabled],
        [messageRuleLateFeesEl, rules.lateFeeNoticesEnabled],
        [messageRuleMeterReadingsEl, rules.meterReadingReceiptsEnabled]
    ];
    pairs.forEach(([element, checked]) => {
        if (element instanceof HTMLInputElement) {
            element.checked = checked === true;
            element.disabled = disabled;
        }
    });
    if (messageRulesSaveBtnEl instanceof HTMLButtonElement) {
        messageRulesSaveBtnEl.disabled = disabled;
    }
    renderMessageAutomationGuide(rules, disabled);
}
function renderMessageAutomationGuide(rules, disabled = false) {
    if (!(messageAutomationGuideEl instanceof HTMLElement))
        return;
    const paymentDays = Math.max(1, Math.round(Number(rules.rentPaymentWindowDays ?? 5)));
    const graceDays = Math.max(0, Math.round(Number(rules.rentGraceDays ?? 5)));
    const penaltyAmount = Math.max(0, Math.round(Number(rules.lateRentPenaltyAmountKsh ?? 0)));
    const automaticSmsEnabled = rules.automaticSmsEnabled === true;
    const feeConfigured = rules.lateRentPenaltyEnabled === true && penaltyAmount > 0;
    const feeSmsEnabled = automaticSmsEnabled && rules.lateFeeNoticesEnabled === true;
    const overdueStartsOn = paymentDays === 1 ? "after the due day" : `after ${paymentDays} payment-window days`;
    const feeStartsOn = `the end of each house's ${paymentDays}-day payment window plus its configured grace period`;
    const items = [
        {
            name: "Rent reminders",
            active: automaticSmsEnabled && rules.rentRemindersEnabled === true,
            trigger: "3 days before, 1 day before, and on the configured due date when rent remains unpaid. A house billing hold suppresses a reminder for that cycle.",
            example: "Rent balance KSh [balance] is due [in 3 days / tomorrow / today]."
        },
        {
            name: "Rent overdue notice",
            active: automaticSmsEnabled && rules.overdueNoticesEnabled === true,
            trigger: `Starts ${overdueStartsOn}; repeats at most once per calendar week while a balance remains. An active payment promise suppresses it until its promised date.`,
            example: "Our records show KSh [balance] in unpaid rent. Your grace period runs through [date]. Please pay by then, or contact management if you've already paid."
        },
        {
            name: "Late-fee warning",
            active: feeSmsEnabled && feeConfigured,
            trigger: feeConfigured
                ? `One day before the fee can apply (${feeStartsOn}), only if rent is still unpaid and that billing cycle is not on hold.`
                : "Unavailable until a positive late-fee amount is configured and late fees are enabled for this building.",
            example: feeConfigured
                ? `From [date], a late fee of ${formatCurrency(penaltyAmount)} may apply under your tenancy terms.`
                : "No late-fee warning is sent while fees are disabled."
        },
        {
            name: "Late fee applied",
            active: feeSmsEnabled && feeConfigured,
            trigger: feeConfigured
                ? `At the first billing refresh after ${feeStartsOn}, if a balance remains and the cycle is not on hold. The fee is applied once per billing month.`
                : "No fee is applied or announced while fees are disabled.",
            example: feeConfigured
                ? `A late fee of ${formatCurrency(penaltyAmount)} has been added to your rent balance.`
                : "No late-fee message is sent."
        },
        {
            name: "Payment arrangement",
            active: automaticSmsEnabled && rules.rentRemindersEnabled === true,
            trigger: "When management records a payment promise, the tenant is notified immediately and reminded the day before and on the promised date. A promise cannot be extended while its balance remains unpaid; a missed promise stays locked until the balance is cleared. A current promise suppresses ordinary rent reminders until its date.",
            example: "Management recorded your agreement to pay KSh [balance] by [promised date]."
        },
        {
            name: "Utility reminders",
            active: automaticSmsEnabled && rules.utilityRemindersEnabled === true,
            trigger: "3 days before and 1 day before a utility bill is due, then at most once per calendar week while it remains unpaid.",
            example: "[Water / Electricity] balance KSh [balance] is due [date] / overdue."
        },
        {
            name: "Payment receipts",
            active: automaticSmsEnabled && rules.paymentReceiptsEnabled === true,
            trigger: "Future rent and utility receipts are sent after payment is recorded. When you enable this, recent receipts missed while it was off are added to drafts for review, not sent automatically.",
            example: "Payment of KSh [amount] received. Updated balance: KSh [balance]."
        },
        {
            name: "Meter reading confirmation",
            active: automaticSmsEnabled && rules.meterReadingReceiptsEnabled === true,
            trigger: "After a meter reading is accepted and saved for the house.",
            example: "Your [water / electricity] reading is recorded. View the updated bill in your resident account."
        }
    ];
    messageAutomationGuideEl.replaceChildren();
    const heading = document.createElement("h4");
    heading.textContent = "Automated message conditions";
    const intro = document.createElement("p");
    intro.className = "status-text";
    intro.textContent = `${automaticSmsEnabled ? "Automatic SMS is enabled for this building." : "Automatic SMS is paused for this building; no automated messages will be sent."} Rent timing uses each house's due date, the ${paymentDays}-day payment window, and ${graceDays} additional grace day${graceDays === 1 ? "" : "s"}. A house-level grace setting overrides the building setting. Fee settings are building-wide.`;
    const table = document.createElement("div");
    table.className = "message-automation-list";
    for (const item of items) {
        const row = document.createElement("article");
        row.className = "message-automation-item";
        const title = document.createElement("div");
        title.className = "message-automation-title";
        const name = document.createElement("strong");
        name.textContent = item.name;
        const badge = document.createElement("span");
        const enabled = !disabled && item.active;
        badge.className = `message-automation-state${enabled ? " is-active" : ""}`;
        badge.textContent = disabled ? "Select a building" : enabled ? "Active" : "Off";
        title.append(name, badge);
        const condition = document.createElement("p");
        condition.textContent = item.trigger;
        const example = document.createElement("small");
        example.textContent = `Message: ${item.example}`;
        row.append(title, condition, example);
        table.append(row);
    }
    const deliveryNote = document.createElement("p");
    deliveryNote.className = "message-automation-note";
    deliveryNote.textContent = "SMS delivery also requires an active provider, a verified resident account, and the resident's SMS and relevant billing notification preferences. An on-time payment promise suppresses ordinary rent reminders and overdue notices. Fee timing continues to follow the building's configured fee policy. Other event-driven messages include account verification or password reset on request, and move-out acknowledgement after management confirms the notice.";
    messageAutomationGuideEl.append(heading, intro, table, deliveryNote);
}
const MESSAGE_TEMPLATES = {
    rent_due: {
        title: "Rent due reminder",
        body: "Rent of KSh [AMOUNT] is due on [DATE]. Please pay by then. If already paid, please disregard."
    },
    rent_overdue: {
        title: "Rent overdue",
        body: "Rent balance KSh [BALANCE] is overdue. Grace runs through [DATE]. Please pay by then or contact management if already paid."
    },
    rent_promise_confirmed: {
        title: "Payment promise recorded",
        body: "We recorded your promise to pay KSh [AMOUNT] by [DATE]. Please keep this date. Contact management if already paid."
    },
    rent_promise_due: {
        title: "Promised payment due today",
        body: "Your promised rent payment of KSh [AMOUNT] is due today, [DATE]. Please pay today. If already paid, please disregard."
    },
    rent_promise_missed: {
        title: "Missed payment promise",
        body: "We have not recorded the payment promised by [DATE]. KSh [BALANCE] remains due. Please contact management today."
    },
    rent_payment_day: {
        title: "Rent payment date",
        body: "Rent is due on the [DAY] of each month. Please contact management if you have questions about your payment date."
    },
    rent_reminder: {
        title: "Rent reminder",
        body: "Your rent payment is due. Check your resident account for the balance and due date: housing.captyn.shop"
    },
    payment_received: {
        title: "Rent payment received",
        body: "We received KSh [AMOUNT] for rent on [DATE]. Check your resident account for your updated balance."
    },
    deposit_request: {
        title: "Deposit request",
        body: "Pay your agreed rent deposit of KSh [AMOUNT] by [DATE]. Use [METHOD] and share proof. Contact management if already paid."
    },
    deposit_received: {
        title: "Deposit payment received",
        body: "We received KSh [AMOUNT] toward your rent deposit. Remaining deposit: KSh [BALANCE]. Contact management if this is incorrect."
    },
    utility_reminder: {
        title: "Utility bill reminder",
        body: "Your [UTILITY] bill of KSh [AMOUNT] is due on [DATE]. Please pay by then. If already paid, please disregard."
    },
    utility_overdue: {
        title: "Utility bill overdue",
        body: "Your [UTILITY] balance of KSh [BALANCE] for [MONTH] is overdue. Please pay or contact management if already paid."
    },
    utility_payment_received: {
        title: "Utility payment received",
        body: "We received KSh [AMOUNT] for your [UTILITY] bill for [MONTH]. Check your resident account for the updated balance."
    },
    meter_reading: {
        title: "Meter reading update",
        body: "Your [UTILITY] meter reading of [READING] units was recorded on [DATE]. Check your resident account for the bill."
    },
    late_fee_warning: {
        title: "Possible late fee",
        body: "If rent remains unpaid from [DATE], a late fee of KSh [AMOUNT] may apply under your tenancy terms."
    },
    late_fee: {
        title: "Late fee applied",
        body: "A late fee of KSh [AMOUNT] has been added to your rent balance. Check your resident account for the updated amount."
    },
    maintenance: {
        title: "Maintenance update",
        body: "View the maintenance update in your resident account: https://housing.captyn.shop"
    }
};
function applyMessageTemplate() {
    const templateKey = String(messageTemplateSelectEl?.value || "");
    const template = Object.prototype.hasOwnProperty.call(MESSAGE_TEMPLATES, templateKey)
        ? MESSAGE_TEMPLATES[templateKey]
        : null;
    if (!template)
        return;
    if (messageTitleEl instanceof HTMLInputElement)
        messageTitleEl.value = template.title;
    if (messageBodyEl instanceof HTMLTextAreaElement)
        messageBodyEl.value = template.body;
    updateMessageCharacterCount();
}
function getMessagePhoneNumbers() {
    return String(messagePhoneNumberEl?.value || "")
        .split(/[\n,;]+/)
        .map((phone) => phone.trim())
        .filter(Boolean);
}
function updateMessageCenterRecipientFields() {
    const scope = String(messageRecipientScopeEl?.value || "room");
    const caretaker = isCaretakerRole();
    const canMessageAllBuildings = state.role === "admin" || state.role === "root_admin";
    if (messageRecipientScopeEl instanceof HTMLSelectElement) {
        const phoneOption = [...messageRecipientScopeEl.options].find((option) => option.value === "phone");
        const allBuildingsOption = [...messageRecipientScopeEl.options].find((option) => option.value === "all_buildings");
        if (phoneOption) {
            phoneOption.disabled = caretaker;
        }
        if (allBuildingsOption) {
            allBuildingsOption.disabled = !canMessageAllBuildings;
        }
        if (caretaker && scope === "phone") {
            messageRecipientScopeEl.value = "room";
        }
        else if (!canMessageAllBuildings && scope === "all_buildings") {
            messageRecipientScopeEl.value = "room";
        }
    }
    const nextScope = String(messageRecipientScopeEl?.value || "room");
    messageBuildingFieldEl?.classList.toggle("hidden", nextScope === "phone" || nextScope === "all_buildings");
    messageHouseFieldEl?.classList.toggle("hidden", nextScope !== "room");
    messagePhoneFieldEl?.classList.toggle("hidden", nextScope !== "phone");
    if (messageHouseNumberEl instanceof HTMLInputElement) {
        messageHouseNumberEl.required = nextScope === "room";
    }
    if (messagePhoneNumberEl instanceof HTMLTextAreaElement) {
        messagePhoneNumberEl.required = nextScope === "phone";
    }
    if (messageRecipientSummaryEl instanceof HTMLElement) {
        const buildingName = getBuildingDisplayNameById(String(messageBuildingSelectEl?.value || state.selectedMessageBuildingId || ""), "the selected building");
        const houseNumber = String(messageHouseNumberEl?.value || "").trim();
        const phoneNumbers = getMessagePhoneNumbers();
        messageRecipientSummaryEl.textContent = nextScope === "all_buildings"
            ? "This sends to all active tenants across CAPTYN Housing."
            : nextScope === "building"
                ? `This sends to all active tenants in ${buildingName}.`
                : nextScope === "phone"
                    ? phoneNumbers.length > 3
                        ? "Choose no more than 3 phone numbers."
                        : phoneNumbers.length === 1
                            ? `This sends to ${phoneNumbers[0]}.`
                            : phoneNumbers.length > 1
                                ? `This sends to ${phoneNumbers.length} phone numbers.`
                                : "Enter one or more numbers, separated by commas or new lines."
                    : (houseNumber ? `This sends to the active resident in House ${houseNumber} at ${buildingName}.` : `This sends to one house in ${buildingName}. Enter a house number.`);
    }
    updateMessageCharacterCount();
}
function updateMessageCharacterCount() {
    if (!(messageCharacterCountEl instanceof HTMLElement)) {
        return;
    }
    const title = String(messageTitleEl?.value ?? "").trim();
    const body = String(messageBodyEl?.value ?? "").trim();
    const length = title ? `${title}: ${body}`.length : body.length;
    const overLimit = length > 1000;
    const hasUnfilledFields = /\[[^\]]+\]/.test(`${title} ${body}`);
    const cost = describeSmsCost(composeSmsText(title, body), state.messageCenterSms?.pricePerPartKsh);
    messageCharacterCountEl.textContent = `${length}/1000${cost.label ? ` · ${cost.label}` : ""}${hasUnfilledFields ? " · Replace bracketed fields" : ""}`;
    messageCharacterCountEl.classList.toggle("is-over-limit", overLimit);
    messageCharacterCountEl.classList.toggle("is-multi-sms", !overLimit && cost.parts > 1);
    if (messageSendBtnEl instanceof HTMLButtonElement) {
        const phoneScope = String(messageRecipientScopeEl?.value || "room") === "phone";
        const phoneNumbers = getMessagePhoneNumbers();
        messageSendBtnEl.disabled = !state.messageCenterSms?.enabled || state.buildings.length === 0 || !body || overLimit || hasUnfilledFields || (phoneScope && (!phoneNumbers.length || phoneNumbers.length > 3));
    }
}
function renderMessageCenter() {
    renderMessageCenterBuildingOptions();
    updateMessageCenterRecipientFields();
    const editingDraft = Boolean(state.messageDraftId);
    [messageRecipientScopeEl, messageBuildingSelectEl, messageHouseNumberEl].forEach((element) => {
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
            element.disabled = editingDraft;
        }
    });
    updateMessageCharacterCount();
    renderAutomaticMessageRules();
    const sms = state.messageCenterSms ?? {};
    const messages = Array.isArray(state.messages) ? state.messages : [];
    const draftCount = messages.filter((message) => message.status === "draft").length;
    if (messageCenterSummaryEl instanceof HTMLElement) {
        messageCenterSummaryEl.textContent = !sms.enabled
            ? `SMS is not set up yet.${draftCount ? ` ${draftCount} unsent draft${draftCount === 1 ? "" : "s"} saved.` : ""}`
            : draftCount
                ? `${draftCount} unsent draft${draftCount === 1 ? "" : "s"}. Edit or send when ready.`
                : "";
    }
    if (messageSendBtnEl instanceof HTMLButtonElement) {
        const title = String(messageTitleEl?.value || "").trim();
        const body = String(messageBodyEl?.value || "").trim();
        const length = title ? `${title}: ${body}`.length : body.length;
        messageSendBtnEl.disabled = !sms.enabled || state.buildings.length === 0 || !body || length > 1000;
        messageSendBtnEl.textContent = state.messageDraftId ? "Send Draft" : "Send SMS";
    }
    if (messageDraftBtnEl instanceof HTMLButtonElement) {
        messageDraftBtnEl.textContent = state.messageDraftId ? "Update Draft" : "Save Draft";
        messageDraftBtnEl.disabled = String(messageRecipientScopeEl?.value || "room") !== "room" || state.buildings.length === 0;
    }
    if (messageDraftCancelBtnEl instanceof HTMLButtonElement) {
        messageDraftCancelBtnEl.classList.toggle("hidden", !state.messageDraftId);
    }
    if (!(messagesBodyEl instanceof HTMLElement)) {
        return;
    }
    if (messages.length === 0) {
        messagesBodyEl.innerHTML = '<tr><td colspan="8">No SMS activity or drafts yet.</td></tr>';
        return;
    }
    messagesBodyEl.innerHTML = messages
        .map((message) => {
        const status = String(message.status || "sent");
        const recipientName = message.recipientName || "Tenant";
        const phone = message.recipientPhoneMask || "";
        const building = message.buildingName ||
            getBuildingNameById(message.buildingId) ||
            message.buildingId ||
            "";
        const scopeParts = [
            message.recipientKind === "building"
                ? "Building"
                : message.recipientKind === "phone"
                    ? "Phone"
                    : "House No.",
            building,
            message.houseNumber ? `House ${message.houseNumber}` : ""
        ].filter(Boolean);
        const sender = message.actor?.name || message.actor?.role || message.source || "-";
        const title = String(message.title || "").trim();
        const error = message.error
            ? `<small>${escapeHtml(message.error)}</small>`
            : `<small>${escapeHtml(message.source || "")}</small>`;
        const actions = status === "draft"
            ? `<span class="action-row"><button type="button" data-message-action="edit-draft" data-message-id="${escapeHtml(message.id)}">Edit</button><button type="button" data-message-action="send-draft" data-message-id="${escapeHtml(message.id)}" ${sms.enabled ? "" : "disabled"}>Send Now</button></span>`
            : "-";
        return `
        <tr>
          <td>${escapeHtml(formatDateTime(message.createdAt))}</td>
          <td><span class="message-status-pill is-${escapeHtml(status)}">${escapeHtml(status)}</span></td>
          <td>
            <span class="message-recipient-cell">
              <strong>${escapeHtml(recipientName)}</strong>
              <small>${escapeHtml(phone || "-")}</small>
            </span>
          </td>
          <td>${escapeHtml(scopeParts.join(" • ") || "-")}</td>
          <td>
            <span class="message-body-cell">
              ${title ? `<strong>${escapeHtml(title)}</strong>` : ""}
              <span>${escapeHtml(message.body || "")}</span>
              ${error}
            </span>
          </td>
          <td>${escapeHtml(sender)}</td>
          <td>${escapeHtml(message.provider || "-")}</td>
          <td>${actions}</td>
        </tr>
      `;
    })
        .join("");
}
function applyRoleCapabilities() {
    const caretaker = isCaretakerRole();
    const staff = isStaffRole();
    const ownerAccess = isOwnerAccessRole();
    document.body.classList.toggle("landlord-staff-role", staff);
    document.body.classList.toggle("landlord-caretaker-role", caretaker);
    document.body.classList.toggle("landlord-simple-manager-role", staff || caretaker);
    syncRoleScopedNavigation();
    if (!isLandlordViewAvailableForRole(state.activeLandlordView)) {
        setActiveLandlordView(getDefaultLandlordViewForRole());
    }
    if (ownerStaffManagementPanelEl instanceof HTMLElement) {
        ownerStaffManagementPanelEl.classList.toggle("hidden", !ownerAccess);
    }
    if (caretakerManagementPanelEl instanceof HTMLElement) {
        caretakerManagementPanelEl.classList.toggle("hidden", caretaker);
    }
    openCreateBuildingDrawerButtons.forEach((button) => {
        if (!(button instanceof HTMLButtonElement)) {
            return;
        }
        button.classList.toggle("hidden", !ownerAccess);
    });
    if (openRentSheetBtnEl instanceof HTMLButtonElement) {
        openRentSheetBtnEl.classList.toggle("hidden", caretaker);
    }
    if (openDirectTenantDrawerBtnEl instanceof HTMLButtonElement) {
        openDirectTenantDrawerBtnEl.classList.toggle("hidden", caretaker);
    }
    updateOwnerNotificationControls();
    renderMessageCenter();
    renderSettingsPanel();
}
function redirectToLogin() {
    window.location.href = "/landlord/login";
}
function getBuildingNameById(buildingId) {
    return getBuildingRecord(buildingId)?.name ?? "";
}
function getBuildingDisplayName(building, fallback = "Building") {
    const name = String(building?.name ?? "").trim();
    return name || fallback;
}
function getBuildingDisplayNameById(buildingId, fallback = "Selected building") {
    return getBuildingDisplayName(getBuildingRecord(buildingId), fallback);
}
function compareBuildingRecords(a, b) {
    const nameComparison = buildingLabelCollator.compare(String(a?.name ?? ""), String(b?.name ?? ""));
    if (nameComparison !== 0) {
        return nameComparison;
    }
    return buildingLabelCollator.compare(String(a?.id ?? ""), String(b?.id ?? ""));
}
function getFocusedBuildingId() {
    const candidates = [
        state.selectedRegistryBuildingId,
        state.selectedRoomBuildingId,
        state.selectedCaretakerBuildingId,
        state.selectedRentPaymentBuildingId,
        state.buildings[0]?.id
    ];
    for (const candidate of candidates) {
        const normalizedBuildingId = normalizeLookupBuildingId(candidate);
        if (normalizedBuildingId && state.buildingById.has(normalizedBuildingId)) {
            return normalizedBuildingId;
        }
    }
    return "";
}
function resolveActiveLandlordBuildingName() {
    const candidates = [
        getFocusedBuildingId(),
        state.selectedResidentsBuildingId,
        state.selectedOverviewRoomBuildingId,
        state.selectedTicketBuildingId
    ];
    for (const candidate of candidates) {
        const buildingName = getBuildingNameById(candidate);
        if (buildingName) {
            return buildingName;
        }
    }
    return "";
}
function updateLandlordBranding() {
    const buildingName = resolveActiveLandlordBuildingName();
    const shellBrand = getLandlordShellBrand(buildingName);
    const portalTitle = getLandlordPortalTitle(buildingName);
    if (landlordBrandTagEl instanceof HTMLElement) {
        landlordBrandTagEl.textContent = shellBrand;
    }
    if (landlordBrandTitleEl instanceof HTMLElement) {
        landlordBrandTitleEl.textContent = portalTitle;
    }
    applyDocumentBranding(portalTitle, shellBrand);
}
function setActiveLandlordView(nextView, options = {}) {
    const previousView = state.activeLandlordView;
    const requestedView = String(nextView ?? "").trim();
    const normalizedView = requestedView === "residents"
        ? "tenants"
        : requestedView === "utilities"
            ? "meters"
            : requestedView;
    const requestedTargetView = normalizedView === "overview" ||
        normalizedView === "buildings" ||
        normalizedView === "settings" ||
        normalizedView === "applications" ||
        normalizedView === "messages" ||
        normalizedView === "tenants" ||
        normalizedView === "meters" ||
        normalizedView === "rent" ||
        normalizedView === "expenses" ||
        normalizedView === "balances" ||
        normalizedView === "reports" ||
        normalizedView === "performance" ||
        normalizedView === "followup"
        ? normalizedView
        : "overview";
    const targetView = isLandlordViewAvailableForRole(requestedTargetView)
        ? requestedTargetView
        : getDefaultLandlordViewForRole();
    state.activeLandlordView = targetView;
    landlordNavButtons.forEach((button) => {
        if (!(button instanceof HTMLButtonElement)) {
            return;
        }
        button.classList.toggle("active", (button.dataset.landlordView || button.dataset.landlordFocusTargetView) === targetView);
    });
    landlordViewPanels.forEach((panel) => {
        if (!(panel instanceof HTMLElement)) {
            return;
        }
        panel.classList.toggle("hidden", panel.dataset.landlordViewPanel !== targetView);
    });
    document.body.dataset.landlordView = targetView;
    const activeNavButton = landlordNavButtons.find((button) => button.classList.contains("active"));
    const navStrip = activeNavButton?.parentElement;
    if (activeNavButton instanceof HTMLElement && navStrip && navStrip.scrollWidth > navStrip.clientWidth) {
        navStrip.scrollTo({
            left: activeNavButton.offsetLeft - (navStrip.clientWidth - activeNavButton.offsetWidth) / 2,
            behavior: "smooth"
        });
    }
    if (targetView === "balances" && previousView !== "balances" && !options.skipLoad) {
        void balancesView.load().catch((error) => {
            handleLandlordError(error, "Unable to load balances.");
        });
    }
    if (targetView === "expenses" && (previousView !== "expenses" || options.forceLoad) && !options.skipLoad) {
        void loadExpenditures().catch((error) => handleLandlordError(error, "Unable to load expenditure."));
    }
    if (targetView === "performance" && !options.skipLoad) {
        ensureBuildingPerformanceLoaded(options.forceLoad || previousView !== "performance");
    }
    if (targetView === "reports" && (previousView !== "reports" || options.forceLoad) && !options.skipLoad) {
        syncCollectionsReportBuildingOptions();
        void loadCollectionsReport().catch((error) => {
            handleLandlordError(error, "Unable to load the collections report.");
        });
    }
    if (targetView === "settings" && previousView !== "settings" && !options.skipLoad) {
        syncSettingsBuildingOptions();
        void loadAutomaticMessageRules(getSelectedSettingsBuildingId()).catch((error) => {
            handleLandlordError(error, "Unable to load automatic SMS.");
        });
    }
    if (targetView === "followup" && (previousView !== "followup" || options.forceLoad) && !options.skipLoad) {
        void loadLandlordTickets().catch((error) => {
            handleLandlordError(error, "Unable to load resident issues.");
        });
    }
    if (targetView === "meters") {
        setActiveMeterWorkspace(activeMeterWorkspace);
    }
    if (targetView === "meters" && (previousView !== "meters" || options.forceLoad) && !options.skipLoad) {
        void loadMetersView().catch((error) => {
            handleLandlordError(error, "Unable to load meters.");
        });
    }
}
function scrollToLandlordSection(sectionId) {
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            const section = document.getElementById(sectionId);
            if (!(section instanceof HTMLElement)) {
                return;
            }
            if (section instanceof HTMLDetailsElement) {
                section.open = true;
            }
            section.closest("details")?.setAttribute("open", "");
            const top = Math.max(0, window.scrollY + section.getBoundingClientRect().top - 16);
            window.scrollTo({ top, behavior: "smooth" });
        });
    });
}
function openMetricTarget(target) {
    switch (target) {
        case "meters":
            setActiveLandlordView("meters");
            scrollToLandlordSection("utilities-registry-section");
            void loadMetersView().catch((error) => {
                handleLandlordError(error, "Unable to open meter setup.");
            });
            break;
        case "users":
            setActiveLandlordView("tenants");
            scrollToLandlordSection("residents-section");
            break;
        case "posted-bills":
            setActiveLandlordView("meters");
            scrollToLandlordSection("utilities-bills-section");
            break;
        case "payments":
            setActiveLandlordView("overview");
            scrollToLandlordSection("overview-collections-section");
            break;
        case "unpaid-bills":
        case "overdue-bills":
            setActiveLandlordView("tenants");
            scrollToLandlordSection("residents-section");
            break;
        case "outstanding":
            setActiveLandlordView("tenants");
            scrollToLandlordSection("residents-section");
            break;
        default:
            setActiveLandlordView("overview");
            break;
    }
}
function openCreateBuildingDrawer() {
    if (!(createBuildingDrawerEl instanceof HTMLElement)) {
        return;
    }
    if (!isOwnerAccessRole()) {
        showError("Landlord access is required to create buildings.");
        return;
    }
    if (buildingDrawerEl instanceof HTMLElement) {
        buildingDrawerEl.classList.add("hidden");
    }
    createBuildingDrawerEl.classList.remove("hidden");
    if (buildingDrawerBackdropEl instanceof HTMLElement) {
        buildingDrawerBackdropEl.classList.remove("hidden");
    }
}
function closeCreateBuildingDrawer() {
    if (!(createBuildingDrawerEl instanceof HTMLElement)) {
        return;
    }
    createBuildingDrawerEl.classList.add("hidden");
    if (buildingDrawerBackdropEl instanceof HTMLElement &&
        (!(buildingDrawerEl instanceof HTMLElement) || buildingDrawerEl.classList.contains("hidden"))) {
        buildingDrawerBackdropEl.classList.add("hidden");
    }
}
function openEditBuildingDrawer(buildingId) {
    const building = state.buildings.find((item) => item.id === buildingId);
    if (!(editBuildingDrawerEl instanceof HTMLElement) || !building) {
        return;
    }
    closeCreateBuildingDrawer();
    closeBuildingDrawer();
    editBuildingId = buildingId;
    if (editBuildingNameEl instanceof HTMLInputElement)
        editBuildingNameEl.value = building.name ?? "";
    if (editBuildingCountyEl instanceof HTMLInputElement)
        editBuildingCountyEl.value = building.county ?? "";
    if (editBuildingAddressEl instanceof HTMLInputElement)
        editBuildingAddressEl.value = building.address ?? "";
    editBuildingDrawerEl.classList.remove("hidden");
    buildingDrawerBackdropEl?.classList.remove("hidden");
}
function closeEditBuildingDrawer() {
    if (!(editBuildingDrawerEl instanceof HTMLElement) || editBuildingDrawerEl.classList.contains("hidden")) {
        return;
    }
    editBuildingDrawerEl.classList.add("hidden");
    editBuildingId = "";
    buildingDrawerBackdropEl?.classList.add("hidden");
}
function openBuildingDrawer(buildingId) {
    if (!(buildingDrawerEl instanceof HTMLElement)) {
        return;
    }
    if (createBuildingDrawerEl instanceof HTMLElement) {
        createBuildingDrawerEl.classList.add("hidden");
    }
    if (buildingId && roomTargetBuildingEl instanceof HTMLSelectElement) {
        roomTargetBuildingEl.value = buildingId;
        state.selectedRoomBuildingId = buildingId;
    }
    renderBuildingRoomDrawerState();
    buildingDrawerEl.classList.remove("hidden");
    if (buildingDrawerBackdropEl instanceof HTMLElement) {
        buildingDrawerBackdropEl.classList.remove("hidden");
    }
}
function closeBuildingDrawer() {
    if (!(buildingDrawerEl instanceof HTMLElement)) {
        return;
    }
    buildingDrawerEl.classList.add("hidden");
    if (buildingDrawerBackdropEl instanceof HTMLElement &&
        (!(createBuildingDrawerEl instanceof HTMLElement) ||
            createBuildingDrawerEl.classList.contains("hidden"))) {
        buildingDrawerBackdropEl.classList.add("hidden");
    }
}
function openResidentDrawer(resident) {
    if (!(residentDrawerEl instanceof HTMLElement)) {
        return;
    }
    state.selectedResident = resident;
    state.selectedResidentAgreement = null;
    state.selectedResidentAgreementError = "";
    state.residentAgreementLoading = Boolean(resident?.hasActiveResident);
    renderResidentDrawer(resident);
    residentDrawerEl.classList.remove("hidden");
    if (residentDrawerBackdropEl instanceof HTMLElement) {
        residentDrawerBackdropEl.classList.remove("hidden");
    }
    if (resident?.hasActiveResident) {
        void loadResidentAgreement(resident).catch((error) => {
            state.residentAgreementLoading = false;
            state.selectedResidentAgreementError =
                error instanceof Error ? error.message : "Unable to load tenant agreement.";
            renderResidentDrawer(resident);
            handleLandlordError(error, "Unable to load tenant agreement.");
        });
    }
    if (landlordTicketBuildingSelectEl instanceof HTMLSelectElement &&
        landlordTicketBuildingSelectEl.value !== resident.buildingId) {
        landlordTicketBuildingSelectEl.value = resident.buildingId;
        state.selectedTicketBuildingId = resident.buildingId;
        void loadLandlordTickets()
            .then(() => {
            if (sameResidentKey(state.selectedResident, resident)) {
                renderResidentDrawer(state.selectedResident);
            }
        })
            .catch((error) => {
            handleLandlordError(error, "Unable to load house issues.");
        });
    }
}
function closeResidentDrawer() {
    if (!(residentDrawerEl instanceof HTMLElement)) {
        return;
    }
    residentDrawerEl.classList.add("hidden");
    if (residentDrawerBackdropEl instanceof HTMLElement) {
        residentDrawerBackdropEl.classList.add("hidden");
    }
    state.selectedResident = null;
    state.selectedResidentAgreement = null;
    state.selectedResidentAgreementError = "";
    state.residentAgreementLoading = false;
}
function setDirectTenantStatus(message) {
    if (directTenantStatusEl instanceof HTMLElement) {
        directTenantStatusEl.textContent = message;
    }
}
function getDefaultDirectTenantBuildingId(preferredBuildingId = "") {
    const preferred = String(preferredBuildingId || "").trim();
    if (preferred && state.buildings.some((item) => item.id === preferred)) {
        return preferred;
    }
    const residentsSelection = state.selectedResidentsBuildingId && state.selectedResidentsBuildingId !== "all"
        ? state.selectedResidentsBuildingId
        : "";
    if (residentsSelection &&
        state.buildings.some((item) => item.id === residentsSelection)) {
        return residentsSelection;
    }
    if (state.selectedRegistryBuildingId &&
        state.buildings.some((item) => item.id === state.selectedRegistryBuildingId)) {
        return state.selectedRegistryBuildingId;
    }
    return state.buildings[0]?.id ?? "";
}
function syncDirectTenantBuildingOptions(preferredBuildingId = "") {
    if (!(directTenantBuildingEl instanceof HTMLSelectElement)) {
        return;
    }
    directTenantBuildingEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        directTenantBuildingEl.append(option);
        directTenantBuildingEl.disabled = true;
        return;
    }
    const selected = getDefaultDirectTenantBuildingId(preferredBuildingId);
    directTenantBuildingEl.disabled = false;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        directTenantBuildingEl.append(option);
    });
}
function openDirectTenantDrawer(prefill = {}) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot add tenants directly.");
        return;
    }
    if (!(directTenantDrawerEl instanceof HTMLElement)) {
        return;
    }
    syncDirectTenantBuildingOptions(prefill.buildingId);
    if (directTenantBuildingEl instanceof HTMLSelectElement) {
        directTenantBuildingEl.value = getDefaultDirectTenantBuildingId(prefill.buildingId);
    }
    if (directTenantHouseEl instanceof HTMLInputElement) {
        directTenantHouseEl.value = prefill.houseNumber
            ? normalizeHouse(prefill.houseNumber)
            : "";
    }
    if (directTenantNameEl instanceof HTMLInputElement && !prefill.keepTenantFields) {
        directTenantNameEl.value = "";
    }
    if (directTenantPhoneEl instanceof HTMLInputElement && !prefill.keepTenantFields) {
        directTenantPhoneEl.value = "";
    }
    if (directTenantIdTypeEl instanceof HTMLSelectElement) {
        directTenantIdTypeEl.value = "national_id";
    }
    if (directTenantIdNumberEl instanceof HTMLInputElement &&
        !prefill.keepTenantFields) {
        directTenantIdNumberEl.value = "";
    }
    if ((directTenantNoteEl instanceof HTMLInputElement || directTenantNoteEl instanceof HTMLTextAreaElement) && !prefill.keepTenantFields) {
        directTenantNoteEl.value = "";
    }
    const today = new Date().toISOString().slice(0, 10);
    if (directTenantBillingStartEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantBillingStartEl.value = today;
    if (directTenantLeaseStartEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantLeaseStartEl.value = today;
    if (directTenantRentEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantRentEl.value = "";
    if (directTenantDepositEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantDepositEl.value = "";
    if (directTenantLeaseEndEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantLeaseEndEl.value = "";
    if (directTenantDueDayEl instanceof HTMLInputElement && !prefill.keepTenantFields)
        directTenantDueDayEl.value = "";
    setDirectTenantStatus("Activation creates the tenancy and starts billing on the selected date. The tenant can verify this phone later to claim portal access.");
    clearError();
    directTenantDrawerEl.classList.remove("hidden");
    if (directTenantDrawerBackdropEl instanceof HTMLElement) {
        directTenantDrawerBackdropEl.classList.remove("hidden");
    }
    if (directTenantHouseEl instanceof HTMLInputElement && !directTenantHouseEl.value) {
        directTenantHouseEl.focus();
    }
    else if (directTenantNameEl instanceof HTMLInputElement) {
        directTenantNameEl.focus();
    }
    const draftBuildingId = String(directTenantBuildingEl instanceof HTMLSelectElement ? directTenantBuildingEl.value : "");
    const draftHouseNumber = String(directTenantHouseEl instanceof HTMLInputElement ? directTenantHouseEl.value : "").trim();
    if (draftBuildingId && draftHouseNumber && !prefill.keepTenantFields) {
        const params = new URLSearchParams({ buildingId: draftBuildingId, houseNumber: draftHouseNumber });
        void requestJson("/api/landlord/tenant-agreement-drafts?" + params.toString())
            .then((payload) => {
            const draft = payload.data;
            if (!draft || directTenantBuildingEl?.value !== draftBuildingId ||
                normalizeHouse(directTenantHouseEl?.value || "") !== normalizeHouse(draftHouseNumber) ||
                String(directTenantNameEl?.value || "").trim())
                return;
            if (directTenantNameEl instanceof HTMLInputElement)
                directTenantNameEl.value = draft.fullName || "";
            if (directTenantPhoneEl instanceof HTMLInputElement)
                directTenantPhoneEl.value = draft.phoneNumber || "";
            if (directTenantIdTypeEl instanceof HTMLSelectElement && draft.identityType)
                directTenantIdTypeEl.value = draft.identityType;
            if (directTenantIdNumberEl instanceof HTMLInputElement)
                directTenantIdNumberEl.value = draft.identityNumber || "";
            if (directTenantRentEl instanceof HTMLInputElement)
                directTenantRentEl.value = draft.monthlyRentKsh == null ? "" : String(draft.monthlyRentKsh);
            if (directTenantDepositEl instanceof HTMLInputElement)
                directTenantDepositEl.value = draft.depositKsh == null ? "" : String(draft.depositKsh);
            if (directTenantLeaseStartEl instanceof HTMLInputElement)
                directTenantLeaseStartEl.value = draft.leaseStartDate || "";
            if (directTenantBillingStartEl instanceof HTMLInputElement)
                directTenantBillingStartEl.value = draft.leaseStartDate || today;
            if (directTenantLeaseEndEl instanceof HTMLInputElement)
                directTenantLeaseEndEl.value = draft.leaseEndDate || "";
            if (directTenantDueDayEl instanceof HTMLInputElement)
                directTenantDueDayEl.value = draft.paymentDueDay == null ? "" : String(draft.paymentDueDay);
            if (directTenantNoteEl instanceof HTMLInputElement || directTenantNoteEl instanceof HTMLTextAreaElement) {
                directTenantNoteEl.value = draft.specialTerms || draft.note || "";
            }
            setDirectTenantStatus("Saved move-in draft loaded. Review the details, then activate the tenancy when ready. Billing has not started.");
        })
            .catch(() => undefined);
    }
}
function closeDirectTenantDrawer() {
    if (!(directTenantDrawerEl instanceof HTMLElement)) {
        return;
    }
    directTenantDrawerEl.classList.add("hidden");
    if (directTenantDrawerBackdropEl instanceof HTMLElement) {
        directTenantDrawerBackdropEl.classList.add("hidden");
    }
}
function setDirectTenantSubmitting(isSubmitting) {
    if (directTenantSubmitBtnEl instanceof HTMLButtonElement) {
        directTenantSubmitBtnEl.disabled = Boolean(isSubmitting);
    }
}
function closeOverviewUtilityPaymentModal() {
    if (overviewUtilityPaymentModalEl instanceof HTMLElement) {
        overviewUtilityPaymentModalEl.classList.add("hidden");
    }
    if (overviewUtilityPaymentBackdropEl instanceof HTMLElement) {
        overviewUtilityPaymentBackdropEl.classList.add("hidden");
    }
    if (overviewUtilityPaymentFormEl instanceof HTMLFormElement) {
        overviewUtilityPaymentFormEl.reset();
        delete overviewUtilityPaymentFormEl.dataset.buildingId;
        delete overviewUtilityPaymentFormEl.dataset.houseNumber;
        delete overviewUtilityPaymentFormEl.dataset.utilityType;
        delete overviewUtilityPaymentFormEl.dataset.statusLabel;
    }
}
function showOverviewUtilityPaymentModal() {
    if (overviewUtilityPaymentModalEl instanceof HTMLElement) {
        overviewUtilityPaymentModalEl.classList.remove("hidden");
    }
    if (overviewUtilityPaymentBackdropEl instanceof HTMLElement) {
        overviewUtilityPaymentBackdropEl.classList.remove("hidden");
    }
}
function closeMoveOutSettlementModal() {
    if (moveOutSettlementModalEl instanceof HTMLElement) {
        moveOutSettlementModalEl.classList.add("hidden");
    }
    if (moveOutSettlementBackdropEl instanceof HTMLElement) {
        moveOutSettlementBackdropEl.classList.add("hidden");
    }
    if (moveOutSettlementFormEl instanceof HTMLFormElement) {
        moveOutSettlementFormEl.reset();
        delete moveOutSettlementFormEl.dataset.buildingId;
        delete moveOutSettlementFormEl.dataset.userId;
        delete moveOutSettlementFormEl.dataset.houseNumber;
        delete moveOutSettlementFormEl.dataset.residentName;
    }
    state.moveOutSettlement = null;
}
function showMoveOutSettlementModal() {
    if (moveOutSettlementModalEl instanceof HTMLElement) {
        moveOutSettlementModalEl.classList.remove("hidden");
    }
    if (moveOutSettlementBackdropEl instanceof HTMLElement) {
        moveOutSettlementBackdropEl.classList.remove("hidden");
    }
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
function formatUtilityPaymentCoverage(data, fallbackBillingMonth) {
    const coveredMonths = Array.isArray(data?.allocations)
        ? [...new Set(data.allocations
                .map((item) => String(item?.bill?.billingMonth ?? item?.event?.billingMonth ?? "").trim())
                .filter(Boolean))]
        : [];
    if (coveredMonths.length > 0) {
        return coveredMonths.map((item) => formatBillingMonth(item)).join(", ");
    }
    const fallback = String(fallbackBillingMonth ?? "").trim();
    return fallback ? formatBillingMonth(fallback) : "";
}
function formatCurrency(value) {
    const amount = Number(value ?? 0);
    return `KSh ${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-US")}`;
}
const DEFAULT_WATER_RATE_PER_UNIT_KSH = 150;
function utilityTypeLabel(value) {
    return String(value ?? "").trim() === "water" ? "Water" : "Electricity";
}
function currentBillingMonth() {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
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
function toMonthInputValue(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    if (/^\d{4}-\d{2}$/.test(raw)) {
        return raw;
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
        return "";
    }
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
function utilityAmount(value) {
    const numeric = Number(value ?? 0);
    return Number.isFinite(numeric) ? numeric : 0;
}
function subtractUtcDays(value, days) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    const copy = new Date(parsed);
    copy.setUTCDate(copy.getUTCDate() - days);
    return copy.toISOString();
}
function hasUtilityPayments(item) {
    return Array.isArray(item?.payments) && item.payments.length > 0;
}
function isUtilityPlaceholderBill(item) {
    return (utilityAmount(item?.amountKsh) <= 0 &&
        utilityAmount(item?.balanceKsh) <= 0 &&
        !hasUtilityPayments(item));
}
function getUtilityPaidAmount(item) {
    if (hasUtilityPayments(item)) {
        return item.payments.reduce((sum, payment) => sum + utilityAmount(payment?.amountKsh), 0);
    }
    return Math.max(0, utilityAmount(item?.amountKsh) - utilityAmount(item?.balanceKsh));
}
function findRegistryRoom(buildingId, houseNumber) {
    return (getIndexedRoom(state.registryRoomByKey, buildingId, houseNumber) ??
        getIndexedRoom(state.residentDirectoryByKey, buildingId, houseNumber) ??
        null);
}
function getRoomMeterProfile(buildingId, houseNumber) {
    const registryRoom = findRegistryRoom(buildingId, houseNumber);
    const configuredWater = findConfiguredMeter("water", buildingId, houseNumber)?.meterNumber;
    const configuredElectricity = findConfiguredMeter("electricity", buildingId, houseNumber)?.meterNumber;
    const waterMeterNumber = normalizeUtilityMeterNumber(registryRoom?.waterMeterNumber ?? configuredWater ?? "");
    const electricityMeterNumber = normalizeUtilityMeterNumber(registryRoom?.electricityMeterNumber ?? configuredElectricity ?? "");
    return {
        waterMeterNumber,
        electricityMeterNumber,
        hasWaterMeter: Boolean(waterMeterNumber),
        hasElectricityMeter: Boolean(electricityMeterNumber),
        hasBothMeters: Boolean(waterMeterNumber && electricityMeterNumber),
        hasAnyMeter: Boolean(waterMeterNumber || electricityMeterNumber)
    };
}
function isCombinedFallbackUtilityBill(item) {
    const meterNumber = String(item?.meterNumber ?? "").trim().toUpperCase();
    const unitsConsumed = utilityAmount(item?.unitsConsumed);
    return (unitsConsumed <= 0 &&
        (meterNumber === "" || meterNumber === "NO-METER" || meterNumber === "METER-UNSET"));
}
function normalizeUtilityMeterNumber(value) {
    const normalized = String(value ?? "").trim();
    const upper = normalized.toUpperCase();
    if (!normalized || upper === "NO-METER" || upper === "METER-UNSET") {
        return "";
    }
    return normalized;
}
function shouldAwaitMeterReadings(item) {
    if (!item || isUtilityPlaceholderBill(item)) {
        return false;
    }
    if (utilityAmount(item.amountKsh) > 0) {
        return false;
    }
    if (String(item.status ?? "").trim() === "overdue") {
        return false;
    }
    if (utilityAmount(item.balanceKsh) <= 0 || getUtilityPaidAmount(item) > 0) {
        return false;
    }
    return (getRoomMeterProfile(item.buildingId, item.houseNumber).hasBothMeters &&
        isCombinedFallbackUtilityBill(item));
}
function isUtilityBillBalanceVisible(item) {
    const dueDate = String(item?.dueDate ?? "").trim();
    if (!dueDate) {
        return true;
    }
    const visibleAt = subtractUtcDays(dueDate, UTILITY_BALANCE_VISIBILITY_WINDOW_DAYS);
    if (!visibleAt) {
        return true;
    }
    return Date.parse(visibleAt) <= Date.now();
}
function getVisibleUtilityBills(rows) {
    return (Array.isArray(rows) ? rows : []).filter((item) => !isUtilityPlaceholderBill(item) && isUtilityBillBalanceVisible(item));
}
function getActionableUtilityBills(rows) {
    return getVisibleUtilityBills(rows).filter((item) => !shouldAwaitMeterReadings(item));
}
function utilityStatusMeta(status) {
    switch (String(status ?? "").trim()) {
        case "overdue_payable":
            return { label: "Overdue + Payable", className: "overdue-payable" };
        case "overdue":
            return { label: "Overdue", className: "overdue" };
        case "payable":
            return { label: "Payable", className: "payable" };
        case "due_soon":
            return { label: "Due Soon", className: "due-soon" };
        case "clear":
            return { label: "Clear", className: "clear" };
        case "setup_pending":
            return { label: "Setup Pending", className: "setup-pending" };
        case "awaiting_readings":
            return { label: "Waiting for meter readings", className: "awaiting-readings" };
        default:
            return { label: "Unknown", className: "" };
    }
}
function renderUtilityStatus(status) {
    const meta = utilityStatusMeta(status);
    return `<span class="utility-status ${meta.className}">${meta.label}</span>`;
}
function utilityStatusToneClass(status) {
    const normalized = String(status ?? "").trim().toLowerCase();
    if (normalized === "overdue" || normalized === "overdue_payable") {
        return "is-danger";
    }
    if (normalized === "payable" || normalized === "due_soon") {
        return "is-warning";
    }
    if (normalized === "clear") {
        return "is-success";
    }
    return "is-muted";
}
function tableRowToneClass(toneClass) {
    switch (String(toneClass ?? "").trim()) {
        case "is-danger":
            return "table-row-tone-danger";
        case "is-warning":
            return "table-row-tone-warning";
        case "is-success":
            return "table-row-tone-success";
        default:
            return "";
    }
}
function renderTableStatusPill(label, toneClass) {
    const normalizedLabel = String(label ?? "").trim() || "-";
    const normalizedTone = String(toneClass ?? "is-muted").trim() || "is-muted";
    return `<span class="table-status-pill ${normalizedTone}">${escapeHtml(normalizedLabel)}</span>`;
}
function renderUtilityStatusAction(summaryRow) {
    const meta = utilityStatusMeta(summaryRow?.status);
    const action = summaryRow?.overdueAction ?? summaryRow?.payableAction ?? null;
    if (!action) {
        return `<span class="utility-status ${meta.className}">${meta.label}</span>`;
    }
    return `
    <button
      type="button"
      class="utility-status utility-status-action ${meta.className}"
      data-action="open-overview-utility-payment"
      data-building-id="${escapeHtml(action.buildingId)}"
      data-house-number="${escapeHtml(action.houseNumber)}"
      data-utility-type="${escapeHtml(action.utilityType)}"
      data-billing-month="${escapeHtml(action.billingMonth)}"
      data-amount-ksh="${escapeHtml(action.amountKsh)}"
      data-status-label="${escapeHtml(meta.label)}"
      title="Record utility payment"
    >
      ${meta.label}
    </button>
  `;
}
function getUtilityDisplayStatus(item) {
    if (isUtilityPlaceholderBill(item)) {
        return "setup_pending";
    }
    if (shouldAwaitMeterReadings(item)) {
        return "awaiting_readings";
    }
    return String(item?.status || "").trim() || "clear";
}
function compareHouseNumber(a, b) {
    return String(a ?? "").localeCompare(String(b ?? ""), undefined, {
        numeric: true,
        sensitivity: "base"
    });
}
function compareStableRoomOrder(a, b) {
    const buildingDelta = compareBuildingRecords({
        id: String(a?.buildingId ?? ""),
        name: String(a?.buildingName ?? getBuildingNameById(a?.buildingId, "") ?? "")
    }, {
        id: String(b?.buildingId ?? ""),
        name: String(b?.buildingName ?? getBuildingNameById(b?.buildingId, "") ?? "")
    });
    if (buildingDelta !== 0) {
        return buildingDelta;
    }
    return compareHouseNumber(a?.houseNumber, b?.houseNumber);
}
function buildResidentSearchText(resident) {
    const occupancy = resident?.hasActiveResident || resident?.residentUserId || resident?.residentName
        ? isResidentPendingVerification(resident)
            ? "pending review unverified"
            : "active"
        : "vacant";
    return [
        resident?.buildingName,
        resident?.buildingId,
        resident?.houseNumber,
        resident?.residentName,
        resident?.residentPhone,
        resident?.identityNumber,
        resident?.occupationLabel,
        resident?.occupationStatus,
        resident?.emergencyContactName,
        resident?.emergencyContactPhone,
        resident?.rentPaymentStatus,
        occupancy,
        numberToInputString(getResidentOutstandingBalanceKsh(resident))
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
}
function matchesResidentSearch(resident, query) {
    const normalizedQuery = String(query ?? "").trim().toLowerCase();
    if (!normalizedQuery) {
        return true;
    }
    return buildResidentSearchText(resident).includes(normalizedQuery);
}
function updateResidentsSearchSummary(totalRows, visibleRows) {
    if (!(residentsSearchSummaryEl instanceof HTMLElement)) {
        return;
    }
    const query = String(state.residentSearchQuery ?? "").trim();
    if (!query) {
        residentsSearchSummaryEl.textContent = "";
        return;
    }
    residentsSearchSummaryEl.textContent = `Found ${visibleRows} of ${totalRows} house${totalRows === 1 ? "" : "s"} for "${query}".`;
}
function getResidentOccupancyLabel(resident) {
    const hasResident = resident?.hasActiveResident || resident?.residentUserId || resident?.residentName;
    if (!hasResident) {
        return "vacant";
    }
    return isResidentPendingVerification(resident) ? "pending_review" : "occupied";
}
function matchesResidentStatusFilter(resident, filterValue) {
    const filter = String(filterValue ?? "all").trim();
    if (!filter || filter === "all") {
        return true;
    }
    const occupancy = getResidentOccupancyLabel(resident);
    const utilitySummary = getResidentUtilityRoomSummary(resident);
    const balanceKsh = getResidentOperationalOutstandingKsh(resident, utilitySummary);
    const currentDueKsh = getResidentOperationalCurrentDueKsh(resident, utilitySummary);
    const arrearsKsh = getResidentOperationalArrearsKsh(resident, utilitySummary);
    const openUtilityBalanceKsh = utilityAmount(utilitySummary?.totalOpenBalanceKsh);
    switch (filter) {
        case "overdue":
            return arrearsKsh > 0;
        case "current_due":
            return currentDueKsh > 0;
        case "awaiting_readings":
            return utilitySummary?.status === "awaiting_readings";
        case "clear":
            return (occupancy === "occupied" &&
                balanceKsh <= 0 &&
                currentDueKsh <= 0 &&
                arrearsKsh <= 0 &&
                openUtilityBalanceKsh <= 0 &&
                utilitySummary?.status !== "awaiting_readings");
        case "with_balance":
            return balanceKsh > 0;
        case "vacant":
            return occupancy === "vacant";
        case "occupied":
            return occupancy !== "vacant";
        case "pending_review":
            return occupancy === "pending_review";
        default:
            return true;
    }
}
function buildUtilityRoomSummaryIndex(rows = state.bills) {
    const index = new Map();
    summarizeUtilityRooms(rows).forEach((item) => {
        const key = buildingHouseLookupKey(item.buildingId, item.houseNumber);
        if (key) {
            index.set(key, item);
        }
    });
    return index;
}
function getUtilityRoomSummaryIndex() {
    if (!(state.utilityRoomSummaryByKey instanceof Map) ||
        state.utilityRoomSummaryByKey.size === 0) {
        state.utilityRoomSummaryByKey = buildUtilityRoomSummaryIndex(state.bills);
    }
    return state.utilityRoomSummaryByKey;
}
function getResidentUtilityRoomSummary(resident) {
    if (!resident) {
        return null;
    }
    const index = getUtilityRoomSummaryIndex();
    const exactKey = buildingHouseLookupKey(resident.buildingId, resident.houseNumber);
    const fallbackKey = buildingHouseLookupKey("", resident.houseNumber);
    return index.get(exactKey) ?? index.get(fallbackKey) ?? null;
}
function getUtilitySummaryResident(item) {
    if (!item) {
        return null;
    }
    return (findResidentDirectoryEntry(item.buildingId, item.houseNumber) ??
        findResidentDirectoryEntry("", item.houseNumber) ??
        null);
}
function matchesUtilitySummaryTenantFilters(item) {
    if (!item) {
        return false;
    }
    const selectedBuildingId = String(state.selectedResidentsBuildingId || "all").trim();
    if (selectedBuildingId &&
        selectedBuildingId !== "all" &&
        String(item.buildingId || "") !== selectedBuildingId) {
        return false;
    }
    const resident = getUtilitySummaryResident(item);
    const query = String(state.residentSearchQuery || "").trim().toLowerCase();
    if (query) {
        const fallbackSearch = [
            item.buildingId,
            item.houseNumber,
            item.status,
            item.breakdown
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
        if (!(resident && matchesResidentSearch(resident, query)) &&
            !fallbackSearch.includes(query)) {
            return false;
        }
    }
    const filter = String(state.residentStatusFilter || "all").trim();
    if (!filter || filter === "all") {
        return true;
    }
    switch (filter) {
        case "overdue":
            return utilityAmount(item.overdueBalanceKsh) > 0;
        case "current_due":
            return utilityAmount(item.payableBalanceKsh) > 0;
        case "awaiting_readings":
            return item.status === "awaiting_readings";
        case "clear":
            return (item.status === "clear" &&
                utilityAmount(item.totalOpenBalanceKsh) <= 0 &&
                (!resident || matchesResidentStatusFilter(resident, "clear")));
        case "with_balance":
            return utilityAmount(item.totalOpenBalanceKsh) > 0;
        case "vacant":
        case "occupied":
        case "pending_review":
            return resident ? matchesResidentStatusFilter(resident, filter) : false;
        default:
            return resident ? matchesResidentStatusFilter(resident, filter) : true;
    }
}
function getUtilityLedgerBuildingId() {
    const selectedBuildingId = String(state.selectedResidentsBuildingId || "").trim();
    if (selectedBuildingId && selectedBuildingId !== "all") {
        return selectedBuildingId;
    }
    return "";
}
function getResidentDueThisMonthKsh(resident, utilitySummary = null) {
    const monthKey = currentBillingMonth();
    const houseBills = (Array.isArray(state.bills) ? state.bills : []).filter((bill) => normalizeLookupBuildingId(bill?.buildingId) === normalizeLookupBuildingId(resident?.buildingId) &&
        normalizeHouse(bill?.houseNumber) === normalizeHouse(resident?.houseNumber));
    const utilityThisMonthKsh = state.billsLoaded
        ? houseBills
            .filter((bill) => monthKeyFromValue(bill?.dueDate || bill?.billingMonth) === monthKey)
            .reduce((sum, bill) => sum + utilityAmount(bill?.balanceKsh), 0)
        : getResidentOperationalCurrentDueKsh(resident, utilitySummary) - getResidentCurrentRentDueKsh(resident);
    return getResidentCurrentRentDueKsh(resident) + Math.max(0, utilityThisMonthKsh);
}
function getResidentOperationalCurrentDueKsh(resident, utilitySummary = null) {
    const utilityCurrentDueKsh = Math.max(getResidentCurrentUtilityDueKsh(resident), utilityAmount(utilitySummary?.payableBalanceKsh));
    return getResidentCurrentRentDueKsh(resident) + utilityCurrentDueKsh;
}
function getResidentOperationalArrearsKsh(resident, utilitySummary = null) {
    const utilityArrearsKsh = Math.max(getResidentUtilityArrearsKsh(resident), utilityAmount(utilitySummary?.overdueBalanceKsh));
    return (getResidentRentArrearsKsh(resident) +
        utilityArrearsKsh +
        getResidentExpenseBalanceKsh(resident));
}
const FOLLOW_UP_GROUPS = [
    { key: "act", title: "Act now" },
    { key: "warn", title: "Warn" },
    { key: "remind", title: "Remind" },
    { key: "waiting", title: "Waiting" }
];
function followUpDay(value) {
    const time = typeof value === "number" ? value : Date.parse(String(value ?? ""));
    return Number.isFinite(time)
        ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(new Date(time))
        : "";
}
function buildFollowUpRows() {
    const rentByHouse = new Map(getRowsForFocusedBuilding(state.rentStatus).map((item) => [`${getRecordBuildingId(item)}::${normalizeHouse(item.houseNumber)}`, item]));
    const now = Date.now();
    return dedupeResidentDirectoryRows(getRowsForFocusedBuilding(state.residentDirectory))
        .filter((resident) => resident?.hasActiveResident && canDisplayResidentBilling(resident))
        .map((resident) => {
        const rent = rentByHouse.get(`${getRecordBuildingId(resident)}::${normalizeHouse(resident.houseNumber)}`);
        const month = rent?.rentMonth;
        const monthlyRentKsh = getResidentMonthlyRentKsh(resident);
        const rentOwedKsh = month
            ? (Number(month.dueKsh) || 0) + (Number(month.penaltyDueKsh) || 0) + (Number(month.earlierDueKsh) || 0)
            : getResidentCurrentRentDueKsh(resident) + getResidentRentArrearsKsh(resident);
        const stage = String(month?.stage ?? resident.rentStage ?? "");
        const dueAt = Date.parse(String(month?.dueDate ?? ""));
        const daysPastDue = Number.isFinite(dueAt) ? Math.floor((now - dueAt) / 86_400_000) : null;
        const summary = getResidentUtilityRoomSummary(resident);
        const utilityOverdueKsh = Math.max(getResidentUtilityArrearsKsh(resident), utilityAmount(summary?.overdueBalanceKsh));
        const depositDueKsh = getResidentDepositDueKsh(resident);
        const depositToCheck = resident.depositNeedsCheck === true;
        const promise = resident.rentPromise ?? null;
        let group = "";
        let reason = "";
        if (rentOwedKsh > 0 && promise?.status === "missed") {
            group = "act";
            reason = `Promised to pay by ${followUpDay(promise.promisedDate)} — not paid`;
        }
        else if (rentOwedKsh > 0 && promise?.status === "active") {
            group = "waiting";
            reason = `Promised to pay by ${followUpDay(promise.promisedDate)}`;
        }
        else if (rentOwedKsh > 0 && stage === "late") {
            group = rentOwedKsh >= monthlyRentKsh / 2 ? "act" : "warn";
            reason = month?.earlierDueKsh > 0 ? "Rent owed from earlier months" : `Rent late${daysPastDue != null ? ` · ${daysPastDue} days` : ""}`;
        }
        else if (rentOwedKsh > 0 && stage === "overdue") {
            group = "warn";
            reason = `Rent overdue · grace ends ${followUpDay(dueAt + 9 * 86_400_000)}`;
        }
        else if (utilityOverdueKsh > 0) {
            group = "warn";
            reason = "Utility bill overdue";
        }
        else if (rentOwedKsh > 0 && stage === "due") {
            group = "remind";
            reason = `Rent due · pay by ${followUpDay(dueAt + 4 * 86_400_000)}`;
        }
        else if (rentOwedKsh > 0 && stage === "upcoming" && Number.isFinite(dueAt) && dueAt - now <= 3 * 86_400_000) {
            group = "remind";
            reason = `Rent due ${followUpDay(dueAt)}`;
        }
        else if (depositDueKsh > 0 || depositToCheck) {
            group = "waiting";
            reason = depositToCheck ? "Deposit to check" : "Deposit owed";
        }
        if (!group)
            return null;
        const owes = [
            rentOwedKsh > 0 ? `Rent ${formatCurrency(rentOwedKsh)}` : "",
            utilityOverdueKsh > 0 ? `Water ${formatCurrency(utilityOverdueKsh)}` : "",
            depositDueKsh > 0 ? `Deposit ${formatCurrency(depositDueKsh)}` : ""
        ].filter(Boolean);
        return {
            group,
            reason,
            owes,
            totalKsh: rentOwedKsh + utilityOverdueKsh + depositDueKsh,
            buildingId: resident.buildingId,
            houseNumber: resident.houseNumber,
            name: getResidentDisplayName(resident),
            phone: String(resident.residentPhone ?? "").trim()
        };
    })
        .filter(Boolean);
}
function renderFollowUp() {
    const rows = buildFollowUpRows();
    const count = (key) => rows.filter((row) => row.group === key).length;
    const urgent = count("act") + count("warn");
    const navCount = document.getElementById("followup-nav-count");
    if (navCount) {
        navCount.hidden = urgent === 0;
        navCount.textContent = String(urgent);
    }
    const alert = document.getElementById("followup-dashboard-alert");
    if (alert instanceof HTMLButtonElement) {
        alert.hidden = urgent === 0;
        alert.textContent = `Follow up: ${count("act")} to act on · ${count("warn")} to warn · Open`;
    }
    const list = document.getElementById("followup-list");
    if (!(list instanceof HTMLElement))
        return;
    if (rows.length === 0) {
        list.innerHTML = '<p class="status-text">Nobody to follow up. Everyone is paid up.</p>';
        return;
    }
    const phoneDigits = (phone) => phone.replace(/[^\d]/g, "").replace(/^0/, "254");
    list.innerHTML = FOLLOW_UP_GROUPS.map((group) => {
        const groupRows = rows.filter((row) => row.group === group.key).sort((a, b) => b.totalKsh - a.totalKsh);
        if (groupRows.length === 0)
            return "";
        return `<section class="followup-group is-${group.key}">
      <h3>${escapeHtml(group.title)} <span>${groupRows.length}</span></h3>
      ${groupRows.map((row) => `
        <article class="followup-row">
          <div class="followup-who">
            <strong>House ${escapeHtml(row.houseNumber)}</strong>
            <span>${escapeHtml(row.name)}</span>
            ${row.phone ? `<span class="followup-phone"><a href="tel:${escapeHtml(row.phone)}">${escapeHtml(row.phone)}</a> · <a href="https://wa.me/${escapeHtml(phoneDigits(row.phone))}" target="_blank" rel="noopener">WhatsApp</a></span>` : ""}
          </div>
          <div class="followup-why">
            <strong>${escapeHtml(row.reason)}</strong>
            <span>${escapeHtml(row.owes.join(" · "))}</span>
          </div>
          ${row.phone ? `<button type="button" data-followup-message data-building-id="${escapeHtml(row.buildingId)}" data-house-number="${escapeHtml(row.houseNumber)}" data-balance-ksh="${escapeHtml(String(row.totalKsh))}" data-reason="${escapeHtml(row.reason)}">Message</button>` : ""}
          <button type="button" data-followup-open data-building-id="${escapeHtml(row.buildingId)}" data-house-number="${escapeHtml(row.houseNumber)}">Open</button>
        </article>`).join("")}
    </section>`;
    }).join("");
}
document.getElementById("followup-list")?.addEventListener("click", (event) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    const messageButton = target?.closest("[data-followup-message]");
    if (messageButton instanceof HTMLButtonElement) {
        const buildingId = String(messageButton.dataset.buildingId ?? "").trim();
        const houseNumber = normalizeHouse(messageButton.dataset.houseNumber);
        const balanceKsh = Math.max(0, Math.round(Number(messageButton.dataset.balanceKsh) || 0));
        const reason = String(messageButton.dataset.reason ?? "Follow up on the outstanding balance");
        if (!buildingId || !houseNumber)
            return;
        state.selectedMessageBuildingId = buildingId;
        renderMessageCenterBuildingOptions();
        if (messageBuildingSelectEl instanceof HTMLSelectElement)
            messageBuildingSelectEl.value = buildingId;
        if (messageRecipientScopeEl instanceof HTMLSelectElement)
            messageRecipientScopeEl.value = "room";
        updateMessageCenterRecipientFields();
        if (messageHouseNumberEl instanceof HTMLInputElement)
            messageHouseNumberEl.value = houseNumber;
        if (messageTitleEl instanceof HTMLInputElement)
            messageTitleEl.value = "Payment follow-up";
        if (messageBodyEl instanceof HTMLTextAreaElement) {
            const draft = `House ${houseNumber}: KSh ${balanceKsh.toLocaleString("en-US")} outstanding. ${reason}. Please contact management with your payment update.`;
            messageBodyEl.value = draft.slice(0, 145);
        }
        updateMessageCharacterCount();
        setActiveLandlordView("messages");
        messageBodyEl?.focus();
        return;
    }
    const button = target?.closest("[data-followup-open]");
    if (!(button instanceof HTMLButtonElement))
        return;
    openRoomAccountPage(button.dataset.buildingId, button.dataset.houseNumber);
});
document.getElementById("followup-dashboard-alert")?.addEventListener("click", () => {
    setActiveLandlordView("followup");
});
function getOwedNowTotalKsh(buildingId = "") {
    const inScope = (item) => !buildingId || normalizeLookupBuildingId(item?.buildingId) === buildingId;
    const rentKsh = (Array.isArray(state.rentStatus) ? state.rentStatus : [])
        .filter(inScope)
        .reduce((sum, item) => {
        const month = item?.rentMonth;
        return sum + (month
            ? (Number(month.dueKsh) || 0) + (Number(month.penaltyDueKsh) || 0) + (Number(month.earlierDueKsh) || 0)
            : Math.max(0, Number(item?.balanceKsh) || 0));
    }, 0);
    const utilitiesKsh = getActionableUtilityBills(state.bills)
        .filter(inScope)
        .reduce((sum, item) => sum + utilityAmount(item.balanceKsh), 0);
    const chargesKsh = dedupeResidentDirectoryRows(state.residentDirectory)
        .filter(inScope)
        .reduce((sum, item) => sum + getResidentExpenseBalanceKsh(item), 0);
    return rentKsh + utilitiesKsh + chargesKsh;
}
function getResidentOwedNowKsh(resident, utilitySummary = null) {
    return (getResidentOperationalArrearsKsh(resident, utilitySummary) +
        getResidentOperationalCurrentDueKsh(resident, utilitySummary));
}
function getResidentOperationalOutstandingKsh(resident, utilitySummary = null) {
    const calculatedBalanceKsh = getResidentOperationalCurrentDueKsh(resident, utilitySummary) +
        getResidentOperationalArrearsKsh(resident, utilitySummary);
    return Math.max(getResidentOutstandingBalanceKsh(resident), calculatedBalanceKsh);
}
function getResidentUtilityBillingStatusLabel(resident, utilitySummary = null) {
    const utilityArrearsKsh = Math.max(getResidentUtilityArrearsKsh(resident), utilityAmount(utilitySummary?.overdueBalanceKsh));
    const currentUtilityDueKsh = Math.max(getResidentCurrentUtilityDueKsh(resident), utilityAmount(utilitySummary?.payableBalanceKsh));
    if (utilityArrearsKsh > 0 && currentUtilityDueKsh > 0) {
        return "Utility overdue + due";
    }
    if (utilityArrearsKsh > 0) {
        return "Utility overdue";
    }
    if (currentUtilityDueKsh > 0) {
        return "Utility due";
    }
    if (utilitySummary?.status === "awaiting_readings") {
        return "Awaiting readings";
    }
    return "";
}
function isResidentRentEnabled(resident) {
    return resident?.rentEnabled !== false && resident?.billing?.rent?.billed !== false;
}
function isResidentNotBilled(resident) {
    const billing = resident?.billing;
    return billing?.rent?.billed === false && billing?.utilities?.billed === false && !billing.utilities.utilityType;
}
function getResidentCurrentUtilityDueKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitCurrentDue = Number(resident?.currentUtilityDueKsh);
    if (Number.isFinite(explicitCurrentDue)) {
        return Math.max(0, explicitCurrentDue);
    }
    const utilityBalanceKsh = getResidentUtilityBalanceKsh(resident);
    const utilityArrearsKsh = getResidentUtilityArrearsKsh(resident);
    return Math.max(0, utilityBalanceKsh - utilityArrearsKsh);
}
function getResidentUtilityArrearsKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitArrears = Number(resident?.utilityArrearsKsh);
    if (Number.isFinite(explicitArrears)) {
        return Math.max(0, explicitArrears);
    }
    const utilityBalanceKsh = getResidentUtilityBalanceKsh(resident);
    const explicitCurrentDue = Number(resident?.currentUtilityDueKsh);
    if (Number.isFinite(explicitCurrentDue)) {
        return Math.max(0, utilityBalanceKsh - Math.max(0, explicitCurrentDue));
    }
    return 0;
}
function getResidentExpenseBalanceKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitExpense = Number(resident?.expenseBalanceKsh ?? resident?.expenseArrearsKsh ?? 0);
    if (Number.isFinite(explicitExpense)) {
        return Math.max(0, explicitExpense);
    }
    return 0;
}
function getResidentCurrentMonthRentPaidKsh(resident, agreement) {
    if (!canDisplayResidentBilling(resident) || !isResidentRentEnabled(resident)) {
        return 0;
    }
    const explicitPaid = Number(resident?.currentMonthRentPaidKsh ?? resident?.paidAmountKsh);
    if (Number.isFinite(explicitPaid)) {
        return Math.max(0, explicitPaid);
    }
    const monthlyRentKsh = getResidentMonthlyRentKsh(resident, agreement);
    const currentRentDueKsh = getResidentCurrentRentDueKsh(resident, agreement);
    if (monthlyRentKsh <= 0) {
        return 0;
    }
    return Math.max(0, monthlyRentKsh - currentRentDueKsh);
}
function getResidentCurrentLatePenaltyKsh(resident) {
    if (!canDisplayResidentBilling(resident) || !isResidentRentEnabled(resident)) {
        return 0;
    }
    const explicitPenalty = Number(resident?.currentMonthLatePenaltyKsh);
    if (Number.isFinite(explicitPenalty)) {
        return Math.max(0, explicitPenalty);
    }
    return 0;
}
function compareIsoDateDesc(leftValue, rightValue) {
    const left = new Date(leftValue || 0).getTime();
    const right = new Date(rightValue || 0).getTime();
    const safeLeft = Number.isFinite(left) ? left : 0;
    const safeRight = Number.isFinite(right) ? right : 0;
    return safeRight - safeLeft;
}
function matchesResidentRoomScope(item, resident) {
    return (item &&
        resident &&
        normalizeLookupBuildingId(item.buildingId) ===
            normalizeLookupBuildingId(resident.buildingId) &&
        normalizeHouse(item.houseNumber) === normalizeHouse(resident.houseNumber));
}
function getResidentUtilityBills(resident) {
    return (Array.isArray(state.bills) ? state.bills : [])
        .filter((item) => matchesResidentRoomScope(item, resident))
        .sort((left, right) => compareIsoDateDesc(left?.dueDate || left?.updatedAt || left?.createdAt, right?.dueDate || right?.updatedAt || right?.createdAt) || String(right?.billingMonth || "").localeCompare(String(left?.billingMonth || "")));
}
function getResidentUtilityPayments(resident) {
    return (Array.isArray(state.payments) ? state.payments : [])
        .filter((item) => matchesResidentRoomScope(item, resident))
        .sort((left, right) => compareIsoDateDesc(left?.paidAt || left?.createdAt, right?.paidAt || right?.createdAt));
}
function getResidentRoomExpenditures(resident) {
    return (Array.isArray(state.expenditures) ? state.expenditures : [])
        .filter((item) => matchesResidentRoomScope(item, resident))
        .sort((left, right) => compareIsoDateDesc(left?.createdAt, right?.createdAt));
}
function getResidentOverappliedUtilityBills(utilityBills) {
    return (Array.isArray(utilityBills) ? utilityBills : []).filter((bill) => {
        const billAmountKsh = Number(bill?.amountKsh ?? 0);
        const paidAmountKsh = Array.isArray(bill?.payments)
            ? bill.payments.reduce((sum, payment) => sum + Number(payment?.amountKsh ?? 0), 0)
            : 0;
        return paidAmountKsh > billAmountKsh && billAmountKsh >= 0;
    });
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
function getResidentCurrentChargeDueKsh(resident, agreement) {
    return (getResidentCurrentRentDueKsh(resident, agreement) +
        getResidentCurrentUtilityDueKsh(resident));
}
function getResidentArrearsBalanceKsh(resident, agreement) {
    return (getResidentRentArrearsKsh(resident, agreement) +
        getResidentUtilityArrearsKsh(resident) +
        getResidentExpenseBalanceKsh(resident));
}
function getResidentNextDueDate(resident) {
    if (!resident) {
        return "";
    }
    if (!canDisplayResidentBilling(resident)) {
        return "";
    }
    if (!isResidentRentEnabled(resident)) {
        return String(resident.nextUtilityDueDate ?? "").trim();
    }
    const rentDueDate = String(resident.rentDueDate ?? "").trim();
    if (rentDueDate) {
        return rentDueDate;
    }
    return String(resident.nextUtilityDueDate ?? "").trim();
}
function getResidentOverdueStartDate(resident) {
    if (!resident || !canDisplayResidentBilling(resident) || !isResidentRentEnabled(resident)) {
        return "";
    }
    return (String(resident.rentOverdueStartsAt ?? "").trim() ||
        String(resident.rentDueDate ?? "").trim());
}
function getResidentBillingStatusLabel(resident) {
    if (!resident?.hasActiveResident && !resident?.residentUserId && !resident?.residentName) {
        return "-";
    }
    if (!canDisplayResidentBilling(resident)) {
        return "Verification pending";
    }
    const expenseBalanceKsh = getResidentExpenseBalanceKsh(resident);
    const utilitySummary = getResidentUtilityRoomSummary(resident);
    const utilityLabel = getResidentUtilityBillingStatusLabel(resident, utilitySummary);
    if (isResidentNotBilled(resident) && getResidentOperationalOutstandingKsh(resident, utilitySummary) <= 0 && expenseBalanceKsh <= 0) {
        return "Not billed";
    }
    if (!isResidentRentEnabled(resident)) {
        const label = utilityLabel || "Clear";
        if (expenseBalanceKsh > 0) {
            return label === "Clear" ? "Charge overdue" : `${label} + charge`;
        }
        return label;
    }
    const rentStatus = String(resident.rentStatus ?? "").trim();
    const currentRentDueKsh = getResidentCurrentRentDueKsh(resident);
    const rentArrearsKsh = getResidentRentArrearsKsh(resident);
    let label = "";
    if (rentStatus === "overdue") {
        if (rentArrearsKsh > 0 && currentRentDueKsh > 0) {
            label = "Rent overdue + due";
        }
        else {
            label = "Rent overdue";
        }
    }
    else if (currentRentDueKsh > 0) {
        label = rentArrearsKsh > 0 ? "Rent overdue + due" : "Rent due";
    }
    else {
        const hasRentProfile = Boolean(resident.rentPaymentStatus ||
            resident.rentStatus ||
            resident.rentDueDate ||
            resident.latestRentPaymentReference ||
            resident.latestRentPaymentAt);
        label = hasRentProfile ? "Clear" : "-";
    }
    if (expenseBalanceKsh > 0) {
        return label === "Clear" || label === "-" ? "Charge overdue" : `${label} + charge`;
    }
    if (!utilityLabel) {
        return label;
    }
    if (!label || label === "-" || label === "Clear") {
        return utilityLabel;
    }
    return `${label} + utility`;
}
function getResidentBillingToneClass(resident, utilitySummary = null) {
    const hasResident = resident?.hasActiveResident || resident?.residentUserId || resident?.residentName;
    if (!hasResident) {
        return "is-muted";
    }
    if (!canDisplayResidentBilling(resident)) {
        return "is-warning";
    }
    const resolvedUtilitySummary = utilitySummary ?? getResidentUtilityRoomSummary(resident);
    if (isResidentNotBilled(resident) && getResidentOperationalOutstandingKsh(resident, resolvedUtilitySummary) <= 0) {
        return "is-muted";
    }
    const arrearsKsh = getResidentOperationalArrearsKsh(resident, resolvedUtilitySummary);
    const currentDueKsh = getResidentOperationalCurrentDueKsh(resident, resolvedUtilitySummary);
    const rentLate = resident?.rentStage === "late";
    const utilityLate = Math.max(getResidentUtilityArrearsKsh(resident), utilityAmount(resolvedUtilitySummary?.overdueBalanceKsh)) > 0;
    return debtToneClass({
        owedKsh: arrearsKsh + currentDueKsh,
        monthlyRentKsh: getResidentMonthlyRentKsh(resident),
        late: rentLate || utilityLate || getResidentExpenseBalanceKsh(resident) > 0
    });
}
function getRentStageLabel(stage, dueDate, partPaid) {
    const day = (offset) => {
        const time = Date.parse(String(dueDate ?? ""));
        if (!Number.isFinite(time))
            return "";
        return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" })
            .format(new Date(time + offset * 24 * 60 * 60 * 1000));
    };
    const part = partPaid ? "Part paid · " : "";
    switch (stage) {
        case "upcoming":
            return dueDate ? `Due ${day(0)}` : "Not due yet";
        case "due":
            return dueDate ? `${part}Pay by ${day(4)}` : `${part}Due`;
        case "overdue":
            return dueDate ? `${part}Overdue · grace to ${day(9)}` : `${part}Overdue`;
        case "late":
            return `${part}Late`;
        default:
            return "Paid";
    }
}
const DEBT_RED_SHARE_OF_RENT = 0.5;
const DEBT_RED_WITHOUT_RENT_KSH = 1000;
function debtToneClass({ owedKsh, monthlyRentKsh, late }) {
    const owed = Math.max(0, Number(owedKsh) || 0);
    if (owed <= 0) {
        return "is-success";
    }
    const rent = Math.max(0, Number(monthlyRentKsh) || 0);
    const redFromKsh = rent > 0 ? rent * DEBT_RED_SHARE_OF_RENT : DEBT_RED_WITHOUT_RENT_KSH;
    return late && owed >= redFromKsh ? "is-danger" : "is-warning";
}
function getRentCollectionVisualState(item) {
    const rentMonth = item?.rentMonth;
    const arrearsKsh = Math.max(0, Number(rentMonth ? rentMonth.earlierDueKsh : item?.arrearsKsh ?? 0));
    const currentOutstandingKsh = Math.max(0, Number(rentMonth ? rentMonth.dueKsh : item?.currentMonthOutstandingKsh ?? item?.balanceKsh ?? 0));
    const currentPaidKsh = Math.max(0, Number(rentMonth ? rentMonth.paidKsh : item?.currentMonthPaidKsh ?? item?.paidAmountKsh ?? 0));
    if (arrearsKsh > 0 || currentOutstandingKsh > 0) {
        const stage = String(rentMonth?.stage ?? (arrearsKsh > 0 ? "late" : "due"));
        const late = stage === "late";
        return {
            label: getRentStageLabel(stage, rentMonth?.dueDate, currentPaidKsh > 0),
            toneClass: debtToneClass({
                owedKsh: arrearsKsh + currentOutstandingKsh + Math.max(0, Number(rentMonth?.penaltyDueKsh ?? 0)),
                monthlyRentKsh: item?.monthlyRentKsh,
                late
            })
        };
    }
    const rawLabel = String(item?.paymentStatus ?? "").trim().toUpperCase();
    if (rawLabel === "NOT_BILLED") {
        return { label: "Not billed", toneClass: "is-muted" };
    }
    return {
        label: rawLabel === "PAID" || !rawLabel ? "Paid" : rawLabel.replaceAll("_", " "),
        toneClass: "is-success"
    };
}
function getResidentTotalRentPaidKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const totalPaid = Number(resident?.totalRentPaidKsh ?? resident?.paidAmountKsh ?? resident?.rentPaidKsh);
    if (Number.isFinite(totalPaid)) {
        return Math.max(0, totalPaid);
    }
    return 0;
}
function getVisibleResidentDirectoryRows(rows) {
    const allRows = Array.isArray(rows) ? rows : [];
    return sortResidentsForDirectory(dedupeResidentDirectoryRows(allRows).filter((resident) => matchesResidentStatusFilter(resident, state.residentStatusFilter) &&
        matchesResidentSearch(resident, state.residentSearchQuery)));
}
function residentDirectoryPreference(resident) {
    const billingLabel = String(getResidentBillingStatusLabel(resident) ?? "")
        .trim()
        .toLowerCase();
    const infoScore = [
        Boolean(resident?.residentName),
        Boolean(resident?.residentPhone),
        Boolean(resident?.identityNumber),
        Boolean(resident?.occupationStatus || resident?.occupationLabel),
        Boolean(resident?.emergencyContactName)
    ].filter(Boolean).length;
    return {
        billingPriority: billingLabel === "clear" ? 0 : 1,
        occupancyPriority: resident?.hasActiveResident || resident?.residentUserId || resident?.residentName ? 0 : 1,
        verificationPriority: resident?.verificationStatus === "pending_review" ? 1 : 0,
        infoScore,
        outstandingKsh: getResidentOutstandingBalanceKsh(resident)
    };
}
function compareResidentDirectoryPreference(candidate, current) {
    const candidatePref = residentDirectoryPreference(candidate);
    const currentPref = residentDirectoryPreference(current);
    if (candidatePref.billingPriority !== currentPref.billingPriority) {
        return candidatePref.billingPriority - currentPref.billingPriority;
    }
    if (candidatePref.occupancyPriority !== currentPref.occupancyPriority) {
        return candidatePref.occupancyPriority - currentPref.occupancyPriority;
    }
    if (candidatePref.verificationPriority !== currentPref.verificationPriority) {
        return candidatePref.verificationPriority - currentPref.verificationPriority;
    }
    if (candidatePref.infoScore !== currentPref.infoScore) {
        return currentPref.infoScore - candidatePref.infoScore;
    }
    if (candidatePref.outstandingKsh !== currentPref.outstandingKsh) {
        return candidatePref.outstandingKsh - currentPref.outstandingKsh;
    }
    return 0;
}
function dedupeResidentDirectoryRows(rows) {
    const uniqueRows = new Map();
    (Array.isArray(rows) ? rows : []).forEach((resident) => {
        const key = `${String(resident?.buildingId ?? "").trim()}::${normalizeHouse(resident?.houseNumber)}`;
        if (!key.endsWith("::")) {
            const current = uniqueRows.get(key);
            if (!current || compareResidentDirectoryPreference(resident, current) < 0) {
                uniqueRows.set(key, resident);
            }
        }
    });
    return [...uniqueRows.values()];
}
function getResidentLookupExactMatches(rows, query) {
    const normalizedQuery = String(query ?? "").trim().toLowerCase();
    if (!normalizedQuery) {
        return [];
    }
    return rows.filter((resident) => {
        const houseNumber = normalizeHouse(resident.houseNumber).toLowerCase();
        const residentPhone = String(resident.residentPhone ?? "").trim().toLowerCase();
        const residentName = String(resident.residentName ?? "").trim().toLowerCase();
        const buildingName = String(resident.buildingName ?? "").trim().toLowerCase();
        const buildingId = String(resident.buildingId ?? "").trim().toLowerCase();
        return (houseNumber === normalizedQuery ||
            residentPhone === normalizedQuery ||
            residentName === normalizedQuery ||
            `${buildingName} ${houseNumber}`.trim() === normalizedQuery ||
            `${buildingId} ${houseNumber}`.trim() === normalizedQuery);
    });
}
function findResidentDirectoryEntry(buildingId, houseNumber) {
    return getIndexedRoom(state.residentDirectoryByKey, buildingId, houseNumber);
}
function getRoomsDeepLinkBuildingId() {
    return roomsWorkspaceBuildingId;
}
function isRoomsWorkspaceRoute() {
    return Boolean(roomsWorkspaceBuildingId);
}
function applyRoomsWorkspaceLayout() {
    document.body.classList.toggle("landlord-rooms-route", isRoomsWorkspaceRoute());
    if (!isRoomsWorkspaceRoute()) {
        return;
    }
    setActiveLandlordView("tenants");
    if (utilityRoomStatusSectionEl instanceof HTMLDetailsElement) {
        utilityRoomStatusSectionEl.open = true;
    }
    if (roomLedgerSectionEl instanceof HTMLDetailsElement) {
        roomLedgerSectionEl.open = false;
    }
}
function getRentSetupDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const intent = String(params.get("rentSetup") ?? params.get("panel") ?? "").trim();
    const shouldOpen = intent === "1" || intent === "true" || intent === "rent-setup";
    return {
        shouldOpen,
        buildingId: String(params.get("buildingId") ?? "").trim(),
        houseNumber: normalizeHouse(params.get("houseNumber") ?? "")
    };
}
function clearRentSetupDeepLink() {
    if (!window.history?.replaceState) {
        return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("rentSetup");
    url.searchParams.delete("buildingId");
    url.searchParams.delete("houseNumber");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}
async function openRentSetupDeepLinkIfRequested() {
    const deepLink = getRentSetupDeepLink();
    if (!deepLink.shouldOpen) {
        return;
    }
    if (deepLink.buildingId && state.buildings.some((item) => item.id === deepLink.buildingId)) {
        state.selectedRentSheetBuildingId = deepLink.buildingId;
        state.selectedRentPaymentBuildingId = deepLink.buildingId;
        state.selectedRegistryBuildingId = deepLink.buildingId;
    }
    setActiveLandlordView("rent");
    scrollToLandlordSection("overview-rent-status-section");
    await openRentSheetModal();
    if (deepLink.houseNumber) {
        const search = document.getElementById("rent-sheet-search");
        if (search instanceof HTMLInputElement) {
            search.value = deepLink.houseNumber;
            filterRentSheetHouses();
        }
    }
    clearRentSetupDeepLink();
}
function buildRoomAccountPath(buildingId, houseNumber) {
    return `/landlord/rooms/${encodeURIComponent(String(buildingId ?? "").trim())}/${encodeURIComponent(normalizeHouse(houseNumber))}`;
}
function openRoomAccountPage(buildingId, houseNumber) {
    const normalizedBuildingId = String(buildingId ?? "").trim();
    const normalizedHouseNumber = normalizeHouse(houseNumber);
    if (!normalizedBuildingId || !normalizedHouseNumber) {
        showError("House details missing. Refresh and retry.");
        return false;
    }
    window.location.href = buildRoomAccountPath(normalizedBuildingId, normalizedHouseNumber);
    return true;
}
function openResidentSearchMatch() {
    const visibleRows = getVisibleResidentDirectoryRows(state.residentDirectory);
    const query = String(state.residentSearchQuery ?? "").trim();
    if (visibleRows.length === 0) {
        showError(query ? `No houses matched "${query}".` : "No houses matched the current filters.");
        return;
    }
    const exactMatches = getResidentLookupExactMatches(visibleRows, query);
    if (exactMatches.length === 1) {
        openRoomAccountPage(exactMatches[0].buildingId, exactMatches[0].houseNumber);
        return;
    }
    if (visibleRows.length === 1) {
        openRoomAccountPage(visibleRows[0].buildingId, visibleRows[0].houseNumber);
        return;
    }
    if (!query) {
        showError("Enter a resident name, phone, or house number to open one house account directly.");
        return;
    }
    showError(`Found ${visibleRows.length} houses for "${query}". Refine the search or choose a building first.`);
}
async function openResidentLookup(query, buildingId = "all") {
    const normalizedQuery = String(query ?? "").trim();
    const normalizedBuildingId = String(buildingId || "all").trim() || "all";
    if (!normalizedQuery) {
        showError("Enter a resident name, phone, or house number to open one house directly.");
        return;
    }
    state.residentSearchQuery = normalizedQuery;
    if (residentsSearchInputEl instanceof HTMLInputElement) {
        residentsSearchInputEl.value = normalizedQuery;
    }
    if (overviewRoomSearchInputEl instanceof HTMLInputElement) {
        overviewRoomSearchInputEl.value = normalizedQuery;
    }
    if (landlordGlobalSearchInputEl instanceof HTMLInputElement) {
        landlordGlobalSearchInputEl.value = normalizedQuery;
    }
    if (normalizedBuildingId !== state.selectedResidentsBuildingId) {
        state.selectedResidentsBuildingId = normalizedBuildingId;
        state.selectedOverviewRoomBuildingId = normalizedBuildingId;
        if (residentsBuildingSelectEl instanceof HTMLSelectElement) {
            residentsBuildingSelectEl.value = normalizedBuildingId;
        }
        if (overviewRoomBuildingSelectEl instanceof HTMLSelectElement) {
            overviewRoomBuildingSelectEl.value = normalizedBuildingId;
        }
        if (landlordGlobalSearchBuildingEl instanceof HTMLSelectElement) {
            landlordGlobalSearchBuildingEl.value = normalizedBuildingId;
        }
        await loadResidents();
    }
    else {
        renderResidentDirectory(state.residentDirectory);
    }
    openResidentSearchMatch();
}
function sortResidentsForDirectory(rows) {
    return [...rows].sort(compareStableRoomOrder);
}
function getResidentOverviewTargetSection(_filter) {
    return "room-ledger-section";
}
function renderResidentsOverview(rows) {
    if (!(residentsOverviewEl instanceof HTMLElement)) {
        return;
    }
    const items = dedupeResidentDirectoryRows(rows);
    const vacantCount = items.filter((resident) => getResidentOccupancyLabel(resident) === "vacant").length;
    const pendingCount = items.filter((resident) => getResidentOccupancyLabel(resident) === "pending_review").length;
    const withCurrentDue = items.filter((resident) => matchesResidentStatusFilter(resident, "current_due"));
    const withArrears = items.filter((resident) => matchesResidentStatusFilter(resident, "overdue"));
    const awaitingReadings = items.filter((resident) => matchesResidentStatusFilter(resident, "awaiting_readings"));
    const clearRooms = items.filter((resident) => matchesResidentStatusFilter(resident, "clear"));
    const totalCurrentDue = withCurrentDue.reduce((sum, resident) => sum +
        getResidentOperationalCurrentDueKsh(resident, getResidentUtilityRoomSummary(resident)), 0);
    const totalArrears = withArrears.reduce((sum, resident) => sum +
        getResidentOperationalArrearsKsh(resident, getResidentUtilityRoomSummary(resident)), 0);
    const activeFilter = String(state.residentStatusFilter || "all");
    const roomLabel = (count) => `house${count === 1 ? "" : "s"}`;
    const cards = [
        {
            filter: "all",
            label: "All Houses",
            value: items.length,
            detail: ""
        },
        {
            filter: "overdue",
            label: "Overdue",
            value: formatCurrency(totalArrears),
            detail: `${withArrears.length} ${roomLabel(withArrears.length)}`
        },
        {
            filter: "current_due",
            label: "Due Now",
            value: formatCurrency(totalCurrentDue),
            detail: `${withCurrentDue.length} ${roomLabel(withCurrentDue.length)}`
        },
        {
            filter: "awaiting_readings",
            label: "Awaiting Readings",
            value: awaitingReadings.length,
            detail: ""
        },
        {
            filter: "clear",
            label: "Clear",
            value: clearRooms.length,
            detail: ""
        },
        {
            filter: "vacant",
            label: "Vacant",
            value: vacantCount,
            detail: ""
        },
        {
            filter: "pending_review",
            label: "Pending Review",
            value: pendingCount,
            detail: ""
        }
    ];
    residentsOverviewEl.innerHTML = cards
        .map((card) => {
        const isActive = activeFilter === card.filter;
        const isZero = card.value === 0 || card.value === formatCurrency(0);
        const targetSection = getResidentOverviewTargetSection(card.filter);
        return `
        <button
          type="button"
          class="resident-overview-card${isActive ? " is-active" : ""}${isZero && !isActive ? " is-zero" : ""}"
          data-resident-filter="${escapeHtml(card.filter)}"
          data-resident-target-section="${escapeHtml(targetSection)}"
          aria-controls="${escapeHtml(targetSection)}"
          aria-pressed="${isActive ? "true" : "false"}"
        >
          <p>${escapeHtml(card.label)}</p>
          <strong>${escapeHtml(card.value)}</strong>
          ${card.detail ? `<small>${escapeHtml(card.detail)}</small>` : ""}
        </button>
      `;
    })
        .join("");
}
function summarizeUtilityRooms(rows) {
    const roomMonths = new Map();
    getVisibleUtilityBills(rows).forEach((item) => {
        if (!item) {
            return;
        }
        const amountKsh = utilityAmount(item.amountKsh);
        const balanceKsh = utilityAmount(item.balanceKsh);
        const paidKsh = getUtilityPaidAmount(item);
        const month = String(item.billingMonth || "").trim();
        const displayStatus = getUtilityDisplayStatus(item);
        if (!month) {
            return;
        }
        const monthKey = `${item.buildingId || ""}::${normalizeHouse(item.houseNumber)}::${month}`;
        const current = roomMonths.get(monthKey);
        const candidate = {
            buildingId: item.buildingId || "",
            houseNumber: normalizeHouse(item.houseNumber),
            billingMonth: month,
            amountKsh,
            paidKsh,
            balanceKsh,
            dueDate: String(item.dueDate || ""),
            status: displayStatus,
            utilityType: String(item.utilityType || ""),
            updatedAt: String(item.updatedAt || "")
        };
        if (!current) {
            roomMonths.set(monthKey, candidate);
            return;
        }
        const currentScore = [
            current.amountKsh,
            current.balanceKsh,
            current.paidKsh,
            current.updatedAt
        ];
        const candidateScore = [
            candidate.amountKsh,
            candidate.balanceKsh,
            candidate.paidKsh,
            candidate.updatedAt
        ];
        for (let index = 0; index < candidateScore.length; index += 1) {
            if (candidateScore[index] > currentScore[index]) {
                roomMonths.set(monthKey, candidate);
                break;
            }
            if (candidateScore[index] < currentScore[index]) {
                break;
            }
        }
    });
    const grouped = new Map();
    roomMonths.forEach((item) => {
        const key = `${item.buildingId}::${item.houseNumber}`;
        const existing = grouped.get(key) ??
            {
                buildingId: item.buildingId,
                houseNumber: item.houseNumber,
                overdueMonths: [],
                payableMonths: [],
                awaitingMonths: [],
                overdueBalanceKsh: 0,
                payableBalanceKsh: 0,
                totalOpenBalanceKsh: 0,
                nextDueDate: "",
                breakdown: [],
                overdueAction: null,
                payableAction: null
            };
        if (item.status === "awaiting_readings") {
            existing.awaitingMonths.push(item.billingMonth);
            if (!existing.nextDueDate || (item.dueDate && item.dueDate < existing.nextDueDate)) {
                existing.nextDueDate = item.dueDate;
            }
            existing.breakdown.push({
                month: item.billingMonth,
                rank: 2,
                text: `${item.billingMonth} waiting for meter readings`
            });
            grouped.set(key, existing);
            return;
        }
        if (item.balanceKsh > 0) {
            existing.totalOpenBalanceKsh += item.balanceKsh;
            if (item.status === "overdue") {
                existing.overdueMonths.push(item.billingMonth);
                existing.overdueBalanceKsh += item.balanceKsh;
            }
            else {
                existing.payableMonths.push(item.billingMonth);
                existing.payableBalanceKsh += item.balanceKsh;
            }
            if (!existing.nextDueDate ||
                (item.dueDate && item.dueDate < existing.nextDueDate)) {
                existing.nextDueDate = item.dueDate;
            }
            const breakdownParts = [item.billingMonth, formatCurrency(item.balanceKsh)];
            breakdownParts.push(item.status === "overdue" ? "overdue" : "payable");
            if (item.paidKsh > 0) {
                breakdownParts.push(`paid ${formatCurrency(item.paidKsh)}`);
            }
            existing.breakdown.push({
                month: item.billingMonth,
                rank: item.status === "overdue" ? 0 : 1,
                text: breakdownParts.join(" ")
            });
            const actionKey = item.status === "overdue" ? "overdueAction" : "payableAction";
            const currentAction = existing[actionKey];
            if (!currentAction ||
                item.billingMonth.localeCompare(currentAction.billingMonth) < 0 ||
                (item.billingMonth === currentAction.billingMonth &&
                    Number(item.balanceKsh) > Number(currentAction.amountKsh))) {
                existing[actionKey] = {
                    buildingId: item.buildingId,
                    houseNumber: item.houseNumber,
                    utilityType: item.utilityType,
                    billingMonth: item.billingMonth,
                    amountKsh: item.balanceKsh
                };
            }
        }
        grouped.set(key, existing);
    });
    return [...grouped.values()]
        .map((item) => {
        let status = "clear";
        if (item.overdueBalanceKsh > 0 && item.payableBalanceKsh > 0) {
            status = "overdue_payable";
        }
        else if (item.overdueBalanceKsh > 0) {
            status = "overdue";
        }
        else if (item.payableBalanceKsh > 0) {
            status = "payable";
        }
        else if (item.awaitingMonths.length > 0) {
            status = "awaiting_readings";
        }
        const breakdown = item.breakdown
            .sort((a, b) => {
            if (a.rank !== b.rank) {
                return a.rank - b.rank;
            }
            return a.month.localeCompare(b.month);
        })
            .map((entry) => entry.text)
            .join(" | ");
        return {
            ...item,
            status,
            breakdown
        };
    })
        .sort((a, b) => {
        const buildingDelta = String(a.buildingId ?? "").localeCompare(String(b.buildingId ?? ""));
        if (buildingDelta !== 0) {
            return buildingDelta;
        }
        return compareHouseNumber(a.houseNumber, b.houseNumber);
    });
}
function isResidentPendingVerification(resident) {
    return resident?.verificationStatus === "pending_review";
}
function isRoomDerivedResidentName(name, houseNumber) {
    const normalizedName = String(name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    const normalizedHouse = normalizeHouse(houseNumber).toLowerCase();
    if (!normalizedName || !normalizedHouse) {
        return false;
    }
    const compactName = normalizedName.replace(/[\s_-]+/g, "");
    const compactHouse = normalizedHouse.replace(/[\s_-]+/g, "");
    return compactName === `tenant${compactHouse}` || compactName === `resident${compactHouse}`;
}
function getResidentDisplayName(resident, fallback = "Details pending") {
    const rawName = String(resident?.residentName ?? "").trim();
    const displayName = rawName && !isRoomDerivedResidentName(rawName, resident?.houseNumber)
        ? rawName
        : fallback;
    return `${displayName}${isResidentPendingVerification(resident) ? " (Unverified)" : ""}`;
}
function canDisplayResidentBilling(resident) {
    return !isResidentPendingVerification(resident);
}
function formatExpenditureCategory(value) {
    const labels = {
        maintenance: "Maintenance",
        utilities: "Utilities",
        common_water: "Common water",
        common_electricity: "Common electricity",
        security_lighting: "Security lighting",
        shared_services: "Shared services",
        cleaning: "Cleaning",
        security: "Security",
        supplies: "Supplies",
        staff: "Staff",
        agent_commission: "Agent commission",
        other: "Other"
    };
    return labels[String(value ?? "")] || "Other";
}
function getResidentRentNotYetDueKsh(resident) {
    return Math.max(0, Number(resident?.rentNotYetDueKsh) || 0);
}
function getResidentOutstandingBalanceKsh(resident) {
    return Math.max(0, getResidentBalanceWithUpcomingKsh(resident) - getResidentRentNotYetDueKsh(resident));
}
function getResidentBalanceWithUpcomingKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const roomBalance = Number(resident?.roomBalanceKsh);
    if (Number.isFinite(roomBalance)) {
        return Math.max(0, roomBalance);
    }
    const rentBalance = Number(resident?.rentBalanceKsh);
    const utilityBalance = Number(resident?.utilityBalanceKsh);
    const expenseBalance = Number(resident?.expenseBalanceKsh ?? resident?.expenseArrearsKsh);
    if (Number.isFinite(rentBalance) ||
        Number.isFinite(utilityBalance) ||
        Number.isFinite(expenseBalance)) {
        return Math.max(0, (Number.isFinite(rentBalance) ? rentBalance : 0) +
            (Number.isFinite(utilityBalance) ? utilityBalance : 0) +
            (Number.isFinite(expenseBalance) ? expenseBalance : 0));
    }
    const legacyBalance = Number(resident?.balanceKsh ?? resident?.outstandingBalanceKsh ?? 0);
    if (Number.isFinite(legacyBalance)) {
        return Math.max(0, legacyBalance);
    }
    return 0;
}
function getResidentUtilityBalanceKsh(resident) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitBalance = Number(resident?.utilityBalanceKsh);
    if (Number.isFinite(explicitBalance)) {
        return Math.max(0, explicitBalance);
    }
    const outstandingBalanceKsh = getResidentBalanceWithUpcomingKsh(resident);
    const rentBalanceKsh = Math.max(0, Number(resident?.rentBalanceKsh ?? 0));
    const expenseBalanceKsh = getResidentExpenseBalanceKsh(resident);
    return Math.max(0, outstandingBalanceKsh - rentBalanceKsh - expenseBalanceKsh);
}
function getResidentMonthlyRentKsh(resident, agreement) {
    const agreementRent = Number(agreement?.monthlyRentKsh);
    if (Number.isFinite(agreementRent) && agreementRent >= 0) {
        return agreementRent;
    }
    const residentRent = Number(resident?.monthlyRentKsh);
    if (Number.isFinite(residentRent) && residentRent >= 0) {
        return residentRent;
    }
    return 0;
}
function getResidentCurrentRentDueKsh(resident, agreement) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitCurrentDue = Number(resident?.currentRentDueKsh);
    if (Number.isFinite(explicitCurrentDue)) {
        return Math.max(0, explicitCurrentDue);
    }
    const rentBalanceKsh = Math.max(0, Number(resident?.rentBalanceKsh ?? 0));
    const monthlyRentKsh = getResidentMonthlyRentKsh(resident, agreement);
    if (monthlyRentKsh > 0) {
        return Math.min(rentBalanceKsh, monthlyRentKsh);
    }
    return rentBalanceKsh;
}
function getResidentRentArrearsKsh(resident, agreement) {
    if (!canDisplayResidentBilling(resident)) {
        return 0;
    }
    const explicitArrears = Number(resident?.rentArrearsKsh);
    if (Number.isFinite(explicitArrears)) {
        return Math.max(0, explicitArrears);
    }
    const rentBalanceKsh = Math.max(0, Number(resident?.rentBalanceKsh ?? 0));
    const currentRentDueKsh = getResidentCurrentRentDueKsh(resident, agreement);
    return Math.max(0, rentBalanceKsh - currentRentDueKsh);
}
function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
function normalizeHouse(value) {
    return String(value ?? "").trim().toUpperCase();
}
function sameResidentKey(a, b) {
    return (Boolean(a) &&
        Boolean(b) &&
        String(a.buildingId || "") === String(b.buildingId || "") &&
        normalizeHouse(a.houseNumber) === normalizeHouse(b.houseNumber));
}
function buildResidentAgreementUrl(resident) {
    return `/api/landlord/buildings/${encodeURIComponent(resident.buildingId)}/houses/${encodeURIComponent(resident.houseNumber)}/agreement`;
}
function formatAgreementIdentityType(value) {
    switch (value) {
        case "national_id":
            return "National ID";
        case "passport":
            return "Passport";
        case "alien_id":
            return "Alien ID";
        case "other":
            return "Other ID";
        default:
            return "Not recorded";
    }
}
function formatAgreementOccupationStatus(value) {
    switch (value) {
        case "employed":
            return "Employed";
        case "self_employed":
            return "Self-employed";
        case "student":
            return "Student";
        case "sponsored":
            return "Sponsored";
        case "unemployed":
            return "Unemployed";
        case "other":
            return "Other";
        default:
            return "Not recorded";
    }
}
function summarizeResidentIdentity(resident) {
    if (!resident?.identityNumber) {
        return "-";
    }
    return `${formatAgreementIdentityType(resident.identityType)} • ${resident.identityNumber}`;
}
function summarizeResidentOccupation(resident) {
    const occupationTitle = resident?.occupationLabel?.trim()
        ? resident.occupationLabel.trim()
        : resident?.occupationStatus
            ? formatAgreementOccupationStatus(resident.occupationStatus)
            : "";
    const organizationSummary = resident?.organizationName?.trim()
        ? `${resident.organizationName.trim()}${resident?.organizationLocation?.trim() ? ` • ${resident.organizationLocation.trim()}` : ""}`
        : "";
    if (!occupationTitle && !organizationSummary) {
        return { title: "-", details: "" };
    }
    return {
        title: occupationTitle || "Recorded",
        details: organizationSummary
    };
}
function summarizeEmergencyContact(resident) {
    if (!resident?.emergencyContactName?.trim()) {
        return "-";
    }
    return `${resident.emergencyContactName.trim()}${resident?.emergencyContactPhone?.trim() ? ` • ${resident.emergencyContactPhone.trim()}` : ""}`;
}
function toDateInputValue(value) {
    const raw = String(value ?? "").trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
}
async function loadResidentAgreement(resident) {
    const payload = await requestJson(buildResidentAgreementUrl(resident), {
        cache: "no-store"
    });
    if (!sameResidentKey(state.selectedResident, resident)) {
        return;
    }
    state.selectedResidentAgreement = payload.data ?? null;
    state.selectedResidentAgreementError = "";
    state.residentAgreementLoading = false;
    renderResidentDrawer(resident);
}
function syncSelectedResidentAfterRefresh(buildingId, houseNumber) {
    if (!state.selectedResident) {
        return;
    }
    if (String(state.selectedResident.buildingId ?? "") !== String(buildingId ?? "") ||
        normalizeHouse(state.selectedResident.houseNumber) !== normalizeHouse(houseNumber)) {
        return;
    }
    const refreshedResident = findResidentDirectoryEntry(buildingId, houseNumber);
    if (!refreshedResident) {
        return;
    }
    state.selectedResident = refreshedResident;
    renderResidentDrawer(refreshedResident);
}
function parseHouseNumbers(value) {
    const items = splitHouseNumberEntries(value).flatMap((item) => {
        const expanded = expandHouseRangeExpression(item);
        return expanded ?? [normalizeHouse(item)];
    });
    const unique = [...new Set(items)];
    if (unique.length > 1000) {
        throw new Error("Add houses in batches of 1000 or fewer.");
    }
    return unique;
}
function splitHouseNumberEntries(value) {
    return String(value ?? "")
        .replace(/\s+\band\b\s+/gi, "\n")
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
}
function parseRoomRangeEndpoint(value) {
    const normalized = String(value ?? "").trim().toUpperCase().replace(/\s+/g, "");
    const match = normalized.match(/^(.*?)(\d+)$/);
    if (!match) {
        return null;
    }
    return {
        prefix: match[1] ?? "",
        number: Number(match[2]),
        width: /^0\d/.test(match[2]) ? match[2].length : 0
    };
}
function getRangePadWidth(...values) {
    return values.reduce((maxWidth, value) => {
        const text = String(value ?? "");
        return /^0\d/.test(text) ? Math.max(maxWidth, text.length) : maxWidth;
    }, 0);
}
function expandRoomRange(prefix, start, end, width = 0) {
    if (!Number.isInteger(start) || !Number.isInteger(end)) {
        return [];
    }
    const direction = end >= start ? 1 : -1;
    const count = Math.abs(end - start) + 1;
    if (count > 1000) {
        throw new Error("House ranges can include at most 1000 houses at a time.");
    }
    return Array.from({ length: count }, (_item, index) => {
        const value = start + index * direction;
        const numberText = String(value).padStart(width, "0");
        return normalizeHouse(`${prefix}${numberText}`);
    });
}
function expandHouseRangeExpression(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return [];
    }
    const blockMatch = raw.match(/^(.+?):\s*(\d+)\s*(?:-|to|through|thru)\s*(\d+)$/i);
    if (blockMatch) {
        const prefix = normalizeHouse(blockMatch[1]);
        const start = Number(blockMatch[2]);
        const end = Number(blockMatch[3]);
        const width = getRangePadWidth(blockMatch[2], blockMatch[3]);
        return expandRoomRange(prefix, start, end, width);
    }
    const toMatch = raw.match(/^(.+?)\s+(?:to|through|thru)\s+(.+)$/i);
    const dashMatch = raw.match(/^(.*?\d)\s*-\s*(.*\d)$/);
    const match = toMatch ?? dashMatch;
    if (!match) {
        return null;
    }
    const start = parseRoomRangeEndpoint(match[1]);
    const end = parseRoomRangeEndpoint(match[2]);
    if (!start || !end) {
        return null;
    }
    const prefix = start.prefix && end.prefix
        ? start.prefix === end.prefix
            ? start.prefix
            : null
        : start.prefix || end.prefix;
    if (prefix === null) {
        return null;
    }
    return expandRoomRange(prefix, start.number, end.number, Math.max(start.width, end.width));
}
function buildGeneratedHouseNumbers() {
    const format = String(buildingHouseFormatEl?.value ?? "numbers");
    const prefixRaw = String(buildingHousePrefixEl?.value ?? "")
        .trim()
        .toUpperCase();
    const separator = String(buildingHouseSeparatorEl?.value ?? "-");
    const order = String(buildingHouseOrderEl?.value ?? "asc");
    const start = Number(buildingHouseStartEl?.value ?? 1);
    const count = Number(buildingHouseCountEl?.value ?? 0);
    const step = Number(buildingHouseStepEl?.value ?? 1);
    if (!Number.isInteger(start) ||
        !Number.isInteger(count) ||
        !Number.isInteger(step) ||
        count <= 0 ||
        step <= 0) {
        throw new Error("Start, count, and step must be positive whole numbers.");
    }
    const list = buildHouseNumberBlocks({
        format,
        prefixRaw,
        separator,
        start,
        count,
        step
    });
    if (list.length > 1000) {
        throw new Error("Add houses in batches of 1000 or fewer.");
    }
    if (order === "desc") {
        list.reverse();
    }
    return list.map((item) => normalizeHouse(item));
}
function buildHouseNumberBlocks({ format, prefixRaw, separator, start, count, step }) {
    if (format !== "prefix_number") {
        return Array.from({ length: count }, (_item, index) => String(start + index * step));
    }
    const prefixEntries = splitHouseNumberEntries(prefixRaw);
    const blocks = prefixEntries.length > 0 ? prefixEntries : ["A"];
    return blocks.flatMap((entry) => {
        const blockMatch = entry.match(/^(.+?):\s*(\d+)\s*(?:-|to|through|thru)\s*(\d+)$/i);
        const prefix = normalizeHouse(blockMatch ? blockMatch[1] : entry);
        if (blockMatch) {
            const blockStart = Number(blockMatch[2]);
            const blockEnd = Number(blockMatch[3]);
            const width = getRangePadWidth(blockMatch[2], blockMatch[3]);
            return expandRoomRange(`${prefix}${separator}`, blockStart, blockEnd, width);
        }
        return Array.from({ length: count }, (_item, index) => {
            const value = start + index * step;
            return `${prefix}${separator}${value}`;
        });
    });
}
function renderGeneratedHousePreview(houses) {
    if (!(buildingHousePreviewEl instanceof HTMLElement)) {
        return;
    }
    if (!Array.isArray(houses) || houses.length === 0) {
        buildingHousePreviewEl.textContent = "Preview: -";
        return;
    }
    const preview = houses.slice(0, 12).join(", ");
    const suffix = houses.length > 12 ? "..." : "";
    const existingSet = new Set(getSelectedBuildingHouseNumbers().map((item) => normalizeHouse(item)));
    const newCount = houses.filter((item) => !existingSet.has(normalizeHouse(item))).length;
    const existingCount = houses.length - newCount;
    const summary = existingCount > 0
        ? `${houses.length} selected, ${newCount} new, ${existingCount} already exists`
        : `${houses.length} selected`;
    buildingHousePreviewEl.textContent = `Preview: ${summary}: ${preview}${suffix}`;
}
function getSelectedRoomBuilding() {
    const buildingId = normalizeLookupBuildingId(state.selectedRoomBuildingId);
    if (!buildingId) {
        return null;
    }
    return state.buildingById.get(buildingId) ?? null;
}
function getSelectedBuildingHouseNumbers() {
    const building = getSelectedRoomBuilding();
    const fromBuilding = Array.isArray(building?.houseNumbers) ? building.houseNumbers : [];
    const fromDirectory = state.residentDirectory
        .filter((item) => normalizeLookupBuildingId(item.buildingId) ===
        normalizeLookupBuildingId(building?.id))
        .map((item) => item.houseNumber);
    return [
        ...new Set([...fromBuilding, ...fromDirectory].map((item) => normalizeHouse(item)))
    ]
        .filter(Boolean)
        .sort(compareHouseNumber);
}
function renderRoomChipList(container, rooms, options = {}) {
    if (!(container instanceof HTMLElement)) {
        return;
    }
    container.replaceChildren();
    const list = Array.isArray(rooms) ? rooms : [];
    if (list.length === 0) {
        const empty = document.createElement("p");
        empty.className = "building-room-empty";
        empty.textContent = options.emptyText ?? "-";
        container.append(empty);
        return;
    }
    const visibleLimit = Number(options.limit ?? 240);
    const visibleRooms = list.slice(0, visibleLimit);
    const existingSet = new Set((options.existingRooms ?? []).map((item) => normalizeHouse(item)));
    const removableBuildingId = String(options.removableBuildingId ?? "").trim();
    const canRemoveRooms = Boolean(options.removable && removableBuildingId && !isCaretakerRole());
    visibleRooms.forEach((room) => {
        const chip = document.createElement("span");
        const normalized = normalizeHouse(room);
        chip.className = existingSet.has(normalized)
            ? "building-room-chip is-existing"
            : "building-room-chip";
        if (canRemoveRooms) {
            chip.classList.add("is-removable");
            const label = document.createElement("span");
            label.textContent = normalized;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "building-room-remove-btn";
            button.dataset.action = "remove-room";
            button.dataset.buildingId = removableBuildingId;
            button.dataset.houseNumber = normalized;
            button.setAttribute("aria-label", `Remove house ${normalized}`);
            button.textContent = "Remove";
            chip.append(label, button);
        }
        else {
            chip.textContent = normalized;
        }
        container.append(chip);
    });
    if (list.length > visibleRooms.length) {
        const more = document.createElement("span");
        more.className = "building-room-chip is-muted";
        more.textContent = `+${list.length - visibleRooms.length}`;
        container.append(more);
    }
}
function renderBuildingRoomDrawerState() {
    const existingRooms = getSelectedBuildingHouseNumbers();
    const existingSet = new Set(existingRooms.map((item) => normalizeHouse(item)));
    let candidateRooms = [];
    let parseErrorMessage = "";
    try {
        candidateRooms = parseHouseNumbers(buildingHouseNumbersEl?.value ?? "");
    }
    catch (error) {
        candidateRooms = [];
        parseErrorMessage = error instanceof Error ? error.message : "Invalid house range.";
    }
    const newCandidateRooms = candidateRooms.filter((item) => !existingSet.has(normalizeHouse(item)));
    if (buildingCandidateRoomsCountEl instanceof HTMLElement) {
        const existingCandidateCount = candidateRooms.length - newCandidateRooms.length;
        buildingCandidateRoomsCountEl.textContent = parseErrorMessage
            ? "Invalid"
            : existingCandidateCount > 0
                ? `${newCandidateRooms.length} new / ${candidateRooms.length} selected`
                : `${newCandidateRooms.length}`;
    }
    if (buildingCandidateRoomsEl instanceof HTMLElement && parseErrorMessage) {
        renderRoomChipList(buildingCandidateRoomsEl, [], {
            emptyText: parseErrorMessage
        });
    }
    else if (buildingCandidateRoomsEl instanceof HTMLElement && candidateRooms.length > 0) {
        renderRoomChipList(buildingCandidateRoomsEl, candidateRooms, {
            existingRooms,
            emptyText: "No houses queued."
        });
    }
    else if (buildingCandidateRoomsEl instanceof HTMLElement && candidateRooms.length === 0) {
        renderRoomChipList(buildingCandidateRoomsEl, [], {
            emptyText: "No houses queued."
        });
    }
    if (buildingExistingRoomsSummaryEl instanceof HTMLElement) {
        buildingExistingRoomsSummaryEl.textContent = `${existingRooms.length} house${existingRooms.length === 1 ? "" : "s"}`;
    }
    renderRoomChipList(buildingExistingRoomsEl, existingRooms, {
        emptyText: "No houses in this building yet.",
        removable: true,
        removableBuildingId: state.selectedRoomBuildingId
    });
}
function toIsoFromDateTimeLocal(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return null;
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
        return null;
    }
    return date.toISOString();
}
function toBillingMonth(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    return raw.slice(0, 7);
}
function toOptionalNumber(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return undefined;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
}
function toDateTimeLocalInputValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}
function numberToInputString(value) {
    if (value == null) {
        return "";
    }
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
        return "";
    }
    return String(numeric);
}
function normalizeUtilityRateDefaults(rateDefaults, fallbackBuildingId = "") {
    const buildingId = String(rateDefaults?.buildingId || fallbackBuildingId || "").trim();
    if (!rateDefaults && !buildingId) {
        return null;
    }
    return {
        buildingId,
        waterRatePerUnitKsh: rateDefaults?.waterRatePerUnitKsh == null
            ? undefined
            : Number(rateDefaults.waterRatePerUnitKsh),
        electricityRatePerUnitKsh: rateDefaults?.electricityRatePerUnitKsh == null
            ? undefined
            : Number(rateDefaults.electricityRatePerUnitKsh)
    };
}
function rateDefaultsFromBuildingConfiguration(configuration, fallbackBuildingId = "") {
    if (!configuration) {
        return null;
    }
    return normalizeUtilityRateDefaults({
        buildingId: configuration.buildingId || fallbackBuildingId,
        waterRatePerUnitKsh: configuration.defaultWaterRatePerUnitKsh,
        electricityRatePerUnitKsh: configuration.defaultElectricityRatePerUnitKsh
    }, fallbackBuildingId);
}
function setUtilityPricingState(buildingConfiguration, rateDefaults, fallbackBuildingId = "") {
    const normalizedBuildingId = String(buildingConfiguration?.buildingId || fallbackBuildingId || "").trim();
    state.utilitySheetBuildingConfiguration = buildingConfiguration ?? null;
    state.utilityRateDefaults =
        rateDefaultsFromBuildingConfiguration(buildingConfiguration, normalizedBuildingId) ??
            normalizeUtilityRateDefaults(rateDefaults, normalizedBuildingId);
}
async function loadMetersView() {
    clearError();
    await Promise.all([
        meterReadingsView.load(),
        loadRegistryRows(),
        loadBills(),
        loadPayments()
    ]);
}
function getSelectedUtilityBuildingId() {
    return String(registryBuildingSelectEl?.value || state.selectedRegistryBuildingId || "").trim();
}
function withBuildingQuery(url, buildingId, extra = "") {
    const query = new URLSearchParams(extra);
    if (buildingId) {
        query.set("buildingId", buildingId);
    }
    const serialized = query.toString();
    return serialized ? `${url}?${serialized}` : url;
}
function findConfiguredMeter(utilityType, buildingId, houseNumber) {
    return (state.meterByKey.get(utilityBuildingHouseLookupKey(utilityType, buildingId, houseNumber)) ??
        state.meterByKey.get(utilityBuildingHouseLookupKey(utilityType, "", houseNumber)) ??
        null);
}
async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        credentials: "same-origin"
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        const issueMessage = payload.issues?.[0]?.message;
        const err = new Error(issueMessage ?? payload.error ?? `Request failed (${response.status})`);
        err.status = response.status;
        err.payload = payload;
        err.data = payload.data;
        throw err;
    }
    return payload;
}
function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = `${base64String}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let index = 0; index < rawData.length; index += 1) {
        outputArray[index] = rawData.charCodeAt(index);
    }
    return outputArray;
}
function supportsLandlordPush() {
    return (typeof window !== "undefined" &&
        "Notification" in window &&
        "serviceWorker" in navigator &&
        "PushManagement" in window);
}
function renderLandlordPushControls() {
    if (!(landlordPushAlertsBtnEl instanceof HTMLButtonElement)) {
        return;
    }
    const owner = isOwnerAlertRole();
    const config = state.landlordPushConfig;
    const hasSubscription = Boolean(state.landlordPushSubscriptionEndpoint);
    const supported = supportsLandlordPush();
    const serverEnabled = Boolean(config?.enabled && config.publicKey);
    const permission = supported ? Notification.permission : "denied";
    landlordPushAlertsBtnEl.classList.toggle("hidden", !owner || !supported || !serverEnabled || hasSubscription);
    landlordPushAlertsBtnEl.disabled =
        !owner || !supported || !serverEnabled || permission === "denied";
    landlordPushAlertsBtnEl.textContent =
        permission === "denied" ? "Alerts Blocked" : "Enable Alerts";
}
async function ensureLandlordServiceWorkerRegistration() {
    if (!supportsLandlordPush()) {
        return null;
    }
    if (!landlordSwRegistrationPromise) {
        landlordSwRegistrationPromise = navigator.serviceWorker
            .register(LANDLORD_SW_URL, { scope: "/" })
            .catch((error) => {
            landlordSwRegistrationPromise = null;
            console.error("Failed to register Captyn Housing service worker", error);
            return null;
        });
    }
    return landlordSwRegistrationPromise;
}
async function getLandlordPushSubscription() {
    const registration = await ensureLandlordServiceWorkerRegistration();
    if (!registration || !supportsLandlordPush()) {
        return null;
    }
    return registration.pushManagement.getSubscription();
}
async function loadLandlordPushConfig() {
    if (!isOwnerAlertRole()) {
        state.landlordPushConfig = null;
        state.landlordPushSubscriptionEndpoint = "";
        renderLandlordPushControls();
        return null;
    }
    try {
        const payload = await requestJson("/api/landlord/push/config", {
            cache: "no-store"
        });
        state.landlordPushConfig = payload.data ?? null;
    }
    catch (error) {
        console.error("Failed to load owner alert push config", error);
        state.landlordPushConfig = { enabled: false, publicKey: null };
    }
    renderLandlordPushControls();
    return state.landlordPushConfig;
}
async function registerLandlordPushSubscription(subscription) {
    await requestJson("/api/landlord/push-subscriptions", {
        method: "POST",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify(subscription.toJSON())
    });
    state.landlordPushSubscriptionEndpoint = subscription.endpoint;
    renderLandlordPushControls();
}
async function syncLandlordPushState({ subscribeIfAllowed = false } = {}) {
    renderLandlordPushControls();
    if (!isOwnerAlertRole() || !supportsLandlordPush()) {
        state.landlordPushSubscriptionEndpoint = "";
        renderLandlordPushControls();
        return;
    }
    const config = state.landlordPushConfig ?? (await loadLandlordPushConfig());
    if (!config?.enabled || !config.publicKey) {
        renderLandlordPushControls();
        return;
    }
    const subscription = await getLandlordPushSubscription();
    state.landlordPushSubscriptionEndpoint = subscription?.endpoint ?? "";
    if (!subscription && subscribeIfAllowed && Notification.permission === "granted") {
        const registration = await ensureLandlordServiceWorkerRegistration();
        if (!registration) {
            return;
        }
        try {
            const created = await registration.pushManagement.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(config.publicKey)
            });
            await registerLandlordPushSubscription(created);
            state.landlordPushSubscriptionEndpoint = created.endpoint;
        }
        catch (error) {
            console.error("Failed to create owner alert push subscription", error);
        }
        renderLandlordPushControls();
        return;
    }
    if (subscription && Notification.permission === "granted") {
        try {
            await registerLandlordPushSubscription(subscription);
        }
        catch (error) {
            console.error("Failed to sync owner alert push subscription", error);
        }
    }
    renderLandlordPushControls();
}
async function enableLandlordPushAlerts() {
    clearError();
    if (!isOwnerAlertRole()) {
        showError("Owner alerts are only available for landlord or staff accounts.");
        return;
    }
    if (!supportsLandlordPush()) {
        showError("This browser does not support owner browser alerts.");
        return;
    }
    const config = state.landlordPushConfig ?? (await loadLandlordPushConfig());
    if (!config?.enabled || !config.publicKey) {
        showError("Browser alerts are not configured on this server yet.");
        return;
    }
    let permission = Notification.permission;
    if (permission !== "granted") {
        permission = await Notification.requestPermission();
    }
    if (permission !== "granted") {
        renderLandlordPushControls();
        setStatus("Owner browser alerts were not enabled.");
        return;
    }
    const registration = await ensureLandlordServiceWorkerRegistration();
    if (!registration) {
        showError("Unable to prepare this device for owner browser alerts.");
        return;
    }
    try {
        const existing = await registration.pushManagement.getSubscription();
        const subscription = existing ??
            (await registration.pushManagement.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(config.publicKey)
            }));
        await registerLandlordPushSubscription(subscription);
        setStatus("Owner browser alerts enabled for this device.");
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to enable owner browser alerts.";
        showError(message);
    }
    finally {
        renderLandlordPushControls();
    }
}
async function loadOwnerNotifications() {
    if (!isOwnerAlertRole()) {
        state.ownerNotifications = [];
        state.ownerNotificationsUnreadCount = 0;
        renderOwnerNotifications();
        return;
    }
    const payload = await requestJson("/api/landlord/notifications?limit=50", {
        cache: "no-store"
    });
    state.ownerNotifications = Array.isArray(payload.data?.notifications)
        ? payload.data.notifications
        : [];
    state.ownerNotificationsUnreadCount = Number.isFinite(Number(payload.data?.unreadCount))
        ? Number(payload.data.unreadCount)
        : state.ownerNotifications.filter((item) => !item.read).length;
    renderOwnerNotifications();
}
async function markOwnerNotificationsRead() {
    if (!isOwnerAlertRole()) {
        return;
    }
    const unreadIds = state.ownerNotifications
        .filter((item) => !item.read)
        .map((item) => item.id)
        .filter(Boolean);
    if (unreadIds.length === 0) {
        renderOwnerNotifications();
        return;
    }
    const payload = await requestJson("/api/landlord/notifications/read", {
        method: "POST",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({ notificationIds: unreadIds })
    });
    state.ownerNotifications = Array.isArray(payload.data?.notifications)
        ? payload.data.notifications
        : state.ownerNotifications.map((item) => ({ ...item, read: true }));
    state.ownerNotificationsUnreadCount = Number.isFinite(Number(payload.data?.unreadCount))
        ? Number(payload.data.unreadCount)
        : 0;
    renderOwnerNotifications();
}
async function loadMessageCenter() {
    const params = new URLSearchParams({ limit: "100" });
    if (state.selectedMessageBuildingId) {
        params.set("rulesBuildingId", state.selectedMessageBuildingId);
    }
    const payload = await requestJson(`/api/landlord/messages?${params.toString()}`, {
        cache: "no-store"
    });
    setMessageCenterData(payload.data ?? {});
    renderMessageCenter();
}
async function loadAutomaticMessageRules(buildingId = state.selectedMessageBuildingId) {
    const normalizedBuildingId = String(buildingId || "").trim();
    if (!normalizedBuildingId) {
        renderAutomaticMessageRules();
        return;
    }
    const payload = await requestJson(`/api/landlord/messages/rules?buildingId=${encodeURIComponent(normalizedBuildingId)}`, { cache: "no-store" });
    if (payload.data?.automaticRules) {
        setAutomaticMessageRules(payload.data.automaticRules);
    }
    renderAutomaticMessageRules();
}
async function saveAutomaticMessageRules(event) {
    event.preventDefault();
    clearError();
    const buildingId = String(state.selectedMessageBuildingId || "").trim();
    if (!buildingId) {
        showError("Choose a building before saving automatic message rules.");
        return;
    }
    if (messageRulesSaveBtnEl instanceof HTMLButtonElement) {
        messageRulesSaveBtnEl.disabled = true;
    }
    try {
        const payload = await requestJson("/api/landlord/messages/rules", {
            method: "PATCH",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                buildingId,
                automaticSmsEnabled: Boolean(messageRulesEnabledEl?.checked),
                paymentReceiptsEnabled: Boolean(messageRulePaymentReceiptsEl?.checked),
                rentRemindersEnabled: Boolean(messageRuleRentRemindersEl?.checked),
                utilityRemindersEnabled: Boolean(messageRuleUtilityRemindersEl?.checked),
                overdueNoticesEnabled: Boolean(messageRuleOverdueNoticesEl?.checked),
                lateFeeNoticesEnabled: Boolean(messageRuleLateFeesEl?.checked),
                meterReadingReceiptsEnabled: Boolean(messageRuleMeterReadingsEl?.checked)
            })
        });
        if (payload.data?.automaticRules) {
            setAutomaticMessageRules(payload.data.automaticRules);
        }
        renderAutomaticMessageRules();
        const draftedReceipts = Math.max(0, Number(payload.data?.draftedPaymentReceipts ?? 0));
        setStatus(draftedReceipts > 0
            ? `Automatic message rules saved. ${draftedReceipts} missed payment ${draftedReceipts === 1 ? "receipt was" : "receipts were"} added to drafts for review.`
            : "Automatic message rules saved.");
    }
    catch (error) {
        handleLandlordError(error, "Unable to save automatic message rules.");
    }
    finally {
        if (messageRulesSaveBtnEl instanceof HTMLButtonElement) {
            messageRulesSaveBtnEl.disabled = !state.selectedMessageBuildingId;
        }
    }
}
async function saveMessageDraft() {
    clearError();
    const scope = String(messageRecipientScopeEl?.value || "room");
    const buildingId = String(messageBuildingSelectEl?.value || "").trim();
    const houseNumber = String(messageHouseNumberEl?.value || "").trim();
    const title = String(messageTitleEl?.value || "").trim();
    const message = String(messageBodyEl?.value || "").trim();
    if (scope !== "room") {
        showError("Message drafts can currently be saved for one house at a time.");
        return;
    }
    if (!buildingId || !houseNumber || !message) {
        showError("Choose a building and house, then enter a message before saving the draft.");
        return;
    }
    if (messageDraftBtnEl instanceof HTMLButtonElement)
        messageDraftBtnEl.disabled = true;
    try {
        const url = state.messageDraftId
            ? `/api/landlord/messages/drafts/${encodeURIComponent(state.messageDraftId)}`
            : "/api/landlord/messages/drafts";
        const payload = await requestJson(url, {
            method: state.messageDraftId ? "PUT" : "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(state.messageDraftId
                ? { title, message }
                : { recipientScope: "room", buildingId, houseNumber, title, message })
        });
        if (payload.data?.draft?.id)
            state.messageDraftId = payload.data.draft.id;
        if (payload.data?.messageCenter)
            setMessageCenterData(payload.data.messageCenter);
        else
            await loadMessageCenter();
        renderMessageCenter();
        setStatus("Draft saved. It has not been sent.");
    }
    catch (error) {
        handleLandlordError(error, "Unable to save message draft.");
    }
    finally {
        if (messageDraftBtnEl instanceof HTMLButtonElement) {
            messageDraftBtnEl.disabled = String(messageRecipientScopeEl?.value || "room") !== "room" || state.buildings.length === 0;
        }
    }
}
async function sendMessageDraft(draftId, editedContent) {
    const id = String(draftId ?? "").trim();
    if (!id)
        return;
    try {
        const payload = await requestJson(`/api/landlord/messages/drafts/${encodeURIComponent(id)}/send`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(editedContent ?? {})
        });
        state.messageDraftId = "";
        if (payload.data?.messageCenter)
            setMessageCenterData(payload.data.messageCenter);
        else
            await loadMessageCenter();
        renderMessageCenter();
        if (messageBodyEl instanceof HTMLTextAreaElement)
            messageBodyEl.value = "";
        if (messageTitleEl instanceof HTMLInputElement)
            messageTitleEl.value = "";
        updateMessageCharacterCount();
        setStatus("SMS sent from the saved draft.");
    }
    catch (error) {
        handleLandlordError(error, "Unable to send the saved draft. It remains saved if delivery failed.");
    }
}
function editMessageDraft(draft) {
    if (!draft || draft.status !== "draft")
        return;
    state.messageDraftId = String(draft.id ?? "");
    state.selectedMessageBuildingId = String(draft.buildingId ?? "");
    if (messageRecipientScopeEl instanceof HTMLSelectElement)
        messageRecipientScopeEl.value = "room";
    renderMessageCenterBuildingOptions();
    if (messageBuildingSelectEl instanceof HTMLSelectElement)
        messageBuildingSelectEl.value = state.selectedMessageBuildingId;
    if (messageHouseNumberEl instanceof HTMLInputElement)
        messageHouseNumberEl.value = String(draft.houseNumber ?? "");
    if (messageTitleEl instanceof HTMLInputElement)
        messageTitleEl.value = String(draft.title ?? "");
    if (messageBodyEl instanceof HTMLTextAreaElement)
        messageBodyEl.value = String(draft.body ?? "");
    updateMessageCenterRecipientFields();
    renderMessageCenter();
    setStatus(`Editing the draft for ${draft.buildingName || "the selected building"}, house ${draft.houseNumber}.`);
    messageCenterFormEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    messageBodyEl?.focus({ preventScroll: true });
}
function handleMessageDraftAction(event) {
    const button = event.target instanceof Element
        ? event.target.closest("button[data-message-action]")
        : null;
    if (!(button instanceof HTMLButtonElement))
        return;
    const id = String(button.dataset.messageId ?? "");
    const action = String(button.dataset.messageAction ?? "");
    const draft = state.messages.find((item) => item.id === id && item.status === "draft");
    if (action === "edit-draft") {
        editMessageDraft(draft);
    }
    else if (action === "send-draft") {
        void sendMessageDraft(id);
    }
}
function cancelMessageDraftEdit() {
    state.messageDraftId = "";
    if (messageTitleEl instanceof HTMLInputElement)
        messageTitleEl.value = "";
    if (messageBodyEl instanceof HTMLTextAreaElement)
        messageBodyEl.value = "";
    renderMessageCenter();
    updateMessageCharacterCount();
    setStatus("Draft edit cancelled. The saved draft remains in Messages.");
}
async function submitMessageCenter(event) {
    event.preventDefault();
    clearError();
    const scope = String(messageRecipientScopeEl?.value || "room");
    const buildingId = String(messageBuildingSelectEl?.value || "").trim();
    const houseNumber = String(messageHouseNumberEl?.value || "").trim();
    const phoneNumbers = getMessagePhoneNumbers();
    const title = String(messageTitleEl?.value || "").trim();
    const message = String(messageBodyEl?.value || "").trim();
    const messageLength = title ? `${title}: ${message}`.length : message.length;
    if (!message) {
        showError("Message is required.");
        return;
    }
    if (messageLength > 1000) {
        showError("Keep the title and message within 1000 characters combined.");
        return;
    }
    if (state.messageDraftId) {
        await sendMessageDraft(state.messageDraftId, { title, message });
        return;
    }
    if (scope === "phone" && (phoneNumbers.length === 0 || phoneNumbers.length > 3)) {
        showError("Enter between 1 and 3 valid phone numbers, separated by commas or new lines.");
        return;
    }
    if (scope === "phone" && phoneNumbers.length > 1) {
        const preview = title ? `${title}: ${message}` : message;
        if (!window.confirm(`Send this SMS to ${phoneNumbers.length} phone numbers?\n\n${preview}`))
            return;
    }
    if (scope === "building" || scope === "all_buildings") {
        const audience = scope === "all_buildings"
            ? "all active tenants across CAPTYN Housing"
            : `all active tenants in ${getBuildingDisplayNameById(buildingId, "this building")}`;
        const preview = title ? `${title}: ${message}` : message;
        const ok = window.confirm(`Send this SMS to ${audience}?\n\n${preview}`);
        if (!ok) {
            return;
        }
    }
    if (messageSendBtnEl instanceof HTMLButtonElement) {
        messageSendBtnEl.disabled = true;
    }
    setStatus("Sending SMS...");
    try {
        const payload = await requestJson("/api/landlord/messages/send", {
            method: "POST",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                recipientScope: scope,
                buildingId: scope === "all_buildings" ? "" : buildingId,
                houseNumber,
                phoneNumbers,
                title,
                message
            })
        });
        if (payload.data?.messageCenter) {
            setMessageCenterData(payload.data.messageCenter);
        }
        else {
            await loadMessageCenter();
        }
        renderMessageCenter();
        if (messageBodyEl instanceof HTMLTextAreaElement) {
            messageBodyEl.value = "";
        }
        if (messageTitleEl instanceof HTMLInputElement) {
            messageTitleEl.value = "";
        }
        if (messageTemplateSelectEl instanceof HTMLSelectElement) {
            messageTemplateSelectEl.value = "";
        }
        updateMessageCharacterCount();
        const sent = Number(payload.data?.sentCount ?? 0);
        const failed = Number(payload.data?.failedCount ?? 0);
        setStatus(failed > 0
            ? `SMS attempted: ${sent} sent, ${failed} failed.`
            : `SMS sent to ${sent} recipient${sent === 1 ? "" : "s"}.`);
    }
    catch (error) {
        handleLandlordError(error, "Unable to send SMS.");
    }
    finally {
        updateMessageCharacterCount();
    }
}
function replaceUploadPreview(container, gallery, emptyText) {
    if (!(container instanceof HTMLElement)) {
        return;
    }
    const previous = container.dataset.objectUrls ?? "";
    previous
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((item) => URL.revokeObjectURL(item));
    container.dataset.objectUrls = "";
    container.replaceChildren();
    if (gallery) {
        container.append(gallery);
        return;
    }
    const empty = document.createElement("p");
    empty.className = "upload-preview-empty";
    empty.textContent = emptyText;
    container.append(empty);
}
function getBuildingPhotoUrls(buildingId) {
    const building = getBuildingRecord(buildingId);
    return Array.isArray(building?.media?.imageUrls)
        ? building.media.imageUrls.filter((item) => typeof item === "string" && item.trim())
        : [];
}
function createBuildingPhotoUploadRequest(buildingId) {
    return {
        url: "/api/media/upload",
        fields: {
            category: "building_profile",
            buildingId: buildingId || undefined
        },
        credentials: "same-origin"
    };
}
function syncBuildingPhotoPreview() {
    if (!(buildingPhotoFileEl instanceof HTMLInputElement)) {
        return;
    }
    try {
        const selectedFiles = validateImageFiles(buildingPhotoFileEl.files, {
            maxFiles: BUILDING_PHOTO_LIMIT,
            maxSizeMb: 10
        });
        if (selectedFiles.length > 0) {
            renderSelectedImagePreviews(buildingPhotoPreviewEl, selectedFiles, {
                emptyText: "No building photo selected."
            });
            return;
        }
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Unable to preview selected photo.";
        showError(message);
        buildingPhotoFileEl.value = "";
    }
    const gallery = createUploadedImageGallery(getBuildingPhotoUrls(String(buildingPhotoBuildingSelectEl?.value ?? "").trim()).slice(0, 1), { linkLabel: "Open building photo" });
    if (gallery) {
        gallery.classList.add("building-photo-preview");
    }
    replaceUploadPreview(buildingPhotoPreviewEl, gallery, "No building photo selected.");
}
function renderBuildingPhotoOptions() {
    if (!(buildingPhotoBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    buildingPhotoBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        buildingPhotoBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings available";
        buildingPhotoBuildingSelectEl.append(option);
        replaceUploadPreview(buildingPhotoPreviewEl, null, "No building photo selected.");
        return;
    }
    buildingPhotoBuildingSelectEl.disabled = false;
    const selected = String(buildingPhotoBuildingSelectEl.value || "").trim();
    const nextSelected = state.buildings.some((item) => item.id === selected)
        ? selected
        : state.selectedRoomBuildingId && state.buildings.some((item) => item.id === state.selectedRoomBuildingId)
            ? state.selectedRoomBuildingId
            : state.buildings[0].id;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        option.selected = building.id === nextSelected;
        buildingPhotoBuildingSelectEl.append(option);
    });
    syncBuildingPhotoPreview();
}
function renderLeaseDocumentOptions() {
    leaseDocumentCardEl?.classList.toggle("hidden", isCaretakerRole());
    if (!(leaseDocumentBuildingSelectEl instanceof HTMLSelectElement) || isCaretakerRole()) {
        return;
    }
    const buildings = Array.isArray(state.buildings) ? state.buildings : [];
    const selected = String(leaseDocumentBuildingSelectEl.value || "").trim();
    const nextSelected = buildings.some((item) => item.id === selected)
        ? selected
        : buildings.some((item) => item.id === state.selectedRoomBuildingId)
            ? state.selectedRoomBuildingId
            : buildings[0]?.id ?? "";
    leaseDocumentBuildingSelectEl.replaceChildren(...buildings.map((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        option.selected = building.id === nextSelected;
        return option;
    }));
    leaseDocumentBuildingSelectEl.disabled = buildings.length === 0;
    if (nextSelected !== leaseDocumentLoadedFor) {
        void loadLeaseDocument();
    }
}
function showLeaseDocument(configuration) {
    const documentUrl = String(configuration?.agreementPolicy?.documentUrl ?? "").trim();
    leaseDocumentCurrentEl?.classList.toggle("hidden", !documentUrl);
    if (leaseDocumentLinkEl instanceof HTMLAnchorElement) {
        leaseDocumentLinkEl.href = documentUrl || "#";
        leaseDocumentLinkEl.textContent =
            String(configuration?.agreementPolicy?.documentFileName ?? "").trim() || "Lease.pdf";
    }
}
async function loadLeaseDocument() {
    const buildingId = String(leaseDocumentBuildingSelectEl?.value ?? "").trim();
    leaseDocumentLoadedFor = buildingId;
    showLeaseDocument(null);
    if (!buildingId) {
        return;
    }
    try {
        const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/configuration`);
        if (String(leaseDocumentBuildingSelectEl?.value ?? "").trim() === buildingId) {
            showLeaseDocument(payload.data);
        }
    }
    catch (error) {
        handleLandlordError(error, "Failed to load the lease.");
    }
}
function renderGlobalSearchBuildingOptions() {
    if (!(landlordGlobalSearchBuildingEl instanceof HTMLSelectElement)) {
        return;
    }
    landlordGlobalSearchBuildingEl.replaceChildren();
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All buildings";
    landlordGlobalSearchBuildingEl.append(allOption);
    (Array.isArray(state.buildings) ? state.buildings : []).forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        landlordGlobalSearchBuildingEl.append(option);
    });
    const preferredBuilding = state.selectedResidentsBuildingId && state.selectedResidentsBuildingId !== "all"
        ? state.selectedResidentsBuildingId
        : state.selectedRoomBuildingId && state.selectedRoomBuildingId !== "all"
            ? state.selectedRoomBuildingId
            : "all";
    landlordGlobalSearchBuildingEl.value = preferredBuilding;
}
function handleLandlordError(error, fallback) {
    if (error && error.status === 401) {
        redirectToLogin();
        return;
    }
    const message = error instanceof Error ? error.message : fallback;
    showError(message);
}
function isMissingRouteError(error) {
    return (Boolean(error) &&
        error.status === 404 &&
        String(error.message ?? "").trim() === "Request failed (404)");
}
function applyLandlordRole(roleValue) {
    const role = String(roleValue || "").trim() || "tenant";
    if (role !== "landlord" &&
        role !== "staff" &&
        role !== "admin" &&
        role !== "root_admin" &&
        role !== "caretaker") {
        throw new Error("This account does not have landlord access.");
    }
    state.role = role;
    landlordRoleEl.textContent = `role: ${formatRoleLabel(role)}`;
    applyRoleCapabilities();
    return role;
}
async function ensureSession() {
    try {
        const payload = await requestJson("/api/auth/landlord/session", { cache: "no-store" });
        const role = applyLandlordRole(payload.data?.role);
        setStatus(`Signed in as ${formatRoleLabel(role)}.`);
        return true;
    }
    catch (error) {
        handleLandlordError(error, "Management session is not available.");
        return false;
    }
}
function getRecordBuildingId(item) {
    return normalizeLookupBuildingId(item?.buildingId || item?.building?.id || "");
}
function getRowsForFocusedBuilding(rows) {
    const allRows = Array.isArray(rows) ? rows : [];
    const focusedBuildingId = getFocusedBuildingId();
    if (!focusedBuildingId) {
        return allRows;
    }
    return allRows.filter((item) => getRecordBuildingId(item) === focusedBuildingId);
}
function getOpenIssueRowsForFocusedBuilding() {
    return getRowsForFocusedBuilding(state.tickets).filter((item) => String(item?.status || "").trim() !== "resolved");
}
function getPendingApplicationRowsForFocusedBuilding() {
    return getRowsForFocusedBuilding(state.applications).filter((item) => String(item?.status || "pending").trim() === "pending");
}
function renderDailyDashboard() {
    const requiredEls = [
        overviewDailyHeadingEl,
        overviewDailyCollectedEl,
        overviewDailyOutstandingEl,
        overviewDailyUnpaidEl,
        overviewDailyIssuesEl,
        overviewDailyRequestsEl,
        overviewDailyVacantEl
    ];
    if (requiredEls.some((item) => !(item instanceof HTMLElement))) {
        return;
    }
    const focusedBuildingId = getFocusedBuildingId();
    const buildingLabel = focusedBuildingId
        ? getBuildingDisplayNameById(focusedBuildingId, "Focused building")
        : "Portfolio";
    const residentRows = dedupeResidentDirectoryRows(getRowsForFocusedBuilding(state.residentDirectory));
    const rentRows = getRowsForFocusedBuilding(state.rentStatus);
    const utilityBills = getActionableUtilityBills(getRowsForFocusedBuilding(state.bills));
    const currentMonthKey = currentBillingMonth();
    const rentCollectedThisMonth = sumRentMonth(rentRows).receivedKsh;
    const utilityCollectedThisMonth = getRowsForFocusedBuilding(state.payments)
        .filter((item) => monthKeyFromValue(item.paidAt || item.billingMonth) === currentMonthKey)
        .reduce((sum, item) => sum + Math.max(0, Number(item.amountKsh ?? 0)), 0);
    const outstanding = getOwedNowTotalKsh(focusedBuildingId);
    const unpaidRoomKeys = new Set();
    rentRows.forEach((item) => {
        const balanceKsh = Math.max(0, Number(item.rentMonth?.dueKsh ?? item.currentMonthOutstandingKsh ?? item.balanceKsh ?? 0));
        if (balanceKsh > 0) {
            unpaidRoomKeys.add(`${getRecordBuildingId(item)}::${normalizeHouse(item.houseNumber)}`);
        }
    });
    residentRows.forEach((item) => {
        if (getResidentOwedNowKsh(item, getResidentUtilityRoomSummary(item)) > 0) {
            unpaidRoomKeys.add(`${getRecordBuildingId(item)}::${normalizeHouse(item.houseNumber)}`);
        }
    });
    utilityBills.forEach((item) => {
        if (utilityAmount(item.balanceKsh) > 0) {
            unpaidRoomKeys.add(`${getRecordBuildingId(item)}::${normalizeHouse(item.houseNumber)}`);
        }
    });
    const vacantRooms = residentRows.filter((item) => !(item?.hasActiveResident || item?.residentUserId || item?.residentName)).length;
    const openIssues = getOpenIssueRowsForFocusedBuilding().length;
    const pendingRequests = getPendingApplicationRowsForFocusedBuilding().length;
    const depositCheckAlert = document.getElementById("deposit-check-alert");
    if (depositCheckAlert instanceof HTMLButtonElement) {
        const toCheck = residentRows.filter((item) => item?.depositNeedsCheck === true).length;
        depositCheckAlert.hidden = toCheck === 0;
        depositCheckAlert.textContent = `Deposit to check: ${toCheck} ${toCheck === 1 ? "house" : "houses"} · Fill in`;
    }
    renderFollowUp();
    overviewDailyHeadingEl.textContent = `${buildingLabel} Dashboard`;
    overviewDailyCollectedEl.textContent = state.paymentsLoaded
        ? formatCurrency(rentCollectedThisMonth + utilityCollectedThisMonth)
        : "-";
    overviewDailyOutstandingEl.textContent = state.billsLoaded ? formatCurrency(outstanding) : "-";
    overviewDailyUnpaidEl.textContent = state.billsLoaded ? String(unpaidRoomKeys.size) : "-";
    overviewDailyIssuesEl.textContent = String(openIssues);
    overviewDailyRequestsEl.textContent = String(pendingRequests);
    overviewDailyVacantEl.textContent = String(vacantRooms);
}
function getFocusedBuildingSummary(buildingId) {
    const building = getBuildingRecord(buildingId);
    if (!building) {
        return null;
    }
    const units = Array.isArray(building.houseNumbers)
        ? building.houseNumbers.length
        : Number(building.units ?? 0);
    const residentRows = dedupeResidentDirectoryRows(state.residentDirectory).filter((item) => normalizeLookupBuildingId(item.buildingId) === buildingId);
    const utilityBills = getActionableUtilityBills(state.bills).filter((item) => normalizeLookupBuildingId(item.buildingId) === buildingId);
    let openBills = 0;
    const outstanding = getOwedNowTotalKsh(buildingId);
    utilityBills.forEach((item) => {
        const balanceKsh = utilityAmount(item.balanceKsh);
        if (balanceKsh > 0) {
            openBills += 1;
        }
    });
    return {
        building,
        units: Number.isFinite(units) ? Math.max(0, units) : 0,
        residentUsers: Math.max(0, Number(building.residentUsers ?? 0)),
        openBills,
        outstanding
    };
}
function renderLandlordFocusPanel() {
    if (!(landlordFocusBuildingSelectEl instanceof HTMLSelectElement) ||
        !(landlordFocusUnitsEl instanceof HTMLElement) ||
        !(landlordFocusResidentsEl instanceof HTMLElement) ||
        !(landlordFocusOpenBillsEl instanceof HTMLElement) ||
        !(landlordFocusOutstandingEl instanceof HTMLElement) ||
        !(landlordFocusNoteEl instanceof HTMLElement)) {
        return;
    }
    landlordFocusBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings available";
        landlordFocusBuildingSelectEl.append(option);
        landlordFocusBuildingSelectEl.disabled = true;
        landlordFocusUnitsEl.textContent = "-";
        landlordFocusResidentsEl.textContent = "-";
        landlordFocusOpenBillsEl.textContent = "-";
        landlordFocusOutstandingEl.textContent = "-";
        landlordFocusNoteEl.textContent =
            "Create your first building to unlock house setup, residents, and utility workflows.";
        return;
    }
    const selectedBuildingId = getFocusedBuildingId() || state.buildings[0]?.id || "";
    const orderedBuildings = [...state.buildings].sort(compareBuildingRecords);
    landlordFocusBuildingSelectEl.disabled = false;
    orderedBuildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selectedBuildingId) {
            option.selected = true;
        }
        landlordFocusBuildingSelectEl.append(option);
    });
    const summary = getFocusedBuildingSummary(selectedBuildingId);
    if (!summary) {
        landlordFocusUnitsEl.textContent = "-";
        landlordFocusResidentsEl.textContent = "-";
        landlordFocusOpenBillsEl.textContent = "-";
        landlordFocusOutstandingEl.textContent = "-";
        landlordFocusNoteEl.textContent = "";
        return;
    }
    landlordFocusUnitsEl.textContent = String(summary.units);
    landlordFocusResidentsEl.textContent = String(summary.residentUsers);
    landlordFocusOpenBillsEl.textContent = state.billsLoaded ? String(summary.openBills) : "-";
    landlordFocusOutstandingEl.textContent = state.billsLoaded ? formatCurrency(summary.outstanding) : "-";
    landlordFocusNoteEl.textContent = `${summary.building.name} • ${summary.building.county} • ${summary.building.address} • Updated ${formatDateTime(summary.building.updatedAt)}`;
}
function matchesBuildingManagementQuery(building, query) {
    const normalizedQuery = String(query ?? "").trim().toLowerCase();
    if (!normalizedQuery) {
        return true;
    }
    const haystack = [
        building?.id,
        building?.name,
        building?.address,
        building?.county
    ]
        .map((value) => String(value ?? "").trim().toLowerCase())
        .join(" ");
    return haystack.includes(normalizedQuery);
}
function renderBuildingManagementSummary(totalCount, visibleCount) {
    if (!(buildingManagementSummaryEl instanceof HTMLElement)) {
        return;
    }
    if (totalCount <= 0) {
        buildingManagementSummaryEl.textContent =
            "Create your first building, then focus it once and the main landlord tools will follow it.";
        return;
    }
    const query = String(state.buildingManagementQuery ?? "").trim();
    const focusedBuildingId = getFocusedBuildingId();
    const focusedBuildingName = getBuildingNameById(focusedBuildingId);
    const visibilityCopy = query
        ? `Showing ${visibleCount} of ${totalCount} buildings for "${query}".`
        : `Showing ${visibleCount} of ${totalCount} buildings.`;
    const focusCopy = focusedBuildingId && focusedBuildingName
        ? ` Current focus: ${focusedBuildingName} (${focusedBuildingId}).`
        : "";
    buildingManagementSummaryEl.textContent = `${visibilityCopy}${focusCopy}`;
}
function renderBuildings(rows) {
    buildingsBodyEl.replaceChildren();
    const allRows = Array.isArray(rows) ? rows : [];
    const filteredRows = [...allRows]
        .filter((item) => matchesBuildingManagementQuery(item, state.buildingManagementQuery))
        .sort(compareBuildingRecords);
    const focusedBuildingId = getFocusedBuildingId();
    renderBuildingManagementSummary(allRows.length, filteredRows.length);
    if (allRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="8">No landlord buildings yet.</td>';
        buildingsBodyEl.append(row);
        return;
    }
    if (filteredRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="8">No buildings match "${escapeHtml(state.buildingManagementQuery)}".</td>`;
        buildingsBodyEl.append(row);
        return;
    }
    filteredRows.forEach((item) => {
        const row = document.createElement("tr");
        const isFocused = item.id === focusedBuildingId;
        const houseCount = Array.isArray(item.houseNumbers)
            ? item.houseNumbers.length
            : Number(item.units ?? 0);
        const primaryPhoto = Array.isArray(item.media?.imageUrls)
            ? item.media.imageUrls.find((photo) => typeof photo === "string" && photo.trim())
            : "";
        const useBuildingButton = `
      <button
        type="button"
        data-action="switch-building"
        data-building-id="${escapeHtml(item.id)}"
        data-building-name="${escapeHtml(item.name)}"
        ${isFocused ? "disabled" : ""}
      >
        ${isFocused ? "Focused" : "Focus Building"}
      </button>
    `;
        const addRoomsButton = isCaretakerRole()
            ? ""
            : `
        <button
          type="button"
          data-action="open-room-drawer"
          data-building-id="${escapeHtml(item.id)}"
          data-building-name="${escapeHtml(item.name)}"
        >
          Add Houses
        </button>
      `;
        const editBuildingButton = isCaretakerRole()
            ? ""
            : `
        <button
          type="button"
          data-action="edit-building"
          data-building-id="${escapeHtml(item.id)}"
        >
          Edit
        </button>
      `;
        const deleteBuildingButton = isCaretakerRole()
            ? ""
            : `
        <button
          type="button"
          class="btn-danger"
          data-action="delete-building"
          data-building-id="${escapeHtml(item.id)}"
          data-building-name="${escapeHtml(item.name)}"
        >
          Delete Building
        </button>
      `;
        row.className = `landlord-building-row${isFocused ? " is-focused-row" : ""}`;
        row.innerHTML = `
      <td>${item.id}</td>
      <td>${primaryPhoto
            ? `<a href="${escapeHtml(primaryPhoto)}" target="_blank" rel="noreferrer"><img class="building-table-thumb" src="${escapeHtml(primaryPhoto)}" alt="${escapeHtml(item.name)} front view" loading="lazy" /></a>`
            : '<span class="ticket-details muted">No photo</span>'}</td>
      <td>
        <div class="landlord-building-name">
          <strong>${item.name}</strong>
          ${isFocused ? '<span class="ticket-details muted">Current workspace focus</span>' : ""}
        </div>
      </td>
      <td>${item.address}</td>
      <td>${item.county}</td>
      <td>${houseCount}</td>
      <td>${formatDateTime(item.updatedAt)}</td>
      <td>
        <div class="action-row">
          ${useBuildingButton}
          ${addRoomsButton}
          ${editBuildingButton}
          ${deleteBuildingButton}
        </div>
      </td>
    `;
        buildingsBodyEl.append(row);
    });
}
function handleDeleteBuildingClick(target, buildingId, buildingName) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot delete buildings.");
        return;
    }
    const shouldProceed = window.confirm(`Delete ${buildingName || getBuildingDisplayNameById(buildingId)}?\nThis permanently removes the building, houses, active tenancy links, and linked unit records.`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}`, {
                method: "DELETE",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    confirmBuildingId: buildingId,
                    confirmationText: "DELETE"
                })
            });
            setStatus(`Deleted building ${buildingName || getBuildingDisplayNameById(buildingId)}.`);
            await loadBuildings();
            const nextBuildingId = state.selectedRegistryBuildingId || state.buildings[0]?.id || "";
            if (nextBuildingId) {
                setPreferredBuildingSelection(nextBuildingId);
                await activateBuilding(nextBuildingId, { view: state.activeLandlordView });
            }
        }
        catch (error) {
            handleLandlordError(error, "Failed to delete building.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleSettingsClearCacheClick() {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot clear building cache.");
        return;
    }
    const buildingId = getSelectedSettingsBuildingId();
    if (!buildingId) {
        showError("Select a building first.");
        return;
    }
    const buildingName = getBuildingDisplayNameById(buildingId, buildingId);
    const confirmation = window.prompt(`Type CLEAR CACHE to refresh workspace cache for ${buildingName}. Live rent, utility, room, and resident data will stay intact.`, "");
    if (confirmation !== "CLEAR CACHE") {
        return;
    }
    if (settingsClearCacheBtnEl instanceof HTMLButtonElement) {
        settingsClearCacheBtnEl.disabled = true;
    }
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/clear-cache`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    confirmBuildingId: buildingId,
                    confirmationText: "CLEAR CACHE"
                })
            });
            setStatus(`Cleared workspace cache for ${buildingName}.`);
            await loadData({ quick: false });
            setActiveLandlordView("settings");
            if (settingsBuildingSelectEl instanceof HTMLSelectElement) {
                settingsBuildingSelectEl.value = buildingId;
            }
            renderSettingsPanel();
        }
        catch (error) {
            handleLandlordError(error, "Failed to clear building cache.");
        }
        finally {
            renderSettingsPanel();
        }
    })();
}
function setPreferredBuildingSelection(buildingId, options = {}) {
    const normalizedBuildingId = String(buildingId ?? "").trim();
    if (!normalizedBuildingId) {
        return;
    }
    state.selectedRoomBuildingId = normalizedBuildingId;
    state.selectedRegistryBuildingId = normalizedBuildingId;
    state.selectedCaretakerBuildingId = normalizedBuildingId;
    state.selectedTicketBuildingId = normalizedBuildingId;
    state.selectedOverviewRoomBuildingId = normalizedBuildingId;
    state.selectedRentPaymentBuildingId = normalizedBuildingId;
    state.selectedRentSheetBuildingId = normalizedBuildingId;
    state.selectedMessageBuildingId = normalizedBuildingId;
    if (options.includeResidents !== false) {
        state.selectedResidentsBuildingId = normalizedBuildingId;
    }
    if (roomTargetBuildingEl instanceof HTMLSelectElement) {
        roomTargetBuildingEl.value = normalizedBuildingId;
    }
    if (registryBuildingSelectEl instanceof HTMLSelectElement) {
        registryBuildingSelectEl.value = normalizedBuildingId;
    }
    if (caretakerBuildingSelectEl instanceof HTMLSelectElement) {
        caretakerBuildingSelectEl.value = normalizedBuildingId;
    }
    if (rentPaymentBuildingSelectEl instanceof HTMLSelectElement) {
        rentPaymentBuildingSelectEl.value = normalizedBuildingId;
    }
    if (rentSheetBuildingSelectEl instanceof HTMLSelectElement) {
        rentSheetBuildingSelectEl.value = normalizedBuildingId;
    }
    if (landlordTicketBuildingSelectEl instanceof HTMLSelectElement) {
        landlordTicketBuildingSelectEl.value = normalizedBuildingId;
    }
    if (buildingPhotoBuildingSelectEl instanceof HTMLSelectElement) {
        buildingPhotoBuildingSelectEl.value = normalizedBuildingId;
    }
    if (overviewRoomBuildingSelectEl instanceof HTMLSelectElement) {
        overviewRoomBuildingSelectEl.value = normalizedBuildingId;
    }
    if (landlordGlobalSearchBuildingEl instanceof HTMLSelectElement) {
        landlordGlobalSearchBuildingEl.value = normalizedBuildingId;
    }
    if (settingsBuildingSelectEl instanceof HTMLSelectElement) {
        settingsBuildingSelectEl.value = normalizedBuildingId;
    }
    if (options.includeResidents !== false &&
        residentsBuildingSelectEl instanceof HTMLSelectElement) {
        residentsBuildingSelectEl.value = normalizedBuildingId;
    }
    syncBuildingPhotoPreview();
    renderLandlordFocusPanel();
    renderBuildings(state.buildings);
    renderRentStatus(state.rentStatus);
    renderOverviewCollections(state.rentStatus);
    renderResidentDirectory(state.residentDirectory);
    renderMetrics();
    renderAbsenceNotices();
    renderMessageCenterBuildingOptions();
    renderMessageCenter();
    renderDailyDashboard();
    updateLandlordBranding();
}
function getSelectedSettingsBuildingId() {
    return String(settingsBuildingSelectEl?.value || state.selectedRegistryBuildingId || "").trim();
}
function renderSettingsPanel() {
    if (!(settingsSummaryEl instanceof HTMLElement)) {
        return;
    }
    renderNotBilledHouses();
    const buildingId = getSelectedSettingsBuildingId();
    const building = state.buildings.find((item) => item.id === buildingId) ?? null;
    const hasBuildings = Array.isArray(state.buildings) && state.buildings.length > 0;
    const actionsDisabled = isCaretakerRole() || !building;
    if (buildingDefaultsCopySourceEl instanceof HTMLSelectElement) {
        const current = buildingDefaultsCopySourceEl.value;
        buildingDefaultsCopySourceEl.replaceChildren();
        const choices = state.buildings.filter((item) => item.id !== buildingId);
        choices.forEach((item, index) => {
            const option = document.createElement("option");
            option.value = item.id;
            option.textContent = getBuildingDisplayName(item);
            option.selected = current ? current === item.id : index === 0;
            buildingDefaultsCopySourceEl.append(option);
        });
        buildingDefaultsCopySourceEl.disabled = actionsDisabled || choices.length === 0;
    }
    if (buildingDefaultsCopyBtnEl instanceof HTMLButtonElement) {
        buildingDefaultsCopyBtnEl.disabled = actionsDisabled || state.buildings.length < 2;
    }
    if (!hasBuildings) {
        settingsSummaryEl.textContent =
            "Add a building first.";
    }
    else if (isCaretakerRole()) {
        settingsSummaryEl.textContent =
            "View only for house managers.";
    }
    else {
        settingsSummaryEl.textContent = "";
    }
    if (settingsClearCacheBtnEl instanceof HTMLButtonElement) {
        settingsClearCacheBtnEl.disabled = actionsDisabled;
    }
    if (settingsClearDataBtnEl instanceof HTMLButtonElement) {
        settingsClearDataBtnEl.disabled = actionsDisabled;
    }
}
function syncSettingsBuildingOptions() {
    if (!(settingsBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    settingsBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings available";
        settingsBuildingSelectEl.append(option);
        settingsBuildingSelectEl.disabled = true;
        renderSettingsPanel();
        return;
    }
    const selected = state.selectedRegistryBuildingId &&
        state.buildings.some((item) => item.id === state.selectedRegistryBuildingId)
        ? state.selectedRegistryBuildingId
        : state.buildings[0].id;
    settingsBuildingSelectEl.disabled = false;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        settingsBuildingSelectEl.append(option);
    });
    settingsBuildingSelectEl.value = selected;
    renderSettingsPanel();
    void loadBuildingDefaults(selected);
}
function setBuildingDefaultsFormDisabled(disabled) {
    if (!(buildingDefaultsFormEl instanceof HTMLFormElement)) {
        return;
    }
    [...buildingDefaultsFormEl.elements].forEach((element) => {
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLButtonElement) {
            element.disabled = disabled;
        }
    });
}
let buildingDefaultsLoadedFor = "";
async function loadBuildingDefaults(buildingId) {
    if (!(buildingDefaultsFormEl instanceof HTMLFormElement)) {
        return;
    }
    buildingDefaultsLoadedFor = "";
    if (!buildingId) {
        setBuildingDefaultsFormDisabled(true);
        if (buildingDefaultsSummaryEl instanceof HTMLElement) {
            buildingDefaultsSummaryEl.textContent = "Select a building above to manage its defaults.";
        }
        return;
    }
    if (isCaretakerRole()) {
        setBuildingDefaultsFormDisabled(true);
        if (buildingDefaultsSummaryEl instanceof HTMLElement) {
            buildingDefaultsSummaryEl.textContent =
                "House manager accounts can view building defaults but cannot change them.";
        }
    }
    try {
        const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/configuration`);
        const data = payload.data ?? {};
        if (buildingDefaultsUtilityBillingModeEl instanceof HTMLSelectElement) {
            buildingDefaultsUtilityBillingModeEl.value = data.utilityBillingMode ?? "metered";
        }
        if (buildingDefaultsWaterRateEl instanceof HTMLInputElement) {
            buildingDefaultsWaterRateEl.value = data.defaultWaterRatePerUnitKsh ?? "";
        }
        if (buildingDefaultsElectricityRateEl instanceof HTMLInputElement) {
            buildingDefaultsElectricityRateEl.value = data.defaultElectricityRatePerUnitKsh ?? "";
        }
        if (buildingDefaultsWaterFixedEl instanceof HTMLInputElement) {
            buildingDefaultsWaterFixedEl.value = data.defaultWaterFixedChargeKsh ?? "";
        }
        if (buildingDefaultsElectricityFixedEl instanceof HTMLInputElement) {
            buildingDefaultsElectricityFixedEl.value = data.defaultElectricityFixedChargeKsh ?? "";
        }
        if (buildingDefaultsIncludedWaterUnitsEl instanceof HTMLInputElement) {
            buildingDefaultsIncludedWaterUnitsEl.value = data.includedWaterUnits ?? "";
        }
        if (buildingDefaultsIncludedElectricityUnitsEl instanceof HTMLInputElement) {
            buildingDefaultsIncludedElectricityUnitsEl.value = data.includedElectricityUnits ?? "";
        }
        if (buildingDefaultsCombinedChargeEl instanceof HTMLInputElement) {
            buildingDefaultsCombinedChargeEl.value = data.defaultCombinedUtilityChargeKsh ?? "";
        }
        if (buildingDefaultsBalanceVisibleDaysEl instanceof HTMLInputElement) {
            buildingDefaultsBalanceVisibleDaysEl.value = data.utilityBalanceVisibleDays ?? 7;
        }
        if (buildingDefaultsMonthlyRentEl instanceof HTMLInputElement) {
            buildingDefaultsMonthlyRentEl.value = data.defaultMonthlyRentKsh ?? "";
        }
        if (buildingDefaultsRentDueDayEl instanceof HTMLInputElement) {
            buildingDefaultsRentDueDayEl.value = data.defaultRentDueDay ?? "";
        }
        if (buildingDefaultsMeterReadingDayEl instanceof HTMLInputElement)
            buildingDefaultsMeterReadingDayEl.value = data.meterReadingDay ?? "";
        if (buildingDefaultsRentPaymentWindowDaysEl instanceof HTMLInputElement)
            buildingDefaultsRentPaymentWindowDaysEl.value = data.rentPaymentWindowDays ?? 5;
        if (buildingDefaultsRentGraceDaysEl instanceof HTMLInputElement)
            buildingDefaultsRentGraceDaysEl.value = data.rentGraceDays ?? 5;
        if (buildingDefaultsLatePenaltyEnabledEl instanceof HTMLInputElement)
            buildingDefaultsLatePenaltyEnabledEl.checked = data.lateRentPenaltyEnabled === true;
        if (buildingDefaultsLatePenaltyAmountEl instanceof HTMLInputElement)
            buildingDefaultsLatePenaltyAmountEl.value = data.lateRentPenaltyAmountKsh ?? 0;
        const moduleControls = [
            [buildingDefaultsRentEnabledEl, data.rentEnabled],
            [buildingDefaultsWaterEnabledEl, data.waterEnabled],
            [buildingDefaultsElectricityEnabledEl, data.electricityEnabled],
            [buildingDefaultsApplicationsEnabledEl, data.tenantApplicationsEnabled],
            [buildingDefaultsAgreementsEnabledEl, data.tenantAgreementsEnabled],
            [buildingDefaultsMaintenanceEnabledEl, data.maintenanceEnabled],
            [buildingDefaultsIncidentsEnabledEl, data.incidentsEnabled],
            [buildingDefaultsCaretakerEnabledEl, data.caretakerEnabled],
            [buildingDefaultsExpensesEnabledEl, data.expenditureTrackingEnabled],
            [buildingDefaultsWifiEnabledEl, data.wifiEnabled]
        ];
        moduleControls.forEach(([el, enabled]) => {
            if (el instanceof HTMLInputElement)
                el.checked = enabled === true;
        });
        if (buildingDefaultsAllowManualRentEl instanceof HTMLInputElement) {
            buildingDefaultsAllowManualRentEl.checked = data.allowManualRentPosting !== false;
        }
        if (buildingDefaultsAllowManualUtilityEl instanceof HTMLInputElement) {
            buildingDefaultsAllowManualUtilityEl.checked = data.allowManualUtilityPosting !== false;
        }
        if (buildingDefaultsAcknowledgeEl instanceof HTMLInputElement) {
            buildingDefaultsAcknowledgeEl.checked = false;
        }
        if (buildingDefaultsNoteEl instanceof HTMLInputElement) {
            buildingDefaultsNoteEl.value = "";
        }
        buildingDefaultsLoadedFor = buildingId;
        setBuildingDefaultsFormDisabled(isCaretakerRole());
        if (buildingDefaultsSummaryEl instanceof HTMLElement && !isCaretakerRole()) {
            buildingDefaultsSummaryEl.textContent = "";
        }
    }
    catch (error) {
        setBuildingDefaultsFormDisabled(true);
        handleLandlordError(error, "Failed to load building defaults.");
    }
}
buildingDefaultsCopyBtnEl?.addEventListener("click", () => {
    const sourceId = String(buildingDefaultsCopySourceEl?.value || "").trim();
    const targetId = getSelectedSettingsBuildingId();
    if (!sourceId || !targetId || sourceId === targetId)
        return;
    if (buildingDefaultsCopyBtnEl instanceof HTMLButtonElement)
        buildingDefaultsCopyBtnEl.disabled = true;
    void (async () => {
        try {
            const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(sourceId)}/configuration`);
            const data = payload.data ?? {};
            const setNumber = (el, value) => { if (el instanceof HTMLInputElement)
                el.value = value ?? ""; };
            if (buildingDefaultsUtilityBillingModeEl instanceof HTMLSelectElement)
                buildingDefaultsUtilityBillingModeEl.value = data.utilityBillingMode ?? "metered";
            setNumber(buildingDefaultsWaterRateEl, data.defaultWaterRatePerUnitKsh);
            setNumber(buildingDefaultsElectricityRateEl, data.defaultElectricityRatePerUnitKsh);
            setNumber(buildingDefaultsWaterFixedEl, data.defaultWaterFixedChargeKsh);
            setNumber(buildingDefaultsElectricityFixedEl, data.defaultElectricityFixedChargeKsh);
            setNumber(buildingDefaultsIncludedWaterUnitsEl, data.includedWaterUnits);
            setNumber(buildingDefaultsIncludedElectricityUnitsEl, data.includedElectricityUnits);
            setNumber(buildingDefaultsCombinedChargeEl, data.defaultCombinedUtilityChargeKsh);
            setNumber(buildingDefaultsBalanceVisibleDaysEl, data.utilityBalanceVisibleDays);
            setNumber(buildingDefaultsMonthlyRentEl, data.defaultMonthlyRentKsh);
            setNumber(buildingDefaultsRentDueDayEl, data.defaultRentDueDay);
            setNumber(buildingDefaultsMeterReadingDayEl, data.meterReadingDay);
            setNumber(buildingDefaultsRentGraceDaysEl, data.rentGraceDays);
            setNumber(buildingDefaultsRentPaymentWindowDaysEl, data.rentPaymentWindowDays);
            setNumber(buildingDefaultsLatePenaltyAmountEl, data.lateRentPenaltyAmountKsh);
            if (buildingDefaultsLatePenaltyEnabledEl instanceof HTMLInputElement)
                buildingDefaultsLatePenaltyEnabledEl.checked = data.lateRentPenaltyEnabled === true;
            const moduleControls = [
                [buildingDefaultsRentEnabledEl, data.rentEnabled],
                [buildingDefaultsWaterEnabledEl, data.waterEnabled],
                [buildingDefaultsElectricityEnabledEl, data.electricityEnabled],
                [buildingDefaultsApplicationsEnabledEl, data.tenantApplicationsEnabled],
                [buildingDefaultsAgreementsEnabledEl, data.tenantAgreementsEnabled],
                [buildingDefaultsMaintenanceEnabledEl, data.maintenanceEnabled],
                [buildingDefaultsIncidentsEnabledEl, data.incidentsEnabled],
                [buildingDefaultsCaretakerEnabledEl, data.caretakerEnabled],
                [buildingDefaultsExpensesEnabledEl, data.expenditureTrackingEnabled],
                [buildingDefaultsWifiEnabledEl, data.wifiEnabled]
            ];
            moduleControls.forEach(([el, enabled]) => { if (el instanceof HTMLInputElement)
                el.checked = enabled === true; });
            if (buildingDefaultsAllowManualRentEl instanceof HTMLInputElement)
                buildingDefaultsAllowManualRentEl.checked = data.allowManualRentPosting !== false;
            if (buildingDefaultsAllowManualUtilityEl instanceof HTMLInputElement)
                buildingDefaultsAllowManualUtilityEl.checked = data.allowManualUtilityPosting !== false;
            if (buildingDefaultsAcknowledgeEl instanceof HTMLInputElement)
                buildingDefaultsAcknowledgeEl.checked = false;
            if (buildingDefaultsNoteEl instanceof HTMLInputElement)
                buildingDefaultsNoteEl.value = "";
            buildingDefaultsLoadedFor = targetId;
            if (buildingDefaultsSummaryEl instanceof HTMLElement) {
                buildingDefaultsSummaryEl.textContent = `Loaded defaults from ${getBuildingDisplayNameById(sourceId, sourceId)}. Review all values for ${getBuildingDisplayNameById(targetId, targetId)}, then acknowledge and save.`;
            }
        }
        catch (error) {
            handleLandlordError(error, "Failed to load defaults from the selected building.");
        }
        finally {
            if (buildingDefaultsCopyBtnEl instanceof HTMLButtonElement)
                buildingDefaultsCopyBtnEl.disabled = isCaretakerRole() || state.buildings.length < 2;
        }
    })();
});
buildingDefaultsFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    const buildingId = getSelectedSettingsBuildingId();
    if (!buildingId) {
        return;
    }
    if (buildingDefaultsLoadedFor !== buildingId) {
        void loadBuildingDefaults(buildingId);
        state.selectedMessageBuildingId = buildingId;
        void loadAutomaticMessageRules(buildingId).catch((error) => {
            handleLandlordError(error, "Unable to load automatic SMS.");
        });
        handleLandlordError(new Error("Building defaults were still loading. Check the values and save again."), "Failed to update building defaults.");
        return;
    }
    if (!(buildingDefaultsAcknowledgeEl instanceof HTMLInputElement) || !buildingDefaultsAcknowledgeEl.checked) {
        handleLandlordError(new Error("Confirm the acknowledgement checkbox before saving building defaults."), "Failed to update building defaults.");
        return;
    }
    const body = {
        utilityBillingMode: buildingDefaultsUtilityBillingModeEl?.value || undefined,
        defaultWaterRatePerUnitKsh: toOptionalNumber(buildingDefaultsWaterRateEl?.value),
        defaultElectricityRatePerUnitKsh: toOptionalNumber(buildingDefaultsElectricityRateEl?.value),
        defaultWaterFixedChargeKsh: toOptionalNumber(buildingDefaultsWaterFixedEl?.value),
        defaultElectricityFixedChargeKsh: toOptionalNumber(buildingDefaultsElectricityFixedEl?.value),
        defaultCombinedUtilityChargeKsh: toOptionalNumber(buildingDefaultsCombinedChargeEl?.value),
        includedWaterUnits: toOptionalNumber(buildingDefaultsIncludedWaterUnitsEl?.value),
        includedElectricityUnits: toOptionalNumber(buildingDefaultsIncludedElectricityUnitsEl?.value),
        utilityBalanceVisibleDays: toOptionalNumber(buildingDefaultsBalanceVisibleDaysEl?.value),
        defaultMonthlyRentKsh: toOptionalNumber(buildingDefaultsMonthlyRentEl?.value),
        defaultRentDueDay: toOptionalNumber(buildingDefaultsRentDueDayEl?.value),
        meterReadingDay: toOptionalNumber(buildingDefaultsMeterReadingDayEl?.value),
        rentGraceDays: toOptionalNumber(buildingDefaultsRentGraceDaysEl?.value),
        rentPaymentWindowDays: toOptionalNumber(buildingDefaultsRentPaymentWindowDaysEl?.value),
        lateRentPenaltyEnabled: Boolean(buildingDefaultsLatePenaltyEnabledEl?.checked),
        lateRentPenaltyAmountKsh: toOptionalNumber(buildingDefaultsLatePenaltyAmountEl?.value),
        rentEnabled: Boolean(buildingDefaultsRentEnabledEl?.checked),
        waterEnabled: Boolean(buildingDefaultsWaterEnabledEl?.checked),
        electricityEnabled: Boolean(buildingDefaultsElectricityEnabledEl?.checked),
        tenantApplicationsEnabled: Boolean(buildingDefaultsApplicationsEnabledEl?.checked),
        tenantAgreementsEnabled: Boolean(buildingDefaultsAgreementsEnabledEl?.checked),
        maintenanceEnabled: Boolean(buildingDefaultsMaintenanceEnabledEl?.checked),
        incidentsEnabled: Boolean(buildingDefaultsIncidentsEnabledEl?.checked),
        caretakerEnabled: Boolean(buildingDefaultsCaretakerEnabledEl?.checked),
        expenditureTrackingEnabled: Boolean(buildingDefaultsExpensesEnabledEl?.checked),
        wifiEnabled: Boolean(buildingDefaultsWifiEnabledEl?.checked),
        allowManualRentPosting: Boolean(buildingDefaultsAllowManualRentEl?.checked),
        allowManualUtilityPosting: Boolean(buildingDefaultsAllowManualUtilityEl?.checked),
        acknowledgeImpact: true,
        note: buildingDefaultsNoteEl?.value?.trim() || undefined
    };
    if (buildingDefaultsSaveBtnEl instanceof HTMLButtonElement) {
        buildingDefaultsSaveBtnEl.disabled = true;
    }
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/configuration`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify(body)
            });
            setStatus(`Building defaults updated for ${getBuildingDisplayNameById(buildingId, buildingId)}.`);
            await loadBuildingDefaults(buildingId);
        }
        catch (error) {
            handleLandlordError(error, "Failed to update building defaults.");
        }
        finally {
            if (buildingDefaultsSaveBtnEl instanceof HTMLButtonElement) {
                buildingDefaultsSaveBtnEl.disabled = false;
            }
        }
    })();
});
function renderRoomBuildingOptions() {
    if (!(roomTargetBuildingEl instanceof HTMLSelectElement)) {
        return;
    }
    roomTargetBuildingEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings available";
        roomTargetBuildingEl.append(option);
        roomTargetBuildingEl.disabled = true;
        return;
    }
    roomTargetBuildingEl.disabled = false;
    const selected = state.selectedRoomBuildingId &&
        state.buildings.some((item) => item.id === state.selectedRoomBuildingId)
        ? state.selectedRoomBuildingId
        : state.buildings[0].id;
    state.selectedRoomBuildingId = selected;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        roomTargetBuildingEl.append(option);
    });
    renderBuildingRoomDrawerState();
}
function syncRentPaymentBuildingOptions() {
    if (!(rentPaymentBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    rentPaymentBuildingSelectEl.replaceChildren();
    const rentEnabledBuildings = (Array.isArray(state.buildings) ? state.buildings : []).filter((building) => getPaymentAccessRecord(building.id)?.rentEnabled !== false);
    if (rentEnabledBuildings.length === 0) {
        state.selectedRentPaymentBuildingId = "";
        rentPaymentBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No rent-enabled buildings";
        rentPaymentBuildingSelectEl.append(option);
        if (rentPaymentHelpEl instanceof HTMLElement) {
            rentPaymentHelpEl.textContent =
                "Rent payments are only available on buildings where rent collection is enabled.";
        }
        return;
    }
    const selected = state.selectedRentPaymentBuildingId &&
        rentEnabledBuildings.some((item) => item.id === state.selectedRentPaymentBuildingId)
        ? state.selectedRentPaymentBuildingId
        : state.selectedRegistryBuildingId || rentEnabledBuildings[0].id;
    state.selectedRentPaymentBuildingId = selected;
    rentPaymentBuildingSelectEl.disabled = false;
    rentEnabledBuildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        rentPaymentBuildingSelectEl.append(option);
    });
    if (rentPaymentHelpEl instanceof HTMLElement) {
        rentPaymentHelpEl.textContent = "";
    }
}
function getRentEnabledBuildings() {
    return (Array.isArray(state.buildings) ? state.buildings : []).filter((building) => getPaymentAccessRecord(building.id)?.rentEnabled !== false);
}
function syncRentSheetBuildingOptions() {
    if (!(rentSheetBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    rentSheetBuildingSelectEl.replaceChildren();
    const rentEnabledBuildings = getRentEnabledBuildings();
    if (rentEnabledBuildings.length === 0) {
        state.selectedRentSheetBuildingId = "";
        rentSheetBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No rent-enabled buildings";
        rentSheetBuildingSelectEl.append(option);
        return;
    }
    const selected = state.selectedRentSheetBuildingId &&
        rentEnabledBuildings.some((item) => item.id === state.selectedRentSheetBuildingId)
        ? state.selectedRentSheetBuildingId
        : state.selectedRentPaymentBuildingId ||
            state.selectedRegistryBuildingId ||
            rentEnabledBuildings[0].id;
    state.selectedRentSheetBuildingId = selected;
    rentSheetBuildingSelectEl.disabled = false;
    rentEnabledBuildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        rentSheetBuildingSelectEl.append(option);
    });
}
function getSelectedRentSheetBuildingId() {
    return String(rentSheetBuildingSelectEl?.value || state.selectedRentSheetBuildingId || "").trim();
}
function rentSetupSourceLabel(source) {
    const normalized = String(source ?? "").trim();
    if (normalized === "room_default") {
        return "House Default";
    }
    if (normalized === "building_default") {
        return "Building Default";
    }
    if (normalized === "agreement_legacy") {
        return "Tenant Record";
    }
    if (normalized === "room_disabled") {
        return "No Charge";
    }
    return "Unset";
}
function optionalInputValue(value) {
    if (value == null || value === "") {
        return "";
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? String(Math.round(numeric)) : "";
}
function rentDefaultPlaceholder(value, formatter) {
    if (value == null || value === "") {
        return "Set";
    }
    return `Default: ${formatter(value)}`;
}
function setRentSheetStatus(message) {
    if (rentSheetStatusEl instanceof HTMLElement) {
        rentSheetStatusEl.textContent = message;
    }
}
function formatRentDueDay(value) {
    const day = toOptionalNumber(value);
    return day == null ? "" : `Day ${day}`;
}
function formatRentGraceDays(value) {
    const days = toOptionalNumber(value);
    if (days == null) {
        return "";
    }
    return `${days} day${days === 1 ? "" : "s"}`;
}
function setRentSheetDefaultInputs(data) {
    setRentSheetUtilityDefaults(data);
    state.rentSheetDefaults = {
        monthlyRentKsh: data?.buildingDefaultMonthlyRentKsh ?? null,
        depositKsh: data?.buildingDefaultDepositKsh ?? null,
        utilityDepositKsh: data?.buildingDefaultUtilityDepositKsh ?? null,
        dueDay: data?.buildingDefaultDueDay ?? null,
        graceDays: data?.buildingDefaultGraceDays ?? 0,
        chargeStartDate: String(data?.chargeStartDate ?? "")
    };
    if (rentSheetDefaultMonthlyRentEl instanceof HTMLInputElement) {
        rentSheetDefaultMonthlyRentEl.value = optionalInputValue(data?.buildingDefaultMonthlyRentKsh);
    }
    if (rentSheetDefaultDepositEl instanceof HTMLInputElement) {
        rentSheetDefaultDepositEl.value = optionalInputValue(data?.buildingDefaultDepositKsh);
    }
    if (rentSheetDefaultUtilityDepositEl instanceof HTMLInputElement) {
        rentSheetDefaultUtilityDepositEl.value = optionalInputValue(data?.buildingDefaultUtilityDepositKsh);
    }
    if (rentSheetDefaultDueDayEl instanceof HTMLInputElement) {
        rentSheetDefaultDueDayEl.value = optionalInputValue(data?.buildingDefaultDueDay);
    }
    if (rentSheetDefaultGraceDaysEl instanceof HTMLInputElement) {
        rentSheetDefaultGraceDaysEl.value = optionalInputValue(data?.buildingDefaultGraceDays ?? 0);
    }
    if (rentSheetChargeStartDateEl instanceof HTMLInputElement) {
        rentSheetChargeStartDateEl.value = String(data?.chargeStartDate ?? "");
    }
    setRentSheetStatus("");
}
const RENT_SHEET_FIELDS = [
    "monthlyRentKsh",
    "utilityChargeKsh",
    "paymentDueDay",
    "monthRentPaidKsh",
    "owedBeforeKsh",
    "depositKsh",
    "depositPaidKsh",
    "utilityDepositKsh",
    "utilityDepositPaidKsh"
];
const RENT_SHEET_FIELD_LABELS = {
    monthlyRentKsh: "rent",
    utilityChargeKsh: "utility per month",
    paymentDueDay: "due day",
    monthRentPaidKsh: "rent paid this month",
    owedBeforeKsh: "owed from before",
    depositKsh: "deposit needed",
    depositPaidKsh: "deposit paid",
    utilityDepositKsh: "utility deposit needed",
    utilityDepositPaidKsh: "utility deposit paid"
};
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
function rentStageForDueDate(dueDateIso, now = new Date()) {
    const time = Date.parse(String(dueDateIso ?? ""));
    if (!Number.isFinite(time))
        return "due";
    const local = new Date(time + NAIROBI_OFFSET_MS);
    const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - NAIROBI_OFFSET_MS;
    const nowTime = now.getTime();
    if (nowTime < start)
        return "upcoming";
    if (nowTime < start + 5 * DAY_MS)
        return "due";
    if (nowTime < start + 10 * DAY_MS)
        return "overdue";
    return "late";
}
function rentSheetMonthDueDate(monthKey, dueDay) {
    const [year, month] = String(monthKey).split("-").map(Number);
    if (!year || !month)
        return "";
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return new Date(Date.UTC(year, month - 1, Math.min(Math.max(1, dueDay || 1), lastDay))).toISOString();
}
function readRentSheetInput(row, field) {
    const input = row.querySelector(`input[data-field="${field}"]`);
    return input instanceof HTMLInputElement ? toOptionalNumber(input.value) : null;
}
function getRentSheetRowValues(row) {
    const defaults = getRentSheetDefaultValues();
    const rentOverride = readRentSheetInput(row, "monthlyRentKsh");
    const dueDayOverride = readRentSheetInput(row, "paymentDueDay");
    const depositOverride = readRentSheetInput(row, "depositKsh");
    const utilityDepositOverride = readRentSheetInput(row, "utilityDepositKsh");
    return {
        occupied: row.dataset.hasActiveResident === "true",
        billed: row.dataset.rentBilled !== "false",
        rentKsh: Math.max(0, Math.round(Number(rentOverride ?? defaults.monthlyRentKsh ?? row.dataset.resolvedMonthlyRentKsh ?? 0))),
        dueDay: Math.round(Number(dueDayOverride ?? defaults.dueDay ?? row.dataset.resolvedDueDay ?? 1)) || 1,
        paidKsh: Math.max(0, readRentSheetInput(row, "monthRentPaidKsh") ?? 0),
        owedBeforeKsh: Math.max(0, readRentSheetInput(row, "owedBeforeKsh") ?? 0),
        depositKsh: Math.max(0, Number(depositOverride ?? defaults.depositKsh ?? 0)),
        depositPaidKsh: Math.max(0, readRentSheetInput(row, "depositPaidKsh") ?? 0),
        utilityDepositKsh: Math.max(0, Number(utilityDepositOverride ?? defaults.utilityDepositKsh ?? 0)),
        utilityDepositPaidKsh: Math.max(0, readRentSheetInput(row, "utilityDepositPaidKsh") ?? 0)
    };
}
function getRentSheetDefaultValues() {
    const read = (element) => element instanceof HTMLInputElement ? toOptionalNumber(element.value) : null;
    return {
        monthlyRentKsh: read(rentSheetDefaultMonthlyRentEl),
        depositKsh: read(rentSheetDefaultDepositEl),
        utilityDepositKsh: read(rentSheetDefaultUtilityDepositEl),
        dueDay: read(rentSheetDefaultDueDayEl)
    };
}
function updateRentSheetRowStatus(row) {
    const statusCell = row.querySelector('[data-cell="status"]');
    const owesCell = row.querySelector('[data-cell="owesNow"]');
    if (!(statusCell instanceof HTMLElement) || !(owesCell instanceof HTMLElement))
        return;
    const values = getRentSheetRowValues(row);
    const monthKey = row.dataset.month || currentBillingMonth();
    const depositDueKsh = values.occupied ? Math.max(0, values.depositKsh - values.depositPaidKsh) : 0;
    const utilityDepositDueKsh = values.occupied ? Math.max(0, values.utilityDepositKsh - values.utilityDepositPaidKsh) : 0;
    const extras = [
        rentSheetRowNeedsDepositCheck(row) ? "deposit to check" : "",
        depositDueKsh > 0 ? `deposit due ${formatCurrency(depositDueKsh)}` : "",
        utilityDepositDueKsh > 0 ? `utility deposit due ${formatCurrency(utilityDepositDueKsh)}` : ""
    ].filter(Boolean);
    let label;
    let tone;
    let owesNowKsh = 0;
    if (!values.occupied) {
        label = "Vacant";
        tone = "is-muted";
    }
    else if (!values.billed) {
        label = "Not billed";
        tone = "is-muted";
        owesNowKsh = values.owedBeforeKsh;
    }
    else if (values.rentKsh <= 0) {
        label = "Set the rent";
        tone = "is-warning";
    }
    else {
        const dueDate = rentSheetMonthDueDate(monthKey, values.dueDay);
        const rentDueKsh = Math.max(0, values.rentKsh - values.paidKsh);
        const stage = values.owedBeforeKsh > 0 ? "late" : rentDueKsh <= 0 ? "paid" : rentStageForDueDate(dueDate);
        owesNowKsh = values.owedBeforeKsh + (stage === "upcoming" ? 0 : rentDueKsh);
        label = getRentStageLabel(stage, dueDate, values.paidKsh > 0 && rentDueKsh > 0);
        tone = stage === "paid"
            ? "is-success"
            : debtToneClass({ owedKsh: owesNowKsh, monthlyRentKsh: values.rentKsh, late: stage === "late" });
    }
    if (values.occupied && values.billed && values.owedBeforeKsh > 0 && values.paidKsh > 0 && values.rentKsh > 0) {
        const toOld = Math.min(values.paidKsh, values.owedBeforeKsh);
        extras.unshift(`oldest rent first: ${formatBillingMonth(monthKey)} paid ${formatCurrency(values.paidKsh - toOld)}, owed before ${formatCurrency(values.owedBeforeKsh - toOld)}`);
    }
    statusCell.innerHTML = `${renderTableStatusPill(label, tone)}${extras.length ? `<small>${escapeHtml(extras.join(" · "))}</small>` : ""}`;
    owesCell.textContent = formatCurrency(owesNowKsh);
    row.className = `rent-sheet-row ${tableRowToneClass(tone)}`;
    row.classList.toggle("is-changed", getRentSheetRowChanges(row).length > 0);
}
function rentSheetRowNeedsDepositCheck(row) {
    if (row.dataset.hasActiveResident !== "true")
        return false;
    const typed = readRentSheetInput(row, "depositKsh");
    return row.dataset.depositNeedsCheck === "true" && !(typed > 0) && !(getRentSheetDefaultValues().depositKsh > 0);
}
function getRentSheetRowChanges(row) {
    const changes = [];
    RENT_SHEET_FIELDS.forEach((field) => {
        const input = row.querySelector(`input[data-field="${field}"]`);
        if (!(input instanceof HTMLInputElement) || input.disabled)
            return;
        const before = String(input.dataset.original ?? "");
        const after = String(input.value ?? "").trim();
        if (before !== after)
            changes.push({ field, before, after });
    });
    return changes;
}
function renderRentSheetRows(rows) {
    if (!(rentSheetBodyEl instanceof HTMLElement)) {
        return;
    }
    rentSheetBodyEl.replaceChildren();
    const monthKey = String(rows?.[0]?.month || currentBillingMonth());
    const monthHead = document.getElementById("rent-sheet-month-paid-head");
    if (monthHead)
        monthHead.textContent = `${formatBillingMonth(monthKey)} rent paid`;
    if (!Array.isArray(rows) || rows.length === 0) {
        rentSheetBodyEl.innerHTML = '<tr><td colspan="13">No houses found for this building.</td></tr>';
        updateRentSheetHouseControls();
        return;
    }
    const input = (field, value, options = {}) => {
        const shown = value == null || value === "" ? "" : String(Math.round(Number(value)));
        return `<input class="rent-sheet-input" data-field="${field}" data-original="${escapeHtml(shown)}" type="number" inputmode="numeric" min="0" ${field === "paymentDueDay" ? 'max="31"' : ""} step="1" value="${escapeHtml(shown)}" placeholder="${escapeHtml(options.placeholder ?? "")}" aria-label="${escapeHtml(options.label ?? field)}"${options.disabled ? " disabled" : ""} />`;
    };
    [...rows].sort((a, b) => compareHouseNumber(a.houseNumber, b.houseNumber)).forEach((item) => {
        const houseNumber = normalizeHouse(item.houseNumber);
        const occupied = Boolean(item.hasActiveResident);
        const rentBilled = item.billing?.rent?.billed !== false;
        const resolvedMonthlyRentKsh = Math.max(0, Math.round(Number(item.resolvedMonthlyRentKsh ?? item.monthlyRentKsh ?? 0)));
        const needsRentSetup = occupied && resolvedMonthlyRentKsh <= 0 && item.roomDefaultActive !== false && rentBilled;
        const residentLabel = String(item.residentName ?? "").trim() || (occupied ? "Tenant linked" : "Vacant");
        const residentPhone = String(item.residentPhone ?? "").trim();
        const defaults = state.rentSheetDefaults;
        const noTenant = !occupied;
        const row = document.createElement("tr");
        row.className = "rent-sheet-row";
        row.dataset.houseNumber = houseNumber;
        row.dataset.month = monthKey;
        row.dataset.hasActiveResident = occupied ? "true" : "false";
        row.dataset.needsRentSetup = needsRentSetup ? "true" : "false";
        row.dataset.rentBilled = rentBilled ? "true" : "false";
        row.dataset.resolvedMonthlyRentKsh = String(resolvedMonthlyRentKsh);
        row.dataset.resolvedDueDay = String(item.resolvedDueDay ?? "");
        row.dataset.graceDays = item.roomDefaultGraceDays == null ? "" : String(item.roomDefaultGraceDays);
        row.dataset.active = item.roomDefaultActive === false ? "false" : "true";
        row.dataset.depositNeedsCheck = item.depositNeedsCheck ? "true" : "false";
        row.innerHTML = `
      <td class="rent-sheet-house"><strong>${escapeHtml(houseNumber)}</strong></td>
      <td class="rent-sheet-tenant"><span>${escapeHtml(residentLabel)}</span>${residentPhone ? `<small>${escapeHtml(residentPhone)}</small>` : ""}</td>
      <td>${input("monthlyRentKsh", item.roomDefaultMonthlyRentKsh, { placeholder: resolvedMonthlyRentKsh > 0 ? String(resolvedMonthlyRentKsh) : "Rent", label: `Rent for house ${houseNumber}` })}</td>
      <td class="rent-sheet-utility-col">${input("utilityChargeKsh", item.utilityChargeKsh, { placeholder: rentSheetUtility.chargeKsh == null ? "" : String(rentSheetUtility.chargeKsh), label: `Monthly utility charge for house ${houseNumber}` })}</td>
      <td>${input("paymentDueDay", item.roomDefaultDueDay, { placeholder: String(item.resolvedDueDay ?? defaults.dueDay ?? 1), label: `Due day for house ${houseNumber}` })}</td>
      <td>${input("monthRentPaidKsh", occupied ? item.monthRentPaidKsh ?? 0 : "", { label: `Rent paid this month for house ${houseNumber}`, disabled: noTenant || !rentBilled })}</td>
      <td>${input("owedBeforeKsh", occupied ? item.owedBeforeKsh ?? 0 : "", { label: `Rent owed from before for house ${houseNumber}`, disabled: noTenant })}</td>
      <td>${input("depositKsh", item.depositKsh, { placeholder: defaults.depositKsh == null ? "" : String(defaults.depositKsh), label: `Deposit needed for house ${houseNumber}`, disabled: noTenant })}</td>
      <td>${input("depositPaidKsh", occupied ? item.depositPaidKsh ?? 0 : "", { label: `Deposit paid for house ${houseNumber}`, disabled: noTenant })}</td>
      <td>${input("utilityDepositKsh", item.utilityDepositKsh, { placeholder: defaults.utilityDepositKsh == null ? "" : String(defaults.utilityDepositKsh), label: `Utility deposit needed for house ${houseNumber}`, disabled: noTenant })}</td>
      <td>${input("utilityDepositPaidKsh", occupied ? item.utilityDepositPaidKsh ?? 0 : "", { label: `Utility deposit paid for house ${houseNumber}`, disabled: noTenant })}</td>
      <td class="rent-sheet-status" data-cell="status"></td>
      <td class="rent-sheet-owes" data-cell="owesNow"></td>
    `;
        rentSheetBodyEl.append(row);
        updateRentSheetRowStatus(row);
    });
    updateRentSheetHouseControls();
    filterRentSheetHouses();
}
function updateRentSheetHouseControls() {
    const rows = Array.from(rentSheetBodyEl?.querySelectorAll(".rent-sheet-row") ?? []);
    const occupied = rows.filter((row) => row.dataset.hasActiveResident === "true").length;
    const needsRent = rows.filter((row) => row.dataset.needsRentSetup === "true").length;
    const setCount = (id, value) => {
        const element = document.getElementById(id);
        if (element)
            element.textContent = String(value);
    };
    setCount("rent-sheet-count-total", rows.length);
    setCount("rent-sheet-count-occupied", occupied);
    setCount("rent-sheet-count-needs-rent", needsRent);
}
function filterRentSheetHouses() {
    if (!(rentSheetBodyEl instanceof HTMLElement))
        return;
    const query = String(document.getElementById("rent-sheet-search")?.value ?? "").trim().toLowerCase();
    const filter = String(document.getElementById("rent-sheet-filter")?.value ?? "all");
    rentSheetBodyEl.querySelectorAll(".rent-sheet-row").forEach((row) => {
        const searchable = `${row.dataset.houseNumber ?? ""} ${row.querySelector(".rent-sheet-tenant")?.textContent ?? ""}`.toLowerCase();
        const matchesQuery = !query || searchable.includes(query);
        const matchesFilter = filter === "all" ||
            (filter === "occupied" && row.dataset.hasActiveResident === "true") ||
            (filter === "vacant" && row.dataset.hasActiveResident !== "true") ||
            (filter === "needs-rent" && row.dataset.needsRentSetup === "true") ||
            (filter === "changed" && row.classList.contains("is-changed")) ||
            (filter === "deposit-check" && rentSheetRowNeedsDepositCheck(row));
        row.hidden = !(matchesQuery && matchesFilter);
    });
}
rentSheetBodyEl?.addEventListener("keydown", (event) => handleRentSheetKeydown(event));
rentSheetBodyEl?.addEventListener("input", (event) => {
    const row = event.target instanceof HTMLElement ? event.target.closest(".rent-sheet-row") : null;
    if (row instanceof HTMLElement)
        updateRentSheetRowStatus(row);
});
rentSheetBodyEl?.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLInputElement && event.target.classList.contains("rent-sheet-input"))
        event.target.select();
});
[rentSheetDefaultMonthlyRentEl, rentSheetDefaultDepositEl, rentSheetDefaultUtilityDepositEl, rentSheetDefaultDueDayEl].forEach((element) => {
    element?.addEventListener("input", () => {
        rentSheetBodyEl?.querySelectorAll(".rent-sheet-row").forEach((row) => updateRentSheetRowStatus(row));
    });
});
function handleRentSheetKeydown(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.classList.contains("rent-sheet-input"))
        return;
    if (event.key !== "Enter")
        return;
    event.preventDefault();
    const field = input.dataset.field;
    const step = event.shiftKey ? "previousElementSibling" : "nextElementSibling";
    let row = input.closest("tr")?.[step];
    while (row) {
        const next = row instanceof HTMLElement && !row.hidden ? row.querySelector(`input[data-field="${field}"]:not([disabled])`) : null;
        if (next instanceof HTMLInputElement) {
            next.focus();
            next.select();
            return;
        }
        row = row[step];
    }
}
function getRentSheetDefaultsChanged() {
    const defaults = state.rentSheetDefaults;
    const current = getRentSheetDefaultValues();
    return ((current.monthlyRentKsh ?? null) !== (defaults.monthlyRentKsh ?? null) ||
        (current.depositKsh ?? null) !== (defaults.depositKsh ?? null) ||
        (current.utilityDepositKsh ?? null) !== (defaults.utilityDepositKsh ?? null) ||
        (current.dueDay ?? null) !== (defaults.dueDay ?? null) ||
        rentSheetUtilityDefaultsChanged());
}
let rentSheetUtility = { visible: false, chargeKsh: null, includedUnits: null, extraUnitPriceKsh: null };
function readRentSheetUtilityInput(id) {
    const element = document.getElementById(id);
    return element instanceof HTMLInputElement ? toOptionalNumber(element.value) : null;
}
function getRentSheetUtilityDefaults() {
    const chargeKsh = readRentSheetUtilityInput("rent-sheet-default-utility-charge");
    const includedUnits = readRentSheetUtilityInput("rent-sheet-default-included-units");
    const extraUnitPriceKsh = readRentSheetUtilityInput("rent-sheet-default-extra-unit-price");
    if ([chargeKsh, includedUnits, extraUnitPriceKsh].some((amount) => amount != null && amount < 0)) {
        throw new Error("Utility settings cannot be negative.");
    }
    return {
        ...(chargeKsh != null ? { buildingUtilityChargeKsh: Math.round(chargeKsh) } : {}),
        ...(includedUnits != null ? { buildingIncludedUnits: includedUnits } : {}),
        ...(extraUnitPriceKsh != null ? { buildingExtraUnitPriceKsh: extraUnitPriceKsh } : {})
    };
}
function rentSheetUtilityDefaultsChanged() {
    if (!rentSheetUtility.visible)
        return false;
    return (readRentSheetUtilityInput("rent-sheet-default-utility-charge") !== (rentSheetUtility.chargeKsh ?? null) ||
        readRentSheetUtilityInput("rent-sheet-default-included-units") !== (rentSheetUtility.includedUnits ?? null) ||
        readRentSheetUtilityInput("rent-sheet-default-extra-unit-price") !== (rentSheetUtility.extraUnitPriceKsh ?? null));
}
function setRentSheetUtilityDefaults(data) {
    const utility = data?.buildingUtility ?? {};
    rentSheetUtility = {
        visible: utility.mode === "combined_charge",
        chargeKsh: utility.chargeKsh ?? null,
        includedUnits: utility.includedUnits ?? null,
        extraUnitPriceKsh: utility.extraUnitPriceKsh ?? null
    };
    const set = (id, value) => {
        const element = document.getElementById(id);
        if (element instanceof HTMLInputElement)
            element.value = value == null ? "" : String(value);
    };
    set("rent-sheet-default-utility-charge", rentSheetUtility.chargeKsh);
    set("rent-sheet-default-included-units", rentSheetUtility.includedUnits);
    set("rent-sheet-default-extra-unit-price", rentSheetUtility.extraUnitPriceKsh);
    const group = document.getElementById("rent-sheet-utility-defaults");
    if (group)
        group.hidden = !rentSheetUtility.visible;
    document.querySelector(".rent-sheet-table")?.classList.toggle("hide-utility", !rentSheetUtility.visible);
}
function buildRentSheetPayload() {
    const defaults = getRentSheetDefaultValues();
    if (defaults.monthlyRentKsh != null && defaults.monthlyRentKsh < 0)
        throw new Error("Building rent cannot be negative.");
    if (defaults.depositKsh != null && defaults.depositKsh < 0)
        throw new Error("Building deposit cannot be negative.");
    if (defaults.utilityDepositKsh != null && defaults.utilityDepositKsh < 0)
        throw new Error("Building utility deposit cannot be negative.");
    if (defaults.dueDay != null && (defaults.dueDay < 1 || defaults.dueDay > 31))
        throw new Error("Building due day must be from 1 to 31.");
    const defaultsChanged = getRentSheetDefaultsChanged();
    const rows = [];
    const summary = [];
    rentSheetBodyEl?.querySelectorAll(".rent-sheet-row").forEach((row) => {
        const houseNumber = normalizeHouse(row.dataset.houseNumber);
        const changes = getRentSheetRowChanges(row);
        if (changes.length === 0 && !defaultsChanged)
            return;
        const values = getRentSheetRowValues(row);
        const changed = new Set(changes.map((change) => change.field));
        const value = (field) => readRentSheetInput(row, field);
        RENT_SHEET_FIELDS.forEach((field) => {
            const amount = value(field);
            if (amount != null && amount < 0)
                throw new Error(`House ${houseNumber}: ${RENT_SHEET_FIELD_LABELS[field]} cannot be negative.`);
        });
        if (value("paymentDueDay") != null && (value("paymentDueDay") < 1 || value("paymentDueDay") > 31)) {
            throw new Error(`House ${houseNumber}: due day must be from 1 to 31.`);
        }
        if (changed.has("monthRentPaidKsh") && values.paidKsh > values.rentKsh) {
            throw new Error(`House ${houseNumber}: rent paid this month cannot be more than the rent of ${formatCurrency(values.rentKsh)}. Put extra money under deposit or owed from before.`);
        }
        if (changed.has("depositPaidKsh") && values.depositPaidKsh > values.depositKsh) {
            throw new Error(`House ${houseNumber}: deposit paid cannot be more than the deposit needed.`);
        }
        if (changed.has("utilityDepositPaidKsh") && values.utilityDepositPaidKsh > values.utilityDepositKsh) {
            throw new Error(`House ${houseNumber}: utility deposit paid cannot be more than the utility deposit needed.`);
        }
        const roundOrNull = (amount) => amount == null ? null : Math.round(amount);
        rows.push({
            houseNumber,
            monthlyRentKsh: roundOrNull(value("monthlyRentKsh")),
            ...(rentSheetUtility.visible ? { utilityChargeKsh: roundOrNull(value("utilityChargeKsh")) } : {}),
            paymentDueDay: roundOrNull(value("paymentDueDay")),
            graceDays: row.dataset.graceDays === "" ? null : Number(row.dataset.graceDays),
            active: row.dataset.active !== "false",
            depositKsh: roundOrNull(value("depositKsh")),
            utilityDepositKsh: roundOrNull(value("utilityDepositKsh")),
            depositPaidKsh: changed.has("depositPaidKsh") ? Math.round(values.depositPaidKsh) : null,
            utilityDepositPaidKsh: changed.has("utilityDepositPaidKsh") ? Math.round(values.utilityDepositPaidKsh) : null,
            monthRentPaidKsh: changed.has("monthRentPaidKsh") ? Math.round(values.paidKsh) : null,
            owedBeforeKsh: changed.has("owedBeforeKsh") ? Math.round(values.owedBeforeKsh) : null
        });
        if (changes.length > 0) {
            summary.push(`House ${houseNumber}: ${changes
                .map((change) => `${RENT_SHEET_FIELD_LABELS[change.field]} ${change.before || "blank"} → ${change.after || "blank"}`)
                .join("; ")}`);
        }
    });
    if (defaultsChanged)
        summary.unshift("Building defaults changed (applies to houses left blank).");
    return {
        buildingDefaultMonthlyRentKsh: defaults.monthlyRentKsh == null ? null : Math.round(defaults.monthlyRentKsh),
        buildingDefaultDepositKsh: defaults.depositKsh == null ? null : Math.round(defaults.depositKsh),
        buildingDefaultUtilityDepositKsh: defaults.utilityDepositKsh == null ? null : Math.round(defaults.utilityDepositKsh),
        buildingDefaultDueDay: defaults.dueDay == null ? null : Math.round(defaults.dueDay),
        buildingDefaultGraceDays: Math.max(0, Math.round(Number(state.rentSheetDefaults.graceDays ?? 0))),
        ...(rentSheetUtility.visible ? getRentSheetUtilityDefaults() : {}),
        chargeStartDate: state.rentSheetDefaults.chargeStartDate || null,
        note: String(rentSheetNoteEl?.value ?? "").trim() || undefined,
        rows,
        summary
    };
}
async function loadRentSheetRows() {
    const buildingId = getSelectedRentSheetBuildingId();
    if (!buildingId) {
        state.rentSheetRows = [];
        renderRentSheetRows(state.rentSheetRows);
        return null;
    }
    const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/rent-setup-sheet`);
    state.rentSheetRows = Array.isArray(payload?.data?.rows) ? payload.data.rows : [];
    state.selectedRentSheetBuildingId = buildingId;
    setRentSheetDefaultInputs(payload?.data);
    renderRentSheetRows(state.rentSheetRows);
    return payload;
}
function showRentSheetModal() {
    rentSheetBackdropEl?.classList.remove("hidden");
    rentSheetModalEl?.classList.remove("hidden");
    requestAnimationFrame(() => {
        if (rentSheetFormEl instanceof HTMLElement)
            rentSheetFormEl.scrollTop = 0;
    });
}
function closeRentSheetModal() {
    rentSheetBackdropEl?.classList.add("hidden");
    rentSheetModalEl?.classList.add("hidden");
}
function focusTenantsSection(buildingId) {
    if (buildingId) {
        setPreferredBuildingSelection(buildingId);
    }
    setActiveLandlordView("tenants");
    scrollToLandlordSection("residents-section");
}
async function openRentSheetModal() {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot change rent charges.");
        return;
    }
    clearError();
    syncRentSheetBuildingOptions();
    const buildingId = getSelectedRentSheetBuildingId();
    if (!buildingId) {
        showError("No rent-enabled building is available.");
        return;
    }
    showRentSheetModal();
    setPreferredBuildingSelection(buildingId, { includeResidents: false });
    state.selectedRentSheetBuildingId = buildingId;
    syncRentSheetBuildingOptions();
    try {
        await loadRentSheetRows();
    }
    catch (error) {
        handleLandlordError(error, "Failed to load rent setup sheet.");
    }
}
function renderRegistryBuildingOptions() {
    registryBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        state.selectedRegistryBuildingId = "";
        setRegistryRows([]);
        registryBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        registryBuildingSelectEl.append(option);
        syncRentPaymentBuildingOptions();
        syncRentSheetBuildingOptions();
        syncCaretakerBuildingOptions();
        syncLandlordTicketBuildingOptions();
        return;
    }
    const knownSelection = state.selectedRegistryBuildingId &&
        state.buildings.some((item) => item.id === state.selectedRegistryBuildingId)
        ? state.selectedRegistryBuildingId
        : state.buildings[0].id;
    state.selectedRegistryBuildingId = knownSelection;
    registryBuildingSelectEl.disabled = false;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === knownSelection) {
            option.selected = true;
        }
        registryBuildingSelectEl.append(option);
    });
    syncRentPaymentBuildingOptions();
    syncRentSheetBuildingOptions();
    syncCaretakerBuildingOptions();
    syncLandlordTicketBuildingOptions();
    syncDirectTenantBuildingOptions();
}
function renderResidentsBuildingOptions() {
    if (!(residentsBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    residentsBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        state.selectedResidentsBuildingId = "";
        setResidentDirectory([]);
        residentsBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        residentsBuildingSelectEl.append(option);
        syncOverviewLookupBuildingOptions();
        syncDirectTenantBuildingOptions();
        renderResidentDirectory([]);
        return;
    }
    const validSelection = state.selectedResidentsBuildingId === "all" ||
        state.buildings.some((item) => item.id === state.selectedResidentsBuildingId);
    const selected = validSelection ? state.selectedResidentsBuildingId : "all";
    state.selectedResidentsBuildingId = selected;
    residentsBuildingSelectEl.disabled = false;
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All buildings";
    if (selected === "all") {
        allOption.selected = true;
    }
    residentsBuildingSelectEl.append(allOption);
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        residentsBuildingSelectEl.append(option);
    });
    syncOverviewLookupBuildingOptions();
    syncDirectTenantBuildingOptions();
}
function syncOverviewLookupBuildingOptions() {
    if (!(overviewRoomBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    overviewRoomBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        state.selectedOverviewRoomBuildingId = "all";
        overviewRoomBuildingSelectEl.disabled = true;
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        overviewRoomBuildingSelectEl.append(option);
        return;
    }
    const validSelection = state.selectedOverviewRoomBuildingId === "all" ||
        state.buildings.some((item) => item.id === state.selectedOverviewRoomBuildingId);
    const selected = validSelection ? state.selectedOverviewRoomBuildingId : "all";
    state.selectedOverviewRoomBuildingId = selected;
    overviewRoomBuildingSelectEl.disabled = false;
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All buildings";
    if (selected === "all") {
        allOption.selected = true;
    }
    overviewRoomBuildingSelectEl.append(allOption);
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        overviewRoomBuildingSelectEl.append(option);
    });
}
function syncCaretakerBuildingOptions() {
    if (!(caretakerBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    caretakerBuildingSelectEl.replaceChildren();
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No buildings";
        caretakerBuildingSelectEl.append(option);
        caretakerBuildingSelectEl.disabled = true;
        state.selectedCaretakerBuildingId = "";
        state.caretakerRequests = [];
        renderCaretakerRequests([]);
        renderCaretakers([]);
        return;
    }
    caretakerBuildingSelectEl.disabled = false;
    const selected = state.selectedCaretakerBuildingId &&
        state.buildings.some((item) => item.id === state.selectedCaretakerBuildingId)
        ? state.selectedCaretakerBuildingId
        : state.selectedRegistryBuildingId || state.buildings[0].id;
    state.selectedCaretakerBuildingId = selected;
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === selected) {
            option.selected = true;
        }
        caretakerBuildingSelectEl.append(option);
    });
    renderCaretakerRequests(state.caretakerRequests);
}
function setOwnerStaffData(record) {
    const payload = record && typeof record === "object" ? record : {};
    const users = Array.isArray(payload.users) ? payload.users : [];
    const limitValue = Number(payload.limit);
    const limit = Number.isFinite(limitValue) && limitValue > 0 ? limitValue : 3;
    const remainingValue = Number(payload.remaining);
    state.ownerStaff = users;
    state.ownerStaffLimit = limit;
    state.ownerStaffRemaining = Number.isFinite(remainingValue)
        ? Math.max(0, remainingValue)
        : Math.max(0, limit - users.length);
}
function renderOwnerStaff() {
    const activeCount = Array.isArray(state.ownerStaff) ? state.ownerStaff.length : 0;
    const limit = Number(state.ownerStaffLimit || 3);
    const remaining = Math.max(0, Number(state.ownerStaffRemaining || 0));
    const ownerAccess = isOwnerAccessRole();
    if (ownerStaffSummaryEl instanceof HTMLElement) {
        const slotText = remaining === 1 ? "slot" : "slots";
        ownerStaffSummaryEl.textContent = `${activeCount} of ${limit} staff accounts active. ${remaining} ${slotText} available.`;
    }
    if (ownerStaffSubmitBtnEl instanceof HTMLButtonElement) {
        ownerStaffSubmitBtnEl.disabled = !ownerAccess || remaining <= 0;
    }
    if (!(ownerStaffBodyEl instanceof HTMLElement)) {
        return;
    }
    if (ownerStaffBuildingsEl instanceof HTMLSelectElement) {
        const selectedIds = new Set([...ownerStaffBuildingsEl.selectedOptions].map((option) => option.value));
        ownerStaffBuildingsEl.replaceChildren();
        (Array.isArray(state.buildings) ? state.buildings : []).forEach((building, index) => {
            const option = document.createElement("option");
            option.value = building.id;
            option.textContent = getBuildingDisplayName(building);
            option.selected = selectedIds.size ? selectedIds.has(building.id) : index === 0;
            ownerStaffBuildingsEl.append(option);
        });
        ownerStaffBuildingsEl.disabled = !ownerAccess || !state.buildings?.length;
    }
    ownerStaffBodyEl.replaceChildren();
    if (!Array.isArray(state.ownerStaff) || state.ownerStaff.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="7">No staff accounts found.</td>';
        ownerStaffBodyEl.append(row);
        return;
    }
    state.ownerStaff.forEach((item) => {
        const row = document.createElement("tr");
        const passwordState = item.mustChangePassword ? "Temporary" : "Changed";
        row.innerHTML = `
      <td>${escapeHtml(item.fullName ?? "-")}</td>
      <td>${escapeHtml(item.phone ?? "-")}</td>
      <td>${escapeHtml(item.email ?? "-")}</td>
      <td>${escapeHtml(passwordState)}</td>
      <td>${escapeHtml((item.assignedBuildings ?? []).map((building) => building.name).join(", ") || "No buildings")}</td>
      <td>${formatDateTime(item.createdAt)}</td>
      <td>
        ${!ownerAccess
            ? "-"
            : `<button type="button" class="btn-danger" data-action="disable-owner-staff" data-user-id="${escapeHtml(item.id)}">Disable</button>`}
      </td>
    `;
        ownerStaffBodyEl.append(row);
    });
}
function syncLandlordTicketBuildingOptions() {
    if (!(landlordTicketBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    landlordTicketBuildingSelectEl.replaceChildren();
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All buildings";
    landlordTicketBuildingSelectEl.append(allOption);
    if (!Array.isArray(state.buildings) || state.buildings.length === 0) {
        landlordTicketBuildingSelectEl.disabled = true;
        state.selectedTicketBuildingId = "";
        renderLandlordTickets([]);
        return;
    }
    landlordTicketBuildingSelectEl.disabled = false;
    if (state.selectedTicketBuildingId &&
        !state.buildings.some((item) => item.id === state.selectedTicketBuildingId)) {
        state.selectedTicketBuildingId = "";
    }
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = getBuildingDisplayName(building);
        if (building.id === state.selectedTicketBuildingId) {
            option.selected = true;
        }
        landlordTicketBuildingSelectEl.append(option);
    });
}
function renderCaretakers(rows) {
    if (!(caretakersBodyEl instanceof HTMLElement)) {
        return;
    }
    caretakersBodyEl.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="6">No house manager approved for this building.</td>';
        caretakersBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const user = item.user ?? {};
        row.innerHTML = `
      <td>${escapeHtml(user.fullName ?? "-")}</td>
      <td>${escapeHtml(user.phone ?? "-")}</td>
      <td>${escapeHtml(user.email ?? "-")}</td>
      <td>${escapeHtml(item.verificationHouseNumber ?? "-")}</td>
      <td>${formatDateTime(item.approvedAt)}</td>
      <td>
        ${isCaretakerRole()
            ? "-"
            : `<button type="button" class="btn-danger" data-action="revoke-caretaker" data-user-id="${escapeHtml(item.userId)}">Revoke</button>`}
      </td>
    `;
        caretakersBodyEl.append(row);
    });
}
function renderCaretakerRequests(rows) {
    if (!(caretakerRequestsBodyEl instanceof HTMLElement)) {
        return;
    }
    caretakerRequestsBodyEl.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="6">No pending house manager requests for this building.</td>';
        caretakerRequestsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const user = item.user ?? {};
        row.innerHTML = `
      <td>${formatDateTime(item.requestedAt)}</td>
      <td>${escapeHtml(user.fullName ?? "-")}</td>
      <td>${escapeHtml(user.phone ?? "-")}</td>
      <td>${escapeHtml(item.houseNumber ?? "-")}</td>
      <td>${escapeHtml(item.status ?? "pending")}</td>
      <td>
        ${isCaretakerRole()
            ? "-"
            : `<div class="action-row">
                <button type="button" data-action="approve-caretaker-request" data-request-id="${escapeHtml(item.id)}">Approve</button>
                <button type="button" class="btn-danger" data-action="reject-caretaker-request" data-request-id="${escapeHtml(item.id)}">Reject</button>
              </div>`}
      </td>
    `;
        caretakerRequestsBodyEl.append(row);
    });
}
function createLandlordTicketStatusOptions(currentStatus) {
    const statuses = ["open", "triaged", "in_progress", "resolved"];
    return statuses
        .map((status) => `<option value="${status}" ${status === currentStatus ? "selected" : ""}>${status}</option>`)
        .join("");
}
function renderLandlordTickets(tickets) {
    if (!(landlordTicketsBodyEl instanceof HTMLElement)) {
        return;
    }
    landlordTicketsBodyEl.replaceChildren();
    if (!Array.isArray(tickets) || tickets.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="7">No resident issues found.</td>';
        landlordTicketsBodyEl.append(row);
        renderDailyDashboard();
        return;
    }
    tickets.forEach((ticket) => {
        const row = document.createElement("tr");
        const slaText = ticket.slaBreached
            ? `BREACHED (${ticket.slaHours}h)`
            : `${ticket.slaHours}h (${ticket.slaState})`;
        const detailsText = ticket.details
            ? `<div class="ticket-details">${escapeHtml(ticket.details)}</div>`
            : "";
        const replyText = ticket.resolutionNotes || ticket.adminNote;
        const replyLine = replyText
            ? `<div class="ticket-details muted">Last update: ${escapeHtml(replyText)}</div>`
            : "";
        row.innerHTML = `
      <td><strong>${escapeHtml(ticket.title)}</strong><br /><small>${escapeHtml(ticket.id.slice(0, 8))} • ${escapeHtml(ticket.type)}</small>${detailsText}${replyLine}</td>
      <td>${escapeHtml(ticket.houseNumber)}</td>
      <td>${escapeHtml(ticket.queue)}</td>
      <td>${escapeHtml(ticket.status)}</td>
      <td>${escapeHtml(slaText)}</td>
      <td>${formatDateTime(ticket.createdAt)}</td>
      <td>
        <div class="landlord-ticket-response">
          <span class="landlord-ticket-response-label">Resident update</span>
          <select data-action="status">${createLandlordTicketStatusOptions(ticket.status)}</select>
          <textarea data-action="note" rows="3" maxlength="500" placeholder="What did you send or tell the resident?">${escapeHtml(replyText || "")}</textarea>
          <button data-action="save" type="button">Save Update</button>
        </div>
      </td>
    `;
        const ticketCell = row.children[0];
        if (ticketCell instanceof HTMLTableCellElement) {
            const gallery = createUploadedImageGallery(ticket.evidenceAttachments, {
                linkLabel: "Open issue photo"
            });
            if (gallery) {
                gallery.classList.add("ticket-attachment-gallery");
                ticketCell.append(gallery);
            }
        }
        const statusSelect = row.querySelector('select[data-action="status"]');
        const noteInput = row.querySelector('textarea[data-action="note"]');
        const saveButton = row.querySelector('button[data-action="save"]');
        if (!(statusSelect instanceof HTMLSelectElement) ||
            !(noteInput instanceof HTMLTextAreaElement) ||
            !(saveButton instanceof HTMLButtonElement)) {
            landlordTicketsBodyEl.append(row);
            return;
        }
        saveButton.addEventListener("click", () => {
            const nextStatus = statusSelect.value;
            const note = noteInput.value.trim();
            saveButton.disabled = true;
            clearError();
            void (async () => {
                try {
                    await requestJson(`/api/landlord/tickets/${encodeURIComponent(ticket.id)}/status`, {
                        method: "PATCH",
                        headers: {
                            "content-type": "application/json"
                        },
                        body: JSON.stringify({
                            status: nextStatus,
                            adminNote: note || undefined,
                            resolutionNotes: nextStatus === "resolved" ? note || undefined : undefined
                        })
                    });
                    setStatus(`Issue ${ticket.id.slice(0, 8)} updated to ${nextStatus}.`);
                    await loadLandlordTickets();
                }
                catch (error) {
                    handleLandlordError(error, "Failed to update resident issue status.");
                }
                finally {
                    saveButton.disabled = false;
                }
            })();
        });
        landlordTicketsBodyEl.append(row);
    });
    renderDailyDashboard();
}
function syncExpenditureChargeability() {
    if (!(expenditureChargeableEl instanceof HTMLInputElement))
        return;
    const houseNumber = normalizeHouse(expenditureHouseNumberEl?.value || "");
    const category = String(expenditureCategoryEl?.value || "");
    const buildingWide = ["common_water", "common_electricity", "security_lighting", "shared_services"].includes(category);
    expenditureChargeableEl.disabled = !houseNumber || buildingWide;
    if (expenditureChargeableEl.disabled)
        expenditureChargeableEl.checked = false;
    const guidance = document.getElementById("expenditure-form-guidance");
    if (guidance instanceof HTMLElement) {
        guidance.textContent = buildingWide
            ? "This shared building expense is recorded as a landlord cost and cannot be assigned to one resident."
            : houseNumber
                ? "Choose recoverable only when the tenancy terms allow this cost to be charged to this house."
                : "Select a house before making an expense recoverable from a resident.";
    }
}
function renderExpenditureDashboard(summary = state.expenditureSummary) {
    const setText = (element, value) => {
        if (element instanceof HTMLElement)
            element.textContent = value;
    };
    const month = String(expenditureMonthEl?.value || summary?.month || "");
    const totalEntries = Number(state.expenditureTotalEntries ?? 0);
    setText(expenditureSummaryEl, `${getBuildingDisplayNameById(getSelectedUtilityBuildingId(), "Selected building")} · ${month || "Current month"} · ${totalEntries.toLocaleString()} recorded entries`);
    setText(expenditureMonthTotalEl, formatCurrency(summary?.monthTotalKsh ?? 0));
    setText(expenditureMonthCountEl, `${Number(summary?.monthEntryCount ?? 0).toLocaleString()} entries paid this month`);
    setText(expenditureLandlordTotalEl, formatCurrency(summary?.landlordOnlyTotalKsh ?? 0));
    setText(expenditureRecoverableTotalEl, formatCurrency(summary?.recoverableTotalKsh ?? 0));
    setText(expenditureCommonElectricityEl, formatCurrency(summary?.commonElectricityTotalKsh ?? 0));
    setText(expenditureCommonWaterEl, formatCurrency(summary?.commonWaterTotalKsh ?? 0));
    setText(expenditureSharedServicesEl, formatCurrency(summary?.sharedServicesTotalKsh ?? 0));
    if (!(expenditureBreakdownBodyEl instanceof HTMLElement))
        return;
    expenditureBreakdownBodyEl.replaceChildren();
    const categories = Array.isArray(summary?.categories) ? summary.categories : [];
    if (!categories.length) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="5">No expenditure recorded for this period.</td>';
        expenditureBreakdownBodyEl.append(row);
        return;
    }
    categories.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `<td>${escapeHtml(formatExpenditureCategory(item.category))}</td><td>${escapeHtml(formatCurrency(item.monthTotalKsh))}</td><td>${escapeHtml(formatCurrency(item.allTimeTotalKsh))}</td><td>${Number(item.entryCount ?? 0).toLocaleString()}</td><td>${escapeHtml(formatCurrency(item.recoverableKsh ?? 0))}</td>`;
        expenditureBreakdownBodyEl.append(row);
    });
}
function renderExpenditures(rows) {
    renderExpenditureDashboard();
    if (!(expendituresBodyEl instanceof HTMLElement))
        return;
    expendituresBodyEl.replaceChildren();
    const query = String(document.getElementById("expenditure-search")?.value ?? "").trim().toLowerCase();
    const filteredRows = (Array.isArray(rows) ? rows : []).filter((item) => {
        if (!query)
            return true;
        return [item.houseNumber, item.category, item.title, item.payeeName, item.note, item.createdByName]
            .some((value) => String(value ?? "").toLowerCase().includes(query));
    });
    if (filteredRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="12">${query ? "No recent entries match this search." : "No expenditure recorded for this building yet."}</td>`;
        expendituresBodyEl.append(row);
        return;
    }
    const canDelete = !isCaretakerRole();
    filteredRows.forEach((item) => {
        const row = document.createElement("tr");
        const buildingLabel = getBuildingDisplayNameById(item.buildingId, "-");
        const actorLabel = item.createdByName
            ? `${item.createdByName} (${formatRoleLabel(item.createdByRole)})`
            : formatRoleLabel(item.createdByRole);
        row.innerHTML = `
      <td>${formatDateTime(item.createdAt)}</td>
      <td>${formatDateTime(item.paidAt ?? item.createdAt)}</td>
      <td>${escapeHtml(buildingLabel)}</td>
      <td>${escapeHtml(item.houseNumber ?? "-")}</td>
      <td>${escapeHtml(formatExpenditureCategory(item.category))}</td>
      <td>${escapeHtml(item.title)}</td>
      <td>${escapeHtml(formatCurrency(item.amountKsh))}</td>
      <td>${escapeHtml(item.payeeName || "Not recorded")}</td>
      <td>${escapeHtml(item.chargeableToResident ? "Yes" : "No")}</td>
      <td>${escapeHtml(actorLabel)}</td>
      <td>${escapeHtml(item.note ?? "-")}</td>
      <td>${canDelete ? `<button type="button" class="btn-danger" data-action="delete-expenditure" data-expenditure-id="${escapeHtml(item.id)}" data-title="${escapeHtml(item.title)}">Delete</button>` : "-"}</td>`;
        expendituresBodyEl.append(row);
    });
}
function formatSettlementAction(action) {
    switch (String(action ?? "").trim()) {
        case "write_off":
            return "Written off loss";
        case "transfer_to_resident_debt":
            return "Resident debt";
        case "collect_before_move_out":
            return "Collect first";
        case "deposit_refund":
            return "Deposit refund";
        case "deposit_applied":
            return "Settled by deposit";
        default:
            return String(action ?? "Recorded").replaceAll("_", " ") || "Recorded";
    }
}
function formatSettlementStatus(status) {
    switch (String(status ?? "").trim()) {
        case "written_off_loss":
            return "Loss recorded";
        case "resident_debt_open":
            return "Open debt";
        case "resident_debt_closed":
            return "Debt closed";
        case "deposit_refund_due":
            return "Refund due";
        case "deposit_refunded":
            return "Refund paid";
        case "settled_by_deposit":
            return "Deposit applied";
        default:
            return String(status ?? "recorded").replaceAll("_", " ") || "Recorded";
    }
}
function getSettlementOutcomeClass(action) {
    if (action === "write_off") {
        return "is-loss";
    }
    if (action === "transfer_to_resident_debt") {
        return "is-debt";
    }
    if (action === "deposit_refund" || action === "deposit_applied") {
        return "is-refund";
    }
    return "is-recorded";
}
function renderMoveOutSettlementReport(rows) {
    const reportRows = Array.isArray(rows) ? rows : [];
    const lossRows = reportRows.filter((item) => item?.action === "write_off");
    const debtRows = reportRows.filter((item) => item?.action === "transfer_to_resident_debt");
    const refundRows = reportRows.filter((item) => Number(item?.depositRefundKsh ?? 0) > 0);
    const openRefundRows = refundRows.filter((item) => item?.status !== "deposit_refunded");
    const paidRefundRows = refundRows.filter((item) => item?.status === "deposit_refunded");
    const openDebtRows = debtRows.filter((item) => item?.status !== "resident_debt_closed");
    const closedDebtRows = debtRows.filter((item) => item?.status === "resident_debt_closed");
    const sumBy = (items, field) => items.reduce((sum, item) => sum + Math.max(0, Number(item?.[field] ?? 0)), 0);
    const totalLossKsh = sumBy(lossRows, "amountKsh");
    const totalOpenDebtKsh = sumBy(openDebtRows, "amountKsh");
    const totalClosedDebtKsh = sumBy(closedDebtRows, "amountKsh");
    const totalDepositAppliedKsh = sumBy(reportRows, "depositAppliedKsh");
    const totalOpenRefundKsh = sumBy(openRefundRows, "depositRefundKsh");
    const totalPaidRefundKsh = sumBy(paidRefundRows, "depositRefundKsh");
    const totalRentKsh = sumBy(reportRows, "rentKsh");
    const totalUtilityKsh = sumBy(reportRows, "utilityKsh");
    const totalRoomChargeKsh = sumBy(reportRows, "roomChargesKsh");
    if (moveOutSettlementReportSummaryEl instanceof HTMLElement) {
        const cards = [
            {
                label: "Written Off Loss",
                value: formatCurrency(totalLossKsh),
                detail: `${lossRows.length} settlement${lossRows.length === 1 ? "" : "s"}`
            },
            {
                label: "Open Resident Debt",
                value: formatCurrency(totalOpenDebtKsh),
                detail: `${openDebtRows.length} account${openDebtRows.length === 1 ? "" : "s"}`
            },
            {
                label: "Collected Debt",
                value: formatCurrency(totalClosedDebtKsh),
                detail: `${closedDebtRows.length} account${closedDebtRows.length === 1 ? "" : "s"}`
            },
            {
                label: "Deposit Applied",
                value: formatCurrency(totalDepositAppliedKsh),
                detail: `${refundRows.length} refund account${refundRows.length === 1 ? "" : "s"}`
            },
            {
                label: "Refund Due",
                value: formatCurrency(totalOpenRefundKsh),
                detail: `Paid ${formatCurrency(totalPaidRefundKsh)}`
            },
            {
                label: "Settled Accounts",
                value: String(reportRows.length),
                detail: `Rent ${formatCurrency(totalRentKsh)}`
            },
            {
                label: "Utilities + Charges",
                value: formatCurrency(totalUtilityKsh + totalRoomChargeKsh),
                detail: `Utilities ${formatCurrency(totalUtilityKsh)} | Charges ${formatCurrency(totalRoomChargeKsh)}`
            }
        ];
        moveOutSettlementReportSummaryEl.innerHTML = cards
            .map((card) => `
          <div>
            <span>${escapeHtml(card.label)}</span>
            <strong>${escapeHtml(card.value)}</strong>
            <small>${escapeHtml(card.detail)}</small>
          </div>
        `)
            .join("");
    }
    if (!(moveOutSettlementsBodyEl instanceof HTMLElement)) {
        return;
    }
    moveOutSettlementsBodyEl.replaceChildren();
    if (reportRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML =
            '<td colspan="14">No move-out settlement has been recorded for this building.</td>';
        moveOutSettlementsBodyEl.append(row);
        return;
    }
    [...reportRows]
        .sort((a, b) => new Date(b?.createdAt ?? 0).getTime() -
        new Date(a?.createdAt ?? 0).getTime())
        .forEach((item) => {
        const row = document.createElement("tr");
        const buildingLabel = item.buildingName || getBuildingDisplayNameById(item.buildingId, "-");
        const isEmptyRoomLoss = !item.residentUserId && item.action === "write_off";
        const residentName = item.residentName ||
            item.metadata?.resident?.fullName ||
            item.residentUserId ||
            (isEmptyRoomLoss ? "Empty house" : "-");
        const residentPhone = item.residentPhone || item.metadata?.resident?.phone || "";
        const actorLabel = item.createdBy?.name
            ? `${item.createdBy.name} (${formatRoleLabel(item.createdBy.role || "-")})`
            : formatRoleLabel(item.createdBy?.role || "-");
        const outcomeClass = getSettlementOutcomeClass(item.action);
        const canCollectDebt = !isCaretakerRole() &&
            item.action === "transfer_to_resident_debt" &&
            item.status === "resident_debt_open";
        const canRecordRefund = !isCaretakerRole() &&
            Number(item.depositRefundKsh ?? 0) > 0 &&
            item.status === "deposit_refund_due";
        const actionCell = canCollectDebt
            ? `<button type="button" class="ghost-btn" data-action="collect-resident-debt" data-settlement-id="${escapeHtml(item.id)}" data-resident-name="${escapeHtml(residentName)}" data-amount-ksh="${escapeHtml(String(Math.max(0, Number(item.amountKsh ?? 0))))}">Record Collection</button>`
            : canRecordRefund
                ? `<button type="button" class="ghost-btn" data-action="record-deposit-refund" data-settlement-id="${escapeHtml(item.id)}" data-resident-name="${escapeHtml(residentName)}" data-amount-ksh="${escapeHtml(String(Math.max(0, Number(item.depositRefundKsh ?? 0))))}">Mark Refunded</button>`
                : "-";
        row.innerHTML = `
        <td>${formatDateTime(item.createdAt)}</td>
        <td>${escapeHtml(buildingLabel)}</td>
        <td>${escapeHtml(item.houseNumber ?? "-")}</td>
        <td>
          <strong>${escapeHtml(residentName)}</strong>
          ${residentPhone ? `<br /><small>${escapeHtml(residentPhone)}</small>` : ""}
        </td>
        <td>
          <span class="settlement-outcome-pill ${escapeHtml(outcomeClass)}">${escapeHtml(formatSettlementAction(item.action))}</span>
          <small class="settlement-status-text">${escapeHtml(formatSettlementStatus(item.status))}</small>
        </td>
        <td>${escapeHtml(formatCurrency(item.amountKsh))}</td>
        <td>${escapeHtml(formatCurrency(item.rentKsh))}</td>
        <td>${escapeHtml(formatCurrency(item.utilityKsh))}</td>
        <td>${escapeHtml(formatCurrency(item.roomChargesKsh))}</td>
        <td>${escapeHtml(formatCurrency(item.depositAppliedKsh))}</td>
        <td>${escapeHtml(formatCurrency(item.depositRefundKsh))}</td>
        <td>${escapeHtml(actorLabel || "-")}</td>
        <td>${escapeHtml(item.reason || "-")}</td>
        <td>${actionCell}</td>
      `;
        moveOutSettlementsBodyEl.append(row);
    });
}
function handleCollectResidentDebtClick(target, settlementId, residentName, amountKsh) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot close resident debt.");
        return;
    }
    if (!settlementId) {
        showError("Settlement details are missing. Refresh and try again.");
        return;
    }
    const amount = Math.max(0, Number(amountKsh ?? 0));
    const shouldProceed = window.confirm(`Record ${formatCurrency(amount)} collected from ${residentName || "this resident"}?`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            const response = await requestJson(`/api/landlord/move-out-settlements/${encodeURIComponent(settlementId)}/collect`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    amountKsh: Math.round(amount)
                })
            });
            const collected = Number(response?.data?.amountKsh ?? amount);
            setStatus(`${formatCurrency(collected)} resident debt marked as collected for ${response?.data?.residentName || residentName || "resident"}.`);
            await loadMoveOutSettlements();
        }
        catch (error) {
            handleLandlordError(error, "Failed to record resident debt collection.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleRecordDepositRefundClick(target, settlementId, residentName, amountKsh) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot close deposit refunds.");
        return;
    }
    if (!settlementId) {
        showError("Settlement details are missing. Refresh and try again.");
        return;
    }
    const amount = Math.max(0, Number(amountKsh ?? 0));
    const shouldProceed = window.confirm(`Mark ${formatCurrency(amount)} deposit refund paid to ${residentName || "this resident"}?`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            const response = await requestJson(`/api/landlord/move-out-settlements/${encodeURIComponent(settlementId)}/refund`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    amountKsh: Math.round(amount)
                })
            });
            const refunded = Number(response?.data?.depositRefundKsh ?? amount);
            setStatus(`${formatCurrency(refunded)} deposit refund marked as paid for ${response?.data?.residentName || residentName || "resident"}.`);
            await loadMoveOutSettlements();
        }
        catch (error) {
            handleLandlordError(error, "Failed to record deposit refund.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleDeleteExpenditureClick(target, expenditureId, title) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot delete expenditure entries.");
        return;
    }
    if (!expenditureId) {
        showError("Expenditure details are missing. Refresh and try again.");
        return;
    }
    const shouldProceed = window.confirm(`Delete expenditure "${title || "Untitled expenditure"}"?`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/expenditures/${encodeURIComponent(expenditureId)}`, {
                method: "DELETE"
            });
            setStatus(`Deleted expenditure "${title || expenditureId}".`);
            await loadExpenditures();
        }
        catch (error) {
            handleLandlordError(error, "Failed to delete expenditure.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleDeleteAgentRemittanceClick(target, remittanceId, agentName, amountKsh, paidAt) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot delete agent remittances.");
        return;
    }
    if (!remittanceId) {
        showError("Agent remittance details are missing. Refresh and try again.");
        return;
    }
    const shouldProceed = window.confirm(`Permanently remove the ${formatCurrency(amountKsh)} remittance from ${agentName || "this agent"} recorded on ${formatDateTime(paidAt)}? This removes the record from totals; it does not reverse the cash transfer.`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/agent-remittances/${encodeURIComponent(remittanceId)}`, { method: "DELETE" });
            setStatus(`Removed the ${formatCurrency(amountKsh)} remittance from ${agentName || "the agent"}.`);
            await loadBuildingPerformance();
        }
        catch (error) {
            handleLandlordError(error, "Failed to remove agent remittance.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function getMoveOutSettlementAction() {
    const selected = moveOutSettlementFormEl?.querySelector('input[name="moveOutSettlementAction"]:checked');
    return selected instanceof HTMLInputElement
        ? selected.value
        : "write_off";
}
function setMoveOutSettlementLoading(loading) {
    const total = Number(state.moveOutSettlement?.summary?.totalOutstandingKsh ?? 0);
    [moveOutSettlementSubmitBtnEl, moveOutSettlementNoteEl].forEach((element) => {
        if (element instanceof HTMLButtonElement || element instanceof HTMLInputElement) {
            element.disabled = loading;
        }
    });
    document.querySelectorAll('input[name="moveOutSettlementAction"]').forEach((element) => {
        if (!(element instanceof HTMLInputElement)) {
            return;
        }
        element.disabled =
            loading ||
                (isCaretakerRole() && element.value === "write_off") ||
                (total <= 0 &&
                    (element.value === "write_off" ||
                        element.value === "transfer_to_resident_debt"));
    });
}
function updateMoveOutSettlementHelp() {
    const summary = state.moveOutSettlement?.summary;
    const total = Number(summary?.totalOutstandingKsh ?? 0);
    const refundDue = Number(summary?.depositRefundKsh ?? 0);
    const depositApplied = Number(summary?.depositAppliedKsh ?? 0);
    const action = getMoveOutSettlementAction();
    if (moveOutSettlementHelpEl instanceof HTMLElement) {
        if (refundDue > 0) {
            moveOutSettlementHelpEl.textContent =
                `A ${formatCurrency(refundDue)} deposit refund will be recorded when this resident is cleared.`;
        }
        else if (depositApplied > 0 && total <= 0) {
            moveOutSettlementHelpEl.textContent =
                "The deposit covers the open balance, so the house can clear without resident debt.";
        }
        else if (action === "collect_before_move_out" && total > 0) {
            moveOutSettlementHelpEl.textContent =
                "Resident access will stay active so the landlord can collect first.";
        }
        else if (action === "transfer_to_resident_debt") {
            moveOutSettlementHelpEl.textContent =
                "The house will clear, and the balance will be kept against this resident.";
        }
        else if (action === "write_off") {
            moveOutSettlementHelpEl.textContent =
                "The house will clear, and the unpaid amount will be recorded as a landlord loss.";
        }
        else {
            moveOutSettlementHelpEl.textContent =
                "No balance is pending, so the resident can be cleared now.";
        }
    }
    if (moveOutSettlementSubmitBtnEl instanceof HTMLButtonElement) {
        moveOutSettlementSubmitBtnEl.textContent =
            action === "collect_before_move_out" && total > 0
                ? "Keep Active Until Paid"
                : refundDue > 0
                    ? "Clear + Record Refund Due"
                    : "Confirm Settlement";
    }
}
function renderMoveOutSettlement(summary, context) {
    const total = Number(summary?.totalOutstandingKsh ?? 0);
    state.moveOutSettlement = {
        ...context,
        summary
    };
    if (moveOutSettlementFormEl instanceof HTMLFormElement) {
        moveOutSettlementFormEl.dataset.buildingId = context.buildingId;
        moveOutSettlementFormEl.dataset.userId = context.userId;
        moveOutSettlementFormEl.dataset.houseNumber = summary?.houseNumber || context.houseNumber;
        moveOutSettlementFormEl.dataset.residentName =
            summary?.resident?.fullName || context.residentName;
    }
    if (moveOutSettlementSummaryEl instanceof HTMLElement) {
        moveOutSettlementSummaryEl.textContent = `${summary?.resident?.fullName || context.residentName} • ${summary?.building?.name || getBuildingDisplayNameById(context.buildingId)} • House ${summary?.houseNumber || context.houseNumber}`;
    }
    if (moveOutSettlementTotalsEl instanceof HTMLElement) {
        const totals = [
            ["Gross Balance", summary?.grossOutstandingKsh ?? total],
            ["Rent Deposit Held", summary?.rentDepositKsh ?? summary?.depositKsh ?? 0],
            ["Utility Deposit Held", summary?.utilityDepositKsh ?? 0],
            ["Deposit Applied", summary?.depositAppliedKsh ?? 0],
            ["Refund Due", summary?.depositRefundKsh ?? 0],
            ["Remaining Pending", total],
            ["Rent", summary?.rentOutstandingKsh ?? 0],
            ["Utilities", summary?.utilityOutstandingKsh ?? 0],
            ["House Charges", summary?.roomChargesOutstandingKsh ?? 0]
        ];
        moveOutSettlementTotalsEl.innerHTML = totals
            .map(([label, amount]) => `
          <div>
            <span>${escapeHtml(label)}</span>
            <strong>${escapeHtml(formatCurrency(amount))}</strong>
          </div>
        `)
            .join("");
    }
    const collectInput = moveOutSettlementFormEl?.querySelector('input[name="moveOutSettlementAction"][value="collect_before_move_out"]');
    const writeOffInput = moveOutSettlementFormEl?.querySelector('input[name="moveOutSettlementAction"][value="write_off"]');
    const transferInput = moveOutSettlementFormEl?.querySelector('input[name="moveOutSettlementAction"][value="transfer_to_resident_debt"]');
    if (collectInput instanceof HTMLInputElement) {
        collectInput.checked = total <= 0;
    }
    if (writeOffInput instanceof HTMLInputElement) {
        writeOffInput.checked = total > 0 && !isCaretakerRole();
        writeOffInput.disabled = total <= 0 || isCaretakerRole();
    }
    if (transferInput instanceof HTMLInputElement) {
        transferInput.checked = total > 0 && isCaretakerRole();
        transferInput.disabled = total <= 0;
    }
    updateMoveOutSettlementHelp();
}
async function openMoveOutSettlement(target, context) {
    clearError();
    state.moveOutSettlement = {
        ...context,
        summary: null
    };
    if (moveOutSettlementSummaryEl instanceof HTMLElement) {
        moveOutSettlementSummaryEl.textContent = "Loading settlement...";
    }
    if (moveOutSettlementTotalsEl instanceof HTMLElement) {
        moveOutSettlementTotalsEl.innerHTML = "";
    }
    if (moveOutSettlementNoteEl instanceof HTMLInputElement) {
        moveOutSettlementNoteEl.value = "";
    }
    showMoveOutSettlementModal();
    setMoveOutSettlementLoading(true);
    if (target instanceof HTMLButtonElement) {
        target.disabled = true;
    }
    try {
        const response = await requestJson(`/api/landlord/buildings/${encodeURIComponent(context.buildingId)}/users/${encodeURIComponent(context.userId)}/move-out-settlement`);
        renderMoveOutSettlement(response?.data ?? {}, context);
    }
    catch (error) {
        closeMoveOutSettlementModal();
        handleLandlordError(error, "Unable to load move-out settlement.");
    }
    finally {
        setMoveOutSettlementLoading(false);
        if (target instanceof HTMLButtonElement) {
            target.disabled = false;
        }
    }
}
function renderApplications(rows) {
    applicationsBodyEl.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="10">No tenant applications found.</td>';
        applicationsBodyEl.append(row);
        renderDailyDashboard();
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const canReview = item.status === "pending";
        const identitySummary = summarizeResidentIdentity(item);
        const occupationSummary = summarizeResidentOccupation(item);
        row.innerHTML = `
      <td>${formatDateTime(item.createdAt)}</td>
      <td>${item.building?.name ?? item.building?.id ?? "-"}</td>
      <td>${item.houseNumber}</td>
      <td>${item.tenant?.fullName ?? "-"}</td>
      <td>${item.tenant?.email ?? "-"}<br />${item.tenant?.phone ?? "-"}</td>
      <td>${escapeHtml(identitySummary)}</td>
      <td>${escapeHtml(occupationSummary.title)}${occupationSummary.details
            ? `<br /><small>${escapeHtml(occupationSummary.details)}</small>`
            : ""}</td>
      <td>${item.status}</td>
      <td>${item.note ?? "-"}</td>
      <td>
        ${canReview
            ? `<div class="decision-actions">
                <button type="button" data-action="approve" data-id="${item.id}">Approve</button>
                <button type="button" data-action="reject" data-id="${item.id}" class="btn-danger">Reject</button>
              </div>`
            : "-"}
      </td>
    `;
        applicationsBodyEl.append(row);
    });
    renderDailyDashboard();
}
function getResidentDepositDueKsh(resident) {
    const requiredKsh = Number(resident?.depositRequiredKsh);
    if (!Number.isFinite(requiredKsh) || requiredKsh <= 0) {
        return 0;
    }
    return Math.max(0, Math.round(requiredKsh - Math.max(0, Number(resident?.depositPaidKsh ?? 0))));
}
function sumRentMonth(rows) {
    const total = { rentKsh: 0, paidKsh: 0, dueKsh: 0, penaltyDueKsh: 0, earlierDueKsh: 0, receivedKsh: 0, billedHouses: 0 };
    (Array.isArray(rows) ? rows : []).forEach((item) => {
        const month = item?.rentMonth;
        if (!month)
            return;
        total.rentKsh += Number(month.rentKsh) || 0;
        total.paidKsh += Number(month.paidKsh) || 0;
        total.dueKsh += Number(month.dueKsh) || 0;
        total.penaltyDueKsh += Number(month.penaltyDueKsh) || 0;
        total.earlierDueKsh += Number(month.earlierDueKsh) || 0;
        total.receivedKsh += Number(month.receivedKsh) || 0;
        if (Number(month.rentKsh) > 0)
            total.billedHouses += 1;
    });
    return total;
}
function renderRentStatus(rows) {
    rentStatusBodyEl.replaceChildren();
    const visibleRows = [...getRowsForFocusedBuilding(rows)].sort(compareStableRoomOrder);
    const month = sumRentMonth(visibleRows);
    if (rentMonthExpectedEl instanceof HTMLElement)
        rentMonthExpectedEl.textContent = formatCurrency(month.rentKsh);
    if (rentMonthCollectedEl instanceof HTMLElement)
        rentMonthCollectedEl.textContent = formatCurrency(month.paidKsh);
    if (rentMonthReceivedEl instanceof HTMLElement)
        rentMonthReceivedEl.textContent = month.receivedKsh !== month.paidKsh ? `${formatCurrency(month.receivedKsh)} received this month` : "";
    if (rentMonthUnpaidEl instanceof HTMLElement)
        rentMonthUnpaidEl.textContent = formatCurrency(month.dueKsh);
    if (rentMonthEarlierEl instanceof HTMLElement)
        rentMonthEarlierEl.textContent = month.earlierDueKsh + month.penaltyDueKsh > 0 ? `+ ${formatCurrency(month.earlierDueKsh + month.penaltyDueKsh)} from earlier months and late fees` : "";
    if (rentMonthRateEl instanceof HTMLElement)
        rentMonthRateEl.textContent = month.rentKsh > 0 ? `${Math.floor(month.paidKsh / month.rentKsh * 100)}%` : "No rent scheduled";
    if (rentMonthHouseCountEl instanceof HTMLElement)
        rentMonthHouseCountEl.textContent = `${month.billedHouses} houses billed`;
    if (visibleRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="14">No rent status data for the current building.</td>';
        rentStatusBodyEl.append(row);
        return;
    }
    visibleRows.forEach((item) => {
        const row = document.createElement("tr");
        const buildingLabel = getBuildingDisplayNameById(item.buildingId, "-");
        const currentDueKsh = Number(item.rentMonth?.dueKsh ?? item.currentMonthOutstandingKsh ?? item.balanceKsh ?? 0);
        const latePenaltyKsh = Math.max(0, Number(item.currentMonthLatePenaltyKsh ?? 0));
        const totalOutstandingKsh = Number(item.balanceKsh ?? currentDueKsh ?? 0);
        const quickPaymentAmountKsh = Math.max(0, totalOutstandingKsh || currentDueKsh);
        const billingMonth = monthKeyFromValue(item.dueDate) || currentBillingMonth();
        const latestPaymentBillingMonth = String(item.latestPaymentBillingMonth || "").trim();
        const latestPaymentRecordedAt = String(item.latestPaymentRecordedAt || item.latestPaymentAt || "").trim();
        const canRecordPayment = quickPaymentAmountKsh > 0;
        const rentVisualState = getRentCollectionVisualState(item);
        const depositDueKsh = getResidentDepositDueKsh(findResidentDirectoryEntry(item.buildingId, item.houseNumber));
        row.className = tableRowToneClass(rentVisualState.toneClass);
        row.innerHTML = `
      <td>${escapeHtml(buildingLabel)}</td>
      <td>${item.houseNumber}</td>
      <td>${renderTableStatusPill(rentVisualState.label, rentVisualState.toneClass)}</td>
      <td>${formatCurrency(item.monthlyRentKsh)}</td>
      <td>${formatCurrency(item.rentMonth?.paidKsh ?? item.currentMonthPaidKsh ?? item.paidAmountKsh ?? 0)}</td>
      <td>${formatCurrency(latePenaltyKsh)}</td>
      <td>${formatCurrency(currentDueKsh)}</td>
      <td>${Number(item.creditKsh) > 0 && !Number(item.rentMonth?.earlierDueKsh ?? item.arrearsKsh) ? `Credit ${formatCurrency(item.creditKsh)}` : formatCurrency(item.rentMonth?.earlierDueKsh ?? item.arrearsKsh ?? 0)}${depositDueKsh > 0 ? `<br /><small>Deposit due ${escapeHtml(formatCurrency(depositDueKsh))}</small>` : ""}</td>
      <td>${escapeHtml(formatBillingMonth(billingMonth))}</td>
      <td>${formatDateTime(item.dueDate)}</td>
      <td>${escapeHtml(latestPaymentBillingMonth ? formatBillingMonth(latestPaymentBillingMonth) : "-")}</td>
      <td>${escapeHtml(latestPaymentRecordedAt ? formatDateTime(latestPaymentRecordedAt) : "-")}</td>
      <td>${item.latestPaymentReference ?? "-"}</td>
      <td>
        ${canRecordPayment
            ? `<button
                type="button"
                data-action="prefill-rent-payment"
                data-building-id="${escapeHtml(item.buildingId)}"
                data-house-number="${escapeHtml(item.houseNumber)}"
                data-billing-month="${escapeHtml(billingMonth)}"
                data-amount-ksh="${escapeHtml(quickPaymentAmountKsh)}"
              >
                Record Payment
              </button>`
            : "-"}
      </td>
    `;
        rentStatusBodyEl.append(row);
    });
}
function renderOverviewCollections(rows) {
    if (!(overviewCollectionsBodyEl instanceof HTMLElement)) {
        return;
    }
    overviewCollectionsBodyEl.replaceChildren();
    const visibleRows = getRowsForFocusedBuilding(rows);
    const visibleResidentRows = getRowsForFocusedBuilding(state.residentDirectory);
    const rowByRoomKey = new Map(visibleRows.map((item) => [
        `${getRecordBuildingId(item)}::${normalizeHouse(item.houseNumber)}`,
        item
    ]));
    visibleResidentRows.forEach((resident) => {
        const key = `${getRecordBuildingId(resident)}::${normalizeHouse(resident.houseNumber)}`;
        if (!key.endsWith("::") && !rowByRoomKey.has(key)) {
            rowByRoomKey.set(key, {
                buildingId: resident.buildingId,
                houseNumber: resident.houseNumber,
                monthlyRentKsh: resident.monthlyRentKsh ?? resident.configuredMonthlyRentKsh ?? 0,
                balanceKsh: 0,
                currentMonthOutstandingKsh: 0
            });
        }
    });
    const allHouseRows = [...rowByRoomKey.values()];
    if (allHouseRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="12">No houses found for the current building.</td>';
        overviewCollectionsBodyEl.append(row);
        return;
    }
    const rankedRows = allHouseRows.sort(compareStableRoomOrder);
    rankedRows.forEach((item) => {
        const row = document.createElement("tr");
        const buildingLabel = getBuildingDisplayNameById(item.buildingId, "-");
        const resident = findResidentDirectoryEntry(item.buildingId, item.houseNumber);
        const utilitySummary = resident ? getResidentUtilityRoomSummary(resident) : null;
        const monthlyRentKsh = resident
            ? getResidentMonthlyRentKsh(resident)
            : Number(item.monthlyRentKsh ?? 0);
        const paidThisMonthKsh = resident
            ? getResidentCurrentMonthRentPaidKsh(resident)
            : Number(item.currentMonthPaidKsh ?? item.paidAmountKsh ?? 0);
        const latePenaltyKsh = resident
            ? getResidentCurrentLatePenaltyKsh(resident)
            : Math.max(0, Number(item.currentMonthLatePenaltyKsh ?? 0));
        const dueThisMonthKsh = resident
            ? getResidentDueThisMonthKsh(resident, utilitySummary)
            : Number(item.currentMonthOutstandingKsh ?? item.balanceKsh ?? 0);
        const totalOutstandingKsh = resident
            ? getResidentOperationalOutstandingKsh(resident, utilitySummary)
            : Number(item.balanceKsh ?? dueThisMonthKsh ?? 0);
        const isVacant = Boolean(resident &&
            !resident.hasActiveResident &&
            !resident.residentUserId &&
            !resident.residentName);
        const rentVisualState = isVacant
            ? { label: "Vacant", toneClass: "is-muted" }
            : resident
                ? {
                    label: getResidentBillingStatusLabel(resident),
                    toneClass: getResidentBillingToneClass(resident, utilitySummary)
                }
                : getRentCollectionVisualState(item);
        const latestPayment = Number(item.latestPaymentAmountKsh ?? 0) > 0
            ? formatCurrency(item.latestPaymentAmountKsh)
            : "-";
        const latestPaymentBillingMonth = String(item.latestPaymentBillingMonth || "").trim();
        const latestPaymentRecordedAt = String(item.latestPaymentRecordedAt || item.latestPaymentAt || "").trim();
        row.className = `${tableRowToneClass(rentVisualState.toneClass)} is-clickable`;
        row.dataset.buildingId = item.buildingId;
        row.dataset.houseNumber = item.houseNumber;
        row.innerHTML = `
      <td>${escapeHtml(buildingLabel)}</td>
      <td>${escapeHtml(item.houseNumber)}</td>
      <td>${renderTableStatusPill(rentVisualState.label, rentVisualState.toneClass)}</td>
      <td>${escapeHtml(formatCurrency(monthlyRentKsh))}</td>
      <td>${escapeHtml(formatCurrency(paidThisMonthKsh))}</td>
      <td>${escapeHtml(formatCurrency(latePenaltyKsh))}</td>
      <td>${escapeHtml(formatCurrency(dueThisMonthKsh))}</td>
      <td>${escapeHtml(formatCurrency(totalOutstandingKsh))}</td>
      <td>${escapeHtml(latestPayment)}</td>
      <td>${escapeHtml(latestPaymentBillingMonth ? formatBillingMonth(latestPaymentBillingMonth) : "-")}</td>
      <td>${escapeHtml(latestPaymentRecordedAt ? formatDateTime(latestPaymentRecordedAt) : "-")}</td>
      <td>
        <button
          type="button"
          data-action="house-actions"
          data-building-id="${escapeHtml(item.buildingId)}"
          data-house-number="${escapeHtml(item.houseNumber)}"
        >
          Actions
        </button>
      </td>
    `;
        overviewCollectionsBodyEl.append(row);
    });
}
function getLatestRoomSettlement(buildingId, houseNumber) {
    const normalizedBuildingId = normalizeLookupBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouse(houseNumber);
    return (Array.isArray(state.moveOutSettlements) ? state.moveOutSettlements : [])
        .filter((item) => normalizeLookupBuildingId(item?.buildingId) === normalizedBuildingId &&
        normalizeHouse(item?.houseNumber) === normalizedHouseNumber)
        .sort((left, right) => compareIsoDateDesc(left?.createdAt, right?.createdAt))[0] ?? null;
}
function formatRoomLedgerSettlement(settlement) {
    if (!settlement) {
        return "";
    }
    const refundKsh = Math.max(0, utilityAmount(settlement.depositRefundKsh));
    const debtKsh = Math.max(0, utilityAmount(settlement.amountKsh));
    if (refundKsh > 0 && settlement.status === "deposit_refund_due") {
        return `Refund due ${formatCurrency(refundKsh)}`;
    }
    if (refundKsh > 0 && settlement.status === "deposit_refunded") {
        return `Refund paid ${formatCurrency(refundKsh)}`;
    }
    if (settlement.status === "resident_debt_open") {
        return `Resident debt ${formatCurrency(debtKsh)}`;
    }
    if (settlement.status === "resident_debt_closed") {
        return `Debt collected ${formatCurrency(debtKsh)}`;
    }
    if (settlement.status === "settled_by_deposit") {
        return "Settled by deposit";
    }
    return "";
}
function renderRoomLedgerActions(resident, totalBalanceKsh) {
    const buildingId = String(resident?.buildingId ?? "").trim();
    const houseNumber = normalizeHouse(resident?.houseNumber);
    const residentUserId = String(resident?.residentUserId ?? "").trim();
    const residentName = String(resident?.residentName ?? "Resident").trim() || "Resident";
    const hasResident = Boolean(residentUserId ||
        resident?.hasActiveResident ||
        String(resident?.residentName ?? "").trim());
    const buttons = [
        `<button type="button" data-action="open-room-account" data-building-id="${escapeHtml(buildingId)}" data-house-number="${escapeHtml(houseNumber)}">Manage</button>`
    ];
    if (!hasResident && !isCaretakerRole()) {
        buttons.push(`<button type="button" data-action="open-direct-tenant-drawer" data-building-id="${escapeHtml(buildingId)}" data-house-number="${escapeHtml(houseNumber)}">Start move-in</button>`);
    }
    if (hasResident && residentUserId) {
        buttons.push(`<button type="button" class="btn-danger" data-action="remove-resident" data-building-id="${escapeHtml(buildingId)}" data-house-number="${escapeHtml(houseNumber)}" data-user-id="${escapeHtml(residentUserId)}" data-resident-name="${escapeHtml(residentName)}">Clear</button>`);
    }
    if (!hasResident && !isCaretakerRole() && totalBalanceKsh > 0) {
        buttons.push(`<button type="button" class="btn-danger" data-action="write-off-room-balance" data-building-id="${escapeHtml(buildingId)}" data-house-number="${escapeHtml(houseNumber)}" data-amount-ksh="${escapeHtml(totalBalanceKsh)}">Clear Balance</button>`);
    }
    if (!hasResident && !isCaretakerRole() && totalBalanceKsh <= 0) {
        buttons.push(`<button type="button" class="btn-danger" data-action="remove-room" data-building-id="${escapeHtml(buildingId)}" data-house-number="${escapeHtml(houseNumber)}">Remove House</button>`);
    }
    return `<div class="resident-row-actions room-ledger-actions">${buttons.join("")}</div>`;
}
function renderRoomLedger(rows) {
    if (!(roomLedgerBodyEl instanceof HTMLElement)) {
        return;
    }
    const allRows = Array.isArray(rows) ? rows : [];
    const visibleRows = getVisibleResidentDirectoryRows(allRows);
    const singleBuildingView = Boolean(getUtilityLedgerBuildingId());
    const roomLedgerColumnCount = singleBuildingView ? 10 : 11;
    if (roomLedgerTableEl instanceof HTMLTableElement) {
        roomLedgerTableEl.classList.toggle("is-single-building", singleBuildingView);
    }
    roomLedgerBodyEl.replaceChildren();
    const totals = visibleRows.reduce((summary, resident) => {
        const hasResident = resident?.hasActiveResident || resident?.residentUserId || resident?.residentName;
        const utilitySummary = getResidentUtilityRoomSummary(resident);
        const totalBalanceKsh = getResidentOperationalOutstandingKsh(resident, utilitySummary);
        const latestSettlement = getLatestRoomSettlement(resident?.buildingId, resident?.houseNumber);
        summary.balanceKsh += Math.max(0, utilityAmount(totalBalanceKsh));
        summary.depositKsh += Math.max(0, utilityAmount(resident?.depositKsh));
        summary.refundKsh +=
            latestSettlement?.status === "deposit_refund_due"
                ? Math.max(0, utilityAmount(latestSettlement.depositRefundKsh))
                : 0;
        if (hasResident) {
            summary.occupied += 1;
        }
        else {
            summary.vacant += 1;
        }
        return summary;
    }, { balanceKsh: 0, depositKsh: 0, refundKsh: 0, occupied: 0, vacant: 0 });
    if (roomLedgerSummaryEl instanceof HTMLElement) {
        roomLedgerSummaryEl.textContent =
            `${visibleRows.length} house${visibleRows.length === 1 ? "" : "s"} | ` +
                `${totals.occupied} occupied | ${totals.vacant} vacant | ` +
                `Outstanding ${formatCurrency(totals.balanceKsh)} | ` +
                `Deposits ${formatCurrency(totals.depositKsh)} | ` +
                `Refund due ${formatCurrency(totals.refundKsh)}`;
    }
    if (allRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td class="table-cell-full" colspan="${roomLedgerColumnCount}">No houses found for this selection.</td>`;
        roomLedgerBodyEl.append(row);
        return;
    }
    if (visibleRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td class="table-cell-full" colspan="${roomLedgerColumnCount}">No houses matched "${escapeHtml(state.residentSearchQuery)}".</td>`;
        roomLedgerBodyEl.append(row);
        return;
    }
    visibleRows.forEach((resident) => {
        const row = document.createElement("tr");
        const hasResident = resident.hasActiveResident || resident.residentUserId || resident.residentName;
        const utilitySummary = getResidentUtilityRoomSummary(resident);
        const latestSettlement = getLatestRoomSettlement(resident.buildingId, resident.houseNumber);
        const buildingLabel = resident.buildingName ?? resident.buildingId ?? "-";
        const buildingCell = singleBuildingView ? "" : `<td>${escapeHtml(buildingLabel)}</td>`;
        const houseNumber = normalizeHouse(resident.houseNumber);
        const residentName = hasResident
            ? getResidentDisplayName(resident)
            : "Vacant";
        const residentPhone = hasResident ? resident.residentPhone ?? "" : "";
        const occupancy = hasResident
            ? isResidentPendingVerification(resident)
                ? "Pending review"
                : "Active"
            : "Vacant";
        const occupancyClass = hasResident
            ? isResidentPendingVerification(resident)
                ? "is-pending"
                : "is-active"
            : "is-vacant";
        const billingStatus = hasResident
            ? getResidentBillingStatusLabel(resident)
            : formatRoomLedgerSettlement(latestSettlement) || "Vacant";
        const billingToneClass = getResidentBillingToneClass(resident, utilitySummary);
        const rentCurrentDueKsh = getResidentCurrentRentDueKsh(resident);
        const rentArrearsKsh = getResidentRentArrearsKsh(resident);
        const rentBalanceKsh = Math.max(rentCurrentDueKsh + rentArrearsKsh, Math.max(0, utilityAmount(resident.rentBalanceKsh) - getResidentRentNotYetDueKsh(resident)));
        const monthlyRentKsh = getResidentMonthlyRentKsh(resident);
        const utilityOpenKsh = Math.max(getResidentUtilityBalanceKsh(resident), utilityAmount(utilitySummary?.totalOpenBalanceKsh));
        const utilityStatus = utilitySummary
            ? renderUtilityStatusAction(utilitySummary)
            : '<span class="utility-status clear">No utility balance</span>';
        const chargeBalanceKsh = getResidentExpenseBalanceKsh(resident);
        const totalBalanceKsh = getResidentOperationalOutstandingKsh(resident, utilitySummary);
        const depositKsh = Math.max(0, utilityAmount(resident.depositKsh));
        const settlementText = hasResident
            ? ""
            : formatRoomLedgerSettlement(latestSettlement);
        const nextDueDate = getResidentNextDueDate(resident);
        const dueOrRefund = settlementText
            ? settlementText
            : nextDueDate
                ? formatDateTime(nextDueDate)
                : "-";
        row.className = ["account-drilldown-row", "room-ledger-row", tableRowToneClass(billingToneClass)]
            .filter(Boolean)
            .join(" ");
        row.dataset.action = "open-room-account-row";
        row.dataset.buildingId = String(resident.buildingId ?? "");
        row.dataset.houseNumber = houseNumber;
        row.tabIndex = 0;
        row.setAttribute("role", "link");
        row.setAttribute("title", `Open house account ${houseNumber}`);
        row.innerHTML = `
      ${buildingCell}
      <td><strong>${escapeHtml(houseNumber)}</strong></td>
      <td>
        <strong>${escapeHtml(residentName)}</strong>
        ${residentPhone ? `<br /><small>${escapeHtml(residentPhone)}</small>` : ""}
        ${hasResident ? `<br /><small>${resident.portalAccessStatus === "setup_pending" ? "Portal setup pending" : "Portal login ready"}</small>` : ""}
      </td>
      <td>
        <span class="room-ledger-status ${occupancyClass}">${escapeHtml(occupancy)}</span>
        <span class="table-status-pill room-ledger-billing-note ${billingToneClass}">${escapeHtml(billingStatus)}</span>
      </td>
      <td>
        <strong>${escapeHtml(formatCurrency(rentBalanceKsh))}</strong>
        <small>Monthly ${escapeHtml(formatCurrency(monthlyRentKsh))}</small>
      </td>
      <td>${resident?.depositNeedsCheck ? renderTableStatusPill("To check", "is-warning") : escapeHtml(formatCurrency(depositKsh))}</td>
      <td>
        <strong>${escapeHtml(formatCurrency(utilityOpenKsh))}</strong>
        <span class="room-ledger-utility-status">${utilityStatus}</span>
      </td>
      <td>${escapeHtml(formatCurrency(chargeBalanceKsh))}</td>
      <td><strong>${escapeHtml(formatCurrency(totalBalanceKsh))}</strong></td>
      <td>${escapeHtml(dueOrRefund)}</td>
      <td>${renderRoomLedgerActions(resident, totalBalanceKsh)}</td>
    `;
        roomLedgerBodyEl.append(row);
    });
}
function renderResidentDirectory(rows) {
    const allRows = Array.isArray(rows) ? rows : [];
    renderResidentsOverview(allRows);
    const filteredRows = getVisibleResidentDirectoryRows(allRows);
    const singleBuildingView = Boolean(getUtilityLedgerBuildingId());
    const residentDirectoryColumnCount = singleBuildingView ? 12 : 13;
    if (residentSourceTableEl instanceof HTMLTableElement) {
        residentSourceTableEl.classList.toggle("is-single-building", singleBuildingView);
    }
    updateResidentsSearchSummary(allRows.length, filteredRows.length);
    renderUtilityRoomSummary(state.bills);
    renderRoomLedger(allRows);
    if (!(residentsBodyEl instanceof HTMLElement)) {
        return;
    }
    residentsBodyEl.replaceChildren();
    if (allRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td class="table-cell-full" colspan="${residentDirectoryColumnCount}">No houses found for this selection.</td>`;
        residentsBodyEl.append(row);
        return;
    }
    if (filteredRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td class="table-cell-full" colspan="${residentDirectoryColumnCount}">No houses matched "${escapeHtml(state.residentSearchQuery)}".</td>`;
        residentsBodyEl.append(row);
        return;
    }
    filteredRows.forEach((resident) => {
        const row = document.createElement("tr");
        const hasResident = resident.hasActiveResident || resident.residentUserId || resident.residentName;
        const utilitySummary = getResidentUtilityRoomSummary(resident);
        const billingStatus = hasResident ? getResidentBillingStatusLabel(resident) : "-";
        const billingToneClass = getResidentBillingToneClass(resident, utilitySummary);
        const latePenalty = hasResident
            ? formatCurrency(getResidentCurrentLatePenaltyKsh(resident))
            : "-";
        const outstandingBalanceKsh = getResidentOperationalOutstandingKsh(resident, utilitySummary);
        const outstandingBalance = hasResident ? formatCurrency(outstandingBalanceKsh) : "-";
        const nextDueDate = getResidentNextDueDate(resident);
        const dueDate = hasResident && nextDueDate ? formatDateTime(nextDueDate) : "-";
        const buildingLabel = resident.buildingName ?? resident.buildingId ?? "-";
        const buildingCell = singleBuildingView ? "" : `<td>${escapeHtml(buildingLabel)}</td>`;
        const occupancy = hasResident
            ? isResidentPendingVerification(resident)
                ? "Pending review"
                : "Active"
            : "Vacant";
        const residentName = hasResident ? getResidentDisplayName(resident) : "Vacant";
        const residentPhone = hasResident ? resident.residentPhone ?? "-" : "-";
        const identitySummary = hasResident ? summarizeResidentIdentity(resident) : "-";
        const occupationSummary = hasResident
            ? summarizeResidentOccupation(resident)
            : { title: "-", details: "" };
        const emergencySummary = hasResident ? summarizeEmergencyContact(resident) : "-";
        const rowActions = [
            `<button
        type="button"
        data-action="open-room-account"
        data-building-id="${escapeHtml(resident.buildingId)}"
        data-house-number="${escapeHtml(resident.houseNumber)}"
      >
        Manage
      </button>`
        ];
        if (!hasResident && !isCaretakerRole()) {
            rowActions.push(`<button
          type="button"
          data-action="open-direct-tenant-drawer"
          data-building-id="${escapeHtml(resident.buildingId)}"
          data-house-number="${escapeHtml(resident.houseNumber)}"
        >
          Add Tenant
        </button>`);
        }
        row.innerHTML = `
      ${buildingCell}
      <td>${escapeHtml(resident.houseNumber)}</td>
      <td>${escapeHtml(occupancy)}</td>
      <td>${escapeHtml(residentName)}</td>
      <td>${escapeHtml(residentPhone)}</td>
      <td>${escapeHtml(identitySummary)}</td>
      <td>${escapeHtml(occupationSummary.title)}${occupationSummary.details
            ? `<br /><small>${escapeHtml(occupationSummary.details)}</small>`
            : ""}</td>
      <td>${escapeHtml(emergencySummary)}</td>
      <td>${renderTableStatusPill(billingStatus, billingToneClass)}</td>
      <td>${escapeHtml(latePenalty)}</td>
      <td>${escapeHtml(outstandingBalance)}</td>
      <td>${escapeHtml(dueDate)}</td>
      <td>
        <div class="resident-row-actions">
          ${rowActions.join("")}
        </div>
      </td>
    `;
        residentsBodyEl.append(row);
    });
}
function renderResidentDrawer(resident) {
    if (!(residentDrawerBodyEl instanceof HTMLElement)) {
        return;
    }
    if (!resident) {
        residentDrawerBodyEl.textContent = "Resident not found.";
        return;
    }
    const hasResident = resident.hasActiveResident || resident.residentUserId || resident.residentName;
    const rentEnabled = isResidentRentEnabled(resident);
    const billingStatus = hasResident ? getResidentBillingStatusLabel(resident) : "-";
    const outstandingBalanceKsh = getResidentOutstandingBalanceKsh(resident);
    const totalOutstanding = hasResident ? formatCurrency(outstandingBalanceKsh) : "-";
    const nextDueDate = getResidentNextDueDate(resident);
    const nextDue = hasResident && nextDueDate ? formatDateTime(nextDueDate) : "-";
    const latestReceipt = hasResident ? resident.latestRentPaymentReference ?? "-" : "-";
    const latestPaidAt = hasResident && resident.latestRentPaymentAt
        ? formatDateTime(resident.latestRentPaymentAt)
        : "-";
    const waterMeter = normalizeUtilityMeterNumber(resident.waterMeterNumber) || "Missing";
    const electricityMeter = normalizeUtilityMeterNumber(resident.electricityMeterNumber) || "Missing";
    const members = Number(resident.householdMembers ?? 0);
    const buildingLabel = resident.buildingName ?? resident.buildingId ?? "-";
    const residentName = hasResident ? getResidentDisplayName(resident) : "Vacant";
    const residentPhone = hasResident ? resident.residentPhone ?? "-" : "-";
    const occupancyLabel = hasResident
        ? isResidentPendingVerification(resident)
            ? "Pending review"
            : "Active"
        : "Vacant";
    const roomIssues = Array.isArray(state.tickets)
        ? state.tickets.filter((ticket) => ticket.buildingId === resident.buildingId &&
            normalizeHouse(ticket.houseNumber) === normalizeHouse(resident.houseNumber))
        : [];
    const roomIssuesSummary = roomIssues.length === 0
        ? '<p class="status-text">No house issues recorded for this house.</p>'
        : `<div class="stack-list">${roomIssues
            .slice(0, 4)
            .map((ticket) => `
              <article class="package-card">
                <p class="status-text">${escapeHtml(ticket.queue)} • ${escapeHtml(ticket.status)} • ${formatDateTime(ticket.createdAt)}</p>
                <h4>${escapeHtml(ticket.title)}</h4>
                <p class="status-text">${escapeHtml(ticket.details || "No extra details recorded.")}</p>
              </article>
            `)
            .join("")}</div>`
            + (roomIssues.length > 4
                ? `<p class="status-text">Showing 4 of ${roomIssues.length} issue(s) for this house.</p>`
                : "");
    const roomUtilityBills = getResidentUtilityBills(resident);
    const roomUtilityPayments = getResidentUtilityPayments(resident);
    const roomExpenditures = getResidentRoomExpenditures(resident);
    const overappliedUtilityBills = getResidentOverappliedUtilityBills(roomUtilityBills);
    const roomUtilityPaidKsh = roomUtilityPayments.reduce((sum, item) => sum + Number(item?.amountKsh ?? 0), 0);
    const roomExpenditureTotalKsh = roomExpenditures.reduce((sum, item) => sum + Number(item?.amountKsh ?? 0), 0);
    const latestLedgerBillingMonth = roomUtilityBills
        .map((item) => toBillingMonth(item?.billingMonth))
        .filter(Boolean)
        .sort()
        .at(-1);
    const latestLedgerBillingLabel = latestLedgerBillingMonth
        ? formatBillingMonth(latestLedgerBillingMonth)
        : "No posted utility bills";
    const roomLedgerSummary = [
        `${roomUtilityBills.length} bill${roomUtilityBills.length === 1 ? "" : "s"}`,
        `${roomUtilityPayments.length} payment${roomUtilityPayments.length === 1 ? "" : "s"}`,
        `${roomExpenditures.length} charge${roomExpenditures.length === 1 ? "" : "s"}`
    ].join(" • ");
    const roomLedgerFlags = [];
    if (overappliedUtilityBills.length > 0) {
        roomLedgerFlags.push(`${overappliedUtilityBills.length} utility bill${overappliedUtilityBills.length === 1 ? "" : "s"} ${overappliedUtilityBills.length === 1 ? "has" : "have"} payments above the posted charge. Review allocation history.`);
    }
    if (roomExpenditureTotalKsh > 0) {
        roomLedgerFlags.push(`Room-specific charges total ${formatCurrency(roomExpenditureTotalKsh)} and should count toward the resident outstanding balance.`);
    }
    const agreementPayload = sameResidentKey(state.selectedResident, resident) && state.selectedResidentAgreement
        ? state.selectedResidentAgreement
        : null;
    const agreement = agreementPayload?.agreement ??
        (resident.identityNumber ||
            resident.occupationStatus ||
            resident.occupationLabel ||
            resident.organizationName ||
            resident.emergencyContactName
            ? {
                identityType: resident.identityType,
                identityNumber: resident.identityNumber,
                occupationStatus: resident.occupationStatus,
                occupationLabel: resident.occupationLabel,
                organizationName: resident.organizationName,
                organizationLocation: resident.organizationLocation,
                emergencyContactName: resident.emergencyContactName,
                emergencyContactPhone: resident.emergencyContactPhone,
                updatedAt: resident.agreementUpdatedAt
            }
            : null);
    const agreementResident = agreementPayload?.resident ?? null;
    const agreementError = sameResidentKey(state.selectedResident, resident) && state.selectedResidentAgreementError
        ? state.selectedResidentAgreementError
        : "";
    const agreementStatusText = state.residentAgreementLoading
        ? "Loading tenant agreement..."
        : agreement?.status === "awaiting_resident"
            ? "Agreement terms saved. Waiting for the resident to acknowledge."
            : agreement?.status === "verified"
                ? `Acknowledged by ${agreement.acceptedByName || "resident"} on ${formatDateTime(agreement.acceptedAt)}${agreement.acceptanceMethod === "staff_witnessed" ? " (in person)" : " (resident portal)"}.`
                : agreement?.updatedAt
                    ? `Agreement last updated ${formatDateTime(agreement.updatedAt)}. Acknowledgment has not been requested.`
                    : hasResident
                        ? "No tenant agreement saved yet for this active resident."
                        : "Assign an active resident before capturing agreement details.";
    const canEditAgreement = hasResident && !isCaretakerRole();
    const disabledAttr = canEditAgreement ? "" : "disabled";
    const identitySummary = agreement?.identityNumber
        ? `${formatAgreementIdentityType(agreement.identityType)} • ${agreement.identityNumber}`
        : "Not recorded";
    const workSchoolSummary = agreement?.organizationName
        ? `${agreement.organizationName}${agreement.organizationLocation ? ` • ${agreement.organizationLocation}` : ""}`
        : "Not recorded";
    const leaseSummary = agreement?.leaseStartDate || agreement?.leaseEndDate
        ? `${agreement?.leaseStartDate ? formatDateOnly(agreement.leaseStartDate) : "open"} -> ${agreement?.leaseEndDate ? formatDateOnly(agreement.leaseEndDate) : "ongoing"}`
        : "Not recorded";
    const monthlyRentKsh = getResidentMonthlyRentKsh(resident, agreement);
    const currentRentDueKsh = getResidentCurrentRentDueKsh(resident, agreement);
    const rentArrearsKsh = getResidentRentArrearsKsh(resident, agreement);
    const utilityBalanceKsh = getResidentUtilityBalanceKsh(resident);
    const currentUtilityDueKsh = getResidentCurrentUtilityDueKsh(resident);
    const utilityArrearsKsh = getResidentUtilityArrearsKsh(resident);
    const expenseBalanceKsh = getResidentExpenseBalanceKsh(resident);
    const currentMonthRentPaidKsh = getResidentCurrentMonthRentPaidKsh(resident, agreement);
    const currentMonthLatePenaltyKsh = getResidentCurrentLatePenaltyKsh(resident);
    const monthlyRent = hasResident && monthlyRentKsh > 0 ? formatCurrency(monthlyRentKsh) : "-";
    const currentRentDue = hasResident && (rentEnabled || currentRentDueKsh > 0)
        ? formatCurrency(currentRentDueKsh)
        : "-";
    const rentArrears = hasResident && (rentEnabled || rentArrearsKsh > 0)
        ? formatCurrency(rentArrearsKsh)
        : "-";
    const currentLatePenalty = hasResident && (rentEnabled || currentMonthLatePenaltyKsh > 0)
        ? formatCurrency(currentMonthLatePenaltyKsh)
        : "-";
    const currentUtilityDue = hasResident ? formatCurrency(currentUtilityDueKsh) : "-";
    const utilityArrears = hasResident ? formatCurrency(utilityArrearsKsh) : "-";
    const utilityBalance = hasResident ? formatCurrency(utilityBalanceKsh) : "-";
    const expenseBalance = hasResident ? formatCurrency(expenseBalanceKsh) : "-";
    const totalRentPaidKsh = getResidentTotalRentPaidKsh(resident);
    const currentMonthRentPaid = hasResident && rentEnabled
        ? formatCurrency(currentMonthRentPaidKsh)
        : "-";
    const totalRentPaid = hasResident && rentEnabled
        ? formatCurrency(totalRentPaidKsh)
        : "-";
    const billingMode = rentEnabled ? "Rent + utilities" : "Utilities only";
    const compactDrawer = typeof window !== "undefined" &&
        window.matchMedia("(max-width: 680px)").matches;
    const roomProfileOpenAttr = compactDrawer ? "" : "open";
    const roomIssuesOpenAttr = compactDrawer ? "" : "open";
    const roomLedgerOpenAttr = compactDrawer ? "" : "open";
    const rentPaymentsOpenAttr = compactDrawer ? "" : "open";
    const rentProfileOpenAttr = compactDrawer ? "" : "open";
    const agreementOpenAttr = compactDrawer ? "" : "open";
    const canRecordCashPayment = hasResident && rentEnabled;
    const canEditRentProfile = rentEnabled &&
        !isCaretakerRole() &&
        canDisplayResidentBilling(resident) &&
        Number.isFinite(monthlyRentKsh) &&
        monthlyRentKsh > 0;
    const residentPaymentMonth = toMonthInputValue(resident.rentDueDate) || currentBillingMonth();
    const rentDueDateInputValue = resident.rentDueDate
        ? toDateTimeLocalInputValue(new Date(resident.rentDueDate))
        : "";
    const rentOverdueStartsAt = getResidentOverdueStartDate(resident);
    const rentOverdueStartInputValue = rentOverdueStartsAt
        ? toDateTimeLocalInputValue(new Date(rentOverdueStartsAt))
        : "";
    const rentGraceDays = Math.max(0, Number(resident.rentGraceDays ?? 0));
    const overdueStartSummary = rentOverdueStartsAt ? formatDateTime(rentOverdueStartsAt) : "-";
    const roomAccountButton = `
    <div class="resident-row-actions resident-drawer-actions">
      <button
        type="button"
        data-action="open-room-account"
        data-building-id="${escapeHtml(resident.buildingId)}"
        data-house-number="${escapeHtml(resident.houseNumber)}"
      >
        Open House Account
      </button>
    </div>
  `;
    residentDrawerBodyEl.innerHTML = `
    <div class="resident-summary">
      <p class="status-text">${escapeHtml(buildingLabel)} • House ${escapeHtml(resident.houseNumber)}</p>
      <h3>${escapeHtml(residentName)}</h3>
      <p class="status-text">Phone ${escapeHtml(residentPhone)}</p>
      ${roomAccountButton}
    </div>
    <div class="resident-grid resident-grid-primary">
      <div><span>Occupancy</span><strong>${escapeHtml(occupancyLabel)}</strong></div>
      <div><span>Household Members</span><strong>${members}</strong></div>
      <div><span>Billing Mode</span><strong>${escapeHtml(billingMode)}</strong></div>
      <div><span>Outstanding</span><strong>${escapeHtml(totalOutstanding)}</strong></div>
      <div><span>Next Due</span><strong>${escapeHtml(nextDue)}</strong></div>
      <div><span>Billing Status</span><strong>${escapeHtml(billingStatus)}</strong></div>
      ${rentEnabled
        ? `<div class="resident-grid-card-highlight"><span>Monthly Rent</span><strong>${escapeHtml(monthlyRent)}</strong></div>
      <div class="resident-grid-card-highlight"><span>Current Rent Due</span><strong>${escapeHtml(currentRentDue)}</strong></div>
      <div><span>Rent Arrears</span><strong>${escapeHtml(rentArrears)}</strong></div>`
        : ""}
      <div><span>Utility Balance</span><strong>${escapeHtml(utilityBalance)}</strong></div>
      <div><span>House Charges</span><strong>${escapeHtml(expenseBalance)}</strong></div>
    </div>
    <p class="status-text resident-agreement-note">
      This drawer is a quick read-only preview. Tenant details, rent setup, payment recording,
      and account corrections are managed from the house account.
    </p>
    <details class="resident-drawer-panel resident-agreement-card" ${agreementOpenAttr}>
      <summary>
        <span>Tenant Details</span>
        <small>read-only preview</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <p class="status-text">${escapeHtml(agreementStatusText)}</p>
        <div class="resident-agreement-overview">
          <div><span>ID</span><strong>${escapeHtml(identitySummary)}</strong></div>
          <div><span>Occupation</span><strong>${escapeHtml(formatAgreementOccupationStatus(agreement?.occupationStatus))}</strong></div>
          <div><span>Work / School</span><strong>${escapeHtml(workSchoolSummary)}</strong></div>
          <div><span>Emergency Contact</span><strong>${escapeHtml(agreement?.emergencyContactName
        ? `${agreement.emergencyContactName}${agreement?.emergencyContactPhone ? ` • ${agreement.emergencyContactPhone}` : ""}`
        : "Not recorded")}</strong></div>
          <div><span>Lease</span><strong>${escapeHtml(leaseSummary)}</strong></div>
          <div><span>Deposit</span><strong>${escapeHtml(formatCurrency(Number(agreement?.depositKsh ?? resident.depositKsh ?? 0)))}</strong></div>
        </div>
        ${agreementResident
        ? `<p class="status-text resident-agreement-note">Active resident on this agreement: ${escapeHtml(agreementResident.fullName ?? residentName)} • ${escapeHtml(agreementResident.phone ?? residentPhone)}</p>`
        : ""}
        ${agreementError
        ? `<p class="status-text resident-agreement-error">${escapeHtml(agreementError)}</p>`
        : ""}
        ${roomAccountButton}
      </div>
    </details>
    ${rentEnabled
        ? `<details class="resident-drawer-panel" ${rentPaymentsOpenAttr}>
      <summary>
        <span>Rent + Payments</span>
        <small>managed in house account</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-grid resident-grid-secondary">
          <div><span>Monthly Rent</span><strong>${escapeHtml(monthlyRent)}</strong></div>
          <div><span>Current Rent Due</span><strong>${escapeHtml(currentRentDue)}</strong></div>
          <div><span>Late Fee</span><strong>${escapeHtml(currentLatePenalty)}</strong></div>
          <div><span>Rent Arrears</span><strong>${escapeHtml(rentArrears)}</strong></div>
          <div><span>This Month Paid</span><strong>${escapeHtml(currentMonthRentPaid)}</strong></div>
          <div><span>Total Rent Paid</span><strong>${escapeHtml(totalRentPaid)}</strong></div>
          <div><span>Latest Receipt</span><strong>${escapeHtml(latestReceipt)}</strong></div>
          <div><span>Latest Payment</span><strong>${escapeHtml(latestPaidAt)}</strong></div>
          <div><span>Overdue Starts</span><strong>${escapeHtml(overdueStartSummary)}</strong></div>
          <div><span>Grace Days</span><strong>${escapeHtml(String(rentGraceDays))}</strong></div>
        </div>
        ${roomAccountButton}
      </div>
    </details>`
        : ""}
    <details class="resident-drawer-panel" ${roomProfileOpenAttr}>
      <summary>
        <span>House Profile</span>
        <small>meters and billing context</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-grid resident-grid-secondary">
          <div><span>Water Meter</span><strong>${escapeHtml(waterMeter)}</strong></div>
          <div><span>Electric Meter</span><strong>${escapeHtml(electricityMeter)}</strong></div>
          <div><span>Current Utility Due</span><strong>${escapeHtml(currentUtilityDue)}</strong></div>
          <div><span>Utility Arrears</span><strong>${escapeHtml(utilityArrears)}</strong></div>
          <div><span>Utility Balance</span><strong>${escapeHtml(utilityBalance)}</strong></div>
          <div><span>House Charges</span><strong>${escapeHtml(expenseBalance)}</strong></div>
        </div>
        ${roomAccountButton}
      </div>
    </details>
    <details class="resident-drawer-panel" ${roomLedgerOpenAttr}>
      <summary>
        <span>House Ledger</span>
        <small>${escapeHtml(roomLedgerSummary)}</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-agreement-overview resident-ledger-overview">
          <div><span>Utility Outstanding</span><strong>${escapeHtml(utilityBalance)}</strong></div>
          <div><span>Utility Paid</span><strong>${escapeHtml(formatCurrency(roomUtilityPaidKsh))}</strong></div>
          <div><span>House Charges</span><strong>${escapeHtml(formatCurrency(roomExpenditureTotalKsh))}</strong></div>
          <div><span>Latest Bill Month</span><strong>${escapeHtml(latestLedgerBillingLabel)}</strong></div>
        </div>
        ${roomLedgerFlags.length > 0
        ? `<div class="resident-ledger-flags">${roomLedgerFlags
            .map((message) => `<p class="status-text resident-ledger-flag">${escapeHtml(message)}</p>`)
            .join("")}</div>`
        : ""}
        ${roomAccountButton}
      </div>
    </details>
    <details class="resident-drawer-panel" ${roomIssuesOpenAttr}>
      <summary>
        <span>House Issues</span>
        <small>${roomIssues.length} total</small>
      </summary>
      <div class="resident-drawer-panel-body">
        ${roomIssuesSummary}
      </div>
    </details>
  `;
    return;
    residentDrawerBodyEl.innerHTML = `
    <div class="resident-summary">
      <p class="status-text">${escapeHtml(buildingLabel)} • House ${escapeHtml(resident.houseNumber)}</p>
      <h3>${escapeHtml(residentName)}</h3>
      <p class="status-text">Phone ${escapeHtml(residentPhone)}</p>
      <div class="resident-row-actions resident-drawer-actions">
        <button
          type="button"
          data-action="open-room-account"
          data-building-id="${escapeHtml(resident.buildingId)}"
          data-house-number="${escapeHtml(resident.houseNumber)}"
        >
          Open Full House Account
        </button>
      </div>
    </div>
    <div class="resident-grid resident-grid-primary">
      <div><span>Occupancy</span><strong>${escapeHtml(occupancyLabel)}</strong></div>
      <div><span>Household Members</span><strong>${members}</strong></div>
      <div><span>Billing Mode</span><strong>${escapeHtml(billingMode)}</strong></div>
      ${rentEnabled
        ? `<div class="resident-grid-card-highlight"><span>Monthly Rent</span><strong>${escapeHtml(monthlyRent)}</strong></div>
      <div class="resident-grid-card-highlight"><span>Current Rent Due</span><strong>${escapeHtml(currentRentDue)}</strong></div>
      <div class="resident-grid-card-highlight"><span>Rent Arrears</span><strong>${escapeHtml(rentArrears)}</strong></div>
      <div><span>Utility Balance</span><strong>${escapeHtml(utilityBalance)}</strong></div>`
        : `<div class="resident-grid-card-highlight"><span>Current Utility Due</span><strong>${escapeHtml(currentUtilityDue)}</strong></div>
      <div class="resident-grid-card-highlight"><span>Utility Arrears</span><strong>${escapeHtml(utilityArrears)}</strong></div>
      <div><span>Utility Balance</span><strong>${escapeHtml(utilityBalance)}</strong></div>`}
      <div><span>Charge Overdue</span><strong>${escapeHtml(expenseBalance)}</strong></div>
      <div><span>Outstanding</span><strong>${escapeHtml(totalOutstanding)}</strong></div>
      <div><span>Billing Status</span><strong>${escapeHtml(billingStatus)}</strong></div>
      <div><span>Next Due</span><strong>${escapeHtml(nextDue)}</strong></div>
    </div>
    <details class="resident-drawer-panel" ${roomProfileOpenAttr}>
      <summary>
        <span>House Profile</span>
        <small>meters, billing context, identity</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-grid resident-grid-secondary">
          ${rentEnabled
        ? `<div><span>Latest Receipt</span><strong>${escapeHtml(latestReceipt)}</strong></div>
          <div><span>Latest Payment</span><strong>${escapeHtml(latestPaidAt)}</strong></div>
          <div><span>This Month Paid</span><strong>${escapeHtml(currentMonthRentPaid)}</strong></div>
          <div><span>All-Time Paid</span><strong>${escapeHtml(totalRentPaid)}</strong></div>`
        : `<div><span>Current Utility Due</span><strong>${escapeHtml(currentUtilityDue)}</strong></div>
          <div><span>Utility Arrears</span><strong>${escapeHtml(utilityArrears)}</strong></div>
          <div><span>Charge Overdue</span><strong>${escapeHtml(expenseBalance)}</strong></div>`}
          <div><span>Water Meter</span><strong>${escapeHtml(waterMeter)}</strong></div>
          <div><span>Electric Meter</span><strong>${escapeHtml(electricityMeter)}</strong></div>
          <div><span>ID / Passport</span><strong>${escapeHtml(identitySummary)}</strong></div>
          <div><span>Occupation</span><strong>${escapeHtml(agreement?.occupationLabel ||
        formatAgreementOccupationStatus(agreement?.occupationStatus))}</strong></div>
          <div><span>Work / School</span><strong>${escapeHtml(workSchoolSummary)}</strong></div>
          <div><span>Emergency Contact</span><strong>${escapeHtml(agreement?.emergencyContactName
        ? `${agreement.emergencyContactName}${agreement?.emergencyContactPhone ? ` • ${agreement.emergencyContactPhone}` : ""}`
        : "Not recorded")}</strong></div>
        </div>
      </div>
    </details>
    <details class="resident-drawer-panel" ${roomIssuesOpenAttr}>
      <summary>
        <span>House Issues</span>
        <small>${roomIssues.length} total</small>
      </summary>
      <div class="resident-drawer-panel-body">
        ${roomIssuesSummary}
      </div>
    </details>
    <details class="resident-drawer-panel" ${roomLedgerOpenAttr}>
      <summary>
        <span>House Ledger</span>
        <small>${escapeHtml(roomLedgerSummary)}</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <p class="status-text resident-agreement-note">
          One place for house utility bills, utility payments, and house-specific charges.
        </p>
        <div class="resident-agreement-overview resident-ledger-overview">
          <div><span>Utility Outstanding</span><strong>${escapeHtml(utilityBalance)}</strong></div>
          <div><span>Utility Paid</span><strong>${escapeHtml(formatCurrency(roomUtilityPaidKsh))}</strong></div>
          <div><span>House Charges</span><strong>${escapeHtml(formatCurrency(roomExpenditureTotalKsh))}</strong></div>
          <div><span>Latest Bill Month</span><strong>${escapeHtml(latestLedgerBillingLabel)}</strong></div>
        </div>
        ${roomLedgerFlags.length > 0
        ? `<div class="resident-ledger-flags">${roomLedgerFlags
            .map((message) => `<p class="status-text resident-ledger-flag">${escapeHtml(message)}</p>`)
            .join("")}</div>`
        : ""}
        <div class="resident-ledger-columns">
          <section class="resident-ledger-section">
            <div class="resident-ledger-head">
              <h4>Utility Bills</h4>
              <small>${roomUtilityBills.length} item(s)</small>
            </div>
            ${roomUtilityBills.length > 0
        ? `<div class="stack-list">${roomUtilityBills
            .slice(0, 8)
            .map((bill) => {
            const billAmountKsh = Number(bill?.amountKsh ?? 0);
            const billBalanceKsh = Number(bill?.balanceKsh ?? 0);
            const paidAmountKsh = Array.isArray(bill?.payments)
                ? bill.payments.reduce((sum, payment) => sum + Number(payment?.amountKsh ?? 0), 0)
                : 0;
            const dueLabel = bill?.dueDate ? formatDateOnly(bill.dueDate) : "-";
            const billStatus = String(bill?.status ?? "open").trim() || "open";
            return `
                        <article class="package-card resident-ledger-card">
                          <p class="status-text">${escapeHtml(utilityTypeLabel(bill?.utilityType))} • ${escapeHtml(formatBillingMonth(bill?.billingMonth))} • Due ${escapeHtml(dueLabel)}</p>
                          <h4>${escapeHtml(formatCurrency(billBalanceKsh))} open of ${escapeHtml(formatCurrency(billAmountKsh))}</h4>
                          <p class="status-text">Status ${escapeHtml(billStatus)} • Paid ${escapeHtml(formatCurrency(paidAmountKsh))}</p>
                          ${bill?.note
                ? `<p class="status-text">${escapeHtml(bill.note)}</p>`
                : ""}
                        </article>
                      `;
        })
            .join("")}</div>
                  ${roomUtilityBills.length > 8
            ? `<p class="status-text">Showing 8 of ${roomUtilityBills.length} utility bill entries.</p>`
            : ""}`
        : '<p class="status-text">No utility bills loaded for this house yet.</p>'}
          </section>
          <section class="resident-ledger-section">
            <div class="resident-ledger-head">
              <h4>Utility Payments</h4>
              <small>${roomUtilityPayments.length} item(s)</small>
            </div>
            ${roomUtilityPayments.length > 0
        ? `<div class="stack-list">${roomUtilityPayments
            .slice(0, 8)
            .map((payment) => `
                        <article class="package-card resident-ledger-card">
                          <p class="status-text">${escapeHtml(formatPaymentProvider(payment?.provider))} • ${escapeHtml(payment?.paidAt ? formatDateTime(payment.paidAt) : "-")}</p>
                          <h4>${escapeHtml(formatCurrency(Number(payment?.amountKsh ?? 0)))}</h4>
                          <p class="status-text">${escapeHtml(utilityTypeLabel(payment?.utilityType))} • ${escapeHtml(formatUtilityPaymentCoverage(payment, payment?.billingMonth) || "-")}</p>
                          <p class="status-text">${escapeHtml(payment?.providerReference || payment?.note || "No reference recorded.")}</p>
                        </article>
                      `)
            .join("")}</div>
                  ${roomUtilityPayments.length > 8
            ? `<p class="status-text">Showing 8 of ${roomUtilityPayments.length} utility payment entries.</p>`
            : ""}`
        : '<p class="status-text">No utility payments recorded for this house yet.</p>'}
          </section>
          <section class="resident-ledger-section">
            <div class="resident-ledger-head">
              <h4>House Charges</h4>
              <small>${roomExpenditures.length} item(s)</small>
            </div>
            ${roomExpenditures.length > 0
        ? `<div class="stack-list">${roomExpenditures
            .slice(0, 8)
            .map((item) => `
                        <article class="package-card resident-ledger-card">
                          <p class="status-text">${escapeHtml(formatExpenditureCategory(item?.category))} • ${escapeHtml(item?.createdAt ? formatDateTime(item.createdAt) : "-")}</p>
                          <h4>${escapeHtml(formatCurrency(Number(item?.amountKsh ?? 0)))}</h4>
                          <p class="status-text">${escapeHtml(item?.title || "House charge")}</p>
                          ${item?.note
            ? `<p class="status-text">${escapeHtml(item.note)}</p>`
            : ""}
                        </article>
                      `)
            .join("")}</div>
                  ${roomExpenditures.length > 8
            ? `<p class="status-text">Showing 8 of ${roomExpenditures.length} room-charge entries.</p>`
            : ""}`
        : '<p class="status-text">No house-specific charges posted for this house.</p>'}
          </section>
        </div>
      </div>
    </details>
    ${rentEnabled
        ? `<details class="resident-drawer-panel" ${rentPaymentsOpenAttr}>
      <summary>
        <span>Cash Rent Payment</span>
        <small>${canRecordCashPayment
            ? "Posts to this house immediately"
            : hasResident
                ? "Read only"
                : "No active resident"}</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-grid resident-grid-secondary">
          <div><span>Current Rent Due</span><strong>${escapeHtml(currentRentDue)}</strong></div>
          <div><span>Late Fee</span><strong>${escapeHtml(currentLatePenalty)}</strong></div>
          <div><span>Rent Arrears</span><strong>${escapeHtml(rentArrears)}</strong></div>
          <div><span>Total Rent Paid</span><strong>${escapeHtml(totalRentPaid)}</strong></div>
          <div><span>Latest Receipt</span><strong>${escapeHtml(latestReceipt)}</strong></div>
        </div>
        ${canRecordCashPayment
            ? `<p class="status-text resident-agreement-note">
                Record a landlord-side cash collection for this resident. The house balance,
                arrears, and total paid update after save.
              </p>
              <form id="resident-rent-payment-form" class="resident-agreement-form">
                <div class="inline-fields compact-fields resident-agreement-grid">
                  <label>
                    Amount Paid (KSh)
                    <input name="amountKsh" type="number" min="1" step="1" required />
                  </label>
                  <label>
                    Payment Month
                    <input
                      name="billingMonth"
                      type="month"
                      value="${escapeHtml(residentPaymentMonth)}"
                      required
                    />
                  </label>
                  <label>
                    Paid At (optional)
                    <input name="paidAt" type="datetime-local" />
                  </label>
                </div>
                <label>
                  Receipt / Note (optional)
                  <input
                    name="providerReference"
                    type="text"
                    maxlength="120"
                    placeholder="Optional for cash"
                  />
                </label>
                <div class="action-row">
                  <button type="submit">Record Cash Payment</button>
                </div>
              </form>`
            : `<p class="status-text">
                ${hasResident
                ? "Only manager and root-level accounts can record rent payments here."
                : "Assign an active resident before recording a rent payment."}
              </p>`}
      </div>
    </details>`
        : ""}
    ${rentEnabled
        ? `<details class="resident-drawer-panel" ${rentProfileOpenAttr}>
      <summary>
        <span>Rent Overdue Settings</span>
        <small>${canEditRentProfile ? "Management can edit" : "Read only"}</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <div class="resident-grid resident-grid-secondary">
          <div><span>Current Due Date</span><strong>${escapeHtml(resident.rentDueDate ? formatDateTime(resident.rentDueDate) : "-")}</strong></div>
          <div><span>Overdue Starts</span><strong>${escapeHtml(overdueStartSummary)}</strong></div>
          <div><span>Grace Days</span><strong>${escapeHtml(String(rentGraceDays))}</strong></div>
          <div><span>Current Balance</span><strong>${escapeHtml(formatCurrency(Number(resident.rentBalanceKsh ?? 0)))}</strong></div>
        </div>
        ${canEditRentProfile
            ? `<p class="status-text resident-agreement-note">
                Set the house due date and when this balance should flip to overdue. Leave
                overdue start blank to begin overdue on the due date itself.
              </p>
              <form id="resident-rent-profile-form" class="resident-agreement-form">
                <div class="inline-fields compact-fields resident-agreement-grid">
                  <label>
                    Due Date
                    <input
                      name="dueDate"
                      type="datetime-local"
                      value="${escapeHtml(rentDueDateInputValue)}"
                      required
                    />
                  </label>
                  <label>
                    Overdue Starts
                    <input
                      name="overdueStartsAt"
                      type="datetime-local"
                      value="${escapeHtml(rentOverdueStartInputValue)}"
                    />
                  </label>
                </div>
                <div class="action-row">
                  <button type="submit">Save Rent Overdue Settings</button>
                </div>
              </form>`
            : `<p class="status-text">
                ${isCaretakerRole()
                ? "House manager accounts cannot update rent overdue settings."
                : !canDisplayResidentBilling(resident)
                    ? "Billing is hidden until resident verification is complete."
                    : "Set monthly rent first before adjusting overdue settings."}
              </p>`}
      </div>
    </details>`
        : ""}
    <details class="resident-drawer-panel resident-agreement-card" ${agreementOpenAttr}>
      <summary>
        <span>Tenant Agreement</span>
        <small>${canEditAgreement ? "Management can edit" : hasResident ? "Read only" : "No active resident"}</small>
      </summary>
      <div class="resident-drawer-panel-body">
        <p class="status-text">${escapeHtml(agreementStatusText)}</p>
      <div class="resident-agreement-overview">
        <div><span>ID</span><strong>${escapeHtml(identitySummary)}</strong></div>
        <div><span>Occupation</span><strong>${escapeHtml(formatAgreementOccupationStatus(agreement?.occupationStatus))}</strong></div>
        <div><span>Work / School</span><strong>${escapeHtml(workSchoolSummary)}</strong></div>
        <div><span>Lease</span><strong>${escapeHtml(leaseSummary)}</strong></div>
      </div>
      ${agreementResident
        ? `<p class="status-text resident-agreement-note">Active resident on this agreement: ${escapeHtml(agreementResident.fullName ?? residentName)} • ${escapeHtml(agreementResident.phone ?? residentPhone)}</p>`
        : ""}
      ${agreementError
        ? `<p class="status-text resident-agreement-error">${escapeHtml(agreementError)}</p>`
        : ""}
      <p class="status-text resident-agreement-note">
        Capture ID, work or school information, sponsor contacts for students, emergency contact,
        and core lease terms in one place.
      </p>
      <form id="resident-agreement-form" class="resident-agreement-form">
        <div class="inline-fields compact-fields resident-agreement-grid">
          <label>
            ID Type
            <select name="identityType" ${disabledAttr}>
              <option value="">Select</option>
              <option value="national_id" ${agreement?.identityType === "national_id" ? "selected" : ""}>National ID</option>
              <option value="passport" ${agreement?.identityType === "passport" ? "selected" : ""}>Passport</option>
              <option value="alien_id" ${agreement?.identityType === "alien_id" ? "selected" : ""}>Alien ID</option>
              <option value="other" ${agreement?.identityType === "other" ? "selected" : ""}>Other</option>
            </select>
          </label>
          <label>
            ID Number
            <input
              name="identityNumber"
              type="text"
              maxlength="80"
              placeholder="ID / passport number"
              value="${escapeHtml(agreement?.identityNumber ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Occupation Status
            <select name="occupationStatus" ${disabledAttr}>
              <option value="">Select</option>
              <option value="employed" ${agreement?.occupationStatus === "employed" ? "selected" : ""}>Employed</option>
              <option value="self_employed" ${agreement?.occupationStatus === "self_employed" ? "selected" : ""}>Self-employed</option>
              <option value="student" ${agreement?.occupationStatus === "student" ? "selected" : ""}>Student</option>
              <option value="sponsored" ${agreement?.occupationStatus === "sponsored" ? "selected" : ""}>Sponsored</option>
              <option value="unemployed" ${agreement?.occupationStatus === "unemployed" ? "selected" : ""}>Unemployed</option>
              <option value="other" ${agreement?.occupationStatus === "other" ? "selected" : ""}>Other</option>
            </select>
          </label>
          <label>
            Role / Course / Trade
            <input
              name="occupationLabel"
              type="text"
              maxlength="120"
              placeholder="Teacher, Nursing, Online business"
              value="${escapeHtml(agreement?.occupationLabel ?? "")}"
              ${disabledAttr}
            />
          </label>
        </div>
        <div class="inline-fields compact-fields resident-agreement-grid">
          <label>
            Employer / Business / School
            <input
              name="organizationName"
              type="text"
              maxlength="160"
              placeholder="ABC School or Riverside Ltd"
              value="${escapeHtml(agreement?.organizationName ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Place of Work / School
            <input
              name="organizationLocation"
              type="text"
              maxlength="160"
              placeholder="Westlands, Nairobi"
              value="${escapeHtml(agreement?.organizationLocation ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Student / Admission No.
            <input
              name="studentRegistrationNumber"
              type="text"
              maxlength="80"
              placeholder="ADM-2026-0042"
              value="${escapeHtml(agreement?.studentRegistrationNumber ?? "")}"
              ${disabledAttr}
            />
          </label>
        </div>
        <div class="inline-fields compact-fields resident-agreement-grid">
          <label>
            Sponsor / Guardian Name
            <input
              name="sponsorName"
              type="text"
              maxlength="120"
              placeholder="Parent or sponsor name"
              value="${escapeHtml(agreement?.sponsorName ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Sponsor / Guardian Phone
            <input
              name="sponsorPhone"
              type="tel"
              inputmode="tel"
              maxlength="20"
              placeholder="07XXXXXXXX"
              value="${escapeHtml(agreement?.sponsorPhone ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Emergency Contact Name
            <input
              name="emergencyContactName"
              type="text"
              maxlength="120"
              placeholder="Next of kin"
              value="${escapeHtml(agreement?.emergencyContactName ?? "")}"
              ${disabledAttr}
            />
          </label>
          <label>
            Emergency Contact Phone
            <input
              name="emergencyContactPhone"
              type="tel"
              inputmode="tel"
              maxlength="20"
              placeholder="07XXXXXXXX"
              value="${escapeHtml(agreement?.emergencyContactPhone ?? "")}"
              ${disabledAttr}
            />
          </label>
        </div>
        <div class="inline-fields compact-fields resident-agreement-grid">
          <label>
            Lease Start
            <input
              name="leaseStartDate"
              type="date"
              value="${escapeHtml(toDateInputValue(agreement?.leaseStartDate))}"
              ${disabledAttr}
            />
          </label>
          <label>
            Lease End
            <input
              name="leaseEndDate"
              type="date"
              value="${escapeHtml(toDateInputValue(agreement?.leaseEndDate))}"
              ${disabledAttr}
            />
          </label>
          <label>
            Monthly Rent (KSh)
            <input
              name="monthlyRentKsh"
              type="number"
              min="0"
              step="1"
              value="${escapeHtml(numberToInputString(agreement?.monthlyRentKsh))}"
              ${disabledAttr}
            />
          </label>
          <label>
            Deposit (KSh)
            <input
              name="depositKsh"
              type="number"
              min="0"
              step="1"
              value="${escapeHtml(numberToInputString(agreement?.depositKsh))}"
              ${disabledAttr}
            />
          </label>
          <label>
            Due Day
            <input
              name="paymentDueDay"
              type="number"
              min="1"
              max="31"
              step="1"
              placeholder="5"
              value="${escapeHtml(numberToInputString(agreement?.paymentDueDay))}"
              ${disabledAttr}
            />
          </label>
        </div>
        <label>
          Special Terms
          <textarea
            name="specialTerms"
            rows="4"
            maxlength="1200"
            placeholder="Quiet hours, visitor rules, move-out notice period, utility arrangements."
            ${disabledAttr}
          >${escapeHtml(agreement?.specialTerms ?? "")}</textarea>
        </label>
        ${canEditAgreement
        ? `<div class="action-row">
                <button type="submit">Save Agreement &amp; Request Acknowledgment</button>
                ${agreement?.status === "awaiting_resident" && buildingHasModule(resident.buildingId, "tenantAgreements") ? `<button type="button" class="ghost-btn" data-action="record-agreement-witness" data-building-id="${escapeHtml(resident.buildingId)}" data-house-number="${escapeHtml(resident.houseNumber)}">Record in-person acknowledgment</button>` : ""}
              </div>`
        : ""}
      </form>
      </div>
    </details>
  `;
}
function renderPaymentAccess(rows) {
    paymentAccessBodyEl.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="9">No buildings available for payment access settings.</td>';
        paymentAccessBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const safeBuildingName = getBuildingDisplayNameById(item.buildingId, item.buildingName ?? "Building");
        const canEdit = !isCaretakerRole();
        const rentGraceDays = Math.max(0, Math.round(Number(item.rentGraceDays ?? 0)));
        const lateRentPenaltyAmountKsh = Math.max(0, Math.round(Number(item.lateRentPenaltyAmountKsh ?? 0)));
        row.innerHTML = `
      <td><strong>${escapeHtml(safeBuildingName)}</strong></td>
      <td><label><input type="checkbox" data-setting="rentEnabled" ${item.rentEnabled ? "checked" : ""} ${canEdit ? "" : "disabled"} /> Enabled</label></td>
      <td><input class="registry-table-input" type="number" data-setting="rentGraceDays" min="0" max="31" step="1" value="${escapeHtml(rentGraceDays)}" ${canEdit ? "" : "disabled"} /></td>
      <td><label><input type="checkbox" data-setting="lateRentPenaltyEnabled" ${item.lateRentPenaltyEnabled ? "checked" : ""} ${canEdit ? "" : "disabled"} /> Enabled</label></td>
      <td><input class="registry-table-input" type="number" data-setting="lateRentPenaltyAmountKsh" min="0" max="500000" step="1" value="${escapeHtml(lateRentPenaltyAmountKsh)}" ${canEdit ? "" : "disabled"} /></td>
      <td><label><input type="checkbox" data-setting="waterEnabled" ${item.waterEnabled ? "checked" : ""} ${canEdit ? "" : "disabled"} /> Enabled</label></td>
      <td><label><input type="checkbox" data-setting="electricityEnabled" ${item.electricityEnabled ? "checked" : ""} ${canEdit ? "" : "disabled"} /> Enabled</label></td>
      <td>${formatDateTime(item.updatedAt)}${item.updatedByRole ? `<br /><small>${item.updatedByRole}</small>` : ""}</td>
      <td><button type="button" data-action="save-payment-access" data-building-id="${item.buildingId}" ${canEdit ? "" : "disabled"}>Save</button></td>
    `;
        paymentAccessBodyEl.append(row);
    });
}
function renderPaymentProfiles() {
    if (!(paymentProfilesBodyEl instanceof HTMLElement)) {
        return;
    }
    paymentProfilesBodyEl.replaceChildren();
    const profiles = Array.isArray(state.paymentProfiles) ? state.paymentProfiles : [];
    const assignments = Array.isArray(state.buildingPaymentProfiles)
        ? state.buildingPaymentProfiles
        : [];
    const canEdit = !isCaretakerRole();
    if (paymentProfilesSummaryEl instanceof HTMLElement) {
        const configuredCount = profiles.filter((profile) => profile.isConfigured).length;
        paymentProfilesSummaryEl.textContent = `${profiles.length} payment profile${profiles.length === 1 ? "" : "s"} available. ${configuredCount} configured for STK.`;
    }
    if (assignments.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML =
            '<td colspan="7">No buildings available for payment routing settings.</td>';
        paymentProfilesBodyEl.append(row);
        return;
    }
    const profileOptions = profiles
        .map((profile) => {
        const status = profile.isConfigured ? "ready" : "not configured";
        return `<option value="${escapeHtml(profile.id)}">${escapeHtml(`${profile.name} (${status})`)}</option>`;
    })
        .join("");
    assignments.forEach((item) => {
        const row = document.createElement("tr");
        const safeBuildingName = getBuildingDisplayNameById(item.buildingId, item.buildingName ?? "Building");
        const selectedProfileId = String(item.effectiveProfileId || item.profileId || "default");
        const profile = item.profile;
        const accountReference = String(item.accountReference || "");
        row.innerHTML = `
      <td><strong>${escapeHtml(safeBuildingName)}</strong></td>
      <td>
        <select data-setting="paymentProfileId" ${canEdit ? "" : "disabled"}>
          ${profileOptions}
        </select>
      </td>
      <td>${profile ? escapeHtml(profile.shortCode || "-") : "<span class=\"danger-text\">Missing</span>"}</td>
      <td>${profile ? escapeHtml(profile.partyB || "-") : "-"}</td>
      <td><input data-setting="paymentAccountReference" type="text" maxlength="40" value="${escapeHtml(accountReference)}" placeholder="Optional account" ${canEdit ? "" : "disabled"} /></td>
      <td>${formatDateTime(item.updatedAt)}${item.updatedByRole ? `<br /><small>${escapeHtml(item.updatedByRole)}</small>` : ""}</td>
      <td><button type="button" data-action="save-payment-profile" data-building-id="${escapeHtml(item.buildingId)}" ${canEdit ? "" : "disabled"}>Save</button></td>
    `;
        const select = row.querySelector('select[data-setting="paymentProfileId"]');
        if (select instanceof HTMLSelectElement) {
            select.value = selectedProfileId;
        }
        paymentProfilesBodyEl.append(row);
    });
}
function renderPaymentInstructions() {
    if (!(paymentInstructionsBodyEl instanceof HTMLElement)) {
        return;
    }
    paymentInstructionsBodyEl.replaceChildren();
    const rows = Array.isArray(state.buildingPaymentInstructions)
        ? state.buildingPaymentInstructions
        : [];
    const canEdit = !isCaretakerRole();
    if (paymentInstructionsSummaryEl instanceof HTMLElement) {
        const configuredCount = rows.filter((item) => {
            const method = String(item.primaryMethod || "mpesa");
            const effective = item.effective || {};
            if (method === "mpesa") {
                return Boolean(effective.mpesaBusinessNumber || item.mpesaBusinessNumber);
            }
            if (method === "bank") {
                return Boolean(effective.bankAccountNumber || item.bankAccountNumber);
            }
            if (method === "cash") {
                return Boolean(effective.cashLocation || item.cashLocation);
            }
            return Boolean(effective.instructions || item.instructions);
        }).length;
        paymentInstructionsSummaryEl.textContent = `${configuredCount} of ${rows.length} building${rows.length === 1 ? "" : "s"} have visible payment details.`;
    }
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML =
            '<td colspan="7">No buildings available for payment instructions.</td>';
        paymentInstructionsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const effective = item.effective || {};
        const safeBuildingName = getBuildingDisplayNameById(item.buildingId, item.buildingName ?? "Building");
        row.innerHTML = `
      <td><strong>${escapeHtml(safeBuildingName)}</strong></td>
      <td>
        <select data-setting="primaryMethod" ${canEdit ? "" : "disabled"}>
          <option value="mpesa">M-PESA</option>
          <option value="bank">Bank</option>
          <option value="cash">Cash</option>
          <option value="manual">Manual</option>
        </select>
      </td>
      <td>
        <div class="payment-instruction-fields">
          <input data-setting="mpesaBusinessNumber" type="text" maxlength="40" value="${escapeHtml(item.mpesaBusinessNumber || "")}" placeholder="${escapeHtml(effective.mpesaBusinessNumber || "Paybill or Till")}" ${canEdit ? "" : "disabled"} />
          <input data-setting="mpesaAccountReference" type="text" maxlength="80" value="${escapeHtml(item.mpesaAccountReference || "")}" placeholder="${escapeHtml(effective.mpesaAccountReference || "Account reference")}" ${canEdit ? "" : "disabled"} />
          <input data-setting="mpesaAccountName" type="text" maxlength="120" value="${escapeHtml(item.mpesaAccountName || "")}" placeholder="${escapeHtml(effective.mpesaAccountName || "Account name")}" ${canEdit ? "" : "disabled"} />
        </div>
      </td>
      <td>
        <div class="payment-instruction-fields">
          <input data-setting="bankPaybillNumber" type="text" maxlength="40" value="${escapeHtml(item.bankPaybillNumber || "")}" placeholder="Bank PayBill number" ${canEdit ? "" : "disabled"} />
          <input data-setting="bankPaybillAccountReference" type="text" maxlength="80" value="${escapeHtml(item.bankPaybillAccountReference || "")}" placeholder="Bank PayBill account / house no." ${canEdit ? "" : "disabled"} />
          <input data-setting="bankName" type="text" maxlength="120" value="${escapeHtml(item.bankName || "")}" placeholder="Bank name" ${canEdit ? "" : "disabled"} />
          <input data-setting="bankAccountName" type="text" maxlength="120" value="${escapeHtml(item.bankAccountName || "")}" placeholder="Account name" ${canEdit ? "" : "disabled"} />
          <input data-setting="bankAccountNumber" type="text" maxlength="80" value="${escapeHtml(item.bankAccountNumber || "")}" placeholder="Account number" ${canEdit ? "" : "disabled"} />
          <input data-setting="bankBranch" type="text" maxlength="120" value="${escapeHtml(item.bankBranch || "")}" placeholder="Branch" ${canEdit ? "" : "disabled"} />
          <input data-setting="bankSwiftCode" type="text" maxlength="40" value="${escapeHtml(item.bankSwiftCode || "")}" placeholder="SWIFT or bank code" ${canEdit ? "" : "disabled"} />
        </div>
      </td>
      <td>
        <div class="payment-instruction-fields">
          <input data-setting="cashLocation" type="text" maxlength="160" value="${escapeHtml(item.cashLocation || "")}" placeholder="Office or contact" ${canEdit ? "" : "disabled"} />
          <textarea data-setting="instructions" maxlength="800" placeholder="Resident payment notes" ${canEdit ? "" : "disabled"}>${escapeHtml(item.instructions || "")}</textarea>
          <textarea data-setting="proofInstructions" maxlength="800" placeholder="Receipt or proof notes" ${canEdit ? "" : "disabled"}>${escapeHtml(item.proofInstructions || "")}</textarea>
        </div>
      </td>
      <td>${formatDateTime(item.updatedAt)}${item.updatedByRole ? `<br /><small>${escapeHtml(item.updatedByRole)}</small>` : ""}</td>
      <td><button type="button" data-action="save-payment-instructions" data-building-id="${escapeHtml(item.buildingId)}" ${canEdit ? "" : "disabled"}>Save</button></td>
    `;
        const methodSelect = row.querySelector('select[data-setting="primaryMethod"]');
        if (methodSelect instanceof HTMLSelectElement) {
            methodSelect.value = String(item.primaryMethod || "mpesa");
        }
        paymentInstructionsBodyEl.append(row);
    });
}
function renderUtilityBills(rows) {
    utilityBillsBodyEl.replaceChildren();
    const visibleRows = getVisibleUtilityBills(rows);
    if (visibleRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="10">No utility bills posted.</td>';
        utilityBillsBodyEl.append(row);
        return;
    }
    visibleRows.forEach((item) => {
        const row = document.createElement("tr");
        const displayStatus = getUtilityDisplayStatus(item);
        const toneClass = utilityStatusToneClass(displayStatus);
        row.className = tableRowToneClass(toneClass);
        row.innerHTML = `
      <td>${item.utilityType}</td>
      <td>${item.houseNumber}</td>
      <td>${formatBillingMonth(item.billingMonth)}</td>
      <td>${formatDateTime(item.createdAt)}</td>
      <td>${item.meterNumber}</td>
      <td>${Number(item.unitsConsumed ?? 0).toLocaleString("en-US")}</td>
      <td>${formatCurrency(item.amountKsh)}</td>
      <td>${formatCurrency(item.balanceKsh)}</td>
      <td>${formatDateTime(item.dueDate)}</td>
      <td>${renderUtilityStatus(displayStatus)}</td>
    `;
        utilityBillsBodyEl.append(row);
    });
}
function renderUtilityRoomSummary(rows) {
    if (utilityRoomSummaryBodyEls.length === 0) {
        return;
    }
    const allSummaryRows = summarizeUtilityRooms(rows);
    const summaryRows = allSummaryRows.filter(matchesUtilitySummaryTenantFilters);
    state.utilityRoomSummaryByKey = new Map();
    allSummaryRows.forEach((item) => {
        const key = buildingHouseLookupKey(item.buildingId, item.houseNumber);
        if (key) {
            state.utilityRoomSummaryByKey.set(key, item);
        }
    });
    utilityRoomSummaryBodyEls.forEach((bodyEl) => {
        if (!(bodyEl instanceof HTMLElement)) {
            return;
        }
        bodyEl.replaceChildren();
        if (summaryRows.length === 0) {
            const row = document.createElement("tr");
            const emptyText = allSummaryRows.length === 0
                ? "No utility bill history found."
                : "No utility houses match current filters.";
            row.innerHTML = `<td colspan="10">${escapeHtml(emptyText)}</td>`;
            bodyEl.append(row);
            return;
        }
        summaryRows.forEach((item) => {
            const accountBuildingId = item.buildingId ||
                getSelectedUtilityBuildingId() ||
                state.selectedResidentsBuildingId ||
                state.selectedRegistryBuildingId ||
                "";
            const row = document.createElement("tr");
            row.className = ["account-drilldown-row", tableRowToneClass(utilityStatusToneClass(item.status))]
                .filter(Boolean)
                .join(" ");
            row.dataset.action = "open-room-account-row";
            row.dataset.buildingId = accountBuildingId;
            row.dataset.houseNumber = item.houseNumber;
            row.tabIndex = 0;
            row.setAttribute("role", "link");
            row.setAttribute("title", `Open house account ${item.houseNumber}`);
            row.innerHTML = `
        <td>${escapeHtml(item.houseNumber)}</td>
        <td>${item.overdueMonths.length > 0 ? escapeHtml(item.overdueMonths.join(", ")) : "-"}</td>
        <td>${formatCurrency(item.overdueBalanceKsh)}</td>
        <td>${item.payableMonths.length > 0 ? escapeHtml(item.payableMonths.join(", ")) : "-"}</td>
        <td>${formatCurrency(item.payableBalanceKsh)}</td>
        <td>${item.awaitingMonths.length > 0 ? escapeHtml(item.awaitingMonths.join(", ")) : "-"}</td>
        <td>${formatCurrency(item.totalOpenBalanceKsh)}</td>
        <td>${renderUtilityStatusAction(item)}</td>
        <td><div class="utility-breakdown">${escapeHtml(item.breakdown || "-")}</div></td>
        <td>${renderUtilityRoomSummaryActions(item, accountBuildingId)}</td>
      `;
            bodyEl.append(row);
        });
    });
}
function normalizePaymentProvider(value) {
    return String(value ?? "").trim().toLowerCase();
}
function canCorrectPayment(item) {
    return !isCaretakerRole() && normalizePaymentProvider(item?.provider) !== "mpesa";
}
function buildCorrectionActionButtons(item, type) {
    if (isCaretakerRole()) {
        return "-";
    }
    if (!canCorrectPayment(item)) {
        if (type !== "rent" || normalizePaymentProvider(item?.provider) !== "mpesa") {
            return "M-PESA locked";
        }
        return `<button type="button" data-action="allocate-rent-payment" data-payment-id="${escapeHtml(item?.id ?? item?.paymentId ?? "")}" data-building-id="${escapeHtml(item?.buildingId ?? "")}" data-house-number="${escapeHtml(item?.houseNumber ?? "")}" data-amount-ksh="${escapeHtml(Number(item?.amountKsh ?? 0))}" data-deposit-amount-ksh="${escapeHtml(Number(item?.depositAmountKsh ?? 0))}">Split rent / deposit</button>`;
    }
    const action = type === "rent" ? "rent" : "utility";
    const utilityType = String(item?.utilityType ?? "").trim();
    const paymentId = escapeHtml(item?.id ?? item?.paymentId ?? "");
    const buildingId = escapeHtml(item?.buildingId ?? "");
    const houseNumber = escapeHtml(item?.houseNumber ?? "");
    const billingMonth = escapeHtml(item?.billingMonth ?? "");
    const paidAt = escapeHtml(item?.paidAt ?? "");
    const provider = escapeHtml(item?.provider ?? "cash");
    const providerReference = escapeHtml(item?.providerReference ?? "");
    const amountKsh = escapeHtml(Number(item?.amountKsh ?? 0));
    const note = escapeHtml(item?.note ?? "");
    const utilityAttribute = utilityType
        ? ` data-utility-type="${escapeHtml(utilityType)}"`
        : "";
    return `
    <div class="resident-row-actions">
      <button
        type="button"
        data-action="edit-${action}-payment"
        data-payment-id="${paymentId}"
        data-building-id="${buildingId}"
        data-house-number="${houseNumber}"
        data-billing-month="${billingMonth}"
        data-paid-at="${paidAt}"
        data-provider="${provider}"
        data-provider-reference="${providerReference}"
        data-amount-ksh="${amountKsh}"
        data-note="${note}"${utilityAttribute}
      >Edit</button>
      <button
        type="button"
        class="btn-danger"
        data-action="unrecord-${action}-payment"
        data-payment-id="${paymentId}"
        data-building-id="${buildingId}"
        data-house-number="${houseNumber}"
        data-amount-ksh="${amountKsh}"${utilityAttribute}
      >Unrecord</button>
      ${type === "rent" ? `<button type="button" data-action="allocate-rent-payment" data-payment-id="${paymentId}" data-building-id="${buildingId}" data-house-number="${houseNumber}" data-amount-ksh="${amountKsh}" data-deposit-amount-ksh="${escapeHtml(Number(item?.depositAmountKsh ?? 0))}">Split rent / deposit</button>` : ""}
    </div>
  `;
}
function renderPaymentCorrections() {
    renderCorrectionRentPayments(state.rentPayments);
    renderCorrectionUtilityPayments(state.payments);
}
function renderCorrectionRentPayments(rows) {
    if (!(correctionRentPaymentsBodyEl instanceof HTMLElement)) {
        return;
    }
    correctionRentPaymentsBodyEl.replaceChildren();
    const visibleRows = filterCorrectionPaymentRows(rows);
    if (visibleRows.length === 0) {
        const row = document.createElement("tr");
        const buildingId = getSelectedPaymentCorrectionBuildingId();
        const houseNumber = normalizeHouse(paymentCorrectionHouseEl?.value);
        const accountLink = buildingId && houseNumber
            ? `<a href="${buildRoomAccountPath(buildingId, houseNumber)}">Open this house account to correct its rent balance</a>.`
            : "If the balance is wrong, open that house account to correct it. A balance correction is separate from editing a recorded payment.";
        const setupLink = buildingId && houseNumber
            ? ` <a href="/landlord?rentSetup=1&amp;buildingId=${encodeURIComponent(buildingId)}&amp;houseNumber=${encodeURIComponent(houseNumber)}">Correct a manually marked amount in Rent Setup</a>.`
            : " A manually marked amount is not a payment receipt; use Rent Setup to correct it.";
        row.innerHTML = `<td colspan="11">No rent payment receipts match these filters. ${accountLink}${setupLink}</td>`;
        correctionRentPaymentsBodyEl.append(row);
        return;
    }
    visibleRows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(getBuildingDisplayNameById(item.buildingId, item.buildingId || "-"))}</td>
      <td>${escapeHtml(item.houseNumber ?? "-")}</td>
      <td>${escapeHtml(formatBillingMonth(item.billingMonth))}</td>
      <td>${escapeHtml(formatDateTime(item.createdAt || item.paidAt))}</td>
      <td>${escapeHtml(item.provider ?? "-")}</td>
      <td>${escapeHtml(item.providerReference ?? "-")}</td>
      <td>${escapeHtml(formatCurrency(item.amountKsh))}</td>
      <td>${escapeHtml(formatCurrency(item.rentAmountKsh ?? item.amountKsh))}</td>
      <td>${escapeHtml(formatCurrency(item.depositAmountKsh ?? 0))}</td>
      <td>${escapeHtml(formatDateTime(item.paidAt))}</td>
      <td>${buildCorrectionActionButtons(item, "rent")}</td>
    `;
        correctionRentPaymentsBodyEl.append(row);
    });
}
function renderCorrectionUtilityPayments(rows) {
    if (!(correctionUtilityPaymentsBodyEl instanceof HTMLElement)) {
        return;
    }
    correctionUtilityPaymentsBodyEl.replaceChildren();
    const visibleRows = filterCorrectionPaymentRows(rows).filter((item) => {
        const selectedUtility = String(paymentCorrectionUtilityTypeEl?.value || "").trim();
        return !selectedUtility || String(item.utilityType ?? "") === selectedUtility;
    });
    if (visibleRows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="10">No utility payments found for the current filters.</td>';
        correctionUtilityPaymentsBodyEl.append(row);
        return;
    }
    visibleRows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${escapeHtml(item.utilityType ?? "-")}</td>
      <td>${escapeHtml(getBuildingDisplayNameById(item.buildingId, item.buildingId || "-"))}</td>
      <td>${escapeHtml(item.houseNumber ?? "-")}</td>
      <td>${escapeHtml(formatBillingMonth(item.billingMonth))}</td>
      <td>${escapeHtml(formatDateTime(item.createdAt || item.paidAt))}</td>
      <td>${escapeHtml(item.provider ?? "-")}</td>
      <td>${escapeHtml(item.providerReference ?? "-")}</td>
      <td>${escapeHtml(formatCurrency(item.amountKsh))}</td>
      <td>${escapeHtml(formatDateTime(item.paidAt))}</td>
      <td>${buildCorrectionActionButtons(item, "utility")}</td>
    `;
        correctionUtilityPaymentsBodyEl.append(row);
    });
}
function filterCorrectionPaymentRows(rows) {
    const buildingId = getSelectedPaymentCorrectionBuildingId();
    const houseNumber = normalizeHouse(paymentCorrectionHouseEl?.value);
    return (Array.isArray(rows) ? rows : []).filter((item) => {
        const matchesBuilding = !buildingId || normalizeLookupBuildingId(item.buildingId) === buildingId;
        const matchesHouse = !houseNumber || normalizeHouse(item.houseNumber) === houseNumber;
        return matchesBuilding && matchesHouse;
    });
}
function getSelectedPaymentCorrectionBuildingId() {
    const value = String(paymentCorrectionBuildingSelectEl?.value || state.selectedPaymentCorrectionBuildingId || "all").trim();
    return value === "all" ? "" : value;
}
function syncPaymentCorrectionBuildingOptions() {
    const selects = [paymentCorrectionBuildingSelectEl, billingHoldBuildingSelectEl].filter((item) => item instanceof HTMLSelectElement);
    selects.forEach((select) => {
        const previous = String(select.value || "").trim();
        const includeAll = select === paymentCorrectionBuildingSelectEl;
        select.replaceChildren();
        if (includeAll) {
            const option = document.createElement("option");
            option.value = "all";
            option.textContent = "All buildings";
            select.append(option);
        }
        state.buildings.forEach((building) => {
            const option = document.createElement("option");
            option.value = building.id;
            option.textContent = building.name || building.id;
            select.append(option);
        });
        const fallback = includeAll ? "all" : state.selectedRegistryBuildingId || state.buildings[0]?.id || "";
        select.value = previous && [...select.options].some((option) => option.value === previous)
            ? previous
            : fallback;
    });
}
function syncPerformanceBuildingOptions() {
    if (!(performanceBuildingEl instanceof HTMLSelectElement))
        return;
    const previous = String(performanceBuildingEl.value || "");
    performanceBuildingEl.replaceChildren();
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = building.name || building.id;
        performanceBuildingEl.append(option);
    });
    if ([...performanceBuildingEl.options].some((option) => option.value === previous)) {
        performanceBuildingEl.value = previous;
    }
}
function performanceSvgElement(name, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
    return element;
}
function renderPerformanceDailyChart(payments, month) {
    if (!(performanceDailyChartEl instanceof HTMLElement))
        return;
    performanceDailyChartEl.replaceChildren();
    const [year, monthNumber] = String(month || "").split("-").map(Number);
    const dayCount = year && monthNumber ? new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() : 0;
    if (!dayCount) {
        performanceDailyChartEl.textContent = "Choose a month to see daily collections.";
        return;
    }
    const daily = Array.from({ length: dayCount }, () => 0);
    payments.forEach((payment) => {
        const date = String(payment.paidAt || "").slice(0, 10);
        if (!date.startsWith(month + "-"))
            return;
        const day = Number(date.slice(8, 10));
        if (day >= 1 && day <= dayCount)
            daily[day - 1] += Math.max(0, Number(payment.amountKsh) || 0);
    });
    const averages = daily.map((_, index) => {
        const window = daily.slice(Math.max(0, index - 6), index + 1);
        return window.reduce((sum, amount) => sum + amount, 0) / window.length;
    });
    const width = 760, height = 270, left = 68, right = 18, top = 18, bottom = 38;
    const plotWidth = width - left - right, plotHeight = height - top - bottom;
    const max = Math.max(1, ...daily, ...averages) * 1.15;
    const svg = performanceSvgElement("svg", { viewBox: "0 0 " + width + " " + height, role: "presentation", "aria-hidden": "true" });
    for (let tick = 0; tick <= 4; tick += 1) {
        const value = max * tick / 4;
        const y = top + plotHeight - plotHeight * tick / 4;
        svg.append(performanceSvgElement("line", { x1: left, y1: y, x2: width - right, y2: y, class: "performance-grid-line" }));
        const label = performanceSvgElement("text", { x: left - 8, y: y + 4, "text-anchor": "end", class: "performance-axis-label" });
        label.textContent = tick === 0 ? "0" : (Math.round(value / 1000 * 10) / 10) + "k";
        svg.append(label);
    }
    const step = plotWidth / dayCount;
    const barWidth = Math.max(2, step * 0.66);
    const averagePoints = [];
    daily.forEach((amount, index) => {
        const x = left + step * index + (step - barWidth) / 2;
        const barHeight = plotHeight * amount / max;
        const rect = performanceSvgElement("rect", {
            x, y: top + plotHeight - barHeight, width: barWidth, height: Math.max(amount ? 1 : 0, barHeight), rx: Math.min(3, barWidth / 2),
            class: "performance-daily-bar"
        });
        const title = performanceSvgElement("title");
        title.textContent = month + "-" + String(index + 1).padStart(2, "0") + ": " + formatCurrency(amount);
        rect.append(title);
        svg.append(rect);
        const averageX = left + step * index + step / 2;
        const averageY = top + plotHeight - plotHeight * averages[index] / max;
        averagePoints.push(averageX + "," + averageY);
        const day = index + 1;
        if (day === 1 || day % 5 === 0 || day === dayCount) {
            const label = performanceSvgElement("text", { x: averageX, y: height - 12, "text-anchor": "middle", class: "performance-axis-label" });
            label.textContent = String(day);
            svg.append(label);
        }
    });
    svg.append(performanceSvgElement("polyline", { points: averagePoints.join(" "), class: "performance-average-line" }));
    performanceDailyChartEl.append(svg);
}
function renderPerformanceBarList(element, rows, labelFor, amountFor, colorClass = "") {
    if (!(element instanceof HTMLElement))
        return;
    element.replaceChildren();
    const normalized = rows
        .map((item) => ({ item, label: labelFor(item), amount: Math.max(0, Number(amountFor(item)) || 0) }))
        .filter((row) => row.amount > 0)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 8);
    if (!normalized.length) {
        element.textContent = "No recorded activity for this month.";
        element.classList.add("performance-empty-chart");
        return;
    }
    element.classList.remove("performance-empty-chart");
    const max = normalized[0].amount;
    normalized.forEach(({ item, label, amount }) => {
        const row = document.createElement("div");
        row.className = "performance-bar-row";
        const heading = document.createElement("div");
        heading.className = "performance-bar-heading";
        const name = document.createElement("strong");
        name.textContent = label;
        const value = document.createElement("span");
        value.textContent = formatCurrency(amount);
        heading.append(name, value);
        const track = document.createElement("div");
        track.className = "performance-bar-track";
        const bar = document.createElement("span");
        bar.className = ("performance-bar-fill " + colorClass).trim();
        bar.style.width = Math.max(3, amount / max * 100) + "%";
        track.append(bar);
        row.append(heading, track);
        if (item && Number.isFinite(Number(item.count))) {
            const count = document.createElement("small");
            count.textContent = Number(item.count) + " payment" + (Number(item.count) === 1 ? "" : "s");
            row.append(count);
        }
        element.append(row);
    });
}
let performanceOpenCostCategory = "";
function renderPerformanceCostGroups(rows) {
    if (!(performanceBreakdownEl instanceof HTMLElement))
        return;
    performanceBreakdownEl.replaceChildren();
    if (!rows.length) {
        performanceBreakdownEl.innerHTML = '<p class="status-text">No costs recorded in this month.</p>';
        return;
    }
    const groups = new Map();
    rows.forEach((item) => {
        const key = String(item.category || "other");
        const group = groups.get(key) ?? { key, label: formatExpenditureCategory(key), amountKsh: 0, count: 0, items: [] };
        group.amountKsh += Number(item.amountKsh ?? 0);
        group.count += Math.max(1, Number(item.count ?? 1));
        group.items.push(item);
        groups.set(key, group);
    });
    const ordered = [...groups.values()].sort((a, b) => b.amountKsh - a.amountKsh);
    if (!groups.has(performanceOpenCostCategory))
        performanceOpenCostCategory = "";
    const pills = document.createElement("div");
    pills.className = "performance-cost-pills";
    ordered.forEach((group) => {
        const open = group.key === performanceOpenCostCategory;
        const button = document.createElement("button");
        button.type = "button";
        button.className = `performance-cost-pill${open ? " is-open" : ""}`;
        button.setAttribute("aria-expanded", open ? "true" : "false");
        button.innerHTML = `<span>${escapeHtml(group.label)}</span><strong>${escapeHtml(formatCurrency(group.amountKsh))}</strong><small>${group.count}</small>`;
        button.addEventListener("click", () => {
            performanceOpenCostCategory = open ? "" : group.key;
            renderPerformanceCostGroups(rows);
        });
        pills.append(button);
    });
    performanceBreakdownEl.append(pills);
    const openGroup = groups.get(performanceOpenCostCategory);
    if (!openGroup)
        return;
    const list = document.createElement("div");
    list.className = "performance-cost-list";
    [...openGroup.items]
        .sort((a, b) => Number(b.amountKsh ?? 0) - Number(a.amountKsh ?? 0))
        .forEach((item) => {
        const row = document.createElement("div");
        row.className = "performance-row";
        const count = Number(item.count ?? 1);
        row.innerHTML = `<span><strong>${escapeHtml(item.payeeName || "Unknown")}</strong>${count > 1 ? `<small>${count} payments</small>` : ""}</span><strong>${escapeHtml(formatCurrency(item.amountKsh))}</strong>`;
        list.append(row);
    });
    performanceBreakdownEl.append(list);
}
function renderBuildingPerformance(data, previousData) {
    if (!data)
        return;
    const setText = (element, value) => { if (element instanceof HTMLElement)
        element.textContent = value; };
    const payments = Array.isArray(data.payments) ? data.payments : [];
    const expenses = Array.isArray(data.expenses) ? data.expenses : [];
    const collectors = Array.isArray(data.collectors) ? data.collectors : [];
    const total = Number(data.totalReceivedKsh ?? 0);
    const previous = Number(previousData?.totalReceivedKsh ?? 0);
    const delta = total - previous;
    const percentage = previous > 0 ? Math.round(delta / previous * 100) : null;
    const recordRows = buildRentRecordRows(data);
    const rentOwedKsh = sumRentRecordColumn(recordRows, "rentBalanceKsh") + sumRentRecordColumn(recordRows, "arrearsKsh");
    const depositOwedKsh = sumRentRecordColumn(recordRows, "depositBalanceKsh");
    setText(performanceTotalEl, formatCurrency(total));
    setText(performancePaymentCountEl, `${data.paymentCount} payments`);
    setText(performanceExpensesEl, formatCurrency(data.expenseTotalKsh));
    setText(performanceExpenseCountEl, `${data.expenseCount} entries`);
    setText(performanceNetEl, formatCurrency(data.netAfterCostsKsh));
    setText(document.getElementById("performance-still-owed"), formatCurrency(rentOwedKsh + depositOwedKsh));
    setText(document.getElementById("performance-still-owed-split"), `Rent ${formatCurrency(rentOwedKsh)} · Deposits ${formatCurrency(depositOwedKsh)}`);
    setText(performanceRemittedEl, formatCurrency(data.remittedToOwnerKsh));
    setText(performanceRemittanceCountEl, String(Array.isArray(data.remittances) ? data.remittances.length : 0) + " transfers");
    setText(performanceAgentDisbursementTotalEl, formatCurrency(data.agentDisbursementTotalKsh));
    setText(performanceAgentDisbursementCountEl, String(data.agentDisbursementCount ?? 0) + " payments");
    setText(performanceAgentAdvanceOutstandingEl, formatCurrency(data.agentAdvanceOutstandingKsh));
    if (performanceTotalChangeEl instanceof HTMLElement) {
        performanceTotalChangeEl.textContent = previous > 0
            ? (delta >= 0 ? "+" : "−") + formatCurrency(Math.abs(delta)) + " vs last month" + (percentage == null ? "" : " (" + (delta >= 0 ? "+" : "−") + Math.abs(percentage) + "%)")
            : "";
        performanceTotalChangeEl.classList.toggle("is-positive", delta > 0);
        performanceTotalChangeEl.classList.toggle("is-negative", delta < 0);
    }
    const collectorsCard = document.getElementById("performance-collectors-card");
    if (collectorsCard)
        collectorsCard.hidden = collectors.filter((item) => Number(item.amountKsh) > 0).length < 2;
    renderPerformanceDailyChart(payments, data.month);
    const typeTotals = new Map();
    payments.forEach((item) => {
        const type = String(item.type || "").toLowerCase();
        const category = type.includes("deposit") ? "Deposits"
            : type === "water" || type === "electricity" ? "Utilities"
                : type === "rent" ? "Rent" : "Other";
        typeTotals.set(category, (typeTotals.get(category) || 0) + (Number(item.amountKsh) || 0));
    });
    renderPerformanceBarList(performanceTypeChartEl, [...typeTotals.entries()].map(([name, amountKsh]) => ({ name, amountKsh })), (item) => item.name, (item) => item.amountKsh, "is-type-bar");
    renderPerformanceBarList(performanceCollectorsEl, collectors, (item) => String(item.name || "Not recorded") === "Unknown" ? "Not recorded" : String(item.name || "Not recorded"), (item) => item.amountKsh, "is-collector-bar");
    if (performanceBreakdownEl instanceof HTMLElement) {
        renderPerformanceCostGroups(Array.isArray(data.expenses) ? data.expenses : []);
    }
    if (performanceRemittancesEl instanceof HTMLElement) {
        performanceRemittancesEl.replaceChildren();
        const transfers = Array.isArray(data.remittances) ? data.remittances : [];
        if (!transfers.length)
            performanceRemittancesEl.innerHTML = '<p class="status-text">No agent remittances recorded in this month.</p>';
        transfers.forEach((item) => {
            const row = document.createElement("div");
            row.className = "performance-row";
            const removeButton = isCaretakerRole()
                ? ""
                : `<button type="button" class="btn-danger" data-action="delete-agent-remittance" data-remittance-id="${escapeHtml(item.id)}" data-agent-name="${escapeHtml(item.agentName)}" data-amount-ksh="${escapeHtml(item.amountKsh)}" data-paid-at="${escapeHtml(item.paidAt)}">Remove</button>`;
            row.innerHTML = `<span><strong>${escapeHtml(item.agentName)}</strong><small>${escapeHtml(formatDateTime(item.paidAt))}${item.reference ? ` · ${escapeHtml(item.reference)}` : ""}</small></span><strong>${escapeHtml(formatCurrency(item.amountKsh))}</strong>${removeButton}`;
            performanceRemittancesEl.append(row);
        });
    }
    if (performanceAgentReconciliationBodyEl instanceof HTMLElement) {
        performanceAgentReconciliationBodyEl.replaceChildren();
        const rows = Array.isArray(data.agentReconciliation) ? data.agentReconciliation : [];
        if (!rows.length) {
            performanceAgentReconciliationBodyEl.innerHTML = '<tr><td colspan="5">No agent collections, commissions, or remittances recorded in this month.</td></tr>';
        }
        rows.forEach((item) => {
            const row = document.createElement("tr");
            row.innerHTML = `<td>${escapeHtml(item.agentName)}</td><td>${escapeHtml(formatCurrency(item.collectedKsh))}</td><td>${escapeHtml(formatCurrency(item.commissionKsh))}</td><td>${escapeHtml(formatCurrency(item.remittedKsh))}</td><td>${escapeHtml(formatCurrency(item.unreconciledKsh))}</td>`;
            performanceAgentReconciliationBodyEl.append(row);
        });
    }
    if (performanceAgentDisbursementsEl instanceof HTMLElement) {
        performanceAgentDisbursementsEl.replaceChildren();
        const disbursements = Array.isArray(data.agentDisbursements) ? data.agentDisbursements : [];
        if (!disbursements.length) {
            performanceAgentDisbursementsEl.innerHTML = '<p class="status-text">No agent payments recorded in this month.</p>';
        }
        disbursements.forEach((item) => {
            const row = document.createElement("div");
            row.className = "performance-row";
            const type = item.kind === "advance" ? "Advance" : `Expense · ${String(item.category || "other").replaceAll("_", " ")}`;
            const detail = item.kind === "advance"
                ? `Outstanding ${formatCurrency(item.outstandingKsh)}`
                : String(item.title || "Expense");
            row.innerHTML = `<span><strong>${escapeHtml(item.agentName)} · ${escapeHtml(type)}</strong><small>${escapeHtml(formatDateTime(item.paidAt))} · ${escapeHtml(detail)}</small></span><strong>${escapeHtml(formatCurrency(item.amountKsh))}</strong>`;
            performanceAgentDisbursementsEl.append(row);
        });
    }
    if (agentAdvanceSelectEl instanceof HTMLSelectElement) {
        const previousAdvanceId = agentAdvanceSelectEl.value;
        const advances = Array.isArray(data.openAgentAdvances) ? data.openAgentAdvances : [];
        agentAdvanceSelectEl.replaceChildren();
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = advances.length ? "Select an open advance" : "No open advances";
        agentAdvanceSelectEl.append(placeholder);
        advances.forEach((item) => {
            const option = document.createElement("option");
            option.value = item.id;
            option.textContent = `${item.agentName} · ${formatDateTime(item.paidAt)} · ${formatCurrency(item.outstandingKsh)} remaining`;
            agentAdvanceSelectEl.append(option);
        });
        agentAdvanceSelectEl.value = advances.some((item) => item.id === previousAdvanceId) ? previousAdvanceId : "";
        agentAdvanceSelectEl.disabled = advances.length === 0;
        const submitButton = agentAdvanceSettlementFormEl?.querySelector('button[type="submit"]');
        if (submitButton instanceof HTMLButtonElement)
            submitButton.disabled = advances.length === 0;
    }
    if (performanceAgentAdvanceSettlementsEl instanceof HTMLElement) {
        performanceAgentAdvanceSettlementsEl.replaceChildren();
        const settlements = Array.isArray(data.agentAdvanceSettlements) ? data.agentAdvanceSettlements : [];
        if (!settlements.length) {
            performanceAgentAdvanceSettlementsEl.innerHTML = '<p class="status-text">No advance settlements recorded in this month.</p>';
        }
        settlements.forEach((item) => {
            const row = document.createElement("div");
            row.className = "performance-row";
            const description = item.kind === "returned"
                ? "Returned to owner"
                : `Spent · ${String(item.category || "other").replaceAll("_", " ")} · ${item.title || "Expense"}`;
            row.innerHTML = `<span><strong>${escapeHtml(item.agentName)} · ${escapeHtml(description)}</strong><small>${escapeHtml(formatDateTime(item.paidAt))}${item.payeeName ? ` · Paid to ${escapeHtml(item.payeeName)}` : ""}</small></span><strong>${escapeHtml(formatCurrency(item.amountKsh))}</strong>`;
            performanceAgentAdvanceSettlementsEl.append(row);
        });
    }
    if (performancePaymentsBodyEl instanceof HTMLElement) {
        performancePaymentsBodyEl.replaceChildren();
        const rows = Array.isArray(data.payments) ? data.payments : [];
        if (!rows.length)
            performancePaymentsBodyEl.innerHTML = '<tr><td colspan="7">No payments recorded in this month.</td></tr>';
        rows.forEach((item) => {
            const row = document.createElement("tr");
            const destinationLabel = item.collectionDestination === "building_account" ? "Building account" : item.collectionDestination === "agent" ? "Agent" : "Unspecified";
            row.innerHTML = `<td>${escapeHtml(formatDateTime(item.paidAt))}</td><td>${escapeHtml(item.houseNumber || "-")}</td><td>${escapeHtml(item.type)}</td><td>${escapeHtml(formatCurrency(item.amountKsh))}</td><td>${escapeHtml(String(item.provider || "-").toUpperCase())}</td><td>${escapeHtml(destinationLabel)}</td><td>${escapeHtml(item.collectedByName || "Unknown")}</td>`;
            performancePaymentsBodyEl.append(row);
        });
    }
}
let absenceNotices = [];
function absenceDay(day) {
    return day
        ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
        : "-";
}
function renderAbsenceNotices() {
    const section = document.getElementById("absence-notices-section");
    const list = document.getElementById("absence-notices-list");
    if (!(section instanceof HTMLElement) || !(list instanceof HTMLElement))
        return;
    const focused = getFocusedBuildingId();
    const today = new Date().toISOString().slice(0, 10);
    const rows = absenceNotices
        .filter((item) => !focused || normalizeLookupBuildingId(item.buildingId) === focused)
        .filter((item) => item.status === "pending" ||
        (item.kind === "away" && item.status === "confirmed") ||
        (item.kind === "move_out" && item.status === "confirmed" && item.leaveDate >= today))
        .sort((a, b) => {
        const rank = (item) => item.status === "pending" || (item.return && !item.return.confirmedAt) ? 0 : 1;
        return rank(a) - rank(b) || a.leaveDate.localeCompare(b.leaveDate);
    });
    section.hidden = rows.length === 0;
    list.replaceChildren();
    rows.forEach((item) => {
        const card = document.createElement("article");
        card.className = "absence-notice";
        const backWaiting = item.return && !item.return.confirmedAt;
        const meter = backWaiting ? item.return.meter : item.leaveMeter;
        const what = item.kind === "away"
            ? `Going away ${absenceDay(item.leaveDate)} – back ${absenceDay(item.returnDate)}`
            : `Moving out ${absenceDay(item.leaveDate)}`;
        const status = item.status === "pending"
            ? item.kind === "away" ? "Check the meter photo and confirm" : item.shortNotice ? "Short notice (less than a month)" : "Check the meter photo and confirm"
            : backWaiting
                ? `Back ${absenceDay(item.return.date)}: meter ${item.return.meter.reading} (was ${item.leaveMeter.reading}). Confirm return.`
                : item.kind === "away"
                    ? item.pauseFrom ? `Away now · utilities not billed ${formatBillingMonth(item.pauseFrom)} – ${formatBillingMonth(item.pauseTo)}` : "Away now"
                    : "Confirmed";
        const canDecide = item.status === "pending" || backWaiting;
        card.innerHTML = `
      <a class="absence-photo" href="${escapeHtml(meter.photoUrl)}" target="_blank" rel="noopener"><img src="${escapeHtml(meter.photoUrl)}" alt="Water meter photo, house ${escapeHtml(item.houseNumber)}" loading="lazy" /></a>
      <div class="absence-body">
        <strong>House ${escapeHtml(item.houseNumber)}${item.tenantName ? ` · ${escapeHtml(item.tenantName)}` : ""}</strong>
        <span>${escapeHtml(what)}</span>
        <span>Meter ${escapeHtml(String(meter.reading))}</span>
        <small class="${item.shortNotice && item.status === "pending" ? "is-warning-text" : ""}">${escapeHtml(status)}</small>
      </div>
      ${canDecide ? `<div class="absence-actions">
        <button type="button" data-absence-action="${backWaiting ? "confirm-return" : "confirm"}" data-absence-id="${escapeHtml(item.id)}">${backWaiting ? "Confirm return" : "Confirm"}</button>
        <button type="button" class="ghost-btn" data-absence-action="reject" data-absence-id="${escapeHtml(item.id)}">Reject</button>
      </div>` : ""}
    `;
        list.append(card);
    });
}
async function loadAbsenceNotices() {
    const payload = await requestJson("/api/landlord/absence-notices");
    absenceNotices = Array.isArray(payload?.data) ? payload.data : [];
    renderAbsenceNotices();
}
document.getElementById("absence-notices-list")?.addEventListener("click", async (event) => {
    const button = event.target instanceof HTMLElement ? event.target.closest("[data-absence-action]") : null;
    if (!(button instanceof HTMLButtonElement))
        return;
    const action = button.dataset.absenceAction;
    const id = button.dataset.absenceId;
    let body = {};
    if (action === "reject") {
        const reason = window.prompt("Why? The tenant will see this (e.g. \"Photo is blurry, please retake\").");
        if (!reason || !reason.trim())
            return;
        body = { reason: reason.trim() };
    }
    button.disabled = true;
    try {
        await requestJson(`/api/landlord/absence-notices/${encodeURIComponent(id)}/${action}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body)
        });
        setStatus(action === "reject" ? "Sent back to the tenant." : "Confirmed.");
        await Promise.all([loadAbsenceNotices(), loadBills()]);
    }
    catch (error) {
        handleLandlordError(error, "Could not update the notice.");
        button.disabled = false;
    }
});
function setPerformanceTab(tab) {
    const active = tab === "record" ? "record" : "analysis";
    document.querySelectorAll("[data-performance-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.performancePanel !== active;
    });
    document.querySelectorAll("[data-performance-tab]").forEach((button) => {
        button.setAttribute("aria-selected", button.dataset.performanceTab === active ? "true" : "false");
    });
    try {
        localStorage.setItem("landlord.performanceTab", active);
    }
    catch {
    }
}
document.querySelectorAll("[data-performance-tab]").forEach((button) => {
    button.addEventListener("click", () => {
        setPerformanceTab(button.dataset.performanceTab);
        ensureBuildingPerformanceLoaded();
    });
});
function ensureBuildingPerformanceLoaded(force = false) {
    syncPerformanceBuildingOptions();
    const buildingId = performanceBuildingEl instanceof HTMLSelectElement ? performanceBuildingEl.value : "";
    const month = performanceMonthEl instanceof HTMLInputElement ? performanceMonthEl.value : "";
    const shown = lastBuildingPerformance;
    if (!force && shown && shown.buildingId === buildingId && shown.month === month)
        return;
    void loadBuildingPerformance().catch((error) => handleLandlordError(error, "Unable to load building performance."));
}
setPerformanceTab((() => {
    try {
        return localStorage.getItem("landlord.performanceTab");
    }
    catch {
        return null;
    }
})());
var lastBuildingPerformance = null;
function formatReportMonth(month) {
    const date = new Date(`${month}-01T00:00:00`);
    return Number.isNaN(date.getTime())
        ? String(month)
        : new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(date);
}
function formatReportDate(value) {
    const date = value ? new Date(value) : new Date();
    return Number.isNaN(date.getTime())
        ? ""
        : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}
const RENT_RECORD_COLUMNS = [
    { key: "rentKsh", label: "Rent" },
    { key: "rentPaidKsh", label: "Rent paid" },
    { key: "rentBalanceKsh", label: "Rent balance" },
    { key: "arrearsKsh", label: "Arrears" },
    { key: "depositKsh", label: "Deposit" },
    { key: "depositPaidKsh", label: "Deposit paid" },
    { key: "depositBalanceKsh", label: "Deposit balance" },
    { key: "utilitiesPaidKsh", label: "Utilities paid" },
    { key: "amountPaidKsh", label: "Amount paid" }
];
function buildRentRecordRows(data) {
    const houses = Array.isArray(data?.houses) ? data.houses : [];
    const agentHouses = data?.agentCheck?.houses ?? {};
    return houses.map((house) => {
        const agent = agentHouses[house.houseNumber];
        const paidToAgentKsh = Number(agent?.paidToAgentKsh) || 0;
        const reportedByAgentKsh = Number(agent?.reportedByAgentKsh) || 0;
        const occupied = house.status !== "empty";
        const note = !occupied
            ? "VACANT"
            : house.status === "not_charged"
                ? String(house.notBilledReason || "NOT BILLED").toUpperCase()
                : "";
        const depositToCheck = occupied && Number(house.depositNeededKsh) <= 0;
        return {
            houseNumber: house.houseNumber,
            tenantName: occupied ? house.tenantName || "-" : "",
            note,
            depositNote: depositToCheck ? "TO CHECK" : "",
            rentKsh: note ? null : house.rentKsh,
            rentPaidKsh: note ? null : house.rentPaidKsh,
            rentBalanceKsh: note ? null : house.rentShortKsh,
            arrearsKsh: occupied && !house.closeUnknown ? house.earlierDueKsh : null,
            depositKsh: occupied && !depositToCheck ? house.depositNeededKsh : null,
            depositPaidKsh: occupied && !depositToCheck ? house.depositPaidKsh : null,
            depositBalanceKsh: occupied && !depositToCheck ? Math.max(0, house.depositNeededKsh - house.depositPaidKsh) : null,
            utilitiesPaidKsh: house.utilitiesReceivedKsh || null,
            amountPaidKsh: house.totalReceivedKsh || null,
            paidToAgentKsh: paidToAgentKsh || null,
            reportedByAgentKsh: agent ? reportedByAgentKsh : null,
            notReportedKsh: Math.max(0, paidToAgentKsh - reportedByAgentKsh)
        };
    });
}
function rentRecordColumns(data) {
    const agentName = String(data?.agentCheck?.agentName || "").trim().toUpperCase();
    return agentName
        ? [
            ...RENT_RECORD_COLUMNS,
            { key: "paidToAgentKsh", label: `Paid to ${agentName}` },
            { key: "reportedByAgentKsh", label: `${agentName} reported` }
        ]
        : RENT_RECORD_COLUMNS;
}
function sumRentRecordColumn(rows, key) {
    return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}
function buildPerformanceReportHtml(data) {
    const buildingName = data.buildingName || getBuildingDisplayNameById(data.buildingId, data.buildingId);
    const monthLabel = formatReportMonth(data.month).toUpperCase();
    const rows = buildRentRecordRows(data);
    const columns = rentRecordColumns(data);
    const agentName = String(data?.agentCheck?.agentName || "").trim().toUpperCase();
    const notReported = rows.filter((row) => row.notReportedKsh > 0);
    const notReportedKsh = sumRentRecordColumn(notReported, "notReportedKsh");
    const amount = (value) => value == null || value === "" ? "—" : escapeHtml(Number(value).toLocaleString("en-US"));
    const expenses = Array.isArray(data.expenseItems) ? data.expenseItems : [];
    const rentArrearsTotal = sumRentRecordColumn(rows, "rentBalanceKsh") + sumRentRecordColumn(rows, "arrearsKsh");
    const depositArrearsTotal = sumRentRecordColumn(rows, "depositBalanceKsh");
    const toCheck = rows.filter((row) => row.depositNote).length;
    const closeUnknown = (Array.isArray(data?.houses) ? data.houses : [])
        .filter((house) => house.closeUnknown)
        .map((house) => house.houseNumber);
    const footer = (page) => `<p class="rr-footer">${escapeHtml(buildingName.toUpperCase())} | ${escapeHtml(monthLabel)} | PAGE ${page}</p>`;
    const head = `
    <header class="rr-head">
      <div><strong class="rr-brand">CAPTYN GLOBAL</strong><span>PROPERTY MANAGEMENT</span></div>
      <div class="rr-head-right"><strong>${escapeHtml(buildingName.toUpperCase())}</strong><span>RENT RECORD — ${escapeHtml(monthLabel)}</span></div>
    </header>`;
    return `
    <section class="rr-page">
      ${head}
      <h1 class="rr-title">${escapeHtml(buildingName.toUpperCase())} RENT RECORD — ${escapeHtml(monthLabel)}</h1>
      <table class="rr-table">
        <thead><tr><th>House no.</th><th>Tenant</th>${columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((row) => `
          <tr${row.notReportedKsh > 0 ? ' class="rr-unreported"' : ""}>
            <td>${escapeHtml(row.houseNumber)}</td>
            <td class="rr-text">${escapeHtml(row.tenantName)}</td>
            ${columns.map((column) => {
        if (row.note && ["rentKsh", "rentPaidKsh", "rentBalanceKsh"].includes(column.key)) {
            return column.key === "rentKsh" ? `<td class="rr-note">${escapeHtml(row.note)}</td>` : "<td>—</td>";
        }
        if (row.depositNote && column.key === "depositKsh")
            return `<td class="rr-note rr-warn">${row.depositNote}</td>`;
        return `<td>${amount(row[column.key])}</td>`;
    }).join("")}
          </tr>`).join("")}
        </tbody>
        <tfoot><tr><td>TOTAL</td><td></td>${columns.map((column) => `<td>${amount(sumRentRecordColumn(rows, column.key))}</td>`).join("")}</tr></tfoot>
      </table>
      ${notReported.length ? `<p class="rr-legend"><span class="rr-swatch"></span>Paid to ${escapeHtml(agentName)} but not in ${escapeHtml(agentName)}'s report: houses ${notReported.map((row) => escapeHtml(row.houseNumber)).join(", ")} — KSh ${amount(notReportedKsh)}.</p>` : ""}
      <p class="rr-source">Rent paid = this month's rent covered. Arrears = rent owed from earlier months${data.isCurrentMonth ? "" : " at the month's end"}.${closeUnknown.length ? ` Balance set after the month (${escapeHtml(closeUnknown.join(", "))}): rent paid = rent received this month, no arrears shown.` : ""} Amount paid = all money received from the house this month (rent, deposit, utilities).${toCheck ? ` Deposit TO CHECK = no deposit recorded yet (${toCheck} houses).` : ""} Prepared ${escapeHtml(formatReportDate())}.</p>
      ${footer(1)}
    </section>

    <section class="rr-page">
      ${head}
      <h1 class="rr-title">${escapeHtml(buildingName.toUpperCase())}<br />${escapeHtml(monthLabel)} RENT SUMMARY</h1>
      <table class="rr-summary">
        <thead><tr><th>Collection / expenditure summary</th><th>Amount (KSh)</th></tr></thead>
        <tbody>
          <tr><td>Rent collected</td><td>${amount(data.rentReceivedKsh)}</td></tr>
          <tr><td>Deposits collected</td><td>${amount(data.depositsReceivedKsh)}</td></tr>
          <tr><td>Utilities collected</td><td>${amount(data.utilitiesReceivedKsh)}</td></tr>
          <tr class="rr-strong"><td>Total collected</td><td>${amount(data.totalReceivedKsh)}</td></tr>
          <tr><td>Less: expenditure (below)</td><td>(${amount(data.expenseTotalKsh)})</td></tr>
          <tr class="rr-strong"><td>Amount after expenditure</td><td>${Number(data.netAfterCostsKsh) < 0 ? `(${amount(Math.abs(data.netAfterCostsKsh))})` : amount(data.netAfterCostsKsh)}</td></tr>
          <tr><td>Rent still owed (this month and arrears)</td><td>${amount(rentArrearsTotal)}</td></tr>
          <tr><td>Deposit balances owed</td><td>${amount(depositArrearsTotal)}</td></tr>
          ${agentName ? `
          <tr><td>Paid by tenants to ${escapeHtml(agentName)}</td><td>${amount(sumRentRecordColumn(rows, "paidToAgentKsh"))}</td></tr>
          <tr><td>Shown in ${escapeHtml(agentName)}'s report</td><td>${amount(sumRentRecordColumn(rows, "reportedByAgentKsh"))}</td></tr>
          <tr class="rr-strong rr-unreported"><td>Paid to ${escapeHtml(agentName)}, not in their report (${notReported.length} houses)</td><td>${amount(notReportedKsh)}</td></tr>` : ""}
        </tbody>
      </table>

      <h2 class="rr-subtitle">Expenditure</h2>
      <table class="rr-expenses">
        <thead><tr><th>Date</th><th>Category</th><th>What for</th><th>Paid to</th><th>House</th><th>Amount (KSh)</th></tr></thead>
        <tbody>${expenses.length === 0 ? '<tr><td colspan="6">No expenditure recorded this month.</td></tr>' : expenses.map((item) => `
          <tr>
            <td>${escapeHtml(formatReportDate(item.paidAt))}</td>
            <td>${escapeHtml(formatExpenditureCategory(item.category))}</td>
            <td class="rr-text">${escapeHtml(item.title || "-")}</td>
            <td class="rr-text">${escapeHtml(item.payeeName || "-")}</td>
            <td>${escapeHtml(item.houseNumber || "-")}</td>
            <td>${amount(item.amountKsh)}</td>
          </tr>`).join("")}
        </tbody>
        <tfoot><tr><td colspan="5">TOTAL EXPENDITURE</td><td>${amount(data.expenseTotalKsh)}</td></tr></tfoot>
      </table>

      <table class="rr-sign">
        <tr><th colspan="2">Prepared by — Captyn Global</th><th colspan="2">Checked by — Finance manager</th></tr>
        <tr><td>Name:</td><td></td><td>Name:</td><td></td></tr>
        <tr class="rr-sign-row"><td>Sign:</td><td></td><td>Sign:</td><td></td></tr>
        <tr><th colspan="4">Checked by — Property owner</th></tr>
        <tr><td>Name:</td><td colspan="3"></td></tr>
        <tr class="rr-sign-row"><td>Sign:</td><td colspan="3"></td></tr>
      </table>
      ${footer(2)}
    </section>
  `;
}
function renderRentRecordPreview(data) {
    const container = document.getElementById("performance-rent-record");
    if (!(container instanceof HTMLElement))
        return;
    container.innerHTML = data ? `<div class="rent-record">${buildPerformanceReportHtml(data)}</div>` : "";
    renderAgentCheckEditor(data);
}
function renderAgentCheckEditor(data) {
    const body = document.getElementById("performance-agent-check-body");
    const nameInput = document.getElementById("performance-agent-name");
    if (!(body instanceof HTMLElement))
        return;
    const check = data?.agentCheck ?? null;
    if (nameInput instanceof HTMLInputElement)
        nameInput.value = check?.agentName ?? "";
    const houses = Array.isArray(data?.houses) ? data.houses : [];
    const value = (amount) => (Number(amount) > 0 ? String(Math.round(Number(amount))) : "");
    body.innerHTML = houses.map((house) => {
        const saved = check?.houses?.[house.houseNumber];
        return `<tr data-house-number="${escapeHtml(house.houseNumber)}">
      <td>${escapeHtml(house.houseNumber)}</td>
      <td>${escapeHtml(house.tenantName || (house.status === "empty" ? "Vacant" : "-"))}</td>
      <td><input class="rent-sheet-input" data-field="paid" type="number" inputmode="numeric" min="0" step="1" value="${value(saved?.paidToAgentKsh)}" aria-label="Paid to agent, house ${escapeHtml(house.houseNumber)}" /></td>
      <td><input class="rent-sheet-input" data-field="reported" type="number" inputmode="numeric" min="0" step="1" value="${value(saved?.reportedByAgentKsh)}" aria-label="Agent reported, house ${escapeHtml(house.houseNumber)}" /></td>
    </tr>`;
    }).join("");
}
document.getElementById("performance-agent-check-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!lastBuildingPerformance)
        return;
    const nameInput = document.getElementById("performance-agent-name");
    const houses = [...document.querySelectorAll("#performance-agent-check-body tr[data-house-number]")].map((row) => ({
        houseNumber: row.dataset.houseNumber,
        paidToAgentKsh: Number(row.querySelector('input[data-field="paid"]')?.value) || 0,
        reportedByAgentKsh: Number(row.querySelector('input[data-field="reported"]')?.value) || 0
    }));
    const button = event.target.querySelector("button[type=submit]");
    if (button instanceof HTMLButtonElement)
        button.disabled = true;
    try {
        await requestJson("/api/landlord/agent-checks", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                buildingId: lastBuildingPerformance.buildingId,
                month: lastBuildingPerformance.month,
                agentName: nameInput instanceof HTMLInputElement ? nameInput.value.trim() : "",
                houses
            })
        });
        setStatus("Agent check saved.");
        ensureBuildingPerformanceLoaded(true);
    }
    catch (error) {
        handleLandlordError(error, "Could not save the agent check.");
    }
    finally {
        if (button instanceof HTMLButtonElement)
            button.disabled = false;
    }
});
function printBuildingPerformanceReport() {
    if (!lastBuildingPerformance) {
        showError("Load the month first, then print.");
        return;
    }
    let container = document.getElementById("performance-print-report");
    if (!container) {
        container = document.createElement("div");
        container.id = "performance-print-report";
        document.body.append(container);
    }
    container.innerHTML = `<div class="rent-record">${buildPerformanceReportHtml(lastBuildingPerformance)}</div>`;
    document.body.classList.add("printing-performance-report");
    const done = () => {
        document.body.classList.remove("printing-performance-report");
        window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
}
async function loadBuildingPerformance() {
    syncPerformanceBuildingOptions();
    if (!(performanceBuildingEl instanceof HTMLSelectElement) || !(performanceMonthEl instanceof HTMLInputElement))
        return;
    const now = new Date();
    if (!performanceMonthEl.value)
        performanceMonthEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const buildingId = String(performanceBuildingEl.value || "");
    if (!buildingId)
        throw new Error("No building is available for performance reporting.");
    const params = new URLSearchParams({ buildingId, month: performanceMonthEl.value });
    const selectedMonth = performanceMonthEl.value;
    const [year, month] = selectedMonth.split("-").map(Number);
    const previousDate = new Date(Date.UTC(year, month - 2, 1));
    const previousMonth = `${previousDate.getUTCFullYear()}-${String(previousDate.getUTCMonth() + 1).padStart(2, "0")}`;
    const previousParams = new URLSearchParams({ buildingId, month: previousMonth });
    const [responseResult, previousResult] = await Promise.allSettled([
        requestJson(`/api/landlord/building-performance?${params.toString()}`),
        requestJson(`/api/landlord/building-performance?${previousParams.toString()}`)
    ]);
    if (responseResult.status === "rejected")
        throw responseResult.reason;
    lastBuildingPerformance = responseResult.value.data ?? null;
    renderRentRecordPreview(lastBuildingPerformance);
    renderBuildingPerformance(responseResult.value.data, previousResult.status === "fulfilled" ? previousResult.value.data : null);
}
function syncCollectionsReportBuildingOptions() {
    if (!(collectionsReportBuildingEl instanceof HTMLSelectElement)) {
        return;
    }
    const previous = String(collectionsReportBuildingEl.value || "");
    collectionsReportBuildingEl.replaceChildren();
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All assigned buildings";
    collectionsReportBuildingEl.append(allOption);
    state.buildings.forEach((building) => {
        const option = document.createElement("option");
        option.value = building.id;
        option.textContent = building.name || building.id;
        collectionsReportBuildingEl.append(option);
    });
    collectionsReportBuildingEl.value = [...collectionsReportBuildingEl.options].some((option) => option.value === previous) ? previous : "";
}
function getCollectionsReportRows() {
    const from = String(collectionsReportFromEl?.value || "");
    const to = String(collectionsReportToEl?.value || "");
    return state.collectionsReportPayments
        .filter((item) => {
        const paidDate = String(item.paidAt || "").slice(0, 10);
        return (!from || paidDate >= from) && (!to || paidDate <= to);
    })
        .sort((a, b) => String(b.paidAt || "").localeCompare(String(a.paidAt || "")));
}
function renderCollectionsReport() {
    if (!(collectionsReportBodyEl instanceof HTMLElement)) {
        return;
    }
    const rows = getCollectionsReportRows();
    const totalKsh = rows.reduce((sum, item) => sum + Number(item.amountKsh || 0), 0);
    if (collectionsReportSummaryEl instanceof HTMLElement) {
        collectionsReportSummaryEl.textContent = `${rows.length} payment${rows.length === 1 ? "" : "s"} recorded · ${formatCurrency(totalKsh)} collected`;
    }
    collectionsReportBodyEl.replaceChildren();
    if (!rows.length) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="7">No rent payments found for this report period.</td>';
        collectionsReportBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        const resident = item.tenantName || item.phoneNumber || "Not recorded";
        row.innerHTML = `
      <td>${escapeHtml(getBuildingDisplayNameById(item.buildingId, item.buildingId || "-"))}</td>
      <td>${escapeHtml(item.houseNumber || "-")}</td>
      <td>${escapeHtml(resident)}</td>
      <td>${escapeHtml(formatCurrency(item.amountKsh))}</td>
      <td>${escapeHtml(formatDateTime(item.paidAt))}</td>
      <td>${escapeHtml(String(item.provider || "-").toUpperCase())}</td>
      <td>${escapeHtml(item.providerReference || "-")}</td>
    `;
        collectionsReportBodyEl.append(row);
    });
}
async function loadCollectionsReport() {
    if (!(collectionsReportBuildingEl instanceof HTMLSelectElement)) {
        return;
    }
    syncCollectionsReportBuildingOptions();
    if (collectionsReportFromEl instanceof HTMLInputElement && !collectionsReportFromEl.value) {
        const now = new Date();
        collectionsReportFromEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    }
    if (collectionsReportToEl instanceof HTMLInputElement && !collectionsReportToEl.value) {
        const now = new Date();
        collectionsReportToEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    }
    const selectedBuildingId = String(collectionsReportBuildingEl.value || "");
    const buildingIds = selectedBuildingId ? [selectedBuildingId] : state.buildings.map((item) => item.id);
    const payments = await Promise.all(buildingIds.map(async (buildingId) => {
        const params = new URLSearchParams({ buildingId, limit: "2000" });
        const payload = await requestJson(`/api/landlord/rent-payments?${params.toString()}`);
        return Array.isArray(payload.data) ? payload.data : [];
    }));
    state.collectionsReportPayments = payments.flat();
    renderCollectionsReport();
}
function escapeCsv(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
}
function exportCollectionsReportCsv() {
    const rows = getCollectionsReportRows();
    const lines = [
        ["Building", "House", "Resident", "Amount KSh", "Paid on", "Method", "Reference"],
        ...rows.map((item) => [
            getBuildingDisplayNameById(item.buildingId, item.buildingId || "-"),
            item.houseNumber || "",
            item.tenantName || item.phoneNumber || "Not recorded",
            Number(item.amountKsh || 0),
            item.paidAt || "",
            item.provider || "",
            item.providerReference || ""
        ])
    ].map((line) => line.map(escapeCsv).join(","));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `collections-report-${collectionsReportFromEl?.value || "all"}-to-${collectionsReportToEl?.value || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}
function exportBuildingPerformanceCsv(data) {
    const buildingName = getBuildingDisplayNameById(data.buildingId, data.buildingId || "-");
    const lines = [];
    const appendSection = (title, headers, rows) => {
        if (lines.length)
            lines.push("");
        lines.push(escapeCsv(title));
        lines.push(headers.map(escapeCsv).join(","));
        rows.forEach((row) => lines.push(row.map(escapeCsv).join(",")));
    };
    const payments = Array.isArray(data.payments) ? data.payments : [];
    const expenses = Array.isArray(data.expenses) ? data.expenses : [];
    const remittances = Array.isArray(data.remittances) ? data.remittances : [];
    const disbursements = Array.isArray(data.agentDisbursements) ? data.agentDisbursements : [];
    const settlements = Array.isArray(data.agentAdvanceSettlements) ? data.agentAdvanceSettlements : [];
    const reconciliation = Array.isArray(data.agentReconciliation) ? data.agentReconciliation : [];
    const recordRows = buildRentRecordRows(data);
    const cell = (value) => value == null ? "" : value;
    const recordColumns = rentRecordColumns(data);
    const agentLabel = String(data?.agentCheck?.agentName || "").trim().toUpperCase();
    appendSection(`${buildingName} rent record — ${formatReportMonth(data.month)}`, ["House no.", "Tenant", ...recordColumns.map((column) => `${column.label} (KSh)`), ...(agentLabel ? [`Not in ${agentLabel} report (KSh)`] : [])], [
        ...recordRows.map((row) => [
            row.houseNumber,
            row.tenantName,
            ...recordColumns.map((column) => row.note && column.key === "rentKsh" ? row.note : row.depositNote && column.key === "depositKsh" ? row.depositNote : cell(row[column.key])),
            ...(agentLabel ? [row.notReportedKsh || ""] : [])
        ]),
        ["TOTAL", "", ...recordColumns.map((column) => sumRentRecordColumn(recordRows, column.key)), ...(agentLabel ? [sumRentRecordColumn(recordRows, "notReportedKsh")] : [])]
    ]);
    appendSection("Summary", ["Item", "Amount (KSh)"], [
        ["Rent collected", data.rentReceivedKsh],
        ["Deposits collected", data.depositsReceivedKsh],
        ["Utilities collected", data.utilitiesReceivedKsh],
        ["Total collected", data.totalReceivedKsh],
        ["Expenditure", data.expenseTotalKsh],
        ["Amount after expenditure", data.netAfterCostsKsh],
        ["Rent still owed (this month and arrears)", sumRentRecordColumn(recordRows, "rentBalanceKsh") + sumRentRecordColumn(recordRows, "arrearsKsh")],
        ["Deposit balances owed", sumRentRecordColumn(recordRows, "depositBalanceKsh")]
    ]);
    const expenseItems = Array.isArray(data.expenseItems) ? data.expenseItems : [];
    appendSection("Expenditure", ["Date", "Category", "What for", "Paid to", "House", "Amount (KSh)"], [
        ...expenseItems.map((item) => [
            String(item.paidAt || "").slice(0, 10), formatExpenditureCategory(item.category), item.title, item.payeeName, item.houseNumber, item.amountKsh
        ]),
        ["TOTAL", "", "", "", "", data.expenseTotalKsh]
    ]);
    appendSection("Payments", ["Paid at", "House", "Type", "Amount KSh", "Method", "Paid to", "Collected by"], payments.map((item) => [
        item.paidAt, item.houseNumber, item.type, item.amountKsh, item.provider,
        item.collectionDestination === "building_account" ? "Building account" : item.collectionDestination === "agent" ? "Agent" : "Unspecified",
        item.collectedByName || "Unknown"
    ]));
    appendSection("Cost breakdown", ["Category", "Payee", "Amount KSh", "Entries"], expenses.map((item) => [
        item.category, item.payeeName, item.amountKsh, item.count
    ]));
    appendSection("Agent reconciliation", ["Agent", "Collected KSh", "Commission KSh", "Remitted KSh", "Unreconciled KSh"], reconciliation.map((item) => [
        item.agentName, item.collectedKsh, item.commissionKsh, item.remittedKsh, item.unreconciledKsh
    ]));
    appendSection("Agent remittances to owner", ["Agent", "Amount KSh", "Paid at", "Reference", "Note"], remittances.map((item) => [
        item.agentName, item.amountKsh, item.paidAt, item.reference, item.note
    ]));
    appendSection("Money sent to agents", ["Agent", "Kind", "Category", "Description", "Amount KSh", "Paid at", "Outstanding KSh", "Reference", "Note"], disbursements.map((item) => [
        item.agentName, item.kind, item.category, item.title, item.amountKsh, item.paidAt,
        item.outstandingKsh, item.reference, item.note
    ]));
    appendSection("Agent advance settlements", ["Agent", "Kind", "Category", "Description", "Payee", "Amount KSh", "Paid at", "Reference", "Note"], settlements.map((item) => [
        item.agentName, item.kind, item.category, item.title, item.payeeName,
        item.amountKsh, item.paidAt, item.reference, item.note
    ]));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeBuildingName = buildingName.replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-") || "building";
    link.href = url;
    link.download = `rent-record-${safeBuildingName}-${data.month || "report"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}
async function downloadBuildingPerformanceCsv() {
    const buildingId = String(performanceBuildingEl instanceof HTMLSelectElement ? performanceBuildingEl.value : "").trim();
    const month = String(performanceMonthEl instanceof HTMLInputElement ? performanceMonthEl.value : "").trim();
    if (!buildingId || !month) {
        throw new Error("Choose a building and month before exporting performance.");
    }
    const params = new URLSearchParams({ buildingId, month });
    const payload = await requestJson(`/api/landlord/building-performance?${params.toString()}`);
    if (!payload?.data) {
        throw new Error("Performance data was not available for export.");
    }
    exportBuildingPerformanceCsv(payload.data);
}
async function loadPaymentCorrections() {
    const buildingId = getSelectedPaymentCorrectionBuildingId();
    const houseNumber = normalizeHouse(paymentCorrectionHouseEl?.value);
    const utilityType = String(paymentCorrectionUtilityTypeEl?.value || "").trim();
    const params = new URLSearchParams({ limit: "600" });
    if (buildingId) {
        params.set("buildingId", buildingId);
    }
    if (houseNumber) {
        params.set("houseNumber", houseNumber);
    }
    const rentPayload = await requestJson(`/api/landlord/rent-payments?${params.toString()}`);
    state.rentPayments = Array.isArray(rentPayload.data) ? rentPayload.data : [];
    const utilityParams = new URLSearchParams(params);
    if (utilityType) {
        utilityParams.set("utilityType", utilityType);
    }
    const utilityPayload = await requestJson(`/api/landlord/utilities/payments?${utilityParams.toString()}`);
    state.payments = Array.isArray(utilityPayload.data) ? utilityPayload.data : [];
    renderUtilityPayments(state.payments);
    renderPaymentCorrections();
    renderKeyedPrices();
    renderMetrics();
}
function parsePromptDateTime(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    const normalized = raw.includes(" ") && !raw.includes("T") ? raw.replace(" ", "T") : raw;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
function formatPromptDateTime(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
        return "";
    }
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? raw : toDateTimeLocalInputValue(parsed);
}
function promptForLandlordPaymentEdit(button) {
    const currentAmount = Number(button?.dataset?.amountKsh ?? 0);
    const currentProvider = normalizePaymentProvider(button?.dataset?.provider || "cash");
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
        buildingId: String(button?.dataset?.buildingId ?? "").trim(),
        amountKsh,
        provider,
        providerReference: providerReference || undefined,
        billingMonth: billingMonth || undefined,
        paidAt: paidAt || undefined
    };
    if (String(button?.dataset?.action ?? "") === "edit-utility-payment") {
        const noteRaw = window.prompt("Note (optional)", currentNote);
        if (noteRaw === null) {
            return null;
        }
        payload.note = noteRaw.trim() || undefined;
    }
    return payload;
}
async function handleCorrectionPaymentAction(button) {
    const action = String(button?.dataset?.action ?? "").trim();
    const paymentId = String(button?.dataset?.paymentId ?? "").trim();
    const buildingId = String(button?.dataset?.buildingId ?? "").trim();
    const houseNumber = normalizeHouse(button?.dataset?.houseNumber);
    const utilityType = String(button?.dataset?.utilityType ?? "").trim();
    if (!paymentId || !buildingId || !houseNumber) {
        showError("Payment details are missing. Refresh and try again.");
        return;
    }
    const isRent = action.includes("rent");
    const isEdit = action.startsWith("edit-");
    const isUnrecord = action.startsWith("unrecord-");
    const isAllocation = action === "allocate-rent-payment";
    if (!isEdit && !isUnrecord && !isAllocation) {
        return;
    }
    if (!isRent && !utilityType) {
        showError("Utility type is missing for this payment.");
        return;
    }
    button.disabled = true;
    clearError();
    try {
        if (isAllocation) {
            const currentDepositAmount = Math.max(0, Number(button.dataset.depositAmountKsh ?? 0));
            const raw = window.prompt(`How much of the KSh ${formatCurrency(button.dataset.amountKsh)} receipt was for deposit? The remainder stays allocated to rent.`, String(currentDepositAmount));
            if (raw === null)
                return;
            const depositAmountKsh = Math.round(Number(raw.trim()));
            const totalAmountKsh = Math.round(Number(button.dataset.amountKsh ?? 0));
            if (!Number.isFinite(depositAmountKsh) || depositAmountKsh < 0 || depositAmountKsh > totalAmountKsh) {
                throw new Error("Deposit allocation must be between zero and the payment amount.");
            }
            await requestJson(`/api/landlord/rent/${encodeURIComponent(houseNumber)}/payments/${encodeURIComponent(paymentId)}/allocation`, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ buildingId, depositAmountKsh })
            });
            setStatus("Payment allocation saved.");
        }
        else if (isEdit) {
            const payload = promptForLandlordPaymentEdit(button);
            if (!payload) {
                return;
            }
            const url = isRent
                ? `/api/landlord/rent/${encodeURIComponent(houseNumber)}/payments/${encodeURIComponent(paymentId)}`
                : `/api/landlord/utilities/${encodeURIComponent(utilityType)}/${encodeURIComponent(houseNumber)}/payments/${encodeURIComponent(paymentId)}`;
            await requestJson(url, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(payload)
            });
            setStatus("Payment changes saved.");
        }
        else {
            const amount = formatCurrency(button?.dataset?.amountKsh);
            const label = isRent ? "rent" : `${utilityType} utility`;
            const confirmed = window.confirm(`Unrecord ${amount} ${label} payment for ${houseNumber}? The house balance will reopen.`);
            if (!confirmed) {
                return;
            }
            const url = isRent
                ? `/api/landlord/rent/${encodeURIComponent(houseNumber)}/payments/${encodeURIComponent(paymentId)}/unrecord`
                : `/api/landlord/utilities/${encodeURIComponent(utilityType)}/${encodeURIComponent(houseNumber)}/payments/${encodeURIComponent(paymentId)}/unrecord`;
            await requestJson(url, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ buildingId })
            });
            setStatus("Payment unrecorded.");
        }
        await Promise.all([loadPaymentCorrections(), loadRentStatus(), loadBills(), loadResidents()]);
    }
    catch (error) {
        handleLandlordError(error, isAllocation ? "Failed to update payment allocation." : isEdit ? "Failed to edit payment." : "Failed to unrecord payment.");
    }
    finally {
        button.disabled = false;
    }
}
function renderKeyedPrices() {
    if (!(keyedPricesBodyEl instanceof HTMLElement)) {
        return;
    }
    keyedPricesBodyEl.replaceChildren();
    const selectedBuildingId = getSelectedPaymentCorrectionBuildingId();
    const selectedHouse = normalizeHouse(paymentCorrectionHouseEl?.value);
    const rowsByKey = new Map();
    (Array.isArray(state.rentStatus) ? state.rentStatus : []).forEach((item) => {
        if (selectedBuildingId && normalizeLookupBuildingId(item.buildingId) !== selectedBuildingId) {
            return;
        }
        if (selectedHouse && normalizeHouse(item.houseNumber) !== selectedHouse) {
            return;
        }
        const key = buildingHouseLookupKey(item.buildingId, item.houseNumber);
        if (key) {
            rowsByKey.set(key, { buildingId: item.buildingId, houseNumber: item.houseNumber, rent: item });
        }
    });
    (Array.isArray(state.registryRows) ? state.registryRows : []).forEach((item) => {
        const buildingId = state.selectedRegistryBuildingId || selectedBuildingId || "";
        if (selectedBuildingId && normalizeLookupBuildingId(buildingId) !== selectedBuildingId) {
            return;
        }
        if (selectedHouse && normalizeHouse(item.houseNumber) !== selectedHouse) {
            return;
        }
        const key = buildingHouseLookupKey(buildingId, item.houseNumber);
        if (!key) {
            return;
        }
        const existing = rowsByKey.get(key) ?? { buildingId, houseNumber: item.houseNumber };
        existing.registry = item;
        rowsByKey.set(key, existing);
    });
    const rows = [...rowsByKey.values()].sort(compareStableRoomOrder);
    if (rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="9">No keyed prices found for the current filters.</td>';
        keyedPricesBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const rent = item.rent ?? {};
        const registry = item.registry ?? {};
        const row = document.createElement("tr");
        const dueDay = registry.configuredPaymentDueDay ?? registry.roomDefaultRentDueDay ?? rent.paymentDueDay ?? "-";
        row.innerHTML = `
      <td>${escapeHtml(getBuildingDisplayNameById(item.buildingId, item.buildingId || "-"))}</td>
      <td>${escapeHtml(item.houseNumber ?? "-")}</td>
      <td>${escapeHtml(formatCurrency(rent.monthlyRentKsh ?? registry.configuredMonthlyRentKsh ?? registry.monthlyRentKsh ?? 0))}</td>
      <td>${registry.depositKsh == null ? "-" : escapeHtml(formatCurrency(registry.depositKsh))}</td>
      <td>${escapeHtml(dueDay)}</td>
      <td>${escapeHtml(formatCurrency(registry.waterFixedChargeKsh ?? 0))}</td>
      <td>${escapeHtml(formatCurrency(registry.electricityFixedChargeKsh ?? 0))}</td>
      <td>${escapeHtml(formatCurrency(registry.combinedUtilityChargeKsh ?? 0))}</td>
      <td>${escapeHtml(registry.rentSetupSource ?? rent.rentSetupSource ?? "current setup")}</td>
    `;
        keyedPricesBodyEl.append(row);
    });
}
async function submitBillingHoldCorrection(event) {
    event.preventDefault();
    if (isCaretakerRole()) {
        showError("House manager accounts cannot pause house billing.");
        return;
    }
    const buildingId = String(billingHoldBuildingSelectEl?.value || "").trim();
    const houseNumber = normalizeHouse(billingHoldHouseEl?.value);
    const scope = String(billingHoldScopeEl?.value || "all").trim();
    const utilityType = String(billingHoldUtilityTypeEl?.value || "").trim();
    const startMonth = toBillingMonth(billingHoldStartMonthEl?.value);
    const endMonth = toBillingMonth(billingHoldEndMonthEl?.value);
    const reason = String(billingHoldReasonEl?.value || "").trim() || "Backdated billing pause correction";
    if (!buildingId || !houseNumber || !startMonth || !endMonth) {
        showError("Billing pause requires building, house, start month, and end month.");
        return;
    }
    if (endMonth < startMonth) {
        showError("End month must be the same as or after the start month.");
        return;
    }
    if (utilityType && scope !== "utilities") {
        showError("Choose utilities only before selecting a specific utility.");
        return;
    }
    const submitButton = billingHoldCorrectionFormEl?.querySelector("button[type='submit']");
    if (submitButton instanceof HTMLButtonElement) {
        submitButton.disabled = true;
    }
    clearError();
    try {
        const payload = { scope, startMonth, endMonth, reason };
        if (utilityType) {
            payload.utilityType = utilityType;
        }
        await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/rooms/${encodeURIComponent(houseNumber)}/billing-holds`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
        });
        billingHoldCorrectionFormEl?.reset();
        syncPaymentCorrectionBuildingOptions();
        if (billingHoldHelpEl instanceof HTMLElement) {
            billingHoldHelpEl.textContent = `Billing pause saved for ${houseNumber} from ${startMonth} to ${endMonth}.`;
        }
        setStatus("Billing pause saved.");
        await Promise.all([loadRentStatus(), loadBills(), loadResidents()]);
    }
    catch (error) {
        handleLandlordError(error, "Failed to save billing pause.");
    }
    finally {
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = false;
        }
    }
}
function renderUtilityPayments(rows) {
    utilityPaymentsBodyEl.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = '<td colspan="9">No utility payments found.</td>';
        utilityPaymentsBodyEl.append(row);
        return;
    }
    rows.forEach((item) => {
        const row = document.createElement("tr");
        row.innerHTML = `
      <td>${item.utilityType}</td>
      <td>${item.houseNumber}</td>
      <td>${formatBillingMonth(item.billingMonth)}</td>
      <td>${formatDateTime(item.createdAt || item.paidAt)}</td>
      <td>${item.provider}</td>
      <td>${item.providerReference ?? "-"}</td>
      <td>${formatCurrency(item.amountKsh)}</td>
      <td>${formatDateTime(item.paidAt)}</td>
      <td>${buildCorrectionActionButtons(item, "utility")}</td>
    `;
        utilityPaymentsBodyEl.append(row);
    });
}
function renderUtilityRoomSummaryActions(item, accountBuildingId) {
    const houseNumber = normalizeHouse(item?.houseNumber);
    const resident = findResidentDirectoryEntry(accountBuildingId, houseNumber) ??
        getIndexedRoom(state.registryRoomByKey, accountBuildingId, houseNumber) ??
        {};
    const residentUserId = String(resident?.residentUserId ?? "").trim();
    const hasResident = Boolean(residentUserId ||
        resident?.hasActiveResident ||
        String(resident?.residentName ?? "").trim());
    const residentName = String(resident?.residentName ?? "Resident").trim() || "Resident";
    const openBalanceKsh = Math.max(0, Number(item?.totalOpenBalanceKsh ?? 0));
    return `
    <div class="resident-row-actions utility-room-actions">
      <button
        type="button"
        data-action="open-room-account"
        data-building-id="${escapeHtml(accountBuildingId)}"
        data-house-number="${escapeHtml(houseNumber)}"
      >
        Account
      </button>
      ${hasResident
        ? `<button
              type="button"
              class="btn-danger"
              data-action="remove-resident"
              data-building-id="${escapeHtml(accountBuildingId)}"
              data-house-number="${escapeHtml(houseNumber)}"
              data-user-id="${escapeHtml(residentUserId)}"
              data-resident-name="${escapeHtml(residentName)}"
              ${residentUserId ? "" : "disabled"}
            >
              Clear Resident
            </button>`
        : ""}
      ${!isCaretakerRole() && !hasResident && openBalanceKsh > 0
        ? `<button
              type="button"
              class="btn-danger"
              data-action="write-off-room-balance"
              data-building-id="${escapeHtml(accountBuildingId)}"
              data-house-number="${escapeHtml(houseNumber)}"
              data-amount-ksh="${escapeHtml(openBalanceKsh)}"
            >
              Clear Balance
            </button>`
        : ""}
      ${!isCaretakerRole() && !hasResident && openBalanceKsh <= 0
        ? `<button
              type="button"
              class="btn-danger"
              data-action="remove-room"
              data-building-id="${escapeHtml(accountBuildingId)}"
              data-house-number="${escapeHtml(houseNumber)}"
            >
              Remove House
            </button>`
        : ""}
    </div>
  `;
}
function renderMetrics() {
    const metricBuildingId = getFocusedBuildingId();
    const actionableBills = getActionableUtilityBills(state.bills).filter((item) => !metricBuildingId || normalizeLookupBuildingId(item.buildingId) === metricBuildingId);
    const meters = state.meters.filter((item) => !metricBuildingId || normalizeLookupBuildingId(item.buildingId) === metricBuildingId).length;
    const residentRows = dedupeResidentDirectoryRows(state.residentDirectory).filter((item) => !metricBuildingId || normalizeLookupBuildingId(item.buildingId) === metricBuildingId);
    const residentUsers = metricBuildingId
        ? Number(getBuildingRecord(metricBuildingId)?.residentUsers ?? 0)
        : Number(state.residentUsersCount ?? 0);
    const bills = actionableBills.length;
    const currentMonthKey = currentBillingMonth();
    let unpaid = 0;
    let overdue = 0;
    actionableBills.forEach((item) => {
        const balanceKsh = utilityAmount(item.balanceKsh);
        if (balanceKsh > 0) {
            unpaid += 1;
        }
        if (String(item.status) === "overdue") {
            overdue += 1;
        }
    });
    const rentCollectedThisMonth = sumRentMonth(state.rentStatus.filter((item) => !metricBuildingId || normalizeLookupBuildingId(item.buildingId) === metricBuildingId)).receivedKsh;
    const utilityCollectedThisMonth = (Array.isArray(state.payments) ? state.payments : [])
        .filter((item) => (!metricBuildingId || normalizeLookupBuildingId(item.buildingId) === metricBuildingId) &&
        monthKeyFromValue(item.paidAt || item.billingMonth) === currentMonthKey)
        .reduce((sum, item) => sum + Math.max(0, Number(item.amountKsh ?? 0)), 0);
    const paidTotal = rentCollectedThisMonth + utilityCollectedThisMonth;
    const outstanding = getOwedNowTotalKsh(metricBuildingId);
    metricMetersEl.textContent = String(meters);
    metricUsersEl.textContent = String(residentUsers);
    metricBillsEl.textContent = state.billsLoaded ? String(bills) : "-";
    metricUnpaidEl.textContent = state.billsLoaded ? String(unpaid) : "-";
    metricOverdueEl.textContent = state.billsLoaded ? String(overdue) : "-";
    metricPaymentsEl.textContent = state.paymentsLoaded ? formatCurrency(paidTotal) : "-";
    metricBalanceEl.textContent = state.billsLoaded ? formatCurrency(outstanding) : "-";
    renderLandlordFocusPanel();
    renderDailyDashboard();
}
function createUtilityPaymentPayload() {
    const buildingId = getSelectedUtilityBuildingId();
    return {
        buildingId,
        utilityType: String(utilityPaymentTypeEl?.value ?? "water"),
        houseNumber: normalizeHouse(utilityPaymentHouseEl?.value),
        payload: {
            billingMonth: toBillingMonth(utilityPaymentMonthEl?.value) || undefined,
            amountKsh: Number(utilityPaymentAmountEl?.value),
            provider: String(utilityPaymentProviderEl?.value ?? "cash"),
            providerReference: String(utilityPaymentReferenceEl?.value ?? "").trim() || undefined,
            paidAt: toIsoFromDateTimeLocal(utilityPaymentPaidAtEl?.value) || undefined,
            collectedByName: String(utilityPaymentCollectedByEl?.value ?? "").trim() || undefined,
            collectionDestination: String(utilityPaymentDestinationEl?.value ?? "building_account"),
            note: String(utilityPaymentNoteEl?.value ?? "").trim() || undefined
        }
    };
}
function openOverviewUtilityPaymentModal(action) {
    const buildingId = String(action?.buildingId ?? "").trim();
    const houseNumber = normalizeHouse(action?.houseNumber);
    const utilityType = String(action?.utilityType ?? "").trim();
    const billingMonth = String(action?.billingMonth ?? "").trim();
    const amountKsh = Number(action?.amountKsh ?? 0);
    const statusLabel = String(action?.statusLabel ?? "Actionable").trim() || "Actionable";
    if (!buildingId || !houseNumber || !utilityType || !billingMonth || !Number.isFinite(amountKsh)) {
        showError("Overview payment shortcut is missing bill details. Refresh and try again.");
        return;
    }
    const buildingLabel = getBuildingDisplayNameById(buildingId);
    if (overviewUtilityPaymentFormEl instanceof HTMLFormElement) {
        overviewUtilityPaymentFormEl.dataset.buildingId = buildingId;
        overviewUtilityPaymentFormEl.dataset.houseNumber = houseNumber;
        overviewUtilityPaymentFormEl.dataset.utilityType = utilityType;
        overviewUtilityPaymentFormEl.dataset.statusLabel = statusLabel;
    }
    if (overviewUtilityPaymentBuildingEl instanceof HTMLInputElement) {
        overviewUtilityPaymentBuildingEl.value = buildingLabel;
    }
    if (overviewUtilityPaymentHouseEl instanceof HTMLInputElement) {
        overviewUtilityPaymentHouseEl.value = houseNumber;
    }
    if (overviewUtilityPaymentTypeLabelEl instanceof HTMLInputElement) {
        overviewUtilityPaymentTypeLabelEl.value = utilityTypeLabel(utilityType);
    }
    if (overviewUtilityPaymentMonthEl instanceof HTMLInputElement) {
        overviewUtilityPaymentMonthEl.value = billingMonth;
    }
    if (overviewUtilityPaymentAmountEl instanceof HTMLInputElement) {
        overviewUtilityPaymentAmountEl.value = String(Math.round(amountKsh));
    }
    if (overviewUtilityPaymentPaidAtEl instanceof HTMLInputElement) {
        overviewUtilityPaymentPaidAtEl.value = "";
    }
    if (overviewUtilityPaymentReferenceEl instanceof HTMLInputElement) {
        overviewUtilityPaymentReferenceEl.value = "";
    }
    if (overviewUtilityPaymentSummaryEl instanceof HTMLElement) {
        overviewUtilityPaymentSummaryEl.textContent =
            `${statusLabel} ${utilityTypeLabel(utilityType).toLowerCase()} bill for house ${houseNumber}.`;
    }
    if (overviewUtilityPaymentHelpEl instanceof HTMLElement) {
        overviewUtilityPaymentHelpEl.textContent =
            `Record the cash payment here for ${billingMonth}. If the amount is larger than this bill, the remainder will keep applying to the next open month for this room.`;
    }
    showOverviewUtilityPaymentModal();
    if (overviewUtilityPaymentAmountEl instanceof HTMLInputElement) {
        overviewUtilityPaymentAmountEl.focus();
        overviewUtilityPaymentAmountEl.select();
    }
}
function createRentPaymentPayload() {
    const buildingId = String(rentPaymentBuildingSelectEl?.value || state.selectedRentPaymentBuildingId || "").trim();
    return {
        buildingId,
        houseNumber: normalizeHouse(rentPaymentHouseEl?.value),
        payload: {
            buildingId,
            billingMonth: toBillingMonth(rentPaymentMonthEl?.value) || undefined,
            amountKsh: Number(rentPaymentAmountEl?.value),
            depositAmountKsh: Math.max(0, Number(rentPaymentDepositAmountEl?.value ?? 0)),
            provider: String(rentPaymentProviderEl?.value ?? "cash"),
            providerReference: String(rentPaymentReferenceEl?.value ?? "").trim() || undefined,
            paidAt: toIsoFromDateTimeLocal(rentPaymentPaidAtEl?.value) || undefined,
            collectedByName: String(rentPaymentCollectedByEl?.value ?? "").trim() || undefined,
            collectionDestination: String(rentPaymentDestinationEl?.value ?? "building_account")
        }
    };
}
function prefillRentPaymentFromStatus(action) {
    const buildingId = String(action?.buildingId ?? "").trim();
    const houseNumber = normalizeHouse(action?.houseNumber);
    const billingMonth = String(action?.billingMonth ?? "").trim();
    const amountKsh = Math.max(0, Number(action?.amountKsh ?? 0));
    if (!buildingId || !houseNumber || !Number.isFinite(amountKsh) || amountKsh <= 0) {
        showError("Rent payment shortcut is missing house or balance details. Refresh and try again.");
        return;
    }
    state.selectedRentPaymentBuildingId = buildingId;
    if (rentPaymentBuildingSelectEl instanceof HTMLSelectElement) {
        syncRentPaymentBuildingOptions();
        rentPaymentBuildingSelectEl.value = buildingId;
    }
    if (rentPaymentHouseEl instanceof HTMLInputElement) {
        rentPaymentHouseEl.value = houseNumber;
    }
    if (rentPaymentMonthEl instanceof HTMLInputElement) {
        rentPaymentMonthEl.value = billingMonth;
    }
    if (rentPaymentAmountEl instanceof HTMLInputElement) {
        rentPaymentAmountEl.value = String(Math.round(amountKsh));
    }
    if (rentPaymentProviderEl instanceof HTMLSelectElement) {
        rentPaymentProviderEl.value = "cash";
    }
    if (rentPaymentPaidAtEl instanceof HTMLInputElement) {
        rentPaymentPaidAtEl.value = "";
    }
    if (rentPaymentReferenceEl instanceof HTMLInputElement) {
        rentPaymentReferenceEl.value = "";
    }
    if (rentPaymentDepositAmountEl instanceof HTMLInputElement) {
        rentPaymentDepositAmountEl.value = "0";
    }
    if (rentPaymentDetailsEl instanceof HTMLDetailsElement) {
        rentPaymentDetailsEl.open = true;
    }
    if (rentPaymentHelpEl instanceof HTMLElement) {
        const buildingLabel = getBuildingDisplayNameById(buildingId);
        rentPaymentHelpEl.textContent = `${formatCurrency(amountKsh)} for ${buildingLabel} ${houseNumber}.`;
    }
    clearError();
    setActiveLandlordView("rent");
    scrollToLandlordSection("overview-rent-status-section");
    window.requestAnimationFrame(() => {
        if (rentPaymentAmountEl instanceof HTMLInputElement) {
            rentPaymentAmountEl.focus();
            rentPaymentAmountEl.select();
        }
    });
}
async function loadBuildings() {
    const payload = await requestJson("/api/landlord/buildings");
    setBuildings(payload.data ?? []);
    state.residentUsersCount = state.buildings.reduce((sum, item) => sum + Number(item.residentUsers ?? 0), 0);
    renderBuildings(state.buildings);
    renderRoomBuildingOptions();
    renderBuildingPhotoOptions();
    renderLeaseDocumentOptions();
    renderGlobalSearchBuildingOptions();
    renderRegistryBuildingOptions();
    syncPaymentCorrectionBuildingOptions();
    renderResidentsBuildingOptions();
    syncSettingsBuildingOptions();
    renderMessageCenterBuildingOptions();
    renderMetrics();
    updateLandlordBranding();
}
async function loadApplications() {
    const status = String(applicationStatusFilterEl.value || "pending");
    const payload = await requestJson(`/api/landlord/tenant-applications?status=${encodeURIComponent(status)}`);
    state.applications = payload.data ?? [];
    if (status === "pending") {
        state.pendingApplicationsCount = state.applications.length;
        updateApplicationsIndicator();
    }
    renderApplications(state.applications);
    renderDailyDashboard();
}
async function refreshPendingApplicationsIndicator() {
    const payload = await requestJson("/api/landlord/tenant-applications?status=pending");
    const pendingRows = Array.isArray(payload.data) ? payload.data : [];
    const previousCount = Number(state.pendingApplicationsCount ?? 0);
    state.pendingApplicationsCount = pendingRows.length;
    updateApplicationsIndicator();
    if (previousCount > 0 && pendingRows.length > previousCount) {
        const newItems = pendingRows.length - previousCount;
        setStatus(`${newItems} new tenant application${newItems === 1 ? "" : "s"} waiting for review.`);
    }
    if (String(applicationStatusFilterEl.value || "pending") === "pending") {
        state.applications = pendingRows;
        renderApplications(state.applications);
    }
}
function renderResidentPaymentReports(reports = []) {
    const rows = Array.isArray(reports) ? reports : [];
    residentPaymentReportsListEl.replaceChildren();
    const pending = rows.filter((item) => item.status === "pending");
    residentPaymentReportsEmptyEl.textContent = pending.length
        ? `${pending.length} payment report${pending.length === 1 ? "" : "s"} waiting for review.`
        : "No resident payment reports waiting for review.";
    rows.forEach((report) => {
        const card = document.createElement("article");
        card.className = "resident-payment-report-review-item";
        const canReview = report.status === "pending";
        card.innerHTML = `
      <div class="resident-payment-report-review-main">
        <strong>${escapeHtml(report.residentName || "Resident")} • House ${escapeHtml(report.houseNumber)}</strong>
        <span>${escapeHtml(report.paymentType === "utilities" ? `Utilities • ${report.utilityType || "Utility type missing"}` : report.paymentType === "rent_deposit" ? "Rent deposit" : report.paymentType === "utility_deposit" ? "Utility deposit" : "Rent")} • ${escapeHtml(formatCurrency(report.amountKsh))} • ${escapeHtml(String(report.provider || "").toUpperCase())}</span>
        <span>Reference: ${escapeHtml(report.providerReference || "-")} • Paid ${escapeHtml(formatDateTime(report.paidAt))}</span>
        ${report.note ? `<small>${escapeHtml(report.note)}</small>` : ""}
        <span class="resident-payment-report-state status-${escapeHtml(report.status)}">${escapeHtml(report.status === "approved" ? "Confirmed" : report.status === "rejected" ? `Needs attention${report.reviewNote ? `: ${report.reviewNote}` : ""}` : "Awaiting review")}</span>
      </div>
      ${canReview ? `<div class="resident-payment-report-actions"><button type="button" data-payment-report-decision="approve" data-report-id="${escapeHtml(report.id)}">Confirm and post</button><button type="button" class="ghost-btn" data-payment-report-decision="reject" data-report-id="${escapeHtml(report.id)}">Needs correction</button></div>` : ""}`;
        residentPaymentReportsListEl.append(card);
    });
}
async function loadResidentPaymentReports() {
    const payload = await requestJson("/api/landlord/payment-reports");
    renderResidentPaymentReports(payload.data ?? []);
}
async function reviewResidentPaymentReport(reportId, decision) {
    let reviewNote = "";
    if (decision === "reject") {
        reviewNote = window.prompt("Tell the resident what needs correcting:")?.trim() ?? "";
        if (!reviewNote)
            return;
    }
    await requestJson(`/api/landlord/payment-reports/${encodeURIComponent(reportId)}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, reviewNote })
    });
    await Promise.all([loadRentStatus(), loadBills(), loadPayments()]);
}
async function loadRentStatus() {
    const payload = await requestJson("/api/landlord/rent-collection-status?limit=1200");
    state.rentStatus = payload.data ?? [];
    renderRentStatus(state.rentStatus);
    renderOverviewCollections(state.rentStatus);
    renderRoomLedger(state.residentDirectory);
    renderKeyedPrices();
    await loadResidentPaymentReports();
}
async function loadResidents() {
    if (!(residentsBuildingSelectEl instanceof HTMLSelectElement)) {
        return;
    }
    const selection = String(residentsBuildingSelectEl.value || state.selectedResidentsBuildingId || "").trim();
    if (!selection && Array.isArray(state.buildings) && state.buildings.length > 0) {
        state.selectedResidentsBuildingId = "all";
    }
    else {
        state.selectedResidentsBuildingId = selection;
    }
    const buildingIds = state.selectedResidentsBuildingId === "all"
        ? state.buildings.map((item) => item.id)
        : state.selectedResidentsBuildingId
            ? [state.selectedResidentsBuildingId]
            : [];
    if (buildingIds.length === 0) {
        setResidentDirectory([]);
        renderResidentDirectory([]);
        return;
    }
    const query = new URLSearchParams();
    if (buildingIds.length === 1) {
        query.set("buildingId", buildingIds[0]);
    }
    const payload = await requestJson(`/api/landlord/resident-directory${query.size > 0 ? `?${query.toString()}` : ""}`);
    const residents = Array.isArray(payload.data) ? payload.data : [];
    setResidentDirectory(dedupeResidentDirectoryRows(residents));
    renderResidentDirectory(state.residentDirectory);
}
async function loadPaymentAccess() {
    const payload = await requestJson("/api/landlord/payment-access-controls");
    setPaymentAccess(payload.data ?? []);
    renderPaymentAccess(state.paymentAccess);
    syncRentPaymentBuildingOptions();
    syncRentSheetBuildingOptions();
}
async function loadPaymentProfiles() {
    const payload = await requestJson("/api/landlord/payment-profiles");
    setPaymentProfiles(payload.data ?? {});
    renderPaymentProfiles();
}
async function loadPaymentInstructions() {
    const payload = await requestJson("/api/landlord/payment-instructions");
    setPaymentInstructions(payload.data ?? []);
    renderPaymentInstructions();
}
async function loadCaretakers() {
    const buildingId = state.selectedCaretakerBuildingId ||
        state.selectedRegistryBuildingId ||
        state.buildings[0]?.id ||
        "";
    state.selectedCaretakerBuildingId = buildingId;
    if (!buildingId) {
        state.caretakers = [];
        renderCaretakers(state.caretakers);
        return;
    }
    const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/caretakers`);
    state.caretakers = payload.data ?? [];
    renderCaretakers(state.caretakers);
}
async function loadOwnerStaff() {
    if (!isOwnerAccessRole()) {
        setOwnerStaffData({ users: [], limit: state.ownerStaffLimit, remaining: 0 });
        renderOwnerStaff();
        return;
    }
    const payload = await requestJson("/api/landlord/staff");
    setOwnerStaffData(payload.data);
    renderOwnerStaff();
}
async function loadCaretakerAccessRequests() {
    const buildingId = state.selectedCaretakerBuildingId ||
        state.selectedRegistryBuildingId ||
        state.buildings[0]?.id ||
        "";
    state.selectedCaretakerBuildingId = buildingId;
    if (!buildingId) {
        state.caretakerRequests = [];
        renderCaretakerRequests(state.caretakerRequests);
        return;
    }
    const payload = await requestJson(`/api/landlord/caretaker-access-requests?status=pending&buildingId=${encodeURIComponent(buildingId)}`);
    state.caretakerRequests = Array.isArray(payload.data) ? payload.data : [];
    renderCaretakerRequests(state.caretakerRequests);
}
async function loadLandlordTickets() {
    const params = new URLSearchParams();
    const status = String(landlordTicketFilterStatusEl?.value || "").trim();
    const queue = String(landlordTicketFilterQueueEl?.value || "").trim();
    const buildingId = String(landlordTicketBuildingSelectEl?.value || "").trim();
    state.selectedTicketBuildingId = buildingId;
    if (status) {
        params.set("status", status);
    }
    if (queue) {
        params.set("queue", queue);
    }
    if (buildingId) {
        params.set("buildingId", buildingId);
    }
    params.set("limit", "300");
    const payload = await requestJson(`/api/landlord/tickets?${params.toString()}`);
    state.tickets = payload.data ?? [];
    renderLandlordTickets(state.tickets);
    renderDailyDashboard();
}
async function loadRegistryRows() {
    const buildingId = String(registryBuildingSelectEl.value || state.selectedRegistryBuildingId || "").trim();
    state.selectedRegistryBuildingId = buildingId;
    if (!buildingId) {
        setRegistryRows([]);
        setRegistryReadingBills([]);
        setUtilityPricingState(null, null, "");
        return;
    }
    const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/utility-registry`);
    setRegistryRows(payload.data ?? []);
    setUtilityPricingState(payload.buildingConfiguration ?? null, payload.rateDefaults ?? { buildingId }, buildingId);
    renderKeyedPrices();
}
async function loadMeters() {
    const buildingId = getSelectedUtilityBuildingId();
    const payload = await requestJson(withBuildingQuery("/api/landlord/utilities/meters", buildingId));
    setMeters(payload.data ?? []);
    renderMetrics();
}
async function loadBills() {
    const buildingId = getUtilityLedgerBuildingId();
    const payload = await requestJson(withBuildingQuery("/api/landlord/utilities/bills", buildingId, "limit=600"));
    setBills(payload.data ?? []);
    state.billsLoaded = true;
    renderUtilityRoomSummary(state.bills);
    renderRoomLedger(state.residentDirectory);
    renderUtilityBills(state.bills);
    renderMetrics();
}
async function loadPayments() {
    const buildingId = getSelectedUtilityBuildingId();
    const payload = await requestJson(withBuildingQuery("/api/landlord/utilities/payments", buildingId, "limit=600"));
    state.payments = payload.data ?? [];
    state.paymentsLoaded = true;
    renderUtilityPayments(state.payments);
    renderPaymentCorrections();
    renderMetrics();
}
async function loadExpenditures() {
    const buildingId = getSelectedUtilityBuildingId();
    if (expenditureMonthEl instanceof HTMLInputElement && !expenditureMonthEl.value) {
        expenditureMonthEl.value = new Date().toISOString().slice(0, 7);
    }
    if (expenditurePaidAtEl instanceof HTMLInputElement && !expenditurePaidAtEl.value) {
        expenditurePaidAtEl.value = toDateTimeLocalInputValue(new Date());
    }
    const month = String(expenditureMonthEl?.value || new Date().toISOString().slice(0, 7));
    const payload = await requestJson(withBuildingQuery("/api/landlord/expenditures", buildingId, `month=${encodeURIComponent(month)}`));
    state.expenditures = payload.data ?? [];
    state.expenditureSummary = payload.summary ?? null;
    state.expenditureTotalEntries = Number(payload.totalEntries ?? state.expenditures.length);
    renderExpenditures(state.expenditures);
}
async function loadMoveOutSettlements() {
    const buildingId = getSelectedUtilityBuildingId();
    try {
        const payload = await requestJson(withBuildingQuery("/api/landlord/move-out-settlements", buildingId, "limit=500"));
        state.moveOutSettlements = payload.data ?? [];
        renderMoveOutSettlementReport(state.moveOutSettlements);
        renderRoomLedger(state.residentDirectory);
    }
    catch (error) {
        if (isMissingRouteError(error)) {
            state.moveOutSettlements = [];
            renderMoveOutSettlementReport(state.moveOutSettlements);
            renderRoomLedger(state.residentDirectory);
            return;
        }
        throw error;
    }
}
async function activateBuilding(buildingId, options = {}) {
    const normalizedBuildingId = String(buildingId ?? "").trim();
    if (!normalizedBuildingId) {
        return;
    }
    setPreferredBuildingSelection(normalizedBuildingId, {
        includeResidents: options.includeResidents
    });
    if (options.view) {
        setActiveLandlordView(options.view);
    }
    await Promise.all([
        loadRegistryRows(),
        loadMeters(),
        loadBills(),
        loadPayments(),
        loadExpenditures(),
        loadMoveOutSettlements(),
        loadCaretakerAccessRequests(),
        loadCaretakers(),
        loadLandlordTickets(),
        loadResidents(),
        state.activeLandlordView === "meters" ? meterReadingsView.load() : Promise.resolve(),
        state.activeLandlordView === "balances" ? balancesView.load() : Promise.resolve()
    ]);
}
function applyLandlordStartupData(startup, options = {}) {
    const selection = startup?.selection ?? {};
    setBuildings(startup?.buildings ?? []);
    setPaymentAccess(startup?.paymentAccess ?? []);
    setPaymentProfiles({
        profiles: startup?.paymentProfiles ?? [],
        assignments: startup?.buildingPaymentProfiles ?? []
    });
    setPaymentInstructions(startup?.buildingPaymentInstructions ?? []);
    const deepLinkBuildingId = getRoomsDeepLinkBuildingId();
    const hasDeepLinkBuilding = state.buildings.some((item) => item.id === deepLinkBuildingId);
    state.selectedRoomBuildingId = String((hasDeepLinkBuilding ? deepLinkBuildingId : selection.roomBuildingId) ||
        state.buildings[0]?.id ||
        "").trim();
    state.selectedRegistryBuildingId = String((hasDeepLinkBuilding ? deepLinkBuildingId : selection.registryBuildingId) ||
        state.buildings[0]?.id ||
        "").trim();
    state.selectedCaretakerBuildingId = String(selection.caretakerBuildingId || state.selectedRegistryBuildingId || "").trim();
    state.selectedResidentsBuildingId = state.buildings.length
        ? String(hasDeepLinkBuilding ? deepLinkBuildingId : selection.residentsBuildingId || "all").trim() || "all"
        : "";
    state.selectedOverviewRoomBuildingId =
        String(hasDeepLinkBuilding ? deepLinkBuildingId : selection.overviewRoomBuildingId || "all").trim() || "all";
    state.selectedTicketBuildingId = String(selection.ticketBuildingId || "").trim();
    state.selectedRentPaymentBuildingId = String((hasDeepLinkBuilding ? deepLinkBuildingId : selection.rentPaymentBuildingId) ||
        state.selectedRegistryBuildingId ||
        "").trim();
    state.selectedRentSheetBuildingId = String((hasDeepLinkBuilding ? deepLinkBuildingId : selection.rentSheetBuildingId) ||
        state.selectedRegistryBuildingId ||
        "").trim();
    state.selectedMessageBuildingId = String(selection.messageBuildingId || state.selectedRegistryBuildingId || state.buildings[0]?.id || "").trim();
    state.residentUsersCount = state.buildings.reduce((sum, item) => sum + Number(item.residentUsers ?? 0), 0);
    state.applications = Array.isArray(startup?.applications) ? startup.applications : [];
    state.pendingApplicationsCount = Number.isFinite(Number(startup?.pendingApplicationsCount))
        ? Number(startup.pendingApplicationsCount)
        : String(applicationStatusFilterEl?.value || "pending") === "pending"
            ? state.applications.length
            : 0;
    state.rentStatus = Array.isArray(startup?.rentStatus) ? startup.rentStatus : [];
    setRegistryRows(Array.isArray(startup?.registryRows) ? startup.registryRows : []);
    setUtilityPricingState(startup?.utilityBuildingConfiguration ?? null, startup?.utilityRateDefaults ?? null, state.selectedRegistryBuildingId);
    state.utilitySheetMonthlyCombinedCharge = null;
    state.caretakerRequests = Array.isArray(startup?.caretakerRequests)
        ? startup.caretakerRequests
        : [];
    state.caretakers = Array.isArray(startup?.caretakers) ? startup.caretakers : [];
    setOwnerStaffData(startup?.ownerStaff);
    state.ownerNotifications = Array.isArray(startup?.ownerNotifications?.notifications)
        ? startup.ownerNotifications.notifications
        : [];
    state.ownerNotificationsUnreadCount = Number.isFinite(Number(startup?.ownerNotifications?.unreadCount))
        ? Number(startup.ownerNotifications.unreadCount)
        : state.ownerNotifications.filter((item) => !item.read).length;
    setMessageCenterData(startup?.messageCenter ?? {});
    state.tickets = Array.isArray(startup?.tickets) ? startup.tickets : [];
    setResidentDirectory(dedupeResidentDirectoryRows(Array.isArray(startup?.residentDirectory) ? startup.residentDirectory : []));
    setMeters(Array.isArray(startup?.meters) ? startup.meters : []);
    setBills(Array.isArray(startup?.bills) ? startup.bills : []);
    state.payments = Array.isArray(startup?.payments) ? startup.payments : [];
    if (!options.quick) {
        state.billsLoaded = true;
        state.paymentsLoaded = true;
    }
    state.expenditures = Array.isArray(startup?.expenditures) ? startup.expenditures : [];
    state.moveOutSettlements = Array.isArray(startup?.moveOutSettlements)
        ? startup.moveOutSettlements
        : [];
    renderBuildings(state.buildings);
    renderRoomBuildingOptions();
    renderBuildingPhotoOptions();
    renderLeaseDocumentOptions();
    renderGlobalSearchBuildingOptions();
    renderRegistryBuildingOptions();
    renderResidentsBuildingOptions();
    renderMessageCenterBuildingOptions();
    renderPaymentAccess(state.paymentAccess);
    renderPaymentProfiles();
    renderPaymentInstructions();
    renderApplications(state.applications);
    updateApplicationsIndicator();
    renderRentStatus(state.rentStatus);
    renderOverviewCollections(state.rentStatus);
    renderResidentDirectory(state.residentDirectory);
    renderOwnerStaff();
    renderOwnerNotifications();
    renderMessageCenter();
    renderCaretakerRequests(state.caretakerRequests);
    renderCaretakers(state.caretakers);
    renderLandlordTickets(state.tickets);
    renderUtilityRoomSummary(state.bills);
    renderUtilityBills(state.bills);
    renderUtilityPayments(state.payments);
    renderPaymentCorrections();
    renderKeyedPrices();
    renderExpenditures(state.expenditures);
    renderMoveOutSettlementReport(state.moveOutSettlements);
    renderMetrics();
    renderDailyDashboard();
    updateLandlordBranding();
    if (state.activeLandlordView === "performance")
        ensureBuildingPerformanceLoaded();
}
async function loadDataLegacy() {
    clearError();
    try {
        await loadBuildings();
        await Promise.all([
            loadApplications(),
            loadRentStatus(),
            loadPaymentAccess(),
            loadPaymentProfiles(),
            loadPaymentInstructions(),
            loadOwnerStaff(),
            loadMessageCenter(),
            loadCaretakerAccessRequests(),
            loadCaretakers(),
            loadLandlordTickets(),
            loadMeters(),
            loadBills(),
            loadPayments(),
            loadPaymentCorrections(),
            loadExpenditures(),
            loadMoveOutSettlements()
        ]);
        await loadRegistryRows();
        await loadResidents();
        setStatus(`Signed in as ${formatRoleLabel(state.role)}. Data refreshed.`);
    }
    catch (error) {
        handleLandlordError(error, "Unable to load manager data.");
        setStatus("Management data load failed.");
    }
}
async function hydrateDeferredLandlordData() {
    if (landlordDeferredHydrationPromise) {
        return landlordDeferredHydrationPromise;
    }
    const loaders = [
        loadPaymentAccess,
        loadPaymentProfiles,
        loadPaymentInstructions,
        loadOwnerStaff,
        loadMessageCenter,
        loadCaretakerAccessRequests,
        loadCaretakers,
        loadLandlordTickets,
        loadRegistryRows,
        loadMeters,
        loadBills,
        loadPayments,
        loadPaymentCorrections,
        loadExpenditures,
        loadMoveOutSettlements,
        loadAbsenceNotices
    ];
    landlordDeferredHydrationPromise = Promise.allSettled(loaders.map((loader) => loader()))
        .then((results) => {
        const unauthorized = results.find((result) => result.status === "rejected" && result.reason?.status === 401);
        if (unauthorized?.status === "rejected") {
            handleLandlordError(unauthorized.reason, "Management session is not available.");
            return;
        }
        const failures = results.filter((result) => result.status === "rejected");
        if (failures.length > 0) {
            console.error("Deferred landlord data failed to load.", failures);
        }
    })
        .finally(() => {
        landlordDeferredHydrationPromise = null;
    });
    return landlordDeferredHydrationPromise;
}
async function loadData(options = {}) {
    clearError();
    const quick = options.quick !== false;
    try {
        const payload = await requestJson(`/api/landlord/startup${quick ? "?mode=quick" : ""}`);
        const role = applyLandlordRole(payload.role ?? payload.data?.role ?? state.role);
        applyLandlordStartupData(payload.data ?? {}, { quick: payload.mode === "quick" });
        setStatus(`Signed in as ${formatRoleLabel(role)}. Data refreshed.`);
        if (payload.mode === "quick") {
            void hydrateDeferredLandlordData();
        }
    }
    catch (error) {
        if (isMissingRouteError(error)) {
            const ok = await ensureSession();
            if (!ok) {
                return;
            }
            await loadDataLegacy();
            return;
        }
        handleLandlordError(error, "Unable to load manager data.");
        setStatus("Management data load failed.");
    }
}
async function signOut() {
    try {
        await requestJson("/api/auth/logout", {
            method: "POST"
        });
    }
    catch (_error) {
    }
    redirectToLogin();
}
landlordNavButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    button.addEventListener("click", () => {
        const targetView = button.dataset.landlordView || button.dataset.landlordFocusTargetView;
        setActiveLandlordView(targetView);
        const sectionTarget = String(button.dataset.landlordSectionTarget ||
            button.dataset.landlordFocusTargetSection ||
            "").trim();
        if (sectionTarget) {
            scrollToLandlordSection(sectionTarget);
        }
    });
});
metricCardButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    button.addEventListener("click", () => {
        openMetricTarget(String(button.dataset.metricTarget || ""));
    });
});
dashboardActionButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    button.addEventListener("click", () => {
        const action = String(button.dataset.dashboardAction || "").trim();
        const focusedBuildingId = getFocusedBuildingId();
        switch (action) {
            case "rooms":
                setActiveLandlordView("tenants");
                scrollToLandlordSection("residents-section");
                break;
            case "record-rent":
                setActiveLandlordView("rent");
                scrollToLandlordSection("rent-payment-details");
                break;
            case "requests":
                setActiveLandlordView("applications");
                scrollToLandlordSection("applications-section");
                break;
            case "issues":
                setActiveLandlordView("followup");
                scrollToLandlordSection("overview-issues-section");
                break;
            case "add-tenant":
                openDirectTenantDrawer({ buildingId: focusedBuildingId });
                break;
            default:
                setActiveLandlordView("overview");
                break;
        }
    });
});
openCreateBuildingDrawerButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    button.addEventListener("click", () => {
        if (state.buildingSetupOwner) {
            startBuildingSetup({ smsHeld: state.buildingSetupSmsHeld });
            return;
        }
        openCreateBuildingDrawer();
    });
});
closeCreateBuildingDrawerBtnEl?.addEventListener("click", () => {
    closeCreateBuildingDrawer();
});
closeBuildingDrawerBtnEl?.addEventListener("click", () => {
    closeBuildingDrawer();
});
buildingDrawerBackdropEl?.addEventListener("click", () => {
    closeCreateBuildingDrawer();
    closeBuildingDrawer();
    closeEditBuildingDrawer();
});
closeEditBuildingDrawerBtnEl?.addEventListener("click", () => {
    closeEditBuildingDrawer();
});
editBuildingFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = editBuildingId;
    if (!buildingId) {
        return;
    }
    const value = (el) => (el instanceof HTMLInputElement ? el.value.trim() : "");
    void (async () => {
        const submitButton = editBuildingFormEl.querySelector("button[type='submit']");
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = true;
        }
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}`, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    name: value(editBuildingNameEl),
                    county: value(editBuildingCountyEl),
                    address: value(editBuildingAddressEl)
                })
            });
            closeEditBuildingDrawer();
            setStatus("Building saved.");
            await loadBuildings();
        }
        catch (error) {
            handleLandlordError(error, "Failed to save the building.");
        }
        finally {
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    })();
});
buildingExistingRoomsEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (target.dataset.action !== "remove-room") {
        return;
    }
    const buildingId = String(target.dataset.buildingId || "").trim();
    const houseNumber = normalizeHouse(target.dataset.houseNumber);
    if (!buildingId || !houseNumber) {
        return;
    }
    handleRemoveRoomClick(target, buildingId, houseNumber);
});
closeResidentDrawerBtnEl?.addEventListener("click", () => {
    closeResidentDrawer();
});
residentDrawerBackdropEl?.addEventListener("click", () => {
    closeResidentDrawer();
});
openDirectTenantDrawerBtnEl?.addEventListener("click", () => {
    openDirectTenantDrawer();
});
closeDirectTenantDrawerBtnEl?.addEventListener("click", () => {
    closeDirectTenantDrawer();
});
directTenantDrawerBackdropEl?.addEventListener("click", () => {
    closeDirectTenantDrawer();
});
openRentSheetBtnEl?.addEventListener("click", () => {
    void openRentSheetModal();
});
residentsOpenRentSheetBtnEl?.addEventListener("click", () => {
    void openRentSheetModal();
});
document.getElementById("deposit-check-alert")?.addEventListener("click", async () => {
    await openRentSheetModal();
    const filter = document.getElementById("rent-sheet-filter");
    if (filter instanceof HTMLSelectElement) {
        filter.value = "deposit-check";
        filterRentSheetHouses();
    }
});
closeRentSheetBtnEl?.addEventListener("click", () => {
    closeRentSheetModal();
});
rentSheetBackdropEl?.addEventListener("click", () => {
    closeRentSheetModal();
});
rentSheetReloadBtnEl?.addEventListener("click", () => {
    void loadRentSheetRows().catch((error) => {
        handleLandlordError(error, "Failed to reload rent setup sheet.");
    });
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeCreateBuildingDrawer();
        closeBuildingDrawer();
        closeRentSheetModal();
        closeResidentDrawer();
        closeDirectTenantDrawer();
    }
});
generateHouseNumbersBtnEl?.addEventListener("click", () => {
    try {
        const generated = buildGeneratedHouseNumbers();
        buildingHouseNumbersEl.value = generated.join(", ");
        renderGeneratedHousePreview(generated);
        renderBuildingRoomDrawerState();
        clearError();
    }
    catch (error) {
        handleLandlordError(error, "Unable to generate house numbers.");
    }
});
buildingHouseNumbersEl?.addEventListener("input", () => {
    try {
        renderGeneratedHousePreview(parseHouseNumbers(buildingHouseNumbersEl.value));
    }
    catch (_error) {
        renderGeneratedHousePreview([]);
    }
    renderBuildingRoomDrawerState();
});
roomTargetBuildingEl?.addEventListener("change", () => {
    state.selectedRoomBuildingId = String(roomTargetBuildingEl.value || "").trim();
    renderBuildingRoomDrawerState();
    updateLandlordBranding();
});
directTenantSaveDraftBtnEl?.addEventListener("click", () => {
    const saveDraftButton = directTenantSaveDraftBtnEl;
    if (!(saveDraftButton instanceof HTMLButtonElement))
        return;
    if (isCaretakerRole()) {
        showError("House manager accounts cannot add tenants directly.");
        return;
    }
    const buildingId = String(directTenantBuildingEl?.value || "").trim();
    const houseNumber = normalizeHouse(directTenantHouseEl?.value || "");
    const fullName = String(directTenantNameEl?.value || "").trim();
    const phoneNumber = String(directTenantPhoneEl?.value || "").trim();
    const identityType = String(directTenantIdTypeEl?.value || "national_id").trim();
    const identityNumber = String(directTenantIdNumberEl?.value || "").trim();
    const leaseStartDate = String(directTenantLeaseStartEl instanceof HTMLInputElement ? directTenantLeaseStartEl.value : "").trim();
    const leaseEndDate = String(directTenantLeaseEndEl instanceof HTMLInputElement ? directTenantLeaseEndEl.value : "").trim();
    const monthlyRentValue = String(directTenantRentEl instanceof HTMLInputElement ? directTenantRentEl.value : "").trim();
    const depositValue = String(directTenantDepositEl instanceof HTMLInputElement ? directTenantDepositEl.value : "").trim();
    const dueDayValue = String(directTenantDueDayEl instanceof HTMLInputElement ? directTenantDueDayEl.value : "").trim();
    const note = String(directTenantNoteEl?.value || "").trim();
    if (!buildingId || !houseNumber || !fullName || !phoneNumber) {
        showError("A move-in draft needs the building, house, tenant name, and phone.");
        return;
    }
    const monthlyRentKsh = monthlyRentValue ? Number(monthlyRentValue) : undefined;
    const depositKsh = depositValue ? Number(depositValue) : undefined;
    const paymentDueDay = dueDayValue ? Number(dueDayValue) : undefined;
    saveDraftButton.disabled = true;
    void (async () => {
        try {
            await requestJson("/api/landlord/tenant-agreement-drafts", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    buildingId,
                    houseNumber,
                    fullName,
                    phoneNumber,
                    identityType: identityNumber ? identityType : undefined,
                    identityNumber: identityNumber || undefined,
                    leaseStartDate: leaseStartDate || undefined,
                    leaseEndDate: leaseEndDate || undefined,
                    monthlyRentKsh,
                    depositKsh,
                    paymentDueDay,
                    specialTerms: note || undefined,
                    note: note || undefined
                })
            });
            setDirectTenantStatus("Move-in draft saved. The unit remains vacant and billing has not started.");
            setStatus("Move-in draft saved for " + fullName + " · " + buildingId + " " + houseNumber + ". No tenancy or billing was activated.");
        }
        catch (error) {
            handleLandlordError(error, "Unable to save the move-in draft.");
        }
        finally {
            saveDraftButton.disabled = false;
        }
    })();
});
directTenantFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    if (isCaretakerRole()) {
        showError("House manager accounts cannot add tenants directly.");
        return;
    }
    const buildingId = String(directTenantBuildingEl?.value || "").trim();
    const houseNumber = normalizeHouse(directTenantHouseEl?.value || "");
    const fullName = String(directTenantNameEl?.value || "").trim();
    const phoneNumber = String(directTenantPhoneEl?.value || "").trim();
    const identityType = String(directTenantIdTypeEl?.value || "national_id").trim();
    const identityNumber = String(directTenantIdNumberEl?.value || "").trim();
    const note = String(directTenantNoteEl?.value || "").trim() || undefined;
    const billingStartDate = String(directTenantBillingStartEl instanceof HTMLInputElement ? directTenantBillingStartEl.value : "").trim();
    const leaseStartDate = String(directTenantLeaseStartEl instanceof HTMLInputElement ? directTenantLeaseStartEl.value : "").trim() || billingStartDate;
    const leaseEndDate = String(directTenantLeaseEndEl instanceof HTMLInputElement ? directTenantLeaseEndEl.value : "").trim();
    const monthlyRentValue = String(directTenantRentEl instanceof HTMLInputElement ? directTenantRentEl.value : "").trim();
    const depositValue = String(directTenantDepositEl instanceof HTMLInputElement ? directTenantDepositEl.value : "").trim();
    const dueDayValue = String(directTenantDueDayEl instanceof HTMLInputElement ? directTenantDueDayEl.value : "").trim();
    const monthlyRentKsh = monthlyRentValue ? Number(monthlyRentValue) : undefined;
    const depositKsh = depositValue ? Number(depositValue) : undefined;
    const paymentDueDay = dueDayValue ? Number(dueDayValue) : undefined;
    if (!buildingId || !houseNumber || !fullName || !phoneNumber) {
        showError("Tenant setup requires building, house, name, and phone number.");
        return;
    }
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!datePattern.test(billingStartDate) || Number.isNaN(new Date(billingStartDate + "T00:00:00.000Z").getTime())) {
        showError("Choose a valid billing start date.");
        return;
    }
    if (leaseStartDate && !datePattern.test(leaseStartDate)) {
        showError("Choose a valid lease start date.");
        return;
    }
    if (leaseEndDate && (!datePattern.test(leaseEndDate) || leaseEndDate < leaseStartDate)) {
        showError("Lease end date must be on or after the lease start date.");
        return;
    }
    if (monthlyRentKsh !== undefined && (!Number.isInteger(monthlyRentKsh) || monthlyRentKsh < 0)) {
        showError("Enter a valid monthly rent amount.");
        return;
    }
    if (depositKsh !== undefined && (!Number.isInteger(depositKsh) || depositKsh < 0)) {
        showError("Enter a valid deposit amount.");
        return;
    }
    if (paymentDueDay !== undefined && (!Number.isInteger(paymentDueDay) || paymentDueDay < 1 || paymentDueDay > 31)) {
        showError("Rent due day must be from 1 to 31.");
        return;
    }
    setDirectTenantSubmitting(true);
    setDirectTenantStatus("Activating tenancy. Billing starts " + billingStartDate + "...");
    void (async () => {
        try {
            const addTenant = (existingHouseBalance) => requestJson("/api/landlord/residents/direct", {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    buildingId,
                    houseNumber,
                    fullName,
                    phoneNumber,
                    identityType,
                    identityNumber,
                    leaseStartDate,
                    leaseEndDate: leaseEndDate || undefined,
                    monthlyRentKsh,
                    depositKsh,
                    paymentDueDay,
                    specialTerms: note,
                    billingStartDate,
                    note,
                    existingHouseBalance
                })
            });
            let payload;
            try {
                payload = await addTenant(undefined);
            }
            catch (error) {
                if (error?.status !== 409 || error?.payload?.code !== "HOUSE_HAS_BALANCE")
                    throw error;
                const decision = await askHouseBalanceDecision(error, houseNumber);
                if (!decision) {
                    setDirectTenantStatus("Not added. The house's balance was left as it is.");
                    return;
                }
                payload = await addTenant(decision);
            }
            const data = payload.data ?? {};
            const smsStatus = data.sms?.status;
            const smsText = smsStatus === "sent"
                ? " An access message was sent."
                : smsStatus === "failed"
                    ? " SMS could not be sent; they can claim access later by verifying this number."
                    : " SMS is not configured; they can claim access later by verifying this number.";
            const buildingName = data.building?.name || getBuildingDisplayNameById(buildingId, "selected building");
            const residentName = data.tenant?.fullName || fullName;
            const resolvedBillingStartDate = String(data.billingStartDate || billingStartDate || "").trim();
            const billingPauseText = data.billingHold?.active
                ? ` Billing is paused until ${resolvedBillingStartDate}.`
                : ` Billing starts ${resolvedBillingStartDate}.`;
            if (data.messageCenter) {
                setMessageCenterData(data.messageCenter);
                renderMessageCenter();
            }
            if (directTenantFormEl instanceof HTMLFormElement) {
                directTenantFormEl.reset();
            }
            if (directTenantBuildingEl instanceof HTMLSelectElement) {
                syncDirectTenantBuildingOptions(buildingId);
                directTenantBuildingEl.value = buildingId;
            }
            if (directTenantIdTypeEl instanceof HTMLSelectElement) {
                directTenantIdTypeEl.value = "national_id";
            }
            closeDirectTenantDrawer();
            setStatus(residentName + "'s tenancy is active in " + buildingName + " " + (data.houseNumber || houseNumber) + "." + billingPauseText + " Portal access is pending until they verify their phone." + smsText);
            await Promise.all([
                loadBuildings(),
                loadApplications(),
                loadRentStatus(),
                loadRegistryRows(),
                loadMessageCenter()
            ]);
            await loadResidents();
        }
        catch (error) {
            setDirectTenantStatus("Add the tenant and start billing now. They can set up portal access later by verifying this phone number.");
            handleLandlordError(error, "Failed to add tenant.");
        }
        finally {
            setDirectTenantSubmitting(false);
        }
    })();
});
ownerStaffFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    if (!isOwnerAccessRole()) {
        showError("Landlord access is required to manage staff accounts.");
        return;
    }
    const fullName = String(ownerStaffNameEl?.value || "").trim();
    const email = String(ownerStaffEmailEl?.value || "").trim();
    const phoneNumber = String(ownerStaffPhoneEl?.value || "").trim();
    const temporaryPassword = String(ownerStaffPasswordEl?.value || "");
    const note = String(ownerStaffNoteEl?.value || "").trim() || undefined;
    if (!fullName || !email || !phoneNumber || !temporaryPassword) {
        showError("Staff access requires name, email, phone, and password.");
        return;
    }
    if (ownerStaffSubmitBtnEl instanceof HTMLButtonElement) {
        ownerStaffSubmitBtnEl.disabled = true;
    }
    void (async () => {
        try {
            const payload = await requestJson("/api/landlord/staff", {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    fullName,
                    email,
                    phoneNumber,
                    temporaryPassword,
                    buildingIds: ownerStaffBuildingsEl instanceof HTMLSelectElement
                        ? [...ownerStaffBuildingsEl.selectedOptions].map((option) => option.value)
                        : [],
                    note
                })
            });
            if (ownerStaffNameEl instanceof HTMLInputElement) {
                ownerStaffNameEl.value = "";
            }
            if (ownerStaffEmailEl instanceof HTMLInputElement) {
                ownerStaffEmailEl.value = "";
            }
            if (ownerStaffPhoneEl instanceof HTMLInputElement) {
                ownerStaffPhoneEl.value = "";
            }
            if (ownerStaffPasswordEl instanceof HTMLInputElement) {
                ownerStaffPasswordEl.value = "";
            }
            if (ownerStaffNoteEl instanceof HTMLInputElement) {
                ownerStaffNoteEl.value = "";
            }
            setOwnerStaffData(payload.data?.ownerStaff ?? payload.data);
            renderOwnerStaff();
            setStatus("Staff account added.");
        }
        catch (error) {
            handleLandlordError(error, "Failed to add staff account.");
        }
        finally {
            renderOwnerStaff();
        }
    })();
});
ownerStaffBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    const button = target instanceof HTMLElement
        ? target.closest("[data-action='disable-owner-staff']")
        : null;
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    if (!isOwnerAccessRole()) {
        showError("Landlord access is required to manage staff accounts.");
        return;
    }
    const userId = String(button.dataset.userId || "").trim();
    if (!userId) {
        return;
    }
    const shouldProceed = window.confirm("Disable this staff account?");
    if (!shouldProceed) {
        return;
    }
    button.disabled = true;
    clearError();
    void (async () => {
        try {
            const payload = await requestJson(`/api/landlord/staff/${encodeURIComponent(userId)}`, {
                method: "DELETE",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    confirmUserId: userId,
                    confirmationText: "DISABLE"
                })
            });
            setOwnerStaffData(payload.data?.ownerStaff ?? payload.data);
            renderOwnerStaff();
            setStatus("Staff account disabled.");
        }
        catch (error) {
            handleLandlordError(error, "Failed to disable staff account.");
        }
        finally {
            button.disabled = false;
        }
    })();
});
caretakerBuildingSelectEl?.addEventListener("change", () => {
    state.selectedCaretakerBuildingId = String(caretakerBuildingSelectEl.value || "").trim();
    updateLandlordBranding();
    void Promise.all([loadCaretakers(), loadCaretakerAccessRequests()]).catch((error) => {
        handleLandlordError(error, "Unable to load house managers.");
    });
});
caretakerFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    if (isCaretakerRole()) {
        showError("House manager accounts cannot approve house managers.");
        return;
    }
    const buildingId = String(caretakerBuildingSelectEl?.value || "").trim();
    const identifier = String(caretakerIdentifierEl?.value || "").trim();
    const houseNumber = normalizeHouse(caretakerHouseNumberEl?.value || "");
    const note = String(caretakerNoteEl?.value || "").trim() || undefined;
    if (!buildingId || !identifier || !houseNumber) {
        showError("House manager approval requires building, phone, and house.");
        return;
    }
    const submitButton = caretakerFormEl.querySelector("button[type='submit']");
    if (submitButton instanceof HTMLButtonElement) {
        submitButton.disabled = true;
    }
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/caretakers`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    identifier,
                    houseNumber,
                    note
                })
            });
            if (caretakerIdentifierEl instanceof HTMLInputElement) {
                caretakerIdentifierEl.value = "";
            }
            if (caretakerHouseNumberEl instanceof HTMLInputElement) {
                caretakerHouseNumberEl.value = "";
            }
            if (caretakerNoteEl instanceof HTMLInputElement) {
                caretakerNoteEl.value = "";
            }
            setStatus(`House manager approved for ${buildingId}.`);
            await Promise.all([loadCaretakers(), loadCaretakerAccessRequests()]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to approve house manager.");
        }
        finally {
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    })();
});
caretakersBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (target.dataset.action !== "revoke-caretaker") {
        return;
    }
    const buildingId = String(caretakerBuildingSelectEl?.value || "").trim();
    const userId = String(target.dataset.userId || "").trim();
    if (!buildingId || !userId) {
        return;
    }
    const shouldProceed = window.confirm("Revoke house manager access for this building?");
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/caretakers/${encodeURIComponent(userId)}`, {
                method: "DELETE"
            });
            setStatus(`House manager access revoked for ${buildingId}.`);
            await loadCaretakers();
        }
        catch (error) {
            handleLandlordError(error, "Failed to revoke house manager.");
        }
        finally {
            target.disabled = false;
        }
    })();
});
caretakerRequestsBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    const requestId = String(target.dataset.requestId || "").trim();
    const action = String(target.dataset.action || "").trim();
    if (!requestId ||
        (action !== "approve-caretaker-request" && action !== "reject-caretaker-request")) {
        return;
    }
    const approved = action === "approve-caretaker-request";
    const shouldProceed = window.confirm(approved
        ? "Approve this house manager request for the selected building?"
        : "Reject this house manager request?");
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/caretaker-access-requests/${encodeURIComponent(requestId)}`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    action: approved ? "approve" : "reject"
                })
            });
            setStatus(approved
                ? "House manager request approved."
                : "House manager request rejected.");
            await Promise.all([loadCaretakerAccessRequests(), loadCaretakers()]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to review house manager request.");
        }
        finally {
            target.disabled = false;
        }
    })();
});
paymentAccessBodyEl.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (isCaretakerRole()) {
        showError("House manager accounts cannot change payment access controls.");
        return;
    }
    if (target.dataset.action !== "save-payment-access") {
        return;
    }
    const buildingId = target.dataset.buildingId;
    if (!buildingId) {
        return;
    }
    const row = target.closest("tr");
    if (!row) {
        return;
    }
    const rentInput = row.querySelector('input[data-setting="rentEnabled"]');
    const waterInput = row.querySelector('input[data-setting="waterEnabled"]');
    const electricityInput = row.querySelector('input[data-setting="electricityEnabled"]');
    const graceInput = row.querySelector('input[data-setting="rentGraceDays"]');
    const latePenaltyInput = row.querySelector('input[data-setting="lateRentPenaltyEnabled"]');
    const latePenaltyAmountInput = row.querySelector('input[data-setting="lateRentPenaltyAmountKsh"]');
    if (!(rentInput instanceof HTMLInputElement) ||
        !(waterInput instanceof HTMLInputElement) ||
        !(electricityInput instanceof HTMLInputElement) ||
        !(graceInput instanceof HTMLInputElement) ||
        !(latePenaltyInput instanceof HTMLInputElement) ||
        !(latePenaltyAmountInput instanceof HTMLInputElement)) {
        return;
    }
    const current = getPaymentAccessRecord(buildingId);
    if (!current) {
        showError("Current payment access settings not found. Refresh and retry.");
        return;
    }
    const rentGraceDays = Math.max(0, Math.round(Number(graceInput.value || 0)));
    const lateRentPenaltyAmountKsh = Math.max(0, Math.round(Number(latePenaltyAmountInput.value || 0)));
    const nextValue = {
        rentEnabled: Boolean(rentInput.checked),
        rentGraceDays,
        lateRentPenaltyEnabled: Boolean(latePenaltyInput.checked),
        lateRentPenaltyAmountKsh,
        waterEnabled: Boolean(waterInput.checked),
        electricityEnabled: Boolean(electricityInput.checked)
    };
    if (nextValue.lateRentPenaltyEnabled && nextValue.lateRentPenaltyAmountKsh <= 0) {
        showError("Enter a fixed late fee amount before enabling late penalties.");
        return;
    }
    const changes = [];
    if (nextValue.rentEnabled !== Boolean(current.rentEnabled)) {
        changes.push(`Rent payments will be ${nextValue.rentEnabled ? "enabled" : "disabled"}`);
    }
    if (nextValue.rentGraceDays !== Math.max(0, Math.round(Number(current.rentGraceDays ?? 0)))) {
        changes.push(`Rent grace period will be ${nextValue.rentGraceDays} day${nextValue.rentGraceDays === 1 ? "" : "s"}`);
    }
    if (nextValue.lateRentPenaltyEnabled !== Boolean(current.lateRentPenaltyEnabled)) {
        changes.push(`Fixed late fee will be ${nextValue.lateRentPenaltyEnabled ? "enabled" : "disabled"}`);
    }
    if (nextValue.lateRentPenaltyAmountKsh !==
        Math.max(0, Math.round(Number(current.lateRentPenaltyAmountKsh ?? 0)))) {
        changes.push(`Fixed late fee amount will be ${formatCurrency(nextValue.lateRentPenaltyAmountKsh)}`);
    }
    if (nextValue.waterEnabled !== Boolean(current.waterEnabled)) {
        changes.push(`Water payments will be ${nextValue.waterEnabled ? "enabled" : "disabled"}`);
    }
    if (nextValue.electricityEnabled !== Boolean(current.electricityEnabled)) {
        changes.push(`Electricity payments will be ${nextValue.electricityEnabled ? "enabled" : "disabled"}`);
    }
    if (changes.length === 0) {
        setStatus("No payment access changes detected.");
        return;
    }
    const buildingLabel = current.buildingName ?? buildingId;
    const confirmation = window.confirm([
        `Apply payment access changes for ${buildingLabel}?`,
        "",
        "Effects:",
        ...changes.map((item) => `- ${item}`),
        "- Residents in this building will see disabled payment sections greyed out and locked immediately."
    ].join("\n"));
    if (!confirmation) {
        return;
    }
    const noteRaw = window.prompt("Optional note for this change (visible in audit details). Leave blank to skip.");
    const note = noteRaw == null || String(noteRaw).trim().length === 0
        ? undefined
        : String(noteRaw).trim();
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/payment-access-controls/${encodeURIComponent(buildingId)}`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    rentEnabled: nextValue.rentEnabled,
                    waterEnabled: nextValue.waterEnabled,
                    electricityEnabled: nextValue.electricityEnabled,
                    ...(nextValue.rentGraceDays !== Math.max(0, Math.round(Number(current.rentGraceDays ?? 0)))
                        ? { rentGraceDays: nextValue.rentGraceDays }
                        : {}),
                    ...(nextValue.lateRentPenaltyEnabled !== Boolean(current.lateRentPenaltyEnabled)
                        ? { lateRentPenaltyEnabled: nextValue.lateRentPenaltyEnabled }
                        : {}),
                    ...(nextValue.lateRentPenaltyAmountKsh !== Math.max(0, Math.round(Number(current.lateRentPenaltyAmountKsh ?? 0)))
                        ? { lateRentPenaltyAmountKsh: nextValue.lateRentPenaltyAmountKsh }
                        : {}),
                    acknowledgeImpact: true,
                    note
                })
            });
            setStatus(`Payment access updated for ${buildingLabel}.`);
            await loadPaymentAccess();
        }
        catch (error) {
            handleLandlordError(error, "Failed to update payment access.");
        }
        finally {
            target.disabled = false;
        }
    })();
});
paymentProfilesBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (isCaretakerRole()) {
        showError("House manager accounts cannot change payment routing.");
        return;
    }
    if (target.dataset.action !== "save-payment-profile") {
        return;
    }
    const buildingId = target.dataset.buildingId;
    if (!buildingId) {
        return;
    }
    const row = target.closest("tr");
    if (!row) {
        return;
    }
    const profileSelect = row.querySelector('select[data-setting="paymentProfileId"]');
    const accountInput = row.querySelector('input[data-setting="paymentAccountReference"]');
    if (!(profileSelect instanceof HTMLSelectElement) ||
        !(accountInput instanceof HTMLInputElement)) {
        return;
    }
    const profileId = String(profileSelect.value || "default").trim();
    const accountReference = String(accountInput.value || "").trim() || undefined;
    const profile = state.paymentProfiles.find((item) => item.id === profileId);
    const assignment = state.buildingPaymentProfileByBuildingId.get(normalizeLookupBuildingId(buildingId));
    const buildingLabel = assignment?.buildingName || getBuildingDisplayNameById(buildingId);
    if (!profile) {
        showError("Selected payment profile was not found. Refresh and retry.");
        return;
    }
    if (!profile.isConfigured) {
        const missing = Array.isArray(profile.missing) ? profile.missing.join(", ") : "secrets";
        const confirmation = window.confirm(`${profile.name} is not fully configured (${missing}). Save this routing anyway? Residents will not be able to initialize STK until backend env is updated.`);
        if (!confirmation) {
            return;
        }
    }
    const confirmation = window.confirm([
        `Route rent STK payments for ${buildingLabel} through ${profile.name}?`,
        "",
        `Shortcode: ${profile.shortCode || "-"}`,
        `Party B: ${profile.partyB || "-"}`,
        `Account reference: ${accountReference || profile.accountReferencePrefix || "house number"}`
    ].join("\n"));
    if (!confirmation) {
        return;
    }
    const noteRaw = window.prompt("Optional note for this routing change. Leave blank to skip.");
    const note = noteRaw == null || String(noteRaw).trim().length === 0
        ? undefined
        : String(noteRaw).trim();
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/payment-profiles/${encodeURIComponent(buildingId)}`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    profileId,
                    accountReference,
                    note
                })
            });
            setStatus(`Payment routing updated for ${buildingLabel}.`);
            await loadPaymentProfiles();
        }
        catch (error) {
            handleLandlordError(error, "Failed to update payment routing.");
        }
        finally {
            target.disabled = false;
        }
    })();
});
paymentInstructionsBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (isCaretakerRole()) {
        showError("House manager accounts cannot change payment instructions.");
        return;
    }
    if (target.dataset.action !== "save-payment-instructions") {
        return;
    }
    const buildingId = target.dataset.buildingId;
    if (!buildingId) {
        return;
    }
    const row = target.closest("tr");
    if (!row) {
        return;
    }
    const valueFor = (setting) => {
        const field = row.querySelector(`[data-setting="${setting}"]`);
        if (field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement ||
            field instanceof HTMLSelectElement) {
            const normalized = String(field.value || "").trim();
            return normalized || undefined;
        }
        return undefined;
    };
    const primaryMethod = valueFor("primaryMethod") || "mpesa";
    const current = state.buildingPaymentInstructionByBuildingId.get(normalizeLookupBuildingId(buildingId));
    const buildingLabel = current?.buildingName || getBuildingDisplayNameById(buildingId);
    const confirmation = window.confirm([
        `Update payment instructions for ${buildingLabel}?`,
        "",
        `Primary method: ${primaryMethod.toUpperCase()}`,
        "Residents in this building will see these details in their payment workspace."
    ].join("\n"));
    if (!confirmation) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/payment-instructions/${encodeURIComponent(buildingId)}`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    primaryMethod,
                    mpesaBusinessNumber: valueFor("mpesaBusinessNumber"),
                    mpesaAccountReference: valueFor("mpesaAccountReference"),
                    mpesaAccountName: valueFor("mpesaAccountName"),
                    bankName: valueFor("bankName"),
                    bankPaybillNumber: valueFor("bankPaybillNumber"),
                    bankPaybillAccountReference: valueFor("bankPaybillAccountReference"),
                    bankAccountName: valueFor("bankAccountName"),
                    bankAccountNumber: valueFor("bankAccountNumber"),
                    bankBranch: valueFor("bankBranch"),
                    bankSwiftCode: valueFor("bankSwiftCode"),
                    cashLocation: valueFor("cashLocation"),
                    instructions: valueFor("instructions"),
                    proofInstructions: valueFor("proofInstructions")
                })
            });
            setStatus(`Payment instructions updated for ${buildingLabel}.`);
            await loadPaymentInstructions();
        }
        catch (error) {
            handleLandlordError(error, "Failed to update payment instructions.");
        }
        finally {
            target.disabled = false;
        }
    })();
});
buildingFormEl.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = String(roomTargetBuildingEl?.value ?? "").trim();
    if (!buildingId) {
        showError("Select a building first.");
        return;
    }
    let houseNumbers;
    try {
        houseNumbers = parseHouseNumbers(buildingHouseNumbersEl.value);
    }
    catch (error) {
        showError(error instanceof Error ? error.message : "Invalid house range.");
        return;
    }
    if (houseNumbers.length === 0) {
        try {
            houseNumbers = buildGeneratedHouseNumbers();
            buildingHouseNumbersEl.value = houseNumbers.join(", ");
            renderGeneratedHousePreview(houseNumbers);
        }
        catch (_error) {
        }
    }
    if (houseNumbers.length === 0) {
        showError("Provide at least one house number (e.g. A-1, A-2).");
        return;
    }
    const submitButton = buildingFormEl.querySelector("button[type='submit']");
    submitButton.disabled = true;
    void (async () => {
        try {
            const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/houses`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({ houseNumbers })
            });
            buildingHouseNumbersEl.value = "";
            renderGeneratedHousePreview([]);
            const addedCount = Number(payload?.data?.addedCount ?? houseNumbers.length);
            setStatus(addedCount > 0
                ? `Added ${addedCount} house(s) to building ${buildingId}.`
                : `No new houses added to building ${buildingId}.`);
            await Promise.all([loadBuildings(), loadApplications()]);
            await loadRegistryRows();
            renderBuildingRoomDrawerState();
        }
        catch (error) {
            handleLandlordError(error, "Failed to add houses to building.");
        }
        finally {
            submitButton.disabled = false;
        }
    })();
});
createBuildingFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    if (!isOwnerAccessRole()) {
        showError("Landlord access is required to create buildings.");
        return;
    }
    const name = String(createBuildingNameEl?.value ?? "").trim();
    const county = String(createBuildingCountyEl?.value ?? "").trim();
    const address = String(createBuildingAddressEl?.value ?? "").trim();
    let houseNumbers;
    try {
        houseNumbers = parseHouseNumbers(createBuildingHouseNumbersEl?.value ?? "");
    }
    catch (error) {
        showError(error instanceof Error ? error.message : "Invalid house range.");
        return;
    }
    if (!name || !county || !address) {
        showError("Building name, county, and address are required.");
        return;
    }
    if (houseNumbers.length === 0) {
        showError("Provide at least one house number for the new building.");
        return;
    }
    const submitButton = createBuildingFormEl.querySelector("button[type='submit']");
    submitButton.disabled = true;
    void (async () => {
        try {
            let imageUrls = [];
            if (createBuildingPhotoEl instanceof HTMLInputElement) {
                const selectedFiles = validateImageFiles(createBuildingPhotoEl.files, {
                    maxFiles: BUILDING_PHOTO_LIMIT,
                    maxSizeMb: 10
                });
                if (selectedFiles.length > 0) {
                    setStatus("Uploading building photo...");
                    imageUrls = await uploadImageFiles(selectedFiles, {
                        createUploadRequest: () => createBuildingPhotoUploadRequest()
                    });
                }
            }
            const payload = await requestJson("/api/buildings", {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    county,
                    address,
                    houseNumbers,
                    media: {
                        imageUrls,
                        videoUrls: []
                    }
                })
            });
            const building = payload?.data ?? null;
            const createdBuildingId = String(building?.id ?? "").trim();
            const buildingLabel = String(building?.name ?? name).trim() || name;
            if (createBuildingNameEl instanceof HTMLInputElement) {
                createBuildingNameEl.value = "";
            }
            if (createBuildingCountyEl instanceof HTMLInputElement) {
                createBuildingCountyEl.value = "";
            }
            if (createBuildingAddressEl instanceof HTMLInputElement) {
                createBuildingAddressEl.value = "";
            }
            if (createBuildingHouseNumbersEl instanceof HTMLTextAreaElement) {
                createBuildingHouseNumbersEl.value = "";
            }
            if (createBuildingPhotoEl instanceof HTMLInputElement) {
                createBuildingPhotoEl.value = "";
            }
            if (createdBuildingId) {
                setPreferredBuildingSelection(createdBuildingId);
                if (buildingPhotoBuildingSelectEl instanceof HTMLSelectElement) {
                    buildingPhotoBuildingSelectEl.value = createdBuildingId;
                }
            }
            await loadBuildings();
            if (createdBuildingId) {
                await activateBuilding(createdBuildingId, { view: "buildings" });
            }
            closeCreateBuildingDrawer();
            setStatus(`Created building ${buildingLabel}.`);
        }
        catch (error) {
            handleLandlordError(error, "Failed to create building.");
        }
        finally {
            submitButton.disabled = false;
        }
    })();
});
buildingPhotoFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = String(buildingPhotoBuildingSelectEl?.value ?? "").trim();
    if (!buildingId) {
        showError("Select a building before saving a photo.");
        return;
    }
    if (!(buildingPhotoFileEl instanceof HTMLInputElement)) {
        showError("Building photo input is unavailable.");
        return;
    }
    void (async () => {
        const submitButton = buildingPhotoFormEl.querySelector("button[type='submit']");
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = true;
        }
        try {
            const selectedFiles = validateImageFiles(buildingPhotoFileEl.files, {
                maxFiles: BUILDING_PHOTO_LIMIT,
                maxSizeMb: 10
            });
            if (selectedFiles.length === 0) {
                showError("Choose one front-facing building photo first.");
                return;
            }
            setStatus("Uploading building photo...");
            const imageUrls = await uploadImageFiles(selectedFiles, {
                createUploadRequest: () => createBuildingPhotoUploadRequest(buildingId)
            });
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/media`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    imageUrls
                })
            });
            buildingPhotoFileEl.value = "";
            setStatus("Building profile photo updated.");
            await loadBuildings();
        }
        catch (error) {
            handleLandlordError(error, "Failed to update building photo.");
        }
        finally {
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    })();
});
buildingPhotoBuildingSelectEl?.addEventListener("change", () => {
    syncBuildingPhotoPreview();
});
leaseDocumentBuildingSelectEl?.addEventListener("change", () => {
    void loadLeaseDocument();
});
leaseDocumentFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = String(leaseDocumentBuildingSelectEl?.value ?? "").trim();
    const file = leaseDocumentFileEl instanceof HTMLInputElement ? leaseDocumentFileEl.files?.[0] : null;
    if (!buildingId) {
        showError("Select a building first.");
        return;
    }
    if (!file) {
        showError("Choose the lease PDF.");
        return;
    }
    if (file.size > 15 * 1024 * 1024) {
        showError("The lease must be 15 MB or smaller.");
        return;
    }
    void (async () => {
        const submitButton = leaseDocumentFormEl.querySelector("button[type='submit']");
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = true;
        }
        try {
            const body = new FormData();
            body.append("file", file);
            setStatus("Uploading lease...");
            const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/lease-document`, { method: "PUT", body });
            if (leaseDocumentFileEl instanceof HTMLInputElement) {
                leaseDocumentFileEl.value = "";
            }
            showLeaseDocument(payload.data);
            setStatus("Lease saved.");
        }
        catch (error) {
            handleLandlordError(error, "Failed to save the lease.");
        }
        finally {
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    })();
});
leaseDocumentRemoveEl?.addEventListener("click", () => {
    const buildingId = String(leaseDocumentBuildingSelectEl?.value ?? "").trim();
    if (!buildingId || !window.confirm("Remove this building's lease? Tenants will no longer see it.")) {
        return;
    }
    clearError();
    void (async () => {
        try {
            const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/lease-document`, { method: "DELETE" });
            showLeaseDocument(payload.data);
            setStatus("Lease removed.");
        }
        catch (error) {
            handleLandlordError(error, "Failed to remove the lease.");
        }
    })();
});
buildingPhotoFileEl?.addEventListener("change", () => {
    syncBuildingPhotoPreview();
});
buildingsBodyEl.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    const buildingId = String(target.dataset.buildingId || "").trim();
    if (!buildingId) {
        return;
    }
    if (target.dataset.action === "open-room-drawer") {
        openBuildingDrawer(buildingId);
        return;
    }
    if (target.dataset.action === "edit-building") {
        openEditBuildingDrawer(buildingId);
        return;
    }
    if (target.dataset.action === "delete-building") {
        const buildingName = String(target.dataset.buildingName || getBuildingDisplayNameById(buildingId)).trim();
        handleDeleteBuildingClick(target, buildingId, buildingName);
        return;
    }
    if (target.dataset.action !== "switch-building") {
        return;
    }
    target.disabled = true;
    clearError();
    void activateBuilding(buildingId)
        .then(() => {
        const buildingName = String(target.dataset.buildingName || getBuildingDisplayNameById(buildingId)).trim();
        setStatus(`Focused on ${buildingName}. The main landlord tools now follow this building.`);
    })
        .catch((error) => {
        handleLandlordError(error, "Failed to switch building.");
    })
        .finally(() => {
        target.disabled = false;
    });
});
function handleRemoveRoomClick(target, buildingId, houseNumber) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot remove houses.");
        return;
    }
    const shouldProceed = window.confirm(`Remove house ${houseNumber} from building ${buildingId}?\nThis cannot be undone if the house has no tenancy history.`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/houses/${encodeURIComponent(houseNumber)}/remove`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    confirmationText: "REMOVE",
                    confirmHouseNumber: houseNumber
                })
            });
            setStatus(`Removed house ${houseNumber} from ${buildingId}.`);
            await Promise.all([
                loadBuildings(),
                loadRegistryRows(),
                loadResidents(),
                loadBills(),
                loadPayments(),
                loadRentStatus()
            ]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to remove house.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleWriteOffRoomBalanceClick(target, buildingId, houseNumber, amountKsh) {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot clear house balances.");
        return;
    }
    const amountLabel = formatCurrency(Math.max(0, Number(amountKsh ?? 0)));
    const shouldProceed = window.confirm(`Clear the open balance for house ${houseNumber} in ${buildingId}?\n${amountLabel} will be recorded as landlord loss and the house will stay available.`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            const response = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/houses/${encodeURIComponent(houseNumber)}/write-off-balances`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    reason: "Empty house balance cleared from housing UI"
                })
            });
            const settled = Number(response?.data?.settlement?.totalSettledKsh ?? amountKsh ?? 0);
            setStatus(`Cleared house ${houseNumber}. ${formatCurrency(settled)} recorded as landlord loss.`);
            await Promise.all([
                loadBills(),
                loadPayments(),
                loadRentStatus(),
                loadRegistryRows(),
                loadResidents(),
                loadMoveOutSettlements()
            ]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to clear house balance.");
        }
        finally {
            target.disabled = false;
        }
    })();
}
function handleRemoveResidentClick(target, buildingId, userId, houseNumber, residentName) {
    if (!userId) {
        showError("Resident details are missing. Refresh and try again.");
        return;
    }
    void openMoveOutSettlement(target, {
        buildingId,
        userId,
        houseNumber,
        residentName
    });
}
async function submitMoveOutSettlement(event) {
    event.preventDefault();
    const summary = state.moveOutSettlement?.summary;
    if (!summary) {
        showError("Move-out settlement is still loading.");
        return;
    }
    const action = getMoveOutSettlementAction();
    const total = Number(summary.totalOutstandingKsh ?? 0);
    const depositApplied = Number(summary.depositAppliedKsh ?? 0);
    const refundDue = Number(summary.depositRefundKsh ?? 0);
    const buildingId = String(moveOutSettlementFormEl?.dataset.buildingId ?? "").trim();
    const userId = String(moveOutSettlementFormEl?.dataset.userId ?? "").trim();
    const houseNumber = normalizeHouse(moveOutSettlementFormEl?.dataset.houseNumber);
    const residentName = String(moveOutSettlementFormEl?.dataset.residentName ?? "").trim() || "Resident";
    const note = String(moveOutSettlementNoteEl?.value ?? "").trim() || undefined;
    if (!buildingId || !userId) {
        showError("Move-out settlement details are missing. Refresh and try again.");
        return;
    }
    if (action === "collect_before_move_out" && total > 0) {
        closeMoveOutSettlementModal();
        setStatus(`${residentName} remains active in house ${houseNumber}. Collect ${formatCurrency(total)} before clearing the resident.`);
        return;
    }
    setMoveOutSettlementLoading(true);
    clearError();
    try {
        const response = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/users/${encodeURIComponent(userId)}/remove`, {
            method: "POST",
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({
                confirmUserId: userId,
                confirmationText: "REMOVE",
                note,
                settlementAction: action,
                settlementReason: note,
                confirmedOutstandingKsh: Math.max(0, Math.round(total))
            })
        });
        const settled = Number(response?.data?.settlement?.result?.totalSettledKsh ?? 0);
        if (action === "transfer_to_resident_debt" && settled > 0) {
            setStatus(`Removed ${residentName} from house ${houseNumber}. ${formatCurrency(settled)} transferred to resident debt.`);
        }
        else if (action === "write_off" && settled > 0) {
            setStatus(`Removed ${residentName} from house ${houseNumber}. ${formatCurrency(settled)} written off.`);
        }
        else if (refundDue > 0) {
            setStatus(`Removed ${residentName} from house ${houseNumber}. ${formatCurrency(refundDue)} deposit refund recorded as due.`);
        }
        else if (depositApplied > 0) {
            setStatus(`Removed ${residentName} from house ${houseNumber}. ${formatCurrency(depositApplied)} deposit applied to close the house balance.`);
        }
        else {
            setStatus(`Removed ${residentName} from house ${houseNumber}.`);
        }
        closeMoveOutSettlementModal();
        await Promise.all([
            loadApplications(),
            loadBuildings(),
            loadBills(),
            loadPayments(),
            loadRentStatus(),
            loadExpenditures(),
            loadMoveOutSettlements()
        ]);
        await loadRegistryRows();
        await loadResidents();
    }
    catch (error) {
        if (error?.status === 409 && error?.data) {
            renderMoveOutSettlement(error.data, {
                buildingId,
                userId,
                houseNumber,
                residentName
            });
        }
        handleLandlordError(error, "Failed to settle move-out.");
    }
    finally {
        setMoveOutSettlementLoading(false);
    }
}
residentsBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    const action = target.dataset.action;
    if (!action) {
        return;
    }
    const buildingId = String(target.dataset.buildingId || "").trim();
    const houseNumber = String(target.dataset.houseNumber || "").trim();
    if (!buildingId || !houseNumber) {
        showError("Resident details missing. Refresh and retry.");
        return;
    }
    if (action === "remove-resident") {
        const userId = String(target.dataset.userId || "").trim();
        const residentName = String(target.dataset.residentName || "Resident").trim();
        handleRemoveResidentClick(target, buildingId, userId, houseNumber, residentName);
        return;
    }
    if (action === "remove-room") {
        handleRemoveRoomClick(target, buildingId, houseNumber);
        return;
    }
    if (action === "write-off-room-balance") {
        handleWriteOffRoomBalanceClick(target, buildingId, houseNumber, Number(target.dataset.amountKsh ?? 0));
        return;
    }
    if (action === "open-room-account") {
        openRoomAccountPage(buildingId, houseNumber);
        return;
    }
    if (action === "open-direct-tenant-drawer") {
        openDirectTenantDrawer({ buildingId, houseNumber });
        return;
    }
    if (action !== "open-resident-drawer") {
        return;
    }
    openRoomAccountPage(buildingId, houseNumber);
});
roomLedgerBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
        return;
    }
    const button = target.closest("button[data-action]");
    if (button instanceof HTMLButtonElement) {
        const action = String(button.dataset.action || "").trim();
        const buildingId = String(button.dataset.buildingId || "").trim();
        const houseNumber = String(button.dataset.houseNumber || "").trim();
        if (action === "open-overview-utility-payment") {
            openOverviewUtilityPaymentModal({
                buildingId,
                houseNumber,
                utilityType: button.dataset.utilityType,
                billingMonth: button.dataset.billingMonth,
                amountKsh: Number(button.dataset.amountKsh ?? 0),
                statusLabel: button.dataset.statusLabel
            });
            return;
        }
        if (action === "prefill-rent-payment") {
            prefillRentPaymentFromStatus({
                buildingId,
                houseNumber,
                billingMonth: button.dataset.billingMonth,
                amountKsh: button.dataset.amountKsh
            });
            return;
        }
        if (!buildingId || !houseNumber) {
            showError("House ledger details missing. Refresh and retry.");
            return;
        }
        if (action === "open-room-account") {
            openRoomAccountPage(buildingId, houseNumber);
            return;
        }
        if (action === "open-direct-tenant-drawer") {
            openDirectTenantDrawer({ buildingId, houseNumber });
            return;
        }
        if (action === "open-resident-drawer") {
            openRoomAccountPage(buildingId, houseNumber);
            return;
        }
        if (action === "remove-resident") {
            const userId = String(button.dataset.userId || "").trim();
            const residentName = String(button.dataset.residentName || "Resident").trim();
            handleRemoveResidentClick(button, buildingId, userId, houseNumber, residentName);
            return;
        }
        if (action === "remove-room") {
            handleRemoveRoomClick(button, buildingId, houseNumber);
            return;
        }
        if (action === "write-off-room-balance") {
            handleWriteOffRoomBalanceClick(button, buildingId, houseNumber, Number(button.dataset.amountKsh ?? 0));
        }
        return;
    }
    const row = target.closest("[data-action='open-room-account-row']");
    if (!(row instanceof HTMLElement)) {
        return;
    }
    openRoomAccountPage(row.dataset.buildingId, row.dataset.houseNumber);
});
roomLedgerBodyEl?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
        return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.closest("button[data-action]")) {
        return;
    }
    const row = target.closest("[data-action='open-room-account-row']");
    if (!(row instanceof HTMLElement)) {
        return;
    }
    event.preventDefault();
    openRoomAccountPage(row.dataset.buildingId, row.dataset.houseNumber);
});
residentDrawerBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (String(target.dataset.action || "").trim() !== "open-room-account") {
        return;
    }
    const buildingId = String(target.dataset.buildingId || "").trim();
    const houseNumber = String(target.dataset.houseNumber || "").trim();
    openRoomAccountPage(buildingId, houseNumber);
});
document.querySelector("[data-open-access-requests]")?.addEventListener("click", () => {
    setActiveLandlordView("applications");
    scrollToLandlordSection("applications-section");
});
applicationsBodyEl.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    const action = target.dataset.action;
    const applicationId = target.dataset.id;
    if (!action || !applicationId) {
        return;
    }
    const label = action === "approve" ? "Approve" : "Reject";
    const shouldProceed = window.confirm(`${label} this tenant application?`);
    if (!shouldProceed) {
        return;
    }
    target.disabled = true;
    clearError();
    void (async () => {
        try {
            await requestJson(`/api/landlord/tenant-applications/${encodeURIComponent(applicationId)}`, {
                method: "PATCH",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({ action })
            });
            setStatus(`Application ${label.toLowerCase()}d.`);
            await Promise.all([loadApplications(), loadBuildings()]);
        }
        catch (error) {
            handleLandlordError(error, `Failed to ${action} application.`);
        }
        finally {
            target.disabled = false;
        }
    })();
});
document.getElementById("rent-sheet-search")?.addEventListener("input", filterRentSheetHouses);
document.getElementById("rent-sheet-filter")?.addEventListener("change", filterRentSheetHouses);
rentSheetBuildingSelectEl?.addEventListener("change", () => {
    const buildingId = String(rentSheetBuildingSelectEl.value || "").trim();
    if (!buildingId) {
        return;
    }
    state.selectedRentSheetBuildingId = buildingId;
    setPreferredBuildingSelection(buildingId, { includeResidents: false });
    syncRentSheetBuildingOptions();
    void loadRentSheetRows().catch((error) => {
        handleLandlordError(error, "Failed to load selected building for rent setup.");
    });
});
utilityPaymentFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const utility = createUtilityPaymentPayload();
    if (!utility.buildingId ||
        !utility.houseNumber ||
        !Number.isFinite(utility.payload.amountKsh)) {
        showError("Utility payment requires building, house, and amount.");
        return;
    }
    if (utility.payload.amountKsh <= 0) {
        showError("Utility payment amount must be greater than zero.");
        return;
    }
    const submitButton = utilityPaymentFormEl.querySelector("button[type='submit']");
    if (submitButton instanceof HTMLButtonElement) {
        submitButton.disabled = true;
    }
    void (async () => {
        try {
            const response = await requestJson(withBuildingQuery(`/api/landlord/utilities/${encodeURIComponent(utility.utilityType)}/${encodeURIComponent(utility.houseNumber)}/payments`, utility.buildingId), {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify(utility.payload)
            });
            const coverage = formatUtilityPaymentCoverage(response?.data, utility.payload.billingMonth);
            setStatus(`${utility.utilityType} payment recorded for ${utility.houseNumber}${coverage ? ` covering ${coverage}` : ""}.`);
            if (utilityPaymentReferenceEl instanceof HTMLInputElement) {
                utilityPaymentReferenceEl.value = "";
            }
            if (utilityPaymentNoteEl instanceof HTMLInputElement) {
                utilityPaymentNoteEl.value = "";
            }
            await Promise.all([loadBills(), loadPayments(), loadResidents()]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to record utility payment.");
        }
        finally {
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    })();
});
utilityRoomSummaryBodyEls.forEach((bodyEl) => {
    bodyEl?.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
            return;
        }
        const button = target.closest("button[data-action]");
        if (button instanceof HTMLButtonElement) {
            const action = String(button.dataset.action ?? "").trim();
            const buildingId = String(button.dataset.buildingId || "").trim();
            const houseNumber = String(button.dataset.houseNumber || "").trim();
            if (action === "open-overview-utility-payment") {
                openOverviewUtilityPaymentModal({
                    buildingId,
                    houseNumber,
                    utilityType: button.dataset.utilityType,
                    billingMonth: button.dataset.billingMonth,
                    amountKsh: Number(button.dataset.amountKsh ?? 0),
                    statusLabel: button.dataset.statusLabel
                });
                return;
            }
            if (action === "open-room-account") {
                openRoomAccountPage(buildingId, houseNumber);
                return;
            }
            if (action === "remove-resident") {
                const userId = String(button.dataset.userId || "").trim();
                const residentName = String(button.dataset.residentName || "Resident").trim();
                handleRemoveResidentClick(button, buildingId, userId, houseNumber, residentName);
                return;
            }
            if (action === "remove-room") {
                handleRemoveRoomClick(button, buildingId, houseNumber);
                return;
            }
            if (action === "write-off-room-balance") {
                handleWriteOffRoomBalanceClick(button, buildingId, houseNumber, Number(button.dataset.amountKsh ?? 0));
                return;
            }
            return;
        }
        const row = target.closest("[data-action='open-room-account-row']");
        if (!(row instanceof HTMLElement)) {
            return;
        }
        openRoomAccountPage(row.dataset.buildingId, row.dataset.houseNumber);
    });
    bodyEl?.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") {
            return;
        }
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
            return;
        }
        if (target.closest("button[data-action]")) {
            return;
        }
        const row = target.closest("[data-action='open-room-account-row']");
        if (!(row instanceof HTMLElement)) {
            return;
        }
        event.preventDefault();
        openRoomAccountPage(row.dataset.buildingId, row.dataset.houseNumber);
    });
});
closeOverviewUtilityPaymentBtnEl?.addEventListener("click", () => {
    closeOverviewUtilityPaymentModal();
});
overviewUtilityPaymentBackdropEl?.addEventListener("click", () => {
    closeOverviewUtilityPaymentModal();
});
overviewUtilityPaymentFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = String(overviewUtilityPaymentFormEl.dataset.buildingId ?? "").trim();
    const houseNumber = normalizeHouse(overviewUtilityPaymentFormEl.dataset.houseNumber);
    const utilityType = String(overviewUtilityPaymentFormEl.dataset.utilityType ?? "").trim();
    const statusLabel = String(overviewUtilityPaymentFormEl.dataset.statusLabel ?? "Actionable").trim() ||
        "Actionable";
    const billingMonth = toBillingMonth(overviewUtilityPaymentMonthEl?.value);
    const amountKsh = Number(overviewUtilityPaymentAmountEl?.value);
    const providerReference = String(overviewUtilityPaymentReferenceEl?.value ?? "").trim();
    const paidAt = toIsoFromDateTimeLocal(overviewUtilityPaymentPaidAtEl?.value) || undefined;
    if (!buildingId || !houseNumber || !utilityType || !billingMonth || !Number.isFinite(amountKsh)) {
        showError("Quick payment requires building, house, utility, month, and amount.");
        return;
    }
    if (amountKsh <= 0) {
        showError("Payment amount must be greater than zero.");
        return;
    }
    if (overviewUtilityPaymentSubmitBtnEl instanceof HTMLButtonElement) {
        overviewUtilityPaymentSubmitBtnEl.disabled = true;
    }
    void (async () => {
        try {
            const response = await requestJson(withBuildingQuery(`/api/landlord/utilities/${encodeURIComponent(utilityType)}/${encodeURIComponent(houseNumber)}/payments`, buildingId), {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    buildingId,
                    billingMonth,
                    amountKsh,
                    provider: "cash",
                    providerReference: providerReference || undefined,
                    paidAt,
                    collectedByName: String(overviewUtilityPaymentFormEl.querySelector("[name=collectedByName]")?.value ?? "").trim() || undefined,
                    collectionDestination: String(overviewUtilityPaymentFormEl.querySelector("[name=collectionDestination]")?.value ?? "building_account"),
                    note: `${statusLabel} bill recorded from overview quick payment.`
                })
            });
            const coverage = formatUtilityPaymentCoverage(response?.data, billingMonth);
            closeOverviewUtilityPaymentModal();
            setStatus(`${utilityTypeLabel(utilityType)} payment recorded for ${houseNumber}${coverage ? ` covering ${coverage}` : ""}.`);
            await Promise.all([loadBills(), loadPayments(), loadResidents()]);
        }
        catch (error) {
            handleLandlordError(error, "Failed to record overview utility payment.");
        }
        finally {
            if (overviewUtilityPaymentSubmitBtnEl instanceof HTMLButtonElement) {
                overviewUtilityPaymentSubmitBtnEl.disabled = false;
            }
        }
    })();
});
rentPaymentBuildingSelectEl?.addEventListener("change", () => {
    state.selectedRentPaymentBuildingId = String(rentPaymentBuildingSelectEl.value || "").trim();
    updateLandlordBranding();
});
rentSheetFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    if (isCaretakerRole()) {
        showError("House manager accounts cannot change rent charges.");
        return;
    }
    const buildingId = getSelectedRentSheetBuildingId();
    if (!buildingId) {
        showError("Select a rent-enabled building first.");
        return;
    }
    let payload;
    try {
        payload = buildRentSheetPayload();
    }
    catch (error) {
        setRentSheetStatus(error instanceof Error ? error.message : "Invalid values in rent setup sheet.");
        handleLandlordError(error, "Invalid values in rent setup sheet.");
        return;
    }
    const { summary = [], ...sheetPayload } = payload;
    if (sheetPayload.rows.length === 0 && summary.length === 0) {
        setRentSheetStatus("Nothing changed.");
        return;
    }
    const shown = summary.slice(0, 15);
    const more = summary.length > shown.length ? `\n…and ${summary.length - shown.length} more.` : "";
    if (!window.confirm(`Save these changes?\n\n${shown.join("\n")}${more}`)) {
        return;
    }
    payload = sheetPayload;
    if (rentSheetSubmitBtnEl instanceof HTMLButtonElement) {
        rentSheetSubmitBtnEl.disabled = true;
    }
    setRentSheetStatus("Saving rent setup...");
    void (async () => {
        try {
            const response = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/rent-setup-sheet`, {
                method: "PUT",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify(payload)
            });
            setPreferredBuildingSelection(buildingId);
            state.selectedRentSheetBuildingId = buildingId;
            state.rentSheetRows = Array.isArray(response?.data?.rows) ? response.data.rows : [];
            setRentSheetDefaultInputs(response?.data);
            renderRentSheetRows(state.rentSheetRows);
            await Promise.all([loadRentStatus(), loadResidents()]);
            setStatus(`Saved rent setup for ${getBuildingDisplayNameById(buildingId, buildingId)}.`);
            setRentSheetStatus("Rent setup saved.");
            closeRentSheetModal();
            focusTenantsSection(buildingId);
        }
        catch (error) {
            setRentSheetStatus(error instanceof Error ? error.message : "Failed to save rent setup sheet.");
            handleLandlordError(error, "Failed to save rent setup sheet.");
        }
        finally {
            if (rentSheetSubmitBtnEl instanceof HTMLButtonElement) {
                rentSheetSubmitBtnEl.disabled = false;
            }
        }
    })();
});
rentPaymentAmountEl?.addEventListener("input", updateRentPaymentAllocationHelp);
rentPaymentDepositAmountEl?.addEventListener("input", updateRentPaymentAllocationHelp);
function updateRentPaymentAllocationHelp() {
    if (!(rentPaymentAllocationHelpEl instanceof HTMLElement))
        return;
    const total = Math.max(0, Number(rentPaymentAmountEl?.value ?? 0));
    const deposit = Math.max(0, Number(rentPaymentDepositAmountEl?.value ?? 0));
    rentPaymentAllocationHelpEl.textContent = `KSh ${Math.round(Math.max(0, total - deposit))} will be applied to rent; KSh ${Math.round(deposit)} to deposit. A full deposit is one month's rent.`;
}
rentPaymentFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const rentPayment = createRentPaymentPayload();
    const requiresReference = String(rentPayment.payload.provider ?? "cash") !== "cash";
    if (!rentPayment.buildingId ||
        !rentPayment.houseNumber ||
        !Number.isFinite(rentPayment.payload.amountKsh) ||
        (requiresReference && !rentPayment.payload.providerReference) ||
        !Number.isInteger(rentPayment.payload.depositAmountKsh) ||
        rentPayment.payload.depositAmountKsh > rentPayment.payload.amountKsh) {
        showError(rentPayment.payload.depositAmountKsh > rentPayment.payload.amountKsh
            ? "Deposit part cannot exceed the amount received."
            : requiresReference && !rentPayment.payload.providerReference
                ? `Enter the ${rentPayment.payload.provider} transaction reference to record this payment. Choose cash if no transaction reference is available.`
                : "Rent payment requires building, house, and amount.");
        if (requiresReference && !rentPayment.payload.providerReference) {
            rentPaymentReferenceEl?.focus();
        }
        return;
    }
    const submitButton = rentPaymentFormEl.querySelector("button[type='submit']");
    submitButton.disabled = true;
    void (async () => {
        try {
            await requestJson(withBuildingQuery(`/api/landlord/rent/${encodeURIComponent(rentPayment.houseNumber)}/payments`, rentPayment.buildingId), {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify(rentPayment.payload)
            });
            rentPaymentFormEl.reset();
            rentPaymentProviderEl.value = "cash";
            updateRentPaymentAllocationHelp();
            state.selectedRentPaymentBuildingId = rentPayment.buildingId;
            syncRentPaymentBuildingOptions();
            setStatus(`Rent payment posted for ${rentPayment.houseNumber} in ${rentPayment.buildingId}.`);
            await Promise.all([loadRentStatus(), loadResidents()]);
            syncSelectedResidentAfterRefresh(rentPayment.buildingId, rentPayment.houseNumber);
        }
        catch (error) {
            handleLandlordError(error, "Failed to record rent payment.");
        }
        finally {
            submitButton.disabled = false;
        }
    })();
});
refreshBuildingsBtnEl.addEventListener("click", () => {
    void (async () => {
        await loadBuildings();
        await Promise.all([
            loadRegistryRows(),
            loadCaretakerAccessRequests(),
            loadCaretakers(),
            loadLandlordTickets()
        ]);
    })().catch((error) => {
        handleLandlordError(error, "Unable to refresh buildings.");
    });
});
buildingManagementSearchEl?.addEventListener("input", () => {
    state.buildingManagementQuery = String(buildingManagementSearchEl.value || "").trim();
    renderBuildings(state.buildings);
});
landlordFocusBuildingSelectEl?.addEventListener("change", () => {
    const buildingId = String(landlordFocusBuildingSelectEl.value || "").trim();
    if (!buildingId) {
        return;
    }
    clearError();
    void activateBuilding(buildingId)
        .then(() => {
        const buildingName = getBuildingDisplayNameById(buildingId);
        setStatus(`Focused on ${buildingName}.`);
    })
        .catch((error) => {
        handleLandlordError(error, "Failed to switch current building.");
    });
});
landlordFocusTargetButtons.forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) {
        return;
    }
    button.addEventListener("click", () => {
        setActiveLandlordView(String(button.dataset.landlordFocusTargetView || "overview"));
        const sectionId = String(button.dataset.landlordFocusTargetSection || "").trim();
        if (sectionId) {
            scrollToLandlordSection(sectionId);
        }
    });
});
refreshApplicationsBtnEl.addEventListener("click", () => {
    void loadApplications().catch((error) => {
        handleLandlordError(error, "Unable to refresh applications.");
    });
});
applicationStatusFilterEl.addEventListener("change", () => {
    void loadApplications().catch((error) => {
        handleLandlordError(error, "Unable to refresh applications.");
    });
});
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        return;
    }
    void refreshPendingApplicationsIndicator().catch((error) => {
        handleLandlordError(error, "Unable to refresh applications.");
    });
});
refreshResidentPaymentReportsBtnEl?.addEventListener("click", () => {
    void loadResidentPaymentReports().catch((error) => setStatus(error.message, "error"));
});
residentPaymentReportsListEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-payment-report-decision]");
    if (!(button instanceof HTMLButtonElement))
        return;
    button.disabled = true;
    void reviewResidentPaymentReport(button.dataset.reportId, button.dataset.paymentReportDecision)
        .catch((error) => setStatus(error.message, "error"))
        .finally(() => { button.disabled = false; });
});
refreshRentStatusBtnEl.addEventListener("click", () => {
    void loadRentStatus().catch((error) => {
        handleLandlordError(error, "Unable to refresh rent status.");
    });
});
rentPaymentCorrectionsBtnEl?.addEventListener("click", () => {
    scrollToLandlordSection("payment-corrections-section");
});
rentStatusBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
        return;
    }
    const actionButton = target.closest("[data-action='prefill-rent-payment']");
    if (!(actionButton instanceof HTMLElement)) {
        return;
    }
    prefillRentPaymentFromStatus({
        buildingId: actionButton.dataset.buildingId,
        houseNumber: actionButton.dataset.houseNumber,
        billingMonth: actionButton.dataset.billingMonth,
        amountKsh: actionButton.dataset.amountKsh
    });
});
refreshOwnerStaffBtnEl?.addEventListener("click", () => {
    void loadOwnerStaff().catch((error) => {
        handleLandlordError(error, "Unable to refresh staff access.");
    });
});
refreshCaretakersBtnEl?.addEventListener("click", () => {
    void Promise.all([loadCaretakers(), loadCaretakerAccessRequests()]).catch((error) => {
        handleLandlordError(error, "Unable to refresh house managers.");
    });
});
const refreshLandlordTickets = () => {
    void loadLandlordTickets().catch((error) => {
        handleLandlordError(error, "Unable to refresh resident issues.");
    });
};
landlordTicketFilterStatusEl?.addEventListener("change", refreshLandlordTickets);
landlordTicketFilterQueueEl?.addEventListener("change", refreshLandlordTickets);
landlordTicketBuildingSelectEl?.addEventListener("change", refreshLandlordTickets);
refreshLandlordTicketsBtnEl?.addEventListener("click", refreshLandlordTickets);
residentsBuildingSelectEl?.addEventListener("change", () => {
    state.selectedResidentsBuildingId = String(residentsBuildingSelectEl.value || "");
    state.selectedOverviewRoomBuildingId = state.selectedResidentsBuildingId || "all";
    if (overviewRoomBuildingSelectEl instanceof HTMLSelectElement) {
        overviewRoomBuildingSelectEl.value = state.selectedOverviewRoomBuildingId;
    }
    if (landlordGlobalSearchBuildingEl instanceof HTMLSelectElement) {
        landlordGlobalSearchBuildingEl.value = state.selectedResidentsBuildingId || "all";
    }
    state.selectedTicketBuildingId = state.selectedResidentsBuildingId;
    if (landlordTicketBuildingSelectEl instanceof HTMLSelectElement) {
        landlordTicketBuildingSelectEl.value = state.selectedResidentsBuildingId;
    }
    updateLandlordBranding();
    void Promise.all([loadResidents(), loadLandlordTickets(), loadBills()]).catch((error) => {
        handleLandlordError(error, "Unable to load residents.");
    });
});
residentsSearchInputEl?.addEventListener("input", () => {
    state.residentSearchQuery = String(residentsSearchInputEl.value || "").trim();
    if (overviewRoomSearchInputEl instanceof HTMLInputElement) {
        overviewRoomSearchInputEl.value = state.residentSearchQuery;
    }
    if (landlordGlobalSearchInputEl instanceof HTMLInputElement) {
        landlordGlobalSearchInputEl.value = state.residentSearchQuery;
    }
    renderResidentDirectory(state.residentDirectory);
});
residentsSearchInputEl?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
        return;
    }
    event.preventDefault();
    openResidentSearchMatch();
});
residentsStatusFilterEl?.addEventListener("change", () => {
    state.residentStatusFilter = String(residentsStatusFilterEl.value || "all");
    renderResidentDirectory(state.residentDirectory);
});
residentsOverviewEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
        return;
    }
    const card = target.closest("[data-resident-filter]");
    if (!(card instanceof HTMLElement)) {
        return;
    }
    const filter = String(card.dataset.residentFilter || "all").trim() || "all";
    state.residentStatusFilter = filter;
    if (residentsStatusFilterEl instanceof HTMLSelectElement) {
        residentsStatusFilterEl.value = filter;
    }
    renderResidentDirectory(state.residentDirectory);
    scrollToLandlordSection(String(card.dataset.residentTargetSection || getResidentOverviewTargetSection(filter)));
});
residentsOpenMatchBtnEl?.addEventListener("click", () => {
    openResidentSearchMatch();
});
overviewRoomBuildingSelectEl?.addEventListener("change", () => {
    state.selectedOverviewRoomBuildingId = String(overviewRoomBuildingSelectEl.value || "all").trim() || "all";
    state.selectedResidentsBuildingId = state.selectedOverviewRoomBuildingId;
    if (residentsBuildingSelectEl instanceof HTMLSelectElement) {
        residentsBuildingSelectEl.value = state.selectedOverviewRoomBuildingId;
    }
    if (landlordGlobalSearchBuildingEl instanceof HTMLSelectElement) {
        landlordGlobalSearchBuildingEl.value = state.selectedOverviewRoomBuildingId;
    }
    updateLandlordBranding();
});
overviewRoomSearchInputEl?.addEventListener("input", () => {
    const value = String(overviewRoomSearchInputEl.value || "").trim();
    state.residentSearchQuery = value;
    if (residentsSearchInputEl instanceof HTMLInputElement) {
        residentsSearchInputEl.value = value;
    }
    if (landlordGlobalSearchInputEl instanceof HTMLInputElement) {
        landlordGlobalSearchInputEl.value = value;
    }
});
overviewRoomSearchInputEl?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
        return;
    }
    event.preventDefault();
    void openResidentLookup(overviewRoomSearchInputEl.value, state.selectedOverviewRoomBuildingId).catch((error) => {
        handleLandlordError(error, "Unable to open house lookup.");
    });
});
overviewOpenRoomBtnEl?.addEventListener("click", () => {
    void openResidentLookup(overviewRoomSearchInputEl?.value, state.selectedOverviewRoomBuildingId).catch((error) => {
        handleLandlordError(error, "Unable to open house lookup.");
    });
});
landlordGlobalSearchFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    const buildingId = landlordGlobalSearchBuildingEl instanceof HTMLSelectElement
        ? landlordGlobalSearchBuildingEl.value
        : state.selectedOverviewRoomBuildingId;
    void openResidentLookup(landlordGlobalSearchInputEl instanceof HTMLInputElement
        ? landlordGlobalSearchInputEl.value
        : "", buildingId).catch((error) => {
        handleLandlordError(error, "Unable to open house lookup.");
    });
});
landlordGlobalSearchInputEl?.addEventListener("input", () => {
    const value = String(landlordGlobalSearchInputEl.value || "").trim();
    state.residentSearchQuery = value;
    if (residentsSearchInputEl instanceof HTMLInputElement) {
        residentsSearchInputEl.value = value;
    }
    if (overviewRoomSearchInputEl instanceof HTMLInputElement) {
        overviewRoomSearchInputEl.value = value;
    }
    renderResidentDirectory(state.residentDirectory);
});
landlordGlobalSearchBuildingEl?.addEventListener("change", () => {
    const buildingId = String(landlordGlobalSearchBuildingEl.value || "all").trim() || "all";
    state.selectedResidentsBuildingId = buildingId;
    state.selectedOverviewRoomBuildingId = buildingId;
    if (residentsBuildingSelectEl instanceof HTMLSelectElement) {
        residentsBuildingSelectEl.value = buildingId;
    }
    if (overviewRoomBuildingSelectEl instanceof HTMLSelectElement) {
        overviewRoomBuildingSelectEl.value = buildingId;
    }
    updateLandlordBranding();
});
function getHouseSheetBuildingId() {
    const selected = String(state.selectedResidentsBuildingId || "").trim();
    return selected && selected !== "all" && state.buildings.some((item) => item.id === selected)
        ? selected
        : getFocusedBuildingId();
}
const houseSheetApi = (path, init) => requestJson(path, init
    ? {
        method: init.method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(init.body)
    }
    : { cache: "no-store" });
async function exportHouseSheet() {
    const buildingId = getHouseSheetBuildingId();
    if (!buildingId) {
        showError("Add a building first.");
        return;
    }
    const payload = await requestJson(`/api/landlord/buildings/${encodeURIComponent(buildingId)}/utility-registry`, { cache: "no-store" });
    const buildingName = getBuildingDisplayNameById(buildingId, buildingId);
    const bytes = buildXlsx(buildingName, houseSheetTable(houseSheetRowsFromRegistry(Array.isArray(payload?.data) ? payload.data : [])));
    const url = URL.createObjectURL(new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${buildingName.replace(/[^\w -]+/g, "").trim() || "houses"} houses.xlsx`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importHouseSheet(file) {
    const buildingId = getHouseSheetBuildingId();
    if (!buildingId) {
        showError("Add a building first.");
        return;
    }
    const table = await readSpreadsheet(new Uint8Array(await file.arrayBuffer()), file.name);
    const { rows, errors } = parseHouseSheet(table);
    if (rows.length === 0) {
        showError(errors[0] || "No houses found in this file.");
        return;
    }
    const tenantMode = "direct";
    const plan = await prepareHouseSheetImport(houseSheetApi, buildingId, rows, tenantMode);
    const changes = describeHouseSheetPlan(plan);
    const skipped = [...errors, ...plan.skipped];
    const skippedText = skipped.length
        ? `\n\nSkipped:\n${skipped.slice(0, 8).join("\n")}${skipped.length > 8 ? `\n…and ${skipped.length - 8} more` : ""}`
        : "";
    if (changes.length === 0) {
        showError(`Nothing to change in ${getBuildingDisplayNameById(buildingId, buildingId)}.${skippedText}`);
        return;
    }
    if (!window.confirm(`${getBuildingDisplayNameById(buildingId, buildingId)}\n\n${changes.join("\n")}${skippedText}`)) {
        return;
    }
    setStatus("Importing...");
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const result = await applyHouseSheetImport(houseSheetApi, buildingId, plan, tenantMode, today);
    await Promise.all([loadBuildings(), loadApplications()]);
    await Promise.all([loadRegistryRows(), loadResidents()]);
    if (result.failed.length) {
        showError(`${result.failed.slice(0, 8).join("\n")}${result.failed.length > 8 ? `\n…and ${result.failed.length - 8} more` : ""}`);
    }
    setStatus(result.done.length ? `Imported: ${result.done.join(", ")}.` : "Nothing imported.");
}
houseSheetExportBtnEl?.addEventListener("click", () => {
    clearError();
    void exportHouseSheet().catch((error) => {
        handleLandlordError(error, "Unable to export houses.");
    });
});
houseSheetImportBtnEl?.addEventListener("click", () => {
    if (isCaretakerRole()) {
        showError("House manager accounts cannot import houses.");
        return;
    }
    if (houseSheetFileEl instanceof HTMLInputElement) {
        houseSheetFileEl.value = "";
        houseSheetFileEl.click();
    }
});
houseSheetFileEl?.addEventListener("change", () => {
    const file = houseSheetFileEl instanceof HTMLInputElement ? houseSheetFileEl.files?.[0] : null;
    if (!file) {
        return;
    }
    clearError();
    if (houseSheetImportBtnEl instanceof HTMLButtonElement) {
        houseSheetImportBtnEl.disabled = true;
    }
    void importHouseSheet(file)
        .catch((error) => {
        handleLandlordError(error, "Unable to import this file.");
    })
        .finally(() => {
        if (houseSheetImportBtnEl instanceof HTMLButtonElement) {
            houseSheetImportBtnEl.disabled = false;
        }
    });
});
function openHouseActions(buildingId, houseNumber) {
    const normalizedBuildingId = String(buildingId || "").trim();
    const normalizedHouseNumber = normalizeHouse(houseNumber);
    if (!houseActionsView || !normalizedBuildingId || !normalizedHouseNumber) {
        return;
    }
    houseActionsTarget = { buildingId: normalizedBuildingId, houseNumber: normalizedHouseNumber };
    if (houseActionsTitleEl instanceof HTMLElement) {
        houseActionsTitleEl.textContent =
            state.buildings.length > 1
                ? `${getBuildingDisplayNameById(normalizedBuildingId, normalizedBuildingId)} · ${normalizedHouseNumber}`
                : `House ${normalizedHouseNumber}`;
    }
    houseActionsModalEl?.classList.remove("hidden");
    houseActionsBackdropEl?.classList.remove("hidden");
    void houseActionsView.open(normalizedHouseNumber).catch((error) => {
        handleLandlordError(error, "Unable to load this house.");
    });
}
function closeHouseActions() {
    houseActionsModalEl?.classList.add("hidden");
    houseActionsBackdropEl?.classList.add("hidden");
}
overviewCollectionsBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
        return;
    }
    const row = target.closest("tr[data-house-number]");
    if (!(row instanceof HTMLElement)) {
        return;
    }
    openHouseActions(row.dataset.buildingId, row.dataset.houseNumber);
});
closeHouseActionsBtnEl?.addEventListener("click", closeHouseActions);
houseActionsBackdropEl?.addEventListener("click", closeHouseActions);
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !houseActionsModalEl?.classList.contains("hidden")) {
        closeHouseActions();
    }
});
houseActionsOpenPageBtnEl?.addEventListener("click", () => {
    closeHouseActions();
    openRoomAccountPage(houseActionsTarget.buildingId, houseActionsTarget.houseNumber);
});
document.querySelectorAll(".lh-more-menu").forEach((menu) => {
    menu.addEventListener("click", (event) => {
        if (event.target instanceof HTMLElement && event.target.closest(".lh-more-menu-list button")) {
            menu.removeAttribute("open");
        }
    });
});
document.addEventListener("click", (event) => {
    document.querySelectorAll(".lh-more-menu[open]").forEach((menu) => {
        if (!(event.target instanceof Node) || !menu.contains(event.target)) {
            menu.removeAttribute("open");
        }
    });
});
function measureLedgerDock() {
    if (!(roomLedgerSectionEl instanceof HTMLElement) || roomLedgerSectionEl.offsetParent === null) {
        return;
    }
    let dockTop = 0;
    document.querySelectorAll(".lh-topbar, .lh-sidebar").forEach((element) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if ((style.position === "sticky" || style.position === "fixed") &&
            rect.width >= window.innerWidth * 0.5) {
            dockTop = Math.max(dockTop, (Number.parseFloat(style.top) || 0) + rect.height);
        }
    });
    const rect = roomLedgerSectionEl.getBoundingClientRect();
    const below = document.documentElement.scrollHeight - (rect.bottom + window.scrollY);
    roomLedgerSectionEl.style.setProperty("--ledger-dock-top", `${Math.round(dockTop)}px`);
    roomLedgerSectionEl.style.setProperty("--ledger-below", `${Math.max(0, Math.round(below))}px`);
    syncLedgerDocked();
}
function syncLedgerDocked() {
    if (!(roomLedgerSectionEl instanceof HTMLElement)) {
        return;
    }
    const dockTop = Number.parseFloat(roomLedgerSectionEl.style.getPropertyValue("--ledger-dock-top")) || 0;
    const top = roomLedgerSectionEl.getBoundingClientRect().top;
    roomLedgerSectionEl.classList.toggle("is-docked", roomLedgerSectionEl.offsetParent !== null && top <= dockTop + 4);
}
window.addEventListener("scroll", syncLedgerDocked, { passive: true });
window.addEventListener("resize", measureLedgerDock);
if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => measureLedgerDock()).observe(document.body);
}
refreshResidentsBtnEl?.addEventListener("click", () => {
    void loadResidents().catch((error) => {
        handleLandlordError(error, "Unable to refresh residents.");
    });
});
refreshPaymentAccessBtnEl.addEventListener("click", () => {
    void loadPaymentAccess().catch((error) => {
        handleLandlordError(error, "Unable to refresh payment access settings.");
    });
});
refreshPaymentProfilesBtnEl?.addEventListener("click", () => {
    void loadPaymentProfiles().catch((error) => {
        handleLandlordError(error, "Unable to refresh payment routing settings.");
    });
});
refreshPaymentInstructionsBtnEl?.addEventListener("click", () => {
    void loadPaymentInstructions().catch((error) => {
        handleLandlordError(error, "Unable to refresh payment instructions.");
    });
});
settingsBuildingSelectEl?.addEventListener("change", () => {
    const buildingId = getSelectedSettingsBuildingId();
    state.selectedRegistryBuildingId = buildingId;
    renderSettingsPanel();
    void loadBuildingDefaults(buildingId);
});
refreshSettingsViewBtnEl?.addEventListener("click", () => {
    renderSettingsPanel();
    void Promise.all([
        loadPaymentAccess(),
        loadPaymentProfiles(),
        loadPaymentInstructions(),
        loadBuildings(),
        loadBuildingDefaults(getSelectedSettingsBuildingId())
    ]).catch((error) => {
        handleLandlordError(error, "Unable to refresh workspace settings.");
    });
});
settingsClearCacheBtnEl?.addEventListener("click", handleSettingsClearCacheClick);
settingsClearDataBtnEl?.addEventListener("click", () => {
    const buildingId = getSelectedSettingsBuildingId();
    if (!buildingId) {
        showError("Select a building first.");
        return;
    }
    handleDeleteBuildingClick(settingsClearDataBtnEl, buildingId, getBuildingDisplayNameById(buildingId, buildingId));
});
refreshPaymentsBtnEl.addEventListener("click", () => {
    void loadPayments().catch((error) => {
        handleLandlordError(error, "Unable to refresh payments.");
    });
});
refreshCollectionsReportBtnEl?.addEventListener("click", () => {
    void loadCollectionsReport().catch((error) => {
        handleLandlordError(error, "Unable to refresh the collections report.");
    });
});
collectionsReportBuildingEl?.addEventListener("change", () => {
    void loadCollectionsReport().catch((error) => {
        handleLandlordError(error, "Unable to load the collections report.");
    });
});
function syncAgentDisbursementFields() {
    const isExpense = agentDisbursementKindEl instanceof HTMLSelectElement && agentDisbursementKindEl.value === "expense";
    const fields = agentDisbursementFormEl?.querySelector("[data-agent-disbursement-expense-fields]");
    if (fields)
        fields.hidden = !isExpense;
    if (agentDisbursementCategoryEl instanceof HTMLSelectElement)
        agentDisbursementCategoryEl.required = isExpense;
    if (agentDisbursementTitleEl instanceof HTMLInputElement)
        agentDisbursementTitleEl.required = isExpense;
}
function syncAgentAdvanceSettlementFields() {
    const isSpent = agentAdvanceSettlementKindEl instanceof HTMLSelectElement && agentAdvanceSettlementKindEl.value === "spent";
    const fields = agentAdvanceSettlementFormEl?.querySelector("[data-agent-advance-expense-fields]");
    if (fields)
        fields.hidden = !isSpent;
    if (agentAdvanceSettlementCategoryEl instanceof HTMLSelectElement)
        agentAdvanceSettlementCategoryEl.required = isSpent;
    if (agentAdvanceSettlementTitleEl instanceof HTMLInputElement)
        agentAdvanceSettlementTitleEl.required = isSpent;
}
agentDisbursementKindEl?.addEventListener("change", syncAgentDisbursementFields);
agentAdvanceSettlementKindEl?.addEventListener("change", syncAgentAdvanceSettlementFields);
syncAgentDisbursementFields();
syncAgentAdvanceSettlementFields();
agentDisbursementFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (agentDisbursementSubmitting)
        return;
    const buildingId = String(performanceBuildingEl instanceof HTMLSelectElement ? performanceBuildingEl.value : "").trim();
    const agentName = String(agentDisbursementNameEl instanceof HTMLInputElement ? agentDisbursementNameEl.value : "").trim();
    const amountKsh = Number(agentDisbursementAmountEl instanceof HTMLInputElement ? agentDisbursementAmountEl.value : NaN);
    const kind = String(agentDisbursementKindEl instanceof HTMLSelectElement ? agentDisbursementKindEl.value : "");
    const category = String(agentDisbursementCategoryEl instanceof HTMLSelectElement ? agentDisbursementCategoryEl.value : "");
    const title = String(agentDisbursementTitleEl instanceof HTMLInputElement ? agentDisbursementTitleEl.value : "").trim();
    if (!buildingId || !agentName || !Number.isFinite(amountKsh) || amountKsh <= 0) {
        showError("Choose a building and agent, and enter a valid amount.");
        return;
    }
    if (kind === "expense" && (!category || title.length < 3)) {
        showError("Choose an expense category and say what the money was for.");
        return;
    }
    const payload = {
        buildingId,
        agentName,
        kind,
        amountKsh,
        category: kind === "expense" ? category : undefined,
        title: kind === "expense" ? title : undefined,
        paidAt: toIsoFromDateTimeLocal(agentDisbursementDateEl instanceof HTMLInputElement ? agentDisbursementDateEl.value : "") || undefined,
        reference: String(agentDisbursementReferenceEl instanceof HTMLInputElement ? agentDisbursementReferenceEl.value : "").trim() || undefined,
        note: String(agentDisbursementNoteEl instanceof HTMLInputElement ? agentDisbursementNoteEl.value : "").trim() || undefined
    };
    const serializedPayload = JSON.stringify(payload);
    if (serializedPayload !== agentDisbursementLastPayload) {
        agentDisbursementSubmissionId = crypto.randomUUID();
        agentDisbursementLastPayload = serializedPayload;
    }
    const submitButton = agentDisbursementFormEl.querySelector('button[type="submit"]');
    agentDisbursementSubmitting = true;
    if (submitButton instanceof HTMLButtonElement)
        submitButton.disabled = true;
    void (async () => {
        let recorded = false;
        try {
            await requestJson("/api/landlord/agent-disbursements", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ...payload, submissionId: agentDisbursementSubmissionId })
            });
            agentDisbursementFormEl.reset();
            agentDisbursementSubmissionId = "";
            agentDisbursementLastPayload = "";
            syncAgentDisbursementFields();
            setStatus(kind === "advance" ? "Agent advance recorded." : "Agent expense recorded.");
            recorded = true;
        }
        catch (error) {
            handleLandlordError(error, "Unable to record the amount sent to the agent.");
        }
        finally {
            agentDisbursementSubmitting = false;
            if (submitButton instanceof HTMLButtonElement)
                submitButton.disabled = false;
        }
        if (recorded) {
            await loadBuildingPerformance().catch((error) => handleLandlordError(error, "The agent payment was recorded, but performance could not be refreshed."));
        }
    })();
});
agentAdvanceSettlementFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (agentAdvanceSettlementSubmitting)
        return;
    const advanceId = String(agentAdvanceSelectEl instanceof HTMLSelectElement ? agentAdvanceSelectEl.value : "").trim();
    const kind = String(agentAdvanceSettlementKindEl instanceof HTMLSelectElement ? agentAdvanceSettlementKindEl.value : "");
    const amountKsh = Number(agentAdvanceSettlementAmountEl instanceof HTMLInputElement ? agentAdvanceSettlementAmountEl.value : NaN);
    const category = String(agentAdvanceSettlementCategoryEl instanceof HTMLSelectElement ? agentAdvanceSettlementCategoryEl.value : "");
    const title = String(agentAdvanceSettlementTitleEl instanceof HTMLInputElement ? agentAdvanceSettlementTitleEl.value : "").trim();
    if (!advanceId || !Number.isFinite(amountKsh) || amountKsh <= 0) {
        showError("Select an open advance and enter a valid amount.");
        return;
    }
    if (kind === "spent" && (!category || title.length < 3)) {
        showError("Choose an expense category and say what the advance was spent on.");
        return;
    }
    const payload = {
        kind,
        amountKsh,
        category: kind === "spent" ? category : undefined,
        title: kind === "spent" ? title : undefined,
        payeeName: kind === "spent" ? String(agentAdvanceSettlementPayeeEl instanceof HTMLInputElement ? agentAdvanceSettlementPayeeEl.value : "").trim() || undefined : undefined,
        paidAt: toIsoFromDateTimeLocal(agentAdvanceSettlementDateEl instanceof HTMLInputElement ? agentAdvanceSettlementDateEl.value : "") || undefined,
        reference: String(agentAdvanceSettlementReferenceEl instanceof HTMLInputElement ? agentAdvanceSettlementReferenceEl.value : "").trim() || undefined,
        note: String(agentAdvanceSettlementNoteEl instanceof HTMLInputElement ? agentAdvanceSettlementNoteEl.value : "").trim() || undefined
    };
    const serializedPayload = JSON.stringify({ advanceId, ...payload });
    if (serializedPayload !== agentAdvanceSettlementLastPayload) {
        agentAdvanceSettlementSubmissionId = crypto.randomUUID();
        agentAdvanceSettlementLastPayload = serializedPayload;
    }
    const submitButton = agentAdvanceSettlementFormEl.querySelector('button[type="submit"]');
    agentAdvanceSettlementSubmitting = true;
    if (submitButton instanceof HTMLButtonElement)
        submitButton.disabled = true;
    void (async () => {
        let recorded = false;
        try {
            await requestJson(`/api/landlord/agent-advances/${encodeURIComponent(advanceId)}/settlements`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ...payload, submissionId: agentAdvanceSettlementSubmissionId })
            });
            agentAdvanceSettlementFormEl.reset();
            agentAdvanceSettlementSubmissionId = "";
            agentAdvanceSettlementLastPayload = "";
            syncAgentAdvanceSettlementFields();
            setStatus(kind === "returned" ? "Returned agent advance recorded." : "Agent advance expense recorded.");
            recorded = true;
        }
        catch (error) {
            handleLandlordError(error, "Unable to reconcile the agent advance.");
        }
        finally {
            agentAdvanceSettlementSubmitting = false;
            if (submitButton instanceof HTMLButtonElement)
                submitButton.disabled = false;
        }
        if (recorded) {
            await loadBuildingPerformance().catch((error) => handleLandlordError(error, "The advance settlement was recorded, but performance could not be refreshed."));
        }
    })();
});
agentRemittanceFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (agentRemittanceSubmitting)
        return;
    const buildingId = String(performanceBuildingEl instanceof HTMLSelectElement ? performanceBuildingEl.value : "").trim();
    const agentName = String(agentRemittanceNameEl instanceof HTMLInputElement ? agentRemittanceNameEl.value : "").trim();
    const amountKsh = Number(agentRemittanceAmountEl instanceof HTMLInputElement ? agentRemittanceAmountEl.value : NaN);
    if (!buildingId || !agentName || !Number.isFinite(amountKsh) || amountKsh <= 0) {
        showError("Choose a building, agent, and a valid remittance amount.");
        return;
    }
    const payload = {
        buildingId, agentName, amountKsh,
        paidAt: toIsoFromDateTimeLocal(agentRemittanceDateEl instanceof HTMLInputElement ? agentRemittanceDateEl.value : "") || undefined,
        reference: String(agentRemittanceReferenceEl instanceof HTMLInputElement ? agentRemittanceReferenceEl.value : "").trim() || undefined,
        note: String(agentRemittanceNoteEl instanceof HTMLInputElement ? agentRemittanceNoteEl.value : "").trim() || undefined
    };
    const serializedPayload = JSON.stringify(payload);
    if (serializedPayload !== agentRemittanceLastPayload) {
        agentRemittanceSubmissionId = crypto.randomUUID();
        agentRemittanceLastPayload = serializedPayload;
    }
    const submitButton = agentRemittanceFormEl.querySelector('button[type="submit"]');
    agentRemittanceSubmitting = true;
    if (submitButton instanceof HTMLButtonElement)
        submitButton.disabled = true;
    void (async () => {
        let recorded = false;
        try {
            await requestJson("/api/landlord/agent-remittances", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ...payload, submissionId: agentRemittanceSubmissionId })
            });
            agentRemittanceFormEl.reset();
            agentRemittanceSubmissionId = "";
            agentRemittanceLastPayload = "";
            setStatus("Agent remittance recorded.");
            recorded = true;
        }
        catch (error) {
            handleLandlordError(error, "Unable to record agent remittance.");
        }
        finally {
            agentRemittanceSubmitting = false;
            if (submitButton instanceof HTMLButtonElement)
                submitButton.disabled = false;
        }
        if (recorded) {
            await loadBuildingPerformance().catch((error) => handleLandlordError(error, "Remittance was recorded, but performance could not be refreshed."));
        }
    })();
});
performanceBuildingEl?.addEventListener("change", () => { void loadBuildingPerformance().catch((error) => handleLandlordError(error, "Unable to load building performance.")); });
performanceMonthEl?.addEventListener("change", () => { void loadBuildingPerformance().catch((error) => handleLandlordError(error, "Unable to load building performance.")); });
exportBuildingPerformanceBtnEl?.addEventListener("click", () => {
    if (!(exportBuildingPerformanceBtnEl instanceof HTMLButtonElement))
        return;
    exportBuildingPerformanceBtnEl.disabled = true;
    void downloadBuildingPerformanceCsv()
        .then(() => setStatus("Performance CSV exported."))
        .catch((error) => handleLandlordError(error, "Unable to export performance."))
        .finally(() => { exportBuildingPerformanceBtnEl.disabled = false; });
});
printBuildingPerformanceBtnEl?.addEventListener("click", printBuildingPerformanceReport);
collectionsReportFromEl?.addEventListener("change", renderCollectionsReport);
collectionsReportToEl?.addEventListener("change", renderCollectionsReport);
exportCollectionsReportBtnEl?.addEventListener("click", exportCollectionsReportCsv);
refreshPaymentCorrectionsBtnEl?.addEventListener("click", () => {
    void loadPaymentCorrections().catch((error) => {
        handleLandlordError(error, "Unable to refresh payment corrections.");
    });
});
paymentCorrectionBuildingSelectEl?.addEventListener("change", () => {
    state.selectedPaymentCorrectionBuildingId = String(paymentCorrectionBuildingSelectEl.value || "all");
    renderPaymentCorrections();
    renderKeyedPrices();
});
paymentCorrectionHouseEl?.addEventListener("input", () => {
    renderPaymentCorrections();
    renderKeyedPrices();
});
paymentCorrectionUtilityTypeEl?.addEventListener("change", () => {
    renderPaymentCorrections();
});
[correctionRentPaymentsBodyEl, correctionUtilityPaymentsBodyEl, utilityPaymentsBodyEl].forEach((bodyEl) => {
    bodyEl?.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
            return;
        }
        const button = target.closest("button[data-action$='-payment']");
        if (!(button instanceof HTMLButtonElement)) {
            return;
        }
        void handleCorrectionPaymentAction(button);
    });
});
billingHoldCorrectionFormEl?.addEventListener("submit", (event) => {
    void submitBillingHoldCorrection(event);
});
refreshOverviewDashboardBtnEl?.addEventListener("click", () => {
    void Promise.all([
        loadRentStatus(),
        loadResidents(),
        loadBills(),
        loadPayments(),
        loadApplications(),
        loadLandlordTickets()
    ]).catch((error) => {
        handleLandlordError(error, "Unable to refresh dashboard.");
    });
});
refreshExpendituresBtnEl?.addEventListener("click", () => {
    void loadExpenditures().catch((error) => {
        handleLandlordError(error, "Unable to refresh expenditure log.");
    });
});
refreshMoveOutSettlementsBtnEl?.addEventListener("click", () => {
    void loadMoveOutSettlements().catch((error) => {
        handleLandlordError(error, "Unable to refresh move-out settlement report.");
    });
});
moveOutSettlementsBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (target.dataset.action === "collect-resident-debt") {
        handleCollectResidentDebtClick(target, String(target.dataset.settlementId || "").trim(), String(target.dataset.residentName || "Resident").trim(), Number(target.dataset.amountKsh ?? 0));
        return;
    }
    if (target.dataset.action === "record-deposit-refund") {
        handleRecordDepositRefundClick(target, String(target.dataset.settlementId || "").trim(), String(target.dataset.residentName || "Resident").trim(), Number(target.dataset.amountKsh ?? 0));
    }
});
expendituresBodyEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
        return;
    }
    if (target.dataset.action !== "delete-expenditure") {
        return;
    }
    handleDeleteExpenditureClick(target, String(target.dataset.expenditureId || "").trim(), String(target.dataset.title || "").trim());
});
performanceRemittancesEl?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement) || target.dataset.action !== "delete-agent-remittance") {
        return;
    }
    handleDeleteAgentRemittanceClick(target, String(target.dataset.remittanceId || "").trim(), String(target.dataset.agentName || "").trim(), Number(target.dataset.amountKsh), String(target.dataset.paidAt || "").trim());
});
expenditureMonthEl?.addEventListener("change", () => {
    void loadExpenditures().catch((error) => handleLandlordError(error, "Unable to load expenditure for that month."));
});
document.getElementById("expenditure-search")?.addEventListener("input", () => {
    renderExpenditures(state.expenditures);
});
expenditureHouseNumberEl?.addEventListener("input", syncExpenditureChargeability);
expenditureCategoryEl?.addEventListener("change", syncExpenditureChargeability);
syncExpenditureChargeability();
expenditureFormEl?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();
    const buildingId = getSelectedUtilityBuildingId();
    const houseNumber = normalizeHouse(expenditureHouseNumberEl?.value || "");
    const category = String(expenditureCategoryEl?.value || "maintenance").trim();
    const title = String(expenditureTitleEl?.value || "").trim();
    const amountKsh = Number(expenditureAmountEl?.value ?? Number.NaN);
    const note = String(expenditureNoteEl?.value || "").trim() || undefined;
    const chargeableToResident = expenditureChargeableEl instanceof HTMLInputElement
        ? expenditureChargeableEl.checked
        : false;
    if (!buildingId) {
        showError("Select a building first.");
        return;
    }
    if (!title) {
        showError("Expenditure title is required.");
        return;
    }
    if (!Number.isFinite(amountKsh) || amountKsh <= 0) {
        showError("Enter a valid expenditure amount.");
        return;
    }
    const buildingWideExpense = ["common_water", "common_electricity", "security_lighting", "shared_services"].includes(category);
    if (chargeableToResident && buildingWideExpense) {
        showError("Shared building expenses cannot be assigned to one resident.");
        return;
    }
    if (chargeableToResident && !houseNumber) {
        showError("Select a house before making this expense recoverable from a resident.");
        return;
    }
    if (expenditureSubmitBtnEl instanceof HTMLButtonElement) {
        expenditureSubmitBtnEl.disabled = true;
    }
    void (async () => {
        try {
            await requestJson("/api/landlord/expenditures", {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    buildingId,
                    houseNumber: houseNumber || undefined,
                    category,
                    title,
                    amountKsh,
                    paidAt: toIsoFromDateTimeLocal(expenditurePaidAtEl?.value) || undefined,
                    payeeName: String(expenditurePayeeEl?.value ?? "").trim() || undefined,
                    chargeableToResident,
                    note
                })
            });
            if (expenditureHouseNumberEl instanceof HTMLInputElement) {
                expenditureHouseNumberEl.value = "";
            }
            if (expenditureAmountEl instanceof HTMLInputElement) {
                expenditureAmountEl.value = "";
            }
            if (expenditureTitleEl instanceof HTMLInputElement) {
                expenditureTitleEl.value = "";
            }
            if (expenditureNoteEl instanceof HTMLTextAreaElement) {
                expenditureNoteEl.value = "";
            }
            if (expenditurePaidAtEl instanceof HTMLInputElement)
                expenditurePaidAtEl.value = "";
            if (expenditurePayeeEl instanceof HTMLInputElement)
                expenditurePayeeEl.value = "";
            if (expenditureChargeableEl instanceof HTMLInputElement) {
                expenditureChargeableEl.checked = false;
            }
            setStatus(`Expenditure recorded for ${buildingId}.`);
            await loadExpenditures();
        }
        catch (error) {
            handleLandlordError(error, "Failed to record expenditure.");
        }
        finally {
            if (expenditureSubmitBtnEl instanceof HTMLButtonElement) {
                expenditureSubmitBtnEl.disabled = false;
            }
        }
    })();
});
closeMoveOutSettlementBtnEl?.addEventListener("click", () => {
    closeMoveOutSettlementModal();
});
moveOutSettlementBackdropEl?.addEventListener("click", () => {
    closeMoveOutSettlementModal();
});
moveOutSettlementFormEl?.addEventListener("change", (event) => {
    if (event.target instanceof HTMLInputElement &&
        event.target.name === "moveOutSettlementAction") {
        updateMoveOutSettlementHelp();
    }
});
moveOutSettlementFormEl?.addEventListener("submit", (event) => {
    void submitMoveOutSettlement(event);
});
landlordNotificationsBtnEl?.addEventListener("click", () => {
    state.ownerNotificationsOpen = !state.ownerNotificationsOpen;
    renderOwnerNotifications();
    if (state.ownerNotificationsOpen) {
        void loadOwnerNotifications().catch((error) => {
            handleLandlordError(error, "Unable to refresh owner alerts.");
        });
    }
});
landlordNotificationsRefreshBtnEl?.addEventListener("click", () => {
    void loadOwnerNotifications().catch((error) => {
        handleLandlordError(error, "Unable to refresh owner alerts.");
    });
});
landlordNotificationsReadBtnEl?.addEventListener("click", () => {
    void markOwnerNotificationsRead().catch((error) => {
        handleLandlordError(error, "Unable to mark owner alerts as read.");
    });
});
messageRecipientScopeEl?.addEventListener("change", () => {
    updateMessageCenterRecipientFields();
    renderMessageCenter();
});
messageTemplateSelectEl?.addEventListener("change", applyMessageTemplate);
messageHouseNumberEl?.addEventListener("input", updateMessageCenterRecipientFields);
messagePhoneNumberEl?.addEventListener("input", updateMessageCenterRecipientFields);
messageBuildingSelectEl?.addEventListener("change", () => {
    state.selectedMessageBuildingId = String(messageBuildingSelectEl.value || "").trim();
    updateMessageCenterRecipientFields();
    void loadMessageCenter().catch((error) => {
        handleLandlordError(error, "Unable to refresh messages.");
    });
});
messageBodyEl?.addEventListener("input", () => {
    updateMessageCharacterCount();
});
messageTitleEl?.addEventListener("input", () => {
    updateMessageCharacterCount();
});
messageCenterFormEl?.addEventListener("submit", (event) => {
    void submitMessageCenter(event);
});
messageDraftBtnEl?.addEventListener("click", () => {
    void saveMessageDraft();
});
messageDraftCancelBtnEl?.addEventListener("click", cancelMessageDraftEdit);
messagesBodyEl?.addEventListener("click", handleMessageDraftAction);
messageRulesFormEl?.addEventListener("submit", (event) => {
    void saveAutomaticMessageRules(event);
});
refreshMessagesBtnEl?.addEventListener("click", () => {
    void loadMessageCenter().catch((error) => {
        handleLandlordError(error, "Unable to refresh messages.");
    });
});
landlordPushAlertsBtnEl?.addEventListener("click", () => {
    void enableLandlordPushAlerts();
});
refreshAllBtnEl.addEventListener("click", () => {
    void loadData();
});
landlordLogoutBtnEl.addEventListener("click", () => {
    void signOut();
});
const landlordMenuEl = document.querySelector(".lh-menu");
if (landlordMenuEl instanceof HTMLDetailsElement) {
    landlordMenuEl.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest(".lh-menu-panel :is(button, a)")) {
            landlordMenuEl.open = false;
        }
    });
    document.addEventListener("click", (event) => {
        if (landlordMenuEl.open && event.target instanceof Node && !landlordMenuEl.contains(event.target)) {
            landlordMenuEl.open = false;
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            landlordMenuEl.open = false;
        }
    });
}
void (async () => {
    const requestedView = new URLSearchParams(window.location.search).get("view");
    if (requestedView) {
        state.activeLandlordView = requestedView;
    }
    applyRoomsWorkspaceLayout();
    setActiveLandlordView(state.activeLandlordView, { skipLoad: true });
    try {
        renderGeneratedHousePreview(buildGeneratedHouseNumbers());
    }
    catch (_error) {
        renderGeneratedHousePreview([]);
    }
    const buildingSetup = await loadBuildingSetupStatus();
    if (buildingSetup?.needed) {
        startBuildingSetup(buildingSetup);
        return;
    }
    state.buildingSetupOwner = Boolean(buildingSetup?.owner);
    state.buildingSetupSmsHeld = Boolean(buildingSetup?.smsHeld);
    await loadData();
    if (state.activeLandlordView === "settings") {
        syncSettingsBuildingOptions();
    }
    if (state.activeLandlordView === "balances") {
        void balancesView.load().catch((error) => {
            handleLandlordError(error, "Unable to load balances.");
        });
    }
    if (state.activeLandlordView === "meters") {
        void loadMetersView().catch((error) => {
            handleLandlordError(error, "Unable to load meters.");
        });
    }
    applyRoomsWorkspaceLayout();
    try {
        await openRentSetupDeepLinkIfRequested();
    }
    catch (error) {
        handleLandlordError(error, "Unable to open rent setup sheet.");
    }
    void syncLandlordPushState({ subscribeIfAllowed: true });
    window.setInterval(() => {
        void refreshPendingApplicationsIndicator().catch(() => {
        });
    }, APPLICATION_REFRESH_INTERVAL_MS);
})();
document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action="record-agreement-witness"]') : null;
    if (!target)
        return;
    const confirmed = window.confirm("Did the resident review and acknowledge the saved agreement in person?");
    if (!confirmed)
        return;
    const note = window.prompt("Witness note (optional):") ?? "";
    void requestJson(`/api/landlord/buildings/${encodeURIComponent(target.dataset.buildingId || "")}/houses/${encodeURIComponent(target.dataset.houseNumber || "")}/agreement/witness`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirmed: true, note }) })
        .then(async () => {
        const resident = state.selectedResident;
        if (resident)
            await loadResidentAgreement(resident);
        setStatus("In-person agreement acknowledgment recorded.");
    })
        .catch((error) => handleLandlordError(error, "Unable to record acknowledgment."));
});
document.addEventListener("submit", (event) => {
    const form = event.target instanceof HTMLFormElement && event.target.id === "resident-agreement-form" ? event.target : null;
    if (!form)
        return;
    event.preventDefault();
    const resident = state.selectedResident;
    if (!resident)
        return;
    const formData = new FormData(form);
    const read = (name) => String(formData.get(name) ?? "").trim();
    const optionalNumber = (name) => { const value = read(name); return value === "" ? undefined : Number(value); };
    const existingAgreement = state.selectedResidentAgreement?.agreement ?? {};
    const payload = {
        requestAcknowledgment: true,
        identityType: read("identityType") || undefined, identityNumber: read("identityNumber") || undefined,
        identityDocumentUrls: existingAgreement.identityDocumentUrls ?? [],
        occupationStatus: read("occupationStatus") || undefined, occupationLabel: read("occupationLabel") || undefined,
        organizationName: read("organizationName") || undefined, organizationLocation: read("organizationLocation") || undefined,
        studentRegistrationNumber: read("studentRegistrationNumber") || undefined, sponsorName: read("sponsorName") || undefined,
        sponsorPhone: read("sponsorPhone") || undefined, emergencyContactName: read("emergencyContactName") || undefined,
        emergencyContactPhone: read("emergencyContactPhone") || undefined, leaseStartDate: read("leaseStartDate") || undefined,
        leaseEndDate: read("leaseEndDate") || undefined, monthlyRentKsh: optionalNumber("monthlyRentKsh"),
        depositKsh: optionalNumber("depositKsh"), paymentDueDay: optionalNumber("paymentDueDay"), specialTerms: read("specialTerms") || undefined,
        depositPaidKsh: existingAgreement.depositPaidKsh
    };
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton)
        submitButton.disabled = true;
    void requestJson(buildResidentAgreementUrl(resident), { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
        .then(async () => { await loadResidentAgreement(resident); setStatus("Agreement saved. The resident has been asked to review and acknowledge these terms."); })
        .catch((error) => handleLandlordError(error, "Unable to save tenant agreement."))
        .finally(() => { if (submitButton)
        submitButton.disabled = false; });
});
