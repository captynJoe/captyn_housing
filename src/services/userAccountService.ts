import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import type {
  LandlordAccessRequestStatus,
  Prisma,
  PrismaClient,
  TenantApplicationStatus,
  UserRole
} from "@prisma/client";
import type {
  AccountChangePasswordInput,
  AdminRevokeLandlordInput,
  CreateLandlordAccessRequestInput,
  LandlordDirectTenantCreateInput,
  LandlordTenantAgreementDraftSaveInput,
  LandlordDecisionInput,
  OwnerStaffCreateInput,
  OwnerStaffDisableInput,
  ResidentChangePasswordInput,
  ResidentPasswordSetupInput,
  ResidentPhoneLoginInput,
  ReviewLandlordAccessRequestInput,
  TenantAgreementUpsertInput,
  TenantApplicationInput,
  UserLoginInput,
  UserRegisterInput
} from "../validation/schemas.js";
import { INTERNAL_EMAIL_DOMAIN } from "../lib/brand.js";

type LoginRateRecord = {
  attempts: number;
  resetAt: number;
};

export const OWNER_STAFF_LIMIT = 3;

export interface AuthenticatedUserSession {
  token: string;
  userId: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  expiresAt: string;
  mustChangePassword: boolean;
  residentTenancyId?: string;
  assignedBuildingIds?: string[];
}

type LandlordApplicationActor = {
  role: UserRole | "caretaker";
  userId?: string | null;
  visibleBuildingIds?: Set<string> | null;
};

export interface ResidentPhoneSessionResult {
  session: AuthenticatedUserSession;
  tenancyId: string;
  buildingId: string;
  houseNumber: string;
}

export interface UserAccountServiceOptions {
  sessionTtlHours?: number;
  loginWindowMs?: number;
  loginMaxAttempts?: number;
}

function nowMs(): number {
  return Date.now();
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeKenyaPhone(phoneNumber: string): string {
  const normalized = phoneNumber.replace(/[\s-]/g, "").trim();

  if (normalized.startsWith("+254")) return normalized;
  if (normalized.startsWith("254")) return `+${normalized}`;
  if (normalized.startsWith("0")) return `+254${normalized.slice(1)}`;
  return normalized;
}

function normalizeHouseNumber(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeOptionalText(value: string | null | undefined): string | undefined {
  const normalized = String(value ?? "").trim();
  return normalized.length > 0 ? normalized : undefined;
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return [
    ...new Set(
      value
        .map((item) => String(item ?? "").trim())
        .filter(Boolean)
    )
  ];
}

function isMissingTenantApplicationIdentityColumnsError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";

  if (code !== "P2022") {
    return false;
  }

  return /TenantApplication\.(identityType|identityNumber|occupationStatus|occupationLabel)/i.test(
    message
  );
}

function toDateOnlyString(value: Date | null | undefined): string | undefined {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return undefined;
  }

  return value.toISOString().slice(0, 10);
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createSessionToken(): string {
  return randomBytes(32).toString("hex");
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${digest}`;
}

function verifyPassword(password: string, encodedHash: string): boolean {
  const [algo, salt, digestHex] = encodedHash.split("$");
  if (algo !== "scrypt" || !salt || !digestHex) {
    return false;
  }

  const expected = Buffer.from(digestHex, "hex");
  const derived = scryptSync(password, salt, expected.length);
  if (expected.length !== derived.length) {
    return false;
  }

  return timingSafeEqual(expected, derived);
}

function mapRoleValue(value: string): UserRole {
  switch (value) {
    case "tenant":
    case "landlord":
    case "staff":
    case "admin":
    case "root_admin":
      return value;
    default:
      return "tenant";
  }
}

function isOwnerStaffUserRole(role: UserRole | string): boolean {
  return role === "landlord" || role === "staff";
}

function isManagementApplicationRole(role: UserRole | "caretaker" | string): boolean {
  return (
    isOwnerStaffUserRole(role) ||
    role === "admin" ||
    role === "root_admin" ||
    role === "caretaker"
  );
}

type LandlordAccessRequestWithActors = Prisma.LandlordAccessRequestGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        fullName: true;
        email: true;
        phone: true;
        role: true;
      };
    };
    reviewedBy: {
      select: {
        id: true;
        fullName: true;
        email: true;
        role: true;
      };
    };
  };
}>;

type TenantAgreementRecord = Prisma.TenantAgreementGetPayload<{
  select: {
    id: true;
    tenancyId: true;
    buildingId: true;
    houseNumber: true;
    residentUserId: true;
    identityType: true;
    identityNumber: true;
    identityDocumentUrls: true;
    occupationStatus: true;
    occupationLabel: true;
    organizationName: true;
    organizationLocation: true;
    studentRegistrationNumber: true;
    sponsorName: true;
    sponsorPhone: true;
    emergencyContactName: true;
    emergencyContactPhone: true;
    messageRecipientPhones: true;
    roommatePhones: true;
    roommateRentShareKsh: true;
    roommateSince: true;
    leaseStartDate: true;
    leaseEndDate: true;
    monthlyRentKsh: true;
    depositKsh: true;
    depositPaidKsh: true;
    utilityDepositKsh: true;
    utilityDepositPaidKsh: true;
    paymentDueDay: true;
    specialTerms: true;
    status: true;
    acceptanceMethod: true;
    acceptedAt: true;
    acceptedByUserId: true;
    acceptedByName: true;
    acceptanceNote: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

function mapLandlordAccessRequest(record: LandlordAccessRequestWithActors) {
  return {
    id: record.id,
    status: record.status,
    reason: record.reason ?? undefined,
    reviewerNote: record.reviewerNote ?? undefined,
    requestedAt: record.requestedAt.toISOString(),
    reviewedAt: record.reviewedAt?.toISOString(),
    user: {
      id: record.user.id,
      fullName: record.user.fullName,
      email: record.user.email,
      phone: record.user.phone,
      role: record.user.role
    },
    reviewedBy: record.reviewedBy
      ? {
          id: record.reviewedBy.id,
          fullName: record.reviewedBy.fullName,
          email: record.reviewedBy.email,
          role: record.reviewedBy.role
        }
      : null
  };
}

function mapTenantAgreement(record: TenantAgreementRecord) {
  return {
    id: record.id,
    tenancyId: record.tenancyId,
    buildingId: record.buildingId,
    houseNumber: record.houseNumber,
    residentUserId: record.residentUserId,
    identityType: record.identityType ?? undefined,
    identityNumber: record.identityNumber ?? undefined,
    identityDocumentUrls: normalizeStringList(record.identityDocumentUrls),
    occupationStatus: record.occupationStatus ?? undefined,
    occupationLabel: record.occupationLabel ?? undefined,
    organizationName: record.organizationName ?? undefined,
    organizationLocation: record.organizationLocation ?? undefined,
    studentRegistrationNumber: record.studentRegistrationNumber ?? undefined,
    sponsorName: record.sponsorName ?? undefined,
    sponsorPhone: record.sponsorPhone ?? undefined,
    emergencyContactName: record.emergencyContactName ?? undefined,
    emergencyContactPhone: record.emergencyContactPhone ?? undefined,
    messageRecipientPhones: normalizeStringList(record.messageRecipientPhones).slice(0, 2),
    roommatePhones: normalizeStringList(record.roommatePhones).slice(0, 2),
    roommateRentShareKsh: record.roommateRentShareKsh ?? undefined,
    roommateSince: record.roommateSince?.toISOString(),
    leaseStartDate: toDateOnlyString(record.leaseStartDate),
    leaseEndDate: toDateOnlyString(record.leaseEndDate),
    monthlyRentKsh: record.monthlyRentKsh ?? undefined,
    depositKsh: record.depositKsh ?? undefined,
    depositPaidKsh: record.depositPaidKsh ?? undefined,
    utilityDepositKsh: record.utilityDepositKsh ?? undefined,
    utilityDepositPaidKsh: record.utilityDepositPaidKsh ?? undefined,
    paymentDueDay: record.paymentDueDay ?? undefined,
    specialTerms: record.specialTerms ?? undefined,
    status: record.status,
    acceptanceMethod: record.acceptanceMethod ?? undefined,
    acceptedAt: record.acceptedAt?.toISOString(),
    acceptedByUserId: record.acceptedByUserId ?? undefined,
    acceptedByName: record.acceptedByName ?? undefined,
    acceptanceNote: record.acceptanceNote ?? undefined,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString()
  };
}

export class UserAccountService {
  private readonly sessionTtlHours: number;
  private readonly loginWindowMs: number;
  private readonly loginMaxAttempts: number;
  private readonly loginRateByEmail = new Map<string, LoginRateRecord>();
  private readonly loginRateByPhone = new Map<string, LoginRateRecord>();

  constructor(
    private readonly prisma: PrismaClient,
    options: UserAccountServiceOptions = {}
  ) {
    this.sessionTtlHours = Math.max(1, Math.floor(options.sessionTtlHours ?? 24));
    this.loginWindowMs = Math.max(60_000, Math.floor(options.loginWindowMs ?? 15 * 60 * 1000));
    this.loginMaxAttempts = Math.max(3, Math.floor(options.loginMaxAttempts ?? 8));
  }

  async register(input: UserRegisterInput) {
    await this.purgeExpiredSessions();

    const email = normalizeEmail(input.email);
    const phone = normalizeKenyaPhone(input.phoneNumber);
    const passwordHash = hashPassword(input.password);

    const existing = await this.prisma.housingUser.findFirst({
      where: {
        OR: [{ email }, { phone }]
      },
      select: { id: true, email: true, phone: true }
    });

    if (existing) {
      if (existing.email === email) {
        throw new Error("EMAIL_ALREADY_EXISTS");
      }
      throw new Error("PHONE_ALREADY_EXISTS");
    }

    const created = await this.prisma.housingUser.create({
      data: {
        fullName: input.fullName.trim(),
        email,
        phone,
        passwordHash,
        role: "tenant",
        status: "active"
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true
      }
    });

    return {
      id: created.id,
      fullName: created.fullName,
      email: created.email,
      phone: created.phone,
      role: created.role,
      createdAt: created.createdAt.toISOString()
    };
  }

  // A landlord who signed up from the login page. The phone was confirmed by SMS
  // code before this runs.
  async registerLandlord(input: { fullName: string; phone: string; email?: string; password: string }) {
    const phone = normalizeKenyaPhone(input.phone);
    const email = input.email?.trim()
      ? normalizeEmail(input.email)
      : `landlord.${phone.replace(/\D/g, "")}.${randomUUID().slice(0, 8)}@landlord.${INTERNAL_EMAIL_DOMAIN}`;

    const existing = await this.prisma.housingUser.findFirst({
      where: { OR: [{ email }, { phone }] },
      select: { email: true }
    });
    if (existing) {
      throw new Error(existing.email === email ? "EMAIL_ALREADY_EXISTS" : "PHONE_ALREADY_EXISTS");
    }

    const created = await this.prisma.housingUser.create({
      data: {
        fullName: input.fullName.trim(),
        email,
        phone,
        passwordHash: hashPassword(input.password),
        role: "landlord",
        status: "active"
      },
      select: { id: true, fullName: true, phone: true, createdAt: true }
    });
    return { ...created, createdAt: created.createdAt.toISOString() };
  }

  async listOwnerStaffUsers(ownerUserId?: string) {
    const rows = await this.prisma.housingUser.findMany({
      where: {
        role: "staff",
        status: "active",
        ...(ownerUserId ? {
          staffAssignments: { some: { building: { landlordUserId: ownerUserId } } }
        } : {})
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        requirePasswordChange: true,
        createdAt: true,
        updatedAt: true,
        staffAssignments: {
          where: ownerUserId ? { building: { landlordUserId: ownerUserId } } : undefined,
          select: { buildingId: true, building: { select: { name: true } } }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    return {
      users: rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        role: row.role,
        status: row.status,
        mustChangePassword: Boolean(row.requirePasswordChange),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        assignedBuildingIds: row.staffAssignments.map((item) => item.buildingId),
        assignedBuildings: row.staffAssignments.map((item) => ({ id: item.buildingId, name: item.building.name }))
      })),
      limit: OWNER_STAFF_LIMIT,
      remaining: Math.max(0, OWNER_STAFF_LIMIT - rows.length)
    };
  }

  async listLandlordAndStaffUsers(buildingId?: string) {
    const rows = await this.prisma.housingUser.findMany({
      where: {
        role: { in: ["landlord", "staff"] },
        status: "active",
        ...(buildingId ? {
          OR: [
            { role: "landlord", ownedBuildings: { some: { id: buildingId } } },
            { role: "staff", staffAssignments: { some: { buildingId } } }
          ]
        } : {})
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        requirePasswordChange: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: "asc" }
    });

    return {
      users: rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        role: row.role,
        status: row.status,
        mustChangePassword: Boolean(row.requirePasswordChange),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString()
      }))
    };
  }

  async getPrimaryLandlordUser() {
    const user = await this.prisma.housingUser.findFirst({
      where: {
        role: "landlord",
        status: "active"
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        requirePasswordChange: true
      },
      orderBy: { createdAt: "asc" }
    });

    if (!user) {
      return null;
    }

    return user;
  }

  async createSessionForUserId(
    userId: string,
    options: { residentTenancyId?: string } = {}
  ): Promise<AuthenticatedUserSession | null> {
    await this.purgeExpiredSessions();

    const user = await this.prisma.housingUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        requirePasswordChange: true,
        status: true
      }
    });

    if (!user || user.status !== "active") {
      return null;
    }

    return this.issueSessionForUser(user, options);
  }

  async createOwnerStaffUser(input: OwnerStaffCreateInput, ownerUserId: string) {
    await this.purgeExpiredSessions();

    const buildingIds = [...new Set(input.buildingIds)];
    if (!ownerUserId || buildingIds.length === 0) {
      throw new Error("OWNER_STAFF_BUILDINGS_REQUIRED");
    }
    const ownedBuildings = await this.prisma.building.findMany({
      where: { id: { in: buildingIds }, landlordUserId: ownerUserId },
      select: { id: true }
    });
    if (ownedBuildings.length !== buildingIds.length) {
      throw new Error("OWNER_STAFF_BUILDING_ACCESS_DENIED");
    }
    const currentActiveCount = await this.prisma.housingUser.count({
      where: {
        role: "staff",
        status: "active",
        staffAssignments: { some: { building: { landlordUserId: ownerUserId } } }
      }
    });
    if (currentActiveCount >= OWNER_STAFF_LIMIT) {
      throw new Error("OWNER_STAFF_LIMIT_REACHED");
    }

    const email = normalizeEmail(input.email);
    const phone = normalizeKenyaPhone(input.phoneNumber);
    const existing = await this.prisma.housingUser.findFirst({
      where: {
        OR: [{ email }, { phone }]
      },
      select: { id: true, email: true, phone: true }
    });

    if (existing) {
      if (existing.email === email) {
        throw new Error("EMAIL_ALREADY_EXISTS");
      }
      throw new Error("PHONE_ALREADY_EXISTS");
    }

    const created = await this.prisma.housingUser.create({
      data: {
        fullName: input.fullName.trim(),
        email,
        phone,
        passwordHash: hashPassword(input.temporaryPassword),
        requirePasswordChange: true,
        role: "staff",
        status: "active",
        staffAssignments: { create: buildingIds.map((buildingId) => ({ buildingId })) }
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        requirePasswordChange: true,
        createdAt: true,
        updatedAt: true,
        staffAssignments: { select: { buildingId: true } }
      }
    });

    return {
      id: created.id,
      fullName: created.fullName,
      email: created.email,
      phone: created.phone,
      role: created.role,
      status: created.status,
      mustChangePassword: Boolean(created.requirePasswordChange),
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
      assignedBuildingIds: created.staffAssignments.map((item) => item.buildingId)
    };
  }

  async disableOwnerStaffUser(
    targetUserId: string,
    input: OwnerStaffDisableInput & { actorUserId?: string; ownerUserId?: string }
  ) {
    const userId = targetUserId.trim();
    if (!userId) {
      throw new Error("OWNER_STAFF_USER_NOT_FOUND");
    }
    if (input.confirmUserId && input.confirmUserId.trim() !== userId) {
      throw new Error("OWNER_STAFF_CONFIRMATION_MISMATCH");
    }
    if (input.actorUserId && input.actorUserId === userId) {
      throw new Error("OWNER_STAFF_SELF_DISABLE_DENIED");
    }

    const targetUser = await this.prisma.housingUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        updatedAt: true,
        staffAssignments: { where: { building: { landlordUserId: input.ownerUserId } }, select: { id: true } }
      }
    });

    if (!targetUser || targetUser.role !== "staff" || !targetUser.staffAssignments.length) {
      throw new Error("OWNER_STAFF_USER_NOT_FOUND");
    }

    if (targetUser.status !== "active") {
      return {
        id: targetUser.id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        phone: targetUser.phone,
        role: targetUser.role,
        status: targetUser.status,
        disabled: false,
        updatedAt: targetUser.updatedAt.toISOString()
      };
    }

    const disabled = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.housingUser.update({
        where: { id: userId },
        data: {
          status: "disabled"
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          updatedAt: true
        }
      });

      await tx.userSession.updateMany({
        where: {
          userId,
          revokedAt: null
        },
        data: {
          revokedAt: new Date()
        }
      });

      return updated;
    });

    return {
      id: disabled.id,
      fullName: disabled.fullName,
      email: disabled.email,
      phone: disabled.phone,
      role: disabled.role,
      status: disabled.status,
      disabled: true,
      updatedAt: disabled.updatedAt.toISOString()
    };
  }

  async createSession(input: UserLoginInput): Promise<AuthenticatedUserSession> {
    await this.purgeExpiredSessions();

    const emailRaw = typeof input.email === "string" ? input.email.trim() : "";
    const phoneRaw =
      typeof input.phoneNumber === "string" ? input.phoneNumber.trim() : "";

    let user:
      | {
          id: string;
          fullName: string;
          email: string;
          phone: string;
          passwordHash: string;
          requirePasswordChange: boolean;
          role: UserRole;
          status: string;
        }
      | null = null;
    let failedKeyType: "email" | "phone" = "email";
    let failedKeyValue = "";

    if (emailRaw) {
      const email = normalizeEmail(emailRaw);
      failedKeyType = "email";
      failedKeyValue = email;
      if (this.isRateLimited(this.loginRateByEmail, email)) {
        throw new Error("LOGIN_RATE_LIMITED");
      }

      user = await this.prisma.housingUser.findUnique({
        where: { email }
      });
    } else if (phoneRaw) {
      const phone = normalizeKenyaPhone(phoneRaw);
      failedKeyType = "phone";
      failedKeyValue = phone;
      if (this.isRateLimited(this.loginRateByPhone, phone)) {
        throw new Error("LOGIN_RATE_LIMITED");
      }

      user = await this.prisma.housingUser.findUnique({
        where: { phone }
      });
    }

    if (!user) {
      if (failedKeyType === "phone") {
        this.trackFailedPhoneLogin(failedKeyValue);
      } else {
        this.trackFailedLogin(failedKeyValue);
      }
      throw new Error("ACCOUNT_NOT_FOUND");
    }

    if (!verifyPassword(input.password, user.passwordHash)) {
      if (failedKeyType === "phone") {
        this.trackFailedPhoneLogin(failedKeyValue);
      } else {
        this.trackFailedLogin(failedKeyValue);
      }
      throw new Error("INVALID_PASSWORD");
    }

    if (user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }

    this.loginRateByEmail.delete(normalizeEmail(user.email));
    this.loginRateByPhone.delete(normalizeKenyaPhone(user.phone));
    return this.issueSessionForUser(user);
  }

  async setupResidentPasswordAndCreateSession(
    input: ResidentPasswordSetupInput
  ): Promise<AuthenticatedUserSession> {
    await this.purgeExpiredSessions();

    const phone = normalizeKenyaPhone(input.phoneNumber);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber: phone
    });

    const user = tenancy
      ? await this.prisma.housingUser.update({
          where: { id: tenancy.user.id },
          data: {
            passwordHash: hashPassword(input.password),
            requirePasswordChange: false
          }
        })
      : await this.provisionResidentForSetup({
          buildingId: input.buildingId,
          houseNumber,
          phoneNumber: phone,
          password: input.password
        });

    if (user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }
    if (user.role !== "tenant") {
      throw new Error("RESIDENT_SIGNUP_ROLE_CONFLICT");
    }

    this.loginRateByPhone.delete(phone);
    this.loginRateByEmail.delete(normalizeEmail(user.email));
    const scopedTenancy =
      tenancy ??
      (await this.findActiveTenancyByHouseAndPhone({
        buildingId: input.buildingId,
        houseNumber,
        phoneNumber: phone
      }));
    return this.issueSessionForUser(user, {
      residentTenancyId: scopedTenancy?.id
    });
  }

  async createResidentPhoneSession(
    input: ResidentPhoneLoginInput
  ): Promise<ResidentPhoneSessionResult> {
    await this.purgeExpiredSessions();
    const phone = normalizeKenyaPhone(input.phoneNumber);
    const requestedBuildingId = normalizeOptionalText(input.buildingId);
    const requestedHouseNumber = input.houseNumber
      ? normalizeHouseNumber(input.houseNumber)
      : undefined;

    if (this.isRateLimited(this.loginRateByPhone, phone)) {
      throw new Error("LOGIN_RATE_LIMITED");
    }

    let user = await this.prisma.housingUser.findUnique({
      where: { phone }
    });
    if (!user) {
      this.trackFailedPhoneLogin(phone);
      throw new Error("TENANCY_NOT_FOUND");
    }

    if (!verifyPassword(input.password, user.passwordHash)) {
      this.trackFailedPhoneLogin(phone);
      throw new Error("RESIDENT_PASSWORD_INCORRECT");
    }

    if (user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }
    if (user.role !== "tenant") {
      throw new Error("RESIDENT_LOGIN_ROLE_CONFLICT");
    }

    let tenancy =
      requestedBuildingId && requestedHouseNumber
        ? await this.findActiveTenancyByHouseAndPhone({
            buildingId: requestedBuildingId,
            houseNumber: requestedHouseNumber,
            phoneNumber: phone
          })
        : await this.findLatestActiveTenancyByResidentUser(user.id);

    if (!tenancy) {
      const pendingApplication = await this.findPendingTenantApplicationForResidentUser({
        userId: user.id,
        buildingId: requestedBuildingId,
        houseNumber: requestedHouseNumber
      });

      if (!pendingApplication) {
        throw new Error("TENANCY_NOT_FOUND");
      }

      user = await this.provisionResidentForSetup({
        buildingId: pendingApplication.buildingId,
        houseNumber: pendingApplication.houseNumber,
        phoneNumber: phone,
        password: input.password
      });
      tenancy = await this.findActiveTenancyByHouseAndPhone({
        buildingId: pendingApplication.buildingId,
        houseNumber: pendingApplication.houseNumber,
        phoneNumber: phone
      });
    }

    if (!tenancy) {
      throw new Error("TENANCY_NOT_FOUND");
    }

    this.loginRateByPhone.delete(phone);
    this.loginRateByEmail.delete(normalizeEmail(user.email));
    const session = await this.issueSessionForUser(user, {
      residentTenancyId: tenancy.id
    });

    return {
      session,
      tenancyId: tenancy.id,
      buildingId: tenancy.buildingId,
      houseNumber: tenancy.unit.houseNumber
    };
  }

  async createResidentAccessChallenge(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
  }) {
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber
    });
    if (!tenancy || tenancy.user.role !== "tenant" || tenancy.user.status !== "active") {
      return null;
    }

    const now = new Date();
    await this.prisma.residentAccessChallenge.deleteMany({
      where: { expiresAt: { lt: new Date(now.getTime() - 24 * 60 * 60_000) } }
    });
    const recentChallengeCount = await this.prisma.residentAccessChallenge.count({
      where: {
        userId: tenancy.user.id,
        createdAt: { gte: new Date(now.getTime() - 15 * 60_000) }
      }
    });
    if (recentChallengeCount >= 3) {
      throw new Error("RESIDENT_ACCESS_CODE_RATE_LIMITED");
    }

    const code = String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, "0");
    const expiresAt = new Date(now.getTime() + 10 * 60_000);
    const challenge = await this.prisma.$transaction(async (tx) => {
      await tx.residentAccessChallenge.updateMany({
        where: { userId: tenancy.user.id, consumedAt: null },
        data: { consumedAt: now }
      });
      return tx.residentAccessChallenge.create({
        data: {
          userId: tenancy.user.id,
          tenancyId: tenancy.id,
          buildingId: input.buildingId,
          houseNumber,
          codeHash: createHash("sha256").update(code).digest("hex"),
          expiresAt
        },
        select: { id: true }
      });
    });

    return {
      id: challenge.id,
      code,
      userId: tenancy.user.id,
      phoneNumber: tenancy.user.phone,
      fullName: tenancy.user.fullName,
      expiresAt: expiresAt.toISOString()
    };
  }

  async invalidateResidentAccessChallenge(challengeId: string) {
    await this.prisma.residentAccessChallenge.updateMany({
      where: { id: challengeId, consumedAt: null },
      data: { consumedAt: new Date() }
    });
  }

  async completeResidentAccessClaim(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
    code: string;
    password: string;
    purpose?: "phone_verification" | "password_reset";
  }) {
    await this.purgeExpiredSessions();
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const suppliedHash = createHash("sha256").update(input.code.trim()).digest();
    const now = new Date();
    const result = await this.prisma.$transaction(async (tx) => {
      const challenge = await tx.residentAccessChallenge.findFirst({
        where: {
          buildingId: input.buildingId,
          houseNumber,
          consumedAt: null,
          expiresAt: { gt: now },
          attempts: { lt: 5 },
          user: { phone: phoneNumber, role: "tenant", status: "active" },
          tenancy: { active: true }
        },
        include: { user: true }
      });
      if (!challenge) return { error: "RESIDENT_ACCESS_CODE_INVALID" as const };

      const storedHash = Buffer.from(challenge.codeHash, "hex");
      if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
        await tx.residentAccessChallenge.update({
          where: { id: challenge.id },
          data: { attempts: { increment: 1 } }
        });
        return { error: "RESIDENT_ACCESS_CODE_INVALID" as const };
      }

      const consumed = await tx.residentAccessChallenge.updateMany({
        where: {
          id: challenge.id,
          consumedAt: null,
          expiresAt: { gt: now },
          attempts: { lt: 5 }
        },
        data: { consumedAt: now }
      });
      if (consumed.count !== 1) return { error: "RESIDENT_ACCESS_CODE_INVALID" as const };

      await tx.userSession.updateMany({
        where: { userId: challenge.userId, revokedAt: null },
        data: { revokedAt: now }
      });
      const user = await tx.housingUser.update({
        where: { id: challenge.userId },
        data: {
          passwordHash: hashPassword(input.password),
          requirePasswordChange: false
        }
      });
      return { user, tenancyId: challenge.tenancyId };
    });

    if ("error" in result) throw new Error(result.error);
    this.loginRateByPhone.delete(phoneNumber);
    this.loginRateByEmail.delete(normalizeEmail(result.user.email));
    if (input.purpose === "password_reset") return null;
    return this.issueSessionForUser(result.user, { residentTenancyId: result.tenancyId });
  }

  async hasActiveResidentTenancy(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
  }) {
    const tenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber: input.houseNumber,
      phoneNumber: input.phoneNumber
    });

    return Boolean(tenancy);
  }

  async resolveUserByIdentifier(identifier: string): Promise<{
    identifierType: "email" | "phone";
    normalizedIdentifier: string;
    user: {
      id: string;
      fullName: string;
      email: string;
      phone: string;
      role: UserRole;
      status: string;
    } | null;
  }> {
    await this.purgeExpiredSessions();

    const raw = String(identifier ?? "").trim();
    const compact = raw.replace(/[\s-]/g, "");
    const looksLikeKenyaPhone = /^(?:\+254|254|0)\d{9}$/.test(compact);
    const identifierType: "email" | "phone" = looksLikeKenyaPhone ? "phone" : "email";
    const normalizedIdentifier =
      identifierType === "phone"
        ? normalizeKenyaPhone(compact)
        : normalizeEmail(raw);

    const user =
      identifierType === "phone"
        ? await this.prisma.housingUser.findUnique({
            where: { phone: normalizedIdentifier },
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              role: true,
              status: true
            }
          })
        : await this.prisma.housingUser.findUnique({
            where: { email: normalizedIdentifier },
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              role: true,
              status: true
            }
          });

    return {
      identifierType,
      normalizedIdentifier,
      user
    };
  }

  async setPasswordByUserId(input: {
    userId: string;
    password: string;
    requirePasswordChange?: boolean;
  }) {
    await this.purgeExpiredSessions();

    const existing = await this.prisma.housingUser.findUnique({
      where: { id: input.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true
      }
    });

    if (!existing) {
      throw new Error("USER_NOT_FOUND");
    }

    if (existing.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }

    const resetAt = new Date();
    const requirePasswordChange =
      typeof input.requirePasswordChange === "boolean"
        ? input.requirePasswordChange
        : true;

    const user = await this.prisma.housingUser.update({
      where: { id: existing.id },
      data: {
        passwordHash: hashPassword(input.password),
        requirePasswordChange
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true
      }
    });

    await this.prisma.userSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: resetAt }
    });

    this.loginRateByPhone.delete(normalizeKenyaPhone(user.phone));
    this.loginRateByEmail.delete(normalizeEmail(user.email));

    return {
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      requirePasswordChange,
      resetAt: resetAt.toISOString()
    };
  }

  async changeResidentPassword(
    session: Pick<AuthenticatedUserSession, "userId" | "residentTenancyId">,
    input: ResidentChangePasswordInput
  ): Promise<AuthenticatedUserSession> {
    await this.purgeExpiredSessions();

    const user = await this.prisma.housingUser.update({
      where: { id: session.userId },
      data: {
        passwordHash: hashPassword(input.newPassword),
        requirePasswordChange: false
      }
    });

    if (user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }

    await this.prisma.userSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() }
    });

    this.loginRateByPhone.delete(normalizeKenyaPhone(user.phone));
    this.loginRateByEmail.delete(normalizeEmail(user.email));
    return this.issueSessionForUser(user, {
      residentTenancyId: session.residentTenancyId
    });
  }

  async changeAccountPassword(
    session: Pick<AuthenticatedUserSession, "userId" | "residentTenancyId">,
    input: AccountChangePasswordInput
  ): Promise<AuthenticatedUserSession> {
    await this.purgeExpiredSessions();

    const user = await this.prisma.housingUser.update({
      where: { id: session.userId },
      data: {
        passwordHash: hashPassword(input.newPassword),
        requirePasswordChange: false
      }
    });

    if (user.status !== "active") {
      throw new Error("ACCOUNT_DISABLED");
    }

    await this.prisma.userSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() }
    });

    this.loginRateByPhone.delete(normalizeKenyaPhone(user.phone));
    this.loginRateByEmail.delete(normalizeEmail(user.email));
    return this.issueSessionForUser(user, {
      residentTenancyId: session.residentTenancyId
    });
  }

  private async issueSessionForUser(
    user: {
      id: string;
      role: UserRole;
      fullName: string;
      email: string;
      phone: string;
      requirePasswordChange: boolean;
    },
    options: { residentTenancyId?: string } = {}
  ): Promise<AuthenticatedUserSession> {
    const token = createSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(nowMs() + this.sessionTtlHours * 60 * 60 * 1000);
    const residentTenancyId = normalizeOptionalText(options.residentTenancyId);

    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        residentTenancyId,
        tokenHash,
        expiresAt
      }
    });

    return {
      token,
      userId: user.id,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      expiresAt: expiresAt.toISOString(),
      mustChangePassword: Boolean(user.requirePasswordChange),
      residentTenancyId
    };
  }

  private async findActiveTenancyByHouseAndPhone(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
  }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    return this.prisma.tenancy.findFirst({
      where: {
        active: true,
        buildingId: input.buildingId,
        unit: {
          houseNumber,
          isActive: true
        },
        user: {
          phone: phoneNumber
        }
      },
      include: {
        user: true,
        unit: {
          select: { houseNumber: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  private async findLatestActiveTenancyByResidentUser(userId: string) {
    const tenancies = await this.prisma.tenancy.findMany({
      where: {
        active: true,
        userId,
        unit: {
          isActive: true
        }
      },
      include: {
        user: true,
        unit: {
          select: { houseNumber: true }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 2
    });

    if (tenancies.length > 1) {
      throw new Error("RESIDENT_TENANCY_SELECTION_REQUIRED");
    }

    return tenancies[0] ?? null;
  }

  private async findPendingTenantApplicationForResidentUser(input: {
    userId: string;
    buildingId?: string;
    houseNumber?: string;
  }) {
    const where: Prisma.TenantApplicationWhereInput = {
      userId: input.userId,
      status: "pending"
    };

    if (input.buildingId) {
      where.buildingId = input.buildingId;
    }
    if (input.houseNumber) {
      where.houseNumber = input.houseNumber;
    }

    return this.prisma.tenantApplication.findFirst({
      where,
      select: {
        buildingId: true,
        houseNumber: true
      },
      orderBy: { updatedAt: "desc" }
    });
  }

  private async provisionResidentForSetup(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
    password: string;
    fullName?: string;
    requirePasswordChange?: boolean;
  }) {
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const passwordHash = hashPassword(input.password);
    const fullName = normalizeOptionalText(input.fullName);
    const requirePasswordChange = input.requirePasswordChange ?? false;

    return this.prisma.$transaction(async (tx) => {
      let unit = await tx.houseUnit.findUnique({
        where: {
          buildingId_houseNumber: {
            buildingId: input.buildingId,
            houseNumber
          }
        },
        select: {
          id: true,
          isActive: true
        }
      });

      if (!unit) {
        const buildingUnitCount = await tx.houseUnit.count({
          where: { buildingId: input.buildingId }
        });

        if (buildingUnitCount > 0) {
          throw new Error("HOUSE_NOT_FOUND");
        }

        unit = await tx.houseUnit.create({
          data: {
            buildingId: input.buildingId,
            houseNumber,
            isActive: true
          },
          select: {
            id: true,
            isActive: true
          }
        });
      }

      if (!unit.isActive) {
        throw new Error("HOUSE_INACTIVE");
      }

      const existingHouseTenancy = await tx.tenancy.findFirst({
        where: {
          buildingId: input.buildingId,
          unitId: unit.id,
          active: true
        },
        include: {
          user: true
        },
        orderBy: {
          createdAt: "desc"
        }
      });

      if (
        existingHouseTenancy &&
        normalizeKenyaPhone(existingHouseTenancy.user.phone) !== phoneNumber
      ) {
        throw new Error("HOUSE_OCCUPIED");
      }

      let user = existingHouseTenancy?.user
        ? existingHouseTenancy.user
        : await tx.housingUser.findUnique({
            where: { phone: phoneNumber }
          });

      if (!user) {
        const email = await this.generateResidentPlaceholderEmail(tx, phoneNumber);
        user = await tx.housingUser.create({
          data: {
            fullName: fullName ?? `Resident ${houseNumber}`,
            email,
            phone: phoneNumber,
            passwordHash,
            requirePasswordChange,
            role: "tenant",
            status: "active"
          }
        });
      }

      if (user.status !== "active") {
        throw new Error("ACCOUNT_DISABLED");
      }
      if (user.role !== "tenant") {
        throw new Error("RESIDENT_SIGNUP_ROLE_CONFLICT");
      }

      if (!existingHouseTenancy || existingHouseTenancy.userId !== user.id) {
        await tx.tenancy.updateMany({
          where: {
            buildingId: input.buildingId,
            userId: user.id,
            active: true
          },
          data: {
            active: false,
            endedAt: new Date()
          }
        });

        await tx.tenancy.create({
          data: {
            userId: user.id,
            buildingId: input.buildingId,
            unitId: unit.id,
            active: true
          }
        });
      }

      return tx.housingUser.update({
        where: { id: user.id },
        data: {
          passwordHash,
          requirePasswordChange,
          ...(fullName ? { fullName } : {})
        }
      });
    });
  }

  private async generateResidentPlaceholderEmail(
    tx: Prisma.TransactionClient,
    phoneNumber: string
  ): Promise<string> {
    const digits = phoneNumber.replace(/\D/g, "");
    const base = digits ? `resident.${digits}` : `resident.${randomBytes(4).toString("hex")}`;
    const domain = `resident.${INTERNAL_EMAIL_DOMAIN}`;

    for (let attempt = 0; attempt < 100; attempt += 1) {
      const suffix = attempt === 0 ? "" : `.${attempt}`;
      const candidate = `${base}${suffix}@${domain}`;
      const existing = await tx.housingUser.findUnique({
        where: { email: candidate },
        select: { id: true }
      });
      if (!existing) {
        return candidate;
      }
    }

    return `${base}.${randomBytes(3).toString("hex")}@${domain}`;
  }

  async getSession(token: string | undefined): Promise<AuthenticatedUserSession | null> {
    await this.purgeExpiredSessions();
    if (!token) return null;

    const tokenHash = hashSessionToken(token);
    const session = await this.prisma.userSession.findUnique({
      where: { tokenHash },
      include: { user: true }
    });

    if (!session || session.revokedAt) {
      return null;
    }

    if (session.expiresAt.getTime() <= nowMs()) {
      await this.prisma.userSession.deleteMany({
        where: { tokenHash }
      });
      return null;
    }

    if (session.user.status !== "active") {
      return null;
    }

    const assignments = session.user.role === "staff"
      ? await this.prisma.staffBuildingAssignment.findMany({
          where: { staffUserId: session.user.id },
          select: { buildingId: true }
        })
      : [];
    return {
      token,
      userId: session.user.id,
      role: session.user.role,
      fullName: session.user.fullName,
      email: session.user.email,
      phone: session.user.phone,
      expiresAt: session.expiresAt.toISOString(),
      mustChangePassword: Boolean(session.user.requirePasswordChange),
      residentTenancyId: session.residentTenancyId ?? undefined,
      assignedBuildingIds: assignments.map((item) => item.buildingId)
    };
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.prisma.userSession.updateMany({
      where: { tokenHash: hashSessionToken(token), revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  async listVisibleBuildingIds(session: AuthenticatedUserSession): Promise<Set<string> | null> {
    if (session.role === "admin" || session.role === "root_admin") {
      return null;
    }

    if (session.role === "landlord") {
      const rows = await this.prisma.building.findMany({
        where: { landlordUserId: session.userId },
        select: { id: true }
      });
      return new Set(rows.map((item) => item.id));
    }

    if (session.role === "staff") {
      const rows = await this.prisma.staffBuildingAssignment.findMany({
        where: { staffUserId: session.userId },
        select: { buildingId: true }
      });
      return new Set(rows.map((item) => item.buildingId));
    }

    const rows = await this.prisma.tenancy.findMany({
      where: { userId: session.userId, active: true },
      select: { buildingId: true }
    });
    return new Set(rows.map((item) => item.buildingId));
  }

  async canAccessBuilding(session: AuthenticatedUserSession, buildingId: string): Promise<boolean> {
    if (session.role === "admin" || session.role === "root_admin") {
      return true;
    }
    if (session.role === "landlord") {
      const building = await this.prisma.building.findFirst({
        where: { id: buildingId, landlordUserId: session.userId },
        select: { id: true }
      });
      return Boolean(building);
    }
    if (session.role === "staff") {
      const assignment = await this.prisma.staffBuildingAssignment.findUnique({
        where: { staffUserId_buildingId: { staffUserId: session.userId, buildingId } },
        select: { id: true }
      });
      return Boolean(assignment);
    }
    const tenancy = await this.prisma.tenancy.findFirst({
      where: { buildingId, userId: session.userId, active: true },
      select: { id: true }
    });
    return Boolean(tenancy);
  }

  async removeResidentFromBuilding(
    session: { role: UserRole; userId?: string },
    input: {
      buildingId: string;
      userId: string;
      note?: string;
      actorRole?: UserRole | "caretaker";
      visibleBuildingIds?: Set<string> | null;
    }
  ) {
    const actorRole = input.actorRole ?? session.role;
    if (
      !isManagementApplicationRole(actorRole)
    ) {
      throw new Error("LANDLORD_OR_ADMIN_ROLE_REQUIRED");
    }

    const building = await this.prisma.building.findUnique({
      where: { id: input.buildingId },
      select: {
        id: true,
        name: true,
        landlordUserId: true
      }
    });
    if (!building) {
      throw new Error("BUILDING_NOT_FOUND");
    }
    if (
      input.visibleBuildingIds instanceof Set &&
      !input.visibleBuildingIds.has(building.id)
    ) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }
    if (actorRole === "caretaker" && !(input.visibleBuildingIds instanceof Set)) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }

    const tenancy = await this.prisma.tenancy.findFirst({
      where: {
        buildingId: input.buildingId,
        userId: input.userId,
        active: true
      },
      include: {
        unit: {
          select: {
            houseNumber: true
          }
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!tenancy) {
      throw new Error("TENANCY_NOT_FOUND");
    }

    if (tenancy.user.role === "admin" || tenancy.user.role === "root_admin") {
      throw new Error("TARGET_USER_NOT_RESIDENT");
    }

    const note = input.note?.trim() || undefined;
    const endedAt = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.tenancy.updateMany({
        where: {
          buildingId: input.buildingId,
          userId: input.userId,
          active: true
        },
        data: {
          active: false,
          endedAt
        }
      });

      await tx.userSession.updateMany({
        where: {
          userId: input.userId,
          revokedAt: null
        },
        data: {
          revokedAt: endedAt
        }
      });

      if (note) {
        await tx.tenantApplication.updateMany({
          where: {
            userId: input.userId,
            buildingId: input.buildingId,
            status: "pending"
          },
          data: {
            status: "rejected",
            note,
            reviewedAt: endedAt,
            reviewedByUserId: session.userId ?? null
          }
        });
      }
    });

    return {
      building: {
        id: building.id,
        name: building.name
      },
      user: {
        id: tenancy.user.id,
        fullName: tenancy.user.fullName,
        email: tenancy.user.email,
        phone: tenancy.user.phone
      },
      tenancyId: tenancy.id,
      houseNumber: tenancy.unit.houseNumber,
      note,
      removedAt: endedAt.toISOString()
    };
  }

  private async upsertTenantApplicationForUser(
    tx: Prisma.TransactionClient,
    userId: string,
    input: TenantApplicationInput
  ) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);

    const building = await tx.building.findUnique({
      where: { id: input.buildingId },
      select: {
        id: true,
        name: true,
        houseUnits: {
          where: { houseNumber, isActive: true },
          select: { id: true, houseNumber: true }
        }
      }
    });

    if (!building) {
      throw new Error("BUILDING_NOT_FOUND");
    }

    const unit = building.houseUnits[0];
    if (!unit) {
      throw new Error("HOUSE_NUMBER_NOT_FOUND");
    }

    const conflictingTenancy = await tx.tenancy.findFirst({
      where: {
        buildingId: building.id,
        unitId: unit.id,
        active: true,
        userId: { not: userId }
      },
      select: { id: true }
    });

    if (conflictingTenancy) {
      throw new Error("HOUSE_OCCUPIED");
    }

    const where = {
      userId_buildingId_houseNumber: {
        userId,
        buildingId: building.id,
        houseNumber
      }
    };
    const [existingApplication, activeTenancy] = await Promise.all([
      tx.tenantApplication.findUnique({
        where,
        select: {
          status: true
        }
      }),
      tx.tenancy.findFirst({
        where: {
          userId,
          buildingId: building.id,
          unitId: unit.id,
          active: true
        },
        select: {
          id: true
        }
      })
    ]);

    if (activeTenancy && existingApplication?.status !== "pending") {
      throw new Error("TENANCY_ALREADY_ACTIVE");
    }

    const include = {
      building: {
        select: {
          id: true,
          name: true
        }
      }
    };

    let application;

    try {
      application = await tx.tenantApplication.upsert({
        where,
        update: {
          unitId: unit.id,
          identityType: input.identityType ?? null,
          identityNumber: normalizeOptionalText(input.identityNumber) ?? null,
          occupationStatus: input.occupationStatus ?? null,
          occupationLabel: normalizeOptionalText(input.occupationLabel) ?? null,
          status: "pending",
          note: input.note,
          reviewedAt: null,
          reviewedByUserId: null
        },
        create: {
          userId,
          buildingId: building.id,
          unitId: unit.id,
          houseNumber,
          identityType: input.identityType ?? null,
          identityNumber: normalizeOptionalText(input.identityNumber) ?? null,
          occupationStatus: input.occupationStatus ?? null,
          occupationLabel: normalizeOptionalText(input.occupationLabel) ?? null,
          note: input.note,
          status: "pending"
        },
        include
      });
    } catch (error) {
      if (!isMissingTenantApplicationIdentityColumnsError(error)) {
        throw error;
      }

      application = await tx.tenantApplication.upsert({
        where,
        update: {
          unitId: unit.id,
          status: "pending",
          note: input.note,
          reviewedAt: null,
          reviewedByUserId: null
        },
        create: {
          userId,
          buildingId: building.id,
          unitId: unit.id,
          houseNumber,
          note: input.note,
          status: "pending"
        },
        include
      });
    }

    return {
      id: application.id,
      status: application.status,
      houseNumber: application.houseNumber,
      identityType: application.identityType ?? undefined,
      identityNumber: application.identityNumber ?? undefined,
      occupationStatus: application.occupationStatus ?? undefined,
      occupationLabel: application.occupationLabel ?? undefined,
      note: application.note ?? undefined,
      building: application.building,
      createdAt: application.createdAt.toISOString(),
      updatedAt: application.updatedAt.toISOString()
    };
  }

  async submitResidentSignupApplication(input: ResidentPasswordSetupInput) {
    await this.purgeExpiredSessions();

    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    const passwordHash = hashPassword(input.password);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const existingTenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber
    });
    if (existingTenancy) {
      throw new Error("RESIDENT_ACCESS_VERIFICATION_REQUIRED");
    }

    const { application } = await this.prisma.$transaction(async (tx) => {
      let user = await tx.housingUser.findUnique({
        where: { phone: phoneNumber }
      });

      if (!user) {
        const email = await this.generateResidentPlaceholderEmail(tx, phoneNumber);
        user = await tx.housingUser.create({
          data: {
            fullName: `Tenant ${normalizeHouseNumber(input.houseNumber)}`,
            email,
            phone: phoneNumber,
            passwordHash,
            role: "tenant",
            status: "active"
          }
        });
      } else {
        if (user.status !== "active") {
          throw new Error("ACCOUNT_DISABLED");
        }
        if (user.role !== "tenant") {
          throw new Error("RESIDENT_SIGNUP_ROLE_CONFLICT");
        }

        user = await tx.housingUser.update({
          where: { id: user.id },
          data: {
            passwordHash,
            requirePasswordChange: false
          }
        });
      }

      const application = await this.upsertTenantApplicationForUser(tx, user.id, {
        buildingId: input.buildingId,
        houseNumber,
        identityType: input.identityType,
        identityNumber: input.identityNumber,
        occupationStatus: input.occupationStatus,
        occupationLabel: input.occupationLabel,
        note: "Resident signup access request"
      });

      return {
        application
      };
    });

    const provisionedUser = await this.provisionResidentForSetup({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber,
      password: input.password
    });
    const tenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber
    });
    if (tenancy) {
      const identityNumber = normalizeOptionalText(input.identityNumber);
      const occupationLabel = normalizeOptionalText(input.occupationLabel);
      const hasTenantDetailSeed =
        Boolean(input.identityType && identityNumber) ||
        Boolean(input.occupationStatus) ||
        Boolean(occupationLabel);

      if (hasTenantDetailSeed) {
        await this.prisma.tenantAgreement.upsert({
          where: { tenancyId: tenancy.id },
          update: {
            buildingId: input.buildingId,
            houseNumber,
            residentUserId: provisionedUser.id,
            ...(input.identityType && identityNumber
              ? {
                  identityType: input.identityType,
                  identityNumber
                }
              : {}),
            ...(input.occupationStatus
              ? { occupationStatus: input.occupationStatus }
              : {}),
            ...(occupationLabel ? { occupationLabel } : {})
          },
          create: {
            tenancyId: tenancy.id,
            buildingId: input.buildingId,
            houseNumber,
            residentUserId: provisionedUser.id,
            identityType: input.identityType ?? null,
            identityNumber: identityNumber ?? null,
            occupationStatus: input.occupationStatus ?? null,
            occupationLabel: occupationLabel ?? null
          }
        });
      }
    }

    const session = await this.issueSessionForUser(provisionedUser, {
      residentTenancyId: tenancy?.id
    });

    this.loginRateByPhone.delete(phoneNumber);
    this.loginRateByEmail.delete(normalizeEmail(provisionedUser.email));

    return {
      tenant: {
        userId: provisionedUser.id,
        phone: provisionedUser.phone
      },
      session,
      ...application
    };
  }

  async createDirectTenant(
    input: LandlordDirectTenantCreateInput,
    actor?: { userId?: string | null }
  ) {
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const fullName = normalizeOptionalText(input.fullName) ?? `Resident ${houseNumber}`;
    const identityNumber = normalizeOptionalText(input.identityNumber);
    const identityType = input.identityType ?? null;
    const setupPassword = randomBytes(32).toString("base64url");

    const provisionedUser = await this.provisionResidentForSetup({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber,
      password: setupPassword,
      fullName,
      requirePasswordChange: true
    });

    const tenancy = await this.findActiveTenancyByHouseAndPhone({
      buildingId: input.buildingId,
      houseNumber,
      phoneNumber
    });
    if (!tenancy) {
      throw new Error("TENANCY_NOT_FOUND");
    }

    const note =
      normalizeOptionalText(input.note) ?? "Tenant added directly by management.";
    const reviewedByUserId = normalizeOptionalText(actor?.userId) ?? null;
    const now = new Date();

    const { application, building } = await this.prisma.$transaction(async (tx) => {
      const building = await tx.building.findUnique({
        where: { id: input.buildingId },
        select: {
          id: true,
          name: true,
          houseUnits: {
            where: { houseNumber, isActive: true },
            select: { id: true, houseNumber: true }
          }
        }
      });

      if (!building) {
        throw new Error("BUILDING_NOT_FOUND");
      }

      const unit = building.houseUnits[0];
      if (!unit) {
        throw new Error("HOUSE_NUMBER_NOT_FOUND");
      }

      const application = await tx.tenantApplication.upsert({
        where: {
          userId_buildingId_houseNumber: {
            userId: provisionedUser.id,
            buildingId: building.id,
            houseNumber
          }
        },
        update: {
          unitId: unit.id,
          identityType,
          identityNumber,
          status: "approved",
          note,
          reviewedAt: now,
          reviewedByUserId
        },
        create: {
          userId: provisionedUser.id,
          buildingId: building.id,
          unitId: unit.id,
          houseNumber,
          identityType,
          identityNumber,
          status: "approved",
          note,
          reviewedAt: now,
          reviewedByUserId
        }
      });

      await tx.tenantAgreement.upsert({
        where: { tenancyId: tenancy.id },
        update: {
          buildingId: building.id,
          houseNumber,
          residentUserId: provisionedUser.id,
          identityType,
          identityNumber
        },
        create: {
          tenancyId: tenancy.id,
          buildingId: building.id,
          houseNumber,
          residentUserId: provisionedUser.id,
          identityType,
          identityNumber
        }
      });

      return {
        application,
        building: {
          id: building.id,
          name: building.name
        }
      };
    });

    const hasAgreementTerms = Boolean(
      input.leaseStartDate || input.leaseEndDate || input.monthlyRentKsh != null ||
      input.depositKsh != null || input.paymentDueDay != null || input.specialTerms
    );
    await this.upsertActiveTenantAgreement({
      buildingId: input.buildingId,
      houseNumber,
      payload: {
        requestAcknowledgment: hasAgreementTerms,
        identityType: identityType ?? undefined,
        identityNumber,
        identityDocumentUrls: input.identityDocumentUrls ?? [],
        occupationStatus: input.occupationStatus,
        occupationLabel: input.occupationLabel,
        organizationName: input.organizationName,
        organizationLocation: input.organizationLocation,
        studentRegistrationNumber: input.studentRegistrationNumber,
        sponsorName: input.sponsorName,
        sponsorPhone: input.sponsorPhone,
        emergencyContactName: input.emergencyContactName,
        emergencyContactPhone: input.emergencyContactPhone,
        leaseStartDate: input.leaseStartDate,
        leaseEndDate: input.leaseEndDate,
        monthlyRentKsh: input.monthlyRentKsh,
        depositKsh: input.depositKsh,
        paymentDueDay: input.paymentDueDay,
        specialTerms: input.specialTerms
      }
    });

    return {
      tenant: {
        userId: provisionedUser.id,
        fullName: provisionedUser.fullName,
        phone: provisionedUser.phone,
        mustChangePassword: provisionedUser.requirePasswordChange
      },
      building,
      tenancyId: tenancy.id,
      houseNumber,
      application: {
        id: application.id,
        status: application.status,
        reviewedAt: application.reviewedAt?.toISOString()
      },
      portalAccess: {
        status: "setup_pending",
        claimMethod: "verified_phone"
      }
    };
  }

  async saveTenantAgreementDraft(
    input: LandlordTenantAgreementDraftSaveInput,
    actor?: { userId?: string | null; fullName?: string | null }
  ) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const activeTenancy = await this.prisma.tenancy.findFirst({
      where: { buildingId: input.buildingId, active: true, unit: { houseNumber, isActive: true } },
      select: { id: true }
    });
    if (activeTenancy) throw new Error("HOUSE_OCCUPIED");

    const draft = await this.prisma.tenantAgreementDraft.upsert({
      where: { buildingId_houseNumber: { buildingId: input.buildingId, houseNumber } },
      update: {
        fullName: input.fullName.trim(),
        phoneNumber: normalizeKenyaPhone(input.phoneNumber),
        identityType: input.identityType ?? null,
        identityNumber: normalizeOptionalText(input.identityNumber) ?? null,
        identityDocumentUrls: normalizeStringList(input.identityDocumentUrls),
        leaseStartDate: input.leaseStartDate ? new Date(`${input.leaseStartDate}T00:00:00.000Z`) : null,
        leaseEndDate: input.leaseEndDate ? new Date(`${input.leaseEndDate}T00:00:00.000Z`) : null,
        occupationStatus: input.occupationStatus ?? null,
        occupationLabel: normalizeOptionalText(input.occupationLabel) ?? null,
        organizationName: normalizeOptionalText(input.organizationName) ?? null,
        organizationLocation: normalizeOptionalText(input.organizationLocation) ?? null,
        studentRegistrationNumber: normalizeOptionalText(input.studentRegistrationNumber) ?? null,
        sponsorName: normalizeOptionalText(input.sponsorName) ?? null,
        sponsorPhone: normalizeOptionalText(input.sponsorPhone) ?? null,
        emergencyContactName: normalizeOptionalText(input.emergencyContactName) ?? null,
        emergencyContactPhone: normalizeOptionalText(input.emergencyContactPhone) ?? null,
        specialTerms: normalizeOptionalText(input.specialTerms) ?? null,
        acceptanceMethod: input.acceptanceMethod ?? null,
        staffWitnessConfirmed: input.staffWitnessConfirmed === true,
        acceptanceNote: normalizeOptionalText(input.acceptanceNote) ?? null,
        note: normalizeOptionalText(input.note) ?? null
      },
      create: {
        buildingId: input.buildingId,
        houseNumber,
        fullName: input.fullName.trim(),
        phoneNumber: normalizeKenyaPhone(input.phoneNumber),
        identityType: input.identityType ?? null,
        identityNumber: normalizeOptionalText(input.identityNumber) ?? null,
        identityDocumentUrls: normalizeStringList(input.identityDocumentUrls),
        leaseStartDate: input.leaseStartDate ? new Date(`${input.leaseStartDate}T00:00:00.000Z`) : null,
        leaseEndDate: input.leaseEndDate ? new Date(`${input.leaseEndDate}T00:00:00.000Z`) : null,
        occupationStatus: input.occupationStatus ?? null,
        occupationLabel: normalizeOptionalText(input.occupationLabel) ?? null,
        organizationName: normalizeOptionalText(input.organizationName) ?? null,
        organizationLocation: normalizeOptionalText(input.organizationLocation) ?? null,
        studentRegistrationNumber: normalizeOptionalText(input.studentRegistrationNumber) ?? null,
        sponsorName: normalizeOptionalText(input.sponsorName) ?? null,
        sponsorPhone: normalizeOptionalText(input.sponsorPhone) ?? null,
        emergencyContactName: normalizeOptionalText(input.emergencyContactName) ?? null,
        emergencyContactPhone: normalizeOptionalText(input.emergencyContactPhone) ?? null,
        specialTerms: normalizeOptionalText(input.specialTerms) ?? null,
        acceptanceMethod: input.acceptanceMethod ?? null,
        staffWitnessConfirmed: input.staffWitnessConfirmed === true,
        acceptanceNote: normalizeOptionalText(input.acceptanceNote) ?? null,
        note: normalizeOptionalText(input.note) ?? null,
        createdByUserId: normalizeOptionalText(actor?.userId) ?? null,
        createdByName: normalizeOptionalText(actor?.fullName) ?? null
      }
    });
    return {
      houseNumber,
      isDraft: true,
      draft: {
        ...draft,
        identityDocumentUrls: normalizeStringList(draft.identityDocumentUrls),
        leaseStartDate: draft.leaseStartDate?.toISOString().slice(0, 10),
        leaseEndDate: draft.leaseEndDate?.toISOString().slice(0, 10)
      }
    };
  }

  async getTenantAgreementDraft(input: { buildingId: string; houseNumber: string }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const draft = await this.prisma.tenantAgreementDraft.findUnique({
      where: { buildingId_houseNumber: { buildingId: input.buildingId, houseNumber } }
    });
    if (!draft) return null;
    return {
      ...draft,
      identityDocumentUrls: normalizeStringList(draft.identityDocumentUrls),
      leaseStartDate: draft.leaseStartDate?.toISOString().slice(0, 10),
      leaseEndDate: draft.leaseEndDate?.toISOString().slice(0, 10)
    };
  }

  async createTenantApplication(
    session: AuthenticatedUserSession,
    input: TenantApplicationInput
  ) {
    if (session.role !== "tenant") {
      throw new Error("TENANT_ROLE_REQUIRED");
    }

    return this.upsertTenantApplicationForUser(this.prisma, session.userId, input);
  }

  async listMyApplications(session: AuthenticatedUserSession) {
    const rows = await this.prisma.tenantApplication.findMany({
      where: { userId: session.userId },
      include: {
        building: { select: { id: true, name: true } }
      },
      orderBy: { updatedAt: "desc" }
    });

    return rows.map((item) => ({
      id: item.id,
      status: item.status,
      houseNumber: item.houseNumber,
      identityType: item.identityType ?? undefined,
      identityNumber: item.identityNumber ?? undefined,
      occupationStatus: item.occupationStatus ?? undefined,
      occupationLabel: item.occupationLabel ?? undefined,
      note: item.note ?? undefined,
      building: item.building,
      reviewedAt: item.reviewedAt?.toISOString(),
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString()
    }));
  }

  async listLandlordApplications(
    session: LandlordApplicationActor,
    status?: TenantApplicationStatus
  ) {
    if (
      !isManagementApplicationRole(session.role)
    ) {
      throw new Error("LANDLORD_OR_ADMIN_ROLE_REQUIRED");
    }

    const where: Prisma.TenantApplicationWhereInput = {};
    if (status) {
      where.status = status;
    }
    if (session.visibleBuildingIds instanceof Set) {
      where.buildingId = { in: [...session.visibleBuildingIds] };
    }

    const rows = await this.prisma.tenantApplication.findMany({
      where,
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true }
        },
        building: {
          select: { id: true, name: true }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    return rows.map((item) => ({
      id: item.id,
      status: item.status,
      houseNumber: item.houseNumber,
      identityType: item.identityType ?? undefined,
      identityNumber: item.identityNumber ?? undefined,
      occupationStatus: item.occupationStatus ?? undefined,
      occupationLabel: item.occupationLabel ?? undefined,
      note: item.note ?? undefined,
      building: item.building,
      tenant: item.user,
      reviewedAt: item.reviewedAt?.toISOString(),
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString()
    }));
  }

  async reviewTenantApplication(
    session: LandlordApplicationActor,
    applicationId: string,
    input: LandlordDecisionInput
  ) {
    if (
      !isManagementApplicationRole(session.role)
    ) {
      throw new Error("LANDLORD_OR_ADMIN_ROLE_REQUIRED");
    }

    const application = await this.prisma.tenantApplication.findUnique({
      where: { id: applicationId },
      include: {
        building: { select: { id: true, landlordUserId: true, name: true } },
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        unit: { select: { id: true, houseNumber: true } }
      }
    });

    if (!application) {
      throw new Error("APPLICATION_NOT_FOUND");
    }
    if (
      session.visibleBuildingIds instanceof Set &&
      !session.visibleBuildingIds.has(application.buildingId)
    ) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }
    if (session.role === "caretaker" && !(session.visibleBuildingIds instanceof Set)) {
      throw new Error("BUILDING_ACCESS_DENIED");
    }

    if (input.action === "reject") {
      const rejectedAt = new Date();
      const rejected = await this.prisma.$transaction(async (tx) => {
        await tx.tenancy.updateMany({
          where: {
            userId: application.userId,
            buildingId: application.buildingId,
            unitId: application.unitId ?? undefined,
            active: true
          },
          data: {
            active: false,
            endedAt: rejectedAt
          }
        });

        await tx.userSession.updateMany({
          where: {
            userId: application.userId,
            revokedAt: null
          },
          data: {
            revokedAt: rejectedAt
          }
        });

        return tx.tenantApplication.update({
          where: { id: application.id },
          data: {
            status: "rejected",
            reviewedAt: rejectedAt,
            reviewedByUserId: session.userId ?? null,
            note: input.note ?? application.note
          }
        });
      });

      return {
        id: rejected.id,
        status: rejected.status,
        building: {
          id: application.building.id,
          name: application.building.name
        },
        tenant: application.user,
        houseNumber: rejected.houseNumber,
        reviewedAt: rejected.reviewedAt?.toISOString()
      };
    }

    if (!application.unitId || !application.unit) {
      throw new Error("HOUSE_NUMBER_NOT_FOUND");
    }
    const approvedUnitId = application.unitId;

    const approved = await this.prisma.$transaction(async (tx) => {
      const conflictingTenancy = await tx.tenancy.findFirst({
        where: {
          buildingId: application.buildingId,
          unitId: approvedUnitId,
          active: true,
          userId: { not: application.userId }
        },
        select: { id: true }
      });

      if (conflictingTenancy) {
        throw new Error("HOUSE_OCCUPIED");
      }

      const existingTenancy = await tx.tenancy.findFirst({
        where: {
          userId: application.userId,
          buildingId: application.buildingId,
          unitId: approvedUnitId,
          active: true
        },
        select: {
          id: true
        }
      });

      if (existingTenancy) {
        await tx.tenancy.updateMany({
          where: {
            buildingId: application.buildingId,
            userId: application.userId,
            active: true,
            id: { not: existingTenancy.id }
          },
          data: {
            active: false,
            endedAt: new Date()
          }
        });
      } else {
        await tx.tenancy.updateMany({
          where: {
            buildingId: application.buildingId,
            userId: application.userId,
            active: true
          },
          data: {
            active: false,
            endedAt: new Date()
          }
        });

        await tx.tenancy.create({
          data: {
            userId: application.userId,
            buildingId: application.buildingId,
            unitId: approvedUnitId,
            active: true
          }
        });
      }

      return tx.tenantApplication.update({
        where: { id: application.id },
        data: {
          status: "approved",
          reviewedAt: new Date(),
          reviewedByUserId: session.userId ?? null,
          note: input.note ?? application.note
        }
      });
    });

    return {
      id: approved.id,
      status: approved.status,
      building: {
        id: application.building.id,
        name: application.building.name
      },
      tenant: application.user,
      houseNumber: approved.houseNumber,
      reviewedAt: approved.reviewedAt?.toISOString()
    };
  }

  async getActiveTenantAgreement(input: { buildingId: string; houseNumber: string }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.prisma.tenancy.findFirst({
      where: {
        buildingId: input.buildingId,
        active: true,
        unit: {
          houseNumber,
          isActive: true
        }
      },
      select: {
        id: true,
        userId: true,
        user: {
          select: {
            fullName: true,
            phone: true,
            email: true
          }
        },
        unit: {
          select: {
            houseNumber: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!tenancy) {
      return {
        houseNumber,
        hasActiveResident: false,
        resident: null,
        agreement: null
      };
    }

    const agreement = await this.prisma.tenantAgreement.findUnique({
      where: { tenancyId: tenancy.id },
      select: {
        id: true,
        tenancyId: true,
        buildingId: true,
        houseNumber: true,
        residentUserId: true,
        identityType: true,
        identityNumber: true,
        identityDocumentUrls: true,
        occupationStatus: true,
        occupationLabel: true,
        organizationName: true,
        organizationLocation: true,
        studentRegistrationNumber: true,
        sponsorName: true,
        sponsorPhone: true,
        emergencyContactName: true,
        emergencyContactPhone: true,
        messageRecipientPhones: true,
        roommatePhones: true,
        roommateRentShareKsh: true,
        roommateSince: true,
        leaseStartDate: true,
        leaseEndDate: true,
        monthlyRentKsh: true,
        depositKsh: true,
        depositPaidKsh: true,
        utilityDepositKsh: true,
        utilityDepositPaidKsh: true,
        paymentDueDay: true,
        specialTerms: true,
        status: true,
        acceptanceMethod: true,
        acceptedAt: true,
        acceptedByUserId: true,
        acceptedByName: true,
        acceptanceNote: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return {
      houseNumber,
      hasActiveResident: true,
      resident: {
        userId: tenancy.userId,
        fullName: tenancy.user.fullName,
        phone: tenancy.user.phone,
        email: tenancy.user.email
      },
      agreement: agreement ? mapTenantAgreement(agreement) : null
    };
  }

  async updateActiveTenantPhone(input: {
    buildingId: string;
    houseNumber: string;
    phoneNumber: string;
    additionalPhoneNumbers?: string[];
    roommatePhoneNumbers?: string[];
    // Undefined keeps the saved share; null means half.
    roommateRentShareKsh?: number | null;
  }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const phoneNumber = normalizeKenyaPhone(input.phoneNumber);
    // Parent numbers get the tenant's rent texts; roommates get texts about
    // their own share.
    const additionalPhoneNumbers = [...new Set(
      (input.additionalPhoneNumbers ?? [])
        .map(normalizeKenyaPhone)
        .filter((phone) => phone && phone !== phoneNumber)
    )].slice(0, 2);
    const roommatePhoneNumbers = [...new Set(
      (input.roommatePhoneNumbers ?? [])
        .map(normalizeKenyaPhone)
        .filter((phone) => phone && phone !== phoneNumber && !additionalPhoneNumbers.includes(phone))
    )].slice(0, 2);
    return this.prisma.$transaction(async (tx) => {
      const tenancy = await tx.tenancy.findFirst({
        where: {
          buildingId: input.buildingId,
          active: true,
          unit: { houseNumber, isActive: true }
        },
        select: { id: true, userId: true, user: { select: { id: true, phone: true } } },
        orderBy: { createdAt: "desc" }
      });
      if (!tenancy) throw new Error("ACTIVE_TENANT_NOT_FOUND");

      const phoneChanged = tenancy.user.phone !== phoneNumber;
      let updated = tenancy.user;
      if (phoneChanged) {
        const existing = await tx.housingUser.findUnique({
          where: { phone: phoneNumber },
          select: { id: true }
        });
        if (existing && existing.id !== tenancy.userId) throw new Error("PHONE_ALREADY_EXISTS");

        updated = await tx.housingUser.update({
          where: { id: tenancy.userId },
          data: { phone: phoneNumber },
          select: { id: true, phone: true }
        });
      }
      const currentAgreement = await tx.tenantAgreement.findUnique({
        where: { tenancyId: tenancy.id },
        select: { id: true, roommatePhones: true, roommateRentShareKsh: true, roommateSince: true }
      });
      // Shares start counting payments from when the roommate moved in.
      const previousRoommates = normalizeStringList(currentAgreement?.roommatePhones);
      const roommatesChanged =
        previousRoommates.length !== roommatePhoneNumbers.length ||
        roommatePhoneNumbers.some((phone) => !previousRoommates.includes(phone));
      const roommateSince = roommatePhoneNumbers.length === 0
        ? null
        : roommatesChanged || !currentAgreement?.roommateSince
          ? new Date()
          : currentAgreement.roommateSince;
      const roommateRentShareKsh = roommatePhoneNumbers.length === 0
        ? null
        : input.roommateRentShareKsh === undefined
          ? currentAgreement?.roommateRentShareKsh ?? null
          : input.roommateRentShareKsh;
      const roommateFields = { roommatePhones: roommatePhoneNumbers, roommateRentShareKsh, roommateSince };
      if (currentAgreement || additionalPhoneNumbers.length > 0 || roommatePhoneNumbers.length > 0) {
        await tx.tenantAgreement.upsert({
          where: { tenancyId: tenancy.id },
          update: { messageRecipientPhones: additionalPhoneNumbers, ...roommateFields },
          create: {
            tenancyId: tenancy.id,
            buildingId: input.buildingId,
            houseNumber,
            residentUserId: tenancy.userId,
            messageRecipientPhones: additionalPhoneNumbers,
            ...roommateFields,
            status: "not_requested"
          }
        });
      }
      if (phoneChanged) {
        await tx.userSession.deleteMany({ where: { userId: tenancy.userId } });
        await tx.residentAccessChallenge.deleteMany({ where: { userId: tenancy.userId } });
      }
      return {
        tenancyId: tenancy.id,
        userId: updated.id,
        phoneNumber: updated.phone,
        phoneChanged,
        messageRecipientPhones: additionalPhoneNumbers,
        roommatePhones: roommatePhoneNumbers,
        roommateRentShareKsh: roommateFields.roommateRentShareKsh
      };
    });
  }

  async adjustActiveTenantDepositPaid(input: {
    buildingId: string;
    houseNumber: string;
    deltaKsh: number;
  }): Promise<number> {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.prisma.tenancy.findFirst({
      where: {
        buildingId: input.buildingId,
        active: true,
        unit: { houseNumber, isActive: true }
      },
      select: { id: true },
      orderBy: { createdAt: "desc" }
    });
    if (!tenancy) {
      throw new Error("ACTIVE_TENANCY_NOT_FOUND");
    }
    const agreement = await this.prisma.tenantAgreement.findUnique({
      where: { tenancyId: tenancy.id },
      select: { depositKsh: true, depositPaidKsh: true, utilityDepositKsh: true, utilityDepositPaidKsh: true, updatedAt: true }
    });
    if (!agreement || agreement.depositKsh == null) {
      throw new Error("TENANT_DEPOSIT_NOT_CONFIGURED");
    }
    const nextPaidKsh = Math.round(Number(agreement.depositPaidKsh ?? 0) + input.deltaKsh);
    if (nextPaidKsh < 0) {
      throw new Error("DEPOSIT_ALLOCATION_EXCEEDS_PAID");
    }
    if (nextPaidKsh > agreement.depositKsh) {
      throw new Error("DEPOSIT_ALLOCATION_EXCEEDS_REQUIRED");
    }
    const updated = await this.prisma.tenantAgreement.updateMany({
      where: { tenancyId: tenancy.id, updatedAt: agreement.updatedAt },
      data: { depositPaidKsh: nextPaidKsh }
    });
    if (updated.count !== 1) {
      throw new Error("TENANT_AGREEMENT_CHANGED_RETRY");
    }
    return nextPaidKsh;
  }

  async adjustActiveTenantUtilityDepositPaid(input: {
    buildingId: string;
    houseNumber: string;
    deltaKsh: number;
    requiredKsh?: number;
  }): Promise<number> {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.prisma.tenancy.findFirst({
      where: { buildingId: input.buildingId, active: true, unit: { houseNumber, isActive: true } },
      select: { id: true, userId: true },
      orderBy: { createdAt: "desc" }
    });
    if (!tenancy) throw new Error("ACTIVE_TENANCY_NOT_FOUND");
    const agreement = await this.prisma.tenantAgreement.findUnique({
      where: { tenancyId: tenancy.id },
      select: { utilityDepositKsh: true, utilityDepositPaidKsh: true, updatedAt: true }
    });
    const requiredKsh = agreement?.utilityDepositKsh ?? input.requiredKsh ?? null;
    if (requiredKsh == null) throw new Error("TENANT_UTILITY_DEPOSIT_NOT_CONFIGURED");
    const nextPaidKsh = Math.round(Number(agreement?.utilityDepositPaidKsh ?? 0) + input.deltaKsh);
    if (nextPaidKsh < 0) throw new Error("UTILITY_DEPOSIT_ALLOCATION_EXCEEDS_PAID");
    if (nextPaidKsh > requiredKsh) throw new Error("UTILITY_DEPOSIT_ALLOCATION_EXCEEDS_REQUIRED");
    if (!agreement) {
      await this.prisma.tenantAgreement.create({
        data: {
          tenancyId: tenancy.id,
          buildingId: input.buildingId,
          houseNumber,
          residentUserId: tenancy.userId,
          utilityDepositKsh: requiredKsh,
          utilityDepositPaidKsh: nextPaidKsh,
          status: "awaiting_resident"
        }
      });
      return nextPaidKsh;
    }
    const updated = await this.prisma.tenantAgreement.updateMany({
      where: { tenancyId: tenancy.id, updatedAt: agreement.updatedAt },
      data: { utilityDepositKsh: requiredKsh, utilityDepositPaidKsh: nextPaidKsh }
    });
    if (updated.count !== 1) throw new Error("TENANT_AGREEMENT_CHANGED_RETRY");
    return nextPaidKsh;
  }

  async upsertActiveTenantAgreement(input: {
    buildingId: string;
    houseNumber: string;
    payload: TenantAgreementUpsertInput;
  }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.prisma.tenancy.findFirst({
      where: {
        buildingId: input.buildingId,
        active: true,
        unit: {
          houseNumber,
          isActive: true
        }
      },
      select: {
        id: true,
        userId: true
      },
      orderBy: { createdAt: "desc" }
    });

    if (!tenancy) {
      throw new Error("ACTIVE_TENANCY_NOT_FOUND");
    }

    const existingAgreement = await this.prisma.tenantAgreement.findUnique({
      where: { tenancyId: tenancy.id },
      select: {
        monthlyRentKsh: true,
        depositKsh: true,
        depositPaidKsh: true,
        utilityDepositKsh: true,
        utilityDepositPaidKsh: true,
        leaseStartDate: true,
        leaseEndDate: true,
        paymentDueDay: true,
        specialTerms: true,
        messageRecipientPhones: true,
        roommatePhones: true,
        status: true
      }
    });

    const normalizedPayload = {
      identityType: input.payload.identityType ?? null,
      identityNumber: normalizeOptionalText(input.payload.identityNumber) ?? null,
      identityDocumentUrls: normalizeStringList(
        input.payload.identityDocumentUrls
      ),
      occupationStatus: input.payload.occupationStatus ?? null,
      occupationLabel: normalizeOptionalText(input.payload.occupationLabel) ?? null,
      organizationName: normalizeOptionalText(input.payload.organizationName) ?? null,
      organizationLocation:
        normalizeOptionalText(input.payload.organizationLocation) ?? null,
      studentRegistrationNumber:
        normalizeOptionalText(input.payload.studentRegistrationNumber) ?? null,
      sponsorName: normalizeOptionalText(input.payload.sponsorName) ?? null,
      sponsorPhone: normalizeOptionalText(input.payload.sponsorPhone) ?? null,
      emergencyContactName:
        normalizeOptionalText(input.payload.emergencyContactName) ?? null,
      emergencyContactPhone:
        normalizeOptionalText(input.payload.emergencyContactPhone) ?? null,
      messageRecipientPhones: normalizeStringList(existingAgreement?.messageRecipientPhones).slice(0, 2),
      roommatePhones: normalizeStringList(existingAgreement?.roommatePhones).slice(0, 2),
      leaseStartDate: input.payload.leaseStartDate
        ? new Date(`${input.payload.leaseStartDate}T00:00:00.000Z`)
        : null,
      leaseEndDate: input.payload.leaseEndDate
        ? new Date(`${input.payload.leaseEndDate}T00:00:00.000Z`)
        : null,
      monthlyRentKsh: input.payload.monthlyRentKsh ?? null,
      depositKsh: input.payload.depositKsh ?? existingAgreement?.depositKsh ?? null,
      depositPaidKsh: input.payload.depositPaidKsh ?? existingAgreement?.depositPaidKsh ?? null,
      utilityDepositKsh: input.payload.utilityDepositKsh ?? existingAgreement?.utilityDepositKsh ?? null,
      utilityDepositPaidKsh: input.payload.utilityDepositPaidKsh ?? existingAgreement?.utilityDepositPaidKsh ?? null,
      paymentDueDay: input.payload.paymentDueDay ?? null,
      specialTerms: normalizeOptionalText(input.payload.specialTerms) ?? null
    };

    const hasValue = Object.values(normalizedPayload).some((value) =>
      Array.isArray(value) ? value.length > 0 : value != null
    );
    if (!hasValue) {
      await this.prisma.tenantAgreement.deleteMany({
        where: { tenancyId: tenancy.id }
      });

      return {
        houseNumber,
        hasActiveResident: true,
        residentUserId: tenancy.userId,
        agreement: null
      };
    }

    const leaseTermsChanged = Boolean(input.payload.requestAcknowledgment || (existingAgreement && (
      existingAgreement.monthlyRentKsh !== normalizedPayload.monthlyRentKsh ||
      existingAgreement.depositKsh !== normalizedPayload.depositKsh ||
      existingAgreement.utilityDepositKsh !== normalizedPayload.utilityDepositKsh ||
      existingAgreement.paymentDueDay !== normalizedPayload.paymentDueDay ||
      existingAgreement.specialTerms !== normalizedPayload.specialTerms ||
      (existingAgreement.leaseStartDate?.toISOString().slice(0, 10) ?? null) !== (normalizedPayload.leaseStartDate?.toISOString().slice(0, 10) ?? null) ||
      (existingAgreement.leaseEndDate?.toISOString().slice(0, 10) ?? null) !== (normalizedPayload.leaseEndDate?.toISOString().slice(0, 10) ?? null)
    )));
    const agreement = await this.prisma.tenantAgreement.upsert({
      where: { tenancyId: tenancy.id },
      update: {
        ...(leaseTermsChanged ? { status: "awaiting_resident", acceptanceMethod: null, acceptedAt: null, acceptedByUserId: null, acceptedByName: null, acceptanceNote: null } : {}),
        buildingId: input.buildingId,
        houseNumber,
        residentUserId: tenancy.userId,
        ...normalizedPayload
      },
      create: {
        tenancyId: tenancy.id,
        buildingId: input.buildingId,
        houseNumber,
        residentUserId: tenancy.userId,
        status: (normalizedPayload.monthlyRentKsh != null || normalizedPayload.depositKsh != null || normalizedPayload.utilityDepositKsh != null || normalizedPayload.specialTerms != null || normalizedPayload.leaseStartDate != null) ? "awaiting_resident" : "not_requested",
        ...normalizedPayload
      },
      select: {
        id: true,
        tenancyId: true,
        buildingId: true,
        houseNumber: true,
        residentUserId: true,
        identityType: true,
        identityNumber: true,
        identityDocumentUrls: true,
        occupationStatus: true,
        occupationLabel: true,
        organizationName: true,
        organizationLocation: true,
        studentRegistrationNumber: true,
        sponsorName: true,
        sponsorPhone: true,
        emergencyContactName: true,
        emergencyContactPhone: true,
        messageRecipientPhones: true,
        roommatePhones: true,
        roommateRentShareKsh: true,
        roommateSince: true,
        leaseStartDate: true,
        leaseEndDate: true,
        monthlyRentKsh: true,
        depositKsh: true,
        depositPaidKsh: true,
        utilityDepositKsh: true,
        utilityDepositPaidKsh: true,
        paymentDueDay: true,
        specialTerms: true,
        status: true,
        acceptanceMethod: true,
        acceptedAt: true,
        acceptedByUserId: true,
        acceptedByName: true,
        acceptanceNote: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return {
      houseNumber,
      hasActiveResident: true,
      residentUserId: tenancy.userId,
      agreement: mapTenantAgreement(agreement)
    };
  }

  async acknowledgeActiveTenantAgreement(input: {
    buildingId: string; houseNumber: string; residentUserId: string;
    method: "resident_portal" | "staff_witnessed"; actorUserId?: string; actorName: string; note?: string;
    leaseDocument?: { documentUrl: string; documentFileName: string } | null;
  }) {
    const houseNumber = normalizeHouseNumber(input.houseNumber);
    const tenancy = await this.prisma.tenancy.findFirst({
      where: { buildingId: input.buildingId, active: true, userId: input.residentUserId, unit: { houseNumber, isActive: true } },
      select: { id: true }, orderBy: { createdAt: "desc" }
    });
    if (!tenancy) throw new Error("ACTIVE_TENANCY_NOT_FOUND");
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.tenantAgreement.updateMany({
        where: { tenancyId: tenancy.id, status: "awaiting_resident" },
        data: { status: "verified", acceptanceMethod: input.method, acceptedAt: new Date(), acceptedByUserId: input.actorUserId ?? input.residentUserId, acceptedByName: input.actorName, acceptanceNote: normalizeOptionalText(input.note) ?? null }
      });
      if (updated.count !== 1) throw new Error("AGREEMENT_NOT_AWAITING_ACKNOWLEDGMENT");
      const agreement = await transaction.tenantAgreement.findUniqueOrThrow({ where: { tenancyId: tenancy.id } });
      await transaction.tenantAgreementAcknowledgment.create({
        data: {
          tenantAgreementId: agreement.id, method: input.method, actorUserId: input.actorUserId ?? input.residentUserId,
          actorName: input.actorName, note: normalizeOptionalText(input.note) ?? null,
          termsSnapshot: { leaseStartDate: agreement.leaseStartDate?.toISOString() ?? null, leaseEndDate: agreement.leaseEndDate?.toISOString() ?? null, monthlyRentKsh: agreement.monthlyRentKsh, depositKsh: agreement.depositKsh, utilityDepositKsh: agreement.utilityDepositKsh, paymentDueDay: agreement.paymentDueDay, specialTerms: agreement.specialTerms, leaseDocument: input.leaseDocument ? { documentUrl: input.leaseDocument.documentUrl, documentFileName: input.leaseDocument.documentFileName } : null }
        }
      });
      return agreement;
    });
  }

  async createLandlordAccessRequest(
    session: AuthenticatedUserSession,
    input: CreateLandlordAccessRequestInput
  ) {
    if (session.role !== "tenant") {
      throw new Error("LANDLORD_ACCESS_ALREADY_GRANTED");
    }

    const pending = await this.prisma.landlordAccessRequest.findFirst({
      where: {
        userId: session.userId,
        status: "pending"
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true
          }
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { requestedAt: "desc" }
    });

    if (pending) {
      return {
        created: false,
        request: mapLandlordAccessRequest(pending)
      };
    }

    const created = await this.prisma.landlordAccessRequest.create({
      data: {
        userId: session.userId,
        reason: input.reason?.trim() || undefined
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true
          }
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true
          }
        }
      }
    });

    return {
      created: true,
      request: mapLandlordAccessRequest(created)
    };
  }

  async listMyLandlordAccessRequests(
    session: AuthenticatedUserSession,
    status?: LandlordAccessRequestStatus
  ) {
    const rows = await this.prisma.landlordAccessRequest.findMany({
      where: {
        userId: session.userId,
        status
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true
          }
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { requestedAt: "desc" }
    });

    const mapped = rows.map((item) => mapLandlordAccessRequest(item));

    // Hide stale approved rows when user is no longer an active landlord.
    return mapped.filter((item) => {
      if (item.status !== "approved") {
        return true;
      }
      return item.user.role === "landlord";
    });
  }

  async listLandlordAccessRequests(
    status?: LandlordAccessRequestStatus,
    limit = 300
  ) {
    const boundedLimit = Math.min(Math.max(Math.floor(limit), 1), 2_000);

    const rows = await this.prisma.landlordAccessRequest.findMany({
      where: { status },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true
          }
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { requestedAt: "asc" },
      take: boundedLimit
    });

    const mapped = rows.map((item) => mapLandlordAccessRequest(item));

    // Hide stale approved rows when user is no longer an active landlord.
    return mapped.filter((item) => {
      if (item.status !== "approved") {
        return true;
      }
      return item.user.role === "landlord";
    });
  }

  async reviewLandlordAccessRequest(
    requestId: string,
    input: ReviewLandlordAccessRequestInput,
    reviewerUserId?: string
  ) {
    const existing = await this.prisma.landlordAccessRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        status: true,
        userId: true
      }
    });

    if (!existing) {
      throw new Error("LANDLORD_ACCESS_REQUEST_NOT_FOUND");
    }

    if (existing.status !== "pending") {
      throw new Error("LANDLORD_ACCESS_REQUEST_ALREADY_REVIEWED");
    }

    const reviewedAt = new Date();
    const nextStatus = input.action === "approve" ? "approved" : "rejected";

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedCount = await tx.landlordAccessRequest.updateMany({
        where: {
          id: requestId,
          status: "pending"
        },
        data: {
          status: nextStatus,
          reviewerNote: input.note?.trim() || undefined,
          reviewedAt,
          reviewedByUserId: reviewerUserId ?? null
        }
      });

      if (updatedCount.count === 0) {
        throw new Error("LANDLORD_ACCESS_REQUEST_ALREADY_REVIEWED");
      }

      if (input.action === "approve") {
        await tx.housingUser.updateMany({
          where: {
            id: existing.userId,
            role: "tenant"
          },
          data: {
            role: "landlord"
          }
        });
      }

      const finalRecord = await tx.landlordAccessRequest.findUnique({
        where: { id: requestId },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              role: true
            }
          },
          reviewedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true
            }
          }
        }
      });

      if (!finalRecord) {
        throw new Error("LANDLORD_ACCESS_REQUEST_NOT_FOUND");
      }

      return finalRecord;
    });

    return mapLandlordAccessRequest(updated);
  }

  async revokeLandlordRole(
    userId: string,
    input: AdminRevokeLandlordInput & { reviewerUserId?: string }
  ) {
    const targetUser = await this.prisma.housingUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true
      }
    });

    if (!targetUser) {
      throw new Error("LANDLORD_USER_NOT_FOUND");
    }

    if (targetUser.role !== "landlord") {
      throw new Error("LANDLORD_ROLE_NOT_ASSIGNED");
    }

    const revokedAt = new Date();
    const note = input.note?.trim() || undefined;

    const outcome = await this.prisma.$transaction(async (tx) => {
      const clearedBuildings = await tx.building.updateMany({
        where: {
          landlordUserId: targetUser.id
        },
        data: {
          landlordUserId: null
        }
      });

      await tx.housingUser.update({
        where: { id: targetUser.id },
        data: {
          role: "tenant"
        }
      });

      const revokedSessions = await tx.userSession.updateMany({
        where: {
          userId: targetUser.id,
          revokedAt: null
        },
        data: {
          revokedAt
        }
      });

      await tx.landlordAccessRequest.updateMany({
        where: {
          userId: targetUser.id,
          status: {
            in: ["pending", "approved"]
          }
        },
        data: {
          status: "rejected",
          reviewerNote: note ?? "Revoked during admin landlord-role removal.",
          reviewedAt: revokedAt,
          reviewedByUserId: input.reviewerUserId ?? null
        }
      });

      return {
        clearedBuildingsCount: clearedBuildings.count,
        revokedSessionsCount: revokedSessions.count
      };
    });

    return {
      user: {
        id: targetUser.id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        phone: targetUser.phone,
        previousRole: "landlord" as const,
        currentRole: "tenant" as const
      },
      note,
      revokedAt: revokedAt.toISOString(),
      clearedBuildingsCount: outcome.clearedBuildingsCount,
      revokedSessionsCount: outcome.revokedSessionsCount
    };
  }

  private isRateLimited(
    source: Map<string, LoginRateRecord>,
    key: string
  ): boolean {
    const now = nowMs();
    const record = source.get(key);
    return Boolean(record && record.resetAt > now && record.attempts >= this.loginMaxAttempts);
  }

  private trackFailedLogin(email: string) {
    const now = nowMs();
    const existing = this.loginRateByEmail.get(email);
    if (!existing || existing.resetAt <= now) {
      this.loginRateByEmail.set(email, {
        attempts: 1,
        resetAt: now + this.loginWindowMs
      });
      return;
    }

    this.loginRateByEmail.set(email, {
      attempts: existing.attempts + 1,
      resetAt: existing.resetAt
    });
  }

  private trackFailedPhoneLogin(phone: string) {
    const now = nowMs();
    const existing = this.loginRateByPhone.get(phone);
    if (!existing || existing.resetAt <= now) {
      this.loginRateByPhone.set(phone, {
        attempts: 1,
        resetAt: now + this.loginWindowMs
      });
      return;
    }

    this.loginRateByPhone.set(phone, {
      attempts: existing.attempts + 1,
      resetAt: existing.resetAt
    });
  }

  private async purgeExpiredSessions() {
    for (const [email, record] of this.loginRateByEmail) {
      if (record.resetAt <= nowMs()) {
        this.loginRateByEmail.delete(email);
      }
    }

    for (const [phone, record] of this.loginRateByPhone) {
      if (record.resetAt <= nowMs()) {
        this.loginRateByPhone.delete(phone);
      }
    }

    // Every request checks a session; clearing old ones from the database
    // once a minute is enough (expired and revoked sessions are refused
    // regardless).
    if (nowMs() - this.lastSessionPurgeAt < 60_000) {
      return;
    }
    this.lastSessionPurgeAt = nowMs();
    await this.prisma.userSession.deleteMany({
      where: {
        OR: [{ expiresAt: { lte: new Date() } }, { revokedAt: { not: null } }]
      }
    });
  }

  private lastSessionPurgeAt = 0;
}
