import "dotenv/config";
import { houseStandingReport, phoneVariants, type HouseStanding, type HouseStandingBlocker } from "./services/houseStanding.js";
import { balanceForRentMonth, owedRentMonths, rentMonthAtClose, rentMonthFigures, shiftMonth, type RentMonthFigures } from "./services/rentMonth.js";
import {
  depositAfterMove,
  oldHouseRentAfterMove,
  targetPaidThisMonth,
  validateMoveOptions,
  type MoveOptions
} from "./services/tenantMove.js";
import { agentCheckShortfalls, buildReportHouses, type AgentMonthCheck } from "./services/performanceReport.js";
import { rentSchedule, rentStage, withDueDay } from "./services/rentSchedule.js";
import {
  awayUsage,
  fullMonthsAway,
  isShortNotice,
  isValidDate,
  validateAbsenceRequest,
  type AbsenceNotice
} from "./services/houseAbsence.js";
import { houseBillingStatus, planHouseBillingChange, shiftBillingMonth as shiftHouseBillingMonth, type HouseBillingStatus } from "./services/houseBilling.js";
import cors from "cors";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import { ZodError } from "zod";
import type {
  LandlordAccessRequestStatus,
  TenantApplicationStatus,
  UserRole
} from "@prisma/client";
import {
  ensureCaptynWallet,
  isCaptynWalletConfigured,
  postProviderCollectionSettlement,
  upsertCaptynPayoutProfile
} from "./lib/captynWallet.js";
import { DarajaClient, formatDarajaMsisdn } from "./lib/mpesa/darajaClient.js";
import { BRAND_NAME, BRAND_SLUG, INTERNAL_EMAIL_DOMAIN } from "./lib/brand.js";
import {
  LEASE_DOCUMENT_MAX_BYTES,
  leaseDocumentFileName,
  looksLikePdf,
  readLeaseDocument
} from "./services/leaseDocument.js";
import { createRepositoryContext } from "./repositories/createRepositoryContext.js";
import {
  AdminAuthService,
  type AdminAuthPersistedState,
  type AdminRole
} from "./services/adminAuthService.js";
import { AppStateService } from "./services/appStateService.js";
import {
  METER_READING_REMIND_DAYS_BEFORE,
  getMeterReadingDueInfo
} from "./services/meterReadingSchedule.js";
import {
  RentLedgerService,
  formatRentPaymentReceipt,
  type RentLatePenaltyPolicy,
  type RentLedgerPersistedState
} from "./services/rentLedgerService.js";
import { getAgentAdvanceOutstandingKsh } from "./services/agentAdvanceAccounting.js";
import {
  UtilityBillingService,
  type CombinedUtilityChargeBuildingAmount,
  type CombinedUtilityChargeMonthlyAmount,
  type CombinedUtilityChargeRoomAmount,
  type UtilityBillingPersistedState,
  type UtilityPaymentAllocation
} from "./services/utilityBillingService.js";
import {
  OWNER_STAFF_LIMIT,
  UserAccountService
} from "./services/userAccountService.js";
import {
  UserSupportService,
  type UserSupportPersistedState
} from "./services/userSupportService.js";
import {
  OwnerNotificationService,
  type OwnerNotificationPersistedState
} from "./services/ownerNotificationService.js";
import {
  OutboundMessageService,
  type OutboundMessagePersistedState,
  type OutboundMessageRecord
} from "./services/outboundMessageService.js";
import {
  MessageDraftService,
  type MessageDraftPersistedState
} from "./services/messageDraftService.js";
import {
  AutomaticMessageRuleService,
  type AutomaticMessageRulePersistedState,
  type AutomaticMessageRuleRecord
} from "./services/automaticMessageRuleService.js";
import {
  createCaptynWifiIntegrationServiceFromEnv
} from "./services/captynWifiIntegrationService.js";
import { isBuildingSetupInProgress, readBuildingSetup } from "./services/buildingSetup.js";
import { formatHousePaymentReceipt, formatMonthlyStatus, formatMoveOutGoodbye, formatUtilityPaymentReceipt, type DueLine } from "./services/paymentReceipt.js";
import { memberDues, rentShares, type ShareMember } from "./services/houseShares.js";
import { LandlordSignupCodes } from "./services/landlordSignupCodes.js";
import {
  ALL_BUILDING_MODULES_ON,
  BUILDING_MODULE_OFF_MESSAGES,
  BuildingConfigurationService,
  type BuildingConfigurationRecord,
  type BuildingModuleKey,
  type BuildingModules,
  toBuildingModules,
  toPaymentAccessRecord
} from "./services/buildingConfigurationService.js";
import {
  PaymentAccessService,
  type PaymentAccessPersistedState
} from "./services/paymentAccessService.js";
import {
  PaymentProfileService,
  buildRentAccountReference,
  type PaymentProfilePersistedState
} from "./services/paymentProfileService.js";
import {
  PaymentInstructionService,
  type BuildingPaymentInstructionsRecord,
  type PaymentInstructionsPersistedState
} from "./services/paymentInstructionService.js";
import {
  NotificationDeliveryService,
  SmsNotificationService
} from "./services/notifications/index.js";
import {
  PushNotificationService,
  type PushSubscriptionPersistedState
} from "./services/pushNotificationService.js";
import {
  ResidentNotificationPreferenceService,
  type ResidentNotificationPreferencePersistedState
} from "./services/residentNotificationPreferenceService.js";
import {
  accountChangePasswordSchema,
  adminAccessCredentialUpdateSchema,
  adminLoginSchema,
  deleteResidentPushSubscriptionSchema,
  createRentPaymentSchema,
  residentPasswordSetupSchema,
  residentAccessCodeRequestSchema,
  residentAccessCodeVerifySchema,
  residentPhoneLoginSchema,
  residentChangePasswordSchema,
  residentPasswordRecoveryRequestSchema,
  residentPasswordRecoveryReviewSchema,
  accountPasswordRecoveryRequestSchema,
  accountPasswordRecoveryVerifySchema,
  initializeRentMpesaPaymentSchema,
  verifyRentMpesaPaymentSchema,
  initializeUtilityMpesaPaymentSchema,
  verifyUtilityMpesaPaymentSchema,
  recordAdminRentPaymentSchema,
  updateRentPaymentAllocationSchema,
  residentDebtCollectionSchema,
  depositRefundRecordSchema,
  createBuildingSchema,
  landlordSetupBuildingSchema,
  landlordSetupProgressSchema,
  landlordSignupCodeSchema,
  landlordSignupSchema,
  buildingMediaUpdateSchema,
  buildingDetailsUpdateSchema,
  deleteBuildingSchema,
  createIncidentSchema,
  createUserReportSchema,
  createVacancySnapshotSchema,
  billingMonthSchema,
  houseNumberQuerySchema,
  rentMpesaCallbackSchema,
  createUtilityBillSchema,
  type CreateUtilityBillInput,
  createLandlordAccessRequestSchema,
  recordUtilityPaymentSchema,
  mediaUploadSignatureRequestSchema,
  residentPushSubscriptionSchema,
  ownerNotificationReadSchema,
  landlordMessageSendSchema,
  landlordDirectTenantCreateSchema,
  landlordTenantAgreementDraftSaveSchema,
  landlordAutomaticMessageRulesUpdateSchema,
  updateResidentNotificationPreferencesSchema,
  upsertUtilityMeterSchema,
  utilityTypeSchema,
  caretakerAccessRequestStatusSchema,
  landlordAccessRequestStatusSchema,
  reviewCaretakerAccessRequestSchema,
  reviewLandlordAccessRequestSchema,
  landlordAddBuildingHousesSchema,
  landlordRemoveBuildingHouseSchema,
  landlordWriteOffRoomBalanceSchema,
  landlordRemoveBuildingUserSchema,
  adminRevokeLandlordSchema,
  adminAssignBuildingLandlordSchema,
  landlordBuildingConfigurationUpdateSchema,
  landlordPaymentAccessUpdateSchema,
  landlordPaymentProfileUpdateSchema,
  landlordPaymentInstructionsUpdateSchema,
  landlordExpenditureCreateSchema,
  landlordAgentRemittanceSchema,
  landlordAgentDisbursementSchema,
  landlordAgentAdvanceSettlementSchema,
  landlordUtilityBulkSubmissionAuditCreateSchema,
  landlordUtilityBulkSubmissionAuditFinalizeSchema,
  createRoomBillingHoldSchema,
  setHouseBillingSchema,
  OPEN_ENDED_BILLING_MONTH,
  cancelRoomBillingHoldSchema,
  landlordUtilityRegistryUpsertSchema,
  landlordMeterReadingsSaveSchema,
  landlordBalanceAdjustmentSchema,
  landlordAssignCaretakerSchema,
  caretakerAccessResolveSchema,
  caretakerPasswordSetupSchema,
  caretakerPhoneLoginSchema,
  landlordUpdateTicketStatusSchema,
  landlordMonthlyCombinedUtilityChargeSchema,
  resolveIncidentSchema,
  ticketStatusSchema,
  tenantResolveSchema,
  residentTenantProfileUpsertSchema,
  residentPaymentReportSchema,
  revokeWifiEntitlementSchema,
  ownerStaffCreateSchema,
  ownerStaffDisableSchema,
  landlordRentBulkSheetSchema,
  landlordRentSetupSheetSchema,
  upsertRentDueSchema,
  landlordDecisionSchema,
  landlordResidentPhoneUpdateSchema,
  landlordHousePaymentDayUpdateSchema,
  landlordMessageDraftUpdateSchema,
  tenantAgreementUpsertSchema,
  tenantApplicationSchema,
  type LandlordUtilityBulkSubmissionAuditCreateInput,
  type LandlordUtilityBulkSubmissionAuditFinalizeInput,
  userLoginSchema,
  userRegisterSchema
} from "./validation/schemas.js";

const port = Number(process.env.PORT ?? 4000);
const publicDir = path.resolve(process.cwd(), process.env.PUBLIC_DIR?.trim() || "public");
const uploadsDir = path.resolve(process.cwd(), process.env.UPLOADS_DIR?.trim() || "uploads");
const adminSessionCookieName = normalizeCookieName(
  process.env.ADMIN_SESSION_COOKIE_NAME,
  "captyn_housing_admin_session"
);
const userSessionCookieName = normalizeCookieName(
  process.env.USER_SESSION_COOKIE_NAME,
  "captyn_housing_user_session"
);
const TERMINAL_MPESA_FAILURE_CODES = new Set([1, 17, 26, 1032, 1037, 2001]);
const MPESA_VERIFY_RATE_WINDOW_MS = 60 * 1000;
const MPESA_VERIFY_RATE_MAX_PER_ID = 80;
const AUTH_ROUTE_RATE_WINDOW_MS = 10 * 60 * 1000;
const RESIDENT_ID_GRACE_PERIOD_HOURS = 48;
const RESIDENT_ID_GRACE_PERIOD_MS =
  RESIDENT_ID_GRACE_PERIOD_HOURS * 60 * 60 * 1000;
const HOUSING_DIAGNOSTIC_LOGS_ENABLED =
  process.env.HOUSING_DIAGNOSTIC_LOGS_ENABLED !== "false";
const LOCAL_MEDIA_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
const LOCAL_MEDIA_UPLOAD_EXTENSION_BY_TYPE = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"]
]);
const RESIDENT_BILLING_LOCKED_MESSAGE =
  "Payments and balances unlock after landlord verification.";
const PLATFORM_LANDLORD_GOVERNANCE_DISABLED = true;
const CAPTYN_HOUSING_WALLET_FEE_BPS = Math.max(
  0,
  Number.parseInt(process.env.CAPTYN_HOUSING_WALLET_FEE_BPS ?? "0", 10) || 0
);
const CAPTYN_HOUSING_WALLET_COLLECTION_ACCOUNT_CODE =
  process.env.CAPTYN_HOUSING_WALLET_COLLECTION_ACCOUNT_CODE?.trim() || undefined;

function logHousingEvent(event: string, details?: Record<string, unknown>) {
  if (!HOUSING_DIAGNOSTIC_LOGS_ENABLED) {
    return;
  }

  if (!details || Object.keys(details).length === 0) {
    console.log(`[housing-api] ${event}`);
    return;
  }

  console.log(`[housing-api] ${event}`, details);
}

function isPlatformLandlordGovernanceDisabled(): boolean {
  return PLATFORM_LANDLORD_GOVERNANCE_DISABLED;
}

function normalizeUploadFolderSegment(value: string | undefined, fallback: string): string {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

interface MultipartFileLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  readonly name?: string;
  readonly size?: number;
  readonly type?: string;
}

function isMultipartFileLike(value: unknown): value is MultipartFileLike {
  return Boolean(
    value &&
      typeof value === "object" &&
      "arrayBuffer" in value &&
      typeof (value as { arrayBuffer?: unknown }).arrayBuffer === "function"
  );
}

function resolveMediaUploadExtension(fileName: string | undefined, mimeType: string | undefined) {
  const normalizedType = String(mimeType ?? "")
    .trim()
    .toLowerCase();
  const mapped = LOCAL_MEDIA_UPLOAD_EXTENSION_BY_TYPE.get(normalizedType);
  if (mapped) {
    return mapped;
  }

  const extension = path.extname(String(fileName ?? ""))
    .trim()
    .toLowerCase()
    .replace(/^\./, "");
  return [...LOCAL_MEDIA_UPLOAD_EXTENSION_BY_TYPE.values()].includes(extension)
    ? extension
    : null;
}

const AUTH_ROUTE_RATE_MAX_PER_IP = 20;
const PASSWORD_RECOVERY_RATE_WINDOW_MS = 15 * 60 * 1000;
const PASSWORD_RECOVERY_RATE_MAX_PER_KEY = 3;
const ACCOUNT_PASSWORD_RECOVERY_RATE_WINDOW_MS = 15 * 60 * 1000;
const ACCOUNT_PASSWORD_RECOVERY_RATE_MAX_PER_KEY = 3;
const pushVapidPublicKey = String(process.env.PUSH_VAPID_PUBLIC_KEY ?? "").trim();
const pushVapidPrivateKey = String(
  process.env.PUSH_VAPID_PRIVATE_KEY ?? ""
).trim();
const pushVapidSubject = String(
  process.env.PUSH_VAPID_SUBJECT ?? "mailto:support@captyn.shop"
).trim();
const smsProvider = String(process.env.SMS_PROVIDER ?? "").trim();
const africasTalkingApiKey = String(process.env.AFRICASTALKING_API_KEY ?? "").trim();
const africasTalkingUsername = String(process.env.AFRICASTALKING_USERNAME ?? "").trim();
const africasTalkingSenderId = String(process.env.AFRICASTALKING_SENDER_ID ?? "").trim();
const talksasaApiToken = String(
  process.env.TALKSASA_API_TOKEN ?? process.env.TALKSASA_PROXY_API_KEY ?? ""
).trim();
const talksasaSenderId = String(process.env.TALKSASA_SENDER_ID ?? "").trim();
const talksasaBaseUrl = String(process.env.TALKSASA_BASE_URL ?? "").trim();
const talksasaSendPath = String(process.env.TALKSASA_SEND_PATH ?? "").trim();
const talksasaTimeoutMs = Number(process.env.TALKSASA_HTTP_TIMEOUT_MS ?? 12000);
// What one SMS part (160 plain characters) costs; unset shows only the part count.
const smsPricePerPartKsh = Number(process.env.SMS_PRICE_PER_PART_KSH ?? "") || null;
const notificationSweepToken = String(process.env.NOTIFICATION_SWEEP_TOKEN ?? "").trim();
const ADMIN_AUTH_STATE_KEY = "admin_auth_v1";
const RENT_LEDGER_STATE_KEY = "rent_ledger_v1";
const RENT_PAYMENT_ARRANGEMENTS_STATE_KEY = "rent_payment_arrangements_v1";
const HOUSE_ABSENCE_NOTICES_STATE_KEY = "house_absence_notices_v1";
const AGENT_MONTH_CHECKS_STATE_KEY = "agent_month_checks_v1";
// Audit actions that set a house's rent balance outright (see rentMonthAtClose).
const RENT_BALANCE_SET_AUDIT_ACTIONS = [
  "rent.profile.updated",
  "rent.profile.bulk_updated",
  "rent.room_default.updated",
  "rent.sheet.month_set",
  "rent.current_month_paid.updated",
  "rent.opening_arrears.recorded",
  "balance.adjusted",
  "balance.rent.adjusted",
  "resident.removed",
  "resident.moved_out_to_house",
  "resident.moved_in_from_house",
  "resident.record_ended"
];
const HOUSE_HELD_DEPOSITS_STATE_KEY = "house_held_deposits_v1";
const UTILITY_BILLING_STATE_KEY = "utility_billing_v1";
const UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY = "utility_bulk_submission_audit_v1";
const USER_SUPPORT_STATE_KEY = "user_support_v1";
const PAYMENT_ACCESS_STATE_KEY = "payment_access_v1";
const PAYMENT_PROFILE_STATE_KEY = "payment_profiles_v1";
const PAYMENT_INSTRUCTIONS_STATE_KEY = "payment_instructions_v1";
const CARETAKER_ACCESS_STATE_KEY = "caretaker_access_v1";
const BUILDING_EXPENDITURE_STATE_KEY = "building_expenditure_v1";
const RUNTIME_QUEUES_STATE_KEY = "runtime_queues_v1";
const PUSH_SUBSCRIPTIONS_STATE_KEY = "push_subscriptions_v1";
const RESIDENT_NOTIFICATION_PREFERENCES_STATE_KEY =
  "resident_notification_preferences_v1";
const OWNER_NOTIFICATIONS_STATE_KEY = "owner_notifications_v1";
const OUTBOUND_MESSAGES_STATE_KEY = "outbound_messages_v1";
const MESSAGE_DRAFTS_STATE_KEY = "outbound_message_drafts_v1";
const AUTOMATIC_MESSAGE_RULES_STATE_KEY = "automatic_message_rules_v1";
const LANDLORD_SMS_HOLDS_STATE_KEY = "landlord_sms_holds_v1";
const DEFAULT_ALLOWED_CORS_ORIGINS = ["https://housing.captyn.shop"];
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const COOKIE_PROTECTED_PATH_PREFIXES = ["/api/auth/", "/api/user/", "/api/landlord/", "/api/admin/"];
const AUTH_RATE_LIMITED_PATHS = new Set([
  "/api/auth/caretaker/resolve",
  "/api/auth/caretaker/setup-password",
  "/api/auth/caretaker/login-phone",
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/password-recovery/request",
  "/api/auth/password-recovery/verify",
  "/api/auth/resident/signup",
  "/api/auth/resident/login-phone",
  "/api/auth/resident/password-recovery/request",
  "/api/auth/resident/change-password",
  "/api/auth/account/change-password",
  "/api/auth/admin/login",
  "/api/auth/landlord/login",
  "/api/auth/landlord/signup/code",
  "/api/auth/landlord/signup"
]);

interface PendingRentStkRequest {
  buildingId: string;
  houseNumber: string;
  phoneNumber: string;
  amountKsh: number;
  billingMonth: string;
  initiatedAt: string;
  tenantUserId?: string;
  tenantName?: string;
  paymentProfileId?: string;
  paymentProfileName?: string;
  paymentAccountReference?: string;
  paymentShortCode?: string;
}

interface PendingUtilityStkRequest {
  utilityType: "water" | "electricity";
  buildingId: string;
  houseNumber: string;
  phoneNumber: string;
  amountKsh: number;
  billingMonth: string;
  initiatedAt: string;
  paymentProfileId?: string;
  paymentProfileName?: string;
  paymentAccountReference?: string;
  paymentShortCode?: string;
}

type ResidentPasswordRecoveryStatus = "pending" | "reviewed" | "approved" | "rejected";
type AccountPasswordRecoveryStatus = "pending" | "reviewed" | "approved" | "rejected";
type CaretakerAccessRequestStatus = "pending" | "approved" | "rejected";

interface ResidentPasswordRecoveryRequestRecord {
  id: string;
  challengeId?: string;
  buildingId: string;
  houseNumber: string;
  phoneNumber: string;
  note?: string;
  status: ResidentPasswordRecoveryStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByRole?: AdminRole;
  reviewedByUserId?: string;
  reviewerNote?: string;
  instructionsSentAt?: string;
}

interface AccountPasswordRecoveryRequestRecord {
  id: string;
  userId: string;
  identifierType: "email" | "phone";
  normalizedIdentifier: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  note?: string;
  status: AccountPasswordRecoveryStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByRole?: AdminRole;
  reviewedByUserId?: string;
  reviewerNote?: string;
  instructionsSentAt?: string;
}

interface AccountPasswordRecoveryChallenge {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  requestId: string;
}

interface HouseholdMemberRegistryRecord {
  buildingId: string;
  houseNumber: string;
  members: number;
  updatedAt: string;
}

interface UtilityChargeDefaultRecord {
  buildingId: string;
  houseNumber: string;
  waterFixedChargeKsh: number;
  electricityFixedChargeKsh: number;
  combinedUtilityChargeKsh: number;
  updatedAt: string;
}

interface UtilityRateDefaultRecord {
  buildingId: string;
  waterRatePerUnitKsh: number;
  electricityRatePerUnitKsh: number;
  updatedAt: string;
}

interface UtilityFixedChargeDefaultRecord {
  buildingId: string;
  waterFixedChargeKsh: number;
  electricityFixedChargeKsh: number;
  updatedAt: string;
}

const DEFAULT_WATER_RATE_PER_UNIT_KSH = 150;
const compareHouseNumbers = (left: string, right: string) =>
  String(left ?? "").localeCompare(String(right ?? ""), undefined, {
    numeric: true,
    sensitivity: "base"
  });

interface MonthlyCombinedUtilityChargeRecord {
  buildingId: string;
  billingMonth: string;
  amountKsh: number;
  updatedAt: string;
}

interface BuildingExpenditureRecord {
  id: string;
  buildingId: string;
  houseNumber?: string;
  category:
    | "maintenance"
    | "utilities"
    | "common_water"
    | "common_electricity"
    | "security_lighting"
    | "shared_services"
    | "cleaning"
    | "security"
    | "supplies"
    | "staff"
    | "agent_commission"
    | "other";
  title: string;
  amountKsh: number;
  chargeableToResident?: boolean;
  note?: string;
  createdAt: string;
  createdByRole: "landlord" | "caretaker" | "admin" | "root_admin";
  createdByUserId?: string;
  createdByName?: string;
  paidAt?: string;
  payeeName?: string;
}

interface AgentDisbursementRecord {
  id: string;
  submissionId?: string;
  buildingId: string;
  agentName: string;
  kind: "expense" | "advance";
  amountKsh: number;
  paidAt: string;
  category?: BuildingExpenditureRecord["category"];
  title?: string;
  reference?: string;
  note?: string;
  createdAt: string;
  createdByUserId?: string;
  createdByName?: string;
}

interface AgentAdvanceSettlementRecord {
  id: string;
  submissionId?: string;
  advanceId: string;
  buildingId: string;
  agentName: string;
  kind: "spent" | "returned";
  amountKsh: number;
  paidAt: string;
  category?: BuildingExpenditureRecord["category"];
  title?: string;
  payeeName?: string;
  reference?: string;
  note?: string;
  createdAt: string;
  createdByUserId?: string;
  createdByName?: string;
}

interface AgentRemittanceRecord {
  id: string;
  submissionId?: string;
  buildingId: string;
  agentName: string;
  amountKsh: number;
  paidAt: string;
  reference?: string;
  note?: string;
  createdAt: string;
  createdByUserId?: string;
  createdByName?: string;
}

interface BuildingExpenditurePersistedState {
  records: BuildingExpenditureRecord[];
  agentRemittances?: AgentRemittanceRecord[];
  agentDisbursements?: AgentDisbursementRecord[];
  agentAdvanceSettlements?: AgentAdvanceSettlementRecord[];
}

const LANDLORD_ONLY_BUILDING_EXPENSE_CATEGORIES = new Set<BuildingExpenditureRecord["category"]>([
  "common_water",
  "common_electricity",
  "security_lighting",
  "shared_services",
  "agent_commission"
]);

const isLandlordOnlyBuildingExpenseCategory = (
  category: BuildingExpenditureRecord["category"]
) => LANDLORD_ONLY_BUILDING_EXPENSE_CATEGORIES.has(category);

interface RuntimeQueuesPersistedState {
  pendingRentStkRequests: Array<{
    checkoutRequestId: string;
    data: PendingRentStkRequest;
  }>;
  pendingUtilityStkRequests: Array<{
    checkoutRequestId: string;
    data: PendingUtilityStkRequest;
  }>;
  residentPasswordRecoveryRequests: ResidentPasswordRecoveryRequestRecord[];
  residentPaymentReports?: ResidentPaymentReportPersistedRecord[];
  accountPasswordRecoveryRequests: AccountPasswordRecoveryRequestRecord[];
  utilityChargeDefaults: UtilityChargeDefaultRecord[];
  utilityRateDefaults: UtilityRateDefaultRecord[];
  monthlyCombinedUtilityCharges: MonthlyCombinedUtilityChargeRecord[];
}

interface ResidentPaymentReportRecord {
  id: string;
  buildingId: string;
  houseNumber: string;
  residentUserId: string;
  residentName: string;
  residentPhone: string;
  paymentType: "rent" | "utilities" | "rent_deposit" | "utility_deposit";
  utilityType?: "water" | "electricity";
  amountKsh: number;
  provider: "mpesa" | "cash" | "bank" | "card";
  providerReference?: string;
  paidAt: string;
  receivedByName?: string;
  note?: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  postedPaymentId?: string;
}

interface ResidentPaymentReportPersistedRecord extends Omit<ResidentPaymentReportRecord, "paymentType" | "utilityType"> {
  paymentType: "rent" | "utilities" | "rent_deposit" | "utility_deposit" | "water" | "electricity";
  utilityType?: "water" | "electricity";
}

interface RoomRentDefaultRecord {
  buildingId: string;
  houseNumber: string;
  monthlyRentKsh: number | null;
  paymentDueDay: number | null;
  graceDays: number | null;
  active: boolean;
  note?: string;
  updatedByRole?: string;
  updatedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

interface LandlordUtilityRegistryRow {
  houseNumber: string;
  residentName?: string;
  residentPhone?: string;
  residentUserId?: string;
  verificationStatus?: "verified" | "pending_review";
  identityType?: string;
  identityNumber?: string;
  occupationStatus?: string;
  occupationLabel?: string;
  organizationName?: string;
  organizationLocation?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  agreementUpdatedAt?: string;
  hasActiveResident: boolean;
  // Tenant and roommate with what each owes; empty unless a roommate shares.
  payers?: Array<{ phone: string; label: string; rentKsh: number; utilitiesKsh: number }>;
  // Rent and utilities billed or not this month, from billing holds.
  billing: HouseBillingStatus;
  rentEnabled: boolean;
  monthlyRentKsh: number;
  configuredMonthlyRentKsh: number;
  configuredPaymentDueDay?: number;
  configuredRentGraceDays: number;
  buildingDefaultRentPaymentWindowDays: number;
  buildingDefaultMonthlyRentKsh?: number;
  buildingDefaultRentDueDay?: number;
  buildingDefaultRentGraceDays: number;
  roomDefaultMonthlyRentKsh?: number;
  roomDefaultRentDueDay?: number;
  roomDefaultGraceDays?: number;
  roomDefaultActive: boolean;
  rentSetupSource: "room_default" | "building_default" | "agreement_legacy" | "room_disabled" | "unset";
  depositKsh: number;
  depositRequiredKsh?: number;
  depositNeedsCheck?: boolean;
  depositPaidKsh?: number;
  utilityDepositRequiredKsh?: number;
  utilityDepositPaidKsh?: number;
  utilityDepositNeedsSetup: boolean;
  rentPaymentStatus?: string;
  rentBalanceKsh: number;
  currentRentDueKsh: number;
  currentMonthLatePenaltyKsh: number;
  totalLatePenaltyKsh: number;
  rentGraceDays: number;
  rentPaymentWindowDays: number;
  lateRentPenaltyEnabled: boolean;
  lateRentPenaltyAmountKsh: number;
  rentArrearsKsh: number;
  rentDueDate?: string;
  rentStage?: RentMonthFigures["stage"];
  rentNotYetDueKsh?: number;
  rentPromise?: { promisedDate: string; status: string };
  rentMonthDueDate?: string;
  currentMonthRentPaidKsh: number;
  currentMonthRentOutstandingKsh: number;
  totalRentPaidKsh: number;
  currentUtilityDueKsh: number;
  utilityArrearsKsh: number;
  expenseBalanceKsh: number;
  expenseArrearsKsh: number;
  nextUtilityDueDate?: string;
  latestRentPaymentReference?: string;
  latestRentPaymentAt?: string;
  roomBalanceKsh: number;
  utilityBalanceKsh: number;
  householdMembers: number;
  waterFixedChargeKsh: number;
  electricityFixedChargeKsh: number;
  combinedUtilityChargeKsh: number;
  waterMeterNumber?: string;
  electricityMeterNumber?: string;
  waterMeterUpdatedAt?: string;
  electricityMeterUpdatedAt?: string;
  portalAccessStatus?: "setup_pending" | "login_ready";
}

interface UtilityBulkSubmissionAuditRow {
  houseNumber: string;
  householdMembers?: number;
  hasActiveResident?: boolean;
  waterMeterNumber?: string;
  waterPreviousReading?: number;
  waterCurrentReading?: number;
  waterFixedChargeKsh?: number;
  electricityMeterNumber?: string;
  electricityPreviousReading?: number;
  electricityCurrentReading?: number;
  electricityFixedChargeKsh?: number;
}

interface UtilityBulkSubmissionAuditResult {
  status: "pending" | "completed" | "partial_failed" | "failed";
  postedCount: number;
  requestedCount: number;
  failures: string[];
  completedAt?: string;
}

interface UtilityBulkSubmissionAuditRecord {
  id: string;
  createdAt: string;
  createdByRole: "landlord" | "caretaker" | "admin" | "root_admin";
  createdByUserId?: string;
  buildingId: string;
  buildingName: string;
  billingMonth: string;
  dueDate: string;
  note?: string;
  defaultWaterFixedChargeKsh?: number | null;
  defaultElectricityFixedChargeKsh?: number | null;
  defaultCombinedUtilityChargeKsh?: number | null;
  monthlyCombinedUtilityChargeKsh?: number | null;
  rateDefaults?: {
    waterRatePerUnitKsh?: number;
    electricityRatePerUnitKsh?: number;
  };
  rows: UtilityBulkSubmissionAuditRow[];
  result: UtilityBulkSubmissionAuditResult;
}

interface UtilityBulkSubmissionAuditState {
  submissions: UtilityBulkSubmissionAuditRecord[];
}

interface CaretakerAccessRecord {
  buildingId: string;
  userId: string;
  verificationHouseNumber: string;
  passwordSetupComplete: boolean;
  approvedAt: string;
  approvedByRole?: string;
  approvedByUserId?: string;
  note?: string;
  active: boolean;
  revokedAt?: string;
}

interface CaretakerAccessRequestRecord {
  id: string;
  userId: string;
  buildingId: string;
  houseNumber: string;
  status: CaretakerAccessRequestStatus;
  note?: string;
  reviewerNote?: string;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByRole?: string;
  reviewedByUserId?: string;
}

interface CaretakerAccessPersistedState {
  records: CaretakerAccessRecord[];
  requests?: CaretakerAccessRequestRecord[];
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
    const [rawKey, ...rest] = part.trim().split("=");
    if (!rawKey || rest.length === 0) {
      return acc;
    }

    acc[rawKey] = decodeURIComponent(rest.join("="));
    return acc;
  }, {});
}

function readBearerToken(req: express.Request): string | undefined {
  const authHeader = req.header("authorization");
  if (!authHeader) {
    return undefined;
  }

  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return undefined;
  }

  return token;
}

function readAdminSessionToken(req: express.Request): string | undefined {
  const headerToken = req.header("x-admin-session");
  if (headerToken) {
    return headerToken;
  }

  const bearer = readBearerToken(req);
  if (bearer) {
    return bearer;
  }

  const cookies = parseCookies(req.header("cookie"));
  return cookies[adminSessionCookieName];
}

function readUserSessionToken(req: express.Request): string | undefined {
  const headerToken = req.header("x-user-session");
  if (headerToken) {
    return headerToken;
  }

  const bearer = readBearerToken(req);
  if (bearer) {
    return bearer;
  }

  const cookies = parseCookies(req.header("cookie"));
  return cookies[userSessionCookieName];
}

function maskPhone(value: string): string {
  if (value.length < 7) {
    return "***";
  }

  return `${value.slice(0, 4)}****${value.slice(-3)}`;
}

function parseBooleanEnv(value: string | undefined): boolean | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "true") {
    return true;
  }
  if (normalized === "false") {
    return false;
  }

  return null;
}

function normalizeCookieName(value: string | undefined, fallback: string): string {
  const normalized = String(value ?? "").trim();
  if (/^[A-Za-z0-9_.-]{1,128}$/.test(normalized)) {
    return normalized;
  }

  return fallback;
}

function normalizeCookieDomain(value: string | undefined): string | undefined {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }

  return normalized.replace(/^\./, "");
}

function normalizeOriginValue(value: string | undefined): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return null;
  }
}

function parseAllowedOrigins(...values: Array<string | undefined>): Set<string> {
  const origins = new Set<string>();

  values.forEach((value) => {
    if (typeof value !== "string") {
      return;
    }

    value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0 && item !== "*")
      .forEach((item) => {
        const normalized = normalizeOriginValue(item);
        if (normalized) {
          origins.add(normalized);
        }
      });
  });

  if (origins.size === 0) {
    DEFAULT_ALLOWED_CORS_ORIGINS.forEach((origin) => {
      const normalized = normalizeOriginValue(origin);
      if (normalized) {
        origins.add(normalized);
      }
    });
  }

  if (process.env.NODE_ENV !== "production") {
    [
      "http://localhost",
      "http://127.0.0.1",
      "http://localhost:4000",
      "http://127.0.0.1:4000",
      "http://localhost:4100",
      "http://127.0.0.1:4100"
    ].forEach((origin) => origins.add(origin));
  }

  return origins;
}

function normalizeKenyaPhone(phoneNumber: string): string {
  const normalized = phoneNumber.replace(/[\s-]/g, "").trim();

  if (normalized.startsWith("+254")) {
    return normalized;
  }

  if (normalized.startsWith("254")) {
    return `+${normalized}`;
  }

  if (normalized.startsWith("0")) {
    return `+254${normalized.slice(1)}`;
  }

  return normalized;
}

function looksLikeEmailIdentifier(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? "").trim());
}

function looksLikeKenyaPhoneIdentifier(value: string): boolean {
  return /^(?:\+254|254|0)(?:7\d{8}|1\d{8})$/.test(
    String(value ?? "").trim().replace(/[\s-]/g, "")
  );
}

function normalizeManagementUsernameCandidate(value: unknown): string {
  const normalized = String(value ?? "").trim();
  if (
    !normalized ||
    looksLikeEmailIdentifier(normalized) ||
    looksLikeKenyaPhoneIdentifier(normalized)
  ) {
    return "";
  }

  return normalized;
}

function normalizeHouseNumber(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeBuildingId(value: string | undefined): string {
  const normalized = String(value ?? "").trim();
  return normalized || "__unknown_building__";
}

function normalizeOptionalNonNegativeInteger(value: number | null | undefined): number | null {
  if (value == null) {
    return null;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return null;
  }

  return Math.max(0, Math.round(numeric));
}

function normalizeOptionalRentDueDay(value: number | null | undefined): number | undefined {
  if (value == null) {
    return undefined;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return undefined;
  }

  return Math.min(31, Math.max(1, Math.round(numeric)));
}

function normalizeOptionalGraceDays(value: number | null | undefined): number | undefined {
  if (value == null) {
    return undefined;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return undefined;
  }

  return Math.min(31, Math.max(0, Math.round(numeric)));
}

function normalizeDateOnly(value: unknown): string | null {
  const normalized = String(value ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return null;
  }

  const parsed = new Date(`${normalized}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : normalized;
}

function normalizeObjectRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return { ...(value as Record<string, unknown>) };
}

function buildRentDueDateForChargeStart(
  paymentDueDay?: number,
  chargeStartDate?: string | null
): string {
  const normalizedStartDate = normalizeDateOnly(chargeStartDate);
  if (!normalizedStartDate) {
    return buildAgreementFallbackRentDueDate(paymentDueDay);
  }

  const startDate = new Date(`${normalizedStartDate}T00:00:00.000Z`);
  const year = startDate.getUTCFullYear();
  const month = startDate.getUTCMonth();
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  // No due day set: the 1st, never the day the sheet happened to be saved.
  const dueDay = normalizeOptionalRentDueDay(paymentDueDay) || 1;

  return new Date(
    Date.UTC(year, month, Math.min(dueDay, lastDayOfMonth), 0, 0, 0, 0)
  ).toISOString();
}

function buildAgreementFallbackRentDueDate(
  paymentDueDay?: number,
  leaseStartDate?: string | Date | null
): string {
  const now = new Date();
  const parsedLeaseStart =
    typeof leaseStartDate === "string"
      ? new Date(`${leaseStartDate}T00:00:00.000Z`)
      : leaseStartDate instanceof Date
        ? leaseStartDate
        : null;
  const fallbackDay = Number.isFinite(paymentDueDay)
    ? Number(paymentDueDay)
    : parsedLeaseStart && !Number.isNaN(parsedLeaseStart.getTime())
      ? parsedLeaseStart.getUTCDate()
      : 1;
  const lastDayOfMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const dueDay = Math.min(Math.max(Math.trunc(fallbackDay), 1), lastDayOfMonth);

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), dueDay, 0, 0, 0, 0)
  ).toISOString();
}

function mapDepositAllocationError(error: unknown): { status: number; message: string } | null {
  if (!(error instanceof Error)) return null;
  const errors: Record<string, { status: number; message: string }> = {
    TENANT_DEPOSIT_NOT_CONFIGURED: { status: 400, message: "Set the required rent deposit before recording a deposit payment." },
    TENANT_UTILITY_DEPOSIT_NOT_CONFIGURED: { status: 400, message: "Set the required utility deposit before recording a deposit payment." },
    ACTIVE_TENANCY_NOT_FOUND: { status: 400, message: "An active tenant is required to allocate payment to deposit." },
    DEPOSIT_ALLOCATION_EXCEEDS_PAID: { status: 400, message: "The allocation is greater than the deposit amount currently recorded as paid." },
    DEPOSIT_ALLOCATION_EXCEEDS_REQUIRED: { status: 400, message: "Rent deposit payment exceeds the remaining deposit due." },
    UTILITY_DEPOSIT_ALLOCATION_EXCEEDS_PAID: { status: 400, message: "The utility deposit reduction exceeds the amount recorded as paid." },
    UTILITY_DEPOSIT_ALLOCATION_EXCEEDS_REQUIRED: { status: 400, message: "Utility deposit payment exceeds the remaining deposit due." },
    TENANT_AGREEMENT_CHANGED_RETRY: { status: 409, message: "Tenant deposit details changed. Refresh and try again." }
  };
  return errors[error.message] ?? null;
}

function buildManualRentPaymentReference(
  provider: string,
  buildingId: string,
  houseNumber: string
): string {
  const providerLabel =
    String(provider ?? "cash")
      .trim()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toUpperCase() || "CASH";
  const buildingLabel =
    normalizeBuildingId(buildingId)
      .replace(/[^a-z0-9]+/gi, "")
      .toUpperCase()
      .slice(0, 12) || "BUILDING";
  const houseLabel =
    normalizeHouseNumber(houseNumber)
      .replace(/[^a-z0-9]+/gi, "")
      .toUpperCase()
      .slice(0, 12) || "ROOM";
  const entropy = `${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`
    .replace(/[^a-z0-9]+/gi, "")
    .toUpperCase();

  return `${providerLabel}-${buildingLabel}-${houseLabel}-${entropy}`.slice(0, 120);
}

function mapUtilityDomainError(error: unknown): { status: number; message: string } | null {
  if (!(error instanceof Error)) {
    return null;
  }

  const message = error.message || "Utility operation failed.";

  if (message.includes("already exists")) {
    return { status: 409, message };
  }

  if (message.includes("Meter number is required")) {
    return { status: 400, message };
  }

  if (message.includes("Current reading and rate per unit are required")) {
    return { status: 400, message };
  }

  if (message.includes("Fixed charge must be greater than zero")) {
    return { status: 400, message };
  }

  if (message.includes("Current reading must be greater than or equal")) {
    return { status: 400, message };
  }

  if (message.includes("Unable to resolve next")) {
    return { status: 400, message };
  }

  if (message.includes("Only manually recorded")) {
    return { status: 400, message };
  }

  if (message.includes("was not found") || message.includes("No ") && message.includes(" bills found")) {
    return { status: 404, message };
  }

  if (message.includes("already cleared") || message.includes("No outstanding")) {
    return { status: 409, message };
  }

  if (message.includes("exceeds remaining balance")) {
    return { status: 400, message };
  }

  return null;
}

function toIsoFromDarajaTimestamp(value: unknown): string | undefined {
  if (value == null) {
    return undefined;
  }

  const normalized = String(value).trim();
  if (!/^\d{14}$/.test(normalized)) {
    return undefined;
  }

  const year = normalized.slice(0, 4);
  const month = normalized.slice(4, 6);
  const day = normalized.slice(6, 8);
  const hour = normalized.slice(8, 10);
  const minute = normalized.slice(10, 12);
  const second = normalized.slice(12, 14);

  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}+03:00`);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date.toISOString();
}

function parseMpesaCallbackPayload(payload: unknown): {
  resultCode: number;
  resultDesc?: string;
  houseNumber?: string;
  amountKsh?: number;
  providerReference?: string;
  checkoutRequestId?: string;
  merchantRequestId?: string;
  phoneNumber?: string;
  paidAt?: string;
} {
  const source = payload as Record<string, unknown>;
  const callback = (source?.Body as Record<string, unknown> | undefined)
    ?.stkCallback as Record<string, unknown> | undefined;

  if (callback) {
    const resultCode = Number(callback.ResultCode ?? -1);
    const resultDesc =
      typeof callback.ResultDesc === "string" ? callback.ResultDesc : undefined;
    const checkoutRequestId =
      typeof callback.CheckoutRequestID === "string"
        ? callback.CheckoutRequestID.trim()
        : undefined;
    const merchantRequestId =
      typeof callback.MerchantRequestID === "string"
        ? callback.MerchantRequestID.trim()
        : undefined;

    const metadataItems =
      ((callback.CallbackMetadata as Record<string, unknown> | undefined)
        ?.Item as Array<Record<string, unknown>> | undefined) ?? [];

    const metadata = new Map<string, unknown>();
    for (const item of metadataItems) {
      const key = typeof item?.Name === "string" ? item.Name : undefined;
      if (!key) {
        continue;
      }

      metadata.set(key.toLowerCase(), item.Value);
    }

    const amountCandidate = Number(
      metadata.get("amount") ?? source.amountKsh ?? source.amount ?? NaN
    );

    const providerReference =
      (metadata.get("mpesareceiptnumber") as string | undefined) ??
      (source.providerReference as string | undefined) ??
      (source.receiptNumber as string | undefined);

    const accountReference =
      (metadata.get("accountreference") as string | undefined) ??
      (source.houseNumber as string | undefined) ??
      (source.accountReference as string | undefined);

    const phoneValue =
      metadata.get("phonenumber") ??
      source.phoneNumber ??
      source.msisdn;

    const paidAt =
      toIsoFromDarajaTimestamp(metadata.get("transactiondate")) ??
      (typeof source.paidAt === "string" ? source.paidAt : undefined);

    return {
      resultCode,
      resultDesc,
      houseNumber:
        typeof accountReference === "string" ? accountReference.trim() : undefined,
      amountKsh: Number.isFinite(amountCandidate) ? amountCandidate : undefined,
      providerReference:
        typeof providerReference === "string"
          ? providerReference.trim()
          : undefined,
      checkoutRequestId,
      merchantRequestId,
      phoneNumber:
        phoneValue == null ? undefined : String(phoneValue).trim(),
      paidAt
    };
  }

  const amountCandidate = Number(source.amountKsh ?? source.amount ?? NaN);

  return {
    resultCode: Number(source.resultCode ?? 0),
    resultDesc:
      typeof source.resultDesc === "string" ? source.resultDesc : undefined,
    houseNumber:
      typeof source.houseNumber === "string" ? source.houseNumber.trim() : undefined,
    amountKsh: Number.isFinite(amountCandidate) ? amountCandidate : undefined,
    providerReference:
      typeof source.providerReference === "string"
        ? source.providerReference.trim()
        : typeof source.receiptNumber === "string"
          ? source.receiptNumber.trim()
          : undefined,
    checkoutRequestId:
      typeof source.checkoutRequestId === "string"
        ? source.checkoutRequestId.trim()
        : undefined,
    merchantRequestId:
      typeof source.merchantRequestId === "string"
        ? source.merchantRequestId.trim()
        : undefined,
    phoneNumber:
      typeof source.phoneNumber === "string" ? source.phoneNumber.trim() : undefined,
    paidAt: typeof source.paidAt === "string" ? source.paidAt : undefined
  };
}

function parseTicketStatusFilter(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const parsed = ticketStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function parseTenantApplicationStatus(value: unknown): TenantApplicationStatus | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  if (value === "pending" || value === "approved" || value === "rejected") {
    return value;
  }

  return undefined;
}

function toResidentVerificationStatus(
  status: TenantApplicationStatus | null | undefined
): "verified" | "pending_review" | "rejected" {
  if (status === "pending") {
    return "pending_review";
  }

  if (status === "rejected") {
    return "rejected";
  }

  return "verified";
}

function parseLandlordAccessRequestStatus(
  value: unknown
): LandlordAccessRequestStatus | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const parsed = landlordAccessRequestStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function parseCaretakerAccessRequestStatus(
  value: unknown
): CaretakerAccessRequestStatus | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const parsed = caretakerAccessRequestStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function appendQueryParam(url: string, key: string, value: string): string {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function callbackTokenMatches(
  req: express.Request,
  expected: string,
  headerName = "x-mpesa-callback-token"
): boolean {
  const headerToken = req.header(headerName);
  const queryToken =
    typeof req.query.token === "string"
      ? req.query.token
      : Array.isArray(req.query.token)
        ? req.query.token[0]
        : undefined;

  return headerToken === expected || queryToken === expected;
}

function hasUserRoleAtLeast(role: UserRole, minimumRole: UserRole): boolean {
  const rank: Record<UserRole, number> = {
    tenant: 1,
    landlord: 2,
    staff: 2,
    admin: 3,
    root_admin: 4
  };

  return rank[role] >= rank[minimumRole];
}

function isOwnerStaffUserRole(role: UserRole | string): boolean {
  return role === "landlord" || role === "staff";
}

function isOwnerAccessRole(role: string): boolean {
  return role === "landlord" || role === "admin" || role === "root_admin";
}

async function bootstrap() {
  const repositoryContext = await createRepositoryContext();
  const store = repositoryContext.buildingRepository;
  const app = express();
  app.set("trust proxy", 1);
  app.set("etag", false);

  // Admin sign-in by token. Without WIFI_ADMIN_TOKEN it is off in production:
  // a default token would be a known admin password on a public endpoint.
  const adminToken =
    process.env.WIFI_ADMIN_TOKEN?.trim() ||
    (process.env.NODE_ENV === "production" ? "" : "dev-admin-token");
  if (!process.env.WIFI_ADMIN_TOKEN?.trim()) {
    console.warn(
      process.env.NODE_ENV === "production"
        ? "WIFI_ADMIN_TOKEN is not set. Admin sign-in by token is off."
        : "WIFI_ADMIN_TOKEN is not set. Using the dev token (not in production)."
    );
  }

  const landlordToken = process.env.LANDLORD_ACCESS_TOKEN;
  const rootAdminToken = process.env.WIFI_ROOT_ADMIN_TOKEN;
  const landlordUsername = process.env.LANDLORD_USERNAME;
  const landlordPassword = process.env.LANDLORD_PASSWORD;
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const rootAdminUsername = process.env.ROOT_ADMIN_USERNAME;
  const rootAdminPassword = process.env.ROOT_ADMIN_PASSWORD;
  const mpesaRentCallbackToken =
    process.env.MPESA_RENT_CALLBACK_TOKEN ?? "dev-mpesa-rent-token";

  if (!process.env.MPESA_RENT_CALLBACK_TOKEN) {
    console.warn(
      "MPESA_RENT_CALLBACK_TOKEN is not set. Using dev default token. Set this in production."
    );
  }

  const pendingRentStkRequests = new Map<string, PendingRentStkRequest>();
  const pendingUtilityStkRequests = new Map<string, PendingUtilityStkRequest>();
  const mpesaVerifyWindow = new Map<string, { windowStartMs: number; count: number }>();
  const householdMembersByUnit = new Map<string, HouseholdMemberRegistryRecord>();
  const utilityChargeDefaultsByUnit = new Map<string, UtilityChargeDefaultRecord>();
  const utilityRateDefaultsByBuilding = new Map<string, UtilityRateDefaultRecord>();
  const utilityFixedChargeDefaultsByBuilding = new Map<
    string,
    UtilityFixedChargeDefaultRecord
  >();
  const rentLatePenaltyPoliciesByBuilding = new Map<string, RentLatePenaltyPolicy>();
  const rentGraceOverridesByHouse = new Map<string, number>();
  const buildingModulesById = new Map<string, BuildingModules>();
  // Buildings still in first-run setup stay out of public lists and sign-ups.
  const buildingsInSetup = new Set<string>();
  const buildingOwnerById = new Map<string, string>();
  // Landlords who signed up themselves. They send no SMS until an admin
  // releases them.
  const landlordSignups = new Map<
    string,
    { userId: string; fullName: string; phone: string; heldAt: string; releasedAt?: string }
  >();
  const isSmsHeldUser = (userId: string | undefined) =>
    Boolean(userId && landlordSignups.get(userId) && !landlordSignups.get(userId)?.releasedAt);
  const smsHeldMessage = `SMS starts once ${BRAND_NAME} confirms your account.`;
  const smsHeldForBuilding = (buildingId: string | undefined) =>
    isSmsHeldUser(buildingOwnerById.get(normalizeBuildingId(buildingId ?? "")));
  const persistLandlordSmsHolds = async () => {
    if (!repositoryContext.prisma) return;
    const value = { holds: [...landlordSignups.values()] } as object;
    await repositoryContext.prisma.appState.upsert({
      where: { key: LANDLORD_SMS_HOLDS_STATE_KEY },
      update: { value },
      create: { key: LANDLORD_SMS_HOLDS_STATE_KEY, value }
    });
  };
  const loadLandlordSmsHolds = async () => {
    if (!repositoryContext.prisma) return;
    const row = await repositoryContext.prisma.appState.findUnique({
      where: { key: LANDLORD_SMS_HOLDS_STATE_KEY }
    });
    const holds = (row?.value as { holds?: unknown[] } | null)?.holds;
    landlordSignups.clear();
    for (const item of Array.isArray(holds) ? holds : []) {
      const hold = item as Record<string, unknown>;
      if (typeof hold.userId !== "string" || !hold.userId) continue;
      landlordSignups.set(hold.userId, {
        userId: hold.userId,
        fullName: String(hold.fullName ?? ""),
        phone: String(hold.phone ?? ""),
        heldAt: String(hold.heldAt ?? ""),
        releasedAt: typeof hold.releasedAt === "string" ? hold.releasedAt : undefined
      });
    }
  };
  const buildingModules = (buildingId: string): BuildingModules =>
    buildingModulesById.get(normalizeBuildingId(buildingId)) ?? ALL_BUILDING_MODULES_ON;
  const manualPostingModuleFor = (paymentType: string): BuildingModuleKey =>
    paymentType === "utilities" || paymentType === "utility_deposit"
      ? "manualUtilityPosting"
      : "manualRentPosting";
  // Sends a 403 and returns true when the building has this module switched off.
  const rejectIfModuleOff = (
    res: express.Response,
    buildingId: string,
    module: BuildingModuleKey
  ): boolean => {
    if (buildingModules(buildingId)[module]) return false;
    res.status(403).json({ error: BUILDING_MODULE_OFF_MESSAGES[module] });
    return true;
  };
  const rentPolicyKey = (buildingId: string, houseNumber: string) =>
    `${normalizeBuildingId(buildingId)}:${normalizeHouseNumber(houseNumber)}`;
  const rentSchedulePolicyFor = (buildingId: string, houseNumber: string) => {
    const policy = rentLatePenaltyPoliciesByBuilding.get(normalizeBuildingId(buildingId));
    return {
      paymentWindowDays: policy?.paymentWindowDays ?? 5,
      graceDays:
        rentGraceOverridesByHouse.get(rentPolicyKey(buildingId, houseNumber)) ??
        policy?.graceDays ??
        5
    };
  };
  const monthlyCombinedUtilityChargesByMonth = new Map<
    string,
    MonthlyCombinedUtilityChargeRecord
  >();
  const buildingExpenditures = new Map<string, BuildingExpenditureRecord>();
  const agentRemittances = new Map<string, AgentRemittanceRecord>();
  const agentDisbursements = new Map<string, AgentDisbursementRecord>();
  const agentAdvanceSettlements = new Map<string, AgentAdvanceSettlementRecord>();
  const residentPasswordRecoveryRequests = new Map<
    string,
    ResidentPasswordRecoveryRequestRecord
  >();
  const residentPaymentReports = new Map<string, ResidentPaymentReportRecord>();
  // Tenants going away or moving out (see services/houseAbsence.ts).
  const houseAbsenceNotices = new Map<string, AbsenceNotice>();
  const rentPaymentArrangements = new Map<string, { id: string; buildingId: string; houseNumber: string; residentUserId?: string; balanceAtPromiseKsh: number; promisedDate: string; note?: string; status: "active" | "fulfilled" | "missed" | "cancelled"; createdAt: string; updatedAt: string; createdByName: string }>();
  const rentPaymentArrangementKey = (buildingId: string, houseNumber: string) => `${normalizeBuildingId(buildingId)}:${normalizeHouseNumber(houseNumber)}`;
  const accountPasswordRecoveryRequests = new Map<
    string,
    AccountPasswordRecoveryRequestRecord
  >();
  const accountPasswordRecoveryChallenges = new Map<string, AccountPasswordRecoveryChallenge>();
  const caretakerAccessRequests = new Map<string, CaretakerAccessRequestRecord>();
  const caretakerAccessByBuilding = new Map<
    string,
    Map<string, CaretakerAccessRecord>
  >();

  const settleRentPaymentInWallet = async (input: {
    buildingId: string;
    houseNumber: string;
    amountKsh: number;
    providerReference: string;
    billingMonth: string;
    paidAt: string;
    phoneNumber?: string;
    tenantUserId?: string;
    tenantName?: string;
  }) => {
    if (!isCaptynWalletConfigured()) {
      return null;
    }

    const building = await store.getBuilding(input.buildingId);
    if (!building) {
      throw new Error(`Building ${input.buildingId} not found for wallet settlement.`);
    }

    const beneficiaryOwnerType = building.landlordUserId ? "landlord" : "building";
    const beneficiaryOwnerId = building.landlordUserId || building.id;
    const beneficiaryWallet = await ensureCaptynWallet({
      ownerType: beneficiaryOwnerType,
      ownerId: beneficiaryOwnerId,
      currency: "KES"
    });

    if (building.landlordUserId) {
      try {
        await syncLandlordPayoutProfileInWallet({
          landlordUserId: building.landlordUserId,
          buildingId: building.id,
          walletId: beneficiaryWallet.id,
          reason: "rent_settlement"
        });
      } catch (profileError) {
        console.warn("Housing wallet payout profile sync failed during settlement:", profileError);
      }
    }

    const grossAmountMinor = Math.max(0, Math.round(input.amountKsh));
    const feeAmountMinor = Math.min(
      grossAmountMinor,
      Math.max(0, Math.round((grossAmountMinor * CAPTYN_HOUSING_WALLET_FEE_BPS) / 10_000))
    );

    return postProviderCollectionSettlement({
      beneficiaryWalletId: beneficiaryWallet.id,
      grossAmountMinor,
      feeAmountMinor,
      currency: "KES",
      idempotencyKey: `housing:rent:${input.providerReference}`,
      service: "captyn_housing",
      referenceType: "rent_payment",
      referenceId: input.providerReference,
      description: `Housing rent settlement for ${input.buildingId} ${input.houseNumber}`,
      sourceAccountCode: CAPTYN_HOUSING_WALLET_COLLECTION_ACCOUNT_CODE,
      metadata: {
        origin_service: "captyn_housing",
        provider: "mpesa",
        provider_reference: input.providerReference,
        building_id: input.buildingId,
        building_name: building.name,
        house_number: input.houseNumber,
        billing_month: input.billingMonth,
        paid_at: input.paidAt,
        tenant_user_id: input.tenantUserId,
        tenant_name: input.tenantName,
        tenant_phone: input.phoneNumber,
        landlord_user_id: building.landlordUserId || null,
        beneficiary_owner_type: beneficiaryOwnerType,
        beneficiary_owner_id: beneficiaryOwnerId,
        fee_bps: CAPTYN_HOUSING_WALLET_FEE_BPS
      }
    });
  };

  const syncLandlordPayoutProfileInWallet = async (input: {
    landlordUserId: string;
    buildingId: string;
    walletId?: string;
    reason: "landlord_assignment" | "rent_settlement";
  }) => {
    if (!isCaptynWalletConfigured() || !repositoryContext.prisma) {
      return null;
    }

    const landlord = await repositoryContext.prisma.housingUser.findUnique({
      where: { id: input.landlordUserId },
      select: {
        id: true,
        fullName: true,
        phone: true,
        role: true,
        status: true
      }
    });

    if (!landlord || landlord.role !== "landlord" || landlord.status !== "active") {
      return null;
    }

    const beneficiaryWallet =
      input.walletId
        ? { id: input.walletId }
        : await ensureCaptynWallet({
            ownerType: "landlord",
            ownerId: landlord.id,
            currency: "KES"
          });

    const normalizedPhone = formatDarajaMsisdn(landlord.phone);
    if (!normalizedPhone) {
      return null;
    }

    return upsertCaptynPayoutProfile({
      walletId: beneficiaryWallet.id,
      destinationType: "mpesa",
      destinationReference: normalizedPhone,
      beneficiaryName: landlord.fullName,
      status: "active",
      verificationStatus: "source_verified",
      payoutSchedule: "manual",
      metadata: {
        origin_service: "captyn_housing",
        sync_reason: input.reason,
        building_id: input.buildingId,
        landlord_user_id: landlord.id,
        landlord_phone: landlord.phone
      }
    });
  };

  const exportRuntimeQueuesState = (): RuntimeQueuesPersistedState => ({
    pendingRentStkRequests: [...pendingRentStkRequests.entries()].map(
      ([checkoutRequestId, data]) => ({
        checkoutRequestId,
        data
      })
    ),
    pendingUtilityStkRequests: [...pendingUtilityStkRequests.entries()].map(
      ([checkoutRequestId, data]) => ({
        checkoutRequestId,
        data
      })
    ),
    residentPasswordRecoveryRequests: [...residentPasswordRecoveryRequests.values()]
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .map((item) => ({ ...item })),
    residentPaymentReports: [...residentPaymentReports.values()]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .map((item) => ({ ...item })),
    accountPasswordRecoveryRequests: [...accountPasswordRecoveryRequests.values()]
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .map((item) => ({ ...item })),
    utilityChargeDefaults: [...utilityChargeDefaultsByUnit.values()]
      .sort((a, b) =>
        `${a.buildingId}:${a.houseNumber}`.localeCompare(
          `${b.buildingId}:${b.houseNumber}`
        )
      )
      .map((item) => ({ ...item })),
    utilityRateDefaults: [...utilityRateDefaultsByBuilding.values()]
      .sort((a, b) => a.buildingId.localeCompare(b.buildingId))
      .map((item) => ({ ...item })),
    monthlyCombinedUtilityCharges: [...monthlyCombinedUtilityChargesByMonth.values()]
      .sort((a, b) =>
        `${a.buildingId}:${a.billingMonth}`.localeCompare(
          `${b.buildingId}:${b.billingMonth}`
        )
      )
      .map((item) => ({ ...item }))
  });

  let persistRuntimeQueuesState = () => {};
  let persistCaretakerAccessState = () => {};
  let persistBuildingExpenditureState: () => Promise<void> = async () => {};

  const exportBuildingExpenditureState = (): BuildingExpenditurePersistedState => ({
    records: [...buildingExpenditures.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({ ...item })),
    agentRemittances: [...agentRemittances.values()]
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .map((item) => ({ ...item })),
    agentDisbursements: [...agentDisbursements.values()]
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .map((item) => ({ ...item })),
    agentAdvanceSettlements: [...agentAdvanceSettlements.values()]
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .map((item) => ({ ...item }))
  });

  const importBuildingExpenditureState = (
    state: BuildingExpenditurePersistedState | null | undefined
  ) => {
    buildingExpenditures.clear();
    agentRemittances.clear();
    agentDisbursements.clear();
    agentAdvanceSettlements.clear();
    if (!state) return;

    (Array.isArray(state.records) ? state.records : []).forEach((item) => {
      if (!item?.id || !item?.buildingId || !item?.title) {
        return;
      }

      buildingExpenditures.set(item.id, {
        ...item,
        chargeableToResident: Boolean(item.chargeableToResident),
        buildingId: normalizeBuildingId(item.buildingId),
        houseNumber: item.houseNumber
          ? normalizeHouseNumber(item.houseNumber)
          : undefined
      });
    });
    (Array.isArray(state.agentRemittances) ? state.agentRemittances : []).forEach((item) => {
      if (!item?.id || !item?.buildingId || !item?.agentName || !item?.paidAt || !(Number(item.amountKsh) > 0)) return;
      agentRemittances.set(item.id, { ...item, buildingId: normalizeBuildingId(item.buildingId) });
    });
    (Array.isArray(state.agentDisbursements) ? state.agentDisbursements : []).forEach((item) => {
      if (!item?.id || !item?.buildingId || !item?.agentName || !item?.paidAt || !(Number(item.amountKsh) > 0)) return;
      if (item.kind !== "expense" && item.kind !== "advance") return;
      agentDisbursements.set(item.id, { ...item, buildingId: normalizeBuildingId(item.buildingId) });
    });
    (Array.isArray(state.agentAdvanceSettlements) ? state.agentAdvanceSettlements : []).forEach((item) => {
      if (!item?.id || !item?.advanceId || !item?.buildingId || !item?.agentName || !item?.paidAt || !(Number(item.amountKsh) > 0)) return;
      if (item.kind !== "spent" && item.kind !== "returned") return;
      agentAdvanceSettlements.set(item.id, { ...item, buildingId: normalizeBuildingId(item.buildingId) });
    });
  };

  const isResidentChargeableExpenditure = (item: BuildingExpenditureRecord) =>
    Boolean(item.chargeableToResident && item.houseNumber);

  const exportCaretakerAccessState = (): CaretakerAccessPersistedState => ({
    records: [...caretakerAccessByBuilding.values()]
      .flatMap((bucket) => [...bucket.values()])
      .sort((a, b) => b.approvedAt.localeCompare(a.approvedAt))
      .map((item) => ({ ...item })),
    requests: [...caretakerAccessRequests.values()]
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .map((item) => ({ ...item }))
  });

  const importCaretakerAccessState = (
    state: CaretakerAccessPersistedState | null | undefined
  ) => {
    caretakerAccessByBuilding.clear();
    caretakerAccessRequests.clear();
    if (!state || !Array.isArray(state.records)) {
      if (!state || !Array.isArray(state?.requests)) {
        return;
      }
    }

    state.records.forEach((row) => {
      if (!row || !row.buildingId || !row.userId) {
        return;
      }

      const normalizedBuildingId = normalizeBuildingId(row.buildingId);
      const bucket =
        caretakerAccessByBuilding.get(normalizedBuildingId) ??
        new Map<string, CaretakerAccessRecord>();
      bucket.set(row.userId, {
        buildingId: normalizedBuildingId,
        userId: row.userId,
        verificationHouseNumber: normalizeHouseNumber(
          row.verificationHouseNumber || ""
        ),
        passwordSetupComplete: row.passwordSetupComplete !== false,
        approvedAt: row.approvedAt || new Date().toISOString(),
        approvedByRole: row.approvedByRole,
        approvedByUserId: row.approvedByUserId,
        note: row.note,
        active: row.active !== false,
        revokedAt: row.revokedAt
      });
      caretakerAccessByBuilding.set(normalizedBuildingId, bucket);
    });

    if (Array.isArray(state.requests)) {
      state.requests.forEach((row) => {
        if (!row?.id || !row?.userId || !row?.buildingId || !row?.houseNumber) {
          return;
        }

        caretakerAccessRequests.set(row.id, {
          id: row.id,
          userId: row.userId,
          buildingId: normalizeBuildingId(row.buildingId),
          houseNumber: normalizeHouseNumber(row.houseNumber),
          status:
            row.status === "approved" || row.status === "rejected"
              ? row.status
              : "pending",
          note: row.note,
          reviewerNote: row.reviewerNote,
          requestedAt: row.requestedAt || new Date().toISOString(),
          reviewedAt: row.reviewedAt,
          reviewedByRole: row.reviewedByRole,
          reviewedByUserId: row.reviewedByUserId
        });
      });
    }
  };

  const listCaretakerBuildingIdsForUser = (userId: string): Set<string> => {
    const ids = new Set<string>();
    for (const [buildingId, bucket] of caretakerAccessByBuilding.entries()) {
      const record = bucket.get(userId);
      if (
        record &&
        record.active &&
        record.passwordSetupComplete &&
        buildingModules(buildingId).caretaker
      ) {
        ids.add(buildingId);
      }
    }
    return ids;
  };

  const listCaretakerRecordsForBuilding = (
    buildingId: string
  ): CaretakerAccessRecord[] => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const bucket = caretakerAccessByBuilding.get(normalizedBuildingId);
    if (!bucket) {
      return [];
    }

    return [...bucket.values()]
      .filter((item) => item.active)
      .sort((a, b) => b.approvedAt.localeCompare(a.approvedAt))
      .map((item) => ({ ...item }));
  };

  const listActiveCaretakerRecordsForUser = (
    userId: string
  ): CaretakerAccessRecord[] => {
    const rows: CaretakerAccessRecord[] = [];
    for (const bucket of caretakerAccessByBuilding.values()) {
      const item = bucket.get(userId);
      if (item && item.active) {
        rows.push({ ...item });
      }
    }
    return rows.sort((a, b) => b.approvedAt.localeCompare(a.approvedAt));
  };

  const buildingContainsHouseNumber = async (
    buildingId: string,
    houseNumber: string
  ): Promise<boolean> => {
    const normalizedHouse = normalizeHouseNumber(houseNumber);
    const building = await store.getBuilding(buildingId);
    if (!building) {
      return false;
    }

    const listed = new Set(
      (building.houseNumbers ?? [])
        .map((item) => normalizeHouseNumber(item))
        .filter(Boolean)
    );
    if (listed.has(normalizedHouse)) {
      return true;
    }

    if (!repositoryContext.prisma) {
      return false;
    }

    const unit = await repositoryContext.prisma.houseUnit.findFirst({
      where: {
        buildingId,
        houseNumber: normalizedHouse,
        isActive: true
      },
      select: { id: true }
    });
    return Boolean(unit);
  };

  const resolveCaretakerAccessByPhoneAndHouse = async (input: {
    phoneNumber: string;
    houseNumber: string;
    buildingId?: string;
  }) => {
    if (!userAccountService) {
      throw new Error("USER_ACCOUNT_SERVICE_UNAVAILABLE");
    }

    const resolved = await userAccountService.resolveUserByIdentifier(
      input.phoneNumber
    );
    if (resolved.identifierType !== "phone" || !resolved.user) {
      return null;
    }

    if (resolved.user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }

    const requestedBuildingId = input.buildingId?.trim() || "";
    const normalizedHouse = normalizeHouseNumber(input.houseNumber);

    const records = listActiveCaretakerRecordsForUser(resolved.user.id).filter(
      (item) =>
        (!requestedBuildingId || item.buildingId === requestedBuildingId) &&
        buildingModules(item.buildingId).caretaker
    );
    if (records.length === 0) {
      return null;
    }

    const matches: Array<{
      record: CaretakerAccessRecord;
      building: NonNullable<Awaited<ReturnType<typeof store.getBuilding>>>;
    }> = [];

    for (const record of records) {
      if (
        record.verificationHouseNumber &&
        normalizeHouseNumber(record.verificationHouseNumber) !== normalizedHouse
      ) {
        continue;
      }

      const hasHouse =
        record.verificationHouseNumber.length > 0
          ? true
          : await buildingContainsHouseNumber(record.buildingId, normalizedHouse);
      if (!hasHouse) {
        continue;
      }

      const building = await store.getBuilding(record.buildingId);
      if (!building) {
        continue;
      }

      matches.push({
        record,
        building
      });
    }

    if (matches.length === 0) {
      return null;
    }

    if (matches.length > 1) {
      // The phone number resolves to one user account, and caretaker scope after
      // sign-in is derived from all approved building assignments on that user.
      // When the same user is approved on multiple buildings with the same house
      // number, pick the most recently approved match instead of blocking login.
      matches.sort((a, b) => b.record.approvedAt.localeCompare(a.record.approvedAt));
    }

    return {
      user: resolved.user,
      building: matches[0].building,
      record: matches[0].record,
      houseNumber: normalizedHouse
    };
  };

  const upsertCaretakerAccess = (
    record: Omit<CaretakerAccessRecord, "active" | "revokedAt">
  ): CaretakerAccessRecord => {
    const normalizedBuildingId = normalizeBuildingId(record.buildingId);
    const bucket =
      caretakerAccessByBuilding.get(normalizedBuildingId) ??
      new Map<string, CaretakerAccessRecord>();

    const next: CaretakerAccessRecord = {
      ...record,
      buildingId: normalizedBuildingId,
      verificationHouseNumber: normalizeHouseNumber(record.verificationHouseNumber),
      passwordSetupComplete: Boolean(record.passwordSetupComplete),
      active: true,
      revokedAt: undefined
    };

    bucket.set(record.userId, next);
    caretakerAccessByBuilding.set(normalizedBuildingId, bucket);
    persistCaretakerAccessState();
    return next;
  };

  const markCaretakerPasswordSetupComplete = (
    buildingId: string,
    userId: string
  ): CaretakerAccessRecord | null => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const bucket = caretakerAccessByBuilding.get(normalizedBuildingId);
    if (!bucket) {
      return null;
    }

    const existing = bucket.get(userId);
    if (!existing) {
      return null;
    }

    const updated: CaretakerAccessRecord = {
      ...existing,
      passwordSetupComplete: true,
      active: true
    };
    bucket.set(userId, updated);
    caretakerAccessByBuilding.set(normalizedBuildingId, bucket);
    persistCaretakerAccessState();
    return updated;
  };

  const revokeCaretakerAccess = (
    buildingId: string,
    userId: string
  ): CaretakerAccessRecord | null => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const bucket = caretakerAccessByBuilding.get(normalizedBuildingId);
    if (!bucket) {
      return null;
    }

    const existing = bucket.get(userId);
    if (!existing) {
      return null;
    }

    const revoked: CaretakerAccessRecord = {
      ...existing,
      active: false,
      revokedAt: new Date().toISOString()
    };
    bucket.set(userId, revoked);
    caretakerAccessByBuilding.set(normalizedBuildingId, bucket);
    persistCaretakerAccessState();
    return revoked;
  };

  const listCaretakerAccessRequests = (input?: {
    buildingId?: string;
    status?: CaretakerAccessRequestStatus;
  }): CaretakerAccessRequestRecord[] => {
    const normalizedBuildingId = input?.buildingId
      ? normalizeBuildingId(input.buildingId)
      : undefined;

    return [...caretakerAccessRequests.values()]
      .filter((item) => {
        if (normalizedBuildingId && item.buildingId !== normalizedBuildingId) {
          return false;
        }
        if (input?.status && item.status !== input.status) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .map((item) => ({ ...item }));
  };

  const findPendingCaretakerAccessRequest = (input: {
    userId: string;
    buildingId: string;
    houseNumber: string;
  }): CaretakerAccessRequestRecord | null => {
    const normalizedBuildingId = normalizeBuildingId(input.buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(input.houseNumber);

    for (const item of caretakerAccessRequests.values()) {
      if (
        item.userId === input.userId &&
        item.buildingId === normalizedBuildingId &&
        item.houseNumber === normalizedHouseNumber &&
        item.status === "pending"
      ) {
        return { ...item };
      }
    }

    return null;
  };

  const createCaretakerAccessRequest = (
    input: Omit<CaretakerAccessRequestRecord, "id" | "status" | "requestedAt">
  ): CaretakerAccessRequestRecord => {
    const existing = findPendingCaretakerAccessRequest(input);
    if (existing) {
      return existing;
    }

    const next: CaretakerAccessRequestRecord = {
      id: randomUUID(),
      userId: input.userId,
      buildingId: normalizeBuildingId(input.buildingId),
      houseNumber: normalizeHouseNumber(input.houseNumber),
      status: "pending",
      note: input.note,
      reviewerNote: undefined,
      requestedAt: new Date().toISOString(),
      reviewedAt: undefined,
      reviewedByRole: undefined,
      reviewedByUserId: undefined
    };

    caretakerAccessRequests.set(next.id, next);
    persistCaretakerAccessState();
    return { ...next };
  };

  const reviewCaretakerAccessRequest = (input: {
    requestId: string;
    status: Exclude<CaretakerAccessRequestStatus, "pending">;
    reviewedByRole: string;
    reviewedByUserId?: string;
    reviewerNote?: string;
  }): CaretakerAccessRequestRecord | null => {
    const existing = caretakerAccessRequests.get(input.requestId);
    if (!existing) {
      return null;
    }

    const updated: CaretakerAccessRequestRecord = {
      ...existing,
      status: input.status,
      reviewerNote: input.reviewerNote,
      reviewedAt: new Date().toISOString(),
      reviewedByRole: input.reviewedByRole,
      reviewedByUserId: input.reviewedByUserId
    };

    caretakerAccessRequests.set(input.requestId, updated);
    persistCaretakerAccessState();
    return { ...updated };
  };

  const mapCaretakerAccessRequestWithUser = (
    request: CaretakerAccessRequestRecord,
    user: {
      id: string;
      fullName: string;
      email: string;
      phone: string;
      role: UserRole;
      status: string;
    } | null
  ) => ({
    ...request,
    user: user
      ? {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status
        }
      : null
  });

  const approveCaretakerUserForBuilding = async (input: {
    building: NonNullable<Awaited<ReturnType<typeof store.getBuilding>>>;
    targetUser: {
      id: string;
      fullName: string;
      email: string;
      phone: string;
      role: UserRole;
      status: string;
    };
    verificationHouseNumber: string;
    approvedByRole: string;
    approvedByUserId?: string;
    note?: string;
  }) => {
    const verificationHouseNumber = normalizeHouseNumber(input.verificationHouseNumber);

    if (input.targetUser.status !== "active") {
      throw new Error("CARETAKER_TARGET_NOT_ACTIVE");
    }

    if (input.targetUser.role === "admin" || input.targetUser.role === "root_admin") {
      throw new Error("CARETAKER_TARGET_ROLE_CONFLICT");
    }

    const activeTenancy = await repositoryContext.prisma?.tenancy.findFirst({
      where: {
        userId: input.targetUser.id,
        active: true,
        buildingId: input.building.id
      },
      include: {
        unit: {
          select: {
            houseNumber: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (
      activeTenancy &&
      normalizeHouseNumber(activeTenancy.unit.houseNumber) !== verificationHouseNumber
    ) {
      throw new Error(
        `Selected account is currently resident of house ${normalizeHouseNumber(
          activeTenancy.unit.houseNumber
        )} in ${input.building.id}. Use that house number or choose the correct account.`
      );
    }

    return upsertCaretakerAccess({
      buildingId: input.building.id,
      userId: input.targetUser.id,
      verificationHouseNumber,
      passwordSetupComplete: false,
      approvedAt: new Date().toISOString(),
      approvedByRole: input.approvedByRole,
      approvedByUserId: input.approvedByUserId,
      note: input.note
    });
  };

  const memberRegistryKey = (buildingId: string, houseNumber: string) =>
    `${buildingId}::${normalizeHouseNumber(houseNumber)}`;
  const combinedUtilityChargeMonthKey = (
    buildingId: string,
    billingMonth: string
  ) => `${normalizeBuildingId(buildingId)}::${billingMonth}`;
  let warnedMissingHouseholdRegistryTable = false;
  const isMissingHouseholdRegistryTable = (error: unknown) => {
    if (!(error instanceof Error)) {
      return false;
    }

    const message = error.message || "";
    return (
      (message.includes("P2021") ||
        message.toLowerCase().includes("does not exist") ||
        message.toLowerCase().includes("relation")) &&
      message.includes("HouseholdMemberRegistry")
    );
  };

  const warnMissingHouseholdRegistryTable = () => {
    if (warnedMissingHouseholdRegistryTable) {
      return;
    }
    warnedMissingHouseholdRegistryTable = true;
    console.warn(
      "HouseholdMemberRegistry table is not available yet. Falling back to in-memory member registry. Run Prisma migrations to persist data."
    );
  };

  const listHouseholdMembersForBuilding = async (buildingId: string) => {
    if (repositoryContext.prisma) {
      try {
        const rows = await repositoryContext.prisma.householdMemberRegistry.findMany({
          where: { buildingId },
          select: {
            houseNumber: true,
            members: true,
            updatedAt: true
          }
        });

        return new Map(
          rows.map((item) => [
            normalizeHouseNumber(item.houseNumber),
            {
              buildingId,
              houseNumber: normalizeHouseNumber(item.houseNumber),
              members: item.members,
              updatedAt: item.updatedAt.toISOString()
            } satisfies HouseholdMemberRegistryRecord
          ])
        );
      } catch (error) {
        if (!isMissingHouseholdRegistryTable(error)) {
          throw error;
        }
        warnMissingHouseholdRegistryTable();
      }
    }

    const rows = new Map<string, HouseholdMemberRegistryRecord>();
    for (const item of householdMembersByUnit.values()) {
      if (item.buildingId !== buildingId) {
        continue;
      }
      rows.set(normalizeHouseNumber(item.houseNumber), item);
    }

    return rows;
  };

  const upsertHouseholdMembersForBuilding = async (
    buildingId: string,
    rows: Array<{ houseNumber: string; members: number }>
  ) => {
    if (rows.length === 0) {
      return;
    }

    const normalized = rows.map((item) => ({
      houseNumber: normalizeHouseNumber(item.houseNumber),
      members: item.members
    }));

    if (repositoryContext.prisma) {
      try {
        await repositoryContext.prisma.$transaction(
          normalized.map((item) =>
            repositoryContext.prisma!.householdMemberRegistry.upsert({
              where: {
                buildingId_houseNumber: {
                  buildingId,
                  houseNumber: item.houseNumber
                }
              },
              update: {
                members: item.members
              },
              create: {
                buildingId,
                houseNumber: item.houseNumber,
                members: item.members
              }
            })
          )
        );
      } catch (error) {
        if (!isMissingHouseholdRegistryTable(error)) {
          throw error;
        }
        warnMissingHouseholdRegistryTable();
      }
    }

    const now = new Date().toISOString();
    for (const item of normalized) {
      householdMembersByUnit.set(memberRegistryKey(buildingId, item.houseNumber), {
        buildingId,
        houseNumber: item.houseNumber,
        members: item.members,
        updatedAt: now
      });
    }
  };

  const listUtilityChargeDefaultsForBuilding = (buildingId: string) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const rows = new Map<string, UtilityChargeDefaultRecord>();
    for (const item of utilityChargeDefaultsByUnit.values()) {
      if (normalizeBuildingId(item.buildingId) !== normalizedBuildingId) {
        continue;
      }

      const normalizedHouse = normalizeHouseNumber(item.houseNumber);
      rows.set(normalizedHouse, {
        ...item,
        buildingId: normalizedBuildingId,
        houseNumber: normalizedHouse
      });
    }

    return rows;
  };

  const upsertUtilityChargeDefaultsForBuilding = (
    buildingId: string,
    rows: Array<{
      houseNumber: string;
      waterFixedChargeKsh?: number;
      electricityFixedChargeKsh?: number;
      combinedUtilityChargeKsh?: number;
    }>
  ) => {
    if (rows.length === 0) {
      return;
    }

    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const now = new Date().toISOString();
    for (const row of rows) {
      const houseNumber = normalizeHouseNumber(row.houseNumber);
      const key = memberRegistryKey(normalizedBuildingId, houseNumber);
      const current = utilityChargeDefaultsByUnit.get(key);
      utilityChargeDefaultsByUnit.set(key, {
        buildingId: normalizedBuildingId,
        houseNumber,
        waterFixedChargeKsh:
          row.waterFixedChargeKsh != null
            ? row.waterFixedChargeKsh
            : current?.waterFixedChargeKsh ?? 0,
        electricityFixedChargeKsh:
          row.electricityFixedChargeKsh != null
            ? row.electricityFixedChargeKsh
            : current?.electricityFixedChargeKsh ?? 0,
        combinedUtilityChargeKsh:
          row.combinedUtilityChargeKsh != null
            ? row.combinedUtilityChargeKsh
            : current?.combinedUtilityChargeKsh ?? 0,
        updatedAt: now
      });
    }

    syncCombinedUtilityChargeDefaultsToService();
    persistRuntimeQueuesState();
  };

  const toUtilityRateDefaultsRecord = (
    config: Pick<
      BuildingConfigurationRecord,
      | "buildingId"
      | "defaultWaterRatePerUnitKsh"
      | "defaultElectricityRatePerUnitKsh"
      | "updatedAt"
    >
  ): UtilityRateDefaultRecord | null => {
    if (
      config.defaultWaterRatePerUnitKsh == null &&
      config.defaultElectricityRatePerUnitKsh == null
    ) {
      return null;
    }

    return {
      buildingId: normalizeBuildingId(config.buildingId),
      waterRatePerUnitKsh:
        config.defaultWaterRatePerUnitKsh == null
          ? 0
          : Math.max(0, Number(config.defaultWaterRatePerUnitKsh)),
      electricityRatePerUnitKsh:
        config.defaultElectricityRatePerUnitKsh == null
          ? 0
          : Math.max(0, Number(config.defaultElectricityRatePerUnitKsh)),
      updatedAt: config.updatedAt
    };
  };

  const toUtilityFixedChargeDefaultsRecord = (
    config: Pick<
      BuildingConfigurationRecord,
      | "buildingId"
      | "defaultWaterFixedChargeKsh"
      | "defaultElectricityFixedChargeKsh"
      | "updatedAt"
    >
  ): UtilityFixedChargeDefaultRecord | null => {
    if (
      config.defaultWaterFixedChargeKsh == null &&
      config.defaultElectricityFixedChargeKsh == null
    ) {
      return null;
    }

    return {
      buildingId: normalizeBuildingId(config.buildingId),
      waterFixedChargeKsh:
        config.defaultWaterFixedChargeKsh == null
          ? 0
          : Math.max(0, Number(config.defaultWaterFixedChargeKsh)),
      electricityFixedChargeKsh:
        config.defaultElectricityFixedChargeKsh == null
          ? 0
          : Math.max(0, Number(config.defaultElectricityFixedChargeKsh)),
      updatedAt: config.updatedAt
    };
  };

  const syncUtilityPricingDefaultsForBuilding = (
    config: Pick<
      BuildingConfigurationRecord,
      | "buildingId"
      | "defaultWaterRatePerUnitKsh"
      | "defaultElectricityRatePerUnitKsh"
      | "defaultWaterFixedChargeKsh"
      | "defaultElectricityFixedChargeKsh"
      | "updatedAt"
    >
  ) => {
    const normalizedBuildingId = normalizeBuildingId(config.buildingId);
    const rateRecord = toUtilityRateDefaultsRecord(config);
    const fixedChargeRecord = toUtilityFixedChargeDefaultsRecord(config);

    if (rateRecord) {
      utilityRateDefaultsByBuilding.set(normalizedBuildingId, rateRecord);
    } else {
      utilityRateDefaultsByBuilding.delete(normalizedBuildingId);
    }

    if (fixedChargeRecord) {
      utilityFixedChargeDefaultsByBuilding.set(normalizedBuildingId, fixedChargeRecord);
    } else {
      utilityFixedChargeDefaultsByBuilding.delete(normalizedBuildingId);
    }
  };

  const getUtilityRateDefaultsForBuilding = (buildingId: string) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const record = utilityRateDefaultsByBuilding.get(normalizedBuildingId);
    if (!record) {
      return null;
    }

    return {
      ...record,
      buildingId: normalizedBuildingId
    };
  };

  const getUtilityFixedChargeDefaultsForBuilding = (buildingId: string) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const record = utilityFixedChargeDefaultsByBuilding.get(normalizedBuildingId);
    if (!record) {
      return null;
    }

    return {
      ...record,
      buildingId: normalizedBuildingId
    };
  };

  const getUtilityFixedChargeDefaultForHouse = (
    utilityType: "water" | "electricity",
    buildingId: string,
    houseNumber: string
  ) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const roomDefaults = utilityChargeDefaultsByUnit.get(
      memberRegistryKey(normalizedBuildingId, normalizedHouseNumber)
    );
    const roomValue =
      utilityType === "water"
        ? roomDefaults?.waterFixedChargeKsh
        : roomDefaults?.electricityFixedChargeKsh;

    if (Number.isFinite(Number(roomValue)) && Number(roomValue) > 0) {
      return Math.max(0, Number(roomValue));
    }

    const buildingDefaults = getUtilityFixedChargeDefaultsForBuilding(normalizedBuildingId);
    const buildingValue =
      utilityType === "water"
        ? buildingDefaults?.waterFixedChargeKsh
        : buildingDefaults?.electricityFixedChargeKsh;

    if (!Number.isFinite(Number(buildingValue))) {
      return undefined;
    }

    return Math.max(0, Number(buildingValue));
  };

  const upsertUtilityRateDefaultsForBuilding = async (
    buildingId: string,
    input: {
      waterRatePerUnitKsh?: number;
      electricityRatePerUnitKsh?: number;
    }
  ) => {
    if (!input) {
      return;
    }

    const hasWaterRate = input.waterRatePerUnitKsh != null;
    const hasElectricityRate = input.electricityRatePerUnitKsh != null;
    if (!hasWaterRate && !hasElectricityRate) {
      return;
    }

    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const current = utilityRateDefaultsByBuilding.get(normalizedBuildingId);
    const now = new Date().toISOString();

    const waterRatePerUnitKsh = Number(input.waterRatePerUnitKsh);
    const electricityRatePerUnitKsh = Number(input.electricityRatePerUnitKsh);

    if (buildingConfigurationService) {
      const updated = await buildingConfigurationService.updateForBuilding(
        normalizedBuildingId,
        {
          defaultWaterRatePerUnitKsh: hasWaterRate
            ? Number.isFinite(waterRatePerUnitKsh)
              ? Math.max(0, waterRatePerUnitKsh)
              : 0
            : undefined,
          defaultElectricityRatePerUnitKsh: hasElectricityRate
            ? Number.isFinite(electricityRatePerUnitKsh)
              ? Math.max(0, electricityRatePerUnitKsh)
              : 0
            : undefined
        }
      );
      syncUtilityPricingDefaultsForBuilding(updated);
      return;
    }

    utilityRateDefaultsByBuilding.set(normalizedBuildingId, {
      buildingId: normalizedBuildingId,
      waterRatePerUnitKsh: Number.isFinite(waterRatePerUnitKsh)
        ? Math.max(0, waterRatePerUnitKsh)
        : current?.waterRatePerUnitKsh ?? 0,
      electricityRatePerUnitKsh: Number.isFinite(electricityRatePerUnitKsh)
        ? Math.max(0, electricityRatePerUnitKsh)
        : current?.electricityRatePerUnitKsh ?? 0,
      updatedAt: now
    });

    persistRuntimeQueuesState();
  };

  const syncCombinedUtilityChargeDefaultsToService = () => {
    const monthlyRecords: CombinedUtilityChargeMonthlyAmount[] = [
      ...monthlyCombinedUtilityChargesByMonth.values()
    ].map((item) => ({
      buildingId: item.buildingId,
      billingMonth: item.billingMonth,
      amountKsh: item.amountKsh
    }));

    const roomRecords: CombinedUtilityChargeRoomAmount[] = [
      ...utilityChargeDefaultsByUnit.values()
    ].map((item) => ({
      buildingId: item.buildingId,
      houseNumber: item.houseNumber,
      amountKsh: item.combinedUtilityChargeKsh
    }));

    utilityBillingService.setCombinedChargeMonthlyAmounts(monthlyRecords);
    utilityBillingService.setCombinedChargeRoomAmounts(roomRecords);
  };

  const getMonthlyCombinedUtilityCharge = (
    buildingId: string,
    billingMonth: string
  ) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    return (
      monthlyCombinedUtilityChargesByMonth.get(
        combinedUtilityChargeMonthKey(normalizedBuildingId, billingMonth)
      ) ?? null
    );
  };

  const upsertMonthlyCombinedUtilityCharge = (
    buildingId: string,
    billingMonth: string,
    amountKsh: number
  ) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedAmount = Math.max(0, Math.round(Number(amountKsh) || 0));
    const record: MonthlyCombinedUtilityChargeRecord = {
      buildingId: normalizedBuildingId,
      billingMonth,
      amountKsh: normalizedAmount,
      updatedAt: new Date().toISOString()
    };

    monthlyCombinedUtilityChargesByMonth.set(
      combinedUtilityChargeMonthKey(normalizedBuildingId, billingMonth),
      record
    );
    syncCombinedUtilityChargeDefaultsToService();
    persistRuntimeQueuesState();

    return { ...record };
  };

  const applyUtilityBillDefaults = (
    utilityType: "water" | "electricity",
    buildingId: string,
    houseNumber: string,
    input: Partial<CreateUtilityBillInput>
  ): Partial<CreateUtilityBillInput> => {
    const resolved = { ...input };

    if (resolved.ratePerUnitKsh == null && resolved.currentReading != null) {
      const defaults = getUtilityRateDefaultsForBuilding(buildingId);
      const fallbackRaw =
        utilityType === "water"
          ? defaults?.waterRatePerUnitKsh ?? DEFAULT_WATER_RATE_PER_UNIT_KSH
          : defaults?.electricityRatePerUnitKsh;
      const fallback = Number(fallbackRaw);

      if (!Number.isFinite(fallback)) {
        const normalizedHouse = normalizeHouseNumber(houseNumber);
        throw new Error(
          `Current reading and rate per unit are required for metered ${utilityType} billing (${normalizedHouse}).`
        );
      }

      resolved.ratePerUnitKsh = fallback;
    }

    const hasMeteredFields =
      resolved.previousReading != null ||
      resolved.currentReading != null ||
      resolved.ratePerUnitKsh != null;
    if (!hasMeteredFields && resolved.fixedChargeKsh == null) {
      const defaultFixedChargeKsh = getUtilityFixedChargeDefaultForHouse(
        utilityType,
        buildingId,
        houseNumber
      );
      if (defaultFixedChargeKsh != null) {
        resolved.fixedChargeKsh = defaultFixedChargeKsh;
      }
    }

    return resolved;
  };

  const resolveUtilityBillInput = (
    utilityType: "water" | "electricity",
    buildingId: string,
    houseNumber: string,
    input: Partial<CreateUtilityBillInput>
  ): Partial<CreateUtilityBillInput> => {
    const resolved = applyUtilityBillDefaults(
      utilityType,
      buildingId,
      houseNumber,
      input
    );
    const requestedBillingMonth = String(resolved.billingMonth ?? "").trim();

    if (requestedBillingMonth) {
      return { ...resolved, billingMonth: requestedBillingMonth };
    }

    return {
      ...resolved,
      billingMonth: utilityBillingService.resolveNextBillMonth(
        utilityType,
        buildingId,
        houseNumber
      )
    };
  };

  const purgeRuntimeStateForBuilding = async (buildingId: string): Promise<void> => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    let runtimeQueuesChanged = false;

    for (const key of householdMembersByUnit.keys()) {
      if (!key.startsWith(`${normalizedBuildingId}::`)) {
        continue;
      }
      householdMembersByUnit.delete(key);
    }

    for (const key of utilityChargeDefaultsByUnit.keys()) {
      if (!key.startsWith(`${normalizedBuildingId}::`)) {
        continue;
      }
      utilityChargeDefaultsByUnit.delete(key);
      runtimeQueuesChanged = true;
    }

    if (utilityRateDefaultsByBuilding.delete(normalizedBuildingId)) {
      runtimeQueuesChanged = true;
    }

    utilityFixedChargeDefaultsByBuilding.delete(normalizedBuildingId);

    for (const key of monthlyCombinedUtilityChargesByMonth.keys()) {
      if (!key.startsWith(`${normalizedBuildingId}::`)) {
        continue;
      }
      monthlyCombinedUtilityChargesByMonth.delete(key);
      runtimeQueuesChanged = true;
    }

    for (const [checkoutRequestId, item] of pendingRentStkRequests.entries()) {
      if (normalizeBuildingId(item.buildingId) !== normalizedBuildingId) {
        continue;
      }
      pendingRentStkRequests.delete(checkoutRequestId);
      runtimeQueuesChanged = true;
    }

    for (const [checkoutRequestId, item] of pendingUtilityStkRequests.entries()) {
      if (normalizeBuildingId(item.buildingId) !== normalizedBuildingId) {
        continue;
      }
      pendingUtilityStkRequests.delete(checkoutRequestId);
      runtimeQueuesChanged = true;
    }

    for (const [requestId, item] of residentPasswordRecoveryRequests.entries()) {
      if (normalizeBuildingId(item.buildingId) !== normalizedBuildingId) {
        continue;
      }
      residentPasswordRecoveryRequests.delete(requestId);
      runtimeQueuesChanged = true;
    }

    const paymentAccessPurged = paymentAccessService.removeBuilding(normalizedBuildingId);
    const paymentProfilePurged = paymentProfileService.removeBuilding(normalizedBuildingId);
    const paymentInstructionPurged =
      paymentInstructionService.removeBuilding(normalizedBuildingId);
    const automaticMessageRulesPurged =
      automaticMessageRuleService.removeBuilding(normalizedBuildingId);
    const rentLedgerPurged = rentLedgerService.purgeBuilding(normalizedBuildingId);
    const utilityBillingPurged =
      utilityBillingService.purgeBuilding(normalizedBuildingId);
    const userSupportPurged = userSupportService.purgeBuilding(normalizedBuildingId);

    if (appStateService) {
      const persistTasks: Promise<unknown>[] = [];

      if (paymentAccessPurged) {
        persistTasks.push(
          appStateService.queueSetJson(
            PAYMENT_ACCESS_STATE_KEY,
            paymentAccessService.exportState()
          )
        );
      }
      if (paymentProfilePurged) {
        persistTasks.push(
          appStateService.queueSetJson(
            PAYMENT_PROFILE_STATE_KEY,
            paymentProfileService.exportState()
          )
        );
      }
      if (paymentInstructionPurged) {
        persistTasks.push(
          appStateService.queueSetJson(
            PAYMENT_INSTRUCTIONS_STATE_KEY,
            paymentInstructionService.exportState()
          )
        );
      }
      if (automaticMessageRulesPurged) {
        persistTasks.push(
          appStateService.queueSetJson(
            AUTOMATIC_MESSAGE_RULES_STATE_KEY,
            automaticMessageRuleService.exportState()
          )
        );
      }
      if (rentLedgerPurged) {
        persistTasks.push(
          appStateService.queueSetJson(RENT_LEDGER_STATE_KEY, rentLedgerService.exportState())
        );
      }
      if (utilityBillingPurged) {
        persistTasks.push(
          appStateService.queueSetJson(
            UTILITY_BILLING_STATE_KEY,
            utilityBillingService.exportState()
          )
        );
      }
      if (userSupportPurged) {
        persistTasks.push(
          appStateService.queueSetJson(USER_SUPPORT_STATE_KEY, userSupportService.exportState())
        );
      }

      await Promise.all(persistTasks);
    }

    await purgeUtilityBulkSubmissionAuditsForBuilding(normalizedBuildingId);

    if (runtimeQueuesChanged) {
      syncCombinedUtilityChargeDefaultsToService();
      persistRuntimeQueuesState();
    }
  };

  const purgeRuntimeStateForHouse = (buildingId: string, houseNumber: string) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const roomKey = memberRegistryKey(normalizedBuildingId, normalizedHouseNumber);
    let runtimeQueuesChanged = false;

    if (householdMembersByUnit.delete(roomKey)) {
      runtimeQueuesChanged = true;
    }

    if (utilityChargeDefaultsByUnit.delete(roomKey)) {
      runtimeQueuesChanged = true;
    }

    for (const [checkoutRequestId, item] of pendingRentStkRequests.entries()) {
      if (
        normalizeBuildingId(item.buildingId) === normalizedBuildingId &&
        normalizeHouseNumber(item.houseNumber) === normalizedHouseNumber
      ) {
        pendingRentStkRequests.delete(checkoutRequestId);
        runtimeQueuesChanged = true;
      }
    }

    for (const [checkoutRequestId, item] of pendingUtilityStkRequests.entries()) {
      if (
        normalizeBuildingId(item.buildingId) === normalizedBuildingId &&
        normalizeHouseNumber(item.houseNumber) === normalizedHouseNumber
      ) {
        pendingUtilityStkRequests.delete(checkoutRequestId);
        runtimeQueuesChanged = true;
      }
    }

    rentLedgerService.purgeHouse(normalizedBuildingId, normalizedHouseNumber);
    utilityBillingService.purgeHouse(normalizedBuildingId, normalizedHouseNumber);

    if (runtimeQueuesChanged) {
      syncCombinedUtilityChargeDefaultsToService();
      persistRuntimeQueuesState();
    }
  };

  const passwordRecoveryRateWindow = new Map<
    string,
    { windowStartMs: number; count: number }
  >();
  const accountPasswordRecoveryRateWindow = new Map<
    string,
    { windowStartMs: number; count: number }
  >();
  const authRouteRateWindow = new Map<string, { windowStartMs: number; count: number }>();
  const secureCookieOverride = parseBooleanEnv(process.env.HOUSING_COOKIE_SECURE);
  const sessionCookieDomain = normalizeCookieDomain(process.env.HOUSING_COOKIE_DOMAIN);
  const allowedCorsOrigins = parseAllowedOrigins(
    process.env.CORS_ORIGIN,
    process.env.BASE_URL
  );
  const configuredBaseUrl = normalizeOriginValue(process.env.BASE_URL);

  const shouldUseSecureCookies = (req: express.Request): boolean => {
    if (secureCookieOverride !== null) {
      return secureCookieOverride;
    }

    if (req.secure) {
      return true;
    }

    const forwardedProto = req.header("x-forwarded-proto");
    if (!forwardedProto) {
      return false;
    }

    return forwardedProto
      .split(",")
      .some((part) => part.trim().toLowerCase() === "https");
  };

  const buildSessionCookieOptions = (
    req: express.Request,
    maxAgeMs: number
  ): express.CookieOptions => ({
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(req),
    path: "/",
    maxAge: maxAgeMs,
    ...(sessionCookieDomain ? { domain: sessionCookieDomain } : {})
  });

  const clearSessionCookieOptions = (): express.CookieOptions => ({
    path: "/",
    ...(sessionCookieDomain ? { domain: sessionCookieDomain } : {})
  });

  const consumeWindowRateLimit = (
    bucket: Map<string, { windowStartMs: number; count: number }>,
    key: string,
    windowMs: number,
    maxPerWindow: number
  ): boolean => {
    const now = Date.now();
    const snapshot = bucket.get(key);

    if (!snapshot || now - snapshot.windowStartMs >= windowMs) {
      bucket.set(key, {
        windowStartMs: now,
        count: 1
      });
      return true;
    }

    if (snapshot.count >= maxPerWindow) {
      return false;
    }

    snapshot.count += 1;
    return true;
  };

  const hasCookieBackedSession = (req: express.Request): boolean => {
    const cookies = parseCookies(req.header("cookie"));
    return Boolean(cookies[adminSessionCookieName] || cookies[userSessionCookieName]);
  };

  const normalizeRequestOrigin = (req: express.Request): string | null => {
    const directOrigin = normalizeOriginValue(req.header("origin"));
    if (directOrigin) {
      return directOrigin;
    }

    return normalizeOriginValue(req.header("referer"));
  };

  const expectedOriginsForRequest = (req: express.Request): Set<string> => {
    const expected = new Set<string>(allowedCorsOrigins);
    const host = req.header("host");
    if (!host) {
      return expected;
    }

    const proto = shouldUseSecureCookies(req) ? "https" : "http";
    const normalized = normalizeOriginValue(`${proto}://${host}`);
    if (normalized) {
      expected.add(normalized);
    }

    return expected;
  };

  const resolvePublicRequestOrigin = (req: express.Request): string | null => {
    const host = req.header("host");
    if (host) {
      const normalized = normalizeOriginValue(`${req.protocol}://${host}`);
      if (normalized) {
        return normalized;
      }
    }

    return configuredBaseUrl;
  };

  const createPublicAssetUrl = (req: express.Request, relativePath: string): string => {
    const origin = resolvePublicRequestOrigin(req);
    return origin ? new URL(relativePath, origin).toString() : relativePath;
  };

  const parseMultipartFormData = async (req: express.Request): Promise<FormData> => {
    const origin = resolvePublicRequestOrigin(req) ?? `http://localhost:${port}`;
    const requestInit = {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: Readable.toWeb(req) as unknown as BodyInit,
      duplex: "half"
    } as RequestInit & { duplex: "half" };

    const requestUrl = new URL(req.originalUrl || req.url || "/", origin);
    const webRequest = new Request(requestUrl, requestInit);
    return webRequest.formData();
  };

  const rememberRentStkRequest = (
    checkoutRequestId: string,
    data: PendingRentStkRequest
  ) => {
    pendingRentStkRequests.set(checkoutRequestId, data);

    if (pendingRentStkRequests.size > 1000) {
      const now = Date.now();
      for (const [key, value] of pendingRentStkRequests.entries()) {
        if (now - new Date(value.initiatedAt).getTime() > 24 * 60 * 60 * 1000) {
          pendingRentStkRequests.delete(key);
        }
      }
    }

    persistRuntimeQueuesState();
  };

  const rememberUtilityStkRequest = (
    checkoutRequestId: string,
    data: PendingUtilityStkRequest
  ) => {
    pendingUtilityStkRequests.set(checkoutRequestId, data);

    if (pendingUtilityStkRequests.size > 1000) {
      const now = Date.now();
      for (const [key, value] of pendingUtilityStkRequests.entries()) {
        if (now - new Date(value.initiatedAt).getTime() > 24 * 60 * 60 * 1000) {
          pendingUtilityStkRequests.delete(key);
        }
      }
    }

    persistRuntimeQueuesState();
  };

  const rememberResidentPasswordRecoveryRequest = (
    request: ResidentPasswordRecoveryRequestRecord
  ) => {
    residentPasswordRecoveryRequests.set(request.id, request);

    if (residentPasswordRecoveryRequests.size > 2_000) {
      const entries = [...residentPasswordRecoveryRequests.values()].sort((a, b) =>
        b.requestedAt.localeCompare(a.requestedAt)
      );
      const keep = entries.slice(0, 2_000);
      residentPasswordRecoveryRequests.clear();
      for (const item of keep) {
        residentPasswordRecoveryRequests.set(item.id, item);
      }
    }

    persistRuntimeQueuesState();
  };

  const listResidentPasswordRecoveryRequests = (
    status?: ResidentPasswordRecoveryStatus,
    limit = 500
  ) => {
    const boundedLimit = Math.min(Math.max(Math.floor(limit), 1), 2_000);
    return [...residentPasswordRecoveryRequests.values()]
      .filter((item) => !status || item.status === status)
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .slice(0, boundedLimit);
  };

  const rememberAccountPasswordRecoveryRequest = (
    request: AccountPasswordRecoveryRequestRecord
  ) => {
    accountPasswordRecoveryRequests.set(request.id, request);

    if (accountPasswordRecoveryRequests.size > 2_000) {
      const entries = [...accountPasswordRecoveryRequests.values()].sort((a, b) =>
        b.requestedAt.localeCompare(a.requestedAt)
      );
      const keep = entries.slice(0, 2_000);
      accountPasswordRecoveryRequests.clear();
      for (const item of keep) {
        accountPasswordRecoveryRequests.set(item.id, item);
      }
    }

    persistRuntimeQueuesState();
  };

  const listAccountPasswordRecoveryRequests = (
    status?: AccountPasswordRecoveryStatus,
    limit = 500
  ) => {
    const boundedLimit = Math.min(Math.max(Math.floor(limit), 1), 2_000);
    return [...accountPasswordRecoveryRequests.values()]
      .filter((item) => !status || item.status === status)
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .slice(0, boundedLimit);
  };

  const captynWifiIntegrationService = createCaptynWifiIntegrationServiceFromEnv();
  if (!captynWifiIntegrationService.enabled) {
    console.warn(
      "CAPTYN_WIFI_API_URL or CAPTYN_WIFI_INTEGRATION_TOKEN is not set. Resident Wi-Fi status will not be available."
    );
  }

  const adminAuthService = new AdminAuthService({
    landlordToken,
    adminToken,
    rootAdminToken,
    landlordUsername,
    landlordPassword,
    adminUsername,
    adminPassword,
    rootAdminUsername,
    rootAdminPassword
  });
  const userAccountService = repositoryContext.prisma
    ? new UserAccountService(repositoryContext.prisma)
    : null;
  const buildingConfigurationService = repositoryContext.prisma
    ? new BuildingConfigurationService(repositoryContext.prisma)
    : null;
  const userSupportService = new UserSupportService();
  const ownerNotificationService = new OwnerNotificationService();
  const outboundMessageService = new OutboundMessageService();
  const messageDraftService = new MessageDraftService();
  const automaticMessageRuleService = new AutomaticMessageRuleService();
  // The "cleared / still due" line on payment receipts, month by month: e.g.
  // "Nov rent cleared. Due: Dec rent 3,000 overdue, Dec water 500. Total KSh 3,500."
  // `paid` says what the payment just covered, to name the months it cleared.
  const houseMonthlyStatus = (
    buildingId: string,
    houseNumber: string,
    paid: { rentKsh?: number; utilityAllocations?: UtilityPaymentAllocation[] } = {}
  ) => {
    const cleared: Array<{ month: string; label: string }> = [];
    const due: DueLine[] = [];
    const now = new Date();
    const rentDue = rentLedgerService.getRentDue(buildingId, houseNumber);
    if (paymentAccessService.isEnabled(buildingId, "rent") && rentDue) {
      const input = {
        monthlyRentKsh: rentDue.monthlyRentKsh,
        balanceKsh: Math.max(0, Number(rentDue.balanceKsh ?? 0)),
        cycleMonth: rentDue.currentBillingMonth,
        cycleDueDate: rentDue.dueDate,
        now,
        schedulePolicy: rentSchedulePolicyFor(buildingId, houseNumber),
        isBilled: (month: string) =>
          !isRoomBillingHeld({ buildingId, houseNumber, kind: "rent", billingMonth: month }),
        latePenaltyCharges: rentDue.latePenaltyCharges
      };
      const after = owedRentMonths(input);
      const paidRentKsh = Math.max(0, Math.round(Number(paid.rentKsh ?? 0)));
      if (paidRentKsh > 0) {
        const before = owedRentMonths({ ...input, balanceKsh: input.balanceKsh + paidRentKsh });
        for (const item of before.months) {
          if (!after.months.some((owed) => owed.month === item.month)) {
            cleared.push({ month: item.month, label: "rent" });
          }
        }
      }
      if (after.olderKsh > 0) {
        due.push({ month: "earlier", label: "rent", amountKsh: after.olderKsh, overdue: true });
      }
      for (const item of after.months) {
        due.push({ month: item.month, label: "rent", amountKsh: item.dueKsh, overdue: item.overdue, dueDate: item.dueDate });
      }
    }
    if (
      paymentAccessService.isEnabled(buildingId, "water") ||
      paymentAccessService.isEnabled(buildingId, "electricity")
    ) {
      const utilityLabel = (utilityType: string) =>
        utilityBillingService.isCombinedChargeBuilding(buildingId) ? "utilities" : utilityType;
      for (const allocation of paid.utilityAllocations ?? []) {
        if (Number(allocation.bill.balanceKsh ?? 0) <= 0) {
          cleared.push({ month: allocation.bill.billingMonth, label: utilityLabel(allocation.bill.utilityType) });
        }
      }
      for (const bill of utilityBillingService.listVisibleOpenBillsForHouse(buildingId, houseNumber)) {
        due.push({
          month: bill.billingMonth,
          label: utilityLabel(bill.utilityType),
          amountKsh: bill.balanceKsh,
          overdue: Date.parse(bill.dueDate) < now.getTime(),
          dueDate: bill.dueDate
        });
      }
    }
    const unique = (items: Array<{ month: string; label: string }>) =>
      items.filter((item, index) => items.findIndex((other) => other.month === item.month && other.label === item.label) === index);
    due.sort((a, b) => (a.month === "earlier" ? -1 : b.month === "earlier" ? 1 : a.month.localeCompare(b.month)));
    return formatMonthlyStatus({ cleared: unique(cleared).sort((a, b) => a.month.localeCompare(b.month)), due });
  };
  const rentPaymentBalanceMessage = (
    provider: string,
    amountKsh: number,
    rentAmountKsh: number,
    depositAmountKsh: number,
    house: { buildingId: string; houseNumber: string },
    depositBalanceKsh?: number
  ) =>
    formatRentPaymentReceipt({
      provider,
      amountKsh,
      rentAmountKsh,
      depositAmountKsh,
      rentDueNowKsh: rentLedgerService.getDueNowBreakdown(house.buildingId, house.houseNumber).amountDueNowKsh,
      statusLine: houseMonthlyStatus(house.buildingId, house.houseNumber, { rentKsh: rentAmountKsh }),
      depositBalanceKsh
    });
  const rentLedgerService = new RentLedgerService();
  rentLedgerService.setLatePenaltyPolicyResolver(
    (buildingId, houseNumber) => {
      const policy = rentLatePenaltyPoliciesByBuilding.get(normalizeBuildingId(buildingId)) ?? {
        enabled: false,
        amountKsh: 0,
        paymentWindowDays: 5,
        graceDays: 5
      };
      const roomGraceDays = rentGraceOverridesByHouse.get(rentPolicyKey(buildingId, houseNumber));
      return roomGraceDays == null ? policy : { ...policy, graceDays: roomGraceDays };
    }
  );
  const utilityBillingService = new UtilityBillingService();
  const paymentAccessService = new PaymentAccessService();
  const paymentProfileService = new PaymentProfileService();
  const paymentInstructionService = new PaymentInstructionService();
  const publicPaymentInstructionValue = (value: string | undefined) => {
    const normalized = String(value ?? "").trim();
    const lower = normalized.toLowerCase();
    if (
      !normalized ||
      lower.includes("your_") ||
      lower.includes("replace_me") ||
      lower.includes("changeme") ||
      lower.includes("change-me") ||
      normalized.includes("<") ||
      normalized.includes(">")
    ) {
      return "";
    }

    return normalized;
  };
  const buildBuildingPaymentInstructionPayload = (input: {
    buildingId: string;
    buildingName?: string;
    houseNumber?: string;
  }) => {
    const record = paymentInstructionService.getForBuilding(input.buildingId);
    const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
      input.buildingId,
      "/api/payments/mpesa/rent-callback"
    );
    const profile = buildingPaymentProfile.publicProfile;
    const profileForAccountReference = profile
      ? {
          ...profile,
          accountReferencePrefix:
            publicPaymentInstructionValue(profile.accountReferencePrefix) || undefined
        }
      : profile;
    const fallbackAccountReference = input.houseNumber
      ? buildRentAccountReference({
          houseNumber: input.houseNumber,
          assignment: buildingPaymentProfile.assignment,
          profile: profileForAccountReference
        })
      : publicPaymentInstructionValue(profile?.accountReferencePrefix) ||
        "Resident house number";
    const mpesaBusinessNumber =
      record.mpesaBusinessNumber ||
      publicPaymentInstructionValue(profile?.partyB) ||
      publicPaymentInstructionValue(profile?.shortCode);
    const mpesaAccountReference =
      record.mpesaAccountReference || fallbackAccountReference;
    const methodLabels: Record<
      BuildingPaymentInstructionsRecord["primaryMethod"],
      string
    > = {
      mpesa: "M-PESA",
      bank: "Bank transfer",
      cash: "Cash",
      manual: "Manual"
    };

    return {
      ...record,
      buildingName: input.buildingName ?? input.buildingId,
      methodLabel: methodLabels[record.primaryMethod],
      effective: {
        mpesaBusinessNumber,
        mpesaAccountReference,
        mpesaAccountName: record.mpesaAccountName || profile?.name || "",
        bankName: record.bankName || "",
        bankPaybillNumber: record.bankPaybillNumber || "",
        bankPaybillAccountReference: record.bankPaybillAccountReference || "",
        bankAccountName: record.bankAccountName || "",
        bankAccountNumber: record.bankAccountNumber || "",
        bankBranch: record.bankBranch || "",
        bankSwiftCode: record.bankSwiftCode || "",
        cashLocation: record.cashLocation || "",
        instructions: record.instructions || "",
        proofInstructions: record.proofInstructions || ""
      },
      paymentProfile: profile
        ? {
            id: profile.id,
            name: profile.name,
            shortCode: profile.shortCode,
            partyB: profile.partyB,
            isConfigured: profile.isConfigured
          }
        : null
    };
  };
  const residentNotificationPreferenceService =
    new ResidentNotificationPreferenceService();
  const appStateService = repositoryContext.prisma
    ? new AppStateService(repositoryContext.prisma)
    : null;
  const pushNotificationService = new PushNotificationService(
    pushVapidPublicKey && pushVapidPrivateKey && pushVapidSubject
      ? {
          publicKey: pushVapidPublicKey,
          privateKey: pushVapidPrivateKey,
          subject: pushVapidSubject
        }
      : null
  );
  const smsNotificationService = new SmsNotificationService({
    provider: smsProvider,
    apiKey: africasTalkingApiKey,
    username: africasTalkingUsername,
    senderId: africasTalkingSenderId,
    talksasaApiToken,
    talksasaSenderId,
    talksasaBaseUrl,
    talksasaSendPath,
    talksasaTimeoutMs
  });

  if (
    (pushVapidPublicKey || pushVapidPrivateKey) &&
    !pushNotificationService.isEnabled()
  ) {
    console.warn(
      "Housing web push is disabled because PUSH_VAPID_PUBLIC_KEY/PUSH_VAPID_PRIVATE_KEY are incomplete."
    );
  }

  if (
    (smsProvider ||
      talksasaApiToken ||
      talksasaSenderId ||
      africasTalkingApiKey ||
      africasTalkingUsername) &&
    !smsNotificationService.isEnabled()
  ) {
    console.warn(
      `Housing SMS is disabled because ${smsNotificationService.getProvider()} settings are incomplete.`
    );
  }

  type RoomBillingHoldScope = "rent" | "utilities" | "all";
  type RoomBillingHoldUtilityType = "water" | "electricity";
  type RoomBillingHoldCacheItem = {
    id: string;
    buildingId: string;
    houseNumber: string;
    scope: RoomBillingHoldScope;
    utilityType?: RoomBillingHoldUtilityType;
    startMonth: string;
    endMonth: string;
    reason?: string;
  };
  type RoomBillingChargeKind = "rent" | "utility";

  let roomBillingHoldCache: RoomBillingHoldCacheItem[] = [];
  let roomBillingHoldCacheLoadedAt = 0;
  const ROOM_BILLING_HOLD_CACHE_TTL_MS = 15_000;

  const normalizeRoomBillingHoldScope = (value: string): RoomBillingHoldScope => {
    const normalized = String(value ?? "").trim();
    if (normalized === "rent" || normalized === "utilities" || normalized === "all") {
      return normalized;
    }
    return "all";
  };

  const normalizeRoomBillingHoldUtilityType = (
    value: string | null | undefined
  ): RoomBillingHoldUtilityType | undefined => {
    const normalized = String(value ?? "").trim();
    if (normalized === "water" || normalized === "electricity") {
      return normalized;
    }
    return undefined;
  };

  const mapRoomBillingHold = (hold: {
    id: string;
    buildingId: string;
    houseNumber: string;
    scope: string;
    utilityType: string | null;
    startMonth: string;
    endMonth: string;
    reason: string | null;
    createdByUserId: string | null;
    createdByRole: string | null;
    createdByName: string | null;
    canceledAt: Date | null;
    canceledByUserId: string | null;
    canceledByRole: string | null;
    canceledByName: string | null;
    cancelReason: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) => ({
    id: hold.id,
    buildingId: hold.buildingId,
    houseNumber: hold.houseNumber,
    scope: normalizeRoomBillingHoldScope(hold.scope),
    utilityType: normalizeRoomBillingHoldUtilityType(hold.utilityType),
    startMonth: hold.startMonth,
    endMonth: hold.endMonth,
    reason: hold.reason ?? undefined,
    active: !hold.canceledAt,
    createdBy: {
      userId: hold.createdByUserId ?? undefined,
      role: hold.createdByRole ?? undefined,
      name: hold.createdByName ?? undefined
    },
    canceledBy: hold.canceledAt
      ? {
          userId: hold.canceledByUserId ?? undefined,
          role: hold.canceledByRole ?? undefined,
          name: hold.canceledByName ?? undefined
        }
      : undefined,
    cancelReason: hold.cancelReason ?? undefined,
    canceledAt: hold.canceledAt?.toISOString(),
    createdAt: hold.createdAt.toISOString(),
    updatedAt: hold.updatedAt.toISOString()
  });

  const roomBillingHoldMatchesCharge = (
    hold: RoomBillingHoldCacheItem,
    input: {
      buildingId: string;
      houseNumber: string;
      kind: RoomBillingChargeKind;
      billingMonth: string;
      utilityType?: RoomBillingHoldUtilityType;
    }
  ) => {
    if (hold.buildingId !== normalizeBuildingId(input.buildingId)) {
      return false;
    }
    if (hold.houseNumber !== normalizeHouseNumber(input.houseNumber)) {
      return false;
    }
    if (input.billingMonth < hold.startMonth || input.billingMonth > hold.endMonth) {
      return false;
    }
    if (input.kind === "rent") {
      return hold.scope === "rent" || hold.scope === "all";
    }
    if (hold.scope !== "utilities" && hold.scope !== "all") {
      return false;
    }
    return !hold.utilityType || hold.utilityType === input.utilityType;
  };

  // A house's rent/utilities billing for a month, from its active holds.
  const houseBillingStatusFor = (buildingId: string, houseNumber: string, month = billingMonthFromDate(new Date())) =>
    houseBillingStatus(
      roomBillingHoldCache.filter(
        (hold) => hold.buildingId === normalizeBuildingId(buildingId) && hold.houseNumber === normalizeHouseNumber(houseNumber)
      ),
      month
    );

  const isRoomBillingHeld = (input: {
    buildingId: string;
    houseNumber: string;
    kind: RoomBillingChargeKind;
    billingMonth: string;
    utilityType?: RoomBillingHoldUtilityType;
  }) =>
    roomBillingHoldCache.some((hold) => roomBillingHoldMatchesCharge(hold, input));

  const isBillingHoldOverrideRequested = (value: unknown) =>
    (value as { overrideBillingHold?: unknown } | null)?.overrideBillingHold === true;

  const refreshRoomBillingHoldCache = async (force = false) => {
    if (!repositoryContext.prisma) {
      roomBillingHoldCache = [];
      roomBillingHoldCacheLoadedAt = Date.now();
      return;
    }

    const now = Date.now();
    if (
      !force &&
      roomBillingHoldCacheLoadedAt > 0 &&
      now - roomBillingHoldCacheLoadedAt < ROOM_BILLING_HOLD_CACHE_TTL_MS
    ) {
      return;
    }

    try {
      const rows = await repositoryContext.prisma.roomBillingHold.findMany({
        where: {
          canceledAt: null
        },
        select: {
          id: true,
          buildingId: true,
          houseNumber: true,
          scope: true,
          utilityType: true,
          startMonth: true,
          endMonth: true,
          reason: true
        }
      });

      roomBillingHoldCache = rows.map((hold) => ({
        id: hold.id,
        buildingId: normalizeBuildingId(hold.buildingId),
        houseNumber: normalizeHouseNumber(hold.houseNumber),
        scope: normalizeRoomBillingHoldScope(hold.scope),
        utilityType: normalizeRoomBillingHoldUtilityType(hold.utilityType),
        startMonth: hold.startMonth,
        endMonth: hold.endMonth,
        reason: hold.reason ?? undefined
      }));
      roomBillingHoldCacheLoadedAt = now;
    } catch (error) {
      console.warn("Failed to refresh house billing hold cache:", error);
      roomBillingHoldCacheLoadedAt = now;
    }
  };

  const getHouseStandingForTenancy = async (buildingId: string, houseNumber: string, tenancyId: string) => {
    const prisma = repositoryContext.prisma;
    if (!prisma) throw new Error("House standing needs the database.");
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const agreement = await prisma.tenantAgreement.findUnique({
      where: { tenancyId },
      select: {
        identityNumber: true,
        depositKsh: true,
        depositPaidKsh: true,
        utilityDepositKsh: true,
        utilityDepositPaidKsh: true
      }
    });
    await refreshRoomBillingHoldCache();
    const standing = houseStandingReport({
      houseNumber: normalizedHouseNumber,
      rent: rentLedgerService.getRentDue(buildingId, normalizedHouseNumber),
      utilityBills: utilityBillingService.listResidentVisibleBillsForHouse(buildingId, normalizedHouseNumber, undefined, 60),
      deposit: agreement
    });
    return { agreement, standing };
  };

  rentLedgerService.setBillingHoldPredicate((input) =>
    isRoomBillingHeld({
      buildingId: input.buildingId,
      houseNumber: input.houseNumber,
      kind: "rent",
      billingMonth: input.billingMonth
    })
  );

  utilityBillingService.setBillingHoldPredicate((input) =>
    isRoomBillingHeld({
      buildingId: input.buildingId,
      houseNumber: input.houseNumber,
      kind: "utility",
      billingMonth: input.billingMonth,
      utilityType: input.utilityType
    })
  );

  const serializeCsvCell = (value: unknown): string => {
    const stringValue = String(value ?? "");
    if (!/[",\n]/.test(stringValue)) {
      return stringValue;
    }

    return `"${stringValue.replace(/"/g, '""')}"`;
  };

  const buildUtilityBulkSubmissionAuditCsv = (
    record: UtilityBulkSubmissionAuditRecord
  ): string => {
    const lines = [
      ["Audit ID", record.id],
      ["Created At", record.createdAt],
      ["Building ID", record.buildingId],
      ["Building Name", record.buildingName],
      ["Billing Month", record.billingMonth],
      ["Due Date", record.dueDate],
      ["Default Water Fixed Charge KSh", record.defaultWaterFixedChargeKsh ?? ""],
      [
        "Default Electricity Fixed Charge KSh",
        record.defaultElectricityFixedChargeKsh ?? ""
      ],
      ["Default Combined Charge KSh", record.defaultCombinedUtilityChargeKsh ?? ""],
      ["Monthly Combined Charge KSh", record.monthlyCombinedUtilityChargeKsh ?? ""],
      ["Water Rate Per Unit KSh", record.rateDefaults?.waterRatePerUnitKsh ?? ""],
      [
        "Electricity Rate Per Unit KSh",
        record.rateDefaults?.electricityRatePerUnitKsh ?? ""
      ],
      ["Note", record.note ?? ""],
      ["Status", record.result.status],
      ["Posted Count", record.result.postedCount],
      ["Requested Count", record.result.requestedCount],
      ["Completed At", record.result.completedAt ?? ""]
    ].map((row) => row.map(serializeCsvCell).join(","));

    lines.push("");
    lines.push(
      [
        "House",
        "Household Members",
        "Has Active Resident",
        "Water Meter",
        "Water Previous",
        "Water Current",
        "Water Fixed KSh",
        "Electricity Meter",
        "Electricity Previous",
        "Electricity Current",
        "Electricity Fixed KSh"
      ]
        .map(serializeCsvCell)
        .join(",")
    );

    for (const row of record.rows) {
      lines.push(
        [
          row.houseNumber,
          row.householdMembers ?? "",
          row.hasActiveResident ?? "",
          row.waterMeterNumber ?? "",
          row.waterPreviousReading ?? "",
          row.waterCurrentReading ?? "",
          row.waterFixedChargeKsh ?? "",
          row.electricityMeterNumber ?? "",
          row.electricityPreviousReading ?? "",
          row.electricityCurrentReading ?? "",
          row.electricityFixedChargeKsh ?? ""
        ]
          .map(serializeCsvCell)
          .join(",")
      );
    }

    if (record.result.failures.length > 0) {
      lines.push("");
      lines.push(serializeCsvCell("Failures"));
      for (const failure of record.result.failures) {
        lines.push(serializeCsvCell(failure));
      }
    }

    return lines.join("\n");
  };

  const listUtilityBulkSubmissionAudits = async (
    buildingId: string,
    limit = 20
  ): Promise<UtilityBulkSubmissionAuditRecord[]> => {
    if (!appStateService) {
      return [];
    }

    const state = await appStateService.getJson<UtilityBulkSubmissionAuditState>(
      UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY
    );
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);

    return (state?.submissions ?? [])
      .filter((item) => normalizeBuildingId(item.buildingId) === normalizedBuildingId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, boundedLimit);
  };

  const getUtilityBulkSubmissionAudit = async (
    buildingId: string,
    auditId: string
  ): Promise<UtilityBulkSubmissionAuditRecord | null> => {
    if (!appStateService) {
      return null;
    }

    const state = await appStateService.getJson<UtilityBulkSubmissionAuditState>(
      UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY
    );
    const normalizedBuildingId = normalizeBuildingId(buildingId);

    return (
      (state?.submissions ?? []).find(
        (item) =>
          normalizeBuildingId(item.buildingId) === normalizedBuildingId && item.id === auditId
      ) ?? null
    );
  };

  const createUtilityBulkSubmissionAudit = async (
    building: { id: string; name: string },
    input: LandlordUtilityBulkSubmissionAuditCreateInput,
    actor: { role?: string; userId?: string }
  ): Promise<UtilityBulkSubmissionAuditRecord> => {
    if (!appStateService) {
      throw new Error("Bulk utility audit requires database connection.");
    }

    const createdByRole: UtilityBulkSubmissionAuditRecord["createdByRole"] =
      actor.role === "caretaker" ||
      actor.role === "admin" ||
      actor.role === "root_admin"
        ? actor.role
        : "landlord";

    const record: UtilityBulkSubmissionAuditRecord = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      createdByRole,
      createdByUserId: actor.userId,
      buildingId: building.id,
      buildingName: building.name,
      billingMonth: input.billingMonth,
      dueDate: input.dueDate,
      note: input.note?.trim() || undefined,
      defaultWaterFixedChargeKsh:
        input.defaultWaterFixedChargeKsh == null
          ? null
          : Math.max(0, Number(input.defaultWaterFixedChargeKsh)),
      defaultElectricityFixedChargeKsh:
        input.defaultElectricityFixedChargeKsh == null
          ? null
          : Math.max(0, Number(input.defaultElectricityFixedChargeKsh)),
      defaultCombinedUtilityChargeKsh:
        input.defaultCombinedUtilityChargeKsh == null
          ? null
          : Math.max(0, Math.round(input.defaultCombinedUtilityChargeKsh)),
      monthlyCombinedUtilityChargeKsh:
        input.monthlyCombinedUtilityChargeKsh == null
          ? null
          : Math.max(0, Math.round(input.monthlyCombinedUtilityChargeKsh)),
      rateDefaults: input.rateDefaults
        ? {
            waterRatePerUnitKsh:
              input.rateDefaults.waterRatePerUnitKsh == null
                ? undefined
                : Math.max(0, Number(input.rateDefaults.waterRatePerUnitKsh)),
            electricityRatePerUnitKsh:
              input.rateDefaults.electricityRatePerUnitKsh == null
                ? undefined
                : Math.max(0, Number(input.rateDefaults.electricityRatePerUnitKsh))
          }
        : undefined,
      rows: input.rows.map((row) => ({
        houseNumber: normalizeHouseNumber(row.houseNumber),
        householdMembers:
          typeof row.householdMembers === "number" ? Math.max(0, row.householdMembers) : undefined,
        hasActiveResident:
          typeof row.hasActiveResident === "boolean" ? row.hasActiveResident : undefined,
        waterMeterNumber: row.waterMeterNumber?.trim() || undefined,
        waterPreviousReading:
          row.waterPreviousReading == null ? undefined : Number(row.waterPreviousReading),
        waterCurrentReading:
          row.waterCurrentReading == null ? undefined : Number(row.waterCurrentReading),
        waterFixedChargeKsh:
          row.waterFixedChargeKsh == null ? undefined : Number(row.waterFixedChargeKsh),
        electricityMeterNumber: row.electricityMeterNumber?.trim() || undefined,
        electricityPreviousReading:
          row.electricityPreviousReading == null
            ? undefined
            : Number(row.electricityPreviousReading),
        electricityCurrentReading:
          row.electricityCurrentReading == null
            ? undefined
            : Number(row.electricityCurrentReading),
        electricityFixedChargeKsh:
          row.electricityFixedChargeKsh == null
            ? undefined
            : Number(row.electricityFixedChargeKsh)
      })),
      result: {
        status: "pending",
        postedCount: 0,
        requestedCount: 0,
        failures: []
      }
    };

    await appStateService.queueUpdateJson<UtilityBulkSubmissionAuditState>(
      UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY,
      (current) => ({
        submissions: [record, ...(current?.submissions ?? [])].slice(0, 200)
      })
    );

    return record;
  };

  const finalizeUtilityBulkSubmissionAudit = async (
    buildingId: string,
    auditId: string,
    input: LandlordUtilityBulkSubmissionAuditFinalizeInput
  ): Promise<UtilityBulkSubmissionAuditRecord | null> => {
    if (!appStateService) {
      return null;
    }

    let updatedRecord: UtilityBulkSubmissionAuditRecord | null = null;
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    await appStateService.queueUpdateJson<UtilityBulkSubmissionAuditState>(
      UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY,
      (current) => {
        const submissions = (current?.submissions ?? []).map((item) => {
          if (
            item.id !== auditId ||
            normalizeBuildingId(item.buildingId) !== normalizedBuildingId
          ) {
            return item;
          }

          updatedRecord = {
            ...item,
            result: {
              status: input.status,
              postedCount: input.postedCount,
              requestedCount: input.requestedCount,
              failures: [...input.failures],
              completedAt: input.completedAt ?? new Date().toISOString()
            }
          };
          return updatedRecord;
        });

        return { submissions };
      }
    );

    return updatedRecord;
  };

  const purgeUtilityBulkSubmissionAuditsForBuilding = async (
    buildingId: string
  ): Promise<void> => {
    if (!appStateService) {
      return;
    }

    const normalizedBuildingId = normalizeBuildingId(buildingId);
    await appStateService.queueUpdateJson<UtilityBulkSubmissionAuditState>(
      UTILITY_BULK_SUBMISSION_AUDIT_STATE_KEY,
      (current) => ({
        submissions: (current?.submissions ?? []).filter(
          (item) => normalizeBuildingId(item.buildingId) !== normalizedBuildingId
        )
      })
    );
  };

  const syncDerivedBuildingConfigurationState = async () => {
    const buildings = await store.listBuildings();
    if (!buildingConfigurationService) {
      utilityBillingService.setCombinedChargeBuildingIds([]);
      utilityBillingService.setCombinedChargeBuildingAmounts([]);
      utilityRateDefaultsByBuilding.clear();
      utilityFixedChargeDefaultsByBuilding.clear();
      rentLatePenaltyPoliciesByBuilding.clear();
      rentGraceOverridesByHouse.clear();
      buildingModulesById.clear();
      utilityBillingService.setBalanceVisibleDays([]);
      return;
    }

    const legacyPaymentAccessState = paymentAccessService.exportState();
    if (legacyPaymentAccessState.records.length > 0) {
      await buildingConfigurationService.syncLegacyPaymentAccess(
        legacyPaymentAccessState.records
      );
    }

    await buildingConfigurationService.ensureDefaultsForBuildings(buildings);

    const configs = await buildingConfigurationService.listForBuildings(
      buildings.map((item) => item.id)
    );

    if (configs.length > 0) {
      paymentAccessService.importState({
        records: configs.map(toPaymentAccessRecord)
      });
    }

    utilityRateDefaultsByBuilding.clear();
    utilityFixedChargeDefaultsByBuilding.clear();
    rentLatePenaltyPoliciesByBuilding.clear();
    rentGraceOverridesByHouse.clear();
    buildingModulesById.clear();
    buildingsInSetup.clear();
    buildingOwnerById.clear();
    for (const building of buildings) {
      if (building.landlordUserId) {
        buildingOwnerById.set(normalizeBuildingId(building.id), building.landlordUserId);
      }
    }
    for (const item of configs) {
      buildingModulesById.set(normalizeBuildingId(item.buildingId), toBuildingModules(item));
      if (isBuildingSetupInProgress(item.metadata)) {
        buildingsInSetup.add(normalizeBuildingId(item.buildingId));
      }
      syncUtilityPricingDefaultsForBuilding(item);
      rentLatePenaltyPoliciesByBuilding.set(normalizeBuildingId(item.buildingId), {
        enabled: Boolean(item.lateRentPenaltyEnabled),
        amountKsh: Math.max(0, Math.round(Number(item.lateRentPenaltyAmountKsh ?? 0))),
        paymentWindowDays: Math.min(31, Math.max(1, Math.round(Number(item.rentPaymentWindowDays ?? 5)))),
        graceDays: Math.max(0, Math.round(Number(item.rentGraceDays ?? 0)))
      });
    }
    if (repositoryContext.prisma) {
      const roomRentDefaults = await repositoryContext.prisma.roomRentDefault.findMany({
        where: { buildingId: { in: buildings.map((building) => building.id) }, active: true },
        select: { buildingId: true, houseNumber: true, graceDays: true }
      });
      for (const item of roomRentDefaults) {
        if (item.graceDays != null) {
          rentGraceOverridesByHouse.set(
            rentPolicyKey(item.buildingId, item.houseNumber),
            Math.min(31, Math.max(0, Math.round(item.graceDays)))
          );
        }
      }
    }

    utilityBillingService.setBalanceVisibleDays(
      configs.map((item) => ({
        buildingId: item.buildingId,
        days: item.utilityBalanceVisibleDays
      }))
    );
    utilityBillingService.setCombinedChargeBuildingIds(
      configs
        .filter((item) => item.utilityBillingMode === "combined_charge")
        .map((item) => item.buildingId)
    );
    utilityBillingService.setCombinedChargeBuildingAmounts(
      configs
        .filter((item) => item.defaultCombinedUtilityChargeKsh != null)
        .map(
          (item): CombinedUtilityChargeBuildingAmount => ({
            buildingId: item.buildingId,
            amountKsh: Number(item.defaultCombinedUtilityChargeKsh)
          })
        )
    );
  };

  const migrateLegacyUtilityRateDefaultsToBuildingConfiguration = async () => {
    if (!buildingConfigurationService || utilityRateDefaultsByBuilding.size === 0) {
      return false;
    }

    const buildings = await store.listBuildings();
    if (buildings.length === 0) {
      utilityRateDefaultsByBuilding.clear();
      return true;
    }

    await buildingConfigurationService.ensureDefaultsForBuildings(buildings);
    const configs = await buildingConfigurationService.listForBuildings(
      buildings.map((item) => item.id)
    );
    const configByBuildingId = new Map(
      configs.map((item) => [normalizeBuildingId(item.buildingId), item])
    );

    let updated = false;
    for (const [buildingId, legacyDefaults] of utilityRateDefaultsByBuilding.entries()) {
      const config = configByBuildingId.get(buildingId);
      if (!config) {
        continue;
      }

      const nextWaterRate =
        Number.isFinite(Number(legacyDefaults.waterRatePerUnitKsh)) &&
        Number(legacyDefaults.waterRatePerUnitKsh) >= 0
          ? Math.max(0, Number(legacyDefaults.waterRatePerUnitKsh))
          : undefined;
      const nextElectricityRate =
        Number.isFinite(Number(legacyDefaults.electricityRatePerUnitKsh)) &&
        Number(legacyDefaults.electricityRatePerUnitKsh) >= 0
          ? Math.max(0, Number(legacyDefaults.electricityRatePerUnitKsh))
          : undefined;

      const shouldUpdateWaterRate =
        nextWaterRate != null &&
        (config.defaultWaterRatePerUnitKsh == null ||
          Number(config.defaultWaterRatePerUnitKsh) === DEFAULT_WATER_RATE_PER_UNIT_KSH);
      const shouldUpdateElectricityRate =
        nextElectricityRate != null && config.defaultElectricityRatePerUnitKsh == null;

      if (!shouldUpdateWaterRate && !shouldUpdateElectricityRate) {
        continue;
      }

      const migrated = await buildingConfigurationService.updateForBuilding(buildingId, {
        defaultWaterRatePerUnitKsh: shouldUpdateWaterRate ? nextWaterRate : undefined,
        defaultElectricityRatePerUnitKsh: shouldUpdateElectricityRate
          ? nextElectricityRate
          : undefined
      });
      configByBuildingId.set(buildingId, migrated);
      updated = true;
    }

    if (utilityRateDefaultsByBuilding.size > 0) {
      utilityRateDefaultsByBuilding.clear();
      updated = true;
    }

    return updated;
  };

  if (appStateService) {
    try {
      const loadAppStateJsonSafely = async <T>(key: string) => {
        try {
          return await appStateService.getJson<T>(key);
        } catch (error) {
          console.error(`Failed to load AppState key ${key}.`, error);
          return null;
        }
      };

      const [
        adminAuthState,
        rentState,
        rentPaymentArrangementState,
        utilityState,
        userSupportState,
        paymentAccessState,
        paymentProfileState,
        paymentInstructionsState,
        caretakerAccessState,
        buildingExpenditureState,
        runtimeQueuesState,
        pushSubscriptionState,
        residentNotificationPreferenceState,
        ownerNotificationState,
        outboundMessageState,
        messageDraftState,
        automaticMessageRuleState
      ] = await Promise.all([
        loadAppStateJsonSafely<AdminAuthPersistedState>(ADMIN_AUTH_STATE_KEY),
        loadAppStateJsonSafely<RentLedgerPersistedState>(RENT_LEDGER_STATE_KEY),
        loadAppStateJsonSafely<Array<{ id: string; buildingId: string; houseNumber: string; residentUserId?: string; balanceAtPromiseKsh: number; promisedDate: string; note?: string; status: "active" | "fulfilled" | "missed" | "cancelled"; createdAt: string; updatedAt: string; createdByName: string }>>(RENT_PAYMENT_ARRANGEMENTS_STATE_KEY),
        loadAppStateJsonSafely<UtilityBillingPersistedState>(
          UTILITY_BILLING_STATE_KEY
        ),
        loadAppStateJsonSafely<UserSupportPersistedState>(USER_SUPPORT_STATE_KEY),
        loadAppStateJsonSafely<PaymentAccessPersistedState>(
          PAYMENT_ACCESS_STATE_KEY
        ),
        loadAppStateJsonSafely<PaymentProfilePersistedState>(
          PAYMENT_PROFILE_STATE_KEY
        ),
        loadAppStateJsonSafely<PaymentInstructionsPersistedState>(
          PAYMENT_INSTRUCTIONS_STATE_KEY
        ),
        loadAppStateJsonSafely<CaretakerAccessPersistedState>(
          CARETAKER_ACCESS_STATE_KEY
        ),
        loadAppStateJsonSafely<BuildingExpenditurePersistedState>(
          BUILDING_EXPENDITURE_STATE_KEY
        ),
        loadAppStateJsonSafely<RuntimeQueuesPersistedState>(RUNTIME_QUEUES_STATE_KEY),
        loadAppStateJsonSafely<PushSubscriptionPersistedState>(
          PUSH_SUBSCRIPTIONS_STATE_KEY
        ),
        loadAppStateJsonSafely<ResidentNotificationPreferencePersistedState>(
          RESIDENT_NOTIFICATION_PREFERENCES_STATE_KEY
        ),
        loadAppStateJsonSafely<OwnerNotificationPersistedState>(
          OWNER_NOTIFICATIONS_STATE_KEY
        ),
        loadAppStateJsonSafely<OutboundMessagePersistedState>(
          OUTBOUND_MESSAGES_STATE_KEY
        ),
        loadAppStateJsonSafely<MessageDraftPersistedState>(MESSAGE_DRAFTS_STATE_KEY),
        loadAppStateJsonSafely<AutomaticMessageRulePersistedState>(
          AUTOMATIC_MESSAGE_RULES_STATE_KEY
        )
      ]);

      adminAuthService.importState(adminAuthState);
      rentLedgerService.importState(rentState);
      rentPaymentArrangements.clear();
      for (const item of Array.isArray(rentPaymentArrangementState) ? rentPaymentArrangementState : []) {
        if (!item?.buildingId || !item?.houseNumber || !item?.promisedDate) continue;
        rentPaymentArrangements.set(rentPaymentArrangementKey(item.buildingId, item.houseNumber), item);
      }
      houseAbsenceNotices.clear();
      const absenceState = await loadAppStateJsonSafely<AbsenceNotice[]>(HOUSE_ABSENCE_NOTICES_STATE_KEY);
      for (const item of Array.isArray(absenceState) ? absenceState : []) {
        if (item?.id && item.buildingId && item.houseNumber) houseAbsenceNotices.set(item.id, item);
      }
      const utilityStateNormalized = utilityBillingService.importState(utilityState);
      userSupportService.importState(userSupportState);
      paymentAccessService.importState(paymentAccessState);
      paymentProfileService.importState(paymentProfileState);
      paymentInstructionService.importState(paymentInstructionsState);
      pushNotificationService.importState(pushSubscriptionState);
      residentNotificationPreferenceService.importState(
        residentNotificationPreferenceState
      );
      ownerNotificationService.importState(ownerNotificationState);
      outboundMessageService.importState(outboundMessageState);
      messageDraftService.importState(messageDraftState);
      automaticMessageRuleService.importState(automaticMessageRuleState);
      importCaretakerAccessState(caretakerAccessState);
      importBuildingExpenditureState(buildingExpenditureState);
      await syncDerivedBuildingConfigurationState();

      if (runtimeQueuesState) {
        if (Array.isArray(runtimeQueuesState.pendingRentStkRequests)) {
          for (const item of runtimeQueuesState.pendingRentStkRequests) {
            if (!item?.checkoutRequestId || !item?.data) {
              continue;
            }
            pendingRentStkRequests.set(item.checkoutRequestId, {
              ...item.data,
              buildingId: normalizeBuildingId(item.data.buildingId),
              houseNumber: normalizeHouseNumber(item.data.houseNumber)
            });
          }
        }

        if (Array.isArray(runtimeQueuesState.pendingUtilityStkRequests)) {
          for (const item of runtimeQueuesState.pendingUtilityStkRequests) {
            if (!item?.checkoutRequestId || !item?.data) {
              continue;
            }
            pendingUtilityStkRequests.set(item.checkoutRequestId, {
              ...item.data,
              buildingId: normalizeBuildingId(item.data.buildingId),
              houseNumber: normalizeHouseNumber(item.data.houseNumber)
            });
          }
        }

        if (Array.isArray(runtimeQueuesState.residentPasswordRecoveryRequests)) {
          for (const item of runtimeQueuesState.residentPasswordRecoveryRequests) {
            if (!item?.id) {
              continue;
            }
            residentPasswordRecoveryRequests.set(item.id, item);
          }
        }

        if (Array.isArray(runtimeQueuesState.residentPaymentReports)) {
          for (const item of runtimeQueuesState.residentPaymentReports) {
            if (!item?.id || !item.buildingId || !item.houseNumber || !item.residentUserId) {
              continue;
            }
            const legacyUtilityType = item.paymentType === "water" || item.paymentType === "electricity"
              ? item.paymentType
              : undefined;
            residentPaymentReports.set(item.id, {
              ...item,
              paymentType:
                item.paymentType === "rent" ||
                item.paymentType === "rent_deposit" ||
                item.paymentType === "utility_deposit"
                  ? item.paymentType
                  : "utilities",
              utilityType: item.utilityType ?? legacyUtilityType,
              buildingId: normalizeBuildingId(item.buildingId),
              houseNumber: normalizeHouseNumber(item.houseNumber)
            });
          }
        }

        if (Array.isArray(runtimeQueuesState.accountPasswordRecoveryRequests)) {
          for (const item of runtimeQueuesState.accountPasswordRecoveryRequests) {
            if (!item?.id) {
              continue;
            }
            accountPasswordRecoveryRequests.set(item.id, item);
          }
        }

        if (Array.isArray(runtimeQueuesState.utilityChargeDefaults)) {
          for (const item of runtimeQueuesState.utilityChargeDefaults) {
            if (!item?.buildingId || !item?.houseNumber) {
              continue;
            }

            const buildingId = normalizeBuildingId(item.buildingId);
            const houseNumber = normalizeHouseNumber(item.houseNumber);
            const waterFixedChargeKsh = Number(item.waterFixedChargeKsh ?? 0);
            const electricityFixedChargeKsh = Number(
              item.electricityFixedChargeKsh ?? 0
            );
            const combinedUtilityChargeKsh = Number(item.combinedUtilityChargeKsh ?? 0);
            utilityChargeDefaultsByUnit.set(memberRegistryKey(buildingId, houseNumber), {
              buildingId,
              houseNumber,
              waterFixedChargeKsh: Number.isFinite(waterFixedChargeKsh)
                ? Math.max(0, waterFixedChargeKsh)
                : 0,
              electricityFixedChargeKsh: Number.isFinite(electricityFixedChargeKsh)
                ? Math.max(0, electricityFixedChargeKsh)
                : 0,
              combinedUtilityChargeKsh: Number.isFinite(combinedUtilityChargeKsh)
                ? Math.max(0, combinedUtilityChargeKsh)
                : 0,
              updatedAt: item.updatedAt || new Date().toISOString()
            });
          }
        }

        if (Array.isArray(runtimeQueuesState.utilityRateDefaults)) {
          for (const item of runtimeQueuesState.utilityRateDefaults) {
            if (!item?.buildingId) {
              continue;
            }

            const buildingId = normalizeBuildingId(item.buildingId);
            const waterRatePerUnitKsh = Number(item.waterRatePerUnitKsh ?? 0);
            const electricityRatePerUnitKsh = Number(item.electricityRatePerUnitKsh ?? 0);

            utilityRateDefaultsByBuilding.set(buildingId, {
              buildingId,
              waterRatePerUnitKsh: Number.isFinite(waterRatePerUnitKsh)
                ? Math.max(0, waterRatePerUnitKsh)
                : 0,
              electricityRatePerUnitKsh: Number.isFinite(electricityRatePerUnitKsh)
                ? Math.max(0, electricityRatePerUnitKsh)
                : 0,
              updatedAt: item.updatedAt || new Date().toISOString()
            });
          }
        }

        if (Array.isArray(runtimeQueuesState.monthlyCombinedUtilityCharges)) {
          for (const item of runtimeQueuesState.monthlyCombinedUtilityCharges) {
            if (!item?.buildingId || !item?.billingMonth) {
              continue;
            }

            const buildingId = normalizeBuildingId(item.buildingId);
            const amountKsh = Number(item.amountKsh ?? 0);
            if (!Number.isFinite(amountKsh) || amountKsh <= 0) {
              continue;
            }

            monthlyCombinedUtilityChargesByMonth.set(
              combinedUtilityChargeMonthKey(buildingId, item.billingMonth),
              {
                buildingId,
                billingMonth: item.billingMonth,
                amountKsh: Math.max(0, Math.round(amountKsh)),
                updatedAt: item.updatedAt || new Date().toISOString()
              }
            );
          }
        }
      }

      if (await migrateLegacyUtilityRateDefaultsToBuildingConfiguration()) {
        await syncDerivedBuildingConfigurationState();
      }

      syncCombinedUtilityChargeDefaultsToService();

      const queuePersist = (key: string, state: unknown) =>
        appStateService.queueSetJson(key, state);

      adminAuthService.setStateChangeHandler((state) =>
        queuePersist(ADMIN_AUTH_STATE_KEY, state)
      );
      rentLedgerService.setStateChangeHandler((state) =>
        queuePersist(RENT_LEDGER_STATE_KEY, state)
      );
      utilityBillingService.setStateChangeHandler((state) =>
        queuePersist(UTILITY_BILLING_STATE_KEY, state)
      );
      userSupportService.setStateChangeHandler((state) =>
        queuePersist(USER_SUPPORT_STATE_KEY, state)
      );
      paymentAccessService.setStateChangeHandler((state) =>
        queuePersist(PAYMENT_ACCESS_STATE_KEY, state)
      );
      paymentProfileService.setStateChangeHandler((state) =>
        queuePersist(PAYMENT_PROFILE_STATE_KEY, state)
      );
      paymentInstructionService.setStateChangeHandler((state) =>
        queuePersist(PAYMENT_INSTRUCTIONS_STATE_KEY, state)
      );
      pushNotificationService.setStateChangeHandler((state) =>
        queuePersist(PUSH_SUBSCRIPTIONS_STATE_KEY, state)
      );
      residentNotificationPreferenceService.setStateChangeHandler((state) =>
        queuePersist(RESIDENT_NOTIFICATION_PREFERENCES_STATE_KEY, state)
      );
      ownerNotificationService.setStateChangeHandler((state) =>
        queuePersist(OWNER_NOTIFICATIONS_STATE_KEY, state)
      );
      outboundMessageService.setStateChangeHandler((state) =>
        queuePersist(OUTBOUND_MESSAGES_STATE_KEY, state)
      );
      messageDraftService.setStateChangeHandler((state) =>
        queuePersist(MESSAGE_DRAFTS_STATE_KEY, state)
      );
      automaticMessageRuleService.setStateChangeHandler((state) =>
        queuePersist(AUTOMATIC_MESSAGE_RULES_STATE_KEY, state)
      );

      if (utilityStateNormalized) {
        await appStateService.queueSetJson(
          UTILITY_BILLING_STATE_KEY,
          utilityBillingService.exportState()
        );
      }
      persistCaretakerAccessState = () => {
        void queuePersist(
          CARETAKER_ACCESS_STATE_KEY,
          exportCaretakerAccessState()
        );
      };
      persistBuildingExpenditureState = () => {
        return queuePersist(
          BUILDING_EXPENDITURE_STATE_KEY,
          exportBuildingExpenditureState()
        );
      };
      persistRuntimeQueuesState = () => {
        void queuePersist(RUNTIME_QUEUES_STATE_KEY, exportRuntimeQueuesState());
      };

      // Persist baseline snapshots immediately so AppState is populated even
      // before the first post-start mutation.
      void queuePersist(ADMIN_AUTH_STATE_KEY, adminAuthService.exportState());
      void queuePersist(RENT_LEDGER_STATE_KEY, rentLedgerService.exportState());
      void queuePersist(
        UTILITY_BILLING_STATE_KEY,
        utilityBillingService.exportState()
      );
      void queuePersist(USER_SUPPORT_STATE_KEY, userSupportService.exportState());
      void queuePersist(
        PAYMENT_ACCESS_STATE_KEY,
        paymentAccessService.exportState()
      );
      void queuePersist(
        PAYMENT_PROFILE_STATE_KEY,
        paymentProfileService.exportState()
      );
      void queuePersist(
        PAYMENT_INSTRUCTIONS_STATE_KEY,
        paymentInstructionService.exportState()
      );
      void queuePersist(
        PUSH_SUBSCRIPTIONS_STATE_KEY,
        pushNotificationService.exportState()
      );
      void queuePersist(
        RESIDENT_NOTIFICATION_PREFERENCES_STATE_KEY,
        residentNotificationPreferenceService.exportState()
      );
      void queuePersist(
        OWNER_NOTIFICATIONS_STATE_KEY,
        ownerNotificationService.exportState()
      );
      void queuePersist(
        OUTBOUND_MESSAGES_STATE_KEY,
        outboundMessageService.exportState()
      );
      void queuePersist(MESSAGE_DRAFTS_STATE_KEY, messageDraftService.exportState());
      void queuePersist(
        AUTOMATIC_MESSAGE_RULES_STATE_KEY,
        automaticMessageRuleService.exportState()
      );
      persistCaretakerAccessState();
      persistBuildingExpenditureState();
      persistRuntimeQueuesState();
    } catch (error) {
      console.error(
        "Failed to load persisted housing runtime state from database.",
        error
      );
      await syncDerivedBuildingConfigurationState();
    }
  } else {
    console.warn(
      "Runtime state persistence is disabled because Prisma is unavailable (memory mode)."
    );
    await syncDerivedBuildingConfigurationState();
  }

  await refreshRoomBillingHoldCache(true);

  userSupportService.setNotificationInsertHandler((notifications) =>
    notificationDeliveryService.deliverResidentNotifications(notifications)
  );

  if (!userAccountService) {
    console.warn(
      "User account auth is disabled because database-backed repository is unavailable."
    );
  }

  const getAdminSession = (
    req: express.Request,
    res: express.Response,
    minimumRole: AdminRole = "admin"
  ) => {
    const token = readAdminSessionToken(req);
    const session = adminAuthService.getSession(token);

    if (!session) {
      res.status(401).json({ error: "Admin authorization required" });
      return null;
    }

    if (!adminAuthService.hasRole(session, minimumRole)) {
      res.status(403).json({ error: `${minimumRole} role required` });
      return null;
    }

    return session;
  };

  const getResidentSession = async (
    req: express.Request,
    res: express.Response
  ) => {
    if (!userAccountService || !repositoryContext.prisma) {
      res.status(503).json({
        error: "Resident authentication requires database-backed user accounts."
      });
      return null;
    }

    const userSession = await userAccountService.getSession(readUserSessionToken(req));
    if (!userSession) {
      res.status(401).json({ error: "Resident authentication required" });
      return null;
    }
    if (userSession.role !== "tenant") {
      res.status(403).json({
        error:
          "Resident portal is only available for tenant accounts. Sign out and use the correct portal for this account role."
      });
      return null;
    }

    const activeTenancy = userSession.residentTenancyId
      ? await repositoryContext.prisma.tenancy.findFirst({
          where: {
            id: userSession.residentTenancyId,
            userId: userSession.userId,
            active: true
          },
          include: {
            unit: {
              select: { houseNumber: true }
            }
          },
          orderBy: { createdAt: "desc" }
        })
      : await repositoryContext.prisma.tenancy.findFirst({
          where: {
            userId: userSession.userId,
            active: true
          },
          include: {
            unit: {
              select: { houseNumber: true }
            }
          },
          orderBy: { createdAt: "desc" }
        });

    if (!activeTenancy) {
      res.status(403).json({
        error: userSession.residentTenancyId
          ? "This resident session is no longer active for that house. Sign in again."
          : "Tenant approval required before resident access."
      });
      return null;
    }

    const tenantApplication = await repositoryContext.prisma.tenantApplication.findFirst({
      where: {
        userId: userSession.userId,
        buildingId: activeTenancy.buildingId,
        houseNumber: activeTenancy.unit.houseNumber
      },
      select: {
        status: true
      },
      orderBy: { updatedAt: "desc" }
    });
    const verificationStatus = toResidentVerificationStatus(tenantApplication?.status);

    if (verificationStatus === "rejected") {
      res.status(403).json({
        error: "Resident access for this house was rejected. Contact management."
      });
      return null;
    }

    return {
      token: "user-session",
      role: "resident" as const,
      userId: userSession.userId,
      tenancyId: activeTenancy.id,
      buildingId: activeTenancy.buildingId,
      houseNumber: activeTenancy.unit.houseNumber,
      phoneNumber: userSession.phone,
      verificationStatus,
      mustChangePassword: userSession.mustChangePassword,
      residentTenancyId: activeTenancy.id,
      tenancyCreatedAt: activeTenancy.createdAt.toISOString(),
      createdAt: new Date().toISOString(),
      expiresAt: userSession.expiresAt
    };
  };

  const getUserSession = async (
    req: express.Request,
    res: express.Response,
    minimumRole: UserRole = "tenant"
  ) => {
    if (!userAccountService) {
      res.status(503).json({
        error: "User account service unavailable. Database connection is required."
      });
      return null;
    }

    const token = readUserSessionToken(req);
    const session = await userAccountService.getSession(token);
    if (!session) {
      res.status(401).json({ error: "User authentication required" });
      return null;
    }

    if (!hasUserRoleAtLeast(session.role, minimumRole)) {
      res.status(403).json({ error: `${minimumRole} role required` });
      return null;
    }

    return session;
  };

  const resolveOptionalUserSession = async (req: express.Request) => {
    if (!userAccountService) return null;
    return userAccountService.getSession(readUserSessionToken(req));
  };

  const hasAnyActiveAuthSession = async (req: express.Request) => {
    const userSession = await resolveOptionalUserSession(req);
    if (userSession) {
      return true;
    }

    const adminSession = adminAuthService.getSession(readAdminSessionToken(req));
    return Boolean(adminSession);
  };

  const resolveLandlordAccessContext = async (
    req: express.Request,
    res: express.Response
  ) => {
    const userSession = await resolveOptionalUserSession(req);
    if (userSession && hasUserRoleAtLeast(userSession.role, "landlord")) {
      return {
        role: userSession.role,
        userId: userSession.userId,
        userSession
      };
    }

    if (userSession) {
      const caretakerBuildingIds = listCaretakerBuildingIdsForUser(
        userSession.userId
      );
      if (caretakerBuildingIds.size > 0) {
        return {
          role: "caretaker",
          userId: userSession.userId,
          userSession
        };
      }
    }

    const legacySession = adminAuthService.getSession(readAdminSessionToken(req));
    if (legacySession && adminAuthService.hasRole(legacySession, "landlord")) {
      if (userAccountService) {
        const primaryLandlordUser = await userAccountService.getPrimaryLandlordUser();
        if (primaryLandlordUser) {
          const bridgedSession = await userAccountService.createSessionForUserId(
            primaryLandlordUser.id
          );
          if (bridgedSession) {
            const expiresAtMs = new Date(legacySession.expiresAt).getTime();
            const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
            res.cookie(
              userSessionCookieName,
              bridgedSession.token,
              buildSessionCookieOptions(req, maxAgeMs)
            );

            return {
              role: bridgedSession.role,
              userId: bridgedSession.userId,
              userSession: bridgedSession
            };
          }
        }
      }

      return {
        role: legacySession.role,
        userId: undefined as string | undefined,
        userSession: null
      };
    }

    res.status(401).json({ error: "Landlord authorization required" });
    return null;
  };

  const requireBackedLandlordSession = async (
    req: express.Request,
    res: express.Response,
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    }
  ) => {
    if (context.userSession) {
      return context.userSession;
    }

    if (context.role !== "landlord" || !userAccountService) {
      return null;
    }

    const primaryLandlordUser = await userAccountService.getPrimaryLandlordUser();
    if (!primaryLandlordUser) {
      return null;
    }

    const bridgedSession = await userAccountService.createSessionForUserId(
      primaryLandlordUser.id
    );
    if (!bridgedSession) {
      return null;
    }

    const legacySession = adminAuthService.getSession(readAdminSessionToken(req));
    const expiresAtMs = legacySession
      ? new Date(legacySession.expiresAt).getTime()
      : new Date(bridgedSession.expiresAt).getTime();
    const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
    res.cookie(
      userSessionCookieName,
      bridgedSession.token,
      buildSessionCookieOptions(req, maxAgeMs)
    );

    context.userId = bridgedSession.userId;
    context.userSession = bridgedSession;
    context.role = bridgedSession.role;
    return bridgedSession;
  };

  const canManageBuildingFromLandlordContext = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    buildingId: string
  ) => {
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    if (!visibleIds) {
      return true;
    }

    return visibleIds.has(buildingId);
  };

  const listVisibleBuildingIdsForLandlordContext = async (context: {
    role: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }): Promise<Set<string> | null> => {
    if (context.role === "admin" || context.role === "root_admin") {
      return null;
    }

    if (context.role === "landlord" && !context.userSession) {
      return null;
    }

    if (context.role === "caretaker") {
      if (!context.userSession) {
        return new Set<string>();
      }
      return listCaretakerBuildingIdsForUser(context.userSession.userId);
    }

    if (!context.userSession || !userAccountService) {
      return new Set<string>();
    }

    const visible = await userAccountService.listVisibleBuildingIds(
      context.userSession
    );
    if (!visible) {
      return null;
    }

    const caretakerIds = listCaretakerBuildingIdsForUser(context.userSession.userId);
    caretakerIds.forEach((item) => visible.add(item));
    return visible;
  };

  const listVisibleBuildingsForLandlordContext = async (context: {
    role: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }) => {
    const rawBuildings = await store.listBuildings();
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    if (!visibleIds) {
      return rawBuildings;
    }

    return rawBuildings.filter((item) => visibleIds.has(item.id));
  };

  const listVisibleHouseNumbersForBuildings = async (
    buildings: Array<{ id: string; houseNumbers?: string[] }>
  ) => {
    const visibleBuildingIds = new Set(buildings.map((item) => item.id));
    const houses = new Set<string>();

    for (const building of buildings) {
      for (const houseNumber of building.houseNumbers ?? []) {
        const normalized = normalizeHouseNumber(houseNumber);
        if (normalized) {
          houses.add(normalized);
        }
      }
    }

    if (repositoryContext.prisma && visibleBuildingIds.size > 0) {
      const buildingIdList = [...visibleBuildingIds];

      const [activeUnits, activeTenancies] = await Promise.all([
        repositoryContext.prisma.houseUnit.findMany({
          where: {
            buildingId: { in: buildingIdList },
            isActive: true
          },
          select: {
            houseNumber: true
          }
        }),
        repositoryContext.prisma.tenancy.findMany({
          where: {
            buildingId: { in: buildingIdList },
            active: true
          },
          select: {
            unit: {
              select: {
                houseNumber: true
              }
            }
          }
        })
      ]);

      for (const unit of activeUnits) {
        const normalized = normalizeHouseNumber(unit.houseNumber);
        if (normalized) {
          houses.add(normalized);
        }
      }

      for (const tenancy of activeTenancies) {
        const normalized = normalizeHouseNumber(tenancy.unit.houseNumber);
        if (normalized) {
          houses.add(normalized);
        }
      }
    }

    for (const meter of utilityBillingService.listMeters()) {
      if (!visibleBuildingIds.has(meter.buildingId)) {
        continue;
      }
      houses.add(normalizeHouseNumber(meter.houseNumber));
    }

    for (const bill of utilityBillingService.listBills({ limit: 2_000 })) {
      if (!visibleBuildingIds.has(bill.buildingId)) {
        continue;
      }
      houses.add(normalizeHouseNumber(bill.houseNumber));
    }

    for (const payment of utilityBillingService.listPayments({ limit: 2_000 })) {
      if (!visibleBuildingIds.has(payment.buildingId)) {
        continue;
      }
      houses.add(normalizeHouseNumber(payment.houseNumber));
    }

    return houses;
  };

  const listVisibleHouseNumbersForLandlordContext = async (context: {
    role: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }) => {
    const buildings = await listVisibleBuildingsForLandlordContext(context);
    return listVisibleHouseNumbersForBuildings(buildings);
  };

  // Accounts from public sign-up (and their staff) don't see or assign the
  // platform's own M-PESA paybills; an admin connects those.
  const isSignupManagedContext = async (context: {
    role: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }) => {
    if (!context.userSession) return false;
    if (landlordSignups.has(context.userSession.userId)) return true;
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    return Boolean(
      visibleIds &&
        [...visibleIds].some((id) =>
          landlordSignups.has(buildingOwnerById.get(normalizeBuildingId(id)) ?? "")
        )
    );
  };

  // Held landlords can't text anyone; an account whose buildings are all held
  // can't text a bare phone number either.
  const smsHeldForContext = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    buildingId?: string
  ) => {
    if (isSmsHeldUser(context.userSession?.userId)) return true;
    if (buildingId) return smsHeldForBuilding(buildingId);
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    return Boolean(visibleIds && ![...visibleIds].some((id) => !smsHeldForBuilding(id)));
  };

  // House numbers repeat across buildings, so every house check also needs the
  // building to be one this landlord can see.
  const resolveLandlordHouseScope = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    requestedBuildingId?: string
  ) => {
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    const houses = await listVisibleHouseNumbersForLandlordContext(context);
    const canSeeBuilding = (buildingId: string | undefined) =>
      !visibleIds ||
      Boolean(
        buildingId && (visibleIds.has(buildingId) || visibleIds.has(normalizeBuildingId(buildingId)))
      );
    return {
      buildingAllowed: !requestedBuildingId || canSeeBuilding(requestedBuildingId),
      canSeeHouse: (houseNumber: string) => houses.has(normalizeHouseNumber(houseNumber)),
      canSee: (item: { buildingId?: string; houseNumber: string }) =>
        canSeeBuilding(item.buildingId) && houses.has(normalizeHouseNumber(item.houseNumber))
    };
  };
  const requirePaymentChannelEnabled = (
    res: express.Response,
    session: { buildingId: string; houseNumber: string },
    channel: "rent" | "water" | "electricity"
  ) => {
    const access = paymentAccessService.getForBuilding(session.buildingId);
    const rentConfigured = Boolean(
      rentLedgerService.getRentDue(session.buildingId, session.houseNumber)
    );
    const enabled =
      channel === "rent"
        ? access.rentEnabled && rentConfigured
        : channel === "water"
          ? access.waterEnabled
          : access.electricityEnabled;

    if (enabled) {
      return true;
    }

    if (channel === "rent" && !rentConfigured) {
      res.status(403).json({
        error: "Rent payments are not available until rent is configured for this house."
      });
      return false;
    }

    const label =
      channel === "rent" ? "Rent" : channel === "water" ? "Water" : "Electricity";
    res.status(403).json({
      error: `${label} payments are currently disabled by your landlord for this building.`
    });
    return false;
  };

  const hasResidentBillingAccess = (session: {
    verificationStatus?: string;
  }) => session.verificationStatus === "verified";

  const isResidentBillingNotification = (item: {
    source?: string;
    dedupeKey?: string;
  }) => {
    const dedupeKey = String(item.dedupeKey ?? "").trim();
    return (
      item.source === "rent" ||
      dedupeKey.startsWith("billing-reminder-") ||
      dedupeKey.startsWith("utility-reminder-") ||
      dedupeKey.startsWith("utility-payment-")
    );
  };

  const filterResidentNotificationsForSession = (
    session: { verificationStatus?: string },
    notifications: Array<{
      source?: string;
      dedupeKey?: string;
    }>
  ) => {
    if (hasResidentBillingAccess(session)) {
      return notifications;
    }

    return notifications.filter((item) => !isResidentBillingNotification(item));
  };

  const listResidentIdentityDocumentUrls = (value: unknown): string[] =>
    Array.isArray(value)
      ? value.map((item) => String(item ?? "").trim()).filter(Boolean)
      : [];

  const validateTenantIdentityCompletion = (input: {
    identityType?: string | null;
    identityNumber?: string | null;
    identityDocumentUrls?: unknown;
  }): string | null => {
    const hasIdentityType = Boolean(String(input.identityType ?? "").trim());
    const hasIdentityNumber = Boolean(String(input.identityNumber ?? "").trim());
    const hasIdentityPhotos = listResidentIdentityDocumentUrls(input.identityDocumentUrls).length > 0;

    if ((hasIdentityType || hasIdentityNumber || hasIdentityPhotos) && (!hasIdentityType || !hasIdentityNumber)) {
      return "Add both the ID type and ID number before saving tenant ID details.";
    }

    return null;
  };

  const hasCompleteResidentIdentity = (agreement: {
    identityType?: string | null;
    identityNumber?: string | null;
    identityDocumentUrls?: unknown;
  } | null | undefined) =>
    Boolean(
      String(agreement?.identityType ?? "").trim() &&
        String(agreement?.identityNumber ?? "").trim()
    );

  const buildResidentIdentityRequirement = (
    session: {
      tenancyCreatedAt?: string;
      createdAt?: string;
    },
    agreement: {
      identityType?: string | null;
      identityNumber?: string | null;
      identityDocumentUrls?: unknown;
    } | null | undefined
  ) => {
    const basis = Date.parse(session.tenancyCreatedAt ?? session.createdAt ?? "");
    const startedAtMs = Number.isFinite(basis) ? basis : Date.now();
    const dueAtMs = startedAtMs + RESIDENT_ID_GRACE_PERIOD_MS;
    const complete = hasCompleteResidentIdentity(agreement);
    const remainingMs = Math.max(0, dueAtMs - Date.now());

    return {
      required: true,
      complete,
      status: complete ? "complete" : remainingMs > 0 ? "pending" : "overdue",
      graceHours: RESIDENT_ID_GRACE_PERIOD_HOURS,
      dueAt: new Date(dueAtMs).toISOString(),
      hoursRemaining: Math.ceil(remainingMs / (60 * 60 * 1000))
    };
  };

  const requireResidentBillingAccess = (
    res: express.Response,
    session: { verificationStatus?: string }
  ) => {
    if (hasResidentBillingAccess(session)) {
      return true;
    }

    res.status(403).json({
      error: RESIDENT_BILLING_LOCKED_MESSAGE
    });
    return false;
  };

  const money = (value: number) => Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");

  const enqueueCombinedBillingReminder = (input: {
    buildingId: string;
    houseNumber: string;
    title: string;
    lead: string;
    level: "info" | "warning";
    dedupeKey: string;
    feeNote?: string;
  }) => {
    const rent = rentLedgerService.getRentDue(input.buildingId, input.houseNumber);
    const rentBalanceKsh = Math.max(0, Math.round(Number(rent?.balanceKsh ?? 0)));
    const utilities = utilityBillingService
      .listBillsForHouse(input.buildingId, input.houseNumber, undefined, 120)
      .filter((bill) => Number(bill.balanceKsh ?? 0) > 0);
    const utilityTotals = new Map<string, number>();
    const utilityLines = new Map<string, string[]>();
    for (const bill of utilities) {
      const type = bill.utilityType === "water" ? "Water" : "Electricity";
      utilityTotals.set(type, (utilityTotals.get(type) ?? 0) + Math.max(0, Math.round(bill.balanceKsh)));
      const entries = utilityLines.get(type) ?? [];
      entries.push(`${bill.billingMonth}:${money(bill.balanceKsh)}`);
      utilityLines.set(type, entries);
    }

    const utilityBalanceKsh = [...utilityTotals.values()].reduce((sum, value) => sum + value, 0);
    const totalKsh = rentBalanceKsh + utilityBalanceKsh;
    const rentDetails = [`Rent KSh ${money(rentBalanceKsh)}`];
    if (Number(rent?.arrearsKsh ?? 0) > 0) {
      rentDetails[0] += ` (arrears KSh ${money(rent?.arrearsKsh ?? 0)})`;
    }
    if (Number(rent?.totalLatePenaltyKsh ?? 0) > 0) {
      rentDetails[0] += ` (posted fees KSh ${money(rent?.totalLatePenaltyKsh ?? 0)})`;
    }

    const utilityDetails = [...utilityTotals.entries()].map(([type, balance]) => {
      const byMonth = (utilityLines.get(type) ?? []).sort((a, b) => a.localeCompare(b));
      const older = byMonth.slice(0, -3);
      const recent = byMonth.slice(-3).map((entry) => {
        const [month, amount] = entry.split(":");
        const monthDate = new Date(`${month}-01T00:00:00.000Z`);
        const monthLabel = Number.isNaN(monthDate.getTime())
          ? month
          : monthDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
        return `${monthLabel} KSh ${amount}`;
      });
      const monthDetails = [
        ...(older.length ? [`earlier ${money(older.reduce((sum, entry) => sum + Number(entry.split(":")[1]?.replaceAll(",", "") ?? 0), 0))}`] : []),
        ...recent
      ];
      return `${type} KSh ${money(balance)}${monthDetails.length ? ` (${monthDetails.join(" + ")})` : ""}`;
    });
    const breakdown = [...rentDetails, ...utilityDetails].join("; ");
    const message = `${input.lead} Total outstanding KSh ${money(totalKsh)}. ${breakdown}.${input.feeNote ? ` ${input.feeNote}` : ""}`;
    const inserted = userSupportService.enqueueSystemNotifications(input.buildingId, input.houseNumber, [{
      title: input.title,
      message,
      level: input.level,
      source: "rent",
      createdAt: new Date().toISOString(),
      dedupeKey: input.dedupeKey
    }]);
    return inserted.length;
  };

  const enqueueResidentBillingNotifications = (
    buildingId: string,
    houseNumber: string
  ) => {
    const rentReminders = rentLedgerService.collectAutoReminders(buildingId, houseNumber);
    const utilityReminders = utilityBillingService.collectAutoReminders(buildingId, houseNumber);
    const reminders = [...rentReminders, ...utilityReminders];
    if (reminders.length === 0) {
      return { rentInsertedCount: 0, utilityInsertedCount: 0, insertedCount: 0 };
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const overdue = reminders.some((item) => /-overdue-/.test(item.dedupeKey));
    const lateFee = reminders.some((item) => item.dedupeKey.startsWith("rent-late-fee-warning-"));
    const dueToday = reminders.some((item) => /due today/i.test(item.title));
    const dueTomorrow = reminders.some((item) => /-d1-/.test(item.dedupeKey));
    const dueSoon = reminders.some((item) => /-d3-/.test(item.dedupeKey));
    const weekStart = new Date(`${today}T00:00:00.000Z`);
    weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
    const weekKey = weekStart.toISOString().slice(0, 10);
    const currentMonth = today.slice(0, 7);
    const phase = overdue
      ? { key: `billing-reminder-overdue-${weekKey}`, title: "Billing Balance Overdue", lead: "Overdue billing reminder.", level: "warning" as const }
      : lateFee
        ? { key: `billing-reminder-late-fee-${currentMonth}`, title: "Late Fee Warning", lead: "Late fee warning.", level: "warning" as const }
        : dueToday
          ? { key: `billing-reminder-due-today-${today}`, title: "Billing Due Today", lead: "Payment is due today.", level: "warning" as const }
          : dueTomorrow
            ? { key: `billing-reminder-due-tomorrow-${today}`, title: "Billing Due Tomorrow", lead: "Payment is due tomorrow.", level: "warning" as const }
            : dueSoon
              ? { key: `billing-reminder-upcoming-${today}`, title: "Upcoming Billing Reminder", lead: "Upcoming billing reminder.", level: "info" as const }
              : null;
    if (!phase) {
      return { rentInsertedCount: 0, utilityInsertedCount: 0, insertedCount: 0 };
    }

    const feeNote = rentReminders
      .map((item) => item.message.match(/(?:If rent remains unpaid,|From )[\s\S]*?late fee of KSh [\d,]+[^.]*\./i)?.[0])
      .find(Boolean);
    const insertedCount = enqueueCombinedBillingReminder({
      buildingId,
      houseNumber,
      title: phase.title,
      lead: phase.lead,
      level: phase.level,
      dedupeKey: `${phase.key}-${normalizeBuildingId(buildingId)}-${normalizeHouseNumber(houseNumber)}`,
      feeNote
    });
    return {
      rentInsertedCount: rentReminders.length > 0 ? insertedCount : 0,
      utilityInsertedCount: utilityReminders.length > 0 ? insertedCount : 0,
      insertedCount
    };
  };

  const resolveTenantByHouseAndPhone = async (input: {
    houseNumber: string;
    phoneNumber: string;
    buildingId?: string;
  }) => {
    if (!repositoryContext.prisma) {
      return null;
    }

    const houseNumber = input.houseNumber.trim().toUpperCase();
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);

    const matches = await repositoryContext.prisma.tenancy.findMany({
      where: {
        active: true,
        ...(input.buildingId ? { buildingId: input.buildingId } : {}),
        unit: {
          houseNumber
        },
        user: {
          phone: phoneNumber
        }
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            phone: true
          }
        },
        building: {
          select: {
            id: true,
            name: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 5
    });

    if (matches.length === 0) {
      return { type: "none" as const };
    }

    if (matches.length > 1 && !input.buildingId) {
      return {
        type: "ambiguous" as const,
        options: matches.map((item) => ({
          tenantUserId: item.userId,
          tenantName: item.user.fullName,
          buildingId: item.buildingId,
          buildingName: item.building.name,
          houseNumber: item.unit.houseNumber,
          phoneMask: maskPhone(item.user.phone)
        }))
      };
    }

    const match = matches[0];
    return {
      type: "resolved" as const,
      tenantUserId: match.userId,
      tenantName: match.user.fullName,
      buildingId: match.buildingId,
      buildingName: match.building.name,
      houseNumber: match.unit.houseNumber,
      phoneNumber: match.user.phone,
      phoneMask: maskPhone(match.user.phone)
    };
  };

  const resolveResidentNotificationRecipient = async (scope: {
    buildingId: string;
    houseNumber: string;
  }) => {
    if (!repositoryContext.prisma) {
      return null;
    }

    const normalizedBuildingId = normalizeBuildingId(scope.buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(scope.houseNumber);
    const tenancy = await repositoryContext.prisma.tenancy.findFirst({
      where: {
        buildingId: normalizedBuildingId,
        active: true,
        unit: {
          houseNumber: normalizedHouseNumber
        }
      },
      include: {
        user: {
          select: {
            id: true,
            phone: true
          }
        },
        agreement: {
          select: {
            messageRecipientPhones: true,
            roommatePhones: true,
            roommateRentShareKsh: true,
            roommateSince: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!tenancy) {
      return null;
    }

    const tenantApplication = await repositoryContext.prisma.tenantApplication.findFirst({
      where: {
        userId: tenancy.userId,
        buildingId: normalizedBuildingId,
        houseNumber: tenancy.unit.houseNumber
      },
      select: {
        status: true
      },
      orderBy: {
        updatedAt: "desc"
      }
    });
    const building = await store.getBuilding(normalizedBuildingId);

    return {
      userId: tenancy.userId,
      phoneNumber: tenancy.user.phone,
      phoneNumbers: [...new Set([
        normalizeKenyaPhone(tenancy.user.phone ?? ""),
        ...agreementPhones(tenancy.agreement?.messageRecipientPhones)
      ].filter(Boolean))].slice(0, 3),
      roommatePhoneNumbers: agreementPhones(tenancy.agreement?.roommatePhones),
      sharedHouse: houseShareDues({
        buildingId: normalizedBuildingId,
        houseNumber: normalizedHouseNumber,
        tenantPhones: [
          normalizeKenyaPhone(tenancy.user.phone ?? ""),
          ...agreementPhones(tenancy.agreement?.messageRecipientPhones)
        ].filter(Boolean),
        roommatePhones: agreementPhones(tenancy.agreement?.roommatePhones),
        roommateRentShareKsh: tenancy.agreement?.roommateRentShareKsh,
        roommateSince: tenancy.agreement?.roommateSince
      }) ?? undefined,
      buildingName: building?.name,
      verificationStatus: toResidentVerificationStatus(tenantApplication?.status)
    };
  };

  const agreementPhones = (value: unknown) =>
    Array.isArray(value)
      ? value.map((item) => normalizeKenyaPhone(String(item ?? ""))).filter(Boolean)
      : [];

  // A house with a roommate: what the tenant and each roommate still owe of the
  // rent and the utilities, so texts reach only the people who haven't paid.
  // Null when nobody shares the house.
  const houseShareDues = (house: {
    buildingId: string;
    houseNumber: string;
    tenantPhones: string[];
    roommatePhones: string[];
    roommateRentShareKsh?: number | null;
    roommateSince?: Date | string | null;
  }) => {
    if (house.roommatePhones.length === 0) return null;
    const sinceMs = house.roommateSince ? new Date(house.roommateSince).getTime() : Number.NaN;
    const members = (split: { tenant: number; roommate: number }): ShareMember[] => [
      { id: "tenant", phones: house.tenantPhones, share: split.tenant },
      ...house.roommatePhones.map((phone) => ({ id: phone, phones: [phone], share: split.roommate }))
    ];

    let rentDues = new Map<string, number>();
    const rent = paymentAccessService.isEnabled(house.buildingId, "rent")
      ? rentLedgerService.getRentDue(house.buildingId, house.houseNumber)
      : null;
    if (rent) {
      // Count payments since the house was last fully paid (or the roommate
      // moved in); whatever came before is settled between them.
      const marks = [sinceMs, rent.clearedAt ? Date.parse(rent.clearedAt) : Number.NaN].filter(Number.isFinite);
      const fromMs = marks.length
        ? Math.max(...marks)
        : Date.parse(`${rent.currentBillingMonth}-01T00:00:00.000Z`);
      rentDues = memberDues({
        members: members(rentShares({
          monthlyRentKsh: rent.monthlyRentKsh,
          roommateCount: house.roommatePhones.length,
          roommateRentShareKsh: house.roommateRentShareKsh
        })),
        balanceKsh: rent.balanceKsh,
        payments: rent.payments
          .filter((payment) => Date.parse(payment.createdAt) > fromMs)
          .map((payment) => ({ amountKsh: payment.rentAmountKsh ?? payment.amountKsh, phone: payment.phoneNumber }))
      });
    }

    // Utilities split equally, bill by bill. Bills from before the roommate
    // moved in stay with the tenant.
    const utilityDues = new Map<string, number>();
    const sinceMonth = Number.isFinite(sinceMs) ? new Date(sinceMs).toISOString().slice(0, 7) : "";
    const equal = 1 / (house.roommatePhones.length + 1);
    for (const bill of utilityBillingService.listResidentVisibleBillsForHouse(house.buildingId, house.houseNumber, undefined, 120)) {
      if (Number(bill.balanceKsh ?? 0) <= 0) continue;
      const beforeRoommate = Boolean(sinceMonth) && bill.billingMonth < sinceMonth;
      const dues = memberDues({
        members: beforeRoommate
          ? members({ tenant: 1, roommate: 0 })
          : members({ tenant: equal, roommate: equal }),
        balanceKsh: bill.balanceKsh,
        payments: bill.payments.map((payment) => ({ amountKsh: payment.amountKsh, phone: payment.phoneNumber }))
      });
      for (const [id, owed] of dues) utilityDues.set(id, (utilityDues.get(id) ?? 0) + owed);
    }

    const duesFor = (id: string) => ({ rentKsh: rentDues.get(id) ?? 0, utilitiesKsh: utilityDues.get(id) ?? 0 });
    return {
      tenant: duesFor("tenant"),
      roommates: house.roommatePhones.map((phone) => ({ phone, ...duesFor(phone) }))
    };
  };

  const housePayers = (house: {
    buildingId: string;
    houseNumber: string;
    residentName?: string;
    residentPhone?: string;
    parentPhones: string[];
    roommatePhones: string[];
    roommateRentShareKsh?: number | null;
    roommateSince?: Date | string | null;
  }) => {
    const tenantPhone = normalizeKenyaPhone(house.residentPhone ?? "");
    const dues = houseShareDues({
      ...house,
      tenantPhones: [tenantPhone, ...house.parentPhones.map((phone) => normalizeKenyaPhone(phone))].filter(Boolean)
    });
    if (!dues || !tenantPhone) return [];
    return [
      { phone: tenantPhone, label: house.residentName?.trim() || "Tenant", ...dues.tenant },
      ...dues.roommates.map((roommate) => ({ label: "Roommate", ...roommate }))
    ];
  };

  const notificationDeliveryService = new NotificationDeliveryService({
    pushNotificationService,
    smsNotificationService,
    outboundMessageService,
    residentNotificationPreferenceService,
    allowSystemSms: ({ notification, kind }) => {
      const notificationKey = String(notification.dedupeKey ?? "");
      if (
        notification.source === "rent" &&
        (kind === "rent_reminder" || kind === "overdue_notice") &&
        !notificationKey.startsWith("rent-promise-")
      ) {
        const arrangement = rentPaymentArrangements.get(
          rentPaymentArrangementKey(notification.buildingId, notification.houseNumber)
        );
        const balance = Number(
          rentLedgerService.getRentDue(notification.buildingId, notification.houseNumber)?.balanceKsh ?? 0
        );
        const today = new Date().toISOString().slice(0, 10);
        if (balance > 0 && arrangement?.status === "active" && arrangement.promisedDate >= today) {
          return false;
        }
      }
      if (smsHeldForBuilding(notification.buildingId)) {
        return false;
      }
      if (notificationKey.startsWith("billing-reminder-")) {
        const rules = automaticMessageRuleService.getForBuilding(notification.buildingId);
        if (!rules.automaticSmsEnabled) return false;
        if (kind === "overdue_notice") return rules.overdueNoticesEnabled;
        if (kind === "late_fee") return rules.lateFeeNoticesEnabled;
        return rules.rentRemindersEnabled || rules.utilityRemindersEnabled;
      }
      return automaticMessageRuleService.allows(notification.buildingId, kind);
    },
    resolveRecipient: resolveResidentNotificationRecipient
  });

  rentLedgerService.setLatePenaltyAppliedHandler(({ buildingId, houseNumber, charge }) => {
    enqueueCombinedBillingReminder({
      buildingId,
      houseNumber,
      title: "Updated Billing Balance",
      lead: `A late rent fee of KSh ${charge.amountKsh.toLocaleString("en-US")} was added.`,
      level: "warning",
      dedupeKey: `billing-reminder-late-fee-applied-${buildingId}-${houseNumber}-${charge.id}`
    });
  });

  const mapRoomRentDefault = (row: {
    buildingId: string;
    houseNumber: string;
    monthlyRentKsh: number | null;
    paymentDueDay: number | null;
    graceDays: number | null;
    active: boolean;
    note: string | null;
    updatedByRole: string | null;
    updatedByUserId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): RoomRentDefaultRecord => ({
    buildingId: normalizeBuildingId(row.buildingId),
    houseNumber: normalizeHouseNumber(row.houseNumber),
    monthlyRentKsh: normalizeOptionalNonNegativeInteger(row.monthlyRentKsh),
    paymentDueDay:
      row.paymentDueDay == null ? null : normalizeOptionalRentDueDay(row.paymentDueDay) ?? null,
    graceDays: row.graceDays == null ? null : normalizeOptionalGraceDays(row.graceDays) ?? null,
    active: row.active,
    note: row.note ?? undefined,
    updatedByRole: row.updatedByRole ?? undefined,
    updatedByUserId: row.updatedByUserId ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  });

  const listRoomRentDefaultsForBuilding = async (buildingId: string) => {
    const rowsByHouse = new Map<string, RoomRentDefaultRecord>();
    if (!repositoryContext.prisma) {
      return rowsByHouse;
    }

    const rows = await repositoryContext.prisma.roomRentDefault.findMany({
      where: { buildingId },
      orderBy: { updatedAt: "desc" }
    });

    for (const row of rows) {
      const mapped = mapRoomRentDefault(row);
      rowsByHouse.set(mapped.houseNumber, mapped);
    }

    return rowsByHouse;
  };

  const buildLandlordUtilityRegistryRows = async (
    buildingId: string,
    houseNumbers: string[]
  ): Promise<LandlordUtilityRegistryRow[]> => {
    await refreshRoomBillingHoldCache();
    const houseSet = new Set(houseNumbers.map((item) => normalizeHouseNumber(item)).filter(Boolean));
    const meterMap = new Map<
      string,
      {
        waterMeterNumber?: string;
        waterMeterUpdatedAt?: string;
        electricityMeterNumber?: string;
        electricityMeterUpdatedAt?: string;
      }
    >();

    for (const meter of utilityBillingService.listMeters({ buildingId })) {
      const houseNumber = normalizeHouseNumber(meter.houseNumber);
      const current = meterMap.get(houseNumber) ?? {};
      if (meter.utilityType === "water") {
        current.waterMeterNumber = meter.meterNumber;
        current.waterMeterUpdatedAt = meter.updatedAt;
      } else {
        current.electricityMeterNumber = meter.meterNumber;
        current.electricityMeterUpdatedAt = meter.updatedAt;
      }
      meterMap.set(houseNumber, current);
    }

    const residentByHouse = new Map<
      string,
      {
        residentName: string;
        residentPhone: string;
        residentUserId: string;
        portalAccessStatus: "setup_pending" | "login_ready";
      }
    >();
    const agreementByHouse = new Map<
      string,
      {
        identityType?: string;
        identityNumber?: string;
        occupationStatus?: string;
        occupationLabel?: string;
        organizationName?: string;
        organizationLocation?: string;
        emergencyContactName?: string;
        emergencyContactPhone?: string;
        messageRecipientPhones?: string[];
        roommatePhones?: string[];
        roommateRentShareKsh?: number;
        roommateSince?: string;
        monthlyRentKsh?: number;
        depositKsh?: number;
        depositPaidKsh?: number;
        utilityDepositKsh?: number;
        utilityDepositPaidKsh?: number;
        paymentDueDay?: number;
        leaseStartDate?: string;
        agreementUpdatedAt?: string;
      }
    >();
    const verificationByHouse = new Map<string, "verified" | "pending_review">();

    if (repositoryContext.prisma) {
      const [units, tenancies, agreements, tenantApplications] = await Promise.all([
        repositoryContext.prisma.houseUnit.findMany({
          where: {
            buildingId,
            isActive: true
          },
          select: {
            houseNumber: true
          }
        }),
        repositoryContext.prisma.tenancy.findMany({
          where: {
            buildingId,
            active: true
          },
          select: {
            userId: true,
            createdAt: true,
            user: {
              select: {
                fullName: true,
                phone: true,
                requirePasswordChange: true
              }
            },
            unit: {
              select: {
                houseNumber: true
              }
            }
          },
          orderBy: { createdAt: "desc" }
        }),
        repositoryContext.prisma.tenantAgreement.findMany({
          where: {
            buildingId,
            tenancy: {
              active: true,
              unit: {
                isActive: true
              }
            }
          },
          select: {
            houseNumber: true,
            identityType: true,
            identityNumber: true,
            occupationStatus: true,
            occupationLabel: true,
            organizationName: true,
            organizationLocation: true,
            emergencyContactName: true,
            emergencyContactPhone: true,
            messageRecipientPhones: true,
            roommatePhones: true,
            roommateRentShareKsh: true,
            roommateSince: true,
            monthlyRentKsh: true,
            depositKsh: true,
            depositPaidKsh: true,
            utilityDepositKsh: true,
            utilityDepositPaidKsh: true,
            paymentDueDay: true,
            leaseStartDate: true,
            updatedAt: true
          },
          orderBy: { updatedAt: "desc" }
        }),
        repositoryContext.prisma.tenantApplication.findMany({
          where: {
            buildingId,
            status: {
              in: ["pending", "approved"]
            }
          },
          select: {
            userId: true,
            houseNumber: true,
            status: true,
            updatedAt: true
          },
          orderBy: { updatedAt: "desc" }
        })
      ]);

      for (const unit of units) {
        const houseNumber = normalizeHouseNumber(unit.houseNumber);
        houseSet.add(houseNumber);
      }

      for (const tenancy of tenancies) {
        const houseNumber = normalizeHouseNumber(tenancy.unit.houseNumber);
        houseSet.add(houseNumber);
        if (residentByHouse.has(houseNumber)) {
          continue;
        }

        residentByHouse.set(houseNumber, {
          residentName: tenancy.user.fullName,
          residentPhone: tenancy.user.phone,
          residentUserId: tenancy.userId,
          portalAccessStatus: tenancy.user.requirePasswordChange ? "setup_pending" : "login_ready"
        });
      }

      for (const application of tenantApplications) {
        const houseNumber = normalizeHouseNumber(application.houseNumber);
        const resident = residentByHouse.get(houseNumber);
        if (!resident || resident.residentUserId !== application.userId) {
          continue;
        }

        if (verificationByHouse.has(houseNumber)) {
          continue;
        }

        verificationByHouse.set(
          houseNumber,
          application.status === "pending" ? "pending_review" : "verified"
        );
      }

      for (const agreement of agreements) {
        const houseNumber = normalizeHouseNumber(agreement.houseNumber);
        if (agreementByHouse.has(houseNumber)) {
          continue;
        }

        agreementByHouse.set(houseNumber, {
          identityType: agreement.identityType ?? undefined,
          identityNumber: agreement.identityNumber ?? undefined,
          occupationStatus: agreement.occupationStatus ?? undefined,
          occupationLabel: agreement.occupationLabel ?? undefined,
          organizationName: agreement.organizationName ?? undefined,
          organizationLocation: agreement.organizationLocation ?? undefined,
          emergencyContactName: agreement.emergencyContactName ?? undefined,
          emergencyContactPhone: agreement.emergencyContactPhone ?? undefined,
          messageRecipientPhones: Array.isArray(agreement.messageRecipientPhones)
            ? agreement.messageRecipientPhones.map((value) => String(value ?? "")).slice(0, 2)
            : [],
          roommatePhones: Array.isArray(agreement.roommatePhones)
            ? agreement.roommatePhones.map((value) => String(value ?? "")).slice(0, 2)
            : [],
          roommateRentShareKsh: agreement.roommateRentShareKsh ?? undefined,
          roommateSince: agreement.roommateSince?.toISOString(),
          monthlyRentKsh: agreement.monthlyRentKsh ?? undefined,
          depositKsh: agreement.depositKsh ?? undefined,
          depositPaidKsh: agreement.depositPaidKsh ?? undefined,
          utilityDepositKsh: agreement.utilityDepositKsh ?? undefined,
          utilityDepositPaidKsh: agreement.utilityDepositPaidKsh ?? undefined,
          paymentDueDay: agreement.paymentDueDay ?? undefined,
          leaseStartDate: agreement.leaseStartDate?.toISOString().slice(0, 10),
          agreementUpdatedAt: agreement.updatedAt.toISOString()
        });
      }
    }

    const buildingConfiguration = buildingConfigurationService
      ? await buildingConfigurationService.getForBuilding(buildingId)
      : null;
    const buildingRentMetadata = normalizeObjectRecord(buildingConfiguration?.metadata);
    const buildingDefaultUtilityDepositKsh = normalizeOptionalNonNegativeInteger(
      Number(buildingRentMetadata.utilityDefaultDepositKsh ?? NaN)
    );
    const roomRentDefaultsByHouse = await listRoomRentDefaultsForBuilding(buildingId);
    const memberRegistryByHouse = await listHouseholdMembersForBuilding(buildingId);
    const utilityDefaultsByHouse = listUtilityChargeDefaultsForBuilding(buildingId);
    const paymentAccess = paymentAccessService.getForBuilding(buildingId);
    const chargeableExpenditureByHouse = new Map<string, number>();
    for (const item of buildingExpenditures.values()) {
      if (
        item.buildingId !== normalizeBuildingId(buildingId) ||
        !isResidentChargeableExpenditure(item)
      ) {
        continue;
      }

      const houseNumber = normalizeHouseNumber(item.houseNumber ?? "");
      const nextTotal =
        (chargeableExpenditureByHouse.get(houseNumber) ?? 0) +
        Math.max(0, Number(item.amountKsh ?? 0));
      chargeableExpenditureByHouse.set(houseNumber, nextTotal);
    }
    const utilityBalanceByHouse = new Map<
      string,
      {
        currentDueKsh: number;
        arrearsKsh: number;
        totalOpenKsh: number;
        nextDueDate?: string;
      }
    >();
    utilityBillingService.listVisibleRoomBalances(buildingId).forEach((item) => {
      utilityBalanceByHouse.set(normalizeHouseNumber(item.houseNumber), {
        currentDueKsh: Math.max(0, Number(item.currentDueKsh ?? 0)),
        arrearsKsh: Math.max(0, Number(item.arrearsKsh ?? 0)),
        totalOpenKsh: Math.max(0, Number(item.totalOpenKsh ?? 0)),
        nextDueDate: item.nextDueDate
      });
    });

    const rentStatusByHouse = new Map<string, ReturnType<
      RentLedgerService["listCollectionStatus"]
    >[number]>();
    if (paymentAccess.rentEnabled) {
      rentLedgerService.listCollectionStatus(2_000, buildingId).forEach((item) => {
        const houseNumber = normalizeHouseNumber(item.houseNumber);
        const current = rentStatusByHouse.get(houseNumber);
        if (!current || item.buildingId === buildingId) {
          rentStatusByHouse.set(houseNumber, item);
        }
      });
    }
    const normalizedHouses = [...houseSet].sort(compareHouseNumbers);
    const rentLatePenaltyPolicy =
      rentLatePenaltyPoliciesByBuilding.get(normalizeBuildingId(buildingId)) ?? {
        enabled: false,
        amountKsh: 0,
        paymentWindowDays: 5,
        graceDays: 5
      };

    return normalizedHouses.map((houseNumber) => {
      const meter = meterMap.get(houseNumber);
      const resident = residentByHouse.get(houseNumber);
      const agreement = agreementByHouse.get(houseNumber);
      const verificationStatus = resident
        ? verificationByHouse.get(houseNumber) ?? "verified"
        : undefined;
      const billingVisible = Boolean(resident) && verificationStatus !== "pending_review";
      const registryRecord = memberRegistryByHouse.get(houseNumber);
      const utilityDefaults = utilityDefaultsByHouse.get(houseNumber);
      const rent = rentStatusByHouse.get(houseNumber);
      const roomRentDefault = roomRentDefaultsByHouse.get(houseNumber);
      const roomDefaultActive = roomRentDefault?.active ?? true;
      const roomDefaultMonthlyRentKsh = roomDefaultActive
        ? normalizeOptionalNonNegativeInteger(roomRentDefault?.monthlyRentKsh)
        : null;
      const roomDefaultRentDueDay = roomDefaultActive
        ? normalizeOptionalRentDueDay(roomRentDefault?.paymentDueDay)
        : undefined;
      const roomDefaultGraceDays = roomDefaultActive
        ? normalizeOptionalGraceDays(roomRentDefault?.graceDays)
        : undefined;
      const buildingDefaultMonthlyRentKsh =
        normalizeOptionalNonNegativeInteger(buildingConfiguration?.defaultMonthlyRentKsh) ??
        undefined;
      const buildingDefaultRentDueDay = normalizeOptionalRentDueDay(
        buildingConfiguration?.defaultRentDueDay
      );
      const buildingDefaultRentGraceDays = Math.max(
        0,
        Number(buildingConfiguration?.rentGraceDays ?? rentLatePenaltyPolicy.graceDays ?? 0)
      );
      const buildingDefaultRentPaymentWindowDays = Math.min(
        31,
        Math.max(1, Number(buildingConfiguration?.rentPaymentWindowDays ?? rentLatePenaltyPolicy.paymentWindowDays ?? 5))
      );
      const legacyAgreementMonthlyRentKsh = normalizeOptionalNonNegativeInteger(
        agreement?.monthlyRentKsh
      );
      const legacyAgreementPaymentDueDay = normalizeOptionalRentDueDay(
        agreement?.paymentDueDay
      );
      const configuredMonthlyRentKsh = roomDefaultActive
        ? (roomDefaultMonthlyRentKsh ??
          buildingDefaultMonthlyRentKsh ??
          legacyAgreementMonthlyRentKsh ??
          0)
        : 0;
      const configuredPaymentDueDay = roomDefaultActive
        ? roomDefaultRentDueDay ?? buildingDefaultRentDueDay ?? legacyAgreementPaymentDueDay
        : undefined;
      const configuredRentGraceDays = roomDefaultActive
        ? roomDefaultGraceDays ?? buildingDefaultRentGraceDays
        : 0;
      const hasRoomRentDefaultValues =
        Boolean(roomRentDefault) &&
        (roomDefaultMonthlyRentKsh != null ||
          roomDefaultRentDueDay != null ||
          roomDefaultGraceDays != null ||
          roomDefaultActive === false);
      const rentSetupSource =
        roomDefaultActive === false
          ? "room_disabled"
          : hasRoomRentDefaultValues
            ? "room_default"
            : buildingDefaultMonthlyRentKsh != null || buildingDefaultRentDueDay != null
              ? "building_default"
              : legacyAgreementMonthlyRentKsh != null
                ? "agreement_legacy"
                : "unset";
      const depositKsh = Math.max(
        0,
        Number(agreement?.depositPaidKsh ?? agreement?.depositKsh ?? 0)
      );
      const depositPaidKsh = Math.max(0, Number(agreement?.depositPaidKsh ?? 0));
      const utilityDepositRequiredKsh = normalizeOptionalNonNegativeInteger(
        agreement?.utilityDepositKsh ?? buildingDefaultUtilityDepositKsh
      );
      const utilityDepositPaidKsh = Math.max(0, Number(agreement?.utilityDepositPaidKsh ?? 0));
      const utilityDepositNeedsSetup = Boolean(resident && utilityDepositRequiredKsh == null);
      const fallbackRentBalanceKsh = configuredMonthlyRentKsh > 0 ? configuredMonthlyRentKsh : 0;
      const fallbackRentDueDate =
        configuredMonthlyRentKsh > 0
          ? buildAgreementFallbackRentDueDate(
              configuredPaymentDueDay,
              agreement?.leaseStartDate
            )
          : undefined;
      const monthlyRentKsh = paymentAccess.rentEnabled
        ? Math.max(0, Number(rent?.monthlyRentKsh ?? configuredMonthlyRentKsh))
        : 0;
      const rentBalanceKsh = paymentAccess.rentEnabled
        ? Math.max(0, Number(rent?.balanceKsh ?? fallbackRentBalanceKsh))
        : 0;
      // rentMonth covers this calendar month, even after the ledger has
      // already added next month's rent a week early.
      const currentRentDueKsh = paymentAccess.rentEnabled
        ? Math.max(
            0,
            Number(
              (rent?.rentMonth
                ? rent.rentMonth.dueKsh + rent.rentMonth.penaltyDueKsh
                : rent?.currentMonthOutstandingKsh) ??
                (monthlyRentKsh > 0
                  ? Math.min(rentBalanceKsh, monthlyRentKsh)
                  : rentBalanceKsh)
            )
          )
        : 0;
      const currentMonthRentPaidKsh = paymentAccess.rentEnabled
        ? Math.max(
            0,
            Number(
              (rent?.rentMonth?.paidKsh ?? rent?.currentMonthPaidKsh) ??
                (monthlyRentKsh > 0
                  ? Math.max(0, monthlyRentKsh - currentRentDueKsh)
                  : 0)
            )
          )
        : 0;
      const currentMonthLatePenaltyKsh =
        paymentAccess.rentEnabled && rent
          ? Math.max(0, Number(rent.currentMonthLatePenaltyKsh ?? 0))
          : 0;
      const totalLatePenaltyKsh =
        paymentAccess.rentEnabled && rent
          ? Math.max(0, Number(rent.totalLatePenaltyKsh ?? 0))
          : 0;
      const rentArrearsKsh = rent?.rentMonth
        ? rent.rentMonth.earlierDueKsh
        : Math.max(0, rentBalanceKsh - currentRentDueKsh);
      const utilitySummary = utilityBalanceByHouse.get(houseNumber);
      const utilityBalanceKsh = utilitySummary?.totalOpenKsh ?? 0;
      const currentUtilityDueKsh = utilitySummary?.currentDueKsh ?? 0;
      const utilityArrearsKsh = utilitySummary?.arrearsKsh ?? 0;
      const expenseBalanceKsh = chargeableExpenditureByHouse.get(houseNumber) ?? 0;
      const visibleRentPaymentStatus =
        paymentAccess.rentEnabled && billingVisible
          ? rent?.paymentStatus ?? (monthlyRentKsh > 0 ? "NOT_PAID" : undefined)
          : undefined;
      const visibleRentBalanceKsh = billingVisible ? rentBalanceKsh : 0;
      const visibleCurrentRentDueKsh = billingVisible ? currentRentDueKsh : 0;
      const visibleRentArrearsKsh = billingVisible ? rentArrearsKsh : 0;
      // Next month's rent, which the ledger adds a week before it is due:
      // part of the balance, but not owed yet.
      const rentNotYetDueKsh =
        billingVisible && rent?.rentMonth
          ? Math.max(0, rentBalanceKsh - currentRentDueKsh - rentArrearsKsh)
          : 0;
      const visibleCurrentMonthLatePenaltyKsh = billingVisible ? currentMonthLatePenaltyKsh : 0;
      const visibleTotalLatePenaltyKsh = billingVisible ? totalLatePenaltyKsh : 0;
      const visibleRentGraceDays = billingVisible ? configuredRentGraceDays : 0;
      const visibleLateRentPenaltyAmountKsh = billingVisible
        ? rentLatePenaltyPolicy.amountKsh
        : 0;
      const visibleCurrentMonthRentPaidKsh = billingVisible ? currentMonthRentPaidKsh : 0;
      const visibleRentDueDate =
        paymentAccess.rentEnabled && billingVisible
          ? rent?.dueDate ?? fallbackRentDueDate
          : undefined;
      const visibleCurrentUtilityDueKsh = billingVisible ? currentUtilityDueKsh : 0;
      const visibleUtilityArrearsKsh = billingVisible ? utilityArrearsKsh : 0;
      const visibleExpenseBalanceKsh = billingVisible ? expenseBalanceKsh : 0;
      const visibleNextUtilityDueDate = billingVisible ? utilitySummary?.nextDueDate : undefined;
      const visibleLatestRentPaymentReference =
        paymentAccess.rentEnabled && billingVisible
          ? rent?.latestPaymentReference
          : undefined;
      const visibleLatestRentPaymentAt =
        paymentAccess.rentEnabled && billingVisible ? rent?.latestPaymentAt : undefined;
      const visibleTotalRentPaidKsh =
        paymentAccess.rentEnabled && billingVisible
          ? Math.max(0, Number(rent?.totalPaidKsh ?? 0))
          : 0;
      const visibleUtilityBalanceKsh = billingVisible ? utilityBalanceKsh : 0;
      const defaultMembers = resident ? 1 : 0;

      return {
        houseNumber,
        residentName: resident?.residentName,
        residentPhone: resident?.residentPhone,
        messageRecipientPhones: agreement?.messageRecipientPhones ?? [],
        roommatePhones: agreement?.roommatePhones ?? [],
        roommateRentShareKsh: agreement?.roommateRentShareKsh,
        // Open utility balance by type, for splitting a rent + utilities payment.
        utilityOpenKsh: billingVisible
          ? utilityBillingService.getVisibleOpenBalanceForHouse(buildingId, houseNumber)
          : { water: 0, electricity: 0, total: 0 },
        // The tenant and roommate with what each still owes, for "who paid?".
        // Empty unless a roommate shares the house.
        payers: billingVisible && resident
          ? housePayers({
              buildingId,
              houseNumber,
              residentName: resident.residentName,
              residentPhone: resident.residentPhone,
              parentPhones: agreement?.messageRecipientPhones ?? [],
              roommatePhones: agreementPhones(agreement?.roommatePhones),
              roommateRentShareKsh: agreement?.roommateRentShareKsh,
              roommateSince: agreement?.roommateSince
            })
          : [],
        residentUserId: resident?.residentUserId,
        portalAccessStatus: resident?.portalAccessStatus,
        verificationStatus,
        identityType: agreement?.identityType,
        identityNumber: agreement?.identityNumber,
        occupationStatus: agreement?.occupationStatus,
        occupationLabel: agreement?.occupationLabel,
        organizationName: agreement?.organizationName,
        organizationLocation: agreement?.organizationLocation,
        emergencyContactName: agreement?.emergencyContactName,
        emergencyContactPhone: agreement?.emergencyContactPhone,
        agreementUpdatedAt: agreement?.agreementUpdatedAt,
        hasActiveResident: Boolean(resident),
        billing: houseBillingStatusFor(buildingId, houseNumber),
        rentEnabled: paymentAccess.rentEnabled,
        monthlyRentKsh,
        configuredMonthlyRentKsh,
        configuredPaymentDueDay,
        configuredRentGraceDays,
        buildingDefaultRentPaymentWindowDays,
        buildingDefaultMonthlyRentKsh,
        buildingDefaultRentDueDay,
        buildingDefaultRentGraceDays,
        roomDefaultMonthlyRentKsh: roomDefaultMonthlyRentKsh ?? undefined,
        roomDefaultRentDueDay,
        roomDefaultGraceDays,
        roomDefaultActive,
        rentSetupSource,
        depositKsh,
        depositRequiredKsh:
          agreement?.depositKsh == null
            ? undefined
            : Math.max(0, Number(agreement.depositKsh)),
        depositPaidKsh,
        // Every tenant owes a deposit; no amount set means nobody has checked it yet.
        depositNeedsCheck: Boolean(resident) && !(Number(agreement?.depositKsh) > 0),
        utilityDepositRequiredKsh: utilityDepositRequiredKsh ?? undefined,
        utilityDepositPaidKsh,
        utilityDepositNeedsSetup,
        rentPaymentStatus: visibleRentPaymentStatus,
        rentBalanceKsh: visibleRentBalanceKsh,
        currentRentDueKsh: visibleCurrentRentDueKsh,
        currentMonthLatePenaltyKsh: visibleCurrentMonthLatePenaltyKsh,
        totalLatePenaltyKsh: visibleTotalLatePenaltyKsh,
        rentGraceDays: visibleRentGraceDays,
        rentPaymentWindowDays: billingVisible ? buildingDefaultRentPaymentWindowDays : 0,
        lateRentPenaltyEnabled: billingVisible && rentLatePenaltyPolicy.enabled,
        lateRentPenaltyAmountKsh: visibleLateRentPenaltyAmountKsh,
        rentArrearsKsh: visibleRentArrearsKsh,
        rentDueDate: visibleRentDueDate,
        rentStage: billingVisible && paymentAccess.rentEnabled ? rent?.rentMonth?.stage : undefined,
        rentNotYetDueKsh,
        // Date the tenant promised to pay by (active / missed), for Follow up.
        rentPromise: (() => {
          const promise = getRentPaymentArrangement(buildingId, houseNumber, rentBalanceKsh);
          return promise && promise.status !== "fulfilled"
            ? { promisedDate: promise.promisedDate, status: promise.status }
            : undefined;
        })(),
        rentMonthDueDate: billingVisible && paymentAccess.rentEnabled ? rent?.rentMonth?.dueDate : undefined,
        currentMonthRentPaidKsh: visibleCurrentMonthRentPaidKsh,
        currentMonthRentOutstandingKsh: visibleCurrentRentDueKsh,
        totalRentPaidKsh: visibleTotalRentPaidKsh,
        currentUtilityDueKsh: visibleCurrentUtilityDueKsh,
        utilityArrearsKsh: visibleUtilityArrearsKsh,
        expenseBalanceKsh: visibleExpenseBalanceKsh,
        expenseArrearsKsh: visibleExpenseBalanceKsh,
        nextUtilityDueDate: visibleNextUtilityDueDate,
        latestRentPaymentReference: visibleLatestRentPaymentReference,
        latestRentPaymentAt: visibleLatestRentPaymentAt,
        roomBalanceKsh:
          visibleRentBalanceKsh + visibleUtilityBalanceKsh + visibleExpenseBalanceKsh,
        utilityBalanceKsh: visibleUtilityBalanceKsh,
        householdMembers: registryRecord?.members ?? defaultMembers,
        waterFixedChargeKsh: utilityDefaults?.waterFixedChargeKsh ?? 0,
        electricityFixedChargeKsh: utilityDefaults?.electricityFixedChargeKsh ?? 0,
        combinedUtilityChargeKsh: utilityDefaults?.combinedUtilityChargeKsh ?? 0,
        waterMeterNumber: meter?.waterMeterNumber,
        electricityMeterNumber: meter?.electricityMeterNumber,
        waterMeterUpdatedAt: meter?.waterMeterUpdatedAt,
        electricityMeterUpdatedAt: meter?.electricityMeterUpdatedAt
      };
    });
  };

  const listLandlordBuildingSummaries = async (context: {
    role: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }) => {
    const visibleBuildings = await listVisibleBuildingsForLandlordContext(context);
    const residentCountByBuilding = new Map<string, number>();
    const buildingConfigById = new Map<
      string,
      {
        wifiEnabled?: boolean;
        wifiAccessMode?: string;
      }
    >();

    if (repositoryContext.prisma && visibleBuildings.length > 0) {
      const buildingIds = visibleBuildings.map((item) => item.id);
      const activeTenancies = await repositoryContext.prisma.tenancy.findMany({
        where: {
          active: true,
          buildingId: {
            in: buildingIds
          }
        },
        select: {
          buildingId: true,
          userId: true
        }
      });

      const userSetByBuilding = new Map<string, Set<string>>();
      for (const tenancy of activeTenancies) {
        const set = userSetByBuilding.get(tenancy.buildingId) ?? new Set<string>();
        set.add(tenancy.userId);
        userSetByBuilding.set(tenancy.buildingId, set);
      }

      userSetByBuilding.forEach((set, buildingId) => {
        residentCountByBuilding.set(buildingId, set.size);
      });

      if (buildingConfigurationService) {
        await buildingConfigurationService.ensureDefaultsForBuildings(visibleBuildings);
        const configs = await buildingConfigurationService.listForBuildings(buildingIds);
        configs.forEach((config) => {
          buildingConfigById.set(config.buildingId, config);
        });
      }
    }

    return visibleBuildings
      .map((item) => ({
        wifiEnabled: buildingConfigById.get(item.id)?.wifiEnabled ?? false,
        wifiAccessMode: buildingConfigById.get(item.id)?.wifiAccessMode ?? "disabled",
        modules: buildingModules(item.id),
        id: item.id,
        name: item.name,
        address: item.address,
        county: item.county,
        cctvStatus: item.cctvStatus,
        units: item.units,
        houseNumbers: item.houseNumbers ?? [],
        media: item.media,
        residentUsers: residentCountByBuilding.get(item.id) ?? 0,
        updatedAt: item.updatedAt
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  };

  const listPaymentAccessRowsForBuildings = async (
    buildings: Array<{ id: string; name: string }>
  ) => {
    const configByBuildingId = new Map<string, BuildingConfigurationRecord>();
    if (buildingConfigurationService && buildings.length > 0) {
      await buildingConfigurationService.ensureDefaultsForBuildings(buildings);
      const configs = await buildingConfigurationService.listForBuildings(
        buildings.map((building) => building.id)
      );
      configs.forEach((config) => {
        configByBuildingId.set(config.buildingId, config);
      });
    }

    return buildings.map((building) => {
      const config = configByBuildingId.get(building.id);
      return {
        ...paymentAccessService.getForBuilding(building.id),
        ...(config
          ? {
              rentEnabled: config.rentEnabled,
              waterEnabled: config.waterEnabled,
              electricityEnabled: config.electricityEnabled
            }
          : {}),
        buildingName: building.name,
        rentPaymentWindowDays: Math.max(1, Number(config?.rentPaymentWindowDays ?? 5)),
        rentGraceDays: Math.max(0, Number(config?.rentGraceDays ?? 0)),
        lateRentPenaltyEnabled: Boolean(config?.lateRentPenaltyEnabled),
        lateRentPenaltyAmountKsh: Math.max(
          0,
          Number(config?.lateRentPenaltyAmountKsh ?? 0)
        )
      };
    });
  };

  const listLandlordResidentDirectoryRows = async (
    buildings: Array<{ id: string; name: string; houseNumbers?: string[] }>
  ) => {
    if (buildings.length === 0) {
      return [];
    }

    const rowsByBuilding = await Promise.all(
      buildings.map(async (building) => ({
        building,
        rows: await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        )
      }))
    );

    return rowsByBuilding.flatMap(({ building, rows }) =>
      rows.map((row) => ({
        ...row,
        buildingId: building.id,
        buildingName: building.name
      }))
    );
  };

  const hasUsableRoomMeterNumber = (value: string | undefined) => {
    const normalized = String(value ?? "").trim();
    if (!normalized) {
      return false;
    }

    return normalized !== "NO-METER" && normalized !== "METER-UNSET";
  };

  const billingMonthFromDate = (value: Date) =>
    `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;

  const shiftBillingMonth = (billingMonth: string, delta: number) => {
    const [yearRaw, monthRaw] = billingMonth.split("-");
    const year = Number(yearRaw);
    const month = Number(monthRaw);
    if (!Number.isFinite(year) || !Number.isFinite(month)) {
      return "";
    }

    const cursor = new Date(Date.UTC(year, month - 1 + delta, 1));
    return billingMonthFromDate(cursor);
  };

  const latestVisibleRecurringBillingMonth = (now: Date = new Date()) => {
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    return billingMonthFromDate(cursor);
  };

  const listMissingRecurringBillingMonths = (
    billingMonths: string[],
    visibleThroughMonth: string
  ) => {
    const normalizedMonths = [...new Set(
      billingMonths
        .map((item) => String(item ?? "").trim())
        .filter(Boolean)
    )].sort();
    if (normalizedMonths.length === 0) {
      return [];
    }

    const latestMonth = normalizedMonths[normalizedMonths.length - 1];
    if (!latestMonth || latestMonth >= visibleThroughMonth) {
      return [];
    }

    const monthSet = new Set(normalizedMonths);
    const results: string[] = [];
    let cursor = shiftBillingMonth(latestMonth, 1);
    while (cursor && cursor <= visibleThroughMonth) {
      if (!monthSet.has(cursor)) {
        results.push(cursor);
      }
      cursor = shiftBillingMonth(cursor, 1);
    }

    return results;
  };

  const sanitizeAuditMetadata = (value: unknown) => {
    if (value === undefined) {
      return undefined;
    }

    return JSON.parse(JSON.stringify(value));
  };

  const mapRoomAccountAuditEvent = (event: {
    id: string;
    buildingId: string;
    houseNumber: string;
    tenancyId: string | null;
    actorUserId: string | null;
    actorRole: string | null;
    actorName: string | null;
    action: string;
    summary: string;
    metadata: unknown;
    createdAt: Date;
  }) => ({
    id: event.id,
    buildingId: event.buildingId,
    houseNumber: event.houseNumber,
    tenancyId: event.tenancyId ?? undefined,
    action: event.action,
    summary: event.summary,
    actor: {
      userId: event.actorUserId ?? undefined,
      role: event.actorRole ?? undefined,
      name: event.actorName ?? undefined
    },
    metadata: event.metadata ?? undefined,
    createdAt: event.createdAt.toISOString()
  });

  const actorFromUserSession = (session: {
    userId?: string;
    role?: string;
    fullName?: string;
  }) => ({
    userId: String(session.userId ?? "").trim() || undefined,
    role: String(session.role ?? "").trim() || undefined,
    name: String(session.fullName ?? "").trim() || undefined
  });

  const actorFromLandlordContext = (context: {
    userId?: string;
    role?: string;
    userSession?: { userId: string; role: UserRole; fullName: string } | null;
  }) => ({
    userId:
      String(context.userSession?.userId ?? context.userId ?? "").trim() || undefined,
    role: String(context.role ?? context.userSession?.role ?? "").trim() || undefined,
    name: String(context.userSession?.fullName ?? "").trim() || undefined
  });

  const mapOutboundMessageForClient = (record: OutboundMessageRecord) => ({
    id: record.id,
    channel: record.channel,
    provider: record.provider,
    source: record.source,
    category: record.category,
    status: record.status,
    recipientKind: record.recipientKind,
    recipientUserId: record.recipientUserId,
    recipientName: record.recipientName,
    recipientPhoneMask: record.recipientPhone ? maskPhone(record.recipientPhone) : "",
    buildingId: record.buildingId,
    buildingName: record.buildingName,
    houseNumber: record.houseNumber,
    title: record.title,
    body: record.body,
    tag: record.tag,
    error: record.error,
    actor: record.actor,
    createdAt: record.createdAt,
    sentAt: record.sentAt,
    failedAt: record.failedAt
  });

  const mapAutomaticMessageRulesForClient = (
    record: AutomaticMessageRuleRecord,
    buildingName?: string,
    rentPolicy?: {
      rentPaymentWindowDays: number;
      rentGraceDays: number;
      lateRentPenaltyEnabled: boolean;
      lateRentPenaltyAmountKsh: number;
    }
  ) => ({
    buildingId: record.buildingId,
    buildingName,
    automaticSmsEnabled: record.automaticSmsEnabled,
    paymentReceiptsEnabled: record.paymentReceiptsEnabled,
    rentRemindersEnabled: record.rentRemindersEnabled,
    utilityRemindersEnabled: record.utilityRemindersEnabled,
    overdueNoticesEnabled: record.overdueNoticesEnabled,
    lateFeeNoticesEnabled: record.lateFeeNoticesEnabled,
    meterReadingReceiptsEnabled: record.meterReadingReceiptsEnabled,
    rentPaymentWindowDays: rentPolicy?.rentPaymentWindowDays ?? 5,
    rentGraceDays: rentPolicy?.rentGraceDays ?? 5,
    lateRentPenaltyEnabled: rentPolicy?.lateRentPenaltyEnabled ?? false,
    lateRentPenaltyAmountKsh: rentPolicy?.lateRentPenaltyAmountKsh ?? 0,
    updatedAt: record.updatedAt
  });

  const getAutomaticMessageRulesForContext = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    buildingId: string
  ) => {
    const normalizedBuildingId = String(buildingId ?? "").trim();
    if (!normalizedBuildingId) {
      return null;
    }

    const hasAccess = await canManageBuildingFromLandlordContext(
      context,
      normalizedBuildingId
    );
    if (!hasAccess) {
      return null;
    }

    const building = await store.getBuilding(normalizedBuildingId);
    const rentConfiguration = buildingConfigurationService
      ? await buildingConfigurationService.getForBuilding(normalizedBuildingId)
      : null;
    return mapAutomaticMessageRulesForClient(
      automaticMessageRuleService.getForBuilding(normalizedBuildingId),
      building?.name,
      {
        rentPaymentWindowDays: Math.max(1, Number(rentConfiguration?.rentPaymentWindowDays ?? 5)),
        rentGraceDays: Math.max(0, Number(rentConfiguration?.rentGraceDays ?? 5)),
        lateRentPenaltyEnabled: Boolean(rentConfiguration?.lateRentPenaltyEnabled),
        lateRentPenaltyAmountKsh: Math.max(0, Number(rentConfiguration?.lateRentPenaltyAmountKsh ?? 0))
      }
    );
  };

  const listMessageCenterRecordsForContext = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    options: { limit?: number; buildingId?: string } = {}
  ) => {
    const normalizedBuildingId = String(options.buildingId ?? "").trim();
    if (normalizedBuildingId) {
      const hasAccess = await canManageBuildingFromLandlordContext(
        context,
        normalizedBuildingId
      );
      if (!hasAccess) {
        return null;
      }

      return outboundMessageService.list({
        limit: options.limit,
        buildingId: normalizedBuildingId,
        includeUnscoped: false
      });
    }

    const visibleBuildingIds = await listVisibleBuildingIdsForLandlordContext(context);
    return outboundMessageService.list({
      limit: options.limit,
      buildingIds: visibleBuildingIds ?? undefined,
      includeUnscoped: context.role !== "caretaker"
    });
  };

  const listMessageDraftsForContext = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    options: { limit?: number; buildingId?: string } = {}
  ) => {
    const normalizedBuildingId = String(options.buildingId ?? "").trim();
    if (normalizedBuildingId) {
      const hasAccess = await canManageBuildingFromLandlordContext(context, normalizedBuildingId);
      if (!hasAccess) return null;
      return messageDraftService.list({ buildingId: normalizedBuildingId, limit: options.limit });
    }
    const visibleBuildingIds = await listVisibleBuildingIdsForLandlordContext(context);
    return messageDraftService.list({ buildingIds: visibleBuildingIds ?? undefined, limit: options.limit });
  };

  const buildMessageCenterPayload = async (
    context: {
      role: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    options: { limit?: number; buildingId?: string; rulesBuildingId?: string } = {}
  ) => {
    const records = await listMessageCenterRecordsForContext(context, options);
    if (!records) {
      return null;
    }
    const drafts = await listMessageDraftsForContext(context, options);
    if (!drafts) return null;
    const rulesBuildingId = String(
      options.rulesBuildingId ?? options.buildingId ?? ""
    ).trim();
    const automaticRules = rulesBuildingId
      ? await getAutomaticMessageRulesForContext(context, rulesBuildingId)
      : null;

    const messageLimit = Math.min(Math.max(Math.trunc(Number(options.limit ?? 100)), 1), 500);
    const orderedDrafts = [...drafts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const orderedSentMessages = [...records]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, Math.max(0, messageLimit - orderedDrafts.length));

    return {
      sms: {
        enabled: smsNotificationService.isEnabled(),
        provider: smsNotificationService.getProvider(),
        senderId: smsNotificationService.getSenderId(),
        pricePerPartKsh: smsPricePerPartKsh
      },
      automaticRules,
      messages: [...orderedDrafts, ...orderedSentMessages].map(mapOutboundMessageForClient)
    };
  };

  type MessageCenterRecipient = {
    recipientKind: "phone" | "room" | "building";
    recipientUserId?: string;
    recipientName?: string;
    recipientPhone: string;
    buildingId?: string;
    buildingName?: string;
    houseNumber?: string;
  };

  const listRoomMessageRecipients = async (
    buildingId: string,
    houseNumber: string,
    recipientKind: "room" | "building" = "room"
  ): Promise<MessageCenterRecipient[]> => {
    if (!repositoryContext.prisma) {
      return [];
    }

    const building = await store.getBuilding(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const tenancy = await repositoryContext.prisma.tenancy.findFirst({
      where: {
        buildingId,
        active: true,
        unit: {
          houseNumber: normalizedHouseNumber
        }
      },
      select: {
        userId: true,
        user: {
          select: {
            fullName: true,
            phone: true,
            status: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        },
        agreement: { select: { messageRecipientPhones: true, roommatePhones: true } }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const phone = normalizeKenyaPhone(tenancy?.user.phone ?? "");
    if (!tenancy || tenancy.user.status !== "active" || !phone) {
      return [];
    }

    const messagePhones = [
      ...agreementPhones(tenancy.agreement?.messageRecipientPhones),
      ...agreementPhones(tenancy.agreement?.roommatePhones)
    ];
    return [...new Set([phone, ...messagePhones])].map((recipientPhone) => ({
        recipientKind,
        recipientUserId: tenancy.userId,
        recipientName: tenancy.user.fullName,
        recipientPhone,
        buildingId,
        buildingName: building?.name,
        houseNumber: normalizeHouseNumber(tenancy.unit.houseNumber)
      }));
  };

  const listBuildingMessageRecipients = async (
    buildingId: string
  ): Promise<MessageCenterRecipient[]> => {
    if (!repositoryContext.prisma) {
      return [];
    }

    const building = await store.getBuilding(buildingId);
    if (!building) {
      return [];
    }

    const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
    const rows = await repositoryContext.prisma.tenancy.findMany({
      where: {
        buildingId,
        active: true
      },
      select: {
        userId: true,
        user: {
          select: {
            fullName: true,
            phone: true,
            status: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        },
        agreement: { select: { roommatePhones: true } }
      }
    });

    const seen = new Set<string>();
    const recipients: MessageCenterRecipient[] = [];
    for (const row of rows) {
      const houseNumber = normalizeHouseNumber(row.unit.houseNumber);
      if (
        row.user.status !== "active" ||
        !visibleHouseNumbers.has(houseNumber)
      ) {
        continue;
      }

      // Building-wide messages are for the people living there: the tenant and
      // roommates. A parent's number only gets messages sent to that house.
      const phones = [
        normalizeKenyaPhone(row.user.phone ?? ""),
        ...agreementPhones(row.agreement?.roommatePhones)
      ].filter(Boolean);
      for (const phone of new Set(phones)) {
        if (seen.has(phone)) continue;
        seen.add(phone);
        recipients.push({
          recipientKind: "building",
          recipientUserId: row.userId,
          recipientName: row.user.fullName,
          recipientPhone: phone,
          buildingId,
          buildingName: building.name,
          houseNumber
        });
      }
    }

    return recipients.sort((a, b) =>
      String(a.houseNumber ?? "").localeCompare(String(b.houseNumber ?? ""), undefined, {
        numeric: true,
        sensitivity: "base"
      })
    );
  };

  const buildLandlordRoomUrl = (buildingId?: string, houseNumber?: string) => {
    const normalizedBuildingId = String(buildingId ?? "").trim();
    const normalizedHouseNumber = String(houseNumber ?? "").trim();
    if (!normalizedBuildingId) {
      return "/landlord";
    }
    if (!normalizedHouseNumber) {
      return `/landlord/rooms/${encodeURIComponent(normalizedBuildingId)}`;
    }
    return `/landlord/rooms/${encodeURIComponent(normalizedBuildingId)}/${encodeURIComponent(
      normalizedHouseNumber
    )}`;
  };

  const buildResidentOnboardingSms = (input: {
    tenantName?: string;
    houseNumber?: string;
    residentUrl: string;
  }) => {
    const firstName =
      String(input.tenantName ?? "")
        .trim()
        .split(/\s+/)[0]
        ?.slice(0, 24) || "there";
    const houseNumber = normalizeHouseNumber(String(input.houseNumber ?? "room"));
    const fullMessage = `Resident Account: Hi ${firstName}, billing is set up for house ${houseNumber}. Open ${input.residentUrl} and verify this phone to access your records.`;
    if (fullMessage.length <= 1000) {
      return fullMessage;
    }

    return `Resident Account: Hi ${firstName}, billing is ready. Open ${input.residentUrl} and verify this phone for your records.`;
  };

  const ACTION_METER_READING_DUE = "meter_reading.due";
  // Notifications a caretaker session may see through the owner-alerts endpoints. Caretakers are
  // otherwise excluded from owner alerts on purpose (those report caretaker actions TO the owner);
  // this is a narrow, additive exception for reminders that genuinely belong to both roles, not a
  // general unblock — a defense-in-depth filter alongside recipientUserIds actually being scoped.
  const ACTION_HOUSE_ABSENCE = "house.absence";
  const CARETAKER_VISIBLE_NOTIFICATION_ACTIONS = new Set([ACTION_METER_READING_DUE, ACTION_HOUSE_ABSENCE]);
  const LEGACY_OWNER_ALERT_USER_ID = "legacy-owner-alerts";
  const ownerAlertUserIdForLandlordContext = (context: {
    role: string;
    userId?: string;
  }) => {
    const userId = String(context.userId ?? "").trim();
    if (context.role === "caretaker") {
      return userId;
    }

    return userId || LEGACY_OWNER_ALERT_USER_ID;
  };

  const enqueueOwnerNotificationForManagementAction = async (
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    input: {
      title: string;
      message: string;
      level?: "info" | "warning" | "success";
      action: string;
      buildingId?: string;
      buildingName?: string;
      houseNumber?: string;
      url?: string;
      dedupeKey?: string;
      metadata?: Record<string, unknown>;
    }
  ) => {
    if (context.role !== "caretaker" || !userAccountService) {
      return null;
    }

    const ownerStaff = await userAccountService.listLandlordAndStaffUsers(input.buildingId);
    const recipientUserIds = [
      ...ownerStaff.users
        .map((item) => item.id)
        .filter((id) => id !== context.userSession?.userId),
      LEGACY_OWNER_ALERT_USER_ID
    ];
    if (recipientUserIds.length === 0) {
      return null;
    }

    const actor = actorFromLandlordContext(context);
    const notification = ownerNotificationService.enqueue({
      ...input,
      actorUserId: actor.userId,
      actorName: actor.name,
      actorRole: actor.role,
      recipientUserIds,
      url: input.url ?? buildLandlordRoomUrl(input.buildingId, input.houseNumber)
    });

    if (notification) {
      void pushNotificationService.notifyUserIds(recipientUserIds, {
        title: notification.title,
        body: notification.message,
        level: notification.level,
        tag: notification.dedupeKey ?? `owner-alert-${notification.id}`,
        url: notification.url ?? "/landlord"
      });
    }

    return notification;
  };

  const enqueueLandlordWorkspaceNotification = async (
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    },
    input: {
      title: string;
      message: string;
      level?: "info" | "warning" | "success";
      action: string;
      buildingId?: string;
      buildingName?: string;
      houseNumber?: string;
      url?: string;
      dedupeKey?: string;
      metadata?: Record<string, unknown>;
    }
  ) => {
    if (context.role === "caretaker") {
      return enqueueOwnerNotificationForManagementAction(context, input);
    }

    const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
    if (!ownerAlertUserId) {
      return null;
    }

    const actor = actorFromLandlordContext(context);
    const recipientUserIds = [ownerAlertUserId];
    const notification = ownerNotificationService.enqueue({
      ...input,
      actorUserId: actor.userId,
      actorName: actor.name,
      actorRole: actor.role,
      recipientUserIds,
      url: input.url ?? buildLandlordRoomUrl(input.buildingId, input.houseNumber)
    });

    if (notification) {
      void pushNotificationService.notifyUserIds(recipientUserIds, {
        title: notification.title,
        body: notification.message,
        level: notification.level,
        tag: notification.dedupeKey ?? `owner-alert-${notification.id}`,
        url: notification.url ?? "/landlord"
      });
    }

    return notification;
  };

  const enqueueOwnerSystemNotification = async (input: {
    title: string;
    message: string;
    action: string;
    buildingId: string;
    buildingName?: string;
    houseNumber?: string;
    dedupeKey: string;
    metadata?: Record<string, unknown>;
  }) => {
    if (!userAccountService) return null;
    const ownerStaff = await userAccountService.listLandlordAndStaffUsers(input.buildingId);
    const recipientUserIds = [
      ...ownerStaff.users.map((item) => item.id),
      LEGACY_OWNER_ALERT_USER_ID
    ];
    const notification = ownerNotificationService.enqueue({
      ...input,
      level: "success",
      source: "system",
      actorName: "CAPTYN Housing",
      actorRole: "system",
      recipientUserIds
    });
    if (notification) {
      void pushNotificationService.notifyUserIds(recipientUserIds, {
        title: notification.title,
        body: notification.message,
        level: notification.level,
        tag: notification.dedupeKey ?? `owner-alert-${notification.id}`,
        url: notification.url ?? buildLandlordRoomUrl(input.buildingId, input.houseNumber)
      });
    }
    return notification;
  };

  // Rolling reminder: a meter is due one month after its last recorded reading.
  // One alert per building per batch of due meters; the dedupe key moves when a
  // later-read meter joins the batch, so newly due rooms are announced too.
  const maybeEnqueueMeterReadingReminder = async (building: {
    id: string;
    name: string;
    houseNumbers?: string[];
  }): Promise<void> => {
    if (buildingConfigurationService) {
      const config = await buildingConfigurationService.getForBuilding(building.id);
      if (config && config.utilityBillingMode !== "metered") {
        return;
      }
    }

    const now = new Date();
    // Only occupied rooms are due: a vacant room's starting reading shouldn't nag.
    const activeHouses = Array.isArray(building.houseNumbers)
      ? new Set(
          (await buildLandlordUtilityRegistryRows(building.id, building.houseNumbers))
            .filter((row) => row.hasActiveResident)
            .map((row) => normalizeHouseNumber(row.houseNumber))
        )
      : null;
    const dueReadings = utilityBillingService
      .listLatestMeterReadings(building.id)
      .filter((item) => !activeHouses || activeHouses.has(normalizeHouseNumber(item.houseNumber)))
      .map((item) => ({ ...item, due: getMeterReadingDueInfo(item.recordedAt, now) }))
      .filter((item) => item.due.status === "due_soon" || item.due.status === "overdue");
    if (dueReadings.length === 0) {
      return;
    }

    const dueHouses = [...new Set(dueReadings.map((item) => item.houseNumber))].sort(
      compareHouseNumbers
    );
    const latestReadDay = dueReadings
      .map((item) => item.recordedAt.slice(0, 10))
      .sort()
      .at(-1);
    const earliestDueAt = dueReadings
      .map((item) => item.due.nextDueAt ?? "")
      .filter(Boolean)
      .sort()[0];
    const anyOverdue = dueReadings.some((item) => item.due.status === "overdue");

    const ownerStaff = userAccountService
      ? await userAccountService.listLandlordAndStaffUsers(building.id)
      : { users: [] };
    const caretakerUserIds = listCaretakerRecordsForBuilding(building.id).map(
      (record) => record.userId
    );
    const recipientUserIds = [
      ...new Set([
        ...ownerStaff.users.map((item) => item.id),
        ...caretakerUserIds
      ])
    ];

    const roomWord = dueHouses.length === 1 ? "house" : "houses";
    const sample = dueHouses.slice(0, 5).join(", ");
    const dueLabel = earliestDueAt
      ? new Date(earliestDueAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          timeZone: "Africa/Nairobi"
        })
      : "";

    const notification = ownerNotificationService.enqueue({
      title: "Meter Readings Due",
      message: `${dueHouses.length} ${roomWord} in ${building.name} ${
        anyOverdue ? "are overdue for" : "are due for"
      } a meter reading${dueLabel ? ` (${dueLabel})` : ""}: ${sample}${
        dueHouses.length > 5 ? ", ..." : ""
      }.`,
      level: "warning",
      source: "system",
      action: ACTION_METER_READING_DUE,
      buildingId: building.id,
      buildingName: building.name,
      recipientUserIds,
      dedupeKey: `meter-reading-due-${normalizeBuildingId(building.id)}-${latestReadDay}`,
      url: "/landlord?view=meters",
      metadata: {
        houses: dueHouses,
        earliestDueAt
      }
    });

    if (notification) {
      void pushNotificationService.notifyUserIds(recipientUserIds, {
        title: notification.title,
        body: notification.message,
        level: notification.level,
        tag: notification.dedupeKey ?? `owner-alert-${notification.id}`,
        url: notification.url ?? "/landlord"
      });
    }
  };

  const findActiveTenancyIdForRoomAudit = async (
    buildingId: string,
    houseNumber: string
  ) => {
    if (!repositoryContext.prisma) {
      return undefined;
    }

    const tenancy = await repositoryContext.prisma.tenancy.findFirst({
      where: {
        buildingId,
        active: true,
        unit: {
          houseNumber: normalizeHouseNumber(houseNumber)
        }
      },
      select: { id: true },
      orderBy: { createdAt: "desc" }
    });

    return tenancy?.id;
  };

  const recordRoomAccountAuditEvent = async (input: {
    buildingId: string;
    houseNumber: string;
    action: string;
    summary: string;
    tenancyId?: string;
    actor?: {
      userId?: string;
      role?: string;
      name?: string;
    };
    metadata?: unknown;
  }) => {
    if (!repositoryContext.prisma) {
      return null;
    }

    const buildingId = String(input.buildingId ?? "").trim();
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    if (!buildingId || !houseNumber) {
      return null;
    }

    try {
      const tenancyId =
        String(input.tenancyId ?? "").trim() ||
        (await findActiveTenancyIdForRoomAudit(buildingId, houseNumber));
      const event = await repositoryContext.prisma.roomAccountAuditEvent.create({
        data: {
          buildingId,
          houseNumber,
          tenancyId: tenancyId || undefined,
          actorUserId: String(input.actor?.userId ?? "").trim() || undefined,
          actorRole: String(input.actor?.role ?? "").trim() || undefined,
          actorName: String(input.actor?.name ?? "").trim() || undefined,
          action: input.action,
          summary: input.summary,
          metadata: sanitizeAuditMetadata(input.metadata)
        }
      });
      return mapRoomAccountAuditEvent(event);
    } catch (error) {
      console.warn("Failed to record room account audit event:", error);
      return null;
    }
  };

  const listRoomAccountAuditEvents = async (
    buildingId: string,
    houseNumber: string,
    limit = 80
  ) => {
    if (!repositoryContext.prisma) {
      return [];
    }

    try {
      const rows = await repositoryContext.prisma.roomAccountAuditEvent.findMany({
        where: {
          buildingId,
          houseNumber: normalizeHouseNumber(houseNumber)
        },
        orderBy: { createdAt: "desc" },
        take: Math.min(Math.max(Math.trunc(limit), 1), 200)
      });

      return rows.map(mapRoomAccountAuditEvent);
    } catch (error) {
      console.warn("Failed to list room account audit events:", error);
      return [];
    }
  };

  const listRoomBillingHolds = async (
    buildingId: string,
    houseNumber: string,
    limit = 80
  ) => {
    if (!repositoryContext.prisma) {
      return [];
    }

    try {
      const rows = await repositoryContext.prisma.roomBillingHold.findMany({
        where: {
          buildingId,
          houseNumber: normalizeHouseNumber(houseNumber)
        },
        orderBy: [{ canceledAt: "asc" }, { createdAt: "desc" }],
        take: Math.min(Math.max(Math.trunc(limit), 1), 200)
      });

      return rows.map(mapRoomBillingHold);
    } catch (error) {
      console.warn("Failed to list room billing holds:", error);
      return [];
    }
  };

  const AUTO_ROOM_BILLING_HOLD_PREFIX = "Auto-paused";
  const AUTO_ROOM_BILLING_HOLD_END_MONTH = OPEN_ENDED_BILLING_MONTH;

  const isAutoRoomBillingHoldReason = (reason: string | null | undefined) =>
    String(reason ?? "").trim().startsWith(AUTO_ROOM_BILLING_HOLD_PREFIX);

  const cancelAutoRoomBillingHolds = async ({
    buildingId,
    houseNumber,
    actor,
    reason
  }: {
    buildingId: string;
    houseNumber: string;
    actor: ReturnType<typeof actorFromLandlordContext>;
    reason?: string;
  }) => {
    const prisma = repositoryContext.prisma;
    if (!prisma) {
      return [];
    }

    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const activeHolds = await prisma.roomBillingHold.findMany({
      where: {
        buildingId,
        houseNumber: normalizedHouseNumber,
        canceledAt: null
      },
      orderBy: { createdAt: "desc" }
    });

    const autoHolds = activeHolds.filter((hold) => isAutoRoomBillingHoldReason(hold.reason));
    if (autoHolds.length === 0) {
      return [];
    }

    const canceled = await Promise.all(
      autoHolds.map((hold) =>
        prisma.roomBillingHold.update({
          where: { id: hold.id },
          data: {
            canceledAt: new Date(),
            canceledByUserId: actor.userId,
            canceledByRole: actor.role,
            canceledByName: actor.name,
            cancelReason: reason
          }
        })
      )
    );

    await refreshRoomBillingHoldCache(true);
    return canceled.map(mapRoomBillingHold);
  };

  const ensureAutoRoomBillingPause = async ({
    buildingId,
    houseNumber,
    actor,
    startMonth,
    endMonth,
    reason
  }: {
    buildingId: string;
    houseNumber: string;
    actor: ReturnType<typeof actorFromLandlordContext>;
    startMonth: string;
    endMonth: string;
    reason: string;
  }) => {
    if (!repositoryContext.prisma) {
      return null;
    }

    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const existing = await repositoryContext.prisma.roomBillingHold.findFirst({
      where: {
        buildingId,
        houseNumber: normalizedHouseNumber,
        canceledAt: null,
        scope: "all",
        utilityType: null,
        reason
      },
      orderBy: { createdAt: "desc" }
    });

    if (existing) {
      return mapRoomBillingHold(existing);
    }

    const created = await repositoryContext.prisma.roomBillingHold.create({
      data: {
        buildingId,
        houseNumber: normalizedHouseNumber,
        scope: "all",
        utilityType: null,
        startMonth,
        endMonth,
        reason,
        createdByUserId: actor.userId,
        createdByRole: actor.role,
        createdByName: actor.name
      }
    });

    await refreshRoomBillingHoldCache(true);
    return mapRoomBillingHold(created);
  };

  const buildLandlordRoomLedgerPayload = async (
    building: Awaited<ReturnType<typeof store.getBuilding>>,
    houseNumber: string
  ) => {
    if (!building) {
      throw new Error("Building not found");
    }

    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const [
      roomRows,
      visibleHouseNumbers,
      buildingConfiguration,
      auditEvents,
      billingHolds,
      agreementState,
      tenantAgreementDraft
    ] = await Promise.all([
      buildLandlordUtilityRegistryRows(building.id, [normalizedHouseNumber]),
      listVisibleHouseNumbersForBuildings([building]),
      buildingConfigurationService
        ? buildingConfigurationService.getForBuilding(building.id)
        : Promise.resolve(null),
      listRoomAccountAuditEvents(building.id, normalizedHouseNumber),
      listRoomBillingHolds(building.id, normalizedHouseNumber),
      userAccountService
        ? userAccountService.getActiveTenantAgreement({
            buildingId: building.id,
            houseNumber: normalizedHouseNumber
          })
        : Promise.resolve(null),
      userAccountService
        ? userAccountService.getTenantAgreementDraft({
            buildingId: building.id,
            houseNumber: normalizedHouseNumber
          })
        : Promise.resolve(null)
    ]);
    const resolvedAgreementState =
      agreementState && !agreementState.hasActiveResident && tenantAgreementDraft
        ? { ...agreementState, isDraft: true, agreement: tenantAgreementDraft }
        : agreementState;

    const room =
      roomRows.find((item) => normalizeHouseNumber(item.houseNumber) === normalizedHouseNumber) ??
      null;

    if (!room) {
      throw new Error("House not found");
    }

    const utilityBills = utilityBillingService
      .listBills({
        buildingId: building.id,
        houseNumber: normalizedHouseNumber,
        limit: 600
      })
      .sort((a, b) =>
        (b.dueDate || b.updatedAt || b.createdAt).localeCompare(
          a.dueDate || a.updatedAt || a.createdAt
        )
      );
    const utilityPayments = utilityBillingService
      .listPayments({
        buildingId: building.id,
        houseNumber: normalizedHouseNumber,
        limit: 600
      })
      .sort((a, b) => (b.paidAt || b.createdAt).localeCompare(a.paidAt || a.createdAt));
    const rentPayments = rentLedgerService
      .listPayments({
        buildingId: building.id,
        houseNumber: normalizedHouseNumber
      })
      .sort((a, b) => (b.paidAt || b.createdAt).localeCompare(a.paidAt || a.createdAt))
      .slice(0, 600);
    const expenditures = [...buildingExpenditures.values()]
      .filter(
        (item) =>
          item.buildingId === normalizeBuildingId(building.id) &&
          normalizeHouseNumber(item.houseNumber ?? "") === normalizedHouseNumber
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const tickets = userSupportService
      .listAllReports({ limit: 300 })
      .filter(
        (item) =>
          item.buildingId === building.id &&
          normalizeHouseNumber(item.houseNumber) === normalizedHouseNumber
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const visibleThroughBillingMonth = latestVisibleRecurringBillingMonth();
    const monthlyCombinedCharge = getMonthlyCombinedUtilityCharge(
      building.id,
      visibleThroughBillingMonth
    );
    const positiveUtilityBills = utilityBills.filter(
      (item) => Math.max(0, Number(item.amountKsh ?? 0)) > 0
    );
    const postedBillingMonths = [...new Set(
      positiveUtilityBills.map((item) => item.billingMonth).filter(Boolean)
    )].sort();
    const latestPostedBillingMonth =
      postedBillingMonths.length > 0
        ? postedBillingMonths[postedBillingMonths.length - 1]
        : null;
    const latestPostedMonthlyChargeKsh = latestPostedBillingMonth
      ? positiveUtilityBills
          .filter((item) => item.billingMonth === latestPostedBillingMonth)
          .reduce((sum, item) => sum + Math.max(0, Number(item.amountKsh ?? 0)), 0)
      : 0;
    const rawMissingBillingMonths = listMissingRecurringBillingMonths(
      postedBillingMonths,
      visibleThroughBillingMonth
    );
    const heldRecurringBillingMonths = rawMissingBillingMonths.filter((billingMonth) =>
      (["water", "electricity"] as const).every((utilityType) =>
        isRoomBillingHeld({
          buildingId: building.id,
          houseNumber: normalizedHouseNumber,
          kind: "utility",
          utilityType,
          billingMonth
        })
      )
    );
    const possibleMissingBillingMonths = rawMissingBillingMonths.filter(
      (billingMonth) => !heldRecurringBillingMonths.includes(billingMonth)
    );
    const hasBothMeters =
      hasUsableRoomMeterNumber(room.waterMeterNumber) &&
      hasUsableRoomMeterNumber(room.electricityMeterNumber);
    const resolvedWaterFixedChargeKsh =
      Math.max(0, Number(room.waterFixedChargeKsh ?? 0)) ||
      Math.max(0, Number(buildingConfiguration?.defaultWaterFixedChargeKsh ?? 0));
    const resolvedElectricityFixedChargeKsh =
      Math.max(0, Number(room.electricityFixedChargeKsh ?? 0)) ||
      Math.max(0, Number(buildingConfiguration?.defaultElectricityFixedChargeKsh ?? 0));
    const roomCombinedChargeKsh = Math.max(0, Number(room.combinedUtilityChargeKsh ?? 0));
    const buildingDefaultCombinedChargeKsh = Math.max(
      0,
      Number(buildingConfiguration?.defaultCombinedUtilityChargeKsh ?? 0)
    );
    const monthlyCombinedChargeKsh = Math.max(0, Number(monthlyCombinedCharge?.amountKsh ?? 0));
    let estimatedRecurringMonthlyChargeKsh = Math.max(0, latestPostedMonthlyChargeKsh);
    let resolvedChargeSource:
      | "disabled"
      | "metered"
      | "room_custom_combined"
      | "monthly_override_combined"
      | "building_default_combined"
      | "fixed_charge"
      | "unconfigured" = "unconfigured";

    const utilityBillingMode =
      (buildingConfiguration?.utilityBillingMode as string | undefined) ?? "metered";
    if (utilityBillingMode === "disabled") {
      resolvedChargeSource = "disabled";
      estimatedRecurringMonthlyChargeKsh = 0;
    } else if (roomCombinedChargeKsh > 0) {
      resolvedChargeSource = "room_custom_combined";
      if (estimatedRecurringMonthlyChargeKsh <= 0) {
        estimatedRecurringMonthlyChargeKsh = roomCombinedChargeKsh;
      }
    } else if (monthlyCombinedChargeKsh > 0) {
      resolvedChargeSource = "monthly_override_combined";
      if (estimatedRecurringMonthlyChargeKsh <= 0) {
        estimatedRecurringMonthlyChargeKsh = monthlyCombinedChargeKsh;
      }
    } else if (buildingDefaultCombinedChargeKsh > 0) {
      resolvedChargeSource = "building_default_combined";
      if (estimatedRecurringMonthlyChargeKsh <= 0) {
        estimatedRecurringMonthlyChargeKsh = buildingDefaultCombinedChargeKsh;
      }
    } else if (
      resolvedWaterFixedChargeKsh > 0 ||
      resolvedElectricityFixedChargeKsh > 0
    ) {
      resolvedChargeSource = "fixed_charge";
      if (estimatedRecurringMonthlyChargeKsh <= 0) {
        estimatedRecurringMonthlyChargeKsh =
          resolvedWaterFixedChargeKsh + resolvedElectricityFixedChargeKsh;
      }
    } else if (hasBothMeters) {
      resolvedChargeSource = "metered";
    }

    const estimatedRecurringBackfillKsh =
      possibleMissingBillingMonths.length * Math.max(0, estimatedRecurringMonthlyChargeKsh);
    const overappliedBills = utilityBills
      .map((bill) => {
        const paidKsh = (bill.payments ?? []).reduce(
          (sum, payment) => sum + Math.max(0, Number(payment.amountKsh ?? 0)),
          0
        );
        return {
          utilityType: bill.utilityType,
          billingMonth: bill.billingMonth,
          amountKsh: Math.max(0, Number(bill.amountKsh ?? 0)),
          balanceKsh: Math.max(0, Number(bill.balanceKsh ?? 0)),
          paidKsh,
          paymentCount: bill.payments?.length ?? 0
        };
      })
      .filter((item) => item.paidKsh > item.amountKsh && item.amountKsh >= 0);

    return {
      building: {
        id: building.id,
        name: building.name,
        address: building.address,
        county: building.county,
        houseRegistered: (building.houseNumbers ?? [])
          .map((item) => normalizeHouseNumber(item))
          .includes(normalizedHouseNumber),
        visibleToLandlord: visibleHouseNumbers.has(normalizedHouseNumber)
      },
      room: {
        ...room,
        buildingId: building.id,
        buildingName: building.name
      },
      utilityBillingMode,
      chargeSetup: {
        source: resolvedChargeSource,
        hasBothMeters,
        roomCombinedChargeKsh,
        monthlyCombinedChargeKsh,
        buildingDefaultCombinedChargeKsh,
        resolvedWaterFixedChargeKsh,
        resolvedElectricityFixedChargeKsh
      },
      summary: {
        displayedOutstandingKsh: Math.max(0, Number(room.roomBalanceKsh ?? 0)),
        rentOutstandingKsh: Math.max(0, Number(room.rentBalanceKsh ?? 0)),
        utilityOutstandingKsh: Math.max(0, Number(room.utilityBalanceKsh ?? 0)),
        expenseChargesKsh: Math.max(0, Number(room.expenseBalanceKsh ?? 0)),
        currentUtilityDueKsh: Math.max(0, Number(room.currentUtilityDueKsh ?? 0)),
        utilityArrearsKsh: Math.max(0, Number(room.utilityArrearsKsh ?? 0)),
        currentMonthRentPaidKsh: Math.max(0, Number(room.currentMonthRentPaidKsh ?? 0)),
        currentMonthRentOutstandingKsh: Math.max(
          0,
          Number(room.currentMonthRentOutstandingKsh ?? 0)
        ),
        totalRentPaidKsh: Math.max(0, Number(room.totalRentPaidKsh ?? 0)),
        projectedOutstandingKsh:
          Math.max(0, Number(room.roomBalanceKsh ?? 0)) + estimatedRecurringBackfillKsh
      },
      anomalies: {
        visibleThroughBillingMonth,
        postedBillingMonths,
        latestPostedBillingMonth,
        latestPostedMonthlyChargeKsh,
        possibleMissingBillingMonths,
        heldRecurringBillingMonths,
        estimatedRecurringMonthlyChargeKsh,
        estimatedRecurringBackfillKsh,
        overstatedOrphanedRoom: !(
          (building.houseNumbers ?? [])
            .map((item) => normalizeHouseNumber(item))
            .includes(normalizedHouseNumber)
        ),
        overappliedBills
      },
      utilityBills,
      rentPayments,
      rentPaymentArrangement: getRentPaymentArrangement(building.id, normalizedHouseNumber, room.rentBalanceKsh),
      utilityPayments,
      expenditures,
      tickets,
      auditEvents,
      billingHolds,
      billing: houseBillingStatusFor(building.id, normalizedHouseNumber),
      agreementState: resolvedAgreementState,
      monthlyCombinedCharge,
      buildingConfiguration
    };
  };

  const listLandlordRentCollectionStatusRows = async (
    visibleBuildingIds: Set<string>,
    limit: number
  ) => {
    await refreshRoomBillingHoldCache();
    const activeRentRoomKeys = new Set<string>();
    if (repositoryContext.prisma && visibleBuildingIds.size > 0) {
      const activeTenancies = await repositoryContext.prisma.tenancy.findMany({
        where: {
          buildingId: {
            in: [...visibleBuildingIds]
          },
          active: true,
          unit: {
            isActive: true
          }
        },
        select: {
          buildingId: true,
          unit: {
            select: {
              houseNumber: true
            }
          }
        }
      });
      activeTenancies.forEach((item) => {
        activeRentRoomKeys.add(
          `${normalizeBuildingId(item.buildingId)}:${normalizeHouseNumber(
            item.unit.houseNumber
          )}`
        );
      });
    }

    const ledgerRows: Array<{
      buildingId: string;
      houseNumber: string;
      paymentStatus: string;
      monthlyRentKsh: number;
      balanceKsh: number;
      paidAmountKsh: number;
      currentMonthPaidKsh: number;
      currentMonthOutstandingKsh: number;
      arrearsKsh: number;
      totalPaidKsh: number;
      currentMonthLatePenaltyKsh: number;
      totalLatePenaltyKsh: number;
      dueDate: string;
      latestPaymentReference?: string;
      latestPaymentAt?: string;
      latestPaymentRecordedAt?: string;
      latestPaymentBillingMonth?: string;
      latestPaymentAmountKsh?: number;
      rentMonth?: RentMonthFigures;
      creditKsh?: number;
    }> = rentLedgerService
      .listCollectionStatus(limit)
      .filter((item) => visibleBuildingIds.has(item.buildingId))
      .filter((item) => paymentAccessService.isEnabled(item.buildingId, "rent"))
      .filter(
        (item) =>
          !repositoryContext.prisma ||
          activeRentRoomKeys.has(
            `${normalizeBuildingId(item.buildingId)}:${normalizeHouseNumber(
              item.houseNumber
            )}`
          )
      )
      .map((item) => ({
        buildingId: item.buildingId,
        houseNumber: item.houseNumber,
        paymentStatus: item.paymentStatus.toUpperCase(),
        monthlyRentKsh: item.monthlyRentKsh,
        balanceKsh: item.balanceKsh,
        paidAmountKsh: item.paidAmountKsh,
        currentMonthPaidKsh: item.currentMonthPaidKsh,
        currentMonthOutstandingKsh: item.currentMonthOutstandingKsh,
        arrearsKsh: item.arrearsKsh,
        totalPaidKsh: item.totalPaidKsh,
        currentMonthLatePenaltyKsh: item.currentMonthLatePenaltyKsh,
        totalLatePenaltyKsh: item.totalLatePenaltyKsh,
        dueDate: item.dueDate,
        latestPaymentReference: item.latestPaymentReference,
        latestPaymentAt: item.latestPaymentAt,
        latestPaymentRecordedAt: item.latestPaymentRecordedAt,
        latestPaymentBillingMonth: item.latestPaymentBillingMonth,
        latestPaymentAmountKsh: item.latestPaymentAmountKsh,
        rentMonth: item.rentMonth,
        creditKsh: item.creditKsh
      }));
    const collectionRowsByKey = new Map(
      ledgerRows.map((item) => [
        `${normalizeBuildingId(item.buildingId)}:${normalizeHouseNumber(item.houseNumber)}`,
        item
      ])
    );

    if (repositoryContext.prisma && visibleBuildingIds.size > 0) {
      const agreementRows = await repositoryContext.prisma.tenantAgreement.findMany({
        where: {
          buildingId: {
            in: [...visibleBuildingIds]
          },
          monthlyRentKsh: {
            gt: 0
          },
          tenancy: {
            active: true,
            unit: {
              isActive: true
            }
          }
        },
        select: {
          buildingId: true,
          houseNumber: true,
          monthlyRentKsh: true,
          paymentDueDay: true,
          leaseStartDate: true,
          updatedAt: true
        },
        orderBy: { updatedAt: "desc" }
      });

      for (const agreement of agreementRows) {
        const key = `${normalizeBuildingId(agreement.buildingId)}:${normalizeHouseNumber(
          agreement.houseNumber
        )}`;
        if (collectionRowsByKey.has(key)) {
          continue;
        }

        const monthlyRentKsh = Math.max(0, Number(agreement.monthlyRentKsh ?? 0));
        if (monthlyRentKsh <= 0) {
          continue;
        }

        collectionRowsByKey.set(key, {
          buildingId: agreement.buildingId,
          houseNumber: normalizeHouseNumber(agreement.houseNumber),
          paymentStatus: "NOT_PAID",
          monthlyRentKsh,
          balanceKsh: monthlyRentKsh,
          paidAmountKsh: 0,
          currentMonthPaidKsh: 0,
          currentMonthOutstandingKsh: monthlyRentKsh,
          arrearsKsh: 0,
          totalPaidKsh: 0,
          currentMonthLatePenaltyKsh: 0,
          totalLatePenaltyKsh: 0,
          dueDate: buildAgreementFallbackRentDueDate(
            agreement.paymentDueDay ?? undefined,
            agreement.leaseStartDate
          ),
          latestPaymentReference: undefined,
          latestPaymentAt: undefined,
          latestPaymentAmountKsh: undefined
        });
      }

      const roomRentDefaults = await repositoryContext.prisma.roomRentDefault.findMany({
        where: {
          buildingId: { in: [...visibleBuildingIds] },
          active: true,
          monthlyRentKsh: { gt: 0 }
        },
        select: {
          buildingId: true,
          houseNumber: true,
          monthlyRentKsh: true,
          paymentDueDay: true
        },
        orderBy: { updatedAt: "desc" }
      });
      for (const roomDefault of roomRentDefaults) {
        const houseNumber = normalizeHouseNumber(roomDefault.houseNumber);
        const key = `${normalizeBuildingId(roomDefault.buildingId)}:${houseNumber}`;
        if (!activeRentRoomKeys.has(key) || collectionRowsByKey.has(key)) {
          continue;
        }

        const monthlyRentKsh = Math.max(0, Number(roomDefault.monthlyRentKsh ?? 0));
        if (monthlyRentKsh <= 0) {
          continue;
        }

        collectionRowsByKey.set(key, {
          buildingId: roomDefault.buildingId,
          houseNumber,
          paymentStatus: "NOT_PAID",
          monthlyRentKsh,
          balanceKsh: monthlyRentKsh,
          paidAmountKsh: 0,
          currentMonthPaidKsh: 0,
          currentMonthOutstandingKsh: monthlyRentKsh,
          arrearsKsh: 0,
          totalPaidKsh: 0,
          currentMonthLatePenaltyKsh: 0,
          totalLatePenaltyKsh: 0,
          dueDate: buildAgreementFallbackRentDueDate(
            roomDefault.paymentDueDay ?? undefined
          ),
          latestPaymentReference: undefined,
          latestPaymentAt: undefined,
          latestPaymentAmountKsh: undefined
        });
      }
    }

    // Houses not billed for rent this month: nothing is due, so they don't
    // count toward expected or unpaid rent, and say "not billed" rather than
    // "paid" or "not paid". Money they still owe from before stays visible.
    const month = billingMonthFromDate(new Date());
    return [...collectionRowsByKey.values()].slice(0, limit).map((item) => {
      const billing = houseBillingStatusFor(item.buildingId, item.houseNumber, month);
      // Rows without a ledger record are placeholders charging a full month.
      const fromLedger = ledgerRows.includes(item as (typeof ledgerRows)[number]);
      const rentMonth =
        item.rentMonth ??
        rentMonthFigures({
          month,
          monthlyRentKsh: item.monthlyRentKsh,
          balanceKsh: billing.rent.billed ? item.monthlyRentKsh : 0,
          cycleMonth: month,
          schedulePolicy: rentSchedulePolicyFor(item.buildingId, item.houseNumber),
          isBilled: () => billing.rent.billed
        });
      if (billing.rent.billed) {
        return { ...item, billing, rentMonth };
      }
      const owesFromBefore = Math.max(0, Number(item.balanceKsh ?? 0)) > 0;
      return {
        ...item,
        billing,
        rentMonth,
        ...(fromLedger ? {} : { balanceKsh: 0, currentMonthOutstandingKsh: 0 }),
        paymentStatus: owesFromBefore && fromLedger ? item.paymentStatus : "NOT_BILLED"
      };
    });
  };

  const buildResidentRentStatusDetails = (
    balanceKsh: number,
    dueDateValue: string,
    paymentWindowDaysValue: number,
    graceDaysValue: number
  ) => {
    const now = new Date();
    const safeDueDate = Number.isNaN(new Date(dueDateValue).getTime()) ? now.toISOString() : dueDateValue;
    const paymentWindowDays = Math.min(31, Math.max(1, Math.round(Number(paymentWindowDaysValue) || 1)));
    const graceDays = Math.min(31, Math.max(0, Math.round(Number(graceDaysValue) || 0)));
    const schedule = rentSchedule(safeDueDate, { paymentWindowDays, graceDays });
    const overdueStartsAtDate = schedule.payBy ?? now;
    const daysToDue = Math.ceil((new Date(safeDueDate).getTime() - now.getTime()) / 86400000);
    const daysToOverdue = Math.ceil((overdueStartsAtDate.getTime() - now.getTime()) / 86400000);
    const normalizedBalance = Math.max(0, Math.round(Number(balanceKsh) || 0));

    return {
      status:
        normalizedBalance <= 0
          ? "clear"
          : rentStage(safeDueDate, now, { paymentWindowDays, graceDays }) === "overdue" ||
              rentStage(safeDueDate, now, { paymentWindowDays, graceDays }) === "late"
            ? "overdue"
            : "due_soon",
      paymentWindowDays,
      graceDays,
      overdueStartsAt: overdueStartsAtDate.toISOString(),
      daysToDue,
      daysToOverdue
    };
  };

  const buildResidentRentProfile = async (session: {
    buildingId: string;
    houseNumber: string;
  }) => {
    const normalizedHouseNumber = normalizeHouseNumber(session.houseNumber);
    const [registryRows, ledgerRentDue] = await Promise.all([
      buildLandlordUtilityRegistryRows(session.buildingId, [normalizedHouseNumber]),
      Promise.resolve(rentLedgerService.getRentDue(session.buildingId, normalizedHouseNumber))
    ]);
    const registryRow =
      registryRows.find(
        (item) => normalizeHouseNumber(item.houseNumber) === normalizedHouseNumber
      ) ?? null;
    const configuredMonthlyRentKsh = Math.max(
      0,
      Math.round(
        Number(
          registryRow?.configuredMonthlyRentKsh ??
            registryRow?.monthlyRentKsh ??
            ledgerRentDue?.monthlyRentKsh ??
            0
        )
      )
    );
    const configuredPaymentDueDay =
      registryRow?.configuredPaymentDueDay ?? normalizeOptionalRentDueDay(undefined);
    const configuredGraceDays = Math.max(
      0,
      Math.round(Number(registryRow?.configuredRentGraceDays ?? ledgerRentDue?.graceDays ?? 0))
    );
    const configuredPaymentWindowDays = Math.min(
      31,
      Math.max(1, Math.round(Number(registryRow?.buildingDefaultRentPaymentWindowDays ?? 5)))
    );
    const rentSetup = {
      source: registryRow?.rentSetupSource ?? (ledgerRentDue ? "ledger" : "unset"),
      monthlyRentKsh: configuredMonthlyRentKsh,
      paymentDueDay: configuredPaymentDueDay ?? null,
      graceDays: configuredGraceDays,
      dueDate: registryRow?.rentDueDate ?? ledgerRentDue?.dueDate,
      buildingDefaultMonthlyRentKsh: registryRow?.buildingDefaultMonthlyRentKsh ?? null,
      buildingDefaultRentDueDay: registryRow?.buildingDefaultRentDueDay ?? null,
      buildingDefaultRentGraceDays: registryRow?.buildingDefaultRentGraceDays ?? 0,
      buildingDefaultRentPaymentWindowDays:
        registryRow?.buildingDefaultRentPaymentWindowDays ?? 5,
      roomDefaultMonthlyRentKsh: registryRow?.roomDefaultMonthlyRentKsh ?? null,
      roomDefaultRentDueDay: registryRow?.roomDefaultRentDueDay ?? null,
      roomDefaultGraceDays: registryRow?.roomDefaultGraceDays ?? null,
      roomDefaultActive: registryRow?.roomDefaultActive ?? true
    };
    const rentConfigured =
      Boolean(ledgerRentDue) ||
      (rentSetup.source !== "room_disabled" &&
        rentSetup.source !== "unset" &&
        configuredMonthlyRentKsh > 0);

    if (!rentConfigured) {
      return {
        rentConfigured: false,
        rentSetup,
        rentDue: null as Record<string, unknown> | null,
        message:
          rentSetup.source === "room_disabled"
            ? "Rent is not charged for this house."
            : "Rent setup is not configured yet for this house."
      };
    }

    const dueDate =
      ledgerRentDue?.dueDate ??
      registryRow?.rentDueDate ??
      buildAgreementFallbackRentDueDate(configuredPaymentDueDay);
    const balanceKsh = Math.max(
      0,
      Math.round(Number(ledgerRentDue?.balanceKsh ?? configuredMonthlyRentKsh))
    );
    const currentMonthLatePenaltyKsh = Math.max(
      0,
      Math.round(Number(ledgerRentDue?.currentMonthLatePenaltyKsh ?? 0))
    );
    const totalLatePenaltyKsh = Math.max(
      0,
      Math.round(Number(ledgerRentDue?.totalLatePenaltyKsh ?? currentMonthLatePenaltyKsh))
    );
    const safeDueDate = new Date(dueDate);
    const currentBillingMonth = Number.isNaN(safeDueDate.getTime())
      ? billingMonthFromDate(new Date())
      : billingMonthFromDate(safeDueDate);
    const rentMonth = rentMonthFigures({
      month: billingMonthFromDate(new Date()),
      monthlyRentKsh: configuredMonthlyRentKsh,
      balanceKsh,
      cycleMonth: ledgerRentDue?.currentBillingMonth ?? currentBillingMonth,
      cycleDueDate: dueDate,
      schedulePolicy: rentSchedulePolicyFor(session.buildingId, normalizedHouseNumber),
      isBilled: (month) =>
        !isRoomBillingHeld({
          buildingId: session.buildingId,
          houseNumber: normalizedHouseNumber,
          kind: "rent",
          billingMonth: month
        }),
      latePenaltyCharges: ledgerRentDue?.latePenaltyCharges
    });
    const rentAmountDueNowKsh =
      rentMonth.dueKsh + rentMonth.penaltyDueKsh + rentMonth.earlierDueKsh;
    const rentNotYetDueKsh = Math.max(0, balanceKsh - rentAmountDueNowKsh);
    const statusDetails = buildResidentRentStatusDetails(
      rentAmountDueNowKsh,
      rentMonth.dueDate ?? dueDate,
      configuredPaymentWindowDays,
      configuredGraceDays
    );
    if (rentMonth.earlierDueKsh > 0) {
      statusDetails.status = "overdue";
    }

    return {
      rentConfigured: true,
      rentSetup,
      rentDue: {
        ...(ledgerRentDue ?? {}),
        buildingId: session.buildingId,
        houseNumber: normalizedHouseNumber,
        monthlyRentKsh: configuredMonthlyRentKsh,
        balanceKsh,
        dueDate,
        updatedAt: ledgerRentDue?.updatedAt ?? new Date().toISOString(),
        payments: ledgerRentDue?.payments ?? [],
        latePenaltyCharges: ledgerRentDue?.latePenaltyCharges ?? [],
        paymentStatus:
          ledgerRentDue?.paymentStatus ?? (balanceKsh <= 0 ? "paid" : "not_paid"),
        currentBillingMonth: ledgerRentDue?.currentBillingMonth ?? currentBillingMonth,
        paidAmountKsh: rentMonth.paidKsh,
        currentMonthPaidKsh: rentMonth.paidKsh,
        currentMonthOutstandingKsh: rentMonth.dueKsh,
        arrearsKsh: rentMonth.earlierDueKsh,
        rentCurrentMonthDueKsh: rentMonth.dueKsh,
        rentArrearsKsh: rentMonth.earlierDueKsh,
        rentMonthPenaltyDueKsh: rentMonth.penaltyDueKsh,
        rentMonthDueDate: rentMonth.dueDate ?? dueDate,
        rentNotYetDueKsh,
        rentAmountDueNowKsh,
        totalPaidKsh: ledgerRentDue?.totalPaidKsh ?? 0,
        currentMonthLatePenaltyKsh,
        totalLatePenaltyKsh,
        ...statusDetails,
        rentSetup,
        rentSetupSource: rentSetup.source,
        paymentDueDay: configuredPaymentDueDay ?? null,
        rentDepositRequiredKsh: registryRow?.depositRequiredKsh ?? null,
        rentDepositPaidKsh: registryRow?.depositPaidKsh ?? 0,
        rentDepositDueKsh: registryRow?.depositRequiredKsh == null
          ? null
          : Math.max(0, Number(registryRow.depositRequiredKsh) - Number(registryRow.depositPaidKsh ?? 0)),
        utilityDepositRequiredKsh: registryRow?.utilityDepositRequiredKsh ?? null,
        utilityDepositPaidKsh: registryRow?.utilityDepositPaidKsh ?? 0,
        utilityDepositDueKsh: registryRow?.utilityDepositRequiredKsh == null
          ? null
          : Math.max(0, Number(registryRow.utilityDepositRequiredKsh) - Number(registryRow.utilityDepositPaidKsh ?? 0)),
        utilityDepositNeedsSetup: registryRow?.utilityDepositNeedsSetup ?? true
      }
    };
  };

  const STARTUP_RECURRING_UTILITY_BACKFILL_INTERVAL_MS = 10 * 60 * 1000;
  let startupRecurringUtilityBackfillPromise: Promise<unknown> | null = null;
  let startupRecurringUtilityBackfillLastStartedAt = 0;

  function scheduleStartupRecurringUtilityBackfill(reason: string) {
    const now = Date.now();
    if (
      startupRecurringUtilityBackfillPromise ||
      now - startupRecurringUtilityBackfillLastStartedAt <
        STARTUP_RECURRING_UTILITY_BACKFILL_INTERVAL_MS
    ) {
      return;
    }

    startupRecurringUtilityBackfillLastStartedAt = now;
    startupRecurringUtilityBackfillPromise = ensureRecurringUtilityBillsCurrent(reason)
      .catch((error) => {
        console.error("Startup recurring utility backfill failed.", error);
      })
      .finally(() => {
        startupRecurringUtilityBackfillPromise = null;
      });
  }

  const buildLandlordStartupPayload = async (context: {
    role: string;
    userId?: string;
    userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
  }, options: { mode?: "quick" | "full" } = {}) => {
    const quickStartup = options.mode === "quick";
    scheduleStartupRecurringUtilityBackfill("landlord.startup");
    const buildings = await listLandlordBuildingSummaries(context);
    const visibleBuildingIds = new Set(buildings.map((item) => item.id));
    const applicationStatus: TenantApplicationStatus = "pending";
    const registryBuildingId = buildings[0]?.id ?? "";
    const roomBuildingId = buildings[0]?.id ?? "";

    const applicationsPromise = (async () => {
      if (!userAccountService) {
        throw new Error(
          "User account service unavailable. Database connection is required."
        );
      }
      const session = context.userSession ?? {
        role: context.role as UserRole,
        userId: context.userId ?? null
      };
      return userAccountService.listLandlordApplications(
        {
          ...session,
          role: context.role as UserRole | "caretaker",
          visibleBuildingIds
        },
        applicationStatus
      );
    })();

    const residentDirectoryPromise = listLandlordResidentDirectoryRows(buildings);
    const visibleHouseNumbersPromise = quickStartup
      ? Promise.resolve(new Set<string>())
      : listVisibleHouseNumbersForBuildings(buildings);
    const ticketsPromise = quickStartup
      ? Promise.resolve([] as ReturnType<typeof userSupportService.listAllReports>)
      : Promise.resolve(
          userSupportService
            .listAllReports({
              limit: 300
            })
            .filter((item) => visibleBuildingIds.has(item.buildingId))
        );
    const meterReadingRemindersPromise = quickStartup
      ? Promise.resolve()
      : Promise.all(buildings.map((building) => maybeEnqueueMeterReadingReminder(building))).then(
          () => undefined
        );

    const [applications, rentStatus, residentDirectory, visibleHouseNumbers, tickets] =
      await Promise.all([
        applicationsPromise,
        listLandlordRentCollectionStatusRows(visibleBuildingIds, 1_200),
        residentDirectoryPromise,
        visibleHouseNumbersPromise,
        ticketsPromise,
        meterReadingRemindersPromise
      ]);

    const paymentAccess = await listPaymentAccessRowsForBuildings(buildings);
    const paymentProfiles = (await isSignupManagedContext(context))
      ? []
      : paymentProfileService.listProfiles("/api/payments/mpesa/rent-callback");
    const buildingPaymentProfiles = paymentProfileService
      .listAssignments(
        buildings.map((building) => building.id),
        "/api/payments/mpesa/rent-callback"
      )
      .map((item) => ({
        ...item,
        buildingName:
          buildings.find((building) => building.id === item.buildingId)?.name ??
          item.buildingId
      }));
    const buildingPaymentInstructions = buildings.map((building) =>
      buildBuildingPaymentInstructionPayload({
        buildingId: building.id,
        buildingName: building.name
      })
    );
    const paymentAccessByBuildingId = new Map(
      paymentAccess.map((item) => [item.buildingId, item])
    );
    const rentEnabledBuildings = buildings.filter(
      (building) => paymentAccessByBuildingId.get(building.id)?.rentEnabled !== false
    );
    const rentPaymentBuildingId = rentEnabledBuildings.some(
      (building) => building.id === registryBuildingId
    )
      ? registryBuildingId
      : rentEnabledBuildings[0]?.id ?? "";
    const utilityBuildingConfigurationPromise =
      !quickStartup && registryBuildingId && buildingConfigurationService
        ? buildingConfigurationService.getForBuilding(registryBuildingId)
        : Promise.resolve(null);
    const moveOutSettlementsPromise = !quickStartup && registryBuildingId
      ? listLandlordMoveOutSettlements({
          context,
          buildingId: registryBuildingId,
          limit: 500
        })
      : Promise.resolve([]);
    const caretakerAccessPromise = quickStartup
      ? Promise.resolve({
          caretakerRequests: [] as Array<ReturnType<typeof mapCaretakerAccessRequestWithUser>>,
          caretakers: [] as Array<
            CaretakerAccessRecord & {
              user: {
                id: string;
                fullName: string;
                email: string | null;
                phone: string;
                role: string;
                status: string;
              } | null;
            }
          >
        })
      : (async () => {
      if (!registryBuildingId) {
        return {
          caretakerRequests: [] as Array<
            ReturnType<typeof mapCaretakerAccessRequestWithUser>
          >,
          caretakers: [] as Array<
            CaretakerAccessRecord & {
              user: {
                id: string;
                fullName: string;
                email: string | null;
                phone: string;
                role: string;
                status: string;
              } | null;
            }
          >
        };
      }

      if (!repositoryContext.prisma) {
        throw new Error("Caretaker access management requires database connection.");
      }

      const pendingRequests = listCaretakerAccessRequests({
        buildingId: registryBuildingId,
        status: "pending"
      });
      const caretakerRecords = listCaretakerRecordsForBuilding(registryBuildingId);
      const userIds = [
        ...new Set([
          ...pendingRequests.map((item) => item.userId),
          ...caretakerRecords.map((item) => item.userId)
        ])
      ];

      const users =
        userIds.length > 0
          ? await repositoryContext.prisma.housingUser.findMany({
              where: {
                id: { in: userIds }
              },
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                role: true,
                status: true
              }
            })
          : [];
      const userById = new Map(users.map((item) => [item.id, item]));

      return {
        caretakerRequests: pendingRequests.map((item) =>
          mapCaretakerAccessRequestWithUser(item, userById.get(item.userId) ?? null)
        ),
        caretakers: caretakerRecords.map((item) => ({
          ...item,
          user: userById.get(item.userId) ?? null
        }))
      };
    })();
    const ownerStaffPromise =
      quickStartup ||
      context.role === "caretaker" ||
      context.role === "staff" ||
      !userAccountService
        ? Promise.resolve({
            users: [],
            limit: OWNER_STAFF_LIMIT,
            remaining: 0
          })
        : userAccountService.listOwnerStaffUsers(context.userId);

    const registryRows = !quickStartup && registryBuildingId
      ? residentDirectory
          .filter((item) => item.buildingId === registryBuildingId)
          .map(({ buildingId: _buildingId, buildingName: _buildingName, ...row }) => row)
      : [];
    const utilityRateDefaults = !quickStartup && registryBuildingId
      ? getUtilityRateDefaultsForBuilding(registryBuildingId) ?? { buildingId: registryBuildingId }
      : null;
    if (utilityRateDefaults && !utilityRateDefaults.buildingId) {
      utilityRateDefaults.buildingId = registryBuildingId;
    }

    const meters = !quickStartup && registryBuildingId
      ? utilityBillingService
          .listMeters({ buildingId: registryBuildingId })
          .filter((item) => visibleHouseNumbers.has(normalizeHouseNumber(item.houseNumber)))
      : [];
    const bills = !quickStartup && registryBuildingId
      ? utilityBillingService
          .listBills({
            buildingId: registryBuildingId,
            limit: 600
          })
          .filter((item) => visibleHouseNumbers.has(normalizeHouseNumber(item.houseNumber)))
      : [];
    const payments = !quickStartup && registryBuildingId
      ? utilityBillingService
          .listPayments({
            buildingId: registryBuildingId,
            limit: 600
          })
          .filter((item) => visibleHouseNumbers.has(normalizeHouseNumber(item.houseNumber)))
      : [];
    const expenditures = !quickStartup && registryBuildingId
      ? [...buildingExpenditures.values()]
          .filter((item) => item.buildingId === normalizeBuildingId(registryBuildingId))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 500)
      : [];
    const [
      utilityBuildingConfiguration,
      moveOutSettlements,
      { caretakerRequests, caretakers },
      ownerStaff
    ] = await Promise.all([
      utilityBuildingConfigurationPromise,
      moveOutSettlementsPromise,
      caretakerAccessPromise,
      ownerStaffPromise
    ]);
    const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
    const ownerNotifications =
      ownerAlertUserId
        ? {
            notifications: ownerNotificationService.listForUser(ownerAlertUserId, {
              limit: 30
            }),
            unreadCount: ownerNotificationService.countUnreadForUser(ownerAlertUserId)
          }
        : {
            notifications: [],
            unreadCount: 0
          };
    const messageCenter = await buildMessageCenterPayload(context, {
      limit: 50,
      rulesBuildingId: registryBuildingId
    });

    return {
      selection: {
        roomBuildingId,
        registryBuildingId,
        caretakerBuildingId: registryBuildingId,
        residentsBuildingId: buildings.length > 0 ? "all" : "",
        overviewRoomBuildingId: "all",
        ticketBuildingId: "",
        rentPaymentBuildingId,
        messageBuildingId: registryBuildingId
      },
      buildings,
      applications,
      pendingApplicationsCount: applications.length,
      rentStatus,
      paymentAccess,
      paymentProfiles,
      buildingPaymentProfiles,
      buildingPaymentInstructions,
      ownerStaff,
      ownerNotifications,
      messageCenter,
      caretakerRequests,
      caretakers,
      tickets,
      residentDirectory,
      registryRows,
      utilityBuildingConfiguration,
      utilityRateDefaults,
      meters,
      bills,
      payments,
      expenditures,
      moveOutSettlements
    };
  };

  const persistUtilityBillingStateNow = async () => {
    if (!appStateService) {
      return;
    }

    await appStateService.queueSetJson(
      UTILITY_BILLING_STATE_KEY,
      utilityBillingService.exportState()
    );
  };

  const persistRentLedgerStateNow = async () => {
    if (!appStateService) {
      return;
    }

    await appStateService.queueSetJson(
      RENT_LEDGER_STATE_KEY,
      rentLedgerService.exportState()
    );
  };

  const persistHouseAbsenceNotices = async () => {
    if (!appStateService) return;
    await appStateService.queueSetJson(HOUSE_ABSENCE_NOTICES_STATE_KEY, [...houseAbsenceNotices.values()]);
  };

  const persistRentPaymentArrangements = async () => {
    if (!appStateService) return;
    await appStateService.queueSetJson(
      RENT_PAYMENT_ARRANGEMENTS_STATE_KEY,
      [...rentPaymentArrangements.values()]
    );
  };

  const getRentPaymentArrangement = (buildingId: string, houseNumber: string, currentBalanceKsh?: number) => {
    const item = rentPaymentArrangements.get(rentPaymentArrangementKey(buildingId, houseNumber));
    if (!item || item.status === "cancelled") return null;
    const balance = Math.max(0, Math.round(Number(currentBalanceKsh ?? item.balanceAtPromiseKsh)));
    const today = new Date().toISOString().slice(0, 10);
    const status = item.status === "fulfilled" || balance <= 0
      ? "fulfilled"
      : item.promisedDate < today
        ? "missed"
        : "active";
    if (status === "fulfilled" && item.status !== "fulfilled" && currentBalanceKsh != null) {
      item.status = "fulfilled";
      item.updatedAt = new Date().toISOString();
      void persistRentPaymentArrangements().catch((error) =>
        console.warn("Failed to persist completed rent payment arrangement:", error)
      );
    }
    return { ...item, status, currentBalanceKsh: balance };
  };

  const ensureRecurringUtilityBillsCurrent = async (
    reason: string,
    scope: {
      buildingId?: string;
      houseNumber?: string;
      utilityType?: "water" | "electricity";
    } = {}
  ) => {
    await refreshRoomBillingHoldCache();
    const createdBills = utilityBillingService.backfillRecurringBills(scope);

    if (createdBills.length === 0) {
      return [];
    }

    await persistUtilityBillingStateNow();
    logHousingEvent("utility.recurring_backfill", {
      reason,
      scope,
      createdCount: createdBills.length,
      createdMonths: createdBills.map((item) => ({
        utilityType: item.utilityType,
        buildingId: item.buildingId,
        houseNumber: item.houseNumber,
        billingMonth: item.billingMonth,
        amountKsh: item.amountKsh,
        dueDate: item.dueDate
      }))
    });
    return createdBills;
  };

  const calculateDepositMoveOutSettlement = (input: {
    rentDepositKsh: number;
    utilityDepositKsh: number;
    rentOutstandingKsh: number;
    utilityOutstandingKsh: number;
    roomChargesOutstandingKsh: number;
  }) => {
    const rentDepositKsh = Math.max(0, Math.round(Number(input.rentDepositKsh ?? 0)));
    const utilityDepositKsh = Math.max(0, Math.round(Number(input.utilityDepositKsh ?? 0)));
    const grossRentOutstandingKsh = Math.max(0, Math.round(Number(input.rentOutstandingKsh ?? 0)));
    const grossUtilityOutstandingKsh = Math.max(0, Math.round(Number(input.utilityOutstandingKsh ?? 0)));
    const grossRoomChargesOutstandingKsh = Math.max(0, Math.round(Number(input.roomChargesOutstandingKsh ?? 0)));

    const depositAppliedToRentKsh = Math.min(rentDepositKsh, grossRentOutstandingKsh);
    const rentDepositAfterRentKsh = rentDepositKsh - depositAppliedToRentKsh;
    const depositAppliedToRoomChargesKsh = Math.min(rentDepositAfterRentKsh, grossRoomChargesOutstandingKsh);
    const depositAppliedToUtilityKsh = Math.min(utilityDepositKsh, grossUtilityOutstandingKsh);
    const depositAppliedKsh = depositAppliedToRentKsh + depositAppliedToRoomChargesKsh + depositAppliedToUtilityKsh;
    const rentOutstandingKsh = Math.max(0, grossRentOutstandingKsh - depositAppliedToRentKsh);
    const utilityOutstandingKsh = Math.max(0, grossUtilityOutstandingKsh - depositAppliedToUtilityKsh);
    const roomChargesOutstandingKsh = Math.max(0, grossRoomChargesOutstandingKsh - depositAppliedToRoomChargesKsh);

    return {
      depositKsh: rentDepositKsh + utilityDepositKsh,
      rentDepositKsh,
      utilityDepositKsh,
      grossRentOutstandingKsh,
      grossUtilityOutstandingKsh,
      grossRoomChargesOutstandingKsh,
      grossOutstandingKsh: grossRentOutstandingKsh + grossUtilityOutstandingKsh + grossRoomChargesOutstandingKsh,
      depositAppliedKsh,
      depositAppliedToRentKsh,
      depositAppliedToUtilityKsh,
      depositAppliedToRoomChargesKsh,
      rentDepositRefundKsh: Math.max(0, rentDepositAfterRentKsh - depositAppliedToRoomChargesKsh),
      utilityDepositRefundKsh: Math.max(0, utilityDepositKsh - depositAppliedToUtilityKsh),
      depositRefundKsh: Math.max(0, rentDepositAfterRentKsh - depositAppliedToRoomChargesKsh) + Math.max(0, utilityDepositKsh - depositAppliedToUtilityKsh),
      rentOutstandingKsh,
      utilityOutstandingKsh,
      roomChargesOutstandingKsh,
      totalOutstandingKsh: rentOutstandingKsh + utilityOutstandingKsh + roomChargesOutstandingKsh
    };
  };

  const buildResidentMoveOutSettlementSummary = async (
    buildingId: string,
    userId: string
  ) => {
    if (!repositoryContext.prisma) {
      throw new Error("DATABASE_REQUIRED");
    }

    const tenancy = await repositoryContext.prisma.tenancy.findFirst({
      where: {
        buildingId,
        userId,
        active: true
      },
      include: {
        building: {
          select: {
            id: true,
            name: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        },
        agreement: {
          select: {
            depositKsh: true,
            depositPaidKsh: true,
            utilityDepositKsh: true,
            utilityDepositPaidKsh: true
          }
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!tenancy) {
      throw new Error("TENANCY_NOT_FOUND");
    }

    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(tenancy.unit.houseNumber);
    await ensureRecurringUtilityBillsCurrent("landlord.move_out_settlement", {
      buildingId: normalizedBuildingId,
      houseNumber: normalizedHouseNumber
    });

    const rentDue = rentLedgerService.getRentDue(
      normalizedBuildingId,
      normalizedHouseNumber
    );
    const grossRentOutstandingKsh = Math.max(
      0,
      Math.round(Number(rentDue?.balanceKsh ?? 0))
    );
    const utilityBills = utilityBillingService
      .listBills({
        buildingId: normalizedBuildingId,
        houseNumber: normalizedHouseNumber,
        limit: 1_000
      })
      .filter((item) => Math.max(0, Number(item.balanceKsh ?? 0)) > 0)
      .map((item) => ({
        id: item.id,
        utilityType: item.utilityType,
        billingMonth: item.billingMonth,
        amountKsh: Math.max(0, Math.round(Number(item.amountKsh ?? 0))),
        balanceKsh: Math.max(0, Math.round(Number(item.balanceKsh ?? 0))),
        dueDate: item.dueDate
      }));
    const grossUtilityOutstandingKsh = utilityBills.reduce(
      (sum, item) => sum + item.balanceKsh,
      0
    );
    const roomCharges = [...buildingExpenditures.values()]
      .filter(
        (item) =>
          item.buildingId === normalizedBuildingId &&
          normalizeHouseNumber(item.houseNumber ?? "") === normalizedHouseNumber &&
          item.chargeableToResident
      )
      .map((item) => ({
        id: item.id,
        category: item.category,
        title: item.title,
        amountKsh: Math.max(0, Math.round(Number(item.amountKsh ?? 0))),
        createdAt: item.createdAt
      }));
    const grossRoomChargesOutstandingKsh = roomCharges.reduce(
      (sum, item) => sum + item.amountKsh,
      0
    );
    const depositSettlement = calculateDepositMoveOutSettlement({
      rentDepositKsh: tenancy.agreement?.depositPaidKsh ?? tenancy.agreement?.depositKsh ?? 0,
      utilityDepositKsh: tenancy.agreement?.utilityDepositPaidKsh ?? 0,
      rentOutstandingKsh: grossRentOutstandingKsh,
      utilityOutstandingKsh: grossUtilityOutstandingKsh,
      roomChargesOutstandingKsh: grossRoomChargesOutstandingKsh
    });

    return {
      building: {
        id: tenancy.building.id,
        name: tenancy.building.name
      },
      resident: {
        id: tenancy.user.id,
        fullName: tenancy.user.fullName,
        email: tenancy.user.email,
        phone: tenancy.user.phone
      },
      tenancyId: tenancy.id,
      houseNumber: normalizedHouseNumber,
      depositKsh: depositSettlement.depositKsh,
      rentDepositKsh: depositSettlement.rentDepositKsh,
      utilityDepositKsh: depositSettlement.utilityDepositKsh,
      rentDepositRefundKsh: depositSettlement.rentDepositRefundKsh,
      utilityDepositRefundKsh: depositSettlement.utilityDepositRefundKsh,
      depositAppliedKsh: depositSettlement.depositAppliedKsh,
      depositAppliedToRentKsh: depositSettlement.depositAppliedToRentKsh,
      depositAppliedToUtilityKsh: depositSettlement.depositAppliedToUtilityKsh,
      depositAppliedToRoomChargesKsh:
        depositSettlement.depositAppliedToRoomChargesKsh,
      depositRefundKsh: depositSettlement.depositRefundKsh,
      grossRentOutstandingKsh,
      grossUtilityOutstandingKsh,
      grossRoomChargesOutstandingKsh,
      grossOutstandingKsh: depositSettlement.grossOutstandingKsh,
      rentOutstandingKsh: depositSettlement.rentOutstandingKsh,
      utilityOutstandingKsh: depositSettlement.utilityOutstandingKsh,
      roomChargesOutstandingKsh: depositSettlement.roomChargesOutstandingKsh,
      totalOutstandingKsh: depositSettlement.totalOutstandingKsh,
      rent: rentDue
        ? {
            monthlyRentKsh: Math.max(0, Math.round(Number(rentDue.monthlyRentKsh ?? 0))),
            dueDate: rentDue.dueDate,
            balanceKsh: depositSettlement.rentOutstandingKsh,
            grossBalanceKsh: grossRentOutstandingKsh,
            depositAppliedKsh: depositSettlement.depositAppliedToRentKsh
          }
        : null,
      utilityBills,
      roomCharges
    };
  };

  const buildEmptyRoomLossSettlementSummary = async (
    buildingId: string,
    houseNumber: string
  ) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const building = await store.getBuilding(normalizedBuildingId);
    if (!building) {
      throw new Error("BUILDING_NOT_FOUND");
    }

    await ensureRecurringUtilityBillsCurrent("landlord.empty_room_loss_settlement", {
      buildingId: normalizedBuildingId,
      houseNumber: normalizedHouseNumber
    });

    const rentDue = rentLedgerService.getRentDue(
      normalizedBuildingId,
      normalizedHouseNumber
    );
    const rentOutstandingKsh = Math.max(0, Math.round(Number(rentDue?.balanceKsh ?? 0)));
    const utilityBills = utilityBillingService
      .listBills({
        buildingId: normalizedBuildingId,
        houseNumber: normalizedHouseNumber,
        limit: 1_000
      })
      .filter((item) => Math.max(0, Number(item.balanceKsh ?? 0)) > 0)
      .map((item) => ({
        id: item.id,
        utilityType: item.utilityType,
        billingMonth: item.billingMonth,
        amountKsh: Math.max(0, Math.round(Number(item.amountKsh ?? 0))),
        balanceKsh: Math.max(0, Math.round(Number(item.balanceKsh ?? 0))),
        dueDate: item.dueDate
      }));
    const utilityOutstandingKsh = utilityBills.reduce(
      (sum, item) => sum + item.balanceKsh,
      0
    );
    const roomCharges = [...buildingExpenditures.values()]
      .filter(
        (item) =>
          item.buildingId === normalizedBuildingId &&
          normalizeHouseNumber(item.houseNumber ?? "") === normalizedHouseNumber &&
          item.chargeableToResident
      )
      .map((item) => ({
        id: item.id,
        category: item.category,
        title: item.title,
        amountKsh: Math.max(0, Math.round(Number(item.amountKsh ?? 0))),
        createdAt: item.createdAt
      }));
    const roomChargesOutstandingKsh = roomCharges.reduce(
      (sum, item) => sum + item.amountKsh,
      0
    );

    return {
      building: {
        id: building.id,
        name: building.name
      },
      resident: null,
      tenancyId: null,
      houseNumber: normalizedHouseNumber,
      rentOutstandingKsh,
      utilityOutstandingKsh,
      roomChargesOutstandingKsh,
      totalOutstandingKsh:
        rentOutstandingKsh + utilityOutstandingKsh + roomChargesOutstandingKsh,
      rent: rentDue
        ? {
            monthlyRentKsh: Math.max(0, Math.round(Number(rentDue.monthlyRentKsh ?? 0))),
            dueDate: rentDue.dueDate,
            balanceKsh: rentOutstandingKsh
          }
        : null,
      utilityBills,
      roomCharges
    };
  };

  const applyDepositToOpenBalances = async (input: {
    buildingId: string;
    houseNumber: string;
    tenancyId?: string | null;
    residentUserId?: string | null;
    residentName?: string | null;
    depositAppliedToRentKsh?: number;
    depositAppliedToUtilityKsh?: number;
    depositAppliedToRoomChargesKsh?: number;
  }) => {
    const normalizedBuildingId = normalizeBuildingId(input.buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(input.houseNumber);
    const settlementKey = String(input.tenancyId || randomUUID()).replace(
      /[^A-Za-z0-9_-]/g,
      ""
    );
    const paidAt = new Date().toISOString();
    let rentAppliedKsh = 0;
    let utilityAppliedKsh = 0;

    const requestedRentKsh = Math.max(
      0,
      Math.round(Number(input.depositAppliedToRentKsh ?? 0))
    );
    if (requestedRentKsh > 0) {
      const rentDue = rentLedgerService.getRentDue(
        normalizedBuildingId,
        normalizedHouseNumber
      );
      const openRentKsh = Math.max(
        0,
        Math.round(Number(rentDue?.balanceKsh ?? 0))
      );
      rentAppliedKsh = Math.min(requestedRentKsh, openRentKsh);
      if (rentAppliedKsh > 0) {
        rentLedgerService.recordPayment({
          buildingId: normalizedBuildingId,
          houseNumber: normalizedHouseNumber,
          amountKsh: rentAppliedKsh,
          provider: "deposit_credit",
          providerReference: `DEPOSIT-${settlementKey}-RENT`,
          paidAt,
          tenantUserId: input.residentUserId ?? undefined,
          tenantName: input.residentName ?? undefined,
          source: "settlement"
        });
      }
    }

    let remainingUtilityDepositKsh = Math.max(
      0,
      Math.round(Number(input.depositAppliedToUtilityKsh ?? 0))
    );
    const utilityCreditByType = new Map<"water" | "electricity", number>();
    if (remainingUtilityDepositKsh > 0) {
      const openUtilityBills = utilityBillingService
        .listBills({
          buildingId: normalizedBuildingId,
          houseNumber: normalizedHouseNumber,
          limit: 1_000
        })
        .filter((item) => Math.max(0, Number(item.balanceKsh ?? 0)) > 0)
        .sort((a, b) => {
          const dueCompare = String(a.dueDate ?? "").localeCompare(
            String(b.dueDate ?? "")
          );
          if (dueCompare !== 0) {
            return dueCompare;
          }
          const monthCompare = String(a.billingMonth ?? "").localeCompare(
            String(b.billingMonth ?? "")
          );
          if (monthCompare !== 0) {
            return monthCompare;
          }
          return String(a.utilityType).localeCompare(String(b.utilityType));
        });

      for (const bill of openUtilityBills) {
        if (remainingUtilityDepositKsh <= 0) {
          break;
        }

        const utilityType =
          bill.utilityType === "electricity" ? "electricity" : "water";
        const appliedKsh = Math.min(
          remainingUtilityDepositKsh,
          Math.max(0, Math.round(Number(bill.balanceKsh ?? 0)))
        );
        if (appliedKsh <= 0) {
          continue;
        }

        utilityCreditByType.set(
          utilityType,
          (utilityCreditByType.get(utilityType) ?? 0) + appliedKsh
        );
        remainingUtilityDepositKsh -= appliedKsh;
      }

      for (const [utilityType, amountKsh] of utilityCreditByType.entries()) {
        if (amountKsh <= 0) {
          continue;
        }

        const result = utilityBillingService.recordPayment(
          utilityType,
          normalizedBuildingId,
          normalizedHouseNumber,
          {
            amountKsh,
            provider: "deposit_credit",
            providerReference: `DEPOSIT-${settlementKey}-${utilityType.toUpperCase()}`,
            paidAt,
            note: "Security deposit applied during move-out settlement.",
            source: "settlement"
          }
        );
        utilityAppliedKsh += Math.max(
          0,
          Math.round(Number(result.totalAppliedAmountKsh ?? amountKsh))
        );
      }
    }

    return {
      rentAppliedKsh,
      utilityAppliedKsh,
      roomChargesAppliedKsh: Math.max(
        0,
        Math.round(Number(input.depositAppliedToRoomChargesKsh ?? 0))
      ),
      totalAppliedKsh:
        rentAppliedKsh +
        utilityAppliedKsh +
        Math.max(0, Math.round(Number(input.depositAppliedToRoomChargesKsh ?? 0)))
    };
  };

  const settleRoomBalancesForResidentRemoval = async (
    buildingId: string,
    houseNumber: string,
    action: "write_off" | "transfer_to_resident_debt",
    settlementNote?: string,
    depositApplication?: {
      tenancyId?: string | null;
      residentUserId?: string | null;
      residentName?: string | null;
      depositAppliedToRentKsh?: number;
      depositAppliedToUtilityKsh?: number;
      depositAppliedToRoomChargesKsh?: number;
      depositRefundKsh?: number;
    }
  ) => {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
    const note =
      settlementNote?.trim() ||
      (action === "transfer_to_resident_debt"
        ? "Transferred to resident debt when resident was removed."
        : "Written off when resident was removed.");
    const depositApplied = depositApplication
      ? await applyDepositToOpenBalances({
          buildingId: normalizedBuildingId,
          houseNumber: normalizedHouseNumber,
          tenancyId: depositApplication.tenancyId,
          residentUserId: depositApplication.residentUserId,
          residentName: depositApplication.residentName,
          depositAppliedToRentKsh: depositApplication.depositAppliedToRentKsh,
          depositAppliedToUtilityKsh: depositApplication.depositAppliedToUtilityKsh,
          depositAppliedToRoomChargesKsh:
            depositApplication.depositAppliedToRoomChargesKsh
        })
      : {
          rentAppliedKsh: 0,
          utilityAppliedKsh: 0,
          roomChargesAppliedKsh: 0,
          totalAppliedKsh: 0
        };
    const rent = rentLedgerService.writeOffHouseBalance(
      normalizedBuildingId,
      normalizedHouseNumber,
      `Outstanding rent ${note.toLowerCase()}`
    );
    const utilities = utilityBillingService.writeOffHouseBalances(
      normalizedBuildingId,
      normalizedHouseNumber,
      `Outstanding utility balance ${note.toLowerCase()}`
    );
    let roomChargesWrittenOffKsh = 0;
    let roomChargeCount = 0;

    for (const [id, item] of buildingExpenditures.entries()) {
      if (
        item.buildingId !== normalizedBuildingId ||
        normalizeHouseNumber(item.houseNumber ?? "") !== normalizedHouseNumber ||
        !item.chargeableToResident
      ) {
        continue;
      }

      const next: BuildingExpenditureRecord = {
        ...item,
        chargeableToResident: false,
        note: item.note?.trim()
          ? `${item.note.trim()} ${note}`
          : note
      };
      buildingExpenditures.set(id, next);
      roomChargesWrittenOffKsh += Math.max(0, Number(item.amountKsh ?? 0));
      roomChargeCount += 1;
    }

    roomChargesWrittenOffKsh = Math.max(
      0,
      Math.round(roomChargesWrittenOffKsh - depositApplied.roomChargesAppliedKsh)
    );

    const rentWrittenOffKsh = Math.max(0, Number(rent?.previousBalanceKsh ?? 0));
    const utilityWrittenOffKsh = Math.max(
      0,
      Number(utilities.totalWrittenOffKsh ?? 0)
    );
    const totalWrittenOffKsh =
      rentWrittenOffKsh + utilityWrittenOffKsh + roomChargesWrittenOffKsh;

    if (rentWrittenOffKsh > 0 || depositApplied.rentAppliedKsh > 0) {
      await persistRentLedgerStateNow();
    }
    if (utilityWrittenOffKsh > 0 || depositApplied.utilityAppliedKsh > 0) {
      await persistUtilityBillingStateNow();
    }
    if (roomChargeCount > 0) {
      persistBuildingExpenditureState();
    }

    return {
      action,
      rentWrittenOffKsh,
      utilityWrittenOffKsh,
      roomChargesWrittenOffKsh,
      rentSettledKsh: rentWrittenOffKsh,
      utilitySettledKsh: utilityWrittenOffKsh,
      roomChargesSettledKsh: roomChargesWrittenOffKsh,
      totalWrittenOffKsh,
      totalSettledKsh: totalWrittenOffKsh,
      depositAppliedKsh: depositApplied.totalAppliedKsh,
      depositAppliedToRentKsh: depositApplied.rentAppliedKsh,
      depositAppliedToUtilityKsh: depositApplied.utilityAppliedKsh,
      depositAppliedToRoomChargesKsh: depositApplied.roomChargesAppliedKsh,
      depositRefundKsh: Math.max(
        0,
        Math.round(Number(depositApplication?.depositRefundKsh ?? 0))
      ),
      totalClearedKsh: totalWrittenOffKsh + depositApplied.totalAppliedKsh,
      rent,
      utilities,
      roomChargeCount
    };
  };

  const recordResidentMoveOutSettlement = async (input: {
    summary: {
      building: { id: string; name: string };
      resident?: {
        id: string;
        fullName: string;
        email: string | null;
        phone: string;
      } | null;
      tenancyId?: string | null;
      houseNumber: string;
      rentOutstandingKsh: number;
      utilityOutstandingKsh: number;
      roomChargesOutstandingKsh: number;
      totalOutstandingKsh: number;
      depositKsh?: number;
      rentDepositKsh?: number;
      utilityDepositKsh?: number;
      rentDepositRefundKsh?: number;
      utilityDepositRefundKsh?: number;
      depositAppliedKsh?: number;
      depositAppliedToRentKsh?: number;
      depositAppliedToUtilityKsh?: number;
      depositAppliedToRoomChargesKsh?: number;
      depositRefundKsh?: number;
      grossRentOutstandingKsh?: number;
      grossUtilityOutstandingKsh?: number;
      grossRoomChargesOutstandingKsh?: number;
      grossOutstandingKsh?: number;
      utilityBills?: unknown;
      roomCharges?: unknown;
    };
    action: "collect_before_move_out" | "write_off" | "transfer_to_resident_debt";
    reason?: string;
    actor: {
      userId?: string;
      role?: string;
      name?: string;
    };
    settlement: Awaited<ReturnType<typeof settleRoomBalancesForResidentRemoval>>;
  }) => {
    const netOutstandingKsh = Math.max(
      0,
      Math.round(Number(input.summary.totalOutstandingKsh ?? 0))
    );
    const depositKsh = Math.max(0, Math.round(Number(input.summary.depositKsh ?? 0)));
    const depositAppliedKsh = Math.max(
      0,
      Math.round(Number(input.summary.depositAppliedKsh ?? 0))
    );
    const depositRefundKsh = Math.max(
      0,
      Math.round(Number(input.summary.depositRefundKsh ?? 0))
    );
    if (
      !repositoryContext.prisma ||
      (netOutstandingKsh <= 0 && depositAppliedKsh <= 0 && depositRefundKsh <= 0)
    ) {
      return null;
    }

    const action =
      depositRefundKsh > 0 && netOutstandingKsh <= 0
        ? "deposit_refund"
        : depositAppliedKsh > 0 && netOutstandingKsh <= 0
          ? "deposit_applied"
          : input.action;
    const status =
      action === "deposit_refund"
        ? "deposit_refund_due"
        : action === "deposit_applied"
          ? "settled_by_deposit"
          : input.action === "transfer_to_resident_debt"
            ? "resident_debt_open"
            : "written_off_loss";
    const amountKsh = action === "deposit_refund" ? depositRefundKsh : netOutstandingKsh;

    return repositoryContext.prisma.residentMoveOutSettlement.create({
      data: {
        buildingId: input.summary.building.id,
        houseNumber: input.summary.houseNumber,
        residentUserId: input.summary.resident?.id ?? null,
        tenancyId: input.summary.tenancyId ?? null,
        action,
        status,
        amountKsh,
        rentKsh: Math.max(0, Math.round(input.summary.rentOutstandingKsh)),
        utilityKsh: Math.max(0, Math.round(input.summary.utilityOutstandingKsh)),
        roomChargesKsh: Math.max(
          0,
          Math.round(input.summary.roomChargesOutstandingKsh)
        ),
        depositKsh,
        depositAppliedKsh,
        depositRefundKsh,
        reason: input.reason,
        metadata: sanitizeAuditMetadata({
          resident: input.summary.resident,
          settlement: input.settlement,
          deposit: {
            depositKsh,
            rentDepositKsh: input.summary.rentDepositKsh,
            utilityDepositKsh: input.summary.utilityDepositKsh,
            rentDepositRefundKsh: input.summary.rentDepositRefundKsh,
            utilityDepositRefundKsh: input.summary.utilityDepositRefundKsh,
            appliedKsh: depositAppliedKsh,
            appliedToRentKsh: input.summary.depositAppliedToRentKsh,
            appliedToUtilityKsh: input.summary.depositAppliedToUtilityKsh,
            appliedToRoomChargesKsh: input.summary.depositAppliedToRoomChargesKsh,
            refundKsh: depositRefundKsh
          },
          grossOutstanding: {
            rentKsh: input.summary.grossRentOutstandingKsh,
            utilityKsh: input.summary.grossUtilityOutstandingKsh,
            roomChargesKsh: input.summary.grossRoomChargesOutstandingKsh,
            totalKsh: input.summary.grossOutstandingKsh
          },
          utilityBills: input.summary.utilityBills,
          roomCharges: input.summary.roomCharges
        }),
        createdByUserId: input.actor.userId,
        createdByRole: input.actor.role,
        createdByName: input.actor.name
      }
    });
  };

  const mapResidentMoveOutSettlement = (
    settlement: {
      id: string;
      buildingId: string;
      houseNumber: string;
      residentUserId: string | null;
      tenancyId: string | null;
      action: string;
      status: string;
      amountKsh: number;
      rentKsh: number;
      utilityKsh: number;
      roomChargesKsh: number;
      depositKsh: number;
      depositAppliedKsh: number;
      depositRefundKsh: number;
      reason: string | null;
      metadata: unknown;
      createdByUserId: string | null;
      createdByRole: string | null;
      createdByName: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    lookup: {
      building?: { id: string; name: string } | null;
      resident?: {
        id: string;
        fullName: string;
        email: string | null;
        phone: string;
      } | null;
    } = {}
  ) => ({
    id: settlement.id,
    buildingId: settlement.buildingId,
    buildingName: lookup.building?.name,
    houseNumber: settlement.houseNumber,
    residentUserId: settlement.residentUserId ?? undefined,
    residentName: lookup.resident?.fullName,
    residentPhone: lookup.resident?.phone,
    residentEmail: lookup.resident?.email,
    tenancyId: settlement.tenancyId ?? undefined,
    action: settlement.action,
    status: settlement.status,
    amountKsh: Math.max(0, Number(settlement.amountKsh ?? 0)),
    rentKsh: Math.max(0, Number(settlement.rentKsh ?? 0)),
    utilityKsh: Math.max(0, Number(settlement.utilityKsh ?? 0)),
    roomChargesKsh: Math.max(0, Number(settlement.roomChargesKsh ?? 0)),
    depositKsh: Math.max(0, Number(settlement.depositKsh ?? 0)),
    depositAppliedKsh: Math.max(0, Number(settlement.depositAppliedKsh ?? 0)),
    depositRefundKsh: Math.max(0, Number(settlement.depositRefundKsh ?? 0)),
    reason: settlement.reason ?? undefined,
    metadata: settlement.metadata ?? undefined,
    createdBy: {
      userId: settlement.createdByUserId ?? undefined,
      role: settlement.createdByRole ?? undefined,
      name: settlement.createdByName ?? undefined
    },
    createdAt: settlement.createdAt.toISOString(),
    updatedAt: settlement.updatedAt.toISOString()
  });

  const listLandlordMoveOutSettlements = async (input: {
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    } | null;
    buildingId?: string;
    limit?: number;
  }) => {
    if (!repositoryContext.prisma || !input.context) {
      return [];
    }

    const requestedBuildingId = String(input.buildingId ?? "").trim()
      ? normalizeBuildingId(input.buildingId)
      : "";
    const visibleIds = await listVisibleBuildingIdsForLandlordContext(input.context);
    if (requestedBuildingId) {
      const building = await store.getBuilding(requestedBuildingId);
      if (!building) {
        throw new Error("BUILDING_NOT_FOUND");
      }
      const hasAccess = await canManageBuildingFromLandlordContext(
        input.context,
        building.id
      );
      if (!hasAccess) {
        throw new Error("BUILDING_ACCESS_DENIED");
      }
    }

    const boundedLimit = Math.min(Math.max(Math.trunc(input.limit ?? 500), 1), 1000);
    const rows = await repositoryContext.prisma.residentMoveOutSettlement.findMany({
      where: {
        ...(requestedBuildingId
          ? { buildingId: requestedBuildingId }
          : visibleIds
            ? { buildingId: { in: [...visibleIds] } }
            : {})
      },
      orderBy: { createdAt: "desc" },
      take: boundedLimit
    });

    const buildingIds = [...new Set(rows.map((item) => item.buildingId))];
    const residentUserIds = [
      ...new Set(rows.map((item) => item.residentUserId).filter(Boolean))
    ] as string[];
    const [buildings, residents] = await Promise.all([
      buildingIds.length > 0
        ? Promise.all(buildingIds.map((id) => store.getBuilding(id)))
        : Promise.resolve([]),
      residentUserIds.length > 0
        ? repositoryContext.prisma.housingUser.findMany({
            where: { id: { in: residentUserIds } },
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true
            }
          })
        : Promise.resolve([])
    ]);

    const buildingById = new Map(
      buildings
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((item) => [item.id, { id: item.id, name: item.name }])
    );
    const residentById = new Map(residents.map((item) => [item.id, item]));

    return rows.map((item) =>
      mapResidentMoveOutSettlement(item, {
        building: buildingById.get(item.buildingId) ?? null,
        resident: item.residentUserId
          ? residentById.get(item.residentUserId) ?? null
          : null
      })
    );
  };

  const recordResidentDebtCollection = async (input: {
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    };
    settlementId: string;
    amountKsh?: number;
    provider: "mpesa" | "cash" | "bank" | "card";
    providerReference?: string;
    paidAt?: string;
    note?: string;
  }) => {
    if (!repositoryContext.prisma) {
      throw new Error("DATABASE_REQUIRED");
    }

    const settlement = await repositoryContext.prisma.residentMoveOutSettlement.findUnique({
      where: { id: input.settlementId }
    });
    if (!settlement) {
      throw new Error("SETTLEMENT_NOT_FOUND");
    }

    const hasAccess = await canManageBuildingFromLandlordContext(
      input.context,
      settlement.buildingId
    );
    if (!hasAccess) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }

    if (settlement.action !== "transfer_to_resident_debt") {
      throw new Error("SETTLEMENT_NOT_RESIDENT_DEBT");
    }
    const residentUserId = settlement.residentUserId;
    if (!residentUserId) {
      throw new Error("SETTLEMENT_RESIDENT_NOT_FOUND");
    }
    if (settlement.status === "resident_debt_closed") {
      throw new Error("RESIDENT_DEBT_ALREADY_CLOSED");
    }
    if (settlement.status !== "resident_debt_open") {
      throw new Error("RESIDENT_DEBT_NOT_OPEN");
    }

    const expectedAmountKsh = Math.max(0, Math.round(Number(settlement.amountKsh ?? 0)));
    const amountKsh =
      input.amountKsh === undefined
        ? expectedAmountKsh
        : Math.max(0, Math.round(Number(input.amountKsh)));
    if (amountKsh !== expectedAmountKsh) {
      throw new Error("RESIDENT_DEBT_AMOUNT_MISMATCH");
    }

    const actor = actorFromLandlordContext(input.context);
    const collectedAt = new Date().toISOString();
    const collection = {
      amountKsh,
      provider: input.provider,
      providerReference: input.providerReference,
      paidAt: input.paidAt ?? collectedAt,
      note: input.note,
      collectedAt,
      collectedBy: actor
    };
    const existingMetadata =
      settlement.metadata &&
      typeof settlement.metadata === "object" &&
      !Array.isArray(settlement.metadata)
        ? { ...(settlement.metadata as Record<string, unknown>) }
        : {};
    const existingCollections = Array.isArray(existingMetadata.debtCollections)
      ? existingMetadata.debtCollections
      : [];
    const metadata = sanitizeAuditMetadata({
      ...existingMetadata,
      debtCollection: collection,
      debtCollections: [...existingCollections, collection]
    });

    const updated = await repositoryContext.prisma.residentMoveOutSettlement.update({
      where: { id: settlement.id },
      data: {
        status: "resident_debt_closed",
        metadata
      }
    });

    await recordRoomAccountAuditEvent({
      buildingId: settlement.buildingId,
      houseNumber: settlement.houseNumber,
      tenancyId: settlement.tenancyId ?? undefined,
      action: "resident.debt.closed",
      summary: `KSh ${amountKsh.toLocaleString("en-US")} resident debt collected after move-out.`,
      actor,
      metadata: {
        settlementRecordId: settlement.id,
        residentUserId,
        collection
      }
    });

    const [building, resident] = await Promise.all([
      store.getBuilding(updated.buildingId),
      repositoryContext.prisma.housingUser.findUnique({
        where: { id: residentUserId },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      })
    ]);

    return mapResidentMoveOutSettlement(updated, {
      building: building ? { id: building.id, name: building.name } : null,
      resident
    });
  };

  const recordDepositRefundPayment = async (input: {
    context: {
      role: string;
      userId?: string;
      userSession: Awaited<ReturnType<typeof resolveOptionalUserSession>>;
    };
    settlementId: string;
    amountKsh?: number;
    provider: "mpesa" | "cash" | "bank" | "card";
    providerReference?: string;
    paidAt?: string;
    note?: string;
  }) => {
    if (!repositoryContext.prisma) {
      throw new Error("DATABASE_REQUIRED");
    }

    const settlement = await repositoryContext.prisma.residentMoveOutSettlement.findUnique({
      where: { id: input.settlementId }
    });
    if (!settlement) {
      throw new Error("SETTLEMENT_NOT_FOUND");
    }

    const hasAccess = await canManageBuildingFromLandlordContext(
      input.context,
      settlement.buildingId
    );
    if (!hasAccess) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }

    if (Math.max(0, Number(settlement.depositRefundKsh ?? 0)) <= 0) {
      throw new Error("SETTLEMENT_NOT_DEPOSIT_REFUND");
    }
    if (settlement.status === "deposit_refunded") {
      throw new Error("DEPOSIT_REFUND_ALREADY_PAID");
    }
    if (settlement.status !== "deposit_refund_due") {
      throw new Error("DEPOSIT_REFUND_NOT_DUE");
    }

    const expectedAmountKsh = Math.max(
      0,
      Math.round(Number(settlement.depositRefundKsh ?? 0))
    );
    const amountKsh =
      input.amountKsh === undefined
        ? expectedAmountKsh
        : Math.max(0, Math.round(Number(input.amountKsh)));
    if (amountKsh !== expectedAmountKsh) {
      throw new Error("DEPOSIT_REFUND_AMOUNT_MISMATCH");
    }

    const actor = actorFromLandlordContext(input.context);
    const recordedAt = new Date().toISOString();
    const refundPayment = {
      amountKsh,
      provider: input.provider,
      providerReference: input.providerReference,
      paidAt: input.paidAt ?? recordedAt,
      note: input.note,
      recordedAt,
      recordedBy: actor
    };
    const existingMetadata =
      settlement.metadata &&
      typeof settlement.metadata === "object" &&
      !Array.isArray(settlement.metadata)
        ? { ...(settlement.metadata as Record<string, unknown>) }
        : {};
    const existingRefunds = Array.isArray(existingMetadata.depositRefundPayments)
      ? existingMetadata.depositRefundPayments
      : [];
    const metadata = sanitizeAuditMetadata({
      ...existingMetadata,
      depositRefundPayment: refundPayment,
      depositRefundPayments: [...existingRefunds, refundPayment]
    });

    const updated = await repositoryContext.prisma.residentMoveOutSettlement.update({
      where: { id: settlement.id },
      data: {
        status: "deposit_refunded",
        metadata
      }
    });

    await recordRoomAccountAuditEvent({
      buildingId: settlement.buildingId,
      houseNumber: settlement.houseNumber,
      tenancyId: settlement.tenancyId ?? undefined,
      action: "deposit.refund.recorded",
      summary: `KSh ${amountKsh.toLocaleString("en-US")} security deposit refund recorded.`,
      actor,
      metadata: {
        settlementRecordId: settlement.id,
        residentUserId: settlement.residentUserId,
        refundPayment
      }
    });

    const [building, resident] = await Promise.all([
      store.getBuilding(updated.buildingId),
      updated.residentUserId
        ? repositoryContext.prisma.housingUser.findUnique({
            where: { id: updated.residentUserId },
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true
            }
          })
        : Promise.resolve(null)
    ]);

    return mapResidentMoveOutSettlement(updated, {
      building: building ? { id: building.id, name: building.name } : null,
      resident
    });
  };

  const recordResidentUtilityPaymentAndNotify = async (
    utilityType: "water" | "electricity",
    buildingId: string,
    houseNumber: string,
    input: Parameters<UtilityBillingService["recordPayment"]>[3],
    options: { receipt?: boolean } = {}
  ) => {
    const data = utilityBillingService.recordPayment(
      utilityType,
      buildingId,
      houseNumber,
      input
    );
    const utilityLabel = utilityType === "water" ? "Water" : "Electricity";
    if (options.receipt !== false) {
      userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [
        {
          title: utilityLabel + " Payment Received",
          message: formatUtilityPaymentReceipt({
            utilityLabel,
            amountKsh: input.amountKsh,
            statusLine: houseMonthlyStatus(buildingId, houseNumber, { utilityAllocations: data.allocations })
          }),
          level: "success",
          source: "system",
          dedupeKey: "utility-payment-" + utilityType + "-" + data.event.id,
          smsTo: input.phoneNumber ? [input.phoneNumber] : undefined
        }
      ]);
    }

    await persistUtilityBillingStateNow();
    return data;
  };

  const findRecentPostedUtilityPayment = (pending: PendingUtilityStkRequest) => {
    const initiatedAtMs = Date.parse(pending.initiatedAt);
    const lowerBoundMs = Number.isFinite(initiatedAtMs)
      ? initiatedAtMs - 10 * 60 * 1000
      : Number.NEGATIVE_INFINITY;
    const recentPayments = utilityBillingService
      .listPayments({
        buildingId: pending.buildingId,
        houseNumber: pending.houseNumber,
        utilityType: pending.utilityType,
        limit: 24
      })
      .filter((payment) => {
        const paidAtMs = Date.parse(payment.paidAt);
        return (
          payment.provider === "mpesa" &&
          (!Number.isFinite(lowerBoundMs) ||
            !Number.isFinite(paidAtMs) ||
            paidAtMs >= lowerBoundMs)
        );
      });

    const directMatch = recentPayments.find(
      (payment) =>
        payment.billingMonth === pending.billingMonth &&
        Math.round(Number(payment.amountKsh ?? 0)) ===
          Math.round(Number(pending.amountKsh ?? 0))
    );
    if (directMatch) {
      return directMatch;
    }

    const groupedByReference = new Map<
      string,
      {
        payment: (typeof recentPayments)[number];
        totalAmountKsh: number;
      }
    >();

    for (const payment of recentPayments) {
      const reference = String(payment.providerReference ?? "").trim();
      if (!reference) {
        continue;
      }

      const existing = groupedByReference.get(reference);
      if (existing) {
        existing.totalAmountKsh += Math.round(Number(payment.amountKsh ?? 0));
        continue;
      }

      groupedByReference.set(reference, {
        payment,
        totalAmountKsh: Math.round(Number(payment.amountKsh ?? 0))
      });
    }

    return (
      [...groupedByReference.values()].find(
        (group) =>
          group.totalAmountKsh === Math.round(Number(pending.amountKsh ?? 0))
      )?.payment ?? null
    );
  };

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }

        const normalizedOrigin = normalizeOriginValue(origin);
        callback(null, Boolean(normalizedOrigin && allowedCorsOrigins.has(normalizedOrigin)));
      },
      credentials: true,
      methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Admin-Session",
        "X-User-Session"
      ],
      maxAge: 600
    })
  );
  app.use(express.json({ limit: "1mb" }));
  await mkdir(uploadsDir, { recursive: true });
  app.use((req, res, next) => {
    const pathValue = req.path ?? "";
    if (
      pathValue === "/landlord-login.html" ||
      pathValue === "/landlord-login.js" ||
      pathValue === "/admin-login.html" ||
      pathValue === "/admin-login.js" ||
      pathValue === "/resident-sw.js"
    ) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
    }
    next();
  });
  app.use("/uploads", express.static(uploadsDir));
  app.get("/admin.html", (_req, res) => {
    return res.redirect("/landlord");
  });
  app.use(
    express.static(publicDir, {
      index: false,
      // Files requested with ?v=<content hash> (see scripts/stamp-public-assets.mjs)
      // never change under that URL, so phones keep them until the next deploy
      // instead of asking again on every page open. Login pages and the
      // service worker keep their no-store rule above.
      setHeaders: (res, filePath) => {
        const versioned = typeof (res as unknown as { req?: express.Request }).req?.query?.v === "string";
        const noStore = String(res.getHeader("Cache-Control") ?? "").includes("no-store");
        if (versioned && !noStore && /\.(?:js|css|png|jpe?g|webp|svg|woff2?)$/i.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      }
    })
  );
  app.use((req, res, next) => {
    const pathValue = req.path ?? "";
    const shouldLog =
      pathValue === "/api/user/utility-bills" ||
      pathValue === "/api/landlord/startup" ||
      pathValue === "/api/landlord/utilities/bills" ||
      pathValue === "/api/payments/mpesa/rent-callback" ||
      /^\/api\/user\/rent\/payments\/mpesa\/(initialize|verify)$/.test(pathValue) ||
      /^\/api\/user\/utilities\/[^/]+\/payments(?:\/mpesa\/(?:initialize|verify))?$/.test(
        pathValue
      );

    if (!shouldLog) {
      // Every other API call: logged only when slow, to find what makes pages wait.
      if (pathValue.startsWith("/api/")) {
        const slowStartedAt = Date.now();
        res.on("finish", () => {
          const durationMs = Date.now() - slowStartedAt;
          if (durationMs >= 300) {
            logHousingEvent("request.slow", {
              method: req.method,
              path: pathValue,
              statusCode: res.statusCode,
              durationMs
            });
          }
        });
      }
      next();
      return;
    }

    const requestId = randomUUID().slice(0, 8);
    const startedAt = Date.now();
    logHousingEvent("request.start", {
      requestId,
      method: req.method,
      path: pathValue,
      ip: req.ip || req.socket.remoteAddress || "unknown"
    });
    res.on("finish", () => {
      logHousingEvent("request.finish", {
        requestId,
        method: req.method,
        path: pathValue,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt
      });
    });

    next();
  });
  app.use((req, res, next) => {
    const pathValue = req.path ?? "";
    if (
      req.method === "POST" &&
      AUTH_RATE_LIMITED_PATHS.has(pathValue) &&
      !consumeWindowRateLimit(
        authRouteRateWindow,
        `${pathValue}:${req.ip || req.socket.remoteAddress || "unknown"}`,
        AUTH_ROUTE_RATE_WINDOW_MS,
        AUTH_ROUTE_RATE_MAX_PER_IP
      )
    ) {
      return res.status(429).json({
        error: "Too many authentication attempts from this IP. Please wait before trying again."
      });
    }

    next();
  });
  app.use((req, res, next) => {
    const pathValue = req.path ?? "";
    if (
      !STATE_CHANGING_METHODS.has(req.method) ||
      !COOKIE_PROTECTED_PATH_PREFIXES.some((prefix) => pathValue.startsWith(prefix)) ||
      !hasCookieBackedSession(req)
    ) {
      next();
      return;
    }

    const requestOrigin = normalizeRequestOrigin(req);
    const expectedOrigins = expectedOriginsForRequest(req);
    if (!requestOrigin || !expectedOrigins.has(requestOrigin)) {
      return res.status(403).json({
        error: "Request origin denied for cookie-authenticated action."
      });
    }

    next();
  });
  app.use((req, res, next) => {
    const pathValue = req.path ?? "";
    if (
      pathValue === "/landlord" ||
      pathValue.startsWith("/landlord/rooms/") ||
      pathValue === "/landlord/login" ||
      pathValue === "/resident" ||
      pathValue === "/admin" ||
      pathValue === "/admin/login" ||
      pathValue.startsWith("/api/auth/") ||
      pathValue.startsWith("/api/landlord/") ||
      pathValue.startsWith("/api/user/")
    ) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
    }
    next();
  });

  app.get("/", (_req, res) => {
    res.redirect(308, "/resident");
  });

  app.get("/admin/login", (_req, res) => {
    res.sendFile(path.join(publicDir, "admin-login.html"));
  });

  app.get("/landlord/login", (_req, res) => {
    res.sendFile(path.join(publicDir, "landlord-login.html"));
  });

  app.get("/admin", (req, res) => {
    const token = readAdminSessionToken(req);
    const session = adminAuthService.getSession(token);

    if (!session || !adminAuthService.hasRole(session, "admin")) {
      return res.redirect("/admin/login");
    }

    return res.redirect("/landlord");
  });

  app.get("/landlord", async (req, res) => {
    const token = readAdminSessionToken(req);
    const session = adminAuthService.getSession(token);

    if (session && adminAuthService.hasRole(session, "landlord")) {
      return res.sendFile(path.join(publicDir, "landlord.html"));
    }

    if (userAccountService) {
      const userSession = await userAccountService.getSession(readUserSessionToken(req));
      if (
        userSession &&
        (hasUserRoleAtLeast(userSession.role, "landlord") ||
          listCaretakerBuildingIdsForUser(userSession.userId).size > 0)
      ) {
        return res.sendFile(path.join(publicDir, "landlord.html"));
      }
    }

    return res.redirect("/landlord/login");
  });

  app.get("/landlord/rooms/:buildingId", async (req, res) => {
    const token = readAdminSessionToken(req);
    const session = adminAuthService.getSession(token);

    if (session && adminAuthService.hasRole(session, "landlord")) {
      return res.sendFile(path.join(publicDir, "landlord.html"));
    }

    if (userAccountService) {
      const userSession = await userAccountService.getSession(readUserSessionToken(req));
      if (
        userSession &&
        (hasUserRoleAtLeast(userSession.role, "landlord") ||
          listCaretakerBuildingIdsForUser(userSession.userId).size > 0)
      ) {
        return res.sendFile(path.join(publicDir, "landlord.html"));
      }
    }

    return res.redirect("/landlord/login");
  });

  app.get("/landlord/rooms/:buildingId/:houseNumber", async (req, res) => {
    const token = readAdminSessionToken(req);
    const session = adminAuthService.getSession(token);

    if (session && adminAuthService.hasRole(session, "landlord")) {
      return res.sendFile(path.join(publicDir, "room-account.html"));
    }

    if (userAccountService) {
      const userSession = await userAccountService.getSession(readUserSessionToken(req));
      if (
        userSession &&
        (hasUserRoleAtLeast(userSession.role, "landlord") ||
          listCaretakerBuildingIdsForUser(userSession.userId).size > 0)
      ) {
        return res.sendFile(path.join(publicDir, "room-account.html"));
      }
    }

    return res.redirect("/landlord/login");
  });

  const sendResidentShell = (_req: express.Request, res: express.Response) => {
    res.sendFile(path.join(publicDir, "users.html"), {
      headers: {
        "Cache-Control": "no-store, max-age=0"
      }
    });
  };

  const sendResidentProfileShell = (_req: express.Request, res: express.Response) => {
    res.sendFile(path.join(publicDir, "user.html"), {
      headers: {
        "Cache-Control": "no-store, max-age=0"
      }
    });
  };

  const redirectResidentAlias = (_req: express.Request, res: express.Response) => {
    res.redirect(308, "/resident");
  };

  const redirectResidentProfileAlias = (
    _req: express.Request,
    res: express.Response
  ) => {
    res.redirect(308, "/user");
  };

  app.get("/resident", sendResidentShell);
  app.get("/user", sendResidentProfileShell);
  app.get("/user/", redirectResidentProfileAlias);
  app.get("/users", redirectResidentAlias);
  app.get("/users/", redirectResidentAlias);

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: `${BRAND_SLUG}-api`,
      storage: repositoryContext.backend,
      timestamp: new Date().toISOString()
    });
  });

  app.post("/api/tenant/resolve", async (req, res, next) => {
    try {
      if (!repositoryContext.prisma) {
        return res.status(503).json({
          error: "Tenant resolution unavailable. Database connection is required."
        });
      }

      const parsed = tenantResolveSchema.parse(req.body);
      const resolution = await resolveTenantByHouseAndPhone({
        houseNumber: parsed.houseNumber,
        phoneNumber: parsed.phoneNumber,
        buildingId: parsed.buildingId
      });

      if (!resolution || resolution.type === "none") {
        return res.status(404).json({
          error: "Tenant could not be resolved for that house number and phone."
        });
      }

      if (resolution.type === "ambiguous") {
        return res.status(409).json({
          error: "Multiple tenant matches found. Provide buildingId.",
          data: resolution.options
        });
      }

      return res.json({ data: resolution });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/caretaker/resolve", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Caretaker access requires database-backed user accounts."
        });
      }

      const parsed = caretakerAccessResolveSchema.parse(req.body ?? {});

      try {
        const resolved = await resolveCaretakerAccessByPhoneAndHouse(parsed);
        if (!resolved) {
          return res.status(404).json({
            error:
              "Caretaker access not found for that phone and house number. Ask landlord to approve correctly."
          });
        }

        return res.json({
          data: {
            role: "caretaker",
            caretakerName: resolved.user.fullName,
            buildingId: resolved.building.id,
            buildingName: resolved.building.name,
            houseNumber: resolved.record.verificationHouseNumber || resolved.houseNumber,
            requiresPasswordSetup: !resolved.record.passwordSetupComplete
          }
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to resolve caretaker access.";
        if (message === "ACCOUNT_DISABLED") {
          return res.status(403).json({ error: "Account is disabled. Contact support." });
        }
        if (message === "AMBIGUOUS_CARETAKER_BUILDING") {
          return res.status(409).json({
            error:
              "Multiple buildings matched this phone + house. Provide building id for caretaker login."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/caretaker/setup-password", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Caretaker password setup requires database-backed user accounts."
        });
      }

      const parsed = caretakerPasswordSetupSchema.parse(req.body ?? {});

      try {
        const resolved = await resolveCaretakerAccessByPhoneAndHouse(parsed);
        if (!resolved) {
          return res.status(404).json({
            error:
              "Caretaker access not found for that phone and house number. Ask landlord to approve correctly."
          });
        }

        if (resolved.record.passwordSetupComplete) {
          return res.status(409).json({
            error:
              "Caretaker password is already configured. Sign in with phone, house number, and password."
          });
        }

        await userAccountService.setPasswordByUserId({
          userId: resolved.user.id,
          password: parsed.newPassword,
          requirePasswordChange: false
        });

        const session = await userAccountService.createSession({
          phoneNumber: parsed.phoneNumber,
          password: parsed.newPassword
        });
        if (!session || session.userId !== resolved.user.id) {
          return res.status(401).json({ error: "Unable to establish caretaker session." });
        }

        markCaretakerPasswordSetupComplete(resolved.building.id, resolved.user.id);

        const expiresAtMs = new Date(session.expiresAt).getTime();
        const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
        res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

        return res.status(201).json({
          data: {
            userId: session.userId,
            role: "caretaker",
            buildingId: resolved.building.id,
            buildingName: resolved.building.name,
            phoneMask: maskPhone(session.phone),
            expiresAt: session.expiresAt
          }
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to set caretaker password.";
        if (message === "ACCOUNT_DISABLED") {
          return res.status(403).json({ error: "Account is disabled. Contact support." });
        }
        if (message === "AMBIGUOUS_CARETAKER_BUILDING") {
          return res.status(409).json({
            error:
              "Multiple buildings matched this phone + house. Provide building id for caretaker setup."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/caretaker/login-phone", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Caretaker login requires database-backed user accounts."
        });
      }

      const parsed = caretakerPhoneLoginSchema.parse(req.body ?? {});

      try {
        const resolved = await resolveCaretakerAccessByPhoneAndHouse(parsed);
        if (!resolved) {
          return res.status(401).json({
            error: "Invalid caretaker phone, house number, or password."
          });
        }

        if (!resolved.record.passwordSetupComplete) {
          return res.status(428).json({
            error:
              "First-time caretaker setup required. Verify phone + house and create a password first."
          });
        }

        const session = await userAccountService.createSession({
          phoneNumber: parsed.phoneNumber,
          password: parsed.password
        });

        if (session.userId !== resolved.user.id) {
          await userAccountService.logout(session.token);
          return res.status(401).json({
            error: "Invalid caretaker phone, house number, or password."
          });
        }

        const expiresAtMs = new Date(session.expiresAt).getTime();
        const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
        res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

        return res.json({
          data: {
            userId: session.userId,
            role: "caretaker",
            buildingId: resolved.building.id,
            buildingName: resolved.building.name,
            phoneMask: maskPhone(session.phone),
            expiresAt: session.expiresAt,
            mustChangePassword: session.mustChangePassword
          }
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to login caretaker.";
        if (message === "ACCOUNT_DISABLED") {
          return res.status(403).json({ error: "Account is disabled. Contact support." });
        }
        if (message === "ACCOUNT_NOT_FOUND" || message === "INVALID_PASSWORD") {
          return res.status(401).json({
            error: "Invalid caretaker phone, house number, or password."
          });
        }
        if (message === "LOGIN_RATE_LIMITED") {
          return res.status(429).json({
            error: "Too many login attempts. Try again later."
          });
        }
        if (message === "AMBIGUOUS_CARETAKER_BUILDING") {
          return res.status(409).json({
            error:
              "Multiple buildings matched this phone + house. Provide building id for caretaker login."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/register", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const parsed = userRegisterSchema.parse(req.body);
      if (await hasAnyActiveAuthSession(req)) {
        return res.status(409).json({
          error: "Already signed in. Sign out before creating another account."
        });
      }

      try {
        const data = await userAccountService.register(parsed);
        return res.status(201).json({ data });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to register user";
        if (message === "EMAIL_ALREADY_EXISTS") {
          return res.status(409).json({ error: "Email already registered" });
        }
        if (message === "PHONE_ALREADY_EXISTS") {
          return res.status(409).json({ error: "Phone number already registered" });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    try {
      const managerUsername = normalizeManagementUsernameCandidate(
        req.body?.identifier ?? req.body?.username ?? req.body?.email
      );
      const managerPassword =
        typeof req.body?.password === "string" ? req.body.password.trim() : "";
      if (managerUsername && managerPassword) {
        const managerSession = adminAuthService.login({
          username: managerUsername,
          password: managerPassword
        });
        if (managerSession && adminAuthService.hasRole(managerSession, "landlord")) {
          const expiresAtMs = new Date(managerSession.expiresAt).getTime();
          const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
          res.cookie(
            adminSessionCookieName,
            managerSession.token,
            buildSessionCookieOptions(req, maxAgeMs)
          );

          return res.json({
            data: {
              role: managerSession.role,
              expiresAt: managerSession.expiresAt
            }
          });
        }

        return res.status(401).json({
          error: "Invalid manager username or password."
        });
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const parsed = userLoginSchema.parse(req.body);
      try {
        const session = await userAccountService.createSession(parsed);

        const expiresAtMs = new Date(session.expiresAt).getTime();
        const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
        res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

        return res.json({
          data: {
            userId: session.userId,
            role: session.role,
            fullName: session.fullName,
            email: session.email,
            phoneMask: maskPhone(session.phone),
            expiresAt: session.expiresAt,
            mustChangePassword: session.mustChangePassword
          }
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to login";
        if (message === "LOGIN_RATE_LIMITED") {
          return res.status(429).json({ error: "Too many login attempts. Try again later." });
        }
        if (message === "ACCOUNT_NOT_FOUND") {
          return res.status(404).json({
            error: "No account found for that email or phone number."
          });
        }
        if (message === "INVALID_PASSWORD") {
          return res.status(401).json({
            error: "Incorrect password for this account. Try again or request reset."
          });
        }
        if (message === "ACCOUNT_DISABLED") {
          return res.status(403).json({ error: "Account is disabled. Contact support." });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/password-recovery/request", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({
          error: "Password recovery requires database-backed user accounts."
        });
      }

      const parsed = accountPasswordRecoveryRequestSchema.parse(req.body ?? {});
      const recoveryKey = parsed.identifier.toLowerCase().replace(/[\s-]/g, "");
      const now = Date.now();
      const rateSnapshot = accountPasswordRecoveryRateWindow.get(recoveryKey);
      if (
        rateSnapshot &&
        now - rateSnapshot.windowStartMs < ACCOUNT_PASSWORD_RECOVERY_RATE_WINDOW_MS
      ) {
        if (rateSnapshot.count >= ACCOUNT_PASSWORD_RECOVERY_RATE_MAX_PER_KEY) {
          return res.status(429).json({
            error: "Too many recovery requests. Please wait before trying again."
          });
        }
        rateSnapshot.count += 1;
      } else {
        accountPasswordRecoveryRateWindow.set(recoveryKey, {
          windowStartMs: now,
          count: 1
        });
      }

      const genericResponse = {
        data: {},
        message: "If the account is eligible, a password reset code has been sent to its registered phone."
      };
      const resolved = await userAccountService.resolveUserByIdentifier(parsed.identifier);
      const user = resolved.user;
      const managementRole = user && user.role !== "tenant";
      if (!user || user.status !== "active" || !managementRole) {
        return res.status(202).json(genericResponse);
      }

      const code = String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, "0");
      const challenge: AccountPasswordRecoveryChallenge = {
        codeHash: createHash("sha256").update(code).digest("hex"),
        expiresAt: now + 10 * 60_000,
        attempts: 0,
        requestId: ""
      };
      const existingPending = [...accountPasswordRecoveryRequests.values()].find(
        (item) => item.status === "pending" && item.userId === user.id
      );
      const request: AccountPasswordRecoveryRequestRecord = {
        ...(existingPending ?? {
          id: randomUUID(),
          userId: user.id,
          identifierType: resolved.identifierType,
          normalizedIdentifier: resolved.normalizedIdentifier,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: "pending" as const
        }),
        note: "Password reset requested using registered-phone verification.",
        requestedAt: new Date(now).toISOString()
      };
      challenge.requestId = request.id;
      rememberAccountPasswordRecoveryRequest(request);

      if (!smsNotificationService.isEnabled()) {
        rememberAccountPasswordRecoveryRequest({
          ...request,
          note: "Password reset requested; SMS is not configured. Admin follow-up needed."
        });
        return res.status(202).json(genericResponse);
      }
      accountPasswordRecoveryChallenges.set(user.id, challenge);

      const managedBuildingIds = listCaretakerBuildingIdsForUser(user.id);
      const relatedBuilding = (await store.listBuildings()).find(
        (building) => building.landlordUserId === user.id || managedBuildingIds.has(building.id)
      );
      const accountHeading = String(relatedBuilding?.name ?? "Housing account").replace(/\s+/g, " ").trim();
      const message = `${accountHeading}: Password reset code ${code}. Expires in 10 minutes. Do not share it.`;
      const tag = `account-password-reset-${request.id}-${now}`;
      try {
        await smsNotificationService.send({ to: user.phone, message, tag });
        outboundMessageService.record({
          provider: smsNotificationService.getProvider(),
          source: "system",
          category: "password_reset",
          status: "sent",
          recipientKind: "phone",
          recipientUserId: user.id,
          recipientName: user.fullName,
          recipientPhone: user.phone,
          buildingId: relatedBuilding?.id,
          buildingName: relatedBuilding?.name,
          title: "Password reset",
          body: `${accountHeading}: Password reset code sent. It expires in 10 minutes.`,
          tag
        });
      } catch (error) {
        accountPasswordRecoveryChallenges.delete(user.id);
        rememberAccountPasswordRecoveryRequest({
          ...request,
          note: "Password reset requested; SMS delivery failed. Admin follow-up needed."
        });
        outboundMessageService.record({
          provider: smsNotificationService.getProvider(),
          source: "system",
          category: "password_reset",
          status: "failed",
          recipientKind: "phone",
          recipientUserId: user.id,
          recipientName: user.fullName,
          recipientPhone: user.phone,
          buildingId: relatedBuilding?.id,
          buildingName: relatedBuilding?.name,
          title: "Password reset",
          body: `${accountHeading}: Password reset code delivery failed.`,
          tag,
          error: error instanceof Error ? error.message : "SMS delivery failed."
        });
      }

      return res.status(202).json(genericResponse);
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/password-recovery/verify", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({ error: "Password recovery requires database-backed user accounts." });
      }
      const parsed = accountPasswordRecoveryVerifySchema.parse(req.body ?? {});
      const resolved = await userAccountService.resolveUserByIdentifier(parsed.identifier);
      const user = resolved.user;
      if (!user || user.role === "tenant") {
        return res.status(400).json({ error: "The code is invalid, expired, or has too many attempts." });
      }
      const challenge = accountPasswordRecoveryChallenges.get(user.id);
      if (!challenge || challenge.expiresAt <= Date.now() || challenge.attempts >= 5) {
        accountPasswordRecoveryChallenges.delete(user.id);
        return res.status(400).json({ error: "The code is invalid, expired, or has too many attempts." });
      }
      const suppliedHash = createHash("sha256").update(parsed.code).digest();
      const storedHash = Buffer.from(challenge.codeHash, "hex");
      if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
        challenge.attempts += 1;
        return res.status(400).json({ error: "The code is invalid, expired, or has too many attempts." });
      }
      if (user.status !== "active") {
        accountPasswordRecoveryChallenges.delete(user.id);
        return res.status(400).json({ error: "The code is invalid, expired, or has too many attempts." });
      }

      const reset = await userAccountService.setPasswordByUserId({
        userId: user.id,
        password: parsed.newPassword,
        requirePasswordChange: false
      });
      accountPasswordRecoveryChallenges.delete(user.id);
      const request = accountPasswordRecoveryRequests.get(challenge.requestId);
      if (request) {
        rememberAccountPasswordRecoveryRequest({
          ...request,
          status: "reviewed",
          reviewedAt: new Date().toISOString(),
          reviewerNote: "Password reset completed after registered-phone code verification."
        });
      }
      const managedBuildingIds = listCaretakerBuildingIdsForUser(user.id);
      const relatedBuilding = (await store.listBuildings()).find(
        (building) => building.landlordUserId === user.id || managedBuildingIds.has(building.id)
      );
      const accountHeading = String(relatedBuilding?.name ?? "Housing account").replace(/\s+/g, " ").trim();
      const tag = `account-password-reset-complete-${randomUUID()}`;
      const confirmation = `${accountHeading}: Password reset complete. If you did not make this change, contact management.`;
      try {
        await smsNotificationService.send({ to: user.phone, message: confirmation, tag });
        outboundMessageService.record({
          provider: smsNotificationService.getProvider(),
          source: "system",
          category: "password_reset",
          status: "sent",
          recipientKind: "phone",
          recipientUserId: user.id,
          recipientName: user.fullName,
          recipientPhone: user.phone,
          buildingId: relatedBuilding?.id,
          buildingName: relatedBuilding?.name,
          title: "Password reset confirmation",
          body: confirmation,
          tag
        });
      } catch (error) {
        console.error("Password reset confirmation SMS failed", { userId: user.id, error });
      }
      return res.json({ data: { resetAt: reset.resetAt }, message: "Password reset. You can now sign in with your new password." });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/auth/session", async (req, res) => {
    const session = await getUserSession(req, res, "tenant");
    if (!session) {
      return;
    }

    const derivedRole =
      hasUserRoleAtLeast(session.role, "landlord") ||
      session.role === "admin" ||
      session.role === "root_admin"
        ? session.role
        : listCaretakerBuildingIdsForUser(session.userId).size > 0
          ? ("caretaker" as const)
          : session.role;

    return res.json({
      data: {
        userId: session.userId,
        role: derivedRole,
        fullName: session.fullName,
        email: session.email,
        phoneMask: maskPhone(session.phone),
        expiresAt: session.expiresAt,
        mustChangePassword: session.mustChangePassword
      }
    });
  });

  app.post("/api/auth/account/change-password", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({
          error: "Password change requires database-backed user accounts."
        });
      }

      const session = await getUserSession(req, res, "tenant");
      if (!session) {
        return;
      }

      const parsed = accountChangePasswordSchema.parse(req.body ?? {});
      const nextSession = await userAccountService.changeAccountPassword(session, parsed);

      const expiresAtMs = new Date(nextSession.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
      res.cookie(
        userSessionCookieName,
        nextSession.token,
        buildSessionCookieOptions(req, maxAgeMs)
      );

      const hasCaretakerAccess = listCaretakerBuildingIdsForUser(
        nextSession.userId
      ).size > 0;
      const derivedRole =
        hasUserRoleAtLeast(nextSession.role, "landlord") ||
        nextSession.role === "admin" ||
        nextSession.role === "root_admin"
          ? nextSession.role
          : hasCaretakerAccess
            ? ("caretaker" as const)
            : nextSession.role;

      return res.json({
        data: {
          userId: nextSession.userId,
          role: derivedRole,
          fullName: nextSession.fullName,
          email: nextSession.email,
          phoneMask: maskPhone(nextSession.phone),
          expiresAt: nextSession.expiresAt,
          mustChangePassword: nextSession.mustChangePassword
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to change password";
      if (message === "ACCOUNT_DISABLED") {
        return res.status(403).json({ error: "Account is disabled. Contact support." });
      }
      return next(error);
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    if (userAccountService) {
      await userAccountService.logout(readUserSessionToken(req));
    }
    adminAuthService.revokeSession(readAdminSessionToken(req));
    res.clearCookie(userSessionCookieName, clearSessionCookieOptions());
    res.clearCookie(adminSessionCookieName, clearSessionCookieOptions());
    return res.json({ data: { signedOut: true } });
  });

  app.post("/api/auth/resident/setup-password", (_req, res) => {
    return res.status(410).json({
      error:
        "Resident setup-password flow is deprecated. Use resident sign-in or forgot password recovery."
    });
  });

  app.post("/api/auth/resident/signup", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Resident sign-up requires database-backed user accounts."
        });
      }

      if (await hasAnyActiveAuthSession(req)) {
        return res.status(409).json({
          error: "Already signed in. Sign out before creating another account."
        });
      }

      const parsed = residentPasswordSetupSchema.parse(req.body ?? {});
      if (buildingsInSetup.has(normalizeBuildingId(parsed.buildingId))) {
        return res.status(404).json({
          error: "Building not found. Confirm building assignment with management."
        });
      }
      if (rejectIfModuleOff(res, parsed.buildingId, "tenantApplications")) return;
      const application = await userAccountService.submitResidentSignupApplication(parsed);
      const expiresAtMs = new Date(application.session.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
      res.cookie(
        userSessionCookieName,
        application.session.token,
        buildSessionCookieOptions(req, maxAgeMs)
      );

      return res.status(201).json({
        data: {
          token: application.session.token,
          applicationId: application.id,
          status: application.status,
          verificationStatus: "pending_review",
          role: "resident",
          tenancyId: application.session.residentTenancyId,
          building: application.building,
          buildingId: application.building.id,
          houseNumber: application.houseNumber,
          phoneMask: maskPhone(application.tenant.phone),
          expiresAt: application.session.expiresAt,
          mustChangePassword: application.session.mustChangePassword
        },
        message:
          "Access request submitted. You are signed in now and marked pending landlord review."
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign up resident";
      if (message === "HOUSE_NOT_FOUND" || message === "HOUSE_NUMBER_NOT_FOUND") {
        return res.status(404).json({
          error: "House number not found in this building. Confirm house assignment with management."
        });
      }
      if (message === "BUILDING_NOT_FOUND") {
        return res.status(404).json({
          error: "Building not found. Confirm building assignment with management."
        });
      }
      if (message === "HOUSE_OCCUPIED") {
        return res.status(409).json({
          error:
            "This house is already tied to a different phone number. Contact management to update tenant details."
        });
      }
      if (message === "RESIDENT_ACCESS_VERIFICATION_REQUIRED") {
        return res.status(409).json({ error: "This phone is already assigned to the house. Use Set up portal access to verify it and link your records." });
      }
      if (message === "TENANCY_ALREADY_ACTIVE") {
        return res.status(409).json({
          error: "This tenant is already approved for that house. Use sign in instead."
        });
      }
      if (message === "ACCOUNT_DISABLED") {
        return res.status(403).json({ error: "Account is disabled. Contact support." });
      }
      if (message === "RESIDENT_SIGNUP_ROLE_CONFLICT") {
        return res.status(409).json({
          error:
            "This phone belongs to a non-tenant account (landlord/admin). Use a tenant phone, or revoke landlord/admin access first."
        });
      }
      return next(error);
    }
  });

  app.post("/api/auth/resident/access-code/request", async (req, res, next) => {
    let challengeId: string | null = null;
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({ error: "Resident access setup requires database-backed accounts." });
      }
      const parsed = residentAccessCodeRequestSchema.parse(req.body ?? {});
      const challenge = await userAccountService.createResidentAccessChallenge(parsed);
      if (challenge) {
        challengeId = challenge.id;
        const building = await store.getBuilding(parsed.buildingId);
        const buildingName = String(building?.name ?? "Housing").replace(/\s+/g, " ").trim();
        const isPasswordReset = parsed.purpose === "password_reset";
        const category = isPasswordReset ? "password_reset" : "phone_verification";
        const title = isPasswordReset ? "Password reset" : "Phone verification";
        const tag = `resident-access-${Date.now()}`;
        const message = `${buildingName} ${isPasswordReset ? "Password reset" : "Phone verification"} code: ${challenge.code}. It expires in 10 minutes. Do not share it.`;
        let recoveryRequest: ResidentPasswordRecoveryRequestRecord | undefined;
        if (isPasswordReset) {
          recoveryRequest = [...residentPasswordRecoveryRequests.values()].find(
            (item) =>
              item.status === "pending" &&
              item.buildingId === parsed.buildingId &&
              item.houseNumber === parsed.houseNumber.trim().toUpperCase() &&
              item.phoneNumber === challenge.phoneNumber
          );
          recoveryRequest = {
            ...(recoveryRequest ?? {
              id: randomUUID(),
              buildingId: parsed.buildingId,
              houseNumber: parsed.houseNumber.trim().toUpperCase(),
              phoneNumber: challenge.phoneNumber,
              status: "pending" as const
            }),
            requestedAt: new Date().toISOString(),
            note: "Resident requested password reset by SMS verification code.",
            challengeId: challenge.id
          };
          rememberResidentPasswordRecoveryRequest(recoveryRequest);
        }
        if (!smsNotificationService.isEnabled()) {
          await userAccountService.invalidateResidentAccessChallenge(challenge.id);
          if (recoveryRequest) {
            rememberResidentPasswordRecoveryRequest({
              ...recoveryRequest,
              note: "Reset requested; SMS is not configured. Manual follow-up needed."
            });
          }
        } else {
          try {
            await smsNotificationService.send({
              to: challenge.phoneNumber,
              message,
              tag
            });
            outboundMessageService.record({
              provider: smsNotificationService.getProvider(),
              source: "system",
              category,
              status: "sent",
              recipientKind: "room",
              recipientUserId: challenge.userId,
              recipientName: challenge.fullName,
              recipientPhone: challenge.phoneNumber,
              buildingId: parsed.buildingId,
              buildingName,
              houseNumber: parsed.houseNumber,
              title,
              body: `${buildingName} ${isPasswordReset ? "Password reset" : "Phone verification"} code sent. It expires in 10 minutes.`,
              tag
            });
          } catch (error) {
            await userAccountService.invalidateResidentAccessChallenge(challenge.id);
            if (recoveryRequest) {
              rememberResidentPasswordRecoveryRequest({
                ...recoveryRequest,
                note: "Reset requested; verification SMS failed. Manual follow-up needed."
              });
            }
            outboundMessageService.record({
              provider: smsNotificationService.getProvider(),
              source: "system",
              category,
              status: "failed",
              recipientKind: "room",
              recipientUserId: challenge.userId,
              recipientName: challenge.fullName,
              recipientPhone: challenge.phoneNumber,
              buildingId: parsed.buildingId,
              buildingName,
              houseNumber: parsed.houseNumber,
              title,
              body: `${buildingName} ${isPasswordReset ? "Password reset" : "Phone verification"} code delivery failed.`,
              tag,
              error: error instanceof Error ? error.message : "SMS delivery failed."
            });
            console.error("Resident access verification SMS failed", error);
          }
        }
      }
      return res.status(202).json({
        data: {},
        message: "If the details match an active tenancy, a verification code has been sent. If none arrives, wait a few minutes or contact management."
      });
    } catch (error) {
      if (challengeId && userAccountService) {
        await userAccountService.invalidateResidentAccessChallenge(challengeId).catch(() => undefined);
      }
      if (error instanceof Error && error.message === "RESIDENT_ACCESS_CODE_RATE_LIMITED") {
        return res.status(202).json({
          data: {},
          message: "If the details match an active tenancy, a verification code has been sent. If none arrives, wait a few minutes or contact management."
        });
      }
      return next(error);
    }
  });

  app.post("/api/auth/resident/access-code/verify", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({ error: "Resident access setup requires database-backed accounts." });
      }
      const parsed = residentAccessCodeVerifySchema.parse(req.body ?? {});
      if (parsed.purpose !== "password_reset" && await hasAnyActiveAuthSession(req)) {
        return res.status(409).json({ error: "Already signed in. Sign out before claiming resident access." });
      }
      const session = await userAccountService.completeResidentAccessClaim(parsed);
      if (parsed.purpose === "password_reset") {
        const request = [...residentPasswordRecoveryRequests.values()].find(
          (item) =>
            item.status === "pending" &&
            item.buildingId === parsed.buildingId &&
            item.houseNumber === parsed.houseNumber.trim().toUpperCase() &&
            item.phoneNumber === normalizeKenyaPhone(parsed.phoneNumber)
        );
        if (request) {
          rememberResidentPasswordRecoveryRequest({
            ...request,
            status: "reviewed",
            reviewedAt: new Date().toISOString(),
            reviewerNote: "Password reset completed after registered-phone code verification."
          });
        }
      }
      if (!session) {
        return res.json({ data: {}, message: "Password reset successfully. Sign in with your new password when ready." });
      }
      const maxAgeMs = Math.max(0, new Date(session.expiresAt).getTime() - Date.now());
      res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));
      return res.json({ data: {
        token: session.token,
        role: "resident",
        tenancyId: session.residentTenancyId,
        phoneMask: maskPhone(session.phone),
        expiresAt: session.expiresAt,
        mustChangePassword: false
      }, message: "Phone verified. Your existing house records are now linked to this portal." });
    } catch (error) {
      if (error instanceof Error && error.message === "RESIDENT_ACCESS_CODE_INVALID") {
        return res.status(400).json({ error: "That code is invalid, expired, or has too many attempts. Request a new code." });
      }
      return next(error);
    }
  });

  app.post("/api/auth/resident/login-phone", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Resident login requires database-backed user accounts."
        });
      }

      const parsed = residentPhoneLoginSchema.parse(req.body);
      const login = await userAccountService.createResidentPhoneSession(parsed);
      const { session } = login;

      const expiresAtMs = new Date(session.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
      res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

      return res.json({
        data: {
          token: session.token,
          role: "resident",
          tenancyId: login.tenancyId,
          buildingId: login.buildingId,
          houseNumber: login.houseNumber,
          phoneMask: maskPhone(session.phone),
          verificationStatus: toResidentVerificationStatus(
            (
              await repositoryContext.prisma.tenantApplication.findFirst({
                where: {
                  userId: session.userId,
                  buildingId: login.buildingId,
                  houseNumber: login.houseNumber
                },
                select: { status: true },
                orderBy: { updatedAt: "desc" }
              })
            )?.status
          ),
          expiresAt: session.expiresAt,
          mustChangePassword: session.mustChangePassword
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to login resident";
      if (message === "RESIDENT_TENANCY_SELECTION_REQUIRED") {
        return res.status(409).json({
          error:
            "This phone is linked to more than one active house. Select the building and house number to sign in."
        });
      }
      if (message === "TENANCY_NOT_FOUND") {
        return res.status(404).json({
          error:
            "No active resident house is linked to those credentials. Confirm the phone number or request access."
        });
      }
      if (message === "RESIDENT_PASSWORD_INCORRECT") {
        return res.status(401).json({
          error: "Incorrect resident password. Try again or use Forgot Password."
        });
      }
      if (message === "LOGIN_RATE_LIMITED") {
        return res.status(429).json({ error: "Too many login attempts. Try again later." });
      }
      if (message === "ACCOUNT_DISABLED") {
        return res.status(403).json({ error: "Account is disabled. Contact support." });
      }
      if (message === "RESIDENT_LOGIN_ROLE_CONFLICT") {
        return res.status(403).json({
          error:
            "This phone belongs to a non-tenant account. Use landlord/admin portal for this account."
        });
      }
      return next(error);
    }
  });

  app.post("/api/auth/resident/password-recovery/request", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Password recovery requires database-backed user accounts."
        });
      }

      const parsed = residentPasswordRecoveryRequestSchema.parse(req.body ?? {});
      const building = await store.getBuilding(parsed.buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const houseNumber = parsed.houseNumber.trim().toUpperCase();
      const phoneNumber = normalizeKenyaPhone(parsed.phoneNumber);
      const hasMatchingTenancy = await userAccountService.hasActiveResidentTenancy({
        buildingId: parsed.buildingId,
        houseNumber,
        phoneNumber
      });

      if (!hasMatchingTenancy) {
        return res.status(404).json({
          error: "Active tenancy not found for the provided building, house number, and phone."
        });
      }

      const recoveryKey = `${parsed.buildingId}:${houseNumber}:${phoneNumber}`;
      const now = Date.now();
      const rateSnapshot = passwordRecoveryRateWindow.get(recoveryKey);
      if (
        rateSnapshot &&
        now - rateSnapshot.windowStartMs < PASSWORD_RECOVERY_RATE_WINDOW_MS
      ) {
        if (rateSnapshot.count >= PASSWORD_RECOVERY_RATE_MAX_PER_KEY) {
          return res.status(429).json({
            error: "Too many recovery requests. Please wait before trying again."
          });
        }
        rateSnapshot.count += 1;
      } else {
        passwordRecoveryRateWindow.set(recoveryKey, {
          windowStartMs: now,
          count: 1
        });
      }

      const existingPending = [...residentPasswordRecoveryRequests.values()].find(
        (item) =>
          item.status === "pending" &&
          item.buildingId === parsed.buildingId &&
          item.houseNumber === houseNumber &&
          item.phoneNumber === phoneNumber
      );

      if (existingPending) {
        return res.status(202).json({
          data: {
            requestId: existingPending.id,
            status: existingPending.status,
            requestedAt: existingPending.requestedAt
          },
          message:
            "Recovery request already pending. Management will contact you after verification."
        });
      }

      const request: ResidentPasswordRecoveryRequestRecord = {
        id: randomUUID(),
        buildingId: parsed.buildingId,
        houseNumber,
        phoneNumber,
        note: parsed.note?.trim() || undefined,
        status: "pending",
        requestedAt: new Date().toISOString()
      };
      rememberResidentPasswordRecoveryRequest(request);

      return res.status(202).json({
        data: {
          requestId: request.id,
          status: request.status,
          requestedAt: request.requestedAt
        },
        message: "Recovery request received. Management will verify and reset your password."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/auth/resident/session", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }
    const agreementState = await userAccountService?.getActiveTenantAgreement({
      buildingId: session.buildingId,
      houseNumber: session.houseNumber
    });
    const identityRequirement = buildResidentIdentityRequirement(
      session,
      agreementState?.agreement
    );

    return res.json({
      data: {
        role: session.role,
        tenancyId: session.tenancyId,
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        phoneMask: maskPhone(session.phoneNumber),
        verificationStatus: session.verificationStatus,
        mustChangePassword: Boolean(session.mustChangePassword),
        tenancyCreatedAt: session.tenancyCreatedAt,
        identityRequirement,
        expiresAt: session.expiresAt
      }
    });
  });

  app.get("/api/resident/profile", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({
          error: "Resident profile requires database-backed user accounts."
        });
      }

      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const building = await store.getBuilding(session.buildingId);
      const data = await userAccountService.getActiveTenantAgreement({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber
      });

      if (!data.hasActiveResident || !data.resident) {
        return res.status(409).json({
          error: "Active tenancy not found for this resident session."
        });
      }

      if (data.resident.userId !== session.userId) {
        return res.status(403).json({
          error: "Resident profile access denied for this tenancy."
        });
      }

      return res.json({
        data: {
          session: {
            role: session.role,
            tenancyId: session.tenancyId,
            buildingId: session.buildingId,
            houseNumber: session.houseNumber,
            phoneMask: maskPhone(session.phoneNumber),
            verificationStatus: session.verificationStatus,
            mustChangePassword: Boolean(session.mustChangePassword),
            tenancyCreatedAt: session.tenancyCreatedAt,
            identityRequirement: buildResidentIdentityRequirement(
              session,
              data.agreement
            ),
            expiresAt: session.expiresAt
          },
          building: building
            ? {
                id: building.id,
                name: building.name,
                address: building.address,
                county: building.county
              }
            : {
                id: session.buildingId,
                name: session.buildingId,
                address: "",
                county: ""
              },
          resident: data.resident,
          agreement: data.agreement,
          leaseDocument: await getBuildingLeaseDocument(session.buildingId),
          identityRequirement: buildResidentIdentityRequirement(
            session,
            data.agreement
          ),
          modules: buildingModules(session.buildingId)
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/resident/profile", async (req, res, next) => {
    try {
      if (!userAccountService) {
        return res.status(503).json({
          error: "Resident profile requires database-backed user accounts."
        });
      }

      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const parsed = residentTenantProfileUpsertSchema.parse(req.body ?? {});
      const current = await userAccountService.getActiveTenantAgreement({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber
      });

      if (!current.hasActiveResident || !current.resident) {
        return res.status(409).json({
          error: "Active tenancy not found for this resident session."
        });
      }

      if (current.resident.userId !== session.userId) {
        return res.status(403).json({
          error: "Resident profile access denied for this tenancy."
        });
      }

      const currentAgreement = current.agreement;
      const nextIdentityType = parsed.identityType ?? currentAgreement?.identityType;
      const nextIdentityNumber = parsed.identityNumber ?? currentAgreement?.identityNumber;
      const nextIdentityDocumentUrls =
        parsed.identityDocumentUrls ?? currentAgreement?.identityDocumentUrls ?? undefined;
      const identityError = validateTenantIdentityCompletion({
        identityType: nextIdentityType,
        identityNumber: nextIdentityNumber,
        identityDocumentUrls: nextIdentityDocumentUrls
      });
      if (identityError) {
        return res.status(400).json({ error: identityError });
      }

      await userAccountService.upsertActiveTenantAgreement({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        payload: {
          identityType: nextIdentityType,
          identityNumber: nextIdentityNumber,
          identityDocumentUrls: nextIdentityDocumentUrls,
          occupationStatus: parsed.occupationStatus,
          occupationLabel: parsed.occupationLabel,
          organizationName: parsed.organizationName,
          organizationLocation: parsed.organizationLocation,
          studentRegistrationNumber: parsed.studentRegistrationNumber,
          sponsorName: parsed.sponsorName,
          sponsorPhone: parsed.sponsorPhone,
          emergencyContactName: parsed.emergencyContactName,
          emergencyContactPhone: parsed.emergencyContactPhone,
          leaseStartDate: currentAgreement?.leaseStartDate ?? undefined,
          leaseEndDate: currentAgreement?.leaseEndDate ?? undefined,
          monthlyRentKsh: currentAgreement?.monthlyRentKsh ?? undefined,
          depositKsh: currentAgreement?.depositKsh ?? undefined,
          depositPaidKsh: currentAgreement?.depositPaidKsh ?? undefined,
          paymentDueDay: currentAgreement?.paymentDueDay ?? undefined,
          specialTerms: currentAgreement?.specialTerms ?? undefined
        }
      });

      const building = await store.getBuilding(session.buildingId);
      const updated = await userAccountService.getActiveTenantAgreement({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber
      });

      return res.json({
        data: {
          session: {
            role: session.role,
            tenancyId: session.tenancyId,
            buildingId: session.buildingId,
            houseNumber: session.houseNumber,
            phoneMask: maskPhone(session.phoneNumber),
            verificationStatus: session.verificationStatus,
            mustChangePassword: Boolean(session.mustChangePassword),
            tenancyCreatedAt: session.tenancyCreatedAt,
            identityRequirement: buildResidentIdentityRequirement(
              session,
              updated.agreement
            ),
            expiresAt: session.expiresAt
          },
          building: building
            ? {
                id: building.id,
                name: building.name,
                address: building.address,
                county: building.county
              }
            : {
                id: session.buildingId,
                name: session.buildingId,
                address: "",
                county: ""
              },
          resident: updated.resident,
          agreement: updated.agreement,
          identityRequirement: buildResidentIdentityRequirement(
            session,
            updated.agreement
          )
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/resident/change-password", async (req, res, next) => {
    try {
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Resident password change requires database-backed user accounts."
        });
      }

      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const parsed = residentChangePasswordSchema.parse(req.body ?? {});
      const nextSession = await userAccountService.changeResidentPassword(
        { userId: session.userId, residentTenancyId: session.tenancyId },
        parsed
      );

      const expiresAtMs = new Date(nextSession.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());
      res.cookie(
        userSessionCookieName,
        nextSession.token,
        buildSessionCookieOptions(req, maxAgeMs)
      );

      return res.json({
        data: {
          token: nextSession.token,
          role: "resident",
          tenancyId: session.tenancyId,
          buildingId: session.buildingId,
          houseNumber: session.houseNumber,
          phoneMask: maskPhone(nextSession.phone),
          verificationStatus: session.verificationStatus,
          expiresAt: nextSession.expiresAt,
          mustChangePassword: nextSession.mustChangePassword
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to change password";
      if (message === "ACCOUNT_DISABLED") {
        return res.status(403).json({ error: "Account is disabled. Contact support." });
      }
      return next(error);
    }
  });

  app.post("/api/auth/resident/logout", async (req, res) => {
    if (userAccountService) {
      await userAccountService.logout(readUserSessionToken(req));
    }
    res.clearCookie(userSessionCookieName, clearSessionCookieOptions());
    return res.json({ data: { signedOut: true } });
  });

  app.post("/api/auth/admin/login", (req, res, next) => {
    try {
      const parsed = adminLoginSchema.parse(req.body);
      const session = adminAuthService.login(parsed);

      if (!session || !adminAuthService.hasRole(session, "admin")) {
        return res.status(401).json({ error: "Invalid admin login credentials" });
      }

      const expiresAtMs = new Date(session.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());

      res.cookie(adminSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

      return res.json({
        data: {
          role: session.role,
          expiresAt: session.expiresAt
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/auth/admin/session", (req, res) => {
    const session = getAdminSession(req, res, "admin");
    if (!session) {
      return;
    }

    return res.json({
      data: {
        role: session.role,
        expiresAt: session.expiresAt
      }
    });
  });

  app.get("/api/admin/auth/access", (req, res) => {
    const admin = getAdminSession(req, res, "root_admin");
    if (!admin) {
      return;
    }

    return res.json({
      data: adminAuthService.getAdminCredentialSummary(),
      role: admin.role
    });
  });

  app.patch("/api/admin/auth/access", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "root_admin");
      if (!admin) {
        return;
      }

      const parsed = adminAccessCredentialUpdateSchema.parse(req.body ?? {});
      const data = adminAuthService.updateAdminCredentials(parsed);

      logHousingEvent("admin.access_credentials_updated", {
        actorRole: admin.role,
        username: data.username
      });

      return res.json({
        data,
        role: admin.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/admin/logout", (req, res) => {
    adminAuthService.revokeSession(readAdminSessionToken(req));
    res.clearCookie(adminSessionCookieName, clearSessionCookieOptions());
    return res.json({ data: { signedOut: true } });
  });

  app.post("/api/admin/auth/resident/password-reset", async (req, res) => {
    const admin = getAdminSession(req, res, "admin");
    if (!admin) return;
    return res.status(410).json({
      error: "Admin password resets are disabled. Residents must verify their registered phone and reset their own password."
    });
  });

  app.get(
    "/api/admin/auth/resident/password-recovery-requests",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const statusRaw =
          typeof req.query.status === "string" ? req.query.status : undefined;
        const status: ResidentPasswordRecoveryStatus | undefined =
          statusRaw === "pending" ||
          statusRaw === "reviewed" ||
          statusRaw === "approved" ||
          statusRaw === "rejected"
            ? statusRaw
            : undefined;

        const limitRaw = Number(req.query.limit ?? 500);
        const limit = Number.isFinite(limitRaw)
          ? Math.min(Math.max(limitRaw, 1), 2_000)
          : 500;

        const data = listResidentPasswordRecoveryRequests(status, limit).map(
          (item) => ({
            ...item,
            phoneMask: maskPhone(item.phoneNumber)
          })
        );

        return res.json({
          data,
          role: admin.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/admin/auth/resident/password-recovery-requests/:requestId",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const parsed = residentPasswordRecoveryReviewSchema.parse(req.body ?? {});
        const existing = residentPasswordRecoveryRequests.get(req.params.requestId);
        if (!existing) {
          return res
            .status(404)
            .json({ error: "Password recovery request not found." });
        }

        if (existing.status !== "pending") {
          return res.status(409).json({
            error: "Password recovery request has already been reviewed."
          });
        }

        const reviewerSession = await resolveOptionalUserSession(req);
        const reviewedByUserId =
          reviewerSession && hasUserRoleAtLeast(reviewerSession.role, "admin")
            ? reviewerSession.userId
            : undefined;
        const reviewedAt = new Date().toISOString();

        const updated: ResidentPasswordRecoveryRequestRecord = {
          ...existing,
          status: parsed.action === "review" ? "reviewed" : "rejected",
          reviewedAt,
          reviewedByRole: admin.role,
          reviewedByUserId,
          reviewerNote: parsed.note?.trim() || undefined
        };
        if (parsed.action === "reject" && existing.challengeId && userAccountService) {
          await userAccountService.invalidateResidentAccessChallenge(existing.challengeId);
        }
        rememberResidentPasswordRecoveryRequest(updated);
        return res.json({ data: updated, role: admin.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/admin/auth/resident/password-recovery-requests/:requestId/send-instructions",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) return;
        const existing = residentPasswordRecoveryRequests.get(req.params.requestId);
        if (!existing) {
          return res.status(404).json({ error: "Password recovery request not found." });
        }
        if (!smsNotificationService.isEnabled()) {
          return res.status(503).json({ error: "SMS is not configured on this server." });
        }
        const previousSendAt = existing.instructionsSentAt
          ? new Date(existing.instructionsSentAt).getTime()
          : 0;
        if (previousSendAt && Date.now() - previousSendAt < 5 * 60_000) {
          return res.status(429).json({ error: "Instructions were sent recently. Wait five minutes before sending again." });
        }

        const building = await store.getBuilding(existing.buildingId);
        const buildingName = String(building?.name ?? "Housing").replace(/\s+/g, " ").trim();
        const tag = `admin-reset-instructions-${existing.id}-${Date.now()}`;
        const message = `${buildingName}: Use Forgot Password at ${createPublicAssetUrl(req, "/")} to reset access. Code goes to your phone; never share it.`;
        try {
          await smsNotificationService.send({ to: existing.phoneNumber, message, tag });
          const sentAt = new Date().toISOString();
          rememberResidentPasswordRecoveryRequest({
            ...existing,
            instructionsSentAt: sentAt,
            reviewerNote: "Reset instructions sent by SMS."
          });
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(),
            source: "manual",
            category: "password_reset",
            status: "sent",
            recipientKind: "room",
            recipientPhone: existing.phoneNumber,
            buildingId: existing.buildingId,
            buildingName,
            houseNumber: existing.houseNumber,
            title: "Password reset instructions",
            body: message,
            tag,
            actor: { role: admin.role }
          });
          return res.json({ data: { sentAt } });
        } catch (error) {
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(),
            source: "manual",
            category: "password_reset",
            status: "failed",
            recipientKind: "room",
            recipientPhone: existing.phoneNumber,
            buildingId: existing.buildingId,
            buildingName,
            houseNumber: existing.houseNumber,
            title: "Password reset instructions",
            body: message,
            tag,
            actor: { role: admin.role },
            error: error instanceof Error ? error.message : "SMS delivery failed."
          });
          throw error;
        }
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/admin/auth/account/password-recovery-requests",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const statusRaw =
          typeof req.query.status === "string" ? req.query.status : undefined;
        const status: AccountPasswordRecoveryStatus | undefined =
          statusRaw === "pending" ||
          statusRaw === "reviewed" ||
          statusRaw === "approved" ||
          statusRaw === "rejected"
            ? statusRaw
            : undefined;

        const limitRaw = Number(req.query.limit ?? 500);
        const limit = Number.isFinite(limitRaw)
          ? Math.min(Math.max(limitRaw, 1), 2_000)
          : 500;

        const data = listAccountPasswordRecoveryRequests(status, limit).map(
          (item) => ({
            ...item,
            phoneMask: maskPhone(item.phone)
          })
        );

        return res.json({
          data,
          role: admin.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/admin/auth/account/password-recovery-requests/:requestId",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const parsed = residentPasswordRecoveryReviewSchema.parse(req.body ?? {});
        const existing = accountPasswordRecoveryRequests.get(req.params.requestId);
        if (!existing) {
          return res
            .status(404)
            .json({ error: "Password recovery request not found." });
        }

        if (existing.status !== "pending") {
          return res.status(409).json({
            error: "Password recovery request has already been reviewed."
          });
        }

        const reviewerSession = await resolveOptionalUserSession(req);
        const reviewedByUserId =
          reviewerSession && hasUserRoleAtLeast(reviewerSession.role, "admin")
            ? reviewerSession.userId
            : undefined;
        const reviewedAt = new Date().toISOString();

        const updated: AccountPasswordRecoveryRequestRecord = {
          ...existing,
          status: parsed.action === "review" ? "reviewed" : "rejected",
          reviewedAt,
          reviewedByRole: admin.role,
          reviewedByUserId,
          reviewerNote: parsed.note?.trim() || undefined
        };
        if (parsed.action === "reject") {
          accountPasswordRecoveryChallenges.delete(existing.userId);
        }
        rememberAccountPasswordRecoveryRequest(updated);
        return res.json({ data: updated, role: admin.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/admin/auth/account/password-recovery-requests/:requestId/send-instructions",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) return;
        const existing = accountPasswordRecoveryRequests.get(req.params.requestId);
        if (!existing) {
          return res.status(404).json({ error: "Password recovery request not found." });
        }
        if (!smsNotificationService.isEnabled()) {
          return res.status(503).json({ error: "SMS is not configured on this server." });
        }
        const previousSendAt = existing.instructionsSentAt
          ? new Date(existing.instructionsSentAt).getTime()
          : 0;
        if (previousSendAt && Date.now() - previousSendAt < 5 * 60_000) {
          return res.status(429).json({ error: "Instructions were sent recently. Wait five minutes before sending again." });
        }
        const managedBuildingIds = listCaretakerBuildingIdsForUser(existing.userId);
        const relatedBuilding = (await store.listBuildings()).find(
          (building) => building.landlordUserId === existing.userId || managedBuildingIds.has(building.id)
        );
        const accountHeading = String(relatedBuilding?.name ?? "Housing account").replace(/\s+/g, " ").trim();
        const tag = `admin-account-reset-instructions-${existing.id}-${Date.now()}`;
        const message = `${accountHeading}: Reset at ${createPublicAssetUrl(req, "/landlord/login")} using Forgot Password. Code goes to your phone; never share it.`;
        try {
          await smsNotificationService.send({ to: existing.phone, message, tag });
          const sentAt = new Date().toISOString();
          rememberAccountPasswordRecoveryRequest({
            ...existing,
            instructionsSentAt: sentAt,
            reviewerNote: "Reset instructions sent by SMS."
          });
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(),
            source: "manual",
            category: "password_reset",
            status: "sent",
            recipientKind: "phone",
            recipientUserId: existing.userId,
            recipientName: existing.fullName,
            recipientPhone: existing.phone,
            buildingId: relatedBuilding?.id,
            buildingName: relatedBuilding?.name,
            title: "Password reset instructions",
            body: message,
            tag,
            actor: { role: admin.role }
          });
          return res.json({ data: { sentAt } });
        } catch (error) {
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(),
            source: "manual",
            category: "password_reset",
            status: "failed",
            recipientKind: "phone",
            recipientUserId: existing.userId,
            recipientName: existing.fullName,
            recipientPhone: existing.phone,
            buildingId: relatedBuilding?.id,
            buildingName: relatedBuilding?.name,
            title: "Password reset instructions",
            body: message,
            tag,
            actor: { role: admin.role },
            error: error instanceof Error ? error.message : "SMS delivery failed."
          });
          throw error;
        }
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post("/api/auth/landlord/login", (req, res, next) => {
    try {
      const parsed = adminLoginSchema.parse(req.body);
      const session = adminAuthService.login(parsed);

      if (!session || !adminAuthService.hasRole(session, "landlord")) {
        return res.status(401).json({ error: "Invalid landlord login credentials" });
      }

      const expiresAtMs = new Date(session.expiresAt).getTime();
      const maxAgeMs = Math.max(0, expiresAtMs - Date.now());

      res.cookie(adminSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));

      return res.json({
        data: {
          role: session.role,
          expiresAt: session.expiresAt
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/auth/landlord/session", async (req, res) => {
    const legacySession = adminAuthService.getSession(readAdminSessionToken(req));
    if (legacySession && adminAuthService.hasRole(legacySession, "landlord")) {
      return res.json({
        data: {
          role: legacySession.role,
          expiresAt: legacySession.expiresAt
        }
      });
    }

    if (userAccountService) {
      const userSession = await userAccountService.getSession(readUserSessionToken(req));
      const hasCaretakerAccess = userSession
        ? listCaretakerBuildingIdsForUser(userSession.userId).size > 0
        : false;
      if (
        userSession &&
        (hasUserRoleAtLeast(userSession.role, "landlord") || hasCaretakerAccess)
      ) {
        return res.json({
          data: {
            role: hasUserRoleAtLeast(userSession.role, "landlord")
              ? userSession.role
              : "caretaker",
            fullName: userSession.fullName,
            email: userSession.email,
            expiresAt: userSession.expiresAt,
            mustChangePassword: userSession.mustChangePassword
          }
        });
      }
    }

    return res.status(401).json({ error: "Landlord authentication required" });
  });

  const landlordSignupCodes = new LandlordSignupCodes();
  const landlordSignupEnabled = ["1", "true", "yes", "on"].includes(
    String(process.env.HOUSING_LANDLORD_SIGNUP_ENABLED ?? "").trim().toLowerCase()
  );

  app.get("/api/auth/landlord/signup", (_req, res) => {
    return res.json({ data: { enabled: landlordSignupEnabled } });
  });

  app.post("/api/auth/landlord/signup/code", async (req, res, next) => {
    try {
      if (!landlordSignupEnabled) {
        return res.status(404).json({ error: "Sign-up is not open." });
      }
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({ error: "Sign-up needs the database." });
      }
      if (!smsNotificationService.isEnabled()) {
        return res.status(503).json({ error: "Sign-up is not available right now." });
      }
      const parsed = landlordSignupCodeSchema.parse(req.body ?? {});
      const phone = normalizeKenyaPhone(parsed.phoneNumber);
      const existing = await repositoryContext.prisma.housingUser.findUnique({
        where: { phone },
        select: { id: true }
      });
      if (existing) {
        return res.status(409).json({ error: "This phone already has an account. Sign in instead." });
      }
      const issued = landlordSignupCodes.issue({ phone, fullName: parsed.fullName.trim() });
      if (!issued.ok) {
        return res.status(429).json({
          error:
            issued.reason === "too_soon"
              ? `Wait ${issued.retryAfterSeconds} seconds before asking for another code.`
              : "Too many codes for this phone. Try again later."
        });
      }
      const tag = `landlord-signup-${issued.challenge.id}`;
      try {
        await smsNotificationService.send({
          to: phone,
          message: `${BRAND_NAME} sign-up code: ${issued.code}. It expires in 10 minutes. Do not share it.`,
          tag
        });
      } catch (error) {
        landlordSignupCodes.cancel(issued.challenge.id);
        console.error("Landlord sign-up code SMS failed", error);
        return res.status(502).json({ error: "We couldn't text that phone. Check the number and try again." });
      }
      return res.json({ data: { challengeId: issued.challenge.id, phoneMask: maskPhone(phone) } });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/landlord/signup", async (req, res, next) => {
    try {
      if (!landlordSignupEnabled) {
        return res.status(404).json({ error: "Sign-up is not open." });
      }
      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({ error: "Sign-up needs the database." });
      }
      const parsed = landlordSignupSchema.parse(req.body ?? {});
      const verified = landlordSignupCodes.verify(parsed.challengeId, parsed.code);
      if (!verified.ok) {
        return res.status(400).json({
          error:
            verified.reason === "wrong_code"
              ? "That code is wrong."
              : "That code has expired. Ask for a new one."
        });
      }
      const { phone, fullName } = verified.challenge;
      let user: Awaited<ReturnType<typeof userAccountService.registerLandlord>>;
      try {
        user = await userAccountService.registerLandlord({
          fullName,
          phone,
          email: parsed.email,
          password: parsed.password
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message === "PHONE_ALREADY_EXISTS") {
          return res.status(409).json({ error: "This phone already has an account. Sign in instead." });
        }
        if (message === "EMAIL_ALREADY_EXISTS") {
          return res.status(409).json({ error: "That email already has an account." });
        }
        throw error;
      }

      landlordSignups.set(user.id, {
        userId: user.id,
        fullName: user.fullName,
        phone: user.phone,
        heldAt: new Date().toISOString()
      });
      await persistLandlordSmsHolds();
      logHousingEvent("landlord.signed_up", { userId: user.id });

      const session = await userAccountService.createSessionForUserId(user.id);
      if (!session) {
        return res.status(500).json({ error: "Your account was created. Sign in to continue." });
      }
      const maxAgeMs = Math.max(0, new Date(session.expiresAt).getTime() - Date.now());
      res.cookie(userSessionCookieName, session.token, buildSessionCookieOptions(req, maxAgeMs));
      return res.status(201).json({ data: { userId: user.id, role: session.role, redirect: "/landlord" } });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/landlord-sms-holds", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) return;
      const data = [...landlordSignups.values()]
        .filter((item) => !item.releasedAt)
        .sort((a, b) => b.heldAt.localeCompare(a.heldAt));
      return res.json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/admin/landlord-sms-holds/:userId/release", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) return;
      const userId = String(req.params.userId ?? "").trim();
      const signup = landlordSignups.get(userId);
      if (!signup || signup.releasedAt) {
        return res.status(404).json({ error: "No SMS hold for that account." });
      }
      landlordSignups.set(userId, { ...signup, releasedAt: new Date().toISOString() });
      await persistLandlordSmsHolds();
      logHousingEvent("landlord.sms_released", { userId });
      return res.json({ data: { userId } });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/auth/landlord/logout", (req, res) => {
    adminAuthService.revokeSession(readAdminSessionToken(req));
    res.clearCookie(adminSessionCookieName, clearSessionCookieOptions());
    return res.json({ data: { signedOut: true } });
  });

  app.get("/api/buildings", async (req, res, next) => {
    try {
      const raw = (await store.listBuildings()).filter(
        (building) => !buildingsInSetup.has(normalizeBuildingId(building.id))
      );
      const buildings = raw.map((building) => ({
        id: building.id,
        name: building.name,
        address: building.address,
        county: building.county,
        cctvStatus: building.cctvStatus,
        units: building.units,
        houseNumbers: building.houseNumbers ?? [],
        updatedAt: building.updatedAt
      }));

      return res.json({ data: buildings });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/buildings", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const raw = await store.listBuildings();
      const ownerById = new Map<
        string,
        { id: string; fullName: string; phone: string; role: UserRole }
      >();

      if (repositoryContext.prisma) {
        const ownerIds = [
          ...new Set(raw.map((item) => item.landlordUserId).filter(Boolean))
        ] as string[];
        if (ownerIds.length > 0) {
          const owners = await repositoryContext.prisma.housingUser.findMany({
            where: { id: { in: ownerIds } },
            select: {
              id: true,
              fullName: true,
              phone: true,
              role: true
            }
          });
          owners.forEach((owner) => {
            ownerById.set(owner.id, owner);
          });
        }
      }

      const data = raw.map((building) => {
        const owner = building.landlordUserId
          ? ownerById.get(building.landlordUserId)
          : undefined;
        return {
          id: building.id,
          name: building.name,
          address: building.address,
          county: building.county,
          cctvStatus: building.cctvStatus,
          units: building.units,
          houseNumbers: building.houseNumbers ?? [],
          landlordUserId: building.landlordUserId ?? null,
          landlordOwnerName: owner?.fullName ?? null,
          landlordOwnerPhone: owner?.phone ?? null,
          landlordOwnerRole: owner?.role ?? null,
          updatedAt: building.updatedAt
        };
      });

      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch("/api/admin/buildings/:buildingId/landlord", async (req, res, next) => {
    try {
      if (isPlatformLandlordGovernanceDisabled()) {
        return res.status(410).json({
          error: "Building landlord assignment is disabled for this dedicated app."
        });
      }

      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      if (!repositoryContext.prisma || !userAccountService) {
        return res.status(503).json({
          error: "Database-backed user accounts are required for landlord assignment."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building id is required." });
      }

      const building = await store.getBuilding(buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found." });
      }

      const parsed = adminAssignBuildingLandlordSchema.parse(req.body ?? {});
      const resolved = await userAccountService.resolveUserByIdentifier(
        parsed.identifier
      );
      if (!resolved.user) {
        return res.status(404).json({
          error: "No user account found for that phone/email identifier."
        });
      }

      if (resolved.user.role !== "landlord") {
        return res.status(409).json({
          error: "Selected user does not have landlord role."
        });
      }

      await repositoryContext.prisma.building.update({
        where: { id: building.id },
        data: {
          landlordUserId: resolved.user.id
        }
      });

      if (isCaptynWalletConfigured()) {
        try {
          await syncLandlordPayoutProfileInWallet({
            landlordUserId: resolved.user.id,
            buildingId: building.id,
            reason: "landlord_assignment"
          });
        } catch (profileError) {
          console.warn("Housing wallet payout profile sync failed during landlord assignment:", profileError);
        }
      }

      return res.json({
        data: {
          building: {
            id: building.id,
            name: building.name
          },
          landlord: {
            id: resolved.user.id,
            fullName: resolved.user.fullName,
            phone: resolved.user.phone
          },
          assignedAt: new Date().toISOString()
        },
        role: admin.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/startup", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const mode = req.query.mode === "quick" ? "quick" : "full";
      const data = await buildLandlordStartupPayload(context, { mode });
      return res.json({ data, role: context.role, mode });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load landlord data.";
      if (message === "Landlord authentication required") {
        return res.status(401).json({ error: message });
      }
      if (
        message.includes("database connection") ||
        message.includes("Database connection") ||
        message.includes("unavailable")
      ) {
        return res.status(503).json({ error: message });
      }
      return next(error);
    }
  });

  app.get("/api/landlord/notifications", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
      if (context.role === "caretaker" && !ownerAlertUserId) {
        return res.status(403).json({
          error: "House manager accounts do not receive owner alerts."
        });
      }

      const limitRaw = Number(req.query.limit ?? 50);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(Math.trunc(limitRaw), 1), 200)
        : 50;
      let notifications = ownerNotificationService.listForUser(ownerAlertUserId, {
        limit
      });
      let unreadCount = ownerNotificationService.countUnreadForUser(ownerAlertUserId);
      if (context.role === "caretaker") {
        notifications = notifications.filter((item) =>
          CARETAKER_VISIBLE_NOTIFICATION_ACTIONS.has(item.action)
        );
        // countUnreadForUser scans this user's full notification history, not just the
        // limit-capped page above, so re-derive it under the same action allow-list rather
        // than reusing the raw count.
        unreadCount = ownerNotificationService
          .listForUser(ownerAlertUserId, { limit: 200 })
          .filter((item) => CARETAKER_VISIBLE_NOTIFICATION_ACTIONS.has(item.action) && !item.read)
          .length;
      }

      return res.json({
        data: {
          notifications,
          unreadCount
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/notifications/read", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
      if (context.role === "caretaker" && !ownerAlertUserId) {
        return res.status(403).json({
          error: "House manager accounts do not receive owner alerts."
        });
      }

      const parsed = ownerNotificationReadSchema.parse(req.body ?? {});
      let notificationIdsToMark = parsed.notificationIds;
      if (context.role === "caretaker") {
        const visibleIds = new Set(
          ownerNotificationService
            .listForUser(ownerAlertUserId, { limit: 200 })
            .filter((item) => CARETAKER_VISIBLE_NOTIFICATION_ACTIONS.has(item.action))
            .map((item) => item.id)
        );
        notificationIdsToMark = notificationIdsToMark
          ? notificationIdsToMark.filter((id) => visibleIds.has(id))
          : [...visibleIds];
      }
      const readCount = ownerNotificationService.markRead(
        ownerAlertUserId,
        notificationIdsToMark
      );

      let notifications = ownerNotificationService.listForUser(ownerAlertUserId, {
        limit: 50
      });
      let unreadCount = ownerNotificationService.countUnreadForUser(ownerAlertUserId);
      if (context.role === "caretaker") {
        notifications = notifications.filter((item) =>
          CARETAKER_VISIBLE_NOTIFICATION_ACTIONS.has(item.action)
        );
        unreadCount = ownerNotificationService
          .listForUser(ownerAlertUserId, { limit: 200 })
          .filter((item) => CARETAKER_VISIBLE_NOTIFICATION_ACTIONS.has(item.action) && !item.read)
          .length;
      }

      return res.json({
        data: {
          readCount,
          notifications,
          unreadCount
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  const listAllBuildingMessageRecipients = async (): Promise<MessageCenterRecipient[]> => {
    const buildings = await store.listBuildings();
    const recipientGroups = await Promise.all(
      buildings.map((building) => listBuildingMessageRecipients(building.id))
    );
    const seenPhones = new Set<string>();
    return recipientGroups.flat().filter((recipient) => {
      if (seenPhones.has(recipient.recipientPhone)) return false;
      seenPhones.add(recipient.recipientPhone);
      return true;
    });
  };

  app.get("/api/landlord/messages", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const limitRaw = Number(req.query.limit ?? 100);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(Math.trunc(limitRaw), 1), 500)
        : 100;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const rulesBuildingId =
        typeof req.query.rulesBuildingId === "string"
          ? req.query.rulesBuildingId
          : buildingId;
      const messageCenter = await buildMessageCenterPayload(context, {
        limit,
        buildingId,
        rulesBuildingId
      });
      if (!messageCenter) {
        return res.status(403).json({ error: "Building access denied" });
      }

      return res.json({ data: messageCenter, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/messages/rules", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const buildingId = String(req.query.buildingId ?? "").trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building ID is required." });
      }

      const automaticRules = await getAutomaticMessageRulesForContext(
        context,
        buildingId
      );
      if (!automaticRules) {
        return res.status(403).json({ error: "Building access denied" });
      }

      return res.json({ data: { automaticRules }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  const createMissedPaymentReceiptDrafts = async (buildingId: string, since: string) => {
    const sinceMs = Date.parse(since);
    const nowMs = Date.now();
    if (!Number.isFinite(sinceMs)) return 0;
    const building = await store.getBuilding(buildingId);
    if (!building) return 0;

    const outbound = outboundMessageService.list({ buildingId, limit: 500 });
    const sentTags = new Set(outbound.filter((item) => item.status === "sent").map((item) => item.tag).filter(Boolean));
    const receiptAlreadySent = (tag: string) => sentTags.has(tag) || [1, 2, 3].some((index) => sentTags.has(`${tag}-${index}`));
    const existingDrafts = messageDraftService.list({ buildingId, limit: 500 });
    const draftTags = new Set(existingDrafts.map((item) => item.tag).filter(Boolean));
    let created = 0;

    const addDraft = async (input: {
      receiptTag: string;
      houseNumber: string;
      paidAt: string;
      title: string;
      body: string;
      recipientUserId?: string;
    }) => {
      const paidAtMs = Date.parse(input.paidAt);
      if (!Number.isFinite(paidAtMs) || paidAtMs < sinceMs || paidAtMs > nowMs || receiptAlreadySent(input.receiptTag) || draftTags.has(input.receiptTag)) return;
      const recipients = await listRoomMessageRecipients(buildingId, input.houseNumber);
      const recipient = recipients[0];
      if (!recipient) return;
      const currentTenancy = await repositoryContext.prisma?.tenancy.findFirst({
        where: {
          buildingId,
          active: true,
          unit: { houseNumber: normalizeHouseNumber(input.houseNumber) }
        },
        select: { userId: true, createdAt: true }
      });
      if (!currentTenancy || paidAtMs < currentTenancy.createdAt.getTime() ||
        (input.recipientUserId && currentTenancy.userId !== input.recipientUserId)) return;
      const composedBody = `${input.title}: ${input.body}`;
      if (composedBody.length > 1000) return;
      messageDraftService.create({
        provider: smsNotificationService.getProvider(),
        source: "system",
        category: "payment_receipt",
        recipientKind: "room",
        recipientUserId: recipient.recipientUserId,
        recipientName: recipient.recipientName,
        recipientPhone: recipient.recipientPhone,
        buildingId,
        buildingName: building.name,
        houseNumber: normalizeHouseNumber(input.houseNumber),
        title: input.title,
        body: input.body,
        tag: input.receiptTag,
        actor: { name: "CAPTYN Housing", role: "system" }
      });
      draftTags.add(input.receiptTag);
      created += 1;
    };

    for (const record of rentLedgerService.exportState().records) {
      if (record.buildingId !== buildingId) continue;
      for (const payment of record.payments ?? []) {
        if (payment.provider === "deposit_credit") continue;
        const receiptTag = `rent-payment-${payment.providerReference}`;
        const rentAmountKsh = Math.max(0, Math.round(Number(payment.rentAmountKsh ?? payment.amountKsh)));
        const depositAmountKsh = Math.max(0, Math.round(Number(payment.depositAmountKsh ?? 0)));
        const provider = payment.provider.toUpperCase() === "MPESA" ? "M-PESA" : payment.provider.toUpperCase();
        const reference = payment.providerReference ? ` Ref ${payment.providerReference}.` : "";
        await addDraft({
          receiptTag,
          houseNumber: payment.houseNumber,
          paidAt: payment.paidAt,
          title: "Rent payment receipt",
          body: `${provider} KSh ${Math.round(Number(payment.amountKsh)).toLocaleString("en-US")} received. Rent KSh ${rentAmountKsh.toLocaleString("en-US")}; deposit KSh ${depositAmountKsh.toLocaleString("en-US")}.${reference}`,
          recipientUserId: payment.tenantUserId
        });
      }
    }

    const utilityPayments = new Map<string, UtilityBillingPersistedState["bills"][number]["payments"][number]>();
    for (const bill of utilityBillingService.exportState().bills) {
      if (bill.buildingId !== buildingId) continue;
      for (const payment of bill.payments ?? []) {
        if (payment.provider === "deposit_credit") continue;
        utilityPayments.set(payment.id, payment);
      }
    }
    for (const payment of utilityPayments.values()) {
      const receiptTag = `utility-payment-${payment.utilityType}-${payment.id}`;
      const provider = payment.provider.toUpperCase() === "MPESA" ? "M-PESA" : payment.provider.toUpperCase();
      const reference = payment.providerReference ? ` Ref ${payment.providerReference}.` : "";
      const month = /^\d{4}-\d{2}$/.test(String(payment.billingMonth ?? ""))
        ? `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(payment.billingMonth!.slice(5, 7)) - 1]} ${payment.billingMonth!.slice(0, 4)}`
        : "your";
      await addDraft({
        receiptTag,
        houseNumber: payment.houseNumber,
        paidAt: payment.paidAt,
        title: `${payment.utilityType === "water" ? "Water" : "Electricity"} payment receipt`,
        body: `${provider} KSh ${Math.round(Number(payment.amountKsh)).toLocaleString("en-US")} received for ${month} ${payment.utilityType} bill.${reference}`
      });
    }

    if (created > 0) {
      await appStateService?.queueSetJson(MESSAGE_DRAFTS_STATE_KEY, messageDraftService.exportState());
    }
    return created;
  };

  app.patch("/api/landlord/messages/rules", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const parsed = landlordAutomaticMessageRulesUpdateSchema.parse(req.body ?? {});
      const hasAccess = await canManageBuildingFromLandlordContext(
        context,
        parsed.buildingId
      );
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const previous = automaticMessageRuleService.getForBuilding(parsed.buildingId);
      const updated = automaticMessageRuleService.updateForBuilding(
        parsed.buildingId,
        {
          automaticSmsEnabled: parsed.automaticSmsEnabled,
          paymentReceiptsEnabled: parsed.paymentReceiptsEnabled,
          rentRemindersEnabled: parsed.rentRemindersEnabled,
          utilityRemindersEnabled: parsed.utilityRemindersEnabled,
          overdueNoticesEnabled: parsed.overdueNoticesEnabled,
          lateFeeNoticesEnabled: parsed.lateFeeNoticesEnabled,
          meterReadingReceiptsEnabled: parsed.meterReadingReceiptsEnabled
        }
      );
      let draftedPaymentReceipts = 0;
      const receiptsJustEnabled = parsed.automaticSmsEnabled === true && parsed.paymentReceiptsEnabled === true &&
        !(previous.automaticSmsEnabled && previous.paymentReceiptsEnabled);
      if (receiptsJustEnabled) {
        const boundedSince = Date.now() - 30 * 24 * 60 * 60 * 1000;
        try {
          draftedPaymentReceipts = await createMissedPaymentReceiptDrafts(parsed.buildingId, new Date(boundedSince).toISOString());
        } catch (error) {
          console.error("Failed to draft missed payment receipts", { buildingId: parsed.buildingId, error });
        }
      }
      const automaticRules = await getAutomaticMessageRulesForContext(
        context,
        parsed.buildingId
      );

      return res.json({
        data: {
          automaticRules: automaticRules ?? mapAutomaticMessageRulesForClient(updated),
          draftedPaymentReceipts
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/messages/drafts", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const parsed = landlordMessageSendSchema.parse(req.body ?? {});
      if (parsed.recipientScope !== "room") {
        return res.status(400).json({ error: "Save drafts for one house at a time." });
      }
      const buildingId = String(parsed.buildingId ?? "").trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const houseNumber = normalizeHouseNumber(String(parsed.houseNumber ?? ""));
      const recipients = await listRoomMessageRecipients(building.id, houseNumber);
      if (recipients.length === 0) {
        return res.status(404).json({ error: "No active resident phone number was found for this house." });
      }
      const body = parsed.message.trim();
      const title = parsed.title?.trim() || undefined;
      const composedBody = title ? `${title}: ${body}` : body;
      if (composedBody.length > 1000) return res.status(400).json({ error: "Title and message must fit within 1000 characters." });
      const recipient = recipients[0];
      const draft = messageDraftService.create({
        provider: smsNotificationService.getProvider(), source: "manual", category: "general",
        recipientKind: "room", recipientUserId: recipient.recipientUserId,
        recipientName: recipient.recipientName, recipientPhone: recipient.recipientPhone,
        buildingId: building.id, buildingName: building.name, houseNumber,
        title, body, actor: actorFromLandlordContext(context)
      });
      await appStateService?.queueSetJson(MESSAGE_DRAFTS_STATE_KEY, messageDraftService.exportState());
      const messageCenter = await buildMessageCenterPayload(context, { limit: 100 });
      return res.status(201).json({ data: { draft: mapOutboundMessageForClient(draft), messageCenter }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/landlord/messages/drafts/:draftId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const existing = messageDraftService.get(req.params.draftId ?? "");
      if (!existing) return res.status(404).json({ error: "Message draft not found." });
      if (!existing.buildingId || !(await canManageBuildingFromLandlordContext(context, existing.buildingId))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const parsed = landlordMessageDraftUpdateSchema.parse(req.body ?? {});
      const title = parsed.title?.trim() || undefined;
      if ((title ? `${title}: ${parsed.message}` : parsed.message).length > 1000) {
        return res.status(400).json({ error: "Title and message must fit within 1000 characters." });
      }
      const draft = messageDraftService.update(existing.id, { title, body: parsed.message });
      if (!draft) return res.status(404).json({ error: "Message draft not found." });
      await appStateService?.queueSetJson(MESSAGE_DRAFTS_STATE_KEY, messageDraftService.exportState());
      return res.json({ data: { draft: mapOutboundMessageForClient(draft) }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/messages/drafts/:draftId/send", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (!smsNotificationService.isEnabled()) return res.status(503).json({ error: "SMS is not set up yet." });
      const draft = messageDraftService.get(req.params.draftId ?? "");
      if (!draft) return res.status(404).json({ error: "Message draft not found." });
      if (await smsHeldForContext(context, draft.buildingId || undefined)) {
        return res.status(403).json({ error: smsHeldMessage });
      }
      if (!draft.buildingId || !(await canManageBuildingFromLandlordContext(context, draft.buildingId))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const content = req.body && Object.keys(req.body).length
        ? landlordMessageDraftUpdateSchema.parse(req.body)
        : { title: draft.title, message: draft.body };
      const title = content.title?.trim() || undefined;
      const text = content.message.trim();
      const messageBody = title ? `${title}: ${text}` : text;
      if (messageBody.length > 1000) return res.status(400).json({ error: "Title and message must fit within 1000 characters." });
      if (draft.recipientKind !== "room" || !draft.houseNumber) {
        return res.status(400).json({ error: "This draft is not addressed to a single house." });
      }
      const recipients = await listRoomMessageRecipients(draft.buildingId, draft.houseNumber);
      const recipient = recipients[0];
      if (!recipient) return res.status(404).json({ error: "No active resident phone number was found for this house. The draft is still saved." });
      if (draft.recipientUserId && recipient.recipientUserId !== draft.recipientUserId) {
        return res.status(409).json({ error: "The resident in this house has changed since this draft was created. Review the recipient before sending." });
      }
      const actor = actorFromLandlordContext(context);
      let failedCount = 0;
      for (const [index, target] of recipients.entries()) {
        const tag = draft.tag ? `${draft.tag}-${index + 1}` : `manual-draft-${draft.id}-${index + 1}`;
        try {
          await smsNotificationService.send({ to: target.recipientPhone, message: messageBody, tag });
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(), source: "manual", category: draft.category,
            status: "sent", recipientKind: "room", recipientUserId: target.recipientUserId,
            recipientName: target.recipientName, recipientPhone: target.recipientPhone,
            buildingId: draft.buildingId, buildingName: target.buildingName ?? draft.buildingName,
            houseNumber: draft.houseNumber, title, body: messageBody, tag, actor
          });
        } catch (error) {
          failedCount += 1;
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(), source: "manual", category: draft.category,
            status: "failed", recipientKind: "room", recipientUserId: target.recipientUserId,
            recipientName: target.recipientName, recipientPhone: target.recipientPhone,
            buildingId: draft.buildingId, buildingName: target.buildingName ?? draft.buildingName,
            houseNumber: draft.houseNumber, title, body: messageBody, tag, actor,
            error: error instanceof Error ? error.message : "SMS delivery failed."
          });
        }
      }
      if (failedCount > 0) {
        return res.status(502).json({ error: "SMS failed. The draft remains saved so you can edit or retry it." });
      }
      messageDraftService.remove(draft.id);
      await appStateService?.queueSetJson(MESSAGE_DRAFTS_STATE_KEY, messageDraftService.exportState());
      const messageCenter = await buildMessageCenterPayload(context, { limit: 100 });
      return res.json({ data: { sentCount: recipients.length, failedCount: 0, messageCenter }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/messages/send", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!smsNotificationService.isEnabled()) {
        return res.status(503).json({
          error: "SMS is not configured on this server."
        });
      }

      const parsed = landlordMessageSendSchema.parse(req.body ?? {});
      if (
        parsed.recipientScope === "all_buildings" &&
        context.role !== "admin" && context.role !== "root_admin"
      ) {
        return res.status(403).json({ error: "Only housing admins can message residents across all buildings." });
      }
      if (context.role === "caretaker" && parsed.recipientScope === "phone") {
        return res.status(403).json({
          error: "House manager accounts can send messages only to assigned houses or buildings."
        });
      }

      const buildingId = String(parsed.buildingId ?? "").trim();
      if (buildingId) {
        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
      }
      if (await smsHeldForContext(context, buildingId || undefined)) {
        return res.status(403).json({ error: smsHeldMessage });
      }

      let recipients: MessageCenterRecipient[] = [];
      if (parsed.recipientScope === "phone") {
        const submittedPhones = parsed.phoneNumbers?.length
          ? parsed.phoneNumbers
          : parsed.phoneNumber ? [parsed.phoneNumber] : [];
        const uniquePhones = [...new Set(submittedPhones.map(normalizeKenyaPhone).filter(Boolean))];
        recipients = uniquePhones.map((recipientPhone) => ({
          recipientKind: "phone" as const,
          recipientPhone
        }));
      } else if (parsed.recipientScope === "room") {
        recipients = await listRoomMessageRecipients(
          buildingId,
          parsed.houseNumber ?? ""
        );
      } else if (parsed.recipientScope === "building") {
        recipients = await listBuildingMessageRecipients(buildingId);
      } else {
        recipients = await listAllBuildingMessageRecipients();
      }

      if (recipients.length === 0) {
        return res.status(404).json({
          error:
            parsed.recipientScope === "all_buildings"
              ? `No active resident phone numbers were found across ${BRAND_NAME}.`
              : parsed.recipientScope === "building"
                ? "No active resident phone numbers were found for this building."
                : "No active resident phone number was found for this house."
        });
      }

      const actor = actorFromLandlordContext(context);
      const provider = smsNotificationService.getProvider();
      const messageTitle = String(parsed.title ?? "").trim();
      const messageBody = messageTitle
        ? `${messageTitle}: ${parsed.message}`
        : parsed.message;
      const sentRecords: OutboundMessageRecord[] = [];
      const failedRecords: OutboundMessageRecord[] = [];
      const tagBase = `manual-${Date.now()}`;

      for (const [index, recipient] of recipients.entries()) {
        const tag = `${tagBase}-${index + 1}`;
        try {
          await smsNotificationService.send({
            to: recipient.recipientPhone,
            message: messageBody,
            tag
          });
          sentRecords.push(
            outboundMessageService.record({
              provider,
              source: "manual",
              category: "general",
              status: "sent",
              recipientKind: recipient.recipientKind,
              recipientUserId: recipient.recipientUserId,
              recipientName: recipient.recipientName,
              recipientPhone: recipient.recipientPhone,
              buildingId: recipient.buildingId,
              buildingName: recipient.buildingName,
              houseNumber: recipient.houseNumber,
              title: messageTitle || undefined,
              body: messageBody,
              tag,
              actor
            })
          );
        } catch (error) {
          failedRecords.push(
            outboundMessageService.record({
              provider,
              source: "manual",
              category: "general",
              status: "failed",
              recipientKind: recipient.recipientKind,
              recipientUserId: recipient.recipientUserId,
              recipientName: recipient.recipientName,
              recipientPhone: recipient.recipientPhone,
              buildingId: recipient.buildingId,
              buildingName: recipient.buildingName,
              houseNumber: recipient.houseNumber,
              title: messageTitle || undefined,
              body: messageBody,
              tag,
              actor,
              error: error instanceof Error ? error.message : "SMS delivery failed."
            })
          );
        }
      }

      const messageCenter = await buildMessageCenterPayload(context, {
        limit: 100,
        rulesBuildingId: buildingId
      });
      return res.json({
        data: {
          sentCount: sentRecords.length,
          failedCount: failedRecords.length,
          attemptedCount: recipients.length,
          messages: [...sentRecords, ...failedRecords].map(mapOutboundMessageForClient),
          messageCenter
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/push/config", async (req, res) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) {
      return;
    }

    const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
    if (!ownerAlertUserId) {
      return res.json({
        data: {
          enabled: false,
          publicKey: null,
          scope: "/",
          startUrl: "/landlord"
        },
        role: context.role
      });
    }

    return res.json({
      data: {
        enabled: pushNotificationService.isEnabled(),
        publicKey: pushNotificationService.getPublicKey(),
        scope: "/",
        startUrl: "/landlord"
      },
      role: context.role
    });
  });

  app.post("/api/landlord/push-subscriptions", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
      if (!ownerAlertUserId) {
        return res.status(403).json({
          error: "House manager accounts do not receive owner browser alerts."
        });
      }
      if (!pushNotificationService.isEnabled()) {
        return res.status(503).json({
          error: "Browser push notifications are not configured on this server."
        });
      }

      const parsed = residentPushSubscriptionSchema.parse(req.body);
      const record = pushNotificationService.upsertLandlordSubscription(
        { userId: ownerAlertUserId },
        parsed,
        req.get("user-agent")
      );

      return res.status(201).json({
        data: {
          endpoint: record.endpoint,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/landlord/push-subscriptions", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const ownerAlertUserId = ownerAlertUserIdForLandlordContext(context);
      if (!ownerAlertUserId) {
        return res.status(403).json({
          error: "House manager accounts do not receive owner browser alerts."
        });
      }

      const parsed = deleteResidentPushSubscriptionSchema.parse(req.body);
      const removed = pushNotificationService.removeSubscription(parsed.endpoint);
      return res.json({ data: { removed }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/staff", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!isOwnerAccessRole(context.role)) {
        return res.status(403).json({
          error: "Landlord access is required to manage staff accounts."
        });
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const data = await userAccountService.listOwnerStaffUsers(context.userId);
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/staff", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!isOwnerAccessRole(context.role)) {
        return res.status(403).json({
          error: "Landlord access is required to manage staff accounts."
        });
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const parsed = ownerStaffCreateSchema.parse(req.body ?? {});
      try {
        const staff = await userAccountService.createOwnerStaffUser(parsed, context.userId ?? "");
        const data = await userAccountService.listOwnerStaffUsers(context.userId);
        return res.status(201).json({
          data: {
            staff,
            ownerStaff: data
          },
          role: context.role
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to create staff account.";
        if (message === "OWNER_STAFF_BUILDING_ACCESS_DENIED") {
          return res.status(403).json({ error: "Staff can only be assigned to your buildings." });
        }
        if (message === "OWNER_STAFF_BUILDINGS_REQUIRED") {
          return res.status(400).json({ error: "Select at least one building for this staff account." });
        }
        if (message === "OWNER_STAFF_LIMIT_REACHED") {
          return res.status(409).json({
            error: `Staff limit reached. This dedicated app allows ${OWNER_STAFF_LIMIT} active staff accounts.`
          });
        }
        if (message === "EMAIL_ALREADY_EXISTS") {
          return res.status(409).json({ error: "Email is already registered." });
        }
        if (message === "PHONE_ALREADY_EXISTS") {
          return res.status(409).json({ error: "Phone number is already registered." });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/landlord/staff/:userId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!isOwnerAccessRole(context.role)) {
        return res.status(403).json({
          error: "Landlord access is required to manage staff accounts."
        });
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const userId = req.params.userId?.trim();
      if (!userId) {
        return res.status(400).json({ error: "Staff user id is required." });
      }

      const parsed = ownerStaffDisableSchema.parse(req.body ?? {});
      try {
        const staff = await userAccountService.disableOwnerStaffUser(userId, {
          ...parsed,
          actorUserId: context.userId,
          ownerUserId: context.userId
        });
        const data = await userAccountService.listOwnerStaffUsers(context.userId);
        return res.json({
          data: {
            staff,
            ownerStaff: data
          },
          role: context.role
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to disable staff account.";
        if (message === "OWNER_STAFF_USER_NOT_FOUND") {
          return res.status(404).json({ error: "Staff account not found." });
        }
        if (message === "OWNER_STAFF_CONFIRMATION_MISMATCH") {
          return res.status(400).json({
            error: "Confirmation user id does not match the selected account."
          });
        }
        if (message === "OWNER_STAFF_SELF_DISABLE_DENIED") {
          return res.status(409).json({
            error: "You cannot disable your own staff account while signed in."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  // First-run building setup. Only the owner account runs it.
  const resolveSetupOwner = async (req: express.Request, res: express.Response) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) return null;
    if (context.role !== "landlord" || !context.userSession) {
      res.status(403).json({ error: "Only the building owner can set up a building." });
      return null;
    }
    if (!buildingConfigurationService) {
      res.status(503).json({ error: "Building setup needs the database." });
      return null;
    }
    return { context, configurations: buildingConfigurationService };
  };

  app.get("/api/landlord/setup", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role !== "landlord" || !context.userSession || !buildingConfigurationService) {
        return res.json({ data: { needed: false } });
      }
      const buildings = await listVisibleBuildingsForLandlordContext(context);
      const configs = await buildingConfigurationService.listForBuildings(buildings.map((item) => item.id));
      const inSetup = configs.find((item) => isBuildingSetupInProgress(item.metadata));
      const building = inSetup ? buildings.find((item) => item.id === inSetup.buildingId) : undefined;
      const smsHeld = isSmsHeldUser(context.userSession.userId);
      if (!building || !inSetup) {
        // Only accounts made through sign-up start in setup with no building.
        const signedUp = landlordSignups.has(context.userSession.userId);
        return res.json({
          data: { needed: signedUp && buildings.length === 0, owner: true, building: null, smsHeld }
        });
      }
      return res.json({
        data: {
          needed: true,
          owner: true,
          smsHeld,
          step: readBuildingSetup(inSetup.metadata)?.step ?? "charges",
          building: {
            id: building.id,
            name: building.name,
            address: building.address,
            county: building.county,
            houseNumbers: building.houseNumbers ?? []
          },
          configuration: inSetup,
          paymentInstructions: paymentInstructionService.getForBuilding(building.id),
          messageRules: automaticMessageRuleService.getForBuilding(building.id),
          leaseDocument: await getBuildingLeaseDocument(building.id)
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/setup/buildings", async (req, res, next) => {
    try {
      const owner = await resolveSetupOwner(req, res);
      if (!owner) return;
      const parsed = landlordSetupBuildingSchema.parse(req.body ?? {});
      const houseNumbers = [...new Set(parsed.houseNumbers.map((item) => normalizeHouseNumber(item)))].filter(Boolean);
      if (houseNumbers.length === 0) {
        return res.status(400).json({ error: "Add at least one house." });
      }
      const building = await store.createBuilding(
        {
          name: parsed.name,
          address: parsed.address,
          county: parsed.county,
          cctvStatus: "none",
          houseNumbers,
          media: { imageUrls: [], videoUrls: [] }
        },
        { landlordUserId: owner.context.userSession!.userId }
      );
      await owner.configurations.ensureDefaultsForBuildings([building]);
      await owner.configurations.updateSetup(
        building.id,
        { step: "charges" },
        { role: owner.context.role, userId: owner.context.userId }
      );
      await syncDerivedBuildingConfigurationState();
      logHousingEvent("building.setup_started", { buildingId: building.id, houses: houseNumbers.length });
      return res.status(201).json({
        data: {
          id: building.id,
          name: building.name,
          address: building.address,
          county: building.county,
          houseNumbers: building.houseNumbers ?? houseNumbers
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/landlord/buildings/:buildingId/setup", async (req, res, next) => {
    try {
      const owner = await resolveSetupOwner(req, res);
      if (!owner) return;
      const buildingId = String(req.params.buildingId ?? "").trim();
      if (!buildingId || !(await canManageBuildingFromLandlordContext(owner.context, buildingId))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const parsed = landlordSetupProgressSchema.parse(req.body ?? {});
      const data = await owner.configurations.updateSetup(buildingId, parsed, {
        role: owner.context.role,
        userId: owner.context.userId
      });
      await syncDerivedBuildingConfigurationState();
      if (parsed.complete) logHousingEvent("building.setup_completed", { buildingId });
      return res.json({ data: readBuildingSetup(data.metadata) });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/buildings", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const data = await listLandlordBuildingSummaries(context);
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch("/api/landlord/buildings/:buildingId/media", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "Caretaker accounts cannot update building profile photos."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building id is required" });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(
        context,
        buildingId
      );
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const parsed = buildingMediaUpdateSchema.parse(req.body ?? {});
      const updated = await store.updateBuildingMedia(buildingId, parsed);
      if (!updated) {
        return res.status(404).json({ error: "Building not found" });
      }

      return res.json({ data: updated, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch("/api/landlord/buildings/:buildingId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "Caretaker accounts cannot edit buildings." });
      }
      const buildingId = req.params.buildingId?.trim() ?? "";
      if (!(await canManageBuildingFromLandlordContext(context, buildingId))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const parsed = buildingDetailsUpdateSchema.parse(req.body ?? {});
      const updated = await store.updateBuildingDetails(buildingId, parsed);
      if (!updated) {
        return res.status(404).json({ error: "Building not found" });
      }
      logHousingEvent("building.details_updated", { buildingId, fields: Object.keys(parsed) });
      return res.json({ data: updated, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/payment-access-controls", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const queryBuildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId.trim() : "";
      const requestedBuildingId = queryBuildingId || undefined;

      let visibleBuildings = await listVisibleBuildingsForLandlordContext(context);

      if (requestedBuildingId) {
        visibleBuildings = visibleBuildings.filter(
          (item) => item.id === requestedBuildingId
        );
      }

      const data = await listPaymentAccessRowsForBuildings(visibleBuildings);

      return res.json({
        data,
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/payment-profiles", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const queryBuildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId.trim() : "";
      const requestedBuildingId = queryBuildingId || undefined;

      let visibleBuildings = await listVisibleBuildingsForLandlordContext(context);

      if (requestedBuildingId) {
        visibleBuildings = visibleBuildings.filter(
          (item) => item.id === requestedBuildingId
        );
      }

      const profiles = (await isSignupManagedContext(context))
        ? []
        : paymentProfileService.listProfiles("/api/payments/mpesa/rent-callback");
      const assignments = paymentProfileService
        .listAssignments(
          visibleBuildings.map((building) => building.id),
          "/api/payments/mpesa/rent-callback"
        )
        .map((item) => ({
          ...item,
          buildingName:
            visibleBuildings.find((building) => building.id === item.buildingId)?.name ??
            item.buildingId
        }));

      return res.json({
        data: {
          profiles,
          assignments
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/payment-instructions", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const queryBuildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId.trim() : "";
      const requestedBuildingId = queryBuildingId || undefined;

      let visibleBuildings = await listVisibleBuildingsForLandlordContext(context);

      if (requestedBuildingId) {
        visibleBuildings = visibleBuildings.filter(
          (item) => item.id === requestedBuildingId
        );
      }

      const data = visibleBuildings.map((building) =>
        buildBuildingPaymentInstructionPayload({
          buildingId: building.id,
          buildingName: building.name
        })
      );

      return res.json({
        data,
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get(
    "/api/landlord/buildings/:buildingId/configuration",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!buildingConfigurationService) {
          return res.status(503).json({
            error: "Building configuration requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        await buildingConfigurationService.ensureDefaultsForBuildings([building]);
        const data = await buildingConfigurationService.getForBuilding(building.id);
        if (!data) {
          return res.status(404).json({ error: "Building configuration not found" });
        }

        return res.json({
          data: {
            ...data,
            buildingName: building.name
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  // The building's lease PDF, shown to tenants with their agreement.
  const getBuildingLeaseDocument = async (buildingId: string) => {
    if (!buildingConfigurationService) {
      return null;
    }
    const configuration = await buildingConfigurationService.getForBuilding(buildingId);
    return readLeaseDocument(configuration?.agreementPolicy);
  };

  const resolveLeaseDocumentBuilding = async (req: express.Request, res: express.Response) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) {
      return null;
    }
    if (context.role === "caretaker") {
      res.status(403).json({ error: "Caretaker accounts cannot change the lease." });
      return null;
    }
    if (!buildingConfigurationService) {
      res.status(503).json({ error: "Building configuration requires database connection." });
      return null;
    }
    const building = await store.getBuilding(req.params.buildingId?.trim() ?? "");
    if (!building) {
      res.status(404).json({ error: "Building not found" });
      return null;
    }
    if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
      res.status(403).json({ error: "Building access denied" });
      return null;
    }
    await buildingConfigurationService.ensureDefaultsForBuildings([building]);
    return { context, building, configurations: buildingConfigurationService };
  };

  app.put("/api/landlord/buildings/:buildingId/lease-document", async (req, res, next) => {
    try {
      if (Number(req.headers["content-length"] ?? 0) > LEASE_DOCUMENT_MAX_BYTES + 64 * 1024) {
        return res.status(413).json({ error: "The lease must be 15 MB or smaller." });
      }
      const resolved = await resolveLeaseDocumentBuilding(req, res);
      if (!resolved) {
        return;
      }
      const { context, building, configurations } = resolved;
      const formData = await parseMultipartFormData(req);
      const fileEntry = formData.get("file");
      if (!isMultipartFileLike(fileEntry)) {
        return res.status(400).json({ error: "Choose the lease PDF." });
      }
      const buffer = Buffer.from(await fileEntry.arrayBuffer());
      if (buffer.byteLength === 0) {
        return res.status(400).json({ error: "The file is empty." });
      }
      if (buffer.byteLength > LEASE_DOCUMENT_MAX_BYTES) {
        return res.status(413).json({ error: "The lease must be 15 MB or smaller." });
      }
      if (!looksLikePdf(buffer)) {
        return res.status(400).json({ error: "The lease must be a PDF." });
      }

      const folder = ["leases", normalizeUploadFolderSegment(building.id, "building")];
      const filename = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.pdf`;
      await mkdir(path.join(uploadsDir, ...folder), { recursive: true });
      await writeFile(path.join(uploadsDir, ...folder, filename), buffer);

      const documentUrl = `/${path.posix.join("uploads", ...folder, filename)}`;
      const data = await configurations.setLeaseDocument(
        building.id,
        {
          documentUrl,
          documentFileName: leaseDocumentFileName(fileEntry.name),
          uploadedAt: new Date().toISOString(),
          uploadedByUserId: context.userId ?? null,
          uploadedByName: null
        },
        { role: context.role, userId: context.userId }
      );
      logHousingEvent("lease_document.uploaded", {
        buildingId: building.id,
        documentUrl,
        sizeBytes: buffer.byteLength
      });
      return res.json({ data: { ...data, buildingName: building.name }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/landlord/buildings/:buildingId/lease-document", async (req, res, next) => {
    try {
      const resolved = await resolveLeaseDocumentBuilding(req, res);
      if (!resolved) {
        return;
      }
      const { context, building, configurations } = resolved;
      const data = await configurations.setLeaseDocument(building.id, null, {
        role: context.role,
        userId: context.userId
      });
      logHousingEvent("lease_document.removed", { buildingId: building.id });
      return res.json({ data: { ...data, buildingName: building.name }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch(
    "/api/landlord/buildings/:buildingId/configuration",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot change building configuration."
          });
        }

        if (!buildingConfigurationService) {
          return res.status(503).json({
            error: "Building configuration requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordBuildingConfigurationUpdateSchema.parse(req.body ?? {});
        const data = await buildingConfigurationService.updateForBuilding(
          building.id,
          {
            rentEnabled: parsed.rentEnabled,
            waterEnabled: parsed.waterEnabled,
            electricityEnabled: parsed.electricityEnabled,
            wifiEnabled: parsed.wifiEnabled,
            tenantApplicationsEnabled: parsed.tenantApplicationsEnabled,
            tenantAgreementsEnabled: parsed.tenantAgreementsEnabled,
            incidentsEnabled: parsed.incidentsEnabled,
            maintenanceEnabled: parsed.maintenanceEnabled,
            caretakerEnabled: parsed.caretakerEnabled,
            expenditureTrackingEnabled: parsed.expenditureTrackingEnabled,
            utilityBillingMode: parsed.utilityBillingMode,
            defaultWaterRatePerUnitKsh: parsed.defaultWaterRatePerUnitKsh,
            defaultElectricityRatePerUnitKsh: parsed.defaultElectricityRatePerUnitKsh,
            defaultWaterFixedChargeKsh: parsed.defaultWaterFixedChargeKsh,
            defaultElectricityFixedChargeKsh: parsed.defaultElectricityFixedChargeKsh,
            defaultCombinedUtilityChargeKsh: parsed.defaultCombinedUtilityChargeKsh,
            defaultMonthlyRentKsh: parsed.defaultMonthlyRentKsh,
            defaultRentDueDay: parsed.defaultRentDueDay,
            meterReadingDay: parsed.meterReadingDay,
            includedWaterUnits: parsed.includedWaterUnits,
            includedElectricityUnits: parsed.includedElectricityUnits,
            utilityBalanceVisibleDays: parsed.utilityBalanceVisibleDays,
            rentGraceDays: parsed.rentGraceDays,
            rentPaymentWindowDays: parsed.rentPaymentWindowDays,
            lateRentPenaltyEnabled: parsed.lateRentPenaltyEnabled,
            lateRentPenaltyAmountKsh: parsed.lateRentPenaltyAmountKsh,
            allowManualRentPosting: parsed.allowManualRentPosting,
            allowManualUtilityPosting: parsed.allowManualUtilityPosting,
            wifiAccessMode: parsed.wifiAccessMode,
            note: parsed.note
          },
          {
            role: context.role,
            userId: context.userId
          }
        );

        paymentAccessService.updateForBuilding(
          building.id,
          {
            rentEnabled: data.rentEnabled,
            waterEnabled: data.waterEnabled,
            electricityEnabled: data.electricityEnabled,
            note: data.note
          },
          {
            role: context.role,
            userId: context.userId
          }
        );
        await syncDerivedBuildingConfigurationState();

        return res.json({
          data: {
            ...data,
            buildingName: building.name
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get("/api/landlord/caretaker-access-requests", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!repositoryContext.prisma) {
        return res.status(503).json({
          error: "Caretaker access management requires database connection."
        });
      }

      const status = parseCaretakerAccessRequestStatus(req.query.status);
      const requestedBuildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId.trim() : "";
      const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);

      if (requestedBuildingId && visibleIds && !visibleIds.has(requestedBuildingId)) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const requests = listCaretakerAccessRequests({
        buildingId: requestedBuildingId || undefined,
        status
      }).filter((item) => !visibleIds || visibleIds.has(item.buildingId));

      if (requests.length === 0) {
        return res.json({ data: [], role: context.role });
      }

      const users = await repositoryContext.prisma.housingUser.findMany({
        where: {
          id: { in: [...new Set(requests.map((item) => item.userId))] }
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          status: true
        }
      });
      const userById = new Map(users.map((item) => [item.id, item]));

      return res.json({
        data: requests.map((item) =>
          mapCaretakerAccessRequestWithUser(item, userById.get(item.userId) ?? null)
        ),
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.patch(
    "/api/landlord/caretaker-access-requests/:requestId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot review house manager requests."
          });
        }

        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "Caretaker access management requires database connection."
          });
        }

        const requestId = String(req.params.requestId || "").trim();
        const existing = requestId ? caretakerAccessRequests.get(requestId) : null;
        if (!existing) {
          return res.status(404).json({ error: "House manager request not found" });
        }

        if (existing.status !== "pending") {
          return res.status(409).json({
            error: "House manager request has already been reviewed."
          });
        }

        const building = await store.getBuilding(existing.buildingId);
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const canApproveCaretaker =
          context.role === "admin" ||
          context.role === "root_admin" ||
          isOwnerStaffUserRole(context.role);
        if (!canApproveCaretaker) {
          return res.status(403).json({
            error: "Only landlord or staff accounts can review house manager requests."
          });
        }

        const parsed = reviewCaretakerAccessRequestSchema.parse(req.body ?? {});
        if (parsed.action === "approve" && rejectIfModuleOff(res, building.id, "caretaker")) return;
        const targetUser = await repositoryContext.prisma.housingUser.findUnique({
          where: { id: existing.userId },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            status: true
          }
        });
        if (!targetUser) {
          return res.status(404).json({ error: "Requested account not found" });
        }

        if (parsed.action === "approve") {
          try {
            await approveCaretakerUserForBuilding({
              building,
              targetUser,
              verificationHouseNumber: existing.houseNumber,
              approvedByRole: context.role,
              approvedByUserId: context.userId,
              note: parsed.note ?? existing.note
            });
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Unable to approve house manager request.";
            if (message === "CARETAKER_TARGET_NOT_ACTIVE") {
              return res.status(409).json({
                error: "Only active users can be assigned as house manager."
              });
            }
            if (message === "CARETAKER_TARGET_ROLE_CONFLICT") {
              return res.status(409).json({
                error: "Admin/root accounts do not require house manager assignment."
              });
            }
            return res.status(409).json({ error: message });
          }
        }

        const reviewed = reviewCaretakerAccessRequest({
          requestId: existing.id,
          status: parsed.action === "approve" ? "approved" : "rejected",
          reviewedByRole: context.role,
          reviewedByUserId: context.userId,
          reviewerNote: parsed.note
        });

        return res.json({
          data: mapCaretakerAccessRequestWithUser(reviewed ?? existing, targetUser),
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/caretakers",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "Caretaker access management requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const records = listCaretakerRecordsForBuilding(building.id);
        if (records.length === 0) {
          return res.json({ data: [], role: context.role });
        }

        const users = await repositoryContext.prisma.housingUser.findMany({
          where: {
            id: { in: records.map((item) => item.userId) }
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            status: true
          }
        });
        const userById = new Map(users.map((item) => [item.id, item]));

        const data = records.map((item) => ({
          ...item,
          user: userById.get(item.userId) ?? null
        }));
        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/buildings/:buildingId/caretakers",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot approve other caretakers."
          });
        }

        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "Caretaker access management requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (rejectIfModuleOff(res, building.id, "caretaker")) return;

        const canApproveCaretaker =
          context.role === "admin" ||
          context.role === "root_admin" ||
          isOwnerStaffUserRole(context.role);
        if (!canApproveCaretaker) {
          return res.status(403).json({
            error: "Only landlord or staff accounts can approve house managers."
          });
        }

        const parsed = landlordAssignCaretakerSchema.parse(req.body ?? {});
        const identifier = parsed.identifier.trim();
        const verificationHouseNumber = normalizeHouseNumber(parsed.houseNumber);
        const allowedHouseSet = new Set(
          (building.houseNumbers ?? [])
            .map((item) => normalizeHouseNumber(item))
            .filter(Boolean)
        );
        const hasConfiguredHouse =
          allowedHouseSet.has(verificationHouseNumber) ||
          Boolean(
            await repositoryContext.prisma.houseUnit.findFirst({
              where: {
                buildingId: building.id,
                houseNumber: verificationHouseNumber,
                isActive: true
              },
              select: { id: true }
            })
          );
        if (!hasConfiguredHouse) {
          return res.status(404).json({
            error: `House ${verificationHouseNumber} is not registered in ${building.id}.`
          });
        }

        const email =
          identifier.includes("@") && identifier.includes(".")
            ? identifier.toLowerCase()
            : undefined;
        const phone =
          identifier.startsWith("+") ||
          identifier.startsWith("0") ||
          identifier.startsWith("254")
          ? normalizeKenyaPhone(identifier)
          : undefined;

        let targetUser = await repositoryContext.prisma.housingUser.findFirst({
          where: {
            OR: [
              { id: identifier },
              ...(email ? [{ email }] : []),
              ...(phone ? [{ phone }] : [])
            ]
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            status: true
          }
        });

        if (!targetUser) {
          if (phone && userAccountService) {
            const phoneDigits = phone.replace(/\D/g, "");
            const caretakerEmail = `caretaker.${phoneDigits || "user"}.${randomUUID().slice(0, 8)}@caretaker.${INTERNAL_EMAIL_DOMAIN}`;
            const bootstrapPassword = `${randomUUID()}${randomUUID()}`;

            try {
              await userAccountService.register({
                fullName: `Caretaker ${verificationHouseNumber}`,
                email: caretakerEmail,
                phoneNumber: phone,
                password: bootstrapPassword
              });
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : "Unable to create caretaker account.";
              if (message !== "PHONE_ALREADY_EXISTS") {
                throw error;
              }
            }

            targetUser = await repositoryContext.prisma.housingUser.findUnique({
              where: { phone },
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                role: true,
                status: true
              }
            });
          }
        }

        if (!targetUser) {
          return res.status(404).json({
            error:
              "User not found. Use exact phone (+254...) or email. Phone-based caretaker approval can auto-create account."
          });
        }

        let data;
        try {
          data = await approveCaretakerUserForBuilding({
            building,
            targetUser,
            verificationHouseNumber,
            approvedByRole: context.role,
            approvedByUserId: context.userId,
            note: parsed.note
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unable to approve caretaker.";
          if (message === "CARETAKER_TARGET_NOT_ACTIVE") {
            return res.status(409).json({
              error: "Only active users can be assigned as caretaker."
            });
          }
          if (message === "CARETAKER_TARGET_ROLE_CONFLICT") {
            return res.status(409).json({
              error: "Admin/root accounts do not require caretaker assignment."
            });
          }
          return res.status(409).json({ error: message });
        }

        for (const request of caretakerAccessRequests.values()) {
          if (
            request.userId === targetUser.id &&
            request.buildingId === building.id &&
            request.houseNumber === verificationHouseNumber &&
            request.status === "pending"
          ) {
            reviewCaretakerAccessRequest({
              requestId: request.id,
              status: "approved",
              reviewedByRole: context.role,
              reviewedByUserId: context.userId,
              reviewerNote: parsed.note
            });
          }
        }

        return res.status(201).json({
          data: {
            ...data,
            user: targetUser
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.delete(
    "/api/landlord/buildings/:buildingId/caretakers/:userId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot revoke caretaker access."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const userId = req.params.userId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building || !userId) {
          return res.status(404).json({ error: "Caretaker assignment not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const canRevokeCaretaker =
          context.role === "admin" ||
          context.role === "root_admin" ||
          isOwnerStaffUserRole(context.role);
        if (!canRevokeCaretaker) {
          return res.status(403).json({
            error: "Only landlord or staff accounts can revoke house managers."
          });
        }

        const revoked = revokeCaretakerAccess(building.id, userId);
        if (!revoked) {
          return res.status(404).json({ error: "Caretaker assignment not found" });
        }

        return res.json({ data: revoked, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/landlord/payment-access-controls/:buildingId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot change payment access controls."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordPaymentAccessUpdateSchema.parse(req.body ?? {});
        const hasLatePenaltyPolicyChange =
          typeof parsed.rentPaymentWindowDays === "number" ||
          typeof parsed.rentGraceDays === "number" ||
          typeof parsed.lateRentPenaltyEnabled === "boolean" ||
          typeof parsed.lateRentPenaltyAmountKsh === "number";
        if (hasLatePenaltyPolicyChange && !buildingConfigurationService) {
          return res.status(503).json({
            error: "Late payment policy requires database-backed building configuration."
          });
        }

        let configuration: BuildingConfigurationRecord | null = null;
        if (buildingConfigurationService) {
          configuration = await buildingConfigurationService.updateForBuilding(
            building.id,
            {
              rentEnabled: parsed.rentEnabled,
              waterEnabled: parsed.waterEnabled,
              electricityEnabled: parsed.electricityEnabled,
              rentPaymentWindowDays: parsed.rentPaymentWindowDays,
              rentGraceDays: parsed.rentGraceDays,
              lateRentPenaltyEnabled: parsed.lateRentPenaltyEnabled,
              lateRentPenaltyAmountKsh: parsed.lateRentPenaltyAmountKsh,
              note: parsed.note
            },
            {
              role: context.role,
              userId: context.userId
            }
          );
        }
        const data = paymentAccessService.updateForBuilding(
          building.id,
          {
            rentEnabled: parsed.rentEnabled,
            waterEnabled: parsed.waterEnabled,
            electricityEnabled: parsed.electricityEnabled,
            note: parsed.note
          },
          {
            role: context.role,
            userId: context.userId
          }
        );
        if (buildingConfigurationService) {
          await syncDerivedBuildingConfigurationState();
          configuration = await buildingConfigurationService.getForBuilding(building.id);
        }

        return res.json({
          data: {
            ...data,
            buildingName: building.name,
            rentPaymentWindowDays: Math.max(1, Number(configuration?.rentPaymentWindowDays ?? 5)),
            rentGraceDays: Math.max(0, Number(configuration?.rentGraceDays ?? 0)),
            lateRentPenaltyEnabled: Boolean(configuration?.lateRentPenaltyEnabled),
            lateRentPenaltyAmountKsh: Math.max(
              0,
              Number(configuration?.lateRentPenaltyAmountKsh ?? 0)
            )
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/landlord/payment-profiles/:buildingId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot change payment routing."
          });
        }
        if (await isSignupManagedContext(context)) {
          return res.status(403).json({
            error: `Ask ${BRAND_NAME} to connect M-PESA payments for this building.`
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordPaymentProfileUpdateSchema.parse(req.body ?? {});
        let assignment;
        try {
          assignment = paymentProfileService.updateAssignment(
            building.id,
            {
              profileId: parsed.profileId,
              accountReference: parsed.accountReference,
              note: parsed.note
            },
            {
              role: context.role,
              userId: context.userId
            },
            "/api/payments/mpesa/rent-callback"
          );
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unable to update payment profile.";
          if (message === "PAYMENT_PROFILE_NOT_FOUND") {
            return res.status(404).json({ error: "Payment profile not found." });
          }
          throw error;
        }

        const resolved = paymentProfileService.resolveForBuilding(
          building.id,
          "/api/payments/mpesa/rent-callback"
        );

        return res.json({
          data: {
            ...assignment,
            buildingName: building.name,
            profile: resolved.publicProfile,
            effectiveProfileId: resolved.publicProfile?.id ?? "default"
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/landlord/payment-instructions/:buildingId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot change payment instructions."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordPaymentInstructionsUpdateSchema.parse(req.body ?? {});
        paymentInstructionService.updateForBuilding(
          building.id,
          {
            primaryMethod: parsed.primaryMethod,
            mpesaBusinessNumber: parsed.mpesaBusinessNumber,
            mpesaAccountReference: parsed.mpesaAccountReference,
            mpesaAccountName: parsed.mpesaAccountName,
            bankName: parsed.bankName,
            bankPaybillNumber: parsed.bankPaybillNumber,
            bankPaybillAccountReference: parsed.bankPaybillAccountReference,
            bankAccountName: parsed.bankAccountName,
            bankAccountNumber: parsed.bankAccountNumber,
            bankBranch: parsed.bankBranch,
            bankSwiftCode: parsed.bankSwiftCode,
            cashLocation: parsed.cashLocation,
            instructions: parsed.instructions,
            proofInstructions: parsed.proofInstructions,
            note: parsed.note
          },
          {
            role: context.role,
            userId: context.userId
          }
        );

        return res.json({
          data: buildBuildingPaymentInstructionPayload({
            buildingId: building.id,
            buildingName: building.name
          }),
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get("/api/buildings/:buildingId", async (req, res, next) => {
    try {
      const userSession = await resolveOptionalUserSession(req);
      const legacyAdminSession = adminAuthService.getSession(readAdminSessionToken(req));
      const hasLegacyAdmin = legacyAdminSession
        ? adminAuthService.hasRole(legacyAdminSession, "admin")
        : false;
      if (!userSession && !hasLegacyAdmin) {
        res.status(401).json({ error: "Authorization required" });
        return;
      }

      if (userSession && userAccountService) {
        const hasAccess = await userAccountService.canAccessBuilding(
          userSession,
          req.params.buildingId
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
      }

      const building = await store.getBuilding(req.params.buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      return res.json({ data: building });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/tenant/applications", async (req, res, next) => {
    try {
      const session = await getUserSession(req, res, "tenant");
      if (!session) {
        return;
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const parsed = tenantApplicationSchema.parse(req.body);
      if (rejectIfModuleOff(res, parsed.buildingId, "tenantApplications")) return;

      try {
        const data = await userAccountService.createTenantApplication(session, parsed);
        return res.status(201).json({ data });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to submit tenant application";
        if (message === "TENANT_ROLE_REQUIRED") {
          return res.status(403).json({ error: "tenant role required" });
        }
        if (message === "BUILDING_NOT_FOUND") {
          return res.status(404).json({ error: "Building not found" });
        }
        if (message === "HOUSE_NUMBER_NOT_FOUND") {
          return res.status(404).json({ error: "House number not found in this building" });
        }
        if (message === "TENANCY_ALREADY_ACTIVE") {
          return res.status(409).json({ error: "Tenant is already active for this unit" });
        }
        if (message === "HOUSE_OCCUPIED") {
          return res.status(409).json({ error: "This house is already occupied." });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/tenant/applications", async (req, res, next) => {
    try {
      const session = await getUserSession(req, res, "tenant");
      if (!session) {
        return;
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const data = await userAccountService.listMyApplications(session);
      return res.json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/landlord-access-requests", async (req, res, next) => {
    try {
      return res.status(410).json({
        error: "Public landlord access requests are disabled for this dedicated app."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/landlord-access-requests", async (req, res, next) => {
    try {
      return res.status(410).json({
        error: "Public landlord access requests are disabled for this dedicated app."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/tenant-applications", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const session = context.userSession;
      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const status = parseTenantApplicationStatus(req.query.status);
      const visibleBuildingIds = await listVisibleBuildingIdsForLandlordContext(context);
      const actor = session ?? {
        role: context.role as UserRole,
        userId: context.userId ?? null
      };
      const data = await userAccountService.listLandlordApplications(
        {
          ...actor,
          role: context.role as UserRole | "caretaker",
          visibleBuildingIds
        },
        status
      );
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch("/api/landlord/tenant-applications/:applicationId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const session = context.userSession;
      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const parsed = landlordDecisionSchema.parse(req.body);
      const visibleBuildingIds = await listVisibleBuildingIdsForLandlordContext(context);
      const actor = session ?? {
        role: context.role as UserRole,
        userId: context.userId ?? null
      };
      try {
        const data = await userAccountService.reviewTenantApplication(
          {
            ...actor,
            role: context.role as UserRole | "caretaker",
            visibleBuildingIds
          },
          req.params.applicationId,
          parsed
        );
        await enqueueOwnerNotificationForManagementAction(context, {
          title:
            data.status === "approved"
              ? "Resident Request Approved"
              : "Resident Request Rejected",
          message: `${actorFromLandlordContext(context).name || "House manager"} ${data.status === "approved" ? "approved" : "rejected"} ${data.tenant?.fullName ?? "a resident"} for ${data.building.name} house ${data.houseNumber}.`,
          level: data.status === "approved" ? "success" : "warning",
          action:
            data.status === "approved"
              ? "tenant_application.approved"
              : "tenant_application.rejected",
          buildingId: data.building.id,
          buildingName: data.building.name,
          houseNumber: data.houseNumber,
          dedupeKey: `manager-tenant-application-${data.id}-${data.status}-${data.reviewedAt ?? Date.now()}`,
          metadata: {
            applicationId: data.id,
            tenantUserId: data.tenant?.id,
            reviewedAt: data.reviewedAt
          }
        });
        return res.json({ data });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to review application";
        if (message === "APPLICATION_NOT_FOUND") {
          return res.status(404).json({ error: "Tenant application not found" });
        }
        if (message === "BUILDING_ACCESS_DENIED") {
          return res.status(403).json({ error: "Application is outside this landlord's buildings" });
        }
        if (message === "HOUSE_NUMBER_NOT_FOUND") {
          return res.status(404).json({ error: "House number is no longer active for this application" });
        }
        if (message === "HOUSE_OCCUPIED") {
          return res.status(409).json({ error: "This house is already occupied." });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/agent-remittances", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") return res.status(403).json({ error: "House managers cannot record agent remittances." });
      const parsed = landlordAgentRemittanceSchema.parse(req.body ?? {});
      const building = await store.getBuilding(parsed.buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied" });
      if (parsed.submissionId) {
        const existing = [...agentRemittances.values()].find((item) => item.submissionId === parsed.submissionId);
        if (existing) {
          const matchesRequest = existing.buildingId === building.id &&
            existing.createdByUserId === context.userId &&
            existing.agentName === parsed.agentName &&
            existing.amountKsh === parsed.amountKsh &&
            existing.reference === (parsed.reference || undefined) &&
            existing.note === (parsed.note || undefined) &&
            (!parsed.paidAt || existing.paidAt === parsed.paidAt);
          if (!matchesRequest) {
            return res.status(409).json({ error: "This remittance submission ID was already used for different details." });
          }
          return res.status(200).json({ data: existing, duplicate: true, role: context.role });
        }
      }
      const createdAt = new Date().toISOString();
      const data: AgentRemittanceRecord = {
        id: randomUUID(), submissionId: parsed.submissionId, buildingId: building.id, agentName: parsed.agentName,
        amountKsh: parsed.amountKsh, paidAt: parsed.paidAt ?? createdAt,
        reference: parsed.reference || undefined, note: parsed.note || undefined,
        createdAt, createdByUserId: context.userId,
        createdByName: context.userSession?.fullName || undefined
      };
      agentRemittances.set(data.id, data);
      try {
        await persistBuildingExpenditureState();
      } catch (error) {
        agentRemittances.delete(data.id);
        throw error;
      }
      return res.status(201).json({ data, role: context.role });
    } catch (error) { return next(error); }
  });

  app.delete("/api/landlord/agent-remittances/:remittanceId", async (req, res, next) => {
    try {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) return;
    if (context.role === "caretaker") return res.status(403).json({ error: "House managers cannot delete agent remittances." });
    const remittanceId = String(req.params.remittanceId || "").trim();
    const existing = agentRemittances.get(remittanceId);
    if (!existing) return res.status(404).json({ error: "Agent remittance not found." });
    const building = await store.getBuilding(existing.buildingId);
    if (!building) return res.status(404).json({ error: "Building not found." });
    if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied." });

    agentRemittances.delete(remittanceId);
    try {
      await persistBuildingExpenditureState();
    } catch (error) {
      agentRemittances.set(remittanceId, existing);
      throw error;
    }
    return res.json({ data: existing, role: context.role });
    } catch (error) { return next(error); }
  });

  app.post("/api/landlord/agent-disbursements", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") return res.status(403).json({ error: "House managers cannot record agent disbursements." });
      const parsed = landlordAgentDisbursementSchema.parse(req.body ?? {});
      const building = await store.getBuilding(parsed.buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied." });

      if (parsed.submissionId) {
        const existing = [...agentDisbursements.values()].find((item) => item.submissionId === parsed.submissionId);
        if (existing) {
          const matchesRequest = existing.buildingId === building.id &&
            existing.createdByUserId === context.userId &&
            existing.agentName === parsed.agentName &&
            existing.kind === parsed.kind &&
            existing.amountKsh === parsed.amountKsh &&
            existing.category === parsed.category &&
            existing.title === parsed.title &&
            existing.reference === (parsed.reference || undefined) &&
            existing.note === (parsed.note || undefined) &&
            (!parsed.paidAt || existing.paidAt === parsed.paidAt);
          if (!matchesRequest) {
            return res.status(409).json({ error: "This disbursement submission ID was already used for different details." });
          }
          return res.status(200).json({ data: existing, duplicate: true, role: context.role });
        }
      }

      const createdAt = new Date().toISOString();
      const id = randomUUID();
      const paidAt = parsed.paidAt ?? createdAt;
      const data: AgentDisbursementRecord = {
        id,
        submissionId: parsed.submissionId,
        buildingId: building.id,
        agentName: parsed.agentName,
        kind: parsed.kind,
        amountKsh: parsed.amountKsh,
        paidAt,
        category: parsed.category,
        title: parsed.title,
        reference: parsed.reference || undefined,
        note: parsed.note || undefined,
        createdAt,
        createdByUserId: context.userId,
        createdByName: context.userSession?.fullName || undefined
      };
      if (parsed.kind === "expense") {
        if (!parsed.category || !parsed.title) {
          return res.status(400).json({ error: "Choose an expense category and enter what the payment was for." });
        }
        const expense: BuildingExpenditureRecord = {
          id,
          buildingId: building.id,
          category: parsed.category,
          title: parsed.title,
          amountKsh: parsed.amountKsh,
          chargeableToResident: false,
          note: parsed.note,
          createdAt,
          paidAt,
          payeeName: parsed.agentName,
          createdByRole: context.role === "root_admin" ? "root_admin" : context.role === "admin" ? "admin" : "landlord",
          createdByUserId: context.userId,
          createdByName: context.userSession?.fullName || undefined
        };
        buildingExpenditures.set(id, expense);
      }

      agentDisbursements.set(id, data);
      persistBuildingExpenditureState();
      return res.status(201).json({ data, role: context.role });
    } catch (error) { return next(error); }
  });

  app.post("/api/landlord/agent-advances/:advanceId/settlements", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") return res.status(403).json({ error: "House managers cannot settle agent advances." });
      const advanceId = String(req.params.advanceId || "").trim();
      const advance = agentDisbursements.get(advanceId);
      if (!advance || advance.kind !== "advance") return res.status(404).json({ error: "Agent advance not found." });
      const building = await store.getBuilding(advance.buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied." });
      const parsed = landlordAgentAdvanceSettlementSchema.parse(req.body ?? {});

      if (parsed.submissionId) {
        const existing = [...agentAdvanceSettlements.values()].find((item) => item.submissionId === parsed.submissionId);
        if (existing) {
          const matchesRequest = existing.advanceId === advance.id &&
            existing.createdByUserId === context.userId &&
            existing.kind === parsed.kind &&
            existing.amountKsh === parsed.amountKsh &&
            existing.category === parsed.category &&
            existing.title === parsed.title &&
            existing.payeeName === (parsed.payeeName || undefined) &&
            existing.reference === (parsed.reference || undefined) &&
            existing.note === (parsed.note || undefined) &&
            (!parsed.paidAt || existing.paidAt === parsed.paidAt);
          if (!matchesRequest) {
            return res.status(409).json({ error: "This settlement submission ID was already used for different details." });
          }
          return res.status(200).json({ data: existing, duplicate: true, role: context.role });
        }
      }

      const settledKsh = [...agentAdvanceSettlements.values()]
        .filter((item) => item.advanceId === advance.id)
        .reduce((sum, item) => sum + item.amountKsh, 0);
      const outstandingKsh = getAgentAdvanceOutstandingKsh(advance.amountKsh, settledKsh);
      if (parsed.amountKsh > outstandingKsh) {
        return res.status(409).json({
          error: `Settlement amount exceeds the outstanding advance of KSh ${outstandingKsh}.`,
          outstandingKsh
        });
      }

      const createdAt = new Date().toISOString();
      const id = randomUUID();
      const paidAt = parsed.paidAt ?? createdAt;
      const data: AgentAdvanceSettlementRecord = {
        id,
        submissionId: parsed.submissionId,
        advanceId: advance.id,
        buildingId: building.id,
        agentName: advance.agentName,
        kind: parsed.kind,
        amountKsh: parsed.amountKsh,
        paidAt,
        category: parsed.category,
        title: parsed.title,
        payeeName: parsed.payeeName || undefined,
        reference: parsed.reference || undefined,
        note: parsed.note || undefined,
        createdAt,
        createdByUserId: context.userId,
        createdByName: context.userSession?.fullName || undefined
      };

      if (parsed.kind === "spent") {
        if (!parsed.category || !parsed.title) {
          return res.status(400).json({ error: "Choose an expense category and enter what the agent spent the advance on." });
        }
        const note = [`Paid from advance to ${advance.agentName}`, parsed.note].filter(Boolean).join(" · ");
        const expense: BuildingExpenditureRecord = {
          id,
          buildingId: building.id,
          category: parsed.category,
          title: parsed.title,
          amountKsh: parsed.amountKsh,
          chargeableToResident: false,
          note,
          createdAt,
          paidAt,
          payeeName: parsed.payeeName?.trim() || advance.agentName,
          createdByRole: context.role === "root_admin" ? "root_admin" : context.role === "admin" ? "admin" : "landlord",
          createdByUserId: context.userId,
          createdByName: context.userSession?.fullName || undefined
        };
        buildingExpenditures.set(id, expense);
      }

      agentAdvanceSettlements.set(id, data);
      persistBuildingExpenditureState();
      return res.status(201).json({ data, outstandingKsh: outstandingKsh - parsed.amountKsh, role: context.role });
    } catch (error) { return next(error); }
  });

  app.get("/api/landlord/expenditures", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const buildingId =
        typeof req.query.buildingId === "string"
          ? normalizeBuildingId(req.query.buildingId)
          : "";

      if (buildingId) {
        const building = await store.getBuilding(buildingId);
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
      }

      const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
      const allData = [...buildingExpenditures.values()]
        .filter((item) => {
          if (buildingId && item.buildingId !== buildingId) {
            return false;
          }
          if (!visibleIds) {
            return true;
          }
          return visibleIds.has(item.buildingId);
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const summaryMonth = typeof req.query.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)
        ? req.query.month
        : new Date().toISOString().slice(0, 7);
      const categories = new Map<string, { category: string; monthTotalKsh: number; allTimeTotalKsh: number; entryCount: number; recoverableKsh: number }>();
      for (const item of allData) {
        const category = item.category || "other";
        const current = categories.get(category) ?? { category, monthTotalKsh: 0, allTimeTotalKsh: 0, entryCount: 0, recoverableKsh: 0 };
        const amount = Number(item.amountKsh ?? 0);
        current.allTimeTotalKsh += amount;
        current.entryCount += 1;
        if (String(item.paidAt || item.createdAt).slice(0, 7) === summaryMonth) {
          current.monthTotalKsh += amount;
        }
        if (item.chargeableToResident) current.recoverableKsh += amount;
        categories.set(category, current);
      }
      const monthItems = allData.filter((item) => String(item.paidAt || item.createdAt).slice(0, 7) === summaryMonth);
      const summary = {
        month: summaryMonth,
        monthTotalKsh: monthItems.reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        monthEntryCount: monthItems.length,
        landlordOnlyTotalKsh: monthItems.filter((item) => !item.chargeableToResident).reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        recoverableTotalKsh: monthItems.filter((item) => item.chargeableToResident).reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        commonElectricityTotalKsh: monthItems.filter((item) => item.category === "common_electricity").reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        commonWaterTotalKsh: monthItems.filter((item) => item.category === "common_water").reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        sharedServicesTotalKsh: monthItems.filter((item) => item.category === "shared_services").reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0),
        categories: [...categories.values()].sort((a, b) => b.monthTotalKsh - a.monthTotalKsh || b.allTimeTotalKsh - a.allTimeTotalKsh)
      };

      return res.json({ data: allData.slice(0, 500), summary, totalEntries: allData.length, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/move-out-settlements", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!repositoryContext.prisma) {
        return res.status(503).json({
          error: "Move-out settlement reporting requires database connection."
        });
      }

      const buildingId =
        typeof req.query.buildingId === "string"
          ? req.query.buildingId.trim()
          : "";
      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw) ? limitRaw : 500;
      const data = await listLandlordMoveOutSettlements({
        context,
        buildingId,
        limit
      });

      return res.json({ data, role: context.role });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load move-out settlements.";
      if (message === "BUILDING_NOT_FOUND") {
        return res.status(404).json({ error: "Building not found" });
      }
      if (message === "BUILDING_ACCESS_DENIED") {
        return res.status(403).json({ error: "Building access denied" });
      }
      return next(error);
    }
  });

  app.post(
    "/api/landlord/move-out-settlements/:settlementId/collect",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const settlementId = String(req.params.settlementId ?? "").trim();
        if (!settlementId) {
          return res.status(400).json({ error: "Settlement id is required." });
        }

        const parsed = residentDebtCollectionSchema.parse(req.body ?? {});
        const data = await recordResidentDebtCollection({
          context,
          settlementId,
          amountKsh: parsed.amountKsh,
          provider: parsed.provider,
          providerReference: parsed.providerReference,
          paidAt: parsed.paidAt,
          note: parsed.note
        });

        return res.json({ data, role: context.role });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to record resident debt collection.";
        if (message === "DATABASE_REQUIRED") {
          return res.status(503).json({
            error: "Resident debt collection requires database connection."
          });
        }
        if (message === "SETTLEMENT_NOT_FOUND") {
          return res.status(404).json({ error: "Move-out settlement not found." });
        }
        if (message === "BUILDING_ACCESS_DENIED") {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (message === "SETTLEMENT_NOT_RESIDENT_DEBT") {
          return res.status(409).json({
            error: "Only resident debt settlements can be collected."
          });
        }
        if (message === "RESIDENT_DEBT_ALREADY_CLOSED") {
          return res.status(409).json({
            error: "Resident debt is already closed."
          });
        }
        if (message === "RESIDENT_DEBT_NOT_OPEN") {
          return res.status(409).json({
            error: "Resident debt is not open for collection."
          });
        }
        if (message === "RESIDENT_DEBT_AMOUNT_MISMATCH") {
          return res.status(409).json({
            error: "Collection amount must match the open resident debt total."
          });
        }
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/move-out-settlements/:settlementId/refund",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const settlementId = String(req.params.settlementId ?? "").trim();
        if (!settlementId) {
          return res.status(400).json({ error: "Settlement id is required." });
        }

        const parsed = depositRefundRecordSchema.parse(req.body ?? {});
        const data = await recordDepositRefundPayment({
          context,
          settlementId,
          amountKsh: parsed.amountKsh,
          provider: parsed.provider,
          providerReference: parsed.providerReference,
          paidAt: parsed.paidAt,
          note: parsed.note
        });

        return res.json({ data, role: context.role });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to record deposit refund.";
        if (message === "DATABASE_REQUIRED") {
          return res.status(503).json({
            error: "Deposit refund recording requires database connection."
          });
        }
        if (message === "SETTLEMENT_NOT_FOUND") {
          return res.status(404).json({ error: "Move-out settlement not found." });
        }
        if (message === "BUILDING_ACCESS_DENIED") {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (message === "SETTLEMENT_NOT_DEPOSIT_REFUND") {
          return res.status(409).json({
            error: "This settlement does not have a deposit refund due."
          });
        }
        if (message === "DEPOSIT_REFUND_ALREADY_PAID") {
          return res.status(409).json({
            error: "Deposit refund is already recorded as paid."
          });
        }
        if (message === "DEPOSIT_REFUND_NOT_DUE") {
          return res.status(409).json({
            error: "Deposit refund is not open for payment."
          });
        }
        if (message === "DEPOSIT_REFUND_AMOUNT_MISMATCH") {
          return res.status(409).json({
            error: "Refund amount must match the open deposit refund total."
          });
        }
        return next(error);
      }
    }
  );

  app.post("/api/landlord/expenditures", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const parsed = landlordExpenditureCreateSchema.parse(req.body ?? {});
      const building = await store.getBuilding(parsed.buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (rejectIfModuleOff(res, building.id, "expenseTracking")) return;

      const category = parsed.category;
      const landlordOnlyBuildingExpense = isLandlordOnlyBuildingExpenseCategory(category);
      if (parsed.chargeableToResident && landlordOnlyBuildingExpense) {
        return res.status(400).json({ error: "Shared building expenses cannot be assigned to one resident." });
      }
      if (parsed.chargeableToResident && !parsed.houseNumber) {
        return res.status(400).json({ error: "Select a house before making this expense recoverable from a resident." });
      }
      const houseNumber = landlordOnlyBuildingExpense
        ? undefined
        : parsed.houseNumber
          ? normalizeHouseNumber(parsed.houseNumber)
          : undefined;
      if (houseNumber) {
        const knownHouses = new Set(
          (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
        );
        if (!knownHouses.has(houseNumber)) {
          return res.status(404).json({
            error: "House number not found in this building."
          });
        }
      }

      const createdAt = new Date().toISOString();
      const data: BuildingExpenditureRecord = {
        id: randomUUID(),
        buildingId: building.id,
        houseNumber,
        category,
        title: parsed.title,
        amountKsh: parsed.amountKsh,
        chargeableToResident: landlordOnlyBuildingExpense
          ? false
          : Boolean(parsed.chargeableToResident),
        note: parsed.note,
        createdAt,
        paidAt: parsed.paidAt ?? createdAt,
        payeeName: parsed.payeeName?.trim() || undefined,
        createdByRole:
          context.role === "caretaker"
            ? "caretaker"
            : context.role === "root_admin"
              ? "root_admin"
              : context.role === "admin"
                ? "admin"
                : "landlord",
        createdByUserId: context.userId,
        createdByName: context.userSession?.fullName ?? undefined
      };

      buildingExpenditures.set(data.id, data);
      persistBuildingExpenditureState();

      return res.status(201).json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/landlord/expenditures/:expenditureId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House managers cannot delete expenditure entries."
        });
      }

      const expenditureId = String(req.params.expenditureId || "").trim();
      const existing = buildingExpenditures.get(expenditureId);
      if (!existing) {
        return res.status(404).json({ error: "Expenditure not found" });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(
        context,
        existing.buildingId
      );
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (rejectIfModuleOff(res, existing.buildingId, "expenseTracking")) return;

      buildingExpenditures.delete(expenditureId);
      agentDisbursements.delete(expenditureId);
      const linkedAdvanceSettlement = agentAdvanceSettlements.get(expenditureId);
      if (linkedAdvanceSettlement?.kind === "spent") {
        agentAdvanceSettlements.delete(expenditureId);
      }
      persistBuildingExpenditureState();

      return res.json({ data: existing, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/media/upload", async (req, res, next) => {
    try {
      const formData = await parseMultipartFormData(req);
      const parsed = mediaUploadSignatureRequestSchema.parse({
        category: formData.get("category"),
        buildingId: String(formData.get("buildingId") ?? "").trim() || undefined
      });
      const fileEntry = formData.get("file");

      if (!isMultipartFileLike(fileEntry)) {
        return res.status(400).json({ error: "Image file is required." });
      }

      const mimeType = String(fileEntry.type ?? "")
        .trim()
        .toLowerCase();
      const extension = resolveMediaUploadExtension(fileEntry.name, mimeType);
      if (!extension) {
        return res.status(400).json({
          error: "Only JPEG, PNG, and WebP images are supported."
        });
      }

      const sizeBytes = Math.round(Number(fileEntry.size ?? 0));
      if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
        return res.status(400).json({ error: "Uploaded image is empty." });
      }

      if (sizeBytes > LOCAL_MEDIA_UPLOAD_MAX_BYTES) {
        return res.status(400).json({
          error: "Image is larger than 10 MB."
        });
      }

      let targetDirectorySegments = ["misc"];

      if (parsed.category === "support_evidence") {
        const session = await getResidentSession(req, res);
        if (!session) {
          return;
        }

        if (session.verificationStatus !== "verified") {
          return res.status(403).json({
            error: "Support requests unlock after landlord verification."
          });
        }

        targetDirectorySegments = [
          "support",
          normalizeUploadFolderSegment(session.buildingId, "building"),
          normalizeUploadFolderSegment(session.houseNumber, "house")
        ];
      } else if (parsed.category === "meter_photo") {
        const session = await getResidentSession(req, res);
        if (!session) {
          return;
        }

        targetDirectorySegments = [
          "meters",
          normalizeUploadFolderSegment(session.buildingId, "building"),
          normalizeUploadFolderSegment(session.houseNumber, "house")
        ];
      } else if (parsed.category === "resident_identity") {
        const userSession = await resolveOptionalUserSession(req);
        if (userSession?.role === "tenant") {
          const session = await getResidentSession(req, res);
          if (!session) {
            return;
          }

          targetDirectorySegments = [
            "identity",
            normalizeUploadFolderSegment(session.buildingId, "building"),
            normalizeUploadFolderSegment(session.houseNumber, "house"),
            normalizeUploadFolderSegment(session.userId, "resident")
          ];
        } else {
          const context = await resolveLandlordAccessContext(req, res);
          if (!context) {
            return;
          }

          if (context.role === "caretaker") {
            return res.status(403).json({
              error: "House manager accounts cannot upload resident ID photos."
            });
          }

          const buildingId = parsed.buildingId?.trim();
          const houseNumber = normalizeHouseNumber(parsed.houseNumber ?? "");
          if (!buildingId || !houseNumber) {
            return res.status(400).json({
              error: "Building and house number are required for resident ID photos."
            });
          }

          const building = await store.getBuilding(buildingId);
          if (!building) {
            return res.status(404).json({ error: "Building not found" });
          }

          const hasAccess = await canManageBuildingFromLandlordContext(
            context,
            building.id
          );
          if (!hasAccess) {
            return res.status(403).json({ error: "Building access denied" });
          }

          const registeredHouseNumbers = new Set(
            (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
          );
          const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
          if (
            !registeredHouseNumbers.has(houseNumber) &&
            !visibleHouseNumbers.has(houseNumber)
          ) {
            return res.status(404).json({ error: "House not found" });
          }

          targetDirectorySegments = [
            "identity",
            normalizeUploadFolderSegment(building.id, "building"),
            normalizeUploadFolderSegment(houseNumber, "house"),
            normalizeUploadFolderSegment(context.userId ?? context.role, "manager")
          ];
        }
      } else {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker accounts cannot update building profile photos."
          });
        }

        if (parsed.buildingId) {
          const hasAccess = await canManageBuildingFromLandlordContext(
            context,
            parsed.buildingId
          );
          if (!hasAccess) {
            return res.status(403).json({ error: "Building access denied" });
          }
        }

        targetDirectorySegments = [
          "buildings",
          normalizeUploadFolderSegment(parsed.buildingId, "pending")
        ];
      }

      const targetDirectory = path.join(uploadsDir, ...targetDirectorySegments);
      await mkdir(targetDirectory, { recursive: true });

      const filename = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.${extension}`;
      const filePath = path.join(targetDirectory, filename);
      const buffer = Buffer.from(await fileEntry.arrayBuffer());

      await writeFile(filePath, buffer);

      const relativeUrl = `/${path.posix.join(
        "uploads",
        ...targetDirectorySegments,
        filename
      )}`;
      const url = createPublicAssetUrl(req, relativeUrl);

      logHousingEvent("media.uploaded", {
        category: parsed.category,
        buildingId: parsed.buildingId ?? null,
        relativeUrl,
        sizeBytes: buffer.byteLength,
        mimeType
      });

      return res.status(201).json({
        data: {
          url,
          relativeUrl,
          mimeType,
          sizeBytes: buffer.byteLength
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  // "Get free WiFi": check this tenant's house against the WiFi requirements
  // before Housing vouches for their phone and issues a one-time portal code.
  app.post("/api/resident/wifi/link-code", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }
      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "CAPTYN WiFi isn't connected right now. Try again later." });
      }
      if (!repositoryContext.prisma) {
        return res.status(503).json({ error: "We couldn't check your home's WiFi requirements right now. Try again later." });
      }
      const { standing } = await getHouseStandingForTenancy(session.buildingId, session.houseNumber, session.tenancyId);
      const houseNumber = standing.houseNumber ?? normalizeHouseNumber(session.houseNumber);
      if (!standing.eligible) {
        const messages: Record<HouseStandingBlocker, string> = {
          rent_overdue: "rent is overdue",
          utilities_overdue: "utilities are overdue",
          deposit_due: "an agreed deposit is unpaid"
        };
        return res.status(403).json({
          code: standing.reason,
          codes: standing.blockers,
          error: `House ${houseNumber} has unmet WiFi requirements: ${standing.blockers.map((blocker) => messages[blocker]).join("; ")}. Clear all listed balances in CAPTYN Housing, then check again.`
        });
      }
      const result = await captynWifiIntegrationService.createLinkCode({
        phone: session.phoneNumber,
        buildingId: session.buildingId,
        houseNumber,
        tenancyId: session.tenancyId
      });
      if (result.status !== "ok" || !result.data?.code) {
        return res.status(502).json({ error: "Couldn't get a WiFi code right now. Try again in a minute." });
      }
      return res.json({ data: { code: result.data.code, expiresAt: result.data.expiresAt } });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/resident/wifi/status", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "Wi-Fi status is not available right now." });
      }

      const building = await store.getBuilding(session.buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const buyUrl = process.env.CAPTYN_WIFI_BUY_URL?.trim() || "https://captyn.shop/wifi";

      const [entitlementsResult, plansResult] = await Promise.all([
        captynWifiIntegrationService.listEntitlements(building.id, {
          phone: session.phoneNumber,
          status: "active",
          take: 1
        }),
        captynWifiIntegrationService.listPlans(building.id)
      ]);

      if (entitlementsResult.status === "failed" || plansResult.status === "failed") {
        return res.status(502).json({
          error:
            (entitlementsResult.status === "failed" && entitlementsResult.error) ||
            (plansResult.status === "failed" && plansResult.error) ||
            "Unable to reach CAPTYN Wi-Fi."
        });
      }

      const entitlements = (entitlementsResult.status === "ok" ? entitlementsResult.data : []) as Array<{
        id: string;
        expiresAt: string;
        plan?: { name?: string } | null;
      }>;
      const activeEntitlement = entitlements[0] ?? null;

      let current: {
        planName: string;
        expiresAt: string;
        totalInputOctets: string;
        totalOutputOctets: string;
      } | null = null;

      if (activeEntitlement) {
        const usageResult = await captynWifiIntegrationService.getEntitlementUsage(
          building.id,
          activeEntitlement.id
        );
        const usage =
          usageResult.status === "ok"
            ? (usageResult.data as {
                totalInputOctets?: string | number;
                totalOutputOctets?: string | number;
              } | null)
            : null;

        current = {
          planName: activeEntitlement.plan?.name ?? "Active plan",
          expiresAt: activeEntitlement.expiresAt,
          totalInputOctets: String(usage?.totalInputOctets ?? 0),
          totalOutputOctets: String(usage?.totalOutputOctets ?? 0)
        };
      }

      const rawPlans = (plansResult.status === "ok" ? plansResult.data : []) as Array<{
        id: string;
        name: string;
        priceKsh: number;
        durationSeconds: number;
        source: string;
        externalPackageId: string;
        enabled: boolean;
      }>;

      const baselineById = new Map(
        rawPlans.filter((plan) => plan.source === "captyn_admin").map((plan) => [plan.id, plan])
      );

      const buyablePlans = rawPlans
        .filter(
          (plan) =>
            plan.enabled &&
            (plan.source === "captyn_dynamic" || (plan.source === "captyn_admin" && plan.priceKsh === 0))
        )
        .map((plan) => {
          const baseline =
            plan.source === "captyn_dynamic" ? baselineById.get(plan.externalPackageId) : undefined;
          const isFree = plan.priceKsh === 0;
          const discountPercent =
            !isFree && baseline && baseline.priceKsh > plan.priceKsh
              ? Math.round((1 - plan.priceKsh / baseline.priceKsh) * 100)
              : 0;

          return {
            id: plan.id,
            name: plan.name,
            priceKsh: plan.priceKsh,
            durationSeconds: plan.durationSeconds,
            isFree,
            discountPercent
          };
        });

      let bestDiscountPlanId = "";
      let bestDiscount = 0;
      for (const plan of buyablePlans) {
        if (!plan.isFree && plan.discountPercent > bestDiscount) {
          bestDiscount = plan.discountPercent;
          bestDiscountPlanId = plan.id;
        }
      }

      const plans = buyablePlans.map((plan) => ({
        ...plan,
        recommended: Boolean(bestDiscountPlanId) && plan.id === bestDiscountPlanId
      }));

      return res.json({ data: { current, plans, buyUrl } });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/reports", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (session.verificationStatus !== "verified") {
        return res.status(403).json({
          error: "Support requests unlock after landlord verification."
        });
      }

      const parsed = createUserReportSchema.parse(req.body);
      if (
        rejectIfModuleOff(
          res,
          session.buildingId,
          parsed.type === "stolen_item" ? "incidents" : "maintenance"
        )
      ) {
        return;
      }
      const building = await store.getBuilding(session.buildingId);

      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const data = userSupportService.createReport(
        parsed,
        {
          id: building.id,
          name: building.name,
          cctvStatus: building.cctvStatus
        },
        {
          houseNumber: session.houseNumber,
          phoneNumber: session.phoneNumber
        }
      );

      return res.status(201).json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/reports", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    if (session.verificationStatus !== "verified") {
      return res.json({
        data: [],
        message: "Support requests unlock after landlord verification."
      });
    }

    const data = userSupportService.listReports(
      session.houseNumber,
      session.buildingId
    );
    return res.json({ data });
  });

  app.get("/api/user/push/config", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    return res.json({
      data: {
        enabled: pushNotificationService.isEnabled(),
        publicKey: pushNotificationService.getPublicKey(),
        scope: "/",
        startUrl: "/resident"
      }
    });
  });

  app.post("/api/user/push-subscriptions", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!pushNotificationService.isEnabled()) {
        return res.status(503).json({
          error: "Browser push notifications are not configured on this server."
        });
      }

      const parsed = residentPushSubscriptionSchema.parse(req.body);
      const record = pushNotificationService.upsertResidentSubscription(
        {
          userId: session.userId,
          buildingId: session.buildingId,
          houseNumber: session.houseNumber
        },
        parsed,
        req.get("user-agent")
      );

      return res.status(201).json({
        data: {
          endpoint: record.endpoint,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/user/push-subscriptions", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const parsed = deleteResidentPushSubscriptionSchema.parse(req.body);
      const removed = pushNotificationService.removeSubscription(parsed.endpoint);
      return res.json({ data: { removed } });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/notifications", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    if (hasResidentBillingAccess(session)) {
      enqueueResidentBillingNotifications(session.buildingId, session.houseNumber);
    }

    const data = filterResidentNotificationsForSession(
      session,
      userSupportService.listNotifications(session.houseNumber, session.buildingId)
    );
    return res.json({ data });
  });

  app.get("/api/user/startup", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const billingVisible = hasResidentBillingAccess(session);
      if (billingVisible) {
        enqueueResidentBillingNotifications(session.buildingId, session.houseNumber);
      }
      const profileAgreementState = await userAccountService?.getActiveTenantAgreement({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber
      });
      const identityRequirement = buildResidentIdentityRequirement(
        session,
        profileAgreementState?.agreement
      );

      const notifications = filterResidentNotificationsForSession(
        session,
        userSupportService.listNotifications(session.houseNumber, session.buildingId)
      );
      const reports = billingVisible
        ? userSupportService.listReports(session.houseNumber, session.buildingId)
        : [];

      const residentRentProfile = await buildResidentRentProfile(session);
      const basePaymentAccess = paymentAccessService.getForBuilding(session.buildingId);
      const sessionBuilding = await store.getBuilding(session.buildingId);
      const paymentInstructions = buildBuildingPaymentInstructionPayload({
        buildingId: session.buildingId,
        buildingName: sessionBuilding?.name,
        houseNumber: session.houseNumber
      });
      const paymentAccess = billingVisible
        ? {
            ...basePaymentAccess,
            rentConfigured: residentRentProfile.rentConfigured,
            rentEnabled: basePaymentAccess.rentEnabled && residentRentProfile.rentConfigured,
            locked: false
          }
        : {
            rentEnabled: false,
            waterEnabled: false,
            electricityEnabled: false,
            rentConfigured: false,
            locked: true
          };

      let rentDue: Record<string, unknown> | null = null;
      let rentDueMessage: string | undefined;
      let rentPayments = [] as ReturnType<typeof rentLedgerService.listPayments>;
      let rentPaymentsMessage: string | undefined;
      let utilityBills: ReturnType<typeof utilityBillingService.listResidentVisibleBillsForHouse> =
        [];
      let utilityMeters: ReturnType<typeof utilityBillingService.listMeters> = [];
      let utilityLatestReadings: ReturnType<
        typeof utilityBillingService.listLatestReadingsForHouse
      > = [];
      let utilityReadingHistory: ReturnType<typeof utilityBillingService.listMeterReadingHistory> = [];
      let utilitiesMessage: string | undefined;
      let utilityPayments = [] as ReturnType<typeof utilityBillingService.listPayments>;
      let utilityPaymentsMessage: string | undefined;

      if (!billingVisible) {
        rentDueMessage = RESIDENT_BILLING_LOCKED_MESSAGE;
        rentPaymentsMessage = RESIDENT_BILLING_LOCKED_MESSAGE;
        utilitiesMessage = RESIDENT_BILLING_LOCKED_MESSAGE;
        utilityPaymentsMessage = RESIDENT_BILLING_LOCKED_MESSAGE;
      } else {
        if (!basePaymentAccess.rentEnabled) {
          rentDueMessage = "Rent is currently disabled by your landlord for this building.";
          rentPaymentsMessage =
            "Rent is currently disabled by your landlord for this building.";
        } else {
          const expenseBalanceKsh = [...buildingExpenditures.values()].reduce((sum, item) => {
            const itemHouseNumber = item.houseNumber
              ? normalizeHouseNumber(item.houseNumber)
              : "";
            if (
              item.buildingId !== normalizeBuildingId(session.buildingId) ||
              !isResidentChargeableExpenditure(item) ||
              itemHouseNumber !== normalizeHouseNumber(session.houseNumber)
            ) {
              return sum;
            }

            return sum + Math.max(0, Number(item.amountKsh ?? 0));
          }, 0);
          const due = residentRentProfile.rentDue;
          rentDue = due
            ? {
                ...due,
                expenseBalanceKsh,
                expenseArrearsKsh: expenseBalanceKsh,
                totalRoomBalanceKsh:
                  Math.max(0, Number(due.balanceKsh ?? 0)) + expenseBalanceKsh
              }
            : null;
          rentDueMessage = rentDue
            ? undefined
            : residentRentProfile.message;
          rentPayments = rentLedgerService.listPayments({
            buildingId: session.buildingId,
            houseNumber: session.houseNumber
          });
        }

        await ensureRecurringUtilityBillsCurrent("resident.startup", {
          buildingId: session.buildingId,
          houseNumber: session.houseNumber
        });

        utilityBills = utilityBillingService.listResidentVisibleBillsForHouse(
          session.buildingId,
          session.houseNumber,
          undefined,
          24
        );
        const hasHiddenUpcomingBalances = utilityBillingService.hasHiddenUpcomingBalancesForHouse(
          session.buildingId,
          session.houseNumber
        );
        utilityMeters = utilityBillingService.listMeters({
          buildingId: session.buildingId,
          houseNumber: session.houseNumber
        });
        utilityLatestReadings = utilityBillingService.listLatestReadingsForHouse(
          session.buildingId,
          session.houseNumber
        );
        utilityReadingHistory = utilityBillingService.listMeterReadingHistory(
          session.buildingId,
          session.houseNumber,
          500
        );
        utilitiesMessage =
          utilityBills.length > 0
            ? undefined
            : hasHiddenUpcomingBalances
              ? "Your next utility bill will appear one week before the due date."
              : "Utility bills are not configured yet for this house number.";
        utilityPayments = utilityBillingService.listPayments({
          buildingId: session.buildingId,
          houseNumber: session.houseNumber,
          limit: 120
        });
      }

      const balanceAdjustment = hasResidentBillingAccess(session)
        ? ((await listBalanceAuditByHouse(session.buildingId, session.houseNumber).catch(() => null))
            ?.get(normalizeHouseNumber(session.houseNumber))?.lastAdjustment ?? null)
        : null;

      return res.json({
        data: {
          paymentAccess,
          reports,
          notifications,
          paymentInstructions,
          rentDue,
          rentPaymentArrangement: (() => {
            const arrangement = getRentPaymentArrangement(session.buildingId, session.houseNumber, rentDue ? Number(rentDue.balanceKsh ?? 0) : undefined);
            return arrangement && arrangement.residentUserId === session.userId ? arrangement : null;
          })(),
          balanceAdjustment: balanceAdjustment
            ? {
                kind: balanceAdjustment.kind,
                reason: balanceAdjustment.reason,
                adjustedAt: balanceAdjustment.adjustedAt
              }
            : null,
          rentPayments,
          utilityBills,
          utilityMeters,
          utilityLatestReadings,
          utilityReadingHistory,
          utilityPayments,
          residentPaymentReports: [...residentPaymentReports.values()]
            .filter((item) => item.residentUserId === session.userId)
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
          identityRequirement,
          modules: buildingModules(session.buildingId)
        },
        messages: {
          rentDue: rentDueMessage,
          rentPayments: rentPaymentsMessage,
          utilities: utilitiesMessage,
          utilityPayments: utilityPaymentsMessage
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  // ---- Going away / moving out (services/houseAbsence.ts) ----
  const nairobiToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const formatAbsenceDay = (date: string) =>
    new Date(`${date}T12:00:00.000Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const listAbsenceNoticesFor = (buildingId: string, houseNumber?: string) =>
    [...houseAbsenceNotices.values()]
      .filter(
        (item) =>
          item.buildingId === normalizeBuildingId(buildingId) &&
          (!houseNumber || item.houseNumber === normalizeHouseNumber(houseNumber))
      )
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const isOpenAbsenceNotice = (item: AbsenceNotice) =>
    item.status === "pending" || (item.status === "confirmed" && item.kind === "away");
  const absenceSummary = (item: AbsenceNotice) =>
    item.kind === "away"
      ? `away ${formatAbsenceDay(item.leaveDate)} to ${formatAbsenceDay(String(item.returnDate))}`
      : `moving out ${formatAbsenceDay(item.leaveDate)}${item.shortNotice ? " (short notice)" : ""}`;

  const notifyBuildingOfAbsence = async (
    notice: AbsenceNotice,
    title: string,
    message: string,
    dedupeSuffix: string
  ) => {
    if (!userAccountService) return;
    const building = await store.getBuilding(notice.buildingId);
    const ownerStaff = await userAccountService.listLandlordAndStaffUsers(notice.buildingId);
    const recipientUserIds = [
      ...new Set([
        ...ownerStaff.users.map((item) => item.id),
        ...listCaretakerRecordsForBuilding(notice.buildingId).map((record) => record.userId),
        LEGACY_OWNER_ALERT_USER_ID
      ])
    ];
    const notification = ownerNotificationService.enqueue({
      title,
      message,
      level: "warning",
      source: "system",
      action: ACTION_HOUSE_ABSENCE,
      buildingId: notice.buildingId,
      buildingName: building?.name,
      houseNumber: notice.houseNumber,
      recipientUserIds,
      dedupeKey: `house-absence-${notice.id}-${dedupeSuffix}`,
      url: "/landlord?view=tenants",
      metadata: { noticeId: notice.id }
    });
    if (notification) {
      void pushNotificationService.notifyUserIds(recipientUserIds, {
        title: notification.title,
        body: notification.message,
        level: notification.level,
        tag: notification.dedupeKey ?? `owner-alert-${notification.id}`,
        url: notification.url ?? "/landlord"
      });
    }
  };

  // Meter photos are uploaded under /uploads/meters/<building>/<house>/.
  const isOwnMeterPhoto = (url: string, buildingId: string, houseNumber: string) => {
    let pathname = "";
    try {
      pathname = new URL(url, "http://local").pathname;
    } catch {
      return false;
    }
    const prefix = `/uploads/meters/${normalizeUploadFolderSegment(buildingId, "building")}/${normalizeUploadFolderSegment(houseNumber, "house")}/`;
    return pathname.startsWith(prefix) && !pathname.includes("..");
  };

  const notifyTenantOfAbsence = (notice: AbsenceNotice, title: string, body: string) => {
    if (!notice.tenantUserId) return;
    void pushNotificationService.notifyUserIds([notice.tenantUserId], {
      title,
      body,
      level: "info",
      tag: `house-absence-${notice.id}-${notice.status}`,
      url: "/resident"
    });
  };

  const mapHouseMoveOutNotice = (notice: {
    id: string;
    buildingId: string;
    houseNumber: string;
    tenancyId: string;
    residentUserId: string;
    residentName: string;
    title: string;
    body: string;
    moveOutDate: Date | null;
    issuedByRole: string;
    issuedByName: string;
    issuedAt: Date;
    acknowledgedAt: Date | null;
    acknowledgedByUserId: string | null;
    acknowledgmentNote: string | null;
    smsSentCount: number;
    smsFailedCount: number;
  }) => ({
    id: notice.id,
    buildingId: notice.buildingId,
    houseNumber: notice.houseNumber,
    tenancyId: notice.tenancyId,
    residentUserId: notice.residentUserId,
    residentName: notice.residentName,
    title: notice.title,
    body: notice.body,
    moveOutDate: notice.moveOutDate?.toISOString().slice(0, 10),
    issuedByRole: notice.issuedByRole,
    issuedByName: notice.issuedByName,
    issuedAt: notice.issuedAt.toISOString(),
    status: notice.acknowledgedAt ? "acknowledged" : "awaiting_acknowledgment",
    acknowledgedAt: notice.acknowledgedAt?.toISOString(),
    acknowledgedByUserId: notice.acknowledgedByUserId ?? undefined,
    acknowledgmentNote: notice.acknowledgmentNote ?? undefined,
    smsSentCount: notice.smsSentCount,
    smsFailedCount: notice.smsFailedCount
  });

  app.get("/api/user/move-out-notices", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      if (!repositoryContext.prisma) return res.status(503).json({ error: "Notices are unavailable." });
      const notices = await repositoryContext.prisma.houseMoveOutNotice.findMany({
        where: {
          buildingId: normalizeBuildingId(session.buildingId),
          houseNumber: normalizeHouseNumber(session.houseNumber),
          residentUserId: session.userId
        },
        orderBy: { issuedAt: "desc" },
        take: 20
      });
      return res.json({ data: notices.map(mapHouseMoveOutNotice) });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/move-out-notices/:id/acknowledge", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      if (!repositoryContext.prisma) return res.status(503).json({ error: "Notices are unavailable." });
      const id = String(req.params.id ?? "").trim();
      const notice = await repositoryContext.prisma.houseMoveOutNotice.findFirst({
        where: {
          id,
          buildingId: normalizeBuildingId(session.buildingId),
          houseNumber: normalizeHouseNumber(session.houseNumber),
          residentUserId: session.userId
        }
      });
      if (!notice) return res.status(404).json({ error: "Move-out notice not found." });
      if (notice.acknowledgedAt) return res.status(409).json({ error: "Receipt has already been acknowledged." });
      const acknowledgedAt = new Date();
      const acknowledgmentNote = String(req.body?.note ?? "").trim().slice(0, 500) || null;
      const updated = await repositoryContext.prisma.houseMoveOutNotice.updateMany({
        where: { id: notice.id, residentUserId: session.userId, acknowledgedAt: null },
        data: {
          acknowledgedAt,
          acknowledgedByUserId: session.userId,
          acknowledgmentNote
        }
      });
      if (updated.count !== 1) return res.status(409).json({ error: "Receipt has already been acknowledged." });
      const saved = await repositoryContext.prisma.houseMoveOutNotice.findUnique({ where: { id: notice.id } });
      if (!saved) return res.status(404).json({ error: "Move-out notice not found." });
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        tenancyId: notice.tenancyId,
        action: "move_out.notice.receipt_acknowledged",
        summary: `Resident acknowledged receipt of management notice: ${notice.title}.`,
        actor: { userId: session.userId, role: "tenant", name: notice.residentName },
        metadata: { noticeId: notice.id, acknowledgedAt: acknowledgedAt.toISOString() }
      });
      return res.json({ data: mapHouseMoveOutNotice(saved) });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/buildings/:buildingId/houses/:houseNumber/move-out-notices", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (!repositoryContext.prisma) return res.status(503).json({ error: "Notices require the database." });
      const buildingId = String(req.params.buildingId ?? "").trim();
      const building = await store.getBuilding(buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const houseNumber = normalizeHouseNumber(houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber);
      const notices = await repositoryContext.prisma.houseMoveOutNotice.findMany({
        where: { buildingId: building.id, houseNumber },
        orderBy: { issuedAt: "desc" },
        take: 20
      });
      return res.json({ data: notices.map(mapHouseMoveOutNotice), role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/houses/:houseNumber/move-out-notices", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") return res.status(403).json({ error: "Caretaker accounts cannot issue formal move-out notices." });
      if (!repositoryContext.prisma) return res.status(503).json({ error: "Notices require the database." });
      if (!smsNotificationService.isEnabled()) return res.status(503).json({ error: "SMS is not set up yet." });
      if (smsHeldForBuilding(String(req.params.buildingId ?? "").trim())) return res.status(403).json({ error: smsHeldMessage });
      const buildingId = String(req.params.buildingId ?? "").trim();
      const building = await store.getBuilding(buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const houseNumber = normalizeHouseNumber(houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber);
      const title = String(req.body?.title ?? "").trim().slice(0, 120);
      const body = String(req.body?.body ?? "").trim();
      const moveOutDateText = String(req.body?.moveOutDate ?? "").trim();
      if (!title) return res.status(400).json({ error: "Enter a notice title." });
      if (!body || body.length > 4000) return res.status(400).json({ error: "Enter notice details up to 4,000 characters." });
      if (moveOutDateText && !isValidDate(moveOutDateText)) return res.status(400).json({ error: "Choose a valid move-out date." });
      const tenancy = await repositoryContext.prisma.tenancy.findFirst({
        where: {
          buildingId: building.id,
          active: true,
          unit: { houseNumber, isActive: true }
        },
        select: {
          id: true,
          userId: true,
          user: { select: { fullName: true, status: true } }
        },
        orderBy: { createdAt: "desc" }
      });
      if (!tenancy || tenancy.user.status !== "active") return res.status(404).json({ error: "No active resident was found in this house." });
      const recipients = await listRoomMessageRecipients(building.id, houseNumber);
      if (!recipients.length) return res.status(404).json({ error: "No active resident phone number was found for this house." });
      const actor = actorFromLandlordContext(context);
      const notice = await repositoryContext.prisma.houseMoveOutNotice.create({
        data: {
          buildingId: building.id,
          houseNumber,
          tenancyId: tenancy.id,
          residentUserId: tenancy.userId,
          residentName: tenancy.user.fullName,
          title,
          body,
          moveOutDate: moveOutDateText ? new Date(`${moveOutDateText}T00:00:00.000Z`) : null,
          issuedByUserId: actor.userId ?? null,
          issuedByRole: actor.role || context.role,
          issuedByName: actor.name || "Management"
        }
      });
      const smsBody = `Move-out notice for House ${houseNumber} from management. Review and acknowledge: https://housing.captyn.shop/resident`;
      let smsSentCount = 0;
      let smsFailedCount = 0;
      for (const [index, recipient] of recipients.entries()) {
        const tag = `move-out-notice-${notice.id}-${index + 1}`;
        try {
          await smsNotificationService.send({ to: recipient.recipientPhone, message: smsBody, tag });
          smsSentCount += 1;
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(), source: "manual", category: "general",
            status: "sent", recipientKind: "room", recipientUserId: tenancy.userId,
            recipientName: tenancy.user.fullName, recipientPhone: recipient.recipientPhone,
            buildingId: building.id, buildingName: building.name, houseNumber,
            body: smsBody, tag, actor
          });
        } catch (error) {
          smsFailedCount += 1;
          outboundMessageService.record({
            provider: smsNotificationService.getProvider(), source: "manual", category: "general",
            status: "failed", recipientKind: "room", recipientUserId: tenancy.userId,
            recipientName: tenancy.user.fullName, recipientPhone: recipient.recipientPhone,
            buildingId: building.id, buildingName: building.name, houseNumber,
            body: smsBody, tag, actor,
            error: error instanceof Error ? error.message : "SMS delivery failed."
          });
        }
      }
      const updated = await repositoryContext.prisma.houseMoveOutNotice.update({
        where: { id: notice.id },
        data: { smsSentCount, smsFailedCount }
      });
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber,
        tenancyId: tenancy.id,
        action: "move_out.notice.issued",
        summary: `Management issued move-out notice: ${title}. SMS sent to ${smsSentCount} recipient${smsSentCount === 1 ? "" : "s"}.`,
        actor,
        metadata: {
          noticeId: notice.id,
          moveOutDate: moveOutDateText || null,
          smsSentCount,
          smsFailedCount
        }
      });
      return res.status(201).json({
        data: mapHouseMoveOutNotice(updated),
        message: smsFailedCount > 0
          ? `Notice saved. SMS reached ${smsSentCount} of ${recipients.length} recipients; ${smsFailedCount} failed.`
          : `Notice issued and SMS sent to ${smsSentCount} recipient${smsSentCount === 1 ? "" : "s"}.`
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/absence-notices", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      return res.json({ data: listAbsenceNoticesFor(session.buildingId, session.houseNumber).slice(0, 10) });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/absence-notices", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      const kind = req.body?.kind === "move_out" ? "move_out" : req.body?.kind === "away" ? "away" : null;
      if (!kind) {
        return res.status(400).json({ error: "Choose going away or moving out." });
      }
      const input = {
        kind,
        leaveDate: String(req.body?.leaveDate ?? "").trim(),
        returnDate: kind === "away" ? String(req.body?.returnDate ?? "").trim() : undefined,
        meterReading: Number(req.body?.meterReading),
        meterPhotoUrl: String(req.body?.meterPhotoUrl ?? "").trim()
      } as const;
      const today = nairobiToday();
      const problem = validateAbsenceRequest(input, today);
      if (problem) {
        return res.status(400).json({ error: problem });
      }
      if (!isOwnMeterPhoto(input.meterPhotoUrl, session.buildingId, session.houseNumber)) {
        return res.status(400).json({ error: "Upload the meter photo again." });
      }
      if (listAbsenceNoticesFor(session.buildingId, session.houseNumber).some(isOpenAbsenceNotice)) {
        return res.status(409).json({ error: "You already have a notice open. Cancel it or wait for it to be closed first." });
      }
      const account = userAccountService
        ? await userAccountService.getSession(readUserSessionToken(req))
        : null;
      const submittedAt = new Date().toISOString();
      const notice: AbsenceNotice = {
        id: randomUUID(),
        buildingId: normalizeBuildingId(session.buildingId),
        houseNumber: normalizeHouseNumber(session.houseNumber),
        tenantUserId: session.userId,
        tenantName: account?.fullName || undefined,
        kind,
        leaveDate: input.leaveDate,
        returnDate: input.returnDate,
        leaveMeter: { reading: input.meterReading, photoUrl: input.meterPhotoUrl, at: submittedAt },
        note: String(req.body?.note ?? "").trim().slice(0, 280) || undefined,
        status: "pending",
        submittedAt,
        shortNotice: kind === "move_out" && isShortNotice(today, input.leaveDate)
      };
      houseAbsenceNotices.set(notice.id, notice);
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: `absence.${kind}.requested`,
        summary: `Tenant gave notice: ${absenceSummary(notice)}. Meter ${notice.leaveMeter.reading}.`,
        actor: { userId: session.userId, role: "tenant", name: notice.tenantName },
        metadata: { noticeId: notice.id, meter: notice.leaveMeter }
      });
      await notifyBuildingOfAbsence(
        notice,
        kind === "away" ? "Tenant going away" : "Tenant moving out",
        `House ${notice.houseNumber}${notice.tenantName ? ` (${notice.tenantName})` : ""}: ${absenceSummary(notice)}. Meter ${notice.leaveMeter.reading}. Check the photo and confirm.`,
        "requested"
      );
      return res.status(201).json({
        data: notice,
        message: notice.shortNotice
          ? "Sent. This is less than one month's notice, so the building may hold part of your deposit."
          : "Sent to management to confirm."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/absence-notices/:id/cancel", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      const notice = houseAbsenceNotices.get(String(req.params.id));
      if (!notice || notice.houseNumber !== normalizeHouseNumber(session.houseNumber) || notice.buildingId !== normalizeBuildingId(session.buildingId)) {
        return res.status(404).json({ error: "Notice not found." });
      }
      if (notice.status !== "pending") {
        return res.status(409).json({ error: "Only a notice that hasn't been confirmed yet can be cancelled. Ask management." });
      }
      notice.status = "cancelled";
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: `absence.${notice.kind}.cancelled`,
        summary: `Tenant cancelled the notice: ${absenceSummary(notice)}.`,
        actor: { userId: session.userId, role: "tenant", name: notice.tenantName }
      });
      return res.json({ data: notice });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/absence-notices/:id/return", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      const notice = houseAbsenceNotices.get(String(req.params.id));
      if (!notice || notice.houseNumber !== normalizeHouseNumber(session.houseNumber) || notice.buildingId !== normalizeBuildingId(session.buildingId)) {
        return res.status(404).json({ error: "Notice not found." });
      }
      if (notice.kind !== "away" || notice.status !== "confirmed") {
        return res.status(409).json({ error: "There is no confirmed time away to end." });
      }
      const date = String(req.body?.returnDate ?? "").trim();
      const reading = Number(req.body?.meterReading);
      const photoUrl = String(req.body?.meterPhotoUrl ?? "").trim();
      if (!isValidDate(date) || date < notice.leaveDate || date > nairobiToday()) {
        return res.status(400).json({ error: "Choose the day you came back." });
      }
      if (!isOwnMeterPhoto(photoUrl, session.buildingId, session.houseNumber)) {
        return res.status(400).json({ error: "Take a photo of the water meter." });
      }
      if (!Number.isFinite(reading) || reading < 0) {
        return res.status(400).json({ error: "Type the number shown on the water meter." });
      }
      notice.return = {
        date,
        meter: { reading, photoUrl, at: new Date().toISOString() },
        submittedAt: new Date().toISOString()
      };
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: "absence.away.back",
        summary: `Tenant says they are back on ${formatAbsenceDay(date)}. Meter ${reading} (was ${notice.leaveMeter.reading}).`,
        actor: { userId: session.userId, role: "tenant", name: notice.tenantName },
        metadata: { noticeId: notice.id, meter: notice.return.meter }
      });
      await notifyBuildingOfAbsence(
        notice,
        "Tenant is back",
        `House ${notice.houseNumber} is back on ${formatAbsenceDay(date)}. Meter ${reading} (was ${notice.leaveMeter.reading}). Check the photo and confirm.`,
        "back"
      );
      return res.json({ data: notice, message: "Sent to management to confirm." });
    } catch (error) {
      return next(error);
    }
  });

  const resolveAbsenceNoticeForManager = async (req: express.Request, res: express.Response) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) return null;
    const notice = houseAbsenceNotices.get(String(req.params.id));
    if (!notice) {
      res.status(404).json({ error: "Notice not found." });
      return null;
    }
    if (!(await canManageBuildingFromLandlordContext(context, notice.buildingId))) {
      res.status(403).json({ error: "Building access denied" });
      return null;
    }
    return { context, notice, actor: actorFromLandlordContext(context) };
  };

  app.get("/api/landlord/absence-notices", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const visibleBuildings = await listVisibleBuildingsForLandlordContext(context);
      const requested = typeof req.query.buildingId === "string" ? normalizeBuildingId(req.query.buildingId) : "";
      const data = visibleBuildings
        .filter((building) => !requested || building.id === requested)
        .flatMap((building) => listAbsenceNoticesFor(building.id))
        .filter((item) => item.status !== "cancelled")
        .slice(0, 200);
      return res.json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/absence-notices/:id/confirm", async (req, res, next) => {
    try {
      const resolved = await resolveAbsenceNoticeForManager(req, res);
      if (!resolved) return;
      const { notice, actor } = resolved;
      if (notice.status !== "pending") {
        return res.status(409).json({ error: "This notice was already handled." });
      }
      if (notice.kind === "away" && repositoryContext.prisma) {
        const pause = fullMonthsAway(notice.leaveDate, String(notice.returnDate));
        if (pause) {
          const hold = await repositoryContext.prisma.roomBillingHold.create({
            data: {
              buildingId: notice.buildingId,
              houseNumber: notice.houseNumber,
              scope: "utilities",
              utilityType: null,
              startMonth: pause.startMonth,
              endMonth: pause.endMonth,
              reason: `Away ${formatAbsenceDay(notice.leaveDate)} – ${formatAbsenceDay(String(notice.returnDate))}`,
              createdByUserId: actor.userId,
              createdByRole: actor.role,
              createdByName: actor.name
            }
          });
          await refreshRoomBillingHoldCache(true);
          notice.holdId = hold.id;
          notice.pauseFrom = pause.startMonth;
          notice.pauseTo = pause.endMonth;
        }
      }
      notice.status = "confirmed";
      notice.decidedAt = new Date().toISOString();
      notice.decidedByName = actor.name;
      notice.decidedByRole = actor.role;
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: `absence.${notice.kind}.confirmed`,
        summary: `Confirmed: ${absenceSummary(notice)}${notice.pauseFrom ? `. Utilities not billed ${notice.pauseFrom} to ${notice.pauseTo}; rent still billed` : ""}.`,
        actor,
        metadata: { noticeId: notice.id, holdId: notice.holdId ?? null }
      });
      notifyTenantOfAbsence(
        notice,
        "Notice confirmed",
        notice.kind === "away"
          ? `Your time away is confirmed. Rent is still due each month${notice.pauseFrom ? `; utilities pause for the whole months you're away` : ""}. Tap "I'm back" with a meter photo when you return.`
          : `Your move-out notice is confirmed. We're checking your deposit payment and will review the final account. If the deposit is confirmed, any refund due will be ready one month from the date of this notice.`
      );
      return res.json({ data: notice });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/absence-notices/:id/reject", async (req, res, next) => {
    try {
      const resolved = await resolveAbsenceNoticeForManager(req, res);
      if (!resolved) return;
      const { notice, actor } = resolved;
      const reason = String(req.body?.reason ?? "").trim().slice(0, 280);
      if (!reason) return res.status(400).json({ error: "Say why, so the tenant can fix it." });
      if (notice.status !== "pending" && !(notice.kind === "away" && notice.return && !notice.return.confirmedAt)) {
        return res.status(409).json({ error: "This notice was already handled." });
      }
      if (notice.status === "pending") {
        notice.status = "rejected";
        notice.rejectReason = reason;
        notice.decidedAt = new Date().toISOString();
        notice.decidedByName = actor.name;
        notice.decidedByRole = actor.role;
      } else {
        // A "back" report that doesn't match the photo: clear it so the tenant can send it again.
        notice.return = undefined;
      }
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: `absence.${notice.kind}.rejected`,
        summary: `Not confirmed: ${reason}`,
        actor,
        metadata: { noticeId: notice.id }
      });
      notifyTenantOfAbsence(notice, "Notice not confirmed", reason);
      return res.json({ data: notice });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/absence-notices/:id/confirm-return", async (req, res, next) => {
    try {
      const resolved = await resolveAbsenceNoticeForManager(req, res);
      if (!resolved) return;
      const { notice, actor } = resolved;
      if (notice.kind !== "away" || notice.status !== "confirmed" || !notice.return || notice.return.confirmedAt) {
        return res.status(409).json({ error: "There is no return waiting to be confirmed." });
      }
      const back = notice.return;
      // Utilities pause only for the whole months actually away.
      const pause = fullMonthsAway(notice.leaveDate, back.date);
      if (notice.holdId && repositoryContext.prisma) {
        if (pause) {
          await repositoryContext.prisma.roomBillingHold.update({
            where: { id: notice.holdId },
            data: { startMonth: pause.startMonth, endMonth: pause.endMonth }
          });
        } else {
          await repositoryContext.prisma.roomBillingHold.update({
            where: { id: notice.holdId },
            data: {
              canceledAt: new Date(),
              canceledByUserId: actor.userId,
              canceledByRole: actor.role,
              canceledByName: actor.name,
              cancelReason: "Came back before a whole month away"
            }
          });
        }
        await refreshRoomBillingHoldCache(true);
        // Months no longer paused get their standard charge.
        await ensureRecurringUtilityBillsCurrent("absence-return", {
          buildingId: notice.buildingId,
          houseNumber: notice.houseNumber
        });
      }
      notice.pauseFrom = pause?.startMonth;
      notice.pauseTo = pause?.endMonth;

      // Water used while away: per unit, no included units.
      const rate = getMeterReadingRates(notice.buildingId).water ?? 0;
      const usage = awayUsage(notice.leaveMeter.reading, back.meter.reading, rate);
      if (usage.chargeKsh > 0) {
        const billingMonth = back.date.slice(0, 7);
        const dueDate = new Date(Date.parse(`${back.date}T20:59:00.000Z`) + 7 * 24 * 60 * 60 * 1000).toISOString();
        utilityBillingService.addBillCharge({
          utilityType: "water",
          buildingId: notice.buildingId,
          houseNumber: notice.houseNumber,
          billingMonth,
          amountKsh: usage.chargeKsh,
          dueDate,
          note: `Water used while away: ${usage.units} units × KSh ${rate}`
        });
        await persistUtilityBillingStateNow();
      }
      back.confirmedAt = new Date().toISOString();
      back.confirmedByName = actor.name;
      back.unitsUsedWhileAway = usage.units;
      back.chargedKsh = usage.chargeKsh;
      notice.status = "returned";
      await persistHouseAbsenceNotices();
      await recordRoomAccountAuditEvent({
        buildingId: notice.buildingId,
        houseNumber: notice.houseNumber,
        action: "absence.away.returned",
        summary: `Back on ${formatAbsenceDay(back.date)}. ${pause ? `Utilities not billed ${pause.startMonth} to ${pause.endMonth}.` : "No whole month away, so utilities were billed as usual."} Water used while away: ${usage.units} units${usage.chargeKsh > 0 ? `, KSh ${usage.chargeKsh.toLocaleString("en-US")} added` : ""}.`,
        actor,
        metadata: { noticeId: notice.id, units: usage.units, chargeKsh: usage.chargeKsh }
      });
      notifyTenantOfAbsence(
        notice,
        "Welcome back",
        usage.chargeKsh > 0
          ? `The meter shows ${usage.units} units used while you were away: KSh ${usage.chargeKsh.toLocaleString("en-US")} added to this month's water bill.`
          : "Your return is confirmed. Billing is back to normal."
      );
      return res.json({ data: notice });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/payment-reports", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) return;
      if (!requireResidentBillingAccess(res, session)) return;

      const parsed = residentPaymentReportSchema.parse(req.body);
      const paymentType = parsed.paymentType;
      if (rejectIfModuleOff(res, session.buildingId, manualPostingModuleFor(paymentType))) return;
      const utilityType = paymentType === "utilities" ? parsed.utilityType : undefined;
      const amountKsh = parsed.amountKsh;
      const provider = parsed.provider;
      const providerReference = parsed.providerReference?.trim() ?? "";
      const note = parsed.note?.trim() ?? "";
      const paidAt = new Date(parsed.paidAt);
      if (!utilityType && paymentType === "utilities") {
        return res.status(400).json({ error: "Choose water or electricity for this utility payment." });
      }
      if (Number.isNaN(paidAt.getTime()) || paidAt.getTime() > Date.now() + 5 * 60_000) {
        return res.status(400).json({ error: "Enter a valid payment date." });
      }
      const normalizedProviderReference = providerReference;
      const duplicateReport = Boolean(normalizedProviderReference) && [...residentPaymentReports.values()].some((item) =>
        item.buildingId === normalizeBuildingId(session.buildingId) &&
        item.providerReference?.toLowerCase() === normalizedProviderReference.toLowerCase() &&
        item.status !== "rejected"
      );
      const duplicatePosted = !normalizedProviderReference
        ? false
        : paymentType === "rent"
          ? rentLedgerService.listPayments({ buildingId: session.buildingId, houseNumber: session.houseNumber }).some((item) => item.providerReference.toLowerCase() === normalizedProviderReference.toLowerCase())
          : paymentType === "utilities"
            ? utilityBillingService.listPayments({ buildingId: session.buildingId, houseNumber: session.houseNumber }).some((item) => item.providerReference?.toLowerCase() === normalizedProviderReference.toLowerCase())
            : [
                ...rentLedgerService.listPayments({ buildingId: session.buildingId, houseNumber: session.houseNumber }).map((item) => item.providerReference),
                ...utilityBillingService.listPayments({ buildingId: session.buildingId, houseNumber: session.houseNumber }).map((item) => item.providerReference ?? "")
              ].some((reference) => reference.toLowerCase() === normalizedProviderReference.toLowerCase());
      if (duplicateReport || duplicatePosted) {
        return res.status(409).json({ error: "That payment reference has already been submitted or recorded." });
      }

      const account = userAccountService
        ? await userAccountService.getSession(readUserSessionToken(req))
        : null;
      const report: ResidentPaymentReportRecord = {
        id: randomUUID(),
        buildingId: normalizeBuildingId(session.buildingId),
        houseNumber: normalizeHouseNumber(session.houseNumber),
        residentUserId: session.userId,
        residentName: account?.fullName || "Resident",
        residentPhone: session.phoneNumber,
        paymentType,
        utilityType,
        amountKsh,
        provider: provider as ResidentPaymentReportRecord["provider"],
        providerReference: normalizedProviderReference || undefined,
        paidAt: paidAt.toISOString(),
        receivedByName: parsed.receivedByName?.trim() || undefined,
        note: note || undefined,
        status: "pending",
        submittedAt: new Date().toISOString()
      };
      residentPaymentReports.set(report.id, report);
      persistRuntimeQueuesState();
      return res.status(201).json({ data: report, message: "Payment sent to management for confirmation." });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/rent-due", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    if (!hasResidentBillingAccess(session)) {
      return res.json({
        data: null,
        message: RESIDENT_BILLING_LOCKED_MESSAGE
      });
    }

    const paymentAccess = paymentAccessService.getForBuilding(session.buildingId);
    if (!paymentAccess.rentEnabled) {
      return res.json({
        data: null,
        message: "Rent is currently disabled by your landlord for this building."
      });
    }

    enqueueResidentBillingNotifications(session.buildingId, session.houseNumber);

    const residentRentProfile = await buildResidentRentProfile(session);
    const expenseBalanceKsh = [...buildingExpenditures.values()].reduce((sum, item) => {
      const itemHouseNumber = item.houseNumber
        ? normalizeHouseNumber(item.houseNumber)
        : "";
      if (
        item.buildingId !== normalizeBuildingId(session.buildingId) ||
        !isResidentChargeableExpenditure(item) ||
        itemHouseNumber !== normalizeHouseNumber(session.houseNumber)
      ) {
        return sum;
      }

      return sum + Math.max(0, Number(item.amountKsh ?? 0));
    }, 0);
    const data = residentRentProfile.rentDue
      ? {
          ...residentRentProfile.rentDue,
          expenseBalanceKsh,
          expenseArrearsKsh: expenseBalanceKsh,
          totalRoomBalanceKsh:
            Math.max(0, Number(residentRentProfile.rentDue.balanceKsh ?? 0)) +
            expenseBalanceKsh
        }
      : null;
    const balanceAdjustment =
      (await listBalanceAuditByHouse(session.buildingId, session.houseNumber).catch(() => null))
        ?.get(normalizeHouseNumber(session.houseNumber))?.lastAdjustment ?? null;
    return res.json({
      data: data
        ? {
            ...data,
            balanceAdjustment: balanceAdjustment
              ? {
                  kind: balanceAdjustment.kind,
                  reason: balanceAdjustment.reason,
                  adjustedAt: balanceAdjustment.adjustedAt
                }
              : null
          }
        : data,
      message: data
        ? undefined
        : residentRentProfile.message
    });
  });

  app.get("/api/user/notification-preferences", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    return res.json({
      data: {
        sms: {
          enabled: smsNotificationService.isEnabled(),
          senderId: smsNotificationService.getSenderId(),
          phoneMask: maskPhone(session.phoneNumber),
          preferences: residentNotificationPreferenceService.getForUser(session.userId)
        }
      }
    });
  });

  app.patch("/api/user/notification-preferences", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      const parsed = updateResidentNotificationPreferencesSchema.parse(req.body);
      const preferences = residentNotificationPreferenceService.updateForUser(
        session.userId,
        parsed
      );

      return res.json({
        data: {
          sms: {
            enabled: smsNotificationService.isEnabled(),
            senderId: smsNotificationService.getSenderId(),
            phoneMask: maskPhone(session.phoneNumber),
            preferences
          }
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  // CAPTYN WiFi asks whether a tenant's house is in good standing before a
  // tenants-only promo (see services/houseStanding.ts). Same shared token as
  // the Housing -> WiFi integration.
  app.post("/api/internal/wifi/house-standing", async (req, res, next) => {
    try {
      const expectedToken = String(process.env.CAPTYN_WIFI_INTEGRATION_TOKEN ?? "").trim();
      if (!expectedToken) {
        return res.status(503).json({ error: "CAPTYN_WIFI_INTEGRATION_TOKEN is not set on this server." });
      }
      const suppliedToken = createHash("sha256").update(String(req.header("x-captyn-wifi-token") ?? "").trim()).digest();
      if (!timingSafeEqual(suppliedToken, createHash("sha256").update(expectedToken).digest())) {
        return res.status(401).json({ error: "Invalid CAPTYN WiFi token." });
      }
      if (!repositoryContext.prisma) {
        return res.status(503).json({ error: "House standing needs the database." });
      }
      const buildingId = normalizeBuildingId(String(req.body?.buildingId ?? ""));
      const variants = phoneVariants(String(req.body?.phone ?? ""));
      const identityNumber = String(req.body?.identityNumber ?? "").trim();
      if (!buildingId || variants.length === 0) {
        return res.status(400).json({ error: "Send a buildingId and a Kenyan phone number." });
      }
      if (identityNumber.length > 80) {
        return res.status(400).json({ error: "ID or passport number must be 80 characters or fewer." });
      }

      const tenancy = await repositoryContext.prisma.tenancy.findFirst({
        where: { buildingId, active: true, unit: { isActive: true }, user: { phone: { in: variants } } },
        select: { id: true, unit: { select: { houseNumber: true } } },
        orderBy: { createdAt: "desc" }
      });
      if (!tenancy) {
        const standing: HouseStanding = { eligible: false, reason: "not_a_tenant" };
        return res.json({ data: standing });
      }

      const houseNumber = normalizeHouseNumber(tenancy.unit.houseNumber);
      const { agreement, standing } = await getHouseStandingForTenancy(buildingId, houseNumber, tenancy.id);
      if (identityNumber) {
        const normalizeIdentity = (value: string | null | undefined) =>
          String(value ?? "").replace(/[\s-]/g, "").toUpperCase();
        const recordedIdentity = normalizeIdentity(agreement?.identityNumber);
        const suppliedIdentity = normalizeIdentity(identityNumber);
        if (!recordedIdentity || recordedIdentity !== suppliedIdentity) {
          const standing: HouseStanding = { eligible: false, reason: "identity_mismatch", houseNumber, tenancyId: tenancy.id };
          return res.json({ data: standing });
        }
      }

      // The building's name lets WiFi word a tenants-only offer for any building.
      const building = await store.getBuilding(buildingId).catch(() => null);
      return res.json({ data: { ...standing, tenancyId: tenancy.id, buildingName: building?.name } });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/internal/notifications/billing/sweep", async (_req, res, next) => {
    try {
      const providedToken = String(
        _req.header("x-notification-sweep-token") ?? ""
      ).trim();
      if (!notificationSweepToken) {
        return res.status(503).json({
          error: "Notification sweep token is not configured on this server."
        });
      }

      if (providedToken !== notificationSweepToken) {
        return res.status(401).json({ error: "Invalid notification sweep token." });
      }

      const scopeKeys = new Set<string>();
      for (const item of rentLedgerService.listCollectionStatus(5_000)) {
        scopeKeys.add(`${item.buildingId}::${item.houseNumber}`);
      }
      for (const item of utilityBillingService.listBills({ limit: 5_000 })) {
        scopeKeys.add(`${item.buildingId}::${item.houseNumber}`);
      }

      let rentNotificationsCreated = 0;
      let utilityNotificationsCreated = 0;
      let notificationsCreated = 0;
      for (const scopeKey of scopeKeys) {
        const separator = scopeKey.indexOf("::");
        const buildingId = scopeKey.slice(0, separator);
        const houseNumber = scopeKey.slice(separator + 2);
        const outcome = enqueueResidentBillingNotifications(buildingId, houseNumber);
        rentNotificationsCreated += outcome.rentInsertedCount;
        utilityNotificationsCreated += outcome.utilityInsertedCount;
        notificationsCreated += outcome.insertedCount;
        const rentBalanceKsh = Math.max(0, Math.round(Number(rentLedgerService.getRentDue(buildingId, houseNumber)?.balanceKsh ?? 0)));
        const arrangement = getRentPaymentArrangement(buildingId, houseNumber, rentBalanceKsh);
        if (arrangement && rentBalanceKsh > 0) {
          const today = new Date().toISOString().slice(0, 10);
          const tomorrowDate = new Date(today + "T00:00:00.000Z");
          tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
          const tomorrow = tomorrowDate.toISOString().slice(0, 10);
          const notification = arrangement.status === "active" && arrangement.promisedDate === today
            ? { title: "Rent payment promise due today", message: "Today is your agreed rent payment date. Please pay the outstanding KSh " + rentBalanceKsh.toLocaleString("en-US") + " today. This promise will not be extended automatically. If already paid, please disregard.", level: "warning" as const, dedupeKey: "rent-promise-due-" + arrangement.id }
            : arrangement.status === "active" && arrangement.promisedDate === tomorrow
              ? { title: "Rent payment due tomorrow", message: "Reminder: you agreed to pay KSh " + rentBalanceKsh.toLocaleString("en-US") + " by " + arrangement.promisedDate + ". Please make the payment by then. If already paid, please disregard.", level: "warning" as const, dedupeKey: "rent-promise-reminder-" + arrangement.id }
              : arrangement.status === "missed"
              ? { title: "Rent payment arrangement missed", message: "We have not received the rent payment agreed by " + arrangement.promisedDate + ". Your outstanding balance is KSh " + rentBalanceKsh.toLocaleString("en-US") + ". Please contact management to update your payment plan.", level: "warning" as const, dedupeKey: "rent-promise-missed-" + arrangement.id }
              : null;
          if (notification) {
            const promiseInserted = userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [{ ...notification, source: "rent", createdAt: new Date().toISOString() }]).length;
            rentNotificationsCreated += promiseInserted;
            notificationsCreated += promiseInserted;
          }
        }
      }

      return res.json({
        data: {
          scopesChecked: scopeKeys.size,
          rentNotificationsCreated,
          utilityNotificationsCreated,
          notificationsCreated
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/payment-access-controls", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    if (!hasResidentBillingAccess(session)) {
      return res.json({
        data: {
          rentEnabled: false,
          waterEnabled: false,
          electricityEnabled: false,
          rentConfigured: false,
          locked: true
        },
        message: RESIDENT_BILLING_LOCKED_MESSAGE
      });
    }

    const residentRentProfile = await buildResidentRentProfile(session);
    const baseAccess = paymentAccessService.getForBuilding(session.buildingId);
    const data = {
      ...baseAccess,
      rentConfigured: residentRentProfile.rentConfigured,
      rentEnabled: baseAccess.rentEnabled && residentRentProfile.rentConfigured
    };
    return res.json({ data });
  });

  app.post("/api/user/rent/payments/mpesa/initialize", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!requireResidentBillingAccess(res, session)) {
        return;
      }

      if (!requirePaymentChannelEnabled(res, session, "rent")) {
        return;
      }

      const parsed = initializeRentMpesaPaymentSchema.parse(req.body);
      const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
        session.buildingId,
        "/api/payments/mpesa/rent-callback"
      );
      const mpesaConfig = buildingPaymentProfile.config;
      if (!buildingPaymentProfile.publicProfile || !mpesaConfig) {
        return res.status(503).json({
          error:
            "M-PESA payment profile is not available for this building. Ask management to update payment routing."
        });
      }

      if (!mpesaConfig.enabled) {
        return res.status(503).json({
          error: "M-PESA STK is disabled for this building payment profile."
        });
      }

      if (!mpesaConfig.isConfigured) {
        return res.status(503).json({
          error: "M-PESA STK is not fully configured for this building payment profile.",
          missing: mpesaConfig.missing
        });
      }

      const paymentPhone = parsed.phoneNumber?.trim() || session.phoneNumber;
      const formattedPhone = formatDarajaMsisdn(paymentPhone);
      if (!formattedPhone) {
        return res.status(400).json({
          error: "Invalid Kenyan phone number for M-PESA STK push."
        });
      }

      const initiatedAt = new Date().toISOString();
      const billingMonth =
        parsed.billingMonth ??
        `${new Date(initiatedAt).getUTCFullYear()}-${String(
          new Date(initiatedAt).getUTCMonth() + 1
        ).padStart(2, "0")}`;

      const callbackUrl = mpesaConfig.callbackUrl.includes("token=")
        ? mpesaConfig.callbackUrl
        : appendQueryParam(mpesaConfig.callbackUrl, "token", mpesaRentCallbackToken);

      const building = await store.getBuilding(session.buildingId);
      const buildingLabel =
        building?.name?.trim() || session.buildingId?.trim() || "Rent";
      const accountReference = buildRentAccountReference({
        houseNumber: session.houseNumber,
        assignment: buildingPaymentProfile.assignment,
        profile: buildingPaymentProfile.publicProfile
      });
      const client = new DarajaClient(mpesaConfig);
      const result = await client.initiateStkPush({
        amount: Math.round(parsed.amountKsh),
        phoneNumber: formattedPhone,
        accountReference,
        transactionDesc: `${buildingLabel} Rent ${billingMonth}`.slice(0, 80),
        callbackUrl
      });

      const checkoutRequestId =
        typeof result.CheckoutRequestID === "string"
          ? result.CheckoutRequestID.trim()
          : "";
      if (!checkoutRequestId) {
        return res.status(502).json({
          error: "M-PESA did not return a checkout request ID."
        });
      }

      const userSession = userAccountService
        ? await userAccountService.getSession(readUserSessionToken(req))
        : null;

      rememberRentStkRequest(checkoutRequestId, {
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        phoneNumber: normalizeKenyaPhone(paymentPhone),
        amountKsh: Math.round(parsed.amountKsh),
        billingMonth,
        initiatedAt,
        tenantUserId: userSession?.userId,
        tenantName: userSession?.fullName,
        paymentProfileId: buildingPaymentProfile.publicProfile.id,
        paymentProfileName: buildingPaymentProfile.publicProfile.name,
        paymentAccountReference: accountReference,
        paymentShortCode: buildingPaymentProfile.publicProfile.shortCode
      });

      return res.status(202).json({
        data: {
          paymentMethod: parsed.paymentMethod,
          checkoutRequestId,
          merchantRequestId:
            typeof result.MerchantRequestID === "string"
              ? result.MerchantRequestID
              : undefined,
          responseCode: result.ResponseCode,
          responseDescription: result.ResponseDescription,
          customerMessage: result.CustomerMessage,
          billingMonth,
          amountKsh: Math.round(parsed.amountKsh),
          phoneMask: maskPhone(normalizeKenyaPhone(paymentPhone)),
          paymentProfile: {
            id: buildingPaymentProfile.publicProfile.id,
            name: buildingPaymentProfile.publicProfile.name,
            shortCode: buildingPaymentProfile.publicProfile.shortCode,
            partyB: buildingPaymentProfile.publicProfile.partyB,
            accountReference
          }
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/rent/payments/mpesa/verify", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!requireResidentBillingAccess(res, session)) {
        return;
      }

      const parsed = verifyRentMpesaPaymentSchema.parse(req.body);
      const pending = pendingRentStkRequests.get(parsed.checkoutRequestId);
      if (!pending || pending.houseNumber !== session.houseNumber) {
        return res.status(200).json({
          data: {
            checkoutRequestId: parsed.checkoutRequestId,
            status: "unknown"
          },
          message:
            "Payment request was not found in active verification queue. Refresh your rent ledger."
        });
      }

      const throttleKey = `${session.houseNumber}:${parsed.checkoutRequestId}`;
      const now = Date.now();
      const rateSnapshot = mpesaVerifyWindow.get(throttleKey);
      if (
        rateSnapshot &&
        now - rateSnapshot.windowStartMs < MPESA_VERIFY_RATE_WINDOW_MS
      ) {
        if (rateSnapshot.count >= MPESA_VERIFY_RATE_MAX_PER_ID) {
          return res.status(429).json({
            error: "Too many M-PESA verification attempts. Please wait a moment."
          });
        }
        rateSnapshot.count += 1;
      } else {
        mpesaVerifyWindow.set(throttleKey, {
          windowStartMs: now,
          count: 1
        });
      }

      const paymentProfile = paymentProfileService.resolveProfile(
        pending.paymentProfileId,
        "/api/payments/mpesa/rent-callback"
      );
      const mpesaConfig = paymentProfile.config;
      if (!paymentProfile.publicProfile || !mpesaConfig) {
        return res.status(503).json({
          error: "M-PESA payment profile is not available for this request."
        });
      }
      if (!mpesaConfig.enabled || !mpesaConfig.isConfigured) {
        return res.status(503).json({
          error: "M-PESA STK is not configured for this payment profile.",
          missing: mpesaConfig.missing
        });
      }

      const client = new DarajaClient(mpesaConfig);
      const queryResult = await client.queryStkPush(parsed.checkoutRequestId);
      const resultCode = Number(queryResult?.ResultCode ?? Number.NaN);
      const resultDesc = String(
        queryResult?.ResultDesc || queryResult?.ResponseDescription || ""
      );

      if (Number.isFinite(resultCode) && resultCode === 0) {
        mpesaVerifyWindow.delete(throttleKey);

        return res.json({
          data: {
            checkoutRequestId: parsed.checkoutRequestId,
            status: "paid",
            billingMonth: pending.billingMonth,
            amountKsh: pending.amountKsh,
            resultCode,
            resultDesc: resultDesc || "Payment confirmed."
          },
          message:
            "M-PESA confirmed. Your rent ledger updates automatically when callback is processed."
        });
      }

      if (
        Number.isFinite(resultCode) &&
        TERMINAL_MPESA_FAILURE_CODES.has(resultCode)
      ) {
        pendingRentStkRequests.delete(parsed.checkoutRequestId);
        persistRuntimeQueuesState();
        mpesaVerifyWindow.delete(throttleKey);

        return res.status(200).json({
          data: {
            checkoutRequestId: parsed.checkoutRequestId,
            status: "failed",
            billingMonth: pending.billingMonth,
            amountKsh: pending.amountKsh,
            resultCode,
            resultDesc: resultDesc || "Payment was not completed."
          }
        });
      }

      return res.status(200).json({
        data: {
          checkoutRequestId: parsed.checkoutRequestId,
          status: "pending",
          billingMonth: pending.billingMonth,
          amountKsh: pending.amountKsh,
          resultCode: Number.isFinite(resultCode) ? resultCode : undefined,
          resultDesc: resultDesc || "Awaiting M-PESA callback."
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/user/rent/payments", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!requireResidentBillingAccess(res, session)) {
        return;
      }

      if (!requirePaymentChannelEnabled(res, session, "rent")) {
        return;
      }

      const parsed = createRentPaymentSchema.parse(req.body);
      const userSession = userAccountService
        ? await userAccountService.getSession(readUserSessionToken(req))
        : null;

      let tenantUserId: string | undefined;
      let tenantName: string | undefined;

      if (userSession) {
        tenantUserId = userSession.userId;
        tenantName = userSession.fullName;
      } else {
        const resolution = await resolveTenantByHouseAndPhone({
          houseNumber: session.houseNumber,
          phoneNumber: session.phoneNumber,
          buildingId: session.buildingId
        });

        if (!resolution || resolution.type === "none") {
          return res.status(404).json({
            error: "Tenant could not be resolved for this house/phone."
          });
        }

        if (resolution.type === "ambiguous") {
          return res.status(409).json({
            error: "Tenant resolution is ambiguous for this payment."
          });
        }

        tenantUserId = resolution.tenantUserId;
        tenantName = resolution.tenantName;
      }

      const paidAt = parsed.paidAt ?? new Date().toISOString();
      const billingMonth =
        parsed.billingMonth ??
        `${new Date(paidAt).getUTCFullYear()}-${String(
          new Date(paidAt).getUTCMonth() + 1
        ).padStart(2, "0")}`;
      const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
        session.buildingId,
        "/api/payments/mpesa/rent-callback"
      );

      const outcome = rentLedgerService.recordMpesaPayment({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        amountKsh: parsed.amountKsh,
        providerReference: parsed.providerReference,
        phoneNumber: session.phoneNumber,
        billingMonth,
        paidAt,
        tenantUserId,
        tenantName,
        paymentProfileId: buildingPaymentProfile.publicProfile?.id,
        paymentProfileName: buildingPaymentProfile.publicProfile?.name,
        paymentAccountReference: buildingPaymentProfile.assignment.accountReference
      });

      if (outcome.applied && outcome.snapshot) {
        userSupportService.enqueueSystemNotifications(session.buildingId, session.houseNumber, [
          {
            title: "Rent Payment Received",
            message: rentPaymentBalanceMessage(
              "M-PESA",
              outcome.event.amountKsh,
              outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
              outcome.event.depositAmountKsh ?? 0,
              { buildingId: session.buildingId, houseNumber: session.houseNumber }
            ),
            level: "success",
            source: "rent",
            dedupeKey: `rent-payment-${outcome.event.providerReference}`,
            smsTo: outcome.event.phoneNumber ? [outcome.event.phoneNumber] : undefined
          }
        ]);
      }

      const paymentStatus = outcome.snapshot
        ? outcome.snapshot.paymentStatus.toUpperCase()
        : "PENDING_PROFILE";

      return res.status(outcome.applied ? 201 : 202).json({
        data: {
          tenant: {
            userId: tenantUserId,
            name: tenantName
          },
          houseNumber: outcome.event.houseNumber,
          amountKsh: outcome.event.amountKsh,
          month: outcome.event.billingMonth,
          transactionReference: outcome.event.providerReference,
          timestamp: outcome.event.paidAt,
          receiptReference: outcome.event.providerReference,
          rentStatus: paymentStatus,
          applied: outcome.applied
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/rent-payments", async (req, res) => {
    const session = await getResidentSession(req, res);
    if (!session) {
      return;
    }

    if (!hasResidentBillingAccess(session)) {
      return res.json({
        data: [],
        message: RESIDENT_BILLING_LOCKED_MESSAGE
      });
    }

    const paymentAccess = paymentAccessService.getForBuilding(session.buildingId);
    if (!paymentAccess.rentEnabled) {
      return res.json({
        data: [],
        message: "Rent is currently disabled by your landlord for this building."
      });
    }

    const data = rentLedgerService.listPayments({
      buildingId: session.buildingId,
      houseNumber: session.houseNumber
    });
    return res.json({ data });
  });

  app.get("/api/user/utilities", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!hasResidentBillingAccess(session)) {
        return res.json({
          data: [],
          meters: [],
          latestReadings: [],
          message: RESIDENT_BILLING_LOCKED_MESSAGE
        });
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;

      await ensureRecurringUtilityBillsCurrent("resident.utility_bills", {
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        utilityType
      });

      const data = utilityBillingService.listResidentVisibleBillsForHouse(
        session.buildingId,
        session.houseNumber,
        utilityType,
        24
      );
      const hasHiddenUpcomingBalances = utilityBillingService.hasHiddenUpcomingBalancesForHouse(
        session.buildingId,
        session.houseNumber,
        utilityType
      );
      const meters = utilityBillingService.listMeters({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber
      });
      const latestReadings = utilityBillingService.listLatestReadingsForHouse(
        session.buildingId,
        session.houseNumber
      );

      return res.json({
        data,
        meters,
        latestReadings,
        message:
          data.length > 0
            ? undefined
            : hasHiddenUpcomingBalances
              ? "Your next utility bill will appear one week before the due date."
            : "Utility bills are not configured yet for this house number."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/user/utility-payments", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!hasResidentBillingAccess(session)) {
        return res.json({
          data: [],
          message: RESIDENT_BILLING_LOCKED_MESSAGE
        });
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;

      const data = utilityBillingService.listPayments({
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        utilityType,
        limit: 120
      });

      return res.json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.post(
    "/api/user/utilities/:utilityType/payments/mpesa/initialize",
    async (req, res, next) => {
      try {
        const session = await getResidentSession(req, res);
        if (!session) {
          return;
        }

        if (!requireResidentBillingAccess(res, session)) {
          return;
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        if (!requirePaymentChannelEnabled(res, session, utilityType)) {
          return;
        }

        const parsed = initializeUtilityMpesaPaymentSchema.parse(req.body);
        await ensureRecurringUtilityBillsCurrent("resident.utility_mpesa_initialize", {
          buildingId: session.buildingId,
          houseNumber: session.houseNumber,
          utilityType
        });

        let preview;
        try {
          preview = utilityBillingService.previewPayment(
            utilityType,
            session.buildingId,
            session.houseNumber,
            {
              billingMonth: parsed.billingMonth,
              amountKsh: parsed.amountKsh
            }
          );
        } catch (error) {
          const message = error instanceof Error ? error.message : "Utility payment unavailable.";
          const status = message.includes("No ") ? 404 : 409;
          logHousingEvent("utility.mpesa_initialize.rejected", {
            buildingId: session.buildingId,
            houseNumber: session.houseNumber,
            utilityType,
            requestedBillingMonth: parsed.billingMonth ?? null,
            requestedAmountKsh: Math.round(parsed.amountKsh),
            reason: message
          });
          return res.status(status).json({ error: message });
        }

        const amountKsh = Math.round(parsed.amountKsh);
        const targetBill = preview.targetBill;
        const effectiveBill = preview.effectiveBill;
        const availableBalanceKsh = preview.availableBalanceKsh;

        if (amountKsh > availableBalanceKsh) {
          logHousingEvent("utility.mpesa_initialize.over_limit", {
            buildingId: session.buildingId,
            houseNumber: session.houseNumber,
            utilityType,
            requestedBillingMonth: parsed.billingMonth ?? null,
            requestedAmountKsh: amountKsh,
            availableBalanceKsh,
            candidateBillingMonths: preview.candidateBills.map((item) => ({
              billingMonth: item.billingMonth,
              balanceKsh: Math.round(Number(item.balanceKsh ?? 0))
            }))
          });
          return res.status(400).json({
            error: `Amount exceeds remaining ${utilityType} balance of KSh ${Math.round(
              availableBalanceKsh
            ).toLocaleString("en-US")}.`
          });
        }

        logHousingEvent("utility.mpesa_initialize.accepted", {
          buildingId: session.buildingId,
          houseNumber: session.houseNumber,
          utilityType,
          requestedBillingMonth: parsed.billingMonth ?? null,
          appliedStartingMonth: effectiveBill.billingMonth,
          requestedAmountKsh: amountKsh,
          availableBalanceKsh,
          candidateBillingMonths: preview.candidateBills.map((item) => ({
            billingMonth: item.billingMonth,
            balanceKsh: Math.round(Number(item.balanceKsh ?? 0))
          }))
        });

        const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
          session.buildingId,
          "/api/payments/mpesa/rent-callback"
        );
        const mpesaConfig = buildingPaymentProfile.config;
        if (!buildingPaymentProfile.publicProfile || !mpesaConfig) {
          return res.status(503).json({
            error:
              "M-PESA payment profile is not available for this building. Ask management to update payment routing."
          });
        }

        if (!mpesaConfig.enabled) {
          return res.status(503).json({
            error: "M-PESA STK is disabled for this building payment profile."
          });
        }

        if (!mpesaConfig.isConfigured) {
          return res.status(503).json({
            error: "M-PESA STK is not fully configured for this building payment profile.",
            missing: mpesaConfig.missing
          });
        }

        const paymentPhone = parsed.phoneNumber?.trim() || session.phoneNumber;
        const formattedPhone = formatDarajaMsisdn(paymentPhone);
        if (!formattedPhone) {
          return res.status(400).json({
            error: "Invalid Kenyan phone number for M-PESA STK push."
          });
        }

        const callbackUrl = mpesaConfig.callbackUrl.includes("token=")
          ? mpesaConfig.callbackUrl
          : appendQueryParam(mpesaConfig.callbackUrl, "token", mpesaRentCallbackToken);
        const initiatedAt = new Date().toISOString();
        const billingMonth = parsed.billingMonth ?? effectiveBill.billingMonth;
        const utilityRef = utilityType === "water" ? "WATER" : "POWER";
        const baseAccountReference = buildRentAccountReference({
          houseNumber: session.houseNumber,
          assignment: buildingPaymentProfile.assignment,
          profile: buildingPaymentProfile.publicProfile
        });
        const accountReference = buildingPaymentProfile.assignment.accountReference
          ? baseAccountReference
          : `${utilityRef}${baseAccountReference}`.slice(0, 12);
        const building = await store.getBuilding(session.buildingId);
        const buildingLabel =
          building?.name?.trim() || session.buildingId?.trim() || "Utility";

        const client = new DarajaClient(mpesaConfig);
        const result = await client.initiateStkPush({
          amount: amountKsh,
          phoneNumber: formattedPhone,
          accountReference,
          transactionDesc: `${buildingLabel} ${utilityRef} ${billingMonth}`.slice(0, 80),
          callbackUrl
        });

        const checkoutRequestId =
          typeof result.CheckoutRequestID === "string"
            ? result.CheckoutRequestID.trim()
            : "";
        if (!checkoutRequestId) {
          return res.status(502).json({
            error: "M-PESA did not return a checkout request ID."
          });
        }

        rememberUtilityStkRequest(checkoutRequestId, {
          utilityType,
          buildingId: session.buildingId,
          houseNumber: session.houseNumber,
          phoneNumber: normalizeKenyaPhone(paymentPhone),
          amountKsh,
          billingMonth,
          initiatedAt,
          paymentProfileId: buildingPaymentProfile.publicProfile.id,
          paymentProfileName: buildingPaymentProfile.publicProfile.name,
          paymentAccountReference: accountReference,
          paymentShortCode: buildingPaymentProfile.publicProfile.shortCode
        });

        return res.status(202).json({
          data: {
            paymentMethod: parsed.paymentMethod,
            utilityType,
            checkoutRequestId,
            merchantRequestId:
              typeof result.MerchantRequestID === "string"
                ? result.MerchantRequestID
                : undefined,
            responseCode: result.ResponseCode,
            responseDescription: result.ResponseDescription,
            customerMessage: result.CustomerMessage,
            billingMonth,
            amountKsh,
            targetBalanceKsh: Math.round(targetBill.balanceKsh),
            phoneMask: maskPhone(normalizeKenyaPhone(paymentPhone)),
            paymentProfile: {
              id: buildingPaymentProfile.publicProfile.id,
              name: buildingPaymentProfile.publicProfile.name,
              shortCode: buildingPaymentProfile.publicProfile.shortCode,
              partyB: buildingPaymentProfile.publicProfile.partyB,
              accountReference
            }
          }
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/user/utilities/:utilityType/payments/mpesa/verify",
    async (req, res, next) => {
      try {
        const session = await getResidentSession(req, res);
        if (!session) {
          return;
        }

        if (!requireResidentBillingAccess(res, session)) {
          return;
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const parsed = verifyUtilityMpesaPaymentSchema.parse(req.body);
        const pending = pendingUtilityStkRequests.get(parsed.checkoutRequestId);
        if (
          !pending ||
          pending.buildingId !== session.buildingId ||
          pending.houseNumber !== session.houseNumber ||
          pending.utilityType !== utilityType
        ) {
          return res.status(200).json({
            data: {
              checkoutRequestId: parsed.checkoutRequestId,
              status: "unknown"
            },
            message:
              "Payment request was not found in active verification queue. Refresh utility balances."
          });
        }

        const throttleKey = `${session.buildingId}:${session.houseNumber}:${utilityType}:${parsed.checkoutRequestId}`;
        const now = Date.now();
        const rateSnapshot = mpesaVerifyWindow.get(throttleKey);
        if (
          rateSnapshot &&
          now - rateSnapshot.windowStartMs < MPESA_VERIFY_RATE_WINDOW_MS
        ) {
          if (rateSnapshot.count >= MPESA_VERIFY_RATE_MAX_PER_ID) {
            return res.status(429).json({
              error: "Too many M-PESA verification attempts. Please wait a moment."
            });
          }
          rateSnapshot.count += 1;
        } else {
          mpesaVerifyWindow.set(throttleKey, {
            windowStartMs: now,
            count: 1
          });
        }

        const paymentProfile = paymentProfileService.resolveProfile(
          pending.paymentProfileId,
          "/api/payments/mpesa/rent-callback"
        );
        const mpesaConfig = paymentProfile.config;
        if (!paymentProfile.publicProfile || !mpesaConfig) {
          return res.status(503).json({
            error: "M-PESA payment profile is not available for this request."
          });
        }

        if (!mpesaConfig.enabled || !mpesaConfig.isConfigured) {
          return res.status(503).json({
            error: "M-PESA STK is not configured for this payment profile.",
            missing: mpesaConfig.missing
          });
        }

        const client = new DarajaClient(mpesaConfig);
        let queryResult;
        try {
          queryResult = await client.queryStkPush(parsed.checkoutRequestId);
        } catch (error) {
          const postedPayment = findRecentPostedUtilityPayment(pending);
          if (postedPayment) {
            pendingUtilityStkRequests.delete(parsed.checkoutRequestId);
            persistRuntimeQueuesState();
            mpesaVerifyWindow.delete(throttleKey);

            return res.status(200).json({
              data: {
                checkoutRequestId: parsed.checkoutRequestId,
                status: "paid",
                billingMonth: pending.billingMonth,
                utilityType,
                amountKsh: postedPayment.amountKsh,
                receiptReference: postedPayment.providerReference ?? parsed.checkoutRequestId,
                resultCode: 0,
                resultDesc: "Payment confirmed from your utility ledger."
              }
            });
          }

          const message =
            error instanceof Error
              ? error.message
              : "Live M-PESA verification is temporarily unavailable.";
          return res.status(200).json({
            data: {
              checkoutRequestId: parsed.checkoutRequestId,
              status: "pending",
              utilityType,
              billingMonth: pending.billingMonth,
              amountKsh: pending.amountKsh,
              resultDesc: message
            },
            message: "Live verification is temporarily unavailable. Check status again shortly."
          });
        }
        const resultCode = Number(queryResult?.ResultCode ?? Number.NaN);
        const resultDesc = String(
          queryResult?.ResultDesc || queryResult?.ResponseDescription || ""
        );

        if (Number.isFinite(resultCode) && resultCode === 0) {
          const receiptReference =
            typeof queryResult?.MpesaReceiptNumber === "string" &&
            queryResult.MpesaReceiptNumber.trim().length > 0
              ? queryResult.MpesaReceiptNumber.trim()
              : parsed.checkoutRequestId;

          mpesaVerifyWindow.delete(throttleKey);

          return res.json({
            data: {
              checkoutRequestId: parsed.checkoutRequestId,
              status: "paid",
              billingMonth: pending.billingMonth,
              utilityType,
              amountKsh: pending.amountKsh,
              receiptReference,
              resultCode,
              resultDesc:
                resultDesc ||
                "Payment confirmed. Utility ledger will update when callback is processed."
            }
          });
        }

        if (
          Number.isFinite(resultCode) &&
          TERMINAL_MPESA_FAILURE_CODES.has(resultCode)
        ) {
          pendingUtilityStkRequests.delete(parsed.checkoutRequestId);
          persistRuntimeQueuesState();
          mpesaVerifyWindow.delete(throttleKey);

          return res.status(200).json({
            data: {
              checkoutRequestId: parsed.checkoutRequestId,
              status: "failed",
              utilityType,
              billingMonth: pending.billingMonth,
              amountKsh: pending.amountKsh,
              resultCode,
              resultDesc: resultDesc || "Payment was not completed."
            }
          });
        }

        return res.status(200).json({
          data: {
            checkoutRequestId: parsed.checkoutRequestId,
            status: "pending",
            utilityType,
            billingMonth: pending.billingMonth,
            amountKsh: pending.amountKsh,
            resultCode: Number.isFinite(resultCode) ? resultCode : undefined,
            resultDesc: resultDesc || "Awaiting M-PESA callback."
          }
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post("/api/user/utilities/:utilityType/payments", async (req, res, next) => {
    try {
      const session = await getResidentSession(req, res);
      if (!session) {
        return;
      }

      if (!requireResidentBillingAccess(res, session)) {
        return;
      }

      const utilityType = utilityTypeSchema.parse(req.params.utilityType);
      if (!requirePaymentChannelEnabled(res, session, utilityType)) {
        return;
      }

      const parsed = recordUtilityPaymentSchema.parse(req.body);
      await ensureRecurringUtilityBillsCurrent("resident.utility_payment_direct", {
        buildingId: session.buildingId,
        houseNumber: session.houseNumber,
        utilityType
      });
      const data = await recordResidentUtilityPaymentAndNotify(
        utilityType,
        session.buildingId,
        session.houseNumber,
        parsed
      );

      return res.status(201).json({ data });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/payments/mpesa/rent-callback", async (req, res, next) => {
    try {
      if (!callbackTokenMatches(req, mpesaRentCallbackToken)) {
        return res.status(401).json({ error: "Invalid M-PESA callback token" });
      }

      const extracted = parseMpesaCallbackPayload(req.body);
      const pendingRentFromInit = extracted.checkoutRequestId
        ? pendingRentStkRequests.get(extracted.checkoutRequestId)
        : undefined;
      const pendingUtilityFromInit = extracted.checkoutRequestId
        ? pendingUtilityStkRequests.get(extracted.checkoutRequestId)
        : undefined;
      if (extracted.resultCode !== 0) {
        if (extracted.checkoutRequestId) {
          pendingRentStkRequests.delete(extracted.checkoutRequestId);
          pendingUtilityStkRequests.delete(extracted.checkoutRequestId);
          persistRuntimeQueuesState();
        }
        return res.status(202).json({
          received: true,
          applied: false,
          resultCode: extracted.resultCode,
          message: extracted.resultDesc ?? "M-PESA callback indicates non-success result."
        });
      }

      if (pendingUtilityFromInit) {
        const providerReference =
          extracted.providerReference ?? extracted.checkoutRequestId ?? randomUUID();
        const utilityData = await recordResidentUtilityPaymentAndNotify(
          pendingUtilityFromInit.utilityType,
          pendingUtilityFromInit.buildingId,
          pendingUtilityFromInit.houseNumber,
          {
            billingMonth: pendingUtilityFromInit.billingMonth,
            amountKsh: pendingUtilityFromInit.amountKsh,
            provider: "mpesa",
            providerReference,
            paidAt: extracted.paidAt ?? new Date().toISOString(),
            note: "M-PESA callback payment"
          }
        );

        const building = await store.getBuilding(pendingUtilityFromInit.buildingId);
        await enqueueOwnerSystemNotification({
          title: `${pendingUtilityFromInit.utilityType === "water" ? "Water" : "Electricity"} payment received`,
          message: `M-PESA payment of KSh ${pendingUtilityFromInit.amountKsh.toLocaleString("en-US")} was recorded for ${building?.name ?? pendingUtilityFromInit.buildingId}, House ${pendingUtilityFromInit.houseNumber}.`,
          action: "utility.payment.received",
          buildingId: pendingUtilityFromInit.buildingId,
          buildingName: building?.name,
          houseNumber: pendingUtilityFromInit.houseNumber,
          dedupeKey: `owner-utility-payment-${utilityData.event.id}`,
          metadata: {
            paymentId: utilityData.event.id,
            providerReference,
            amountKsh: pendingUtilityFromInit.amountKsh,
            paidAt: extracted.paidAt ?? new Date().toISOString(),
            utilityType: pendingUtilityFromInit.utilityType
          }
        });

        if (extracted.checkoutRequestId) {
          pendingUtilityStkRequests.delete(extracted.checkoutRequestId);
          persistRuntimeQueuesState();
        }

        return res.status(200).json({
          data: {
            event: utilityData.event,
            bill: utilityData.bill,
            utilityType: pendingUtilityFromInit.utilityType,
            receiptReference: providerReference
          },
          message: "Utility payment applied."
        });
      }

      const paidAt = extracted.paidAt ?? new Date().toISOString();
      const billingMonth =
        pendingRentFromInit?.billingMonth ??
        `${new Date(paidAt).getUTCFullYear()}-${String(
          new Date(paidAt).getUTCMonth() + 1
        ).padStart(2, "0")}`;

      let tenantUserId: string | undefined;
      let tenantName: string | undefined;
      let resolvedBuildingId: string | undefined;
      if (extracted.houseNumber && extracted.phoneNumber) {
        const resolution = await resolveTenantByHouseAndPhone({
          houseNumber: extracted.houseNumber,
          phoneNumber: extracted.phoneNumber,
          buildingId: pendingRentFromInit?.buildingId
        });
        if (resolution && resolution.type === "resolved") {
          tenantUserId = resolution.tenantUserId;
          tenantName = resolution.tenantName;
          resolvedBuildingId = resolution.buildingId;
        }
      }

      tenantUserId = tenantUserId ?? pendingRentFromInit?.tenantUserId;
      tenantName = tenantName ?? pendingRentFromInit?.tenantName;

      if (
        !extracted.houseNumber &&
        !pendingRentFromInit?.houseNumber &&
        extracted.checkoutRequestId
      ) {
        return res.status(202).json({
          received: true,
          applied: false,
          resultCode: extracted.resultCode,
          message: "No active rent/utility STK request matched this callback."
        });
      }

      const normalized = rentMpesaCallbackSchema.parse({
        buildingId: pendingRentFromInit?.buildingId ?? resolvedBuildingId,
        houseNumber: extracted.houseNumber ?? pendingRentFromInit?.houseNumber,
        amountKsh: extracted.amountKsh ?? pendingRentFromInit?.amountKsh,
        providerReference:
          extracted.providerReference ?? extracted.checkoutRequestId,
        phoneNumber: extracted.phoneNumber ?? pendingRentFromInit?.phoneNumber,
        paidAt,
        billingMonth,
        tenantUserId,
        tenantName,
        paymentProfileId: pendingRentFromInit?.paymentProfileId,
        paymentProfileName: pendingRentFromInit?.paymentProfileName,
        paymentAccountReference: pendingRentFromInit?.paymentAccountReference,
        rawPayload: req.body
      });

      const outcome = rentLedgerService.recordMpesaPayment(normalized);
      const settlementBuildingId =
        normalized.buildingId ?? pendingRentFromInit?.buildingId ?? resolvedBuildingId;

      if (outcome.applied && settlementBuildingId) {
        const building = await store.getBuilding(settlementBuildingId);
        await enqueueOwnerSystemNotification({
          title: "Rent payment received",
          message: `M-PESA payment of KSh ${normalized.amountKsh.toLocaleString("en-US")} was recorded for ${building?.name ?? settlementBuildingId}, House ${normalized.houseNumber}.`,
          action: "rent.payment.received",
          buildingId: settlementBuildingId,
          buildingName: building?.name,
          houseNumber: normalized.houseNumber,
          dedupeKey: `owner-rent-payment-${outcome.event.id}`,
          metadata: {
            paymentId: outcome.event.id,
            providerReference: normalized.providerReference,
            amountKsh: normalized.amountKsh,
            paidAt,
            applied: outcome.applied
          }
        });
      }

      try {
        if (!settlementBuildingId) {
          throw new Error("Building ID is required for wallet settlement.");
        }
        await settleRentPaymentInWallet({
          buildingId: settlementBuildingId,
          houseNumber: normalized.houseNumber,
          amountKsh: normalized.amountKsh,
          providerReference: normalized.providerReference,
          billingMonth,
          paidAt,
          phoneNumber: normalized.phoneNumber,
          tenantUserId: normalized.tenantUserId,
          tenantName: normalized.tenantName
        });
      } catch (walletError) {
        console.error("Housing wallet settlement failed for rent payment:", walletError);
        return res.status(502).json({
          received: true,
          applied: Boolean(outcome.applied),
          resultCode: extracted.resultCode,
          message:
            walletError instanceof Error
              ? walletError.message
              : "Rent payment was posted locally but wallet settlement failed."
        });
      }

      if (extracted.checkoutRequestId) {
        pendingRentStkRequests.delete(extracted.checkoutRequestId);
        persistRuntimeQueuesState();
      }

      const notificationBuildingId =
        pendingRentFromInit?.buildingId ?? resolvedBuildingId ?? normalized.buildingId;
      if (outcome.applied && notificationBuildingId) {
        userSupportService.enqueueSystemNotifications(
          notificationBuildingId,
          normalized.houseNumber,
          [
            {
              title: "Rent Payment Received",
              message: rentPaymentBalanceMessage(
                "M-PESA",
                normalized.amountKsh,
                outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
                outcome.event.depositAmountKsh ?? 0,
                { buildingId: notificationBuildingId, houseNumber: normalized.houseNumber }
              ),
              level: "success",
              source: "rent",
              dedupeKey: `rent-payment-${normalized.providerReference}`,
              smsTo: outcome.event.phoneNumber ? [outcome.event.phoneNumber] : undefined
            }
          ]
        );
      }

      return res.status(outcome.applied ? 200 : 202).json({
        data: {
          event: outcome.event,
          applied: outcome.applied,
          snapshot: outcome.snapshot,
          rentStatus: outcome.snapshot
            ? outcome.snapshot.paymentStatus.toUpperCase()
            : "PENDING_PROFILE",
          receiptReference: outcome.event.providerReference
        },
        message: outcome.applied
          ? "Payment applied to rent ledger."
          : "Payment stored and pending rent profile setup."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/landlord-access-requests", async (req, res, next) => {
    try {
      if (isPlatformLandlordGovernanceDisabled()) {
        return res.status(410).json({
          error: "Landlord access approvals are disabled for this dedicated app."
        });
      }

      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const status = parseLandlordAccessRequestStatus(req.query.status);
      const limitRaw = Number(req.query.limit ?? 300);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 300;
      const data = await userAccountService.listLandlordAccessRequests(status, limit);

      return res.json({
        data,
        role: admin.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.patch(
    "/api/admin/landlord-access-requests/:requestId",
    async (req, res, next) => {
      try {
        if (isPlatformLandlordGovernanceDisabled()) {
          return res.status(410).json({
            error: "Landlord access approvals are disabled for this dedicated app."
          });
        }

        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        if (!userAccountService) {
          return res.status(503).json({
            error: "User account service unavailable. Database connection is required."
          });
        }

        const parsed = reviewLandlordAccessRequestSchema.parse(req.body ?? {});
        const reviewerSession = await resolveOptionalUserSession(req);
        const reviewerUserId =
          reviewerSession && hasUserRoleAtLeast(reviewerSession.role, "admin")
            ? reviewerSession.userId
            : undefined;

        try {
          const data = await userAccountService.reviewLandlordAccessRequest(
            req.params.requestId,
            parsed,
            reviewerUserId
          );
          return res.json({ data, role: admin.role });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to review landlord access request";
          if (message === "LANDLORD_ACCESS_REQUEST_NOT_FOUND") {
            return res.status(404).json({ error: "Landlord access request not found" });
          }
          if (message === "LANDLORD_ACCESS_REQUEST_ALREADY_REVIEWED") {
            return res.status(409).json({
              error: "Landlord access request has already been reviewed"
            });
          }
          throw error;
        }
      } catch (error) {
        return next(error);
      }
    }
  );

  app.delete("/api/admin/landlord-users/:userId", async (req, res, next) => {
    try {
      if (isPlatformLandlordGovernanceDisabled()) {
        return res.status(410).json({
          error: "Landlord revocation is disabled for this dedicated app."
        });
      }

      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const userId = req.params.userId?.trim();
      if (!userId) {
        return res.status(400).json({ error: "User id is required." });
      }

      const parsed = adminRevokeLandlordSchema.parse(req.body ?? {});
      if (parsed.confirmUserId && parsed.confirmUserId.trim() !== userId) {
        return res.status(400).json({
          error: "Confirmation user id does not match the selected landlord."
        });
      }

      const reviewerSession = await resolveOptionalUserSession(req);
      const reviewerUserId =
        reviewerSession && hasUserRoleAtLeast(reviewerSession.role, "admin")
          ? reviewerSession.userId
          : undefined;

      try {
        const data = await userAccountService.revokeLandlordRole(userId, {
          ...parsed,
          reviewerUserId
        });
        return res.json({ data, role: admin.role });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to remove landlord access for this user.";
        if (message === "LANDLORD_USER_NOT_FOUND") {
          return res.status(404).json({ error: "Landlord user not found." });
        }
        if (message === "LANDLORD_ROLE_NOT_ASSIGNED") {
          return res.status(409).json({
            error: "Selected user is not currently a landlord."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/overview", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const buildings = await store.listBuildings();
      const residentRecoveryPending = listResidentPasswordRecoveryRequests(
        "pending",
        5_000
      );
      const accountRecoveryPending = listAccountPasswordRecoveryRequests(
        "pending",
        5_000
      );
      const trackedUnits = buildings.reduce(
        (sum, item) => sum + (typeof item.units === "number" ? item.units : 0),
        0
      );

      return res.json({
        data: {
          buildings: buildings.length,
          trackedUnits,
          ownerMode: true,
          assignedBuildings: buildings.length,
          activeLandlords: 1,
          unassignedBuildings: 0,
          pendingLandlordAccess: 0,
          residentPasswordRecoveryPending: residentRecoveryPending.length,
          accountPasswordRecoveryPending: accountRecoveryPending.length
        },
        role: admin.role
      });
    } catch (error) {
      return next(error);
    }
  });

  // Wi-Fi Department: building-scoped read-only resident/plan/session views
  // that proxy to the real CAPTYN Wi-Fi service via captynWifiIntegrationService.

  app.get("/api/admin/buildings/:buildingId/wifi/residents", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      if (!repositoryContext.prisma) {
        return res.status(503).json({ error: "Resident lookup requires database connection." });
      }

      const buildingId = req.params.buildingId?.trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const tenancies = await repositoryContext.prisma.tenancy.findMany({
        where: { buildingId: building.id, active: true },
        select: {
          id: true,
          user: { select: { id: true, fullName: true, phone: true } },
          unit: { select: { houseNumber: true } }
        },
        orderBy: { createdAt: "asc" }
      });

      const data = tenancies.map((tenancy) => ({
        tenancyId: tenancy.id,
        userId: tenancy.user.id,
        fullName: tenancy.user.fullName,
        phone: tenancy.user.phone,
        houseNumber: tenancy.unit.houseNumber
      }));

      return res.json({ data, building: { id: building.id, name: building.name }, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/buildings/:buildingId/wifi/plans", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const buildingId = req.params.buildingId?.trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "WiFi integration is not configured." });
      }

      const result = await captynWifiIntegrationService.listPlans(building.id);
      if (result.status !== "ok") {
        return res.status(result.status === "disabled" ? 503 : 502).json({
          error: result.status === "disabled" ? result.reason : result.error
        });
      }

      return res.json({ data: result.data, building: { id: building.id, name: building.name }, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/buildings/:buildingId/wifi/entitlements", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const buildingId = req.params.buildingId?.trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "WiFi integration is not configured." });
      }

      const phone = typeof req.query.phone === "string" ? req.query.phone : undefined;
      const status = typeof req.query.status === "string" ? req.query.status : undefined;
      const result = await captynWifiIntegrationService.listEntitlements(building.id, { phone, status });
      if (result.status !== "ok") {
        return res.status(result.status === "disabled" ? 503 : 502).json({
          error: result.status === "disabled" ? result.reason : result.error
        });
      }

      return res.json({ data: result.data, building: { id: building.id, name: building.name }, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/buildings/:buildingId/wifi/sessions", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const buildingId = req.params.buildingId?.trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "WiFi integration is not configured." });
      }

      const result = await captynWifiIntegrationService.listSessions(building.id);
      if (result.status !== "ok") {
        return res.status(result.status === "disabled" ? 503 : 502).json({
          error: result.status === "disabled" ? result.reason : result.error
        });
      }

      return res.json({ data: result.data, building: { id: building.id, name: building.name }, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/admin/buildings/:buildingId/wifi/entitlements/:entitlementId/revoke", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const buildingId = req.params.buildingId?.trim();
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      if (!captynWifiIntegrationService.enabled) {
        return res.status(503).json({ error: "WiFi integration is not configured." });
      }

      const entitlementId = req.params.entitlementId?.trim();
      if (!entitlementId) {
        return res.status(400).json({ error: "entitlementId is required" });
      }

      const parsed = revokeWifiEntitlementSchema.parse(req.body ?? {});
      const result = await captynWifiIntegrationService.revokeEntitlement(building.id, entitlementId, parsed.status);
      if (result.status !== "ok") {
        return res.status(result.status === "disabled" ? 503 : 502).json({
          error: result.status === "disabled" ? result.reason : result.error
        });
      }

      return res.json({ data: result.data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/rent-due", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const query = houseNumberQuerySchema.parse(req.query);
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : "";
      const data = rentLedgerService.getRentDue(buildingId, query.houseNumber);

      if (!data) {
        return res.status(404).json({ error: "Rent profile not configured" });
      }

      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/admin/rent-due/:houseNumber", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const params = houseNumberQuerySchema.parse(req.params);
      const parsed = upsertRentDueSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";
      const data = rentLedgerService.upsertRentDue(buildingId, params.houseNumber, parsed);
      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/rent-payments", (req, res) => {
    const admin = getAdminSession(req, res, "admin");
    if (!admin) {
      return;
    }

    const buildingId =
      typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
    const houseNumber =
      typeof req.query.houseNumber === "string"
        ? req.query.houseNumber
        : undefined;

    const data = rentLedgerService.listPayments({
      buildingId,
      houseNumber
    });
    return res.json({ data, role: admin.role });
  });

  const handleAdminUnrecordRentPayment = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const paymentId = String(req.params.paymentId ?? "").trim();
      const buildingId =
        typeof req.query.buildingId === "string"
          ? req.query.buildingId
          : typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : "";

      if (!paymentId) {
        return res.status(400).json({ error: "Payment ID is required." });
      }

      if (!buildingId.trim()) {
        return res.status(400).json({
          error: "Building ID is required to unrecord a rent payment."
        });
      }

      const paymentEvent = rentLedgerService.listPayments({ buildingId, houseNumber })
        .find((payment) => payment.id === paymentId);
      if (!paymentEvent) {
        return res.status(404).json({ error: "Rent payment not found." });
      }
      const depositAmountKsh = Math.max(0, Number(paymentEvent.depositAmountKsh ?? 0));
      if (depositAmountKsh > 0) {
        if (!userAccountService) {
          return res.status(400).json({ error: "Tenant deposit details are unavailable for this house." });
        }
        await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: -depositAmountKsh });
      }
      let outcome: ReturnType<RentLedgerService["unrecordCashPayment"]> = null;
      try {
        outcome = rentLedgerService.unrecordCashPayment({ buildingId, houseNumber, paymentId });
      } catch (error) {
        if (depositAmountKsh > 0 && userAccountService) {
          await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositAmountKsh });
        }
        throw error;
      }
      if (!outcome) {
        if (depositAmountKsh > 0 && userAccountService) {
          await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositAmountKsh });
        }
        return res.status(404).json({ error: "Rent payment not found." });
      }

      await persistRentLedgerStateNow();
      return res.json({
        data: {
          buildingId: outcome.event.buildingId,
          houseNumber: outcome.event.houseNumber,
          paymentId: outcome.event.id,
          amountKsh: outcome.event.amountKsh,
          rentAmountKsh: outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
          depositAmountKsh: outcome.event.depositAmountKsh ?? 0,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          applied: outcome.applied,
          rentStatus: outcome.snapshot?.paymentStatus.toUpperCase() ?? "PENDING_PROFILE"
        },
        role: admin.role
      });
    } catch (error) {
      const mapped = mapDepositAllocationError(error);
      if (mapped) return res.status(mapped.status).json({ error: mapped.message });
      if (error instanceof Error && error.message.includes("Only manually recorded")) {
        return res.status(400).json({ error: error.message });
      }
      return next(error);
    }
  };

  app.delete(
    "/api/admin/rent/:houseNumber/payments/:paymentId",
    handleAdminUnrecordRentPayment
  );
  app.post(
    "/api/admin/rent/:houseNumber/payments/:paymentId/unrecord",
    handleAdminUnrecordRentPayment
  );

  app.get("/api/admin/rent-ledger", (req, res) => {
    const admin = getAdminSession(req, res, "admin");
    if (!admin) {
      return;
    }

    const limitRaw = Number(req.query.limit ?? 500);
    const limit = Number.isFinite(limitRaw)
      ? Math.min(Math.max(limitRaw, 1), 1_000)
      : 500;

    const buildingId =
      typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
    const data = rentLedgerService.listRentDueRecords(limit, buildingId);
    return res.json({ data, role: admin.role });
  });

  app.get("/api/admin/rent-collection-status", (req, res) => {
    const admin = getAdminSession(req, res, "admin");
    if (!admin) {
      return;
    }

    const limitRaw = Number(req.query.limit ?? 500);
    const limit = Number.isFinite(limitRaw)
      ? Math.min(Math.max(limitRaw, 1), 2_000)
      : 500;

    const buildingId =
      typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const data = rentLedgerService.listCollectionStatus(limit, buildingId).map((item) => ({
      buildingId: item.buildingId,
      houseNumber: item.houseNumber,
      paymentStatus: item.paymentStatus.toUpperCase(),
      monthlyRentKsh: item.monthlyRentKsh,
      balanceKsh: item.balanceKsh,
      paidAmountKsh: item.paidAmountKsh,
      totalPaidKsh: item.totalPaidKsh,
      currentMonthLatePenaltyKsh: item.currentMonthLatePenaltyKsh,
      totalLatePenaltyKsh: item.totalLatePenaltyKsh,
      dueDate: item.dueDate,
      latestPaymentReference: item.latestPaymentReference,
      latestPaymentAt: item.latestPaymentAt,
      latestPaymentRecordedAt: item.latestPaymentRecordedAt,
      latestPaymentBillingMonth: item.latestPaymentBillingMonth,
      latestPaymentAmountKsh: item.latestPaymentAmountKsh
    }))
      .filter((item) => paymentAccessService.isEnabled(item.buildingId, "rent"));

    return res.json({ data, role: admin.role });
  });

  app.get(
    "/api/admin/buildings/:buildingId/utility-registry",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const data = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const buildingConfiguration = buildingConfigurationService
          ? await buildingConfigurationService.getForBuilding(building.id)
          : null;
        const rateDefaults =
          utilityRateDefaultsByBuilding.get(normalizeBuildingId(building.id)) ?? null;

        return res.json({
          data,
          buildingConfiguration,
          rateDefaults,
          role: admin.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/admin/buildings/:buildingId/utility-registry",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const parsed = landlordUtilityRegistryUpsertSchema.parse(req.body ?? {});
        const rateDefaults = parsed.rateDefaults;
        const allowedHouseSet = new Set(
          (building.houseNumbers ?? [])
            .map((item) => normalizeHouseNumber(item))
            .filter(Boolean)
        );

        const householdMemberRows: Array<{ houseNumber: string; members: number }> = [];
        const utilityChargeRows: Array<{
          houseNumber: string;
          waterFixedChargeKsh?: number;
          electricityFixedChargeKsh?: number;
          combinedUtilityChargeKsh?: number;
        }> = [];

        for (const row of parsed.rows) {
          const normalizedHouse = normalizeHouseNumber(
            houseNumberQuerySchema.parse({ houseNumber: row.houseNumber }).houseNumber
          );

          if (!allowedHouseSet.has(normalizedHouse)) {
            return res.status(404).json({
              error: `House number ${normalizedHouse} is not registered in building ${building.id}.`
            });
          }

          const waterMeterNumber = row.waterMeterNumber?.trim();
          if (waterMeterNumber) {
            utilityBillingService.upsertMeter("water", building.id, normalizedHouse, {
              meterNumber: waterMeterNumber
            });
          }

          const electricityMeterNumber = row.electricityMeterNumber?.trim();
          if (electricityMeterNumber) {
            utilityBillingService.upsertMeter("electricity", building.id, normalizedHouse, {
              meterNumber: electricityMeterNumber
            });
          }

          if (typeof row.householdMembers === "number") {
            householdMemberRows.push({
              houseNumber: normalizedHouse,
              members: row.householdMembers
            });
          }

          utilityChargeRows.push({
            houseNumber: normalizedHouse,
            waterFixedChargeKsh: row.waterFixedChargeKsh,
            electricityFixedChargeKsh: row.electricityFixedChargeKsh,
            combinedUtilityChargeKsh: row.combinedUtilityChargeKsh
          });
        }

        await upsertHouseholdMembersForBuilding(building.id, householdMemberRows);
        upsertUtilityChargeDefaultsForBuilding(building.id, utilityChargeRows);
        await upsertUtilityRateDefaultsForBuilding(building.id, rateDefaults ?? {});
        await persistUtilityBillingStateNow();

        const data = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const buildingConfiguration = buildingConfigurationService
          ? await buildingConfigurationService.getForBuilding(building.id)
          : null;

        return res.json({
          data,
          updatedRows: parsed.rows.length,
          buildingConfiguration,
          rateDefaults: utilityRateDefaultsByBuilding.get(normalizeBuildingId(building.id)) ?? null,
          role: admin.role
        });
      } catch (error) {
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        return next(error);
      }
    }
  );

  app.get(
    "/api/admin/buildings/:buildingId/monthly-combined-utility-charge",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const billingMonth = billingMonthSchema.parse(
          typeof req.query.billingMonth === "string" ? req.query.billingMonth : ""
        );
        const data = getMonthlyCombinedUtilityCharge(building.id, billingMonth);

        return res.json({
          data: data
            ? {
                ...data,
                buildingName: building.name
              }
            : {
                buildingId: building.id,
                buildingName: building.name,
                billingMonth,
                amountKsh: null
              },
          role: admin.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/admin/buildings/:buildingId/monthly-combined-utility-charge",
    async (req, res, next) => {
      try {
        const admin = getAdminSession(req, res, "admin");
        if (!admin) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const parsed = landlordMonthlyCombinedUtilityChargeSchema.parse(req.body ?? {});
        const data = upsertMonthlyCombinedUtilityCharge(
          building.id,
          parsed.billingMonth,
          parsed.amountKsh
        );

        return res.json({
          data: {
            ...data,
            buildingName: building.name
          },
          role: admin.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  const buildLandlordRentSetupSheet = async (building: {
    id: string;
    name: string;
    houseNumbers?: string[];
  }) => {
    if (buildingConfigurationService) {
      await buildingConfigurationService.ensureDefaultsForBuildings([{ id: building.id }]);
    }

    const configuration = buildingConfigurationService
      ? await buildingConfigurationService.getForBuilding(building.id)
      : null;
    const rentSetupMetadata = normalizeObjectRecord(configuration?.metadata);
    const registryRows = await buildLandlordUtilityRegistryRows(
      building.id,
      building.houseNumbers ?? []
    );

    return {
      buildingId: building.id,
      buildingName: building.name,
      rentEnabled: paymentAccessService.isEnabled(building.id, "rent"),
      buildingDefaultMonthlyRentKsh: normalizeOptionalNonNegativeInteger(
        configuration?.defaultMonthlyRentKsh
      ),
      buildingDefaultDueDay: normalizeOptionalRentDueDay(
        configuration?.defaultRentDueDay
      ) ?? null,
      buildingDefaultDepositKsh: normalizeOptionalNonNegativeInteger(
        Number(rentSetupMetadata.rentDefaultDepositKsh ?? NaN)
      ),
      buildingDefaultUtilityDepositKsh: normalizeOptionalNonNegativeInteger(
        Number(rentSetupMetadata.utilityDefaultDepositKsh ?? NaN)
      ),
      chargeStartDate: normalizeDateOnly(rentSetupMetadata.rentChargeStartDate),
      buildingDefaultGraceDays: Math.max(0, Number(configuration?.rentGraceDays ?? 0)),
      buildingUtility: {
        mode: configuration?.utilityBillingMode ?? "metered",
        chargeKsh: normalizeOptionalNonNegativeInteger(configuration?.defaultCombinedUtilityChargeKsh),
        includedUnits: configuration?.includedWaterUnits ?? null,
        extraUnitPriceKsh: configuration?.defaultWaterRatePerUnitKsh ?? null
      },
      rows: registryRows.map((row) => ({
        houseNumber: row.houseNumber,
        residentName: row.residentName,
        residentPhone: row.residentPhone,
        residentUserId: row.residentUserId,
        hasActiveResident: row.hasActiveResident,
        billing: row.billing,
        verificationStatus: row.verificationStatus,
        rentSetupSource: row.rentSetupSource,
        resolvedMonthlyRentKsh: row.configuredMonthlyRentKsh,
        resolvedDueDay: row.configuredPaymentDueDay ?? null,
        resolvedGraceDays: row.configuredRentGraceDays,
        roomDefaultMonthlyRentKsh: row.roomDefaultMonthlyRentKsh ?? null,
        roomDefaultDueDay: row.roomDefaultRentDueDay ?? null,
        roomDefaultGraceDays: row.roomDefaultGraceDays ?? null,
        roomDefaultActive: row.roomDefaultActive,
        monthlyRentKsh: row.monthlyRentKsh,
        depositKsh: row.depositRequiredKsh,
        depositPaidKsh: row.depositPaidKsh,
        depositNeedsCheck: row.depositNeedsCheck,
        utilityDepositKsh: row.utilityDepositRequiredKsh,
        utilityDepositPaidKsh: row.utilityDepositPaidKsh,
        utilityDepositNeedsSetup: row.utilityDepositNeedsSetup,
        // Setup shows only a posted rent balance. A monthly rate alone is not a charge.
        balanceKsh:
          rentLedgerService.getRentDue(building.id, row.houseNumber)?.balanceKsh ?? 0,
        currentMonthOutstandingKsh: row.currentMonthRentOutstandingKsh,
        currentMonthLatePenaltyKsh: row.currentMonthLatePenaltyKsh,
        totalLatePenaltyKsh: row.totalLatePenaltyKsh,
        currentMonthPaidKsh: row.currentMonthRentPaidKsh,
        arrearsKsh: row.rentArrearsKsh,
        openingArrears: rentLedgerService.getRentDue(building.id, row.houseNumber)?.openingArrears ?? null,
        dueDate: row.rentDueDate,
        paymentStatus: row.rentPaymentStatus,
        utilityChargeKsh: Number(row.combinedUtilityChargeKsh) > 0 ? Number(row.combinedUtilityChargeKsh) : null,
        // Tenant sheet: this calendar month, as the rest of the app reads it.
        month: billingMonthFromDate(new Date()),
        monthRentPaidKsh: row.currentMonthRentPaidKsh ?? 0,
        owedBeforeKsh: row.rentArrearsKsh ?? 0,
        rentStage: row.rentStage ?? null,
        monthDueDate: row.rentMonthDueDate ?? null
      }))
    };
  };

  app.get("/api/landlord/rent-collection-status", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      const visibleBuildings = await listVisibleBuildingsForLandlordContext(context);
      const data = await listLandlordRentCollectionStatusRows(
        new Set(visibleBuildings.map((item) => item.id)),
        limit
      );

      return res.json({
        data,
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get(
    "/api/landlord/buildings/:buildingId/rent-setup-sheet",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const data = await buildLandlordRentSetupSheet(building);
        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/rent-setup-sheet",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot change house rent setup."
          });
        }

        if (!buildingConfigurationService || !repositoryContext.prisma) {
          return res.status(503).json({
            error: "House rent setup requires database-backed building configuration."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordRentSetupSheetSchema.parse(req.body ?? {});
        const currentConfiguration = await buildingConfigurationService.getForBuilding(
          building.id
        );
        const currentMetadata = normalizeObjectRecord(currentConfiguration?.metadata);
        const buildingDefaultDepositKsh = normalizeOptionalNonNegativeInteger(
          parsed.buildingDefaultDepositKsh
        );
        const buildingDefaultUtilityDepositKsh = normalizeOptionalNonNegativeInteger(
          parsed.buildingDefaultUtilityDepositKsh
        );
        const rentChargeStartDate = normalizeDateOnly(parsed.chargeStartDate);
        const registryRows = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const roomRowsByHouse = new Map(
          registryRows.map((row) => [normalizeHouseNumber(row.houseNumber), row])
        );

        await buildingConfigurationService.updateForBuilding(
          building.id,
          {
            defaultMonthlyRentKsh: parsed.buildingDefaultMonthlyRentKsh,
            defaultRentDueDay: parsed.buildingDefaultDueDay,
            rentGraceDays: parsed.buildingDefaultGraceDays,
            defaultCombinedUtilityChargeKsh: parsed.buildingUtilityChargeKsh,
            includedWaterUnits: parsed.buildingIncludedUnits,
            defaultWaterRatePerUnitKsh: parsed.buildingExtraUnitPriceKsh,
            metadata: {
              ...currentMetadata,
              rentDefaultDepositKsh: buildingDefaultDepositKsh,
              utilityDefaultDepositKsh: buildingDefaultUtilityDepositKsh,
              rentChargeStartDate
            },
            note: parsed.note
          },
          {
            role: context.role,
            userId: context.userId
          }
        );

        const actor = actorFromLandlordContext(context);
        const changedHouses = new Set<string>();
        const rentSetupRowsByHouse = new Map<string, (typeof parsed.rows)[number]>();
        for (const row of parsed.rows) {
          const houseNumber = normalizeHouseNumber(row.houseNumber);
          if (!roomRowsByHouse.has(houseNumber)) {
            return res.status(400).json({
              error: `House ${houseNumber || row.houseNumber} is not registered in ${building.name}.`
            });
          }

          rentSetupRowsByHouse.set(houseNumber, row);
          const active = row.active !== false;
          const monthlyRentKsh = normalizeOptionalNonNegativeInteger(row.monthlyRentKsh);
          const paymentDueDay = normalizeOptionalRentDueDay(row.paymentDueDay) ?? null;
          const graceDays = normalizeOptionalGraceDays(row.graceDays) ?? null;
          const note = row.note?.trim() || null;
          const hasRoomDefault =
            !active ||
            monthlyRentKsh != null ||
            paymentDueDay != null ||
            graceDays != null ||
            Boolean(note);

          if (!hasRoomDefault) {
            await repositoryContext.prisma.roomRentDefault.deleteMany({
              where: {
                buildingId: building.id,
                houseNumber
              }
            });
          } else {
            await repositoryContext.prisma.roomRentDefault.upsert({
              where: {
                buildingId_houseNumber: {
                  buildingId: building.id,
                  houseNumber
                }
              },
              update: {
                monthlyRentKsh,
                paymentDueDay,
                graceDays,
                active,
                note,
                updatedByRole: context.role,
                updatedByUserId: context.userId ?? null
              },
              create: {
                buildingId: building.id,
                houseNumber,
                monthlyRentKsh,
                paymentDueDay,
                graceDays,
                active,
                note,
                updatedByRole: context.role,
                updatedByUserId: context.userId ?? null
              }
            });
          }

          changedHouses.add(houseNumber);
        }

        // Per-house standard utility charge (0 = building default).
        const utilityRows = parsed.rows.filter((row) => row.utilityChargeKsh !== undefined);
        for (const row of utilityRows) {
          const houseNumber = normalizeHouseNumber(row.houseNumber);
          const before = Number(roomRowsByHouse.get(houseNumber)?.combinedUtilityChargeKsh ?? 0);
          const after = Math.max(0, Math.round(Number(row.utilityChargeKsh ?? 0)));
          if (before === after) continue;
          upsertUtilityChargeDefaultsForBuilding(building.id, [{ houseNumber, combinedUtilityChargeKsh: after }]);
          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber,
            action: "utility.charge.updated",
            summary: `Monthly utility charge ${after > 0 ? `set to KSh ${after.toLocaleString("en-US")}` : "back to the building default"} (was ${before > 0 ? `KSh ${before.toLocaleString("en-US")}` : "building default"}). Applies from the next bill.`,
            actor,
            metadata: { previousKsh: before, utilityChargeKsh: after }
          });
        }

        await syncDerivedBuildingConfigurationState();

        const refreshedRows = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const refreshedByHouse = new Map(
          refreshedRows.map((row) => [normalizeHouseNumber(row.houseNumber), row])
        );

        for (const houseNumber of changedHouses) {
          const refreshed = refreshedByHouse.get(houseNumber);
          if (!refreshed) {
            continue;
          }

          const monthlyRentKsh = Math.max(
            0,
            Math.round(Number(refreshed.configuredMonthlyRentKsh ?? 0))
          );
          const sourceRow = rentSetupRowsByHouse.get(houseNumber);
          const currentMonthPaidKsh = normalizeOptionalNonNegativeInteger(
            sourceRow?.currentMonthPaidKsh
          );
          if (currentMonthPaidKsh != null && currentMonthPaidKsh > monthlyRentKsh) {
            return res.status(400).json({
              error: `Paid this month for ${houseNumber} cannot be more than the resolved monthly rent.`
            });
          }

          const existing = rentLedgerService.getRentDue(building.id, houseNumber);
          // A house already on the ledger keeps its billing month: resetting it
          // to an earlier month would charge that month's rent again. Only the
          // day moves, when the house's due day changed.
          const configuredDueDay = normalizeOptionalRentDueDay(refreshed.configuredPaymentDueDay);
          const dueDate = existing
            ? configuredDueDay
              ? withDueDay(existing.dueDate, configuredDueDay)
              : existing.dueDate
            : buildRentDueDateForChargeStart(refreshed.configuredPaymentDueDay, rentChargeStartDate);
          const existingArrearsKsh = Math.max(0, Number(existing?.arrearsKsh ?? 0));
          const existingCurrentMonthPaidKsh = Math.max(
            0,
            Number(existing?.currentMonthPaidKsh ?? 0)
          );
          const requestedBalanceKsh = normalizeOptionalNonNegativeInteger(
            sourceRow?.balanceKsh
          );
          const requestedOpeningArrearsKsh = normalizeOptionalNonNegativeInteger(
            sourceRow?.openingArrearsKsh
          );
          let openingArrears = existing?.openingArrears;
          let openingArrearsAdditionKsh = 0;
          if (existing?.openingArrears && requestedOpeningArrearsKsh != null) {
            if (
              requestedOpeningArrearsKsh !== existing.openingArrears.amountKsh ||
              (sourceRow?.openingArrearsAsOf && sourceRow.openingArrearsAsOf !== existing.openingArrears.asOfDate)
            ) {
              return res.status(409).json({
                error: `Opening arrears for ${houseNumber} have already been recorded. Use Payment Corrections to change the balance.`
              });
            }
          } else if (!existing?.openingArrears && (requestedOpeningArrearsKsh ?? 0) > 0) {
            const asOfDate = normalizeDateOnly(sourceRow?.openingArrearsAsOf);
            if (!asOfDate || new Date(`${asOfDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== asOfDate) {
              return res.status(400).json({
                error: `Add a valid “as of” date for opening arrears in house ${houseNumber}.`
              });
            }
            if (
              !refreshed.hasActiveResident ||
              !paymentAccessService.isEnabled(building.id, "rent")
            ) {
              return res.status(400).json({
                error: `Opening arrears can only be recorded for an occupied house with rent billing enabled (${houseNumber}).`
              });
            }
            openingArrearsAdditionKsh = requestedOpeningArrearsKsh ?? 0;
            openingArrears = {
              amountKsh: openingArrearsAdditionKsh,
              asOfDate,
              note: sourceRow?.openingArrearsNote?.trim() || undefined,
              recordedAt: new Date().toISOString()
            };
          }
          // The tenant sheet keys this month's rent paid and what was owed from
          // before; the balance is worked out from those (see rentMonth.ts).
          const sheetMonth = billingMonthFromDate(new Date());
          const sheetMonthRentPaidKsh = normalizeOptionalNonNegativeInteger(sourceRow?.monthRentPaidKsh);
          const sheetOwedBeforeKsh = normalizeOptionalNonNegativeInteger(sourceRow?.owedBeforeKsh);
          const isRentBilledFor = (billingMonth: string) =>
            !isRoomBillingHeld({ buildingId: building.id, houseNumber, kind: "rent", billingMonth });
          const currentFigures = existing
            ? rentMonthFigures({
                month: sheetMonth,
                monthlyRentKsh: existing.monthlyRentKsh,
                balanceKsh: existing.balanceKsh,
                cycleMonth: existing.currentBillingMonth,
                cycleDueDate: existing.dueDate,
                schedulePolicy: rentSchedulePolicyFor(building.id, houseNumber),
                isBilled: isRentBilledFor,
                latePenaltyCharges: existing.latePenaltyCharges
              })
            : null;
          if (sheetMonthRentPaidKsh != null && sheetMonthRentPaidKsh > monthlyRentKsh) {
            return res.status(400).json({
              error: `Rent paid this month for ${houseNumber} cannot be more than its rent of KSh ${monthlyRentKsh.toLocaleString("en-US")}.`
            });
          }
          const sheetSetsMonth = sheetMonthRentPaidKsh != null || sheetOwedBeforeKsh != null;
          const baseBalanceKsh = sheetSetsMonth
            ? balanceForRentMonth({
                month: sheetMonth,
                monthlyRentKsh,
                cycleMonth: existing && monthlyRentKsh > 0 ? String(dueDate).slice(0, 7) : sheetMonth,
                isBilled: isRentBilledFor,
                paidKsh: sheetMonthRentPaidKsh ?? currentFigures?.paidKsh ?? 0,
                earlierDueKsh: sheetOwedBeforeKsh ?? currentFigures?.earlierDueKsh ?? 0,
                penaltyDueKsh: currentFigures?.penaltyDueKsh ?? 0
              })
            : requestedBalanceKsh != null
              ? requestedBalanceKsh
              : currentMonthPaidKsh == null
                ? Math.max(0, Number(existing?.balanceKsh ?? 0))
                : existingArrearsKsh + Math.max(0, monthlyRentKsh - currentMonthPaidKsh);
          const balanceKsh = baseBalanceKsh + openingArrearsAdditionKsh;
          if (balanceKsh > 5_000_000) {
            return res.status(400).json({
              error: `Rent balance for ${houseNumber} cannot exceed KSh 5,000,000.`
            });
          }
          let rentSnapshot = existing;
          if (
            refreshed.hasActiveResident &&
            paymentAccessService.isEnabled(building.id, "rent") &&
            (existing || monthlyRentKsh > 0 || requestedBalanceKsh != null || openingArrearsAdditionKsh > 0 || sheetSetsMonth)
          ) {
            rentSnapshot = rentLedgerService.upsertRentDue(building.id, houseNumber, {
              monthlyRentKsh,
              balanceKsh,
              dueDate: existing && monthlyRentKsh <= 0 ? existing.dueDate : dueDate,
              note:
                parsed.note?.trim() ||
                `House Default saved for ${building.name} ${houseNumber}.`
            }, { openingArrears });
          }

          if (sheetSetsMonth && rentSnapshot) {
            const before = currentFigures;
            await recordRoomAccountAuditEvent({
              buildingId: building.id,
              houseNumber,
              action: "rent.sheet.month_set",
              summary: `Tenant sheet: ${sheetMonth} rent paid KSh ${(sheetMonthRentPaidKsh ?? before?.paidKsh ?? 0).toLocaleString("en-US")}, owed from before KSh ${(sheetOwedBeforeKsh ?? before?.earlierDueKsh ?? 0).toLocaleString("en-US")}.`,
              actor,
              metadata: {
                month: sheetMonth,
                previousPaidKsh: before?.paidKsh ?? null,
                previousOwedBeforeKsh: before?.earlierDueKsh ?? null,
                monthRentPaidKsh: sheetMonthRentPaidKsh,
                owedBeforeKsh: sheetOwedBeforeKsh,
                previousBalanceKsh: existing?.balanceKsh ?? null,
                balanceKsh
              }
            });
          }

          if (openingArrearsAdditionKsh > 0 && openingArrears && rentSnapshot) {
            await recordRoomAccountAuditEvent({
              buildingId: building.id,
              houseNumber,
              action: "rent.opening_arrears.recorded",
              summary: `Recorded opening rent arrears of KSh ${openingArrearsAdditionKsh.toLocaleString("en-US")} as of ${openingArrears.asOfDate}.`,
              actor,
              metadata: {
                amountKsh: openingArrears.amountKsh,
                asOfDate: openingArrears.asOfDate,
                note: openingArrears.note ?? null,
                balanceKsh
              }
            });
          }

          if (userAccountService && refreshed.hasActiveResident) {
            const rowDepositKsh = normalizeOptionalNonNegativeInteger(sourceRow?.depositKsh);
            const depositKsh =
              rowDepositKsh ??
              buildingDefaultDepositKsh ??
              refreshed.depositRequiredKsh ??
              refreshed.depositKsh ??
              null;
            const requestedDepositPaidKsh = normalizeOptionalNonNegativeInteger(
              sourceRow?.depositPaidKsh
            );
            const rowUtilityDepositKsh = normalizeOptionalNonNegativeInteger(
              sourceRow?.utilityDepositKsh
            );
            const utilityDepositKsh =
              rowUtilityDepositKsh ??
              buildingDefaultUtilityDepositKsh ??
              refreshed.utilityDepositRequiredKsh ??
              null;
            const requestedUtilityDepositPaidKsh = normalizeOptionalNonNegativeInteger(
              sourceRow?.utilityDepositPaidKsh
            );
            const activeAgreement = await userAccountService.getActiveTenantAgreement({
              buildingId: building.id,
              houseNumber
            });
            const currentAgreement = activeAgreement.agreement;
            if (
              requestedDepositPaidKsh != null &&
              depositKsh != null &&
              requestedDepositPaidKsh > depositKsh
            ) {
              return res.status(400).json({
                error: `Deposit paid for ${houseNumber} cannot exceed the required deposit.`
              });
            }
            if (
              requestedUtilityDepositPaidKsh != null &&
              utilityDepositKsh != null &&
              requestedUtilityDepositPaidKsh > utilityDepositKsh
            ) {
              return res.status(400).json({
                error: `Utility deposit paid for ${houseNumber} cannot exceed the required utility deposit.`
              });
            }
            await userAccountService.upsertActiveTenantAgreement({
              buildingId: building.id,
              houseNumber,
              payload: {
                identityType: currentAgreement?.identityType,
                identityNumber: currentAgreement?.identityNumber,
                identityDocumentUrls: currentAgreement?.identityDocumentUrls,
                occupationStatus: currentAgreement?.occupationStatus,
                occupationLabel: currentAgreement?.occupationLabel,
                organizationName: currentAgreement?.organizationName,
                organizationLocation: currentAgreement?.organizationLocation,
                studentRegistrationNumber: currentAgreement?.studentRegistrationNumber,
                sponsorName: currentAgreement?.sponsorName,
                sponsorPhone: currentAgreement?.sponsorPhone,
                emergencyContactName: currentAgreement?.emergencyContactName,
                emergencyContactPhone: currentAgreement?.emergencyContactPhone,
                leaseStartDate: currentAgreement?.leaseStartDate,
                leaseEndDate: currentAgreement?.leaseEndDate,
                monthlyRentKsh,
                depositKsh: depositKsh ?? undefined,
                depositPaidKsh:
                  requestedDepositPaidKsh ??
                  (depositKsh == null
                    ? currentAgreement?.depositPaidKsh
                    : Math.min(
                        Math.max(0, Number(currentAgreement?.depositPaidKsh ?? 0)),
                        Math.max(0, Number(depositKsh))
                      )),
                utilityDepositKsh: utilityDepositKsh ?? undefined,
                utilityDepositPaidKsh:
                  requestedUtilityDepositPaidKsh ??
                  (utilityDepositKsh == null
                    ? currentAgreement?.utilityDepositPaidKsh
                    : Math.min(
                        Math.max(0, Number(currentAgreement?.utilityDepositPaidKsh ?? 0)),
                        Math.max(0, Number(utilityDepositKsh))
                      )),
                paymentDueDay: refreshed.configuredPaymentDueDay,
                specialTerms: currentAgreement?.specialTerms
              }
            });
          }

          if (
            refreshed.hasActiveResident &&
            currentMonthPaidKsh != null &&
            currentMonthPaidKsh !== existingCurrentMonthPaidKsh &&
            rentSnapshot
          ) {
            const paidSummary =
              currentMonthPaidKsh > 0
                ? `Marked KSh ${currentMonthPaidKsh.toLocaleString("en-US")} paid for this month.`
                : "Set paid this month to KSh 0.";
            const resolvedBalanceKsh = Math.max(
              0,
              Number(rentSnapshot.balanceKsh ?? balanceKsh)
            );
            const balanceSummary = `Remaining balance KSh ${resolvedBalanceKsh.toLocaleString("en-US")}.`;
            const auditSummary = `${paidSummary} ${balanceSummary}`;
            const paymentMetadata = {
              previousCurrentMonthPaidKsh: existingCurrentMonthPaidKsh,
              currentMonthPaidKsh,
              monthlyRentKsh,
              balanceKsh: resolvedBalanceKsh,
              dueDate: rentSnapshot.dueDate ?? dueDate
            };

            await recordRoomAccountAuditEvent({
              buildingId: building.id,
              houseNumber,
              action: "rent.current_month_paid.updated",
              summary: auditSummary,
              actor,
              metadata: paymentMetadata
            });

            await enqueueLandlordWorkspaceNotification(context, {
              title: "Paid This Month Updated",
              message: `${building.name} ${houseNumber}: ${paidSummary} ${balanceSummary}`,
              level: currentMonthPaidKsh > 0 ? "success" : "info",
              action: "rent.current_month_paid.updated",
              buildingId: building.id,
              buildingName: building.name,
              houseNumber,
              metadata: paymentMetadata
            });
          }

          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber,
            action: "rent.room_default.updated",
            summary:
              refreshed.rentSetupSource === "room_disabled"
                ? "House rent charging disabled."
                : `House Default saved at KSh ${monthlyRentKsh.toLocaleString("en-US")}.`,
            actor,
            metadata: {
              rentSetupSource: refreshed.rentSetupSource,
              monthlyRentKsh,
              depositKsh: normalizeOptionalNonNegativeInteger(sourceRow?.depositKsh),
              depositPaidKsh: normalizeOptionalNonNegativeInteger(sourceRow?.depositPaidKsh),
              depositDueKsh: Math.max(
                0,
                Number(
                  normalizeOptionalNonNegativeInteger(sourceRow?.depositKsh) ??
                    buildingDefaultDepositKsh ??
                    refreshed.depositRequiredKsh ??
                    0
                ) -
                  Number(
                    normalizeOptionalNonNegativeInteger(sourceRow?.depositPaidKsh) ??
                      refreshed.depositPaidKsh ??
                      0
                  )
              ),
              buildingDefaultDepositKsh,
              currentMonthPaidKsh,
              balanceKsh: rentSnapshot?.balanceKsh ?? null,
              rentChargeStartDate,
              paymentDueDay: refreshed.configuredPaymentDueDay,
              graceDays: refreshed.configuredRentGraceDays
            }
          });
        }

        if (changedHouses.size > 0) {
          await persistRentLedgerStateNow();
        }

        const data = await buildLandlordRentSetupSheet(building);
        return res.json({
          data: {
            ...data,
            updatedCount: changedHouses.size
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/rent-bulk-sheet",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const billingMonth =
          typeof req.query.billingMonth === "string" && req.query.billingMonth.trim()
            ? billingMonthSchema.parse(req.query.billingMonth)
            : billingMonthFromDate(new Date());
        const registryRows = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );

        return res.json({
          data: {
            buildingId: building.id,
            buildingName: building.name,
            billingMonth,
            rentEnabled: paymentAccessService.isEnabled(building.id, "rent"),
            rows: registryRows.map((row) => ({
              houseNumber: row.houseNumber,
              residentName: row.residentName,
              residentPhone: row.residentPhone,
              residentUserId: row.residentUserId,
              hasActiveResident: row.hasActiveResident,
              billing: row.billing,
              verificationStatus: row.verificationStatus,
              monthlyRentKsh: row.monthlyRentKsh,
              depositKsh: row.depositKsh,
              balanceKsh: row.rentBalanceKsh,
              currentMonthOutstandingKsh: row.currentMonthRentOutstandingKsh,
              currentMonthLatePenaltyKsh: row.currentMonthLatePenaltyKsh,
              totalLatePenaltyKsh: row.totalLatePenaltyKsh,
              currentMonthPaidKsh: row.currentMonthRentPaidKsh,
              arrearsKsh: row.rentArrearsKsh,
              dueDate: row.rentDueDate,
              paymentStatus: row.rentPaymentStatus
            }))
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/rent-bulk-sheet",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot change rent charges."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        if (!paymentAccessService.isEnabled(building.id, "rent")) {
          return res.status(403).json({
            error: "Rent billing is disabled for this building."
          });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordRentBulkSheetSchema.parse(req.body ?? {});
        const registryRows = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const roomRowsByHouse = new Map(
          registryRows.map((row) => [normalizeHouseNumber(row.houseNumber), row])
        );
        const updated = [];

        for (const row of parsed.rows) {
          const houseNumber = normalizeHouseNumber(row.houseNumber);
          if (!roomRowsByHouse.has(houseNumber)) {
            return res.status(400).json({
              error: `House ${houseNumber || row.houseNumber} is not registered in ${building.name}.`
            });
          }

          const existing = rentLedgerService.getRentDue(building.id, houseNumber);
          const balanceKsh =
            row.balanceKsh == null
              ? Math.max(
                  0,
                  Number(existing?.balanceKsh ?? (row.monthlyRentKsh > 0 ? row.monthlyRentKsh : 0))
                )
              : Math.max(0, Math.round(row.balanceKsh));
          const snapshot = rentLedgerService.upsertRentDue(building.id, houseNumber, {
            monthlyRentKsh: Math.max(0, Math.round(row.monthlyRentKsh)),
            balanceKsh,
            dueDate: parsed.dueDate,
            note:
              parsed.note?.trim() ||
              `Bulk rent sheet for ${building.name} (${parsed.billingMonth}).`
          });

          if (userAccountService && row.depositKsh != null) {
            const roomRow = roomRowsByHouse.get(houseNumber);
            if (roomRow?.hasActiveResident) {
              const activeAgreement = await userAccountService.getActiveTenantAgreement({
                buildingId: building.id,
                houseNumber
              });
              const currentAgreement = activeAgreement.agreement;
              await userAccountService.upsertActiveTenantAgreement({
                buildingId: building.id,
                houseNumber,
                payload: {
                  identityType: currentAgreement?.identityType,
                  identityNumber: currentAgreement?.identityNumber,
                  identityDocumentUrls: currentAgreement?.identityDocumentUrls,
                  occupationStatus: currentAgreement?.occupationStatus,
                  occupationLabel: currentAgreement?.occupationLabel,
                  organizationName: currentAgreement?.organizationName,
                  organizationLocation: currentAgreement?.organizationLocation,
                  studentRegistrationNumber: currentAgreement?.studentRegistrationNumber,
                  sponsorName: currentAgreement?.sponsorName,
                  sponsorPhone: currentAgreement?.sponsorPhone,
                  emergencyContactName: currentAgreement?.emergencyContactName,
                  emergencyContactPhone: currentAgreement?.emergencyContactPhone,
                  leaseStartDate: currentAgreement?.leaseStartDate,
                  leaseEndDate: currentAgreement?.leaseEndDate,
                  monthlyRentKsh: Math.max(0, Math.round(row.monthlyRentKsh)),
                  depositKsh: Math.max(0, Math.round(row.depositKsh)),
                  depositPaidKsh: Math.min(
                    Math.max(0, Number(currentAgreement?.depositPaidKsh ?? 0)),
                    Math.max(0, Math.round(row.depositKsh))
                  ),
                  paymentDueDay: currentAgreement?.paymentDueDay,
                  specialTerms: currentAgreement?.specialTerms
                }
              });
            }
          }

          updated.push(snapshot);

          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber,
            action: "rent.profile.bulk_updated",
            summary: `Monthly rent set to KSh ${snapshot.monthlyRentKsh.toLocaleString("en-US")} for ${parsed.billingMonth}.`,
            actor: actorFromLandlordContext(context),
            metadata: {
              billingMonth: parsed.billingMonth,
              dueDate: parsed.dueDate,
              monthlyRentKsh: snapshot.monthlyRentKsh,
              depositKsh: row.depositKsh,
              balanceKsh: snapshot.balanceKsh,
              balanceOverridden: row.balanceKsh != null
            }
          });
        }

        await persistRentLedgerStateNow();
        const refreshedRows = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );

        return res.json({
          data: {
            buildingId: building.id,
            buildingName: building.name,
            billingMonth: parsed.billingMonth,
            updatedCount: updated.length,
            rows: refreshedRows.map((row) => ({
              houseNumber: row.houseNumber,
              residentName: row.residentName,
              residentPhone: row.residentPhone,
              residentUserId: row.residentUserId,
              hasActiveResident: row.hasActiveResident,
              billing: row.billing,
              verificationStatus: row.verificationStatus,
              monthlyRentKsh: row.monthlyRentKsh,
              depositKsh: row.depositKsh,
              balanceKsh: row.rentBalanceKsh,
              currentMonthOutstandingKsh: row.currentMonthRentOutstandingKsh,
              currentMonthLatePenaltyKsh: row.currentMonthLatePenaltyKsh,
              totalLatePenaltyKsh: row.totalLatePenaltyKsh,
              currentMonthPaidKsh: row.currentMonthRentPaidKsh,
              arrearsKsh: row.rentArrearsKsh,
              dueDate: row.rentDueDate,
              paymentStatus: row.rentPaymentStatus
            }))
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put("/api/landlord/rent-due/:houseNumber", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House manager accounts cannot change rent settings."
        });
      }

      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const normalizedHouseNumber = normalizeHouseNumber(houseNumber);
      const parsed = upsertRentDueSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      if (!buildingId.trim()) {
        return res.status(400).json({
          error: "Building ID is required to update rent settings."
        });
      }

      if (!paymentAccessService.isEnabled(buildingId, "rent")) {
        return res.status(403).json({
          error: "Rent billing is disabled for this building."
        });
      }

      const building = await store.getBuilding(buildingId);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const visibleHouseNumbers = new Set(
        (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
      );
      if (
        visibleHouseNumbers.size > 0 &&
        !visibleHouseNumbers.has(normalizedHouseNumber)
      ) {
        return res.status(400).json({
          error: `House ${normalizedHouseNumber} is not registered in ${building.name}.`
        });
      }

      const previousRentDue = rentLedgerService.getRentDue(
        building.id,
        normalizedHouseNumber
      );
      const previousBalanceKsh =
        previousRentDue == null
          ? null
          : Math.max(0, Math.round(Number(previousRentDue.balanceKsh ?? 0)));
      const data = rentLedgerService.upsertRentDue(
        building.id,
        normalizedHouseNumber,
        parsed
      );
      const balanceChanged =
        previousBalanceKsh != null &&
        previousBalanceKsh !== Math.max(0, Math.round(Number(data.balanceKsh ?? 0)));
      await persistRentLedgerStateNow();
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber: normalizedHouseNumber,
        action: "rent.profile.updated",
        summary: balanceChanged
          ? `Rent settings updated. Current balance changed from KSh ${previousBalanceKsh.toLocaleString("en-US")} to KSh ${data.balanceKsh.toLocaleString("en-US")}.`
          : `Rent settings updated. Monthly rent KSh ${data.monthlyRentKsh.toLocaleString("en-US")}.`,
        actor: actorFromLandlordContext(context),
        metadata: {
          monthlyRentKsh: data.monthlyRentKsh,
          previousBalanceKsh,
          balanceKsh: data.balanceKsh,
          balanceChanged,
          dueDate: data.dueDate
        }
      });

      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/payment-reports", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const visibleHouseNumbers = await listVisibleHouseNumbersForLandlordContext(context);
      const candidateReports = [...residentPaymentReports.values()].filter((item) =>
        visibleHouseNumbers.has(normalizeHouseNumber(item.houseNumber))
      );
      const scopedReports = await Promise.all(candidateReports.map(async (item) =>
        (await canManageBuildingFromLandlordContext(context, item.buildingId)) ? item : null
      ));
      const data = scopedReports.filter((item): item is ResidentPaymentReportRecord => Boolean(item))
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/payment-reports/:reportId/review", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const report = residentPaymentReports.get(req.params.reportId);
      if (!report) return res.status(404).json({ error: "Payment report not found." });
      if (!(await canManageBuildingFromLandlordContext(context, report.buildingId))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const visibleHouseNumbers = await listVisibleHouseNumbersForLandlordContext(context);
      if (!visibleHouseNumbers.has(normalizeHouseNumber(report.houseNumber))) {
        return res.status(403).json({ error: "House access denied" });
      }
      if (report.status !== "pending") {
        return res.status(409).json({ error: "This payment report has already been reviewed." });
      }
      const decision = String(req.body?.decision ?? "").trim();
      const reviewNote = String(req.body?.reviewNote ?? "").trim().slice(0, 500);
      if (decision !== "approve" && decision !== "reject") {
        return res.status(400).json({ error: "Choose approve or reject." });
      }
      if (decision === "reject" && !reviewNote) {
        return res.status(400).json({ error: "Add a short reason so the resident knows what to correct." });
      }

      if (
        decision === "approve" &&
        rejectIfModuleOff(res, report.buildingId, manualPostingModuleFor(report.paymentType))
      ) {
        return;
      }

      let postedPaymentId: string | undefined;
      if (decision === "approve") {
        const reference = report.providerReference || `RESIDENT-${report.id}`;
        if (report.paymentType === "rent") {
          const existing = rentLedgerService.listPayments({ buildingId: report.buildingId, houseNumber: report.houseNumber })
            .some((item) => item.providerReference.toLowerCase() === reference.toLowerCase());
          if (existing) return res.status(409).json({ error: "This payment reference is already in the rent ledger." });
          const payment = rentLedgerService.recordPayment({
            buildingId: report.buildingId,
            houseNumber: report.houseNumber,
            amountKsh: report.amountKsh,
            provider: report.provider,
            providerReference: reference,
            paidAt: report.paidAt,
            billingMonth: report.paidAt.slice(0, 7),
            tenantUserId: report.residentUserId,
            tenantName: report.residentName,
            phoneNumber: report.residentPhone,
            collectedByName: report.receivedByName,
            source: "manual"
          });
          postedPaymentId = payment.event.id;
          await persistRentLedgerStateNow();
        } else if (report.paymentType === "utilities") {
          if (!report.utilityType) {
            return res.status(409).json({ error: "This utility report has no water/electricity account selected." });
          }
          await ensureRecurringUtilityBillsCurrent("resident.payment_report.approval", {
            buildingId: report.buildingId,
            houseNumber: report.houseNumber,
            utilityType: report.utilityType
          });
          const existing = utilityBillingService.listPayments({ buildingId: report.buildingId, houseNumber: report.houseNumber })
            .some((item) => item.providerReference?.toLowerCase() === reference.toLowerCase());
          if (existing) return res.status(409).json({ error: "This payment reference is already in the utility ledger." });
          const payment = await recordResidentUtilityPaymentAndNotify(report.utilityType, report.buildingId, report.houseNumber, {
            amountKsh: report.amountKsh,
            provider: report.provider,
            providerReference: reference,
            paidAt: report.paidAt,
            note: report.note || "Resident payment confirmed by management",
            collectedByName: report.receivedByName,
            source: "manual"
          });
          postedPaymentId = payment.event.id;
        } else {
          if (!userAccountService) {
            return res.status(503).json({ error: "Deposit tracking requires the tenant agreement database." });
          }
          try {
            if (report.paymentType === "rent_deposit") {
              await userAccountService.adjustActiveTenantDepositPaid({
                buildingId: report.buildingId,
                houseNumber: report.houseNumber,
                deltaKsh: report.amountKsh
              });
            } else {
              const setupRows = await buildLandlordUtilityRegistryRows(report.buildingId, [report.houseNumber]);
              const setupRow = setupRows.find((row) => normalizeHouseNumber(row.houseNumber) === normalizeHouseNumber(report.houseNumber));
              await userAccountService.adjustActiveTenantUtilityDepositPaid({
                buildingId: report.buildingId,
                houseNumber: report.houseNumber,
                deltaKsh: report.amountKsh,
                requiredKsh: setupRow?.utilityDepositRequiredKsh
              });
            }
            postedPaymentId = report.id;
          } catch (error) {
            const mapped = mapDepositAllocationError(error);
            if (mapped) return res.status(mapped.status).json({ error: mapped.message });
            return next(error);
          }
        }
      }

      const updated: ResidentPaymentReportRecord = {
        ...report,
        status: decision === "approve" ? "approved" : "rejected",
        reviewedAt: new Date().toISOString(),
        reviewedBy: context.userId,
        reviewNote: reviewNote || undefined,
        postedPaymentId
      };
      residentPaymentReports.set(report.id, updated);
      persistRuntimeQueuesState();
      if (decision === "reject" || report.paymentType !== "utilities") {
        userSupportService.enqueueSystemNotifications(report.buildingId, report.houseNumber, [{
        title: decision === "approve" ? "Payment confirmed" : "Payment report needs attention",
        message: decision === "approve"
          ? `Management confirmed your ${report.paymentType === "utilities" ? `${report.utilityType ?? "utility"} utility` : report.paymentType === "rent_deposit" ? "rent deposit" : report.paymentType === "utility_deposit" ? "utility deposit" : "rent"} payment of KSh ${report.amountKsh.toLocaleString("en-KE")}. ${houseMonthlyStatus(report.buildingId, report.houseNumber)}`.trim()
          : `Management could not confirm your payment report. ${reviewNote}`,
        level: decision === "approve" ? "success" : "warning",
        source: "system",
        dedupeKey: `resident-payment-report-${report.id}-${decision}`
      }]);
      }
      return res.json({ data: updated });
    } catch (error) {
      return next(error);
    }
  });

  // Agent checks: per month, what tenants paid the agent and what the agent's
  // report shows (see services/performanceReport.ts). Read from the database
  // each time; it is small and changes rarely.
  // Deposits left with a house for its next tenant (see the move above).
  type HeldDeposit = { depositKsh: number | null; depositPaidKsh: number; fromTenantName: string; heldAt: string };
  const readHeldDeposits = async (): Promise<Record<string, HeldDeposit>> => {
    if (!repositoryContext.prisma) return {};
    const row = await repositoryContext.prisma.appState.findUnique({ where: { key: HOUSE_HELD_DEPOSITS_STATE_KEY } });
    return (row?.value as Record<string, HeldDeposit> | null) ?? {};
  };
  const writeHeldDeposits = async (value: Record<string, HeldDeposit>) => {
    await repositoryContext.prisma!.appState.upsert({
      where: { key: HOUSE_HELD_DEPOSITS_STATE_KEY },
      update: { value: value as object },
      create: { key: HOUSE_HELD_DEPOSITS_STATE_KEY, value: value as object }
    });
  };
  const heldDepositKey = (buildingId: string, houseNumber: string) => `${normalizeBuildingId(buildingId)}:${normalizeHouseNumber(houseNumber)}`;
  const saveHeldDeposit = async (buildingId: string, houseNumber: string, deposit: HeldDeposit) => {
    const all = await readHeldDeposits();
    all[heldDepositKey(buildingId, houseNumber)] = deposit;
    await writeHeldDeposits(all);
  };
  const takeHeldDeposit = async (buildingId: string, houseNumber: string): Promise<HeldDeposit | null> => {
    const all = await readHeldDeposits();
    const key = heldDepositKey(buildingId, houseNumber);
    const deposit = all[key] ?? null;
    if (deposit) {
      delete all[key];
      await writeHeldDeposits(all);
    }
    return deposit;
  };

  const readAgentMonthChecks = async (): Promise<AgentMonthCheck[]> => {
    if (!repositoryContext.prisma) return [];
    const row = await repositoryContext.prisma.appState.findUnique({ where: { key: AGENT_MONTH_CHECKS_STATE_KEY } });
    const value = row?.value as { checks?: AgentMonthCheck[] } | null;
    return Array.isArray(value?.checks) ? value.checks : [];
  };

  app.put("/api/landlord/agent-checks", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "Only the owner can record an agent check." });
      }
      if (!repositoryContext.prisma) {
        return res.status(503).json({ error: "Agent checks need the database." });
      }
      const buildingId = normalizeBuildingId(String(req.body?.buildingId ?? ""));
      const month = String(req.body?.month ?? "").trim();
      const agentName = String(req.body?.agentName ?? "").trim().slice(0, 80);
      if (!buildingId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !agentName) {
        return res.status(400).json({ error: "Choose the building, the month and the agent's name." });
      }
      const building = await store.getBuilding(buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const allowedHouses = new Set((building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item)));
      const houses: AgentMonthCheck["houses"] = {};
      for (const item of Array.isArray(req.body?.houses) ? req.body.houses : []) {
        const houseNumber = normalizeHouseNumber(String(item?.houseNumber ?? ""));
        const paid = Math.round(Number(item?.paidToAgentKsh) || 0);
        const reported = Math.round(Number(item?.reportedByAgentKsh) || 0);
        if (!houseNumber || !allowedHouses.has(houseNumber)) continue;
        if (paid < 0 || reported < 0 || paid > 1_000_000 || reported > 1_000_000) {
          return res.status(400).json({ error: `House ${houseNumber}: amounts must be between 0 and 1,000,000.` });
        }
        if (paid > 0 || reported > 0) houses[houseNumber] = { paidToAgentKsh: paid, reportedByAgentKsh: reported };
      }
      const actor = actorFromLandlordContext(context);
      const check: AgentMonthCheck = {
        buildingId: building.id,
        month,
        agentName,
        houses,
        updatedAt: new Date().toISOString(),
        updatedByName: actor.name
      };
      const checks = (await readAgentMonthChecks()).filter(
        (item) => !(item.buildingId === building.id && item.month === month)
      );
      checks.push(check);
      await repositoryContext.prisma.appState.upsert({
        where: { key: AGENT_MONTH_CHECKS_STATE_KEY },
        update: { value: { checks } as object },
        create: { key: AGENT_MONTH_CHECKS_STATE_KEY, value: { checks } as object }
      });
      return res.json({ data: { ...check, ...agentCheckShortfalls(check) } });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/building-performance", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "Building performance is available to building owners and finance staff." });
      }
      const buildingId = typeof req.query.buildingId === "string" ? normalizeBuildingId(req.query.buildingId) : "";
      const month = typeof req.query.month === "string" ? req.query.month.trim() : "";
      if (!buildingId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        return res.status(400).json({ error: "Choose a building and a valid month." });
      }
      const building = await store.getBuilding(buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const inMonth = (value?: string) => String(value ?? "").slice(0, 7) === month;
      const isCurrentMonth = month === billingMonthFromDate(new Date());
      // Past month: each house's rent as the ledger stood when the month
      // ended. A balance set after the month, before the ledger kept what it
      // replaced, can't be worked back past; those houses fall back to rent
      // received during the month.
      const closeAt = new Date(`${shiftMonth(month, 1)}-01T00:00:00.000Z`);
      const balanceSetsSince = new Date(rentLedgerService.getBalanceSetsSince());
      const untraceableHouses = new Set<string>();
      if (!isCurrentMonth && repositoryContext.prisma && closeAt < balanceSetsSince) {
        const rows = await repositoryContext.prisma.roomAccountAuditEvent.findMany({
          where: {
            buildingId: building.id,
            action: { in: RENT_BALANCE_SET_AUDIT_ACTIONS },
            createdAt: { gte: closeAt, lt: balanceSetsSince }
          },
          select: { houseNumber: true }
        });
        rows.forEach((item) => untraceableHouses.add(normalizeHouseNumber(item.houseNumber)));
      }
      const rentAtMonthClose = (buildingIdForHouse: string, houseNumber: string) => {
        if (untraceableHouses.has(normalizeHouseNumber(houseNumber))) return undefined;
        const rent = rentLedgerService.getRentDue(buildingIdForHouse, houseNumber);
        if (!rent?.dueDate) return undefined;
        return rentMonthAtClose({
          month,
          monthlyRentKsh: rent.monthlyRentKsh,
          balanceKsh: rent.balanceKsh,
          creditKsh: rent.creditKsh,
          cycleDueDate: rent.dueDate,
          schedulePolicy: rentSchedulePolicyFor(buildingIdForHouse, houseNumber),
          isBilled: (billingMonth) => !isRoomBillingHeld({ buildingId: buildingIdForHouse, houseNumber, kind: "rent", billingMonth }),
          latePenaltyCharges: rent.latePenaltyCharges,
          payments: rent.payments,
          balanceSets: rent.balanceSets
        });
      };
      const rentPayments = rentLedgerService.listPayments({ buildingId }).filter((item) => inMonth(item.paidAt));
      const utilityPayments = utilityBillingService.listPayments({ buildingId, limit: 2_000 }).filter((item) => inMonth(item.paidAt));
      const approvedDeposits = [...residentPaymentReports.values()].filter((item) =>
        item.buildingId === buildingId && item.status === "approved" &&
        (item.paymentType === "rent_deposit" || item.paymentType === "utility_deposit") && inMonth(item.paidAt)
      );
      const payments = [
        ...rentPayments.map((item) => ({
          id: item.id, houseNumber: item.houseNumber, type: "Rent", amountKsh: Number(item.rentAmountKsh ?? (item.amountKsh - Number(item.depositAmountKsh ?? 0))),
          provider: item.provider, paidAt: item.paidAt, collectedByName: item.collectedByName || (item.source === "mpesa" ? "Online M-PESA" : "Unknown"), collectionDestination: item.collectionDestination
        })),
        ...utilityPayments.map((item) => ({
          id: item.id, houseNumber: item.houseNumber, type: item.utilityType === "water" ? "Water" : "Electricity", amountKsh: Number(item.amountKsh ?? 0),
          provider: item.provider, paidAt: item.paidAt, collectedByName: item.collectedByName || (item.source === "mpesa" ? "Online M-PESA" : "Unknown"), collectionDestination: item.collectionDestination
        })),
        ...rentPayments.filter((item) => Number(item.depositAmountKsh ?? 0) > 0).map((item) => ({
          id: `${item.id}:deposit`, houseNumber: item.houseNumber, type: "Rent deposit", amountKsh: Number(item.depositAmountKsh ?? 0),
          provider: item.provider, paidAt: item.paidAt, collectedByName: item.collectedByName || (item.source === "mpesa" ? "Online M-PESA" : "Unknown"), collectionDestination: item.collectionDestination
        })),
        ...approvedDeposits.map((item) => ({
          id: item.id, houseNumber: item.houseNumber, type: item.paymentType === "rent_deposit" ? "Rent deposit" : "Utility deposit", amountKsh: Number(item.amountKsh ?? 0),
          provider: item.provider, paidAt: item.paidAt, collectedByName: item.receivedByName || "Unknown", collectionDestination: undefined
        }))
      ].filter((item) => item.amountKsh > 0).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
      const expenses = [...buildingExpenditures.values()].filter((item) => item.buildingId === buildingId && inMonth(item.paidAt || item.createdAt));
      const monthlyRemittances = [...agentRemittances.values()].filter((item) => item.buildingId === buildingId && inMonth(item.paidAt));
      const buildingAgentDisbursements = [...agentDisbursements.values()].filter((item) => item.buildingId === buildingId);
      const buildingAgentAdvanceSettlements = [...agentAdvanceSettlements.values()].filter((item) => item.buildingId === buildingId);
      const settlementsByAdvanceId = new Map<string, number>();
      buildingAgentAdvanceSettlements.forEach((item) => {
        settlementsByAdvanceId.set(
          item.advanceId,
          (settlementsByAdvanceId.get(item.advanceId) ?? 0) + item.amountKsh
        );
      });
      const openAgentAdvances = buildingAgentDisbursements
        .filter((item) => item.kind === "advance")
        .map((item) => ({
          ...item,
          outstandingKsh: getAgentAdvanceOutstandingKsh(item.amountKsh, settlementsByAdvanceId.get(item.id) ?? 0)
        }))
        .filter((item) => item.outstandingKsh > 0)
        .sort((a, b) => a.paidAt.localeCompare(b.paidAt));
      const monthlyAgentDisbursements = buildingAgentDisbursements
        .filter((item) => inMonth(item.paidAt))
        .map((item) => ({
          ...item,
          outstandingKsh: item.kind === "advance"
            ? getAgentAdvanceOutstandingKsh(item.amountKsh, settlementsByAdvanceId.get(item.id) ?? 0)
            : 0
        }))
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
      const monthlyAgentAdvanceSettlements = buildingAgentAdvanceSettlements
        .filter((item) => inMonth(item.paidAt))
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
      const agentReconciliation = new Map<string, {
        agentName: string;
        collectedKsh: number;
        commissionKsh: number;
        remittedKsh: number;
      }>();
      const getAgentReconciliation = (name: string) => {
        const agentName = name.trim() || "Unknown";
        const key = agentName.toLowerCase();
        const current = agentReconciliation.get(key) ?? {
          agentName,
          collectedKsh: 0,
          commissionKsh: 0,
          remittedKsh: 0
        };
        agentReconciliation.set(key, current);
        return current;
      };
      for (const item of payments) {
        if (item.collectionDestination === "agent") {
          getAgentReconciliation(item.collectedByName || "Unknown").collectedKsh += item.amountKsh;
        }
      }
      for (const item of expenses) {
        if (item.category === "agent_commission") {
          getAgentReconciliation(item.payeeName || "Unknown").commissionKsh += Number(item.amountKsh ?? 0);
        }
      }
      for (const item of monthlyRemittances) {
        getAgentReconciliation(item.agentName).remittedKsh += Number(item.amountKsh ?? 0);
      }
      const expenseBreakdown = new Map<string, { category: string; payeeName: string; amountKsh: number; count: number }>();
      for (const item of expenses) {
        const payeeName = item.payeeName?.trim() || "Unknown";
        const key = `${item.category}:${payeeName}`;
        const current = expenseBreakdown.get(key) ?? { category: item.category, payeeName, amountKsh: 0, count: 0 };
        current.amountKsh += Number(item.amountKsh ?? 0);
        current.count += 1;
        expenseBreakdown.set(key, current);
      }
      const totalReceivedKsh = payments.reduce((sum, item) => sum + item.amountKsh, 0);
      const rentReceivedKsh = payments.filter((item) => item.type === "Rent").reduce((sum, item) => sum + item.amountKsh, 0);
      const utilitiesReceivedKsh = payments.filter((item) => item.type === "Water" || item.type === "Electricity").reduce((sum, item) => sum + item.amountKsh, 0);
      const depositsReceivedKsh = payments.filter((item) => item.type.includes("deposit")).reduce((sum, item) => sum + item.amountKsh, 0);
      const expenseTotalKsh = expenses.reduce((sum, item) => sum + Number(item.amountKsh ?? 0), 0);
      const collectors = new Map<string, { name: string; amountKsh: number; count: number }>();
      for (const item of payments) {
        const name = item.collectionDestination === "building_account"
          ? "Building billing account"
          : item.collectionDestination === "agent"
            ? `Agent: ${item.collectedByName || "Name not recorded"}`
            : "Not classified";
        const current = collectors.get(name) ?? { name, amountKsh: 0, count: 0 };
        current.amountKsh += item.amountKsh;
        current.count += 1;
        collectors.set(name, current);
      }
      return res.json({ data: {
        buildingId, month, totalReceivedKsh, rentReceivedKsh, utilitiesReceivedKsh, depositsReceivedKsh,
        expenseTotalKsh, netAfterCostsKsh: totalReceivedKsh - expenseTotalKsh,
        remittedToOwnerKsh: monthlyRemittances.reduce((sum, item) => sum + item.amountKsh, 0),
        remittances: monthlyRemittances.sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
        agentDisbursementTotalKsh: monthlyAgentDisbursements.reduce((sum, item) => sum + item.amountKsh, 0),
        agentDisbursementCount: monthlyAgentDisbursements.length,
        agentAdvanceOutstandingKsh: openAgentAdvances.reduce((sum, item) => sum + item.outstandingKsh, 0),
        agentDisbursements: monthlyAgentDisbursements,
        agentAdvanceSettlements: monthlyAgentAdvanceSettlements,
        openAgentAdvances,
        agentReconciliation: [...agentReconciliation.values()]
          .map((item) => ({
            ...item,
            unreconciledKsh: item.collectedKsh - item.commissionKsh - item.remittedKsh
          }))
          .sort((a, b) => a.agentName.localeCompare(b.agentName)),
        paymentCount: payments.length, expenseCount: expenses.length,
        collectors: [...collectors.values()].sort((a, b) => b.amountKsh - a.amountKsh),
        expenses: [...expenseBreakdown.values()].sort((a, b) => b.amountKsh - a.amountKsh),
        payments,
        agentCheck: await (async () => {
          const check = (await readAgentMonthChecks()).find(
            (item) => item.buildingId === buildingId && item.month === month
          );
          return check ? { ...check, ...agentCheckShortfalls(check) } : null;
        })(),
        // Every cost line for the month, for the printed record.
        expenseItems: expenses
          .map((item) => ({
            paidAt: item.paidAt || item.createdAt,
            category: item.category,
            title: item.title,
            payeeName: item.payeeName,
            houseNumber: item.houseNumber,
            amountKsh: Number(item.amountKsh ?? 0)
          }))
          .sort((a, b) => String(a.paidAt).localeCompare(String(b.paidAt))),
        buildingName: building.name,
        isCurrentMonth,
        houses: buildReportHouses({
          month,
          isCurrentMonth,
          payments,
          houses: (await listLandlordResidentDirectoryRows([building])).map((row) => ({
            monthAtClose: isCurrentMonth ? undefined : rentAtMonthClose(building.id, row.houseNumber),
            houseNumber: row.houseNumber,
            residentName: row.residentName,
            hasActiveResident: row.hasActiveResident,
            rentEnabled: row.rentEnabled,
            rentBilled: row.billing?.rent.billed,
            notBilledReason: row.billing?.rent.billed === false ? row.billing.rent.reason : undefined,
            rentEarlierDueKsh: row.rentArrearsKsh,
            monthlyRentKsh: row.monthlyRentKsh,
            rentDueDate: row.rentMonthDueDate,
            rentStage: row.rentStage,
            currentMonthRentPaidKsh: row.currentMonthRentPaidKsh,
            currentRentDueKsh: row.currentRentDueKsh,
            rentBalanceKsh: row.rentBalanceKsh,
            depositRequiredKsh: row.depositRequiredKsh,
            depositPaidKsh: row.depositPaidKsh,
            utilityBalanceKsh: row.utilityBalanceKsh
          }))
        })
      }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/rent-payments", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const scope = await resolveLandlordHouseScope(context, buildingId);
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;

      if (houseNumber && !scope.canSeeHouse(houseNumber)) {
        return res.status(403).json({ error: "House access denied" });
      }

      if (buildingId) {
        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
      }

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      const data = rentLedgerService
        .listPayments({
          buildingId,
          houseNumber
        })
        .filter((item) => scope.canSee(item))
        .slice(0, limit);

      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/rent/:houseNumber/payments", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const parsed = recordAdminRentPaymentSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      if (!buildingId.trim()) {
        return res.status(400).json({
          error: "Building ID is required to record a rent payment."
        });
      }

      if (!paymentAccessService.isEnabled(buildingId, "rent")) {
        return res.status(403).json({
          error: "Rent billing is disabled for this building."
        });
      }

      const providerReference =
        parsed.providerReference?.trim() ||
        (parsed.provider === "cash"
          ? buildManualRentPaymentReference(parsed.provider, buildingId, houseNumber)
          : "");

      if (!providerReference) {
        return res.status(400).json({
          error: "Reference is required for non-cash rent payments."
        });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (rejectIfModuleOff(res, buildingId, "manualRentPosting")) return;

      if (!rentLedgerService.getRentDue(buildingId, houseNumber) && userAccountService) {
        const agreementState = await userAccountService.getActiveTenantAgreement({
          buildingId,
          houseNumber
        });
        const agreement = agreementState.agreement;
        const monthlyRentKsh = Math.max(0, Number(agreement?.monthlyRentKsh ?? 0));

        if (agreementState.hasActiveResident && agreement && monthlyRentKsh > 0) {
          const now = new Date();
          const leaseStart = agreement.leaseStartDate
            ? new Date(`${agreement.leaseStartDate}T00:00:00.000Z`)
            : null;
          const fallbackDay = Number.isFinite(agreement.paymentDueDay)
            ? Number(agreement.paymentDueDay)
            : leaseStart && !Number.isNaN(leaseStart.getTime())
              ? leaseStart.getUTCDate()
              : now.getUTCDate();
          const lastDayOfMonth = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)
          ).getUTCDate();
          const dueDay = Math.min(Math.max(Math.trunc(fallbackDay), 1), lastDayOfMonth);
          const dueDate = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), dueDay, 0, 0, 0, 0)
          ).toISOString();

          rentLedgerService.upsertRentDue(buildingId, houseNumber, {
            monthlyRentKsh,
            balanceKsh: monthlyRentKsh,
            dueDate,
            note: "Initialized from tenant agreement."
          });
        }
      }

      const depositAmountKsh = Math.round(Number(parsed.depositAmountKsh ?? 0));
      if (depositAmountKsh > parsed.amountKsh) {
        return res.status(400).json({ error: "Deposit allocation cannot exceed the payment amount." });
      }
      let depositAgreementState: Awaited<ReturnType<NonNullable<typeof userAccountService>["getActiveTenantAgreement"]>> | null = null;
      if (depositAmountKsh > 0) {
        if (!userAccountService) {
          return res.status(400).json({ error: "Tenant deposit details are unavailable for this house." });
        }
        depositAgreementState = await userAccountService.getActiveTenantAgreement({ buildingId, houseNumber });
        const agreement = depositAgreementState.agreement;
        if (!depositAgreementState.hasActiveResident || agreement?.depositKsh == null) {
          return res.status(400).json({ error: "Set the tenant's required deposit before allocating a payment to deposit." });
        }
        if (Number(agreement.depositPaidKsh ?? 0) + depositAmountKsh > Number(agreement.depositKsh)) {
          return res.status(400).json({ error: "Deposit allocation exceeds the remaining deposit due." });
        }
      }

      const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
        buildingId,
        "/api/payments/mpesa/rent-callback"
      );
      const outcome = rentLedgerService.recordPayment({
        buildingId,
        houseNumber,
        amountKsh: parsed.amountKsh,
        depositAmountKsh,
        provider: parsed.provider,
        providerReference,
        phoneNumber: parsed.phoneNumber,
        billingMonth: parsed.billingMonth,
        paidAt: parsed.paidAt,
        collectedByName: parsed.collectedByName,
        collectionDestination: parsed.collectionDestination,
        source: "manual",
        paymentProfileId: buildingPaymentProfile.publicProfile?.id,
        paymentProfileName: buildingPaymentProfile.publicProfile?.name,
        paymentAccountReference: buildingPaymentProfile.assignment.accountReference
      });

      if (outcome.created && depositAmountKsh > 0 && userAccountService) {
        try {
          await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositAmountKsh });
        } catch (error) {
          rentLedgerService.updateDepositAllocation({ buildingId, houseNumber, paymentId: outcome.event.id, depositAmountKsh: 0 });
          await persistRentLedgerStateNow();
          throw error;
        }
      }
      if (!outcome.created && Number(outcome.event.depositAmountKsh ?? 0) !== depositAmountKsh) {
        return res.status(409).json({ error: "This reference is already recorded with a different rent/deposit split." });
      }

      const providerLabel =
        parsed.provider === "mpesa"
          ? "M-PESA"
          : parsed.provider === "cash"
            ? "Cash"
            : parsed.provider === "bank"
              ? "Bank"
              : "Card";

      // receipt: false when the payment is part of a rent + utilities payment
      // that sends one receipt for both.
      if (outcome.applied && outcome.snapshot && req.body?.receipt !== false) {
        userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [
          {
            title: "Rent Payment Received",
            message: rentPaymentBalanceMessage(
              providerLabel,
              outcome.event.amountKsh,
              outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
              outcome.event.depositAmountKsh ?? 0,
              { buildingId: buildingId, houseNumber: houseNumber },
              depositAgreementState?.agreement?.depositKsh == null
                ? undefined
                : Math.max(
                    0,
                    Number(depositAgreementState.agreement.depositKsh) -
                      Number(depositAgreementState.agreement.depositPaidKsh ?? 0) -
                      (outcome.created ? depositAmountKsh : 0)
                  )
            ),
            level: "success",
            source: "rent",
            dedupeKey: `rent-payment-${outcome.event.providerReference}`,
            smsTo: outcome.event.phoneNumber ? [outcome.event.phoneNumber] : undefined
          }
        ]);
      }

      await persistRentLedgerStateNow();
      await recordRoomAccountAuditEvent({
        buildingId,
        houseNumber,
        action: "rent.payment.recorded",
        summary: `${providerLabel} receipt of KSh ${outcome.event.amountKsh.toLocaleString("en-US")} recorded: KSh ${(outcome.event.rentAmountKsh ?? outcome.event.amountKsh).toLocaleString("en-US")} rent and KSh ${(outcome.event.depositAmountKsh ?? 0).toLocaleString("en-US")} deposit.`,
        actor: actorFromLandlordContext(context),
        metadata: {
          paymentId: outcome.event.id,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          amountKsh: outcome.event.amountKsh,
          billingMonth: outcome.event.billingMonth,
          paidAt: outcome.event.paidAt,
          applied: outcome.applied
        }
      });
      const notificationBuilding =
        context.role === "caretaker" ? await store.getBuilding(buildingId) : null;
      await enqueueOwnerNotificationForManagementAction(context, {
        title: "Rent Payment Recorded",
        message: `${actorFromLandlordContext(context).name || "House manager"} recorded a ${providerLabel} receipt of KSh ${outcome.event.amountKsh.toLocaleString("en-US")} for ${notificationBuilding?.name ?? buildingId} house ${houseNumber}: KSh ${(outcome.event.rentAmountKsh ?? outcome.event.amountKsh).toLocaleString("en-US")} rent and KSh ${(outcome.event.depositAmountKsh ?? 0).toLocaleString("en-US")} deposit.`,
        level: "success",
        action: "rent.payment.recorded",
        buildingId,
        buildingName: notificationBuilding?.name,
        houseNumber,
        dedupeKey: `manager-rent-payment-${outcome.event.id}`,
        metadata: {
          paymentId: outcome.event.id,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          amountKsh: outcome.event.amountKsh,
          billingMonth: outcome.event.billingMonth,
          paidAt: outcome.event.paidAt,
          applied: outcome.applied
        }
      });
      return res.status(outcome.applied ? 201 : 202).json({
        data: {
          id: outcome.event.id,
          buildingId: outcome.event.buildingId,
          houseNumber: outcome.event.houseNumber,
          amountKsh: outcome.event.amountKsh,
          rentAmountKsh: outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
          depositAmountKsh: outcome.event.depositAmountKsh ?? 0,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          paidAt: outcome.event.paidAt,
          applied: outcome.applied,
          rentStatus: outcome.snapshot?.paymentStatus.toUpperCase() ?? "PENDING_PROFILE"
        },
        role: context.role
      });
    } catch (error) {
      const mapped = mapDepositAllocationError(error);
      if (mapped) return res.status(mapped.status).json({ error: mapped.message });
      return next(error);
    }
  });

  // One receipt for a payment recorded as rent and utilities together (each
  // part was recorded with receipt: false).
  app.post("/api/landlord/houses/:houseNumber/payment-receipt", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      const { houseNumber } = houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber });
      const buildingId = typeof req.body?.buildingId === "string" ? req.body.buildingId : "";
      if (!buildingId.trim()) {
        return res.status(400).json({ error: "Building ID is required to send a receipt." });
      }
      if (!(await canManageBuildingFromLandlordContext(context, buildingId))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const rentPaymentId = typeof req.body?.rentPaymentId === "string" ? req.body.rentPaymentId.trim() : "";
      const utilityPaymentIds = new Set<string>(
        Array.isArray(req.body?.utilityPaymentIds)
          ? req.body.utilityPaymentIds.map((id: unknown) => String(id ?? "").trim()).filter(Boolean).slice(0, 24)
          : []
      );
      const rentPayment = rentPaymentId
        ? rentLedgerService.listPayments({ buildingId, houseNumber }).find((payment) => payment.id === rentPaymentId)
        : undefined;
      const utilityAllocations: UtilityPaymentAllocation[] = [];
      for (const bill of utilityBillingService.listBillsForHouse(buildingId, houseNumber, undefined, 120)) {
        for (const event of bill.payments) {
          if (utilityPaymentIds.has(event.id)) {
            utilityAllocations.push({ event, bill, appliedAmountKsh: event.amountKsh });
          }
        }
      }
      if (!rentPayment && utilityAllocations.length === 0) {
        return res.status(404).json({ error: "No recorded payment found for this receipt." });
      }

      const combined = utilityBillingService.isCombinedChargeBuilding(buildingId);
      const utilityKsh = (type?: string) => utilityAllocations
        .filter((item) => !type || item.event.utilityType === type)
        .reduce((sum, item) => sum + item.appliedAmountKsh, 0);
      const rentKsh = rentPayment?.rentAmountKsh ?? rentPayment?.amountKsh ?? 0;
      const firstEvent = rentPayment ?? utilityAllocations[0]!.event;
      const provider = firstEvent.provider === "mpesa" ? "M-PESA" : firstEvent.provider === "cash" ? "Cash" : firstEvent.provider === "bank" ? "Bank" : "Card";
      const payerPhone = rentPayment?.phoneNumber ?? utilityAllocations.find((item) => item.event.phoneNumber)?.event.phoneNumber;
      const inserted = userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [{
        title: "Payment Received",
        message: formatHousePaymentReceipt({
          provider,
          parts: [
            { label: "rent", amountKsh: rentKsh },
            ...(combined
              ? [{ label: "utilities", amountKsh: utilityKsh() }]
              : [{ label: "water", amountKsh: utilityKsh("water") }, { label: "electricity", amountKsh: utilityKsh("electricity") }])
          ],
          statusLine: houseMonthlyStatus(buildingId, houseNumber, { rentKsh, utilityAllocations })
        }),
        level: "success",
        source: "rent",
        dedupeKey: `house-payment-${firstEvent.id}`,
        smsTo: payerPhone ? [payerPhone] : undefined
      }]);
      return res.status(201).json({ data: { sent: inserted.length > 0 }, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.patch(
    "/api/landlord/rent/:houseNumber/payments/:paymentId/allocation",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) return;
        if (context.role === "caretaker") {
          return res.status(403).json({ error: "House manager accounts cannot change payment allocations." });
        }
        const { houseNumber } = houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber });
        const paymentId = String(req.params.paymentId ?? "").trim();
        const parsed = updateRentPaymentAllocationSchema.parse(req.body);
        const buildingId = typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string" ? req.query.buildingId : "";
        if (!paymentId || !buildingId.trim()) {
          return res.status(400).json({ error: "Building and payment details are required." });
        }
        if (!(await canManageBuildingFromLandlordContext(context, buildingId))) {
          return res.status(403).json({ error: "Building access denied" });
        }
        const previousEvent = rentLedgerService.listPayments({ buildingId, houseNumber })
          .find((payment) => payment.id === paymentId);
        if (!previousEvent) return res.status(404).json({ error: "Rent payment not found." });
        if (parsed.depositAmountKsh > previousEvent.amountKsh) {
          return res.status(400).json({ error: "Deposit allocation cannot exceed the payment amount." });
        }
        const previousDepositAmountKsh = Math.max(0, Number(previousEvent.depositAmountKsh ?? 0));
        const depositDeltaKsh = parsed.depositAmountKsh - previousDepositAmountKsh;
        if (depositDeltaKsh !== 0 && !userAccountService) {
          return res.status(400).json({ error: "Tenant deposit details are unavailable for this house." });
        }
        if (depositDeltaKsh !== 0) {
          await userAccountService!.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositDeltaKsh });
        }
        let outcome: ReturnType<RentLedgerService["updateDepositAllocation"]> = null;
        try {
          outcome = rentLedgerService.updateDepositAllocation({
            buildingId,
            houseNumber,
            paymentId,
            depositAmountKsh: parsed.depositAmountKsh
          });
          if (!outcome) throw new Error("Rent payment not found.");
        } catch (error) {
          if (depositDeltaKsh !== 0) {
            await userAccountService!.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: -depositDeltaKsh });
          }
          throw error;
        }
        await persistRentLedgerStateNow();
        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber,
          action: "rent.payment.allocation.updated",
          summary: `Payment allocation updated: KSh ${outcome.event.rentAmountKsh ?? outcome.event.amountKsh} to rent and KSh ${outcome.event.depositAmountKsh ?? 0} to deposit.`,
          actor: actorFromLandlordContext(context),
          metadata: {
            paymentId,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            receivedAmountKsh: outcome.event.amountKsh,
            previousRentAmountKsh: previousEvent.rentAmountKsh ?? previousEvent.amountKsh,
            previousDepositAmountKsh,
            rentAmountKsh: outcome.event.rentAmountKsh ?? outcome.event.amountKsh,
            depositAmountKsh: outcome.event.depositAmountKsh ?? 0
          }
        });
        return res.json({ data: outcome.event, role: context.role });
      } catch (error) {
        const mapped = mapDepositAllocationError(error);
        if (mapped) return res.status(mapped.status).json({ error: mapped.message });
        return next(error);
      }
    }
  );

  app.patch("/api/landlord/rent/:houseNumber/payments/:paymentId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House manager accounts cannot edit rent payments."
        });
      }

      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const paymentId = String(req.params.paymentId ?? "").trim();
      const parsed = recordAdminRentPaymentSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      if (!paymentId) {
        return res.status(400).json({ error: "Payment ID is required." });
      }

      if (!buildingId.trim()) {
        return res.status(400).json({
          error: "Building ID is required to edit a rent payment."
        });
      }

      if (parsed.provider === "mpesa") {
        return res.status(400).json({
          error: "M-PESA rent payments cannot be edited. Delete and re-record a manual non-M-PESA payment instead."
        });
      }

      const providerReference =
        parsed.providerReference?.trim() ||
        (parsed.provider === "cash"
          ? buildManualRentPaymentReference(parsed.provider, buildingId, houseNumber)
          : "");

      if (!providerReference) {
        return res.status(400).json({
          error: "Reference is required for non-cash rent payments."
        });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const buildingPaymentProfile = paymentProfileService.resolveForBuilding(
        buildingId,
        "/api/payments/mpesa/rent-callback"
      );
      const outcome = rentLedgerService.replaceManualPayment({
        buildingId,
        houseNumber,
        paymentId,
        amountKsh: parsed.amountKsh,
        provider: parsed.provider,
        providerReference,
        phoneNumber: parsed.phoneNumber,
        billingMonth: parsed.billingMonth,
        paidAt: parsed.paidAt,
        paymentProfileId: buildingPaymentProfile.publicProfile?.id,
        paymentProfileName: buildingPaymentProfile.publicProfile?.name,
        paymentAccountReference: buildingPaymentProfile.assignment.accountReference
      });

      if (!outcome) {
        return res.status(404).json({ error: "Rent payment not found." });
      }

      const providerLabel =
        outcome.event.provider === "cash"
          ? "Cash"
          : outcome.event.provider === "bank"
            ? "Bank"
            : "Card";

      userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [
        {
          title: "Rent Payment Updated",
          message: `${providerLabel} rent payment ${outcome.event.providerReference} of KSh ${outcome.event.amountKsh.toLocaleString("en-US")} has been updated.`,
          level: "info",
          source: "rent",
          dedupeKey: `rent-payment-edited-${outcome.event.id}`
        }
      ]);

      await persistRentLedgerStateNow();
      await recordRoomAccountAuditEvent({
        buildingId,
        houseNumber,
        action: "rent.payment.edited",
        summary: `${providerLabel} rent payment updated to KSh ${outcome.event.amountKsh.toLocaleString("en-US")}.`,
        actor: actorFromLandlordContext(context),
        metadata: {
          previousPaymentId: outcome.previousEvent.id,
          paymentId: outcome.event.id,
          previousProvider: outcome.previousEvent.provider,
          provider: outcome.event.provider,
          previousProviderReference: outcome.previousEvent.providerReference,
          providerReference: outcome.event.providerReference,
          previousAmountKsh: outcome.previousEvent.amountKsh,
          amountKsh: outcome.event.amountKsh,
          previousPaidAt: outcome.previousEvent.paidAt,
          paidAt: outcome.event.paidAt,
          applied: outcome.applied
        }
      });
      await enqueueLandlordWorkspaceNotification(context, {
        title: "Rent Payment Edited",
        message: `${providerLabel} rent payment for house ${houseNumber} was updated to KSh ${outcome.event.amountKsh.toLocaleString("en-US")}.`,
        level: "info",
        action: "rent.payment.edited",
        buildingId,
        houseNumber,
        dedupeKey: `rent-payment-edited-${outcome.event.id}`,
        metadata: {
          paymentId: outcome.event.id,
          previousPaymentId: outcome.previousEvent.id,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          amountKsh: outcome.event.amountKsh,
          billingMonth: outcome.event.billingMonth,
          paidAt: outcome.event.paidAt
        }
      });

      return res.json({
        data: {
          buildingId: outcome.event.buildingId,
          houseNumber: outcome.event.houseNumber,
          paymentId: outcome.event.id,
          previousPaymentId: outcome.previousEvent.id,
          amountKsh: outcome.event.amountKsh,
          provider: outcome.event.provider,
          providerReference: outcome.event.providerReference,
          paidAt: outcome.event.paidAt,
          applied: outcome.applied,
          rentStatus: outcome.snapshot?.paymentStatus.toUpperCase() ?? "PENDING_PROFILE"
        },
        role: context.role
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes("Only manually recorded non-M-PESA")) {
          return res.status(400).json({ error: error.message });
        }
        if (error.message === "PAYMENT_REFERENCE_ALREADY_EXISTS") {
          return res.status(409).json({
            error: "Another rent payment already uses that reference."
          });
        }
      }
      return next(error);
    }
  });

  const handleLandlordUnrecordRentPayment = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot unrecord rent payments."
          });
        }

        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const paymentId = String(req.params.paymentId ?? "").trim();
        const buildingId =
          typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : typeof req.body?.buildingId === "string"
              ? req.body.buildingId
              : "";

        if (!paymentId) {
          return res.status(400).json({ error: "Payment ID is required." });
        }

        if (!buildingId.trim()) {
          return res.status(400).json({
            error: "Building ID is required to unrecord a rent payment."
          });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const paymentEvent = rentLedgerService.listPayments({ buildingId, houseNumber })
          .find((payment) => payment.id === paymentId);
        if (!paymentEvent) {
          return res.status(404).json({ error: "Rent payment not found." });
        }
        const depositAmountKsh = Math.max(0, Number(paymentEvent.depositAmountKsh ?? 0));
        if (depositAmountKsh > 0) {
          if (!userAccountService) {
            return res.status(400).json({ error: "Tenant deposit details are unavailable for this house." });
          }
          await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: -depositAmountKsh });
        }
        let outcome: ReturnType<RentLedgerService["unrecordCashPayment"]> = null;
        try {
          outcome = rentLedgerService.unrecordCashPayment({ buildingId, houseNumber, paymentId });
        } catch (error) {
          if (depositAmountKsh > 0 && userAccountService) {
            await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositAmountKsh });
          }
          throw error;
        }
        if (!outcome) {
          if (depositAmountKsh > 0 && userAccountService) {
            await userAccountService.adjustActiveTenantDepositPaid({ buildingId, houseNumber, deltaKsh: depositAmountKsh });
          }
          return res.status(404).json({ error: "Rent payment not found." });
        }

        await persistRentLedgerStateNow();
        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber,
          action: "rent.payment.unrecorded",
          summary: `Rent payment of KSh ${outcome.event.amountKsh.toLocaleString("en-US")} unrecorded.`,
          actor: actorFromLandlordContext(context),
          metadata: {
            paymentId: outcome.event.id,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            amountKsh: outcome.event.amountKsh,
            applied: outcome.applied
          }
        });
        return res.json({
          data: {
            buildingId: outcome.event.buildingId,
            houseNumber: outcome.event.houseNumber,
            paymentId: outcome.event.id,
            amountKsh: outcome.event.amountKsh,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            applied: outcome.applied,
            rentStatus: outcome.snapshot?.paymentStatus.toUpperCase() ?? "PENDING_PROFILE"
          },
          role: context.role
        });
      } catch (error) {
        const mapped = mapDepositAllocationError(error);
        if (mapped) return res.status(mapped.status).json({ error: mapped.message });
        if (
          error instanceof Error &&
          error.message.includes("Only manually recorded")
        ) {
          return res.status(400).json({ error: error.message });
        }
        return next(error);
      }
    };

  app.delete(
    "/api/landlord/rent/:houseNumber/payments/:paymentId",
    handleLandlordUnrecordRentPayment
  );
  app.post(
    "/api/landlord/rent/:houseNumber/payments/:paymentId/unrecord",
    handleLandlordUnrecordRentPayment
  );

  app.post("/api/resident/agreement/accept", async (req, res, next) => {
    try {
      if (!userAccountService) return res.status(503).json({ error: "Agreement service unavailable." });
      const session = await getResidentSession(req, res);
      if (!session) return;
      if (rejectIfModuleOff(res, session.buildingId, "tenantAgreements")) return;
      if (req.body?.confirmed !== true) return res.status(400).json({ error: "Confirm that you reviewed the agreement terms." });
      const current = await userAccountService.getActiveTenantAgreement({ buildingId: session.buildingId, houseNumber: session.houseNumber });
      if (!current.resident || current.resident.userId !== session.userId) return res.status(403).json({ error: "Agreement access denied." });
      const agreement = await userAccountService.acknowledgeActiveTenantAgreement({
        buildingId: session.buildingId, houseNumber: session.houseNumber, residentUserId: session.userId,
        method: "resident_portal", actorUserId: session.userId, actorName: current.resident.fullName,
        leaseDocument: await getBuildingLeaseDocument(session.buildingId),
        note: typeof req.body?.note === "string" ? req.body.note.slice(0, 500) : undefined
      });
      return res.json({ data: agreement });
    } catch (error) {
      if (error instanceof Error && error.message === "AGREEMENT_NOT_AWAITING_ACKNOWLEDGMENT") return res.status(409).json({ error: "There is no agreement awaiting your acknowledgment." });
      return next(error);
    }
  });

  app.post(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/agreement/witness",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) return;
        if (context.role === "caretaker") return res.status(403).json({ error: "Caretaker access is read-only for tenant agreements." });
        if (!userAccountService) return res.status(503).json({ error: "Agreement service unavailable." });
        if (rejectIfModuleOff(res, req.params.buildingId ?? "", "tenantAgreements")) return;
        if (req.body?.confirmed !== true) return res.status(400).json({ error: "Confirm the resident acknowledged these terms in person." });
        const building = await store.getBuilding(req.params.buildingId?.trim() ?? "");
        if (!building) return res.status(404).json({ error: "Building not found." });
        if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied." });
        const houseNumber = normalizeHouseNumber(houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber);
        const current = await userAccountService.getActiveTenantAgreement({ buildingId: building.id, houseNumber });
        if (!current.resident) return res.status(409).json({ error: "An active resident is required." });
        const agreement = await userAccountService.acknowledgeActiveTenantAgreement({
          buildingId: building.id, houseNumber, residentUserId: current.resident.userId, method: "staff_witnessed",
          actorUserId: context.userId, actorName: "Management",
          leaseDocument: await getBuildingLeaseDocument(building.id),
          note: typeof req.body?.note === "string" ? req.body.note.slice(0, 500) : undefined
        });
        return res.json({ data: agreement });
      } catch (error) {
        if (error instanceof Error && error.message === "AGREEMENT_NOT_AWAITING_ACKNOWLEDGMENT") return res.status(409).json({ error: "Save the agreement terms and request resident acknowledgment before recording a witness." });
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/resident-phone",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) return;
        if (context.role === "caretaker") {
          return res.status(403).json({ error: "Caretaker access is read-only for resident identity details." });
        }
        if (!userAccountService) {
          return res.status(503).json({ error: "User account service unavailable. Database connection is required." });
        }
        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) return res.status(404).json({ error: "Building not found." });
        if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
          return res.status(403).json({ error: "Building access denied." });
        }
        const houseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber
        );
        const parsed = landlordResidentPhoneUpdateSchema.parse(req.body ?? {});
        const result = await userAccountService.updateActiveTenantPhone({
          buildingId: building.id,
          houseNumber,
          phoneNumber: parsed.phoneNumber,
          additionalPhoneNumbers: parsed.additionalPhoneNumbers,
          roommatePhoneNumbers: parsed.roommatePhoneNumbers,
          roommateRentShareKsh: parsed.roommateRentShareKsh
        });
        await recordRoomAccountAuditEvent({
          buildingId: building.id,
          houseNumber,
          tenancyId: result.tenancyId,
          action: "resident_phone_updated",
          summary: result.phoneChanged
            ? "Resident phone number and message recipients updated by management. Resident sessions and pending verification codes were cleared."
            : "Resident message recipients updated by management.",
          actor: { userId: context.userId, role: context.role, name: context.userSession?.fullName },
          metadata: {
            phoneChanged: result.phoneChanged,
            messageRecipientCount: 1 + result.messageRecipientPhones.length + result.roommatePhones.length
          }
        });
        return res.json({
          data: {
            phoneNumber: result.phoneNumber,
            messageRecipientPhones: result.messageRecipientPhones,
            roommatePhones: result.roommatePhones,
            roommateRentShareKsh: result.roommateRentShareKsh
          },
          role: context.role
        });
      } catch (error) {
        if (error instanceof Error && error.message === "PHONE_ALREADY_EXISTS") {
          return res.status(409).json({ error: "That phone number is already assigned to another account." });
        }
        if (error instanceof Error && error.message === "ACTIVE_TENANT_NOT_FOUND") {
          return res.status(404).json({ error: "No active resident was found in this house." });
        }
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/payment-day",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) return;
        if (context.role === "caretaker") {
          return res.status(403).json({ error: "Caretaker access is read-only for rent setup." });
        }
        if (!repositoryContext.prisma) {
          return res.status(503).json({ error: "Changing the rent payment day requires the database." });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) return res.status(404).json({ error: "Building not found." });
        if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
          return res.status(403).json({ error: "Building access denied." });
        }
        const houseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber
        );
        if (!(building.houseNumbers ?? []).some((item) => normalizeHouseNumber(item) === houseNumber)) {
          return res.status(404).json({ error: "House not found in this building." });
        }
        const { paymentDueDay } = landlordHousePaymentDayUpdateSchema.parse(req.body ?? {});
        const beforeRows = await buildLandlordUtilityRegistryRows(building.id, [houseNumber]);
        const before = beforeRows.find((item) => normalizeHouseNumber(item.houseNumber) === houseNumber);
        const previousPaymentDueDay = normalizeOptionalRentDueDay(before?.configuredPaymentDueDay);
        const actor = actorFromLandlordContext(context);

        await repositoryContext.prisma.roomRentDefault.upsert({
          where: { buildingId_houseNumber: { buildingId: building.id, houseNumber } },
          update: {
            paymentDueDay,
            updatedByRole: context.role,
            updatedByUserId: context.userId ?? null
          },
          create: {
            buildingId: building.id,
            houseNumber,
            paymentDueDay,
            active: true,
            updatedByRole: context.role,
            updatedByUserId: context.userId ?? null
          }
        });

        const tenancy = await repositoryContext.prisma.tenancy.findFirst({
          where: { buildingId: building.id, active: true, unit: { houseNumber, isActive: true } },
          include: {
            user: { select: { id: true, fullName: true, phone: true } },
            agreement: { select: { tenancyId: true } }
          },
          orderBy: { createdAt: "desc" }
        });
        if (tenancy?.agreement) {
          await repositoryContext.prisma.tenantAgreement.update({
            where: { tenancyId: tenancy.id },
            data: { paymentDueDay }
          });
        }

        const refreshedRows = await buildLandlordUtilityRegistryRows(building.id, [houseNumber]);
        const refreshed = refreshedRows.find((item) => normalizeHouseNumber(item.houseNumber) === houseNumber);
        const existingRent = rentLedgerService.getRentDue(building.id, houseNumber);
        if (existingRent) {
          rentLedgerService.upsertRentDue(building.id, houseNumber, {
            monthlyRentKsh: existingRent.monthlyRentKsh,
            balanceKsh: existingRent.balanceKsh,
            dueDate: withDueDay(existingRent.dueDate, paymentDueDay),
            note: existingRent.note
          });
          await persistRentLedgerStateNow();
        } else if (
          refreshed?.hasActiveResident &&
          refreshed.rentEnabled &&
          Number(refreshed.configuredMonthlyRentKsh ?? 0) > 0
        ) {
          const monthlyRentKsh = Math.round(Number(refreshed.configuredMonthlyRentKsh));
          rentLedgerService.upsertRentDue(building.id, houseNumber, {
            monthlyRentKsh,
            balanceKsh: monthlyRentKsh,
            dueDate: buildRentDueDateForChargeStart(paymentDueDay),
            note: `Rent payment day set for ${building.name} ${houseNumber}.`
          });
          await persistRentLedgerStateNow();
        }

        await recordRoomAccountAuditEvent({
          buildingId: building.id,
          houseNumber,
          tenancyId: tenancy?.id,
          action: "rent.payment_day.updated",
          summary: `Monthly rent payment day set to ${paymentDueDay}.`,
          actor,
          metadata: { previousPaymentDueDay: previousPaymentDueDay ?? null, paymentDueDay }
        });

        let smsStatus: "sent" | "failed" | "not_configured" | "no_resident" | "unchanged" = "unchanged";
        let message: string | undefined;
        if (previousPaymentDueDay !== paymentDueDay) {
          if (!tenancy) {
            smsStatus = "no_resident";
          } else if (!smsNotificationService.isEnabled() || smsHeldForBuilding(building.id)) {
            smsStatus = "not_configured";
          } else {
            const ordinal = paymentDueDay % 100 >= 11 && paymentDueDay % 100 <= 13
              ? `${paymentDueDay}th`
              : `${paymentDueDay}${paymentDueDay % 10 === 1 ? "st" : paymentDueDay % 10 === 2 ? "nd" : paymentDueDay % 10 === 3 ? "rd" : "th"}`;
            const dueText = paymentDueDay > 28
              ? `Rent is due on the ${ordinal} of each month, or the last day in shorter months.`
              : `Rent is due on the ${ordinal} of each month.`;
            message = `${building.name.slice(0, 60)}\n${dueText}`;
            const tag = `rent-due-day-${building.id}-${houseNumber}-${randomUUID()}`;
            try {
              await smsNotificationService.send({ to: tenancy.user.phone, message, tag });
              smsStatus = "sent";
              outboundMessageService.record({
                provider: smsNotificationService.getProvider(), source: "manual", category: "rent_due_day",
                status: "sent", recipientKind: "room", recipientUserId: tenancy.user.id,
                recipientName: tenancy.user.fullName, recipientPhone: tenancy.user.phone,
                buildingId: building.id, buildingName: building.name, houseNumber,
                title: "Rent payment day", body: message, tag, actor
              });
            } catch (error) {
              smsStatus = "failed";
              outboundMessageService.record({
                provider: smsNotificationService.getProvider(), source: "manual", category: "rent_due_day",
                status: "failed", recipientKind: "room", recipientUserId: tenancy.user.id,
                recipientName: tenancy.user.fullName, recipientPhone: tenancy.user.phone,
                buildingId: building.id, buildingName: building.name, houseNumber,
                title: "Rent payment day", body: message, tag, actor,
                error: error instanceof Error ? error.message : "SMS delivery failed."
              });
            }
          }
        }

        return res.json({
          data: { buildingId: building.id, houseNumber, paymentDueDay, smsStatus, message },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/agreement",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!userAccountService) {
          return res.status(503).json({
            error: "User account service unavailable. Database connection is required."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const houseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({
            houseNumber: req.params.houseNumber
          }).houseNumber
        );

        const data = await userAccountService.getActiveTenantAgreement({
          buildingId: building.id,
          houseNumber
        });

        return res.json({
          data,
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/agreement",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "Caretaker access is read-only for tenant agreements."
          });
        }

        if (!userAccountService) {
          return res.status(503).json({
            error: "User account service unavailable. Database connection is required."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const houseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({
            houseNumber: req.params.houseNumber
          }).houseNumber
        );

        const parsed = tenantAgreementUpsertSchema.parse(req.body ?? {});
        const identityError = validateTenantIdentityCompletion(parsed);
        if (identityError) {
          return res.status(400).json({ error: identityError });
        }

        try {
          const data = await userAccountService.upsertActiveTenantAgreement({
            buildingId: building.id,
            houseNumber,
            payload: parsed
          });

          return res.json({
            data,
            role: context.role
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unable to save tenant agreement";
          if (message === "ACTIVE_TENANCY_NOT_FOUND") {
            return res.status(409).json({
              error: "An active resident is required before saving a tenant agreement."
            });
          }
          throw error;
        }
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/monthly-combined-utility-charge",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const billingMonth = billingMonthSchema.parse(
          typeof req.query.billingMonth === "string" ? req.query.billingMonth : ""
        );
        const data = getMonthlyCombinedUtilityCharge(building.id, billingMonth);

        return res.json({
          data: data
            ? {
                ...data,
                buildingName: building.name
              }
            : {
                buildingId: building.id,
                buildingName: building.name,
                billingMonth,
                amountKsh: null
              },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/monthly-combined-utility-charge",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot change monthly combined charges."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordMonthlyCombinedUtilityChargeSchema.parse(req.body ?? {});
        const data = upsertMonthlyCombinedUtilityCharge(
          building.id,
          parsed.billingMonth,
          parsed.amountKsh
        );

        return res.json({
          data: {
            ...data,
            buildingName: building.name
          },
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/utility-bulk-audits",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!appStateService) {
          return res.status(503).json({
            error: "Bulk utility audit requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const requestedLimit =
          typeof req.query.limit === "string" ? Number(req.query.limit) : 20;
        const data = await listUtilityBulkSubmissionAudits(building.id, requestedLimit);

        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/buildings/:buildingId/utility-bulk-audits",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!appStateService) {
          return res.status(503).json({
            error: "Bulk utility audit requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordUtilityBulkSubmissionAuditCreateSchema.parse(req.body ?? {});
        const data = await createUtilityBulkSubmissionAudit(building, parsed, {
          role: context.role,
          userId: context.userId
        });

        return res.status(201).json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.patch(
    "/api/landlord/buildings/:buildingId/utility-bulk-audits/:auditId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!appStateService) {
          return res.status(503).json({
            error: "Bulk utility audit requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const auditId = String(req.params.auditId ?? "").trim();
        if (!auditId) {
          return res.status(400).json({ error: "Audit ID is required." });
        }

        const parsed = landlordUtilityBulkSubmissionAuditFinalizeSchema.parse(
          req.body ?? {}
        );
        const data = await finalizeUtilityBulkSubmissionAudit(
          building.id,
          auditId,
          parsed
        );
        if (!data) {
          return res.status(404).json({ error: "Bulk utility audit not found" });
        }

        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/utility-bulk-audits/:auditId/export.csv",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!appStateService) {
          return res.status(503).json({
            error: "Bulk utility audit requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const auditId = String(req.params.auditId ?? "").trim();
        if (!auditId) {
          return res.status(400).json({ error: "Audit ID is required." });
        }

        const data = await getUtilityBulkSubmissionAudit(building.id, auditId);
        if (!data) {
          return res.status(404).json({ error: "Bulk utility audit not found" });
        }

        const filename = [
          BRAND_SLUG,
          normalizeBuildingId(building.id).toLowerCase(),
          data.billingMonth,
          "bulk-utility-audit.csv"
        ].join("-");
        res.setHeader("content-type", "text/csv; charset=utf-8");
        res.setHeader("content-disposition", `attachment; filename="${filename}"`);
        return res.send(buildUtilityBulkSubmissionAuditCsv(data));
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/resident-directory",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const requestedBuildingId = String(req.query.buildingId ?? "").trim();
        let buildings = await listVisibleBuildingsForLandlordContext(context);

        if (requestedBuildingId) {
          const building = buildings.find((item) => item.id === requestedBuildingId);
          if (!building) {
            const existingBuilding = await store.getBuilding(requestedBuildingId);
            return res
              .status(existingBuilding ? 403 : 404)
              .json({ error: existingBuilding ? "Building access denied" : "Building not found" });
          }

          buildings = [building];
        }

        const data = await listLandlordResidentDirectoryRows(buildings);

        return res.json({
          data,
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/residents/direct",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot add tenants directly."
          });
        }

        if (!userAccountService) {
          return res.status(503).json({
            error: "User account service unavailable. Database connection is required."
          });
        }

        const parsed = landlordDirectTenantCreateSchema.parse(req.body ?? {});
        const billingStartDate =
          normalizeDateOnly(parsed.billingStartDate) ?? new Date().toISOString().slice(0, 10);
        const billingStartAt = new Date(`${billingStartDate}T00:00:00.000Z`);
        const billingStartMonth = billingMonthFromDate(billingStartAt);
        const currentBillingMonth = billingMonthFromDate(new Date());
        const building = await store.getBuilding(parsed.buildingId);
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const normalizedHouseNumber = normalizeHouseNumber(parsed.houseNumber);
        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
        const activeTenancy = repositoryContext.prisma
          ? await repositoryContext.prisma.tenancy.findFirst({
              where: {
                buildingId: building.id,
                active: true,
                unit: {
                  houseNumber: normalizedHouseNumber
                }
              },
              select: {
                id: true
              }
            })
          : null;
        const configuredHouseNumbers = new Set(
          (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
        );
        if (
          (visibleHouseNumbers.size > 0 || configuredHouseNumbers.size > 0) &&
          !visibleHouseNumbers.has(normalizedHouseNumber) &&
          !configuredHouseNumbers.has(normalizedHouseNumber)
        ) {
          return res.status(404).json({
            error: `House ${normalizedHouseNumber} is not registered in ${building.name}.`
          });
        }

        // A house that still owes money: the new tenant takes it over, or it
        // is written off. Ask first; never decide silently.
        let houseBalanceDecision: "keep" | "write_off" | null = null;
        if (!activeTenancy) {
          const emptyRoomSummary = await buildEmptyRoomLossSettlementSummary(
            building.id,
            normalizedHouseNumber
          );
          if (emptyRoomSummary.totalOutstandingKsh > 0) {
            const choice = req.body?.existingHouseBalance;
            if (choice !== "keep" && choice !== "write_off") {
              return res.status(409).json({
                code: "HOUSE_HAS_BALANCE",
                error: `House ${normalizedHouseNumber} still owes KSh ${emptyRoomSummary.totalOutstandingKsh.toLocaleString("en-US")}. Keep it for the new tenant, or write it off?`,
                balance: {
                  totalKsh: emptyRoomSummary.totalOutstandingKsh,
                  rentKsh: emptyRoomSummary.rentOutstandingKsh,
                  utilitiesKsh: emptyRoomSummary.utilityOutstandingKsh,
                  chargesKsh: emptyRoomSummary.roomChargesOutstandingKsh
                }
              });
            }
            houseBalanceDecision = choice;
            if (choice === "write_off") {
              await settleRoomBalancesForResidentRemoval(
                building.id,
                normalizedHouseNumber,
                "write_off",
                "Written off when the new tenant was added."
              );
            }
          }
        }

        try {
          const actor = actorFromLandlordContext(context);
          const data = await userAccountService.createDirectTenant(parsed, {
            userId: actor.userId
          });
          const releasedBillingHolds = await cancelAutoRoomBillingHolds({
            buildingId: building.id,
            houseNumber: data.houseNumber,
            actor,
            reason: `Billing resumed for ${data.tenant.fullName}. Start date ${billingStartDate}.`
          });
          const deferredBillingHoldEndMonth =
            billingStartMonth > currentBillingMonth
              ? shiftBillingMonth(billingStartMonth, -1)
              : "";
          const deferredBillingHold =
            deferredBillingHoldEndMonth && deferredBillingHoldEndMonth >= currentBillingMonth
              ? await ensureAutoRoomBillingPause({
                  buildingId: building.id,
                  houseNumber: data.houseNumber,
                  actor,
                  startMonth: currentBillingMonth,
                  endMonth: deferredBillingHoldEndMonth,
                  reason: `Auto-paused until billing starts on ${billingStartDate}.`
                })
              : null;

          const agreementState = await userAccountService.getActiveTenantAgreement({
            buildingId: building.id,
            houseNumber: data.houseNumber
          });
          const agreement = agreementState.agreement;
          if (agreementState.hasActiveResident && agreement) {
            await userAccountService.upsertActiveTenantAgreement({
              buildingId: building.id,
              houseNumber: data.houseNumber,
              payload: {
                identityType: agreement.identityType,
                identityNumber: agreement.identityNumber,
                identityDocumentUrls: agreement.identityDocumentUrls,
                occupationStatus: agreement.occupationStatus,
                occupationLabel: agreement.occupationLabel,
                organizationName: agreement.organizationName,
                organizationLocation: agreement.organizationLocation,
                studentRegistrationNumber: agreement.studentRegistrationNumber,
                sponsorName: agreement.sponsorName,
                sponsorPhone: agreement.sponsorPhone,
                emergencyContactName: agreement.emergencyContactName,
                emergencyContactPhone: agreement.emergencyContactPhone,
                requestAcknowledgment: Boolean(parsed.leaseStartDate || parsed.leaseEndDate || parsed.monthlyRentKsh != null || parsed.depositKsh != null || parsed.specialTerms),
                leaseStartDate: agreement.leaseStartDate ?? billingStartDate,
                leaseEndDate: agreement.leaseEndDate,
                monthlyRentKsh: agreement.monthlyRentKsh,
                depositKsh: agreement.depositKsh,
                depositPaidKsh: agreement.depositPaidKsh,
                paymentDueDay: agreement.paymentDueDay,
                specialTerms: agreement.specialTerms
              }
            });
          }

          // A deposit left with this house when its previous tenant moved
          // goes to the new tenant.
          let heldDepositApplied: { depositKsh: number | null; depositPaidKsh: number } | null = null;
          const heldDeposit = (await readHeldDeposits())[heldDepositKey(building.id, data.houseNumber)] ?? null;
          if (heldDeposit && repositoryContext.prisma && data.tenancyId) {
            const deposit = { depositKsh: heldDeposit.depositKsh, depositPaidKsh: heldDeposit.depositPaidKsh };
            // A tenant added without lease details has no agreement yet.
            await repositoryContext.prisma.tenantAgreement.upsert({
              where: { tenancyId: data.tenancyId },
              update: deposit,
              create: {
                tenancyId: data.tenancyId,
                buildingId: building.id,
                houseNumber: data.houseNumber,
                residentUserId: data.tenant.userId,
                ...deposit
              }
            });
            await takeHeldDeposit(building.id, data.houseNumber);
            heldDepositApplied = heldDeposit;
          }

          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber: data.houseNumber,
            tenancyId: data.tenancyId,
            action: "resident.direct_onboarded",
            summary: `${data.tenant.fullName} added as resident. Billing starts ${billingStartDate}.${houseBalanceDecision === "keep" ? " The house's earlier balance was kept for them." : houseBalanceDecision === "write_off" ? " The house's earlier balance was written off." : ""}${heldDepositApplied ? ` Deposit held for this house applied: KSh ${heldDepositApplied.depositPaidKsh.toLocaleString("en-US")} paid of KSh ${Number(heldDepositApplied.depositKsh ?? 0).toLocaleString("en-US")}.` : ""} Portal access can be claimed later by verifying their phone.`,
            actor,
            metadata: {
              residentUserId: data.tenant.userId,
              residentPhone: data.tenant.phone,
              applicationId: data.application.id,
              portalAccess: data.portalAccess,
              billingStartDate,
              billingStartMonth,
              releasedBillingHoldIds: releasedBillingHolds.map((item) => item.id),
              deferredBillingHoldId: deferredBillingHold?.id
            }
          });

          let sms: {
            enabled: boolean;
            status: "not_configured" | "sent" | "failed";
            provider?: string;
            senderId?: string | null;
            message?: ReturnType<typeof mapOutboundMessageForClient>;
            error?: string;
          } = {
            enabled: smsNotificationService.isEnabled(),
            status: "not_configured",
            provider: smsNotificationService.getProvider(),
            senderId: smsNotificationService.getSenderId()
          };

          if (smsNotificationService.isEnabled() && !smsHeldForBuilding(building.id)) {
            const provider = smsNotificationService.getProvider();
            const smsBody = buildResidentOnboardingSms({
              tenantName: data.tenant.fullName,
              houseNumber: data.houseNumber,
              residentUrl: createPublicAssetUrl(req, "/resident")
            });
            const tag = `tenant-onboarding-${Date.now()}`;

            try {
              await smsNotificationService.send({
                to: data.tenant.phone,
                message: smsBody,
                tag
              });
              const record = outboundMessageService.record({
                provider,
                source: "system",
                category: "account_onboarding",
                status: "sent",
                recipientKind: "room",
                recipientUserId: data.tenant.userId,
                recipientName: data.tenant.fullName,
                recipientPhone: data.tenant.phone,
                buildingId: building.id,
                buildingName: building.name,
                houseNumber: data.houseNumber,
                title: "Resident Account",
                body: smsBody,
                tag,
                actor
              });
              sms = {
                enabled: true,
                status: "sent",
                provider,
                senderId: smsNotificationService.getSenderId(),
                message: mapOutboundMessageForClient(record)
              };
            } catch (error) {
              const errorMessage =
                error instanceof Error ? error.message : "SMS delivery failed.";
              const record = outboundMessageService.record({
                provider,
                source: "system",
                category: "account_onboarding",
                status: "failed",
                recipientKind: "room",
                recipientUserId: data.tenant.userId,
                recipientName: data.tenant.fullName,
                recipientPhone: data.tenant.phone,
                buildingId: building.id,
                buildingName: building.name,
                houseNumber: data.houseNumber,
                title: "Resident Account",
                body: smsBody,
                tag,
                actor,
                error: errorMessage
              });
              sms = {
                enabled: true,
                status: "failed",
                provider,
                senderId: smsNotificationService.getSenderId(),
                message: mapOutboundMessageForClient(record),
                error: errorMessage
              };
            }
          }

          const messageCenter = await buildMessageCenterPayload(context, {
            limit: 100,
            rulesBuildingId: building.id
          });

          return res.status(201).json({
            data: {
              ...data,
              billingStartDate,
              billingStartMonth,
              billingHold: deferredBillingHold,
              sms,
              messageCenter
            },
            role: context.role
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unable to add tenant.";
          if (message === "HOUSE_NOT_FOUND" || message === "HOUSE_NUMBER_NOT_FOUND") {
            return res.status(404).json({
              error: "House number not found in this building."
            });
          }
          if (message === "BUILDING_NOT_FOUND") {
            return res.status(404).json({ error: "Building not found." });
          }
          if (message === "HOUSE_OCCUPIED") {
            return res.status(409).json({
              error:
                "This house is already tied to a different resident phone number."
            });
          }
          if (message === "ACCOUNT_DISABLED") {
            return res.status(403).json({
              error: "This resident account is disabled. Reactivate it before onboarding."
            });
          }
          if (message === "RESIDENT_SIGNUP_ROLE_CONFLICT") {
            return res.status(409).json({
              error:
                "This phone belongs to a landlord, staff, or admin account. Use a tenant phone number."
            });
          }
          return next(error);
        }
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get("/api/landlord/tenant-agreement-drafts", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "House manager accounts cannot manage tenant move-in drafts." });
      }
      if (!userAccountService) {
        return res.status(503).json({ error: "User account service unavailable. Database connection is required." });
      }
      const buildingId = typeof req.query.buildingId === "string" ? req.query.buildingId.trim() : "";
      const houseNumber = typeof req.query.houseNumber === "string"
        ? normalizeHouseNumber(req.query.houseNumber)
        : "";
      if (!buildingId || !houseNumber) {
        return res.status(400).json({ error: "Choose a building and house to load the move-in draft." });
      }
      const building = await store.getBuilding(buildingId);
      if (!building) return res.status(404).json({ error: "Building not found." });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied." });
      }
      const data = await userAccountService.getTenantAgreementDraft({
        buildingId: building.id,
        houseNumber
      });
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/tenant-agreement-drafts", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "House manager accounts cannot add tenants directly." });
      }
      if (!userAccountService) {
        return res.status(503).json({ error: "User account service unavailable. Database connection is required." });
      }
      const parsed = landlordTenantAgreementDraftSaveSchema.parse(req.body ?? {});
      const building = await store.getBuilding(parsed.buildingId);
      if (!building) return res.status(404).json({ error: "Building not found" });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const houseNumber = normalizeHouseNumber(parsed.houseNumber);
      const registered = new Set((building.houseNumbers ?? []).map(normalizeHouseNumber));
      const unitHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
      if (!registered.has(houseNumber) && !unitHouseNumbers.has(houseNumber)) {
        return res.status(404).json({ error: `House ${houseNumber} is not registered in ${building.name}.` });
      }
      const actor = actorFromLandlordContext(context);
      try {
        const data = await userAccountService.saveTenantAgreementDraft(
          { ...parsed, buildingId: building.id, houseNumber },
          { userId: actor.userId, fullName: actor.name }
        );
        return res.status(201).json({ data, role: context.role });
      } catch (error) {
        if (error instanceof Error && error.message === "HOUSE_OCCUPIED") {
          return res.status(409).json({ error: "This house already has an active resident." });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  app.post(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/payment-arrangement",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) return;
        if (context.role === "caretaker") return res.status(403).json({ error: "Only management can record payment arrangements." });
        const building = await store.getBuilding(req.params.buildingId?.trim() ?? "");
        if (!building) return res.status(404).json({ error: "Building not found." });
        if (!(await canManageBuildingFromLandlordContext(context, building.id))) return res.status(403).json({ error: "Building access denied." });
        const houseNumber = normalizeHouseNumber(houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber);
        const promisedDate = typeof req.body?.promisedDate === "string" ? req.body.promisedDate.trim() : "";
        const parsedPromiseDate = new Date(`${promisedDate}T00:00:00.000Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(promisedDate) || Number.isNaN(parsedPromiseDate.getTime()) || parsedPromiseDate.toISOString().slice(0, 10) !== promisedDate) {
          return res.status(400).json({ error: "Choose a valid promised payment date." });
        }
        const rentDue = rentLedgerService.getRentDue(building.id, houseNumber);
        const registryRows = await buildLandlordUtilityRegistryRows(building.id, [houseNumber]);
        const registryRow = registryRows.find((row) => normalizeHouseNumber(row.houseNumber) === houseNumber);
        const balanceAtPromiseKsh = Math.max(0, Math.round(Number(rentDue?.balanceKsh ?? registryRow?.rentBalanceKsh ?? 0)));
        if (balanceAtPromiseKsh <= 0) return res.status(409).json({ error: "This house has no rent balance to arrange." });
        const existingArrangement = getRentPaymentArrangement(building.id, houseNumber, balanceAtPromiseKsh);
        if (existingArrangement?.status === "active") {
          return res.status(409).json({ error: `A payment promise is already active through ${existingArrangement.promisedDate}. It cannot be extended while this balance remains unpaid.` });
        }
        if (existingArrangement?.status === "missed") {
          return res.status(409).json({ error: `The payment promise due ${existingArrangement.promisedDate} was missed. No further promise can be recorded until the rent balance is cleared.` });
        }
        const active = userAccountService
          ? await userAccountService.getActiveTenantAgreement({ buildingId: building.id, houseNumber })
          : null;
        if (!active?.resident?.userId) return res.status(409).json({ error: "An active resident account is required to record a payment arrangement." });
        const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 280) : "";
        const now = new Date().toISOString();
        const arrangement = {
          id: randomUUID(), buildingId: normalizeBuildingId(building.id), houseNumber,
          residentUserId: active.resident.userId, balanceAtPromiseKsh, promisedDate,
          ...(note ? { note } : {}), status: "active" as const, createdAt: now, updatedAt: now,
          createdByName: actorFromLandlordContext(context).name ?? "Management"
        };
        rentPaymentArrangements.set(rentPaymentArrangementKey(building.id, houseNumber), arrangement);
        await persistRentPaymentArrangements();
        await recordRoomAccountAuditEvent({
          buildingId: building.id, houseNumber, action: "rent.payment_arrangement.created",
          summary: `Payment arrangement recorded for KSh ${balanceAtPromiseKsh.toLocaleString("en-US")}, promised by ${promisedDate}.`,
          actor: actorFromLandlordContext(context),
          metadata: { promisedDate, balanceAtPromiseKsh, note: note || undefined }
        });
        userSupportService.enqueueSystemNotifications(building.id, houseNumber, [{
          title: "Rent payment arrangement confirmed",
          message: "Management recorded your agreement to pay KSh " + balanceAtPromiseKsh.toLocaleString("en-US") + " by " + promisedDate + (note ? ". Note: " + note : ""),
          level: "info", source: "rent", createdAt: now, dedupeKey: "rent-promise-confirmed-" + arrangement.id
        }]);
        return res.status(201).json({ data: getRentPaymentArrangement(building.id, houseNumber, balanceAtPromiseKsh), role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/ledger",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const normalizedHouseNumber = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        }).houseNumber;
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        await ensureRecurringUtilityBillsCurrent("landlord.room_ledger", {
          buildingId: building.id,
          houseNumber: normalizedHouseNumber
        });

        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
        if (
          !visibleHouseNumbers.has(normalizeHouseNumber(normalizedHouseNumber)) &&
          !(building.houseNumbers ?? [])
            .map((item) => normalizeHouseNumber(item))
            .includes(normalizeHouseNumber(normalizedHouseNumber))
        ) {
          return res.status(404).json({ error: "House not found" });
        }

        const data = await buildLandlordRoomLedgerPayload(
          building,
          normalizedHouseNumber
        );

        return res.json({
          data,
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.get(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/billing-holds",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const normalizedHouseNumber = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        }).houseNumber;
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const data = await listRoomBillingHolds(building.id, normalizedHouseNumber);
        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/billing-holds",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot pause house billing."
          });
        }

        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "Billing holds require database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const normalizedHouseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({
            houseNumber: req.params.houseNumber
          }).houseNumber
        );
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const registeredHouseNumbers = new Set(
          (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
        );
        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
        if (
          !registeredHouseNumbers.has(normalizedHouseNumber) &&
          !visibleHouseNumbers.has(normalizedHouseNumber)
        ) {
          return res.status(404).json({ error: "House not found" });
        }

        const parsed = createRoomBillingHoldSchema.parse(req.body ?? {});
        const actor = actorFromLandlordContext(context);
        const data = mapRoomBillingHold(
          await repositoryContext.prisma.roomBillingHold.create({
            data: {
              buildingId: building.id,
              houseNumber: normalizedHouseNumber,
              scope: parsed.scope,
              utilityType: parsed.utilityType,
              startMonth: parsed.startMonth,
              endMonth: parsed.endMonth,
              reason: parsed.reason,
              createdByUserId: actor.userId,
              createdByRole: actor.role,
              createdByName: actor.name
            }
          })
        );

        await refreshRoomBillingHoldCache(true);
        await recordRoomAccountAuditEvent({
          buildingId: building.id,
          houseNumber: normalizedHouseNumber,
          action: "billing.hold.created",
          summary: `Billing hold added for ${data.scope.replaceAll("_", " ")} from ${data.startMonth} ${data.endMonth >= OPEN_ENDED_BILLING_MONTH ? "until resumed" : `to ${data.endMonth}`}.`,
          actor,
          metadata: {
            billingHoldId: data.id,
            scope: data.scope,
            utilityType: data.utilityType,
            startMonth: data.startMonth,
            endMonth: data.endMonth,
            reason: data.reason
          }
        });

        return res.status(201).json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  const handleCancelRoomBillingHold = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House manager accounts cannot resume house billing."
        });
      }

      if (!repositoryContext.prisma) {
        return res.status(503).json({
          error: "Billing holds require database connection."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      const normalizedHouseNumber = normalizeHouseNumber(
        houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        }).houseNumber
      );
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, building.id);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const holdId = String(req.params.holdId ?? "").trim();
      if (!holdId) {
        return res.status(400).json({ error: "Billing hold ID is required." });
      }

      const existing = await repositoryContext.prisma.roomBillingHold.findFirst({
        where: {
          id: holdId,
          buildingId: building.id,
          houseNumber: normalizedHouseNumber
        }
      });
      if (!existing) {
        return res.status(404).json({ error: "Billing hold not found." });
      }

      const parsed = cancelRoomBillingHoldSchema.parse(req.body ?? {});
      const actor = actorFromLandlordContext(context);
      // Recurring utility charges walk forward from the last real bill and skip
      // held months, so canceling a hold that already covered past months would
      // bill all of them retroactively. End it at last month instead; a hold
      // that has already finished stays as it is.
      const currentMonth = billingMonthFromDate(new Date());
      const data = existing.canceledAt || existing.endMonth < currentMonth
        ? mapRoomBillingHold(existing)
        : existing.startMonth < currentMonth
          ? mapRoomBillingHold(
              await repositoryContext.prisma.roomBillingHold.update({
                where: { id: existing.id },
                data: { endMonth: shiftHouseBillingMonth(currentMonth, -1) }
              })
            )
          : mapRoomBillingHold(
              await repositoryContext.prisma.roomBillingHold.update({
                where: { id: existing.id },
                data: {
                  canceledAt: new Date(),
                  canceledByUserId: actor.userId,
                  canceledByRole: actor.role,
                  canceledByName: actor.name,
                  cancelReason: parsed.reason
                }
              })
            );

      await refreshRoomBillingHoldCache(true);
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber: normalizedHouseNumber,
        action: "billing.hold.canceled",
        summary: `Billing hold resumed for ${data.scope.replaceAll("_", " ")} from ${data.startMonth} to ${data.endMonth}.`,
        actor,
        metadata: {
          billingHoldId: data.id,
          scope: data.scope,
          utilityType: data.utilityType,
          startMonth: data.startMonth,
          endMonth: data.endMonth,
          reason: parsed.reason
        }
      });

      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  };

  app.delete(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/billing-holds/:holdId",
    handleCancelRoomBillingHold
  );

  // Sets what a house is billed for from this month on, rent and utilities
  // separately ("not billed" needs a reason; no end month = until resumed).
  // Replaces whatever covers this month via planHouseBillingChange, which ends
  // holds that covered past months rather than canceling them.
  app.put("/api/landlord/buildings/:buildingId/rooms/:houseNumber/billing", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) return;
      if (context.role === "caretaker") {
        return res.status(403).json({ error: "House manager accounts cannot change house billing." });
      }
      if (!repositoryContext.prisma) {
        return res.status(503).json({ error: "House billing requires database connection." });
      }
      const buildingId = req.params.buildingId?.trim();
      const houseNumber = normalizeHouseNumber(houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber);
      const building = buildingId ? await store.getBuilding(buildingId) : null;
      if (!building) return res.status(404).json({ error: "Building not found" });
      if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
        return res.status(403).json({ error: "Building access denied" });
      }
      const desired = setHouseBillingSchema.parse(req.body ?? {});
      const month = billingMonthFromDate(new Date());
      const prisma = repositoryContext.prisma;
      const actor = actorFromLandlordContext(context);
      const plan = await prisma.$transaction(async (tx) => {
        const current = await tx.roomBillingHold.findMany({
          where: { buildingId: building.id, houseNumber, canceledAt: null }
        });
        const plan = planHouseBillingChange(
          current.map((hold) => ({
            id: hold.id,
            scope: normalizeRoomBillingHoldScope(hold.scope),
            utilityType: normalizeRoomBillingHoldUtilityType(hold.utilityType),
            startMonth: hold.startMonth,
            endMonth: hold.endMonth,
            reason: hold.reason ?? undefined
          })),
          month,
          desired
        );
        for (const item of plan.end) {
          await tx.roomBillingHold.update({ where: { id: item.id }, data: { endMonth: item.endMonth } });
        }
        if (plan.cancel.length > 0) {
          await tx.roomBillingHold.updateMany({
            where: { id: { in: plan.cancel } },
            data: { canceledAt: new Date(), canceledByUserId: actor.userId, canceledByRole: actor.role, canceledByName: actor.name, cancelReason: "Billing changed" }
          });
        }
        for (const item of plan.create) {
          await tx.roomBillingHold.create({
            data: {
              buildingId: building.id,
              houseNumber,
              scope: item.scope,
              utilityType: item.utilityType,
              startMonth: item.startMonth,
              endMonth: item.endMonth,
              reason: item.reason,
              createdByUserId: actor.userId,
              createdByRole: actor.role,
              createdByName: actor.name
            }
          });
        }
        return plan;
      });
      await refreshRoomBillingHoldCache(true);
      const billing = houseBillingStatusFor(building.id, houseNumber, month);
      const describe = (label: string, charge: { billed: boolean; reason?: string; untilMonth?: string }) =>
        charge.billed ? `${label} billed` : `${label} not billed (${charge.reason ?? "no reason"}${charge.untilMonth ? `, until ${charge.untilMonth}` : ", until resumed"})`;
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber,
        action: "billing.house.updated",
        summary: `From ${month}: ${describe("rent", billing.rent)}; ${describe("utilities", billing.utilities)}.`,
        actor,
        metadata: { month, desired, plan }
      });
      return res.json({ data: billing, role: context.role });
    } catch (error) {
      return next(error);
    }
  });
  app.post(
    "/api/landlord/buildings/:buildingId/rooms/:houseNumber/billing-holds/:holdId/cancel",
    handleCancelRoomBillingHold
  );

  app.get(
    "/api/landlord/buildings/:buildingId/utility-registry",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const data = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const rateDefaults = getUtilityRateDefaultsForBuilding(building.id);
        const buildingConfiguration = buildingConfigurationService
          ? await buildingConfigurationService.getForBuilding(building.id)
          : null;

        return res.json({
          data,
          building: {
            id: building.id,
            name: building.name
          },
          buildingConfiguration,
          rateDefaults,
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.put(
    "/api/landlord/buildings/:buildingId/utility-registry",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const buildingId = req.params.buildingId?.trim();
        const building = buildingId ? await store.getBuilding(buildingId) : null;
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const parsed = landlordUtilityRegistryUpsertSchema.parse(req.body ?? {});
        const rateDefaults = parsed.rateDefaults;
        const allowedHouseSet = new Set(
          (building.houseNumbers ?? [])
            .map((item) => normalizeHouseNumber(item))
            .filter(Boolean)
        );

        const touchedHouses = new Set<string>();
        const householdMemberRows: Array<{ houseNumber: string; members: number }> = [];
        const utilityChargeRows: Array<{
          houseNumber: string;
          waterFixedChargeKsh?: number;
          electricityFixedChargeKsh?: number;
          combinedUtilityChargeKsh?: number;
        }> = [];
        for (const row of parsed.rows) {
          const normalizedHouse = normalizeHouseNumber(
            houseNumberQuerySchema.parse({ houseNumber: row.houseNumber }).houseNumber
          );

          if (!allowedHouseSet.has(normalizedHouse)) {
            return res.status(404).json({
              error: `House number ${normalizedHouse} is not registered in building ${building.id}.`
            });
          }

          const waterMeterNumber = row.waterMeterNumber?.trim();
          if (waterMeterNumber) {
            utilityBillingService.upsertMeter("water", building.id, normalizedHouse, {
              meterNumber: waterMeterNumber
            });
          }

          const electricityMeterNumber = row.electricityMeterNumber?.trim();
          if (electricityMeterNumber) {
            utilityBillingService.upsertMeter(
              "electricity",
              building.id,
              normalizedHouse,
              {
                meterNumber: electricityMeterNumber
              }
            );
          }

          if (typeof row.householdMembers === "number") {
            householdMemberRows.push({
              houseNumber: normalizedHouse,
              members: row.householdMembers
            });
          }
          utilityChargeRows.push({
            houseNumber: normalizedHouse,
            waterFixedChargeKsh: row.waterFixedChargeKsh,
            electricityFixedChargeKsh: row.electricityFixedChargeKsh,
            combinedUtilityChargeKsh: row.combinedUtilityChargeKsh
          });

          touchedHouses.add(normalizedHouse);
        }

        await upsertHouseholdMembersForBuilding(building.id, householdMemberRows);
        upsertUtilityChargeDefaultsForBuilding(building.id, utilityChargeRows);
        await upsertUtilityRateDefaultsForBuilding(building.id, rateDefaults ?? {});
        await persistUtilityBillingStateNow();

        const data = await buildLandlordUtilityRegistryRows(
          building.id,
          building.houseNumbers ?? []
        );
        const buildingConfiguration = buildingConfigurationService
          ? await buildingConfigurationService.getForBuilding(building.id)
          : null;

        return res.json({
          data,
          updatedRows: parsed.rows.length,
          touchedHouses: [...touchedHouses].sort(compareHouseNumbers),
          buildingConfiguration,
          rateDefaults: getUtilityRateDefaultsForBuilding(building.id),
          role: context.role
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  const METER_READING_BILL_DUE_DAYS = 7;

  // Active billing pauses that stop utility bills this month, one per room.
  const listActiveUtilityHoldsByHouse = async (buildingId: string, billingMonth: string) => {
    const byHouse = new Map<
      string,
      { id: string; startMonth: string; endMonth: string; reason: string; auto: boolean }
    >();
    if (!repositoryContext.prisma) {
      return byHouse;
    }
    const holds = await repositoryContext.prisma.roomBillingHold.findMany({
      where: {
        buildingId,
        canceledAt: null,
        scope: { in: ["all", "utilities"] },
        startMonth: { lte: billingMonth },
        endMonth: { gte: billingMonth }
      },
      orderBy: { createdAt: "asc" }
    });
    for (const hold of holds) {
      const house = normalizeHouseNumber(hold.houseNumber);
      if (!byHouse.has(house)) {
        byHouse.set(house, {
          id: hold.id,
          startMonth: hold.startMonth,
          endMonth: hold.endMonth,
          reason: hold.reason ?? "",
          auto: isAutoRoomBillingHoldReason(hold.reason)
        });
      }
    }
    return byHouse;
  };

  const buildMeterReadingRows = async (building: {
    id: string;
    houseNumbers?: string[];
  }) => {
    const now = new Date();
    const [registryRows, holdsByHouse] = await Promise.all([
      buildLandlordUtilityRegistryRows(building.id, building.houseNumbers ?? []),
      listActiveUtilityHoldsByHouse(building.id, billingMonthFromDate(now))
    ]);
    const latestByKey = new Map(
      utilityBillingService
        .listLatestMeterReadings(building.id)
        .map((item) => [`${item.utilityType}:${normalizeHouseNumber(item.houseNumber)}`, item])
    );
    const historyByKey = new Map<string, ReturnType<typeof utilityBillingService.listMeterReadingHistory>>();
    for (const item of utilityBillingService.listMeterReadingHistory(building.id)) {
      const key = `${item.utilityType}:${item.houseNumber}`;
      historyByKey.set(key, [...(historyByKey.get(key) ?? []), item]);
    }

    const describeMeter = (
      utilityType: "water" | "electricity",
      houseNumber: string,
      meterNumber: string | undefined
    ) => {
      const latest = latestByKey.get(`${utilityType}:${normalizeHouseNumber(houseNumber)}`);
      return {
        meterNumber: hasUsableRoomMeterNumber(meterNumber) ? String(meterNumber).trim() : "",
        lastReading: latest ? latest.currentReading : null,
        lastReadAt: latest?.recordedAt ?? null,
        lastBillingMonth: latest?.billingMonth ?? null,
        history: historyByKey.get(`${utilityType}:${normalizeHouseNumber(houseNumber)}`) ?? [],
        ...getMeterReadingDueInfo(latest?.recordedAt, now)
      };
    };

    return registryRows.map((row) => ({
      houseNumber: row.houseNumber,
      residentName: row.residentName ?? "",
      hasActiveResident: Boolean(row.hasActiveResident),
      householdMembers: Number(row.householdMembers ?? 0),
      flatAmountKsh: Math.max(0, Number(row.combinedUtilityChargeKsh ?? 0)),
      billingHold: holdsByHouse.get(normalizeHouseNumber(row.houseNumber)) ?? null,
      water: describeMeter("water", row.houseNumber, row.waterMeterNumber),
      electricity: describeMeter("electricity", row.houseNumber, row.electricityMeterNumber)
    }));
  };

  const getMeterReadingRates = (buildingId: string) => {
    const defaults = getUtilityRateDefaultsForBuilding(buildingId);
    const water = Number(defaults?.waterRatePerUnitKsh ?? DEFAULT_WATER_RATE_PER_UNIT_KSH);
    const electricity = Number(defaults?.electricityRatePerUnitKsh);
    return {
      water: Number.isFinite(water) ? water : null,
      electricity: Number.isFinite(electricity) ? electricity : null
    };
  };

  const resolveManagedBuildingForRequest = async (
    req: Request,
    res: Response
  ) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) {
      return null;
    }

    const buildingId = String(req.params.buildingId ?? "").trim();
    const building = buildingId ? await store.getBuilding(buildingId) : null;
    if (!building) {
      res.status(404).json({ error: "Building not found" });
      return null;
    }

    if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
      res.status(403).json({ error: "Building access denied" });
      return null;
    }

    return { context, building };
  };

  // ---------- Balances: per-room rent/utility balances and manual adjustments ----------

  const BALANCE_AUDIT_PREFIX = "balance.";
  const BALANCE_ADJUSTMENT_LOOKBACK_DAYS = 120;

  type BalanceAuditSummary = {
    kind: "rent" | "utility" | "deposit";
    previousKsh: number;
    newKsh: number;
    reason: string;
    adjustedAt: string;
    adjustedBy?: string;
  };

  const readBalanceAuditMetadata = (metadata: unknown) => {
    const value = (metadata && typeof metadata === "object" ? metadata : {}) as Record<
      string,
      unknown
    >;
    return {
      previousKsh: Number(value.previousKsh ?? 0),
      newKsh: Number(value.newKsh ?? 0),
      reason: String(value.reason ?? "")
    };
  };

  // Latest adjustment and latest check per room, from the room audit log.
  const listBalanceAuditByHouse = async (buildingId: string, houseNumber?: string) => {
    const byHouse = new Map<
      string,
      { lastAdjustment: BalanceAuditSummary | null; checkedAt: string | null }
    >();
    if (!repositoryContext.prisma) {
      return byHouse;
    }

    const rows = await repositoryContext.prisma.roomAccountAuditEvent.findMany({
      where: {
        buildingId,
        ...(houseNumber ? { houseNumber: normalizeHouseNumber(houseNumber) } : {}),
        action: { startsWith: BALANCE_AUDIT_PREFIX },
        createdAt: {
          gte: new Date(Date.now() - BALANCE_ADJUSTMENT_LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
        }
      },
      orderBy: { createdAt: "desc" },
      take: 2_000
    });

    for (const row of rows) {
      const house = normalizeHouseNumber(row.houseNumber);
      const entry = byHouse.get(house) ?? { lastAdjustment: null, checkedAt: null };
      const at = row.createdAt.toISOString();
      if (!entry.checkedAt) {
        entry.checkedAt = at;
      }
      if (!entry.lastAdjustment && row.action !== "balance.checked") {
        const meta = readBalanceAuditMetadata(row.metadata);
        entry.lastAdjustment = {
          kind: row.action === "balance.utility.adjusted" ? "utility" : row.action === "balance.deposit.adjusted" ? "deposit" : "rent",
          previousKsh: meta.previousKsh,
          newKsh: meta.newKsh,
          reason: meta.reason,
          adjustedAt: at,
          adjustedBy: row.actorName ?? row.actorRole ?? undefined
        };
      }
      byHouse.set(house, entry);
    }
    return byHouse;
  };

  const buildBalanceRows = async (building: { id: string; houseNumbers?: string[] }) => {
    const [registryRows, auditByHouse] = await Promise.all([
      buildLandlordUtilityRegistryRows(building.id, building.houseNumbers ?? []),
      listBalanceAuditByHouse(building.id)
    ]);

    return registryRows.map((row) => {
      const houseNumber = normalizeHouseNumber(row.houseNumber);
      const rent = rentLedgerService.getRentDue(building.id, houseNumber);
      const utilities = utilityBillingService.getVisibleOpenBalanceForHouse(
        building.id,
        houseNumber
      );
      const rentBalanceKsh = rent ? Math.max(0, Number(rent.balanceKsh ?? 0)) : 0;
      const depositRequiredKsh = Math.max(0, Number(row.depositRequiredKsh ?? row.depositKsh ?? 0));
      const depositPaidKsh = Math.max(0, Number(row.depositPaidKsh ?? 0));
      const depositBalanceKsh = Math.max(0, depositRequiredKsh - depositPaidKsh);
      const audit = auditByHouse.get(houseNumber);
      return {
        houseNumber: row.houseNumber,
        residentName: row.residentName ?? "",
        residentPhone: row.residentPhone ?? "",
        hasActiveResident: Boolean(row.hasActiveResident),
        billing: houseBillingStatusFor(building.id, houseNumber),
        rent: rent
          ? {
              balanceKsh: rentBalanceKsh,
              monthlyRentKsh: Number(rent.monthlyRentKsh ?? 0),
              dueDate: rent.dueDate,
              status: rent.status
            }
          : null,
        deposit: {
          balanceKsh: depositBalanceKsh,
          requiredKsh: depositRequiredKsh,
          paidKsh: Math.min(depositRequiredKsh, depositPaidKsh)
        },
        utilities,
        totalKsh: rentBalanceKsh + depositBalanceKsh + utilities.total,
        payers: row.payers ?? [],
        lastAdjustment: audit?.lastAdjustment ?? null,
        checkedAt: audit?.checkedAt ?? null
      };
    });
  };

  app.get("/api/landlord/buildings/:buildingId/balances", async (req, res, next) => {
    try {
      const resolved = await resolveManagedBuildingForRequest(req, res);
      if (!resolved) {
        return;
      }
      const { context, building } = resolved;
      await ensureRecurringUtilityBillsCurrent("balances-view", { buildingId: building.id });
      return res.json({
        data: await buildBalanceRows(building),
        building: { id: building.id, name: building.name },
        adjustmentsAvailable: Boolean(repositoryContext.prisma),
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/balance-adjustments",
    async (req, res, next) => {
      try {
        const resolved = await resolveManagedBuildingForRequest(req, res);
        if (!resolved) {
          return;
        }
        const { context, building } = resolved;
        if (context.role === "caretaker") {
          return res.status(403).json({ error: "Caretaker access cannot change house balances." });
        }
        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "Balance adjustments need the database so every change is recorded."
          });
        }

        const houseNumber = normalizeHouseNumber(
          houseNumberQuerySchema.parse({ houseNumber: req.params.houseNumber }).houseNumber
        );
        const allowedHouses = new Set(
          (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
        );
        if (!allowedHouses.has(houseNumber)) {
          return res.status(404).json({
            error: `House ${houseNumber} is not in ${building.name}.`
          });
        }

        const parsed = landlordBalanceAdjustmentSchema.parse(req.body ?? {});
        const reason = (parsed.reason ?? "").trim();
        const actor = actorFromLandlordContext(context);
        const changes: Array<{ kind: "rent" | "utility" | "deposit"; previousKsh: number; newKsh: number }> =
          [];

        if (parsed.rentBalanceKsh !== undefined) {
          let rent = rentLedgerService.getRentDue(building.id, houseNumber);
          if (!rent) {
            const registryRow = (await buildLandlordUtilityRegistryRows(building.id, [houseNumber]))
              .find((item) => normalizeHouseNumber(item.houseNumber) === houseNumber);
            const monthlyRentKsh = Math.max(0, Math.round(Number(
              registryRow?.configuredMonthlyRentKsh ?? registryRow?.monthlyRentKsh ?? 0
            )));
            if (monthlyRentKsh <= 0) {
              return res.status(409).json({
                error: `Set up a monthly rent amount for ${houseNumber} before adjusting its balance.`
              });
            }
            const openingBalanceKsh = Math.max(0, Math.round(Number(registryRow?.rentBalanceKsh ?? 0)));
            rent = rentLedgerService.upsertRentDue(building.id, houseNumber, {
              monthlyRentKsh,
              balanceKsh: openingBalanceKsh,
              dueDate: registryRow?.rentDueDate ?? buildAgreementFallbackRentDueDate(registryRow?.configuredPaymentDueDay),
              note: "Rent ledger initialized for an audited balance correction."
            });
            await persistRentLedgerStateNow();
          }
          const previousKsh = Math.max(0, Number(rent.balanceKsh ?? 0));
          if (previousKsh !== parsed.rentBalanceKsh) {
            rentLedgerService.upsertRentDue(building.id, houseNumber, {
              monthlyRentKsh: Number(rent.monthlyRentKsh ?? 0),
              balanceKsh: parsed.rentBalanceKsh,
              dueDate: rent.dueDate,
              note: rent.note
            });
            await persistRentLedgerStateNow();
            changes.push({ kind: "rent", previousKsh, newKsh: parsed.rentBalanceKsh });
          }
        }

        if (parsed.utilityBalanceKsh !== undefined) {
          await ensureRecurringUtilityBillsCurrent("balance-adjustment", {
            buildingId: building.id,
            houseNumber
          });
          const result = utilityBillingService.setVisibleOpenBalanceForHouse(
            building.id,
            houseNumber,
            parsed.utilityBalanceKsh
          );
          if (result.previousKsh !== result.newKsh) {
            await persistUtilityBillingStateNow();
            changes.push({ kind: "utility", ...result });
          }
        }

        if (parsed.depositBalanceKsh !== undefined) {
          if (!userAccountService) {
            return res.status(503).json({ error: "Deposit balance adjustments need the tenant agreement database." });
          }
          const registryRow = (await buildLandlordUtilityRegistryRows(building.id, [houseNumber]))
            .find((item) => normalizeHouseNumber(item.houseNumber) === houseNumber);
          const requiredKsh = Math.max(0, Number(registryRow?.depositRequiredKsh ?? registryRow?.depositKsh ?? 0));
          const paidKsh = Math.max(0, Number(registryRow?.depositPaidKsh ?? 0));
          if (!registryRow?.hasActiveResident || requiredKsh <= 0) {
            return res.status(409).json({ error: `Set up an agreed rent deposit for ${houseNumber} before adjusting its deposit balance.` });
          }
          if (parsed.depositBalanceKsh > requiredKsh) {
            return res.status(400).json({ error: `Rent deposit balance for ${houseNumber} cannot exceed the agreed deposit of KSh ${requiredKsh.toLocaleString("en-US")}.` });
          }
          const previousKsh = Math.max(0, requiredKsh - paidKsh);
          if (previousKsh !== parsed.depositBalanceKsh) {
            const targetPaidKsh = requiredKsh - parsed.depositBalanceKsh;
            await userAccountService.adjustActiveTenantDepositPaid({
              buildingId: building.id,
              houseNumber,
              deltaKsh: targetPaidKsh - paidKsh
            });
            changes.push({ kind: "deposit", previousKsh, newKsh: parsed.depositBalanceKsh });
          }
        }

        for (const change of changes) {
          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber,
            action: `balance.${change.kind}.adjusted`,
            summary: `${change.kind === "rent" ? "Rent" : change.kind === "deposit" ? "Rent deposit" : "Utility"} balance manually adjusted from KSh ${change.previousKsh.toLocaleString("en-US")} to KSh ${change.newKsh.toLocaleString("en-US")}: ${reason}`,
            actor,
            metadata: { ...change, reason }
          });
        }
        if (parsed.markChecked || changes.length > 0) {
          await recordRoomAccountAuditEvent({
            buildingId: building.id,
            houseNumber,
            action: "balance.checked",
            summary: "Balance checked with the tenant.",
            actor
          });
        }

        if (changes.length > 0) {
          await enqueueOwnerNotificationForManagementAction(context, {
            title: "Balance Adjusted",
            message: `${actor.name || "House manager"} adjusted ${changes
              .map((item) => `${item.kind === "deposit" ? "rent deposit" : item.kind} KSh ${item.previousKsh} → ${item.newKsh}`)
              .join(", ")} for ${building.name} ${houseNumber}: ${reason}`,
            level: "warning",
            action: "balance.adjusted",
            buildingId: building.id,
            buildingName: building.name,
            houseNumber,
            dedupeKey: `balance-adjusted-${building.id}-${houseNumber}-${Date.now()}`
          });
        }

        const rows = await buildBalanceRows(building);
        return res.json({
          data: rows.find((row) => normalizeHouseNumber(row.houseNumber) === houseNumber) ?? null,
          changes,
          role: context.role
        });
      } catch (error) {
        const depositError = mapDepositAllocationError(error);
        if (depositError) {
          return res.status(depositError.status).json({ error: depositError.message });
        }
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        if (error instanceof Error && error.message.includes("has no utility bill yet")) {
          return res.status(409).json({ error: error.message });
        }
        return next(error);
      }
    }
  );

  app.get("/api/landlord/buildings/:buildingId/meter-readings", async (req, res, next) => {
    try {
      const resolved = await resolveManagedBuildingForRequest(req, res);
      if (!resolved) {
        return;
      }

      const { context, building } = resolved;
      const configuration = buildingConfigurationService
        ? await buildingConfigurationService.getForBuilding(building.id)
        : null;

      return res.json({
        data: await buildMeterReadingRows(building),
        readingHistory: utilityBillingService.listMeterReadingHistory(building.id),
        building: { id: building.id, name: building.name },
        billingMode: configuration?.utilityBillingMode ?? "metered",
        utilityEnabled: {
          water: paymentAccessService.isEnabled(building.id, "water"),
          electricity: paymentAccessService.isEnabled(building.id, "electricity")
        },
        buildingCharges: {
          water: configuration?.defaultWaterFixedChargeKsh ?? null,
          electricity: configuration?.defaultElectricityFixedChargeKsh ?? null,
          combined: configuration?.defaultCombinedUtilityChargeKsh ?? null
        },
        includedUnits: {
          water: configuration?.includedWaterUnits ?? null,
          electricity: configuration?.includedElectricityUnits ?? null
        },
        rates: getMeterReadingRates(building.id),
        remindDaysBefore: METER_READING_REMIND_DAYS_BEFORE,
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/meter-readings/:eventId/correction", async (req, res, next) => {
    try {
      const resolved = await resolveManagedBuildingForRequest(req, res);
      if (!resolved) return;
      const { context, building } = resolved;
      const eventId = String(req.params.eventId ?? "").trim();
      const event = utilityBillingService.getMeterReadingEvent(eventId);
      if (!event || event.buildingId !== building.id) {
        return res.status(404).json({ error: "Meter reading not found." });
      }
      const latest = utilityBillingService.listLatestMeterReadings(building.id).find(
        (item) => item.utilityType === event.utilityType && normalizeHouseNumber(item.houseNumber) === event.houseNumber
      );
      if (!latest || latest.recordedAt !== event.recordedAt || latest.currentReading !== event.currentReading) {
        return res.status(409).json({ error: "Only the latest reading can be corrected here. Correct later readings first." });
      }
      const reading = Number(req.body?.reading);
      const reason = String(req.body?.reason ?? "").trim();
      if (!Number.isFinite(reading) || reading < 0 || reading >= event.currentReading) {
        return res.status(400).json({ error: "Enter a valid reading lower than the current recorded value." });
      }
      if (event.previousReading != null && reading < event.previousReading) {
        return res.status(400).json({ error: `The corrected reading cannot be below its starting value of ${event.previousReading}.` });
      }
      if (reason.length < 3 || reason.length > 280) {
        return res.status(400).json({ error: "Enter a correction reason of 3 to 280 characters." });
      }

      let correctedBill = null;
      let correctedUnits = 0;
      let correctedChargeKsh = 0;
      let extraUnits = 0;
      if (event.status === "charged") {
        const bill = utilityBillingService.listBills({
          buildingId: building.id,
          houseNumber: event.houseNumber,
          utilityType: event.utilityType,
          limit: 1000
        }).find((item) => item.id === event.billId);
        if (!bill) {
          return res.status(409).json({ error: "The linked bill could not be found, so this reading was not changed." });
        }
        if (bill.payments.length > 0) {
          return res.status(409).json({ error: "This bill already has payments. Reconcile those payments before changing its reading." });
        }
        const startReading = event.previousReading ?? bill.previousReading;
        const result = utilityBillingService.recordUsageReading({
          utilityType: event.utilityType,
          billUtilityType: bill.utilityType,
          buildingId: building.id,
          houseNumber: event.houseNumber,
          billingMonth: bill.billingMonth,
          previousReading: startReading,
          currentReading: reading,
          includedUnits: event.includedUnits,
          ratePerUnitKsh: event.ratePerUnitKsh,
          recordedAt: event.recordedAt
        });
        correctedBill = result.bill;
        correctedUnits = result.charge.unitsConsumed;
        correctedChargeKsh = result.charge.amountKsh;
        extraUnits = result.charge.extraUnits;
      } else {
        utilityBillingService.recordBaselineReading({
          utilityType: event.utilityType,
          buildingId: building.id,
          houseNumber: event.houseNumber,
          reading,
          recordedAt: event.recordedAt
        });
      }

      const updated = utilityBillingService.updateMeterReadingEvent(event.id, {
        currentReading: reading,
        unitsConsumed: correctedUnits,
        chargeAmountKsh: correctedChargeKsh,
        extraUnits,
        correctionReason: reason
      });
      await persistUtilityBillingStateNow();
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber: event.houseNumber,
        action: "utility.meter_reading.corrected",
        summary: `${event.utilityType} meter reading for ${new Date(event.recordedAt).toLocaleDateString("en-GB")} corrected from ${event.currentReading} to ${reading}: ${reason}`,
        actor: actorFromLandlordContext(context),
        metadata: {
          eventId: event.id,
          utilityType: event.utilityType,
          readingDate: event.recordedAt,
          previousReading: event.previousReading,
          oldReading: event.currentReading,
          correctedReading: reading,
          oldChargeAmountKsh: event.chargeAmountKsh,
          correctedChargeAmountKsh: correctedChargeKsh,
          reason
        }
      });
      return res.json({ data: updated, bill: correctedBill });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/meter-readings/baseline-correction", async (req, res, next) => {
    try {
      const resolved = await resolveManagedBuildingForRequest(req, res);
      if (!resolved) return;
      const { context, building } = resolved;
      const houseNumber = normalizeHouseNumber(String(req.body?.houseNumber ?? ""));
      const utilityType = req.body?.utilityType === "electricity" ? "electricity" : req.body?.utilityType === "water" ? "water" : null;
      const reading = Number(req.body?.reading);
      const readingDate = typeof req.body?.readingDate === "string" ? req.body.readingDate.trim() : "";
      const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
      if (!utilityType || !houseNumber || !(building.houseNumbers ?? []).some((item) => normalizeHouseNumber(item) === houseNumber)) {
        return res.status(400).json({ error: "Choose a valid house and utility." });
      }
      if (!Number.isFinite(reading) || reading < 0) {
        return res.status(400).json({ error: "Enter a valid meter reading of zero or more." });
      }
      const parsedDate = new Date(`${readingDate}T12:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(readingDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== readingDate) {
        return res.status(400).json({ error: "Enter the reading date in YYYY-MM-DD format." });
      }
      if (readingDate > new Date().toISOString().slice(0, 10)) {
        return res.status(400).json({ error: "The reading date cannot be in the future." });
      }
      if (reason.length < 3 || reason.length > 280) {
        return res.status(400).json({ error: "Enter a reason of 3 to 280 characters." });
      }

      const latestEvent = utilityBillingService.listMeterReadingHistory(building.id, houseNumber, 2_000)
        .find((item) => item.utilityType === utilityType);
      const latestReading = utilityBillingService.listLatestMeterReadings(building.id)
        .find((item) => item.utilityType === utilityType && normalizeHouseNumber(item.houseNumber) === houseNumber);
      if (!latestEvent || !latestReading || latestEvent.currentReading !== latestReading.currentReading) {
        return res.status(409).json({ error: "The latest meter reading changed. Reload the page and try again." });
      }
      if (Number(latestEvent.unitsConsumed ?? 0) > 0) {
        return res.status(409).json({ error: "This meter has billed usage since its last baseline. Reconcile that bill before setting a lower baseline." });
      }
      if (reading >= latestReading.currentReading) {
        return res.status(400).json({ error: "This action is for a reading lower than the last recorded value." });
      }
      if (readingDate < latestEvent.recordedAt.slice(0, 10)) {
        return res.status(400).json({ error: "The new baseline date cannot be earlier than the existing reading." });
      }

      const recordedAt = parsedDate.toISOString();
      const meterNumber = utilityBillingService.getMeter(utilityType, building.id, houseNumber)?.meterNumber ?? "";
      utilityBillingService.recordBaselineReading({ utilityType, buildingId: building.id, houseNumber, reading, recordedAt });
      const event = utilityBillingService.recordMeterReadingEvent({
        utilityType,
        buildingId: building.id,
        houseNumber,
        meterNumber,
        previousReading: null,
        currentReading: reading,
        unitsConsumed: 0,
        recordedAt,
        billingMonth: billingMonthFromDate(parsedDate),
        chargeAmountKsh: 0,
        includedUnits: 0,
        extraUnits: 0,
        ratePerUnitKsh: getMeterReadingRates(building.id)[utilityType] ?? 0,
        status: "unbilled",
        correctionReason: reason
      });
      await persistUtilityBillingStateNow();
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber,
        action: "utility.meter_reading.baseline_corrected",
        summary: `${utilityType} meter baseline set to ${reading} as of ${readingDate}; previous value was ${latestReading.currentReading}: ${reason}`,
        actor: actorFromLandlordContext(context),
        metadata: {
          utilityType,
          readingDate,
          previousReading: latestReading.currentReading,
          correctedReading: reading,
          sourceEventId: latestEvent.id,
          newEventId: event.id,
          reason
        }
      });
      return res.status(201).json({ data: event, previousReading: latestReading.currentReading, billChanged: false });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/meter-readings", async (req, res, next) => {
    try {
      const resolved = await resolveManagedBuildingForRequest(req, res);
      if (!resolved) {
        return;
      }

      const { context, building } = resolved;
      const parsed = landlordMeterReadingsSaveSchema.parse(req.body ?? {});
      const allowedHouses = new Set(
        (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item)).filter(Boolean)
      );
      const now = new Date();
      const dueDate = new Date(
        now.getTime() + METER_READING_BILL_DUE_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();
      const latestByKey = new Map(
        utilityBillingService
          .listLatestMeterReadings(building.id)
          .map((item) => [`${item.utilityType}:${normalizeHouseNumber(item.houseNumber)}`, item])
      );
      await refreshRoomBillingHoldCache();
      const saved: Array<{
        houseNumber: string;
        utilityType: "water" | "electricity";
        billingMonth: string;
        unitsConsumed: number;
        reading: number;
        billId?: string;
        amountKsh: number;
      }> = [];
      const failures: Array<{ houseNumber: string; utilityType: string; error: string }> = [];
      let meterNumbersUpdated = 0;

      const roomUpdates = parsed.rooms
        .map((room) => ({ ...room, houseNumber: normalizeHouseNumber(room.houseNumber) }))
        .filter((room) => {
          if (allowedHouses.has(room.houseNumber)) {
            return true;
          }
          failures.push({
            houseNumber: room.houseNumber,
            utilityType: "room",
            error: `House ${room.houseNumber} is not in ${building.name}.`
          });
          return false;
        });
      await upsertHouseholdMembersForBuilding(
        building.id,
        roomUpdates
          .filter((room) => room.householdMembers != null)
          .map((room) => ({ houseNumber: room.houseNumber, members: room.householdMembers! }))
      );
      // A room's own flat amount; 0 means it follows the building default from Setup.
      upsertUtilityChargeDefaultsForBuilding(
        building.id,
        roomUpdates
          .filter((room) => room.flatAmountKsh !== undefined)
          .map((room) => ({
            houseNumber: room.houseNumber,
            combinedUtilityChargeKsh: Math.max(0, Math.round(room.flatAmountKsh ?? 0))
          }))
      );

      const configuration = buildingConfigurationService
        ? await buildingConfigurationService.getForBuilding(building.id)
        : null;
      const billingMode = configuration?.utilityBillingMode ?? "metered";
      const rates = getMeterReadingRates(building.id);
      const occupiedHouses =
        parsed.entries.length === 0
          ? new Set<string>()
          : new Set(
              (await buildLandlordUtilityRegistryRows(building.id, building.houseNumbers ?? []))
                .filter((row) => row.hasActiveResident)
                .map((row) => normalizeHouseNumber(row.houseNumber))
            );

      for (const entry of parsed.entries) {
        const houseNumber = normalizeHouseNumber(entry.houseNumber);
        const utilityType = entry.utilityType;
        const fail = (error: string) => failures.push({ houseNumber, utilityType, error });

        if (!allowedHouses.has(houseNumber)) {
          fail(`House ${houseNumber} is not in ${building.name}.`);
          continue;
        }

        try {
          const meterNumber = entry.meterNumber?.trim();
          if (meterNumber) {
            utilityBillingService.upsertMeter(utilityType, building.id, houseNumber, {
              meterNumber
            });
            meterNumbersUpdated += 1;
          }

          if (entry.reading == null) {
            continue;
          }

          const previous = latestByKey.get(`${utilityType}:${houseNumber}`);

          // Nobody is billed for a vacant room or while billing is paused: keep the
          // figure as the starting reading for the next charged one, with no bill.
          const currentMonth = billingMonthFromDate(now);
          const pausedNow =
            isRoomBillingHeld({
              buildingId: building.id,
              houseNumber,
              kind: "utility",
              utilityType: billingMode === "combined_charge" ? "water" : utilityType,
              billingMonth: currentMonth
            }) ||
            isRoomBillingHeld({
              buildingId: building.id,
              houseNumber,
              kind: "utility",
              utilityType,
              billingMonth: currentMonth
            });
          if (!occupiedHouses.has(houseNumber) || pausedNow) {
            if (previous && entry.reading < previous.currentReading) {
              fail("Current reading must be greater than or equal to previous reading.");
              continue;
            }
            utilityBillingService.recordBaselineReading({
              utilityType,
              buildingId: building.id,
              houseNumber,
              reading: entry.reading,
              recordedAt: now.toISOString()
            });
            const baselineUnits = previous ? Number((entry.reading - previous.currentReading).toFixed(3)) : 0;
            utilityBillingService.recordMeterReadingEvent({
              utilityType,
              buildingId: building.id,
              houseNumber,
              meterNumber: utilityBillingService.getMeter(utilityType, building.id, houseNumber)?.meterNumber ?? "",
              previousReading: previous?.currentReading ?? null,
              currentReading: entry.reading,
              unitsConsumed: baselineUnits,
              recordedAt: now.toISOString(),
              billingMonth: currentMonth,
              chargeAmountKsh: 0,
              includedUnits: 0,
              extraUnits: 0,
              ratePerUnitKsh: rates[utilityType] ?? 0,
              status: "unbilled"
            });
            saved.push({
              houseNumber,
              utilityType,
              billingMonth: currentMonth,
              unitsConsumed: baselineUnits,
              reading: entry.reading,
              amountKsh: 0
            });
            continue;
          }
          if (!previous && entry.previousReading == null) {
            fail("First reading for this meter needs the starting reading.");
            continue;
          }

          if (billingMode !== "metered") {
            if (billingMode === "disabled") {
              fail("Utilities are switched off for this building in Setup.");
              continue;
            }

            const includedUnits =
              utilityType === "water"
                ? configuration?.includedWaterUnits
                : configuration?.includedElectricityUnits;
            if (includedUnits == null) {
              fail(`Set the ${utilityType} units included in the flat amount in Setup first.`);
              continue;
            }

            const usageMonth = billingMonthFromDate(
              new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
            );
            const billUtilityType = billingMode === "combined_charge" ? "water" : utilityType;
            if (
              isRoomBillingHeld({
                buildingId: building.id,
                houseNumber,
                kind: "utility",
                utilityType: billUtilityType,
                billingMonth: usageMonth
              })
            ) {
              fail("Utility billing is paused for this house.");
              continue;
            }

            // Re-saving within the same month corrects that month's reading.
            const startReading = previous
              ? previous.billingMonth === usageMonth
                ? previous.previousReading
                : previous.currentReading
              : Number(entry.previousReading);

            await ensureRecurringUtilityBillsCurrent("meter-reading", {
              buildingId: building.id,
              houseNumber,
              utilityType: billUtilityType
            });
            const flatAmountKsh =
              billingMode === "combined_charge"
                ? utilityBillingService.resolveCombinedChargeAmount(
                    building.id,
                    houseNumber,
                    usageMonth
                  )
                : getUtilityFixedChargeDefaultForHouse(utilityType, building.id, houseNumber);

            const { charge, bill: usageBill } = utilityBillingService.recordUsageReading({
              utilityType,
              billUtilityType,
              buildingId: building.id,
              houseNumber,
              billingMonth: usageMonth,
              previousReading: startReading,
              currentReading: entry.reading,
              includedUnits,
              ratePerUnitKsh: rates[utilityType] ?? 0,
              recordedAt: now.toISOString(),
              createBillIfMissing:
                occupiedHouses.has(houseNumber) && flatAmountKsh && flatAmountKsh > 0
                  ? {
                      fixedChargeKsh: flatAmountKsh,
                      dueDate,
                      note:
                        billingMode === "combined_charge"
                          ? `Combined utility fee (water, electricity & trash) for ${usageMonth}.`
                          : undefined
                    }
                  : undefined
            });
            utilityBillingService.recordMeterReadingEvent({
              utilityType,
              buildingId: building.id,
              houseNumber,
              meterNumber: utilityBillingService.getMeter(utilityType, building.id, houseNumber)?.meterNumber ?? "",
              previousReading: startReading,
              currentReading: entry.reading,
              unitsConsumed: charge.unitsConsumed,
              recordedAt: now.toISOString(),
              billingMonth: usageMonth,
              chargeAmountKsh: usageBill.amountKsh,
              includedUnits: charge.includedUnits,
              extraUnits: charge.extraUnits,
              ratePerUnitKsh: charge.ratePerUnitKsh,
              billId: usageBill.id,
              dueDate: usageBill.dueDate,
              status: "charged"
            });
            saved.push({
              houseNumber,
              utilityType,
              billingMonth: usageMonth,
              unitsConsumed: charge.unitsConsumed,
              reading: entry.reading,
              billId: usageBill.id,
              amountKsh: usageBill.amountKsh
            });
            continue;
          }

          const billingMonth = billingMonthFromDate(
            new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
          );
          if (
            isRoomBillingHeld({
              buildingId: building.id,
              houseNumber,
              kind: "utility",
              utilityType,
              billingMonth
            })
          ) {
            fail("Utility billing is paused for this house and month.");
            continue;
          }

          const startReading = previous
            ? previous.billingMonth === billingMonth
              ? previous.previousReading
              : previous.currentReading
            : Number(entry.previousReading);
          const { bill, charge } = utilityBillingService.recordUsageReading({
            utilityType,
            billUtilityType: utilityType,
            buildingId: building.id,
            houseNumber,
            billingMonth,
            previousReading: startReading,
            currentReading: entry.reading,
            includedUnits: 0,
            ratePerUnitKsh: rates[utilityType] ?? 0,
            recordedAt: now.toISOString(),
            createBillIfMissing: {
              fixedChargeKsh: 0,
              dueDate,
              previousReading: startReading,
              currentReading: entry.reading,
              ratePerUnitKsh: rates[utilityType] ?? 0
            }
          });
          utilityBillingService.recordMeterReadingEvent({
            utilityType,
            buildingId: building.id,
            houseNumber,
            meterNumber: bill.meterNumber,
            previousReading: bill.previousReading,
            currentReading: entry.reading,
            unitsConsumed: bill.unitsConsumed,
            recordedAt: now.toISOString(),
            billingMonth: bill.billingMonth,
            chargeAmountKsh: bill.amountKsh,
            includedUnits: charge.includedUnits,
            extraUnits: charge.extraUnits,
            ratePerUnitKsh: charge.ratePerUnitKsh,
            billId: bill.id,
            dueDate: bill.dueDate,
            status: "charged"
          });
          saved.push({
            houseNumber,
            utilityType,
            billingMonth: bill.billingMonth,
            unitsConsumed: bill.unitsConsumed,
            reading: entry.reading,
            billId: bill.id,
            amountKsh: bill.amountKsh
          });
        } catch (error) {
          const mapped = mapUtilityDomainError(error);
          fail(
            mapped?.message ??
              (error instanceof ZodError
                ? error.issues[0]?.message ?? "Invalid reading."
                : error instanceof Error
                  ? error.message
                  : "Failed to save reading.")
          );
        }
      }

      if (saved.length > 0 || meterNumbersUpdated > 0) {
        await persistUtilityBillingStateNow();
      }

      if (saved.length > 0) {
        for (const item of saved.filter((reading) => reading.billId)) {
          userSupportService.enqueueSystemNotifications(building.id, item.houseNumber, [{
            title: `${item.utilityType === "water" ? "Water" : "Electricity"} Meter Reading Recorded`,
            message: `Your ${item.utilityType} reading for ${item.billingMonth} is ${item.reading}; ${item.unitsConsumed} units recorded and KSh ${item.amountKsh.toLocaleString("en-US")} billed.`,
            level: "info",
            source: "system",
            createdAt: now.toISOString(),
            dedupeKey: `utility-meter-reading-${building.id}-${item.houseNumber}-${item.utilityType}-${item.billingMonth}-${item.reading}`
          }]);
        }
        const totalKsh = saved.reduce((sum, item) => sum + item.amountKsh, 0);
        await enqueueOwnerNotificationForManagementAction(context, {
          title: "Meter Readings Recorded",
          message: `${actorFromLandlordContext(context).name || "House manager"} recorded ${saved.length} meter reading${saved.length === 1 ? "" : "s"} for ${building.name} (KSh ${totalKsh.toLocaleString("en-US")} billed).`,
          level: "info",
          action: "utility.readings.recorded",
          buildingId: building.id,
          buildingName: building.name,
          dedupeKey: `manager-meter-readings-${building.id}-${now.toISOString()}`,
          url: buildLandlordRoomUrl(building.id)
        });
      }

      return res.status(saved.length > 0 ? 201 : 200).json({
        data: await buildMeterReadingRows(building),
        readingHistory: utilityBillingService.listMeterReadingHistory(building.id),
        saved,
        failures,
        meterNumbersUpdated,
        roomsUpdated: roomUpdates.length,
        rates: getMeterReadingRates(building.id),
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/utilities/meters", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const scope = await resolveLandlordHouseScope(context, buildingId);
      if (!scope.buildingAllowed) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (houseNumber && !scope.canSeeHouse(houseNumber)) {
        return res.status(403).json({ error: "House access denied" });
      }

      const data = utilityBillingService
        .listMeters({ utilityType, buildingId, houseNumber })
        .filter((item) => scope.canSee(item));
      return res.json({ data, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.put(
    "/api/landlord/utilities/:utilityType/:houseNumber/meter",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const requestedBuildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";
        const requestedBuilding = requestedBuildingId.trim()
          ? await store.getBuilding(requestedBuildingId)
          : null;
        if (
          !requestedBuilding ||
          !(await canManageBuildingFromLandlordContext(context, requestedBuilding.id))
        ) {
          return res.status(403).json({ error: "Building access denied" });
        }
        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([requestedBuilding]);
        if (!visibleHouseNumbers.has(normalizeHouseNumber(houseNumber))) {
          return res.status(403).json({ error: "House access denied" });
        }
        const parsed = upsertUtilityMeterSchema.parse(req.body);
        const buildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";

        const data = utilityBillingService.upsertMeter(
          utilityType,
          buildingId,
          houseNumber,
          parsed
        );
        await persistUtilityBillingStateNow();
        return res.json({ data, role: context.role });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/landlord/utilities/:utilityType/:houseNumber/bills",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const requestedBuildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";
        const requestedBuilding = requestedBuildingId.trim()
          ? await store.getBuilding(requestedBuildingId)
          : null;
        if (
          !requestedBuilding ||
          !(await canManageBuildingFromLandlordContext(context, requestedBuilding.id))
        ) {
          return res.status(403).json({ error: "Building access denied" });
        }
        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([requestedBuilding]);
        if (!visibleHouseNumbers.has(normalizeHouseNumber(houseNumber))) {
          return res.status(403).json({ error: "House access denied" });
        }
        const buildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";

        const parsed = createUtilityBillSchema.parse(
          resolveUtilityBillInput(
            utilityType,
            buildingId,
            houseNumber,
            req.body ?? {}
          )
        );
        await refreshRoomBillingHoldCache();
        if (
          !isBillingHoldOverrideRequested(req.body) &&
          isRoomBillingHeld({
            buildingId,
            houseNumber,
            kind: "utility",
            utilityType,
            billingMonth: parsed.billingMonth
          })
        ) {
          return res.status(409).json({
            error:
              "Utility billing is paused for this house and month. Resume billing from the house account before posting this charge."
          });
        }
        const data = utilityBillingService.createBill(
          utilityType,
          buildingId,
          houseNumber,
          parsed
        );
        await persistUtilityBillingStateNow();
        const utilityLabel = utilityType === "water" ? "Water" : "Electricity";
        const notificationBuilding =
          context.role === "caretaker" ? await store.getBuilding(buildingId) : null;
        await enqueueOwnerNotificationForManagementAction(context, {
          title: `${utilityLabel} Bill Posted`,
          message: `${actorFromLandlordContext(context).name || "House manager"} posted ${utilityLabel.toLowerCase()} bill of KSh ${data.amountKsh.toLocaleString("en-US")} for ${notificationBuilding?.name ?? buildingId} house ${houseNumber} (${data.billingMonth}).`,
          level: "info",
          action: "utility.bill.posted",
          buildingId,
          buildingName: notificationBuilding?.name,
          houseNumber,
          dedupeKey: `manager-utility-bill-${data.id}`,
          metadata: {
            utilityType,
            billId: data.id,
            amountKsh: data.amountKsh,
            billingMonth: data.billingMonth,
            dueDate: data.dueDate
          }
        });
        return res.status(201).json({ data, role: context.role });
      } catch (error) {
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        return next(error);
      }
    }
  );

  app.get("/api/landlord/utilities/bills", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const billingMonth =
        typeof req.query.billingMonth === "string"
          ? billingMonthSchema.parse(req.query.billingMonth)
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const scope = await resolveLandlordHouseScope(context, buildingId);
      if (!scope.buildingAllowed) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (houseNumber && !scope.canSeeHouse(houseNumber)) {
        return res.status(403).json({ error: "House access denied" });
      }

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      await ensureRecurringUtilityBillsCurrent("landlord.utility_bills", {
        buildingId,
        houseNumber,
        utilityType
      });

      const data = utilityBillingService.listBills({
        utilityType,
        buildingId,
        houseNumber,
        billingMonth,
        limit
      });
      const filtered = data.filter((item) => scope.canSee(item));

      return res.json({ data: filtered, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/landlord/utilities/payments", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;
      const scope = await resolveLandlordHouseScope(context, buildingId);
      if (!scope.buildingAllowed) {
        return res.status(403).json({ error: "Building access denied" });
      }
      if (houseNumber && !scope.canSeeHouse(houseNumber)) {
        return res.status(403).json({ error: "House access denied" });
      }

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      const data = utilityBillingService.listPayments({
        utilityType,
        buildingId,
        houseNumber,
        limit
      });
      const filtered = data.filter((item) => scope.canSee(item));

      return res.json({ data: filtered, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post(
    "/api/landlord/utilities/:utilityType/:houseNumber/payments",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const parsed = recordUtilityPaymentSchema.parse(req.body);
        const buildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";

        if (!buildingId.trim()) {
          return res.status(400).json({
            error: "Building ID is required to record a utility payment."
          });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (rejectIfModuleOff(res, buildingId, "manualUtilityPosting")) return;

        const data = await recordResidentUtilityPaymentAndNotify(
          utilityType,
          buildingId,
          houseNumber,
          {
            ...parsed,
            source: "manual"
          },
          { receipt: req.body?.receipt !== false }
        );

        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber,
          action: "utility.payment.recorded",
          summary: `${utilityType === "water" ? "Water" : "Electricity"} payment of KSh ${data.event.amountKsh.toLocaleString("en-US")} recorded.`,
          actor: actorFromLandlordContext(context),
          metadata: {
            utilityType,
            paymentId: data.event.id,
            provider: data.event.provider,
            providerReference: data.event.providerReference,
            amountKsh: data.event.amountKsh,
            billingMonth: data.event.billingMonth,
            paidAt: data.event.paidAt,
            allocations: data.allocations.map((item) => ({
              billingMonth: item.bill.billingMonth,
              amountKsh: item.appliedAmountKsh,
              balanceKsh: item.bill.balanceKsh
            }))
          }
        });
        const utilityLabel = utilityType === "water" ? "Water" : "Electricity";
        const notificationBuilding =
          context.role === "caretaker" ? await store.getBuilding(buildingId) : null;
        await enqueueOwnerNotificationForManagementAction(context, {
          title: `${utilityLabel} Payment Recorded`,
          message: `${actorFromLandlordContext(context).name || "House manager"} recorded ${utilityLabel.toLowerCase()} payment of KSh ${data.event.amountKsh.toLocaleString("en-US")} for ${notificationBuilding?.name ?? buildingId} house ${houseNumber}.`,
          level: "success",
          action: "utility.payment.recorded",
          buildingId,
          buildingName: notificationBuilding?.name,
          houseNumber,
          dedupeKey: `manager-utility-payment-${data.event.id}`,
          metadata: {
            utilityType,
            paymentId: data.event.id,
            provider: data.event.provider,
            providerReference: data.event.providerReference,
            amountKsh: data.event.amountKsh,
            billingMonth: data.event.billingMonth,
            paidAt: data.event.paidAt
          }
        });
        return res.status(201).json({ data, role: context.role });
      } catch (error) {
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        return next(error);
      }
    }
  );

  app.patch(
    "/api/landlord/utilities/:utilityType/:houseNumber/payments/:paymentId",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot edit utility payments."
          });
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const paymentId = String(req.params.paymentId ?? "").trim();
        const parsed = recordUtilityPaymentSchema.parse(req.body);
        const buildingId =
          typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : typeof req.query.buildingId === "string"
              ? req.query.buildingId
              : "";

        if (!paymentId) {
          return res.status(400).json({ error: "Payment ID is required." });
        }

        if (!buildingId.trim()) {
          return res.status(400).json({
            error: "Building ID is required to edit a utility payment."
          });
        }

        if (parsed.provider === "mpesa") {
          return res.status(400).json({
            error: "M-PESA utility payments cannot be edited. Delete and re-record a manual non-M-PESA payment instead."
          });
        }

        const providerReference =
          parsed.providerReference?.trim() ||
          (parsed.provider === "cash"
            ? buildManualRentPaymentReference(parsed.provider, buildingId, houseNumber)
            : "");

        if (!providerReference) {
          return res.status(400).json({
            error: "Reference is required for non-cash utility payments."
          });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const outcome = utilityBillingService.replaceManualPayment(
          utilityType,
          buildingId,
          houseNumber,
          paymentId,
          {
            billingMonth: parsed.billingMonth,
            amountKsh: parsed.amountKsh,
            provider: parsed.provider,
            providerReference,
            paidAt: parsed.paidAt,
            note: parsed.note,
            source: "manual"
          }
        );
        if (!outcome) {
          return res.status(404).json({ error: "Utility payment not found." });
        }

        const utilityLabel = utilityType === "water" ? "Water" : "Electricity";
        const providerLabel =
          outcome.event.provider === "cash"
            ? "Cash"
            : outcome.event.provider === "bank"
              ? "Bank"
              : "Card";

        userSupportService.enqueueSystemNotifications(buildingId, houseNumber, [
        {
          title: `${utilityLabel} Payment Updated`,
          message: `${providerLabel} ${utilityLabel.toLowerCase()} payment ${outcome.event.providerReference ?? "record"} of KSh ${outcome.totalAppliedAmountKsh.toLocaleString("en-US")} has been updated.`,
          level: "info",
          source: "system",
          dedupeKey: `utility-payment-edited-${outcome.event.id}`
        }
      ]);

        await persistUtilityBillingStateNow();
        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber,
          action: "utility.payment.edited",
          summary: `${utilityLabel} payment updated to KSh ${outcome.totalAppliedAmountKsh.toLocaleString("en-US")}.`,
          actor: actorFromLandlordContext(context),
          metadata: {
            utilityType,
            previousPaymentIds: outcome.previousEvents.map((event) => event.id),
            paymentId: outcome.event.id,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            amountKsh: outcome.totalAppliedAmountKsh,
            billingMonth: outcome.event.billingMonth,
            paidAt: outcome.event.paidAt,
            allocations: outcome.allocations.map((item) => ({
              paymentId: item.event.id,
              billingMonth: item.bill.billingMonth,
              amountKsh: item.appliedAmountKsh,
              balanceKsh: item.bill.balanceKsh
            }))
          }
        });
        await enqueueLandlordWorkspaceNotification(context, {
          title: `${utilityLabel} Payment Edited`,
          message: `${utilityLabel} payment for house ${houseNumber} was updated to KSh ${outcome.totalAppliedAmountKsh.toLocaleString("en-US")}.`,
          level: "info",
          action: "utility.payment.edited",
          buildingId,
          houseNumber,
          dedupeKey: `utility-payment-edited-${outcome.event.id}`,
          metadata: {
            utilityType,
            previousPaymentIds: outcome.previousEvents.map((event) => event.id),
            paymentId: outcome.event.id,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            amountKsh: outcome.totalAppliedAmountKsh,
            billingMonth: outcome.event.billingMonth,
            paidAt: outcome.event.paidAt
          }
        });

        return res.json({
          data: {
            utilityType,
            buildingId,
            houseNumber,
            paymentId: outcome.event.id,
            previousPaymentIds: outcome.previousEvents.map((event) => event.id),
            amountKsh: outcome.totalAppliedAmountKsh,
            provider: outcome.event.provider,
            providerReference: outcome.event.providerReference,
            paidAt: outcome.event.paidAt,
            allocations: outcome.allocations.map((item) => ({
              paymentId: item.event.id,
              billingMonth: item.bill.billingMonth,
              amountKsh: item.appliedAmountKsh,
              balanceKsh: item.bill.balanceKsh
            }))
          },
          role: context.role
        });
      } catch (error) {
        if (error instanceof Error) {
          if (error.message.includes("Only manually recorded non-M-PESA")) {
            return res.status(400).json({ error: error.message });
          }
          if (error.message === "PAYMENT_REFERENCE_ALREADY_EXISTS") {
            return res.status(409).json({
              error: "Another utility payment already uses that reference."
            });
          }
        }
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        return next(error);
      }
    }
  );

  const handleLandlordUnrecordUtilityPayment = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot unrecord utility payments."
          });
        }

        const utilityType = utilityTypeSchema.parse(req.params.utilityType);
        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: req.params.houseNumber
        });
        const paymentId = String(req.params.paymentId ?? "").trim();
        const buildingId =
          typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : typeof req.body?.buildingId === "string"
              ? req.body.buildingId
              : "";

        if (!paymentId) {
          return res.status(400).json({ error: "Payment ID is required." });
        }

        if (!buildingId.trim()) {
          return res.status(400).json({
            error: "Building ID is required to unrecord a utility payment."
          });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const outcome = utilityBillingService.unrecordCashPayment(
          utilityType,
          buildingId,
          houseNumber,
          paymentId
        );
        if (!outcome) {
          return res.status(404).json({ error: "Utility payment not found." });
        }

        await persistUtilityBillingStateNow();
        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber,
          action: "utility.payment.unrecorded",
          summary: `${utilityType === "water" ? "Water" : "Electricity"} payment of KSh ${outcome.totalAmountKsh.toLocaleString("en-US")} unrecorded.`,
          actor: actorFromLandlordContext(context),
          metadata: {
            utilityType,
            paymentIds: outcome.events.map((event) => event.id),
            amountKsh: outcome.totalAmountKsh,
            allocations: outcome.allocations.map((item) => ({
              paymentId: item.event.id,
              billingMonth: item.bill.billingMonth,
              amountKsh: item.appliedAmountKsh,
              balanceKsh: item.bill.balanceKsh
            }))
          }
        });
        return res.json({
          data: {
            utilityType,
            buildingId,
            houseNumber,
            paymentIds: outcome.events.map((event) => event.id),
            amountKsh: outcome.totalAmountKsh,
            allocations: outcome.allocations.map((item) => ({
              paymentId: item.event.id,
              billingMonth: item.bill.billingMonth,
              amountKsh: item.appliedAmountKsh,
              balanceKsh: item.bill.balanceKsh
            }))
          },
          role: context.role
        });
      } catch (error) {
        const mapped = mapUtilityDomainError(error);
        if (mapped) {
          return res.status(mapped.status).json({ error: mapped.message });
        }
        return next(error);
      }
    };

  app.delete(
    "/api/landlord/utilities/:utilityType/:houseNumber/payments/:paymentId",
    handleLandlordUnrecordUtilityPayment
  );
  app.post(
    "/api/landlord/utilities/:utilityType/:houseNumber/payments/:paymentId/unrecord",
    handleLandlordUnrecordUtilityPayment
  );

  app.get("/api/admin/utilities/meters", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;

      const data = utilityBillingService.listMeters({
        utilityType,
        buildingId,
        houseNumber
      });
      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.put("/api/admin/utilities/:utilityType/:houseNumber/meter", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType = utilityTypeSchema.parse(req.params.utilityType);
      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const parsed = upsertUtilityMeterSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      const data = utilityBillingService.upsertMeter(
        utilityType,
        buildingId,
        houseNumber,
        parsed
      );
      await persistUtilityBillingStateNow();
      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/admin/utilities/:utilityType/:houseNumber/bills", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType = utilityTypeSchema.parse(req.params.utilityType);
      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      const parsed = createUtilityBillSchema.parse(
        resolveUtilityBillInput(
          utilityType,
          buildingId,
          houseNumber,
          req.body ?? {}
        )
      );
      await refreshRoomBillingHoldCache();
      if (
        !isBillingHoldOverrideRequested(req.body) &&
        isRoomBillingHeld({
          buildingId,
          houseNumber,
          kind: "utility",
          utilityType,
          billingMonth: parsed.billingMonth
        })
      ) {
        return res.status(409).json({
          error:
            "Utility billing is paused for this house and month. Resume billing from the house account before posting this charge."
        });
      }
      const data = utilityBillingService.createBill(
        utilityType,
        buildingId,
        houseNumber,
        parsed
      );
      await persistUtilityBillingStateNow();
      return res.status(201).json({ data, role: admin.role });
    } catch (error) {
      const mapped = mapUtilityDomainError(error);
      if (mapped) {
        return res.status(mapped.status).json({ error: mapped.message });
      }
      return next(error);
    }
  });

  app.post("/api/admin/utilities/:utilityType/:houseNumber/payments", async (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType = utilityTypeSchema.parse(req.params.utilityType);
      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const parsed = recordUtilityPaymentSchema.parse(req.body);
      const buildingId =
        typeof req.body?.buildingId === "string"
          ? req.body.buildingId
          : typeof req.query.buildingId === "string"
            ? req.query.buildingId
            : "";

      const data = await recordResidentUtilityPaymentAndNotify(
        utilityType,
        buildingId,
        houseNumber,
        {
          ...parsed,
          source: "manual"
        }
      );
      return res.status(201).json({ data, role: admin.role });
    } catch (error) {
      const mapped = mapUtilityDomainError(error);
      if (mapped) {
        return res.status(mapped.status).json({ error: mapped.message });
      }
      return next(error);
    }
  });

  app.get("/api/admin/utilities/bills", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      const data = utilityBillingService.listBills({
        utilityType,
        buildingId,
        houseNumber,
        limit
      });
      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/utilities/payments", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType =
        typeof req.query.utilityType === "string"
          ? utilityTypeSchema.parse(req.query.utilityType)
          : undefined;
      const houseNumber =
        typeof req.query.houseNumber === "string"
          ? houseNumberQuerySchema.parse({
              houseNumber: req.query.houseNumber
            }).houseNumber
          : undefined;
      const buildingId =
        typeof req.query.buildingId === "string" ? req.query.buildingId : undefined;

      const limitRaw = Number(req.query.limit ?? 500);
      const limit = Number.isFinite(limitRaw)
        ? Math.min(Math.max(limitRaw, 1), 2_000)
        : 500;

      const data = utilityBillingService.listPayments({
        utilityType,
        buildingId,
        houseNumber,
        limit
      });

      return res.json({ data, role: admin.role });
    } catch (error) {
      return next(error);
    }
  });

  const handleAdminUnrecordUtilityPayment = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      const utilityType = utilityTypeSchema.parse(req.params.utilityType);
      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: req.params.houseNumber
      });
      const paymentId = String(req.params.paymentId ?? "").trim();
      const buildingId =
        typeof req.query.buildingId === "string"
          ? req.query.buildingId
          : typeof req.body?.buildingId === "string"
            ? req.body.buildingId
            : "";

      if (!paymentId) {
        return res.status(400).json({ error: "Payment ID is required." });
      }

      if (!buildingId.trim()) {
        return res.status(400).json({
          error: "Building ID is required to unrecord a utility payment."
        });
      }

      const outcome = utilityBillingService.unrecordCashPayment(
        utilityType,
        buildingId,
        houseNumber,
        paymentId
      );
      if (!outcome) {
        return res.status(404).json({ error: "Utility payment not found." });
      }

      await persistUtilityBillingStateNow();
      return res.json({
        data: {
          utilityType,
          buildingId,
          houseNumber,
          paymentIds: outcome.events.map((event) => event.id),
          amountKsh: outcome.totalAmountKsh
        },
        role: admin.role
      });
    } catch (error) {
      const mapped = mapUtilityDomainError(error);
      if (mapped) {
        return res.status(mapped.status).json({ error: mapped.message });
      }
      return next(error);
    }
  };

  app.delete(
    "/api/admin/utilities/:utilityType/:houseNumber/payments/:paymentId",
    handleAdminUnrecordUtilityPayment
  );
  app.post(
    "/api/admin/utilities/:utilityType/:houseNumber/payments/:paymentId/unrecord",
    handleAdminUnrecordUtilityPayment
  );

  app.get("/api/landlord/tickets", async (req, res) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) {
      return;
    }

    const status = parseTicketStatusFilter(req.query.status);
    const queue =
      req.query.queue === "maintenance" || req.query.queue === "security"
        ? req.query.queue
        : undefined;
    const houseNumber =
      typeof req.query.houseNumber === "string"
        ? req.query.houseNumber
        : undefined;
    const requestedBuildingId =
      typeof req.query.buildingId === "string"
        ? req.query.buildingId
        : undefined;

    const limitValue = Number(req.query.limit ?? 200);
    const limit = Number.isFinite(limitValue)
      ? Math.min(Math.max(limitValue, 1), 800)
      : 200;

    const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
    if (
      requestedBuildingId &&
      visibleIds &&
      !visibleIds.has(requestedBuildingId)
    ) {
      return res.status(403).json({ error: "Building access denied" });
    }

    const data = userSupportService
      .listAllReports({
        status,
        queue,
        houseNumber,
        buildingId: requestedBuildingId,
        limit
      })
      .filter((item) => !visibleIds || visibleIds.has(item.buildingId));

    return res.json({ data, role: context.role });
  });

  app.patch("/api/landlord/tickets/:ticketId/status", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      const parsed = landlordUpdateTicketStatusSchema.parse(req.body);
      const current = userSupportService.getReportById(req.params.ticketId);
      if (!current) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      const visibleIds = await listVisibleBuildingIdsForLandlordContext(context);
      if (visibleIds && !visibleIds.has(current.buildingId)) {
        return res.status(403).json({ error: "Ticket is outside your buildings." });
      }

      const actor = context.role === "caretaker" ? "caretaker" : "landlord";
      const updated = userSupportService.updateReportStatus(
        req.params.ticketId,
        parsed,
        actor
      );

      if (!updated) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      const notificationBuilding =
        context.role === "caretaker" ? await store.getBuilding(current.buildingId) : null;
      await enqueueOwnerNotificationForManagementAction(context, {
        title: "Support Ticket Updated",
        message: `${actorFromLandlordContext(context).name || "House manager"} moved ticket ${current.id.slice(0, 8)} for ${notificationBuilding?.name ?? current.buildingId} house ${current.houseNumber} to ${updated.report.status.replace(/_/g, " ")}.`,
        level: updated.report.status === "resolved" ? "success" : "info",
        action: "support_ticket.status_updated",
        buildingId: current.buildingId,
        buildingName: notificationBuilding?.name,
        houseNumber: current.houseNumber,
        dedupeKey: `manager-ticket-${current.id}-${updated.report.status}-${updated.report.statusUpdatedAt}`,
        metadata: {
          ticketId: current.id,
          status: updated.report.status,
          queue: updated.report.queue,
          statusUpdatedAt: updated.report.statusUpdatedAt
        }
      });
      return res.json({ data: updated, role: context.role });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/admin/tickets", (req, res) => {
    const admin = getAdminSession(req, res, "admin");
    if (!admin) {
      return;
    }

    return res.status(403).json({
      error:
        "Complaints are managed in the landlord portal for the building owner. Admin can oversee access and registry only."
    });
  });

  app.patch("/api/admin/tickets/:ticketId/status", (req, res, next) => {
    try {
      const admin = getAdminSession(req, res, "admin");
      if (!admin) {
        return;
      }

      return res.status(403).json({
        error:
          "Complaints are managed in the landlord portal for the building owner. Admin can oversee access and registry only."
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/buildings", async (req, res, next) => {
    try {
      const userSession = await resolveOptionalUserSession(req);
      const legacyAdminSession = adminAuthService.getSession(readAdminSessionToken(req));
      const hasLegacyBuildingManagement = legacyAdminSession
        ? adminAuthService.hasRole(legacyAdminSession, "landlord")
        : false;

      if (!userSession && !hasLegacyBuildingManagement) {
        return res.status(401).json({ error: "Authorization required" });
      }

      if (userSession && !isOwnerAccessRole(userSession.role)) {
        return res.status(403).json({ error: "Landlord access required to create buildings" });
      }

      const parsed = createBuildingSchema.parse(req.body);
      if (
        userSession &&
        userSession.role === "landlord" &&
        (!parsed.houseNumbers || parsed.houseNumbers.length === 0)
      ) {
        return res.status(400).json({
          error: "Building creation requires house numbers."
        });
      }

      const building = await store.createBuilding(parsed, {
        landlordUserId:
          userSession && userSession.role === "landlord"
            ? userSession.userId
            : undefined
      });
      await syncDerivedBuildingConfigurationState();
      return res.status(201).json({
        data: building,
        role: userSession?.role ?? legacyAdminSession?.role ?? "admin"
      });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/admin/buildings/:buildingId", async (req, res, next) => {
    try {
      const userSession = await resolveOptionalUserSession(req);
      const legacyAdminSession = adminAuthService.getSession(readAdminSessionToken(req));
      const hasLegacyAdmin = legacyAdminSession
        ? adminAuthService.hasRole(legacyAdminSession, "admin")
        : false;

      if (!userSession && !hasLegacyAdmin) {
        return res.status(401).json({ error: "Authorization required" });
      }

      if (userSession && !hasUserRoleAtLeast(userSession.role, "admin")) {
        return res.status(403).json({ error: "admin role required" });
      }

      const buildingId = req.params.buildingId?.trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building id is required." });
      }

      const parsed = deleteBuildingSchema.parse(req.body ?? {});
      if (
        parsed.confirmBuildingId &&
        parsed.confirmBuildingId.trim() !== buildingId
      ) {
        return res.status(400).json({
          error: "Confirmation building id does not match the selected building."
        });
      }

      const deleted = await store.deleteBuilding(buildingId);
      if (!deleted) {
        return res.status(404).json({ error: "Building not found" });
      }

      await purgeRuntimeStateForBuilding(deleted.id);
      await syncDerivedBuildingConfigurationState();

      return res.json({
        data: {
          id: deleted.id,
          name: deleted.name,
          deletedAt: new Date().toISOString()
        },
        role: userSession?.role ?? legacyAdminSession?.role ?? "admin"
      });
    } catch (error) {
      return next(error);
    }
  });

  app.delete("/api/landlord/buildings/:buildingId", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "Caretaker accounts cannot delete buildings."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building id is required." });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(
        context,
        buildingId
      );
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const parsed = deleteBuildingSchema.parse(req.body ?? {});
      if (
        parsed.confirmBuildingId &&
        parsed.confirmBuildingId.trim() !== buildingId
      ) {
        return res.status(400).json({
          error: "Confirmation building id does not match the selected building."
        });
      }

      const deleted = await store.deleteBuilding(buildingId);
      if (!deleted) {
        return res.status(404).json({ error: "Building not found" });
      }

      await purgeRuntimeStateForBuilding(deleted.id);
      await syncDerivedBuildingConfigurationState();
      logHousingEvent("building.delete", {
        buildingId: deleted.id,
        actorRole: context.role,
        actorUserId: context.userId ?? null
      });

      return res.json({
        data: {
          id: deleted.id,
          name: deleted.name,
          deletedAt: new Date().toISOString()
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/houses", async (req, res, next) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House manager accounts cannot add houses."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      if (!buildingId) {
        return res.status(400).json({ error: "Building id is required." });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const parsed = landlordAddBuildingHousesSchema.parse(req.body ?? {});
      const updated = await store.addHouseUnits(buildingId, parsed);
      if (!updated) {
        return res.status(404).json({ error: "Building not found" });
      }

      return res.status(200).json({
        data: {
          building: updated.building,
          addedHouseNumbers: updated.addedHouseNumbers,
          addedCount: updated.addedHouseNumbers.length
        },
        role: context.role
      });
    } catch (error) {
      return next(error);
    }
  });

  const handleLandlordRemoveHouse = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (context.role === "caretaker") {
        return res.status(403).json({
          error: "House manager accounts cannot remove houses."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      const houseNumberParam = req.params.houseNumber?.trim();
      if (!buildingId || !houseNumberParam) {
        return res
          .status(400)
          .json({ error: "Building id and house number are required." });
      }

      const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Building access denied" });
      }

      const parsed = landlordRemoveBuildingHouseSchema.parse(req.body ?? {});
      const { houseNumber } = houseNumberQuerySchema.parse({
        houseNumber: houseNumberParam
      });

      if (context.userSession) {
        const selfCaretakerRoom = listActiveCaretakerRecordsForUser(
          context.userSession.userId
        ).find(
          (item) =>
            normalizeBuildingId(item.buildingId) === normalizeBuildingId(buildingId) &&
            normalizeHouseNumber(item.verificationHouseNumber) === houseNumber
        );
        if (selfCaretakerRoom) {
          return res.status(403).json({
            error: "You cannot remove your own assigned house while signed in."
          });
        }
      }

      if (
        parsed.confirmHouseNumber &&
        parsed.confirmHouseNumber.trim().toUpperCase() !== houseNumber
      ) {
        return res.status(400).json({
          error: "Confirmation house number does not match the selected house."
        });
      }

      const updated = await store.removeHouseUnit(buildingId, houseNumber);
      if (!updated) {
        return res.status(404).json({ error: "House not found." });
      }

      purgeRuntimeStateForHouse(buildingId, houseNumber);
      await recordRoomAccountAuditEvent({
        buildingId,
        houseNumber,
        action: "room.removed",
        summary: `House ${houseNumber} removed from ${updated.building.name}.`,
        actor: actorFromLandlordContext(context),
        metadata: {
          removedHouseNumber: updated.removedHouseNumber
        }
      });

      return res.status(200).json({
        data: {
          building: updated.building,
          removedHouseNumber: updated.removedHouseNumber
        },
        role: context.role
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes("tenancy")) {
        return res.status(409).json({ error: error.message });
      }
      return next(error);
    }
  };

  app.post(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/write-off-balances",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (context.role === "caretaker") {
          return res.status(403).json({
            error: "House manager accounts cannot clear house balances."
          });
        }

        if (!repositoryContext.prisma) {
          return res.status(503).json({
            error: "House balance write-off requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const houseNumberParam = req.params.houseNumber?.trim();
        if (!buildingId || !houseNumberParam) {
          return res
            .status(400)
            .json({ error: "Building id and house number are required." });
        }

        const building = await store.getBuilding(buildingId);
        if (!building) {
          return res.status(404).json({ error: "Building not found" });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(
          context,
          building.id
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const { houseNumber } = houseNumberQuerySchema.parse({
          houseNumber: houseNumberParam
        });
        const registeredHouseNumbers = new Set(
          (building.houseNumbers ?? []).map((item) => normalizeHouseNumber(item))
        );
        const visibleHouseNumbers = await listVisibleHouseNumbersForBuildings([building]);
        if (
          !registeredHouseNumbers.has(houseNumber) &&
          !visibleHouseNumbers.has(houseNumber)
        ) {
          return res.status(404).json({ error: "House not found" });
        }

        const activeTenancy = await repositoryContext.prisma.tenancy.findFirst({
          where: {
            buildingId: building.id,
            active: true,
            unit: {
              houseNumber
            }
          },
          select: {
            id: true,
            userId: true
          }
        });
        if (activeTenancy) {
          return res.status(409).json({
            error:
              "This house has an active resident. Use Clear Resident so the settlement is tied to that resident."
          });
        }

        const parsed = landlordWriteOffRoomBalanceSchema.parse(req.body ?? {});
        const summary = await buildEmptyRoomLossSettlementSummary(
          building.id,
          houseNumber
        );
        if (summary.totalOutstandingKsh <= 0) {
          return res.json({
            data: {
              summary,
              settlement: null,
              recordId: null
            }
          });
        }

        const actor = actorFromLandlordContext(context);
        const settlement = await settleRoomBalancesForResidentRemoval(
          building.id,
          houseNumber,
          "write_off",
          "Written off when empty house balance was cleared."
        );
        const record = await recordResidentMoveOutSettlement({
          summary,
          action: "write_off",
          reason: parsed.reason || "Empty house balance cleared",
          actor,
          settlement
        });

        await recordRoomAccountAuditEvent({
          buildingId: building.id,
          houseNumber,
          action: "room.balance.writeoff",
          summary: `KSh ${settlement.totalSettledKsh.toLocaleString("en-US")} in pending house balances written off for empty house ${houseNumber}.`,
          actor,
          metadata: {
            settlementRecordId: record?.id,
            reason: parsed.reason,
            rentKsh: settlement.rentSettledKsh,
            utilityKsh: settlement.utilitySettledKsh,
            roomChargesKsh: settlement.roomChargesSettledKsh,
            utilityBills: settlement.utilities.bills,
            roomChargeCount: settlement.roomChargeCount
          }
        });

        return res.json({
          data: {
            summary,
            settlement,
            recordId: record?.id
          }
        });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.delete(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber",
    handleLandlordRemoveHouse
  );

  app.post(
    "/api/landlord/buildings/:buildingId/houses/:houseNumber/remove",
    handleLandlordRemoveHouse
  );

  app.get(
    "/api/landlord/buildings/:buildingId/users/:userId/move-out-settlement",
    async (req, res, next) => {
      try {
        const context = await resolveLandlordAccessContext(req, res);
        if (!context) {
          return;
        }

        if (!userAccountService || !repositoryContext.prisma) {
          return res.status(503).json({
            error: "Move-out settlement requires database connection."
          });
        }

        const buildingId = req.params.buildingId?.trim();
        const userId = req.params.userId?.trim();
        if (!buildingId || !userId) {
          return res.status(400).json({ error: "Building id and user id are required." });
        }

        const hasAccess = await canManageBuildingFromLandlordContext(context, buildingId);
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }

        const data = await buildResidentMoveOutSettlementSummary(buildingId, userId);
        return res.json({ data, role: context.role });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to load move-out settlement.";
        if (message === "TENANCY_NOT_FOUND") {
          return res.status(404).json({
            error: "Resident is not active in this building."
          });
        }
        return next(error);
      }
    }
  );

  const handleLandlordRemoveResident = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const context = await resolveLandlordAccessContext(req, res);
      if (!context) {
        return;
      }

      if (!userAccountService || !repositoryContext.prisma) {
        return res.status(503).json({
          error: "Clearing a resident requires database connection."
        });
      }

      const actorSession = context.userSession ?? {
        role: context.role as UserRole,
        userId: context.userId
      };

      if (!userAccountService) {
        return res.status(503).json({
          error: "User account service unavailable. Database connection is required."
        });
      }

      const buildingId = req.params.buildingId?.trim();
      const userId = req.params.userId?.trim();
      if (!buildingId || !userId) {
        return res.status(400).json({ error: "Building id and user id are required." });
      }

      const parsed = landlordRemoveBuildingUserSchema.parse(req.body ?? {});
      if (parsed.confirmUserId && parsed.confirmUserId.trim() !== userId) {
        return res.status(400).json({
          error: "Confirmation user id does not match the selected resident."
        });
      }

      try {
        const visibleBuildingIds = await listVisibleBuildingIdsForLandlordContext(context);
        if (visibleBuildingIds && !visibleBuildingIds.has(buildingId)) {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (context.role === "caretaker" && parsed.settlementAction === "write_off") {
          return res.status(403).json({
            error:
              "House manager accounts cannot write off resident balances. Transfer the balance to resident debt or keep the resident active until paid."
          });
        }

        const settlementSummary = await buildResidentMoveOutSettlementSummary(
          buildingId,
          userId
        );
        if (
          typeof parsed.confirmedOutstandingKsh === "number" &&
          parsed.confirmedOutstandingKsh !== settlementSummary.totalOutstandingKsh
        ) {
          return res.status(409).json({
            error:
              "The move-out balance changed while you were reviewing it. Refresh the settlement and try again.",
            data: settlementSummary
          });
        }

        if (
          parsed.settlementAction === "collect_before_move_out" &&
          settlementSummary.totalOutstandingKsh > 0
        ) {
          return res.status(409).json({
            error:
              "Collect the outstanding balance before clearing this resident, or choose write-off/transfer debt.",
            data: settlementSummary
          });
        }

        const data = await userAccountService.removeResidentFromBuilding(actorSession, {
          buildingId,
          userId,
          note: parsed.note,
          actorRole: context.role as UserRole | "caretaker",
          visibleBuildingIds
        });
        const actor = actorFromLandlordContext(context);
        const autoPausedBillingHold = await ensureAutoRoomBillingPause({
          buildingId,
          houseNumber: settlementSummary.houseNumber,
          actor,
          startMonth: billingMonthFromDate(new Date(data.removedAt)),
          endMonth: AUTO_ROOM_BILLING_HOLD_END_MONTH,
          reason: "Auto-paused because the house is vacant after resident move-out."
        });
        const depositApplication = {
          tenancyId: settlementSummary.tenancyId,
          residentUserId: settlementSummary.resident?.id,
          residentName: settlementSummary.resident?.fullName,
          depositAppliedToRentKsh: settlementSummary.depositAppliedToRentKsh,
          depositAppliedToUtilityKsh: settlementSummary.depositAppliedToUtilityKsh,
          depositAppliedToRoomChargesKsh:
            settlementSummary.depositAppliedToRoomChargesKsh,
          depositRefundKsh: settlementSummary.depositRefundKsh
        };
        const shouldSettleRoomBalances =
          parsed.settlementAction === "write_off" ||
          parsed.settlementAction === "transfer_to_resident_debt" ||
          Math.max(0, Number(settlementSummary.depositAppliedKsh ?? 0)) > 0;
        const billingSettlement =
          shouldSettleRoomBalances
            ? await settleRoomBalancesForResidentRemoval(
                buildingId,
                data.houseNumber,
                parsed.settlementAction === "transfer_to_resident_debt"
                  ? "transfer_to_resident_debt"
                  : "write_off",
                parsed.settlementAction === "collect_before_move_out"
                  ? "Settled by security deposit when resident was removed."
                  : undefined,
                depositApplication
              )
            : {
                action: parsed.settlementAction,
                rentWrittenOffKsh: 0,
                utilityWrittenOffKsh: 0,
                roomChargesWrittenOffKsh: 0,
                rentSettledKsh: 0,
                utilitySettledKsh: 0,
                roomChargesSettledKsh: 0,
                totalWrittenOffKsh: 0,
                totalSettledKsh: 0,
                depositAppliedKsh: 0,
                depositAppliedToRentKsh: 0,
                depositAppliedToUtilityKsh: 0,
                depositAppliedToRoomChargesKsh: 0,
                depositRefundKsh: Math.max(
                  0,
                  Number(settlementSummary.depositRefundKsh ?? 0)
                ),
                totalClearedKsh: 0,
                rent: null,
                utilities: { totalWrittenOffKsh: 0, bills: [] },
                roomChargeCount: 0
              };
        const settlementRecord =
          parsed.settlementAction === "write_off" ||
          parsed.settlementAction === "transfer_to_resident_debt" ||
          Math.max(0, Number(settlementSummary.depositAppliedKsh ?? 0)) > 0 ||
          Math.max(0, Number(settlementSummary.depositRefundKsh ?? 0)) > 0
            ? await recordResidentMoveOutSettlement({
                summary: settlementSummary,
                action: parsed.settlementAction,
                reason: parsed.settlementReason || parsed.note,
                actor,
                settlement: billingSettlement as Awaited<
                  ReturnType<typeof settleRoomBalancesForResidentRemoval>
                >
              })
            : null;

        if (
          Math.max(0, Number(billingSettlement.depositAppliedKsh ?? 0)) > 0 ||
          Math.max(0, Number(settlementSummary.depositRefundKsh ?? 0)) > 0
        ) {
          await recordRoomAccountAuditEvent({
            buildingId,
            houseNumber: data.houseNumber,
            tenancyId: data.tenancyId,
            action: "deposit.settlement.recorded",
            summary: `Security deposit settled for ${data.user.fullName}: KSh ${Math.max(
              0,
              Number(billingSettlement.depositAppliedKsh ?? 0)
            ).toLocaleString("en-US")} applied, KSh ${Math.max(
              0,
              Number(settlementSummary.depositRefundKsh ?? 0)
            ).toLocaleString("en-US")} refund due.`,
            actor,
            metadata: {
              removedUserId: data.user.id,
              settlementRecordId: settlementRecord?.id,
              depositKsh: settlementSummary.depositKsh,
              depositAppliedKsh: billingSettlement.depositAppliedKsh,
              depositAppliedToRentKsh: billingSettlement.depositAppliedToRentKsh,
              depositAppliedToUtilityKsh:
                billingSettlement.depositAppliedToUtilityKsh,
              depositAppliedToRoomChargesKsh:
                billingSettlement.depositAppliedToRoomChargesKsh,
              depositRefundKsh: settlementSummary.depositRefundKsh
            }
          });
        }

        if (billingSettlement.totalSettledKsh > 0) {
          const transferred = parsed.settlementAction === "transfer_to_resident_debt";
          await recordRoomAccountAuditEvent({
            buildingId,
            houseNumber: data.houseNumber,
            tenancyId: data.tenancyId,
            action: transferred
              ? "resident.debt.transferred"
              : "resident.balance.writeoff",
            summary: transferred
              ? `KSh ${billingSettlement.totalSettledKsh.toLocaleString("en-US")} moved to resident debt when ${data.user.fullName} was removed.`
              : `KSh ${billingSettlement.totalSettledKsh.toLocaleString("en-US")} in pending house balances written off when ${data.user.fullName} was removed.`,
            actor,
            metadata: {
              removedUserId: data.user.id,
              settlementAction: parsed.settlementAction,
              settlementReason: parsed.settlementReason,
              settlementRecordId: settlementRecord?.id,
              rentKsh: billingSettlement.rentSettledKsh,
              utilityKsh: billingSettlement.utilitySettledKsh,
              roomChargesKsh: billingSettlement.roomChargesSettledKsh,
              depositAppliedKsh: billingSettlement.depositAppliedKsh,
              depositRefundKsh: settlementSummary.depositRefundKsh,
              utilityBills: billingSettlement.utilities.bills,
              roomChargeCount: billingSettlement.roomChargeCount
            }
          });
        }
        await recordRoomAccountAuditEvent({
          buildingId,
          houseNumber: data.houseNumber,
          tenancyId: data.tenancyId,
          action: "resident.removed",
          summary: `${data.user.fullName} removed from house ${data.houseNumber}.`,
          actor,
          metadata: {
            removedUserId: data.user.id,
            residentPhone: data.user.phone,
            note: data.note,
            settlementAction: parsed.settlementAction,
            settlementReason: parsed.settlementReason,
            removedAt: data.removedAt,
            billingSettlement,
            autoPausedBillingHoldId: autoPausedBillingHold?.id
          }
        });
        await enqueueOwnerNotificationForManagementAction(context, {
          title: "Resident Cleared",
          message: `${actor.name || "House manager"} cleared ${data.user.fullName} from ${data.building.name} house ${data.houseNumber}. Settlement: ${parsed.settlementAction.replace(/_/g, " ")}.`,
          level:
            billingSettlement.totalSettledKsh > 0 ||
            Math.max(0, Number(settlementSummary.depositRefundKsh ?? 0)) > 0 ||
            parsed.settlementAction === "collect_before_move_out"
              ? "warning"
              : "info",
          action: "resident.removed",
          buildingId,
          buildingName: data.building.name,
          houseNumber: data.houseNumber,
          dedupeKey: `manager-resident-removed-${data.tenancyId}-${data.removedAt}`,
          metadata: {
            removedUserId: data.user.id,
            residentPhone: data.user.phone,
            settlementAction: parsed.settlementAction,
            settlementReason: parsed.settlementReason,
            settlementRecordId: settlementRecord?.id,
            totalSettledKsh: billingSettlement.totalSettledKsh,
            depositAppliedKsh: billingSettlement.depositAppliedKsh,
            depositRefundKsh: settlementSummary.depositRefundKsh,
            removedAt: data.removedAt,
            autoPausedBillingHoldId: autoPausedBillingHold?.id
          }
        });
        // Last text: they're clear (or what's still owed), and goodbye. Goes to
        // the tenant and any parent number; a roommate may still live there.
        let goodbyeSms: "sent" | "failed" | "skipped" = "skipped";
        if (
          parsed.sendGoodbye !== false &&
          smsNotificationService.isEnabled() &&
          !smsHeldForBuilding(buildingId)
        ) {
          const agreement = repositoryContext.prisma && data.tenancyId
            ? await repositoryContext.prisma.tenantAgreement.findUnique({
                where: { tenancyId: data.tenancyId },
                select: { messageRecipientPhones: true }
              })
            : null;
          const phones = [...new Set([
            normalizeKenyaPhone(data.user.phone ?? ""),
            ...agreementPhones(agreement?.messageRecipientPhones)
          ].filter(Boolean))];
          const owedKsh =
            parsed.settlementAction === "transfer_to_resident_debt"
              ? Math.max(0, Number(billingSettlement.totalSettledKsh ?? 0))
              : 0;
          const body = `${data.building.name.slice(0, 60)} ${formatMoveOutGoodbye({
            houseNumber: data.houseNumber,
            owedKsh,
            depositRefundKsh: Math.max(0, Number(settlementSummary.depositRefundKsh ?? 0))
          })}`;
          for (const [index, phone] of phones.entries()) {
            const tag = `move-out-goodbye-${data.tenancyId}-${index + 1}`;
            const record = {
              provider: smsNotificationService.getProvider(),
              source: "system" as const,
              category: "move_out_goodbye",
              recipientKind: "room" as const,
              recipientUserId: data.user.id,
              recipientName: data.user.fullName,
              recipientPhone: phone,
              buildingId,
              buildingName: data.building.name,
              houseNumber: data.houseNumber,
              title: "Moved out",
              body,
              tag
            };
            try {
              await smsNotificationService.send({ to: phone, message: body, tag });
              outboundMessageService.record({ ...record, status: "sent" });
              goodbyeSms = "sent";
            } catch (error) {
              outboundMessageService.record({
                ...record,
                status: "failed",
                error: error instanceof Error ? error.message : "SMS delivery failed."
              });
              if (goodbyeSms !== "sent") goodbyeSms = "failed";
            }
          }
        }

        return res.json({
          data: {
            ...data,
            goodbyeSms,
            settlement: {
              action: parsed.settlementAction,
              reason: parsed.settlementReason,
              summary: settlementSummary,
              recordId: settlementRecord?.id,
              result: billingSettlement
            },
            billingHold: autoPausedBillingHold,
            billingWriteOff:
              parsed.settlementAction === "write_off" ? billingSettlement : undefined
          }
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to remove resident from this building";
        if (message === "BUILDING_NOT_FOUND") {
          return res.status(404).json({ error: "Building not found" });
        }
        if (message === "BUILDING_ACCESS_DENIED") {
          return res.status(403).json({ error: "Building access denied" });
        }
        if (message === "TENANCY_NOT_FOUND") {
          return res.status(404).json({
            error: "Resident is not active in this building."
          });
        }
        if (message === "TARGET_USER_NOT_RESIDENT") {
          return res.status(409).json({
            error: "Only active resident accounts can be removed by landlord."
          });
        }
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  };

  // ---- Move a tenant to another house (services/tenantMove.ts) ----
  const rentFiguresForHouse = (buildingId: string, houseNumber: string) => {
    const month = billingMonthFromDate(new Date());
    const rent = rentLedgerService.getRentDue(buildingId, houseNumber);
    if (!rent) return { rent: null, month, figures: null, owedNowKsh: 0 };
    const figures = rentMonthFigures({
      month,
      monthlyRentKsh: rent.monthlyRentKsh,
      balanceKsh: rent.balanceKsh,
      cycleMonth: rent.currentBillingMonth,
      cycleDueDate: rent.dueDate,
      schedulePolicy: rentSchedulePolicyFor(buildingId, houseNumber),
      isBilled: (billingMonth) => !isRoomBillingHeld({ buildingId, houseNumber, kind: "rent", billingMonth }),
      latePenaltyCharges: rent.latePenaltyCharges
    });
    return { rent, month, figures, owedNowKsh: figures.dueKsh + figures.penaltyDueKsh + figures.earlierDueKsh };
  };

  const resolveMoveContext = async (req: express.Request, res: express.Response) => {
    const context = await resolveLandlordAccessContext(req, res);
    if (!context) return null;
    if (context.role === "caretaker") {
      res.status(403).json({ error: "Only the owner can move a tenant." });
      return null;
    }
    if (!repositoryContext.prisma) {
      res.status(503).json({ error: "Moving a tenant needs the database." });
      return null;
    }
    const building = await store.getBuilding(normalizeBuildingId(String(req.params.buildingId ?? "")));
    if (!building) {
      res.status(404).json({ error: "Building not found." });
      return null;
    }
    if (!(await canManageBuildingFromLandlordContext(context, building.id))) {
      res.status(403).json({ error: "Building access denied" });
      return null;
    }
    const fromHouse = normalizeHouseNumber(String(req.params.houseNumber ?? ""));
    const tenancy = await repositoryContext.prisma.tenancy.findFirst({
      where: { buildingId: building.id, active: true, unit: { houseNumber: fromHouse } },
      include: { unit: true, user: true, agreement: true }
    });
    if (!tenancy) {
      res.status(404).json({ error: `Nobody is registered in house ${fromHouse}.` });
      return null;
    }
    return { context, building, fromHouse, tenancy, actor: actorFromLandlordContext(context) };
  };

  app.get("/api/landlord/buildings/:buildingId/houses/:houseNumber/move-options", async (req, res, next) => {
    try {
      const resolved = await resolveMoveContext(req, res);
      if (!resolved) return;
      const { building, fromHouse, tenancy } = resolved;
      await refreshRoomBillingHoldCache();
      const from = await buildEmptyRoomLossSettlementSummary(building.id, fromHouse);
      const rent = rentFiguresForHouse(building.id, fromHouse);
      const rows = await buildLandlordUtilityRegistryRows(building.id, building.houseNumbers ?? []);
      return res.json({
        data: {
          houseNumber: fromHouse,
          tenantName: tenancy.user.fullName,
          tenantPhone: tenancy.user.phone,
          rentOwedNowKsh: rent.owedNowKsh,
          rentNotYetDueKsh: Math.max(0, Number(rent.rent?.balanceKsh ?? 0) - rent.owedNowKsh),
          utilitiesOwedKsh: from.utilityOutstandingKsh,
          chargesOwedKsh: from.roomChargesOutstandingKsh,
          depositKsh: tenancy.agreement?.depositKsh ?? null,
          depositPaidKsh: tenancy.agreement?.depositPaidKsh ?? 0,
          monthlyRentKsh: tenancy.agreement?.monthlyRentKsh ?? null,
          paymentDueDay: tenancy.agreement?.paymentDueDay ?? null,
          houses: rows
            .filter((row) => normalizeHouseNumber(row.houseNumber) !== fromHouse)
            .map((row) => ({
              houseNumber: row.houseNumber,
              occupiedBy: row.hasActiveResident ? row.residentName || "a tenant" : null,
              monthlyRentKsh: row.configuredMonthlyRentKsh ?? null,
              paymentDueDay: row.configuredPaymentDueDay ?? null,
              openBalanceKsh: Math.max(0, Number(row.roomBalanceKsh ?? 0) - Number(row.rentNotYetDueKsh ?? 0)),
              notBilled: row.billing?.rent.billed === false ? row.billing.rent.reason || "Not billed" : null
            }))
        }
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/api/landlord/buildings/:buildingId/houses/:houseNumber/move", async (req, res, next) => {
    try {
      const resolved = await resolveMoveContext(req, res);
      if (!resolved) return;
      const { building, fromHouse, tenancy, actor } = resolved;
      const prisma = repositoryContext.prisma!;
      const body = req.body ?? {};
      const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) =>
        (allowed as readonly unknown[]).includes(value) ? (value as T) : fallback;
      const options: MoveOptions = {
        targetHouseNumber: normalizeHouseNumber(String(body.targetHouseNumber ?? "")),
        rentOwed: oneOf(body.rentOwed, ["move", "stay", "write_off"] as const, "move"),
        utilitiesOwed: oneOf(body.utilitiesOwed, ["move", "stay", "write_off"] as const, "move"),
        deposit: oneOf(body.deposit, ["carry", "same", "refund_new", "keep_new"] as const, "carry"),
        newDepositKsh: body.newDepositKsh == null || body.newDepositKsh === "" ? null : Math.round(Number(body.newDepositKsh)),
        newRentKsh: Math.round(Number(body.newRentKsh)),
        newDueDay: Math.round(Number(body.newDueDay)),
        firstRent: oneOf(body.firstRent, ["this_month", "next_month"] as const, "this_month"),
        oldHouseAfter: oneOf(body.oldHouseAfter, ["vacant", "keep_billing"] as const, "vacant"),
        endTargetTenancy: body.endTargetTenancy === true,
        targetBalance: body.targetBalance === "keep" || body.targetBalance === "write_off" ? body.targetBalance : undefined,
        tenantName: String(body.tenantName ?? "").trim().slice(0, 120) || undefined
      };
      const problem = validateMoveOptions(options, fromHouse);
      if (problem) return res.status(400).json({ error: problem });
      const target = options.targetHouseNumber;
      const targetUnit = await prisma.houseUnit.findFirst({
        where: { buildingId: building.id, houseNumber: target, isActive: true }
      });
      if (!targetUnit) return res.status(404).json({ error: `House ${target} isn't set up in ${building.name}.` });

      const targetTenancy = await prisma.tenancy.findFirst({
        where: { buildingId: building.id, active: true, unitId: targetUnit.id },
        include: { user: true }
      });
      if (targetTenancy && !options.endTargetTenancy) {
        return res.status(409).json({
          code: "TARGET_OCCUPIED",
          error: `${targetTenancy.user.fullName} is still registered in house ${target}. Confirm they have left.`
        });
      }
      await refreshRoomBillingHoldCache(true);
      const targetSummary = await buildEmptyRoomLossSettlementSummary(building.id, target);
      const targetRentNow = rentFiguresForHouse(building.id, target);
      const targetOwedNowKsh = targetRentNow.owedNowKsh + targetSummary.utilityOutstandingKsh + targetSummary.roomChargesOutstandingKsh;
      if (targetOwedNowKsh > 0 && !options.targetBalance) {
        return res.status(409).json({
          code: "TARGET_HAS_BALANCE",
          error: `House ${target} still owes KSh ${targetOwedNowKsh.toLocaleString("en-US")}. Keep it for the tenant moving in, or write it off.`,
          balance: { rentKsh: targetRentNow.owedNowKsh, utilitiesKsh: targetSummary.utilityOutstandingKsh, chargesKsh: targetSummary.roomChargesOutstandingKsh }
        });
      }

      const now = new Date();
      const month = billingMonthFromDate(now);
      const fromRent = rentFiguresForHouse(building.id, fromHouse);
      const plan = oldHouseRentAfterMove({
        balanceKsh: Number(fromRent.rent?.balanceKsh ?? 0),
        owedNowKsh: fromRent.owedNowKsh,
        rentOwed: options.rentOwed,
        oldHouseAfter: options.oldHouseAfter
      });
      const agreement = tenancy.agreement;
      const deposit = depositAfterMove({
        choice: options.deposit,
        depositKsh: agreement?.depositKsh ?? null,
        depositPaidKsh: Number(agreement?.depositPaidKsh ?? 0),
        newDepositKsh: options.newDepositKsh
      });
      const tenantName = options.tenantName || tenancy.user.fullName;

      // 1. People: the new house's old record ends, the tenancy moves, terms follow.
      await prisma.$transaction(async (tx) => {
        if (targetTenancy) {
          await tx.tenancy.update({ where: { id: targetTenancy.id }, data: { active: false, endedAt: now } });
          await tx.userSession.updateMany({ where: { residentTenancyId: targetTenancy.id, revokedAt: null }, data: { revokedAt: now } });
        }
        await tx.tenancy.update({ where: { id: tenancy.id }, data: { unitId: targetUnit.id } });
        if (agreement) {
          await tx.tenantAgreement.update({
            where: { id: agreement.id },
            data: {
              houseNumber: target,
              monthlyRentKsh: options.newRentKsh,
              paymentDueDay: options.newDueDay,
              depositKsh: deposit.depositKsh,
              depositPaidKsh: deposit.depositPaidKsh
            }
          });
        }
        if (options.tenantName && options.tenantName !== tenancy.user.fullName) {
          await tx.housingUser.update({ where: { id: tenancy.userId }, data: { fullName: options.tenantName } });
        }
        await tx.roomRentDefault.upsert({
          where: { buildingId_houseNumber: { buildingId: building.id, houseNumber: target } },
          update: { monthlyRentKsh: options.newRentKsh, paymentDueDay: options.newDueDay, active: true },
          create: { buildingId: building.id, houseNumber: target, monthlyRentKsh: options.newRentKsh, paymentDueDay: options.newDueDay, active: true }
        });
      });

      // 2. The new house's balance from before: kept or written off.
      if (targetOwedNowKsh > 0 && options.targetBalance === "write_off") {
        await settleRoomBalancesForResidentRemoval(building.id, target, "write_off", `Written off when the tenant of house ${fromHouse} moved in.`);
      }

      // 3. Utilities and house charges owed at the old house.
      let utilitiesMovedKsh = 0;
      let utilitiesWrittenOffKsh = 0;
      if (options.utilitiesOwed !== "stay") {
        const written = utilityBillingService.writeOffHouseBalances(
          building.id,
          fromHouse,
          options.utilitiesOwed === "move" ? `Moved to house ${target} with the tenant.` : "Written off when the tenant moved."
        );
        const amount = Math.max(0, Math.round(Number(written.totalWrittenOffKsh ?? 0)));
        if (options.utilitiesOwed === "move") utilitiesMovedKsh = amount;
        else utilitiesWrittenOffKsh = amount;
        for (const [id, item] of buildingExpenditures.entries()) {
          if (item.buildingId !== building.id || normalizeHouseNumber(item.houseNumber ?? "") !== fromHouse || !item.chargeableToResident) continue;
          const amountKsh = Math.max(0, Math.round(Number(item.amountKsh ?? 0)));
          if (options.utilitiesOwed === "move") {
            buildingExpenditures.set(id, { ...item, houseNumber: target });
            utilitiesMovedKsh += amountKsh;
          } else {
            buildingExpenditures.set(id, { ...item, chargeableToResident: false, note: [item.note, "Written off when the tenant moved."].filter(Boolean).join(" ") });
            utilitiesWrittenOffKsh += amountKsh;
          }
        }
        if (amount > 0 && options.utilitiesOwed === "move") {
          utilityBillingService.addBillCharge({
            utilityType: "water",
            buildingId: building.id,
            houseNumber: target,
            billingMonth: month,
            amountKsh: amount,
            dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            note: `Moved from house ${fromHouse}`
          });
        }
        await persistUtilityBillingStateNow();
        persistBuildingExpenditureState();
      }

      // 4. Rent: the old house keeps what the choices leave it.
      if (fromRent.rent) {
        rentLedgerService.upsertRentDue(building.id, fromHouse, {
          monthlyRentKsh: fromRent.rent.monthlyRentKsh,
          balanceKsh: plan.newBalanceKsh,
          dueDate: fromRent.rent.dueDate,
          note: `Tenant moved to house ${target}.`
        });
      }

      // 5. Rent at the new house: its own month, plus anything that moved.
      await cancelAutoRoomBillingHolds({ buildingId: building.id, houseNumber: target, actor, reason: `${tenantName} moved in from house ${fromHouse}.` });
      await refreshRoomBillingHoldCache(true);
      const targetRent = rentLedgerService.getRentDue(building.id, target);
      const keepTarget = options.targetBalance !== "write_off";
      const targetFigures = keepTarget ? rentFiguresForHouse(building.id, target).figures : null;
      const cycleMonth = targetRent ? targetRent.currentBillingMonth : month;
      const dueDate = targetRent
        ? withDueDay(targetRent.dueDate, options.newDueDay)
        : `${month}-${String(options.newDueDay).padStart(2, "0")}T00:00:00.000Z`;
      const targetBalanceKsh = balanceForRentMonth({
        month,
        monthlyRentKsh: options.newRentKsh,
        cycleMonth,
        isBilled: (billingMonth) => !isRoomBillingHeld({ buildingId: building.id, houseNumber: target, kind: "rent", billingMonth }),
        paidKsh: targetPaidThisMonth({
          firstRent: options.firstRent,
          newRentKsh: options.newRentKsh,
          keepTargetBalance: keepTarget && Boolean(targetRent),
          targetPaidThisMonthKsh: targetFigures?.paidKsh ?? 0
        }),
        earlierDueKsh: (keepTarget ? (targetFigures?.earlierDueKsh ?? 0) + (targetFigures?.penaltyDueKsh ?? 0) : 0) + plan.movedKsh
      });
      rentLedgerService.upsertRentDue(building.id, target, {
        monthlyRentKsh: options.newRentKsh,
        balanceKsh: targetBalanceKsh,
        dueDate,
        note: `${tenantName} moved in from house ${fromHouse}.`
      });
      await persistRentLedgerStateNow();

      // A deposit left with a house that keeps being billed is held for its
      // next tenant and applied when they are added.
      if (options.deposit === "keep_new" && options.oldHouseAfter === "keep_billing" && agreement && (Number(agreement.depositKsh) > 0 || Number(agreement.depositPaidKsh) > 0)) {
        await saveHeldDeposit(building.id, fromHouse, {
          depositKsh: agreement.depositKsh ?? null,
          depositPaidKsh: Number(agreement.depositPaidKsh ?? 0),
          fromTenantName: tenantName,
          heldAt: now.toISOString()
        });
      }

      // 6. The old house afterwards.
      if (options.oldHouseAfter === "vacant") {
        await ensureAutoRoomBillingPause({
          buildingId: building.id,
          houseNumber: fromHouse,
          actor,
          startMonth: shiftMonth(month, 1),
          endMonth: AUTO_ROOM_BILLING_HOLD_END_MONTH,
          reason: "Auto-paused because the house is vacant after resident move-out."
        });
      }
      await syncDerivedBuildingConfigurationState();

      const fmt = (value: number) => `KSh ${Math.round(value).toLocaleString("en-US")}`;
      const rentLine = options.rentOwed === "move"
        ? `rent owed ${fmt(plan.movedKsh)} moved with them`
        : options.rentOwed === "write_off" ? `rent owed ${fmt(plan.writtenOffKsh)} written off` : `rent owed ${fmt(fromRent.owedNowKsh)} stays with house ${fromHouse}`;
      const utilityLine = options.utilitiesOwed === "move"
        ? `utilities and charges ${fmt(utilitiesMovedKsh)} moved`
        : options.utilitiesOwed === "write_off" ? `utilities and charges ${fmt(utilitiesWrittenOffKsh)} written off` : "utilities and charges stay";
      const metadata = { options, plan, deposit, utilitiesMovedKsh, utilitiesWrittenOffKsh, targetBalanceKsh, endedTenancyId: targetTenancy?.id ?? null };
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber: fromHouse,
        tenancyId: tenancy.id,
        action: "resident.moved_out_to_house",
        summary: `${tenantName} moved to house ${target}: ${rentLine}; ${utilityLine}. House ${fromHouse} ${options.oldHouseAfter === "vacant" ? "is now vacant (billing paused from next month)" : "keeps being billed"}.`,
        actor,
        metadata
      });
      if (targetTenancy) {
        await recordRoomAccountAuditEvent({
          buildingId: building.id,
          houseNumber: target,
          tenancyId: targetTenancy.id,
          action: "resident.record_ended",
          summary: `${targetTenancy.user.fullName}'s record ended (no longer lives here); nothing written off.`,
          actor
        });
      }
      await recordRoomAccountAuditEvent({
        buildingId: building.id,
        houseNumber: target,
        tenancyId: tenancy.id,
        action: "resident.moved_in_from_house",
        summary: `${tenantName} moved in from house ${fromHouse}. Rent ${fmt(options.newRentKsh)}, pays on day ${options.newDueDay}, first rent ${options.firstRent === "this_month" ? "this month" : "next month"}. ${deposit.summary}${targetOwedNowKsh > 0 ? ` House's earlier balance ${fmt(targetOwedNowKsh)} ${options.targetBalance === "write_off" ? "written off" : "kept"}.` : ""}`,
        actor,
        metadata
      });

      return res.json({
        data: {
          from: fromHouse,
          to: target,
          tenantName,
          oldHouseRentBalanceKsh: plan.newBalanceKsh,
          newHouseRentBalanceKsh: targetBalanceKsh,
          deposit
        },
        message: `${tenantName} is now in house ${target}.`
      });
    } catch (error) {
      return next(error);
    }
  });

  app.delete(
    "/api/landlord/buildings/:buildingId/users/:userId",
    handleLandlordRemoveResident
  );

  app.post(
    "/api/landlord/buildings/:buildingId/users/:userId/remove",
    handleLandlordRemoveResident
  );

  app.post("/api/buildings/:buildingId/incidents", async (req, res, next) => {
    try {
      const userSession = await resolveOptionalUserSession(req);
      const legacyLandlordSession = adminAuthService.getSession(readAdminSessionToken(req));
      const hasLegacyLandlord = legacyLandlordSession
        ? adminAuthService.hasRole(legacyLandlordSession, "landlord")
        : false;

      if (!userSession && !hasLegacyLandlord) {
        return res.status(401).json({ error: "Authorization required" });
      }

      if (userSession && userAccountService) {
        const hasAccess = await userAccountService.canAccessBuilding(
          userSession,
          req.params.buildingId
        );
        if (!hasAccess) {
          return res.status(403).json({ error: "Building access denied" });
        }
      }

      if (rejectIfModuleOff(res, req.params.buildingId, "incidents")) return;
      const parsed = createIncidentSchema.parse(req.body);
      const incident = await store.addIncident(req.params.buildingId, parsed);

      if (!incident) {
        return res.status(404).json({ error: "Building not found" });
      }

      return res.status(201).json({ data: incident });
    } catch (error) {
      return next(error);
    }
  });

  app.patch(
    "/api/buildings/:buildingId/incidents/:incidentId/resolve",
    async (req, res, next) => {
      try {
        const userSession = await resolveOptionalUserSession(req);
        const legacyLandlordSession = adminAuthService.getSession(readAdminSessionToken(req));
        const hasLegacyLandlord = legacyLandlordSession
          ? adminAuthService.hasRole(legacyLandlordSession, "landlord")
          : false;

        if (!userSession && !hasLegacyLandlord) {
          return res.status(401).json({ error: "Authorization required" });
        }

        if (userSession) {
          if (!hasUserRoleAtLeast(userSession.role, "landlord")) {
            return res.status(403).json({ error: "Landlord or staff access required" });
          }
          if (userAccountService) {
            const hasAccess = await userAccountService.canAccessBuilding(
              userSession,
              req.params.buildingId
            );
            if (!hasAccess) {
              return res.status(403).json({ error: "Building access denied" });
            }
          }
        }

        const parsed = resolveIncidentSchema.parse(req.body);
        const incident = await store.resolveIncident(
          req.params.buildingId,
          req.params.incidentId,
          parsed
        );

        if (!incident) {
          return res
            .status(404)
            .json({ error: "Building or incident not found" });
        }

        return res.json({ data: incident });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.post(
    "/api/buildings/:buildingId/vacancy-snapshots",
    async (req, res, next) => {
      try {
        const userSession = await resolveOptionalUserSession(req);
        const legacyLandlordSession = adminAuthService.getSession(readAdminSessionToken(req));
        const hasLegacyLandlord = legacyLandlordSession
          ? adminAuthService.hasRole(legacyLandlordSession, "landlord")
          : false;

        if (!userSession && !hasLegacyLandlord) {
          return res.status(401).json({ error: "Authorization required" });
        }

        if (userSession) {
          if (!hasUserRoleAtLeast(userSession.role, "landlord")) {
            return res.status(403).json({ error: "Landlord or staff access required" });
          }
          if (userAccountService) {
            const hasAccess = await userAccountService.canAccessBuilding(
              userSession,
              req.params.buildingId
            );
            if (!hasAccess) {
              return res.status(403).json({ error: "Building access denied" });
            }
          }
        }

        const parsed = createVacancySnapshotSchema.parse(req.body);
        const snapshot = await store.addVacancySnapshot(
          req.params.buildingId,
          parsed
        );

        if (!snapshot) {
          return res.status(404).json({ error: "Building not found" });
        }

        return res.status(201).json({ data: snapshot });
      } catch (error) {
        return next(error);
      }
    }
  );

  app.use("/api", (req, res) =>
    res.status(404).json({
      error: "API route not found",
      path: req.path
    })
  );

  app.use(
    (
      error: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (error instanceof ZodError) {
        return res.status(400).json({
          error: "Validation failed",
          issues: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message
          }))
        });
      }

      if (error instanceof Error) {
        const maybeMessage = error.message || "Internal server error";
        if (maybeMessage.includes("Invalid ticket transition")) {
          return res.status(400).json({ error: maybeMessage });
        }
      }

      console.error(error);
      return res.status(500).json({ error: "Internal server error" });
    }
  );

  await loadLandlordSmsHolds().catch((error) => {
    console.error("Failed to load landlord SMS holds", error);
  });

  const server = app.listen(port, () => {
    console.log(
      `${BRAND_NAME} API running on port ${port} with ${repositoryContext.backend} storage`
    );
  });

  const METER_READING_REMINDER_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const runMeterReadingReminderSweep = async () => {
    try {
      const buildings = await store.listBuildings();
      for (const building of buildings) {
        await maybeEnqueueMeterReadingReminder(building);
      }
    } catch (error) {
      console.error("Meter reading reminder sweep failed", error);
    }
  };
  const meterReadingReminderTimer = setInterval(() => {
    void runMeterReadingReminderSweep();
  }, METER_READING_REMINDER_INTERVAL_MS);
  meterReadingReminderTimer.unref();
  setTimeout(() => {
    void runMeterReadingReminderSweep();
  }, 60_000).unref();

  const shutdown = async () => {
    clearInterval(meterReadingReminderTimer);
    await repositoryContext.close();
    server.close();
  };

  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
}

void bootstrap().catch((error) => {
  console.error(`Failed to start ${BRAND_NAME} API`, error);
  process.exit(1);
});
