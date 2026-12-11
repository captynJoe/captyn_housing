import { Prisma } from "@prisma/client";
import type {
  BuildingConfiguration,
  PrismaClient,
  UtilityBillingMode,
  WifiAccessMode
} from "@prisma/client";
import type { Building } from "../domain/types.js";
import type { LeaseDocument } from "./leaseDocument.js";
import type { BuildingPaymentAccessRecord } from "./paymentAccessService.js";
import { withBuildingSetup, type BuildingSetupStep } from "./buildingSetup.js";

export type BuildingConfigurationRecord = {
  buildingId: string;
  rentEnabled: boolean;
  waterEnabled: boolean;
  electricityEnabled: boolean;
  wifiEnabled: boolean;
  tenantApplicationsEnabled: boolean;
  tenantAgreementsEnabled: boolean;
  incidentsEnabled: boolean;
  maintenanceEnabled: boolean;
  caretakerEnabled: boolean;
  expenditureTrackingEnabled: boolean;
  utilityBillingMode: UtilityBillingMode;
  defaultWaterRatePerUnitKsh: number | null;
  defaultElectricityRatePerUnitKsh: number | null;
  defaultWaterFixedChargeKsh: number | null;
  defaultElectricityFixedChargeKsh: number | null;
  defaultCombinedUtilityChargeKsh: number | null;
  defaultMonthlyRentKsh: number | null;
  defaultRentDueDay: number | null;
  meterReadingDay: number | null;
  includedWaterUnits: number | null;
  includedElectricityUnits: number | null;
  utilityBalanceVisibleDays: number;
  rentPaymentWindowDays: number;
  rentGraceDays: number;
  lateRentPenaltyEnabled: boolean;
  lateRentPenaltyAmountKsh: number;
  allowManualRentPosting: boolean;
  allowManualUtilityPosting: boolean;
  wifiAccessMode: WifiAccessMode;
  reminderPolicy?: Prisma.JsonValue | null;
  onboardingPolicy?: Prisma.JsonValue | null;
  agreementPolicy?: Prisma.JsonValue | null;
  metadata?: Prisma.JsonValue | null;
  updatedByRole?: string;
  updatedByUserId?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export interface UpdateBuildingConfigurationInput {
  rentEnabled?: boolean;
  waterEnabled?: boolean;
  electricityEnabled?: boolean;
  wifiEnabled?: boolean;
  tenantApplicationsEnabled?: boolean;
  tenantAgreementsEnabled?: boolean;
  incidentsEnabled?: boolean;
  maintenanceEnabled?: boolean;
  caretakerEnabled?: boolean;
  expenditureTrackingEnabled?: boolean;
  utilityBillingMode?: UtilityBillingMode;
  defaultWaterRatePerUnitKsh?: number | null;
  defaultElectricityRatePerUnitKsh?: number | null;
  defaultWaterFixedChargeKsh?: number | null;
  defaultElectricityFixedChargeKsh?: number | null;
  defaultCombinedUtilityChargeKsh?: number | null;
  defaultMonthlyRentKsh?: number | null;
  defaultRentDueDay?: number | null;
  meterReadingDay?: number | null;
  includedWaterUnits?: number | null;
  includedElectricityUnits?: number | null;
  utilityBalanceVisibleDays?: number;
  rentPaymentWindowDays?: number;
  rentGraceDays?: number;
  lateRentPenaltyEnabled?: boolean;
  lateRentPenaltyAmountKsh?: number;
  allowManualRentPosting?: boolean;
  allowManualUtilityPosting?: boolean;
  wifiAccessMode?: WifiAccessMode;
  metadata?: Prisma.InputJsonValue;
  note?: string;
}

interface UpdateActor {
  role?: string;
  userId?: string;
}

const DEFAULT_CONFIG = {
  rentEnabled: true,
  waterEnabled: true,
  electricityEnabled: true,
  wifiEnabled: false,
  tenantApplicationsEnabled: true,
  tenantAgreementsEnabled: true,
  incidentsEnabled: true,
  maintenanceEnabled: true,
  caretakerEnabled: false,
  expenditureTrackingEnabled: false,
  utilityBillingMode: "metered" as UtilityBillingMode,
  defaultWaterRatePerUnitKsh: 150 as number | null,
  defaultElectricityRatePerUnitKsh: null as number | null,
  defaultWaterFixedChargeKsh: null as number | null,
  defaultElectricityFixedChargeKsh: null as number | null,
  defaultCombinedUtilityChargeKsh: null as number | null,
  defaultMonthlyRentKsh: null as number | null,
  defaultRentDueDay: null as number | null,
  meterReadingDay: null as number | null,
  includedWaterUnits: null as number | null,
  includedElectricityUnits: null as number | null,
  utilityBalanceVisibleDays: 7,
  rentPaymentWindowDays: 5,
  rentGraceDays: 5,
  lateRentPenaltyEnabled: false,
  lateRentPenaltyAmountKsh: 0,
  allowManualRentPosting: true,
  allowManualUtilityPosting: true,
  wifiAccessMode: "disabled" as WifiAccessMode
};

function mapConfig(value: BuildingConfiguration): BuildingConfigurationRecord {
  return {
    buildingId: value.buildingId,
    rentEnabled: value.rentEnabled,
    waterEnabled: value.waterEnabled,
    electricityEnabled: value.electricityEnabled,
    wifiEnabled: value.wifiEnabled,
    tenantApplicationsEnabled: value.tenantApplicationsEnabled,
    tenantAgreementsEnabled: value.tenantAgreementsEnabled,
    incidentsEnabled: value.incidentsEnabled,
    maintenanceEnabled: value.maintenanceEnabled,
    caretakerEnabled: value.caretakerEnabled,
    expenditureTrackingEnabled: value.expenditureTrackingEnabled,
    utilityBillingMode: value.utilityBillingMode,
    defaultWaterRatePerUnitKsh: value.defaultWaterRatePerUnitKsh,
    defaultElectricityRatePerUnitKsh: value.defaultElectricityRatePerUnitKsh,
    defaultWaterFixedChargeKsh: value.defaultWaterFixedChargeKsh,
    defaultElectricityFixedChargeKsh: value.defaultElectricityFixedChargeKsh,
    defaultCombinedUtilityChargeKsh: value.defaultCombinedUtilityChargeKsh,
    defaultMonthlyRentKsh: value.defaultMonthlyRentKsh,
    defaultRentDueDay: value.defaultRentDueDay,
    meterReadingDay: value.meterReadingDay,
    includedWaterUnits: value.includedWaterUnits ?? null,
    includedElectricityUnits: value.includedElectricityUnits ?? null,
    utilityBalanceVisibleDays: value.utilityBalanceVisibleDays,
    rentPaymentWindowDays: value.rentPaymentWindowDays,
    rentGraceDays: value.rentGraceDays,
    lateRentPenaltyEnabled: value.lateRentPenaltyEnabled,
    lateRentPenaltyAmountKsh: value.lateRentPenaltyAmountKsh,
    allowManualRentPosting: value.allowManualRentPosting,
    allowManualUtilityPosting: value.allowManualUtilityPosting,
    wifiAccessMode: value.wifiAccessMode,
    reminderPolicy: value.reminderPolicy,
    onboardingPolicy: value.onboardingPolicy,
    agreementPolicy: value.agreementPolicy,
    metadata: value.metadata,
    updatedByRole: value.updatedByRole ?? undefined,
    updatedByUserId: value.updatedByUserId ?? undefined,
    note: value.note ?? undefined,
    createdAt: value.createdAt.toISOString(),
    updatedAt: value.updatedAt.toISOString()
  };
}

function normalizeOptionalNonNegativeNumber(value: number | null | undefined): number | null | undefined {
  if (value == null) {
    return value;
  }

  const normalized = Number(value);
  if (!Number.isFinite(normalized)) {
    return 0;
  }

  return Math.max(0, normalized);
}

export function toPaymentAccessRecord(
  value: BuildingConfigurationRecord
): BuildingPaymentAccessRecord {
  return {
    buildingId: value.buildingId,
    rentEnabled: value.rentEnabled,
    waterEnabled: value.waterEnabled,
    electricityEnabled: value.electricityEnabled,
    updatedAt: value.updatedAt,
    updatedByRole: value.updatedByRole,
    updatedByUserId: value.updatedByUserId,
    note: value.note
  };
}

// Features a landlord can switch off per building. Every route that offers one
// checks it, and the apps hide what is off.
export type BuildingModuleKey =
  | "tenantApplications"
  | "tenantAgreements"
  | "maintenance"
  | "incidents"
  | "caretaker"
  | "expenseTracking"
  | "manualRentPosting"
  | "manualUtilityPosting";

export type BuildingModules = Record<BuildingModuleKey, boolean>;

// Buildings without a saved configuration keep everything on.
export const ALL_BUILDING_MODULES_ON: BuildingModules = {
  tenantApplications: true,
  tenantAgreements: true,
  maintenance: true,
  incidents: true,
  caretaker: true,
  expenseTracking: true,
  manualRentPosting: true,
  manualUtilityPosting: true
};

export const BUILDING_MODULE_OFF_MESSAGES: Record<BuildingModuleKey, string> = {
  tenantApplications: "This building isn't taking sign-ups. Ask management to add you.",
  tenantAgreements: "Agreement acknowledgment is off for this building.",
  maintenance: "Repair requests are off for this building.",
  incidents: "Security reports are off for this building.",
  caretaker: "Caretaker access is off for this building.",
  expenseTracking: "Expense tracking is off for this building.",
  manualRentPosting: "Recording rent payments by hand is off for this building.",
  manualUtilityPosting: "Recording utility payments by hand is off for this building."
};

export function toBuildingModules(value: BuildingConfigurationRecord): BuildingModules {
  return {
    tenantApplications: value.tenantApplicationsEnabled,
    tenantAgreements: value.tenantAgreementsEnabled,
    maintenance: value.maintenanceEnabled,
    incidents: value.incidentsEnabled,
    caretaker: value.caretakerEnabled,
    expenseTracking: value.expenditureTrackingEnabled,
    manualRentPosting: value.allowManualRentPosting,
    manualUtilityPosting: value.allowManualUtilityPosting
  };
}

export class BuildingConfigurationService {
  constructor(private readonly prisma: PrismaClient) {}

  async ensureDefaultsForBuildings(buildings: Array<Pick<Building, "id">>): Promise<void> {
    if (buildings.length === 0) {
      return;
    }

    await this.prisma.$transaction(
      buildings.map((building) =>
        this.prisma.buildingConfiguration.upsert({
          where: { buildingId: building.id },
          update: {},
          create: {
            buildingId: building.id,
            ...DEFAULT_CONFIG
          }
        })
      )
    );
  }

  async listForBuildings(buildingIds: string[]): Promise<BuildingConfigurationRecord[]> {
    if (buildingIds.length === 0) {
      return [];
    }

    const rows = await this.prisma.buildingConfiguration.findMany({
      where: { buildingId: { in: buildingIds } },
      orderBy: { buildingId: "asc" }
    });

    return rows.map(mapConfig);
  }

  async getForBuilding(buildingId: string): Promise<BuildingConfigurationRecord | null> {
    const row = await this.prisma.buildingConfiguration.findUnique({
      where: { buildingId }
    });

    return row ? mapConfig(row) : null;
  }

  async syncLegacyPaymentAccess(records: BuildingPaymentAccessRecord[]): Promise<void> {
    if (records.length === 0) {
      return;
    }

    const knownBuildingIds = new Set(
      (
        await this.prisma.building.findMany({
          where: {
            id: {
              in: records.map((row) => row.buildingId)
            }
          },
          select: { id: true }
        })
      ).map((item) => item.id)
    );
    const validRecords = records.filter((row) => knownBuildingIds.has(row.buildingId));
    if (validRecords.length === 0) {
      return;
    }

    await this.prisma.$transaction(
      validRecords.map((row) =>
        this.prisma.buildingConfiguration.upsert({
          where: { buildingId: row.buildingId },
          // Existing database settings are canonical; legacy data only seeds new rows.
          update: {},
          create: {
            buildingId: row.buildingId,
            ...DEFAULT_CONFIG,
            rentEnabled: row.rentEnabled,
            waterEnabled: row.waterEnabled,
            electricityEnabled: row.electricityEnabled,
            updatedByRole: row.updatedByRole,
            updatedByUserId: row.updatedByUserId,
            note: row.note
          }
        })
      )
    );
  }

  // Sets or clears the building's lease PDF without touching its other settings.
  async setLeaseDocument(
    buildingId: string,
    document: LeaseDocument | null,
    actor?: UpdateActor
  ): Promise<BuildingConfigurationRecord> {
    const agreementPolicy = document
      ? ({ ...document } as unknown as Prisma.InputJsonValue)
      : Prisma.DbNull;
    const row = await this.prisma.buildingConfiguration.upsert({
      where: { buildingId },
      update: {
        agreementPolicy,
        updatedByRole: actor?.role ?? null,
        updatedByUserId: actor?.userId ?? null
      },
      create: {
        buildingId,
        ...DEFAULT_CONFIG,
        agreementPolicy,
        updatedByRole: actor?.role ?? null,
        updatedByUserId: actor?.userId ?? null
      }
    });
    return mapConfig(row);
  }

  async updateForBuilding(
    buildingId: string,
    input: UpdateBuildingConfigurationInput,
    actor?: UpdateActor
  ): Promise<BuildingConfigurationRecord> {
    const normalizedDefaultWaterRatePerUnitKsh = normalizeOptionalNonNegativeNumber(
      input.defaultWaterRatePerUnitKsh
    );
    const normalizedDefaultElectricityRatePerUnitKsh =
      normalizeOptionalNonNegativeNumber(input.defaultElectricityRatePerUnitKsh);
    const normalizedDefaultWaterFixedChargeKsh = normalizeOptionalNonNegativeNumber(
      input.defaultWaterFixedChargeKsh
    );
    const normalizedDefaultElectricityFixedChargeKsh = normalizeOptionalNonNegativeNumber(
      input.defaultElectricityFixedChargeKsh
    );
    const normalizedDefaultCombinedUtilityChargeKsh =
      input.defaultCombinedUtilityChargeKsh == null
        ? input.defaultCombinedUtilityChargeKsh
        : Math.max(0, Math.round(Number(input.defaultCombinedUtilityChargeKsh) || 0));
    const normalizedDefaultMonthlyRentKsh =
      input.defaultMonthlyRentKsh == null
        ? input.defaultMonthlyRentKsh
        : Math.max(0, Math.round(Number(input.defaultMonthlyRentKsh) || 0));
    const normalizedDefaultRentDueDay =
      input.defaultRentDueDay == null
        ? input.defaultRentDueDay
        : Math.min(31, Math.max(1, Math.round(Number(input.defaultRentDueDay) || 1)));
    const normalizedMeterReadingDay =
      input.meterReadingDay == null
        ? input.meterReadingDay
        : Math.min(31, Math.max(1, Math.round(Number(input.meterReadingDay) || 1)));
    const normalizeIncludedUnits = (value: number | null | undefined) =>
      value == null ? value : Math.min(100_000, Math.max(0, Number(value) || 0));
    const normalizedIncludedWaterUnits = normalizeIncludedUnits(input.includedWaterUnits);
    const normalizedIncludedElectricityUnits = normalizeIncludedUnits(
      input.includedElectricityUnits
    );
    const normalizedLateRentPenaltyAmountKsh =
      input.lateRentPenaltyAmountKsh == null
        ? input.lateRentPenaltyAmountKsh
        : Math.max(0, Math.round(Number(input.lateRentPenaltyAmountKsh) || 0));

    const row = await this.prisma.buildingConfiguration.upsert({
      where: { buildingId },
      update: {
        ...input,
        defaultWaterRatePerUnitKsh: normalizedDefaultWaterRatePerUnitKsh,
        defaultElectricityRatePerUnitKsh: normalizedDefaultElectricityRatePerUnitKsh,
        defaultWaterFixedChargeKsh: normalizedDefaultWaterFixedChargeKsh,
        defaultElectricityFixedChargeKsh: normalizedDefaultElectricityFixedChargeKsh,
        defaultCombinedUtilityChargeKsh: normalizedDefaultCombinedUtilityChargeKsh,
        defaultMonthlyRentKsh: normalizedDefaultMonthlyRentKsh,
        defaultRentDueDay: normalizedDefaultRentDueDay,
        meterReadingDay: normalizedMeterReadingDay,
        includedWaterUnits: normalizedIncludedWaterUnits,
        includedElectricityUnits: normalizedIncludedElectricityUnits,
        lateRentPenaltyAmountKsh: normalizedLateRentPenaltyAmountKsh,
        updatedByRole: actor?.role ?? null,
        updatedByUserId: actor?.userId ?? null,
        note: input.note?.trim() || null
      },
      create: {
        buildingId,
        ...DEFAULT_CONFIG,
        ...input,
        defaultWaterRatePerUnitKsh: normalizedDefaultWaterRatePerUnitKsh,
        defaultElectricityRatePerUnitKsh: normalizedDefaultElectricityRatePerUnitKsh,
        defaultWaterFixedChargeKsh: normalizedDefaultWaterFixedChargeKsh,
        defaultElectricityFixedChargeKsh: normalizedDefaultElectricityFixedChargeKsh,
        defaultCombinedUtilityChargeKsh: normalizedDefaultCombinedUtilityChargeKsh,
        defaultMonthlyRentKsh: normalizedDefaultMonthlyRentKsh,
        defaultRentDueDay: normalizedDefaultRentDueDay,
        meterReadingDay: normalizedMeterReadingDay,
        includedWaterUnits: normalizedIncludedWaterUnits,
        includedElectricityUnits: normalizedIncludedElectricityUnits,
        lateRentPenaltyAmountKsh: normalizedLateRentPenaltyAmountKsh,
        updatedByRole: actor?.role,
        updatedByUserId: actor?.userId,
        note: input.note?.trim() || undefined
      }
    });

    return mapConfig(row);
  }

  // Starts, moves on, or finishes the first-run setup for a building.
  async updateSetup(
    buildingId: string,
    change: { step?: BuildingSetupStep; complete?: boolean },
    actor?: UpdateActor
  ): Promise<BuildingConfigurationRecord> {
    const existing = await this.prisma.buildingConfiguration.findUnique({
      where: { buildingId },
      select: { metadata: true }
    });
    const metadata = withBuildingSetup(existing?.metadata, change) as Prisma.InputJsonValue;
    const row = await this.prisma.buildingConfiguration.upsert({
      where: { buildingId },
      update: {
        metadata,
        updatedByRole: actor?.role ?? null,
        updatedByUserId: actor?.userId ?? null
      },
      create: {
        buildingId,
        ...DEFAULT_CONFIG,
        metadata,
        updatedByRole: actor?.role ?? null,
        updatedByUserId: actor?.userId ?? null
      }
    });
    return mapConfig(row);
  }

  async listCombinedChargeBuildingIds(): Promise<string[]> {
    const rows = await this.prisma.buildingConfiguration.findMany({
      where: { utilityBillingMode: "combined_charge" },
      select: { buildingId: true }
    });

    return rows.map((item) => item.buildingId);
  }
}
