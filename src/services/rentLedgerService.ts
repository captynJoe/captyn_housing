import { randomUUID } from "node:crypto";
import { formatDueNowSummary } from "./paymentReceipt.js";
import { rentMonthFigures, type RentBalanceSet } from "./rentMonth.js";
import {
  DEFAULT_RENT_SCHEDULE_POLICY,
  rentSchedule,
  rentStage,
  type RentSchedulePolicy
} from "./rentSchedule.js";
import type {
  RentMpesaCallbackInput,
  UpsertRentDueInput
} from "../validation/schemas.js";

type RentPaymentProvider = "mpesa" | "cash" | "bank" | "card" | "deposit_credit";
type RentPaymentSource = "manual" | "mpesa" | "settlement";
type CollectionDestination = "building_account" | "agent";

interface RecordRentPaymentInput {
  buildingId: string;
  houseNumber: string;
  amountKsh: number;
  depositAmountKsh?: number;
  rentAmountKsh?: number;
  provider: RentPaymentProvider;
  providerReference: string;
  phoneNumber?: string;
  paidAt?: string;
  billingMonth?: string;
  tenantUserId?: string;
  tenantName?: string;
  paymentProfileId?: string;
  paymentProfileName?: string;
  paymentAccountReference?: string;
  source?: RentPaymentSource;
  collectionDestination?: CollectionDestination;
  collectedByName?: string;
}

export const RENT_LEGACY_BUILDING_ID = "__LEGACY__";
const RENT_ROLLOVER_WINDOW_DAYS = 7;

export interface RentPaymentEvent {
  id: string;
  buildingId: string;
  houseNumber: string;
  billingMonth: string;
  tenantUserId?: string;
  tenantName?: string;
  provider: RentPaymentProvider;
  providerReference: string;
  amountKsh: number;
  depositAmountKsh?: number;
  rentAmountKsh?: number;
  phoneNumber?: string;
  paymentProfileId?: string;
  paymentProfileName?: string;
  paymentAccountReference?: string;
  paidAt: string;
  createdAt: string;
  source?: RentPaymentSource;
  collectionDestination?: CollectionDestination;
  collectedByName?: string;
}

interface ReminderState {
  d3CycleKey?: string;
  d1CycleKey?: string;
  dueCycleKey?: string;
  overdueWeekKey?: string;
  overdueDateKey?: string;
  lateFeeWarningCycleKey?: string;
}

export interface RentLatePenaltyPolicy {
  enabled: boolean;
  amountKsh: number;
  paymentWindowDays: number;
  graceDays: number;
}

export interface RentLatePenaltyCharge {
  id: string;
  billingMonth: string;
  amountKsh: number;
  dueDate: string;
  appliedAt: string;
  note?: string;
}

export interface RentLatePenaltyAppliedEvent {
  buildingId: string;
  houseNumber: string;
  charge: RentLatePenaltyCharge;
}

export interface RentOpeningArrears {
  amountKsh: number;
  asOfDate: string;
  note?: string;
  recordedAt: string;
}

export interface RentDueRecord {
  buildingId: string;
  houseNumber: string;
  monthlyRentKsh: number;
  balanceKsh: number;
  // Rent paid beyond what was owed. Used up by the next charges, and given
  // back if a payment is later moved to the deposit or unrecorded.
  creditKsh?: number;
  // When the balance last reached zero. Roommate shares count payments after it.
  clearedAt?: string;
  dueDate: string;
  note?: string;
  openingArrears?: RentOpeningArrears;
  updatedAt: string;
  payments: RentPaymentEvent[];
  latePenaltyCharges: RentLatePenaltyCharge[];
  // Balances set outright, newest last (see rentMonthAtClose).
  balanceSets?: RentBalanceSet[];
  reminderState: ReminderState;
}

export interface RentDueSnapshot extends Omit<RentDueRecord, "reminderState"> {
  status: "clear" | "due_soon" | "overdue";
  paymentStatus: "paid" | "partial" | "not_paid";
  currentBillingMonth: string;
  paidAmountKsh: number;
  currentMonthPaidKsh: number;
  currentMonthOutstandingKsh: number;
  arrearsKsh: number;
  totalPaidKsh: number;
  currentMonthLatePenaltyKsh: number;
  totalLatePenaltyKsh: number;
  graceDays: number;
  overdueStartsAt: string;
  daysToOverdue: number;
  daysToDue: number;
}

export interface RentReminderNotification {
  buildingId: string;
  houseNumber: string;
  title: string;
  message: string;
  level: "info" | "warning";
  createdAt: string;
  dedupeKey: string;
}

export interface RentDueNowBreakdown {
  currentMonthRentDueKsh: number;
  lateFeeDueKsh: number;
  earlierArrearsKsh: number;
  amountDueNowKsh: number;
  notYetDueKsh: number;
  isOverdue: boolean;
}

export function formatRentPaymentReceipt(input: {
  provider: string;
  amountKsh: number;
  rentAmountKsh: number;
  depositAmountKsh?: number;
  rentDueNowKsh: number;
  // Left out when the building doesn't bill utilities.
  utilitiesDueKsh?: number | null;
  // Which months are cleared and still owed; replaces the due line when given.
  statusLine?: string;
  depositBalanceKsh?: number;
}): string {
  const money = (value: number) => Math.max(0, Math.round(Number(value) || 0)).toLocaleString("en-US");
  const depositAmountKsh = Math.max(0, Math.round(Number(input.depositAmountKsh ?? 0)));
  const amountKsh = Math.max(0, Math.round(Number(input.amountKsh) || 0));
  const rentAmountKsh = Math.max(0, Math.round(Number(input.rentAmountKsh) || 0));
  const split = depositAmountKsh === 0 && rentAmountKsh === amountKsh
    ? " for rent"
    : ` (rent KSh ${money(rentAmountKsh)}, deposit KSh ${money(depositAmountKsh)})`;
  const depositBalance = input.depositBalanceKsh == null
    ? ""
    : ` Deposit balance KSh ${money(input.depositBalanceKsh)}.`;
  const due = input.statusLine ?? formatDueNowSummary({
    rentDueKsh: input.rentDueNowKsh,
    utilitiesDueKsh: input.utilitiesDueKsh ?? null
  });
  return `${input.provider} received KSh ${money(amountKsh)}${split}. ${due}${depositBalance}`;
}

export interface RecordMpesaPaymentResult {
  event: RentPaymentEvent;
  applied: boolean;
  snapshot: RentDueSnapshot | null;
  created?: boolean;
}

interface ReferenceIndexEntry {
  event: RentPaymentEvent;
  applied: boolean;
}

interface ListRentPaymentsOptions {
  buildingId?: string;
  houseNumber?: string;
}

interface UnrecordRentPaymentInput {
  buildingId: string;
  houseNumber: string;
  paymentId: string;
}

interface ReplaceManualRentPaymentInput {
  buildingId: string;
  houseNumber: string;
  paymentId: string;
  amountKsh: number;
  depositAmountKsh?: number;
  provider: RentPaymentProvider;
  providerReference: string;
  phoneNumber?: string;
  paidAt?: string;
  billingMonth?: string;
  tenantUserId?: string;
  tenantName?: string;
  paymentProfileId?: string;
  paymentProfileName?: string;
  paymentAccountReference?: string;
}

export interface RentBillingHoldCheck {
  buildingId: string;
  houseNumber: string;
  billingMonth: string;
  dueDate: string;
}

type RentBillingHoldPredicate = (input: RentBillingHoldCheck) => boolean;
type RentLatePenaltyPolicyResolver = (
  buildingId: string,
  houseNumber: string
) => RentLatePenaltyPolicy | null | undefined;

export interface UnrecordRentPaymentResult {
  event: RentPaymentEvent;
  applied: boolean;
  snapshot: RentDueSnapshot | null;
}

export interface ReplaceManualRentPaymentResult {
  previousEvent: RentPaymentEvent;
  event: RentPaymentEvent;
  applied: boolean;
  snapshot: RentDueSnapshot | null;
}

export interface WriteOffRentBalanceResult {
  buildingId: string;
  houseNumber: string;
  previousBalanceKsh: number;
  snapshot: RentDueSnapshot;
}

export interface RentLedgerPersistedState {
  records: RentDueRecord[];
  pendingPayments: RentPaymentEvent[];
  // When balanceSets started being kept. A balance set before this left no
  // trace on the record.
  balanceSetsSince?: string;
}

const MAX_BALANCE_SETS = 36;

function pushBalanceSet(record: RentDueRecord, previous: RentDueRecord, at: string): void {
  const previousNetKsh =
    Math.max(0, Math.round(Number(previous.balanceKsh ?? 0))) -
    Math.max(0, Math.round(Number(previous.creditKsh ?? 0)));
  const netKsh =
    Math.max(0, Math.round(Number(record.balanceKsh ?? 0))) -
    Math.max(0, Math.round(Number(record.creditKsh ?? 0)));
  if (previousNetKsh === netKsh && previous.dueDate === record.dueDate) {
    return;
  }
  record.balanceSets = [
    ...(previous.balanceSets ?? []),
    { at, previousNetKsh, previousDueDate: previous.dueDate }
  ].slice(-MAX_BALANCE_SETS);
}

type RentLedgerStateChangeHandler = (
  state: RentLedgerPersistedState
) => void | Promise<void>;

function normalizeHouseNumber(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeBuildingId(value: string | undefined): string {
  const normalized = String(value ?? "")
    .trim()
    .toUpperCase();
  return normalized || RENT_LEGACY_BUILDING_ID;
}

function ledgerKey(buildingId: string, houseNumber: string): string {
  return `${normalizeBuildingId(buildingId)}:${normalizeHouseNumber(houseNumber)}`;
}

function buildingMatchesScope(itemBuildingId: string, requestedBuildingId?: string): boolean {
  if (!requestedBuildingId) {
    return true;
  }

  const normalizedItem = normalizeBuildingId(itemBuildingId);
  const normalizedRequested = normalizeBuildingId(requestedBuildingId);
  return (
    normalizedItem === normalizedRequested ||
    normalizedItem === RENT_LEGACY_BUILDING_ID
  );
}

function nowIso(): string {
  return new Date().toISOString();
}

function toUtcDate(value: string): Date {
  return new Date(value);
}

function dayDiff(from: Date, to: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.ceil((to.getTime() - from.getTime()) / msPerDay);
}

function getStatus(
  balanceKsh: number,
  daysToDue: number
): RentDueSnapshot["status"] {
  if (balanceKsh === 0) {
    return "clear";
  }

  if (daysToDue < 0) {
    return "overdue";
  }

  return "due_soon";
}

function isoDateKey(value: string): string {
  return value.slice(0, 10);
}

function billingMonthFromDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function normalizeProviderReference(value: string): string {
  return value.trim().toUpperCase();
}

// Moves what the house owes by deltaKsh (charges up, payments down). Money
// paid beyond the balance becomes credit instead of being dropped, so moving
// part of a payment to the deposit later can't create a debt that was paid.
function settleBalance(record: RentDueRecord, deltaKsh: number): void {
  const netKsh =
    Math.max(0, Math.round(Number(record.balanceKsh ?? 0))) -
    Math.max(0, Math.round(Number(record.creditKsh ?? 0))) +
    Math.round(Number(deltaKsh) || 0);
  record.balanceKsh = Math.max(0, netKsh);
  record.creditKsh = netKsh < 0 ? -netKsh : undefined;
  if (record.balanceKsh === 0) record.clearedAt = nowIso();
}

function addMonthsPreservingUtcDay(value: string, months: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();
  const milliseconds = date.getUTCMilliseconds();

  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);

  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      targetDay,
      hours,
      minutes,
      seconds,
      milliseconds
    )
  ).toISOString();
}

function subtractUtcDays(value: string, days: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

function normalizeRentPaymentProvider(value: string | undefined): RentPaymentProvider {
  switch (value) {
    case "cash":
    case "bank":
    case "card":
    case "deposit_credit":
    case "mpesa":
      return value;
    default:
      return "mpesa";
  }
}

function normalizeLatePenaltyPolicy(
  policy: RentLatePenaltyPolicy | null | undefined
): RentLatePenaltyPolicy {
  return {
    enabled: Boolean(policy?.enabled),
    amountKsh: Math.max(0, Math.round(Number(policy?.amountKsh ?? 0))),
    paymentWindowDays: Math.min(
      31,
      Math.max(
        1,
        Math.round(
          Number(policy?.paymentWindowDays ?? DEFAULT_RENT_SCHEDULE_POLICY.paymentWindowDays)
        )
      )
    ),
    graceDays: Math.min(31, Math.max(0, Math.round(Number(policy?.graceDays ?? 0))))
  };
}

function schedulePolicy(policy: RentLatePenaltyPolicy): RentSchedulePolicy {
  return {
    paymentWindowDays: policy.paymentWindowDays,
    graceDays: policy.graceDays
  };
}

export class RentLedgerService {
  private readonly records = new Map<string, RentDueRecord>();
  private readonly pendingPayments = new Map<string, RentPaymentEvent[]>();
  private readonly paymentReferenceIndex = new Map<string, ReferenceIndexEntry>();
  private stateChangeHandler?: RentLedgerStateChangeHandler;
  private billingHoldPredicate?: RentBillingHoldPredicate;
  private latePenaltyPolicyResolver?: RentLatePenaltyPolicyResolver;
  private balanceSetsSince = nowIso();

  getBalanceSetsSince(): string {
    return this.balanceSetsSince;
  }

  private latePenaltyAppliedHandler?: (event: RentLatePenaltyAppliedEvent) => void;

  setStateChangeHandler(handler?: RentLedgerStateChangeHandler): void {
    this.stateChangeHandler = handler;
  }

  setBillingHoldPredicate(predicate?: RentBillingHoldPredicate): void {
    this.billingHoldPredicate = predicate;
  }

  setLatePenaltyPolicyResolver(resolver?: RentLatePenaltyPolicyResolver): void {
    this.latePenaltyPolicyResolver = resolver;
  }

  setLatePenaltyAppliedHandler(handler?: (event: RentLatePenaltyAppliedEvent) => void): void {
    this.latePenaltyAppliedHandler = handler;
  }

  exportState(): RentLedgerPersistedState {
    const records = [...this.records.values()].map((record) => ({
      ...record,
      payments: [...record.payments],
      latePenaltyCharges: [...(record.latePenaltyCharges ?? [])],
      balanceSets: record.balanceSets ? [...record.balanceSets] : undefined,
      reminderState: { ...record.reminderState }
    }));

    const pendingPayments = [...this.pendingPayments.values()]
      .flatMap((items) => items)
      .map((item) => ({ ...item }));

    return {
      records,
      pendingPayments,
      balanceSetsSince: this.balanceSetsSince
    };
  }

  importState(state: RentLedgerPersistedState | null | undefined): void {
    this.records.clear();
    this.pendingPayments.clear();
    this.paymentReferenceIndex.clear();
    this.balanceSetsSince = nowIso();

    if (!state) {
      return;
    }

    if (typeof state.balanceSetsSince === "string" && !Number.isNaN(Date.parse(state.balanceSetsSince))) {
      this.balanceSetsSince = state.balanceSetsSince;
    }

    if (Array.isArray(state.records)) {
      for (const record of state.records) {
        if (!record || !record.houseNumber) {
          continue;
        }

        const buildingId = normalizeBuildingId(record.buildingId);
        const houseNumber = normalizeHouseNumber(record.houseNumber);
        const normalizedRecord: RentDueRecord = {
          buildingId,
          houseNumber,
          monthlyRentKsh: Number(record.monthlyRentKsh ?? 0),
          balanceKsh: Number(record.balanceKsh ?? 0),
          creditKsh: Math.max(0, Math.round(Number(record.creditKsh ?? 0))) || undefined,
          clearedAt: typeof record.clearedAt === "string" ? record.clearedAt : undefined,
          dueDate: record.dueDate,
          note: record.note,
          openingArrears:
            record.openingArrears && Number(record.openingArrears.amountKsh) > 0
              ? {
                  amountKsh: Math.max(0, Math.round(Number(record.openingArrears.amountKsh))),
                  asOfDate: String(record.openingArrears.asOfDate ?? ""),
                  note: typeof record.openingArrears.note === "string" ? record.openingArrears.note : undefined,
                  recordedAt: String(record.openingArrears.recordedAt ?? record.updatedAt ?? nowIso())
                }
              : undefined,
          updatedAt: record.updatedAt || nowIso(),
          payments: Array.isArray(record.payments)
            ? record.payments.map((payment) => ({
                ...payment,
                buildingId: normalizeBuildingId(payment.buildingId ?? buildingId),
                houseNumber,
                provider: normalizeRentPaymentProvider(payment.provider),
                providerReference: normalizeProviderReference(payment.providerReference),
                depositAmountKsh: Math.max(0, Math.round(Number(payment.depositAmountKsh ?? 0))),
                rentAmountKsh: Math.max(
                  0,
                  Math.round(Number(payment.rentAmountKsh ?? payment.amountKsh ?? 0))
                )
              }))
            : [],
          latePenaltyCharges: Array.isArray(record.latePenaltyCharges)
            ? record.latePenaltyCharges
                .filter((charge) => charge && charge.billingMonth)
                .map((charge) => ({
                  id: String(charge.id ?? randomUUID()),
                  billingMonth: String(charge.billingMonth),
                  amountKsh: Math.max(0, Math.round(Number(charge.amountKsh ?? 0))),
                  dueDate: String(charge.dueDate ?? record.dueDate),
                  appliedAt: String(charge.appliedAt ?? record.updatedAt ?? nowIso()),
                  note: typeof charge.note === "string" ? charge.note : undefined
                }))
            : [],
          balanceSets: Array.isArray(record.balanceSets)
            ? record.balanceSets
                .filter((item) => item && typeof item.at === "string" && typeof item.previousDueDate === "string")
                .map((item) => ({
                  at: item.at,
                  previousNetKsh: Math.round(Number(item.previousNetKsh) || 0),
                  previousDueDate: item.previousDueDate
                }))
            : undefined,
          reminderState: {
            d3CycleKey: record.reminderState?.d3CycleKey,
            d1CycleKey: record.reminderState?.d1CycleKey,
            overdueDateKey: record.reminderState?.overdueDateKey
          }
        };

        this.records.set(ledgerKey(buildingId, houseNumber), normalizedRecord);
      }
    }

    if (Array.isArray(state.pendingPayments)) {
      for (const payment of state.pendingPayments) {
        if (!payment || !payment.houseNumber || !payment.providerReference) {
          continue;
        }

        const buildingId = normalizeBuildingId(payment.buildingId);
        const houseNumber = normalizeHouseNumber(payment.houseNumber);
        const key = ledgerKey(buildingId, houseNumber);
        const current = this.pendingPayments.get(key) ?? [];
        current.push({
          ...payment,
          buildingId,
          houseNumber,
          provider: normalizeRentPaymentProvider(payment.provider),
          providerReference: normalizeProviderReference(payment.providerReference),
          depositAmountKsh: Math.max(0, Math.round(Number(payment.depositAmountKsh ?? 0))),
          rentAmountKsh: Math.max(
            0,
            Math.round(Number(payment.rentAmountKsh ?? payment.amountKsh ?? 0))
          )
        });
        this.pendingPayments.set(key, current);
      }
    }

    for (const record of this.records.values()) {
      for (const payment of record.payments) {
        this.paymentReferenceIndex.set(normalizeProviderReference(payment.providerReference), {
          event: {
            ...payment,
            buildingId: record.buildingId,
            houseNumber: record.houseNumber
          },
          applied: true
        });
      }
    }

    for (const pending of this.pendingPayments.values()) {
      for (const payment of pending) {
        const key = normalizeProviderReference(payment.providerReference);
        if (this.paymentReferenceIndex.has(key)) {
          continue;
        }

        this.paymentReferenceIndex.set(key, {
          event: { ...payment },
          applied: false
        });
      }
    }
  }

  upsertRentDue(
    buildingId: string,
    houseNumber: string,
    input: UpsertRentDueInput,
    options?: { openingArrears?: RentOpeningArrears }
  ): RentDueSnapshot {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouse = normalizeHouseNumber(houseNumber);
    const key = ledgerKey(normalizedBuildingId, normalizedHouse);
    const legacyKey =
      normalizedBuildingId === RENT_LEGACY_BUILDING_ID
        ? null
        : ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse);
    const existing =
      this.records.get(key) ?? (legacyKey ? this.records.get(legacyKey) : undefined);
    const dueCycleKey = isoDateKey(input.dueDate);

    const payments =
      existing?.payments.map((payment) => ({
        ...payment,
        buildingId:
          existing.buildingId === normalizedBuildingId
            ? payment.buildingId
            : normalizedBuildingId,
        houseNumber: normalizedHouse
      })) ?? [];

    const reminderState: ReminderState =
      existing && isoDateKey(existing.dueDate) === dueCycleKey
        ? existing.reminderState
        : {};

    const record: RentDueRecord = {
      buildingId: normalizedBuildingId,
      houseNumber: normalizedHouse,
      monthlyRentKsh: input.monthlyRentKsh,
      balanceKsh: input.balanceKsh,
      creditKsh: existing?.creditKsh,
      clearedAt: input.balanceKsh <= 0 ? nowIso() : existing?.clearedAt,
      dueDate: input.dueDate,
      note: input.note?.trim(),
      openingArrears: options?.openingArrears ?? existing?.openingArrears,
      updatedAt: nowIso(),
      payments,
      latePenaltyCharges:
        existing?.latePenaltyCharges.map((charge) => ({ ...charge })) ?? [],
      balanceSets: existing?.balanceSets ? [...existing.balanceSets] : undefined,
      reminderState
    };
    if (existing) {
      pushBalanceSet(record, existing, record.updatedAt);
    }

    this.records.set(key, record);
    if (legacyKey && this.records.has(legacyKey)) {
      this.records.delete(legacyKey);
    }
    payments.forEach((payment) => {
      this.paymentReferenceIndex.set(payment.providerReference, {
        event: payment,
        applied: true
      });
    });

    this.applyPendingPayments(normalizedBuildingId, normalizedHouse);

    const refreshed = this.records.get(key)!;
    this.emitStateChange();
    return this.toSnapshot(refreshed);
  }

  getRentDue(buildingId: string, houseNumber: string): RentDueSnapshot | null {
    const record = this.resolveRecord(buildingId, houseNumber);
    if (!record) {
      return null;
    }

    if (this.refreshRecordForBilling(record)) {
      this.emitStateChange();
    }
    return this.toSnapshot(record);
  }

  listRentDueRecords(limit = 500, buildingId?: string): RentDueSnapshot[] {
    this.advanceVisibleRecordCycles(buildingId);
    return [...this.records.values()]
      .filter((record) => buildingMatchesScope(record.buildingId, buildingId))
      .map((record) => this.toSnapshot(record))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, Math.max(1, limit));
  }

  listPayments(options: ListRentPaymentsOptions = {}): RentPaymentEvent[] {
    this.advanceVisibleRecordCycles(options.buildingId);
    const normalizedBuildingId = options.buildingId
      ? normalizeBuildingId(options.buildingId)
      : undefined;
    const normalizedHouse = options.houseNumber
      ? normalizeHouseNumber(options.houseNumber)
      : undefined;

    if (normalizedHouse && normalizedBuildingId) {
      const exactKey = ledgerKey(normalizedBuildingId, normalizedHouse);
      const legacyKey =
        normalizedBuildingId === RENT_LEGACY_BUILDING_ID
          ? null
          : ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse);

      const resolved = this.records.get(exactKey)?.payments ?? [];
      const pending = this.pendingPayments.get(exactKey) ?? [];
      const legacyResolved = legacyKey ? this.records.get(legacyKey)?.payments ?? [] : [];
      const legacyPending = legacyKey ? this.pendingPayments.get(legacyKey) ?? [] : [];

      return [...resolved, ...pending, ...legacyResolved, ...legacyPending].sort((a, b) =>
        b.paidAt.localeCompare(a.paidAt)
      );
    }

    const resolved = [...this.records.values()]
      .filter((record) => {
        if (!buildingMatchesScope(record.buildingId, normalizedBuildingId)) {
          return false;
        }

        if (normalizedHouse && record.houseNumber !== normalizedHouse) {
          return false;
        }

        return true;
      })
      .flatMap((item) => item.payments);

    const pending = [...this.pendingPayments.values()]
      .flatMap((item) => item)
      .filter((item) => {
        if (!buildingMatchesScope(item.buildingId, normalizedBuildingId)) {
          return false;
        }

        if (normalizedHouse && item.houseNumber !== normalizedHouse) {
          return false;
        }

        return true;
      });

    return [...resolved, ...pending].sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }

  unrecordCashPayment(
    input: UnrecordRentPaymentInput
  ): UnrecordRentPaymentResult | null {
    const normalizedBuildingId = normalizeBuildingId(input.buildingId);
    const normalizedHouse = normalizeHouseNumber(input.houseNumber);
    const paymentId = String(input.paymentId ?? "").trim();
    if (!paymentId) {
      return null;
    }

    const scopedKeys = [
      ledgerKey(normalizedBuildingId, normalizedHouse),
      ...(normalizedBuildingId === RENT_LEGACY_BUILDING_ID
        ? []
        : [ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse)])
    ];

    for (const key of scopedKeys) {
      const record = this.records.get(key);
      if (!record) {
        continue;
      }

      const paymentIndex = record.payments.findIndex((payment) => payment.id === paymentId);
      if (paymentIndex === -1) {
        continue;
      }

      const event = record.payments[paymentIndex];
      if (!event) {
        return null;
      }
      if (event.provider === "mpesa" || (event.provider !== "cash" && event.source !== "manual")) {
        throw new Error("Only manually recorded non-M-PESA rent payments can be unrecorded.");
      }

      record.payments.splice(paymentIndex, 1);
      settleBalance(record, event.rentAmountKsh ?? event.amountKsh);
      record.updatedAt = nowIso();
      if (record.note === "Rent cleared by CASH payment event.") {
        record.note = undefined;
      }
      this.paymentReferenceIndex.delete(normalizeProviderReference(event.providerReference));
      this.emitStateChange();

      return {
        event: { ...event },
        applied: true,
        snapshot: this.toSnapshot(record)
      };
    }

    for (const key of scopedKeys) {
      const pending = this.pendingPayments.get(key);
      if (!pending) {
        continue;
      }

      const paymentIndex = pending.findIndex((payment) => payment.id === paymentId);
      if (paymentIndex === -1) {
        continue;
      }

      const event = pending[paymentIndex];
      if (!event) {
        return null;
      }
      if (event.provider === "mpesa" || (event.provider !== "cash" && event.source !== "manual")) {
        throw new Error("Only manually recorded non-M-PESA rent payments can be unrecorded.");
      }

      pending.splice(paymentIndex, 1);
      if (pending.length === 0) {
        this.pendingPayments.delete(key);
      }
      this.paymentReferenceIndex.delete(normalizeProviderReference(event.providerReference));
      this.emitStateChange();

      return {
        event: { ...event },
        applied: false,
        snapshot: null
      };
    }

    return null;
  }

  replaceManualPayment(
    input: ReplaceManualRentPaymentInput
  ): ReplaceManualRentPaymentResult | null {
    const target = this.findPaymentById(
      input.buildingId,
      input.houseNumber,
      input.paymentId
    );
    if (!target) {
      return null;
    }

    const existingEvent = target.event;
    if (existingEvent.provider === "mpesa" || existingEvent.source !== "manual") {
      throw new Error("Only manually recorded non-M-PESA rent payments can be edited.");
    }

    const originalReference = normalizeProviderReference(existingEvent.providerReference);
    const nextReference = normalizeProviderReference(input.providerReference);
    if (
      nextReference !== originalReference &&
      this.paymentReferenceIndex.has(nextReference)
    ) {
      throw new Error("PAYMENT_REFERENCE_ALREADY_EXISTS");
    }

    const previousEvent = { ...existingEvent };
    const removed = this.unrecordCashPayment({
      buildingId: input.buildingId,
      houseNumber: input.houseNumber,
      paymentId: input.paymentId
    });
    if (!removed) {
      return null;
    }

    try {
      const outcome = this.recordPayment({
        buildingId: input.buildingId,
        houseNumber: input.houseNumber,
        amountKsh: input.amountKsh,
        depositAmountKsh: input.depositAmountKsh ?? existingEvent.depositAmountKsh,
        provider: input.provider,
        providerReference: input.providerReference,
        phoneNumber: input.phoneNumber ?? existingEvent.phoneNumber,
        paidAt: input.paidAt ?? existingEvent.paidAt,
        billingMonth: input.billingMonth ?? existingEvent.billingMonth,
        tenantUserId: input.tenantUserId ?? existingEvent.tenantUserId,
        tenantName: input.tenantName ?? existingEvent.tenantName,
        paymentProfileId: input.paymentProfileId ?? existingEvent.paymentProfileId,
        paymentProfileName: input.paymentProfileName ?? existingEvent.paymentProfileName,
        paymentAccountReference:
          input.paymentAccountReference ?? existingEvent.paymentAccountReference,
        source: "manual",
        collectionDestination: existingEvent.collectionDestination,
        collectedByName: existingEvent.collectedByName
      });

      return {
        previousEvent,
        event: outcome.event,
        applied: outcome.applied,
        snapshot: outcome.snapshot
      };
    } catch (error) {
      this.recordPayment({
        buildingId: previousEvent.buildingId,
        houseNumber: previousEvent.houseNumber,
        amountKsh: previousEvent.amountKsh,
        depositAmountKsh: previousEvent.depositAmountKsh,
        provider: previousEvent.provider,
        providerReference: previousEvent.providerReference,
        phoneNumber: previousEvent.phoneNumber,
        paidAt: previousEvent.paidAt,
        billingMonth: previousEvent.billingMonth,
        tenantUserId: previousEvent.tenantUserId,
        tenantName: previousEvent.tenantName,
        paymentProfileId: previousEvent.paymentProfileId,
        paymentProfileName: previousEvent.paymentProfileName,
        paymentAccountReference: previousEvent.paymentAccountReference,
        source: previousEvent.source,
        collectionDestination: previousEvent.collectionDestination,
        collectedByName: previousEvent.collectedByName
      });
      throw error;
    }
  }

  updateDepositAllocation(input: {
    buildingId: string;
    houseNumber: string;
    paymentId: string;
    depositAmountKsh: number;
  }): { previousEvent: RentPaymentEvent; event: RentPaymentEvent; applied: boolean; snapshot: RentDueSnapshot | null } | null {
    const target = this.findPaymentById(input.buildingId, input.houseNumber, input.paymentId);
    if (!target) {
      return null;
    }
    const depositAmountKsh = Math.round(Number(input.depositAmountKsh));
    const paymentAmountKsh = Math.round(Number(target.event.amountKsh));
    if (!Number.isFinite(depositAmountKsh) || depositAmountKsh < 0 || depositAmountKsh > paymentAmountKsh) {
      throw new Error("Deposit allocation must be between zero and the payment amount.");
    }
    const previousEvent = { ...target.event };
    const previousRentAmountKsh = Math.max(
      0,
      Math.round(Number(target.event.rentAmountKsh ?? paymentAmountKsh))
    );
    const rentAmountKsh = paymentAmountKsh - depositAmountKsh;
    const event = { ...target.event, depositAmountKsh, rentAmountKsh };
    if (target.applied) {
      const record = this.resolveRecord(input.buildingId, input.houseNumber);
      if (!record) {
        return null;
      }
      const index = record.payments.findIndex((item) => item.id === input.paymentId);
      if (index < 0) {
        return null;
      }
      record.payments[index] = event;
      this.paymentReferenceIndex.set(normalizeProviderReference(event.providerReference), {
        event: { ...event },
        applied: true
      });
      settleBalance(record, previousRentAmountKsh - rentAmountKsh);
      record.updatedAt = nowIso();
      this.refreshRecordForBilling(record);
      this.emitStateChange();
      return { previousEvent, event: { ...event }, applied: true, snapshot: this.toSnapshot(record) };
    }
    const pending = this.pendingPayments.get(ledgerKey(input.buildingId, input.houseNumber));
    const index = pending?.findIndex((item) => item.id === input.paymentId) ?? -1;
    if (!pending || index < 0) {
      return null;
    }
    pending[index] = event;
    this.paymentReferenceIndex.set(normalizeProviderReference(event.providerReference), {
      event: { ...event },
      applied: false
    });
    this.emitStateChange();
    return { previousEvent, event: { ...event }, applied: false, snapshot: null };
  }

  purgeHouse(buildingId: string, houseNumber: string): boolean {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouse = normalizeHouseNumber(houseNumber);
    const keys = [
      ledgerKey(normalizedBuildingId, normalizedHouse),
      ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse)
    ];
    const referencesToDelete = new Set<string>();
    let changed = false;

    for (const key of keys) {
      const record = this.records.get(key);
      if (record) {
        record.payments.forEach((payment) => {
          if (payment.providerReference) {
            referencesToDelete.add(payment.providerReference);
          }
        });
        this.records.delete(key);
        changed = true;
      }

      const pending = this.pendingPayments.get(key);
      if (pending && pending.length > 0) {
        pending.forEach((payment) => {
          if (payment.providerReference) {
            referencesToDelete.add(payment.providerReference);
          }
        });
        this.pendingPayments.delete(key);
        changed = true;
      }
    }

    if (!changed) {
      return false;
    }

    referencesToDelete.forEach((reference) => {
      this.paymentReferenceIndex.delete(reference);
    });
    this.emitStateChange();
    return true;
  }

  purgeBuilding(buildingId: string): boolean {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const referencesToDelete = new Set<string>();
    let changed = false;

    for (const [key, record] of this.records.entries()) {
      if (record.buildingId !== normalizedBuildingId) {
        continue;
      }

      record.payments.forEach((payment) => {
        if (payment.providerReference) {
          referencesToDelete.add(payment.providerReference);
        }
      });
      this.records.delete(key);
      changed = true;
    }

    for (const [key, pending] of this.pendingPayments.entries()) {
      const remaining = pending.filter(
        (payment) => normalizeBuildingId(payment.buildingId) !== normalizedBuildingId
      );
      if (remaining.length === pending.length) {
        continue;
      }

      pending.forEach((payment) => {
        if (
          normalizeBuildingId(payment.buildingId) === normalizedBuildingId &&
          payment.providerReference
        ) {
          referencesToDelete.add(payment.providerReference);
        }
      });

      if (remaining.length > 0) {
        this.pendingPayments.set(key, remaining);
      } else {
        this.pendingPayments.delete(key);
      }
      changed = true;
    }

    if (!changed) {
      return false;
    }

    referencesToDelete.forEach((reference) => {
      this.paymentReferenceIndex.delete(normalizeProviderReference(reference));
    });
    this.emitStateChange();
    return true;
  }

  writeOffHouseBalance(
    buildingId: string,
    houseNumber: string,
    note = "Outstanding rent written off when resident was removed."
  ): WriteOffRentBalanceResult | null {
    const record = this.resolveRecord(buildingId, houseNumber);
    if (!record) {
      return null;
    }

    const advanced = this.refreshRecordForBilling(record);
    const previousBalanceKsh = Math.max(0, Math.round(Number(record.balanceKsh ?? 0)));
    if (previousBalanceKsh > 0) {
      const previous = { ...record };
      record.balanceKsh = 0;
      record.clearedAt = nowIso();
      record.note = note;
      record.updatedAt = nowIso();
      pushBalanceSet(record, previous, record.updatedAt);
    }

    if (advanced || previousBalanceKsh > 0) {
      this.emitStateChange();
    }

    return {
      buildingId: record.buildingId,
      houseNumber: record.houseNumber,
      previousBalanceKsh,
      snapshot: this.toSnapshot(record)
    };
  }

  recordMpesaPayment(input: RentMpesaCallbackInput): RecordMpesaPaymentResult {
    return this.recordPayment({
      buildingId: input.buildingId ?? "",
      houseNumber: input.houseNumber,
      amountKsh: input.amountKsh,
      provider: "mpesa",
      providerReference: input.providerReference,
      phoneNumber: input.phoneNumber,
      paidAt: input.paidAt,
      billingMonth: input.billingMonth,
      tenantUserId: input.tenantUserId,
      tenantName: input.tenantName,
      paymentProfileId: input.paymentProfileId,
      paymentProfileName: input.paymentProfileName,
      paymentAccountReference: input.paymentAccountReference,
      source: "mpesa"
    });
  }

  recordPayment(input: RecordRentPaymentInput): RecordMpesaPaymentResult {
    const normalizedBuildingId = normalizeBuildingId(input.buildingId);
    const normalizedHouse = normalizeHouseNumber(input.houseNumber);
    const normalizedReference = normalizeProviderReference(input.providerReference);
    const existingReference = this.paymentReferenceIndex.get(normalizedReference);
    if (existingReference) {
      const snapshot = this.resolveRecord(
        existingReference.event.buildingId,
        existingReference.event.houseNumber
      );
      return {
        event: existingReference.event,
        applied: existingReference.applied,
        snapshot: snapshot ? this.toSnapshot(snapshot) : null,
        created: false
      };
    }

    const depositAmountKsh = Math.round(Number(input.depositAmountKsh ?? 0));
    const amountKsh = Math.round(Number(input.amountKsh));
    if (depositAmountKsh < 0 || depositAmountKsh > amountKsh) {
      throw new Error("Deposit allocation must be between zero and the payment amount.");
    }
    const paidAt = input.paidAt ?? nowIso();
    const billingMonth = input.billingMonth ?? billingMonthFromDateTime(paidAt);
    const event: RentPaymentEvent = {
      id: randomUUID(),
      buildingId: normalizedBuildingId,
      houseNumber: normalizedHouse,
      billingMonth,
      tenantUserId: input.tenantUserId,
      tenantName: input.tenantName,
      provider: normalizeRentPaymentProvider(input.provider),
      providerReference: normalizedReference,
      amountKsh,
      depositAmountKsh,
      rentAmountKsh: amountKsh - depositAmountKsh,
      phoneNumber: input.phoneNumber,
      paymentProfileId: input.paymentProfileId,
      paymentProfileName: input.paymentProfileName,
      paymentAccountReference: input.paymentAccountReference,
      paidAt,
      createdAt: nowIso(),
      source: input.source,
      collectionDestination: input.collectionDestination ?? (input.source === "mpesa" ? "building_account" : undefined),
      collectedByName: input.collectedByName?.trim() || undefined
    };

    const record = this.resolveRecord(normalizedBuildingId, normalizedHouse);
    if (!record) {
      this.addPendingPayment(event);
      this.emitStateChange();

      return {
        event,
        applied: false,
        snapshot: null,
        created: true
      };
    }

    this.refreshRecordForBilling(record, new Date(paidAt));
    const currentBillingMonth = billingMonthFromDateTime(record.dueDate);
    // Hold a payment for a later cycle only when it is a real advance: it is marked for a
    // month after the one it was paid in, or nothing is owed now. A payment labelled with
    // its own payment month (rent due 30 Sept, paid 1 Oct -> "2026-10") clears the debt.
    const isAdvanceForLaterMonth = billingMonth > billingMonthFromDateTime(paidAt);
    const isPrepayment =
      billingMonth > currentBillingMonth &&
      (isAdvanceForLaterMonth || Math.max(0, Number(record.balanceKsh ?? 0)) <= 0);
    if (isPrepayment) {
      this.addPendingPayment(event);
      this.emitStateChange();

      return {
        event,
        applied: false,
        snapshot: this.toSnapshot(record),
        created: true
      };
    }

    if (record.buildingId !== normalizedBuildingId) {
      const migratedRecord: RentDueRecord = {
        ...record,
        buildingId: normalizedBuildingId,
        payments: record.payments.map((payment) => ({
          ...payment,
          buildingId: normalizedBuildingId
        }))
      };
      this.records.delete(ledgerKey(record.buildingId, record.houseNumber));
      this.records.set(ledgerKey(normalizedBuildingId, normalizedHouse), migratedRecord);
      record.payments.forEach((payment) => {
        this.paymentReferenceIndex.set(payment.providerReference, {
          event: {
            ...payment,
            buildingId: normalizedBuildingId
          },
          applied: true
        });
      });
      this.applyPaymentToRecord(migratedRecord, event);
      this.refreshRecordForBilling(migratedRecord);
      this.paymentReferenceIndex.set(event.providerReference, {
        event,
        applied: true
      });
      this.emitStateChange();

      return {
        event,
        applied: true,
        snapshot: this.toSnapshot(migratedRecord),
        created: true
      };
    }

    this.applyPaymentToRecord(record, event);
    this.refreshRecordForBilling(record);
    this.paymentReferenceIndex.set(event.providerReference, {
      event,
      applied: true
    });
    this.emitStateChange();

    return {
      event,
      applied: true,
      snapshot: this.toSnapshot(record),
      created: true
    };
  }

  getDueNowBreakdown(
    buildingId: string,
    houseNumber: string,
    now = new Date()
  ): RentDueNowBreakdown {
    const record = this.resolveRecord(buildingId, houseNumber);
    if (!record) {
      return {
        currentMonthRentDueKsh: 0,
        lateFeeDueKsh: 0,
        earlierArrearsKsh: 0,
        amountDueNowKsh: 0,
        notYetDueKsh: 0,
        isOverdue: false
      };
    }

    const figures = this.currentMonthFigures(record, now);
    const currentMonthRentDueKsh = figures.dueKsh;
    const lateFeeDueKsh = figures.penaltyDueKsh;
    const earlierArrearsKsh = figures.earlierDueKsh;
    const amountDueNowKsh = currentMonthRentDueKsh + lateFeeDueKsh + earlierArrearsKsh;
    return {
      currentMonthRentDueKsh,
      lateFeeDueKsh,
      earlierArrearsKsh,
      amountDueNowKsh,
      notYetDueKsh: Math.max(0, Math.round(Number(record.balanceKsh ?? 0)) - amountDueNowKsh),
      isOverdue: figures.stage === "overdue" || figures.stage === "late"
    };
  }

  collectAutoReminders(buildingId: string, houseNumber: string): RentReminderNotification[] {
    const record = this.resolveRecord(buildingId, houseNumber);
    if (!record) {
      return [];
    }

    const advanced = this.refreshRecordForBilling(record);
    const now = new Date();
    const dueNow = this.getDueNowBreakdown(buildingId, houseNumber, now);
    const currentBillingMonth = billingMonthFromDateTime(record.dueDate);
    const cycleFigures = this.figuresForMonth(record, currentBillingMonth, now);
    const cycleDueKsh = cycleFigures.dueKsh + cycleFigures.penaltyDueKsh;
    if (dueNow.amountDueNowKsh <= 0 && cycleDueKsh <= 0) {
      if (advanced) {
        this.emitStateChange();
      }
      return [];
    }

    const daysToDue = dayDiff(now, toUtcDate(record.dueDate));
    const dueCycleKey = isoDateKey(record.dueDate);
    const penaltyPolicy = normalizeLatePenaltyPolicy(
      this.latePenaltyPolicyResolver?.(record.buildingId, record.houseNumber)
    );
    const schedule = rentSchedule(record.dueDate, schedulePolicy(penaltyPolicy));
    const createdAt = now.toISOString();
    const todayDate = new Date(`${isoDateKey(createdAt)}T00:00:00.000Z`);
    const weekStart = new Date(todayDate);
    weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
    const overdueWeekKey = isoDateKey(weekStart.toISOString());
    const reminders: RentReminderNotification[] = [];
    const dedupeBase = `${record.buildingId}-${record.houseNumber}`;
    const isHeld = this.billingHoldPredicate?.({
      buildingId: record.buildingId,
      houseNumber: record.houseNumber,
      billingMonth: currentBillingMonth,
      dueDate: record.dueDate
    }) ?? false;

    if (!isHeld && cycleDueKsh > 0 && daysToDue === 3 && record.reminderState.d3CycleKey !== dueCycleKey) {
      record.reminderState.d3CycleKey = dueCycleKey;
      reminders.push({
        buildingId: record.buildingId,
        houseNumber: record.houseNumber,
        title: "Rent Reminder (D-3)",
        message: `Rent due in 3 days: KSh ${cycleDueKsh.toLocaleString("en-US")}.${cycleFigures.penaltyDueKsh > 0 ? ` This includes a posted late fee of KSh ${cycleFigures.penaltyDueKsh.toLocaleString("en-US")}.` : ""}${cycleFigures.earlierDueKsh > 0 ? ` Earlier arrears: KSh ${cycleFigures.earlierDueKsh.toLocaleString("en-US")}.` : ""}`,
        level: "info",
        createdAt,
        dedupeKey: `rent-reminder-d3-${dedupeBase}-${dueCycleKey}`
      });
    }

    if (!isHeld && cycleDueKsh > 0 && daysToDue === 1 && record.reminderState.d1CycleKey !== dueCycleKey) {
      record.reminderState.d1CycleKey = dueCycleKey;
      reminders.push({
        buildingId: record.buildingId,
        houseNumber: record.houseNumber,
        title: "Rent Reminder (D-1)",
        message: `Rent due tomorrow: KSh ${cycleDueKsh.toLocaleString("en-US")}.${cycleFigures.penaltyDueKsh > 0 ? ` This includes a posted late fee of KSh ${cycleFigures.penaltyDueKsh.toLocaleString("en-US")}.` : ""}${cycleFigures.earlierDueKsh > 0 ? ` Earlier arrears: KSh ${cycleFigures.earlierDueKsh.toLocaleString("en-US")}.` : ""}`,
        level: "warning",
        createdAt,
        dedupeKey: `rent-reminder-d1-${dedupeBase}-${dueCycleKey}`
      });
    }

    if (!isHeld && cycleDueKsh > 0 && daysToDue === 0 && record.reminderState.dueCycleKey !== dueCycleKey) {
      record.reminderState.dueCycleKey = dueCycleKey;
      reminders.push({
        buildingId: record.buildingId,
        houseNumber: record.houseNumber,
        title: "Rent Due Today",
        message: `Rent due today: KSh ${cycleDueKsh.toLocaleString("en-US")}.${cycleFigures.penaltyDueKsh > 0 ? ` This includes a posted late fee of KSh ${cycleFigures.penaltyDueKsh.toLocaleString("en-US")}.` : ""}${cycleFigures.earlierDueKsh > 0 ? ` Earlier arrears: KSh ${cycleFigures.earlierDueKsh.toLocaleString("en-US")}.` : ""} If already paid, please disregard.`,
        level: "warning",
        createdAt,
        dedupeKey: `rent-reminder-due-${dedupeBase}-${dueCycleKey}`
      });
    }

    const penaltyAlreadyApplied = (record.latePenaltyCharges ?? []).some(
      (charge) => charge.billingMonth === currentBillingMonth
    );
    const penaltyStartsAt = schedule.graceEnds ?? new Date(record.dueDate);
    const daysToPenalty = dayDiff(now, penaltyStartsAt);
    const stage = rentStage(record.dueDate, now, schedulePolicy(penaltyPolicy));
    const cycleIsOverdue = stage === "overdue" || stage === "late";
    const isOverdue = cycleIsOverdue || dueNow.isOverdue || dueNow.earlierArrearsKsh > 0;
    if (
      penaltyPolicy.enabled &&
      penaltyPolicy.amountKsh > 0 &&
      record.balanceKsh > 0 &&
      !penaltyAlreadyApplied &&
      !isHeld &&
      !isOverdue &&
      daysToPenalty === 1 &&
      record.reminderState.lateFeeWarningCycleKey !== currentBillingMonth
    ) {
      record.reminderState.lateFeeWarningCycleKey = currentBillingMonth;
      const penaltyDateLabel = penaltyStartsAt.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Nairobi"
      });
      reminders.push({
        buildingId: record.buildingId,
        houseNumber: record.houseNumber,
        title: "Possible Late Rent Fee",
        message: `If rent remains unpaid, a late fee of KSh ${penaltyPolicy.amountKsh.toLocaleString("en-US")} may be added from ${penaltyDateLabel}.`,
        level: "warning",
        createdAt,
        dedupeKey: `rent-late-fee-warning-${record.buildingId}-${record.houseNumber}-${currentBillingMonth}`
      });
    }

    // The building policy decides when unpaid rent becomes overdue.
    if (isOverdue) {
      const payBy = schedule.payBy;
      if (record.reminderState.overdueWeekKey !== overdueWeekKey) {
        record.reminderState.overdueWeekKey = overdueWeekKey;
        const graceThrough = schedule.graceEnds
          ? new Date(schedule.graceEnds.getTime() - 24 * 60 * 60 * 1000)
          : payBy;
        const graceThroughLabel = graceThrough?.toLocaleDateString("en-GB", {
          day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi"
        });
        const unpaidRentKsh = dueNow.currentMonthRentDueKsh + dueNow.earlierArrearsKsh;
        const postedFeeText = dueNow.lateFeeDueKsh > 0
          ? ` A late fee of KSh ${dueNow.lateFeeDueKsh.toLocaleString("en-US")} has already been posted.`
          : "";
        const overdueMessage = `Our records show KSh ${unpaidRentKsh.toLocaleString("en-US")} in unpaid rent.${postedFeeText} Your grace period runs through ${graceThroughLabel ?? "the applicable grace date"}. Please pay by then, or contact management if you've already paid.`;
        const penaltyAlreadyApplied = (record.latePenaltyCharges ?? []).some(
          (charge) => charge.billingMonth === currentBillingMonth
        );
        let feeWarning = "";
        if (
          cycleIsOverdue && penaltyPolicy.enabled && penaltyPolicy.amountKsh > 0 && !penaltyAlreadyApplied &&
          !isHeld && record.reminderState.lateFeeWarningCycleKey !== currentBillingMonth
        ) {
          const penaltyDateLabel = penaltyStartsAt.toLocaleDateString("en-GB", {
            day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi"
          });
          feeWarning = ` From ${penaltyDateLabel}, a late fee of KSh ${penaltyPolicy.amountKsh.toLocaleString("en-US")} may apply under your tenancy terms.`;
          record.reminderState.lateFeeWarningCycleKey = currentBillingMonth;
        }
        reminders.push({
          buildingId: record.buildingId,
          houseNumber: record.houseNumber,
          title: "Rent Overdue",
          message: `${overdueMessage}${feeWarning}`,
          level: "warning",
          createdAt,
          dedupeKey: `rent-reminder-overdue-${dedupeBase}-${overdueWeekKey}`
        });
      }
    }

    if (advanced || reminders.length > 0) {
      this.emitStateChange();
    }

    return reminders;
  }

  listCollectionStatus(limit = 500, buildingId?: string, now = new Date()) {
    this.advanceVisibleRecordCycles(buildingId);
    return [...this.records.values()]
      .filter((record) => buildingMatchesScope(record.buildingId, buildingId))
      .map((record) => {
        const snapshot = this.toSnapshot(record);
        const rentPolicy = normalizeLatePenaltyPolicy(
          this.latePenaltyPolicyResolver?.(record.buildingId, record.houseNumber)
        );
        const latestPayment = record.payments[0];
        const rentMonth = this.currentMonthFigures(record, now, rentPolicy);
        return {
          rentMonth,
          buildingId: snapshot.buildingId,
          houseNumber: snapshot.houseNumber,
          monthlyRentKsh: snapshot.monthlyRentKsh,
          balanceKsh: snapshot.balanceKsh,
          creditKsh: snapshot.creditKsh ?? 0,
          dueDate: snapshot.dueDate,
          paymentStatus: snapshot.paymentStatus,
          paidAmountKsh: snapshot.paidAmountKsh,
          currentBillingMonth: snapshot.currentBillingMonth,
          currentMonthPaidKsh: snapshot.currentMonthPaidKsh,
          currentMonthOutstandingKsh: snapshot.currentMonthOutstandingKsh,
          arrearsKsh: snapshot.arrearsKsh,
          totalPaidKsh: snapshot.totalPaidKsh,
          currentMonthLatePenaltyKsh: snapshot.currentMonthLatePenaltyKsh,
          totalLatePenaltyKsh: snapshot.totalLatePenaltyKsh,
          latePenaltyCharges: snapshot.latePenaltyCharges,
          latestPaymentReference: latestPayment?.providerReference,
          latestPaymentAt: latestPayment?.paidAt,
          latestPaymentRecordedAt: latestPayment?.createdAt,
          latestPaymentBillingMonth: latestPayment?.billingMonth,
          latestPaymentAmountKsh: latestPayment?.amountKsh
        };
      })
      .sort((a, b) =>
        `${a.buildingId}:${a.houseNumber}`.localeCompare(`${b.buildingId}:${b.houseNumber}`)
      )
      .slice(0, Math.max(1, limit));
  }

  private resolveRecord(buildingId: string, houseNumber: string): RentDueRecord | undefined {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouse = normalizeHouseNumber(houseNumber);
    return (
      this.records.get(ledgerKey(normalizedBuildingId, normalizedHouse)) ??
      (normalizedBuildingId !== RENT_LEGACY_BUILDING_ID
        ? this.records.get(ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse))
        : undefined)
    );
  }

  private advanceVisibleRecordCycles(buildingId?: string) {
    let changed = false;

    for (const record of this.records.values()) {
      if (!buildingMatchesScope(record.buildingId, buildingId)) {
        continue;
      }

      changed = this.refreshRecordForBilling(record) || changed;
    }

    if (changed) {
      this.emitStateChange();
    }
  }

  private refreshRecordForBilling(record: RentDueRecord, now = new Date()): boolean {
    const advanced = this.advanceRecordCyclesIfNeeded(record, now);
    const appliedPending = this.applyPendingPayments(record.buildingId, record.houseNumber);
    return advanced || appliedPending;
  }

  private advanceRecordCyclesIfNeeded(record: RentDueRecord, now = new Date()): boolean {
    if (!Number.isFinite(record.monthlyRentKsh) || record.monthlyRentKsh <= 0) {
      return this.applyLatePenaltyIfNeeded(record, now);
    }

    let changed = this.applyLatePenaltyIfNeeded(record, now);
    let nextDueDate = addMonthsPreservingUtcDay(record.dueDate, 1);
    let nextWindowStart = subtractUtcDays(nextDueDate, RENT_ROLLOVER_WINDOW_DAYS);

    while (Date.parse(nextWindowStart) <= now.getTime()) {
      changed = this.applyLatePenaltyIfNeeded(record, now) || changed;
      const billingMonth = billingMonthFromDateTime(nextDueDate);
      const isHeld =
        this.billingHoldPredicate?.({
          buildingId: record.buildingId,
          houseNumber: record.houseNumber,
          billingMonth,
          dueDate: nextDueDate
        }) ?? false;

      if (!isHeld) {
        settleBalance(record, record.monthlyRentKsh);
      }
      record.dueDate = nextDueDate;
      record.updatedAt = nowIso();
      record.reminderState = {};
      changed = true;

      nextDueDate = addMonthsPreservingUtcDay(record.dueDate, 1);
      nextWindowStart = subtractUtcDays(nextDueDate, RENT_ROLLOVER_WINDOW_DAYS);
    }

    changed = this.applyLatePenaltyIfNeeded(record, now) || changed;
    return changed;
  }

  private applyLatePenaltyIfNeeded(record: RentDueRecord, now = new Date()): boolean {
    const policy = normalizeLatePenaltyPolicy(
      this.latePenaltyPolicyResolver?.(record.buildingId, record.houseNumber)
    );
    if (!policy.enabled || policy.amountKsh <= 0) {
      return false;
    }

    if (Math.max(0, Number(record.balanceKsh ?? 0)) <= 0) {
      return false;
    }

    const dueDate = new Date(record.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      return false;
    }

    const billingMonth = billingMonthFromDateTime(record.dueDate);
    const alreadyApplied = (record.latePenaltyCharges ?? []).some(
      (charge) => charge.billingMonth === billingMonth
    );
    if (alreadyApplied) {
      return false;
    }

    const isHeld =
      this.billingHoldPredicate?.({
        buildingId: record.buildingId,
        houseNumber: record.houseNumber,
        billingMonth,
        dueDate: record.dueDate
      }) ?? false;
    if (isHeld) {
      return false;
    }

    const penaltyStartsAt =
      rentSchedule(record.dueDate, schedulePolicy(policy)).graceEnds ?? dueDate;
    if (now.getTime() <= penaltyStartsAt.getTime()) {
      return false;
    }

    const appliedAt = nowIso();
    const charge: RentLatePenaltyCharge = {
      id: randomUUID(),
      billingMonth,
      amountKsh: policy.amountKsh,
      dueDate: record.dueDate,
      appliedAt,
      note: `Fixed late rent penalty after the ${policy.paymentWindowDays}-day payment window and ${policy.graceDays} additional grace day${
        policy.graceDays === 1 ? "" : "s"
      }.`
    };
    record.latePenaltyCharges = [...(record.latePenaltyCharges ?? []), charge];
    this.latePenaltyAppliedHandler?.({
      buildingId: record.buildingId,
      houseNumber: record.houseNumber,
      charge: { ...charge }
    });
    settleBalance(record, policy.amountKsh);
    record.updatedAt = appliedAt;
    return true;
  }

  private addPendingPayment(event: RentPaymentEvent): void {
    const key = ledgerKey(event.buildingId, event.houseNumber);
    const current = this.pendingPayments.get(key) ?? [];
    this.pendingPayments.set(key, [event, ...current]);
    this.paymentReferenceIndex.set(event.providerReference, {
      event,
      applied: false
    });
  }

  private applyPendingPayments(buildingId: string, houseNumber: string): boolean {
    const key = ledgerKey(buildingId, houseNumber);
    const record = this.records.get(key);
    if (!record) {
      return false;
    }

    const pendingKeys = [key];
    const legacyKey =
      record.buildingId === RENT_LEGACY_BUILDING_ID
        ? null
        : ledgerKey(RENT_LEGACY_BUILDING_ID, record.houseNumber);
    if (legacyKey) {
      pendingKeys.push(legacyKey);
    }

    const currentBillingMonth = billingMonthFromDateTime(record.dueDate);
    const applicable: RentPaymentEvent[] = [];

    for (const pendingKey of pendingKeys) {
      const pending = this.pendingPayments.get(pendingKey) ?? [];
      const remaining: RentPaymentEvent[] = [];
      for (const event of pending) {
        if (event.billingMonth <= currentBillingMonth) {
          applicable.push(event);
        } else {
          remaining.push(event);
        }
      }

      if (remaining.length > 0) {
        this.pendingPayments.set(pendingKey, remaining);
      } else {
        this.pendingPayments.delete(pendingKey);
      }
    }

    const byOldestFirst = applicable.sort((a, b) =>
      `${a.billingMonth}:${a.paidAt}`.localeCompare(`${b.billingMonth}:${b.paidAt}`)
    );

    if (byOldestFirst.length === 0) {
      return false;
    }

    for (const event of byOldestFirst) {
      const normalizedEvent = {
        ...event,
        buildingId: record.buildingId,
        houseNumber: record.houseNumber
      };
      this.applyPaymentToRecord(record, normalizedEvent);
      this.paymentReferenceIndex.set(normalizedEvent.providerReference, {
        event: normalizedEvent,
        applied: true
      });
    }

    return true;
  }

  private applyPaymentToRecord(record: RentDueRecord, event: RentPaymentEvent) {
    record.payments.unshift({
      ...event,
      buildingId: record.buildingId,
      houseNumber: record.houseNumber
    });
    settleBalance(record, -(event.rentAmountKsh ?? event.amountKsh));
    record.updatedAt = nowIso();

    if (record.balanceKsh === 0 && !record.note?.trim()) {
      record.note = `Rent cleared by ${event.provider.toUpperCase()} payment event.`;
    }
  }

  private findPaymentById(
    buildingId: string,
    houseNumber: string,
    paymentId: string
  ): { event: RentPaymentEvent; applied: boolean } | null {
    const normalizedBuildingId = normalizeBuildingId(buildingId);
    const normalizedHouse = normalizeHouseNumber(houseNumber);
    const normalizedPaymentId = String(paymentId ?? "").trim();
    if (!normalizedPaymentId) {
      return null;
    }

    const scopedKeys = [
      ledgerKey(normalizedBuildingId, normalizedHouse),
      ...(normalizedBuildingId === RENT_LEGACY_BUILDING_ID
        ? []
        : [ledgerKey(RENT_LEGACY_BUILDING_ID, normalizedHouse)])
    ];

    for (const key of scopedKeys) {
      const record = this.records.get(key);
      const event = record?.payments.find((payment) => payment.id === normalizedPaymentId);
      if (event) {
        return {
          event: { ...event },
          applied: true
        };
      }
    }

    for (const key of scopedKeys) {
      const event = this.pendingPayments
        .get(key)
        ?.find((payment) => payment.id === normalizedPaymentId);
      if (event) {
        return {
          event: { ...event },
          applied: false
        };
      }
    }

    return null;
  }

  private emitStateChange(): void {
    if (!this.stateChangeHandler) {
      return;
    }

    const snapshot = this.exportState();
    void Promise.resolve(this.stateChangeHandler(snapshot)).catch((error) => {
      console.error("Failed to persist rent ledger state", error);
    });
  }

  private currentMonthFigures(
    record: RentDueRecord,
    now: Date,
    suppliedPolicy?: RentLatePenaltyPolicy
  ) {
    return this.figuresForMonth(
      record,
      billingMonthFromDateTime(now.toISOString()),
      now,
      suppliedPolicy
    );
  }

  private figuresForMonth(
    record: RentDueRecord,
    month: string,
    now: Date,
    suppliedPolicy?: RentLatePenaltyPolicy
  ) {
    const policy = suppliedPolicy ?? normalizeLatePenaltyPolicy(
      this.latePenaltyPolicyResolver?.(record.buildingId, record.houseNumber)
    );
    const snapshot = this.toSnapshot(record);
    return rentMonthFigures({
      month,
      monthlyRentKsh: snapshot.monthlyRentKsh,
      balanceKsh: snapshot.balanceKsh,
      cycleMonth: snapshot.currentBillingMonth,
      cycleDueDate: snapshot.dueDate,
      now,
      schedulePolicy: schedulePolicy(policy),
      isBilled: (billingMonth) =>
        !this.billingHoldPredicate?.({
          buildingId: record.buildingId,
          houseNumber: record.houseNumber,
          billingMonth,
          dueDate: record.dueDate
        }),
      latePenaltyCharges: snapshot.latePenaltyCharges,
      payments: record.payments
    });
  }

  private toSnapshot(record: RentDueRecord): RentDueSnapshot {
    const dueDate = toUtcDate(record.dueDate);
    const safeDueDate = Number.isNaN(dueDate.getTime()) ? new Date() : dueDate;
    const daysToDue = dayDiff(new Date(), safeDueDate);
    const policy = normalizeLatePenaltyPolicy(
      this.latePenaltyPolicyResolver?.(record.buildingId, record.houseNumber)
    );
    const policySchedule = schedulePolicy(policy);
    const schedule = rentSchedule(record.dueDate, policySchedule);
    const overdueStartsAtDate = schedule.payBy ?? safeDueDate;
    const stage = rentStage(record.dueDate, new Date(), policySchedule);
    const balanceKsh = Math.max(0, Number(record.balanceKsh ?? 0));
    const monthlyRentKsh = Math.max(0, Number(record.monthlyRentKsh ?? 0));
    const currentBillingMonth = billingMonthFromDateTime(record.dueDate);
    const currentMonthLatePenaltyKsh = (record.latePenaltyCharges ?? [])
      .filter((charge) => charge.billingMonth === currentBillingMonth)
      .reduce((sum, charge) => sum + Math.max(0, Number(charge.amountKsh ?? 0)), 0);
    const totalLatePenaltyKsh = (record.latePenaltyCharges ?? []).reduce(
      (sum, charge) => sum + Math.max(0, Number(charge.amountKsh ?? 0)),
      0
    );
    const currentCycleChargeKsh = monthlyRentKsh + currentMonthLatePenaltyKsh;
    const currentMonthOutstandingKsh =
      currentCycleChargeKsh > 0 ? Math.min(balanceKsh, currentCycleChargeKsh) : balanceKsh;
    const currentMonthPaidKsh =
      currentCycleChargeKsh > 0
        ? Math.max(0, currentCycleChargeKsh - currentMonthOutstandingKsh)
        : 0;
    const totalPaidKsh = record.payments.reduce(
      (sum, payment) => sum + Math.max(0, Number(payment.rentAmountKsh ?? payment.amountKsh ?? 0)),
      0
    );

    const paymentStatus: RentDueSnapshot["paymentStatus"] =
      currentCycleChargeKsh <= 0
        ? balanceKsh <= 0
          ? "paid"
          : "not_paid"
        : currentMonthOutstandingKsh <= 0
          ? "paid"
          : currentMonthOutstandingKsh >= currentCycleChargeKsh
            ? "not_paid"
            : "partial";

    return {
      buildingId: record.buildingId,
      houseNumber: record.houseNumber,
      monthlyRentKsh,
      balanceKsh,
      creditKsh: Math.max(0, Number(record.creditKsh ?? 0)),
      dueDate: record.dueDate,
      note: record.note,
      updatedAt: record.updatedAt,
      payments: [...record.payments],
      latePenaltyCharges: [...(record.latePenaltyCharges ?? [])],
      balanceSets: record.balanceSets ? [...record.balanceSets] : undefined,
      // The configured payment window and grace period determine this status.
      status:
        balanceKsh <= 0
          ? "clear"
          : balanceKsh > currentMonthOutstandingKsh ||
              stage === "overdue" ||
              stage === "late"
            ? "overdue"
            : "due_soon",
      paymentStatus,
      currentBillingMonth,
      paidAmountKsh: currentMonthPaidKsh,
      currentMonthPaidKsh,
      currentMonthOutstandingKsh,
      arrearsKsh: Math.max(0, balanceKsh - currentMonthOutstandingKsh),
      totalPaidKsh,
      currentMonthLatePenaltyKsh,
      totalLatePenaltyKsh,
      graceDays: policy.graceDays,
      overdueStartsAt: overdueStartsAtDate.toISOString(),
      daysToOverdue: dayDiff(new Date(), overdueStartsAtDate),
      daysToDue
    };
  }
}
