import { z } from "zod";
import { BUILDING_SETUP_STEPS } from "../services/buildingSetup.js";

export const cctvStatusSchema = z.enum(["none", "partial", "verified"]);
export const incidentSeveritySchema = z.enum(["low", "medium", "high"]);
export const incidentStatusSchema = z.enum([
  "open",
  "triaged",
  "in_progress",
  "resolved"
]);

const nonEmptyString = z.string().trim().min(1);
const optionalStringList = z.array(nonEmptyString).default([]);
const mediaAssetUrlSchema = z.string().trim().url().max(4_096);
export const collectionDestinationSchema = z.enum(["building_account", "agent"]);

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value !== "string") {
    return value;
  }

  return value.trim() === "" ? undefined : value;
};

export const createBuildingSchema = z.object({
  name: nonEmptyString,
  address: nonEmptyString,
  county: nonEmptyString,
  cctvStatus: cctvStatusSchema.default("none"),
  units: z.number().int().positive().optional(),
  houseNumbers: z.array(nonEmptyString.max(24)).min(1).max(1000).optional(),
  media: z.object({
    imageUrls: optionalStringList,
    videoUrls: optionalStringList,
    floorPlanUrl: z.string().trim().url().optional(),
    neighborhoodNotes: z.string().trim().optional()
  })
});

export const buildingMediaUpdateSchema = z.object({
  imageUrls: z.array(mediaAssetUrlSchema).max(6).default([])
});

export const buildingDetailsUpdateSchema = z
  .object({
    name: nonEmptyString.max(120).optional(),
    address: nonEmptyString.max(160).optional(),
    county: nonEmptyString.max(80).optional()
  })
  .refine(
    (value) => value.name !== undefined || value.address !== undefined || value.county !== undefined,
    { message: "Change the name, address or county." }
  );

export const deleteBuildingSchema = z.object({
  confirmBuildingId: nonEmptyString.max(80).optional(),
  confirmationText: z.literal("DELETE").optional()
});

export const landlordAddBuildingHousesSchema = z.object({
  houseNumbers: z.array(nonEmptyString.max(24)).min(1).max(1000)
});

export const landlordRemoveBuildingHouseSchema = z.object({
  confirmHouseNumber: nonEmptyString.max(24).optional(),
  confirmationText: z.literal("REMOVE").optional(),
  note: z.string().trim().max(280).optional()
});

export const landlordWriteOffRoomBalanceSchema = z.object({
  reason: z.string().trim().max(280).optional()
});

export const moveOutSettlementActionSchema = z.enum([
  "collect_before_move_out",
  "write_off",
  "transfer_to_resident_debt"
]);

export const landlordRemoveBuildingUserSchema = z.object({
  confirmUserId: nonEmptyString.max(120).optional(),
  confirmationText: z.literal("REMOVE").optional(),
  note: z.string().trim().max(280).optional(),
  settlementAction: moveOutSettlementActionSchema,
  settlementReason: z.string().trim().max(280).optional(),
  confirmedOutstandingKsh: z.number().int().min(0).max(5_000_000).optional(),
  sendGoodbye: z.boolean().optional()
});

export const adminRevokeLandlordSchema = z.object({
  confirmUserId: nonEmptyString.max(120).optional(),
  confirmationText: z.literal("REVOKE").optional(),
  note: z.string().trim().max(500).optional()
});

export const adminAssignBuildingLandlordSchema = z.object({
  identifier: z.string().trim().min(3).max(160)
});

export const createIncidentSchema = z.object({
  title: nonEmptyString,
  details: nonEmptyString,
  severity: incidentSeveritySchema.default("medium")
});

export const resolveIncidentSchema = z.object({
  resolutionNotes: z.string().trim().min(1).optional()
});

export const updateIncidentStatusSchema = z.object({
  status: incidentStatusSchema,
  resolutionNotes: z.string().trim().min(1).max(500).optional()
});

export const createVacancySnapshotSchema = z.object({
  movedOutAt: z.string().datetime(),
  beforeImageUrls: optionalStringList,
  afterImageUrls: optionalStringList,
  videoUrls: optionalStringList,
  structuralChanges: optionalStringList,
  damages: optionalStringList,
  repairs: optionalStringList,
  notes: z.string().trim().optional()
});

export const utilityBillingModeSchema = z.enum([
  "metered",
  "fixed_charge",
  "combined_charge",
  "disabled"
]);

export const wifiAccessModeSchema = z.enum([
  "disabled",
  "voucher_packages"
]);

export const kenyaPhoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+254|254|0)(?:7\d{8}|1\d{8})$/, {
    message: "Use a valid Kenyan number (e.g. 07..., 01..., or +254...)"
  });

export const revokeWifiEntitlementSchema = z.object({
  status: z.enum(["revoked", "suspended"]).default("revoked")
});

export const userReportTypeSchema = z.enum([
  "room_issue",
  "stolen_item",
  "general"
]);

const optionalDateTimeSchema = z.string().datetime().optional();

export const createUserReportSchema = z
  .object({
    type: userReportTypeSchema,
    title: nonEmptyString.max(100),
    details: z.string().trim().min(5).max(1500),
    stolenItem: z.string().trim().max(120).optional(),
    incidentWindowStartAt: optionalDateTimeSchema,
    incidentWindowEndAt: optionalDateTimeSchema,
    incidentLocation: z.string().trim().max(120).optional(),
    evidenceAttachments: z.array(mediaAssetUrlSchema).max(8).default([]),
    caseReference: z.string().trim().max(80).optional()
  })
  .superRefine((value, context) => {
    if (value.type === "stolen_item") {
      if (!value.stolenItem) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stolenItem"],
          message: "Stolen item is required when reporting theft."
        });
      }

      if (!value.incidentWindowStartAt) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["incidentWindowStartAt"],
          message: "Incident start time is required for theft workflow."
        });
      }

      if (!value.incidentWindowEndAt) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["incidentWindowEndAt"],
          message: "Incident end time is required for theft workflow."
        });
      }

      if (!value.incidentLocation) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["incidentLocation"],
          message: "Incident location is required for theft workflow."
        });
      }
    }

    if (value.incidentWindowStartAt && value.incidentWindowEndAt) {
      const startMs = new Date(value.incidentWindowStartAt).getTime();
      const endMs = new Date(value.incidentWindowEndAt).getTime();

      if (endMs < startMs) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["incidentWindowEndAt"],
          message: "Incident end time must be after start time."
        });
      }
    }
  });

export const houseNumberQuerySchema = z.object({
  houseNumber: nonEmptyString.max(24)
});

export const residentPushSubscriptionSchema = z.object({
  endpoint: z.string().trim().url().max(2_048),
  expirationTime: z.number().int().nullable().optional(),
  keys: z.object({
    p256dh: z.string().trim().min(1).max(1_024),
    auth: z.string().trim().min(1).max(512)
  })
});

export const mediaUploadCategorySchema = z.enum([
  "support_evidence",
  "resident_identity",
  "building_profile",
  "meter_photo"
]);

export const mediaUploadSignatureRequestSchema = z.object({
  category: mediaUploadCategorySchema,
  buildingId: nonEmptyString.optional(),
  houseNumber: nonEmptyString.max(24).optional()
});

export const deleteResidentPushSubscriptionSchema = z.object({
  endpoint: z.string().trim().url().max(2_048)
});

export const ownerNotificationReadSchema = z.object({
  notificationIds: z.array(nonEmptyString.max(120)).max(100).optional()
});

export const landlordMessageSendSchema = z
  .object({
    recipientScope: z.enum(["phone", "room", "building", "all_buildings"]),
    buildingId: z.preprocess(
      emptyStringToUndefined,
      nonEmptyString.max(120).optional()
    ),
    houseNumber: z.preprocess(
      emptyStringToUndefined,
      nonEmptyString.max(24).optional()
    ),
    phoneNumber: z.preprocess(emptyStringToUndefined, kenyaPhoneSchema.optional()),
    phoneNumbers: z.array(kenyaPhoneSchema).max(3).optional(),
    title: z.preprocess(emptyStringToUndefined, nonEmptyString.max(48).optional()),
    message: nonEmptyString.max(1000)
  })
  .superRefine((value, ctx) => {
    const phoneNumbers = value.phoneNumbers?.length
      ? value.phoneNumbers
      : value.phoneNumber ? [value.phoneNumber] : [];
    if (value.recipientScope === "phone" && phoneNumbers.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["phoneNumbers"],
        message: "At least one phone number is required."
      });
    }

    if (
      (value.recipientScope === "room" || value.recipientScope === "building") &&
      !value.buildingId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["buildingId"],
        message: "Building is required."
      });
    }

    if (value.recipientScope === "room" && !value.houseNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["houseNumber"],
        message: "Room or house number is required."
      });
    }

    const fullMessage = value.title
      ? `${value.title}: ${value.message}`
      : value.message;
    if (fullMessage.length > 1000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["message"],
        message: "Title and message together must fit within 1000 characters."
      });
    }
  });

export const landlordMessageDraftUpdateSchema = z.object({
  title: z.preprocess(emptyStringToUndefined, nonEmptyString.max(48).optional()),
  message: nonEmptyString.max(1000)
});

export const landlordAutomaticMessageRulesUpdateSchema = z
  .object({
    buildingId: nonEmptyString.max(120),
    automaticSmsEnabled: z.boolean().optional(),
    paymentReceiptsEnabled: z.boolean().optional(),
    rentRemindersEnabled: z.boolean().optional(),
    utilityRemindersEnabled: z.boolean().optional(),
    overdueNoticesEnabled: z.boolean().optional(),
    lateFeeNoticesEnabled: z.boolean().optional(),
    meterReadingReceiptsEnabled: z.boolean().optional()
  })
  .refine(
    (value) =>
      typeof value.automaticSmsEnabled === "boolean" ||
      typeof value.paymentReceiptsEnabled === "boolean" ||
      typeof value.rentRemindersEnabled === "boolean" ||
      typeof value.utilityRemindersEnabled === "boolean" ||
      typeof value.overdueNoticesEnabled === "boolean" ||
      typeof value.lateFeeNoticesEnabled === "boolean" ||
      typeof value.meterReadingReceiptsEnabled === "boolean",
    {
      message: "Provide at least one automatic message rule to update."
    }
  );

export const updateResidentNotificationPreferencesSchema = z
  .object({
    smsEnabled: z.boolean().optional(),
    rentEnabled: z.boolean().optional(),
    utilityEnabled: z.boolean().optional(),
    supportEnabled: z.boolean().optional()
  })
  .refine(
    (value) =>
      typeof value.smsEnabled === "boolean" ||
      typeof value.rentEnabled === "boolean" ||
      typeof value.utilityEnabled === "boolean" ||
      typeof value.supportEnabled === "boolean",
    {
      message: "Provide at least one notification preference to update."
    }
  );

export const upsertRentDueSchema = z.object({
  monthlyRentKsh: z.number().int().min(0).max(500_000),
  balanceKsh: z.number().int().min(0).max(5_000_000),
  dueDate: z.string().datetime(),
  note: z.string().trim().max(280).optional()
});

export const utilityTypeSchema = z.enum(["water", "electricity"]);

export const utilityPaymentProviderSchema = z.enum([
  "mpesa",
  "cash",
  "bank",
  "card"
]);

export const billingMonthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: "Use YYYY-MM format for billing month."
  });

export const landlordRentBulkSheetSchema = z.object({
  billingMonth: billingMonthSchema,
  dueDate: z.string().datetime(),
  note: z.string().trim().max(280).optional(),
  rows: z
    .array(
      z.object({
        houseNumber: nonEmptyString.max(24),
        monthlyRentKsh: z.number().int().min(0).max(500_000),
        depositKsh: z.number().int().min(0).max(10_000_000).optional(),
        balanceKsh: z.number().int().min(0).max(5_000_000).optional()
      })
    )
    .min(1)
    .max(2_000)
});

const optionalRentAmountSchema = z
  .number()
  .int()
  .min(0)
  .max(10_000_000)
  .nullable()
  .optional();
const optionalRentDueDaySchema = z.number().int().min(1).max(31).nullable().optional();
const optionalRentGraceDaysSchema = z.number().int().min(0).max(31).nullable().optional();
const optionalRentDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: "Use YYYY-MM-DD format."
  })
  .nullable()
  .optional();

export const landlordRentSetupSheetSchema = z.object({
  buildingDefaultMonthlyRentKsh: optionalRentAmountSchema,
  buildingDefaultDepositKsh: optionalRentAmountSchema,
  buildingDefaultUtilityDepositKsh: optionalRentAmountSchema,
  buildingDefaultDueDay: optionalRentDueDaySchema,
  buildingDefaultGraceDays: z.number().int().min(0).max(31).optional(),
  // Standard monthly utility charge, the units it includes, and the price of
  // each unit above that when the meter is read.
  buildingUtilityChargeKsh: z.number().int().min(0).max(100_000).optional(),
  buildingIncludedUnits: z.number().min(0).max(100_000).optional(),
  buildingExtraUnitPriceKsh: z.number().min(0).max(100_000).optional(),
  chargeStartDate: optionalRentDateSchema,
  note: z.string().trim().max(280).optional(),
  rows: z
    .array(
      z.object({
        houseNumber: nonEmptyString.max(24),
        monthlyRentKsh: optionalRentAmountSchema,
        depositKsh: optionalRentAmountSchema,
        depositPaidKsh: optionalRentAmountSchema,
        utilityDepositKsh: optionalRentAmountSchema,
        utilityDepositPaidKsh: optionalRentAmountSchema,
        balanceKsh: optionalRentAmountSchema,
        currentMonthPaidKsh: optionalRentAmountSchema,
        // Standard monthly utility charge for this house; null = building default.
        utilityChargeKsh: z.number().int().min(0).max(100_000).nullable().optional(),
        // Tenant sheet: this calendar month's rent paid, and rent owed from before.
        monthRentPaidKsh: optionalRentAmountSchema,
        owedBeforeKsh: z.number().int().min(0).max(5_000_000).nullable().optional(),
        openingArrearsKsh: z.number().int().min(0).max(5_000_000).nullable().optional(),
        openingArrearsAsOf: optionalRentDateSchema,
        openingArrearsNote: z.string().trim().max(280).nullable().optional(),
        paymentDueDay: optionalRentDueDaySchema,
        graceDays: optionalRentGraceDaysSchema,
        active: z.boolean().optional(),
        note: z.string().trim().max(280).optional()
      })
    )
    .max(2_000)
    .default([])
});

const utilityMeterNumberField = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine(
    (value) => {
      const normalized = value.trim().toUpperCase();
      return normalized !== "NO-METER" && normalized !== "METER-UNSET";
    },
    {
      message: "Enter the actual meter number or leave the field blank."
    }
  );

export const upsertUtilityMeterSchema = z.object({
  meterNumber: utilityMeterNumberField
});

export const createUtilityBillSchema = z
  .object({
    billingMonth: billingMonthSchema,
    meterNumber: utilityMeterNumberField.optional(),
    previousReading: z.number().min(0).max(10_000_000).optional(),
    currentReading: z.number().min(0).max(10_000_000).optional(),
    ratePerUnitKsh: z.number().min(0).max(50_000).optional(),
    fixedChargeKsh: z.number().min(0).max(200_000).default(0),
    dueDate: z.string().datetime(),
    note: z.string().trim().max(280).optional()
  })
  .superRefine((value, context) => {
    const hasCurrentReading = value.currentReading != null;
    const hasRate = value.ratePerUnitKsh != null;
    const hasAnyReadingData = value.previousReading != null || hasCurrentReading;

    if (hasRate && !hasCurrentReading) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentReading"],
        message: "Current reading is required when rate per unit is provided."
      });
    }

    if (value.previousReading != null && !hasCurrentReading) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentReading"],
        message: "Current reading is required when previous reading is provided."
      });
    }

    if (
      value.previousReading != null &&
      value.currentReading != null &&
      value.currentReading < value.previousReading
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentReading"],
        message:
          "Current reading must be greater than or equal to previous reading."
      });
    }

    if (!hasAnyReadingData && value.fixedChargeKsh <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fixedChargeKsh"],
        message:
          "Provide a fixed charge greater than zero, or meter reading details."
      });
    }
  });

export const recordUtilityPaymentSchema = z.object({
  billingMonth: billingMonthSchema.optional(),
  amountKsh: z.number().positive().max(500_000),
  provider: utilityPaymentProviderSchema.default("mpesa"),
  providerReference: z.string().trim().max(120).optional(),
  paidAt: z.string().datetime().optional(),
  collectionDestination: collectionDestinationSchema.optional(),
  collectedByName: z.string().trim().max(120).optional(),
  note: z.string().trim().max(280).optional(),
  phoneNumber: kenyaPhoneSchema.optional()
}).superRefine((value, context) => {
  if (value.collectionDestination === "agent" && !value.collectedByName?.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["collectedByName"], message: "Enter the agent who received this payment." });
  }
});

export const residentPaymentReportSchema = z
  .object({
    paymentType: z.enum(["rent", "utilities", "rent_deposit", "utility_deposit"]),
    utilityType: utilityTypeSchema.optional(),
    amountKsh: z.number().int().positive().max(500_000),
    provider: utilityPaymentProviderSchema,
    providerReference: z.string().trim().max(120).optional(),
    paidAt: z.string().trim().min(10).max(40),
    receivedByName: z.string().trim().max(120).optional(),
    note: z.string().trim().max(500).optional()
  })
  .superRefine((value, context) => {
    if (value.paymentType === "utilities" && !value.utilityType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["utilityType"],
        message: "Choose water or electricity for this utility payment."
      });
    }
    if (value.paymentType !== "utilities" && value.utilityType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["utilityType"],
        message: "A utility type is only used for utility bill payments."
      });
    }
  });

export const ticketStatusSchema = z.enum([
  "open",
  "triaged",
  "in_progress",
  "resolved"
]);

export const updateTicketStatusSchema = z.object({
  status: ticketStatusSchema,
  resolutionNotes: z.string().trim().max(500).optional(),
  adminNote: z.string().trim().max(500).optional()
});

export const tenantIdentityTypeSchema = z.enum([
  "national_id",
  "passport",
  "alien_id",
  "other"
]);

export const tenantOccupationStatusSchema = z.enum([
  "employed",
  "self_employed",
  "student",
  "sponsored",
  "unemployed",
  "other"
]);

const optionalTenantIdentityTypeSchema = z.preprocess(
  emptyStringToUndefined,
  tenantIdentityTypeSchema.optional()
);
const optionalTenantOccupationStatusSchema = z.preprocess(
  emptyStringToUndefined,
  tenantOccupationStatusSchema.optional()
);
const optionalTenantTextSchema = (max: number) =>
  z.preprocess(emptyStringToUndefined, z.string().trim().max(max).optional());
const optionalTenantPhoneSchema = z.preprocess(
  emptyStringToUndefined,
  kenyaPhoneSchema.optional()
);
const optionalTenantIdentityDocumentUrlsSchema = z
  .array(mediaAssetUrlSchema)
  .max(4)
  .optional();

export const residentPasswordSetupSchema = z
  .object({
    buildingId: nonEmptyString,
    houseNumber: nonEmptyString.max(24),
    phoneNumber: kenyaPhoneSchema,
    password: z.string().min(8).max(128),
    identityType: optionalTenantIdentityTypeSchema,
    identityNumber: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().min(4).max(80).optional()
    ),
    occupationStatus: optionalTenantOccupationStatusSchema,
    occupationLabel: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().min(2).max(120).optional()
    )
  })
  .superRefine((value, context) => {
    if (value.identityNumber && !value.identityType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityType"],
        message: "Select the ID type for the provided ID number."
      });
    }
  });

export const residentAccessCodeRequestSchema = z.object({
  buildingId: nonEmptyString.max(120),
  houseNumber: nonEmptyString.max(24),
  phoneNumber: kenyaPhoneSchema,
  purpose: z.enum(["phone_verification", "password_reset"]).optional()
});

export const residentAccessCodeVerifySchema = residentAccessCodeRequestSchema.extend({
  code: z.string().trim().regex(/^\d{6}$/),
  password: z.string().min(8).max(128)
});

export const residentPhoneLoginSchema = z.object({
  buildingId: z.preprocess(emptyStringToUndefined, nonEmptyString.optional()),
  houseNumber: z.preprocess(
    emptyStringToUndefined,
    nonEmptyString.max(24).optional()
  ),
  phoneNumber: kenyaPhoneSchema,
  password: z.string().min(1).max(128)
});

export const residentChangePasswordSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128)
  })
  .superRefine((value, context) => {
    if (value.newPassword !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Confirmation password must match the new password."
      });
    }
  });

export const accountChangePasswordSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128)
  })
  .superRefine((value, context) => {
    if (value.newPassword !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Confirmation password must match the new password."
      });
    }
  });

export const landlordDirectTenantCreateSchema = z.object({
  buildingId: nonEmptyString.max(120),
  houseNumber: nonEmptyString.max(24),
  fullName: nonEmptyString.max(120),
  phoneNumber: kenyaPhoneSchema,
  identityType: optionalTenantIdentityTypeSchema,
  identityNumber: z.preprocess(
    emptyStringToUndefined,
    z.string().trim().min(4).max(80).optional()
  ),
  identityDocumentUrls: optionalTenantIdentityDocumentUrlsSchema,
  occupationStatus: optionalTenantOccupationStatusSchema,
  occupationLabel: optionalTenantTextSchema(120),
  organizationName: optionalTenantTextSchema(160),
  organizationLocation: optionalTenantTextSchema(160),
  studentRegistrationNumber: optionalTenantTextSchema(120),
  sponsorName: optionalTenantTextSchema(120),
  sponsorPhone: optionalTenantPhoneSchema,
  emergencyContactName: optionalTenantTextSchema(120),
  emergencyContactPhone: optionalTenantPhoneSchema,
  leaseStartDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  leaseEndDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  monthlyRentKsh: z.number().int().min(0).max(10_000_000).optional(),
  depositKsh: z.number().int().min(0).max(10_000_000).optional(),
  paymentDueDay: z.number().int().min(1).max(31).optional(),
  specialTerms: optionalTenantTextSchema(1_200),
  acceptanceNote: optionalTenantTextSchema(280),
  billingStartDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, {
      message: "Use YYYY-MM-DD format."
    })
    .optional(),
  note: optionalTenantTextSchema(280)
}).transform((value) => ({
  ...value,
  // Preserve the landlord form's historical default for IDs submitted without a type.
  identityType: value.identityType ?? (value.identityNumber ? "national_id" : undefined)
}));

export const residentPasswordRecoveryRequestSchema = z.object({
  buildingId: nonEmptyString,
  houseNumber: nonEmptyString.max(24),
  phoneNumber: kenyaPhoneSchema,
  note: z.string().trim().max(280).optional()
});

export const accountPasswordRecoveryRequestSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  note: z.string().trim().max(280).optional()
});

export const accountPasswordRecoveryVerifySchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  code: z.string().trim().regex(/^\d{6}$/),
  newPassword: z.string().min(8).max(128)
});

export const residentPasswordRecoveryReviewSchema = z
  .object({
    action: z.enum(["review", "reject"]),
    note: z.string().trim().max(500).optional()
  });

export const adminLoginSchema = z
  .object({
    accessToken: z.string().trim().max(200).optional(),
    username: z.string().trim().max(80).optional(),
    password: z.string().trim().max(120).optional()
  })
  .superRefine((value, context) => {
    const hasToken = Boolean(value.accessToken && value.accessToken.length > 0);
    const hasUsername = Boolean(value.username && value.username.length > 0);
    const hasPassword = Boolean(value.password && value.password.length > 0);

    if (hasToken) {
      return;
    }

    if (hasUsername && hasPassword) {
      return;
    }

    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["accessToken"],
      message: "Provide either accessToken or username/password."
    });
  });

export const adminAccessCredentialUpdateSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[A-Za-z0-9._@-]+$/, {
        message:
          "Username can only include letters, numbers, dots, underscores, hyphens, and @."
      }),
    password: z.string().trim().min(8).max(120),
    confirmPassword: z.string().trim().min(8).max(120)
  })
  .superRefine((value, context) => {
    if (value.password !== value.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Confirmation password must match the new password."
      });
    }
  });

export const userRoleSchema = z.enum([
  "tenant",
  "landlord",
  "staff",
  "admin",
  "root_admin"
]);

export const landlordSignupCodeSchema = z.object({
  fullName: nonEmptyString.max(120),
  phoneNumber: kenyaPhoneSchema
});

export const landlordSignupSchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().trim().regex(/^\d{6}$/, { message: "Enter the 6-digit code." }),
  password: z.string().min(8, { message: "Use at least 8 characters." }).max(128),
  email: z.string().trim().email().max(160).optional()
});

export const landlordSetupBuildingSchema = z.object({
  name: nonEmptyString.max(120),
  address: nonEmptyString.max(160),
  county: nonEmptyString.max(60),
  houseNumbers: z.array(nonEmptyString.max(24)).min(1).max(1000)
});

export const landlordSetupProgressSchema = z.object({
  step: z.enum(BUILDING_SETUP_STEPS).optional(),
  complete: z.literal(true).optional()
});

export const userRegisterSchema = z.object({
  fullName: nonEmptyString.max(120),
  email: z.string().trim().email().max(160),
  phoneNumber: kenyaPhoneSchema,
  password: z.string().min(8).max(128)
});

export const ownerStaffCreateSchema = z.object({
  buildingIds: z.array(nonEmptyString.max(120)).min(1).max(100),
  fullName: nonEmptyString.max(120),
  email: z.string().trim().email().max(160),
  phoneNumber: kenyaPhoneSchema,
  temporaryPassword: z.string().min(8).max(128),
  note: z.string().trim().max(280).optional()
});

export const ownerStaffDisableSchema = z.object({
  confirmUserId: nonEmptyString.max(120).optional(),
  confirmationText: z.literal("DISABLE").optional(),
  note: z.string().trim().max(280).optional()
});

export const userLoginSchema = z
  .object({
    email: z.string().trim().email().max(160).optional(),
    phoneNumber: kenyaPhoneSchema.optional(),
    password: z.string().min(1).max(128)
  })
  .superRefine((value, context) => {
    const hasEmail = Boolean(value.email && value.email.trim().length > 0);
    const hasPhone = Boolean(
      value.phoneNumber && value.phoneNumber.trim().length > 0
    );

    if (hasEmail || hasPhone) {
      return;
    }

    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["email"],
      message: "Provide either email or phone number."
    });
  });

export const tenantApplicationSchema = z.object({
  buildingId: nonEmptyString,
  houseNumber: nonEmptyString.max(24),
  identityType: optionalTenantIdentityTypeSchema,
  identityNumber: optionalTenantTextSchema(80),
  occupationStatus: optionalTenantOccupationStatusSchema,
  occupationLabel: optionalTenantTextSchema(120),
  note: optionalTenantTextSchema(280)
});

const tenantAgreementDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: "Use YYYY-MM-DD format."
  });

export const tenantAgreementUpsertSchema = z
  .object({
    requestAcknowledgment: z.boolean().optional(),
    identityType: optionalTenantIdentityTypeSchema,
    identityNumber: optionalTenantTextSchema(80),
    identityDocumentUrls: optionalTenantIdentityDocumentUrlsSchema,
    occupationStatus: optionalTenantOccupationStatusSchema,
    occupationLabel: optionalTenantTextSchema(120),
    organizationName: optionalTenantTextSchema(160),
    organizationLocation: optionalTenantTextSchema(160),
    studentRegistrationNumber: optionalTenantTextSchema(80),
    sponsorName: optionalTenantTextSchema(120),
    sponsorPhone: optionalTenantPhoneSchema,
    emergencyContactName: optionalTenantTextSchema(120),
    emergencyContactPhone: optionalTenantPhoneSchema,
    leaseStartDate: tenantAgreementDateSchema.optional(),
    leaseEndDate: tenantAgreementDateSchema.optional(),
    monthlyRentKsh: z.number().int().min(0).max(10_000_000).optional(),
    depositKsh: z.number().int().min(0).max(10_000_000).optional(),
    depositPaidKsh: z.number().int().min(0).max(10_000_000).optional(),
    utilityDepositKsh: z.number().int().min(0).max(10_000_000).optional(),
    utilityDepositPaidKsh: z.number().int().min(0).max(10_000_000).optional(),
    paymentDueDay: z.number().int().min(1).max(31).optional(),
    specialTerms: z.string().trim().max(1_200).optional()
  })
  .superRefine((value, context) => {
    if (value.identityNumber && !value.identityType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityType"],
        message: "Select the ID type for the provided ID number."
      });
    }

    if (value.identityDocumentUrls?.length && (!value.identityType || !value.identityNumber)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityNumber"],
        message: "Add the ID type and ID number before uploading ID photos."
      });
    }

    if (
      value.occupationStatus &&
      ["employed", "self_employed", "student"].includes(value.occupationStatus) &&
      !value.organizationName
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["organizationName"],
        message:
          "Employer, business, or school name is required for this occupation status."
      });
    }

    if (value.leaseStartDate && value.leaseEndDate) {
      const startAt = new Date(`${value.leaseStartDate}T00:00:00.000Z`);
      const endAt = new Date(`${value.leaseEndDate}T00:00:00.000Z`);
      if (endAt.getTime() < startAt.getTime()) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["leaseEndDate"],
          message: "Lease end date must be on or after the lease start date."
        });
      }
    }

    if (value.depositPaidKsh != null && value.depositKsh == null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["depositKsh"],
        message: "Set the agreed deposit before recording how much has been paid."
      });
    }

    if (
      value.depositPaidKsh != null &&
      value.depositKsh != null &&
      value.depositPaidKsh > value.depositKsh
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["depositPaidKsh"],
        message: "Deposit paid cannot be more than the agreed deposit amount."
      });
    }

    if (value.utilityDepositPaidKsh != null && value.utilityDepositKsh == null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["utilityDepositKsh"], message: "Set the agreed utility deposit before recording how much has been paid." });
    }
    if (value.utilityDepositPaidKsh != null && value.utilityDepositKsh != null && value.utilityDepositPaidKsh > value.utilityDepositKsh) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["utilityDepositPaidKsh"], message: "Utility deposit paid cannot be more than the agreed utility deposit amount." });
    }
  });

export const landlordResidentPhoneUpdateSchema = z.object({
  phoneNumber: kenyaPhoneSchema,
  additionalPhoneNumbers: z.array(kenyaPhoneSchema).max(2).optional().default([]),
  roommatePhoneNumbers: z.array(kenyaPhoneSchema).max(2).optional().default([]),
  // The roommate's monthly rent; empty means half.
  roommateRentShareKsh: z.number().int().min(0).max(500_000).nullable().optional()
});

export const landlordHousePaymentDayUpdateSchema = z.object({
  paymentDueDay: z.number().int().min(1).max(31)
});

export const landlordTenantAgreementDraftSaveSchema = z
  .object({
    buildingId: nonEmptyString.max(120),
    houseNumber: nonEmptyString.max(24),
    fullName: nonEmptyString.max(120),
    phoneNumber: kenyaPhoneSchema,
    identityType: optionalTenantIdentityTypeSchema,
    identityNumber: optionalTenantTextSchema(80),
    identityDocumentUrls: optionalTenantIdentityDocumentUrlsSchema,
    leaseStartDate: tenantAgreementDateSchema.optional(),
    leaseEndDate: tenantAgreementDateSchema.optional(),
    occupationStatus: optionalTenantOccupationStatusSchema,
    occupationLabel: optionalTenantTextSchema(120),
    organizationName: optionalTenantTextSchema(160),
    organizationLocation: optionalTenantTextSchema(160),
    studentRegistrationNumber: optionalTenantTextSchema(120),
    sponsorName: optionalTenantTextSchema(120),
    sponsorPhone: optionalTenantPhoneSchema,
    emergencyContactName: optionalTenantTextSchema(120),
    emergencyContactPhone: optionalTenantPhoneSchema,
    monthlyRentKsh: z.number().int().min(0).max(10_000_000).optional(),
    depositKsh: z.number().int().min(0).max(10_000_000).optional(),
    depositPaidKsh: z.number().int().min(0).max(10_000_000).optional(),
    utilityDepositKsh: z.number().int().min(0).max(10_000_000).optional(),
    utilityDepositPaidKsh: z.number().int().min(0).max(10_000_000).optional(),
    paymentDueDay: z.number().int().min(1).max(31).optional(),
    specialTerms: optionalTenantTextSchema(1_200),
    acceptanceMethod: z.enum(["resident_portal", "staff_witnessed"]).optional(),
    staffWitnessConfirmed: z.boolean().optional(),
    acceptanceNote: optionalTenantTextSchema(280),
    note: optionalTenantTextSchema(280)
  })
  .superRefine((value, context) => {
    if (value.leaseStartDate && value.leaseEndDate && value.leaseEndDate < value.leaseStartDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["leaseEndDate"], message: "Lease end date must be on or after the lease start date." });
    }
    if (value.depositPaidKsh != null && value.depositKsh == null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["depositKsh"], message: "Set the agreed deposit before recording how much has been paid." });
    }
    if (value.depositPaidKsh != null && value.depositKsh != null && value.depositPaidKsh > value.depositKsh) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["depositPaidKsh"], message: "Deposit paid cannot be more than the agreed deposit amount." });
    }
    if (value.utilityDepositPaidKsh != null && value.utilityDepositKsh == null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["utilityDepositKsh"], message: "Set the agreed utility deposit before recording how much has been paid." });
    }
    if (value.utilityDepositPaidKsh != null && value.utilityDepositKsh != null && value.utilityDepositPaidKsh > value.utilityDepositKsh) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["utilityDepositPaidKsh"], message: "Utility deposit paid cannot be more than the agreed utility deposit amount." });
    }
  });

export const residentTenantProfileUpsertSchema = z
  .object({
    identityType: optionalTenantIdentityTypeSchema,
    identityNumber: optionalTenantTextSchema(80),
    identityDocumentUrls: optionalTenantIdentityDocumentUrlsSchema,
    occupationStatus: optionalTenantOccupationStatusSchema,
    occupationLabel: optionalTenantTextSchema(120),
    organizationName: optionalTenantTextSchema(160),
    organizationLocation: optionalTenantTextSchema(160),
    studentRegistrationNumber: optionalTenantTextSchema(80),
    sponsorName: optionalTenantTextSchema(120),
    sponsorPhone: optionalTenantPhoneSchema,
    emergencyContactName: optionalTenantTextSchema(120),
    emergencyContactPhone: optionalTenantPhoneSchema
  })
  .superRefine((value, context) => {
    if (value.identityNumber && !value.identityType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityType"],
        message: "Select the ID type for the provided ID number."
      });
    }

    if (value.identityDocumentUrls?.length && (!value.identityType || !value.identityNumber)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identityNumber"],
        message: "Add the ID type and ID number before uploading ID photos."
      });
    }

    if (
      value.occupationStatus &&
      ["employed", "self_employed", "student"].includes(value.occupationStatus) &&
      !value.organizationName
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["organizationName"],
        message:
          "Employer, business, or school name is required for this occupation status."
      });
    }
  });

export const landlordDecisionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(280).optional()
});

export const landlordPaymentAccessUpdateSchema = z
  .object({
    rentEnabled: z.boolean().optional(),
    waterEnabled: z.boolean().optional(),
    electricityEnabled: z.boolean().optional(),
    rentPaymentWindowDays: z.number().int().min(1).max(31).optional(),
    rentGraceDays: z.number().int().min(0).max(31).optional(),
    lateRentPenaltyEnabled: z.boolean().optional(),
    lateRentPenaltyAmountKsh: z.number().int().min(0).max(500_000).optional(),
    acknowledgeImpact: z.literal(true),
    note: z.string().trim().max(280).optional()
  })
  .refine(
    (value) =>
      typeof value.rentEnabled === "boolean" ||
      typeof value.waterEnabled === "boolean" ||
      typeof value.electricityEnabled === "boolean" ||
      typeof value.rentPaymentWindowDays === "number" ||
      typeof value.rentGraceDays === "number" ||
      typeof value.lateRentPenaltyEnabled === "boolean" ||
      typeof value.lateRentPenaltyAmountKsh === "number",
    {
      message: "Provide at least one payment setting to update."
    }
  );

export const landlordPaymentProfileUpdateSchema = z.object({
  profileId: z.string().trim().min(1).max(80).default("default"),
  accountReference: z.string().trim().max(40).optional(),
  note: z.string().trim().max(280).optional()
});

export const landlordPaymentInstructionsUpdateSchema = z.object({
  primaryMethod: z.enum(["mpesa", "bank", "cash", "manual"]).default("mpesa"),
  mpesaBusinessNumber: z.string().trim().max(40).optional(),
  mpesaAccountReference: z.string().trim().max(80).optional(),
  mpesaAccountName: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  bankPaybillNumber: z.string().trim().max(40).optional(),
  bankPaybillAccountReference: z.string().trim().max(80).optional(),
  bankAccountName: z.string().trim().max(120).optional(),
  bankAccountNumber: z.string().trim().max(80).optional(),
  bankBranch: z.string().trim().max(120).optional(),
  bankSwiftCode: z.string().trim().max(40).optional(),
  cashLocation: z.string().trim().max(160).optional(),
  instructions: z.string().trim().max(800).optional(),
  proofInstructions: z.string().trim().max(800).optional(),
  note: z.string().trim().max(280).optional()
});

export const landlordBuildingConfigurationUpdateSchema = z
  .object({
    rentEnabled: z.boolean().optional(),
    waterEnabled: z.boolean().optional(),
    electricityEnabled: z.boolean().optional(),
    wifiEnabled: z.boolean().optional(),
    tenantApplicationsEnabled: z.boolean().optional(),
    tenantAgreementsEnabled: z.boolean().optional(),
    incidentsEnabled: z.boolean().optional(),
    maintenanceEnabled: z.boolean().optional(),
    caretakerEnabled: z.boolean().optional(),
    expenditureTrackingEnabled: z.boolean().optional(),
    utilityBillingMode: utilityBillingModeSchema.optional(),
    defaultWaterRatePerUnitKsh: z.number().min(0).max(50_000).nullable().optional(),
    defaultElectricityRatePerUnitKsh: z.number().min(0).max(50_000).nullable().optional(),
    defaultWaterFixedChargeKsh: z.number().min(0).max(200_000).nullable().optional(),
    defaultElectricityFixedChargeKsh: z.number().min(0).max(200_000).nullable().optional(),
    defaultCombinedUtilityChargeKsh: z.number().int().min(0).max(200_000).nullable().optional(),
    defaultMonthlyRentKsh: z.number().int().min(0).max(10_000_000).nullable().optional(),
    defaultRentDueDay: z.number().int().min(1).max(31).nullable().optional(),
    meterReadingDay: z.number().int().min(1).max(31).nullable().optional(),
    includedWaterUnits: z.number().min(0).max(100_000).nullable().optional(),
    includedElectricityUnits: z.number().min(0).max(100_000).nullable().optional(),
    utilityBalanceVisibleDays: z.number().int().min(0).max(60).optional(),
    rentPaymentWindowDays: z.number().int().min(1).max(31).optional(),
    rentGraceDays: z.number().int().min(0).max(31).optional(),
    lateRentPenaltyEnabled: z.boolean().optional(),
    lateRentPenaltyAmountKsh: z.number().int().min(0).max(500_000).optional(),
    allowManualRentPosting: z.boolean().optional(),
    allowManualUtilityPosting: z.boolean().optional(),
    wifiAccessMode: wifiAccessModeSchema.optional(),
    acknowledgeImpact: z.literal(true),
    note: z.string().trim().max(280).optional()
  })
  .refine(
    (value) =>
      typeof value.rentEnabled === "boolean" ||
      typeof value.waterEnabled === "boolean" ||
      typeof value.electricityEnabled === "boolean" ||
      typeof value.wifiEnabled === "boolean" ||
      typeof value.tenantApplicationsEnabled === "boolean" ||
      typeof value.tenantAgreementsEnabled === "boolean" ||
      typeof value.incidentsEnabled === "boolean" ||
      typeof value.maintenanceEnabled === "boolean" ||
      typeof value.caretakerEnabled === "boolean" ||
      typeof value.expenditureTrackingEnabled === "boolean" ||
      value.defaultWaterRatePerUnitKsh !== undefined ||
      value.defaultElectricityRatePerUnitKsh !== undefined ||
      value.defaultWaterFixedChargeKsh !== undefined ||
      value.defaultElectricityFixedChargeKsh !== undefined ||
      typeof value.utilityBalanceVisibleDays === "number" ||
      typeof value.rentPaymentWindowDays === "number" ||
      value.defaultCombinedUtilityChargeKsh !== undefined ||
      value.defaultMonthlyRentKsh !== undefined ||
      value.defaultRentDueDay !== undefined ||
      value.meterReadingDay !== undefined ||
      value.includedWaterUnits !== undefined ||
      value.includedElectricityUnits !== undefined ||
      typeof value.rentGraceDays === "number" ||
      typeof value.lateRentPenaltyEnabled === "boolean" ||
      typeof value.lateRentPenaltyAmountKsh === "number" ||
      typeof value.allowManualRentPosting === "boolean" ||
      typeof value.allowManualUtilityPosting === "boolean" ||
      typeof value.utilityBillingMode === "string" ||
      typeof value.wifiAccessMode === "string",
    {
      message: "Provide at least one configuration field to update."
    }
  );

const optionalMeterNumberSchema = z.string().trim().max(80).optional();
const householdMembersSchema = z.number().int().min(0).max(20);
const optionalFixedChargeSchema = z.number().min(0).max(200_000).optional();
const optionalReadingSchema = z.number().min(0).max(10_000_000).optional();
const utilityRateDefaultsSchema = z
  .object({
    waterRatePerUnitKsh: z.number().min(0).max(50_000).optional(),
    electricityRatePerUnitKsh: z.number().min(0).max(50_000).optional()
  })
  .optional();

export const landlordUtilityRegistryUpsertSchema = z.object({
  rows: z
    .array(
      z.object({
        houseNumber: nonEmptyString.max(24),
        waterMeterNumber: optionalMeterNumberSchema,
        electricityMeterNumber: optionalMeterNumberSchema,
        householdMembers: householdMembersSchema.optional(),
        waterFixedChargeKsh: optionalFixedChargeSchema,
        electricityFixedChargeKsh: optionalFixedChargeSchema,
        combinedUtilityChargeKsh: optionalFixedChargeSchema
      })
    )
    .min(1)
    .max(2_000),
  rateDefaults: utilityRateDefaultsSchema
});

export const landlordMeterReadingsSaveSchema = z
  .object({
  rooms: z
    .array(
      z.object({
        houseNumber: nonEmptyString.max(24),
        householdMembers: householdMembersSchema.optional(),
        flatAmountKsh: z.number().int().min(0).max(200_000).nullable().optional()
      })
    )
    .max(2_000)
    .default([]),
  entries: z
    .array(
      z
        .object({
          houseNumber: nonEmptyString.max(24),
          utilityType: utilityTypeSchema,
          meterNumber: optionalMeterNumberSchema,
          previousReading: z.number().min(0).max(10_000_000).optional(),
          reading: z.number().min(0).max(10_000_000).optional()
        })
        .refine(
          (value) => value.reading != null || Boolean(value.meterNumber),
          "Each entry needs a reading or a meter number."
        )
    )
    .max(2_000)
    .default([])
  })
  .refine(
    (value) => value.rooms.length > 0 || value.entries.length > 0,
    "Nothing to save."
  );

export const landlordBalanceAdjustmentSchema = z
  .object({
    rentBalanceKsh: z.number().int().min(0).max(5_000_000).optional(),
    utilityBalanceKsh: z.number().int().min(0).max(5_000_000).optional(),
    depositBalanceKsh: z.number().int().min(0).max(5_000_000).optional(),
    reason: z.string().trim().max(280).optional(),
    markChecked: z.boolean().optional()
  })
  .refine(
    (value) =>
      value.rentBalanceKsh !== undefined ||
      value.utilityBalanceKsh !== undefined ||
      value.depositBalanceKsh !== undefined ||
      value.markChecked === true,
    "Nothing to save."
  )
  .refine(
    (value) =>
      (value.rentBalanceKsh === undefined && value.utilityBalanceKsh === undefined && value.depositBalanceKsh === undefined) ||
      (value.reason ?? "").length >= 3,
    { message: "Give a short reason for the adjustment.", path: ["reason"] }
  );

export const landlordMonthlyCombinedUtilityChargeSchema = z.object({
  billingMonth: billingMonthSchema,
  amountKsh: z.number().int().min(1).max(200_000),
  acknowledgeImpact: z.literal(true)
});

export const landlordUtilityBulkSubmissionAuditCreateSchema = z.object({
  billingMonth: billingMonthSchema,
  dueDate: z.string().datetime(),
  note: z.string().trim().max(280).optional(),
  defaultWaterFixedChargeKsh: z.number().min(0).max(200_000).nullable().optional(),
  defaultElectricityFixedChargeKsh: z.number().min(0).max(200_000).nullable().optional(),
  defaultCombinedUtilityChargeKsh: z.number().int().min(0).max(200_000).nullable().optional(),
  monthlyCombinedUtilityChargeKsh: z.number().int().min(0).max(200_000).nullable().optional(),
  rateDefaults: utilityRateDefaultsSchema,
  rows: z
    .array(
      z.object({
        houseNumber: nonEmptyString.max(24),
        householdMembers: householdMembersSchema.optional(),
        hasActiveResident: z.boolean().optional(),
        waterMeterNumber: optionalMeterNumberSchema,
        waterPreviousReading: optionalReadingSchema,
        waterCurrentReading: optionalReadingSchema,
        waterFixedChargeKsh: optionalFixedChargeSchema,
        electricityMeterNumber: optionalMeterNumberSchema,
        electricityPreviousReading: optionalReadingSchema,
        electricityCurrentReading: optionalReadingSchema,
        electricityFixedChargeKsh: optionalFixedChargeSchema
      })
    )
    .min(1)
    .max(2_000)
});

export const landlordUtilityBulkSubmissionAuditFinalizeSchema = z.object({
  status: z.enum(["completed", "partial_failed", "failed"]),
  postedCount: z.number().int().min(0).max(10_000),
  requestedCount: z.number().int().min(0).max(10_000),
  failures: z.array(z.string().trim().min(1).max(500)).max(500).default([]),
  completedAt: z.string().datetime().optional()
});

export const landlordAssignCaretakerSchema = z.object({
  identifier: z.string().trim().min(3).max(160),
  houseNumber: nonEmptyString.max(24),
  note: z.string().trim().max(280).optional()
});

const landlordExpenditureCategorySchema = z.enum([
  "maintenance",
  "utilities",
  "common_water",
  "common_electricity",
  "security_lighting",
  "shared_services",
  "cleaning",
  "security",
  "supplies",
  "staff",
  "agent_commission",
  "other"
]);

export const landlordAgentDisbursementSchema = z.object({
  buildingId: nonEmptyString,
  agentName: nonEmptyString.max(120),
  kind: z.enum(["expense", "advance"]),
  amountKsh: z.number().positive().max(10_000_000),
  submissionId: z.string().uuid().optional(),
  category: landlordExpenditureCategorySchema.optional(),
  title: z.string().trim().min(3).max(120).optional(),
  paidAt: z.string().datetime().optional(),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional()
}).superRefine((value, context) => {
  if (value.kind === "expense" && !value.category) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["category"], message: "Choose an expense category." });
  }
  if (value.kind === "expense" && !value.title) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "Enter what the payment was for." });
  }
  if (value.kind === "expense" && value.amountKsh > 2_000_000) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["amountKsh"], message: "Agent expenses cannot exceed KSh 2,000,000 per entry." });
  }
});

export const landlordAgentAdvanceSettlementSchema = z.object({
  kind: z.enum(["spent", "returned"]),
  amountKsh: z.number().positive().max(10_000_000),
  submissionId: z.string().uuid().optional(),
  category: landlordExpenditureCategorySchema.optional(),
  title: z.string().trim().min(3).max(120).optional(),
  payeeName: z.string().trim().max(120).optional(),
  paidAt: z.string().datetime().optional(),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional()
}).superRefine((value, context) => {
  if (value.kind === "spent" && !value.category) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["category"], message: "Choose an expense category." });
  }
  if (value.kind === "spent" && !value.title) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "Enter what the agent spent the advance on." });
  }
  if (value.kind === "spent" && value.amountKsh > 2_000_000) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["amountKsh"], message: "Agent expenses cannot exceed KSh 2,000,000 per entry." });
  }
});

export const landlordAgentRemittanceSchema = z.object({
  buildingId: nonEmptyString,
  agentName: nonEmptyString.max(120),
  amountKsh: z.number().positive().max(10_000_000),
  submissionId: z.string().uuid().optional(),
  paidAt: z.string().datetime().optional(),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional()
});

export const landlordExpenditureCreateSchema = z.object({
  buildingId: nonEmptyString,
  houseNumber: nonEmptyString.max(24).optional(),
  category: landlordExpenditureCategorySchema,
  title: z.string().trim().min(3).max(120),
  amountKsh: z.number().positive().max(2_000_000),
  paidAt: z.string().datetime().optional(),
  payeeName: z.string().trim().max(120).optional(),
  chargeableToResident: z.boolean().optional().default(false),
  note: z.string().trim().max(500).optional()
});

export const caretakerAccessResolveSchema = z.object({
  phoneNumber: kenyaPhoneSchema,
  houseNumber: nonEmptyString.max(24),
  buildingId: nonEmptyString.optional()
});

export const caretakerPasswordSetupSchema = z
  .object({
    phoneNumber: kenyaPhoneSchema,
    houseNumber: nonEmptyString.max(24),
    buildingId: nonEmptyString.optional(),
    newPassword: z.string().min(8).max(128)
  });

export const caretakerPhoneLoginSchema = z.object({
  phoneNumber: kenyaPhoneSchema,
  houseNumber: nonEmptyString.max(24),
  buildingId: nonEmptyString.optional(),
  password: z.string().min(1).max(128)
});

export const caretakerAccessRequestStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected"
]);

export const reviewCaretakerAccessRequestSchema = z.object({
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional()
});

export const landlordUpdateTicketStatusSchema = z.object({
  status: ticketStatusSchema,
  resolutionNotes: z.string().trim().min(1).max(500).optional(),
  adminNote: z.string().trim().max(500).optional()
});

export const landlordAccessRequestStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected"
]);

export const createLandlordAccessRequestSchema = z.object({
  reason: z.string().trim().min(5).max(500).optional()
});

export const reviewLandlordAccessRequestSchema = z.object({
  action: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional()
});

export const rentMpesaCallbackSchema = z.object({
  buildingId: nonEmptyString.optional(),
  houseNumber: nonEmptyString.max(24),
  amountKsh: z.number().positive().max(500_000),
  providerReference: nonEmptyString.max(120),
  phoneNumber: kenyaPhoneSchema.optional(),
  billingMonth: billingMonthSchema.optional(),
  tenantUserId: z.string().trim().max(120).optional(),
  tenantName: z.string().trim().max(160).optional(),
  paymentProfileId: z.string().trim().max(80).optional(),
  paymentProfileName: z.string().trim().max(160).optional(),
  paymentAccountReference: z.string().trim().max(40).optional(),
  paidAt: z.string().datetime().optional(),
  rawPayload: z.unknown().optional()
});

export const tenantResolveSchema = z.object({
  houseNumber: nonEmptyString.max(24),
  phoneNumber: kenyaPhoneSchema,
  buildingId: nonEmptyString.optional()
});

export const createRentPaymentSchema = z.object({
  amountKsh: z.number().positive().max(500_000),
  providerReference: nonEmptyString.max(120),
  billingMonth: billingMonthSchema.optional(),
  paidAt: z.string().datetime().optional()
});

export const recordAdminRentPaymentSchema = z.object({
  amountKsh: z.number().int().positive().max(500_000),
  depositAmountKsh: z.number().int().min(0).max(500_000).optional(),
  provider: utilityPaymentProviderSchema.default("cash"),
  providerReference: nonEmptyString.max(120).optional(),
  billingMonth: billingMonthSchema.optional(),
  paidAt: z.string().datetime().optional(),
  collectionDestination: collectionDestinationSchema.optional(),
  collectedByName: z.string().trim().max(120).optional(),
  phoneNumber: kenyaPhoneSchema.optional()
}).superRefine((value, context) => {
  if (value.collectionDestination === "agent" && !value.collectedByName?.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["collectedByName"], message: "Enter the agent who received this payment." });
  }
});

export const updateRentPaymentAllocationSchema = z.object({
  depositAmountKsh: z.number().int().min(0).max(500_000)
});

export const residentDebtCollectionSchema = z.object({
  amountKsh: z.number().positive().max(5_000_000).optional(),
  provider: utilityPaymentProviderSchema.default("cash"),
  providerReference: nonEmptyString.max(120).optional(),
  paidAt: z.string().datetime().optional(),
  note: z.string().trim().max(280).optional()
});

export const depositRefundRecordSchema = z.object({
  amountKsh: z.number().positive().max(10_000_000).optional(),
  provider: utilityPaymentProviderSchema.default("cash"),
  providerReference: nonEmptyString.max(120).optional(),
  paidAt: z.string().datetime().optional(),
  note: z.string().trim().max(280).optional()
});

export const roomBillingHoldScopeSchema = z.enum(["rent", "utilities", "all"]);

// A hold that runs until someone resumes billing (an unbillable house).
// Shared with the automatic move-out holds, which already used it.
export const OPEN_ENDED_BILLING_MONTH = "2099-12";

export const createRoomBillingHoldSchema = z
  .object({
    scope: roomBillingHoldScopeSchema,
    utilityType: utilityTypeSchema.optional(),
    startMonth: billingMonthSchema,
    // Left out: the house stays unbillable until billing is resumed.
    endMonth: billingMonthSchema.optional().transform((value) => value ?? OPEN_ENDED_BILLING_MONTH),
    // Every pause says why, so the house page and Balances can show it.
    reason: z.string().trim().min(3, "Add a reason for pausing billing.").max(280)
  })
  .superRefine((value, ctx) => {
    if (value.endMonth < value.startMonth) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endMonth"],
        message: "End month must be the same as or after the start month."
      });
    }

    if (value.utilityType && value.scope !== "utilities") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["utilityType"],
        message: "Specific utility type can only be used with a utilities hold."
      });
    }
  });

const houseChargeBillingSchema = z
  .object({
    billed: z.boolean(),
    utilityType: utilityTypeSchema.optional(),
    reason: z.string().trim().max(280).optional(),
    // Last month not billed; left out = until resumed.
    untilMonth: billingMonthSchema.optional()
  })
  .superRefine((value, ctx) => {
    if (!value.billed && (value.reason ?? "").length < 3) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["reason"], message: "Add a reason for not billing this house." });
    }
  });

export const setHouseBillingSchema = z.object({
  rent: houseChargeBillingSchema.refine((value) => !value.utilityType, { message: "Rent has no utility type." }),
  utilities: houseChargeBillingSchema
});

export const cancelRoomBillingHoldSchema = z.object({
  reason: z.string().trim().max(280).optional()
});

export const rentPaymentMethodSchema = z.enum(["mpesa"]);

export const initializeRentMpesaPaymentSchema = z.object({
  amountKsh: z.number().positive().max(500_000),
  billingMonth: billingMonthSchema.optional(),
  phoneNumber: kenyaPhoneSchema.optional(),
  paymentMethod: rentPaymentMethodSchema.default("mpesa")
});

export const verifyRentMpesaPaymentSchema = z.object({
  checkoutRequestId: nonEmptyString.max(120)
});

export const initializeUtilityMpesaPaymentSchema = z.object({
  amountKsh: z.number().positive().max(500_000),
  billingMonth: billingMonthSchema.optional(),
  phoneNumber: kenyaPhoneSchema.optional(),
  paymentMethod: rentPaymentMethodSchema.default("mpesa")
});

export const verifyUtilityMpesaPaymentSchema = z.object({
  checkoutRequestId: nonEmptyString.max(120)
});

export type CreateBuildingInput = z.infer<typeof createBuildingSchema>;
export type DeleteBuildingInput = z.infer<typeof deleteBuildingSchema>;
export type LandlordAddBuildingHousesInput = z.infer<
  typeof landlordAddBuildingHousesSchema
>;
export type BuildingMediaUpdateInput = z.infer<typeof buildingMediaUpdateSchema>;
export type BuildingDetailsUpdateInput = z.infer<typeof buildingDetailsUpdateSchema>;
export type LandlordRemoveBuildingHouseInput = z.infer<
  typeof landlordRemoveBuildingHouseSchema
>;
export type LandlordRemoveBuildingUserInput = z.infer<
  typeof landlordRemoveBuildingUserSchema
>;
export type LandlordExpenditureCreateInput = z.infer<
  typeof landlordExpenditureCreateSchema
>;
export type AdminRevokeLandlordInput = z.infer<
  typeof adminRevokeLandlordSchema
>;
export type AdminAssignBuildingLandlordInput = z.infer<
  typeof adminAssignBuildingLandlordSchema
>;
export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
export type ResolveIncidentInput = z.infer<typeof resolveIncidentSchema>;
export type UpdateIncidentStatusInput = z.infer<typeof updateIncidentStatusSchema>;
export type CreateVacancySnapshotInput = z.infer<
  typeof createVacancySnapshotSchema
>;
export type CreateUserReportInput = z.infer<typeof createUserReportSchema>;
export type UpsertRentDueInput = z.infer<typeof upsertRentDueSchema>;
export type UtilityTypeInput = z.infer<typeof utilityTypeSchema>;
export type UpsertUtilityMeterInput = z.infer<typeof upsertUtilityMeterSchema>;
export type CreateUtilityBillInput = z.infer<typeof createUtilityBillSchema>;
export type RecordUtilityPaymentInput = z.infer<typeof recordUtilityPaymentSchema>;
export type ResidentPaymentReportInput = z.infer<typeof residentPaymentReportSchema>;
export type RecordAdminRentPaymentInput = z.infer<typeof recordAdminRentPaymentSchema>;
export type ResidentDebtCollectionInput = z.infer<
  typeof residentDebtCollectionSchema
>;
export type DepositRefundRecordInput = z.infer<typeof depositRefundRecordSchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
export type AdminAccessCredentialUpdateInput = z.infer<
  typeof adminAccessCredentialUpdateSchema
>;
export type MediaUploadCategoryInput = z.infer<typeof mediaUploadCategorySchema>;
export type MediaUploadSignatureRequestInput = z.infer<
  typeof mediaUploadSignatureRequestSchema
>;
export type LandlordMessageSendInput = z.infer<typeof landlordMessageSendSchema>;
export type LandlordAutomaticMessageRulesUpdateInput = z.infer<
  typeof landlordAutomaticMessageRulesUpdateSchema
>;
export type ResidentPasswordSetupInput = z.infer<
  typeof residentPasswordSetupSchema
>;
export type ResidentPhoneLoginInput = z.infer<typeof residentPhoneLoginSchema>;
export type UpdateResidentNotificationPreferencesInput = z.infer<
  typeof updateResidentNotificationPreferencesSchema
>;
export type ResidentChangePasswordInput = z.infer<
  typeof residentChangePasswordSchema
>;
export type AccountChangePasswordInput = z.infer<
  typeof accountChangePasswordSchema
>;
export type ResidentPasswordRecoveryRequestInput = z.infer<
  typeof residentPasswordRecoveryRequestSchema
>;
export type AccountPasswordRecoveryRequestInput = z.infer<
  typeof accountPasswordRecoveryRequestSchema
>;
export type AccountPasswordRecoveryVerifyInput = z.infer<
  typeof accountPasswordRecoveryVerifySchema
>;
export type ResidentPasswordRecoveryReviewInput = z.infer<
  typeof residentPasswordRecoveryReviewSchema
>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type UserRoleInput = z.infer<typeof userRoleSchema>;
export type UserRegisterInput = z.infer<typeof userRegisterSchema>;
export type UserLoginInput = z.infer<typeof userLoginSchema>;
export type OwnerStaffCreateInput = z.infer<typeof ownerStaffCreateSchema>;
export type OwnerStaffDisableInput = z.infer<typeof ownerStaffDisableSchema>;
export type TenantApplicationInput = z.infer<typeof tenantApplicationSchema>;
export type LandlordDirectTenantCreateInput = z.infer<
  typeof landlordDirectTenantCreateSchema
>;
export type LandlordTenantAgreementDraftSaveInput = z.infer<
  typeof landlordTenantAgreementDraftSaveSchema
>;
export type TenantAgreementUpsertInput = z.infer<typeof tenantAgreementUpsertSchema>;
export type LandlordDecisionInput = z.infer<typeof landlordDecisionSchema>;
export type LandlordPaymentAccessUpdateInput = z.infer<
  typeof landlordPaymentAccessUpdateSchema
>;
export type LandlordPaymentProfileUpdateInput = z.infer<
  typeof landlordPaymentProfileUpdateSchema
>;
export type LandlordPaymentInstructionsUpdateInput = z.infer<
  typeof landlordPaymentInstructionsUpdateSchema
>;
export type LandlordBuildingConfigurationUpdateInput = z.infer<
  typeof landlordBuildingConfigurationUpdateSchema
>;
export type LandlordUtilityRegistryUpsertInput = z.infer<
  typeof landlordUtilityRegistryUpsertSchema
>;
export type LandlordUtilityBulkSubmissionAuditCreateInput = z.infer<
  typeof landlordUtilityBulkSubmissionAuditCreateSchema
>;
export type LandlordUtilityBulkSubmissionAuditFinalizeInput = z.infer<
  typeof landlordUtilityBulkSubmissionAuditFinalizeSchema
>;
export type CreateRoomBillingHoldInput = z.infer<typeof createRoomBillingHoldSchema>;
export type CancelRoomBillingHoldInput = z.infer<typeof cancelRoomBillingHoldSchema>;
export type LandlordWriteOffRoomBalanceInput = z.infer<
  typeof landlordWriteOffRoomBalanceSchema
>;
export type LandlordAssignCaretakerInput = z.infer<
  typeof landlordAssignCaretakerSchema
>;
export type CaretakerAccessResolveInput = z.infer<
  typeof caretakerAccessResolveSchema
>;
export type CaretakerPasswordSetupInput = z.infer<
  typeof caretakerPasswordSetupSchema
>;
export type CaretakerPhoneLoginInput = z.infer<
  typeof caretakerPhoneLoginSchema
>;
export type CaretakerAccessRequestStatusInput = z.infer<
  typeof caretakerAccessRequestStatusSchema
>;
export type ReviewCaretakerAccessRequestInput = z.infer<
  typeof reviewCaretakerAccessRequestSchema
>;
export type LandlordUpdateTicketStatusInput = z.infer<
  typeof landlordUpdateTicketStatusSchema
>;
export type LandlordAccessRequestStatusInput = z.infer<
  typeof landlordAccessRequestStatusSchema
>;
export type CreateLandlordAccessRequestInput = z.infer<
  typeof createLandlordAccessRequestSchema
>;
export type ReviewLandlordAccessRequestInput = z.infer<
  typeof reviewLandlordAccessRequestSchema
>;
export type RentMpesaCallbackInput = z.infer<typeof rentMpesaCallbackSchema>;
export type TenantResolveInput = z.infer<typeof tenantResolveSchema>;
export type CreateRentPaymentInput = z.infer<typeof createRentPaymentSchema>;
export type InitializeRentMpesaPaymentInput = z.infer<
  typeof initializeRentMpesaPaymentSchema
>;
export type VerifyRentMpesaPaymentInput = z.infer<
  typeof verifyRentMpesaPaymentSchema
>;
export type InitializeUtilityMpesaPaymentInput = z.infer<
  typeof initializeUtilityMpesaPaymentSchema
>;
export type VerifyUtilityMpesaPaymentInput = z.infer<
  typeof verifyUtilityMpesaPaymentSchema
>;
